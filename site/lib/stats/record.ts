/* Recording a visit. Nothing that identifies a person is stored: a visitor is recognised for one day only, by a hash
   of their IP address and browser string mixed with a secret that changes every day; the hash lives 48 hours and the
   IP address itself is never written down. What is kept is counts: visitors, page views, countries, cities, the
   farthest city, the last few arrivals (city and time), each city's latest visit time and who has been active in the last minute.
   The advanced page adds more counts, kept once per visitor a day under stats:<env>:adv:* (lib/stats/details.ts):
   where the visit came from, device, browser, system, screen, language, time zone, colour scheme, region, continent,
   the visitor's local hour and weekday, new or returning; and, from the open page, time, scrolling, sections and links. */

import { createHash } from 'node:crypto';
import {
  browserOf, campaignOf, continentOf, deviceOf, DEPTHS, dowOf, hourOf, langOf, LINKS, osOf, pageOf, regionOf, screenOf,
  SECTIONS, sourceOf, zoneOf, type VisitInfo,
} from './details';
import { countryName, geoOf, kmFromUSC } from './geo';
import { key, redis } from './store';

const BOT = /bot|crawl|spider|slurp|scrape|preview|facebookexternalhit|embedly|headless|lighthouse|pagespeed|vercel|curl|wget|python|node-fetch|axios|go-http/i;
const DAY = () => new Date().toISOString().slice(0, 10);

export function isBot(headers: Headers): boolean {
  const ua = headers.get('user-agent') ?? '';
  return !ua || BOT.test(ua);
}

/* today's anonymous visitor code: sha256(secret · date · ip · user agent), cut short */
function visitorCode(headers: Headers): string {
  const secret = process.env.STATS_SECRET;
  if (!secret) throw new Error('STATS_SECRET is not set');
  const ip = (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? '').split(',')[0].trim();
  const ua = headers.get('user-agent') ?? '';
  return createHash('sha256').update(`${secret}|${DAY()}|${ip}|${ua}`).digest('hex').slice(0, 24);
}

export type Hit = { visitor: number; city: string; cc: string; country: string; fresh: boolean };

const adv = (name: string) => key('adv', name);

export async function recordHit(headers: Headers, info: VisitInfo = {}): Promise<Hit | null> {
  const geo = geoOf(headers);
  if (!geo) return null;
  const r = await redis();
  const code = visitorCode(headers);
  const seen = key('seen', DAY(), code);
  const now = Date.now();

  await r.multi()
    .incr(key('pageviews'))
    .hIncrBy(adv('pvdaily'), DAY(), 1)
    .hIncrBy(adv('pages'), pageOf(info.path), 1)
    .set(adv('since'), String(now), { NX: true })
    .exec();
  await r.multi()
    .zAdd(key('live'), { score: now, value: code })
    /* each city's latest visit, for the map's rings (visits in the last 24 hours); older than two days is dropped */
    .zAdd(key('lastseen'), { score: now, value: `${geo.city}|${geo.cc}` })
    .zRemRangeByScore(key('lastseen'), 0, now - 2 * 24 * 60 * 60 * 1000)
    .exec();

  /* the same visitor, the same day: their number already exists */
  const known = await r.get(seen);
  const label = `${geo.city}|${geo.cc}`;
  if (known) return { visitor: +known, city: geo.city, cc: geo.cc, country: countryName(geo.cc), fresh: false };

  const visitor = await r.incr(key('visitors'));
  const claimed = await r.set(seen, String(visitor), { NX: true, EX: 60 * 60 * 48 });
  if (claimed === null) {
    /* a second tab won the race: use its number (the count stays one higher, which is harmless) */
    const n = await r.get(seen);
    return { visitor: n ? +n : visitor, city: geo.city, cc: geo.cc, country: countryName(geo.cc), fresh: false };
  }

  const m = r.multi()
    .hIncrBy(key('daily'), DAY(), 1)
    .zIncrBy(key('countries'), 1, geo.cc)
    .zIncrBy(key('cities'), 1, label)
    .lPush(key('recent'), JSON.stringify({ city: geo.city, cc: geo.cc, t: now }))
    .lTrim(key('recent'), 0, 49);
  if (geo.lat != null && geo.lon != null) m.hSetNX(key('citygeo'), label, `${geo.lat},${geo.lon}`);

  /* the advanced counts: once per visitor a day, each a label in its own hash */
  const ua = headers.get('user-agent') ?? '';
  const touch = info.touch === true;
  const local = !process.env.VERCEL;
  const fields: [string, string | number | null][] = [
    ['source', sourceOf(info.ref)],
    ['campaign', campaignOf(info.src)],
    ['device', deviceOf(ua, touch)],
    ['browser', browserOf(ua)],
    ['os', osOf(ua, touch)],
    ['screen', screenOf(info.sw, info.sh)],
    ['lang', langOf(info.lang)],
    ['tz', zoneOf(info.tz)],
    ['scheme', typeof info.dark === 'boolean' ? (info.dark ? 'Dark' : 'Light') : null],
    ['visit', info.back ? 'Returning' : 'New'],
    ['hour', hourOf(info.hour)],
    ['dow', dowOf(info.dow)],
    ['continent', continentOf(headers.get('x-vercel-ip-continent') ?? (local ? 'NA' : null))],
    ['region', regionOf(geo.cc, headers.get('x-vercel-ip-country-region') ?? (local ? 'CA' : null))],
  ];
  m.incr(adv('visitors'));
  for (const [name, v] of fields) if (v != null) m.hIncrBy(adv(name), String(v), 1);
  if (geo.lat != null && geo.lon != null) m.incrByFloat(adv('km'), kmFromUSC(geo.lat, geo.lon));
  await m.exec();

  if (geo.lat != null && geo.lon != null) {
    const km = kmFromUSC(geo.lat, geo.lon);
    const cur = await r.get(key('farthest'));
    if (!cur || (JSON.parse(cur) as { km: number }).km < km) {
      await r.set(key('farthest'), JSON.stringify({ city: geo.city, cc: geo.cc, km, lat: geo.lat, lon: geo.lon }));
    }
  }
  return { visitor, city: geo.city, cc: geo.cc, country: countryName(geo.cc), fresh: true };
}

/* a heartbeat while a page is open and in view: keeps this visitor in the "live" count, and adds the seconds the page
   was in view since the last one (overall and per section of the home page) and the distance scrolled, in CSS pixels */
export type Beat = { s?: number; px?: number; sec?: Record<string, number> };
const capped = (v: unknown, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(Math.round(v), hi) : 0);

export async function recordPing(headers: Headers, beat: Beat = {}): Promise<void> {
  const r = await redis();
  const now = Date.now();
  const m = r.multi()
    .zAdd(key('live'), { score: now, value: visitorCode(headers) })
    .zRemRangeByScore(key('live'), 0, now - 10 * 60 * 1000);
  const s = capped(beat.s, 45), px = capped(beat.px, 200000);
  if (s) m.incrBy(adv('time'), s);
  if (px) m.incrBy(adv('px'), px);
  if (beat.sec && typeof beat.sec === 'object') {
    for (const [id, v] of Object.entries(beat.sec)) { const n = capped(v, 45); if (n && id in SECTIONS) m.hIncrBy(adv('sectime'), id, n); }
  }
  await m.exec();
}

/* one thing done on a page: a section reached, a scroll depth passed, a link followed, the address copied, the dark theme */
export type Event = { e?: string; l?: string };

export async function recordEvent(e: Event): Promise<void> {
  const l = typeof e.l === 'string' ? e.l : '';
  let hash: string | null = null, field = '';
  if (e.e === 'reach' && l in SECTIONS) [hash, field] = ['reach', l];
  else if (e.e === 'depth' && DEPTHS.includes(l)) [hash, field] = ['depth', l];
  else if (e.e === 'click' && l in LINKS) [hash, field] = ['clicks', LINKS[l]];
  else if (e.e === 'copy') [hash, field] = ['acts', 'copy'];
  else if (e.e === 'dark' && (l === 'on' || l === 'off')) [hash, field] = ['acts', 'dark-' + l];
  if (!hash) return;
  const r = await redis();
  await r.hIncrBy(adv(hash), field, 1);
}

/* Recording a visit. Nothing that identifies a person is stored: a visitor is recognised for one day only, by a hash
   of their IP address and browser string mixed with a secret that changes every day; the hash lives 48 hours and the
   IP address itself is never written down. What is kept is counts: visitors, page views, countries, cities, the
   farthest city, the last few arrivals (city and time), each city's latest visit time and who has been active in the last minute. */

import { createHash } from 'node:crypto';
import { countryName, geoOf, kmFromUSC } from './geo';
import { key, redis } from './store';

const BOT = /bot|crawl|spider|slurp|scrape|preview|facebookexternalhit|embedly|headless|lighthouse|pagespeed|vercel|curl|wget|python|node-fetch|axios|go-http/i;
const DAY = () => new Date().toISOString().slice(0, 10);

export function isBot(headers: Headers): boolean {
  const ua = headers.get('user-agent') ?? '';
  return !ua || BOT.test(ua);
}

/* today's anonymous visitor code: sha256(secret · date · ip · user agent), cut short */
export function visitorCode(headers: Headers): string {
  const secret = process.env.STATS_SECRET;
  if (!secret) throw new Error('STATS_SECRET is not set');
  const ip = (headers.get('x-forwarded-for') ?? headers.get('x-real-ip') ?? '').split(',')[0].trim();
  const ua = headers.get('user-agent') ?? '';
  return createHash('sha256').update(`${secret}|${DAY()}|${ip}|${ua}`).digest('hex').slice(0, 24);
}

export type Hit = { visitor: number; city: string; cc: string; country: string; fresh: boolean };

export async function recordHit(headers: Headers): Promise<Hit | null> {
  const geo = geoOf(headers);
  if (!geo) return null;
  const r = await redis();
  const code = visitorCode(headers);
  const seen = key('seen', DAY(), code);
  const now = Date.now();

  await r.incr(key('pageviews'));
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

/* a heartbeat while a page is open and in view: keeps this visitor in the "live" count */
export async function recordPing(headers: Headers): Promise<void> {
  const r = await redis();
  const now = Date.now();
  await r.multi()
    .zAdd(key('live'), { score: now, value: visitorCode(headers) })
    .zRemRangeByScore(key('live'), 0, now - 10 * 60 * 1000)
    .exec();
}

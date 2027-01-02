/* Reading the advanced numbers (/stats/advanced): every stats:<env>:adv:* count, with display names, in one round
   trip's worth of commands. Counted since the advanced tracking began (adv:since); visitors are counted once a day. */

import { CONTINENTS, PAGES, SECTIONS, US_STATES } from './details';
import { countryName } from './geo';
import { key, redis } from './store';

export type Row = { label: string; n: number };
export type Advanced = {
  since: number | null;
  visitors: number;
  views: number;
  homeViews: number;
  seconds: number;
  px: number;
  km: number;
  /* every day since the first visit, oldest first */
  days: { d: string; visitors: number; views: number }[];
  hours: number[];
  weekdays: number[];
  lists: Record<'source' | 'campaign' | 'device' | 'browser' | 'os' | 'screen' | 'lang' | 'tz' | 'scheme' | 'visit' | 'continent' | 'region' | 'pages' | 'clicks', Row[]>;
  sections: { id: string; label: string; reached: number; seconds: number }[];
  depth: Record<string, number>;
  copies: number;
  darkOn: number;
  at: number;
};

const HASHES = ['source', 'campaign', 'device', 'browser', 'os', 'screen', 'lang', 'tz', 'scheme', 'visit', 'continent', 'region',
  'pages', 'clicks', 'hour', 'dow', 'reach', 'depth', 'sectime', 'acts', 'pvdaily'] as const;

const langNames = new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard' });
const langName = (l: string) => { try { return langNames.of(l) ?? l; } catch { return l; } };
const zoneName = (z: string) => z.split('/').pop()!.replace(/_/g, ' ');
const regionName = (v: string) => {
  const [cc, r] = v.split('|');
  return cc === 'US' && US_STATES[r] ? US_STATES[r] : `${r}, ${countryName(cc)}`;
};
const NAMES: Partial<Record<keyof Advanced['lists'], (v: string) => string>> = {
  lang: langName, tz: zoneName, continent: (c) => CONTINENTS[c] ?? c, region: regionName, pages: (p) => PAGES[p] ?? 'Other',
};

const rows = (h: Record<string, string>, name?: (v: string) => string): Row[] => {
  const m = new Map<string, number>();
  for (const [k, v] of Object.entries(h)) { const l = name ? name(k) : k; m.set(l, (m.get(l) ?? 0) + +v); }
  return [...m].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
};

export async function readAdvanced(): Promise<Advanced> {
  const r = await redis();
  const a = (n: string) => key('adv', n);
  const [since, visitors, seconds, px, km, daily, ...hashes] = await Promise.all([
    r.get(a('since')), r.get(a('visitors')), r.get(a('time')), r.get(a('px')), r.get(a('km')), r.hGetAll(key('daily')),
    ...HASHES.map((h) => r.hGetAll(a(h))),
  ]);
  const H = Object.fromEntries(HASHES.map((h, i) => [h, hashes[i] as Record<string, string>])) as Record<(typeof HASHES)[number], Record<string, string>>;

  /* every day since the first visit, oldest first (UTC dates, as recorded) */
  const days: Advanced['days'] = [];
  const today = Date.now();
  const last = new Date(today).toISOString().slice(0, 10);
  const first = [last, ...Object.keys(daily), ...Object.keys(H.pvdaily)].sort()[0];
  for (let t = Date.parse(first); t <= Date.parse(last); t += 86400000) {
    const d = new Date(t).toISOString().slice(0, 10);
    days.push({ d, visitors: +(daily[d] ?? 0), views: +(H.pvdaily[d] ?? 0) });
  }
  const lists = {} as Advanced['lists'];
  for (const l of ['source', 'campaign', 'device', 'browser', 'os', 'screen', 'lang', 'tz', 'scheme', 'visit', 'continent', 'region', 'pages', 'clicks'] as const) {
    lists[l] = rows(H[l], NAMES[l]);
  }

  return {
    since: since ? +since : null,
    visitors: +(visitors ?? 0),
    views: Object.values(H.pages).reduce((s, v) => s + +v, 0),
    homeViews: +(H.pages['/'] ?? 0),
    seconds: +(seconds ?? 0),
    px: +(px ?? 0),
    km: +(km ?? 0),
    days,
    hours: Array.from({ length: 24 }, (_, h) => +(H.hour[h] ?? 0)),
    weekdays: Array.from({ length: 7 }, (_, d) => +(H.dow[d] ?? 0)),
    lists,
    sections: Object.entries(SECTIONS).map(([id, label]) => ({ id, label, reached: +(H.reach[id] ?? 0), seconds: +(H.sectime[id] ?? 0) })),
    depth: Object.fromEntries(['25', '50', '75', '100'].map((d) => [d, +(H.depth[d] ?? 0)])),
    copies: +(H.acts.copy ?? 0),
    darkOn: +(H.acts['dark-on'] ?? 0),
    at: today,
  };
}

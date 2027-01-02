/* Reading the public numbers: everything the stats page shows, in one round trip's worth of commands. All of them are
   lifetime counts, except who is live, the rings (24 hours) and the latest arrivals. */

import { countryName } from './geo';
import { key, redis } from './store';

export type City = { city: string; cc: string; country: string; visits: number; lat: number | null; lon: number | null; recent: boolean };
export type Arrival = { city: string; country: string; t: number };
export type Stats = {
  visitors: number;
  countries: number;
  cities: number;
  live: number;
  /* every city ever visited from, most visits first: the map's dots */
  places: City[];
  /* the first ten, for the list */
  topCities: City[];
  topCountries: { cc: string; country: string; visits: number }[];
  arrivals: Arrival[];
  farthest: { city: string; country: string; km: number; lat: number; lon: number } | null;
  at: number;
};

const LIVE_WINDOW = 70 * 1000; /* a heartbeat every 30s keeps a visitor live */
const RECENT = 24 * 60 * 60 * 1000; /* "ringed": a visit in the last 24 hours */

export async function readStats(): Promise<Stats> {
  const r = await redis();
  const now = Date.now();
  const [visitors, countries, cities, live, allC, topK, recentRaw, farthestRaw, lastSeen] = await Promise.all([
    r.get(key('visitors')),
    r.zCard(key('countries')),
    r.zCard(key('cities')),
    r.zCount(key('live'), now - LIVE_WINDOW, '+inf'),
    r.zRangeWithScores(key('cities'), 0, -1, { REV: true }),
    r.zRangeWithScores(key('countries'), 0, 9, { REV: true }),
    r.lRange(key('recent'), 0, 49),
    r.get(key('farthest')),
    r.zRangeByScore(key('lastseen'), now - RECENT, '+inf'),
  ]);
  const geo = allC.length ? await r.hmGet(key('citygeo'), allC.map((c) => c.value)) : [];
  const recent = recentRaw.map((s) => JSON.parse(s) as { city: string; cc: string; t: number });
  /* each city's latest visit (lastseen), plus the arrivals list, which covered this before lastseen existed */
  const ringed = new Set([...lastSeen, ...recent.filter((a) => now - a.t < RECENT).map((a) => `${a.city}|${a.cc}`)]);
  const far = farthestRaw ? (JSON.parse(farthestRaw) as { city: string; cc: string; km: number; lat: number; lon: number }) : null;
  const places = allC.map((c, i) => {
    const [city, cc] = c.value.split('|');
    const g = geo[i]?.split(',').map(Number);
    return { city, cc, country: countryName(cc), visits: c.score, lat: g ? g[0] : null, lon: g ? g[1] : null, recent: ringed.has(c.value) };
  });

  return {
    visitors: visitors ? +visitors : 0,
    countries,
    cities,
    live,
    places,
    topCities: places.slice(0, 10),
    topCountries: topK.map((c) => ({ cc: c.value, country: countryName(c.value), visits: c.score })),
    /* the latest arrival from each of the last six cities (a burst from one city shows once) */
    arrivals: recent.filter((a, i) => recent.findIndex((b) => b.city === a.city && b.cc === a.cc) === i).slice(0, 6)
      .map((a) => ({ city: a.city, country: countryName(a.cc), t: a.t })),
    farthest: far ? { city: far.city, country: countryName(far.cc), km: far.km, lat: far.lat, lon: far.lon } : null,
    at: now,
  };
}

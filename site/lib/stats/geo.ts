/* Where a visit comes from, read from the headers Vercel's network adds to every request (city level only), and how
   far that is from USC. Locally there are no such headers: outside production a test may name a city with the
   x-stats-test-geo header ("City|CC|lat|lon", the city URI-encoded like Vercel's own header), and otherwise the visit counts as from Los Angeles. */

export type Geo = { city: string; cc: string; lat: number | null; lon: number | null };

const USC = { lat: 34.0224, lon: -118.2851 };

export function geoOf(headers: Headers): Geo | null {
  if (process.env.VERCEL_ENV !== 'production') {
    const t = headers.get('x-stats-test-geo');
    if (t) {
      const [city, cc, lat, lon] = t.split('|');
      return { city: decodeURIComponent(city), cc: cc.toUpperCase(), lat: +lat, lon: +lon };
    }
  }
  const cc = headers.get('x-vercel-ip-country');
  const rawCity = headers.get('x-vercel-ip-city');
  if (!cc) return process.env.VERCEL ? null : { city: 'Los Angeles', cc: 'US', lat: 34.05, lon: -118.24 };
  let city = 'Unknown';
  if (rawCity) { try { city = decodeURIComponent(rawCity); } catch { city = rawCity; } }
  const lat = parseFloat(headers.get('x-vercel-ip-latitude') ?? '');
  const lon = parseFloat(headers.get('x-vercel-ip-longitude') ?? '');
  return { city, cc: cc.toUpperCase(), lat: Number.isFinite(lat) ? lat : null, lon: Number.isFinite(lon) ? lon : null };
}

/* great-circle distance from USC, in km */
export function kmFromUSC(lat: number, lon: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(lat - USC.lat), dLon = r(lon - USC.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(USC.lat)) * Math.cos(r(lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
}

const names = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (cc: string) => { try { return names.of(cc) ?? cc; } catch { return cc; } };

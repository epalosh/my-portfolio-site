/* The advanced numbers: what a visit says about itself, cut down to a few safe labels before anything is counted.
   Every label is either derived on the server (device, browser, OS, region, continent) or checked against a fixed
   shape or list (sources, time zones, languages, links), so nothing a visitor types can appear on the public page. */

import { archive, experience, involvements, links, person, projects } from '@/content/site';

/* what the page sends with its first view (components/stats/Tracker.tsx) */
export type VisitInfo = {
  path?: string; ref?: string; src?: string; sw?: number; sh?: number; touch?: boolean;
  tz?: string; lang?: string; dark?: boolean; back?: boolean; hour?: number; dow?: number;
};

const int = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);

/* the pages that are counted (anything else is "Other") */
export const PAGES: Record<string, string> = { '/': 'Home', '/stats': 'Statistics', '/stats/advanced': 'Advanced statistics' };
export const pageOf = (p: unknown) => (typeof p === 'string' && p in PAGES ? p : 'other');

/* where a visit came from: a known site by name, "Direct" with no referrer, otherwise the referring host */
const SOURCES: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, 'LinkedIn'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)yahoo\.com$/, 'Yahoo'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)(x|twitter)\.com$|^t\.co$/, 'X'],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)reddit\.com$/, 'Reddit'],
  [/(^|\.)youtube\.com$/, 'YouTube'],
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, 'ChatGPT'],
  [/(^|\.)claude\.ai$/, 'Claude'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity'],
  [/(^|\.)usc\.edu$/, 'USC'],
  [/(^|\.)ethanpalosh\.com$|^localhost$/, 'This site'],
];
const HOST = /^(?=.{3,60}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export function sourceOf(ref: unknown): string {
  if (typeof ref !== 'string' || !ref) return 'Direct';
  const host = ref.toLowerCase().replace(/^www\./, '');
  for (const [re, name] of SOURCES) if (re.test(host)) return name;
  return HOST.test(host) ? host : 'Other';
}

/* a campaign tag (?ref=… or utm_source / utm_campaign on the landing URL): short, lowercase, letters, digits and dashes */
export const campaignOf = (src: unknown) => (typeof src === 'string' && /^[a-z0-9][a-z0-9_-]{0,23}$/.test(src.toLowerCase()) ? src.toLowerCase() : null);

export function deviceOf(ua: string, touch: boolean): string {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobi))/i.test(ua) || (/Macintosh/.test(ua) && touch)) return 'Tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'Phone';
  return 'Desktop';
}

export function browserOf(ua: string): string {
  if (/LinkedInApp/i.test(ua)) return 'LinkedIn app';
  if (/Instagram/i.test(ua)) return 'Instagram app';
  if (/FBAN|FBAV/i.test(ua)) return 'Facebook app';
  if (/Edg(e|A|iOS)?\//.test(ua)) return 'Edge';
  if (/OPR\/|Opera/.test(ua)) return 'Opera';
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
  if (/Firefox|FxiOS/.test(ua)) return 'Firefox';
  if (/Arc\//.test(ua)) return 'Arc';
  if (/Chrome|CriOS|Chromium/.test(ua)) return 'Chrome';
  if (/Safari/.test(ua)) return 'Safari';
  return 'Other';
}

export function osOf(ua: string, touch: boolean): string {
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'iPadOS';
  if (/iPhone|iPod/.test(ua)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/.test(ua)) return 'macOS';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Other';
}

export const screenOf = (w: unknown, h: unknown) => {
  const a = int(w, 200, 10000), b = int(h, 200, 10000);
  return a && b ? `${a} × ${b}` : null;
};

let zones: Set<string> | null = null;
export const zoneOf = (tz: unknown) => {
  if (typeof tz !== 'string') return null;
  zones ??= new Set(Intl.supportedValuesOf('timeZone'));
  return zones.has(tz) ? tz : null;
};

export const langOf = (lang: unknown) => {
  if (typeof lang !== 'string' || !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(lang)) return null;
  try { return Intl.getCanonicalLocales(lang)[0]; } catch { return null; }
};

export const hourOf = (h: unknown) => int(h, 0, 23);
export const dowOf = (d: unknown) => int(d, 0, 6);

export const CONTINENTS: Record<string, string> = { AF: 'Africa', AN: 'Antarctica', AS: 'Asia', EU: 'Europe', NA: 'North America', OC: 'Oceania', SA: 'South America' };
export const continentOf = (c: string | null) => (c && c.toUpperCase() in CONTINENTS ? c.toUpperCase() : null);
export const regionOf = (cc: string, region: string | null) => (region && /^[A-Z0-9]{1,3}$/i.test(region) ? `${cc}|${region.toUpperCase()}` : null);

/* the sections a visitor can reach, top to bottom */
export const SECTIONS: Record<string, string> = {
  top: 'Hero', experience: 'Experience', involvements: 'Involvements', about: 'About', projects: 'Projects & Ventures', contact: 'Contact',
};
export const DEPTHS = ['25', '50', '75', '100'];

/* every link worth counting, by its href, with the name it is shown under */
export const LINKS: Record<string, string> = (() => {
  const m: Record<string, string> = {
    [links.linkedin]: 'LinkedIn', [links.github]: 'GitHub', [links.x]: 'X', [`mailto:${links.email}`]: 'Email link',
    [person.now.href]: person.now.co, '/stats': 'Statistics page', '/stats/advanced': 'Advanced statistics',
  };
  for (const r of experience) m[r.href] = r.co;
  for (const i of involvements) m[i.href] = i.title;
  for (const p of projects) for (const l of p.links) m[l.href] = `${p.title} · ${l.label}`;
  for (const a of archive) if (!a.current) m[a.href] = `Archive ${a.label}`;
  return m;
})();

export const US_STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'Washington, D.C.', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico',
};

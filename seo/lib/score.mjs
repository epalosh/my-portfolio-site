/* Scoring one answer, shared by probe.mjs (API engines) and manual.mjs (answers captured from your own apps). */
import { readFileSync } from 'node:fs';

export const cfg = JSON.parse(readFileSync(new URL('../config.json', import.meta.url)));
export const panel = JSON.parse(readFileSync(new URL('../prompts.json', import.meta.url)));
const nameRx = new RegExp(cfg.nameRegex, 'i');

export const host = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).toLowerCase(); } catch { return String(u).toLowerCase(); } };

/* which of your properties a URL is ("site", "profiles", "projects"), or null */
export const kind = (u) => {
  const h = host(u);
  for (const [k, list] of Object.entries(cfg.own)) if (list.some((d) => h.startsWith(d.toLowerCase()))) return k;
  return null;
};

/* Where in a list-style answer the name appears: 1-based item number among the list's items, or null. */
export function position(text) {
  const items = text.split('\n').filter((l) => /^\s*(\d+[.)]|[-*•]|#{2,4})\s+/.test(l));
  const i = items.findIndex((l) => nameRx.test(l));
  return { pos: i < 0 ? null : i + 1, listLength: items.length };
}

/* p: the prompt from prompts.json. r: { text, citations[{url}], results[{url}] } */
export function score(p, r) {
  const mentioned = nameRx.test(r.text);
  const own = { cited: [...new Set(r.citations.map((c) => kind(c.url)).filter(Boolean))], retrieved: [...new Set(r.results.map((c) => kind(c.url)).filter(Boolean))] };
  const firstOwnResult = r.results.findIndex((c) => kind(c.url));
  const facts = p.tier === 'entity'
    ? Object.entries(cfg.facts).filter(([k]) => !k.startsWith('_')).map(([k, f]) => ({ k, hit: new RegExp(f.match, 'i').test(r.text) }))
    : null;
  return {
    mentioned, ...position(r.text),
    citedOwn: own.cited.length > 0, citedKinds: own.cited,
    retrievedOwn: own.retrieved.length > 0, retrievedKinds: own.retrieved, resultRank: firstOwnResult < 0 ? null : firstOwnResult + 1,
    factRecall: facts ? facts.filter((f) => f.hit).length / facts.length : null,
    factMisses: facts ? facts.filter((f) => !f.hit).map((f) => f.k) : null,
  };
}

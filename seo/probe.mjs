#!/usr/bin/env node
/* AI-visibility probe: run the prompt panel through every engine with a key in seo/.env and measure whether you show up.
   node probe.mjs                          all prompts, all engines, 1 run each
   node probe.mjs --runs 5                 repeat each prompt (answers vary run to run; mention RATE is the metric)
   node probe.mjs --tier entity,niche      only some tiers
   node probe.mjs --only openai,exa        only some engines
   node probe.mjs --dry                    show what would run and the call count, then stop */
import { readFileSync, writeFileSync } from 'node:fs';
import { loadEnv, save } from './lib/runs.mjs';
loadEnv();
const { PROVIDERS, available } = await import('./lib/providers.mjs');

const cfg = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
const panel = JSON.parse(readFileSync(new URL('./prompts.json', import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const runs = +arg('runs', 1);
const tiers = arg('tier', '')?.split(',').filter(Boolean);
const only = arg('only', '')?.split(',').filter(Boolean);
const engines = available().filter((e) => !only.length || only.includes(e));
const prompts = panel.prompts.filter((p) => !tiers.length || tiers.includes(p.tier));

if (!engines.length) {
  console.log('No engine keys found. Copy seo/.env.example to seo/.env and add at least one key.');
  process.exit(1);
}
console.log(`Engines: ${engines.join(', ')}  ·  ${prompts.length} prompts × ${runs} run(s) = ${engines.length * prompts.length * runs} calls`);
if (process.argv.includes('--dry')) process.exit(0);

const nameRx = new RegExp(cfg.nameRegex, 'i');
const host = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).toLowerCase(); } catch { return String(u).toLowerCase(); } };
const kind = (u) => {
  const h = host(u);
  for (const [k, list] of Object.entries(cfg.own)) if (list.some((d) => h.startsWith(d.toLowerCase()))) return k;
  return null;
};

/* Where in a list-style answer the name appears: 1-based item number among the list's items, or null. */
function position(text) {
  const items = text.split('\n').filter((l) => /^\s*(\d+[.)]|[-*•]|#{2,4})\s+/.test(l));
  const i = items.findIndex((l) => nameRx.test(l));
  return { pos: i < 0 ? null : i + 1, listLength: items.length };
}

function score(p, r) {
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
  };
}

const rows = [];
await Promise.all(engines.map(async (e) => {
  const P = PROVIDERS[e];
  for (const p of prompts) for (let n = 0; n < runs; n++) {
    const t = Date.now();
    try {
      const r = await P.ask(p.prompt, p);
      const s = score(p, r);
      rows.push({ engine: e, model: P.model(), id: p.id, tier: p.tier, run: n, ms: Date.now() - t, ...s, queries: r.queries, citations: r.citations, text: r.text });
      process.stdout.write(s.mentioned || s.retrievedOwn ? '●' : '·');
    } catch (err) {
      rows.push({ engine: e, model: P.model(), id: p.id, tier: p.tier, run: n, error: String(err).slice(0, 400) });
      process.stdout.write('✗');
    }
  }
}));
console.log('\n');

/* ---------- summary ---------- */
const ok = rows.filter((r) => !r.error);
const rate = (xs, f) => (xs.length ? xs.filter(f).length / xs.length : null);
const pct = (x) => (x == null ? '  — ' : `${Math.round(x * 100)}%`.padStart(4));
const summary = { engines: {}, tiers: {}, overall: {} };
for (const t of Object.keys(panel.tiers)) {
  const xs = ok.filter((r) => r.tier === t);
  if (!xs.length) continue;
  summary.tiers[t] = { visible: rate(xs, (r) => r.mentioned || r.citedOwn), mentioned: rate(xs, (r) => r.mentioned), citedOwn: rate(xs, (r) => r.citedOwn), n: xs.length };
}
for (const e of engines) {
  summary.engines[e] = {};
  for (const t of Object.keys(panel.tiers)) {
    const xs = ok.filter((r) => r.engine === e && r.tier === t);
    if (xs.length) summary.engines[e][t] = PROVIDERS[e].search ? rate(xs, (r) => r.retrievedOwn) : rate(xs, (r) => r.mentioned || r.citedOwn);
  }
}
const ent = ok.filter((r) => r.factRecall != null);
summary.overall = {
  visibility: rate(ok, (r) => r.mentioned || r.citedOwn || (PROVIDERS[r.engine].search && r.retrievedOwn)),
  unbrandedVisibility: rate(ok.filter((r) => r.tier !== 'entity'), (r) => r.mentioned || r.citedOwn || (PROVIDERS[r.engine].search && r.retrievedOwn)),
  entityFactRecall: ent.length ? ent.reduce((s, r) => s + r.factRecall, 0) / ent.length : null,
  errors: rows.length - ok.length, calls: rows.length,
};

console.log('Visible = named in the answer, or one of your pages cited (answer engines) / returned (search engines).\n');
console.log(`  ${'engine'.padEnd(12)} ${Object.keys(panel.tiers).map((t) => t.padStart(11)).join('')}`);
for (const [e, v] of Object.entries(summary.engines)) console.log(`  ${e.padEnd(12)} ${Object.keys(panel.tiers).map((t) => pct(v[t]).padStart(11)).join('')}`);
console.log(`\n  overall visibility ${pct(summary.overall.visibility)} · unbranded ${pct(summary.overall.unbrandedVisibility)} · entity fact recall ${pct(summary.overall.entityFactRecall)} · ${summary.overall.errors} errors`);

/* ---------- what the engines searched for, and who they cited instead ---------- */
const qcount = new Map();
for (const r of ok.filter((r) => !PROVIDERS[r.engine].search)) for (const q of r.queries) qcount.set(q.toLowerCase(), (qcount.get(q.toLowerCase()) || 0) + 1);
const dcount = new Map();
for (const r of ok) for (const c of r.citations) { const d = host(c.url).split('/')[0]; dcount.set(d, (dcount.get(d) || 0) + 1); }
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
const md = [
  `# Probe ${new Date().toISOString()}`, '',
  '## Searches the engines ran (query fan-out)', '', 'Use these phrases to decide what the site and profiles need to say.', '',
  ...top(qcount, 80).map(([q, n]) => `- ${q}${n > 1 ? ` (×${n})` : ''}`), '',
  '## Domains cited', '', ...top(dcount, 40).map(([d, n]) => `- ${d} (${n})`), '',
  '## Misses on entity prompts (facts the answer left out)', '',
  ...ent.filter((r) => r.factRecall < 1).map((r) => `- ${r.engine} ${r.id}: recall ${Math.round(r.factRecall * 100)}%`),
];
const path = save('probe', { base: cfg.site, summary: { score: Math.round((summary.overall.visibility ?? 0) * 100), ...summary.overall, tiers: summary.tiers, engines: summary.engines }, rows });
writeFileSync(path.replace(/\.json$/, '-queries.md'), md.join('\n'));
console.log(`\nSaved ${path}\n      ${path.replace(/\.json$/, '-queries.md')}`);

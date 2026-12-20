#!/usr/bin/env node
/* AI-visibility probe: run the prompt panel through the search APIs with a key in seo/.env and measure whether you show up.
   Free engines by default (Gemini, Exa, Brave). Paid answer engines (OpenAI, Claude, Perplexity) only with --paid or --only.
   For ChatGPT and Claude, the apps you already pay for are the better probe: see manual.mjs.
   node probe.mjs                          all prompts, free engines, 1 run each
   node probe.mjs --runs 3                 repeat each prompt (answers vary run to run; mention RATE is the metric)
   node probe.mjs --tier entity,niche      only some tiers
   node probe.mjs --only gemini,exa        only some engines (naming a paid engine turns it on)
   node probe.mjs --paid                   add every paid engine that has a key
   node probe.mjs --dry                    show what would run and the call count, then stop */
import { writeFileSync } from 'node:fs';
import { loadEnv, save } from './lib/runs.mjs';
import { cfg, panel, host, score } from './lib/score.mjs';
loadEnv();
const { PROVIDERS, available } = await import('./lib/providers.mjs');

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const runs = +arg('runs', 1);
const tiers = arg('tier', '')?.split(',').filter(Boolean);
const only = arg('only', '')?.split(',').filter(Boolean);
const engines = only.length ? available(true).filter((e) => only.includes(e)) : available(process.argv.includes('--paid'));
const prompts = panel.prompts.filter((p) => !tiers.length || tiers.includes(p.tier));

if (!engines.length) {
  console.log('No engine keys found. Copy seo/.env.example to seo/.env and add GEMINI_API_KEY, EXA_API_KEY or BRAVE_API_KEY.');
  process.exit(1);
}
console.log(`Engines: ${engines.join(', ')}  ·  ${prompts.length} prompts × ${runs} run(s) = ${engines.length * prompts.length * runs} calls`);
if (process.argv.includes('--dry')) process.exit(0);

const rows = [];
const off = new Set();
await Promise.all(engines.map(async (e) => {
  const P = PROVIDERS[e];
  for (const p of prompts) for (let n = 0; n < runs; n++) {
    if (off.has(e)) continue;
    const t = Date.now();
    try {
      const r = await P.ask(p.prompt, p);
      const s = score(p, r);
      rows.push({ engine: e, model: P.model(), id: p.id, tier: p.tier, run: n, ms: Date.now() - t, ...s, queries: r.queries, citations: r.citations, text: r.text });
      process.stdout.write(s.mentioned || s.retrievedOwn ? '●' : '·');
    } catch (err) {
      /* a quota refusal won't clear mid-run: drop the engine instead of failing every call (Gemini's free tier refuses
         Google Search grounding; turning on billing for the key's project lifts it) */
      if (/\b429\b[\s\S]*quota/i.test(String(err))) { off.add(e); console.log(`\n${e}: quota refused (${String(err).slice(0, 120)}…); skipped this run`); continue; }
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
for (const e of engines.filter((x) => !off.has(x))) {
  summary.engines[e] = {};
  for (const t of Object.keys(panel.tiers)) {
    const xs = ok.filter((r) => r.engine === e && r.tier === t);
    if (xs.length) summary.engines[e][t] = PROVIDERS[e].search ? rate(xs, (r) => r.retrievedOwn) : rate(xs, (r) => r.mentioned || r.citedOwn);
  }
}
const ent = ok.filter((r) => r.factRecall != null && !PROVIDERS[r.engine].search); /* fact recall needs a written answer, not a result list */
summary.overall = {
  visibility: rate(ok, (r) => r.mentioned || r.citedOwn || (PROVIDERS[r.engine].search && r.retrievedOwn)),
  unbrandedVisibility: rate(ok.filter((r) => r.tier !== 'entity'), (r) => r.mentioned || r.citedOwn || (PROVIDERS[r.engine].search && r.retrievedOwn)),
  entityFactRecall: ent.length ? ent.reduce((s, r) => s + r.factRecall, 0) / ent.length : null,
  errors: rows.length - ok.length, calls: rows.length,
};

console.log('Visible = named in the answer, or one of your pages cited (answer engines) / returned (search engines).\n');
console.log(`  ${'engine'.padEnd(12)} ${Object.keys(panel.tiers).map((t) => t.padStart(13)).join('')}`);
for (const [e, v] of Object.entries(summary.engines)) console.log(`  ${e.padEnd(12)} ${Object.keys(panel.tiers).map((t) => pct(v[t]).padStart(13)).join('')}`);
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

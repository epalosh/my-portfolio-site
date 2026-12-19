#!/usr/bin/env node
/* The scoreboard: every run so far, oldest first, so a change can be read against the runs before it. */
import { history } from './lib/runs.mjs';

const h = history();
if (!h.length) { console.log('No runs yet. Start with: node audit.mjs'); process.exit(0); }
const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
for (const kind of ['audit', 'comprehend', 'probe', 'manual']) {
  const xs = h.filter((r) => r.kind === kind);
  if (!xs.length) continue;
  console.log(`\n${kind}`);
  for (const r of xs) {
    const extra = kind === 'probe' ? `visible ${pct(r.visibility)} · unbranded ${pct(r.unbrandedVisibility)} · entity recall ${pct(r.entityFactRecall)} · ${r.calls} calls`
      : kind === 'manual' ? `${r.id} ${r.tier} · named ${r.mentioned ? `yes${r.pos ? ` (#${r.pos})` : ''}` : 'no'} · cited ${r.citedOwn ? 'yes' : 'no'}${r.factRecall != null ? ` · facts ${pct(r.factRecall)}` : ''} · ${r.searches} searches`
      : kind === 'comprehend' ? `recall ${pct(r.recall)} · fit ${r.fit?.toFixed(1)} · roles described ${pct(r.detail)} · ${r.words} words`
      : '';
    const bar = '█'.repeat(Math.round((r.score ?? 0) / 5)).padEnd(20, '░');
    console.log(`  ${r.at.slice(0, 16).replace('T', ' ')}  ${(r.commit || '').padEnd(8)} ${bar} ${String(r.score).padStart(3)}  ${(r.base || '').replace(/^https?:\/\//, '').padEnd(24)} ${extra}`);
  }
}
console.log('');

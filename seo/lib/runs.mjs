/* Every run is kept: runs/<YYYY-MM-DD>/<kind>-<HHMMSS>.json, plus one summary line per run in runs/history.jsonl,
   which report.mjs charts over time. */
import { mkdirSync, writeFileSync, appendFileSync, readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const root = new URL('../runs/', import.meta.url);

export function save(kind, data) {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const time = now.toISOString().slice(11, 23).replace(/[:.]/g, ''); /* HHMMSSmmm: two saves in one second stay apart */
  let commit = '';
  try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  mkdirSync(new URL(`${day}/`, root), { recursive: true });
  const file = new URL(`${day}/${kind}-${time}.json`, root);
  const record = { kind, at: now.toISOString(), commit, ...data };
  writeFileSync(file, JSON.stringify(record, null, 2));
  const summary = { kind, at: record.at, commit, base: data.base, ...(data.summary ?? { score: data.score }) };
  appendFileSync(new URL('history.jsonl', root), JSON.stringify(summary) + '\n');
  return file.pathname;
}

export function history() {
  const f = new URL('history.jsonl', root);
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

/* minimal .env loader (seo/.env, never committed) */
export function loadEnv() {
  const f = new URL('../.env', import.meta.url);
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

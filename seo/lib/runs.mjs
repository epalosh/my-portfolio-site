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

/* minimal .env loader (seo/.env, never committed). In a git worktree without its own seo/.env, the main checkout's is
   used, so keys live in one place and outlive worktrees. */
export function loadEnv() {
  let f = new URL('../.env', import.meta.url);
  if (!existsSync(f)) {
    try {
      const common = execSync('git rev-parse --path-format=absolute --git-common-dir', { cwd: new URL('..', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      f = new URL(`file://${common.replace(/\/\.git\/?$/, '')}/seo/.env`);
    } catch { return; }
  }
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]]) continue;
    /* KEY="value" keeps everything inside the quotes; KEY=value   # note drops the trailing comment */
    const q = m[2].match(/^(["'])(.*)\1/);
    const v = q ? q[2] : m[2].replace(/(^|\s)#.*$/, '').trim();
    if (v) process.env[m[1]] = v;
  }
}

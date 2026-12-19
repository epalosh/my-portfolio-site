#!/usr/bin/env node
/* Pull the searches ChatGPT ran out of a saved conversation response, the "network tab" technique.
   In chatgpt.com: open DevTools → Network, ask your prompt, find the largest request to /backend-api/conversation/<id>,
   copy its response, save it to a file, then:   node fanout.mjs saved.json [more.json ...]
   Handles both formats seen in 2026: the old search_queries / search_model_queries fields, and the newer web.run
   tool-call lines such as  fast|new grad robotics software engineer|30|  (mid-August 2026 onward). */
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs';

const found = new Map();
const add = (q) => { q = q.trim(); if (q && q.length < 300) found.set(q, (found.get(q) || 0) + 1); };

for (const file of process.argv.slice(2)) {
  const raw = readFileSync(file, 'utf8');
  /* old format: JSON fields */
  for (const m of raw.matchAll(/"(?:search_model_queries|search_queries)"\s*:\s*(\[[^\]]*\]|\{[^}]*\})/g)) {
    try {
      const v = JSON.parse(m[1]);
      const qs = Array.isArray(v) ? v : v.queries ?? [];
      qs.forEach((q) => add(typeof q === 'string' ? q : q.q ?? q.query ?? ''));
    } catch {}
  }
  /* new format: type|query|recency|domain lines inside tool-call text (escaped inside JSON strings) */
  const text = raw.replace(/\\n/g, '\n').replace(/\\"/g, '"');
  for (const m of text.matchAll(/(?:^|[\s"\[,])(fast|product|business|image|news)\|([^|\n"]{2,250})\|/g)) add(m[2]);
}

if (!found.size) { console.log('No search queries found. Check that you saved the conversation response, not the request.'); process.exit(1); }
const list = [...found].sort((a, b) => b[1] - a[1]);
list.forEach(([q, n]) => console.log(`${n > 1 ? `×${n} ` : ''}${q}`));
mkdirSync(new URL('./runs/', import.meta.url), { recursive: true });
appendFileSync(new URL('./runs/chatgpt-fanout.txt', import.meta.url), list.map(([q]) => `${new Date().toISOString().slice(0, 10)}\t${q}`).join('\n') + '\n');
console.log(`\n${list.length} queries appended to runs/chatgpt-fanout.txt`);

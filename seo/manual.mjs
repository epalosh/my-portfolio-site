#!/usr/bin/env node
/* The manual probe: run the prompt panel in the ChatGPT and Claude you already pay for, then hand back what you
   copied. It is scored the same way as probe.mjs, and the searches the app ran (its query fan-out) are kept.
   node manual.mjs                         the setup steps and the prompt list
   node manual.mjs prompt <id>             copy one prompt to your clipboard
   node manual.mjs add <app> <id> [file]   score a capture (file, or stdin:  pbpaste | node manual.mjs add chatgpt e1)
   <app> is a label you choose: chatgpt, claude, chatgpt-phone, ... */
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { save } from './lib/runs.mjs';
import { panel, score } from './lib/score.mjs';
import { parseCapture } from './lib/conversation.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const byId = (id) => panel.prompts.find((p) => p.id === id) ?? (console.log(`No prompt "${id}". Ids: ${panel.prompts.map((p) => p.id).join(' ')}`), process.exit(1));

if (cmd === 'prompt') {
  const p = byId(rest[0]);
  execSync('pbcopy', { input: p.prompt });
  console.log(`Copied ${p.id} (${p.tier}): ${p.prompt}`);
} else if (cmd === 'add') {
  const [app, id, file] = rest;
  if (!app || !id) { console.log('Usage: node manual.mjs add <app> <prompt-id> [file]'); process.exit(1); }
  const p = byId(id);
  const raw = readFileSync(file ?? 0, 'utf8');
  const r = parseCapture(raw);
  if (!r.text) { console.log(`Found no answer in what was pasted (read as: ${r.app}). Copy the conversation response again, or the answer text.`); process.exit(1); }
  if (r.partial) console.log('\n  ⚠ copied while the answer was still being written: reload once it has finished and copy again for the full answer');
  const s = score(p, r);
  const visible = s.mentioned || s.citedOwn;
  console.log(`\n${app} · ${p.id} (${p.tier}) · read as ${r.app}`);
  console.log(`  named ${s.mentioned ? `yes${s.pos && /niche|broad/.test(p.tier) ? `, item ${s.pos} of ${s.listLength}` : ''}` : 'no'} · your pages cited ${s.citedOwn ? s.citedKinds.join(', ') : 'no'}${s.factRecall != null ? ` · facts ${Math.round(s.factRecall * 100)}% (missed: ${s.factMisses.join(', ') || 'none'})` : ''}`);
  if (r.queries.length) { console.log(`\n  Searches it ran (${r.queries.length}):`); r.queries.forEach((q) => console.log(`   · ${q}`)); }
  else if (r.app === 'text') console.log('\n  (answer text only: copy the conversation response from the Network tab to see its searches)');
  const cited = [...new Set(r.citations.map((c) => { try { return new URL(c.url).hostname.replace(/^www\./, ''); } catch { return null; } }).filter(Boolean))];
  if (cited.length) console.log(`\n  Sources cited: ${cited.slice(0, 15).join(', ')}`);
  mkdirSync(new URL('./runs/', import.meta.url), { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  if (r.queries.length) appendFileSync(new URL('./runs/searches.txt', import.meta.url), r.queries.map((q) => `${day}\t${app}\t${p.id}\t${q}`).join('\n') + '\n');
  const path = save('manual', {
    base: app, summary: { score: visible ? 100 : 0, app, id: p.id, tier: p.tier, mentioned: s.mentioned, citedOwn: s.citedOwn, pos: s.pos, factRecall: s.factRecall, searches: r.queries.length },
    app, prompt: p, read: r.app, ...s, queries: r.queries, citations: r.citations, results: r.results, text: r.text,
  });
  console.log(`\n  saved ${path}`);
} else {
  const ids = (t) => panel.prompts.filter((p) => p.tier === t);
  console.log(`MANUAL PROBE: the panel in your own ChatGPT and Claude. Each prompt in its own new chat, web search on.

Once per session
  ChatGPT (chatgpt.com)  Settings → Personalization: turn memory and chat-history reference off for the session (it
                         knows you, a recruiter's ChatGPT doesn't). Turn them back on afterwards.
  Claude (claude.ai)     Settings: turn memory and chat search off for the session. Turn on Web search in the chat's
                         tools menu.
  Both                   Open DevTools (⌥⌘I) → Network tab, and leave it open.

For each prompt
  1. Copy it: node manual.mjs prompt <id>   (or ask Claude Code to). New chat, paste, send, wait for the full answer.
  2. Reload the page (⌘R). In Network, type the filter:
       ChatGPT: backend-api/conversation      pick the one ending in the chat's id
       Claude:  the chat's id                pick chat_conversations/<id>?tree=True, Copy URL, open it in a new tab with
                                              &render_all_tools=true added (or ask Claude Code for it), ⌘A ⌘C
  3. Right-click it → Copy → Copy response.
  4. Run: pbpaste | node manual.mjs add <chatgpt|claude> <id>   (or tell Claude Code "chatgpt e1", and it runs this).
  Asked in the phone or desktop app? Open the same chat on the website afterwards and do steps 2–4. Or copy just the
  answer text with the app's copy button: it scores the answer, without its searches.

Prompts (start with entity, then attribution; niche and broad matter more but move slowly)`);
  for (const t of Object.keys(panel.tiers)) {
    console.log(`\n  ${t}: ${panel.tiers[t]}`);
    for (const p of ids(t)) console.log(`    ${p.id}  ${p.prompt}`);
  }
  console.log('');
}

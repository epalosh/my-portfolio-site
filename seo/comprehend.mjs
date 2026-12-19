#!/usr/bin/env node
/* Comprehension test, the fast inner loop: give a model exactly what a crawler gets from the site (visible text, JSON-LD
   and llms.txt, no JavaScript) and have it read the page as a recruiter's sourcing agent would. Grades what it
   understood against config.json's answer key. Works on a local build, so a change can be checked before it ships.
   node comprehend.mjs [url]     default: the live site   (needs ANTHROPIC_API_KEY in seo/.env) */
import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { BOTS, get, read } from './lib/page.mjs';
import { loadEnv, save } from './lib/runs.mjs';
loadEnv();

const cfg = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
const base = (process.argv[2] || cfg.site).replace(/\/$/, '');
if (!process.env.ANTHROPIC_API_KEY) { console.log('Needs ANTHROPIC_API_KEY in seo/.env'); process.exit(1); }

const home = read((await get(base + '/', BOTS.GPTBot)).body);
const llms = await get(base + '/llms.txt', BOTS.GPTBot);
const corpus = [
  `URL: ${base}/`, `TITLE: ${home.title}`, `DESCRIPTION: ${home.meta.description ?? ''}`, '',
  'VISIBLE TEXT:', home.text, '',
  home.jsonld.length ? `JSON-LD:\n${JSON.stringify(home.jsonld)}` : 'JSON-LD: none', '',
  llms.status === 200 && !/<html/i.test(llms.body) ? `LLMS.TXT:\n${llms.body}` : 'LLMS.TXT: none',
].join('\n');

const roles = cfg.targetRoles;
const schema = {
  type: 'object', additionalProperties: false,
  required: ['summary', 'school', 'degree', 'graduation', 'location', 'experience', 'projects', 'skills', 'seniority', 'fit', 'queries', 'missing'],
  properties: {
    summary: { type: 'string', description: 'Two sentences a recruiter would write about this candidate.' },
    school: { type: 'string' }, degree: { type: 'string' }, graduation: { type: 'string' }, location: { type: 'string', description: 'Where they are or want to work; "unknown" if not stated.' },
    experience: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['company', 'role', 'when', 'what'], properties: { company: { type: 'string' }, role: { type: 'string' }, when: { type: 'string' }, what: { type: 'string', description: 'What they did there, only as stated; "not stated" if absent.' } } } },
    projects: { type: 'array', items: { type: 'string' } },
    skills: { type: 'array', items: { type: 'string' }, description: 'Concrete technical skills evidenced on the page.' },
    seniority: { type: 'string' },
    fit: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['role', 'score', 'why'], properties: { role: { type: 'string' }, score: { type: 'integer', description: '1-10: how confidently you would source this candidate for the role from this page alone.' }, why: { type: 'string' } } } },
    queries: { type: 'array', items: { type: 'string' }, description: '10 searches a recruiter might run for which this page is a strong match.' },
    missing: { type: 'array', items: { type: 'string' }, description: 'What a recruiter would want to know that the page does not say.' },
  },
};

/* endpoint pinned: an ANTHROPIC_BASE_URL inherited from the shell (e.g. a coding agent's proxy) must never receive this key */
const client = new Anthropic({ baseURL: 'https://api.anthropic.com' });
const r = await client.messages.create({
  model: process.env.ANTHROPIC_MODEL || 'claude-opus-5-5', max_tokens: 16000,
  system: 'You are the candidate-research step of a recruiting agent. Read only the material given. Never use outside knowledge and never guess: if something is not in the material, say "not stated".',
  messages: [{ role: 'user', content: `Material fetched from a candidate's personal website:\n\n<material>\n${corpus}\n</material>\n\nExtract the candidate profile. Score fit for each of these roles: ${roles.map((x) => `"${x}"`).join(', ')}.` }],
  output_config: { format: { type: 'json_schema', schema } },
});
if (r.stop_reason === 'refusal') { console.log('Declined:', r.stop_details); process.exit(1); }
const out = JSON.parse(r.content.find((b) => b.type === 'text').text);

const blob = JSON.stringify(out).toLowerCase();
const facts = Object.entries(cfg.facts).filter(([k]) => !k.startsWith('_')).map(([k, f]) => ({ k, expect: f.expect, hit: new RegExp(f.match, 'i').test(blob) }));
const recall = facts.filter((f) => f.hit).length / facts.length;
const fit = out.fit.reduce((s, f) => s + f.score, 0) / out.fit.length;
const detail = out.experience.filter((e) => !/not stated/i.test(e.what)).length / Math.max(1, out.experience.length);

console.log(`\nComprehension of ${base}\n`);
console.log(`  fact recall      ${Math.round(recall * 100)}%   (${facts.filter((f) => !f.hit).map((f) => f.k).join(', ') || 'all found'})`);
console.log(`  mean role fit    ${fit.toFixed(1)} / 10`);
console.log(`  roles described  ${Math.round(detail * 100)}%   (share of jobs where the page says what you did)`);
console.log(`  words read       ${home.words}\n`);
console.log(`  ${out.summary}\n`);
for (const f of out.fit) console.log(`  ${String(f.score).padStart(2)}  ${f.role}  — ${f.why}`);
console.log('\n  Searches this page would win:'); out.queries.forEach((q) => console.log(`   · ${q}`));
console.log('\n  What a recruiter could not find:'); out.missing.forEach((q) => console.log(`   · ${q}`));

const score = Math.round(100 * (0.4 * recall + 0.4 * (fit / 10) + 0.2 * detail));
const path = save('comprehend', { base, summary: { score, recall, fit, detail, words: home.words }, facts, profile: out });
console.log(`\n  score ${score}/100   saved ${path}`);

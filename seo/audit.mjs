#!/usr/bin/env node
/* Technical + machine-readability audit. Free, no API keys, runs in seconds.
   node audit.mjs                       audit the live site
   node audit.mjs http://localhost:3000 audit a local build (apex/redirect checks are skipped) */
import { readFileSync } from 'node:fs';
import { BOTS, get, read, parseRobots, allowed, findType } from './lib/page.mjs';
import { save } from './lib/runs.mjs';

const cfg = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
const base = (process.argv[2] || cfg.site).replace(/\/$/, '');
const local = !base.startsWith(cfg.site);
const checks = [];
/* weight: how much the check matters for being found (3 = blocks discovery, 1 = polish) */
const check = (area, name, pass, weight, detail = '') => checks.push({ area, name, pass: pass === true ? 'pass' : pass === false ? 'fail' : pass, weight, detail });

const home = await get(base + '/', BOTS.Googlebot);
const page = read(home.body);

/* ---------- crawl access ---------- */
check('crawl', 'Home page returns 200 to Googlebot', home.status === 200, 3, `${home.status} in ${home.ms}ms`);
const robotsRes = await get(base + '/robots.txt');
const robotsOk = robotsRes.status === 200 && !/<html/i.test(robotsRes.body);
check('crawl', 'robots.txt exists', robotsOk, 2, `${robotsRes.status}`);
const robots = parseRobots(robotsOk ? robotsRes.body : '');
check('crawl', 'robots.txt points to the sitemap', robots.sitemaps.length > 0, 1, robots.sitemaps.join(' '));
const botRows = [];
for (const [bot, ua] of Object.entries(BOTS)) {
  const rule = allowed(robots, bot, '/');
  const res = bot === 'Google-Extended' ? { status: '—' } : await get(base + '/', ua);
  const fetched = res.status === '—' || res.status === 200;
  const sameText = res.body ? read(res.body).words >= page.words * 0.9 : true;
  botRows.push({ bot, robots: rule.allowed ? 'allow' : 'BLOCK', via: rule.via, http: res.status, sameContent: sameText });
  check('crawl', `${bot} may crawl and gets the page`, rule.allowed && fetched && sameText, bot.match(/Googlebot|Bingbot|OAI-Search|Claude-Search|PerplexityBot|ExaSearchBot/) ? 3 : 1, `robots ${rule.allowed ? 'allow' : 'block'}, http ${res.status}`);
}
const sm = await get(base + '/sitemap.xml');
const smOk = sm.status === 200 && /<urlset/.test(sm.body);
check('crawl', 'sitemap.xml exists and lists the home page', smOk && sm.body.includes(cfg.site), 2, `${sm.status}`);
if (!local) {
  const apex = await get(cfg.apex + '/', BOTS.Googlebot, 'manual');
  check('crawl', 'Apex domain redirects permanently (301/308) to www', [301, 308].includes(apex.status), 2, `${apex.status} → ${apex.headers.location ?? ''}`);
}
const stats = await get(base + '/stats');
const statsNoindex = /noindex/i.test(read(stats.body).robotsMeta ?? '') || /noindex/i.test(stats.headers['x-robots-tag'] ?? '');
check('crawl', '/stats (utility page) is noindex', statsNoindex, 1);

/* ---------- metadata ---------- */
check('meta', 'Title contains the name', page.title.toLowerCase().includes(cfg.name.toLowerCase()), 3, page.title);
check('meta', 'Title is 30–60 characters', page.title.length >= 30 && page.title.length <= 60 ? true : 'warn', 1, `${page.title.length} chars`);
const desc = page.meta.description ?? '';
check('meta', 'Meta description is 70–160 characters', desc.length >= 70 && desc.length <= 160 ? true : desc ? 'warn' : false, 1, `${desc.length} chars`);
check('meta', 'Meta description contains the name', desc.toLowerCase().includes(cfg.name.toLowerCase()) ? true : 'warn', 1);
check('meta', 'Canonical URL set to the home page', page.canonical ? page.canonical.replace(/\/$/, '') === cfg.site : false, 2, page.canonical ?? 'none');
check('meta', 'Open Graph image present', !!page.meta['og:image'], 1);
check('meta', 'Page is not noindex', !/noindex/i.test(page.robotsMeta ?? ''), 3);

/* ---------- structured data ---------- */
check('schema', 'JSON-LD present and parses', page.jsonld.length > 0 && !page.jsonld.some((j) => j.__parseError), 2, `${page.jsonld.length} block(s)`);
const persons = findType(page.jsonld, 'Person');
const p = persons.find((x) => (x.name || '').includes(cfg.name)) || {};
check('schema', 'ProfilePage whose mainEntity is the Person', findType(page.jsonld, 'ProfilePage').some((x) => x.mainEntity), 2);
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const sameAs = arr(p.sameAs).map(String);
for (const [k, w, ok] of [
  ['name', 1, !!p.name], ['url', 1, !!p.url], ['image', 1, !!p.image], ['jobTitle', 1, !!p.jobTitle], ['description', 1, !!p.description],
  ['sameAs ⊇ LinkedIn + GitHub', 2, sameAs.some((s) => s.includes('linkedin.com')) && sameAs.some((s) => s.includes('github.com'))],
  ['alumniOf (school)', 1, arr(p.alumniOf).length > 0], ['knowsAbout (skills)', 1, arr(p.knowsAbout).length >= 5],
  ['worksFor / hasOccupation', 1, arr(p.worksFor).length > 0 || arr(p.hasOccupation).length > 0],
  ['work history (roles under alumniOf / worksFor)', 1, [...arr(p.alumniOf), ...arr(p.worksFor)].filter((x) => x['@type'] === 'OrganizationRole').length >= 3],
]) check('schema', `Person.${k}`, ok, w);

/* ---------- content as a crawler reads it ---------- */
const h1 = page.headings.filter((h) => h.level === 1);
check('content', 'Exactly one h1, containing the name', h1.length === 1 && h1[0].text.includes(cfg.name), 2, h1.map((h) => h.text).join(' | '));
const seen = new Map(); page.headings.forEach((h) => seen.set(h.text, (seen.get(h.text) || 0) + 1));
const dupes = [...seen].filter(([, n]) => n > 1).map(([t]) => t);
check('content', 'No duplicated headings (phone + desktop copies)', dupes.length ? 'warn' : true, 1, dupes.slice(0, 6).join(' | '));
check('content', 'Crawler-visible text ≥ 600 words', page.words >= 600 ? true : page.words >= 300 ? 'warn' : false, 3, `${page.words} words`);
check('content', 'Every image has alt text', page.images.every((i) => i.alt !== null) ? true : 'warn', 1, `${page.images.filter((i) => i.alt === null).length} missing`);
const hay = page.text.toLowerCase() + ' ' + JSON.stringify(page.jsonld).toLowerCase();
const vocab = {};
for (const [group, terms] of Object.entries(cfg.vocabulary)) if (!group.startsWith('_')) vocab[group] = terms.map((t) => ({ t, on: hay.includes(t.toLowerCase()) }));
const all = Object.values(vocab).flat();
const cover = all.filter((x) => x.on).length / all.length;
check('content', 'Target vocabulary coverage ≥ 70% (page text + JSON-LD)', cover >= 0.7 ? true : cover >= 0.4 ? 'warn' : false, 3, `${Math.round(cover * 100)}%`);
for (const prof of ['linkedin.com/in/', 'github.com/']) check('content', `Links to ${prof.split('.')[0]} profile`, page.links.some((l) => l.href.includes(prof)), 2);

/* ---------- agent files ---------- */
const llms = await get(base + '/llms.txt');
const llmsOk = llms.status === 200 && !/<html/i.test(llms.body) && llms.body.includes(cfg.name);
check('agents', '/llms.txt exists and names you', llmsOk, 1, `${llms.status}`);

/* ---------- score ---------- */
const val = { pass: 1, warn: 0.5, fail: 0 };
const total = checks.reduce((s, c) => s + c.weight, 0);
const score = Math.round((100 * checks.reduce((s, c) => s + c.weight * val[c.pass], 0)) / total);
const byArea = {};
for (const c of checks) { const a = (byArea[c.area] ??= { got: 0, of: 0 }); a.got += c.weight * val[c.pass]; a.of += c.weight; }

const icon = { pass: '✓', warn: '~', fail: '✗' };
console.log(`\nAudit of ${base}  —  score ${score}/100\n`);
for (const [a, v] of Object.entries(byArea)) console.log(`  ${a.padEnd(8)} ${Math.round((100 * v.got) / v.of)}%`);
console.log('');
for (const c of checks) console.log(`  ${icon[c.pass]} [${c.area}] ${c.name}${c.detail ? `  — ${c.detail}` : ''}`);
console.log('\nVocabulary (✓ on the page or in JSON-LD, · missing — add only what is true):');
for (const [g, xs] of Object.entries(vocab)) console.log(`  ${g.padEnd(9)} ${xs.map((x) => (x.on ? '✓' : '·') + x.t).join('  ')}`);

const path = save('audit', { base, score, byArea, checks, bots: botRows, vocabulary: vocab, words: page.words, title: page.title, description: desc });
console.log(`\nSaved ${path}`);

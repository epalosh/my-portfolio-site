/* Fetch a page the way a crawler does (no JavaScript) and pull out what a crawler can read. */

export const BOTS = {
  /* search indexes */
  Googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  Bingbot: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  /* AI search / answer engines (fetch pages to cite them) */
  'OAI-SearchBot': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
  'ChatGPT-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  'Claude-SearchBot': 'Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)',
  'Claude-User': 'Mozilla/5.0 (compatible; Claude-User/1.0; +https://www.anthropic.com)',
  PerplexityBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
  'Perplexity-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
  /* model training (what ends up in the weights) */
  GPTBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.1; +https://openai.com/gptbot)',
  ClaudeBot: 'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  CCBot: 'CCBot/2.0 (https://commoncrawl.org/faq/)',
  'Google-Extended': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Applebot-Extended': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 (Applebot/0.1)',
  /* agent search indexes */
  ExaSearchBot: 'Mozilla/5.0 (compatible; ExaSearchBot/1.0; +https://crawler.exa.ai/)',
  ShapBot: 'Mozilla/5.0 (compatible; ShapBot/1.0; +https://parallel.ai)',
};

export async function get(url, ua = BOTS.Googlebot, redirect = 'follow') {
  const t = Date.now();
  try {
    const r = await fetch(url, { headers: { 'user-agent': ua, accept: 'text/html,*/*' }, redirect });
    const body = await r.text();
    return { url, status: r.status, headers: Object.fromEntries(r.headers), body, ms: Date.now() - t, finalUrl: r.url };
  } catch (e) {
    return { url, status: 0, headers: {}, body: '', ms: Date.now() - t, error: String(e) };
  }
}

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

const strip = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/* Everything a non-JavaScript reader gets from the HTML. aria-hidden subtrees are dropped from the text, as a
   screen reader (and most text extractors that respect it) would. */
export function read(html) {
  const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
  const meta = {};
  for (const m of head.matchAll(/<meta\s+([^>]+?)\/?>/gi)) {
    const a = Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((x) => [x[1].toLowerCase(), decode(x[2])]));
    const k = a.name || a.property;
    if (k && a.content != null) meta[k.toLowerCase()] = a.content;
  }
  const title = strip((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || ['', ''])[1]);
  const canonical = (head.match(/<link[^>]+rel="canonical"[^>]*>/i) || [''])[0].match(/href="([^"]+)"/)?.[1] ?? null;
  const robotsMeta = meta.robots ?? null;

  const jsonld = [];
  for (const m of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { jsonld.push(JSON.parse(m[1])); } catch (e) { jsonld.push({ __parseError: String(e) }); }
  }

  let body = (html.match(/<body[\s\S]*<\/body>/i) || [html])[0];
  body = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>|<svg[\s\S]*?<\/svg>/gi, ' ');
  const headings = [...body.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => ({ level: +m[1][1], text: strip(m[2]) }));
  const links = [...body.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: decode(m[1]), text: strip(m[2]) }));
  const images = [...body.matchAll(/<img\b([^>]*)>/gi)].map((m) => ({ alt: m[1].match(/alt="([^"]*)"/)?.[1] ?? null, src: m[1].match(/src="([^"]*)"/)?.[1] ?? '' }));
  const text = strip(dropHidden(body));
  return { title, meta, canonical, robotsMeta, jsonld, headings, links, images, text, words: text.split(/\s+/).filter(Boolean).length };
}

/* remove elements marked aria-hidden="true" (tracks nesting of the same tag) */
function dropHidden(html) {
  let out = html, guard = 0;
  const re = /<(\w+)\b[^>]*aria-hidden="true"[^>]*>/i;
  for (let m = out.match(re); m && guard < 2000; m = out.match(re), guard++) {
    const tag = m[1].toLowerCase(), start = m.index;
    let depth = 0, end = -1;
    for (const t of out.slice(start).matchAll(new RegExp(`<${tag}\\b|</${tag}>`, 'gi'))) {
      depth += t[0].startsWith('</') ? -1 : 1;
      if (depth === 0) { end = start + t.index + t[0].length; break; }
    }
    out = end < 0 ? out.slice(0, start) + out.slice(start + m[0].length) : out.slice(0, start) + ' ' + out.slice(end);
  }
  return out;
}

/* ---------- robots.txt ---------- */
export function parseRobots(txt) {
  const groups = []; let cur = null, lastWasUA = false; const sitemaps = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...rest] = line.split(':'); const key = k.trim().toLowerCase(); const val = rest.join(':').trim();
    if (key === 'user-agent') { if (!lastWasUA || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); lastWasUA = true; continue; }
    lastWasUA = false;
    if (key === 'sitemap') sitemaps.push(val);
    else if ((key === 'allow' || key === 'disallow') && cur) cur.rules.push({ allow: key === 'allow', path: val });
  }
  return { groups, sitemaps };
}

/* Is `path` allowed for `bot`? Most specific matching group wins; within it, the longest matching rule wins. */
export function allowed(robots, bot, path = '/') {
  const name = bot.toLowerCase();
  let group = robots.groups.find((g) => g.agents.includes(name)) || robots.groups.find((g) => g.agents.some((a) => a !== '*' && name.startsWith(a)));
  if (!group) group = robots.groups.find((g) => g.agents.includes('*'));
  if (!group) return { allowed: true, via: 'no rules' };
  let best = null;
  for (const r of group.rules) {
    if (r.path === '') { if (!r.allow) continue; }
    const rx = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (rx.test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return { allowed: best ? best.allow : true, via: `${group.agents.join(',')} ${best ? (best.allow ? 'Allow ' : 'Disallow ') + best.path : '(no matching rule)'}` };
}

/* ---------- structured data ---------- */
export function findType(jsonld, type) {
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(walk);
    const t = n['@type']; if (t === type || (Array.isArray(t) && t.includes(type))) out.push(n);
    Object.values(n).forEach(walk);
  };
  walk(jsonld);
  return out;
}

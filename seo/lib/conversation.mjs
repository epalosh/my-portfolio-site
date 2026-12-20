/* Reads what you copied out of your own ChatGPT or Claude: the conversation response from the browser's Network tab
   (chatgpt.com: GET /backend-api/conversation/<id>; claude.ai: GET .../chat_conversations/<id>?tree=True...), or just the
   answer text. Returns the probe's shape: { app, text, queries[], citations[{url,title}], results[{url,title}] }.
   These are the apps' internal formats, undocumented and liable to change: when a capture parses to nothing, look at
   the raw JSON and adjust here. */

const MARK = /[^]*/g; /* ChatGPT inline citation markers */
const PUA = /[-]/g;
const clean = (s) => s.replace(MARK, '').replace(PUA, '').replace(/<Cite\b[^>]*\/>/g, '').replace(/ +\n/g, '\n').trim();

/* every object anywhere under v for which test() holds */
function walk(v, test, out = []) {
  if (Array.isArray(v)) v.forEach((x) => walk(x, test, out));
  else if (v && typeof v === 'object') { if (test(v)) out.push(v); Object.values(v).forEach((x) => walk(x, test, out)); }
  return out;
}

/* every {url,title} object anywhere under v */
function links(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => links(x, out));
  else if (v && typeof v === 'object') {
    const url = typeof v.url === 'string' ? v.url : typeof v.uri === 'string' ? v.uri : null;
    if (url && /^https?:\/\//.test(url)) out.push({ url, title: String(v.title ?? v.attribution ?? '') });
    for (const [k, x] of Object.entries(v)) if (k !== 'url') links(x, out);
  }
  return out;
}
const dedupe = (xs) => [...new Map(xs.map((x) => [x.url, x])).values()];

/* ChatGPT's searches, in the three formats seen so far */
function chatgptQueries(raw) {
  const qs = [];
  for (const m of raw.matchAll(/"(?:search_model_queries|search_queries)"\s*:\s*(\[[^\]]*\]|\{[^}]*\})/g)) {
    try { const v = JSON.parse(m[1]); (Array.isArray(v) ? v : v.queries ?? []).forEach((q) => qs.push(typeof q === 'string' ? q : q.q ?? q.query ?? '')); } catch {}
  }
  const text = raw.replace(/\\n/g, '\n').replace(/\\"/g, '"');
  for (const m of text.matchAll(/"search_query"\s*:\s*\[([\s\S]*?)\]/g)) for (const q of m[1].matchAll(/"q"\s*:\s*"([^"]{2,250})"/g)) qs.push(q[1]);
  for (const m of text.matchAll(/(?:^|[\s"[,])(?:fast|product|business|image|news)\|([^|\n"]{2,250})\|/g)) qs.push(m[1]);
  return qs;
}

function chatgpt(j, raw) {
  /* the answer: the last assistant text message on the branch the page shows. Older responses carry a tree
     (mapping + current_node); newer ones (late 2026) a flat `messages` list in order. */
  const chain = [];
  if (j.mapping) for (let id = j.current_node; id && j.mapping[id]; id = j.mapping[id].parent) chain.unshift(j.mapping[id].message);
  else chain.push(...j.messages);
  const msgs = chain.filter(Boolean);
  const answer = [...msgs].reverse().find((m) => m.author?.role === 'assistant' && m.content?.content_type === 'text' && (m.recipient ?? 'all') === 'all' && m.content.parts?.some((p) => typeof p === 'string' && p.trim()));
  const meta = msgs.filter((m) => m.author?.role !== 'user').map((m) => m.metadata ?? {});
  /* newer format: citations are Cite/Link components of the rendered answer; searches are web_search steps in the
     reasoning, each with its queries and the sources it returned */
  const comps = walk(meta, (o) => o.componentName && o.state).filter((c) => /^(Cite|Link)$/.test(c.componentName));
  const steps = walk(meta, (o) => o.type === 'web_search' && Array.isArray(o.queries));
  return {
    app: 'chatgpt', partial: answer?.status === 'in_progress',
    text: clean((answer?.content.parts ?? []).filter((p) => typeof p === 'string').join('\n')),
    queries: [...new Set([...chatgptQueries(raw), ...steps.flatMap((s) => s.queries)])],
    citations: dedupe(meta.flatMap((m) => links([m.content_references, m.citations])).concat(links(comps.map((c) => c.state)))),
    results: dedupe(meta.flatMap((m) => links([m.search_result_groups, m.content_references, m.citations])).concat(links(steps.map((s) => s.resources)))),
  };
}

function claude(j) {
  const msgs = j.chat_messages ?? [];
  const last = [...msgs].reverse().find((m) => m.sender === 'assistant');
  const blocks = last?.content ?? [];
  const text = blocks.length ? blocks.filter((b) => b.type === 'text').map((b) => b.text).join('') : last?.text ?? '';
  const queries = blocks.filter((b) => b.type === 'tool_use' && /search/i.test(b.name ?? '')).map((b) => b.input?.query).filter(Boolean);
  return {
    app: 'claude', text: clean(text), queries,
    citations: dedupe(blocks.filter((b) => b.type === 'text').flatMap((b) => links(b.citations ?? []))),
    /* results come as {url,title} objects, or (late 2026) as text blocks of "title\nurl" pairs */
    results: dedupe([
      /* pages it opened (web fetch) */
      ...blocks.filter((b) => b.type === 'tool_use' && /fetch/i.test(b.name ?? '') && /^https?:/.test(b.input?.url ?? '')).map((b) => ({ url: b.input.url, title: 'opened' })),
      ...blocks.filter((b) => b.type === 'tool_result').flatMap((b) => [
      ...links(b.content ?? []),
      ...(Array.isArray(b.content) ? b.content : []).filter((c) => typeof c?.text === 'string')
        .flatMap((c) => [...c.text.matchAll(/(?:^|\n)([^\n]*)\nhttps?:\/\/(\S+)/g)].map((m) => ({ url: m[0].slice(m[0].indexOf('http')).trim(), title: m[1].trim() }))),
      ]),
    ]),
  };
}

export function parseCapture(raw) {
  let j = null;
  if (raw.trim().startsWith('{')) try { j = JSON.parse(raw); } catch {}
  if (j?.mapping || (Array.isArray(j?.messages) && 'conversation_id' in j)) return chatgpt(j, raw);
  if (j?.chat_messages) return claude(j);
  /* plain answer text (copied with the app's copy button): no searches, links only as written */
  const urls = [...raw.matchAll(/https?:\/\/[^\s)\]>"']+/g)].map((m) => ({ url: m[0].replace(/[.,;]$/, ''), title: '' }));
  return { app: 'text', text: clean(raw), queries: chatgptQueries(raw), citations: dedupe(urls), results: dedupe(urls) };
}

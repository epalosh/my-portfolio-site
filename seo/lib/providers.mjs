/* One adapter per engine. Each takes a prompt and returns the same shape:
     { text, queries[], citations[{url,title}], results[{url,title}] }
   text: the answer a person would read. queries: the searches the engine ran (its "query fan-out").
   citations: sources the answer cites. results: everything its searches returned (for plain search engines this is
   the whole answer). An engine whose key is missing is skipped; paid engines also need --paid. Models are overridable from .env. */
import Anthropic from '@anthropic-ai/sdk';

const env = (k, d) => process.env[k] || d;

async function post(url, body, headers) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}

/* ChatGPT search's API twin: the Responses API with the web_search tool. */
const openai = {
  key: 'OPENAI_API_KEY', paid: true,
  model: () => env('OPENAI_MODEL', 'gpt-5'),
  async ask(prompt) {
    const j = await post('https://api.openai.com/v1/responses', {
      model: this.model(), input: prompt, tools: [{ type: 'web_search' }], include: ['web_search_call.action.sources'],
    }, { authorization: `Bearer ${process.env.OPENAI_API_KEY}` });
    const out = { text: '', queries: [], citations: [], results: [] };
    for (const item of j.output ?? []) {
      if (item.type === 'web_search_call') {
        const a = item.action ?? {};
        if (a.query) out.queries.push(a.query);
        for (const q of a.queries ?? []) out.queries.push(q);
        for (const s of a.sources ?? []) if (s.url) out.results.push({ url: s.url, title: s.title ?? '' });
      }
      if (item.type === 'message') for (const c of item.content ?? []) {
        if (c.type === 'output_text') {
          out.text += c.text;
          for (const a of c.annotations ?? []) if (a.type === 'url_citation') out.citations.push({ url: a.url, title: a.title ?? '' });
        }
      }
    }
    return out;
  },
};

/* Claude with its server-side web search tool. Refusals fall back server-side ("default" routing). */
const anthropic = {
  key: 'ANTHROPIC_API_KEY', paid: true,
  model: () => env('ANTHROPIC_MODEL', 'claude-opus-5-5'),
  async ask(prompt) {
    const client = new Anthropic({ baseURL: 'https://api.anthropic.com' }); /* pinned, see comprehend.mjs */
    const messages = [{ role: 'user', content: prompt }];
    const out = { text: '', queries: [], citations: [], results: [] };
    for (let turn = 0; turn < 4; turn++) {
      const r = await client.beta.messages.create({
        model: this.model(), max_tokens: 16000, messages,
        tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 8 }],
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      });
      for (const b of r.content) {
        if (b.type === 'server_tool_use' && b.input?.query) out.queries.push(b.input.query);
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (x.url) out.results.push({ url: x.url, title: x.title ?? '' });
        if (b.type === 'text') {
          out.text += b.text;
          for (const c of b.citations ?? []) if (c.url) out.citations.push({ url: c.url, title: c.title ?? '' });
        }
      }
      if (r.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: r.content });
    }
    return out;
  },
};

/* Gemini grounded in Google Search (the same retrieval family as AI Overviews / AI Mode). Chunk URIs are redirect
   links; their title is the site's domain, which is what we match on. */
const gemini = {
  key: 'GEMINI_API_KEY',
  model: () => env('GEMINI_MODEL', 'gemini-flash-latest'),
  async ask(prompt) {
    const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${this.model()}:generateContent`, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }], tools: [{ google_search: {} }],
    }, { 'x-goog-api-key': process.env.GEMINI_API_KEY });
    const c = j.candidates?.[0] ?? {};
    const g = c.groundingMetadata ?? {};
    const chunks = (g.groundingChunks ?? []).map((x) => ({ url: x.web?.title?.includes('.') ? `https://${x.web.title}` : x.web?.uri ?? '', title: x.web?.title ?? '' }));
    return { text: (c.content?.parts ?? []).map((p) => p.text ?? '').join(''), queries: g.webSearchQueries ?? [], citations: chunks, results: chunks };
  },
};

/* Perplexity's API (Sonar). It does not expose its search queries. */
const perplexity = {
  key: 'PERPLEXITY_API_KEY', paid: true,
  model: () => env('PERPLEXITY_MODEL', 'sonar-pro'),
  async ask(prompt) {
    const j = await post('https://api.perplexity.ai/chat/completions', {
      model: this.model(), messages: [{ role: 'user', content: prompt }],
    }, { authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}` });
    const results = (j.search_results ?? []).map((s) => ({ url: s.url, title: s.title ?? '' }));
    const citations = (j.citations ?? []).map((u) => ({ url: u, title: '' }));
    return { text: j.choices?.[0]?.message?.content ?? '', queries: [], citations: citations.length ? citations : results, results };
  },
};

/* Search engines built for agents and sourcing tools: the ranked result list is the answer. */
const exa = {
  key: 'EXA_API_KEY',
  search: true,
  model: () => 'exa-search',
  async ask(prompt, q) {
    const j = await post('https://api.exa.ai/search', { query: q?.search ?? prompt, numResults: 10, type: 'auto', ...(q?.exaCategory ? { category: q.exaCategory } : {}) },
      { 'x-api-key': process.env.EXA_API_KEY });
    const results = (j.results ?? []).map((r) => ({ url: r.url, title: r.title ?? '' }));
    return { text: results.map((r, i) => `${i + 1}. ${r.title} ${r.url}`).join('\n'), queries: [q?.search ?? prompt], citations: results, results };
  },
};

/* Brave's independent index (the one Claude's web search is widely reported to draw on). */
const brave = {
  key: 'BRAVE_API_KEY',
  search: true,
  model: () => 'brave-web',
  async ask(prompt, q) {
    const query = q?.search ?? prompt;
    const r = await fetch(`https://api.search.brave.com/res/v1/web/search?count=20&q=${encodeURIComponent(query)}`, {
      headers: { accept: 'application/json', 'x-subscription-token': process.env.BRAVE_API_KEY },
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 300)}`);
    const results = (j.web?.results ?? []).map((x) => ({ url: x.url, title: x.title ?? '' }));
    return { text: results.map((x, i) => `${i + 1}. ${x.title} ${x.url}`).join('\n'), queries: [query], citations: results, results };
  },
};

export const PROVIDERS = { openai, anthropic, gemini, perplexity, exa, brave };
/* engines with a key; paid ones (no free allowance) only when asked for */
export const available = (paid = false) => Object.entries(PROVIDERS).filter(([, p]) => process.env[p.key] && (paid || !p.paid)).map(([n]) => n);

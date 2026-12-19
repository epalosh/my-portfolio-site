# seo/ — the findability loop

Tools that measure how findable ethanpalosh.com is to search engines, AI assistants and recruiters' sourcing tools,
so every change can be scored against the runs before it. Not deployed; changes here never trigger a Vercel build.
The plan these tools serve is in `PLAN.md`, kept local (see `.gitignore`).

```bash
cd seo && npm install
cp .env.example .env        # add whichever API keys you have; each one turns on an engine
```

## The three loops

| Loop | Script | Speed / cost | Answers |
| --- | --- | --- | --- |
| **Inner** | `node audit.mjs [url]` | seconds, free | Can every crawler reach the page, and does it say the right things in a form machines read? |
| **Inner** | `node comprehend.mjs [url]` | ~30 s, a few cents | Given only what a crawler sees, does a recruiting agent understand who you are and what roles you fit? |
| **Outer** | `node probe.mjs [--runs 3]` | minutes, ~$1–5 per sweep | Do ChatGPT, Claude, Gemini, Perplexity, Exa and Brave actually surface you, and what did they search for? |
| (manual) | `node fanout.mjs saved.json` | — | The searches ChatGPT's own web app ran, from a conversation saved out of DevTools. |
| | `node report.mjs` | — | The scoreboard: every run so far, by commit. |

The inner loops run against a local build (`http://localhost:3000` with `npm run dev`, or a production build with
`npm run build && npx next start`), so a change can be scored before it ships. The outer loop only sees what the
engines have crawled, so it moves days to weeks after a deploy: run it weekly, not after every edit.

## A round of the loop

1. Pick one change from PLAN.md (or from the last probe's `-queries.md`: searches the engines ran that you don't win).
2. Make it locally; `node audit.mjs http://localhost:3000` and `node comprehend.mjs http://localhost:3000`.
3. Keep it if the scores rise (or hold and the change is needed for something else); deploy.
4. Weekly: `node probe.mjs --runs 3`, then read the `-queries.md` it writes. New recurring searches become new prompts
   in `prompts.json` (new ids; never reuse an id) and new targets for copy.
5. `node report.mjs` to see the trend.

## Reading the numbers

- **Audit score**: weighted pass rate. Weights favour what blocks discovery (crawl access, visible text, vocabulary)
  over polish (structured data, llms.txt, which research shows barely move AI citations).
- **Comprehension score**: 40% fact recall against `config.json`'s answer key, 40% mean role fit (1–10) for
  `targetRoles`, 20% share of jobs where the page says what you did there. Its "could not find" list is the to-do list.
- **Probe**: *visible* means named in the answer or one of your pages cited (answer engines), or one of your pages in
  the results (search engines). Tiers climb from `entity` (your name) to `broad` (generic recruiter asks). Answers vary
  run to run, so read mention *rates* over several runs, never one answer, and ignore list positions.

## Files

- `config.json`: your facts (the answer key), domains that count as "you", target roles, recruiter vocabulary.
- `prompts.json`: the prompt panel. Keep ids stable so runs compare.
- `runs/`: every run in full (`<day>/<kind>-<time>.json`, kept local: they hold full AI answers about you) and one
  summary line each in `history.jsonl` (committed: the history is the point).
- `.env`: API keys. Git-ignored; never commit it.

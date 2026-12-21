<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Site guide

Next.js App Router site: the home page (`app/page.tsx`) and `/stats` (`app/stats/page.tsx`). Visual rules: [`DESIGN.md`](DESIGN.md).

## Map

| Path | Contents |
| --- | --- |
| `content/site.ts` | All copy, links, dates and images. Edit content here only. |
| `app/globals.css` | Tokens, grid, links, section spacing, titles, masks, reveal states. |
| `components/<section>/` | One folder per section: `Section.tsx` + `section.css` (desktop), and for hero, experience, about and projects a `PhoneSection.tsx` + `phone-section.css` (≤760px). |
| `components/nav/` | Top bar and phone menu. |
| `components/text/`, `components/media/` | `Line`, `SectionTitle`, `SplitText`; `Pic`, `Logo`. |
| `components/stats/`, `lib/stats/`, `app/api/stats/` | Visitor counting (Redis) and the `/stats` page. |
| `lib/seo/`, `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/` | Machine-readable layer: JSON-LD, `/llms.txt`, robots, sitemap. Generated from `content/site.ts`; bump `site.updated` with content edits. Scored by `../seo/`. |
| `app/tune/` | Phone spacing playground at `/tune` (`npm run dev` only; 404 in production): sliders for each vertical gap. |
| `lib/motion/` | `reveal.ts` (scroll reveals), `items.ts` (per-item reveals), `scroll.ts` (Lenis, Dwell), `phone.ts` (phone animations). |

## Conventions

- Phone layouts replace desktop markup at ≤760px; the desktop markup is hidden there. Import a section's own CSS before its `Phone*` component so phone rules win.
- Animate only when `motionOn()` is true; everything must be complete and still without motion or JavaScript.
- Keep comments short and factual, stating the measurements the code relies on.

## Commands

```bash
npm run dev            # http://localhost:3000 (archive proxy → http://localhost:4400)
npx tsc --noEmit -p .  # types
npm run lint
npm run build
```

Env: `REDIS_URL`, `STATS_SECRET` (stats), `ARCHIVE_ORIGIN` (required on Vercel).

## Verifying

Before pushing, compare full-page screenshots of `/` and `/stats` at 1440, 1024 and 380 wide, before and after, and check the animations in a browser at both sizes.

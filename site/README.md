# ethanpalosh.com — site (v4.0)

The live portfolio: one page, Next.js (App Router) + React, statically prerendered. Its earlier versions live in
[`../archive`](../archive) and are served at `/archive/*` through a proxy (see below).

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (type-checks too)
npm run lint
```

## Where things are

| Path | What |
| --- | --- |
| `content/site.ts` | Every word, link, image and date on the page. Edit content here, not in components. |
| `app/layout.tsx` | Fonts (Inter Tight), metadata, and the tiny pre-paint script that sets `html.motion`. |
| `app/globals.css` | Tokens (paper, ink, rules), the 16-column grid, link style, section spacing, titles, masks, reveal states. |
| `components/<section>/` | One folder per section: the component and its stylesheet (`hero`, `experience`, `involvements`, `about`, `projects`, `contact`, `footer`). Hero, Experience, About and Projects also have a `Phone*.tsx` + `phone-*.css` layout for ≤760px. |
| `components/text/` | `Line` (one masked line that rises), `SectionTitle`, `SplitText` (a paragraph cut into one mask per line at the browser's own breaks). |
| `components/media/Pic.tsx` | `Pic` (photos cropped within their range around a focal point; screenshots letterboxed, never cropped) and `Logo`. |
| `lib/motion/reveal.ts` | The reveal layer: `[data-r]` elements get `.in` as they scroll into view. |
| `lib/motion/scroll.ts` | Lenis smooth scrolling, Dwell (the wheel slows as each section centres), in-page jumps, the closing screen's height. |
| `lib/motion/phone.ts` | The phone layouts' animations (Web Animations API) and their scroll triggers. |
| `components/stats/`, `lib/stats/`, `app/api/stats/` | Visitor counting (Redis, no cookies) and the `/stats` page. |
| `public/files/` | Static files (`/recommendation` serves the recommendation letter). |

## Design rules worth knowing

The full design system is in [`DESIGN.md`](DESIGN.md); agent guidance in [`AGENTS.md`](AGENTS.md).

- `1rem = page width / 90` on desktop (16px at 1440px); 15px on phones (≤ 760px). Everything is sized in rem.
- Motion only runs when `html.motion` is set (not with reduced motion). Without JavaScript the page shows complete and still.
- Dwell is off with reduced motion, on windows ≤ 760px and on touch-first devices; there the page scrolls natively.

## The archive proxy

`next.config.ts` rewrites every `/archive/*` request, before anything else, to the archive project at
`ARCHIVE_ORIGIN` (e.g. `https://<archive-project>.vercel.app`). Locally it defaults to `http://localhost:4400`
(serve `../archive/public` there). A Vercel build without `ARCHIVE_ORIGIN` fails on purpose.
Trailing slashes are passed through untouched (`skipTrailingSlashRedirect`), because the archived Next.js exports
depend on them. Link to archived sites with plain `<a>` tags (never `next/link`), so nothing prefetches them.

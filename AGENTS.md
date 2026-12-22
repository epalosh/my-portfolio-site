# AGENTS.md

ethanpalosh.com. Two independently deployed projects, plus tooling:

| Folder | Contents | Guide |
| --- | --- | --- |
| `site/` | The live site (Next.js 16, React 19): the home page and `/stats` | [`site/AGENTS.md`](site/AGENTS.md) |
| `archive/` | Retired versions and old product sites, static, served at `/archive/*` | [`archive/AGENTS.md`](archive/AGENTS.md) |
| `seo/` | Findability tooling (audit, AI-visibility probe), not deployed | [`seo/README.md`](seo/README.md) |
| `tools/shots/` | Builds the project cards' images and loops, not deployed | [`tools/shots/README.md`](tools/shots/README.md) |

Design system: [`site/DESIGN.md`](site/DESIGN.md). Read it before any visual change.

## Rules

- Pushing to `main` deploys both Vercel projects; each skips its build when its folder is unchanged.
- After each production deploy of `site/`, `.github/workflows/indexnow.yml` submits the sitemap's pages to IndexNow
  (Bing and others; not Google). Its key file is `site/public/<key>.txt`; keep both.
- Preserve look and behaviour unless asked otherwise. Check desktop (1440, 1024) and phone (380) widths.
- Phones (≤760px) and desktop are separate layouts. See `site/AGENTS.md`.
- Content lives only in `site/content/site.ts`.
- Archived pages are frozen. The shared frame is generated; never hand-edit generated regions.
- Never commit secrets (`.env*`, `.vercel/` are ignored).

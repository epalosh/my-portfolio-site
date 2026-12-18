# my-portfolio-site

Everything behind [ethanpalosh.com](https://ethanpalosh.com): the live site and every earlier version of it.

| Folder | What | Vercel project |
| --- | --- | --- |
| [`site/`](site) | The live portfolio (v4.0): Next.js + React, one statically prerendered page. | `site` — Root Directory `site`, owns the domain |
| [`archive/`](archive) | Every earlier version (v1.0, v2.0, v3.0) and the old project sites (Detailer, Satori), frozen as static files. | `archive` — Root Directory `archive`, no framework |

## How the archive is wired

The live site proxies every `/archive/*` request to the archive project (`site/next.config.ts`, `ARCHIVE_ORIGIN`),
so archived pages keep permanent addresses on the main domain:

```
ethanpalosh.com/                    → site
ethanpalosh.com/archive/v1.0/       → archive project, /archive/v1.0/
ethanpalosh.com/archive/v3.0/       → archive project, /archive/v3.0/
```

- **Nothing archived loads with the home page.** Archived files are only fetched when someone opens them, and they
  never ship in the site's build: the site deploys stay small however many versions pile up.
- **One address per version, everywhere.** Every version's footer links to the same `/archive/vX.Y/` addresses.
- **No broken links in production.** The archive's build runs a link checker over every archived page and fails the
  deploy if any internal link points at a missing file. See [`archive/README.md`](archive/README.md), which also has
  the steps for freezing the current site when v5.0 replaces it.

## Deploying

Both projects deploy from this repo's `main` branch on Vercel. The archive project only rebuilds when `archive/`
changes. Set `ARCHIVE_ORIGIN` on the site project to the archive project's production URL.

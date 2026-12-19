# Archive guide

Static, framework-less Vercel project. Everything under `public/archive/` is served as-is. Details: [`README.md`](README.md).

## Rules

- Archived pages are frozen. Only two kinds of edit are allowed: the shared frame, and the per-page offsets that fit content around it.
- The frame (`frame/*.html`, `frame/*.css`, `frame/sites.json`) is written into pages by `scripts/frame.mjs` between marker comments. Edit the templates, then regenerate; never edit generated regions.
- On phones (touch screens ≤600px wide), pages render at desktop width (1280px viewport). The frame becomes one 150px bar with only the back link; each page moves its content under it.

## Commands

```bash
node scripts/frame.mjs           # regenerate the frame in every page
node scripts/frame.mjs --check   # verify
node scripts/check-links.mjs     # link checker (the Vercel build)
node scripts/serve.mjs           # http://127.0.0.1:4400
```

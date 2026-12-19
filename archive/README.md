# archive/

Every retired version of ethanpalosh.com, frozen as static files and served by
a framework-less Vercel project. The main site (`site/`) proxies
`ethanpalosh.com/archive/*` to this project, and because the files here live
under `public/archive/`, every archived URL keeps the exact address it has
always had.

```
archive/
├── vercel.json            static project config (build = link check, output = public)
├── frame/                 the shared "Archived" bar + frame, one source for every page
│   ├── frame.html         markup template
│   ├── frame.css          styles for that markup
│   ├── tokens.css         paper / ink / hairline / font tokens
│   ├── legacy-next.css    restyle for bars baked into Next.js exports (see below)
│   ├── legacy-next-gate.css   satori-prod-demo's phone gate, restyled
│   └── sites.json         which pages get a frame, how, and each site's live dates
├── scripts/
│   ├── frame.mjs          writes the frame into every page (--check verifies)
│   ├── check-links.mjs    link checker; the Vercel build command
│   ├── serve.mjs          local preview with Vercel's routing order
│   └── should-build.sh    Vercel ignore step: build only when archive/ changed
└── public/archive/
    ├── v1.0/              2023 to early 2025 (hand-written HTML)
    ├── v2.0/              mid 2025 to early 2026 (Vite build)
    ├── v3.0/              early 2026 to late 2026 (Next.js static export)
    ├── detailer/          Detailer app landing page (was /Detailer)
    ├── satori-inference/  Satori Inference marketing site (Next.js export)
    └── satori-prod-demo/  Satori product demo (Next.js export, many routes)
```

Everything is zero-dependency Node (18+). There is no `package.json` and no
install step.

## Serving and URLs

`vercel.json` sets `framework: null`, `outputDirectory: "public"` and leaves
`trailingSlash` and `cleanUrls` unset, so:

- `/archive/v1.0` and `/archive/v1.0/` both serve `v1.0/index.html` with no
  redirect. The same holds for every directory with an `index.html`,
  including each satori-prod-demo route (`/archive/satori-prod-demo/modules`,
  `.../modules/<id>/`, ...), so deep links and hard refreshes work. Vercel
  checks the filesystem first; the two `rewrites` (`/archive/:path+` and
  `/archive/:path+/` to `.../index.html`) are a fallback in case a slashless
  directory URL ever misses it.
- Files are served exactly as named, case-sensitively. `/page` does not serve
  `page.html` (no `cleanUrls`), so link to the real file name.
- Next.js payload files (`index.txt`, `__next.*.txt`) are plain files: query
  strings such as `?_rsc=...` and request headers such as `RSC: 1` make no
  difference. Nothing here routes on headers.
- `/`, `/archive` and `/archive/` redirect (307) to `https://ethanpalosh.com/`.
  They are only reachable on this project's own domain, or if the main site
  proxies the bare `/archive`.

`node scripts/serve.mjs` (port 4400) previews `public/` locally following the
same order: `vercel.json` redirects, then files (case-sensitive), then
rewrites, else 404. `--no-dir-index` disables directory indexes so you can see
the rewrites alone are enough.

## The archive frame

Every archived page that had a hand-pasted `ep-portfolio-bar` now gets one
shared frame instead: a paper (`#F7F7F7`) bar across the top with a
`← ethanpalosh.com` link and the notice "Archived. This website is NOT
up-to-date. It was live from <range>.", plus thin paper side and bottom
frames with a hairline on their inner edge. Sites with no `liveRange` get the
link only.

On phones (touch screens up to 600px wide) the archived sites render at
desktop width, scaled to fit, like v1.0: each page sets a 1280px viewport (the
Next.js exports carry it in their payloads too). The frame then becomes one
plain white 150px bar (in desktop pixels, about 46px on a phone) with only the
back link: no notice and no side or bottom frames. On narrow non-touch windows
the notice wraps under the link.

`scripts/frame.mjs` renders `frame/` and writes it between marker comments in
each page listed in `frame/sites.json`. It is build-time injection, so there is
no runtime script and no flash. Each page uses one of three modes:

| `inject` | Markers | What goes in | Used for |
| --- | --- | --- | --- |
| `inline` | `<!-- archive-frame:start -->` / `:end` | font link, CSS and markup together, where the old bar was | plain static pages (v1.0, v2.0, detailer) |
| `split` | `<!-- archive-frame:head:start -->` / `:head:end` before `</head>`, and `<!-- archive-frame:body:start -->` / `:body:end` before `</body>` | CSS in the head; markup at the very end of the body | pages React hydrates (v3.0) |
| `restyle` | `<!-- archive-frame:head:start -->` / `:head:end` before `</head>` | CSS only | Next.js exports whose bar React already renders (satori-inference, satori-prod-demo) |

Why `split` and `restyle` exist: React 19 hydrates the whole document of a
Next.js page. It tolerates extra nodes placed after its own children in
`<head>` and `<body>` (Next's own inline scripts rely on this, and React keeps
extra `<style>`/stylesheet nodes even if it re-renders), but a `<div>` placed
before its content would be mistaken for one of its own. The satori archives
render their bar from React and repeat it in their RSC payloads, so rewriting
that markup would mean editing flight data; instead their `.ep-portfolio-bar`
and `.ep-frame-*` are left byte-for-byte and restyled by `legacy-next.css`.
Both head and body regions are written without whitespace between tags.

`layout` is `framed` (bar + side and bottom frames) or `bar-only`.

### Geometry contract

Pages offset their own content to sit inside the frame, so these numbers are a
contract: bar 44px tall (72px at `max-width: 640px` when it carries a notice),
side and bottom frames 20px; on phones (the media query in `frame.css`) a
150px bar and no frames. The offsets live in each page, outside the
markers, because they are page layout: v1.0's `.navbar`/`body` padding,
v2.0's and detailer's `.ep-stage`, detailer subpages' `.navbar-custom`, and
the "Archive frame" block at the end of v3.0's CSS (body padding, sticky nav,
anchor offsets, modal inset). The satori exports carry their own (44px/20px)
inside their React-rendered CSS. Change the geometry only together with all
of those.

### Changing a site's dates or the notice

Edit `frame/sites.json` (`liveRange`, or the `notice` template with its
`{liveRange}` placeholder), then:

```sh
cd archive
node scripts/frame.mjs           # rewrites every region
node scripts/frame.mjs --check   # verifies; exits 1 if any page is stale
```

The same two commands apply after any edit to `frame/*.html` or `frame/*.css`.
The Google Fonts link for Inter Tight is added only to pages that don't load
Inter Tight already. `--check` also fails if markers are missing, duplicated
or misplaced, if a page still contains a hand-pasted bar, or if a page with a
bar or markers is not listed in `sites.json`.

## Link checker

```sh
cd archive && node scripts/check-links.mjs
```

This is the Vercel `buildCommand`, so a broken reference fails the deploy. It
scans every `.html` and `.css` under `public/` and checks `href`, `src`,
`srcset`, `poster`, `<object data>`, `<link>`, `<base>`, inline `style`
attributes, `<style>` blocks and CSS `url()`/`@import`, resolving relative
URLs against the file (or its `<base href>`). Comments and inline scripts are
skipped. A reference passes if it is external (http(s), protocol-relative,
mailto, tel, data, javascript), a pure `#fragment`, a live-site page
(`LIVE_SITE_PAGES`: just `/`, which also covers `/#...`), or it resolves under
`/archive/` to a file or to a directory with an `index.html`, matching case
exactly. It also flags a directory `index.html` that uses relative URLs
without `<base href>` (those break at the slashless URL), then runs
`frame.mjs --check`.

`KNOWN_BROKEN` in the script lists the references that were already broken on
the live site when the archives moved here (v2.0's missing `manifest.json`,
template leftovers on the detailer subpages, unlinked pre-v1.0 pages in
`v1.0/archive/`). They are frozen as they were. An entry that stops matching
fails the check; never add entries for something you are freezing now.

## Freezing a new version (e.g. 4.0)

Do this right before the new site replaces it, from the commit that is live.
These are the steps used for 3.0, generalised. `vX.Y` is the version.

1. **Clean copy of the live commit.** In the old site's repo, with HEAD equal to
   what production serves:
   `git archive HEAD | tar -x -C /tmp/freeze-vX.Y`. Delete anything the
   deployment excluded (check `.vercelignore`) and anything that is not the
   app itself, notably `public/archive/`. Then `npm ci`.
2. **Static export config** in `next.config.*`: `output: 'export'`,
   `basePath: '/archive/vX.Y'`, `trailingSlash: true`,
   `images: { unoptimized: true }`. Remove `rewrites`, `redirects`,
   `headers`, `outputFileTracingIncludes` and any route handler or proxy that
   needs a server (an export cannot have them). Read the static export guide
   in that repo's `node_modules/next/dist/docs/` first: Next.js versions
   differ.
3. **Fix every URL basePath does not touch.** `next/link`, `next/image`
   imports and `_next/` assets get the prefix; raw `<img src="/...">`,
   `href="/..."`, string paths in data arrays, CSS `url(/...)` and metadata
   do not. Grep `app/`, `components/` and global CSS for `"/`, `'/` and
   `url(/` and prefix each internal one with `/archive/vX.Y`. Links to other
   archives stay absolute (`/archive/...`). A link to the site's own home
   (for example an archive list entry for vX.Y) becomes `/archive/vX.Y/`.
   Pin `metadataBase` to the production origin
   (`new URL('https://www.ethanpalosh.com')`) and point OG/Twitter images at
   `/archive/vX.Y/...`.
4. **Make room for the frame.** Append offsets to the global CSS per the
   geometry contract (see the "Archive frame" block at the end of v3.0's CSS:
   body padding `44px 20px 20px`, 72px top at `max-width: 640px`, plus any
   sticky/fixed elements, anchor `scroll-margin-top` and full-screen modals).
5. **Build**: `npx next build` writes `out/`.
6. **Compare with production.** Fetch the live HTML and diff it against
   `out/index.html` after removing the `/archive/vX.Y` prefix and `_next`
   hashes; only your deliberate URL changes should differ. Diff the CSS the
   same way. `next/font/google` downloads fonts at build time, so if Google
   has updated a font since the live build the `_next/static/media/*.woff2`
   files differ: download the live files (their URLs are in the live CSS),
   put them in `out/_next/static/media/` under the live names, and replace
   the old names (and any changed `unicode-range`) in `out/`'s CSS, HTML and
   `.txt` files. For 3.0, seven Inter files differed and were pinned this way.
7. **Copy** `out/` to `archive/public/archive/vX.Y/`.
8. **Frame it.** In every `.html` the export produced, insert
   `<!-- archive-frame:head:start --><!-- archive-frame:head:end -->`
   immediately before `</head>` and
   `<!-- archive-frame:body:start --><!-- archive-frame:body:end -->`
   immediately before `</body>`. Add the site to `frame/sites.json` with its
   `liveRange` and each page as `{ "inject": "split", "layout": "framed" }`.
   Run `node scripts/frame.mjs`.
9. **Verify**: `node scripts/check-links.mjs` must pass;
   `node scripts/serve.mjs` and curl `/archive/vX.Y`, `/archive/vX.Y/` and
   the assets its `index.html` references; open it in a browser at desktop
   and phone widths and check the console for hydration errors.
10. **Elsewhere**: add vX.Y to the new site's archive list (in `site/`), and
    set the end of the previous version's `liveRange` if it was open-ended.

## Deploying

Create a Vercel project from this repo with Root Directory `archive`. Its
`vercel.json` supplies everything else (framework Other, build = link check,
output `public`, ignore step). In the project's Settings > Advanced, turn
Directory Listing off (it cannot be set in `vercel.json`): otherwise a
directory without an `index.html`, such as `/archive/v1.0/img/`, shows a file
listing instead of a 404. `scripts/should-build.sh` skips the deployment
unless something under `archive/` changed since the branch's last successful
deployment (`VERCEL_GIT_PREVIOUS_SHA`); when that is unknown or outside
Vercel's 10-commit clone it builds, which only costs a link check.

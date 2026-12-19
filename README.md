# My Portfolio Site!

### Hero
<img width="1512" height="860" alt="image" src="https://github.com/user-attachments/assets/a14a6c6b-9f3c-47aa-97bc-fbce1823ab9e" />

### Experience
<img width="1512" height="789" alt="Screenshot 2026-12-19 at 1 31 11 AM" src="https://github.com/user-attachments/assets/5289c37a-1931-48ad-9a37-940ff109480b" />

### Footer
<img width="1512" height="799" alt="Screenshot 2026-12-19 at 1 32 48 AM" src="https://github.com/user-attachments/assets/34c225db-5a04-4ed5-88ff-ea58e38eca83" />



## Working on it

- [`AGENTS.md`](AGENTS.md): how the repo is organised and how changes ship.
- [`site/DESIGN.md`](site/DESIGN.md): the design system.
- [`site/README.md`](site/README.md) and [`archive/README.md`](archive/README.md): each project in detail.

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

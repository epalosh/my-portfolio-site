# Project images: round 2 brief (shared by every project)

Working dir: `tools/shots` in the worktree (SHOTS). Ethan Palosh's portfolio shows each project in a **2:1 card ~341×171 px**
on desktop (≈270 px wide on phones), four cards in a row. Round 1 produced stills on a shared dark plate; Ethan picked
directions and now wants **animated loops plus many still prototypes**.

## Direction from Ethan (round 2)
- Each image should be **owned by the project's brand**, not the portfolio's look: they're meant to stand out. Project
  colours, backgrounds, glows/gradients are fine when they serve that project's brand. Still: polished, serious, real product.
- **Animate**: short seamless loops (4–8 s) that will autoplay muted in the card. Calm, legible motion; the first and last
  frame must match. The poster frame (`data-poster` ms) must work as a still on its own (it's the fallback).
- **Smoothness is a hard requirement** (Ethan: "high frame rate… smooth, not wretched GIF stuff"): 30 fps minimum (`data-fps="30"`; use 60 for fast rotation/camera moves), every move eased (cubic-bezier / spring), no stepped or jumpy motion, no dropped/duplicated frames from video sources (seek exactly per frame), seamless loop point.
- Build **a ton of prototypes**: many genuinely different ideas, both loops and stills.

## Rules
- Exactly 2:1. Compositions are 1200×600 CSS-px HTML pages. Use root-relative URLs (`/kit/kit.css`, `/src/...`;
  the worktree's `site/` is served at `/site/`).
- Stills: `name.html` → `node render.mjs <project> [name]` → `out/<project>/name.jpg` (2400×1200).
- Loops: `name.anim.html` → `node render-anim.mjs <project> [name]` → `out/<project>/name.mp4` (1600×800, H.264),
  `name.jpg` (poster). No GIFs: MP4 is the deliverable. Read the header of `render-anim.mjs`: time is stepped frame
  by frame. Use CSS animations whose duration equals the loop (or divides it), and/or define `window.seek = async (t) => {}`
  (t in ms) for JS-driven motion, `<video>` seeking (`v.currentTime = …; await new Promise(r => v.onseeked = r)`), or canvas.
  `<body data-duration="6000" data-fps="30" data-poster="3500">`. `data-wait` on body for async setup.
- Do NOT edit shared files: `kit/*`, `render.mjs`, `render-anim.mjs`, `review.mjs`, `serve.mjs`, `models.py`. Copy into your
  project folder if you need changes. Write only to `compositions/<project>/`, `src/<project>/`, `out/<project>/`.
  Don't commit. Don't touch `site/` or `archive/`.
- Honesty: show only real product UI (real captures, or faithful HTML rebuilds of real screens with their real text).
  Model overlays (skeletons, face meshes) must be genuine model output (`.venv/bin/python models.py pose|face img…`). No
  invented metrics or features.
- Review your own work: Read every still; for loops extract frames (`ffmpeg -ss 1.5 -i out/x/name.mp4 -frames:v 1 /tmp/..png`
  into the scratchpad `/private/tmp/claude-501/s/965265866880/scratchpad/`) at several times including first/last, and
  check at card size (341×171). Iterate until genuinely good. Delete weak variants (html + outputs).
- Name round-2 files with your project letter and numbers from 20 up (e.g. `s20-…`, `s21-…anim`).

## Report back (concise)
One line per surviving variant (still/loop: what it shows), your top 3–5 with why, what's real vs rebuilt, and what Ethan
could supply to make it better.

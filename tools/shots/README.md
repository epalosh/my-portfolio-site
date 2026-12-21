# Project images and loops

Builds the 2:1 images and muted loops for the home page's project cards. Not deployed.

- `compositions/<project>/*.html`: stills, rendered by `node render.mjs [project] [variant]` to `out/` (2400×1200 JPG).
- `compositions/<project>/*.anim.html`: loops, rendered by `node render-anim.mjs [project] [variant]` to `out/`
  (1600×800 H.264 MP4 + poster). Time is stepped frame by frame (see the file header), so loops are smooth and exact.
- `tools/shots/publish.sh <project> <variant>` (run from the repo root): encodes a loop for the card into
  `site/public/media/<project>.mp4` and makes its poster the still `site/assets/img/<project>.jpg`.
- `node serve.mjs 4500` then `review.html`: every variant at card size, with a row picker.
- `models.py` (YOLO pose, MediaPipe face) writes real model output that overlays are drawn from.
- `kit/`: shared plate, phone and overlay helpers. `compositions/peek/peek.js`: Peek's interface in HTML, following
  the app's own Scene.swift (sizes, ring-light geometry, safe triangle); `flow.js`: the open → drag → resize →
  snapshot → ring light story behind p21–p25. `BRIEF.md`: the rules the variants were built to.

`src/` (captures, stock photos, supplied photos, wallpapers) is kept local and not committed; installs and outputs
are ignored too. Setup: `npm install`, `python3 -m venv .venv && .venv/bin/pip install ultralytics mediapipe`.

Live picks: OpenFOV `f40-rig-final`, Satori `s54-prompt-follow`, Oasis `o43-draw-then-alert-earth-nomoon`, Detailer
`d22-float-trio`, Peek `p23-flow-mac`.

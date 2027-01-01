# Project images and loops

Builds the 2:1 muted loops (and their poster stills) for the home page's project cards. Not deployed.

| Project | Loop | What it shows |
| --- | --- | --- |
| Coliseum Labs | [`coliseum/`](coliseum/README.md) | Four real Robot Sumo matches in the standard arena view. Made by its own local tool, not a composition. |
| OpenFOV | `openfov/f40-rig-final` | A driver's head tracked by webcam turning the sim-racing view, cut from the real demo video. |
| Satori Inference | `satori/s54-prompt-follow` | A question typed into the real Satori UI on a CSS-3D MacBook, becoming its dashboard. |
| Detailer | `detailer/d22-float-trio` | Three iPhones showing Detailer's real screens. |
| Peek | `peek/p23-flow-mac` | Peek's mirror opened, dragged, resized, snapshotted, then the ring light, on a front-on MacBook. |
| Oasis | `oasis/o44-blue-wake` | Real YOLO pose output on a fall, and the phone alert that wakes the lock screen. |

- `compositions/<project>/<name>.anim.html`: a loop, rendered by `node render-anim.mjs [project] [name]` to
  `out/<project>/` (1600×800 H.264 MP4 + poster JPG). Time is stepped frame by frame (see the file header), so loops
  are smooth and exact. Plain `<name>.html` pages render as stills with `node render.mjs`.
- `tools/shots/publish.sh <project> <name>` (run from the repo root): encodes a loop for the card into
  `site/public/media/<project>.mp4` and makes its poster the still `site/assets/img/<project>.jpg`.
- `node serve.mjs 4500`, then `review.html`: every composition at card size.
- `models.py` (YOLO pose, MediaPipe face) writes the real model output the overlays are drawn from;
  `capture-satori.mjs` captures the Satori UI.
- `kit/kit.css`: the shared page. `compositions/satori/laptop.js`: the CSS-3D MacBook.
  `compositions/peek/peek.js`: Peek's interface in HTML, following the app's own Scene.swift (sizes, ring-light
  geometry, safe triangle); `flow.js`: the story `p23` plays.

`src/` (captures, demo video, supplied photos, wallpapers) is kept local and not committed, so the compositions
render only where it exists; installs and outputs are ignored too. Setup: `npm install`,
`python3 -m venv .venv && .venv/bin/pip install ultralytics mediapipe`.

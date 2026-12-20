// OpenFOV round-2: frame-accurate loops cut from the real demo video (openfov.com/demo.mp4).
// track.mp4 = demo.mp4 frames 103–398 + 502–909 re-encoded all-intra (the on-track footage; the pit-lane clip that
// the site video shows twice is removed). Four source duplicate frames (k 312, 426, 592, 610) were replaced by
// motion-interpolated in-betweens so playback never stutters. Continuous shots: k 0–87, 88–295, 296–498, 499–703;
// a loop never spans a cut. track-face.json = MediaPipe Face Landmarker on every frame of the webcam inset (crop 452×318 at 0,6).
// A loop plays source frames k0..k1-1, one source frame per output frame (30 fps). The loop point is a short
// crossfade with the frames just past k1 ('start') or just before k0 ('end'), so the last frame flows into the first.
export const FPS = 30;
export const INSET = { x: 0, y: 6, w: 452, h: 318 };   // webcam inset inside the 1280×720 frame
export const LOOPS = {
  run1Left:  { k0: 105, k1: 276, side: 'start', poster: 1800 },  // centre → look left (−26°) → centre, 5.7 s
  run2Right: { k0: 298, k1: 478, side: 'start', poster: 2100 },  // centre → look right (+29°) → centre, 6.0 s
  run2Right57: { k0: 298, k1: 469, side: 'start', poster: 2100 }, // same look right, cut to 5.7 s to pair with run1Left
  run2Left:  { k0: 517, k1: 691, side: 'end', poster: 1100 },    // centre → look left (−27°) → centre, 5.8 s
};
const blob = async (u) => URL.createObjectURL(await (await fetch(u)).blob());
let SRC = null;
export async function video(src = '/src/openfov/track.mp4') {
  SRC ||= await blob(src);
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = SRC;
  await new Promise((r) => { v.onloadeddata = r; });
  return v;
}
export const seek = (v, k) => new Promise((r) => {
  const t = (k + 0.5) / FPS;
  if (Math.abs(v.currentTime - t) < 1e-3 && v.readyState >= 2) return r();
  v.onseeked = () => { v.onseeked = null; r(); }; v.currentTime = t;
});
const ease = (x) => x * x * (3 - 2 * x);
// frame i of the loop → { a, b, w }: show source frame a, blended with source frame b at weight w
export function frameAt(L, i, xf = 18) {
  const N = L.k1 - L.k0; i = ((i % N) + N) % N;
  const a = L.k0 + i;
  if (L.side === 'start' && i < xf) return { a, b: L.k1 + i, w: ease(1 - i / xf) };
  if (L.side === 'end' && i >= N - xf) return { a, b: L.k0 - (N - i), w: ease((i - (N - xf)) / xf) };
  return { a, b: null, w: 0 };
}
export const durationMs = (L) => Math.round((L.k1 - L.k0) / FPS * 1000);

// face data (yaw smoothed over ±2 frames: a centred moving average of the real per-frame measurements)
let FACE = null;
export async function face() {
  if (FACE) return FACE;
  const d = await (await fetch('/src/openfov/track-face.json')).json();
  const F = d.frames;
  for (let k = 0; k < F.length; k++) if (!F[k]) F[k] = F[k - 1] || F[k + 1];
  const sm = (key) => F.map((_, k) => { let s = 0, n = 0; for (let j = k - 2; j <= k + 2; j++) if (F[j] && sameRun(j, k)) { s += F[j][key]; n++; } return s / n; });
  const yaw = sm('yaw'), pitch = sm('pitch'), roll = sm('roll');
  return FACE = { F, yaw, pitch, roll };
}
const CUTS = [88, 296, 499];
const sameRun = (a, b) => CUTS.every((c) => (a < c) === (b < c));
const lerp = (a, b, t) => a + (b - a) * t;
// pose / landmarks for a loop frame (blended across the crossfade exactly like the picture)
export function poseAt(fd, f) {
  const at = (k) => ({ yaw: fd.yaw[k], pitch: fd.pitch[k], roll: fd.roll[k], pts: fd.F[k].pts });
  const A = at(f.a); if (f.b == null || f.w === 0) return A;
  const B = at(f.b), w = f.w;
  return { yaw: lerp(A.yaw, B.yaw, w), pitch: lerp(A.pitch, B.pitch, w), roll: lerp(A.roll, B.roll, w),
    pts: A.pts.map((p, i) => [lerp(p[0], B.pts[i][0], w), lerp(p[1], B.pts[i][1], w)]) };
}

// Player: two <video>s (A + crossfade partner). draw(i) seeks both, then paints every registered view.
// view: { canvas, sx, sy, sw, sh } (source rect in 1280×720 frame px); canvas is sized by CSS box × dpr.
export async function player(L, views, o = {}) {
  const [vA, vB] = o.videos || [await video(), await video()];
  const dpr = o.dpr || 2.6667;
  for (const v of views) { const r = v.canvas.getBoundingClientRect(); v.canvas.width = Math.round(r.width * dpr); v.canvas.height = Math.round(r.height * dpr); v.ctx = v.canvas.getContext('2d'); v.ctx.imageSmoothingQuality = 'high'; }
  const paint = (vid, alpha) => { for (const v of views) { v.ctx.globalAlpha = alpha; v.ctx.filter = v.filter || 'none'; v.ctx.drawImage(vid, v.sx, v.sy, v.sw, v.sh, 0, 0, v.canvas.width, v.canvas.height); } };
  return {
    async draw(i) {
      const f = frameAt(L, i, o.xf);
      await Promise.all([seek(vA, f.a), f.b != null ? seek(vB, f.b) : null]);
      paint(vA, 1); if (f.b != null && f.w > 0) paint(vB, f.w);
      for (const v of views) v.ctx.globalAlpha = 1;
      return f;
    },
  };
}
export const fmtYaw = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d) + '°';

// Top-down "head + field of view" dial drawn in the OpenFOV logo's own geometry and colours (src/openfov/site/logo.png:
// black head disc with a white ring, teal view cone #34ae9e edged #1f7768), turned by the real head yaw.
const NSV = 'http://www.w3.org/2000/svg';
const el = (t, a, p) => { const e = document.createElementNS(NSV, t); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
export function fovDial(g, cx, cy, R, o = {}) {
  const hr = R * .3, len = R * .98, half = 28.7 * Math.PI / 180;
  if (o.ticks !== false) {
    for (let a = -60; a <= 60; a += 10) { const r = a * Math.PI / 180, r0 = R * (a % 30 ? 1.06 : 1.02), r1 = R * 1.12;
      el('line', { x1: cx + r0 * Math.sin(r), y1: cy - r0 * Math.cos(r), x2: cx + r1 * Math.sin(r), y2: cy - r1 * Math.cos(r), stroke: a ? '#2a3a3c' : '#5a5a5a', 'stroke-width': a % 30 ? 1 : 1.5 }, g); }
  }
  const rot = el('g', {}, g);
  const tip = (s) => [cx + len * Math.sin(s * half), cy - len * Math.cos(s * half)];
  const [ax, ay] = tip(-1), [bx, by] = tip(1);
  el('path', { d: `M${cx} ${cy}L${ax} ${ay}L${bx} ${by}Z`, fill: o.cone || '#34ae9e', stroke: '#1f7768', 'stroke-width': R * .045, 'stroke-linejoin': 'round' }, rot);
  el('circle', { cx, cy, r: hr, fill: '#0a0d10', stroke: '#fff', 'stroke-width': R * .045 }, g);
  return { set(yaw) { rot.setAttribute('transform', `rotate(${yaw} ${cx} ${cy})`); } };
}

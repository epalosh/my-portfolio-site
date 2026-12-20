// OpenFOV-local helpers (project-local; does not touch the shared kit).
// - mesh(): draws the real MediaPipe face landmarks + the model's own tesselation/contour topology as SVG.
// - gizmo(): a faithful port of openfov/ui/pose_widget.py (disc + grid + eyes + smile, YXZ rotation, weak perspective).
// - curve(): a port of openfov/ui/curve_editor.py drawing + mapping/presets.py (cubic Hermite anchors).
export const NS = 'http://www.w3.org/2000/svg';
export const mk = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
export const getJSON = async (u) => (await fetch(u)).json();
export const size = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = src; });

// OpenFOV palette (resources/ui/openfov.qss + widgets)
export const C = { bg: '#14181d', panel: '#1a1f25', border: '#2c333b', ink: '#e2e6ea', label: '#d6dbe1', mute: '#7a838c',
  teal: '#34ae9e', tealFace: 'rgb(82,196,174)', tealOutline: 'rgb(26,93,84)', faceInk: 'rgb(14,18,23)', preview: '#0a0d10',
  green: 'rgb(60,230,90)', ok: '#82c4ae', btn: '#232a32', btnBorder: '#353e48' };

export const fmt = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '°';
export const PREVIEW_INDICES = [1, 10, 33, 61, 152, 263, 291, 127, 234, 356, 454, 132, 58, 288, 397, 162, 389, 159, 145, 386, 374];

let EDGES = null;
export async function edges() { return EDGES ||= await getJSON('/src/openfov/mesh-edges.json'); }

// Draw the face into an SVG group in source-pixel coordinates.
// o: { pts, edges: 'tess'|'contours'|'none', color, width (px in source units), dots: 'all'|'preview'|'none', dot, crosses }
export async function mesh(g, d, o = {}) {
  const E = await edges(), P = d.pts, col = o.color || '#5EEAD4';
  if (o.edges && o.edges !== 'none') {
    let s = '';
    for (const [a, b] of E[o.edges === 'contours' ? 'contours' : 'tess']) s += `M${P[a][0]} ${P[a][1]}L${P[b][0]} ${P[b][1]}`;
    mk('path', { d: s, fill: 'none', stroke: col, 'stroke-width': o.width || 1, 'stroke-linecap': 'round', opacity: o.edgeOpacity ?? 1 }, g);
  }
  if (o.contours) { // contours on top of the tesselation
    let s = '';
    for (const [a, b] of E.contours) s += `M${P[a][0]} ${P[a][1]}L${P[b][0]} ${P[b][1]}`;
    mk('path', { d: s, fill: 'none', stroke: o.contours.color || col, 'stroke-width': o.contours.width || 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o.contours.opacity ?? 1 }, g);
  }
  const idx = o.dots === 'preview' ? PREVIEW_INDICES : o.dots === 'all' ? P.map((_, i) => i) : [];
  for (const i of idx) {
    const [x, y] = P[i];
    if (o.crosses) { const r = o.crosses; mk('path', { d: `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`, stroke: o.dotColor || col, 'stroke-width': o.crossW || r / 2.5 }, g); }
    else mk('circle', { cx: x, cy: y, r: o.dot || 2, fill: o.dotColor || col, opacity: o.dotOpacity ?? 1 }, g);
  }
}

// ---- pose gizmo (pose_widget.py) ----
const circle3 = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t), 0]; });
const FACE = circle3(0, 0, 1, 96), LEYE = circle3(-0.34, 0.30, 0.11, 28), REYE = circle3(0.34, 0.30, 0.11, 28);
const SMILE = Array.from({ length: 24 }, (_, i) => { const t = -1 + 2 * i / 23; return [0.42 * t, -0.34 - (0.62 - 0.34) * (1 - t * t), 0]; });
const GRID = (() => { const L = []; for (const o of [-0.7, -0.35, 0, 0.35, 0.7]) { const e = Math.sqrt(1 - o * o), n = 24;
  L.push(Array.from({ length: n }, (_, i) => [o, -e + 2 * e * i / (n - 1), 0])); L.push(Array.from({ length: n }, (_, i) => [-e + 2 * e * i / (n - 1), o, 0])); } return L; })();
function rot(yaw, pitch, roll) {
  const r = Math.PI / 180, y = yaw * r, p = pitch * r, z = roll * r, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(z), sr = Math.sin(z);
  const mul = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
  return mul(mul([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], [[1, 0, 0], [0, cp, -sp], [0, sp, cp]]), [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]);
}
// g: svg group; cx, cy, R: centre and on-screen disc radius; pose {yaw,pitch,roll}
export function gizmo(g, cx, cy, R, pose, o = {}) {
  const M = rot(pose.yaw, pose.pitch, pose.roll);
  const proj = (V) => V.map(([x, y, z]) => { const X = M[0][0] * x + M[0][1] * y + M[0][2] * z, Y = M[1][0] * x + M[1][1] * y + M[1][2] * z, Z = M[2][0] * x + M[2][1] * y + M[2][2] * z;
    const s = R * 4 / (Z + 4); return [cx + X * s, cy - Y * s]; });
  const poly = (V, close) => 'M' + proj(V).map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + (close ? 'Z' : '');
  if (o.crosshair !== false) {
    const ext = o.crossExt || R * 1.4;
    mk('path', { d: `M${cx - ext} ${cy}H${cx + ext}M${cx} ${cy - ext}V${cy + ext}`, stroke: o.crossColor || 'rgb(30,36,42)', 'stroke-width': o.crossW || 1, 'stroke-dasharray': o.dash || '4 3' }, g);
  }
  const sw = o.sw || Math.max(1.5, R / 60);
  mk('path', { d: poly(FACE, true), fill: o.fill || C.tealFace, stroke: o.outline || C.tealOutline, 'stroke-width': sw }, g);
  mk('path', { d: GRID.map((l) => poly(l)).join(''), fill: 'none', stroke: o.grid || 'rgba(14,18,23,.28)', 'stroke-width': o.gridW || Math.max(1, R / 90), 'stroke-linecap': 'round' }, g);
  mk('path', { d: poly(LEYE, true) + poly(REYE, true), fill: o.ink || C.faceInk }, g);
  mk('path', { d: poly(SMILE), fill: 'none', stroke: o.ink || C.faceInk, 'stroke-width': Math.max(2.2, R / 26), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
}

// ---- response curves (curve_editor.py + presets.py) ----
export const PRESETS = {
  linear: (d = 90) => [[-d, -d, 1, 1], [d, d, 1, 1]],
  soft: (d = 90) => [[-d, -d * 1.3, 2.5, 2.5], [0, 0, 0.2, 0.2], [d, d * 1.3, 2.5, 2.5]],
  aggressive: (d = 90) => [[-d, -d * 1.7, 2.5, 2.5], [-d * .5, -d * .6, 1, 1], [0, 0, 1, 1], [d * .5, d * .6, 1, 1], [d, d * 1.7, 2.5, 2.5]],
  deadzone: (d = 90, h = 3) => [[-d, -d, 1, 1], [-h, 0, 0, 0], [h, 0, 0, 0], [d, d, 1, 1]],
};
function segs(pts) { const S = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, , t0] = pts[i], [x1, y1, t1] = pts[i + 1], dx = x1 - x0;
  S.push([[x0, y0], [x0 + dx / 3, y0 + t0 * dx / 3], [x1 - dx / 3, y1 - t1 * dx / 3], [x1, y1]]); } return S; }
const bez = (s, t) => [0, 1].map((k) => (1 - t) ** 3 * s[0][k] + 3 * (1 - t) ** 2 * t * s[1][k] + 3 * (1 - t) * t * t * s[2][k] + t ** 3 * s[3][k]);
export function evalCurve(pts, x) { for (const s of segs(pts)) if (x >= s[0][0] && x <= s[3][0]) { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; bez(s, m)[0] < x ? lo = m : hi = m; } return bez(s, lo)[1]; } return 0; }
// Draw into g within rect (x,y,w,h). o: { preset, live (input deg), color, gridColor, frame, handles, liveColor, handleR, lineW }
export function curve(g, x, y, w, h, o = {}) {
  const D = 90, RG = 180, zx = x + w / 2, zy = y + h / 2, sx = w / 2 / D, sy = h / 2 / RG, P = (a, b) => [zx + a * sx, zy - b * sy];
  const pts = (PRESETS[o.preset || 'linear'])();
  if (o.frame !== false) mk('rect', { x, y, width: w, height: h, fill: 'none', stroke: o.frameColor || 'rgb(44,51,59)', 'stroke-width': o.frameW || 1 }, g);
  if (o.grid !== false) {
    let s = ''; for (const gx of [-45, 45]) s += `M${P(gx, 0)[0]} ${y}V${y + h}`; for (const gy of [-90, 90]) s += `M${x} ${P(0, gy)[1]}H${x + w}`;
    mk('path', { d: s, stroke: o.gridColor || 'rgb(30,36,42)', 'stroke-width': o.gridW || 1 }, g);
    mk('path', { d: `M${x} ${zy}H${x + w}M${zx} ${y}V${y + h}`, stroke: o.axisColor || 'rgb(30,36,42)', 'stroke-width': o.gridW || 1, 'stroke-dasharray': o.dash || '4 3' }, g);
  }
  let d = '';
  for (const s of segs(pts)) for (let i = 0; i <= 40; i++) { const [a, b] = bez(s, i / 40), p = P(a, Math.max(-RG, Math.min(RG, b))); d += (d ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
  mk('path', { d, fill: 'none', stroke: o.color || C.tealFace, 'stroke-width': o.lineW || 2, 'stroke-linejoin': 'round' }, g);
  if (o.handles !== false) for (const [a, b] of pts) { const p = P(a, b); mk('circle', { cx: p[0], cy: p[1], r: o.handleR || 6, fill: o.color || C.tealFace, stroke: 'rgb(30,100,90)', 'stroke-width': 1 }, g); }
  if (o.live != null) {
    const out = evalCurve(pts, o.live), p = P(o.live, out), lc = o.liveColor || '#fff';
    mk('path', { d: `M${p[0]} ${zy}V${p[1]}M${zx} ${p[1]}H${p[0]}`, stroke: lc, 'stroke-opacity': .47, 'stroke-width': 1, 'stroke-dasharray': '1.5 2.5' }, g);
    mk('circle', { cx: p[0], cy: p[1], r: o.liveR || 3.5, fill: lc }, g);
    return out;
  }
}

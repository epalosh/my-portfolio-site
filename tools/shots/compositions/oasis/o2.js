/* Oasis round-2 helpers (project-local copy; the shared kit/overlay.js draws one colour).
   skeleton(): draws the real YOLO pose output (src.pose.json from models.py) the way Oasis 2.2 renders it:
     Oasis calls `res[0].plot(boxes=False, line_width=4)` (Oasis repo, 2.2.py), i.e. the Ultralytics pose palette on a
     BGR frame. Colours verified by sampling site/assets/img/oasis.jpg and demo frames f15/f16:
       face (nose/eyes/ears and ear-shoulder links) green, torso sides + hip line magenta, shoulder line + arms blue,
       legs orange. Keypoints: filled discs in the same colours (radius = line_width, limb thickness = line_width / 2).
     Oasis also draws its own "midline" (nose to mean ankle point) in pure blue, 3 px: optional here (midline: true).
   phone(): a big iPhone (kit .phone frame) holding a lock screen or the Oasis Devices screen, built with src/oasis/ui.js.
   spring(), ease helpers for window.seek-driven loops. */
import { mount, notif } from '/src/oasis/ui.js';
export const NS = 'http://www.w3.org/2000/svg';
export const mk = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const size = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = src; });

// Ultralytics pose palette as it lands on screen in Oasis (RGB)
export const C = { face: '#00FF00', torso: '#FF33FF', arm: '#0080FF', leg: '#FF9933', mid: '#0000FF' };
// Ultralytics COCO skeleton (0-indexed) with the part each limb is coloured as
const SK = [[15, 13, 'leg'], [13, 11, 'leg'], [16, 14, 'leg'], [14, 12, 'leg'], [11, 12, 'torso'], [5, 11, 'torso'], [6, 12, 'torso'],
  [5, 6, 'arm'], [5, 7, 'arm'], [6, 8, 'arm'], [7, 9, 'arm'], [8, 10, 'arm'],
  [1, 2, 'face'], [0, 1, 'face'], [0, 2, 'face'], [1, 3, 'face'], [2, 4, 'face'], [3, 5, 'face'], [4, 6, 'face']];
const KP = (i) => (i < 5 ? 'face' : i < 11 ? 'arm' : 'leg');
// order the skeleton "grows" in for draw-on loops: from the torso outward
const DEPTH = { 5: 0, 6: 0, 11: 0, 12: 0, 7: 1, 8: 1, 13: 1, 14: 1, 3: 1, 4: 1, 9: 2, 10: 2, 15: 2, 16: 2, 1: 2, 2: 2, 0: 3 };

/* skeleton(el, o) → { svg, img, g, limbs:[{el,len,depth,part}], dots:[{el,depth}], mid }
   o: { src, crop:[x,y,w,h], grade, lw (limb width, in 0.1%-of-crop units), r (dot radius, same units),
        conf (Ultralytics conf_thres, default .25), midline, fit, colors } */
export async function skeleton(el, o) {
  const [W, H] = await size(o.src);
  const [cx, cy, cw, ch] = o.crop || [0, 0, W, H];
  const svg = mk('svg', { viewBox: `${cx} ${cy} ${cw} ${ch}`, preserveAspectRatio: `xMidYMid ${o.fit || 'slice'}`, width: '100%', height: '100%' });
  svg.style.display = 'block';
  el.appendChild(svg);
  const img = mk('image', { href: o.src, x: 0, y: 0, width: W, height: H }, svg);
  if (o.grade) img.style.filter = o.grade;
  const u = cw / 1000, col = { ...C, ...(o.colors || {}) };
  const d = await (await fetch(o.src + '.pose.json')).json();
  const g = mk('g', {}, svg), out = { svg, img, g, limbs: [], dots: [], mid: null };
  const lw = (o.lw ?? 2.4) * u, r = (o.r ?? 4.6) * u, thr = o.conf ?? .25;
  for (const pp of d.people) {
    const k = pp.kpts, ok = (j) => k[j][2] >= thr;
    const dotsG = mk('g', {}, g), limbsG = mk('g', {}, g);
    // Ultralytics draws the keypoints first, then the limbs over them; o.dotsOnTop flips that
    if (o.dotsOnTop) g.appendChild(dotsG);
    k.forEach((q, j) => { if (!ok(j)) return;
      const c = mk('circle', { cx: q[0], cy: q[1], r, fill: col[KP(j)] }, dotsG);
      c.style.transformOrigin = `${q[0]}px ${q[1]}px`; c.style.transformBox = 'view-box';
      out.dots.push({ el: c, depth: DEPTH[j], j }); });
    for (const [a, b, part] of SK) { if (!ok(a) || !ok(b)) continue;
      // grow from the end nearer the torso
      const [p, q] = DEPTH[a] <= DEPTH[b] ? [k[a], k[b]] : [k[b], k[a]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const l = mk('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: col[part], 'stroke-width': lw, 'stroke-linecap': 'round' }, limbsG);
      out.limbs.push({ el: l, len, depth: Math.min(DEPTH[a], DEPTH[b]), part }); }
    if (o.midline && ok(0) && k[15][2] > .5 && k[16][2] > .5) { // Oasis 2.2: nose → mean ankle point, (255,0,0) BGR, 3 px
      const fx = (k[15][0] + k[16][0]) / 2, fy = (k[15][1] + k[16][1]) / 2;
      out.mid = mk('line', { x1: k[0][0], y1: k[0][1], x2: fx, y2: fy, stroke: col.mid, 'stroke-width': lw * (o.midW ?? 1.5), 'stroke-linecap': 'round' });
      g.insertBefore(out.mid, g.firstChild); // drawn on the frame before res.plot(), so it sits under the skeleton
      out.mid.dataset.len = Math.hypot(fx - k[0][0], fy - k[0][1]);
    }
  }
  return out;
}

// draw-on progress p (0..1) across depths; each limb grows over `span` of the timeline, dots pop when their limb arrives
export function drawOn(sk, p, span = .45) {
  const maxD = 3;
  for (const L of sk.limbs) {
    const s0 = (L.depth / maxD) * (1 - span), f = clamp((p - s0) / span);
    L.el.style.strokeDasharray = `${L.len} ${L.len}`; L.el.style.strokeDashoffset = L.len * (1 - easeOut(f));
    L.el.style.opacity = f > 0 ? 1 : 0;
  }
  for (const D of sk.dots) {
    const s0 = (Math.max(0, D.depth - .6) / maxD) * (1 - span), f = clamp((p - s0) / (span * .5));
    D.el.style.transform = `scale(${easeOutBack(f)})`; D.el.style.opacity = f > 0 ? 1 : 0;
  }
  if (sk.mid) { const f = clamp((p - .55) / .45), len = +sk.mid.dataset.len;
    sk.mid.style.strokeDasharray = `${len} ${len}`; sk.mid.style.strokeDashoffset = len * (1 - easeOut(f)); sk.mid.style.opacity = f > 0 ? 1 : 0; }
}

/* phone(host, o) → { phone, scr, ios, notif, dim }
   o: { w (frame width px), x, y, kind: 'lock'|'home', notifTop (pt), wall: CSS background for the lock screen,
        light (light lock text?) } */
export function phone(host, o) {
  const ph = document.createElement('div');
  ph.className = 'phone' + (o.cls ? ' ' + o.cls : '');
  ph.style.cssText = `--w:${o.w}px;left:${o.x}px;top:${o.y}px;${o.style || ''}`;
  const scr = document.createElement('div'); scr.className = 'scr'; ph.appendChild(scr); host.appendChild(ph);
  let ios;
  if (o.kind === 'home') {
    ios = mount(scr, 'home', { time: '2:53', banner: true });
  } else {
    ios = mount(scr, 'lock', { notifTop: o.notifTop ?? 262 });
    ios.querySelector('.sb > span').textContent = ''; // iPhone lock screens show no time in the status bar
    if (o.wall) ios.style.background = o.wall;
  }
  const n = ios.querySelector('.notif');
  const dim = document.createElement('div'); dim.className = 'aod'; scr.appendChild(dim);
  return { phone: ph, scr, ios, notif: n, dim };
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOutBack = (x, s = 1.7) => { x = clamp(x); return x <= 0 ? 0 : 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
// damped spring step response (t in s), ~ iOS default spring (response .5 s, damping .78 → slight overshoot)
export function spring(t, response = .5, damping = .78) {
  if (t <= 0) return 0;
  const w = 2 * Math.PI / response, wd = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + (damping * w / wd) * Math.sin(wd * t));
}

/* Notification motion. kind 'lock': rises + scales in from below (iOS lock-screen arrival); 'banner': drops from the
   top edge. t in ms, inAt/outAt in ms. Leaves gently (fade, slight shrink / slide back up) so the loop restarts clean. */
export function notifAt(n, t, { inAt = 1000, outAt = 4300, outDur = 550, kind = 'lock', response = .55, damping = .74 } = {}) {
  const s = spring((t - inAt) / 1000, response, damping);
  const o = clamp((t - outAt) / outDur); const oe = easeInOut(o);
  let y, sc, op, blur = 0;
  if (kind === 'banner') { y = -(1 - s) * 190; sc = .96 + .04 * Math.min(s, 1.02); op = clamp(s * 3);
    y += -oe * 120; op *= 1 - easeInOut(clamp(o / .55)); }
  else { y = (1 - s) * 70; sc = .86 + .14 * s; op = clamp((t - inAt) / 180);
    sc *= 1 - .05 * oe; y -= 10 * oe; op *= 1 - oe; blur = 6 * oe + (1 - clamp((t - inAt) / 220)) * 6; }
  if (t < inAt) op = 0;
  n.style.transform = `translateY(${y}px) scale(${sc})`;
  n.style.opacity = op;
  n.style.filter = blur > .05 ? `blur(${blur}px)` : '';
  return s;
}

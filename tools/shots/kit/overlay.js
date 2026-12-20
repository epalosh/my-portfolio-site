/* Draws real model output (pose / face JSON from models.py) as crisp vector over a photo.
   scene(el, opts) fills `el` with one SVG whose viewBox is the crop rect in source pixels, so the photo and every
   overlay share coordinates. Served over http by render.mjs / serve.mjs (file:// can't fetch JSON).

   opts: { src, crop: [x, y, w, h] (source px; omit for whole image), grade: CSS filter for the photo,
           pose: true | { color, box, label, only: [personIndex...] }, face: true | { color, mesh: 'dots'|'none' },
           fit: 'slice' (cover, default) | 'meet' } */
const NS = 'http://www.w3.org/2000/svg';
const COCO = [[5, 7], [7, 9], [6, 8], [8, 10], [5, 6], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]];

const mk = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const json = async (u) => { try { const r = await fetch(u); return r.ok ? r.json() : null; } catch { return null; } };
const size = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = src; });

export async function scene(el, o) {
  const [W, H] = await size(o.src);
  const [cx, cy, cw, ch] = o.crop || [0, 0, W, H];
  const svg = mk('svg', { viewBox: `${cx} ${cy} ${cw} ${ch}`, preserveAspectRatio: `xMidYMid ${o.fit || 'slice'}`, width: '100%', height: '100%' });
  svg.style.display = 'block';
  el.appendChild(svg);
  const img = mk('image', { href: o.src, x: 0, y: 0, width: W, height: H }, svg);
  if (o.grade) img.style.filter = o.grade;
  const u = cw / 1000; // one "unit" = 0.1% of the crop width, so strokes look the same at any crop
  if (o.pose) {
    const p = o.pose === true ? {} : o.pose;
    const d = await json(o.src + '.pose.json');
    const col = p.color || '#5EEAD4';
    (d?.people || []).forEach((pp, i) => {
      if (p.only && !p.only.includes(i)) return;
      const g = mk('g', {}, svg);
      const k = pp.kpts, ok = (j) => k[j][2] > (p.min ?? .35);
      if (p.box !== false) {
        const [x1, y1, x2, y2] = pp.box, L = Math.min(x2 - x1, y2 - y1) * .14;
        const sw = (p.boxW || 2.2) * u;
        for (const [ax, ay, sx, sy] of [[x1, y1, 1, 1], [x2, y1, -1, 1], [x1, y2, 1, -1], [x2, y2, -1, -1]])
          mk('path', { d: `M${ax} ${ay + sy * L}V${ay}H${ax + sx * L}`, fill: 'none', stroke: p.boxColor || col, 'stroke-width': sw }, g);
        if (p.frame) mk('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, fill: 'none', stroke: p.boxColor || col, 'stroke-width': u * .8, opacity: .45 }, g);
        if (p.label) {
          const fs = (p.labelSize || 13) * u, padX = fs * .55, t = typeof p.label === 'function' ? p.label(pp) : p.label;
          const tx = mk('text', { x: x1 + padX, y: y1 - fs * .62, 'font-family': 'JetBrains Mono, ui-monospace, monospace', 'font-size': fs, 'font-weight': 500, fill: p.labelInk || '#061412', 'letter-spacing': fs * .04 }, g);
          tx.textContent = t;
          requestAnimationFrame(() => {});
          const bw = t.length * fs * .62 + padX * 2;
          const r = mk('rect', { x: x1 - sw / 2, y: y1 - fs * 1.75, width: bw, height: fs * 1.75, fill: p.boxColor || col }, g);
          g.insertBefore(r, tx);
        }
      }
      for (const [a, b] of COCO) if (ok(a) && ok(b))
        mk('line', { x1: k[a][0], y1: k[a][1], x2: k[b][0], y2: k[b][1], stroke: col, 'stroke-width': (p.lineW || 3.2) * u, 'stroke-linecap': 'round', opacity: .95 }, g);
      k.forEach((q, j) => { if (ok(j)) mk('circle', { cx: q[0], cy: q[1], r: (p.dot || 4.2) * u, fill: p.dotFill || '#0E0E0E', stroke: col, 'stroke-width': 1.8 * u }, g); });
    });
  }
  if (o.face) {
    const f = o.face === true ? {} : o.face;
    const d = await json(o.src + '.face.json');
    if (d) {
      const col = f.color || '#5EEAD4', g = mk('g', {}, svg);
      if (f.mesh !== 'none') d.pts.forEach(([x, y], i) => { if (f.sparse && i % f.sparse) return; mk('circle', { cx: x, cy: y, r: (f.dot || 1.6) * u, fill: col, opacity: f.opacity ?? .9 }, g); });
      if (f.axes) { // head-pose axes from the nose tip (landmark 1), scaled to face width
        const [nx, ny] = d.pts[1], fw = Math.abs(d.pts[454][0] - d.pts[234][0]), r = (a) => a * Math.PI / 180;
        const len = fw * .55;
        const ax = [[Math.cos(r(d.yaw)), Math.sin(r(d.roll)), '#F87171'], [Math.sin(r(d.roll)) * -1, -Math.cos(r(d.pitch)), '#4ADE80'], [Math.sin(r(d.yaw)), Math.sin(r(d.pitch)) * .9, '#60A5FA']];
        for (const [dx, dy, c] of ax) mk('line', { x1: nx, y1: ny, x2: nx + dx * len, y2: ny + dy * len, stroke: c, 'stroke-width': 3 * u, 'stroke-linecap': 'round' }, g);
      }
      el.dataset.yaw = d.yaw; el.dataset.pitch = d.pitch; el.dataset.roll = d.roll;
      el.dispatchEvent(new CustomEvent('face', { detail: d }));
    }
  }
  return svg;
}

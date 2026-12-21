// Peek kit: Peek's real interface on a 14" MacBook Pro screen, in HTML, following the app's own Scene.swift (the
// renderer behind its App Store screenshots and README animations): the same sizes, colours, ring-light geometry,
// safe-triangle shape and motion. Screen coordinates are points, origin top-left (Scene.swift is bottom-left).
//
//   const s = Peek.screen(parentEl, { wall: 'catalina' | 'graphite' | 'night', desktop: false });
//   s.set({ cursor: {x, y, a}, card: {x, y, w, h, a, s, hover, flash, light}, ghosts: [rect], guide: {apex, a},
//           ring: {b, a, warmth}, dim: 0..1, wallDim: 0..1, thumb: {a, k}, editor: {a, box, landing},
//           menu: {a, hi, enable, ring, warmth, b, dim}, apOn: bool, notchGlow: 0..1 });
//   Peek.flat(parent, { width, left, top })  -> { el, screen }   a front-on MacBook (Peek's screenshots' framing)
//   Peek.mac3d(world, opts)                  -> { lp, screen }   the CSS-3D laptop (compositions/satori/laptop.js)
(function () {
  const W = 1512, H = 982, BAR = 33;
  const NOTCH = { x: W / 2 - 93, y: 0, w: 186, h: 33 };
  const HOME = { x: W / 2 - 200, y: BAR + 10, w: 400, h: 250 };
  const SRC = '/src/peek/';
  let uid = 0;

  // ---------- easing and keyframes ----------
  const ease = {
    io: (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
    io5: (x) => x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2,
    sine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
    out: (x) => 1 - Math.pow(1 - x, 3),
    out5: (x) => 1 - Math.pow(1 - x, 5),
    in: (x) => x * x * x,
    seg: (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))),
    lerp: (a, b, k) => a + (b - a) * k,
    smooth: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); },
  };
  const ramp = (t, a, b, e = ease.smooth) => e(ease.seg(t, a, b));
  // a pointer path through [t, x, y] keys, eased in and out on each leg (Motion.track in the app's tools),
  // with a slight arc so it reads as a hand
  function track(t, keys, arc = 0.06) {
    if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
    for (let i = 1; i < keys.length; i++) {
      const [t1, x1, y1] = keys[i], [t0, x0, y0] = keys[i - 1];
      if (t <= t1) {
        const k = ease.io(ease.seg(t, t0, t1)), dx = x1 - x0, dy = y1 - y0, bow = Math.sin(Math.PI * k) * arc;
        return { x: x0 + dx * k - dy * bow, y: y0 + dy * k + dx * bow };
      }
    }
    const l = keys[keys.length - 1];
    return { x: l[1], y: l[2] };
  }
  function keys(t, ks, e = ease.io) { // scalar keys [t, v]
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return ease.lerp(ks[i - 1][1], ks[i][1], e(ease.seg(t, ks[i - 1][0], ks[i][0])));
    return ks[ks.length - 1][1];
  }

  // ---------- ring light (RingLightStyle.swift) ----------
  function ringGeo(b, size) {
    b = Math.min(1, Math.max(0, b));
    if (b <= 0.5) {
      const k = b / 0.5, thickness = 6 + 54 * Math.pow(k, 1.4);
      return { gap: 14, thickness, glow: 20 + 100 * k, outerR: 22 + Math.min(thickness, 22), innerR: 22 };
    }
    const k = (b - 0.5) / 0.5, fill = Math.min(size.w, size.h) / 2 + 1;
    return { gap: 14 * (1 - k), thickness: 60 + (fill - 60) * Math.pow(k, 1.6), glow: 120, outerR: 44 * (1 - k), innerR: 22 + 80 * k };
  }
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
  }
  function bandPath(g, size) {
    const o = { x: g.gap, y: g.gap, w: size.w - 2 * g.gap, h: size.h - 2 * g.gap };
    let d = rr(o.x, o.y, o.w, o.h, g.outerR);
    const i = { x: o.x + g.thickness, y: o.y + g.thickness, w: o.w - 2 * g.thickness, h: o.h - 2 * g.thickness };
    if (i.w > 0 && i.h > 0) d += rr(i.x, i.y, i.w, i.h, g.innerR);
    return d;
  }
  function ringColor(t) {
    const cool = [0.72, 0.84, 1], white = [1, 1, 1], warm = [1, 0.68, 0.38];
    const [a, b, k] = t < 0.5 ? [cool, white, t * 2] : [white, warm, (t - 0.5) * 2];
    return a.map((v, i) => v + (b[i] - v) * k);
  }
  const rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
  const hot = (c) => c.map((v) => v + (1 - v) * 0.6);

  // ---------- the safe triangle (Aim.swift): hull of the exit point and the card's rounded corners ----------
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function aimRegion(apex, r, rad = 16) {
    const pts = [[apex.x, apex.y]];
    const cs = [[r.x + r.w - rad, r.y + rad, -0.5], [r.x + r.w - rad, r.y + r.h - rad, 0], [r.x + rad, r.y + r.h - rad, 0.5], [r.x + rad, r.y + rad, 1]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= 6; i++) { const a = (a0 + i / 12) * Math.PI; pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]); }
    return hull(pts);
  }

  // ---------- small vector icons ----------
  const ico = {
    aperture: (s, c = '#fff', w = 2.2) => `<svg width="${s}" height="${s}" viewBox="230 230 564 564"><g fill="none" stroke="${c}" stroke-width="${w * 564 / s}" stroke-linecap="round"><circle cx="512" cy="512" r="250"/><line x1="512" y1="407" x2="264.86" y2="549.69"/><line x1="421.07" y1="459.5" x2="421.07" y2="744.88"/><line x1="421.07" y1="564.5" x2="668.21" y2="707.19"/><line x1="512" y1="617" x2="759.14" y2="474.31"/><line x1="602.93" y1="564.5" x2="602.93" y2="279.12"/><line x1="602.93" y1="459.5" x2="355.79" y2="316.81"/></g></svg>`,
    wifi: `<svg width="17" height="13" viewBox="0 0 17 13"><g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"><path d="M1.2 4.6a10.4 10.4 0 0 1 14.6 0"/><path d="M3.7 7.2a6.8 6.8 0 0 1 9.6 0"/></g><circle cx="8.5" cy="10.6" r="1.8" fill="#fff"/></svg>`,
    battery: `<svg width="26" height="13" viewBox="0 0 26 13"><rect x=".7" y=".7" width="22" height="11.6" rx="3.4" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/><rect x="2.4" y="2.4" width="14" height="8.2" rx="1.9" fill="#fff"/><path d="M24 4.4v4.2a2.2 2.2 0 0 0 0-4.2z" fill="rgba(255,255,255,.55)"/></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 15 15"><g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"><circle cx="6.2" cy="6.2" r="4.6"/><path d="M9.7 9.7l4 4"/></g></svg>`,
    cc: `<svg width="17" height="14" viewBox="0 0 17 14"><g fill="none" stroke="#fff" stroke-width="1.4"><rect x=".9" y=".9" width="15.2" height="5" rx="2.5"/><rect x=".9" y="8.1" width="15.2" height="5" rx="2.5"/></g><circle cx="12.6" cy="3.4" r="1.6" fill="#fff"/><circle cx="4.4" cy="10.6" r="1.6" fill="#fff"/></svg>`,
    pin: `<svg viewBox="0 0 24 24"><g fill="none" stroke="#fff" stroke-width="1.83" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5L11 8.5L7 10L5.5 11.5L12.5 18.5L14 17L15.5 13L19.5 9"/><path d="M9 15L4.5 19.5"/><path d="M14.5 4L20 9.5"/></g></svg>`,
    pinFill: `<svg viewBox="0 0 24 24"><g fill="#fff" stroke="#fff" stroke-width="1.83" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4.5L11 8.5L7 10L5.5 11.5L12.5 18.5L14 17L15.5 13L19.5 9Z"/><path d="M9 15L4.5 19.5"/><path d="M14.5 4L20 9.5"/></g></svg>`,
    shutter: `<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.75" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="14" cy="14" r="9" fill="rgba(255,255,255,.92)"/></svg>`,
    cursor: `<svg viewBox="-2 -2 24 34" width="24" height="34"><path d="M1 1 L1 23.2 L6.3 18 L9.9 26.4 L13.4 24.9 L9.8 16.7 L17.2 16.7 Z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    messages: `<svg viewBox="0 0 40 40"><defs><linearGradient id="pkmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ef06a"/><stop offset="1" stop-color="#1bc12d"/></linearGradient></defs><rect width="40" height="40" rx="9" fill="url(#pkmg)"/><path d="M20 9.5c-6.6 0-11.5 4.2-11.5 9.4 0 3 1.6 5.6 4.2 7.3-.3 1.6-1.1 3.1-2.4 4.2 2.4 0 4.6-.8 6.2-2.1 1.1.3 2.3.4 3.5.4 6.6 0 11.5-4.2 11.5-9.5S26.6 9.5 20 9.5z" fill="#fff"/></svg>`,
    folder: `<svg viewBox="0 0 64 64"><path d="M5 15a4 4 0 0 1 4-4h15l5 5h26a4 4 0 0 1 4 4v4H5z" fill="#3a8be0"/><rect x="5" y="20" width="54" height="35" rx="4" fill="#6cb4f5"/><rect x="5" y="20" width="54" height="3" fill="#8cc7fa"/></svg>`,
    doc: `<svg viewBox="0 0 64 64"><path d="M14 6h26l12 12v40H14z" fill="#fdfdfd"/><path d="M40 6v12h12" fill="#dcdcdc"/><g stroke="#b9b9b9" stroke-width="1.6"><path d="M20 28h26M20 34h26M20 40h26M20 46h18"/></g></svg>`,
    png: `<svg viewBox="0 0 64 64"><path d="M14 6h26l12 12v40H14z" fill="#fdfdfd"/><path d="M40 6v12h12" fill="#dcdcdc"/><rect x="19" y="27" width="28" height="20" rx="2" fill="#8fb5d9"/><path d="M19 43l8-8 6 6 4-3 10 9H19z" fill="#4f7fa8"/><circle cx="40" cy="32" r="2.6" fill="#f6e08a"/></svg>`,
  };

  const WALLS = {
    catalina: `<img src="${SRC}catalina.jpg" style="object-position:50% 55%">`,
    graphite: `<div style="background:radial-gradient(120% 90% at 30% 20%, #3b3d44 0%, #1b1c20 45%, #0b0b0d 100%)"></div>`,
    night: `<div style="background:radial-gradient(90% 80% at 65% 30%, #2b2f4a 0%, #14152a 45%, #07070d 100%)"></div>`,
    dusk: `<div style="background:linear-gradient(170deg, #4b3f72 0%, #b26a8f 46%, #e7a873 78%, #f0c79a 100%)"></div>`,
  };

  function screen(parent, opt = {}) {
    const id = ++uid;
    const el = document.createElement('div');
    el.className = 'pk-screen';
    const ringSize = { w: W, h: H - BAR };
    el.innerHTML = `
      <div class="pk-wall">${WALLS[opt.wall ?? 'catalina'] ?? opt.wall}</div>
      <div class="pk-walldim"></div>
      ${opt.desktop ? `<div class="pk-note"><div class="ic">${ico.messages}</div><div class="who">Sam</div><div class="msg">Call in 5? Bring the slides</div><div class="t">now</div></div>
        ${[['folder', 'Projects'], ['doc', 'Notes.txt'], ['png', 'Peek Photo.png']].map(([k, n], i) => `<div class="pk-icon" style="left:${W - 58 - 60}px;top:${BAR + 140 + i * 104 - 40}px">${ico[k]}<span>${n}</span></div>`).join('')}` : ''}
      <div class="pk-dim"></div>
      <div class="pk-ring" style="opacity:0;overflow:hidden"><svg viewBox="0 0 ${ringSize.w} ${ringSize.h}">
        <defs><filter id="pkw${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur class="bw" stdDeviation="40"/></filter>
        <filter id="pkt${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur class="bt" stdDeviation="10"/></filter></defs>
        <path class="gw" fill-rule="evenodd" filter="url(#pkw${id})" opacity=".9"/><path class="gt" fill-rule="evenodd" filter="url(#pkt${id})"/>
        <path class="band" fill-rule="evenodd"/></svg></div>
      <div class="pk-bar"><div class="l"><span class="apple"></span><b>Finder</b><span>File</span><span>Edit</span><span>View</span><span>Go</span><span>Window</span><span>Help</span></div>
        <div class="r"><span class="ap">${ico.aperture(16)}</span>${ico.wifi}${ico.battery}${ico.search}${ico.cc}<span>Tue Dec 16&nbsp;&nbsp;9:41 AM</span></div></div>
      <div class="pk-notch"></div>
      <svg class="pk-guide" viewBox="0 0 ${W} ${H}"><polygon fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-dasharray="5 4" stroke-linejoin="round"/><circle r="3.5" fill="rgba(255,255,255,.85)"/></svg>
      <div class="pk-ghosts"></div>
      <div class="pk-card" style="opacity:0"><div class="ph"><img src="${opt.photo ?? SRC + 'portrait.jpg'}"><div class="warm"></div><div class="flash"></div></div><div class="edge"></div>
        <div class="pin">${ico.pin}</div><div class="shut">${ico.shutter}</div></div>
      <div class="pk-thumb"><img src="${opt.photo ?? SRC + 'portrait.jpg'}"></div>
      <div class="pk-editor">${editorSVG()}<div class="pk-hud"><h4>Adjust the hover area</h4><p>Drag the blue box to any edge of the screen.</p>
        <span class="b" style="left:18px">Use Notch</span><span class="b" style="right:78px">Cancel</span><span class="b p" style="right:18px">Save</span></div></div>
      <div class="pk-menu">${menuHTML()}</div>
      <div class="pk-cursor">${ico.cursor}</div>`;
    parent.appendChild(el);
    const q = (s) => el.querySelector(s);
    const r = { ring: q('.pk-ring'), gw: q('.pk-ring .gw'), gt: q('.pk-ring .gt'), band: q('.pk-ring .band'), bw: q('.pk-ring .bw'), bt: q('.pk-ring .bt'),
      card: q('.pk-card'), img: q('.pk-card img'), warm: q('.pk-card .warm'), flash: q('.pk-card .flash'), pin: q('.pk-card .pin'), shut: q('.pk-card .shut'),
      guide: q('.pk-guide'), poly: q('.pk-guide polygon'), dot: q('.pk-guide circle'), ghosts: q('.pk-ghosts'), thumb: q('.pk-thumb'),
      editor: q('.pk-editor'), box: q('.pk-editor .box'), land: q('.pk-editor .land'), menu: q('.pk-menu'), cursor: q('.pk-cursor'),
      dim: q('.pk-dim'), walldim: q('.pk-walldim'), ap: q('.pk-bar .ap'), notch: q('.pk-notch') };
    // the status menu hangs under Peek's menu bar icon
    const apRect = () => { const a = r.ap, rr = a.parentElement; return { x: rr.offsetLeft + a.offsetLeft, w: a.offsetWidth }; };
    const ap = apRect();
    r.menu.style.left = Math.round(ap.x - 12) + 'px'; r.menu.style.top = (BAR + 4) + 'px';
    let lastRing = '';

    function set(s) {
      // pointer
      if (s.cursor) { r.cursor.style.opacity = s.cursor.a ?? 1; r.cursor.style.transform = `translate(${s.cursor.x - 1}px,${s.cursor.y - 1}px) scale(${s.cursor.scale ?? 1})`; r.cursor.style.transformOrigin = '1px 1px'; }
      else r.cursor.style.opacity = 0;
      r.walldim.style.opacity = s.wallDim ?? 0;
      r.dim.style.opacity = (s.dim ?? 0) * 0.85;
      // ring light
      const R = s.ring;
      if (R && (R.a ?? 1) > 0) {
        const key = R.b.toFixed(4) + '|' + (R.warmth ?? 0.55).toFixed(3);
        if (key !== lastRing) {
          const g = ringGeo(R.b, ringSize), d = bandPath(g, ringSize), c = ringColor(R.warmth ?? 0.55);
          r.gw.setAttribute('d', d); r.gt.setAttribute('d', d); r.band.setAttribute('d', d);
          r.gw.setAttribute('fill', rgb(c)); r.gt.setAttribute('fill', rgb(c)); r.band.setAttribute('fill', rgb(hot(c)));
          r.bw.setAttribute('stdDeviation', g.glow); r.bt.setAttribute('stdDeviation', Math.min(g.thickness, 30) * 0.75);
          lastRing = key;
        }
        r.ring.style.opacity = R.a ?? 1;
        if (s.cursor && (s.cursor.a ?? 1) > 0 && R.hole !== false) {
          const cx = s.cursor.x + 5, cy = s.cursor.y + 8 - BAR;
          const st = []; for (let i = 0; i <= 10; i++) { const k = i / 10; st.push(`rgba(0,0,0,${ease.smooth(k).toFixed(3)}) ${(26 + 124 * k).toFixed(1)}px`); }
          const m = `radial-gradient(circle at ${cx}px ${cy}px, rgba(0,0,0,0) 0px, ${st.join(',')})`;
          r.ring.style.webkitMaskImage = m; r.ring.style.maskImage = m;
        } else { r.ring.style.webkitMaskImage = 'none'; r.ring.style.maskImage = 'none'; }
      } else r.ring.style.opacity = 0;
      // the card
      const C = s.card;
      if (C && (C.a ?? 1) > 0) {
        Object.assign(r.card.style, { left: C.x + 'px', top: C.y + 'px', width: C.w + 'px', height: C.h + 'px', opacity: C.a ?? 1, transform: `scale(${C.s ?? 1})` });
        r.pin.style.opacity = r.shut.style.opacity = C.hover ?? 0;
        r.pin.innerHTML = C.pinned ? ico.pinFill : ico.pin;
        r.flash.style.opacity = C.flash ?? 0;
        const L = C.light ?? 0, c = ringColor(R?.warmth ?? 0.55);
        r.img.style.filter = L ? `brightness(${1 + 0.28 * L}) contrast(${1 - 0.06 * L}) saturate(${1 + 0.05 * L})` : '';
        r.warm.style.background = rgb(c); r.warm.style.opacity = 0.35 * L;
        r.img.style.transform = `scale(${1.02 + 0.012 * Math.sin((s.t ?? 0) / 900)}) translate(${0.4 * Math.sin((s.t ?? 0) / 1300)}%, ${0.3 * Math.cos((s.t ?? 0) / 1100)}%)`;
      } else r.card.style.opacity = 0;
      // ghosts
      const G = s.ghosts ?? [];
      r.ghosts.innerHTML = G.map((g) => `<div class="pk-ghost" style="position:absolute;left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px;opacity:${g.a ?? 1}"><svg viewBox="-2 -2 ${g.w + 4} ${g.h + 4}"><rect x=".75" y=".75" width="${g.w - 1.5}" height="${g.h - 1.5}" rx="16" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5" stroke-dasharray="6 5"/></svg></div>`).join('');
      // guide
      if (s.guide && C && (s.guide.a ?? 1) > 0) {
        r.guide.style.opacity = s.guide.a ?? 1;
        r.poly.setAttribute('points', aimRegion(s.guide.apex, C).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
        r.dot.setAttribute('cx', s.guide.apex.x); r.dot.setAttribute('cy', s.guide.apex.y);
      } else r.guide.style.opacity = 0;
      // snapshot thumbnail
      if (s.thumb) { r.thumb.style.opacity = s.thumb.a ?? 1; r.thumb.style.transform = `translateX(${(1 - (s.thumb.k ?? 1)) * 220}px)`; }
      else r.thumb.style.opacity = 0;
      // editor
      if (s.editor && (s.editor.a ?? 1) > 0) {
        r.editor.style.opacity = s.editor.a ?? 1;
        const b = s.editor.box, l = s.editor.landing;
        if (b) { r.box.setAttribute('x', b.x + 1); r.box.setAttribute('y', b.y + 1); r.box.setAttribute('width', b.w - 2); r.box.setAttribute('height', b.h - 2); }
        if (l) { r.land.setAttribute('x', l.x + 1); r.land.setAttribute('y', l.y + 1); r.land.setAttribute('width', l.w - 2); r.land.setAttribute('height', l.h - 2); }
      } else r.editor.style.opacity = 0;
      // status menu
      const M = s.menu;
      r.ap.classList.toggle('on', !!(M && (M.a ?? 1) > 0.01) || !!s.apOn);
      if (M && (M.a ?? 1) > 0) {
        r.menu.style.opacity = M.a ?? 1;
        r.menu.style.transform = `scale(${0.98 + 0.02 * (M.a ?? 1)})`;
        r.menu.querySelectorAll('.row').forEach((row) => row.classList.toggle('hi', !!M.hi && row.dataset.k === M.hi));
        const sw = (k, on) => { const e = r.menu.querySelector(`[data-k="${k}"] .pk-sw`); e.style.background = on ? '#0a84ff' : 'rgba(255,255,255,.2)'; e.firstChild.style.left = on ? '15.5px' : '1.5px'; };
        sw('enable', M.enable ?? true); sw('ring', M.ring ?? false);
        const sl = (k, v) => { const e = r.menu.querySelector(`[data-k="${k}"] .pk-sl`); e.firstChild.style.width = v * 100 + '%'; e.lastChild.style.left = `calc(8px + ${v} * (100% - 16px))`; };
        sl('warmth', M.warmth ?? 0.55); sl('bright', M.b ?? 0.25); sl('dim', M.dim ?? 0);
        r.menu.querySelectorAll('.row.sl').forEach((row) => row.style.color = (M.ring ?? false) ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.28)');
      } else r.menu.style.opacity = 0;
      r.notch.style.boxShadow = s.notchGlow ? `0 0 ${18 * s.notchGlow}px ${4 * s.notchGlow}px rgba(255,255,255,${0.18 * s.notchGlow})` : '';
    }
    set({});
    return { el, set, ap: { x: ap.x + ap.w / 2, y: BAR / 2 } };
  }

  function editorSVG() {
    const b = 80; let grid = '';
    for (let x = 0; x <= W; x += 20) grid += `M${x} 0V${H}`;
    for (let y = 0; y <= H; y += 20) grid += `M0 ${y}H${W}`;
    const band = `M0 0H${W}V${H}H0Z M${b} ${b}V${H - b}H${W - b}V${b}Z`;
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><clipPath id="pkband"><path d="${band}" clip-rule="evenodd"/></clipPath>
      <filter id="pkbg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs>
      <path d="${band}" fill="rgba(10,132,255,.26)" fill-rule="evenodd"/>
      <path d="${grid}" stroke="rgba(10,132,255,.3)" stroke-width=".5" clip-path="url(#pkband)"/>
      <rect x="${b}" y="${b}" width="${W - 2 * b}" height="${H - 2 * b}" fill="none" stroke="rgba(10,132,255,.45)"/>
      <rect class="land" rx="8" fill="none" stroke="rgba(10,132,255,.6)" stroke-width="2" stroke-dasharray="7 4"/>
      <g><rect class="box" rx="8" fill="rgba(10,132,255,.55)" stroke="#0a84ff" stroke-width="3" stroke-dasharray="7 4" style="filter:drop-shadow(0 0 9px rgba(10,132,255,.9))"/></g></svg>`;
  }
  function menuHTML() {
    const sw = (k, t, h) => `<div class="row sw" data-k="${k}" style="height:${h}px">${t}<span class="pk-sw"><i></i></span></div>`;
    const sl = (k, t) => `<div class="row sl" data-k="${k}">${t}<span class="pk-sl"><b></b><i></i></span></div>`;
    const it = (k, t, x = '') => `<div class="row" data-k="${k}">${t}${x}</div>`;
    return sw('enable', 'Enable', 32) + '<div class="sep"></div>' + sw('ring', 'Ring Light', 28) + sl('warmth', 'Warmth') + sl('bright', 'Brightness') + sl('dim', 'Dim Screen')
      + '<div class="sep"></div><div class="row hd">Settings</div>' + it('pin', 'Pin') + it('guides', 'Show Guide Lines') + it('login', 'Enable at Login', '<span class="k">✓</span>')
      + it('reset', 'Reset Card Position') + it('hover', 'Adjust Hover Area…') + '<div class="sep"></div>' + it('tut', 'Tutorial') + it('snaps', 'Show Snapshots Folder')
      + '<div class="sep"></div><div class="row dis">Lifetime peeks: 1,284</div><div class="sep"></div>' + it('quit', 'Quit', '<span class="k">⌘Q</span>');
  }

  // ---------- frames ----------
  // A front-on MacBook: the lid's bezel, the screen and the base's front edge (Peek's App Store framing).
  function flat(parent, o = {}) {
    const sw = o.width ?? 900, k = sw / W, sh = H * k, b = Math.max(4, sw * 0.0125), bb = b * 1.15;
    const el = document.createElement('div'); el.className = 'pk-flat';
    const lw = sw + 2 * b, lh = sh + b + bb, bw = lw * 1.065, bh = Math.max(6, sw * 0.019);
    el.style.cssText = `left:${o.left ?? 0}px;top:${o.top ?? 0}px;width:${bw}px;height:${lh + bh}px`;
    el.innerHTML = `<div class="lid" style="left:${(bw - lw) / 2}px;top:0;width:${lw}px;height:${lh}px"></div>
      <div class="scrn" style="left:${(bw - lw) / 2 + b}px;top:${b}px;width:${sw}px;height:${sh}px"><div class="in" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${k});transform-origin:0 0"></div></div>
      <div class="base" style="left:0;top:${lh}px;width:${bw}px;height:${bh}px"><i></i></div>`;
    parent.appendChild(el);
    const scr = screen(el.querySelector('.in'), o);
    // where a screen point lands on the page (for cameras)
    const at = (x, y) => ({ x: (o.left ?? 0) + (bw - lw) / 2 + b + x * k, y: (o.top ?? 0) + b + y * k });
    return { el, screen: scr, k, at, size: { w: bw, h: lh + bh } };
  }
  // The CSS-3D MacBook from the Satori loops, with Peek's screen in its glass (1440 / 1512 = 0.9524 fills it exactly).
  function mac3d(world, o = {}) {
    const lp = Laptop.create(world, { lid: o.lid ?? 108, floor: o.floor, shadow: o.shadow, finish: o.finish, screen: '' });
    const scr = lp.front.querySelector('.scr');
    scr.querySelector('.app').style.display = 'none';
    lp.front.querySelector('.notch').style.display = 'none';
    const holder = document.createElement('div');
    holder.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${1440 / W});transform-origin:0 0`;
    scr.insertBefore(holder, scr.firstChild);
    const s = screen(holder, o);
    return { lp, screen: s };
  }
  // world position of a Peek screen point (in points) on the 3D laptop's lid
  function point3d(lidDeg, x, y) { return Laptop.screenPoint(lidDeg, x * 1440 / W, y * 1440 / W - 35); }

  // Card helpers matching the app's motion (make-animations.swift): opens in .25s from 94% scale, anchored at its top;
  // closes in .15s to 97%.
  function cardAt(t, rect, open, close, extra = {}) {
    const o = ramp(t, open, open + 250), c = close == null ? 0 : ramp(t, close, close + 150);
    return { ...rect, a: o * (1 - c), s: c > 0 ? 1 - 0.03 * c : 0.94 + 0.06 * o, ...extra };
  }

  window.Peek = { W, H, BAR, NOTCH, HOME, ease, ramp, track, keys, screen, flat, mac3d, point3d, cardAt, ico, ringColor, rgb };
})();

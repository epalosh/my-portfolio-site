// Satori round 2: a CSS-3D MacBook Pro 14-style laptop with a real Satori capture on its screen.
// Usage:
//   const lp = Laptop.create(worldEl, { finish: 'black'|'silver', lid: 110, screen: '<img src=…>' | (appEl) => {} , floor: true });
//   lp.setLid(deg)        // 0 closed … ~112 open
//   lp.setOn(0..1)        // screen brightness (0 = off/black)
//   lp.app                // the 1440×900 app area inside the screen (put captures here)
//   Laptop.camera(stageEl, worldEl, { yaw, pitch, dist, target: [x,y,z], lens, x, y })
//     yaw/pitch in degrees (pitch > 0 looks down onto the deck), dist in px from the target, lens = CSS perspective (px).
// World units: px, 1 px = one CSS px of the 1440×900 captures (≈ 4.77 px per mm of a real 14" MacBook Pro).
// Origin: centre of the deck's top surface. x right, y down, z toward the viewer (front edge at +D/2).
(function () {
  const K = 1440 / 302; const mm = (v) => v * K;
  const D = { W: mm(312.6), D: mm(221.2), T: mm(10.5), lidT: mm(4.4), r: mm(9.5), scrW: 1440, scrH: 935, bar: 35, bezTop: mm(6.2), bezBot: mm(11.5) };
  D.lidH = D.bezTop + D.scrH + D.bezBot;
  D.hingeZ = -D.D / 2 + mm(5.5);
  const LIGHT = norm([0.28, -0.85, 0.5]); // from above, front, slightly right
  function norm(v) { const l = Math.hypot(...v); return v.map((x) => x / l); }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const shadePct = (n, amb = 0.42) => Math.round((1 - (amb + (1 - amb) * Math.max(0, dot(n, LIGHT)))) * 100);

  function el(parent, cls, w, h, tf, style = '') {
    const e = document.createElement('div');
    e.className = cls;
    e.style.cssText = `width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h / 2}px;transform:${tf};${style}`;
    parent.appendChild(e); return e;
  }

  function keyboard(deck) {
    const kbW = mm(273), u = kbW / 15, gap = mm(1.9), x0 = (D.W - kbW) / 2, y0 = mm(10.5);
    const well = document.createElement('div'); well.className = 'well';
    Object.assign(well.style, { left: x0 - mm(1.6) + 'px', top: y0 - mm(1.6) + 'px', width: kbW + mm(3.2) - gap + 'px', height: 6 * u + mm(3.2) - gap + 'px' });
    deck.appendChild(well);
    const rows = [
      [['esc', 1.5, 'mod'], ...Array.from({ length: 12 }, () => ['', 1]), ['', 1, 'tid']],
      [...'`1234567890-='.split('').map((c) => [c, 1]), ['delete', 1.5, 'mod r']],
      [['tab', 1.5, 'mod'], ...'QWERTYUIOP[]\\'.split('').map((c) => [c, 1])],
      [['caps lock', 1.8, 'mod'], ...'ASDFGHJKL;\''.split('').map((c) => [c, 1]), ['return', 1.7, 'mod r']],
      [['shift', 2.3, 'mod'], ...'ZXCVBNM,./'.split('').map((c) => [c, 1]), ['shift', 2.2, 'mod r']],
      [['fn', 1, 'mod'], ['control', 1, 'mod'], ['option', 1, 'mod'], ['command', 1.25, 'mod'], ['', 5], ['command', 1.25, 'mod r'], ['option', 1, 'mod r'], ['◀', 1, 'arw'], ['▲▼', 1, 'ud'], ['▶', 1, 'arw']],
    ];
    rows.forEach((row, ri) => {
      const total = row.reduce((s, k) => s + k[1], 0), sc = 15 / total;
      let x = 0;
      for (const [label, w0, cls] of row) {
        const w = w0 * sc * u, kx = x0 + x, ky = y0 + ri * u;
        const mk = (top, h, txt) => { const k = document.createElement('div'); k.className = 'key ' + (cls || ''); k.textContent = txt;
          Object.assign(k.style, { left: kx + 'px', top: top + 'px', width: w - gap + 'px', height: h + 'px' });
          if (cls === 'arw' || cls === 'ud') { k.style.fontSize = '9px'; k.style.color = 'rgba(235,235,240,.55)'; }
          deck.appendChild(k); };
        if (cls === 'arw') mk(ky + u / 2, u / 2 - gap, label);
        else if (cls === 'ud') { mk(ky, u / 2 - gap / 2, '▲'); mk(ky + u / 2 + gap / 2, u / 2 - gap, '▼'); }
        else mk(ky, u - gap, label);
        x += w;
      }
    });
    // speaker grilles either side of the keyboard
    for (const side of [0, 1]) {
      const g = document.createElement('div'); g.className = 'grille';
      const gw = mm(10.5);
      Object.assign(g.style, { left: (side ? D.W - mm(5.6) - gw : mm(5.6)) + 'px', top: y0 + 'px', width: gw + 'px', height: 6 * u - gap + 'px' });
      deck.appendChild(g);
    }
    // trackpad
    const pw = mm(133), ph = mm(80), p = document.createElement('div'); p.className = 'pad';
    Object.assign(p.style, { left: (D.W - pw) / 2 + 'px', top: D.D - mm(9.5) - ph + 'px', width: pw + 'px', height: ph + 'px' });
    deck.appendChild(p);
    // the thumb scoop at the front edge
    const s = document.createElement('div'); s.className = 'scoop';
    Object.assign(s.style, { left: (D.W - mm(62)) / 2 + 'px', top: D.D - mm(2.2) + 'px', width: mm(62) + 'px', height: mm(2.2) + 'px' });
    deck.appendChild(s);
    const spill = document.createElement('div'); spill.className = 'spill'; deck.appendChild(spill);
    return spill;
  }

  function create(world, opt = {}) {
    const root = document.createElement('div'); root.className = 'lp' + (opt.finish === 'silver' ? ' silver' : '');
    world.appendChild(root);
    const faces = []; // [element, normal (local), inLid]
    const hw = D.W / 2, hd = D.D / 2, r = D.r, T = D.T;

    // floor shadow (a plane just under the base)
    if (opt.floor !== false) {
      const f = el(root, 'lp-f lp-floor', D.W * 1.7, D.D * 2.0, `translate3d(0px,${T + 1}px,${mm(4)}px) rotateX(90deg)`,
        `background:radial-gradient(ellipse 50% 36% at 50% 50%, rgba(0,0,0,${opt.shadow ?? 0.75}), rgba(0,0,0,${(opt.shadow ?? 0.75) * 0.35}) 55%, transparent 72%);backface-visibility:visible`);
      faces.push([f, null]);
    }
    // optional 3D floor grid (Satori brand), fading out radially
    if (opt.grid) {
      const g = opt.grid, s = g.size ?? 7000, c = g.cell ?? 160, col = g.color ?? 'rgba(94,234,212,.13)';
      el(root, 'lp-f lp-floor', s, s, `translate3d(${g.x ?? 0}px,${T + 2}px,${g.z ?? 0}px) rotateX(90deg)`,
        `background-image:linear-gradient(${col} 2px, transparent 2px),linear-gradient(90deg, ${col} 2px, transparent 2px);background-size:${c}px ${c}px;background-position:${s / 2 % c}px ${s / 2 % c}px;` +
        `-webkit-mask-image:radial-gradient(circle at 50% 50%, #000 ${g.inner ?? 8}%, transparent ${g.outer ?? 46}%);backface-visibility:visible`);
    }
    // base: bottom, deck and the extruded rounded side wall
    el(root, 'lp-f lp-bottom', D.W, D.D, `translate3d(0px,${T}px,0px) rotateX(-90deg)`);
    const deck = el(root, 'lp-f lp-deck', D.W, D.D, `rotateX(90deg)`, `border-radius:${r}px`);
    const spill = keyboard(deck);
    const wall = (cx, cz, w, beta) => { const n = [Math.sin(beta), 0, Math.cos(beta)];
      const e = el(root, 'lp-f sh', w + 0.8, T, `translate3d(${cx}px,${T / 2}px,${cz}px) rotateY(${beta}rad)`);
      e.style.setProperty('--shade', shadePct(n) + '%'); };
    wall(0, hd, D.W - 2 * r, 0); wall(0, -hd, D.W - 2 * r, Math.PI); wall(hw, 0, D.D - 2 * r, Math.PI / 2); wall(-hw, 0, D.D - 2 * r, -Math.PI / 2);
    const N = 7;
    for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {
      const b0 = q * Math.PI / 2 + (i / N) * Math.PI / 2, b1 = b0 + Math.PI / 2 / N, b = (b0 + b1) / 2;
      const cx = Math.sign(Math.sin(q * Math.PI / 2 + Math.PI / 4)) * (hw - r), cz = Math.sign(Math.cos(q * Math.PI / 2 + Math.PI / 4)) * (hd - r);
      wall(cx + r * Math.sin(b), cz + r * Math.cos(b), 2 * r * Math.sin(Math.PI / 4 / N), b);
    }
    // front lip highlight (the chamfer where deck meets wall)
    // hinge barrel
    const hinge = document.createElement('div'); hinge.className = 'lp-lid'; root.appendChild(hinge);
    const hr = mm(3.4), hl = mm(262), hN = 10, hingeFaces = [];
    for (let i = 0; i < hN; i++) {
      const phi = (i / hN) * 2 * Math.PI, n = [0, -Math.cos(phi), Math.sin(phi)];
      const e = el(hinge, 'lp-f lp-hinge', hl, 2 * hr * Math.sin(Math.PI / hN) + 0.8,
        `translate3d(0px,${-hr * Math.cos(phi)}px,${hr * Math.sin(phi)}px) rotateX(${90 - phi * 180 / Math.PI}deg)`);
      e.style.setProperty('--shade', shadePct(n, 0.25) + '%');
    }
    // lid
    const lid = document.createElement('div'); lid.className = 'lp-lid'; root.appendChild(lid);
    const H = D.lidH, lr = mm(9.2), lt = D.lidT;
    const front = el(lid, 'lp-f lp-front', D.W, H, `translate3d(0px,${-H / 2}px,0px)`);
    front.innerHTML = `<div class="glass"><div class="scr" style="left:${(D.W - 10 - D.scrW) / 2}px;top:${D.bezTop - 5}px;width:${D.scrW}px;height:${D.scrH}px">
      <div class="app" style="top:${D.bar}px"></div><div class="dim"></div></div>
      <div class="notch" style="left:${(D.W - 10 - 186) / 2}px;top:${D.bezTop - 5}px;width:186px;height:${D.bar}px"></div><div class="sheen"></div></div>`;
    faces.push([front, [0, 0, 1], 'front']);
    const back = el(lid, 'lp-f lp-back', D.W, H, `translate3d(0px,${-H / 2}px,${-lt}px) rotateY(180deg)`);
    faces.push([back, [0, 0, -1], 'back']);
    const edge = (cx, cy, w, a) => { const e = el(lid, 'lp-f sh', w + 0.8, lt, `translate3d(${cx}px,${cy}px,${-lt / 2}px) rotateZ(${a}rad) rotateX(90deg)`);
      faces.push([e, [Math.sin(a), -Math.cos(a), 0]]); };
    edge(0, -H, D.W - 2 * lr, 0); edge(0, 0, D.W - 2 * lr, Math.PI); edge(hw, -H / 2, H - 2 * lr, Math.PI / 2); edge(-hw, -H / 2, H - 2 * lr, -Math.PI / 2);
    for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {
      const a0 = q * Math.PI / 2 + (i / N) * Math.PI / 2, a = a0 + Math.PI / 4 / N, mid = q * Math.PI / 2 + Math.PI / 4;
      const cx = Math.sign(Math.sin(mid)) * (hw - lr), cy = (-Math.cos(mid) < 0) ? -H + lr : -lr;
      edge(cx + lr * Math.sin(a), cy - lr * Math.cos(a), 2 * lr * Math.sin(Math.PI / 4 / N), a);
    }
    const app = front.querySelector('.app'), dim = front.querySelector('.dim');
    if (typeof opt.screen === 'string') app.innerHTML = opt.screen; else if (typeof opt.screen === 'function') opt.screen(app);

    let lidDeg = 0, on = 1;
    function setLid(deg) {
      lidDeg = deg;
      const k = Math.min(1, Math.max(0, deg / 100)), s = k * k * (3 - 2 * k);
      const py = -mm(0.6) - s * mm(3.2), pz = D.hingeZ;
      const a = (deg - 90) * Math.PI / 180;
      lid.style.transform = `translate3d(0px,${py}px,${pz}px) rotateX(${deg - 90}deg)`;
      hinge.style.transform = `translate3d(0px,${-mm(2.6) * s}px,${pz - mm(0.6)}px)`;
      hinge.style.opacity = s > 0.02 ? 1 : 0;
      for (const [f, n, kind] of faces) {
        if (!n || f.parentNode !== lid) continue;
        const w = [n[0], n[1] * Math.cos(a) - n[2] * Math.sin(a), n[1] * Math.sin(a) + n[2] * Math.cos(a)];
        if (kind === 'back') f.style.setProperty('--shade-a', (shadePct(w, 0.5) / 100).toFixed(3));
        else f.style.setProperty('--shade', shadePct(w, kind === 'front' ? 0.55 : 0.35) + '%');
      }
    }
    function setOn(v) {
      on = v; dim.style.opacity = 1 - v;
      spill.style.background = `radial-gradient(ellipse 60% 26% at 50% 0%, rgba(150,220,210,${0.07 * v * Math.max(0, Math.sin(lidDeg * Math.PI / 180))}), transparent 80%)`;
    }
    setLid(opt.lid ?? 110); setOn(opt.on ?? 1);
    return { root, lid, app, front, setLid, setOn, D };
  }

  function camera(stage, world, c) {
    const lens = c.lens ?? 2400, t = c.target ?? [0, -440, -200];
    stage.style.perspective = lens + 'px';
    stage.style.perspectiveOrigin = '50% 50%';
    world.style.left = (c.cx ?? 600) + 'px'; world.style.top = (c.cy ?? 300) + 'px';
    world.style.transform = `translate3d(${c.x ?? 0}px,${c.y ?? 0}px,${lens - c.dist}px) rotateZ(${c.roll ?? 0}deg) rotateX(${-(c.pitch ?? 0)}deg) rotateY(${-(c.yaw ?? 0)}deg) translate3d(${-t[0]}px,${-t[1]}px,${-t[2]}px)`;
  }
  // easing helpers for loops
  const ease = {
    io: (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, // cubic in-out
    io5: (x) => x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2,
    sine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    clamp: (x) => Math.min(1, Math.max(0, x)),
    seg: (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))),
    lerp: (a, b, k) => a + (b - a) * k,
  };
  // world position of an app pixel (u, v in the 1440×900 capture) for a given lid angle
  function screenPoint(lidDeg, u, v) {
    const k = Math.min(1, Math.max(0, lidDeg / 100)), s = k * k * (3 - 2 * k);
    const py = -mm(0.6) - s * mm(3.2), pz = D.hingeZ, a = (lidDeg - 90) * Math.PI / 180;
    const h = D.bezBot + D.scrH - D.bar - v;
    return [u - 720, py - h * Math.cos(a), pz - h * Math.sin(a)];
  }
  // interpolate two camera settings (dist in log space so the zoom rate feels constant)
  function lerpCam(A, B, k) {
    const L = (p, d) => (A[p] ?? d) + ((B[p] ?? d) - (A[p] ?? d)) * k;
    return { yaw: L('yaw', 0), pitch: L('pitch', 0), roll: L('roll', 0), x: L('x', 0), y: L('y', 0), lens: L('lens', 2400),
      dist: Math.exp(Math.log(A.dist) + (Math.log(B.dist) - Math.log(A.dist)) * k),
      target: [0, 1, 2].map((i) => A.target[i] + (B.target[i] - A.target[i]) * k) };
  }
  // project a world point with the same maths as camera() (stage 1200×600, world at its centre)
  function project(c, p) {
    const r = Math.PI / 180, lens = c.lens ?? 2400, t = c.target ?? [0, -440, -200];
    let [x, y, z] = [p[0] - t[0], p[1] - t[1], p[2] - t[2]];
    let a = -(c.yaw ?? 0) * r; [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    a = -(c.pitch ?? 0) * r; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    a = (c.roll ?? 0) * r; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    x += c.x ?? 0; y += c.y ?? 0; z += lens - c.dist;
    const s = lens / (lens - z); return [600 + x * s, 300 + y * s, s];
  }
  function bbox(c, lidDeg = 108) {
    const hw = D.W / 2, hd = D.D / 2, pts = [];
    for (const x of [-hw, hw]) for (const z of [-hd, hd]) for (const y of [0, D.T]) pts.push([x, y, z]);
    for (const u of [-25, 1465]) for (const v of [-D.bar - D.bezTop - 5, 900 + D.bezBot]) pts.push(screenPoint(lidDeg, u, v));
    const q = pts.map((p) => project(c, p));
    return { x0: Math.min(...q.map((p) => p[0])), x1: Math.max(...q.map((p) => p[0])), y0: Math.min(...q.map((p) => p[1])), y1: Math.max(...q.map((p) => p[1])), s: q[0][2] };
  }
  // shift a camera (x, y) so the laptop's bounding box is centred on (ax, ay); returns a new camera
  function center(c, lidDeg = 108, ax = 600, ay = 300) {
    const o = { ...c, x: c.x ?? 0, y: c.y ?? 0 };
    for (let i = 0; i < 6; i++) { const b = bbox(o, lidDeg); o.x += (ax - (b.x0 + b.x1) / 2) / b.s; o.y += (ay - (b.y0 + b.y1) / 2) / b.s; }
    return o;
  }
  window.Laptop = { create, camera, D, mm, ease, screenPoint, lerpCam, project, bbox, center };
})();

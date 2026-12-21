// The whole-Peek story shared by p21–p25: hover the notch and the mirror opens; drag it down-left (dashed ghosts
// trailing); resize it from its corner (the app's two-headed hint); click the shutter (flash, thumbnail slides in);
// the ring light turns on and lights the face, then turns off; the pointer leaves, the card closes, and it loops.
//   Flow.install(screen)   adds the resize hint to a Peek.screen
//   Flow.state(t, opt)     the screen state at t (pass to screen.set) plus `focus` {x, y} for cameras and `ring` 0..1
//   opt.menu: the ring light is switched from Peek's menu (pin the card, open the menu, flip Ring Light on, then off)
//   opt.end: end the loop early (ms): after the ring light the pointer goes straight from the card back to its start
(function () {
  const P = Peek, E = P.ease;
  const D = 13500;
  const HOME = P.HOME, MOVED = { x: 170, y: 352, w: 400, h: 250 }, BIG = { x: 170, y: 352, w: 480, h: 300 };
  const notch = { x: 762, y: 16 }, rest = { x: 1000, y: 330 };
  const grab = { x: HOME.x + 200, y: HOME.y + 125 }, drop = { x: MOVED.x + 200, y: MOVED.y + 125 };
  const corner = (r) => ({ x: r.x + r.w - 6, y: r.y + r.h - 6 });
  const shutter = { x: BIG.x + BIG.w - 22, y: BIG.y + BIG.h - 22 }, pin = { x: BIG.x + BIG.w - 21, y: BIG.y + 21 };
  const onCard = { x: BIG.x + BIG.w * 0.62, y: BIG.y + BIG.h * 0.55 };
  const lerpR = (a, b, k) => ({ x: E.lerp(a.x, b.x, k), y: E.lerp(a.y, b.y, k), w: E.lerp(a.w, b.w, k), h: E.lerp(a.h, b.h, k) });
  const dragK = (t) => E.io(E.seg(t, 1750, 3250)), sizeK = (t) => E.io(E.seg(t, 4450, 5550));
  const rectAt = (t) => (t < 4000 ? lerpR(HOME, MOVED, dragK(t)) : lerpR(MOVED, BIG, sizeK(t)));
  const flash = (t, at) => (t < at ? 0 : t < at + 60 ? (t - at) / 60 : Math.max(0, 1 - E.out((t - at - 60) / 420)));

  let hint = null;
  function install(screen) {
    const NS = 'http://www.w3.org/2000/svg';
    hint = document.createElementNS(NS, 'svg');
    hint.setAttribute('viewBox', `0 0 ${P.W} ${P.H}`);
    hint.style.cssText = `position:absolute;left:0;top:0;width:${P.W}px;height:${P.H}px;overflow:visible;pointer-events:none;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))`;
    hint.innerHTML = '<path fill="none" stroke="rgba(255,255,255,.95)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>';
    screen.el.insertBefore(hint, screen.el.querySelector('.pk-cursor'));
    const st = document.createElement('style');
    st.textContent = '.pk-ghost rect { stroke: rgba(255,255,255,.55); stroke-width: 2; }';
    document.head.appendChild(st);
  }
  function drawHint(r, a) {
    if (!hint) return;
    const A = [r.x + r.w + 22, r.y + r.h + 22], B = [r.x + r.w + 78, r.y + r.h + 78], h = 15, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    let p = `M${A}L${B}`;
    for (const [tip, dir] of [[A, [-d[0], -d[1]]], [B, d]]) for (const turn of [Math.PI * 0.8, -Math.PI * 0.8]) {
      const c = Math.cos(turn), sn = Math.sin(turn);
      p += `M${tip}L${tip[0] + (dir[0] * c - dir[1] * sn) * h},${tip[1] + (dir[0] * sn + dir[1] * c) * h}`;
    }
    hint.firstChild.setAttribute('d', p); hint.style.opacity = a;
  }

  // ring light: on 7700–8700, held, off 10300–11100 (the menu version flips the switch at those moments)
  const ringK = (t) => P.ramp(t, 7700, 8700, E.io) * (1 - P.ramp(t, 10300, 11100, E.io));

  function state(t, opt = {}) {
    const menuMode = !!opt.menu;
    const ap = opt.ap ?? { x: 1250, y: 16 };
    // pointer keys: the same up to the snapshot; then it rests on the card (or, in the menu version, pins the card
    // and works the menu)
    const keys = [[0, rest.x, rest.y], [700, notch.x, notch.y], [1000, notch.x, notch.y], [1500, grab.x, grab.y], [1750, grab.x, grab.y],
      [3250, drop.x, drop.y], [3550, drop.x, drop.y], [4100, corner(MOVED).x, corner(MOVED).y], [4450, corner(MOVED).x, corner(MOVED).y],
      [5550, corner(BIG).x, corner(BIG).y], [5850, corner(BIG).x, corner(BIG).y], [6450, shutter.x, shutter.y], [6900, shutter.x, shutter.y]];
    let menuA = 0, ringSwitch = false, pinned = false, hi = '';
    if (!menuMode) {
      keys.push([7500, onCard.x, onCard.y], [11300, onCard.x + 8, onCard.y + 4]);
      if (opt.end) keys.push([opt.end, rest.x, rest.y]);
      else keys.push([12000, 1080, 420], [D, rest.x, rest.y]);
    } else {
      // pin (7250), to the menu icon (7800), open (7900), to Ring Light (8300), flip on (8450); hold; flip off (10300),
      // close the menu (10800), back to the card, unpin (11450), leave (closes 11950)
      const rl = { x: ap.x + 198, y: 33 + 4 + 5 + 32 + 11 + 14 }; // the Ring Light switch
      keys.push([7200, pin.x, pin.y], [7350, pin.x, pin.y], [7850, ap.x, ap.y], [8000, ap.x, ap.y], [8350, rl.x, rl.y], [10250, rl.x, rl.y],
        [10400, rl.x, rl.y], [10700, 1340, 420], [10850, 1340, 420], [11300, pin.x, pin.y], [11500, pin.x, pin.y], [12000, 1080, 420], [D, rest.x, rest.y]);
      menuA = P.ramp(t, 7950, 8100) * (1 - P.ramp(t, 10800, 10950));
      ringSwitch = t > 8450 && t < 10300;
      pinned = t > 7300 && t < 11450;
      hi = t > 8300 && t < 10450 ? 'ring' : '';
    }
    const moving = (t > 1750 && t < 3250) || (t > 4450 && t < 5550);
    const c = P.track(t, keys, moving ? 0 : 0.06);
    if (t > 1750 && t < 3250) { const k = dragK(t); c.x = E.lerp(grab.x, drop.x, k); c.y = E.lerp(grab.y, drop.y, k); }
    if (t > 4450 && t < 5550) { const r = rectAt(t); c.x = r.x + r.w - 6; c.y = r.y + r.h - 6; }
    const press = (a, b) => (t > a && t < b ? 0.9 : 1);
    const clicks = menuMode ? [[6820, 6900], [7280, 7350], [7930, 8000], [8400, 8470], [10250, 10320], [10780, 10850], [11430, 11500]] : [[6820, 6900]];
    let scale = Math.min(press(1750, 3250), press(4450, 5550));
    for (const [a, b] of clicks) scale = Math.min(scale, press(a, b));

    const closeAt = menuMode ? 11950 : opt.end ? 11600 : 11750;
    const r = rectAt(t);
    const hoverOn = P.ramp(t, 1350, 1550) * (1 - P.ramp(t, closeAt - 150, closeAt));
    const card = P.cardAt(t, r, 750, closeAt, { hover: hoverOn, flash: flash(t, 6860), pinned, light: 0 });
    const ghosts = [];
    if (t > 1750 && t < 3500) {
      const speed = Math.sin(Math.PI * E.seg(t, 1750, 3250));
      for (let i = 1; i <= 4; i++) { const g = rectAt(Math.max(1750, t - i * 110)); ghosts.push({ ...g, a: speed * (1 - i * 0.2) * (1 - P.ramp(t, 3250, 3500)) }); }
    }
    drawHint(r, P.ramp(t, 4000, 4250) * (1 - P.ramp(t, 5600, 5850)));
    // the snapshot's thumbnail slides in bottom-right, then away
    const th = P.ramp(t, 7000, 7450, E.out) * (1 - P.ramp(t, 9300, 9700, E.io));
    // ring light
    const rk = menuMode ? (P.ramp(t, 8450, 9300, E.io) * (1 - P.ramp(t, 10300, 11000, E.io))) : ringK(t);
    card.light = rk;
    const out = { t, cursor: { ...c, a: 1, scale }, card, ghosts, thumb: th > 0 ? { a: Math.min(1, th * 1.4), k: th } : null,
      ring: rk > 0 ? { b: 0.08 + 0.3 * rk, a: Math.min(1, rk * 1.6), warmth: 0.55 } : null };
    if (menuMode) out.menu = menuA > 0 ? { a: menuA, hi, ring: ringSwitch, warmth: 0.55, b: 0.38, dim: 0 } : null;
    // where the action is, for cameras
    out.focus = t < 1100 ? { x: 756, y: 200, z: 0 } : t < 3600 ? { x: r.x + r.w / 2, y: r.y + r.h / 2, z: 1 } : t < 7000 ? { x: r.x + r.w / 2 + 40, y: r.y + r.h / 2 + 20, z: 1 } : { x: 756, y: 491, z: 0 };
    out.ringK = rk;
    return out;
  }

  window.Flow = { D, install, state, rectAt, ringK, HOME, MOVED, BIG };
})();

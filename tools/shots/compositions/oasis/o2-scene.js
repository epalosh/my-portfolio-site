/* Builds one Oasis round-2 composition from a config, and (for .anim.html pages) a deterministic window.seek(t).
   cfg: {
     bg: plate background CSS,
     cam: { x, y, w, h, crop, grade, style, src },          photo + real YOLO pose (src defaults to fall-livingroom.png)
     sk: { lw, r, midline, dotsOnTop, opacity } | false,
     phone: { w, x, y, kind: 'lock'|'home', notifTop, wall, cls, style },
     html: extra markup appended to the plate (labels, logo...),
     anim: { inAt, outAt, outDur, kind: 'lock'|'banner', draw: [t0, t1], skOut: [t0, t1], aod: { sleep, wake, sleepAt },
             pulse: t, response, damping }
   } */
import { skeleton, phone, notifAt, drawOn, clamp, easeInOut, easeOut } from './o2.js';

export async function build(cfg) {
  const pl = document.querySelector('.plate');
  if (cfg.bg) pl.style.background = cfg.bg;
  const cam = document.createElement('div'); cam.className = 'cam';
  const c = cfg.cam;
  cam.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;${c.style || ''}`;
  pl.appendChild(cam);
  const sk = await skeleton(cam, { src: c.src || '/src/oasis/fall-livingroom.png', crop: c.crop, grade: c.grade ?? 'brightness(.94) contrast(1.03)', ...(cfg.sk || {}) });
  if (cfg.sk === false) sk.g.style.display = 'none';
  if (cfg.sk?.opacity) sk.g.style.opacity = cfg.sk.opacity;
  if (cfg.html) pl.insertAdjacentHTML('beforeend', cfg.html);
  const P = phone(pl, { kind: 'lock', ...cfg.phone });
  const A = cfg.anim;
  if (A) {
    const kind = A.kind || (cfg.phone.kind === 'home' ? 'banner' : 'lock');
    window.seek = async (t) => {
      notifAt(P.notif, t, { inAt: A.inAt, outAt: A.outAt, outDur: A.outDur, kind, response: A.response, damping: A.damping });
      if (A.draw) drawOn(sk, clamp((t - A.draw[0]) / (A.draw[1] - A.draw[0])));
      if (A.skOut) sk.g.style.opacity = (cfg.sk?.opacity ?? 1) * (1 - easeInOut((t - A.skOut[0]) / (A.skOut[1] - A.skOut[0])));
      if (A.aod) { // always-on display: dim until the alert wakes the screen, dim again after it is dismissed
        const { level = .66, wake = A.inAt - 140, sleepAt = A.outAt + 200 } = A.aod;
        const w = easeOut((t - wake) / 260), s = easeInOut((t - sleepAt) / 700);
        P.dim.style.opacity = level * (1 - w + w * s);
      }
      if (A.pulse != null) { // the moment the fall is confirmed: limbs swell briefly
        const x = clamp((t - A.pulse) / 700), k = Math.sin(Math.PI * x) * (1 - x * .3);
        sk.g.style.filter = k > .001 ? `brightness(${1 + .35 * k})` : '';
        for (const L of sk.limbs) L.el.style.strokeWidth = (+L.el.getAttribute('stroke-width')) * (1 + .7 * k);
        for (const D of sk.dots) D.el.style.transform = (A.draw ? D.el.style.transform : '') + ` scale(${1 + .45 * k})`;
      }
    };
    await window.seek(Number(document.body.dataset.poster || 0));
  }
  delete document.body.dataset.wait;
  return { sk, P, pl, cam };
}

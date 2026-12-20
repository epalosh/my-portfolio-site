/* Scroll mechanics: Lenis smooth scrolling with Dwell, in-page jumps, and the closing screen's height.

   Dwell is a velocity modulation on free scrolling, never a move of its own. Each section with a dwell has an anchor:
   the scroll position at which its centre sits on the centre of the window below the top bar (for the one-screen
   sections that is the same place as "top under the bar"). Wheel input of u px moves the page by f(y)·u, where y is
   where the page is headed and
     f(y) = 1 − a · (1 − x²)²,  x = |y − anchor| / (w · window height), for x < 1 (else 1; the lowest of all anchors)
   a smooth, flat-topped dip that is deepest at the anchor. A delta is integrated in small steps, so a big wheel notch
   cannot jump over a dip: a steady scroll pauses briefly on Experience, Involvements, About, Projects and Contact, then
   picks up. The hero has none. Lenis's virtualScroll hook rescales each wheel delta before Lenis adds it to its
   target, so Lenis's own easing smooths the dip. Keys, jumps, the scrollbar and touch never pass through it.
   Dwell is off with reduced motion, on windows 760px wide or less, and on touch-first devices. */

import Lenis from 'lenis';

const DWELL = { a: 0.86, w: 0.34 }; /* "Strong" */
const DWELL_SECTIONS = ['experience', 'involvements', 'about', 'projects', 'contact'];
/* nav jumps: Lenis's glide, 1.2s ease in-out (cubic) */
const INOUT = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type VirtualScrollData = { deltaX: number; deltaY: number; event: WheelEvent | TouchEvent };

export function initScroll(): () => void {
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(hover: none) and (pointer: coarse)');
  const offs: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: Window | Document, ty: K, fn: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions | boolean) => {
    t.addEventListener(ty, fn as EventListener, o);
    offs.push(() => t.removeEventListener(ty, fn as EventListener, o));
  };

  let lenis: Lenis | null = null;
  let raf = 0;
  let dwellOn = false;
  let gliding: { safe: number } | null = null;
  const anchors = { list: [] as number[], at: 0 };

  const el = (id: string) => document.getElementById(id);
  const maxY = () => Math.max(0, html.scrollHeight - innerHeight);
  /* the fixed top bar's foot: sections land with their top just under it */
  const barH = () => {
    const b = document.querySelector('.fixbar');
    return b ? Math.max(0, b.getBoundingClientRect().bottom) : 0;
  };

  /* ---------- Dwell ---------- */
  const dwellBlocked = () => reduced.matches || innerWidth <= 760 || coarse.matches;
  function measureAnchors() {
    const now = performance.now();
    if (now - anchors.at < 250) return anchors.list;
    const b = barH(), vh = innerHeight, mid = b + (vh - b) / 2, M = maxY();
    anchors.list = DWELL_SECTIONS.map(el).filter((x): x is HTMLElement => !!x).map((s) => {
      const r = s.getBoundingClientRect();
      return Math.min(M, Math.max(0, r.top + scrollY + r.height / 2 - mid));
    });
    anchors.at = now;
    return anchors.list;
  }
  function dwellF(y: number, A: number[], W: number) {
    let f = 1;
    for (const a of A) {
      const x = Math.abs(y - a) / W;
      if (x < 1) { const k = 1 - x * x; f = Math.min(f, 1 - DWELL.a * k * k); }
    }
    return f;
  }
  /* input delta d (px) at position y → output delta, integrated in steps of at most 6px of input (at most 240 steps) */
  function dwellMap(y: number, d: number) {
    const A = measureAnchors(), W = Math.max(1, DWELL.w * innerHeight);
    const sg = Math.sign(d);
    let left = Math.abs(d), out = 0;
    const stp = Math.max(6, left / 240);
    while (left > 0) {
      const u = Math.min(stp, left);
      left -= u;
      out += sg * u * dwellF(y + out + sg * u * 0.5, A, W); /* midpoint of the step */
    }
    return out;
  }
  function virtualScroll(data: VirtualScrollData) {
    try {
      const e = data?.event;
      if (!dwellOn || !e || e.type !== 'wheel' || (e as WheelEvent).ctrlKey || !data.deltaY) return true;
      if (Math.abs(data.deltaX) > Math.abs(data.deltaY)) return true;
      const y = lenis && typeof lenis.targetScroll === 'number' ? lenis.targetScroll : scrollY;
      data.deltaY = dwellMap(y, data.deltaY);
    } catch { /* never break scrolling */ }
    return true;
  }
  const evaluate = () => { dwellOn = !!lenis && !dwellBlocked(); anchors.at = 0; };

  /* ---------- smooth scrolling ---------- */
  function startLenis() {
    if (lenis || reduced.matches) return;
    lenis = new Lenis({ duration: 1.2, wheelMultiplier: 1.2, smoothWheel: true, virtualScroll } as ConstructorParameters<typeof Lenis>[0]);
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __lenis?: Lenis }).__lenis = lenis; /* for local checks */
    const loop = (t: number) => { if (!lenis) return; lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  function stopLenis() {
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
  }

  /* ---------- jumps ---------- */
  /* an automatic move cancels where it stands the moment the user takes over */
  function stopGlide() {
    if (!gliding) return;
    clearTimeout(gliding.safe);
    gliding = null;
    if (lenis) { lenis.stop(); lenis.start(); }
  }
  function jump(target: HTMLElement, instant = false) {
    let y = Math.max(0, target.getBoundingClientRect().top + scrollY - (target.id === 'top' ? 0 : barH()));
    /* Contact and the footer are one closing screen: going to either lands on the page bottom */
    if (target.id === 'contact' || target.id === 'footer') y = maxY();
    y = Math.round(Math.min(Math.max(0, y), maxY()));
    stopGlide();
    if (lenis && !instant && dwellOn) {
      if (Math.abs(y - scrollY) < 1) return;
      const me = { safe: window.setTimeout(() => done(), 1400) };
      const done = () => { if (gliding !== me) return; clearTimeout(me.safe); gliding = null; };
      gliding = me;
      lenis.scrollTo(y, { duration: 1.2, easing: INOUT, force: true, onComplete: done });
      return;
    }
    if (lenis) lenis.scrollTo(y, { immediate: instant, duration: 1.2, force: true });
    else window.scrollTo({ top: y, behavior: instant || reduced.matches ? 'auto' : 'smooth' });
  }

  /* in-page links glide to their section (the address bar keeps no #fragment, as before) */
  on(document, 'click', (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (!a) return;
    const t = el(a.getAttribute('href')!.slice(1));
    if (t) { e.preventDefault(); jump(t); }
  });

  /* any input of the user's own cancels a glide */
  on(window, 'wheel', (e: WheelEvent) => {
    if (!dwellOn || e.ctrlKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    stopGlide();
  }, { capture: true, passive: true });
  on(window, 'touchstart', () => stopGlide(), { capture: true, passive: true });
  on(window, 'pointerdown', (e: PointerEvent) => { if (e.pointerType !== 'touch' && e.button === 1) stopGlide(); }, true);

  /* ---------- resize: re-measure the anchors, and re-check where Dwell applies ---------- */
  let rt = 0;
  on(window, 'resize', () => {
    anchors.at = 0;
    clearTimeout(rt);
    rt = window.setTimeout(evaluate, 260);
  });
  const onPref = () => {
    if (reduced.matches) stopLenis(); else startLenis();
    evaluate();
  };
  reduced.addEventListener('change', onPref);
  coarse.addEventListener('change', evaluate);
  offs.push(() => { reduced.removeEventListener('change', onPref); coarse.removeEventListener('change', evaluate); });

  /* ---------- the closing screen: Contact is the window less the footer's height ---------- */
  const footer = el('footer');
  if (footer) {
    const ro = new ResizeObserver(() => html.style.setProperty('--endh', footer.offsetHeight + 'px'));
    ro.observe(footer);
    offs.push(() => ro.disconnect());
  }

  /* ---------- start at the top (the hero's entrance), or on the section a #link names ---------- */
  startLenis();
  evaluate();
  const hashTarget = location.hash.length > 1 ? el(decodeURIComponent(location.hash.slice(1))) : null;
  if (hashTarget) requestAnimationFrame(() => jump(hashTarget, true));
  else window.scrollTo(0, 0);

  return () => {
    offs.splice(0).forEach((f) => f());
    clearTimeout(rt);
    stopGlide();
    stopLenis();
  };
}

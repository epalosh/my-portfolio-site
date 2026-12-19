'use client';

/* The phone scrubber's behaviour, for a box holding a snap track (.trk), a rail (.rail) with its thumb (.th), and two
   arrow buttons ([data-pv], [data-nx]). Geometry is measured once (and on resize), so a scroll frame only moves the
   thumb; arrow taps queue (a second tap while gliding goes one card further); dragging the rail scrolls the cards with
   snapping off, and they settle on the nearest card when it lets go. */

import { useEffect, type RefObject } from 'react';

export function useScrubber(box: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = box.current;
    const tr = el?.querySelector<HTMLElement>('.trk'), rail = el?.querySelector<HTMLElement>('.rail'), th = el?.querySelector<HTMLElement>('.th');
    const pv = el?.querySelector<HTMLButtonElement>('[data-pv]'), nx = el?.querySelector<HTMLButtonElement>('[data-nx]');
    if (!el || !tr || !rail || !th || !pv || !nx) return;
    const cards = [...tr.children] as HTMLElement[];
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let g = { max: 0, rw: 0, tw: 0, pos: [] as number[] };
    let cur = -1, tgt: number | null = null, idle = 0, raf = 0, drag = false;

    /* one scroll frame: move the thumb, and work out which card the track rests on */
    const frame = () => {
      const s = tr.scrollLeft;
      th.style.transform = `translate3d(${g.max > 0 ? (s / g.max) * (g.rw - g.tw) : 0}px, 0, 0)`;
      let i = 0, best = Infinity;
      g.pos.forEach((p, j) => { const d = Math.abs(p - s); if (d < best - .5) { best = d; i = j; } });
      cur = i;
      pv.disabled = i <= 0;
      nx.disabled = i >= cards.length - 1 || s >= g.max - 1;
    };
    const measure = () => {
      if (!cards.length) return;
      const max = tr.scrollWidth - tr.clientWidth, rw = rail.clientWidth, o = cards[0].offsetLeft;
      g = { max, rw, tw: Math.max(24, rw * tr.clientWidth / tr.scrollWidth), pos: cards.map((c) => Math.max(0, Math.min(c.offsetLeft - o, max))) };
      th.style.width = `${g.tw}px`;
      frame();
    };
    const to = (i: number) => {
      tgt = Math.max(0, Math.min(cards.length - 1, i));
      tr.scrollTo({ left: g.pos[tgt], behavior: reduce() ? 'auto' : 'smooth' });
      clearTimeout(idle);
      idle = window.setTimeout(() => { tgt = null; }, 900);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; frame(); }); };
    const settle = () => { tgt = null; };
    const prev = () => to((tgt ?? cur) - 1), next = () => to((tgt ?? cur) + 1);
    const seek = (e: PointerEvent) => { const r = rail.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left - g.tw / 2) / (g.rw - g.tw))); tr.scrollLeft = f * g.max; };
    const down = (e: PointerEvent) => { drag = true; rail.setPointerCapture(e.pointerId); tr.style.scrollSnapType = 'none'; seek(e); };
    const move = (e: PointerEvent) => { if (drag) seek(e); };
    const lift = () => { if (!drag) return; drag = false; tr.style.scrollSnapType = ''; to(cur); };

    tr.addEventListener('scroll', onScroll, { passive: true });
    tr.addEventListener('scrollend', settle);
    tr.addEventListener('pointerdown', settle, { passive: true });
    pv.addEventListener('click', prev);
    nx.addEventListener('click', next);
    rail.addEventListener('pointerdown', down);
    rail.addEventListener('pointermove', move);
    rail.addEventListener('pointerup', lift);
    rail.addEventListener('pointercancel', lift);
    const ro = new ResizeObserver(measure);
    ro.observe(tr);
    measure();
    return () => {
      ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(idle);
      tr.removeEventListener('scroll', onScroll); tr.removeEventListener('scrollend', settle); tr.removeEventListener('pointerdown', settle);
      pv.removeEventListener('click', prev); nx.removeEventListener('click', next);
      rail.removeEventListener('pointerdown', down); rail.removeEventListener('pointermove', move);
      rail.removeEventListener('pointerup', lift); rail.removeEventListener('pointercancel', lift);
    };
  }, [box]);
}

'use client';

/* Projects & ventures: rows of four cards, each a 2:1 frame (screenshots letterboxed, never cropped), then a head
   (logo, title, role), the description with its stats as a sentence, the links, and the tags in grey. The rows are
   subgrids, so every part lines up across a row. A "Coming soon..." slot always ends the list (desktop only).
   Reveal (desktop, motion allowed), row by row like Involvements: once a row reaches 92% of the window and its pictures
   are decoded (or after 1.5s), each card's photo rises in first, then its head, description, links and tags follow in
   order (projects.css).
   Phones show their own layout (.psc, "Scrubber"): the cards glide sideways with a snap, and a scrubber line beneath
   shows and sets where you are (drag it, or use the arrows). Reveal like desktop: the photos rise in, then each card's
   contents in order (lib/motion/phone.ts). */

import { useEffect, useRef, type CSSProperties } from 'react';
import { comingSoon, projects, type Project } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { motionOn } from '@/lib/motion/env';
import { isPhone, motionSet, riseFade, triggers, up } from '@/lib/motion/phone';
import './projects.css';

const PER_ROW = 4;
const FRAME = 2;
const ext = (href: string) => (/^https?:/.test(href) ? { target: '_blank', rel: 'noopener' } : {});
const and = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''));

function Card({ p, j }: { p: Project; j: number }) {
  return (
    <article className="u" style={{ gridColumn: j + 1, '--j': j } as CSSProperties}>
      <i className="pt desk" aria-hidden="true" />
      <div className="fr"><Pic media={p.shot} frame={FRAME} eager sizes="(max-width: 760px) 100vw, 24vw" /></div>
      <h3 className="hd">
        <Logo src={p.logo} size="2.25rem" />
        <span className="tt">
          <span className="ti">{p.title}</span>
          <span className="ro dim">{p.role}{p.sub ? ', ' + p.sub : ''}</span>
        </span>
      </h3>
      <p className="bl">{p.blurb}{p.stats.length ? ` It has earned ${and(p.stats)}.` : ''}</p>
      <p className="lks">
        {p.links.map((l) => <a key={l.label} className="bt" href={l.href} {...ext(l.href)}>{l.label}</a>)}
      </p>
      {/* the tags sit in an inner .dim span: the reveal sets the card's pieces to full opacity */}
      <p className="tg"><span className="dim">{p.tags.join(', ')}</span></p>
    </article>
  );
}

/* the open slot spans the columns its row leaves: frame in its first column, the words beside it when there is room */
function ComingSoon({ j }: { j: number }) {
  const wide = PER_ROW - j > 1;
  return (
    <article className={`u sn${wide ? ' wide' : ''}`} style={{ gridColumn: `${j + 1}/${PER_ROW + 1}`, '--j': j } as CSSProperties}>
      <i className="pt desk" aria-hidden="true" />
      <div className="fr"><span className="q" style={{ aspectRatio: FRAME }}><span className="h3 dim">{comingSoon.mark}</span></span></div>
      <h3 className="cap"><span className={wide ? 'cw' : 'ti'}>{comingSoon.text}</span></h3>
    </article>
  );
}

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d={d} /></svg>
);

/* phones: the scrubber. Geometry is measured once (and on resize), so a scroll frame only moves the thumb; arrow taps
   queue (a second tap while gliding goes one further); dragging the line scrolls the cards with snapping off. */
function useScrubber(box: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = box.current;
    const tr = el?.querySelector<HTMLElement>('.trk'), rail = el?.querySelector<HTMLElement>('.rail'), th = el?.querySelector<HTMLElement>('.th');
    const pv = el?.querySelector<HTMLButtonElement>('[data-pv]'), nx = el?.querySelector<HTMLButtonElement>('[data-nx]');
    if (!el || !tr || !rail || !th || !pv || !nx) return;
    const cards = [...tr.children] as HTMLElement[];
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let g = { max: 0, rw: 0, tw: 0, pos: [] as number[] };
    let cur = -1, tgt: number | null = null, idle = 0, raf = 0, drag = false;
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

export function Projects() {
  const root = useRef<HTMLElement>(null);
  const psc = useRef<HTMLDivElement>(null);
  useScrubber(psc);

  /* phones: each photo rises 2.5rem and fades in (1.1s, expo out), cards .12s apart; then its head, description,
     links and tags rise .75rem in order, .25s after its photo, .07s apart; the scrubber comes up last */
  useEffect(() => {
    const el = psc.current;
    if (!el || !isPhone() || !motionOn()) return;
    const set = motionSet();
    const t = triggers();
    el.querySelectorAll<HTMLElement>('.cd').forEach((cd, k) => {
      const d = .05 + k * .12, c = d + .25;
      riseFade(set, cd.querySelector<HTMLElement>('.fr'), d);
      ['.hd', '.bl', '.lks', '.tg'].forEach((q, j) => riseFade(set, cd.querySelector<HTMLElement>(q), c + j * .07, '.75rem', 750));
    });
    up(set, el.querySelector<HTMLElement>('.sb'), .45);
    t.when(el.querySelector('.trk'), () => set.play());
    return () => { t.stop(); set.cancel(); };
  }, []);
  /* the cards, then the open slot, four to a row */
  const items: (Project | null)[] = [...projects, null];
  const rows: (Project | null)[][] = [];
  for (let i = 0; i < items.length; i += PER_ROW) rows.push(items.slice(i, i + PER_ROW));

  useEffect(() => {
    const el = root.current;
    if (!el || !motionOn() || innerWidth <= 760) return;
    el.classList.add('arm');
    let alive = true;
    /* a picture counts as ready once decoded (or after 1.5s), so a frame never rises empty */
    const ready = (im: HTMLImageElement | null) => !im ? Promise.resolve() : Promise.race([
      im.complete && im.naturalWidth
        ? (im.decode ? im.decode().catch(() => {}) : Promise.resolve())
        : new Promise<void>((ok) => { im.addEventListener('load', () => ok(), { once: true }); im.addEventListener('error', () => ok(), { once: true }); }),
      new Promise<void>((ok) => setTimeout(ok, 1500)),
    ]);
    /* one trigger per row: when its frames' tops pass 92% of the window (or the row is already above it), every card
       in the row gets .on once all its pictures are ready; the CSS staggers the cards and their contents */
    const open = (rw: Element) => {
      const cards = [...rw.querySelectorAll(':scope > .u')];
      Promise.all(cards.map((u) => ready(u.querySelector(':scope > .fr img')))).then(() => {
        if (alive) cards.forEach((u) => u.classList.add('on'));
      });
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target);
      open(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('.rw').forEach((rw) => io.observe(rw));
    return () => { alive = false; io.disconnect(); el.classList.remove('arm'); };
  }, []);

  return (
    <section id="projects" className="sec s-proj" ref={root}>
      <SectionTitle>Projects</SectionTitle>
      <div className="rows">
        {rows.map((r, i) => (
          <div className="rw" key={i}>
            <span className="ln desk" aria-hidden="true" />
            {r.map((p, j) => (p ? <Card key={p.title} p={p} j={j} /> : <ComingSoon key="soon" j={j} />))}
          </div>
        ))}
      </div>
      <div className="psc" ref={psc}>
        <div className="trk">
          {projects.map((p) => (
            <article className="cd" key={p.title}>
              <div className="fr"><Pic media={p.shot} frame={FRAME} sizes="72vw" /></div>
              <h3 className="hd">
                <Logo src={p.logo} size="1.6rem" />
                <span className="tt"><span className="ti">{p.title}</span><span className="ro dim">{p.role}{p.sub ? ', ' + p.sub : ''}</span></span>
              </h3>
              <p className="bl">{p.blurb}{p.stats.length ? ` It has earned ${and(p.stats)}.` : ''}</p>
              <p className="lks">{p.links.map((l) => <a key={l.label} href={l.href} {...ext(l.href)}>{l.label}</a>)}</p>
              <p className="tg dim">{p.tags.join(', ')}</p>
            </article>
          ))}
        </div>
        <div className="sb">
          <span className="rail" aria-hidden="true"><i className="th" /></span>
          <span className="bts">
            <button type="button" className="ar" data-pv aria-label="Previous" disabled><Arrow d="M13.5 8h-11M6.5 4l-4 4 4 4" /></button>
            <button type="button" className="ar" data-nx aria-label="Next"><Arrow d="M2.5 8h11M9.5 4l4 4-4 4" /></button>
          </span>
        </div>
      </div>
    </section>
  );
}

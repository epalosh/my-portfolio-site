'use client';

/* Projects & ventures: rows of four cards, each a 2:1 frame (screenshots letterboxed, never cropped), then a head
   (logo, title, role), the description with its stats as a sentence, the links, and the tags in grey. The rows are
   subgrids, so every part lines up across a row. A "Coming soon..." slot always ends the list (desktop only).
   Reveal (desktop, motion allowed): every piece of a card reveals itself, upward, as its top passes 92% of the window;
   a frame wipes up once its picture is decoded (or after 1.5s), and a card's text never leads its picture: it waits
   for the frame to start, then follows .25s behind. */

import { useEffect, useRef, type CSSProperties } from 'react';
import { comingSoon, projects, type Project } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { motionOn } from '@/lib/motion/env';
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

export function Projects() {
  const root = useRef<HTMLElement>(null);
  /* the cards, then the open slot, four to a row */
  const items: (Project | null)[] = [...projects, null];
  const rows: (Project | null)[][] = [];
  for (let i = 0; i < items.length; i += PER_ROW) rows.push(items.slice(i, i + PER_ROW));

  useEffect(() => {
    const el = root.current;
    if (!el || !motionOn() || innerWidth <= 760) return;
    el.classList.add('arm');
    let alive = true;
    const timers: number[] = [];
    /* a frame opens only once its picture is decoded (or after 1.5s), so the wipe never uncovers an empty frame */
    const ready = (im: HTMLImageElement | null) => !im ? Promise.resolve() : Promise.race([
      im.complete && im.naturalWidth
        ? (im.decode ? im.decode().catch(() => {}) : Promise.resolve())
        : new Promise<void>((ok) => { im.addEventListener('load', () => ok(), { once: true }); im.addEventListener('error', () => ok(), { once: true }); }),
      new Promise<void>((ok) => setTimeout(ok, 1500)),
    ]);
    /* card → a promise that resolves when its frame starts to wipe */
    const shown = new Map<Element, Promise<void> & { ok?: () => void }>();
    const frameOf = (u: Element) => {
      if (!shown.has(u)) {
        let ok!: () => void;
        const p = new Promise<void>((r) => { ok = r; }) as Promise<void> & { ok?: () => void };
        p.ok = ok;
        shown.set(u, p);
      }
      return shown.get(u)!;
    };
    const openFrame = (fr: Element, u: Element) => ready(fr.querySelector('img')).then(() => {
      if (!alive) return;
      fr.classList.add('on');
      frameOf(u).ok!();
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const piece = e.target, u = piece.parentElement!;
      const fr = u.querySelector(':scope > .fr');
      if (piece.classList.contains('fr')) { openFrame(piece, u); return; }
      if (!fr) { piece.classList.add('on'); return; }
      /* landed below the picture (a jump, or a fast scroll): the frame is above the window and will not trigger, so
         open it now */
      if (!fr.classList.contains('on') && fr.getBoundingClientRect().bottom < 0) { io.unobserve(fr); openFrame(fr, u); }
      frameOf(u).then(() => { if (alive) timers.push(window.setTimeout(() => piece.classList.add('on'), 250)); });
    }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('.u > :not(.pt)').forEach((p) => io.observe(p));
    return () => { alive = false; io.disconnect(); timers.forEach(clearTimeout); el.classList.remove('arm'); };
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
    </section>
  );
}

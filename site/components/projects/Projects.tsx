'use client';

/* Projects & ventures: rows of four cards, and one row for the lead project: its picture beside a dark card over three
   of the four columns, with the next project's card in the fourth. A card is a 2:1 frame (screenshots letterboxed, never cropped), then a head
   (logo, title, role), the description with its stats as a sentence, the links, and the tags in grey. The rows are
   subgrids, so every part lines up across a row.
   Reveal (desktop, motion allowed), row by row like Involvements: once a row reaches 92% of the window and its pictures
   are decoded (or after 1.5s), each card's photo rises in first, then its head, description, links and tags follow in
   order (projects.css).
   Phones show their own layout instead (PhoneProjects). */

import { useEffect, useRef, type CSSProperties } from 'react';
import { projects, type Project } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { motionOn } from '@/lib/motion/env';
import { FRAME, LEAD_FRAME, blurb, ext, role } from './parts';
import './projects.css';
/* after projects.css: the phone layout's rules override the desktop ones */
import { PhoneProjects } from './PhoneProjects';

const PER_ROW = 4;

function Card({ p, j }: { p: Project; j: number }) {
  return (
    <article className="u" style={{ gridColumn: j + 1, '--j': j } as CSSProperties}>
      <i className="pt desk" aria-hidden="true" />
      <div className="fr"><Pic media={p.shot} frame={FRAME} eager sizes="(max-width: 760px) 100vw, 24vw" /></div>
      <h3 className="hd">
        <Logo src={p.logo} size="2.25rem" />
        <span className="tt">
          <span className="ti">{p.title}</span>
          <span className="ro dim">{role(p)}</span>
        </span>
      </h3>
      <p className="bl">{blurb(p)}</p>
      <p className="lks">
        {p.links.map((l) => <a key={l.label} className="bt" href={l.href} {...ext(l.href)}>{l.label}</a>)}
      </p>
      {/* the tags sit in an inner .dim span: the reveal sets the card's pieces to full opacity */}
      <p className="tg"><span className="dim">{p.tags.join(', ')}</span></p>
    </article>
  );
}

/* the lead project: its picture over two columns, its words on a dark card the same height beside it */
function Lead({ p }: { p: Project }) {
  return (
    <article className="u lead" style={{ '--j': 0 } as CSSProperties}>
      <div className="fr"><Pic media={p.shot} frame={LEAD_FRAME} eager at="desktop" sizes="(max-width: 760px) 100vw, 49vw" /></div>
      <div className="pn inverted">
        <h3 className="hd">
          <Logo src={p.logo} size="2.75rem" />
          <span className="tt">
            <span className="ti">{p.title}</span>
            <span className="ro dim">{role(p)}</span>
          </span>
        </h3>
        <div className="bl"><p>{blurb(p)}</p>{p.more?.map((t) => <p key={t}>{t}</p>)}</div>
        <p className="lks">
          {p.links.map((l) => <a key={l.label} className="bt" href={l.href} {...ext(l.href)}>{l.label}</a>)}
        </p>
        <p className="tg"><span className="dim">{p.tags.join(', ')}</span></p>
      </div>
    </article>
  );
}

/* a run of cards, four to a row */
function Rows({ run }: { run: Project[] }) {
  return Array.from({ length: Math.ceil(run.length / PER_ROW) }, (_, i) => (
    <div className="rw" key={i}>
      <span className="ln desk" aria-hidden="true" />
      {run.slice(i * PER_ROW, (i + 1) * PER_ROW).map((p, j) => <Card key={p.title} p={p} j={j} />)}
    </div>
  ));
}

export function Projects() {
  const root = useRef<HTMLElement>(null);
  /* the cards before the lead, the lead with the next project beside it, then any after */
  const at = projects.findIndex((p) => p.lead);
  const lead = projects[at], beside = projects[at + 1];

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
      <SectionTitle>Projects &amp; Ventures</SectionTitle>
      <div className="rows">
        <Rows run={projects.slice(0, at)} />
        <div className="rw pair">
          <Lead p={lead} />
          {beside && <Card p={beside} j={PER_ROW - 1} />}
        </div>
        <Rows run={projects.slice(at + 2)} />
      </div>
      <PhoneProjects />
    </section>
  );
}

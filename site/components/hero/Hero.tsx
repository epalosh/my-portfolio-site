'use client';

/* The hero: the fixed top bar, the paragraph, the portrait, the name and the facts.
   Entrance (once the paragraph's typeface has arrived): the name's letters and the bar rise, the facts' rules draw and
   their cells rise, the paragraph's lines rise, then the portrait wipes down from its top edge (no zoom). */

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { links, nav, person, img } from '@/content/site';
import { Pic } from '@/components/media/Pic';
import { SplitText } from '@/components/text/SplitText';
import { fontReady, motionOn } from '@/lib/motion/env';
import './hero.css';

const ext = { target: '_blank', rel: 'noopener' } as const;
const TOP = 'inset(0% 0% 100% 0%)';
const SHOW = 'inset(0% 0% 0% 0%)';

/* a word set as letters, each in its own box so it can rise on its own */
function Letters({ word }: { word: string }) {
  return (
    <span className="wm" aria-hidden="true">
      {[...word].map((c, i) => <span key={i} className="ch-i">{c}</span>)}
    </span>
  );
}
const m = (x: ReactNode) => <span className="mask"><span>{x}</span></span>;

const facts: [string, ReactNode][] = [
  ['Currently', <>{person.now.role} at <a className="lk" href={person.now.href} {...ext}>{person.now.co}</a></>],
  ['Graduating', person.graduating],
  ['Interests', person.interests.join(', ')],
  ['Profiles', <><a className="lk" href={links.linkedin} {...ext}>LinkedIn</a><a className="lk" href={links.x} {...ext}>X</a><a className="lk" href={links.github} {...ext}>GitHub</a></>],
];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef<HTMLElement>(null);
  const [cut, setCut] = useState(false);
  const played = useRef(false);
  const ctx = useRef<gsap.Context | null>(null);

  /* wait for the paragraph's typeface, so the first cut is the true one, then cut it (the entrance starts once the lines exist) */
  useEffect(() => {
    const blurb = root.current?.querySelector<HTMLElement>('.bl');
    if (!motionOn() || !blurb) return;
    let alive = true;
    fontReady(blurb).then(() => requestAnimationFrame(() => { if (alive) setCut(true); }));
    return () => { alive = false; ctx.current?.revert(); ctx.current = null; played.current = false; };
  }, []);

  const entrance = (lines: HTMLElement[]) => {
    const el = root.current;
    if (!el || played.current) return;
    played.current = true;
    ctx.current = gsap.context(() => {
      const $$ = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
      const E = 'expo.out';
      const tl = gsap.timeline();
      tl.from($$('.nm .ch-i'), { yPercent: 105, duration: 1, stagger: 0.045, ease: E }, 0);
      tl.from($$('nav .mask > span'), { yPercent: 105, duration: 0.9, stagger: 0.04, ease: E }, '<');
      tl.from($$('.fx .row > i'), { scaleX: 0, duration: 1, stagger: 0.035, ease: 'expo.inOut' }, 0.45);
      tl.from($$('.fx .mask > span'), { yPercent: 105, duration: 0.9, stagger: 0.035, ease: E }, '<+=0.1');
      tl.from(lines, { yPercent: 105, duration: 0.9, stagger: 0.045, ease: E }, 0.8);
      tl.fromTo(el.querySelector('.fr'), { clipPath: TOP }, { clipPath: SHOW, duration: 1.2, ease: 'expo.inOut' }, 1.2);
    }, el);
    el.classList.add('go');
  };

  /* the bar's hairline fills left to right as the page goes down */
  useEffect(() => {
    let q = 0;
    const draw = () => {
      q = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0})`;
    };
    const h = () => { if (!q) q = requestAnimationFrame(draw); };
    addEventListener('scroll', h, { passive: true });
    addEventListener('resize', h);
    const t = setTimeout(h, 30);
    draw();
    return () => { removeEventListener('scroll', h); removeEventListener('resize', h); clearTimeout(t); cancelAnimationFrame(q); };
  }, []);

  return (
    <section id="top" className="s-hero" ref={root}>
      <div className="hold">
        <nav className="g fixbar" aria-label="Main">
          <a className="mask" href="#top" style={{ gridColumn: '1/4' }}><span>{person.name}</span></a>
          <div className="grp sl desk">
            {nav.map((n, i) => (
              <Fragment key={n.href}>
                {i > 0 && <i aria-hidden="true">/</i>}
                <a className="mask" href={n.href}><span>{n.label}</span></a>
              </Fragment>
            ))}
          </div>
          <a className="mask r" href={links.linkedin} {...ext} style={{ gridColumn: '15/17' }}><span>LinkedIn</span></a>
          <i className="pl" aria-hidden="true" ref={progress} />
        </nav>
      </div>
      <div className="st">
        <h1 className="vh">{person.name}, {person.role}</h1>
        <SplitText as="p" className="bl xl just" variant="pl" text={person.blurb} cut={cut} onLines={entrance} />
        <figure className="ph">
          <span className="fr"><Pic media={img.portrait} r={0.8} eager sizes="(max-width: 760px) 260px, 20vw" /></span>
        </figure>
        <p className="nm" aria-hidden="true">
          <span className="mask"><span><Letters word={person.first} /></span></span>
          <span className="mask"><span><Letters word={person.last} /></span></span>
        </p>
        <dl className="fx">
          {facts.map(([k, v]) => (
            <div className="row" key={k}>
              <i aria-hidden="true" />
              <dt className="dim">{m(k)}</dt>
              <dd>{m(v)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

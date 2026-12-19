'use client';

/* Projects on phones (≤760px; hidden on desktop): "Scrubber". Narrow cards glide sideways with a snap, and a scrubber
   line beneath shows and sets where you are; drag it, or use the arrows (useScrubber; styles in phone-projects.css).
   Reveal like desktop: each photo rises 2.5rem and fades in (1.1s, expo out), cards .12s apart; then its head,
   description, links and tags rise .75rem in order, .25s after its photo, .07s apart; the scrubber comes up last. */

import { useEffect, useRef } from 'react';
import { projects } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { motionOn } from '@/lib/motion/env';
import { isPhone, motionSet, riseFade, triggers, up } from '@/lib/motion/phone';
import { FRAME, blurb, ext, role } from './parts';
import { useScrubber } from './useScrubber';
import './phone-projects.css';

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d={d} /></svg>
);

export function PhoneProjects() {
  const box = useRef<HTMLDivElement>(null);
  useScrubber(box);

  useEffect(() => {
    const el = box.current;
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

  return (
    <div className="psc" ref={box}>
      <div className="trk">
        {projects.map((p) => (
          <article className="cd" key={p.title}>
            <div className="fr"><Pic media={p.shot} frame={FRAME} sizes="72vw" /></div>
            <h3 className="hd">
              <Logo src={p.logo} size="1.6rem" />
              <span className="tt"><span className="ti">{p.title}</span><span className="ro dim">{role(p)}</span></span>
            </h3>
            <p className="bl">{blurb(p)}</p>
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
  );
}

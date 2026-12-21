'use client';

/* Experience on phones (≤760px; hidden on desktop): "Escalator". Newest first, each row a link that starts one step
   further in, ruled like a staircase; the logo at the step's corner, the dates on the right (phone-experience.css).
   Reveal: once the first step's top passes 80% of the window (and the hero's entrance has ended, so on a first screen
   that shows it the list follows the hero: lib/motion/phone.ts), every step goes, top to bottom, .12s apart: the step
   itself (its rules and all) rises 1.5rem and fades in as one piece (1.1s, expo out), like an Involvements card; then
   its logo, company, role and dates rise out of their masks .16s + j × .06s after (.9s, expo out). */

import { useEffect, useRef, type CSSProperties } from 'react';
import { experience } from '@/content/site';
import { Logo } from '@/components/media/Pic';
import { motionOn } from '@/lib/motion/env';
import { afterHero, isPhone, motionSet, rise, riseFade, triggers } from '@/lib/motion/phone';
import './phone-experience.css';

const newest = [...experience].reverse();

export function PhoneExperience() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const ol = list.current;
    if (!ol || !isPhone() || !motionOn()) return;
    const set = motionSet();
    const t = triggers(.8);
    ol.querySelectorAll<HTMLElement>(':scope > li').forEach((li, k) => {
      const d = .05 + k * .12;
      const parts = ['.lg', '.co', '.rl', '.wn'].map((q) => li.querySelector<HTMLElement>(q));
      riseFade(set, li, d, '1.5rem', 1100);
      parts.forEach((p, j) => (j === 0 ? riseFade(set, p, d + .16, '.6rem', 900) : rise(set, p, d + .16 + j * .06)));
    });
    t.when(ol.querySelector(':scope > li'), () => afterHero(() => set.play()));
    return () => { t.stop(); set.cancel(); };
  }, []);

  return (
    <ol className="esc" aria-label="Experience" ref={list}>
      {newest.map((r, i) => (
        <li key={r.co} style={{ '--s': newest.length - 1 - i } as CSSProperties}>
          <a className="row" href={r.href} target="_blank" rel="noopener">
            <Logo src={r.logo} className="lg" />
            <span className="co">{r.co}</span>
            <span className="wn dim tab">{r.when}</span>
            <span className="rl">{r.role}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

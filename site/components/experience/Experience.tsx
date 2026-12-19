'use client';

/* Experience: five uprights, oldest to newest left to right, each a little taller than the last (12.5rem, rising
   2.25rem a step; 1.25× on desktop), standing on one ground line that runs off the page's right edge. On desktop the set
   starts 10rem in and steps 15rem at a time (experience.css).
   Phones show their own layout (.esc, "Escalator"): newest first, each row a link that starts one step further in,
   ruled like a staircase; the logo at the step's corner, the dates on the right. Reveal, like the uprights: each step
   grows up from its foot, then its logo, company, role and dates rise in turn (lib/motion/phone.ts). The logo, the
   company (the only link: no line at rest, the site's fill on hover), the role and the dates hang beside each upright.
   Hovering an upright's box lifts it. Phones: one column, newest first, no ground. */

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { experience } from '@/content/site';
import { Logo } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { motionOn } from '@/lib/motion/env';
import { revealItems } from '@/lib/motion/items';
import { EO, isPhone, motionSet, rise, riseFade, triggers, wipe } from '@/lib/motion/phone';
import './experience.css';

const H0 = 12.5, STEP = 2.25;
const mask = (cls: string, j: number, x: ReactNode) => (
  <span className={`mk ${cls}`} style={{ '--j': j } as CSSProperties}><span className="mi">{x}</span></span>
);

export function Experience() {
  const wrap = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLOListElement>(null);

  /* Fit: one shared name size and one shared role/date size. If the widest name, or the widest role/date line, would
     leave less than .5rem before its box's right gap, that group scales down together (never up, never below .7).
     In Inter Tight nothing scales; it guards narrow windows and fallback fonts. */
  useEffect(() => {
    const s = sky.current;
    if (!s) return;
    const rg = document.createRange();
    const fit = () => {
      s.style.setProperty('--fit', '1');
      s.style.setProperty('--fit2', '1');
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      let k = 1, k2 = 1;
      s.querySelectorAll<HTMLElement>('.u').forEach((li) => {
        const box = li.firstElementChild as HTMLElement, lb = box.querySelector<HTMLElement>('.lb')!, co = box.querySelector<HTMLElement>('.co')!;
        const avail = li.clientWidth - (box.offsetWidth - lb.offsetWidth) - 0.5 * rem;
        const a = lb.getBoundingClientRect(), c = co.getBoundingClientRect(), off = c.left - a.left;
        if (c.width > 0 && off + c.width > avail) k = Math.min(k, (avail - off) / c.width);
        box.querySelectorAll('.rl .mi, .wn .mi').forEach((t) => {
          rg.selectNodeContents(t);
          const r = rg.getBoundingClientRect(), o = r.left - a.left;
          if (r.width > 0 && o + r.width > avail) k2 = Math.min(k2, (avail - o) / r.width);
        });
      });
      s.style.setProperty('--fit', Math.max(0.7, k).toFixed(3));
      s.style.setProperty('--fit2', Math.max(0.7, k2).toFixed(3));
    };
    fit();
    addEventListener('resize', fit);
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', fit);
    fonts?.ready.then(fit);
    return () => { removeEventListener('resize', fit); fonts?.removeEventListener('loadingdone', fit); };
  }, []);

  /* Reveal: one trigger per upright (its label rides with it) and one for the ground (lib/motion/items.ts). Each fires
     once its foot (the <li>'s bottom, never transformed; the ground's top) is above 92% of the window; uprights firing
     together go left to right, .12s apart. */
  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    const motion = motionOn();
    if (motion) w.classList.add('arm');
    return revealItems([...w.querySelectorAll<HTMLElement>('.u, .gr')], { motion });
  }, []);

  /* phones: each step grows up from its foot (1.3s, expo out), then its logo, company, role and dates rise .16s +
     j × .06s after; steps arriving together go top to bottom, .12s apart */
  const esc = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = esc.current;
    if (!ol || !isPhone() || !motionOn()) return;
    const set = motionSet();
    const t = triggers();
    ol.querySelectorAll<HTMLElement>(':scope > li').forEach((li) => {
      const parts = ['.lg', '.co', '.rl', '.wn'].map((q) => li.querySelector<HTMLElement>(q));
      const mine = [wipe(set, li, 0, 'bottom', 1300, EO), ...parts.map((p, j) => (j === 0 ? riseFade(set, p, .16, '.6rem', 900) : rise(set, p, .16 + j * .06)))]
        .filter((a): a is Animation => !!a);
      t.when(li, (k) => {
        const d = (.05 + k * .12) * 1000;
        mine.forEach((a) => a.effect?.updateTiming({ delay: Number(a.effect.getTiming().delay ?? 0) + d }));
        set.play(mine);
      });
    });
    return () => { t.stop(); set.cancel(); };
  }, []);
  const newest = [...experience].reverse();

  return (
    <section id="experience" className="sec s-exp">
      <SectionTitle>Experience</SectionTitle>
      <div className="wrap" ref={wrap}>
        <ol className="sky" aria-label="Experience" ref={sky}>
          {experience.map((r, i) => (
            <li className="u" key={r.co} style={{ '--h': H0 + STEP * i } as CSSProperties}>
              <div className="up">
                <span className="st" aria-hidden="true"><span className="bar" /></span>
                <span className="lb">
                  {mask('lg', 0, <Logo src={r.logo} className="lgo" />)}
                  {mask('cm', 1, <a className="co" href={r.href} target="_blank" rel="noopener">{r.co}</a>)}
                  {mask('rl', 2, r.role)}
                  {mask('wn', 3, <span className="dim tab">{r.when}</span>)}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <span className="gx" aria-hidden="true"><span className="gr" data-foot="top" /></span>
      </div>
      <ol className="esc" aria-label="Experience" ref={esc}>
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
    </section>
  );
}

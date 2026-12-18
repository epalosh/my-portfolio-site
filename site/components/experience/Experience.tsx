'use client';

/* Experience: five uprights, oldest to newest left to right, each a little taller than the last (12.5rem, rising
   2.25rem a step), standing on one ground line that runs off the page's right edge. Spacing is anchored on the right:
   the last upright sits 72.5469rem from the left margin and the set steps leftward 12.5rem at a time. The logo, the
   company (the only link: no line at rest, the site's fill on hover), the role and the dates hang beside each upright.
   Hovering an upright's box lifts it. Phones: one column, newest first, no ground. */

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { experience } from '@/content/site';
import { Logo } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { motionOn } from '@/lib/motion/env';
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

  /* Reveal: one trigger per upright (its label rides with it) and one for the ground. Each fires once its foot (the
     <li>'s bottom, never transformed; the ground's top) is above 92% of the window; uprights firing together go left
     to right, .12s apart. */
  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    let left = [...w.querySelectorAll<HTMLElement>('.u, .gr')];
    if (!motionOn()) { left.forEach((el) => el.classList.add('on')); return; }
    w.classList.add('arm');
    let q = 0;
    const check = () => {
      q = 0;
      if (!left.length) return;
      const line = innerHeight * 0.92;
      let k = 0;
      left = left.filter((el) => {
        const gr = el.classList.contains('gr'), r = el.getBoundingClientRect();
        if ((gr ? r.top : r.bottom) > line) return true;
        el.style.setProperty('--d', (gr ? 0 : 0.05 + k++ * 0.12).toFixed(2) + 's');
        el.classList.add('on');
        return false;
      });
    };
    const h = () => { if (!q) q = requestAnimationFrame(check); };
    addEventListener('scroll', h, { passive: true });
    addEventListener('resize', h);
    const t = setTimeout(h, 30);
    check();
    return () => { removeEventListener('scroll', h); removeEventListener('resize', h); clearTimeout(t); cancelAnimationFrame(q); };
  }, []);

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
        <span className="gx" aria-hidden="true"><span className="gr" /></span>
      </div>
    </section>
  );
}

'use client';

/* About on phones (≤760px; hidden on desktop): "Lede". No visible title and no photo; the first sentence set large,
   the rest small in a narrower column to the right under an ink rule (phone-about.css).
   Reveal: the lede's lines rise (.8s, .02s apart) once it is in view; then the rest's rule draws and its lines rise. */

import { useEffect, useRef } from 'react';
import { about } from '@/content/site';
import { motionOn } from '@/lib/motion/env';
import { draw, isPhone, lines, motionSet, triggers } from '@/lib/motion/phone';
import './phone-about.css';

/* the first sentence, and the rest */
const k = about.search(/\.\s/) + 1;
const lede = about.slice(0, k), rest = about.slice(k).trim();

export function PhoneAbout() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !isPhone() || !motionOn()) return;
    const lead = el.querySelector<HTMLElement>('.lead'), more = el.querySelector<HTMLElement>('.rest'), rp = more?.querySelector<HTMLElement>('p') ?? null;
    if (!lead || !more || !rp) return;
    /* held hidden until the paragraphs are cut into lines (once their typeface is ready) */
    el.classList.add('cutting');
    const set = motionSet();
    const t = triggers();
    let alive = true;
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (!alive) return;
      const a = lines(set, lead, 0, .02, 800);
      const b = [draw(set, more.querySelector<HTMLElement>('.hr'), 0, 1400), ...lines(set, rp, .15, .02, 800)];
      el.classList.remove('cutting');
      t.when(lead, () => set.play(a));
      t.when(more, () => set.play(b));
    }));
    return () => { alive = false; t.stop(); set.cancel(); };
  }, []);

  return (
    <div className="pab" ref={box}>
      <h2 className="vh">About</h2>
      <p className="lead">{lede}</p>
      <div className="rest"><i className="hr" aria-hidden="true" /><p>{rest}</p></div>
    </div>
  );
}

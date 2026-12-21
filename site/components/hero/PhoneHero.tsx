'use client';

/* The hero on phones (≤760px; hidden on desktop): the name and the portrait plate, a rule, Currently filling the width,
   a rule, then the profile links right under it; the block near the top of the first screen (phone-hero.css).
   Entrance: all the text rises at once as the rules draw, and the portrait paints down from its top edge from .35s;
   when it ends, Experience's reveal follows (heroEnded, lib/motion/phone.ts).
   `onStart` tells the hero the phone entrance has taken over (the desktop one must not run). */

import { useEffect, useRef } from 'react';
import { links, person, img } from '@/content/site';
import { Pic } from '@/components/media/Pic';
import { motionOn } from '@/lib/motion/env';
import { EIO, EO, anim, draw, heroEnded, isPhone, motionSet, rise } from '@/lib/motion/phone';
import './phone-hero.css';

const ext = { target: '_blank', rel: 'noopener' } as const;

export function PhoneHero({ onStart }: { onStart: () => void }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ph = box.current;
    if (!ph || !isPhone()) return;
    if (!motionOn()) { onStart(); heroEnded(); return; }
    const set = motionSet();
    /* the name's two lines rise from below their baseline (each line is clipped just under it) */
    ph.querySelectorAll<HTMLElement>('.pnm .l').forEach((l) => {
      const mi = document.createElement('span');
      mi.className = 'li';
      while (l.firstChild) mi.appendChild(l.firstChild);
      l.appendChild(mi);
      anim(set, mi, [{ transform: 'translateY(1.35em)' }, { transform: 'none' }], { duration: 1000, easing: EO });
    });
    ph.querySelectorAll<HTMLElement>('.pfx dt:not(.vh), .pfx dd').forEach((x) => rise(set, x, 0, 900, x.querySelector('a') ? .3 : 0));
    ph.querySelectorAll<HTMLElement>('.pfx .hr').forEach((h) => draw(set, h, 0, 1000, EIO));
    /* the portrait paints down from its top edge: a paper cover over it shrinks toward its foot (a transform, so it
       runs on the compositor and stays smooth), from .35s, once the picture is decoded */
    const pph = ph.querySelector<HTMLElement>('.pph');
    const cover = document.createElement('i');
    cover.className = 'pcv';
    cover.setAttribute('aria-hidden', 'true');
    pph?.appendChild(cover);
    const photo = anim(set, cover, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 1050, delay: 350, easing: EIO });
    const text = set.anims.filter((a) => a !== photo);
    onStart();
    const t0 = performance.now();
    const raf = requestAnimationFrame(() => set.play(text));
    let alive = true;
    /* the entrance ends with the portrait; what waits on it starts then, or at the first scroll (3s at most) */
    photo?.finished.then(heroEnded, () => {});
    addEventListener('scroll', heroEnded, { once: true, passive: true });
    const late = setTimeout(heroEnded, 3000);
    const im = pph?.querySelector('img');
    (im?.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => {
      if (!alive || !photo) return;
      photo.effect?.updateTiming({ delay: Math.max(0, 350 - (performance.now() - t0)) });
      photo.play();
    });
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(late); removeEventListener('scroll', heroEnded); set.cancel(); cover.remove(); };
  // onStart is stable for the hero's lifetime; the entrance plays once
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="phx" ref={box}>
      <div className="ptop">
        <p className="pnm" aria-hidden="true"><span className="l">{person.first}</span><span className="l">{person.last}</span></p>
        <figure className="pph"><span className="fr"><Pic media={img.portrait} r={0.8} eager sizes="40vw" /></span></figure>
      </div>
      <dl className="pfx">
        <div className="r w">
          <i className="hr" aria-hidden="true" />
          <dt>Currently</dt>
          <dd>{person.now.role} at <a href={person.now.href} {...ext}>{person.now.co}</a></dd>
        </div>
        <div className="r pr">
          <i className="hr" aria-hidden="true" />
          <dt className="vh">Profiles</dt>
          <dd><span className="ln"><a href={links.linkedin} {...ext}>LinkedIn</a><a href={links.x} {...ext}>X</a><a href={links.github} {...ext}>GitHub</a></span></dd>
        </div>
      </dl>
    </div>
  );
}

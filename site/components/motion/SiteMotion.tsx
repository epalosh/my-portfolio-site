'use client';

/* Page-wide motion, started once after hydration: the reveal layer and the scroll mechanics.
   html.motion (set before first paint in app/layout.tsx) decides whether anything animates; html.ready tells that
   inline script the page's code has arrived, so it does not fall back to the static page. */

import { useEffect } from 'react';
import { initReveal } from '@/lib/motion/reveal';
import { initScroll } from '@/lib/motion/scroll';

export function SiteMotion() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('ready');
    const stopReveal = initReveal(html.classList.contains('motion'));
    const stopScroll = initScroll();
    /* the page ends on the black footer: past the middle of the page the canvas turns black, so pulling past the foot
       (the overscroll bounce) shows black, while pulling down at the top still shows paper */
    let q = 0;
    const foot = document.getElementById('footer');
    const tone = () => {
      q = 0;
      html.style.backgroundColor = scrollY > (html.scrollHeight - innerHeight) / 2 ? getComputedStyle(foot!).backgroundColor : '';
    };
    const h = () => { if (!q) q = requestAnimationFrame(tone); };
    if (foot) { addEventListener('scroll', h, { passive: true }); tone(); }
    return () => { stopReveal(); stopScroll(); removeEventListener('scroll', h); cancelAnimationFrame(q); html.style.backgroundColor = ''; };
  }, []);
  return null;
}

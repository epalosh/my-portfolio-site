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
    return () => { stopReveal(); stopScroll(); };
  }, []);
  return null;
}

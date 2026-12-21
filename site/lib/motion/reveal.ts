/* The reveal layer: every [data-r] element (line, lines, up, wipe, draw; styles in app/globals.css) is marked .in as it
   scrolls into view. Elements that arrive in the same frame go in reading order, .06s apart, after their own data-d.
   Inside [data-after-hero] they also wait for the phone hero's entrance to end (lib/motion/phone.ts). */

import { afterHero } from './phone';

export function initReveal(motion: boolean): () => void {
  const els = [...document.querySelectorAll<HTMLElement>('#page [data-r]')];
  if (!motion) {
    els.forEach((el) => el.classList.add('in'));
    return () => {};
  }
  const io = new IntersectionObserver((entries) => {
    entries
      .filter((e) => e.isIntersecting)
      .map((e) => e.target as HTMLElement)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach((el, k) => {
        io.unobserve(el);
        el.style.setProperty('--d', ((parseFloat(el.dataset.d ?? '') || 0) + k * 0.06).toFixed(2) + 's');
        const go = () => el.classList.add('in');
        if (el.closest('[data-after-hero]')) afterHero(go); else go();
      });
  }, { rootMargin: '0px 0px -2% 0px' });
  els.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
  return () => io.disconnect();
}

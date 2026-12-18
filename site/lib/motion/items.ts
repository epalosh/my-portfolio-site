/* Item reveals (Experience's uprights, Involvements' blocks): each item gets .on from its own trigger, once its foot
   (its bottom; data-foot="top" items, like a ground line, use their top) is above 92% of the window, or, with
   `topLine`, once its top is above that share of the window (for items too tall to fit in a window with room to spare).
   Items firing in the same check go in reading order, `step` apart after `base`; a data-foot="top" item gets no delay.
   Each item's --d holds its delay for the CSS transitions. Without motion every item is shown at once. */

type Options = { motion: boolean; line?: number; topLine?: number; base?: number; step?: number };

export function revealItems(items: HTMLElement[], { motion, line = 0.92, topLine, base = 0.05, step = 0.12 }: Options): () => void {
  if (!motion) {
    items.forEach((el) => el.classList.add('on'));
    return () => {};
  }
  let left = items.slice();
  let q = 0;
  const check = () => {
    q = 0;
    if (!left.length) return;
    const foot = innerHeight * line, head = topLine != null ? innerHeight * topLine : -Infinity;
    let k = 0;
    left = left.filter((el) => {
      const flat = el.dataset.foot === 'top', r = el.getBoundingClientRect();
      if ((flat ? r.top : r.bottom) > foot && r.top > head) return true;
      el.style.setProperty('--d', (flat ? 0 : base + k++ * step).toFixed(2) + 's');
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
}

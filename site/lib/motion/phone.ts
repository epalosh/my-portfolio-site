/* Phone motion (≤760px): the small Web Animations toolkit the phone layouts use (the hero's entrance, and the
   Experience, About and Projects reveals). Same eases and timings as the desktop reveals: expo out (.19,1,.22,1),
   expo in-out (1,0,0,1). Every animation is created paused at its first frame (fill: both) so the hidden state is in
   place at once, then played when its trigger fires. */

export const EO = 'cubic-bezier(.19,1,.22,1)';
export const EIO = 'cubic-bezier(1,0,0,1)';
export const P3O = 'cubic-bezier(.165,.84,.44,1)';

export const isPhone = () => typeof window !== 'undefined' && matchMedia('(max-width: 760px)').matches;

export type Set = { anims: Animation[]; play: (list?: (Animation | null | undefined)[]) => void; cancel: () => void };

export function motionSet(): Set {
  const anims: Animation[] = [];
  return {
    anims,
    play: (list = anims) => list.forEach((a) => a?.play()),
    cancel: () => anims.forEach((a) => a.cancel()),
  };
}

/* a paused animation shown at its first frame */
export function anim(set: Set, el: Element | null, kf: Keyframe[], o: KeyframeAnimationOptions): Animation | null {
  if (!el) return null;
  const a = el.animate(kf, { fill: 'both', ...o });
  a.pause();
  a.currentTime = 0;
  set.anims.push(a);
  return a;
}

/* wrap an element's contents in a rising inner span; the element is the mask (styles: .pm / .pm > .pmi) */
export function mask(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const had = el.querySelector<HTMLElement>(':scope > .pmi');
  if (had) return had;
  const mi = document.createElement('span');
  mi.className = 'pmi';
  while (el.firstChild) mi.appendChild(el.firstChild);
  el.appendChild(mi);
  el.classList.add('pm');
  return mi;
}

/* the text rises out of its mask; room (em) leaves space under the mask for a link's underline */
export function rise(set: Set, el: HTMLElement | null, delay = 0, dur = 900, room = 0) {
  const mi = mask(el);
  if (el && room) { el.style.paddingBottom = `${room}em`; el.style.marginBottom = `-${room}em`; }
  return anim(set, mi, [{ transform: `translateY(calc(105% + ${room}em))` }, { transform: 'none' }], { duration: dur, delay: delay * 1000, easing: EO });
}

/* rises a distance as it fades in, to the element's own opacity (dim stays dim) */
export function riseFade(set: Set, el: HTMLElement | null, delay = 0, dist = '2.5rem', dur = 1100) {
  if (!el) return null;
  return anim(set, el, [{ transform: `translateY(${dist})`, opacity: 0 }, { transform: 'none', opacity: getComputedStyle(el).opacity }], { duration: dur, delay: delay * 1000, easing: EO });
}

export function up(set: Set, el: HTMLElement | null, delay = 0) {
  return anim(set, el, [{ transform: 'translateY(1.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, delay: delay * 1000, easing: P3O });
}

/* a rule draws from the left */
export function draw(set: Set, el: HTMLElement | null, delay = 0, dur = 1400, easing = EO) {
  if (el) el.style.transformOrigin = 'left center';
  return anim(set, el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: dur, delay: delay * 1000, easing });
}

/* a picture or block paints in from its top (down) or its foot (up) */
export function wipe(set: Set, el: Element | null, delay = 0, from: 'top' | 'bottom' = 'top', dur = 1200, easing = EIO) {
  return anim(set, el, [{ clipPath: from === 'top' ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: dur, delay: delay * 1000, easing });
}

/* cut a plain paragraph into line masks (call once its typeface is ready); returns the lines' inner spans */
function cutLines(p: HTMLElement): HTMLElement[] {
  const text = p.textContent ?? '';
  p.innerHTML = text.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="pw">${w}</span>`)).join('');
  const lines: string[][] = [];
  let top: number | null = null;
  p.querySelectorAll<HTMLElement>('.pw').forEach((w) => {
    const t = w.offsetTop;
    if (t !== top) { lines.push([]); top = t; }
    lines[lines.length - 1].push(w.textContent ?? '');
  });
  p.innerHTML = lines.map((l) => `<span class="pl"><span>${l.join(' ')}</span></span>`).join('');
  return [...p.querySelectorAll<HTMLElement>('.pl > span')];
}

export function lines(set: Set, p: HTMLElement | null, delay = 0, stagger = .045, dur = 900) {
  if (!p) return [];
  return cutLines(p).map((l, i) => anim(set, l, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: dur, delay: (delay + i * stagger) * 1000, easing: EO }));
}

/* The phone hero's entrance leads down the page: what waits on it (Experience, under it in the first screen) starts
   the moment it ends, or at the visitor's first scroll. On desktop nothing waits. */
let heroOver = false;
const afterHeroQ: (() => void)[] = [];
export function heroEnded() {
  if (heroOver) return;
  heroOver = true;
  afterHeroQ.splice(0).forEach((f) => f());
}
export function afterHero(fn: () => void) {
  if (heroOver || !isPhone()) fn();
  else afterHeroQ.push(fn);
}

/* triggers: fn(k) runs once an element's top passes 92% of the window (or `at` of it) (or it is above it, or the page is at its end);
   elements firing in the same check get k = 0, 1, 2… in the order they were added. Returns a stop function. */
export function triggers(at = .92) {
  let pending: { el: Element; fn: (k: number) => void }[] = [];
  let q = 0;
  const check = () => {
    q = 0;
    const line = innerHeight * at, end = scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
    let k = 0;
    pending = pending.filter(({ el, fn }) => {
      if (!end && el.getBoundingClientRect().top > line) return true;
      fn(k++);
      return false;
    });
  };
  const h = () => { if (!q) q = requestAnimationFrame(check); };
  addEventListener('scroll', h, { passive: true });
  addEventListener('resize', h);
  const t = setTimeout(h, 60);
  return {
    when: (el: Element | null, fn: (k: number) => void) => { if (el) { pending.push({ el, fn }); h(); } },
    stop: () => { removeEventListener('scroll', h); removeEventListener('resize', h); clearTimeout(t); cancelAnimationFrame(q); },
  };
}

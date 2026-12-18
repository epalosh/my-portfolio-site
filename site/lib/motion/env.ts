/* html.motion is set before first paint (app/layout.tsx) unless the visitor prefers reduced motion */
export const motionOn = () => document.documentElement.classList.contains('motion');

/* resolves once an element's own typeface has arrived (document.fonts.ready alone can resolve before it is even
   requested), or after `cap` ms, whichever is first */
export function fontReady(el: HTMLElement, cap = 1500): Promise<void> {
  const cs = getComputedStyle(el);
  const fonts = document.fonts;
  const load = fonts
    ? Promise.all([fonts.load(`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, el.textContent ?? ''), fonts.ready])
    : Promise.resolve();
  return Promise.race([load, new Promise((r) => setTimeout(r, cap))]).then(() => undefined, () => undefined);
}

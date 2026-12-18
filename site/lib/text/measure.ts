/* Reads where the browser broke a paragraph into lines, so it can be rebuilt as one mask per line that matches the
   settled paragraph letter for letter (hyphenated breaks included). The element must hold a single text node. */

export type CutLine = { text: string; hyphen: boolean };

const DASHES = /[-‐‑–—]/;

export function measureLines(el: HTMLElement): CutLine[] | null {
  const node = el.firstChild;
  if (!node || node.nodeType !== Node.TEXT_NODE || el.childNodes.length !== 1) return null;
  const t = node.textContent ?? '';
  const r = document.createRange();
  const starts: number[] = [];
  let top: number | null = null;
  for (let i = 0; i < t.length; i++) {
    if (/\s/.test(t[i])) continue;
    r.setStart(node, i);
    r.setEnd(node, i + 1);
    /* a character before a hyphenated break has two boxes: the last one is where it sits */
    const rl = r.getClientRects();
    const rc = rl[rl.length - 1];
    if (!rc) continue;
    if (top === null || Math.abs(rc.top - top) > rc.height / 2) {
      starts.push(i);
      top = rc.top;
    }
  }
  if (!starts.length) return null;
  return starts.map((a, i) => {
    const last = i + 1 >= starts.length;
    const b = last ? t.length : starts[i + 1];
    /* the browser hyphenated this word: the break fell inside it (not at a space, and not at a dash already there) */
    const hyphen = !last && !/\s/.test(t[b - 1]) && !DASHES.test(t[b - 1]);
    return { text: t.slice(a, b).trim(), hyphen };
  });
}

/* everything that can move a line break: the box's width, the type and its spacing */
export function layoutSignature(el: HTMLElement): string {
  const cs = getComputedStyle(el);
  return [el.getBoundingClientRect().width.toFixed(2), cs.fontSize, cs.fontFamily, cs.fontWeight, cs.letterSpacing, cs.wordSpacing].join('|');
}

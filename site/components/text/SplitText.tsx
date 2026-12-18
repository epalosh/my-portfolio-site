'use client';

/* A paragraph cut into one mask per line, at exactly the places the browser breaks it.
   It renders as plain text on the server, is cut on the client (when `cut` is true) and stays cut, re-cutting
   synchronously, before paint, whenever its width, type or typeface changes. Two styles of mask:
     ln: the reveal layer's lines (.ln-m / .ln-i, each line's --i staggers it), used with data-r="lines";
     pl: the entrance lines of the hero and About (.pl-m / .pl-i), animated by their own timelines. */

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { flushSync } from 'react-dom';
import { layoutSignature, measureLines, type CutLine } from '@/lib/text/measure';

type Props = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  text: string;
  as?: 'p' | 'dd' | 'span' | 'div';
  variant?: 'ln' | 'pl';
  /* cut now (default), or wait until the caller is ready (the hero cuts only once its typeface has arrived) */
  cut?: boolean;
  /* called after every cut with the new line elements (a timeline rebuilds its tween on them) */
  onLines?: (lines: HTMLElement[]) => void;
  'data-r'?: string;
  'data-d'?: string;
};

export function SplitText({ text, as: Tag = 'p', variant = 'ln', cut = true, onLines, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [lines, setLines] = useState<{ list: CutLine[]; justify: boolean } | null>(null);
  const sig = useRef('');
  const onLinesRef = useRef(onLines);
  useLayoutEffect(() => { onLinesRef.current = onLines; });

  /* measure the plain text as laid out, then swap in the lines (both before paint) */
  useLayoutEffect(() => {
    const el = ref.current;
    if (!cut || !el) return;
    if (lines) {
      onLinesRef.current?.([...el.querySelectorAll<HTMLElement>(variant === 'pl' ? '.pl-i' : '.ln-i')]);
      return;
    }
    const list = measureLines(el);
    if (!list) return;
    sig.current = layoutSignature(el);
    setLines({ list, justify: getComputedStyle(el).textAlign === 'justify' });
  }, [cut, lines, variant]);

  const recut = useCallback((force: boolean) => {
    const el = ref.current;
    if (!el || !el.hasAttribute('data-cut')) return;
    if (!force && layoutSignature(el) === sig.current) return;
    flushSync(() => setLines(null));
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!cut || !el) return;
    const ro = new ResizeObserver(() => recut(false));
    ro.observe(el);
    /* a typeface that arrives changes the breaks but not the computed style */
    const fonts = document.fonts;
    const onFont = () => recut(true);
    fonts?.addEventListener('loadingdone', onFont);
    return () => { ro.disconnect(); fonts?.removeEventListener('loadingdone', onFont); };
  }, [cut, recut]);

  const HY = variant === 'pl' ? '‐' : '-';
  const content = lines
    ? lines.list.map((l, i) => {
      const last = i === lines.list.length - 1;
      const inner = variant === 'pl'
        ? `pl-i${lines.justify && !last ? ' pl-j' : ''}`
        : `ln-i${lines.justify && !last ? ' ln-j' : ''}`;
      return (
        <span key={i} className={variant === 'pl' ? 'pl-m' : 'ln-m'}>
          <span className={inner} style={variant === 'ln' ? ({ '--i': i } as CSSProperties) : undefined}>
            {l.text}
            {l.hyphen && <span aria-hidden="true">{HY}</span>}
          </span>
        </span>
      );
    })
    : text;

  return <Tag {...rest} ref={ref as never} data-cut={lines ? '' : undefined}>{content}</Tag>;
}

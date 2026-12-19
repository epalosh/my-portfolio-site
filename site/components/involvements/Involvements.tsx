'use client';

/* Involvements as cards (the "Carousel" design from the mobile prototype). Each card, inside a hairline frame: the
   photo edge to edge, then the head (logo beside the title and the site's link), the facts under a rule (Role, Period,
   Focus), then the story under a rule. Desktop: the two cards side by side across the middle 14 columns, sharing row
   tracks so their rules line up. Phones: a horizontal snap rail, the next card peeking, with chevrons by the title and
   bars and a counter beneath.
   Reveal: card by card (lib/motion/items.ts), in two beats once a card is in view: the card itself (frame and photo
   together) rises and fades in, then its contents follow: the rules draw and the logo and lines rise out of their
   masks in reading order. LavaLab first, USC Racing .12s after (involvements.css). */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { involvements } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { Line } from '@/components/text/Line';
import { SplitText } from '@/components/text/SplitText';
import { motionOn } from '@/lib/motion/env';
import { revealItems } from '@/lib/motion/items';
import { isPhone } from '@/lib/motion/phone';
import './involvements.css';

const host = (h: string) => h.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
/* each piece's place in its card's sequence: photo, head, the facts' labels, their values, story */
const j = (n: number) => ({ '--j': n }) as CSSProperties;

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d={d} /></svg>
);

export function Involvements() {
  const lat = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const n = involvements.length;

  /* one trigger per card: when its foot is above 92% of the window, or its top above 62% of it (86% on phones) */
  useEffect(() => {
    const el = lat.current;
    if (!el) return;
    return revealItems([...el.querySelectorAll<HTMLElement>('.col')], { motion: motionOn(), topLine: isPhone() ? 0.86 : 0.62 });
  }, []);

  /* phones: which card the rail rests on (read from the scroll position, once per frame) */
  useEffect(() => {
    const el = lat.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const max = el.scrollWidth - el.clientWidth;
      setCur(max > 0 ? Math.round((el.scrollLeft / max) * (n - 1)) : 0);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, [n]);

  const go = (i: number) => {
    const el = lat.current;
    const card = el?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined;
    if (!el || !card) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: card.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section id="involvements" className="sec s-inv">
      <div className="shead">
        <Line as="h2" className="xl">Involvements</Line>
        <div className="nav ph-only">
          <button type="button" aria-label="Previous" disabled={cur === 0} onClick={() => go(cur - 1)}><Chevron d="M10 3.5L5.5 8l4.5 4.5" /></button>
          <button type="button" aria-label="Next" disabled={cur === n - 1} onClick={() => go(cur + 1)}><Chevron d="M6 3.5L10.5 8 6 12.5" /></button>
        </div>
      </div>
      <div className="lat" ref={lat}>
        {involvements.map((v) => (
          <article className="col" key={v.title}>
            <i className="fm" aria-hidden="true" />
            <div className="cl ph">
              <span className="f" style={j(0)}>
                <Pic media={v.photo} r={2} sizes="(max-width: 760px) 92vw, 41vw" />
              </span>
            </div>
            <div className="cl hd">
              <Logo src={v.logo} size="3rem" style={{ width: '3rem', flex: 'none', ...j(1) }} />
              <Line as="h3" className="t" reveal={false} style={j(1)}>{v.title}</Line>
              <Line className="lw" reveal={false} style={j(2)}>
                <a className="lk s" href={v.href} target="_blank" rel="noopener">{host(v.href)}</a>
              </Line>
            </div>
            <div className="cl fx">
              <i className="hr" aria-hidden="true" />
              <dl>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(3)}>Role</Line>
                  <Line as="dd" className="ro" reveal={false} style={j(4)}>{v.role}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(3)}>Period</Line>
                  <Line as="dd" className="pe tab nowrap" reveal={false} style={j(4)}>{v.when}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(3)}>Focus</Line>
                  <SplitText as="dd" className="fo" style={j(4)} text={v.focus.join(' / ')} />
                </div>
              </dl>
            </div>
            <div className="cl tx">
              <i className="hr" aria-hidden="true" />
              <SplitText as="p" style={j(5)} text={v.blurb} />
            </div>
          </article>
        ))}
      </div>
      <div className="ft ph-only" aria-hidden="true">
        {involvements.map((v, i) => <i key={v.title} className={i === cur ? 'on' : undefined} />)}
        <span className="k tab">{cur + 1} / {n}</span>
      </div>
    </section>
  );
}

'use client';

/* Involvements: two blocks side by side across the middle 14 columns, 4rem apart. Each block: a head (logo, title
   centred on it, the site's link on the head's floor), the photo, the Role | Period | Focus row, then the story,
   closed by its own bottom rule. The blocks share row tracks, so their rules line up across the gutter.
   Reveal: Experience's, block by block (lib/motion/items.ts). A block comes in whole once it is in view: its rules
   draw and its dividers grow (1.3s, expo out), then its pieces rise out of their masks in reading order, .06s apart
   (.9s each, expo out, from .16s), its photo wiping up from its foot in turn. LavaLab first, USC Racing .12s after. */

import { useEffect, useRef, type CSSProperties } from 'react';
import { involvements } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { Line, SectionTitle } from '@/components/text/Line';
import { SplitText } from '@/components/text/SplitText';
import { motionOn } from '@/lib/motion/env';
import { revealItems } from '@/lib/motion/items';
import './involvements.css';

const host = (h: string) => h.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
/* each piece's place in its block's sequence (Experience's --j): head, photo, the facts' labels, their values, story */
const j = (n: number) => ({ '--j': n }) as CSSProperties;

export function Involvements() {
  const lat = useRef<HTMLDivElement>(null);

  /* one trigger per block: when its foot is above 92% of the window, or its top above 40% of it (a block can be
     nearly as tall as a short window) */
  useEffect(() => {
    const el = lat.current;
    if (!el) return;
    return revealItems([...el.querySelectorAll<HTMLElement>('.col')], { motion: motionOn(), topLine: 0.4 });
  }, []);

  return (
    <section id="involvements" className="sec s-inv">
      <SectionTitle>Involvements</SectionTitle>
      <div className="lat" ref={lat}>
        {involvements.map((v) => (
          <article className="col" key={v.title}>
            <div className="cl hd">
              <Logo src={v.logo} size="3rem" style={{ width: '3rem', flex: 'none', ...j(0) }} />
              <Line as="h3" className="t" reveal={false} style={j(1)}>{v.title}</Line>
              <Line className="lw" reveal={false} style={j(2)}>
                <a className="lk s" href={v.href} target="_blank" rel="noopener">{host(v.href)}</a>
              </Line>
            </div>
            <div className="cl ph">
              <i className="hr" aria-hidden="true" />
              <figure>
                <span className="f" style={j(3)}>
                  <Pic media={v.photo} r={2.2} sizes="(max-width: 760px) 100vw, 41vw" />
                </span>
              </figure>
            </div>
            <div className="cl fx">
              <i className="hr" aria-hidden="true" />
              <dl>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(4)}>Role</Line>
                  <Line as="dd" className="ro" reveal={false} style={j(5)}>{v.role}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(4)}>Period</Line>
                  <Line as="dd" className="pe tab nowrap" reveal={false} style={j(5)}>{v.when}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" reveal={false} style={j(4)}>Focus</Line>
                  <SplitText as="dd" className="fo" style={j(5)} text={v.focus.join(' / ')} />
                </div>
              </dl>
            </div>
            <div className="cl tx">
              <i className="hr" aria-hidden="true" />
              <SplitText as="p" className="just" style={j(6)} text={v.blurb} />
              <i className="hr hb" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

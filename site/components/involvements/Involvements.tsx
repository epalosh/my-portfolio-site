/* Involvements: two blocks side by side across the middle 14 columns, 4rem apart. Each block: a head (logo, title
   centred on it, the site's link on the head's floor), the photo, the Role | Period | Focus row, then the story,
   closed by its own bottom rule. The blocks share row tracks, so their rules line up across the gutter.
   Every piece reveals itself, upward, as it scrolls into view, so the section builds top to bottom with the scroll. */

import { involvements } from '@/content/site';
import { Logo, Pic } from '@/components/media/Pic';
import { Line, SectionTitle } from '@/components/text/Line';
import { SplitText } from '@/components/text/SplitText';
import './involvements.css';

const host = (h: string) => h.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

export function Involvements() {
  return (
    <section id="involvements" className="sec s-inv">
      <SectionTitle>Involvements</SectionTitle>
      <div className="lat">
        {involvements.map((v, i) => (
          <article className="col" key={v.title}>
            <div className="cl hd">
              <Logo src={v.logo} size="3rem" data-r="up" />
              <Line as="h3" className="t">{v.title}</Line>
              <Line className="lw" d={0.1}>
                <a className="lk s" href={v.href} target="_blank" rel="noopener">{host(v.href)}</a>
              </Line>
            </div>
            <div className="cl ph">
              <i className="hr" data-r="up" aria-hidden="true" />
              <figure>
                <span className="f" data-r="wipe" data-d={(0.05 + i * 0.1).toFixed(2)}>
                  <Pic media={v.photo} r={2.2} sizes="(max-width: 760px) 100vw, 41vw" />
                </span>
              </figure>
            </div>
            <div className="cl fx">
              <i className="hr" data-r="up" aria-hidden="true" />
              <dl>
                <div>
                  <Line as="dt" className="dim" d={0}>Role</Line>
                  <Line as="dd" className="ro" d={0.1}>{v.role}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" d={0.05}>Period</Line>
                  <Line as="dd" className="pe tab nowrap" d={0.1}>{v.when}</Line>
                </div>
                <div>
                  <Line as="dt" className="dim" d={0.1}>Focus</Line>
                  <SplitText as="dd" className="fo" data-r="lines" data-d="0.2" text={v.focus.join(' / ')} />
                </div>
              </dl>
            </div>
            <div className="cl tx">
              <i className="hr" data-r="up" aria-hidden="true" />
              <SplitText as="p" className="just" data-r="lines" data-d="0.1" text={v.blurb} />
              <i className="hr hb" data-r="up" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

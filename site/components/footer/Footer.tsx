/* Footer (inverted, with Contact): on the right, Connect with Pages (the plain Experience page and the statistics)
   under it in the same column, and the website archive, each under its hairline; the credit
   on the bottom left and "Back to top" on the right. Archive links point at the shared, permanent /archive/<version>/
   addresses, so every version's footer leads to the same place. */

import type { ReactNode } from 'react';
import { archive, links, person } from '@/content/site';
import { Line } from '@/components/text/Line';
import './footer.css';

type Item = { href: string; label: ReactNode; current?: boolean };

function Col({ cls, d, label, aria, items }: { cls: string; d: number; label: string; aria: string; items: Item[] }) {
  const dd = +(d + 0.15).toFixed(2);
  return (
    <nav className={`col ${cls}`} aria-label={aria}>
      <i className="hr" data-r="draw" data-d={String(d)} aria-hidden="true" />
      <Line as="h3" className="dim" d={dd}>{label}</Line>
      <ul>
        {items.map((x) => (
          <Line as="li" d={dd} key={x.href}>
            <a href={x.href} {...(/^https?:/.test(x.href) ? { target: '_blank', rel: 'noopener' } : {})} aria-current={x.current ? 'page' : undefined}>
              {x.label}
            </a>
          </Line>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer id="footer" className="inverted s-footer">
      <div className="g a">
        <div className="c1">
          <Col cls="" d={0} label="Connect" aria="Connect" items={[
            { href: links.linkedin, label: 'LinkedIn' },
            { href: links.github, label: 'GitHub' },
            { href: `mailto:${links.email}`, label: links.email },
          ]} />
          <Col cls="pg" d={0.05} label="Pages" aria="Pages" items={[
            { href: '/experience', label: 'Experience' },
            { href: '/stats', label: 'Page Statistics' },
          ]} />
        </div>
        <Col cls="c2" d={0.1} label="Archive" aria="Website archive" items={archive.map((x) => ({
          href: x.href, current: x.current,
          label: x.current ? <>{x.label} <span className="dim">(current)</span></> : x.label,
        }))} />
      </div>
      <div className="g b">
        <p className="nm"><Line className="dim">Designed and built by</Line> <Line>{person.name}</Line></p>
        <Line as="a" className="bt" href="#top">Back to top ↑</Line>
      </div>
    </footer>
  );
}

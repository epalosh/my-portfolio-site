/* The site's top bar: the name, the sections, Stats and LinkedIn. On the home page the section links scroll within
   the page and the hairline fills with the scroll (Hero drives it); elsewhere they lead back to the home page. */

import { Fragment, type Ref } from 'react';
import { links, nav, person } from '@/content/site';
import './topbar.css';

type Props = { home?: boolean; current?: 'stats'; progressRef?: Ref<HTMLElement> };

export function TopBar({ home = false, current, progressRef }: Props) {
  const at = (href: string) => (home ? href : '/' + href);
  const stats = current === 'stats';
  return (
    <nav className="g fixbar topbar" aria-label="Main">
      <a className="mask" href={home ? '#top' : '/'} style={{ gridColumn: '1/4' }}><span>{person.name}</span></a>
      <div className="grp sl desk">
        {nav.map((n) => (
          <Fragment key={n.href}>
            <a className="mask" href={at(n.href)}><span>{n.label}</span></a>
            <i aria-hidden="true">/</i>
          </Fragment>
        ))}
        <a className={`mask${stats ? ' cur' : ''}`} href="/stats" aria-current={stats ? 'page' : undefined}><span>Stats</span></a>
      </div>
      <div className="grp rt">
        <a className={`mask on-phone${stats ? ' cur' : ''}`} href="/stats" aria-current={stats ? 'page' : undefined}><span>Stats</span></a>
        <a className="mask r" href={links.linkedin} target="_blank" rel="noopener"><span>LinkedIn</span></a>
      </div>
      <i className={progressRef ? 'pl' : 'pl full'} aria-hidden="true" ref={progressRef} />
    </nav>
  );
}

'use client';

/* The site's top bar: Home, the sections, Statistics and LinkedIn. On the home page the section links scroll within
   the page and the hairline fills with the scroll (Hero drives it); elsewhere they lead back to the home page.
   On phones Home, the sections and Statistics fold into a menu: the button at the left turns the bar black and drops a black
   sheet under it, the same links down it, left-aligned on the page's margin. A link, a tap outside, Escape or a wider window closes it. */

import { Fragment, useEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { links, nav } from '@/content/site';
import { toggleTheme } from '@/lib/theme';
import './topbar.css';

type Props = { home?: boolean; current?: 'stats' | 'advanced'; progressRef?: Ref<HTMLElement> };

export function TopBar({ home = false, current, progressRef }: Props) {
  const at = (href: string) => (home ? href : '/' + href);
  const stats = current === 'stats' || current === 'advanced';
  const [open, setOpen] = useState(false);
  /* the statistics page's hidden corner: a double-click there reveals "Advanced" (desktop) */
  const [adv, setAdv] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const wide = matchMedia('(min-width: 761px)');
    const grow = () => { if (wide.matches) setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    wide.addEventListener('change', grow);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
      wide.removeEventListener('change', grow);
    };
  }, [open]);

  const menu = [
    { href: home ? '#top' : '/', label: 'Home', cur: false },
    ...nav.map((n) => ({ href: at(n.href), label: n.label, cur: false })),
    { href: '/stats', label: 'Statistics', cur: current === 'stats', dim: true },
  ];

  return (
    <nav className={`g fixbar topbar${open ? ' open' : ''}${stats ? ' inv' : ''}`} aria-label="Main" ref={bar}>
      <button
        type="button" className="burger on-phone" aria-expanded={open} aria-controls="menu"
        aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}
      >
        <span className="mask"><span><i /><i /></span></span>
      </button>
      {/* double-click: the hidden dark theme */}
      <a className="mask desk hmd" href={home ? '#top' : '/'} style={{ gridColumn: '1/4' }} onDoubleClick={toggleTheme}><span>Home</span></a>
      {stats ? (
        /* the statistics page: one large title in place of the links; no LinkedIn (Home on the right on phones) */
        <p className="sttl desk" aria-hidden="true">{current === 'advanced' ? 'Advanced Statistics' : 'Page Statistics'}</p>
      ) : (
        <div className="grp sl desk">
          {nav.map((n) => (
            <Fragment key={n.href}>
              <a className="mask" href={at(n.href)}><span>{n.label}</span></a>
              <i aria-hidden="true">/</i>
            </Fragment>
          ))}
          <a className="mask" href="/stats"><span>Statistics</span></a>
        </div>
      )}
      <div className="grp rt">
        {stats
          ? <a className="mask r on-phone hm" href={home ? '#top' : '/'}><span>Home</span></a>
          : <a className="mask r" href={links.linkedin} target="_blank" rel="noopener"><span>LinkedIn</span></a>}
      </div>
      {current === 'stats' && (
        <span className="advz desk" onDoubleClick={() => setAdv(true)}>
          {adv && <a className="mask" href="/stats/advanced"><span>Advanced</span></a>}
        </span>
      )}
      {current === 'advanced' && <span className="advz desk"><a className="mask" href="/stats"><span>Statistics</span></a></span>}
      <i className={progressRef ? 'pl' : 'pl full'} aria-hidden="true" ref={progressRef} />
      <div id="menu" className="menu on-phone" inert={!open}>
        <ul>
          {menu.map((m, k) => (
            <li key={m.href} className={'dim' in m ? 'dim' : undefined} style={{ '--k': k } as CSSProperties}>
              <a href={m.href} aria-current={m.cur ? 'page' : undefined} onClick={() => setOpen(false)}><span><span>{m.label}</span></span></a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

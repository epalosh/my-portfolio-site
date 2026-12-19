'use client';

/* Contact (inverted with the footer): "Let's get in touch!", the underlined address beneath it (click to copy: its
   letters roll up, "Copied" rises, then the address rolls back after 1.2s), and "Or find me on LinkedIn" beside it. */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { links } from '@/content/site';
import { Line } from '@/components/text/Line';
import { track } from '@/components/stats/Tracker';
import './contact.css';

const HOLD = 1200; /* the roll back starts 1.2s after the click */
const chars = (s: string) => [...s].map((c, i) => <span key={i} className="c" style={{ '--i': i } as CSSProperties}>{c}</span>);

export function Contact() {
  const email = links.email;
  const mail = useRef<HTMLButtonElement>(null);
  const addr = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'select'>('idle');
  /* set on the first failed copy and kept, so the hint fades out rather than vanishing */
  const [hint, setHint] = useState('');
  const n = useRef(0);
  const timer = useRef(0);

  const [key, setKey] = useState('Ctrl+C');
  useEffect(() => () => clearTimeout(timer.current), []);

  /* the Clipboard API, then execCommand; if both fail, the address is selected for a manual copy */
  const copy = () => new Promise<void>((ok, no) => {
    const old = () => {
      const a = document.createElement('textarea');
      a.value = email;
      a.setAttribute('readonly', '');
      a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(a);
      a.select();
      let r = false;
      try { r = document.execCommand('copy'); } catch { /* unsupported */ }
      a.remove();
      if (r) ok(); else no();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(ok, old);
    else old();
  });

  const onClick = () => {
    const k = ++n.current;
    const shortcut = /Mac|iP/.test(navigator.platform) ? '⌘C' : 'Ctrl+C';
    setKey(shortcut);
    const show = (good: boolean) => {
      mail.current?.focus({ preventScroll: true });
      setState(good ? 'copied' : 'select');
      if (!good) setHint(`Press ${shortcut} to copy`);
      if (!good && addr.current) {
        const s = getSelection(), r = document.createRange();
        r.selectNodeContents(addr.current);
        s?.removeAllRanges();
        s?.addRange(r);
      }
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { if (k === n.current) setState('idle'); }, good ? HOLD : 3200);
    };
    track('copy');
    copy().then(() => show(true), () => show(false));
  };

  return (
    <section id="contact" className="inverted s-contact">
      <div className="g">
        <div className="bx">
          <Line as="h2" className="hd">Let’s get in touch!</Line>
          <div className="row" data-r="up">
            <button ref={mail} className={`mail${state === 'copied' ? ' done' : ''}`} onClick={onClick} aria-label={`Copy email address ${email}`}>
              <span className="mk" aria-hidden="true">
                <span className="ln tx" ref={addr}>{chars(email)}</span>
                <span className="ln">{chars('Copied')}</span>
              </span>
            </button>
            <span className="alt"><span className="dim">Or find me on </span><a href={links.linkedin} target="_blank" rel="noopener">LinkedIn</a></span>
            <span className={`hint${state === 'select' ? ' on' : ''}`}>{hint}</span>
            <span className="vh" aria-live="polite">{state === 'copied' ? 'Address copied' : state === 'select' ? `Address selected: press ${key} to copy` : ''}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

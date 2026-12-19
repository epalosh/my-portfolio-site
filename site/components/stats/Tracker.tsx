'use client';

/* Counts this page view (POST /api/stats/hit) with a few facts about the visit (where it came from, screen, language,
   time zone, colour scheme, local hour and weekday, whether this browser has been here before), and, while the page
   is open and in view, sends a heartbeat every 30s so the visitor shows in the "Live" count. The heartbeat carries the
   seconds in view and the distance scrolled since the last one, and on the home page the seconds spent on each
   section. Sections reached, scroll depths passed and links followed are counted once each (POST /api/stats/event).
   No cookies: the server recognises a visitor for one day by an anonymous code. The visit's city is kept in this
   browser only, so /stats can mark "you" on the map. */

import { useEffect } from 'react';

export const ME_KEY = 'ep-stats-me';
export const ME_EVENT = 'ep-stats-me';
const SEEN_KEY = 'ep-stats-seen';
export type Me = { visitor: number; city: string; cc: string; country: string };

const SECTIONS = ['top', 'experience', 'involvements', 'about', 'projects', 'contact'];
const DEPTHS = [25, 50, 75, 100];

const post = (url: string, body: unknown) =>
  fetch(url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});

/* one thing done on a page, counted once per call (lib/stats/record.ts lists what is kept) */
export function track(e: string, l?: string) {
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  post('/api/stats/event', { e, l });
}

let sent = false; /* once per page load, even when React runs effects twice in development */

function visitInfo() {
  const q = new URLSearchParams(location.search);
  let back = false;
  try { back = !!localStorage.getItem(SEEN_KEY); localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch { /* malformed */ }
  const d = new Date();
  return {
    path: location.pathname.replace(/(.)\/$/, '$1'),
    ref,
    src: q.get('ref') ?? q.get('utm_campaign') ?? q.get('utm_source') ?? undefined,
    sw: screen.width, sh: screen.height, touch: navigator.maxTouchPoints > 1,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    lang: navigator.language,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    back, hour: d.getHours(), dow: d.getDay(),
  };
}

export function Tracker() {
  useEffect(() => {
    if (navigator.webdriver) return;
    if (!sent) {
      sent = true;
      fetch('/api/stats/hit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(visitInfo()) })
        .then((r) => (r.status === 200 ? (r.json() as Promise<Me>) : null))
        .then((hit) => {
          if (!hit) return;
          const me: Me = { visitor: hit.visitor, city: hit.city, cc: hit.cc, country: hit.country };
          try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch { /* private mode */ }
          window.dispatchEvent(new CustomEvent(ME_EVENT, { detail: me }));
        })
        .catch(() => {});
    }

    const home = location.pathname === '/';
    let secs = 0, px = 0;
    let per: Record<string, number> = {};
    const reached = new Set<string>(), passed = new Set<number>();
    let lastY = scrollY;

    /* the section under the middle of the window */
    const current = () => {
      const mid = innerHeight / 2;
      for (const id of SECTIONS) {
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top <= mid && r.bottom > mid) return id;
      }
      return null;
    };
    /* sections whose top has come 40% up the window, and how far down the page the window's foot has been */
    const look = () => {
      if (!home) return;
      for (const id of SECTIONS) {
        if (reached.has(id)) continue;
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top < innerHeight * 0.6) { reached.add(id); track('reach', id); }
      }
      const depth = ((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100;
      for (const d of DEPTHS) if (!passed.has(d) && depth >= d - 0.5) { passed.add(d); track('depth', String(d)); }
    };

    const beat = () => {
      if (!secs && !px) return;
      post('/api/stats/ping', { s: secs, px: Math.round(px), sec: per });
      secs = 0; px = 0; per = {};
    };
    /* every 30s in view: the heartbeat (sent even when idle, so the visitor stays live) */
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      post('/api/stats/ping', { s: secs, px: Math.round(px), sec: per });
      secs = 0; px = 0; per = {};
    };
    const vis = () => (document.visibilityState === 'hidden' ? beat() : ping());
    /* each second in view: a second for the page and for the section under the middle */
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      secs++;
      if (home) { const id = current(); if (id) per[id] = (per[id] ?? 0) + 1; }
    };
    let q = 0;
    const scroll = () => {
      px += Math.abs(scrollY - lastY); lastY = scrollY;
      if (!q) q = requestAnimationFrame(() => { q = 0; look(); });
    };
    /* links: their href, which the server matches against the site's own links */
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      const href = a?.getAttribute('href');
      if (href && !href.startsWith('#')) track('click', href);
    };

    const t1 = window.setInterval(tick, 1000);
    const t2 = window.setInterval(ping, 30_000);
    const t3 = window.setTimeout(look, 1500);
    document.addEventListener('visibilitychange', vis);
    addEventListener('pagehide', beat);
    addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('click', click, true);
    return () => {
      clearInterval(t1); clearInterval(t2); clearTimeout(t3); cancelAnimationFrame(q);
      document.removeEventListener('visibilitychange', vis);
      removeEventListener('pagehide', beat);
      removeEventListener('scroll', scroll);
      document.removeEventListener('click', click, true);
    };
  }, []);
  return null;
}

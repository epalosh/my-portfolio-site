'use client';

/* Counts this page view (POST /api/stats/hit) and, while the page is open and in view, sends a heartbeat every 30s so
   the visitor shows in the "Live" count. No cookies: the server recognises a visitor for one day by an anonymous code.
   The visit's city is kept in this browser only, so /stats can mark "you" on the map. */

import { useEffect } from 'react';

export const ME_KEY = 'ep-stats-me';
export const ME_EVENT = 'ep-stats-me';
export type Me = { visitor: number; city: string; cc: string; country: string };

let sent = false; /* once per page load, even when React runs effects twice in development */

export function Tracker() {
  useEffect(() => {
    if (navigator.webdriver) return;
    if (!sent) {
      sent = true;
      fetch('/api/stats/hit', { method: 'POST', keepalive: true })
        .then((r) => (r.status === 200 ? (r.json() as Promise<Me>) : null))
        .then((hit) => {
          if (!hit) return;
          const me: Me = { visitor: hit.visitor, city: hit.city, cc: hit.cc, country: hit.country };
          try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch { /* private mode */ }
          window.dispatchEvent(new CustomEvent(ME_EVENT, { detail: me }));
        })
        .catch(() => {});
    }
    const ping = () => { if (document.visibilityState === 'visible') fetch('/api/stats/ping', { method: 'POST', keepalive: true }).catch(() => {}); };
    const id = window.setInterval(ping, 30_000);
    document.addEventListener('visibilitychange', ping);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ping); };
  }, []);
  return null;
}

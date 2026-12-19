/* The hidden dark theme: double-click Home in the desktop bar. html.dark swaps every colour token (app/globals.css);
   the choice is kept in localStorage and set again before first paint by the boot script in app/layout.tsx. */

import { track } from '@/components/stats/Tracker';

const KEY = 'theme';

export function toggleTheme() {
  const html = document.documentElement;
  html.classList.add('theming');
  const dark = html.classList.toggle('dark');
  try { if (dark) localStorage.setItem(KEY, 'dark'); else localStorage.removeItem(KEY); } catch {}
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0E0E0E' : '#F7F7F7');
  window.getSelection()?.removeAllRanges();
  setTimeout(() => html.classList.remove('theming'), 600);
  track('dark', dark ? 'on' : 'off');
}

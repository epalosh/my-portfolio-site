import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Inter_Tight } from 'next/font/google';
import { site } from '@/content/site';
import { Tracker } from '@/components/stats/Tracker';
import './globals.css';

const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-inter-tight', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  alternates: { canonical: '/' },
  openGraph: { title: site.shareTitle, description: site.description, type: 'website', url: '/' },
  twitter: { card: 'summary_large_image', title: site.shareTitle, description: site.description },
};

export const viewport: Viewport = { themeColor: '#F7F7F7' };

/* Runs before first paint: the page always opens at the top (the hero's entrance), and html.motion turns on the
   reveal states unless the visitor prefers reduced motion. If the page's code has not arrived within 5s (html.ready),
   motion is dropped so the page shows, complete and still, instead of waiting. html.dark brings back the hidden dark
   theme (lib/theme.ts) if this visitor turned it on. */
const boot = `(function(){var d=document.documentElement;try{history.scrollRestoration='manual'}catch(e){}
try{if(localStorage.getItem('theme')==='dark'){d.classList.add('dark');var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#0E0E0E'}}catch(e){}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('motion');
setTimeout(function(){if(!d.classList.contains('ready'))d.classList.remove('motion')},5000)}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={interTight.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        {children}
        <Tracker />
      </body>
    </html>
  );
}

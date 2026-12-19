import type { Metadata } from 'next';
import { TopBar } from '@/components/nav/TopBar';
import { StatsView } from '@/components/stats/StatsView';
import { SiteMotion } from '@/components/motion/SiteMotion';

export const metadata: Metadata = {
  title: 'Stats · Ethan Palosh',
  description: 'Who visits this site, where from, and who is here right now. Counted without cookies, city level only.',
  /* a utility page: kept out of search results, its links still followed */
  robots: { index: false, follow: true },
  alternates: { canonical: '/stats' },
};

export default function StatsPage() {
  return (
    <main id="page">
      <TopBar current="stats" />
      <StatsView />
      <SiteMotion />
    </main>
  );
}

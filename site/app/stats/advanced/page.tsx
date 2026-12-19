import type { Metadata } from 'next';
import { TopBar } from '@/components/nav/TopBar';
import { AdvancedView } from '@/components/stats/AdvancedView';
import { SiteMotion } from '@/components/motion/SiteMotion';

export const metadata: Metadata = {
  title: 'Advanced statistics · Ethan Palosh',
  description: 'Everything else this site counts: sources, devices, times, sections and links. No cookies, counts only.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/stats/advanced' },
};

export default function AdvancedStatsPage() {
  return (
    <main id="page">
      <TopBar current="advanced" />
      <AdvancedView />
      <SiteMotion />
    </main>
  );
}

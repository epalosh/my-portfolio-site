import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Tune } from './Tune';

/* /tune: a local playground for the phone layout's vertical spacing. Development only; production answers 404. */
export const metadata: Metadata = { title: 'Phone spacing', robots: { index: false, follow: false } };

export default function TunePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Tune />;
}

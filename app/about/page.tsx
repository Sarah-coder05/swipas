import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpAbout } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'About', description: 'Swipas is a local marketplace in Abuja where every listing ends in 24 hours.', alternates: { canonical: '/about' } };

export default function Page() {
  return <GwpShell><GwpAbout /></GwpShell>;
}

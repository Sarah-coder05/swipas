import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpProhibited } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'Prohibited items', description: 'What you can’t sell on Swipas.', alternates: { canonical: '/prohibited' } };

export default function Page() {
  return <GwpShell><GwpProhibited /></GwpShell>;
}

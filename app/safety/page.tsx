import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpSafety } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'Safety centre', description: 'How to buy and sell safely on Swipas, and what we do to protect you.', alternates: { canonical: '/safety' } };

export default function Page() {
  return <GwpShell><GwpSafety /></GwpShell>;
}

import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpPress } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'Press', description: 'News, brand assets and contacts for journalists writing about Swipas.', alternates: { canonical: '/press' } };

export default function Page() {
  return <GwpShell><GwpPress /></GwpShell>;
}

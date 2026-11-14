import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpPress } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'Press · Swipas', description: 'News, brand assets and contacts for journalists writing about Swipas.' };

export default function Page() {
  return <GwpShell><GwpPress /></GwpShell>;
}

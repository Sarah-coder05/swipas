import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpPress } from '@/components/pages/Pages';
import { listPress } from '@/lib/press-server';

export const metadata: Metadata = { title: 'Press', description: 'News, brand assets and contacts for journalists writing about Swipas.', alternates: { canonical: '/press' } };

export default async function Page() {
  const news = await listPress();
  return <GwpShell><GwpPress news={news} /></GwpShell>;
}

import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpLegalPage } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Privacy policy · Swipas', description: 'What Swipas collects, why, and the choices you have.' };

export default function Page() {
  return <GwpShell><GwpLegalPage tab="privacy" /></GwpShell>;
}

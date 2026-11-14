import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpLegalPage } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Terms of use · Swipas', description: 'The rules for buying and selling on Swipas.' };

export default function Page() {
  return <GwpShell><GwpLegalPage tab="terms" /></GwpShell>;
}

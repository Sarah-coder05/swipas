import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpLegalPage } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Policies', description: 'Acceptable use, Shipping, and Returns and refunds: how to use Swipas, how items change hands, and when money is returned.', alternates: { canonical: '/policies' } };

export default function Page() {
  return <GwpShell><GwpLegalPage tab="policies" /></GwpShell>;
}

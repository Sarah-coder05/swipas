import type { Metadata } from 'next';
import { GwpShell } from '@/components/pages/parts';
import { GwpDeleteAccount } from '@/components/pages/Pages';

export const metadata: Metadata = { title: 'Delete your account', description: 'How to delete your Swipas account, and what we delete and keep.', alternates: { canonical: '/delete-account' } };

export default function Page() {
  return <GwpShell><GwpDeleteAccount /></GwpShell>;
}

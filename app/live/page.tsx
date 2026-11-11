import type { Metadata } from 'next';
import SiteClient from '@/components/SiteClient';

export const metadata: Metadata = { title: 'Swipas. Gone in 24 hours.' };

/** Post-launch variant: same page, but the closing section links to the app stores. */
export default function Live() {
  return <SiteClient wait={false} />;
}

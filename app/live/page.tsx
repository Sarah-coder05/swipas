import type { Metadata } from 'next';
import SiteClient from '@/components/SiteClient';

// Post-launch preview of the homepage; kept out of search results until the apps are out.
export const metadata: Metadata = { robots: { index: false, follow: true } };

/** Post-launch variant: same page, but the closing section links to the app stores. */
export default function Live() {
  return <SiteClient wait={false} />;
}

import type { Metadata } from 'next';
import { PressPreview } from '@/components/pages/PressPreview';

// /press/preview?id=12 shows a story (draft or published) exactly as visitors will see it.
// Only works for someone signed in to the admin in the same browser.
export const metadata: Metadata = { title: 'Story preview', robots: { index: false, follow: false } };

export default function Page() {
  return <PressPreview />;
}

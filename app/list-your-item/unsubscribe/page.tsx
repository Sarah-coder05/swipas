import type { Metadata } from 'next';
import { HatLogo } from '@/components/site/SantaHat';
import { Unsubscribe } from '@/components/pages/Unsubscribe';
import '@/components/pages/list-your-item.css';

// The link in every "List your item" email. It asks before unsubscribing, because email
// scanners open links on their own; mail apps use the one-click header instead.
export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="lyi">
      <div className="lyi-dream" aria-hidden="true" />
      <header className="lyi-nav"><a href="/" aria-label="Swipas home"><HatLogo h={30} /></a></header>
      <main className="lyi-unsub"><div className="lyi-card"><Unsubscribe token={typeof t === 'string' ? t : ''} /></div></main>
    </div>
  );
}

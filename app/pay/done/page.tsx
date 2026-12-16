import type { Metadata } from 'next';
import { HatLogo } from '@/components/site/SantaHat';

// The checkout (Payscrow or Pandascrow, or Paystack for the older setup) sends the buyer here after paying.
// The app checks the payment itself when it opens again.
export const metadata: Metadata = { title: 'Payment', robots: { index: false, follow: false } };

// Only our own apps: the phone app, or the web app at app.swipas.com.
const BACK = ['https://www.swipas.com/app-live', 'https://app.swipas.com'];

export default async function Page({ searchParams }: { searchParams: Promise<{ cancelled?: string; back?: string; for?: string }> }) {
  const q = await searchParams;
  const cancelled = q.cancelled === '1', pro = q.for === 'pro';
  const back = BACK.includes(q.back ?? '') ? q.back! : '/app-live';
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'var(--font-body, system-ui)', textAlign: 'center' }}>
      <div style={{ maxWidth: 360, display: 'grid', gap: 16, justifyItems: 'center' }}>
        <HatLogo h={32} />
        <h1 style={{ fontSize: 26, margin: 0 }}>{cancelled ? 'Payment cancelled' : 'Thanks, we’re confirming your payment'}</h1>
        <p style={{ margin: 0, color: '#505a63', lineHeight: 1.5 }}>{cancelled ? (pro ? 'Nothing was taken. You can try again from Profile › Swipas Pro.' : 'Nothing was taken. You can try again from the chat.') : pro ? 'Go back to Swipas. Your Pro badge switches on once Paystack confirms, usually within a minute.' : 'Go back to Swipas. The chat shows the money as secured once it’s confirmed, usually within a minute.'}</p>
        <a href={back} style={{ display: 'inline-block', padding: '12px 22px', borderRadius: 9999, background: '#191c1f', color: '#fff', fontWeight: 600, textDecoration: 'none' }}>Back to Swipas</a>
      </div>
    </main>
  );
}

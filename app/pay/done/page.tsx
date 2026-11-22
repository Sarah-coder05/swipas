import type { Metadata } from 'next';

// Paystack sends the buyer here after its checkout page (only used when the in-app popup
// couldn't open). The app checks the payment itself when it opens again.
export const metadata: Metadata = { title: 'Payment', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const cancelled = (await searchParams).cancelled === '1';
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'var(--font-body, system-ui)', textAlign: 'center' }}>
      <div style={{ maxWidth: 360, display: 'grid', gap: 16, justifyItems: 'center' }}>
        <img src="/assets/swipas-logo.svg" alt="Swipas" style={{ height: 32 }} />
        <h1 style={{ fontSize: 26, margin: 0 }}>{cancelled ? 'Payment cancelled' : 'Thanks, we’re confirming your payment'}</h1>
        <p style={{ margin: 0, color: '#505a63', lineHeight: 1.5 }}>{cancelled ? 'Nothing was taken. You can try again from the chat.' : 'Go back to Swipas. The chat shows the money as secured once Paystack confirms it, usually within a minute.'}</p>
        <a href="/app-live" style={{ display: 'inline-block', padding: '12px 22px', borderRadius: 9999, background: '#191c1f', color: '#fff', fontWeight: 600, textDecoration: 'none' }}>Back to Swipas</a>
      </div>
    </main>
  );
}

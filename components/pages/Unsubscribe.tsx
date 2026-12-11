'use client';
// Unsubscribe button for "List your item" emails (/list-your-item/unsubscribe?t=…).
import { useState } from 'react';

export function Unsubscribe({ token }: { token: string }) {
  const [st, setSt] = useState<'ask' | 'busy' | 'done' | 'bad'>(/^[0-9a-f-]{36}$/i.test(token) ? 'ask' : 'bad');
  async function go() {
    setSt('busy');
    const r = await fetch('/api/item-interest/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: token }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok?: boolean } | null;
    setSt(j?.ok ? 'done' : 'bad');
  }
  if (st === 'done') return <><h2>You&rsquo;re unsubscribed</h2><p>We won&rsquo;t email you about Swipas again. Changed your mind? Fill in the form again.</p><a className="lyi-btn light" href="/list-your-item">Back to the form</a></>;
  if (st === 'bad') return <><h2>This link doesn&rsquo;t work</h2><p>It may be incomplete. Email support@swipas.com and we&rsquo;ll take you off the list.</p><a className="lyi-btn light" href="/">Go to Swipas</a></>;
  return (
    <>
      <h2>Stop Swipas emails?</h2>
      <p>You&rsquo;ll stop getting launch news and updates about the items you told us you&rsquo;d sell.</p>
      <button type="button" className="lyi-btn dark" style={{ width: '100%' }} disabled={st === 'busy'} onClick={go}>{st === 'busy' ? 'Unsubscribing…' : 'Unsubscribe'}</button>
    </>
  );
}

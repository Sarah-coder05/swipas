// POST /api/item-interest/email  { test: boolean }   (super admins only, from the Item interest tab)
//   test: true  sends one sample email to the super admin who asked, so they can check it first.
//   test: false sends the launch email to everyone who agreed (consent) and hasn't unsubscribed,
//               then marks everyone still "New" as "Contacted".
import { NextResponse } from 'next/server';
import { caller, db } from '@/lib/pay';
import { iiEmail, iiSendBatch, type IIRecipient } from '@/lib/email/item-interest';

export const maxDuration = 300;
const out = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

type Lead = { id: string; email: string; first_name: string; status: string; unsubscribe_token: string; item_lead_items: { name: string; position: number }[] };

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return out({ ok: false, error: 'not_configured' }, 503);
  if (!process.env.RESEND_API_KEY) return out({ ok: false, error: 'no_email_key' }, 503);
  const me = await caller(req);
  if (!me) return out({ ok: false, error: 'unauthorized' }, 401);
  // Same rule as the database's is_super_admin(): listed in admins with role super_admin.
  const { data: admin } = await db().from('admins').select('role,name').eq('email', me.email).maybeSingle<{ role: string; name: string }>();
  if (admin?.role !== 'super_admin') return out({ ok: false, error: 'forbidden' }, 403);
  const { test } = (await req.json().catch(() => ({}))) as { test?: boolean };

  if (test) {
    const { data: one } = await db().from('item_leads').select('unsubscribe_token,item_lead_items(name,position)').limit(1).maybeSingle<Pick<Lead, 'unsubscribe_token' | 'item_lead_items'>>();
    const item = one?.item_lead_items.sort((a, b) => a.position - b.position)[0]?.name ?? 'Samsung 7kg washing machine';
    const msg = iiEmail({ email: me.email, first_name: (admin.name || 'there').split(/\s+/)[0], first_item: item, token: '00000000-0000-0000-0000-000000000000' });
    const n = await iiSendBatch([{ ...msg, subject: '[Test] ' + msg.subject }]);
    return out({ ok: n === 1, sent: n, to: me.email });
  }

  // Everyone who agreed and hasn't unsubscribed, in pages of 1,000.
  const people: Lead[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('item_leads').select('id,email,first_name,status,unsubscribe_token,item_lead_items(name,position)')
      .eq('consent', true).neq('status', 'Unsubscribed').order('created_at').range(from, from + 999);
    if (error) return out({ ok: false, error: 'server_error' }, 500);
    people.push(...((data ?? []) as Lead[]));
    if (!data || data.length < 1000) break;
  }
  // One email per address, even if someone filled the form twice (their latest first item).
  const byEmail = new Map<string, IIRecipient & { ids: string[] }>();
  for (const p of people) {
    const first = [...p.item_lead_items].sort((a, b) => a.position - b.position)[0]?.name ?? 'item';
    const was = byEmail.get(p.email);
    byEmail.set(p.email, { email: p.email, first_name: p.first_name, first_item: first, token: p.unsubscribe_token, ids: [...(was?.ids ?? []), p.id] });
  }
  const list = [...byEmail.values()];
  let sent = 0;
  const done: string[] = [];
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    const n = await iiSendBatch(chunk.map(iiEmail));
    if (n) { sent += n; done.push(...chunk.flatMap((r) => r.ids)); }
  }
  // Everyone emailed who was still New is now Contacted (contacted_at is stamped by the database).
  for (let i = 0; i < done.length; i += 500) {
    await db().from('item_leads').update({ status: 'Contacted' }).in('id', done.slice(i, i + 500)).eq('status', 'New');
  }
  return out({ ok: sent > 0 || list.length === 0, sent, of: list.length });
}

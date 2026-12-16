// POST /api/admin/pay-resolve  { paymentId, action: 'release' | 'refund' | 'retry_payout', amount? }
// (Authorization: Bearer <admin session token>). Super admins only: settles a reported problem,
// or retries a seller payout that failed.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase-config';
import { db, dbError, payConfigured, payout } from '@/lib/pay';

const reply = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!payConfigured()) return reply({ ok: false, error: 'not_configured' }, 503);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return reply({ ok: false, error: 'unauthorized' }, 401);
  const asUser = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: 'Bearer ' + token } } });
  const { data: isSuper } = await asUser.rpc('is_super_admin');
  if (isSuper !== true) return reply({ ok: false, error: 'forbidden' }, 403);

  let body: { paymentId?: unknown; action?: unknown; amount?: unknown } = {};
  try { body = await req.json(); } catch { /* checked below */ }
  const id = typeof body.paymentId === 'string' ? body.paymentId : '';
  if (!id) return reply({ ok: false, error: 'bad_request' }, 400);
  // Payscrow and Pandascrow hold that money and settle their own disputes; Swipas can't move it from here.
  const { data: m } = await db().from('payments').select('method').eq('id', id).maybeSingle();
  if (m?.method === 'pandascrow' || m?.method === 'payscrow') return reply({ ok: false, error: 'escrow_service_handles' }, 400);

  if (body.action === 'release') {
    const { data: p } = await db().from('payments').select('amount').eq('id', id).maybeSingle();
    const amount = Number.isInteger(body.amount) ? (body.amount as number) : p?.amount;
    const { error } = await db().rpc('pay_release', { p_user: null, p_payment: id, p_amount: amount, p_by: 'admin' });
    if (error) return reply({ ok: false, error: dbError(error.message) }, 400);
    await payout(id).catch(() => {});
  } else if (body.action === 'refund') {
    const { error } = await db().rpc('pay_refund', { p_user: null, p_payment: id, p_by: 'admin', p_reason: '' });
    if (error) return reply({ ok: false, error: dbError(error.message) }, 400);
  } else if (body.action === 'retry_payout') {
    await db().rpc('pay_payout_update', { p_payment: id, p_status: 'processing', p_transfer: null, p_error: null });
    await payout(id).catch(() => {});
  } else {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }
  return reply({ ok: true });
}

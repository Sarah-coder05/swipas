// POST /api/admin/pro-codes   (super admins only, from the Pro tab)
//   { action: 'auto', on }   turns "new sign-ups get a welcome code" on or off (off until launch)
//   { action: 'send_all' }   gives everyone already signed up a code and emails them all
//   { action: 'test' }       emails the super admin a sample, with a made-up code
import { NextResponse } from 'next/server';
import { caller, db } from '@/lib/pay';
import { sendProCodes } from '@/lib/pro';
import { proCodeEmail, proSendBatch } from '@/lib/email/pro';

export const maxDuration = 300;
const out = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return out({ ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return out({ ok: false, error: 'unauthorized' }, 401);
  // Same rule as the database's is_super_admin(): listed in admins with role super_admin.
  const { data: admin } = await db().from('admins').select('role,name').eq('email', me.email).maybeSingle<{ role: string; name: string }>();
  if (admin?.role !== 'super_admin') return out({ ok: false, error: 'forbidden' }, 403);
  const body = (await req.json().catch(() => ({}))) as { action?: string; on?: unknown };

  if (body.action === 'auto' && typeof body.on === 'boolean') {
    const { data, error } = await db().rpc('pro_set_welcome_auto', { p_on: body.on }).single();
    if (error) return out({ ok: false, error: 'server_error' }, 500);
    // Turning it on: anyone who signed up while it was off still waits for "Send codes to everyone".
    return out({ ok: true, settings: data });
  }
  if (body.action === 'send_all' || body.action === 'test') {
    if (!process.env.RESEND_API_KEY) return out({ ok: false, error: 'no_email_key' }, 503);
  }
  if (body.action === 'test') {
    const n = await proSendBatch([{ ...proCodeEmail({ email: me.email, name: admin.name, code: 'SW-TEST1' }, new Date(Date.now() + 30 * 864e5)), subject: '[Test] Your free month of Swipas Pro' }]);
    return out({ ok: n === 1, to: me.email });
  }
  if (body.action === 'send_all') {
    const { data: issued, error } = await db().rpc('pro_code_issue_all');
    if (error) return out({ ok: false, error: 'server_error' }, 500);
    const sent = await sendProCodes();
    return out({ ok: true, issued, sent });
  }
  return out({ ok: false, error: 'bad_request' }, 400);
}

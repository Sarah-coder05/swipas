// GET /api/pay/config   Who holds the money for new payments: { ok, provider: 'payscrow' | 'pandascrow' | 'paystack' | null }.
// The app uses it to show the right checkout and wording before the buyer starts.
import { payProvider, preflight, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export function GET(req: Request) {
  return reply(req, { ok: true, provider: process.env.SUPABASE_SECRET_KEY ? payProvider() : null });
}

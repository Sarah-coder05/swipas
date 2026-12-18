// Swipas Pro emails (supabase/pro-trial.sql): the personal welcome code, and the reminder 3 days
// before a free month turns into a paid one. Sent through Resend (RESEND_API_KEY) in batches.
import { iiSendBatch } from './item-interest';

const FROM = 'Swipas <noreply@swipas.com>';
const REPLY_TO = 'support@swipas.com';
const SITE = 'https://www.swipas.com';
const APP = 'https://app.swipas.com';
const PRICE = '₦3,000';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const first = (name: string | null) => {
  const f = (name ?? '').trim().split(/\s+/)[0] ?? '';
  return f ? f.charAt(0).toUpperCase() + f.slice(1) : 'there';
};
/** 20 January 2027, in Lagos time. */
export const proDay = (iso: string | Date) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });

type Block = { p: string } | { code: string } | { button: string; href: string } | { list: string[] };

function layout(subject: string, blocks: Block[], why: string) {
  const html = blocks.map((b) => {
    if ('code' in b) return `<p style="margin:8px 0 24px"><span style="display:inline-block;padding:14px 22px;border-radius:14px;background:#f4f4f6;border:1px dashed #c9c9d1;font-family:'Courier New',monospace;font-size:26px;font-weight:bold;letter-spacing:3px;color:#191c1f">${esc(b.code)}</span></p>`;
    if ('button' in b) return `<p style="margin:24px 0"><a href="${b.href}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#191c1f;color:#ffffff;font-weight:bold;text-decoration:none">${esc(b.button)}</a></p>`;
    if ('list' in b) return `<ul style="margin:0 0 16px;padding-left:20px">${b.list.map((x) => `<li style="margin:0 0 6px">${esc(x)}</li>`).join('')}</ul>`;
    return `<p style="margin:0 0 16px">${esc(b.p)}</p>`;
  }).join('');
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%"><tr><td style="padding:0 8px 20px"><img src="${SITE}/email/logo.png" width="120" height="28" alt="Swipas" style="display:block;border:0"></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e2e2e7;border-radius:20px;padding:40px 40px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#191c1f">${html}</td></tr>
<tr><td style="padding:16px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#5c6066">${esc(why)} Questions? Reply to this email or write to support@swipas.com.<br>Swipas Marketplace Ltd, Block 12, Police Estate, Karsana South, Karsana, Abuja.</td></tr>
</table></td></tr></table></body></html>`;
  const text = blocks.map((b) => ('code' in b ? b.code : 'button' in b ? `${b.button}: ${b.href}` : 'list' in b ? b.list.map((x) => '• ' + x).join('\n') : b.p)).join('\n\n')
    + `\n\n—\n${why} Questions? Write to support@swipas.com.\nSwipas Marketplace Ltd, Block 12, Police Estate, Karsana South, Karsana, Abuja.`;
  return { html: page, text };
}

/** "Your free month of Swipas Pro": the person's own code, good for 30 days from today. */
export function proCodeEmail(r: { email: string; name: string | null; code: string }, expires: Date) {
  const subject = 'Your free month of Swipas Pro';
  const { html, text } = layout(subject, [
    { p: `Hi ${first(r.name)},` },
    { p: 'Here’s a free month of Swipas Pro, just for you. Your code:' },
    { code: r.code },
    { p: `Use it by ${proDay(expires)}. In Swipas, go to Profile, then Swipas Pro, then Use promo code.` },
    { p: 'With Pro you get:' },
    { list: ['Keep a listing up until it sells, with no 24-hour timer', 'A Pro badge on your profile and listings', 'First to hear when buyers ask for an item', 'Priority help if a deal goes wrong'] },
    { p: `To start your free month you’ll add a card. We check it with a ₦50 charge and refund it straight away. After the free month, Pro is ${PRICE} a month on that card. We’ll email you 3 days before the first payment, and you can cancel any time before then for free.` },
    { button: 'Open Swipas', href: APP },
    { p: 'The Swipas team' },
  ], 'This code is only for your Swipas account and only works once.');
  return { from: FROM, to: [r.email], reply_to: REPLY_TO, subject, html, text };
}

/** Sent 3 days before a free month ends and the first payment is taken. */
export function proTrialReminderEmail(r: { email: string; name: string | null; period_end: string; card_label: string | null }) {
  const day = proDay(r.period_end), card = r.card_label || 'your card';
  const subject = `Your free month of Swipas Pro ends on ${day}`;
  const { html, text } = layout(subject, [
    { p: `Hi ${first(r.name)},` },
    { p: `Your free month of Swipas Pro ends on ${day}. On that day we’ll charge ${PRICE} to ${card}, and Pro carries on every month after that.` },
    { p: 'Nothing to do if you want to keep Pro. To stop before you’re charged, open Swipas and go to Profile, then Swipas Pro, then Cancel Pro. You keep Pro until your free month ends and you won’t be charged.' },
    { button: 'Manage Swipas Pro', href: APP },
    { p: 'The Swipas team' },
  ], 'You’re receiving this because you started a free month of Swipas Pro.');
  return { from: FROM, to: [r.email], reply_to: REPLY_TO, subject, html, text };
}

/** Up to 100 emails per call. Returns how many Resend accepted. */
export const proSendBatch = (msgs: ReturnType<typeof proCodeEmail>[]) => iiSendBatch(msgs as Parameters<typeof iiSendBatch>[0]);

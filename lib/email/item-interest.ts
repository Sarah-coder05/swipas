// The launch email for "List your item" sign-ups (design: Item Interest Admin → "Email at launch").
// Sent through Resend (RESEND_API_KEY) from /api/item-interest/email. Personalised with the
// person's first name and how many items they said they have, with a one-click unsubscribe link.
const FROM = 'Swipas <noreply@swipas.com>';
const REPLY_TO = 'support@swipas.com';
const SITE = 'https://www.swipas.com';
export const II_SELL_URL = 'https://app.swipas.com';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** The message as the dashboard shows it (placeholders {{first_name}} and {{items}}, e.g. "3 items"). */
export const II_SUBJECT = 'Your {{items}} can go live on Swipas today';
export const II_BODY = `Hi {{first_name}},

Swipas is live! A few weeks ago you told us you had {{items}} to sell. You can list now, and each listing takes about a minute.

Every listing runs for 24 hours, buyers nearby pay into escrow before you meet, and you get paid when they've checked the item.

List your {{items}} → ${II_SELL_URL.replace('https://', '')}

The Swipas team`;

export type IIRecipient = { email: string; first_name: string; item_count: number; token: string };
export const iiItems = (n: number) => (n === 1 ? '1 item' : `${n} items`);

export function iiEmail(r: IIRecipient) {
  const items = iiItems(r.item_count);
  const fill = (s: string) => s.replaceAll('{{first_name}}', r.first_name).replaceAll('{{items}}', items);
  const unsub = `${SITE}/list-your-item/unsubscribe?t=${r.token}`;
  const subject = fill(II_SUBJECT);
  const body = fill(II_BODY);
  const paras = body.split('\n\n').map((p) => {
    if (p.startsWith('List your ')) return `<p style="margin:24px 0"><a href="${II_SELL_URL}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#191c1f;color:#ffffff;font-weight:bold;text-decoration:none">${esc(`List your ${items}`)}</a></p>`;
    return `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, '<br>')}</p>`;
  }).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%"><tr><td style="padding:0 8px 20px"><img src="${SITE}/email/logo.png" width="120" height="28" alt="Swipas" style="display:block;border:0"></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e2e2e7;border-radius:20px;padding:40px 40px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#191c1f">${paras}</td></tr>
<tr><td style="padding:16px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#5c6066">You're receiving this because you told Swipas what you'd sell and asked us to email you. <a href="${unsub}" style="color:#5c6066">Unsubscribe</a><br>Swipas Marketplace Ltd, Block 12, Police Estate, Karsana South, Karsana, Abuja.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${body}\n\n—\nYou're receiving this because you told Swipas what you'd sell and asked us to email you.\nUnsubscribe: ${unsub}\nSwipas Marketplace Ltd, Block 12, Police Estate, Karsana South, Karsana, Abuja.`;
  return {
    from: FROM, to: [r.email], reply_to: REPLY_TO, subject, html, text,
    headers: { 'List-Unsubscribe': `<${SITE}/api/item-interest/unsubscribe?t=${r.token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

/** Sends up to 100 emails in one Resend call. Returns how many Resend accepted. */
export async function iiSendBatch(msgs: ReturnType<typeof iiEmail>[]): Promise<number> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !msgs.length) return 0;
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(msgs),
  });
  if (!res.ok) { console.error('item interest email: Resend error', res.status, (await res.text()).slice(0, 300)); return 0; }
  const j = (await res.json().catch(() => ({}))) as { data?: unknown[] };
  return Array.isArray(j.data) ? j.data.length : msgs.length;
}

// Sends the "You're in" email when someone joins the waitlist.
// Uses Resend (resend.com). Needs the RESEND_API_KEY environment variable in Vercel;
// without it, signups still work and the email is simply skipped.
import { WAITLIST_HTML } from './waitlist-html';

const FROM = 'Swipas <noreply@swipas.com>';
const REPLY_TO = 'support@swipas.com';
const SUBJECT = "You're in. We can't wait.";
const UNSUB = 'mailto:support@swipas.com?subject=' + encodeURIComponent('Unsubscribe me from the Swipas waitlist');

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** "sarah moses" → "Sarah" */
export const firstName = (name: string) => {
  const f = name.trim().split(/\s+/)[0] ?? '';
  return f.charAt(0).toUpperCase() + f.slice(1);
};

export function waitlistEmail(name: string, email: string) {
  const first = firstName(name);
  const html = WAITLIST_HTML.replaceAll('{{first_name}}', esc(first)).replaceAll('{{email}}', esc(email)).replaceAll('{{unsubscribe}}', esc(UNSUB));
  const text = [
    `You're in, ${first}. We can't wait.`,
    '',
    `Good things are coming, and you'll be among the first to see them. Picture it: great deals from people right around you, a fresh batch every day, and every one gone in 24 hours. We're putting the finishing touches on it now. The moment doors open, you'll be the first to hear. Here's what's waiting for you:`,
    '',
    '1. Swipe deals near you. Right for yes, left for no. Fair warning: it\'s hard to stop.',
    '2. Blink and it\'s gone. Every listing ends in 24 hours, so the good stuff moves fast.',
    '3. Pay only when you\'re happy. Your money is held until you\'ve checked the item in person.',
    '',
    'See how it works: https://www.swipas.com/#how',
    '',
    `You're receiving this because you joined the Swipas waitlist with ${email}. To unsubscribe, email support@swipas.com.`,
    'Swipas Marketplace Ltd, Block 12, Police Estate, Karsana South, Karsana, Abuja.',
  ].join('\n');
  return { subject: SUBJECT, html, text };
}

export async function sendWaitlistEmail(name: string, email: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('waitlist email: RESEND_API_KEY is not set, skipping confirmation email');
    return;
  }
  const { subject, html, text } = waitlistEmail(name, email);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [email],
        reply_to: REPLY_TO,
        subject,
        html,
        text,
        headers: { 'List-Unsubscribe': `<${UNSUB}>` },
      }),
    });
    if (!res.ok) console.error('waitlist email: Resend error', res.status, (await res.text()).slice(0, 300));
  } catch (err) {
    console.error('waitlist email: send failed', err);
  }
}

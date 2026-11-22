// Emails for the admin team (www.swipas.com/admin): sign-in codes and "you've been added".
// Sent from noreply@swipas.com with Resend (RESEND_API_KEY in Vercel).

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const first = (name: string) => name.trim().split(/\s+/)[0] || 'there';

function shell(rows: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f4;font-family:Inter,Arial,sans-serif;color:#191c1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td><img src="https://www.swipas.com/email/logo.png" alt="Swipas" height="28" style="display:block;height:28px;border:0"></td></tr>
${rows}
</table></td></tr></table></body></html>`;
}

export function codeEmail(name: string, code: string) {
  const html = shell(`<tr><td style="padding-top:28px;font-size:22px;font-weight:600">Hi ${esc(first(name))}, here is your sign-in code</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#505a63">Enter this code on the Swipas admin page. It works once and expires in 1 hour.</td></tr>
<tr><td style="padding-top:24px"><div style="display:inline-block;padding:14px 22px;border-radius:12px;background:#f4f4f4;font-size:32px;font-weight:700;letter-spacing:8px;font-family:Menlo,Consolas,monospace">${esc(code)}</div></td></tr>
<tr><td style="padding-top:24px;font-size:14px;line-height:1.5;color:#8d969e">If you didn't ask for this, you can ignore this email. Nobody can sign in without the code.</td></tr>`);
  const text = `Hi ${first(name)}, here is your Swipas admin sign-in code: ${code}\n\nIt works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.`;
  return { subject: `${code} is your Swipas admin code`, html, text };
}

export function appCodeEmail(code: string) {
  const html = shell(`<tr><td style="padding-top:28px;font-size:22px;font-weight:600">Your Swipas code</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#505a63">Enter this code in the Swipas app to sign in. It works once and expires in 1 hour.</td></tr>
<tr><td style="padding-top:24px"><div style="display:inline-block;padding:14px 22px;border-radius:12px;background:#f4f4f4;font-size:32px;font-weight:700;letter-spacing:8px;font-family:Menlo,Consolas,monospace">${esc(code)}</div></td></tr>
<tr><td style="padding-top:24px;font-size:14px;line-height:1.5;color:#8d969e">If you didn't ask for this, you can ignore this email. Nobody can sign in without the code.</td></tr>`);
  const text = `Your Swipas code is ${code}\n\nEnter it in the Swipas app to sign in. It works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.`;
  return { subject: `${code} is your Swipas code`, html, text };
}

export function inviteEmail(name: string, email: string, role: 'admin' | 'super_admin' | 'editor', by: string, press = false) {
  const roleText = role === 'super_admin' ? 'a Super admin' : role === 'editor' ? 'a Press editor' : press ? 'an Admin and Press editor' : 'an Admin';
  const what = role === 'super_admin'
    ? 'You can work the seller pipeline, see the waitlist, publish press stories, and add or remove people on the team.'
    : role === 'editor'
      ? 'You can write stories for the Swipas press page. A super admin reviews each one before it goes live.'
      : 'You can work the seller pipeline: contact new sellers, track their progress and add notes.' + (press ? ' You can also write stories for the Swipas press page. A super admin reviews each one before it goes live.' : '');
  const html = shell(`<tr><td style="padding-top:28px;font-size:22px;font-weight:600">You've been added to the Swipas admin team</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#505a63">Hi ${esc(first(name))}, ${esc(by)} added you as ${roleText}. ${what}</td></tr>
<tr><td style="padding-top:24px"><a href="https://www.swipas.com/admin" style="display:inline-block;padding:12px 22px;border-radius:9999px;background:#191c1f;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none">Open the admin</a></td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.5;color:#505a63">Sign in with <b style="color:#191c1f">${esc(email)}</b>. We'll email you a code each time, so there's no password to remember.</td></tr>
<tr><td style="padding-top:24px;font-size:14px;line-height:1.5;color:#8d969e">Not expecting this? Reply to let us know.</td></tr>`);
  const text = `Hi ${first(name)}, ${by} added you to the Swipas admin team as ${roleText}. ${what}\n\nOpen https://www.swipas.com/admin and sign in with ${email}. We'll email you a code each time, so there's no password to remember.\n\nNot expecting this? Reply to let us know.`;
  return { subject: "You've been added to the Swipas admin team", html, text };
}

/** To super admins: a press editor submitted a story for review. */
export function reviewEmail(name: string, by: string, title: string) {
  const html = shell(`<tr><td style="padding-top:28px;font-size:22px;font-weight:600">A press story is waiting for you</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#505a63">Hi ${esc(first(name))}, ${esc(by)} sent <b style="color:#191c1f">${esc(title)}</b> for review. It goes live on swipas.com/press only after a super admin publishes it.</td></tr>
<tr><td style="padding-top:24px"><a href="https://www.swipas.com/admin#press" style="display:inline-block;padding:12px 22px;border-radius:9999px;background:#191c1f;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none">Review the story</a></td></tr>`);
  const text = `Hi ${first(name)}, ${by} sent "${title}" for review. It goes live on swipas.com/press only after a super admin publishes it.\n\nReview it at https://www.swipas.com/admin#press`;
  return { subject: `Press story to review: ${title}`, html, text };
}

export async function sendAdminEmail(to: string, msg: { subject: string; html: string; text: string }, from?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: from ?? 'Swipas Admin <noreply@swipas.com>', to: [to], reply_to: 'support@swipas.com', ...msg }),
  });
  if (!res.ok) console.error('admin email: Resend error', res.status, (await res.text()).slice(0, 300));
  return res.ok;
}

const gzAlpha = (v) => v.replace(/[^\p{L}\s'\-]/gu, '').replace(/^[\s'\-]+/, '').replace(/\s{2,}/g, ' ').replace(/([\-'])[\-']+/g, '$1');
const gzNameOk = (v, min = 2) => (v.match(/\p{L}/gu) || []).length >= min;
const gzCap = (v) => v.trim().replace(/(^|[\s\-'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const gzInitial = (v) => { const m = v.match(/\p{L}/u); return m ? m[0].toUpperCase() : ''; };
const gzFmtPhone = (v) => {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('234') && d.length > 10) d = d.slice(3);
  const o = d[0] === '0' ? 1 : 0;
  d = d.slice(0, 10 + o);
  return [d.slice(0, 3 + o), d.slice(3 + o, 6 + o), d.slice(6 + o)].filter(Boolean).join(' ');
};
const gzPhoneState = (v) => {
  let d = (v || '').replace(/\D/g, '');
  if (d[0] === '0') d = d.slice(1);
  if (!d) return 'empty';
  if (!/^[789]/.test(d) || (d.length > 1 && !/^[789][01]/.test(d))) return 'bad';
  if (d.length < 10) return 'short';
  return /^[789][01]\d{8}$/.test(d) ? 'ok' : 'bad';
};
const GZ_PHONE_ERR = 'Enter a valid Nigerian mobile number, like 801 234 5678';
const gzEmailOk = (v) => v.length <= 254 && !/\.\./.test(v) && /^[a-z0-9](?:[a-z0-9._%+\-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(v);
const GZ_REF_CODES = ['TOLA2K', 'BISI2K', 'EMEKA2K'];
const gzRefCodeErr = (c, own) => {
  if (own && c === own) return "That's your own code. Ask a friend for theirs.";
  if (!GZ_REF_CODES.includes(c)) return "We couldn't find that code. Check it with your friend.";
  return '';
};
const gzIdNorm = (T, v) => { let s = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (T.k === 'nin') s = s.replace(/\D/g, ''); return s.slice(0, T.len); };
const GZ_ID_RX = { nin: /^\d{11}$/, dl: /^[A-Z]{3}[A-Z0-9]{9}$/, pp: /^[A-Z]\d{8}$/, vc: /^[A-Z0-9]{19}$/ };
const GZ_ID_HINT = { nin: 'Your NIN is 11 digits', dl: 'Licence numbers start with 3 letters, then 9 characters', pp: 'Passport numbers are a letter followed by 8 digits', vc: 'Your VIN is 19 characters' };
const gzIdOk = (T, s) => GZ_ID_RX[T.k].test(s);
const gzDobErr = (s) => {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return null;
  const [d, m, y] = s.split('/').map(Number), dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return "That date doesn't exist";
  const now = new Date(); let age = now.getFullYear() - y; if (now < new Date(now.getFullYear(), m - 1, d)) age--;
  if (dt > now) return "Date of birth can't be in the future";
  if (age < 18) return 'You need to be 18 or older to verify';
  if (age > 110) return 'Check the year';
  return '';
};
const gzRisky = (v) => /\d{10,}/.test(v.replace(/[\s\-]/g, '')) || /\b(transfer|account (no|number)|acct|bank details|pay (me )?first|send (the )?money|whatsapp)\b/i.test(v);
function GzErr({ msg }) {
  return <div className="gz-cap gz-row" role="alert" style={{ gap: 6, marginTop: 8, color: 'var(--danger-text)', alignItems: 'flex-start', animation: 'gzFade 160ms var(--ease-out)' }}><Ic n="warning-circle" s={14} style={{ flexShrink: 0, marginTop: 1 }} />{msg}</div>;
}
Object.assign(window, { gzAlpha, gzNameOk, gzCap, gzInitial, gzFmtPhone, gzPhoneState, GZ_PHONE_ERR, gzEmailOk, GZ_REF_CODES, gzRefCodeErr, gzIdNorm, gzIdOk, GZ_ID_HINT, gzDobErr, gzRisky, GzErr });

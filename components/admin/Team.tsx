'use client';
// The admin team. Super admins add people, change roles and remove access.
import { useState, type FormEvent } from 'react';
import { ROLES, errText, fmtDay, personRole, roleLabel, sb, type Admin, type Seller } from '@/lib/admin/data';
import { Avatar, type ShowToast } from './ui';
import { LogoSpin } from '../LogoSpin';

type Props = { me: Admin; team: Admin[]; sellers: Seller[]; reload: () => void; toast: ShowToast };

export function Team({ me, team, sellers, reload, toast }: Props) {
  const isSuper = me.role === 'super_admin';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Admin['role']>('admin');
  const [press, setPress] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const nameOf = (e: string | null) => team.find((a) => a.email === e)?.name ?? e ?? '';

  async function add(e: FormEvent) {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!name.trim()) { setErr('Enter their name.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr('Enter a valid email address.'); return; }
    if (team.some((a) => a.email === em)) { setErr('That email is already on the team.'); return; }
    setErr(''); setBusy(true);
    const { error } = await sb().from('admins').insert({ email: em, name: name.trim(), role, press: role === 'admin' && press });
    setBusy(false);
    if (error) { setErr(errText(error.message)); return; }
    const who = name.trim();
    setName(''); setEmail(''); setRole('admin'); setPress(false); reload();
    const sent = await invite(em);
    toast(sent ? `${who} added. We emailed ${em} with how to sign in.` : `${who} added, but the invite email did not send. Use Resend invite, or tell them to sign in at swipas.com/admin.`);
  }
  /** Emails them that they were added. Returns true when the email went out. */
  async function invite(em: string) {
    const { data } = await sb().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return false;
    const res = await fetch('/api/admin/invite', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ email: em }) }).catch(() => null);
    return !!res?.ok;
  }
  async function resend(a: Admin) {
    toast(`Sending an invite to ${a.email}…`);
    toast((await invite(a.email)) ? `Invite sent to ${a.email}` : `The invite did not send. Try again, or tell ${a.name} to sign in at swipas.com/admin.`);
  }
  async function changeRole(a: Admin, r: Admin['role']) {
    const { error } = await sb().from('admins').update({ role: r }).eq('email', a.email);
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(`${a.name} is now ${r === 'admin' ? 'an admin' : 'a ' + roleLabel(r).toLowerCase()}`);
  }
  async function togglePress(a: Admin, on: boolean) {
    const { error } = await sb().from('admins').update({ press: on }).eq('email', a.email);
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(on ? `${a.name} can now write press stories (a super admin approves them)` : `${a.name} no longer has Press`);
  }
  async function remove(a: Admin) {
    const { error } = await sb().from('admins').delete().eq('email', a.email);
    setConfirm(null);
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(`${a.name} no longer has access`);
  }

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Team</h1>
          <p>People who can sign in to the Swipas admin. Admins work the seller pipeline and waitlist. Super admins can do everything, including publishing press stories and managing the team. Press editors only see Press. Tick “Also writes press” to give an admin Press too. Stories from press editors and admins need a super admin’s approval.</p>
        </div>
      </header>

      {isSuper && (
        <section className="card" aria-labelledby="addH">
          <h2 id="addH">Add someone</h2>
          <form onSubmit={add} noValidate style={{ display: 'grid', gap: 12 }}>
            <div className="tools" style={{ alignItems: 'flex-end' }}>
              <div className="field grow"><label htmlFor="tn">Name</label><input className="input" id="tn" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></div>
              <div className="field grow"><label htmlFor="te">Email</label><input className="input" id="te" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} /></div>
              <div className="field"><label htmlFor="tr">Role</label>
                <select className="select" id="tr" value={role} onChange={(e) => setRole(e.target.value as Admin['role'])}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
              </div>
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? <><LogoSpin size={18} />Adding</> : 'Add to team'}</button>
            </div>
            {role === 'admin' && <label className="check"><input type="checkbox" checked={press} onChange={(e) => setPress(e.target.checked)} />Also writes press stories (a super admin approves them before they go live)</label>}
            {err && <p className="note-err" role="alert" style={{ margin: 0 }}>{err}</p>}
            <p className="caption" style={{ margin: 0 }}>They sign in at <b>www.swipas.com/admin</b> with this email. We email them right away to let them know, and send a code each time they sign in, so there is no password to share.</p>
          </form>
        </section>
      )}

      <section className="list" aria-label="Team members">
        <ul className="members" style={{ padding: '0 16px' }}>
          {team.map((a) => {
            const active = sellers.filter((s) => s.assignee === a.email && s.stage !== 'closed' && s.stage !== 'converted').length;
            const done = sellers.filter((s) => s.assignee === a.email && s.stage === 'converted').length;
            return (
              <li key={a.email} style={{ flexWrap: 'wrap' }}>
                <div className="who">
                  <Avatar name={a.name} email={a.email} team={team} />
                  <div className="t">
                    <span style={{ color: 'var(--charcoal)', fontWeight: 600 }}>{a.name}{a.email === me.email ? ' (you)' : ''} <span className={'role' + (a.role === 'super_admin' ? ' super' : '')}>{personRole(a)}</span></span>
                    <span className="caption">{a.email} · {a.role === 'editor' ? 'Press only' : `${active} active · ${done} converted`} · added {fmtDay(a.created_at)}{a.added_by ? ` by ${nameOf(a.added_by)}` : ''}</span>
                  </div>
                </div>
                {isSuper && a.email !== me.email && (
                  confirm === a.email ? (
                    <span className="actions"><span className="caption">Remove {a.name}? Their sellers become unassigned.</span>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(a)}>Remove</button>
                      <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
                    </span>
                  ) : (
                    <span className="actions">
                      <label className="vh" htmlFor={'r-' + a.email}>Role for {a.name}</label>
                      <select className="select" id={'r-' + a.email} style={{ width: 'auto' }} value={a.role} onChange={(e) => changeRole(a, e.target.value as Admin['role'])}>
                        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                      </select>
                      {a.role === 'admin' && <label className="check" style={{ fontSize: 14 }}><input type="checkbox" checked={!!a.press} onChange={(e) => togglePress(a, e.target.checked)} />Also writes press</label>}
                      <button className="btn-link" onClick={() => resend(a)}>Resend invite</button>
                      <button className="btn-link danger" onClick={() => setConfirm(a.email)}>Remove</button>
                    </span>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

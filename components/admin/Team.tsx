'use client';
// The admin team. Super admins add people, change roles and remove access.
import { useState, type FormEvent } from 'react';
import { errText, fmtDay, sb, type Admin, type Seller } from '@/lib/admin/data';
import { Avatar, type ShowToast } from './ui';

type Props = { me: Admin; team: Admin[]; sellers: Seller[]; reload: () => void; toast: ShowToast };

export function Team({ me, team, sellers, reload, toast }: Props) {
  const isSuper = me.role === 'super_admin';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Admin['role']>('admin');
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
    const { error } = await sb().from('admins').insert({ email: em, name: name.trim(), role });
    setBusy(false);
    if (error) { setErr(errText(error.message)); return; }
    setName(''); setEmail(''); setRole('admin'); reload();
    toast(`${name.trim()} added. They can sign in at swipas.com/admin with ${em}`);
  }
  async function changeRole(a: Admin, r: Admin['role']) {
    const { error } = await sb().from('admins').update({ role: r }).eq('email', a.email);
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(`${a.name} is now ${r === 'super_admin' ? 'a super admin' : 'an admin'}`);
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
          <p>People who can sign in to the Swipas admin. Admins work the seller pipeline. Super admins can also add and remove people.</p>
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
                <select className="select" id="tr" value={role} onChange={(e) => setRole(e.target.value as Admin['role'])}><option value="admin">Admin</option><option value="super_admin">Super admin</option></select>
              </div>
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add to team'}</button>
            </div>
            {err && <p className="note-err" role="alert" style={{ margin: 0 }}>{err}</p>}
            <p className="caption" style={{ margin: 0 }}>They sign in at <b>www.swipas.com/admin</b> with this email. We send them a code each time, so there is no password to share.</p>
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
                    <span style={{ color: 'var(--charcoal)', fontWeight: 600 }}>{a.name}{a.email === me.email ? ' (you)' : ''} {a.role === 'super_admin' ? <span className="role super">Super admin</span> : <span className="role">Admin</span>}</span>
                    <span className="caption">{a.email} · {active} active · {done} converted · added {fmtDay(a.created_at)}{a.added_by ? ` by ${nameOf(a.added_by)}` : ''}</span>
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
                        <option value="admin">Admin</option><option value="super_admin">Super admin</option>
                      </select>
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

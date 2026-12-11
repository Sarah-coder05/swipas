function AcctShell({ app, title, sub, children }) {
  return (
    <div className="gz-full">
      <Header title={title} sub={sub} left={<button className="gz-iconbtn" onClick={() => app.setAcct(null)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body"><div style={{ padding: '4px 16px 40px' }}>{children}</div></div>
    </div>
  );
}
const acctCard = { background: 'var(--surface-soft)', borderRadius: 20, padding: 16 };

function VerificationView({ app }) {
  const { acctState: st, setAcctState, toast } = app;
  const [step, setStep] = useState(null);
  const steps = [
    { k: 'phone', icon: 'phone', t: 'Phone number', d: '+234 801 *** 5678', s: 'done' },
    { k: 'id', icon: 'identification-card', t: 'Government ID', d: 'Required to sell phones, laptops and other high-value items', s: st.id },
    { k: 'selfie', icon: 'user-focus', t: 'Selfie check', d: 'Confirms the ID belongs to you', s: st.selfie },
  ];
  const badge = (s) => s === 'done' ? <span className="gz-badge ok"><Ic n="check" s={12} />Verified</span> : s === 'review' ? <span className="gz-badge warn">In review</span> : <span className="gz-badge">Not started</span>;
  if (step === 'id') return <IdFlow app={app} onExit={() => setStep(null)} onSubmitted={() => { setAcctState((x) => ({ ...x, id: 'review' })); }} next={st.selfie === 'todo' ? () => setStep('selfie') : null} />;
  if (step === 'selfie') return <SelfieFlow app={app} onExit={() => setStep(null)} onSubmitted={() => { setAcctState((x) => { const n = { ...x, selfie: 'review' }; if (n.id === 'review') { setTimeout(() => { setAcctState((y) => y.id === 'review' && y.selfie === 'review' ? { ...y, id: 'done', selfie: 'done' } : y); toast({ msg: "You're now a verified seller", icon: 'seal-check' }); }, 8000); } return n; }); }} />;
  const allDone = steps.every((x) => x.s === 'done');
  return (
    <AcctShell app={app} title="Verification">
      <div style={{ ...acctCard, display: 'flex', gap: 14, alignItems: 'center', marginBottom: 20 }}>
        <Ic n="seal-check" fill s={40} style={{ color: 'var(--blue-link)' }} />
        <div><div style={{ fontWeight: 600 }}>{allDone ? 'Verified seller' : 'Verified buyer'}</div><div className="gz-cap gz-mute">{allDone ? 'You can sell in every category.' : 'Verify your ID to become a verified seller and list high-value items.'}</div></div>
      </div>
      <div className="gz-list" style={{ padding: 0 }}>
        {steps.map((x) => (
          <button key={x.k} className="gz-li" style={{ alignItems: 'flex-start', width: '100%', textAlign: 'left', cursor: x.k !== 'phone' && x.s === 'todo' ? 'pointer' : 'default' }} onClick={() => { if (x.k !== 'phone' && x.s === 'todo') setStep(x.k); }}>
            <Ic n={x.icon} s={22} style={{ marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{x.t}</div><div className="gz-cap gz-mute">{x.d}</div></div>
            <span className="gz-row" style={{ gap: 6 }}>{badge(x.s)}{x.k !== 'phone' && x.s === 'todo' && <Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} />}</span>
          </button>
        ))}
      </div>
      {(st.id === 'todo' || st.selfie === 'todo') && <button className="gz-btn primary block" style={{ marginTop: 24 }} onClick={() => setStep(st.id === 'todo' ? 'id' : 'selfie')}>{st.id === 'todo' ? 'Verify my ID' : 'Take selfie check'}</button>}
      {st.id === 'review' && <button className="gz-btn outline block" style={{ marginTop: 24 }} onClick={() => { setAcctState({ ...st, id: 'done', selfie: 'done' }); toast({ msg: "You're now a verified seller", icon: 'seal-check' }); }}>Simulate approval</button>}
    </AcctShell>
  );
}

function SafetyView({ app }) {
  const { toast } = app;
  const [share, setShare] = useState(true);
  const [rep, setRep] = useState(null);
  const [reason, setReason] = useState(null);
  const [contact, setContact] = useState({ name: 'Amaka A.', phone: '803 555 0192', rel: 'Sister' });
  const [edit, setEdit] = useState(null);
  if (edit) {
    const ok = gzNameOk(edit.name) && gzPhoneState(edit.phone) === 'ok';
    return (
      <AcctShell app={app} title="Trusted contact" sub="They see when and where you meet">
        <div className="gz-label" style={{ marginBottom: 8 }}></div>
        <div className="gz-field"><span className="gz-label">Name</span><input className="gz-input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: gzAlpha(e.target.value).slice(0, 40) })} placeholder="Full name" /></div>
        <div className="gz-field"><span className="gz-label">Phone number</span>
          <div className="gz-row" style={{ gap: 8 }}>
            <div className="gz-input" style={{ width: 84, display: 'flex', alignItems: 'center', flexShrink: 0 }}>+234</div>
            <input className="gz-input" inputMode="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: gzFmtPhone(e.target.value) })} placeholder="801 234 5678" />
          </div>{gzPhoneState(edit.phone) === 'bad' && <GzErr msg={GZ_PHONE_ERR} />}</div>
        <div className="gz-field"><span className="gz-label">Relationship</span>
          <div className="gz-row" style={{ flexWrap: 'wrap', gap: 8 }}>{['Parent', 'Sister', 'Brother', 'Partner', 'Friend', 'Roommate'].map((r) => <button key={r} className={'gz-chip' + (edit.rel === r ? ' on' : '')} onClick={() => setEdit({ ...edit, rel: r })}>{r}</button>)}</div></div>
        <div className="gz-row gz-cap gz-mute" style={{ alignItems: 'flex-start', margin: '4px 0 20px' }}><Ic n="chat-text" s={16} style={{ flexShrink: 0 }} />We'll text {edit.name.split(' ')[0] || 'them'} to let them know you've added them. They don't need the Swipas app.</div>
        <button className="gz-btn primary block" disabled={!ok} onClick={() => { setContact({ ...edit, name: edit.name.trim() }); setShare(true); setEdit(null); toast({ msg: `${edit.name.trim().split(' ')[0]} will get your meetup details`, icon: 'user-check' }); }}>Save contact</button>
        {contact && <button className="gz-btn block" style={{ marginTop: 6, height: 48, fontSize: 15, color: 'var(--danger)' }} onClick={() => { setContact(null); setShare(false); setEdit(null); toast({ msg: 'Trusted contact removed', icon: 'user-minus' }); }}>Remove contact</button>}
      </AcctShell>
    );
  }
  if (rep) return (
    <AcctShell app={app} title="Report a problem">
      <div className="gz-sm gz-mute" style={{ marginBottom: 16 }}>Tell us what happened. If you're in danger, call 112 first.</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
        {['Asked to pay before meeting', 'Item was not as described', 'Seller or buyer did not show up', 'Felt unsafe at a meetup', 'Prohibited or stolen item', 'Something else'].map((x) => <button key={x} className={'gz-opt' + (reason === x ? ' on' : '')} onClick={() => setReason(x)}><span className="gz-radio"></span><span style={{ fontSize: 15 }}>{x}</span></button>)}
      </div>
      <button className="gz-btn primary block" disabled={!reason} onClick={() => { setRep(null); setReason(null); toast({ msg: 'Report sent. Our trust team will follow up.', icon: 'shield-check' }); }}>Send report</button>
    </AcctShell>
  );
  return (
    <AcctShell app={app} title="Safety centre">
      <div className="gz-label" style={{ marginBottom: 8 }}>Before every meetup</div>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
        {[['map-pin', 'Meet in a busy public place, ideally in daylight'], ['magnifying-glass', 'Inspect the item before you pay'], ['money', 'Never pay in advance or send a deposit'], ['chat-circle', 'Keep conversations in Swipas']].map(([i, t]) => <div key={t} className="gz-row gz-sm" style={{ alignItems: 'flex-start' }}><Ic n={i} s={18} style={{ flexShrink: 0, marginTop: 1 }} />{t}</div>)}
      </div>
      <div className="gz-label" style={{ marginBottom: 8 }}>Suggested meetup spots near you</div>
      <div className="gz-list" style={{ padding: 0, marginBottom: 12 }}>
        {GZ_SPOTS.map((s) => <div key={s} className="gz-li"><Ic n="shield-check" s={20} /><span style={{ flex: 1, fontSize: 15 }}>{s}</span></div>)}
      </div>
      <div style={{ ...acctCard, marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="gz-between" style={{ alignItems: 'center' }}>
          <div><div style={{ fontWeight: 600, fontSize: 15 }}>Share meetups with a contact</div><div className="gz-cap gz-mute">{contact ? (share ? `Sends the time and place to ${contact.name}` : 'Off') : 'Add someone you trust first'}</div></div>
          <button className={'gz-toggle' + (share && contact ? ' on' : '')} onClick={() => contact ? setShare(!share) : setEdit({ name: '', phone: '', rel: 'Friend' })} aria-label="Share meetups"></button>
        </div>
        <button className="gz-row" style={{ gap: 12, textAlign: 'left', paddingTop: 14, borderTop: '1px solid var(--hairline-light)' }} onClick={() => setEdit(contact ? { ...contact } : { name: '', phone: '', rel: 'Friend' })}>
          {contact ? <Avatar name={contact.name} size={40} /> : <span className="gz-iconbtn" style={{ width: 40, height: 40, background: 'var(--white)' }}><Ic n="user-plus" s={18} /></span>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{contact ? contact.name : 'Add trusted contact'}</div>
            {contact && <div className="gz-cap gz-mute">{contact.rel} · +234 {contact.phone}</div>}
          </div>
          <span className="gz-sm" style={{ fontWeight: 600 }}>{contact ? 'Change' : 'Add'}</span>
        </button>
      </div>
      <button className="gz-btn outline block" onClick={() => setRep(true)}><Ic n="flag" s={18} />Report a problem</button>
    </AcctShell>
  );
}

function NotificationsView({ app }) {
  const [n, setN] = useState({ offers: true, msgs: true, expiry: true, drops: true, meet: true, news: false });
  const [quiet, setQuiet] = useState('10 pm');
  const rows = [['offers', 'New offers', 'When someone makes or answers an offer'], ['msgs', 'Messages', 'New chat messages'], ['expiry', 'Ending soon', 'Saved items with 2 hours left'], ['drops', 'Price drops', 'When a saved item gets cheaper'], ['meet', 'Meetup reminders', '30 minutes before a meetup'], ['news', 'Swipas news', 'New areas and features']];
  return (
    <AcctShell app={app} title="Notifications">
      <div className="gz-list" style={{ padding: 0 }}>
        {rows.map(([k, t, d]) => (
          <div key={k} className="gz-li">
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{t}</div><div className="gz-cap gz-mute">{d}</div></div>
            <button className={'gz-toggle' + (n[k] ? ' on' : '')} onClick={() => setN({ ...n, [k]: !n[k] })} aria-label={t}></button>
          </div>
        ))}
      </div>
      <div className="gz-label" style={{ margin: '24px 0 8px' }}>Quiet hours start</div>
      <div className="gz-seg">{['Off', '9 pm', '10 pm', '11 pm'].map((x) => <button key={x} className={quiet === x ? 'on' : ''} onClick={() => setQuiet(x)}>{x}</button>)}</div>
      <div className="gz-cap gz-mute" style={{ marginTop: 8 }}>{quiet === 'Off' ? 'Notifications arrive at any time.' : `Only offers on your listings come through between ${quiet} and 7 am.`}</div>
    </AcctShell>
  );
}

function BlockedView({ app }) {
  const { acctState: st, setAcctState, toast } = app;
  return (
    <AcctShell app={app} title="Blocked users">
      <div className="gz-sm gz-mute" style={{ marginBottom: 8 }}>Blocked people can't see your listings, message you or make offers.</div>
      {!st.blocked.length && <div className="gz-sm gz-mute" style={{ textAlign: 'center', padding: '48px 0' }}>You haven't blocked anyone.</div>}
      <div className="gz-list" style={{ padding: 0 }}>
        {st.blocked.map((b) => (
          <div key={b.name} className="gz-li">
            <Avatar name={b.name} size={44} />
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{b.name}</div><div className="gz-cap gz-mute">Blocked {b.when}</div></div>
            <button className="gz-btn ghost" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={() => { setAcctState({ ...st, blocked: st.blocked.filter((x) => x.name !== b.name) }); toast({ msg: `${b.name} unblocked`, icon: 'user-check' }); }}>Unblock</button>
          </div>
        ))}
      </div>
    </AcctShell>
  );
}

function HelpView({ app }) {
  const { toast } = app;
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const faqs = [
    ['Why do listings disappear after 24 hours?', 'Every listing is live for exactly 24 hours so buyers only see items that are available now. You can relist after it expires.'],
    ['How do I pay for an item?', 'You pay the seller in person at the meetup, after inspecting the item. Swipas doesn\'t handle payments.'],
    ['What happens when I reserve an item?', 'The seller holds the item for you while you agree a meetup. Other buyers see it as reserved.'],
    ['Can I edit a listing while it\'s live?', 'You can change the price and meetup times. Bigger changes need a relist so buyers aren\'t misled.'],
    ['What can\'t I sell on Swipas?', 'Weapons, drugs, alcohol, animals, counterfeit goods, services and digital products are not allowed.'],
  ];
  const list = faqs.filter(([t, d]) => (t + d).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <AcctShell app={app} title="Help">
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <Ic n="magnifying-glass" s={18} style={{ position: 'absolute', left: 16, top: 19, color: 'var(--stone)' }} />
        <input className="gz-input" style={{ paddingLeft: 44, height: 52 }} placeholder="Search help" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="gz-list" style={{ padding: 0 }}>
        {list.map(([t, d], i) => (
          <button key={t} className="gz-li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }} onClick={() => setOpen(open === t ? null : t)}>
            <div className="gz-between" style={{ alignItems: 'center' }}><span style={{ fontWeight: 600, fontSize: 15 }}>{t}</span><Ic n={open === t ? 'minus' : 'plus'} s={18} /></div>
            {open === t && <div className="gz-sm gz-mute" style={{ animation: 'gzFade 200ms var(--ease-out)' }}>{d}</div>}
          </button>
        ))}
        {!list.length && <div className="gz-sm gz-mute" style={{ textAlign: 'center', padding: '32px 0' }}>No answers match "{q}".</div>}
      </div>
      <div style={{ ...acctCard, marginTop: 24, textAlign: 'center' }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>Still need help?</div>
        <div className="gz-cap gz-mute" style={{ marginBottom: 12 }}>Our support team replies within a few hours.</div>
        <button className="gz-btn primary" onClick={() => toast({ msg: 'Message sent to support', icon: 'chat-circle' })}>Contact support</button>
      </div>
    </AcctShell>
  );
}

function AccountView({ app, which }) {
  const V = { verify: VerificationView, safety: SafetyView, notif: NotificationsView, blocked: BlockedView, help: HelpView, wallet: WalletView, referral: window.ReferralView, pro: window.ProView }[which];
  return V ? <V app={app} /> : null;
}
Object.assign(window, { AccountView });

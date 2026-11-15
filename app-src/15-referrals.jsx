const GZ_REF_REWARD = 1000;
const GZ_REF_STEPS = ['Invited', 'Joined', 'First deal', 'Reward paid'];
const GZ_REFS0 = [
  { id: 'r1', name: 'Halima Bello', stage: 2, when: 'First deal today', dates: ['18 Oct', '19 Oct', 'Today'] },
  { id: 'r2', name: 'Emeka Nwosu', stage: 1, when: 'Joined 2 days ago', dates: ['28 Oct', '31 Oct'] },
  { id: 'r3', name: 'Funke Adebayo', stage: 0, when: 'Invited 5 days ago', dates: ['28 Oct'] },
  { id: 'r4', name: 'Chidi Okafor', stage: 3, when: 'Paid 12 Oct', dates: ['2 Oct', '3 Oct', '11 Oct', '12 Oct'] },
  { id: 'r5', name: 'Bisi Ojo', stage: 1, when: 'Joined 6 days ago', dates: ['24 Oct', '27 Oct'] },
];
const GZ_REF_LABEL = ['Invited', 'Joined', 'First deal', 'Earned'];
const GZ_REF_TONES = ['var(--teal)', 'var(--cobalt-500)', 'var(--orange)', 'var(--pink)', 'var(--green)'];
const refShort = (n) => n.split(' ')[0] + (n.split(' ')[1] ? ' ' + n.split(' ')[1][0] + '.' : '');

function RefTracker({ r }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: '4px 0 2px 4px' }}>
      {GZ_REF_STEPS.map((s, i) => {
        const done = i <= r.stage, last = i === GZ_REF_STEPS.length - 1;
        return (
          <div key={s} style={{ display: 'flex', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--ink)' : 'var(--white)', border: done ? 'none' : '1.5px solid var(--hairline-light)', color: 'var(--white)' }}>{done && <Ic n="check" s={11} />}</span>
              {!last && <span style={{ width: 2, flex: 1, minHeight: 18, background: i < r.stage ? 'var(--ink)' : 'var(--hairline-light)' }}></span>}
            </div>
            <div className="gz-between" style={{ flex: 1, paddingBottom: last ? 0 : 14, gap: 8 }}>
              <span className="gz-sm" style={{ fontWeight: done ? 600 : 400, color: done ? 'var(--ink)' : 'var(--stone)' }}>{s}</span>
              <span className="gz-cap gz-mute">{r.dates[i] || (i === r.stage + 1 ? { 1: 'Waiting to sign up', 2: 'Waiting for first deal', 3: 'Ready to claim' }[i] : '')}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RefHero({ refs }) {
  const pills = [
    { l: '6%', t: 58, r: -5, big: true }, { l: '55%', t: 74, r: 4 },
    { l: '0%', t: 146, r: 0 }, { l: '35%', t: 146, r: -2 }, { l: '68%', t: 146, r: 2 },
  ];
  const bubbles = [{ l: '1%', t: 4, n: 'Ngozi Eze', z: 48 }, { l: '27%', t: 0, n: 'Tunde Bakare', z: 44 }, { l: '68%', t: 10, n: 'Aisha Musa', z: 48 }, { l: '84%', t: 72, n: 'Kemi Lawal', z: 44 }];
  return (
    <div className="gz-ref-hero" aria-hidden="true">
      {refs.slice(0, 2).map((r, i) => {
        const p = pills[i], tone = GZ_REF_TONES[i];
        return (
          <div key={r.id} className="gz-ref-pill" style={{ left: p.l, top: p.t, '--r': p.r + 'deg', '--d': i * 70 + 'ms', '--fd': (i * 0.4) + 's', background: `color-mix(in oklch, ${tone} 16%, white)`, color: tone, height: p.big ? 60 : 46, padding: p.big ? '0 22px 0 8px' : '0 16px 0 6px', fontSize: p.big ? 22 : 16, border: `2px solid color-mix(in oklch, ${tone} 22%, white)` }}>
            <span className="gz-ref-ava" style={{ '--pd': i * 0.45 + 's' }}><Avatar name={r.name} size={p.big ? 44 : 32} /></span>{GZ_REF_LABEL[r.stage]}
          </div>
        );
      })}
      {bubbles.map((c, i) => <span key={i} className="gz-ref-bubble" style={{ left: c.l, top: c.t, '--d': 300 + i * 80 + 'ms', '--fd': (1 + i * 0.5) + 's' }}><span className="gz-ref-ava" style={{ '--pd': (5 + i) * 0.45 + 's' }}><Avatar name={c.n} size={c.z} /></span></span>)}
    </div>
  );
}

function ReferralView({ app }) {
  const { acctState: st, setAcctState, toast, walletTx, setAcct, platform } = app;
  const refs = st.refs || GZ_REFS0;
  const setRefs = (fn) => setAcctState((s) => ({ ...s, refs: fn(s.refs || GZ_REFS0) }));
  const [view, setView] = useState('home'), [open, setOpen] = useState(null), [invite, setInvite] = useState(null), [nudged, setNudged] = useState([]);
  const [share, setShare] = useState(false), [bind, setBind] = useState(false), [bindCode, setBindCode] = useState(''), [bindErr, setBindErr] = useState('');
  const me = (GZ_ME.name || 'Swipa').split(' ')[0];
  const code = st.code || (me.replace(/[^A-Za-z]/g, '').slice(0, 6) || 'SWIPA').toUpperCase() + '2K';
  const rw = gzNaira(GZ_REF_REWARD);
  const earned = refs.filter((r) => r.stage === 3).length * GZ_REF_REWARD;
  const ready = refs.filter((r) => r.stage === 2);
  const pending = refs.filter((r) => r.stage < 2).length * GZ_REF_REWARD;
  const claim = (list) => {
    if (!list.length) return;
    list.forEach((r) => walletTx('topup', GZ_REF_REWARD, 'Referral reward', { method: 'Referral reward · ' + refShort(r.name) }));
    const ids = list.map((r) => r.id);
    setRefs((rs) => rs.map((r) => ids.includes(r.id) ? { ...r, stage: 3, when: 'Paid today', dates: [...r.dates, 'Today'] } : r));
    toast({ msg: `${gzNaira(GZ_REF_REWARD * list.length)} added to your wallet`, icon: 'gift' });
  };
  const advance = (r) => setRefs((rs) => rs.map((x) => x.id === r.id ? { ...x, stage: x.stage + 1, when: x.stage === 0 ? 'Joined today' : 'First deal today', dates: [...x.dates, 'Today'] } : x));
  const backBtn = (fn) => <button className="gz-iconbtn" onClick={fn} aria-label="Back"><Ic n={platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>;

  if (invite) {
    const ok = gzNameOk(invite.name) && gzPhoneState(invite.phone) === 'ok';
    return (
      <div className="gz-full">
        <Header title="Invite by phone" sub={`You both get ${rw}`} left={backBtn(() => setInvite(null))} />
        <div className="gz-body"><div style={{ padding: '4px 16px 40px' }}>
          <div className="gz-field"><span className="gz-label">Name</span><input className="gz-input" autoFocus value={invite.name} onChange={(e) => setInvite({ ...invite, name: gzAlpha(e.target.value).slice(0, 40) })} placeholder="Friend's name" /></div>
          <div className="gz-field"><span className="gz-label">Phone number</span>
            <div className="gz-row" style={{ gap: 8 }}>
              <div className="gz-input" style={{ width: 84, display: 'flex', alignItems: 'center', flexShrink: 0 }}>+234</div>
              <input className="gz-input" inputMode="tel" value={invite.phone} onChange={(e) => setInvite({ ...invite, phone: gzFmtPhone(e.target.value) })} placeholder="801 234 5678" />
            {gzPhoneState(invite.phone) === 'bad' && <GzErr msg={GZ_PHONE_ERR} />}</div></div>
          <div className="gz-row gz-cap gz-mute" style={{ alignItems: 'flex-start', margin: '4px 0 20px' }}><Ic n="chat-text" s={16} style={{ flexShrink: 0 }} />We'll text {invite.name.trim().split(' ')[0] || 'them'} your invite link with code {code}.</div>
          <button className="gz-btn primary block" disabled={!ok} onClick={() => { const n = invite.name.trim(); setRefs((rs) => [{ id: 'r' + Date.now(), name: n, stage: 0, when: 'Invited today', dates: ['Today'] }, ...rs]); setInvite(null); toast({ msg: `Invite sent to ${n.split(' ')[0]}`, icon: 'paper-plane-tilt' }); }}>Send invite</button>
        </div></div>
      </div>
    );
  }

  if (view === 'history') return (
    <div className="gz-full">
      <Header title="Rewards history" sub={`${refs.length} friends invited`} left={backBtn(() => setView('home'))} />
      <div className="gz-body"><div style={{ padding: '4px 16px 40px' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[[gzNaira(earned), 'Earned'], [gzNaira(ready.length * GZ_REF_REWARD), 'Ready'], [gzNaira(pending), 'Pending']].map(([v, l]) => <div key={l} style={{ flex: 1, minWidth: 0, background: 'var(--surface-soft)', borderRadius: 16, padding: 12 }}><div className="gz-display" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>{v}</div><div className="gz-cap gz-mute">{l}</div></div>)}
        </div>
        {ready.length > 0 && <button className="gz-btn primary block" style={{ marginBottom: 16 }} onClick={() => claim(ready)}><Ic n="gift" s={18} />Claim {gzNaira(ready.length * GZ_REF_REWARD)} to wallet</button>}
        <div className="gz-list" style={{ padding: 0 }}>
          {refs.map((r) => {
            const fn = r.name.split(' ')[0];
            const badge = r.stage === 3 ? <span className="gz-badge ok"><Ic n="check" s={12} />+{rw}</span> : r.stage === 2 ? <span className="gz-badge ok">Ready</span> : <span className="gz-badge">{r.stage === 0 ? 'Invited' : 'Joined'}</span>;
            return (
              <div key={r.id} className="gz-li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                <button className="gz-row" style={{ gap: 12, textAlign: 'left', width: '100%' }} onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
                  <Avatar name={r.name} size={44} />
                  <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{refShort(r.name)}</div><div className="gz-cap gz-mute">{r.when}</div></div>
                  {badge}<Ic n={open === r.id ? 'caret-up' : 'caret-down'} s={16} style={{ color: 'var(--stone)' }} />
                </button>
                {open === r.id && (
                  <div style={{ animation: 'gzFade 200ms var(--ease-out)', display: 'flex', flexDirection: 'column', gap: 14, paddingLeft: 56 }}>
                    <RefTracker r={r} />
                    {r.stage === 2 && <button className="gz-btn primary" style={{ height: 44, fontSize: 15 }} onClick={() => claim([r])}>Claim {rw}</button>}
                    {r.stage < 2 && (
                      <div className="gz-row" style={{ gap: 8 }}>
                        <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 14 }} disabled={nudged.includes(r.id)} onClick={() => { setNudged((n) => [...n, r.id]); toast({ msg: `Reminder sent to ${fn}`, icon: 'bell-ringing' }); }}>{nudged.includes(r.id) ? 'Reminder sent' : r.stage === 0 ? 'Remind to join' : 'Nudge'}</button>
                        <button className="gz-btn ghost" style={{ flex: 1, height: 44, fontSize: 14 }} onClick={() => advance(r)}>{r.stage === 0 ? 'Simulate sign-up' : 'Simulate first deal'}</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div></div>
    </div>
  );

  const bindOk = bindCode.trim().length >= 4;
  return (
    <div className="gz-full">
      <div className="gz-ref-head">
        {backBtn(() => setAcct(null))}
        <h1 className="gz-title" style={{ flex: 1, textAlign: 'center' }}>Referral centre</h1>
        <button className="gz-iconbtn" onClick={() => setAcct('help')} aria-label="Help"><Ic n="headset" /></button>
      </div>
      <div className="gz-body"><div style={{ padding: '0 16px 24px' }}>
        <div className="gz-ref-card">
          <div className="gz-ref-code">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="gz-sm" style={{ color: 'var(--on-cobalt)', opacity: .85 }}>Your referral code</div>
              <div className="gz-display" style={{ fontSize: 32, letterSpacing: '0.5px', marginTop: 2 }}>{code}</div>
            </div>
            <button className="gz-iconbtn" style={{ background: 'rgba(255,255,255,.16)', color: 'var(--on-cobalt)' }} onClick={() => toast({ msg: 'Code copied', icon: 'copy' })} aria-label="Copy code"><Ic n="copy" /></button>
          </div>
          <button className="gz-between" style={{ width: '100%', padding: '16px 4px 4px', textAlign: 'left' }} onClick={() => setView('history')}>
            <span className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 15 }}>Rewards history<Ic n="caret-right" s={16} /></span>
            {ready.length > 0 ? <span className="gz-badge ok">{gzNaira(ready.length * GZ_REF_REWARD)} to claim</span> : <span className="gz-sm gz-mute">{gzNaira(earned)} earned</span>}
          </button>
        </div>
        <div className="gz-ref-card">
          {st.boundTo ? (
            <div className="gz-row" style={{ gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 16 }}>Invited by {st.boundTo}</div><div className="gz-sm gz-mute">Your {rw} welcome credit was added to your wallet.</div></div>
              <span className="gz-badge ok"><Ic n="check" s={12} />Bound</span>
            </div>
          ) : (
            <>
              <div className="gz-row" style={{ gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 16 }}>Invited by a friend?</div><div className="gz-sm gz-mute">Enter their code to get {rw} in your wallet.</div></div>
                {!bind && <button className="gz-btn" style={{ height: 44, padding: '0 22px', fontSize: 15, flexShrink: 0, background: 'var(--white)' }} onClick={() => setBind(true)}>Bind</button>}
              </div>
              {bind && (
                <div className="gz-row" style={{ gap: 8, marginTop: 14, animation: 'gzFade 200ms var(--ease-out)' }}>
                  <input className="gz-input" autoFocus autoCapitalize="characters" placeholder="Friend's code" aria-label="Friend's code" value={bindCode} onChange={(e) => { setBindCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)); setBindErr(''); }} style={{ letterSpacing: '1px', background: 'var(--white)' }} />
                  <button className="gz-btn primary" style={{ flexShrink: 0, height: 52, padding: '0 22px' }} disabled={!bindOk} onClick={() => { const er = gzRefCodeErr(bindCode, code); if (er) return setBindErr(er); walletTx('topup', GZ_REF_REWARD, 'Referral reward', { method: 'Welcome credit · ' + bindCode }); setAcctState((s) => ({ ...s, boundTo: bindCode })); setBind(false); toast({ msg: `${rw} added to your wallet`, icon: 'gift' }); }}>Bind</button>
                </div>
              )}
              {bind && bindErr && <GzErr msg={bindErr} />}
            </>
          )}
        </div>
        <h2 className="gz-display" style={{ fontSize: 24, margin: '28px 0 12px' }}>Referral promotions</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { t: 'First deal bonus', d: 'Earn when a friend completes their first deal through escrow.', cap: 'Per invite', v: rw, tone: 'var(--cobalt-500)', i: 'handshake' },
            { t: 'Seller streak', d: 'Get a bonus when 5 friends you invite each post a listing.', cap: 'Bonus', v: gzNaira(5000), tone: 'var(--teal)', i: 'storefront' },
          ].map((p) => (
            <div key={p.t} className="gz-ref-promo" style={{ background: `color-mix(in oklch, ${p.tone} 10%, white)` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gz-display" style={{ fontSize: 20, marginBottom: 4 }}>{p.t}</div>
                <div className="gz-sm gz-mute">{p.d}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <span className="gz-ref-chip" style={{ background: p.tone }}>{p.cap}</span>
                <div className="gz-display" style={{ fontSize: 26, marginTop: 6, color: p.tone }}>{p.v}</div>
              </div>
            </div>
          ))}
        </div>
      </div></div>
      <div className="gz-ref-foot"><button className="gz-btn primary block" onClick={() => setShare(true)}><Ic n="user-plus" s={20} />Invite now</button></div>
      {share && (
        <Sheet title="Invite friends" onClose={() => setShare(false)}>
          <div className="gz-sm gz-mute" style={{ marginBottom: 16 }}>Your friend gets {rw} when they join with code {code}. You get {rw} after their first deal.</div>
          <div className="gz-list" style={{ padding: 0 }}>
            {[['whatsapp-logo', 'Share on WhatsApp', () => toast({ msg: 'Opening WhatsApp…', icon: 'whatsapp-logo' })], ['link', 'Copy invite link', () => toast({ msg: 'Invite link copied', icon: 'copy' })], ['user-plus', 'Invite by phone number', () => setInvite({ name: '', phone: '' })]].map(([i, l, fn]) => (
              <button key={l} className="gz-li" onClick={() => { setShare(false); fn(); }}><Ic n={i} s={22} /><span style={{ flex: 1, fontSize: 15 }}>{l}</span><Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} /></button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
Object.assign(window, { ReferralView });

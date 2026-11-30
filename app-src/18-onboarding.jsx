const GZ_ZONES = [
  { id: 'amac', name: 'Abuja Municipal (AMAC)', live: true },
  { id: 'bwari', name: 'Bwari', live: true },
  { id: 'gwagwalada', name: 'Gwagwalada', live: true },
  { id: 'kuje', name: 'Kuje', live: false },
  { id: 'kwali', name: 'Kwali', live: false },
  { id: 'abaji', name: 'Abaji', live: false },
];
const GZ_INTRO = [
  { icon: 'timer', t: '24 hours per listing', d: "If you can see it, it's still for sale." },
  { icon: 'cards', t: 'Swipe to shop', d: 'Right to save, left to pass, up to make an offer.' },
  { icon: 'handshake', t: 'Pay safely', d: 'Your money stays in escrow until you inspect the item.' },
];

const GZ_ONB_CATS = [['Furniture', '🛋️'], ['Electronics', '💻'], ['Home', '🏠'], ['Fashion', '👕'], ['Phones', '📱'], ['Student essentials', '🎒'], ['Sports', '🚲'], ['Books', '📚'], ['Kids', '🧸'], ['Kitchen', '🍳'], ['Appliances', '🧺'], ['Gaming', '🎮'], ['Beauty', '💄'], ['Music', '🎵'], ['Cameras', '📷'], ['Tools', '🔧'], ['Office', '🖨️'], ['Art & decor', '🖼️'], ['Pets', '🐾'], ['Car parts', '🚗'], ['Garden', '🪴'], ['Baby gear', '🍼']];

const GZ_REFERRER = { name: 'Tola Adeyemi', short: 'Tola A.', first: 'Tola', code: 'TOLA2K', reward: 1000 };

function OnbFan({ now, items }) {
  const its = items || [GZ_ITEMS[2], GZ_ITEMS[0], GZ_ITEMS[1]];
  return (
    <div style={{ position: 'relative', height: 300, margin: '8px 0 0' }}>
      {its.map((it, i) => (
        <div key={it.id} style={{ position: 'absolute', left: '50%', top: 10 + (i === 1 ? 0 : 22), width: 190, height: 250, marginLeft: -95, transform: `translateX(${(i - 1) * 92}px) rotate(${(i - 1) * 9}deg)`, zIndex: i === 1 ? 2 : 1 }}>
        <div className="gz-fan-card" style={{ width: '100%', height: '100%', borderRadius: 20, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--white)', border: '1px solid var(--hairline-light)', '--fr': (i - 1 || 0.6) * 1.6 + 'deg', animation: `gzRise 520ms var(--ease-out) ${i * 90}ms both, gzFanFloat ${3.6 + i * 0.5}s ease-in-out ${600 + i * 300}ms infinite alternate` }}>
          <Photo item={it} size={84}><div className="gz-photo-top"><Left exp={it.exp} now={now} pill /></div></Photo>
          <div style={{ padding: '10px 12px' }}><div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.title}</div><div className="gz-display" style={{ fontSize: 17 }}>{gzNaira(it.price)}</div></div>
        </div></div>
      ))}
    </div>
  );
}

function Onboarding({ platform, onDone, invite }) {
  const now = useNow();
  const [step, setStep] = useState(0);
  const [intro, setIntro] = useState(0);
  const [back, setBack] = useState(false);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState(GZ_LIVE ? 'email' : 'phone'), [email, setEmail] = useState('');
  const [liveBusy, setLiveBusy] = useState(false), [liveErr, setLiveErr] = useState('');
  const [code, setCode] = useState('');
  const [zone, setZone] = useState(null);
  const [cats, setCats] = useState(['Furniture']);
  const [catQ, setCatQ] = useState(''), [catMore, setCatMore] = useState(false);
  const [emBlur, setEmBlur] = useState(false), [cool, setCool] = useState(0), [refErr, setRefErr] = useState('');
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool((c) => c - 1), 1000); return () => clearTimeout(t); }, [cool]);
  const [first, setFirst] = useState(''), [last, setLast] = useState('');
  const [refOn, setRefOn] = useState(!!invite), [refOpen, setRefOpen] = useState(false), [refCode, setRefCode] = useState('');
  const Rf = GZ_REFERRER, rw = gzNaira(Rf.reward);
  const seq = back ? [0, 2, 3] : [0, 1, 2, 3, 4, 5, 6];
  const finish = () => onDone({ fullName: [gzCap(first), gzCap(last)].filter(Boolean).join(' ').trim(), zoneId: zone, name: gzNameOk(first) ? gzCap(first) + (gzInitial(last) ? ' ' + gzInitial(last) + '.' : '') : null, reward: refOn && !back ? Rf.reward : 0, zone: (GZ_ZONES.find((z) => z.id === zone) || {}).name, cats, referrer: refOn && !back ? Rf.first : null, isNew: !back });
  const st = useRef(null);
  const codeRef = useRef(null);
  const next = () => { const i = seq.indexOf(step); if (back && i === seq.length - 1) return finish(); if (i >= 0 && i < seq.length - 1) setStep(seq[i + 1]); };
  useEffect(() => { if (step === 3) { setCool(30); if (codeRef.current) codeRef.current.focus(); } }, [step]);
  // Live mode: real codes by email. Phone (SMS) sign-in comes later.
  const sendLive = async () => {
    if (method !== 'email') { setLiveErr('Phone sign-in is coming soon. Use your email for now.'); return; }
    setLiveBusy(true); setLiveErr('');
    const r = await gzLiveSendCode(email.trim().toLowerCase());
    setLiveBusy(false);
    if (!r.ok) { setLiveErr(r.msg); return; }
    setCode(''); if (step === 3) setCool(45); else setStep(3);
  };
  const verifyLive = async () => {
    setLiveBusy(true); setLiveErr('');
    const r = await gzLiveVerify(email.trim().toLowerCase(), code);
    setLiveBusy(false);
    if (!r.ok) { setLiveErr(r.msg); setCode(''); return; }
    if (!r.isNew) return onDone({ existing: true });
    if (back) { setBack(false); setStep(4); } else next();
  };
  const step2Go = GZ_LIVE ? sendLive : () => next();
  useEffect(() => { if (code.length === 6) { const t = setTimeout(GZ_LIVE ? verifyLive : next, 400); return () => clearTimeout(t); } }, [code]);
  const si = Math.max(0, seq.indexOf(step)), total = seq.length - 1, prog = si / total;
  const pad = platform === 'ios' ? '8px 24px 34px' : '8px 24px 16px';
  const top = step > 0 && step < 7 && (
    <div className="gz-row" style={{ padding: '8px 16px', gap: 12 }}>
      <button className="gz-iconbtn" onClick={() => { if (step === 1 && intro > 0) setIntro(intro - 1); else setStep(seq[si - 1] || 0); }} aria-label="Back"><Ic n={platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>
      <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'var(--surface-soft)', overflow: 'hidden' }}><div style={{ width: `${(prog + (step === 1 ? intro / 3 / total : 0)) * 100}%`, height: '100%', background: 'var(--ink)', transition: 'width 320ms var(--ease-out)' }}></div></div>
      {step === 1 ? <button className="gz-sm" style={{ fontWeight: 600, width: 44 }} onClick={next}>Skip</button> : <span style={{ width: 44 }}></span>}
    </div>
  );
  let body, foot;
  if (step === 0 && invite) {
    body = (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 24px' }}>
        <img src={gzAsset('assets/swipas-logo.svg')} alt="Swipas" style={{ height: 22, width: 'auto', display: 'block', marginBottom: 40 }} />
        <div style={{ animation: 'gzRise 420ms var(--ease-out) both' }}><Avatar name={Rf.name} size={64} /></div>
        <h1 className="gz-display" style={{ fontSize: 40, lineHeight: 1.05, letterSpacing: '-0.8px', margin: '20px 0 12px' }}>{Rf.first} invited you to Swipas</h1>
        <p className="gz-mute" style={{ margin: '0 0 28px', fontSize: 16, lineHeight: 1.5 }}>Join with {Rf.first}'s invite and you both get {rw} to spend on Swipas.</p>
        <div style={{ borderRadius: 20, background: 'var(--surface-soft)', padding: '4px 20px' }}>
          <div className="gz-between" style={{ padding: '16px 0', borderBottom: '1px solid var(--hairline-light)', gap: 16 }}><div><div style={{ fontWeight: 600, fontSize: 15 }}>You get</div><div className="gz-sm gz-mute">Credit for your first purchase</div></div><div className="gz-display" style={{ fontSize: 22 }}>{rw}</div></div>
          <div className="gz-between" style={{ padding: '16px 0', borderBottom: '1px solid var(--hairline-light)', gap: 16 }}><div><div style={{ fontWeight: 600, fontSize: 15 }}>{Rf.first} gets</div><div className="gz-sm gz-mute">After your first deal</div></div><div className="gz-display" style={{ fontSize: 22 }}>{rw}</div></div>
          <div className="gz-between" style={{ padding: '14px 0', gap: 16 }}><span className="gz-sm gz-mute">Invite code {Rf.code}</span><span className="gz-badge ok"><Ic n="check" s={12} />Applied</span></div>
        </div>
      </div>
    );
    foot = <><button className="gz-btn primary block" onClick={() => { setBack(false); setStep(1); }}>Accept invite</button><button className="gz-btn block" style={{ marginTop: 6, height: 48, fontSize: 15 }} onClick={() => { setBack(true); setStep(2); }}>I already have an account</button></>;
  } else if (step === 0) {
    body = (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 24px' }}>
        <OnbFan now={now} />
        <img src={gzAsset('assets/swipas-logo.svg')} alt="Swipas" style={{ height: 22, width: 'auto', display: 'block', marginTop: 28 }} />
        <h1 className="gz-display" style={{ fontSize: 44, lineHeight: 1.05, letterSpacing: '-0.9px', margin: '6px 0 12px' }}>Post it. Gone by tomorrow.</h1>
        <p className="gz-mute" style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>Buy and sell locally, today.</p>
      </div>
    );
    foot = <><button className="gz-btn primary block" onClick={() => { setBack(false); setStep(1); }}>Get started</button><button className="gz-btn block" style={{ marginTop: 6, height: 48, fontSize: 15 }} onClick={() => { setBack(true); setStep(2); }}>I already have an account</button></>;
  } else if (step === 1) {
    const s = GZ_INTRO[intro];
    body = (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 24px', touchAction: 'pan-y' }}
        onPointerDown={(e) => { st.current = e.clientX; }}
        onPointerUp={(e) => { if (st.current == null) return; const dx = e.clientX - st.current; st.current = null; if (dx < -40 && intro < 2) setIntro(intro + 1); if (dx > 40 && intro > 0) setIntro(intro - 1); }}>
        <div key={intro} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', animation: 'gzIn 320ms var(--ease-out)' }}>
          <div style={{ aspectRatio: '1', maxHeight: 340, borderRadius: 28, background: 'var(--surface-soft)', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}>
            <OnbIllo i={intro} now={now} />
          </div>
          <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, letterSpacing: '-0.32px', margin: '0 0 10px' }}>{s.t}</h2>
          <p className="gz-mute" style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{s.d}</p>
        </div>
        <div className="gz-row" style={{ justifyContent: 'center', gap: 6, padding: '20px 0 4px' }}>{GZ_INTRO.map((_, i) => <button key={i} onClick={() => setIntro(i)} aria-label={'Slide ' + (i + 1)} style={{ width: i === intro ? 22 : 8, height: 8, borderRadius: 4, background: i === intro ? 'var(--ink)' : 'var(--faint)', transition: 'width 240ms var(--ease-out)' }}></button>)}</div>
      </div>
    );
    foot = <button className="gz-btn primary block" onClick={() => intro < 2 ? setIntro(intro + 1) : next()}>{intro < 2 ? 'Next' : 'Continue'}</button>;
  } else if (step === 2) {
    const em = method === 'email';
    const ok = em ? gzEmailOk(email) : gzPhoneState(phone) === 'ok';
    const pErr = em ? (emBlur && email && !gzEmailOk(email) ? 'Enter a valid email, like name@example.com' : '') : gzPhoneState(phone) === 'bad' ? GZ_PHONE_ERR : '';
    body = (
      <div style={{ flex: 1, padding: '24px 24px 0' }}>
        <div className="gz-seg" style={{ marginBottom: 24 }}>{[['phone', 'Phone'], ['email', 'Email']].map(([k, l]) => <button key={k} className={method === k ? 'on' : ''} onClick={() => setMethod(k)}>{l}</button>)}</div>
        <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, margin: '0 0 8px' }}>{em ? "What's your email?" : "What's your number?"}</h2>
        <p className="gz-mute" style={{ margin: '0 0 28px', fontSize: 15 }}>We use it to verify you. It's never shown to anyone.</p>
        {em ? <input key="em" className="gz-input" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} autoFocus maxLength={254} onBlur={() => setEmBlur(true)} onKeyDown={(e) => { if (e.key === 'Enter' && ok) step2Go(); }} onChange={(e) => { setEmail(e.target.value.replace(/\s/g, '')); setEmBlur(false); }} /> : <div className="gz-row" style={{ gap: 8 }}>
          <div className="gz-input" style={{ width: 96, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}><span className="gz-sm" style={{ fontWeight: 600 }}>NG</span>+234</div>
          <input className="gz-input" inputMode="tel" placeholder="801 234 5678" value={phone} autoFocus onKeyDown={(e) => { if (e.key === 'Enter' && ok) step2Go(); }} onChange={(e) => setPhone(gzFmtPhone(e.target.value))} />
        </div>}
        {pErr && <GzErr msg={pErr} />}
        {liveErr && <GzErr msg={liveErr} />}
      </div>
    );
    foot = <button className="gz-btn primary block" disabled={!ok || liveBusy} onClick={step2Go}>{liveBusy ? 'Sending…' : 'Send code'}</button>;
  } else if (step === 3) {
    body = (
      <div style={{ flex: 1, padding: '24px 24px 0' }}>
        <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, margin: '0 0 8px' }}>Enter the code</h2>
        <p className="gz-mute" style={{ margin: '0 0 28px', fontSize: 15 }}>Sent to {method === 'email' ? (email || 'you@example.com') : '+234 ' + (phone ? gzFmtPhone(phone.replace(/\D/g, '').replace(/^0/, '')) : '801 234 5678')}{GZ_LIVE ? '. It can take a minute, so check your spam folder too.' : '. Any six digits work in this prototype.'}</p>
        <div style={{ position: 'relative' }} onClick={() => codeRef.current && codeRef.current.focus()}>
          <div className="gz-row" style={{ gap: 8 }}>{Array.from({ length: 6 }).map((_, i) => <div key={i} className="gz-input" style={{ flex: 1, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 500, boxShadow: i === code.length ? 'var(--focus-ring)' : undefined }}>{code[i] || ''}</div>)}</div>
          <input ref={codeRef} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={{ position: 'absolute', inset: 0, opacity: 0 }} aria-label="Verification code" />
        </div>
        {liveErr && <GzErr msg={liveErr} />}
        <button className="gz-sm" disabled={cool > 0} style={{ fontWeight: 600, marginTop: 20, color: cool > 0 ? 'var(--text-secondary)' : undefined }} onClick={() => { if (GZ_LIVE) { sendLive(); return; } setCode('482913'); setCool(30); }}>{cool > 0 ? `Resend code in 0:${String(cool).padStart(2, '0')}` : 'Resend code'}</button>
      </div>
    );
    foot = <button className="gz-btn primary block" disabled={code.length < 6 || liveBusy} onClick={GZ_LIVE ? verifyLive : next}>{liveBusy ? 'Checking…' : 'Verify'}</button>;
  } else if (step === 4) {
    const okCode = refCode.trim().length >= 4;
    const applyRef = () => { const er = gzRefCodeErr(refCode); if (er) setRefErr(er); else { setRefErr(''); setRefOn(true); } };
    body = (
      <div style={{ flex: 1, minHeight: 0, padding: '24px 24px 0', overflowY: 'auto' }}>
        <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, margin: '0 0 8px' }}>What's your name?</h2>
        <p className="gz-mute" style={{ margin: '0 0 28px', fontSize: 15 }}>Buyers and sellers see your first name and last initial.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input className="gz-input" autoComplete="given-name" autoCapitalize="words" placeholder="First name" aria-label="First name" value={first} autoFocus onChange={(e) => setFirst(gzAlpha(e.target.value).slice(0, 30))} />
          <input className="gz-input" autoComplete="family-name" autoCapitalize="words" placeholder="Last name" aria-label="Last name" value={last} onChange={(e) => setLast(gzAlpha(e.target.value).slice(0, 30))} />
        </div>
        {first.trim() && !gzNameOk(first) && <GzErr msg="First name needs at least 2 letters" />}
        {gzNameOk(first) && <p className="gz-sm gz-mute" style={{ margin: '10px 2px 0' }}>Shown as <b style={{ color: 'var(--ink)' }}>{gzCap(first)}{gzInitial(last) ? ' ' + gzInitial(last) + '.' : ''}</b></p>}
        <div style={{ marginTop: 32 }}>
          {refOn ? (
            <div className="gz-row" style={{ gap: 12, padding: 16, borderRadius: 20, border: '1px solid var(--hairline-light)', animation: 'gzFade 200ms var(--ease-out)' }}>
              <Avatar name={Rf.name} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>Invited by {Rf.short}</div><div className="gz-sm gz-mute">{rw} credit unlocked for you</div></div>
              <span className="gz-badge ok"><Ic n="check" s={12} />Applied</span>
            </div>
          ) : !refOpen ? (
            <button className="gz-row" style={{ gap: 8, fontWeight: 600, fontSize: 15, minHeight: 44 }} onClick={() => setRefOpen(true)}><Ic n="gift" s={20} />Invited by a Swipa? Add their code</button>
          ) : (
            <div style={{ animation: 'gzFade 200ms var(--ease-out)' }}>
              <div className="gz-label" style={{ marginBottom: 8 }}>Referral code</div>
              <div className="gz-row" style={{ gap: 8 }}>
                <input className="gz-input" autoCapitalize="characters" placeholder="e.g. TOLA2K" aria-label="Referral code" value={refCode} autoFocus onChange={(e) => { setRefCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)); setRefErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && okCode) applyRef(); }} style={{ letterSpacing: '1px' }} />
                <button className="gz-btn primary" style={{ flexShrink: 0, height: 52, padding: '0 22px' }} disabled={!okCode} onClick={applyRef}>Apply</button>
              </div>
              {refErr ? <GzErr msg={refErr} /> : <p className="gz-sm gz-mute" style={{ margin: '10px 2px 0' }}>You and your Swipa both get {rw}. Try {Rf.code} in this prototype.</p>}
            </div>
          )}
        </div>
      </div>
    );
    foot = <button className="gz-btn primary block" disabled={!gzNameOk(first)} onClick={next}>Continue</button>;
  } else if (step === 5) {
    const z = GZ_ZONES.find((x) => x.id === zone);
    body = (
      <div style={{ flex: 1, padding: '24px 24px 0', overflowY: 'auto' }}>
        <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, margin: '0 0 8px' }}>Your area</h2>
        <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>We show listings near you. Your exact location stays private.</p>
        <button className="gz-btn ghost block" style={{ marginBottom: 20 }} onClick={() => setZone('amac')}><Ic n="navigation-arrow" fill s={18} />Use my location</button>
        <div className="gz-label" style={{ marginBottom: 8 }}>Or choose an area council</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GZ_ZONES.map((x) => <button key={x.id} className={'gz-opt' + (zone === x.id ? ' on' : '')} onClick={() => setZone(x.id)}><span className="gz-radio"></span><span style={{ flex: 1, fontSize: 15 }}>{x.name}</span>{x.live ? <span className="gz-badge ok">Live</span> : <span className="gz-badge">Coming soon</span>}</button>)}
        </div>
        {z && !z.live && <p className="gz-sm gz-mute" style={{ marginTop: 16 }}>Swipas isn't open in {z.name.split(',')[0]} yet. Join the waitlist and we'll tell you when it launches. You can still browse listings nearby.</p>}
      </div>
    );
    foot = <button className="gz-btn primary block" disabled={!zone} onClick={back ? finish : next}>{z && !z.live ? 'Join waitlist' : 'Continue'}</button>;
  } else if (step === 7) {
    body = (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '0 24px' }}>
        <div className="gz-gift"><Ic n="gift" s={56} style={{ color: 'var(--ink)' }} />{[[-70, -50, 0], [72, -44, 120], [-64, 52, 240], [68, 58, 360], [0, -80, 60], [0, 80, 300]].map(([x, y, d], i) => <span key={i} className="gz-gift-spark" style={{ '--sx': x + 'px', '--sy': y + 'px', animationDelay: (600 + d) + 'ms' }}></span>)}</div>
        <div className="gz-display" style={{ fontSize: 72, lineHeight: 1, letterSpacing: '-1.6px', margin: '32px 0 12px', animation: 'gzRise 420ms var(--ease-out) 90ms both' }}>{rw}</div>
        <h2 className="gz-display" style={{ fontSize: 28, lineHeight: 1.15, margin: '0 0 10px' }}>{gzNameOk(first) ? gzCap(first) + ', it' : 'It'}'s in your wallet</h2>
        <p className="gz-mute" style={{ margin: 0, fontSize: 16, lineHeight: 1.5, maxWidth: 320 }}>Use it on your first purchase. {Rf.short} gets {rw} too once your first deal is done.</p>
      </div>
    );
    foot = <button className="gz-btn primary block" onClick={finish}>Start swiping</button>;
  } else {
    body = (
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '24px 24px 24px' }}>
        <h2 className="gz-display" style={{ fontSize: 32, lineHeight: 1.15, margin: '0 0 8px' }}>Pick your interests</h2>
        <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>We'll show these first.</p>
        <div className="gz-search" style={{ marginBottom: 16 }}><Ic n="magnifying-glass" s={18} /><input value={catQ} onChange={(e) => setCatQ(e.target.value)} placeholder="Search categories" aria-label="Search categories" />{catQ && <button onClick={() => setCatQ('')} aria-label="Clear search" style={{ display: 'flex' }}><Ic n="x-circle" fill s={18} /></button>}</div>
        <div className="gz-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {(() => {
            const q = catQ.trim().toLowerCase();
            const list = q ? GZ_ONB_CATS.filter(([c]) => c.toLowerCase().includes(q)) : catMore ? GZ_ONB_CATS : GZ_ONB_CATS.slice(0, 6);
            if (q && !list.length) return <span className="gz-mute" style={{ fontSize: 15, padding: '10px 2px' }}>No categories match "{catQ}"</span>;
            return list.map(([c, i]) => (
              <button key={c} className={'gz-chip' + (cats.includes(c) ? ' on' : '')} style={{ height: 44, fontSize: 15, animation: 'gzFade 200ms var(--ease-out)' }} onClick={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])}><span style={{ fontSize: 18, lineHeight: 1 }}>{i}</span>{c}</button>
            ));
          })()}
          {!catQ.trim() && <button className="gz-chip" style={{ height: 44, fontSize: 15, background: 'transparent', border: '1px solid var(--hairline-light)' }} onClick={() => setCatMore(!catMore)} aria-expanded={catMore}>{catMore ? 'Show less' : `Show ${GZ_ONB_CATS.length - 6} more`}<Ic n={catMore ? 'caret-up' : 'caret-down'} s={16} /></button>}
        </div>
      </div>
    );
    foot = <button className="gz-btn primary block" disabled={!cats.length} onClick={() => refOn ? setStep(7) : finish()}>{refOn ? 'Continue' : 'Start swiping'}</button>;
  }
  return (
    <div className="gz-full" style={{ zIndex: 70, background: 'var(--white)', animation: 'none' }}>
      {top}
      <div key={step} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', animation: step ? 'gzIn 280ms var(--ease-out)' : undefined }}>{body}</div>
      <div style={{ padding: pad, display: 'flex', flexDirection: 'column' }}>{foot}</div>
    </div>
  );
}
Object.assign(window, { Onboarding });

// Sign up and log in on the web (design 12). Live: a code by email, as in the phone app.
// Phone (SMS) codes come later, so the Phone tab is hidden in the live build.

const GZX_UP = ['id', 'code', 'name', 'area', 'cats'];
function GzxAuth({ mode, setMode, invite, mobile, onDone }) {
  const now = useNow();
  // Live: someone who logs in with an email we've never seen carries on as a sign-up.
  const [newHere, setNewHere] = useState(false);
  const up = mode === 'signup' || newHere;
  const [step, setStep] = useState('id');
  const [busy, setBusy] = useState(false), [liveErr, setLiveErr] = useState('');
  const [method, setMethod] = useState(GZ_LIVE ? 'email' : 'phone'), [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [emBlur, setEmBlur] = useState(false);
  const [code, setCode] = useState(''), [cool, setCool] = useState(0), [keep, setKeep] = useState(true);
  const [first, setFirst] = useState(''), [last, setLast] = useState('');
  const [refOn, setRefOn] = useState(!!invite), [refOpen, setRefOpen] = useState(false), [refCode, setRefCode] = useState(''), [refErr, setRefErr] = useState('');
  const [zone, setZone] = useState(null), [cats, setCats] = useState(['Fashion']), [catQ, setCatQ] = useState(''), [catMore, setCatMore] = useState(false);
  const Rf = GZ_REFERRER, rw = gzNaira(Rf.reward);
  const codeRef = useRef(null);
  useEffect(() => { setStep('id'); setCode(''); setNewHere(false); setLiveErr(''); }, [mode]);
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool((c) => c - 1), 1000); return () => clearTimeout(t); }, [cool]);
  useEffect(() => { if (step === 'code') { setCool(30); setCode(''); setTimeout(() => codeRef.current && codeRef.current.focus(), 60); } }, [step]);
  const seq = up ? GZX_UP : ['id', 'code'];
  const finish = () => onDone({ fullName: [gzCap(first), gzCap(last)].filter(Boolean).join(' ').trim(), zoneId: zone, name: up && gzNameOk(first) ? gzCap(first) + (gzInitial(last) ? ' ' + gzInitial(last) + '.' : '') : null, reward: up && refOn ? Rf.reward : 0, zone: up ? (GZ_ZONES.find((z) => z.id === zone) || {}).name : undefined, cats, referrer: up && refOn ? Rf.first : null, isNew: up });
  const next = () => { const i = seq.indexOf(step); if (step === 'gift') return finish(); if (i === seq.length - 1) return up && refOn ? setStep('gift') : finish(); setStep(seq[i + 1]); };
  // Live: send a real code by email, then check it. Someone who already has a profile is signed straight in.
  const mail = () => email.trim().toLowerCase();
  const sendLive = async (again) => {
    setBusy(true); setLiveErr('');
    const r = await gzLiveSendCode(mail());
    setBusy(false);
    if (!r.ok) { setLiveErr(r.msg); return; }
    if (again) { setCode(''); setCool(45); } else setStep('code');
  };
  const verifyLive = async () => {
    setBusy(true); setLiveErr('');
    const r = await gzLiveVerify(mail(), code);
    setBusy(false);
    if (!r.ok) { setLiveErr(r.msg); setCode(''); return; }
    if (!keep) gzxTempSession();
    if (!r.isNew) return onDone({ existing: true });
    setNewHere(true); setStep('name');
  };
  const go = () => { if (GZ_LIVE && step === 'id') return sendLive(false); if (GZ_LIVE && step === 'code') return verifyLive(); next(); };
  const back = () => { if (step === 'gift') return setStep('cats'); const i = seq.indexOf(step); if (i > 0) setStep(seq[i - 1]); };
  useEffect(() => { if (step === 'code' && code.length === 6) { const t = setTimeout(go, 400); return () => clearTimeout(t); } }, [code]);
  const em = method === 'email';
  const who = em ? (email || 'you@example.com') : '+234 ' + (phone || '801 234 5678');
  const si = seq.indexOf(step);
  let body, ok = true, cta = 'Continue';
  if (step === 'id') {
    ok = em ? gzEmailOk(email) : gzPhoneState(phone) === 'ok';
    const err = em ? (emBlur && email && !gzEmailOk(email) ? 'Enter a valid email, like name@example.com' : '') : gzPhoneState(phone) === 'bad' ? GZ_PHONE_ERR : '';
    cta = 'Send code';
    body = <>
      {invite && up && <div className="gzx-invite"><Avatar name={Rf.name} size={44} /><div><b>{Rf.first} invited you to Swipas</b><span>Join with their invite and you both get {rw} to spend.</span></div></div>}
      <div><h2>{up ? 'Create your account' : 'Log in to Swipas'}</h2><p className="gzx-sub">{up ? 'Buy and sell with people near you, right here in your browser.' : GZ_LIVE ? 'Use the email you signed up with.' : 'Use the phone number or email you signed up with.'}</p></div>
      {!GZ_LIVE && <div className="gz-seg">{[['phone', 'Phone'], ['email', 'Email']].map(([k, l]) => <button type="button" key={k} className={method === k ? 'on' : ''} onClick={() => setMethod(k)}>{l}</button>)}</div>}
      <div>
        <label className="gz-label" htmlFor="gzx-id" style={{ display: 'block', marginBottom: 8 }}>{em ? 'Email address' : 'Mobile number'}</label>
        {em ? <input id="gzx-id" key="em" className="gz-input" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} autoFocus maxLength={254} onBlur={() => setEmBlur(true)} onChange={(e) => { setEmail(e.target.value.replace(/\s/g, '')); setEmBlur(false); }} />
          : <div className="gz-row" style={{ gap: 8 }}><div className="gz-input" style={{ width: 96, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}><span className="gz-sm" style={{ fontWeight: 600 }}>NG</span>+234</div><input id="gzx-id" key="ph" className="gz-input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="801 234 5678" value={phone} autoFocus onChange={(e) => setPhone(gzFmtPhone(e.target.value))} /></div>}
        {err ? <GzErr msg={err} /> : <p className="gz-cap gz-mute" style={{ margin: '8px 2px 0' }}>We'll send a one-time code. It's never shown to other people.</p>}
      </div>
    </>;
  } else if (step === 'code') {
    ok = code.length === 6; cta = up ? 'Verify' : 'Log in';
    body = <>
      <div><h2>Enter the code</h2><p className="gzx-sub">We sent 6 digits to {who}.{GZ_LIVE ? ' It can take a minute, so check your spam folder too.' : ' Any six digits work in this prototype.'}</p></div>
      <div className="gzx-otp" onClick={() => codeRef.current && codeRef.current.focus()}>
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className={i === code.length ? 'on' : ''}>{code[i] || ''}</div>)}
        <input ref={codeRef} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-label="Verification code" />
      </div>
      <div className="gz-between" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="gzx-link" disabled={cool > 0} style={{ opacity: cool > 0 ? .7 : 1 }} onClick={() => { if (GZ_LIVE) { sendLive(true); return; } setCode('482913'); setCool(30); }}><span>{cool > 0 ? `Resend code in 0:${String(cool).padStart(2, '0')}` : 'Resend code'}</span></button>
        <button type="button" className="gzx-link" onClick={() => setStep('id')}><span>Use a different {em ? 'email' : 'number'}</span></button>
      </div>
      {!up && <label className="gzx-checkrow"><button type="button" className={'gz-check' + (keep ? ' on' : '')} onClick={() => setKeep(!keep)} aria-pressed={keep}>{keep && <Ic n="check" s={15} />}</button><span onClick={() => setKeep(!keep)}>Keep me logged in on this browser</span></label>}
    </>;
  } else if (step === 'name') {
    ok = gzNameOk(first);
    const okCode = refCode.trim().length >= 4;
    const applyRef = () => { const er = gzRefCodeErr(refCode); if (er) setRefErr(er); else { setRefErr(''); setRefOn(true); } };
    body = <>
      <div><h2>What's your name?</h2><p className="gzx-sub">Buyers and sellers see your first name and last initial.</p></div>
      <div>
        <div className="gzx-2col">
          <input className="gz-input" autoComplete="given-name" placeholder="First name" aria-label="First name" value={first} autoFocus onChange={(e) => setFirst(gzAlpha(e.target.value).slice(0, 30))} />
          <input className="gz-input" autoComplete="family-name" placeholder="Last name" aria-label="Last name" value={last} onChange={(e) => setLast(gzAlpha(e.target.value).slice(0, 30))} />
        </div>
        {first.trim() && !gzNameOk(first) && <GzErr msg="First name needs at least 2 letters" />}
        {gzNameOk(first) && <p className="gz-sm gz-mute" style={{ margin: '10px 2px 0' }}>Shown as <b style={{ color: 'var(--ink)' }}>{gzCap(first)}{gzInitial(last) ? ' ' + gzInitial(last) + '.' : ''}</b></p>}
      </div>
      {refOn ? (
        <div className="gzx-invite"><Avatar name={Rf.name} size={40} /><div style={{ flex: 1, minWidth: 0 }}><b>Invited by {Rf.short}</b><span>{rw} credit unlocked for you</span></div><span className="gz-badge ok"><Ic n="check" s={12} />Applied</span></div>
      ) : GZ_LIVE ? null : !refOpen ? (
        <button type="button" className="gzx-link" style={{ color: 'var(--ink)', minHeight: 44 }} onClick={() => setRefOpen(true)}><Ic n="gift" s={20} /><span>Invited by a Swipa? Add their code</span></button>
      ) : (
        <div>
          <label className="gz-label" htmlFor="gzx-ref" style={{ display: 'block', marginBottom: 8 }}>Referral code</label>
          <div className="gz-row" style={{ gap: 8 }}>
            <input id="gzx-ref" className="gz-input" placeholder="e.g. TOLA2K" value={refCode} autoFocus onChange={(e) => { setRefCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)); setRefErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (okCode) applyRef(); } }} style={{ letterSpacing: '1px' }} />
            <button type="button" className="gz-btn primary" style={{ flexShrink: 0, height: 52, padding: '0 22px' }} disabled={!okCode} onClick={applyRef}>Apply</button>
          </div>
          {refErr ? <GzErr msg={refErr} /> : <p className="gz-cap gz-mute" style={{ margin: '8px 2px 0' }}>You and your Swipa both get {rw}. Try {Rf.code} in this prototype.</p>}
        </div>
      )}
    </>;
  } else if (step === 'area') {
    const z = GZ_ZONES.find((x) => x.id === zone);
    ok = !!zone; cta = z && !z.live ? 'Join waitlist' : 'Continue';
    body = <>
      <div><h2>Your area</h2><p className="gzx-sub">We show listings near you. Your exact location stays private.</p></div>
      <button type="button" className="gz-btn ghost block" onClick={() => setZone('amac')}><Ic n="navigation-arrow" fill s={18} />Use my location</button>
      <div>
        <div className="gz-label" style={{ marginBottom: 8 }}>Or choose an area council</div>
        <div className="gzx-zones">{GZ_ZONES.map((x) => <button type="button" key={x.id} className={'gz-opt' + (zone === x.id ? ' on' : '')} onClick={() => setZone(x.id)}><span className="gz-radio"></span><span style={{ flex: 1, fontSize: 15 }}>{x.name}</span>{x.live ? <span className="gz-badge ok">Live</span> : <span className="gz-badge">Coming soon</span>}</button>)}</div>
        {z && !z.live && <p className="gz-sm gz-mute" style={{ marginTop: 16 }}>Swipas isn't open in {z.name} yet. Join the waitlist and we'll tell you when it launches. You can still browse listings nearby.</p>}
      </div>
    </>;
  } else if (step === 'cats') {
    ok = cats.length > 0; cta = cats.length ? `${refOn ? 'Continue' : 'Start browsing'} · ${cats.length} selected` : 'Pick at least one';
    body = <>
      <div><h2>Pick your interests</h2><p className="gzx-sub">We'll show these first.</p></div>
      <div className="gz-search"><Ic n="magnifying-glass" s={18} /><input value={catQ} onChange={(e) => setCatQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} placeholder="Search categories" aria-label="Search categories" />{catQ && <button type="button" onClick={() => setCatQ('')} aria-label="Clear search" style={{ display: 'flex' }}><Ic n="x-circle" fill s={18} /></button>}</div>
      <div className="gzx-catwrap">{(() => {
        const q = catQ.trim().toLowerCase();
        const list = q ? GZ_ONB_CATS.filter(([c]) => c.toLowerCase().includes(q)) : catMore ? GZ_ONB_CATS : GZ_ONB_CATS.slice(0, 6);
        if (q && !list.length) return <span className="gz-mute" style={{ fontSize: 15, padding: '10px 2px' }}>No categories match "{catQ}"</span>;
        return list.map(([c, i]) => <button type="button" key={c} className={'gz-chip' + (cats.includes(c) ? ' on' : '')} aria-pressed={cats.includes(c)} style={{ animation: 'gzFade 200ms var(--ease-out)' }} onClick={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])}><span style={{ fontSize: 18, lineHeight: 1 }}>{i}</span>{c}</button>);
      })()}
        {!catQ.trim() && <button type="button" className="gz-chip" style={{ background: 'transparent' }} onClick={() => setCatMore(!catMore)} aria-expanded={catMore}>{catMore ? 'Show less' : `Show ${GZ_ONB_CATS.length - 6} more`}<Ic n={catMore ? 'caret-up' : 'caret-down'} s={16} /></button>}
      </div>
    </>;
  } else {
    cta = 'Start browsing';
    body = <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div className="gz-gift"><Ic n="gift" s={56} style={{ color: 'var(--ink)' }} /></div>
      <div className="gz-display" style={{ fontSize: 72, lineHeight: 1, letterSpacing: '-1.6px', marginTop: 16 }}>{rw}</div>
      <h2 style={{ fontSize: 28 }}>{gzNameOk(first) ? gzCap(first) + ', it' : 'It'}'s in your wallet</h2>
      <p className="gzx-sub" style={{ margin: 0 }}>Use it on your first purchase. {Rf.short} gets {rw} too once your first deal is done.</p>
    </div>;
  }
  const prog = up && step !== 'id' && step !== 'gift';
  return (
    <div className="gzx-auth">
      <aside className="gzx-auth-art">
        <div className="gzx-dream" aria-hidden="true">
          <span style={{ background: '#c3d0f4', width: '58%', height: '46vh', left: '-12%', top: '-14vh' }}></span>
          <span style={{ background: '#a9b2ee', width: '44%', height: '42vh', right: '-10%', top: '-6vh', animationDelay: '-7s', animationDuration: '26s' }}></span>
          <span style={{ background: '#b7a6ea', width: '30%', height: '48vh', left: '38%', top: '4vh', animationDelay: '-13s', animationDuration: '30s' }}></span>
          <span style={{ background: '#dfe6f8', width: '52%', height: '30vh', left: '-6%', top: '38vh', animationDelay: '-4s', animationDuration: '24s' }}></span>
          <span className="streak" style={{ left: '32%', top: '-10vh' }}></span>
        </div>
        <img src={gzAsset('assets/swipas-logo.svg')} alt="Swipas" style={{ height: 24, width: 'auto', alignSelf: 'flex-start' }} />
        <div className="gzx-auth-fan"><OnbFan now={now} items={[GZ_ITEMS[3], GZ_ITEMS[6], GZ_ITEMS[4]]} /></div>
        <h1>Secondhand, sold by tomorrow.</h1>
        <p>Buy and sell pre-loved items with people near you.</p>
        <div className="gzx-auth-pts">{GZ_INTRO.map((s) => <div key={s.t}><b><Ic n={s.icon} s={18} />{s.t}</b>{s.d}</div>)}</div>
      </aside>
      <main className="gzx-auth-main">
        {mobile && <div className="gzx-dream gzx-dream-m" aria-hidden="true"><span style={{ background: '#c3d0f4', width: '80%', height: '34%', left: '-20%', top: '-10%' }}></span><span style={{ background: '#a9b2ee', width: '70%', height: '30%', right: '-22%', top: '-4%', animationDelay: '-7s', animationDuration: '26s' }}></span><span style={{ background: '#b7a6ea', width: '50%', height: '30%', left: '30%', top: '6%', animationDelay: '-13s', animationDuration: '30s' }}></span><span className="streak" style={{ left: '40%', top: '-10%', height: '50%' }}></span></div>}
        <div className="gzx-auth-top">
          {step !== 'id' ? <button className="gzx-back" onClick={back}><Ic n="arrow-left" s={18} />Back</button> : mobile ? <img src={gzAsset('assets/swipas-logo.svg')} alt="Swipas" style={{ height: 20, width: 'auto' }} /> : <span></span>}
          {step === 'id' && <button className="gz-btn outline" style={{ height: 40, padding: '0 18px', fontSize: 15 }} onClick={() => setMode(up ? 'login' : 'signup')}>{up ? 'Log in' : 'Sign up'}</button>}
        </div>
        <form key={mode + step} className="gzx-auth-form" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) go(); }} noValidate>
          {prog && <div className="gzx-prog"><span>Step {si} of {seq.length - 1}</span><i><b style={{ width: (si / (seq.length - 1)) * 100 + '%' }}></b></i></div>}
          {body}
          {liveErr && <GzErr msg={liveErr} />}
          <button type="submit" className="gz-btn primary block" disabled={!ok || busy}>{busy ? gzBusy(step === 'code' ? 'Checking' : 'Sending') : cta}</button>
          {step === 'id' && <p className="gzx-switch">{up ? 'Already on Swipas? ' : 'New to Swipas? '}<button type="button" onClick={() => setMode(up ? 'login' : 'signup')}>{up ? 'Log in' : 'Create an account'}</button></p>}
          {step === 'id' && up && <p className="gzx-auth-foot">By continuing you agree to our <a href="https://www.swipas.com/terms" target="_blank" rel="noopener">Terms</a> and <a href="https://www.swipas.com/privacy" target="_blank" rel="noopener">Privacy policy</a>.</p>}
        </form>
      </main>
    </div>
  );
}
// "Keep me logged in" off: the sign-in only lasts until the browser is closed (see 99-root.jsx).
function gzxTempSession() { try { localStorage.setItem('swipas-web-temp', '1'); sessionStorage.setItem('swipas-web-open', '1'); } catch (_) {} }

Object.assign(window, { GzxAuth, gzxTempSession });

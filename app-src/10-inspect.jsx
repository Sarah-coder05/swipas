const GZ_INSPECT = [
  { k: 'match', t: 'It matches the photos and description' },
  { k: 'work', t: 'It works. You tested what you could' },
  { k: 'dmg', t: 'No damage the seller didn\u2019t mention' },
  { k: 'parts', t: 'All parts and accessories are there' },
];
const GZ_ISSUES = [
  { k: 'diff', t: 'Not what was listed', icon: 'swap' },
  { k: 'dmg', t: 'Damaged or faulty', icon: 'warning' },
  { k: 'parts', t: 'Missing parts', icon: 'puzzle-piece' },
  { k: 'price', t: 'Seller wants more money', icon: 'currency-ngn' },
];
const GZ_METHODS = [
  { k: 'card', t: 'Card', d: 'Visa \u2022\u2022\u2022\u2022 4242', icon: 'credit-card', tag: 'Protected' },
  { k: 'bank', t: 'Bank transfer', d: 'Straight to the seller\u2019s account', icon: 'bank' },
];

function PinPad({ n, onKey }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 8 }}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => k === '' ? <span key={i}></span> : (
        <button key={i} onClick={() => onKey(k)} aria-label={k === 'del' ? 'Delete' : k} style={{ height: 56, borderRadius: 14, background: k === 'del' ? 'transparent' : 'var(--surface-soft)', fontSize: 24, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>{k === 'del' ? <Ic n="backspace" s={24} /> : k}</button>
      ))}
    </div>
  );
}

function SwipeToPay({ label, disabled, onDone }) {
  const track = useRef(null), st = useRef(null);
  const [x, setX] = useState(0), [drag, setDrag] = useState(false), [done, setDone] = useState(false);
  const K = 56, P = 4;
  const max = () => (track.current ? track.current.offsetWidth - K - P * 2 : 240);
  const sc = () => { const t = track.current; return t && t.offsetWidth ? t.getBoundingClientRect().width / t.offsetWidth || 1 : 1; };
  const down = (e) => { if (disabled || done) return; st.current = e.clientX / sc() - x; setDrag(true); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!drag) return; setX(Math.max(0, Math.min(max(), e.clientX / sc() - st.current))); };
  const up = () => { if (!drag) return; setDrag(false); if (x > max() * 0.85) { setX(max()); setDone(true); setTimeout(onDone, 320); } else setX(0); };
  const k = max() ? x / max() : 0;
  return (
    <div ref={track} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)} tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => { if (!disabled && !done && (e.key === 'Enter' || e.key === 'ArrowRight')) { setX(max()); setDone(true); setTimeout(onDone, 320); } }}
      style={{ position: 'relative', height: K + P * 2, borderRadius: 9999, background: disabled ? 'var(--surface-soft)' : 'var(--ink)', overflow: 'hidden', userSelect: 'none', touchAction: 'none', opacity: disabled ? 0.6 : 1 }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: x + K + P * 2, background: 'var(--success)', opacity: done ? 1 : k * 0.9, transition: drag ? 'none' : 'width 260ms var(--ease-out), opacity 260ms var(--ease-out)' }}></div>
      <div className="gz-row" style={{ position: 'absolute', inset: 0, justifyContent: 'center', gap: 6, paddingLeft: K, fontWeight: 600, fontSize: 16, color: disabled ? 'var(--text-secondary)' : '#fff', opacity: done ? 0 : 1 - k * 1.2, pointerEvents: 'none' }}>
        <span className="gz-swipe-shine">{label}</span><Ic n="caret-double-right" s={16} />
      </div>
      {done && <div className="gz-row" style={{ position: 'absolute', inset: 0, justifyContent: 'center', gap: 8, color: '#fff', fontWeight: 600, fontSize: 16, paddingRight: K, animation: 'gzFade 200ms var(--ease-out)' }}>Confirmed</div>}
      <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ position: 'absolute', top: P, left: P, width: K, height: K, borderRadius: '50%', background: '#fff', color: done ? 'var(--success)' : 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `translateX(${x}px)`, transition: drag ? 'none' : 'transform 260ms var(--ease-out)', cursor: disabled ? 'not-allowed' : drag ? 'grabbing' : 'grab' }}>
        <Ic n={done ? 'check' : 'arrow-right'} s={24} />
      </div>
    </div>
  );
}

function PayFlow({ app, t, it, s, onExit, onPaid }) {
  const fn = s.name.split(' ')[0];
  const [step, setStep] = useState('inspect');
  const [chk, setChk] = useState([]);
  const [issue, setIssue] = useState(null);
  const [amt, setAmt] = useState(t.offer);
  const [edit, setEdit] = useState(false);
  const [method, setMethod] = useState('card');
  const [pin, setPin] = useState('');
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => String(1000 + Math.floor(Math.random() * 9000)), []);
  const order = ['inspect', 'confirm', 'method', 'pay', 'handover', 'done'];
  const prog = Math.max(0, order.indexOf(step === 'issue' ? 'inspect' : step === 'working' ? 'pay' : step)) / (order.length - 1);
  const sub = step === 'done' ? '' : `${Math.max(1, order.indexOf(step === 'issue' ? 'inspect' : step === 'working' ? 'pay' : step) + 1)} of 5`;
  const back = () => ({ inspect: onExit, issue: () => setStep('inspect'), confirm: () => setStep('inspect'), method: () => setStep('confirm'), pay: () => { setPin(''); setStep('method'); }, handover: () => {}, working: () => {}, done: onExit }[step] || onExit)();
  const M = GZ_METHODS.find((x) => x.k === method);
  const saved = it.price - amt;
  useEffect(() => { if (pin.length === 4) { const x = setTimeout(() => setStep('working'), 250); return () => clearTimeout(x); } }, [pin]);
  const finish = () => { onPaid({ amt, method }); setStep('done'); };
  if (t.escrow) return <EscrowRelease app={app} t={t} it={it} s={s} onExit={onExit} onPaid={onPaid} />;

  if (step === 'inspect') return (
    <FlowShell app={app} title="Inspect the item" sub={sub} prog={prog} onBack={back} foot={<>
      <button className="gz-btn primary block" disabled={chk.length < GZ_INSPECT.length} onClick={() => setStep('confirm')}>Everything checks out</button>
      <button className="gz-btn block" style={{ color: 'var(--danger-text)' }} onClick={() => setStep('issue')}>Something's wrong</button>
    </>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>You don't pay until you're happy.</p>
      <div className="gz-row" style={{ gap: 12, padding: 12, borderRadius: 16, border: '1px solid var(--hairline-light)', marginBottom: 16 }}>
        <Thumb item={it} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{it.title}</div><div className="gz-cap gz-mute">{it.cond} · {t.meet ? t.meet.spot : it.area}</div></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GZ_INSPECT.map((x) => { const on = chk.includes(x.k); return (
          <button key={x.k} className={'gz-opt' + (on ? ' on' : '')} onClick={() => setChk((c) => c.includes(x.k) ? c.filter((y) => y !== x.k) : [...c, x.k])}>
            <span className="gz-check" style={on ? { background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' } : undefined}>{on && <Ic n="check" s={14} />}</span>
            <span style={{ fontSize: 15 }}>{x.t}</span>
          </button>
        ); })}
      </div>
    </FlowShell>
  );
  if (step === 'issue') {
    const I = GZ_ISSUES.find((x) => x.k === issue);
    return (
      <FlowShell app={app} title="What's wrong?" sub={sub} prog={prog} onBack={back} foot={issue && <>
        {issue !== 'price' && <button className="gz-btn primary block" onClick={() => { setEdit(true); setStep('confirm'); }}>Agree a lower price</button>}
        <button className={'gz-btn block' + (issue === 'price' ? ' primary' : '')} onClick={() => { app.updateThread(t.id, { status: 'cancelled', meet: null, msgs: [...t.msgs, { me: true, txt: `Walked away: ${I.t.toLowerCase()}.` }] }); app.toast({ msg: "You walked away. You haven't been charged.", icon: 'hand-palm' }); onExit(); }}>Walk away, no charge</button>
      </>}>
        <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Agree a lower price, or walk away and pay nothing.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GZ_ISSUES.map((x) => <button key={x.k} className={'gz-opt' + (issue === x.k ? ' on' : '')} onClick={() => setIssue(x.k)}><Ic n={x.icon} s={22} /><span style={{ flex: 1, fontSize: 15 }}>{x.t}</span><span className="gz-radio"></span></button>)}
        </div>
        {issue === 'price' && <div className="gz-row gz-cap" style={{ gap: 8, marginTop: 16, alignItems: 'flex-start', ...acctCard, padding: 14 }}><Ic n="shield-warning" s={18} />Sellers must honour the price they accepted. Walk away and report {fn} if you feel pressured.</div>}
      </FlowShell>
    );
  }
  if (step === 'confirm') return (
    <FlowShell app={app} title="Confirm the price" sub={sub} prog={prog} onBack={back} foot={<SwipeToPay label={`Swipe to pay ${gzNaira(amt || 0)}`} disabled={!amt || amt > t.offer} onDone={() => setStep('method')} />}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>The price {fn} accepted. Only change it if you've both agreed.</p>
      <div style={{ textAlign: 'center', padding: '8px 0 20px' }}>
        {edit ? (
          <div className="gz-row" style={{ justifyContent: 'center', gap: 4 }}><span className="gz-display" style={{ fontSize: 48 }}>₦</span><input autoFocus inputMode="numeric" aria-label="Agreed price" value={amt ? amt.toLocaleString('en-NG') : ''} onChange={(e) => setAmt(+e.target.value.replace(/\D/g, '').slice(0, 7))} className="gz-display" style={{ fontSize: 48, width: 220, border: 0, outline: 'none', background: 'transparent', textAlign: 'left', padding: 0, borderBottom: '2px solid var(--ink)' }} /></div>
        ) : <div className="gz-display" style={{ fontSize: 56, lineHeight: 1 }}>{gzNaira(amt)}</div>}
        <button className="gz-sm" style={{ marginTop: 12, fontWeight: 600, textDecoration: 'underline', padding: 8 }} onClick={() => { if (edit) setAmt(t.offer); setEdit(!edit); }}>{edit ? 'Use accepted price' : 'We agreed a different price'}</button>
        {amt > t.offer && <div className="gz-cap" style={{ color: 'var(--danger-text)' }}>Can't be more than the {gzNaira(t.offer)} {fn} accepted</div>}
      </div>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Listed price', gzNaira(it.price)], ['You pay', gzNaira(amt)], ['Swipas fee', 'Free for buyers']].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
        {saved > 0 && <div className="gz-between gz-sm" style={{ paddingTop: 10, borderTop: '1px solid var(--hairline-light)' }}><span>You save</span><span style={{ fontWeight: 600, color: 'var(--success)' }}>{gzNaira(saved)}</span></div>}
      </div>
    </FlowShell>
  );
  if (step === 'method') return (
    <FlowShell app={app} title="Payment method" sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('pay')}>{method === 'card' ? `Pay ${gzNaira(amt)}` : 'Continue'}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Card payments are protected. No handover, full refund.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GZ_METHODS.map((x) => (
          <button key={x.k} className={'gz-opt' + (method === x.k ? ' on' : '')} onClick={() => setMethod(x.k)}>
            <Ic n={x.icon} s={24} />
            <span style={{ flex: 1, minWidth: 0 }}><span className="gz-row" style={{ gap: 8, fontWeight: 600, fontSize: 15 }}>{x.t}{x.tag && <span className="gz-badge ok">{x.tag}</span>}</span><span className="gz-cap gz-mute">{x.d}</span></span>
            <span className="gz-radio"></span>
          </button>
        ))}
      </div>
    </FlowShell>
  );
  if (step === 'pay' && method === 'card') return (
    <FlowShell app={app} title="Enter your card PIN" sub={sub} prog={prog} onBack={back}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Paying {gzNaira(amt)} with {M.d}.</p>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 16, margin: '8px 0 28px' }}>
        {[0, 1, 2, 3].map((i) => <span key={i} style={{ width: 16, height: 16, borderRadius: '50%', background: i < pin.length ? 'var(--ink)' : 'transparent', border: '2px solid var(--ink)', transition: 'background 120ms var(--ease-out)' }}></span>)}
      </div>
      <PinPad onKey={(k) => setPin((p) => k === 'del' ? p.slice(0, -1) : (p + k).slice(0, 4))} />
      <div className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', gap: 6, marginTop: 16 }}><Ic n="lock-simple" s={14} />Secured by your bank</div>
    </FlowShell>
  );
  if (step === 'pay' && method === 'bank') return (
    <FlowShell app={app} title={`Send ${gzNaira(amt)}`} sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('handover')}>I've sent it</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Transfer from your banking app. The name must match {s.name}'s verified ID.</p>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[['Bank', 'Moniepoint MFB'], ['Account name', s.name.replace('.', '') + ' (verified)'], ['Amount', gzNaira(amt)]].map(([k, v]) => <div key={k}><div className="gz-cap gz-mute">{k}</div><div style={{ fontWeight: 600, fontSize: 16 }}>{v}</div></div>)}
        <div className="gz-between" style={{ alignItems: 'center' }}>
          <div><div className="gz-cap gz-mute">Account number</div><div className="gz-display" style={{ fontSize: 24, letterSpacing: '1px' }}>8031 524 719</div></div>
          <button className="gz-btn outline" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={() => { navigator.clipboard && navigator.clipboard.writeText('8031524719').catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); }}><Ic n={copied ? 'check' : 'copy'} s={16} />{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    </FlowShell>
  );
  if (step === 'working') return (
    <FlowShell app={app} title="Processing payment" sub={sub} prog={prog} onBack={back}>
      <GzWorking lines={['Contacting your bank', 'Authorising ' + gzNaira(amt), 'Holding it safely until handover']} onDone={() => setStep('handover')} />
    </FlowShell>
  );
  if (step === 'handover') return <Handover app={app} fn={fn} code={code} method={method} amt={amt} onBack={back} prog={prog} sub={sub} onDone={finish} />;
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<><button className="gz-btn primary block" onClick={onExit}>Rate {fn}</button></>}>
      <GzDone success icon="check-circle" h="It's yours" p={`You paid ${fn} ${gzNaira(amt)} by ${M.t.toLowerCase()}.`}>
        <div style={{ ...acctCard, textAlign: 'left', marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="gz-row" style={{ gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--hairline-light)' }}><Thumb item={it} size={44} /><div style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 15 }}>{it.title}</div></div>
          {[['Paid', gzNaira(amt)], ['Method', M.t], ['Receipt', 'GZ-' + t.id.slice(-6).toUpperCase()]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
          {saved > 0 && <div className="gz-between gz-sm"><span className="gz-mute">You saved</span><span style={{ fontWeight: 600, color: 'var(--success)' }}>{gzNaira(saved)}</span></div>}
        </div>
      </GzDone>
    </FlowShell>
  );
}

function Handover({ app, fn, code, method, amt, onBack, prog, sub, onDone }) {
  const [ok, setOk] = useState(false);
  useEffect(() => { const a = setTimeout(() => setOk(true), 3200); return () => clearTimeout(a); }, []);
  useEffect(() => { if (!ok) return; const b = setTimeout(onDone, 1100); return () => clearTimeout(b); }, [ok]);
  return (
    <FlowShell app={app} title={method === 'card' ? 'Payment held' : `Waiting for ${fn}`} sub={sub} prog={prog} onBack={onBack}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>{method === 'card' ? `Show ${fn} this code. When they enter it, the money is released to them.` : `Show ${fn} this code. They enter it to confirm they've received ${gzNaira(amt)}.`}</p>
      <div style={{ textAlign: 'center', ...acctCard, padding: '28px 16px' }}>
        <div className="gz-cap gz-mute" style={{ marginBottom: 10 }}>Handover code</div>
        <div className="gz-row" style={{ justifyContent: 'center', gap: 10 }}>{code.split('').map((d, i) => <span key={i} className="gz-display" style={{ width: 56, height: 68, borderRadius: 14, background: 'var(--white)', border: '1px solid var(--hairline-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>{d}</span>)}</div>
      </div>
      <div className="gz-row" style={{ gap: 12, justifyContent: 'center', marginTop: 24, fontSize: 15, fontWeight: 600, color: ok ? 'var(--success)' : 'inherit', transition: 'color 200ms var(--ease-out)' }}>
        {ok ? <><Ic n="check-circle" fill s={22} />{fn} confirmed the handover</> : <><Ic n="spinner-gap" s={20} style={{ animation: 'gzSpin 800ms linear infinite' }} />Waiting for {fn} to enter it</>}
      </div>
    </FlowShell>
  );
}

const GZ_ESC_STEPS = [
  { icon: 'lock-key', t: 'Secure the money', d: 'Swipas holds it. The seller can see it but can\u2019t touch it.' },
  { icon: 'magnifying-glass', t: 'Inspect at the meetup', d: 'Check the item before anything moves.' },
  { icon: 'hand-coins', t: 'Release on handover', d: 'The seller is paid once you confirm.' },
];
function EscrowSteps({ at = -1 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {GZ_ESC_STEPS.map((x, i) => (
        <div key={x.t} className="gz-row" style={{ gap: 14, alignItems: 'flex-start', position: 'relative', paddingBottom: i < 2 ? 18 : 0 }}>
          {i < 2 && <span style={{ position: 'absolute', left: 17, top: 36, bottom: 0, width: 2, background: i < at ? 'var(--success)' : 'var(--hairline-light)' }}></span>}
          <span style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: i < at ? 'var(--success)' : i === at ? 'var(--ink)' : 'var(--surface-soft)', color: i <= at ? '#fff' : 'var(--ink)' }}><Ic n={i < at ? 'check' : x.icon} s={18} /></span>
          <div style={{ paddingTop: 2 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{x.t}</div><div className="gz-cap gz-mute">{x.d}</div></div>
        </div>
      ))}
    </div>
  );
}

function EscrowFund({ app, t, it, s, meet, onExit, onFunded }) {
  const fn = s.name.split(' ')[0], amt = t.offer, bal = app.wallet.bal, canW = bal >= amt;
  const METHODS = [{ k: 'wallet', t: 'Swipas wallet', d: canW ? `Balance ${gzNaira(bal)}` : `Balance ${gzNaira(bal)}. Add ${gzNaira(amt - bal)} more to use it`, icon: 'wallet', off: !canW }, ...GZ_METHODS];
  const [step, setStep] = useState('intro'), [method, setMethod] = useState(canW ? 'wallet' : 'card'), [pin, setPin] = useState(''), [copied, setCopied] = useState(false);
  const ref = useMemo(() => 'ESC-' + Math.random().toString(36).slice(2, 8).toUpperCase(), []);
  const order = ['intro', 'method', 'pay', 'done'], i = order.indexOf(step === 'working' ? 'pay' : step);
  const prog = i / 3, sub = step === 'done' ? '' : (i + 1) + ' of 3';
  const back = () => ({ intro: onExit, method: () => setStep('intro'), working: () => {}, pay: () => { setPin(''); setStep('method'); } }[step] || (() => {}))();
  const M = METHODS.find((x) => x.k === method);
  useEffect(() => { if (pin.length === 4) { const x = setTimeout(() => setStep('working'), 250); return () => clearTimeout(x); } }, [pin]);
  const done = () => { if (method === 'wallet') app.walletTx('escrow', amt, 'Escrow · ' + it.title, { item: it.title, ref, status: 'Held in escrow' }); onFunded({ amt, method, ref }); setStep('done'); };
  if (step === 'intro') return (
    <FlowShell app={app} title="Pay into escrow to book" sub={sub} prog={prog} onBack={back} foot={<SwipeToPay label={`Swipe to secure ${gzNaira(amt)}`} onDone={() => setStep('method')} />}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Your inspection with {fn} at {meet.spot}, {meet.when.toLowerCase()} is booked once this payment is secured. {fn} isn't paid until you inspect and release it.</p>
      <div className="gz-row" style={{ gap: 12, padding: 12, borderRadius: 16, border: '1px solid var(--hairline-light)', marginBottom: 20 }}>
        <Thumb item={it} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{it.title}</div><div className="gz-cap gz-mute">{meet.spot} · {meet.when}</div></div>
        <div className="gz-display" style={{ fontSize: 20 }}>{gzNaira(amt)}</div>
      </div>
      <EscrowSteps at={0} />
      <div className="gz-row gz-cap" style={{ gap: 8, marginTop: 20, alignItems: 'flex-start', ...acctCard, padding: 14 }}><Ic n="arrow-counter-clockwise" s={18} style={{ flexShrink: 0 }} /><span>If the item isn't right or {fn} doesn't show, you get a full refund to your Swipas wallet. No fee for buyers.</span></div>
    </FlowShell>
  );
  if (step === 'method') return (
    <FlowShell app={app} title="Payment method" sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep(method === 'wallet' ? 'working' : 'pay')}>{method !== 'bank' ? `Secure ${gzNaira(amt)}` : 'Continue'}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>The money goes to escrow, not to {fn}.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {METHODS.map((x) => (
          <button key={x.k} className={'gz-opt' + (method === x.k ? ' on' : '')} disabled={x.off} style={x.off ? { opacity: 0.5 } : undefined} onClick={() => !x.off && setMethod(x.k)}>
            <Ic n={x.icon} s={24} />
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{x.t}</span><span className="gz-cap gz-mute">{x.k === 'bank' ? 'To your Swipas escrow account' : x.d}</span></span>
            <span className="gz-radio"></span>
          </button>
        ))}
      </div>
    </FlowShell>
  );
  if (step === 'pay' && method === 'card') return (
    <FlowShell app={app} title="Enter your card PIN" sub={sub} prog={prog} onBack={back}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Securing {gzNaira(amt)} with {M.d}.</p>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 16, margin: '8px 0 28px' }}>
        {[0, 1, 2, 3].map((k) => <span key={k} style={{ width: 16, height: 16, borderRadius: '50%', background: k < pin.length ? 'var(--ink)' : 'transparent', border: '2px solid var(--ink)', transition: 'background 120ms var(--ease-out)' }}></span>)}
      </div>
      <PinPad onKey={(k) => setPin((q) => k === 'del' ? q.slice(0, -1) : (q + k).slice(0, 4))} />
      <div className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', gap: 6, marginTop: 16 }}><Ic n="lock-simple" s={14} />Held by Swipas escrow</div>
    </FlowShell>
  );
  if (step === 'pay' && method === 'bank') return (
    <FlowShell app={app} title={`Send ${gzNaira(amt)}`} sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('working')}>I've sent it</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Send the exact amount to this one-time account.</p>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[['Bank', 'Moniepoint MFB'], ['Account name', 'Swipas Escrow / ' + ref], ['Amount', gzNaira(amt)]].map(([k, v]) => <div key={k}><div className="gz-cap gz-mute">{k}</div><div style={{ fontWeight: 600, fontSize: 16 }}>{v}</div></div>)}
        <div className="gz-between" style={{ alignItems: 'center' }}>
          <div><div className="gz-cap gz-mute">Account number</div><div className="gz-display" style={{ fontSize: 24, letterSpacing: '1px' }}>6120 948 305</div></div>
          <button className="gz-btn outline" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={() => { navigator.clipboard && navigator.clipboard.writeText('6120948305').catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); }}><Ic n={copied ? 'check' : 'copy'} s={16} />{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    </FlowShell>
  );
  if (step === 'working') return (
    <FlowShell app={app} title="Securing payment" sub={sub} prog={prog} onBack={back}>
      <GzWorking lines={[method === 'wallet' ? 'Taking ' + gzNaira(amt) + ' from your wallet' : method === 'card' ? 'Authorising ' + gzNaira(amt) : 'Matching your transfer', 'Moving it into escrow', 'Letting ' + fn + ' know it\u2019s secured']} onDone={done} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<button className="gz-btn primary block" onClick={onExit}>Back to chat</button>}>
      <GzDone success icon="shield-check" h="Inspection booked" p={`${gzNaira(amt)} is secured in escrow until you confirm you've received the item. ${fn} has been told to meet you at ${meet.spot}, ${meet.when.toLowerCase()}.`}>
        <div style={{ ...acctCard, textAlign: 'left', marginTop: 24 }}><EscrowSteps at={1} /></div>
        <div className="gz-cap gz-mute" style={{ marginTop: 12 }}>Reference {ref}</div>
      </GzDone>
    </FlowShell>
  );
}

function EscrowRelease({ app, t, it, s, onExit, onPaid }) {
  const fn = s.name.split(' ')[0], held = t.escrow.amt;
  // Live: after handover the buyer can't just walk away; a problem goes to Swipas support instead.
  const afterHandover = t.live && t.escrow.handedOver;
  // Payscrow (or Pandascrow) holds the money: the full amount is released with the code it sends the
  // buyer, and a walk-away goes to it to refund (not to the Swipas wallet). Payscrow can't resend
  // the code, so there's no "send a new code" for it.
  const holder = t.live ? gzHolder(t.escrow.method) : '', pzd = !!holder, psc = t.escrow.method === 'payscrow';
  const [liveBusy, setLiveBusy] = useState(false), liveRes = useRef(null), [code, setCode] = useState(''), [codeErr, setCodeErr] = useState(''), [codeBusy, setCodeBusy] = useState(false);
  const askCode = async () => {
    setCodeBusy(true); setCodeErr('');
    const r = await gzPayApi('release', { paymentId: t.escrow.id });
    setCodeBusy(false);
    if (!r.ok) { setCodeErr(gzPayErr(r)); return false; }
    return true;
  };
  const liveWalk = async (reason) => {
    setLiveBusy(true);
    const r = await gzPayApi(afterHandover ? 'dispute' : 'refund', afterHandover ? { paymentId: t.escrow.id, note: reason } : { paymentId: t.escrow.id, reason });
    setLiveBusy(false);
    app.toast(r.ok ? { msg: afterHandover ? `Problem reported. The money stays in escrow while ${pzd ? holder : 'support'} looks into it.` : pzd ? (psc ? `Done. Payscrow will review it and refund your ${gzNaira(held)} to your Payscrow wallet. You can withdraw it to your bank for free. They'll email you.` : `Done. ${holder} will review it and refund your ${gzNaira(held)}. They'll email you.`) : `${gzNaira(held)} is back in your Swipas wallet`, icon: r.ok ? 'arrow-counter-clockwise' : 'warning-circle' } : { msg: gzPayErr(r), icon: 'warning-circle' });
    if (r.ok) { app.liveOffers(); onExit(); }
  };
  const [step, setStep] = useState('inspect'), [chk, setChk] = useState([]), [issue, setIssue] = useState(null), [amt, setAmt] = useState(held), [edit, setEdit] = useState(false);
  const refund = Math.max(0, held - amt);
  const i = step === 'issue' ? 0 : step === 'working' || step === 'code' ? 1 : ['inspect', 'release', 'done'].indexOf(step);
  const prog = i / 2, sub = step === 'done' ? '' : (i + 1) + ' of 2';
  const back = () => ({ inspect: onExit, issue: () => setStep('inspect'), release: () => setStep('inspect'), code: () => setStep('release') }[step] || (() => {}))();
  const Held = () => <div className="gz-row gz-cap" style={{ gap: 8, padding: '10px 14px', borderRadius: 12, background: 'var(--surface-soft)', marginBottom: 16 }}><Ic n="shield-check" fill s={18} style={{ color: 'var(--success)' }} /><span style={{ flex: 1 }}><b>{gzNaira(held)}</b> held in escrow</span></div>;
  if (step === 'inspect') return (
    <FlowShell app={app} title="Inspect the item" sub={sub} prog={prog} onBack={back} foot={<>
      <button className="gz-btn primary block" disabled={chk.length < GZ_INSPECT.length} onClick={() => setStep('release')}>Everything checks out</button>
      <button className="gz-btn block" style={{ color: 'var(--danger-text)' }} onClick={() => setStep('issue')}>Something's wrong</button>
    </>}>
      <Held />
      <p className="gz-mute" style={{ margin: '0 0 16px', fontSize: 15 }}>Nothing is released until you say so.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GZ_INSPECT.map((x) => { const on = chk.includes(x.k); return (
          <button key={x.k} className={'gz-opt' + (on ? ' on' : '')} onClick={() => setChk((c) => c.includes(x.k) ? c.filter((y) => y !== x.k) : [...c, x.k])}>
            <span className="gz-check" style={on ? { background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' } : undefined}>{on && <Ic n="check" s={14} />}</span>
            <span style={{ fontSize: 15 }}>{x.t}</span>
          </button>
        ); })}
      </div>
    </FlowShell>
  );
  if (step === 'issue') {
    const I = GZ_ISSUES.find((x) => x.k === issue);
    return (
      <FlowShell app={app} title="What's wrong?" sub={sub} prog={prog} onBack={back} foot={issue && <>
        {issue !== 'price' && !pzd && <button className="gz-btn primary block" onClick={() => { setEdit(true); setStep('release'); }}>Agree a lower price</button>}
        <button className={'gz-btn block' + (issue === 'price' ? ' primary' : '')} disabled={liveBusy} onClick={() => { if (t.live) { liveWalk(I.t); return; } app.walletTx('refund', held, 'Refund · ' + it.title, { item: it.title, reason: 'Walked away at inspection' }); app.updateThread(t.id, { status: 'cancelled', meet: null, escrow: { ...t.escrow, state: 'refunded' }, msgs: [...t.msgs, { me: true, txt: `Walked away: ${I.t.toLowerCase()}. Escrow refunded.` }] }); app.toast({ msg: `${gzNaira(held)} refunded to your wallet`, icon: 'arrow-counter-clockwise' }); onExit(); }}>{afterHandover ? (pzd ? `Report a problem to ${holder}` : 'Report a problem to Swipas') : pzd ? 'Walk away, full refund' : t.live ? 'Walk away, refund to my wallet' : 'Walk away, full refund'}</button>
      </>}>
        <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>{pzd ? (afterHandover ? `Report a problem and the ${gzNaira(held)} stays in escrow while ${holder} looks into it.` : `Walk away and ${holder} reviews it, then refunds the full ${gzNaira(held)}. ${fn} isn't paid.`) : afterHandover ? `Agree a lower price and get the difference back, or report a problem. The ${gzNaira(held)} stays in escrow while Swipas support looks into it.` : t.live ? `Agree a lower price and get the difference back, or walk away and the full ${gzNaira(held)} goes to your Swipas wallet.` : `Agree a lower price and get the difference back, or walk away with a full ${gzNaira(held)} refund.`}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GZ_ISSUES.map((x) => <button key={x.k} className={'gz-opt' + (issue === x.k ? ' on' : '')} onClick={() => setIssue(x.k)}><Ic n={x.icon} s={22} /><span style={{ flex: 1, fontSize: 15 }}>{x.t}</span><span className="gz-radio"></span></button>)}
        </div>
        {issue === 'price' && <div className="gz-row gz-cap" style={{ gap: 8, marginTop: 16, alignItems: 'flex-start', ...acctCard, padding: 14 }}><Ic n="shield-warning" s={18} style={{ flexShrink: 0 }} /><span>Escrow can't release more than {gzNaira(held)}. Walk away and report {fn} if you feel pressured.</span></div>}
      </FlowShell>
    );
  }
  if (step === 'release') return (
    <FlowShell app={app} title="Release payment" sub={sub} prog={prog} onBack={back} foot={<SwipeToPay label={`Swipe to release ${gzNaira(amt || 0)}`} disabled={!amt || amt > held} onDone={() => {
        if (pzd) { setCode(''); setStep('code'); if (!psc) askCode(); return; }
        if (t.live) liveRes.current = gzPayApi('release', { paymentId: t.escrow.id, amount: amt }); setStep('working'); }} />}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Only release once it's in your hands. This can't be undone.{pzd ? (psc ? ' Next, enter the release code Payscrow sent you when you paid.' : ` ${holder} will send you a code by email and SMS to confirm.`) : ''}</p>
      <div style={{ textAlign: 'center', padding: '8px 0 20px' }}>
        {edit ? (
          <div className="gz-row" style={{ justifyContent: 'center', gap: 4 }}><span className="gz-display" style={{ fontSize: 48 }}>₦</span><input autoFocus inputMode="numeric" aria-label="Agreed price" value={amt ? amt.toLocaleString('en-NG') : ''} onChange={(e) => setAmt(+e.target.value.replace(/\D/g, '').slice(0, 7))} className="gz-display" style={{ fontSize: 48, width: 220, border: 0, outline: 'none', background: 'transparent', textAlign: 'left', padding: 0, borderBottom: '2px solid var(--ink)' }} /></div>
        ) : <div className="gz-display" style={{ fontSize: 56, lineHeight: 1 }}>{gzNaira(amt)}</div>}
        {!pzd && <button className="gz-sm" style={{ marginTop: 12, fontWeight: 600, textDecoration: 'underline', padding: 8 }} onClick={() => { if (edit) setAmt(held); setEdit(!edit); }}>{edit ? 'Release the full amount' : 'We agreed a lower price'}</button>}
        {amt > held && <div className="gz-cap" style={{ color: 'var(--danger-text)' }}>Can't be more than the {gzNaira(held)} in escrow</div>}
      </div>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['In escrow', gzNaira(held)], [`Released to ${fn}`, gzNaira(amt || 0)]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
        {refund > 0 && <div className="gz-between gz-sm" style={{ paddingTop: 10, borderTop: '1px solid var(--hairline-light)' }}><span>Refunded to your wallet</span><span style={{ fontWeight: 600, color: 'var(--success)' }}>{gzNaira(refund)}</span></div>}
      </div>
    </FlowShell>
  );
  if (step === 'code') return (
    <FlowShell app={app} title="Enter your release code" sub={sub} prog={prog} onBack={back}
      foot={<button className="gz-btn primary block" disabled={(psc ? code.length < 4 : code.length !== 6) || codeBusy} onClick={() => { liveRes.current = gzPayApi('release', { paymentId: t.escrow.id, otp: code }); setStep('working'); }}>Release {gzNaira(held)}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>{psc ? `Payscrow sent your release code to ${(gzLive.me && gzLive.me.email) || 'your email'} and your phone when you paid. Enter it to release ${gzNaira(held)} to ${fn}. It was also on the payment page after you paid. Can't find it? Only Payscrow can send it again: email info@payscrow.net.` : codeBusy ? `Asking ${holder} to send your code…` : `${holder} sent a 6-digit code to ${(gzLive.me && gzLive.me.email) || 'your email'} and your phone. Enter it to release ${gzNaira(held)} to ${fn}.`}</p>
      <input className="gz-input" inputMode={psc ? 'text' : 'numeric'} autoCapitalize="characters" autoComplete="one-time-code" aria-label="Release code" maxLength={psc ? 10 : 6} value={code} autoFocus
        onChange={(e) => { setCode(psc ? e.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 10) : e.target.value.replace(/\D/g, '').slice(0, 6)); setCodeErr(''); }} placeholder={psc ? 'Release code' : '6-digit code'}
        style={{ fontSize: 28, letterSpacing: 8, textAlign: 'center', fontWeight: 600 }} />
      {codeErr && <div className="gz-cap" role="alert" style={{ color: 'var(--danger-text)', marginTop: 12 }}>{codeErr}</div>}
      {!psc && <button className="gz-sm" disabled={codeBusy} style={{ marginTop: 16, fontWeight: 600, textDecoration: 'underline', padding: 8 }} onClick={async () => { if (await askCode()) app.toast({ msg: 'New code sent. Check your email and texts.', icon: 'envelope-simple' }); }}>Send a new code</button>}
    </FlowShell>
  );
  if (step === 'working') return (
    <FlowShell app={app} title="Releasing payment" sub={sub} prog={prog} onBack={back}>
      <GzWorking lines={['Confirming you received it', 'Releasing ' + gzNaira(amt) + ' to ' + fn, refund > 0 ? 'Refunding ' + gzNaira(refund) + ' to your wallet' : 'Closing escrow']} onDone={async () => {
        if (t.live) {
          const r = await liveRes.current;
          if (!r || !r.ok) {
            if (pzd && r && r.error === 'bad_code') { setCodeErr(gzPayErr(r)); setStep('code'); return; }
            app.toast({ msg: gzPayErr(r), icon: 'warning-circle' }); setStep(pzd ? 'code' : 'release'); return;
          }
          app.liveOffers(); setStep('done'); return;
        }
        if (refund > 0) app.walletTx('refund', refund, 'Refund · ' + it.title, { item: it.title, reason: 'Agreed a lower price' }); onPaid({ amt, method: t.escrow.method, escrow: true, refund }); setStep('done'); }} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<><button className="gz-btn primary block" onClick={onExit}>Rate {fn}</button><button className="gz-btn block" onClick={() => app.setReceipt(gzBuyReceipt({ ...t, paid: { amt, method: t.escrow.method }, escrow: { ...t.escrow, released: amt, refund } }, it, s))}><Ic n="receipt" s={18} />View receipt</button></>}>
      <GzDone success icon="check-circle" h="It's yours" p={`${gzNaira(amt)} released to ${fn} from escrow.`}>
        <div style={{ ...acctCard, textAlign: 'left', marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="gz-row" style={{ gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--hairline-light)' }}><Thumb item={it} size={44} /><div style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 15 }}>{it.title}</div></div>
          {[['Released', gzNaira(amt)], ...(refund > 0 ? [['Refunded to wallet', gzNaira(refund)]] : []), ['Escrow ref', t.escrow.ref || 'ESC-' + t.id.slice(-6).toUpperCase()]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
        </div>
      </GzDone>
    </FlowShell>
  );
}

Object.assign(window, { PayFlow, EscrowFund, PinPad, SwipeToPay, GZ_METHODS });

const GZ_TOPUPS = [5000, 10000, 20000, 50000];
const GZ_TX = { topup: { icon: 'plus', c: 'var(--success)', sign: '+' }, refund: { icon: 'arrow-counter-clockwise', c: 'var(--success)', sign: '+' }, escrow: { icon: 'lock-key', c: 'var(--ink)', sign: '\u2212' } };

function AddFunds({ app, onExit }) {
  const [tx, setTx] = useState(null), [step, setStep] = useState('amount'), [amt, setAmt] = useState(10000), [method, setMethod] = useState('card'), [pin, setPin] = useState(''), [copied, setCopied] = useState(false);
  const order = ['amount', 'method', 'pay', 'done'], i = order.indexOf(step === 'working' ? 'pay' : step);
  const prog = i / 3, sub = step === 'done' ? '' : (i + 1) + ' of 3';
  const back = () => ({ amount: onExit, method: () => setStep('amount'), pay: () => { setPin(''); setStep('method'); } }[step] || (() => {}))();
  const M = GZ_METHODS.find((x) => x.k === method);
  const ok = amt >= 500 && amt <= 500000;
  useEffect(() => { if (pin.length === 4) { const x = setTimeout(() => setStep('working'), 250); return () => clearTimeout(x); } }, [pin]);
  if (step === 'amount') return (
    <FlowShell app={app} title="Add money" sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" disabled={!ok} onClick={() => setStep('method')}>Continue</button>}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Pay for items in one tap.</p>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 4, padding: '8px 0 8px' }}>
        <span className="gz-display" style={{ fontSize: 48 }}>₦</span>
        <input autoFocus inputMode="numeric" aria-label="Amount" value={amt ? amt.toLocaleString('en-NG') : ''} onChange={(e) => setAmt(+e.target.value.replace(/\D/g, '').slice(0, 6))} className="gz-display" style={{ fontSize: 48, width: 220, border: 0, outline: 'none', background: 'transparent', textAlign: 'left', padding: 0, borderBottom: '2px solid var(--ink)' }} />
      </div>
      <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginBottom: 20, color: amt && !ok ? 'var(--danger-text)' : undefined }}>Between ₦500 and ₦500,000</div>
      <div className="gz-row" style={{ flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{GZ_TOPUPS.map((v) => <button key={v} className={'gz-chip' + (amt === v ? ' on' : '')} onClick={() => setAmt(v)}>{gzNaira(v)}</button>)}</div>
      <div className="gz-row gz-cap" style={{ gap: 8, marginTop: 28, alignItems: 'flex-start', ...acctCard, padding: 14 }}><Ic n="info" s={18} style={{ flexShrink: 0 }} /><span>Wallet money can only be spent on Swipas. It can't be withdrawn to a bank account.</span></div>
    </FlowShell>
  );
  if (step === 'method') return (
    <FlowShell app={app} title="Payment method" sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('pay')}>{method === 'card' ? `Add ${gzNaira(amt)}` : 'Continue'}</button>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GZ_METHODS.map((x) => (
          <button key={x.k} className={'gz-opt' + (method === x.k ? ' on' : '')} onClick={() => setMethod(x.k)}>
            <Ic n={x.icon} s={24} />
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{x.t}</span><span className="gz-cap gz-mute">{x.k === 'bank' ? 'To your personal wallet account' : x.d}</span></span>
            <span className="gz-radio"></span>
          </button>
        ))}
      </div>
    </FlowShell>
  );
  if (step === 'pay' && method === 'card') return (
    <FlowShell app={app} title="Enter your card PIN" sub={sub} prog={prog} onBack={back}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Adding {gzNaira(amt)} from {M.d}.</p>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 16, margin: '8px 0 28px' }}>{[0, 1, 2, 3].map((k) => <span key={k} style={{ width: 16, height: 16, borderRadius: '50%', background: k < pin.length ? 'var(--ink)' : 'transparent', border: '2px solid var(--ink)', transition: 'background 120ms var(--ease-out)' }}></span>)}</div>
      <PinPad onKey={(k) => setPin((q) => k === 'del' ? q.slice(0, -1) : (q + k).slice(0, 4))} />
    </FlowShell>
  );
  if (step === 'pay' && method === 'bank') return (
    <FlowShell app={app} title={`Send ${gzNaira(amt)}`} sub={sub} prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('working')}>I've sent it</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>This account belongs to your wallet. Any transfer to it tops up your balance.</p>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[['Bank', 'Moniepoint MFB'], ['Account name', 'Swipas Wallet / Tolu A.']].map(([k, v]) => <div key={k}><div className="gz-cap gz-mute">{k}</div><div style={{ fontWeight: 600, fontSize: 16 }}>{v}</div></div>)}
        <div className="gz-between" style={{ alignItems: 'center' }}>
          <div><div className="gz-cap gz-mute">Account number</div><div className="gz-display" style={{ fontSize: 24, letterSpacing: '1px' }}>6034 117 582</div></div>
          <button className="gz-btn outline" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={() => { navigator.clipboard && navigator.clipboard.writeText('6034117582').catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); }}><Ic n={copied ? 'check' : 'copy'} s={16} />{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    </FlowShell>
  );
  if (step === 'working') return (
    <FlowShell app={app} title="Adding money" sub={sub} prog={prog} onBack={back}>
      <GzWorking lines={[method === 'card' ? 'Charging ' + M.d : 'Matching your transfer', 'Adding ' + gzNaira(amt) + ' to your wallet']} onDone={() => { setTx(app.walletTx('topup', amt, method === 'card' ? 'Added by card' : 'Added by bank transfer', { method: method === 'card' ? 'Card · ' + M.d : 'Bank transfer' })); setStep('done'); }} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<><button className="gz-btn primary block" onClick={onExit}>Done</button>{tx && <button className="gz-btn block" onClick={() => app.setReceipt(gzTxReceipt(tx))}><Ic n="receipt" s={18} />View receipt</button>}</>}>
      <GzDone success icon="wallet" h={`${gzNaira(amt)} added`} p={`Your wallet balance is now ${gzNaira(app.wallet.bal)}.`} />
    </FlowShell>
  );
}

function WalletView({ app }) {
  const [add, setAdd] = useState(false), [bank, setBank] = useState(false), [acct, setAcct] = useState(undefined);
  const { bal, tx } = app.wallet;
  // Live: where this person's sales are paid (their payout bank account).
  useEffect(() => { if (GZ_LIVE && !bank && gzLive.me) gzSb().from('payout_accounts').select('bank_name,account_number,account_name').eq('user_id', gzLive.me.id).maybeSingle().then(({ data }) => setAcct(data || null)); }, [bank]);
  if (add) return <AddFunds app={app} onExit={() => setAdd(false)} />;
  if (bank) return <PayoutSheet app={app} onExit={() => setBank(false)} />;
  return (
    <AcctShell app={app} title="Wallet">
      <div style={{ background: 'var(--ink)', color: '#fff', borderRadius: 20, padding: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="gz-cap" style={{ color: 'rgba(255,255,255,.72)' }}>Available balance</span>
        <span className="gz-display" style={{ fontSize: 40, lineHeight: 1.1 }}>{gzNaira(bal)}</span>
        {!GZ_LIVE && <button className="gz-btn block" style={{ marginTop: 16, background: '#fff', color: 'var(--ink)' }} onClick={() => setAdd(true)}><Ic n="plus" s={18} />Add money</button>}
      </div>
      {GZ_LIVE && acct !== undefined && (
        <button className="gz-row" onClick={() => setBank(true)} style={{ ...acctCard, width: '100%', textAlign: 'left', gap: 12, marginTop: 12, cursor: 'pointer' }}>
          <Ic n="bank" s={22} />
          <div style={{ flex: 1, minWidth: 0 }}><div className="gz-sm" style={{ fontWeight: 600 }}>{acct ? acct.bank_name : 'Add a bank account'}</div><div className="gz-cap gz-mute">{acct ? `${acct.account_name} · ••••${acct.account_number.slice(-4)}. Your sales are paid here.` : 'Where we pay you when you sell something'}</div></div>
          <span className="gz-cap" style={{ fontWeight: 600 }}>{acct ? 'Change' : 'Add'}</span>
        </button>
      )}
      <div className="gz-row gz-cap gz-mute" style={{ gap: 8, margin: '14px 4px 0', alignItems: 'flex-start' }}><Ic n="info" s={16} style={{ flexShrink: 0 }} /><span>Use your wallet to secure escrow payments. Refunds come back here. Wallet money can't be withdrawn.</span></div>
      <div className="gz-label" style={{ margin: '24px 0 8px' }}>Activity</div>
      {tx.length === 0 ? <div className="gz-sm gz-mute">No activity yet.</div> : (
        <div style={{ ...acctCard, padding: '4px 16px' }}>
          {tx.map((x, i) => { const m = GZ_TX[x.type]; return (
            <button key={x.id} className="gz-row" onClick={() => app.setReceipt(gzTxReceipt(x))} style={{ width: '100%', textAlign: 'left', gap: 12, padding: '12px 0', borderTop: i ? '1px solid var(--hairline-light)' : 0, cursor: 'pointer' }}>
              <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Ic n={m.icon} s={18} /></span>
              <div style={{ flex: 1, minWidth: 0 }}><div className="gz-sm" style={{ fontWeight: 600 }}>{x.label}</div><div className="gz-cap gz-mute">{x.when}</div></div>
              <span className="gz-sm" style={{ fontWeight: 600, color: m.c, whiteSpace: 'nowrap' }}>{m.sign}{gzNaira(x.amt)}</span>
              <Ic n="caret-right" s={14} style={{ color: 'var(--stone)', flexShrink: 0 }} />
            </button>
          ); })}
        </div>
      )}
    </AcctShell>
  );
}
Object.assign(window, { WalletView });

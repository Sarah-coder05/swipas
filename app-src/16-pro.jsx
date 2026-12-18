// Swipas Pro: ₦3,000 a month (App Prototype design, 7 Dec 2026). Shared by the phone app and the web app.
// Live: plans are bought through /api/pro (wallet, or card through Paystack); see supabase/pro.sql.
const GZ_PRO_PRICE = 3000;
// Longer plans are cheaper per month.
const GZ_PRO_PLANS = [
  { k: 'm1', months: 1, label: '1 month', price: 3000, off: 0 },
  { k: 'm3', months: 3, label: '3 months', price: 8100, off: 10 },
  { k: 'm6', months: 6, label: '6 months', price: 14400, off: 20, best: true },
];
const gzProPlan = (k) => GZ_PRO_PLANS.find((x) => x.k === k) || GZ_PRO_PLANS[0];
const GZ_PRO_FEATURES = [
  { icon: 'seal-check', t: 'Pro verified badge', d: 'A Pro badge on your profile and listings, so buyers trust you.' },
  { icon: 'infinity', t: 'Unlimited listing timer', d: 'Choose to keep a listing up until it sells. No 24-hour countdown.' },
  { icon: 'bell-ringing', t: 'Priority listing notifications', d: 'Be first to hear when buyers request an item, so you can list it.' },
  { icon: 'lifebuoy', t: 'Priority dispute resolution', d: 'If a deal goes wrong, your case jumps the queue. Replies within 2 hours.' },
];
const gzProDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const gzIsPro = (app) => !!(app && app.acctState && app.acctState.pro);
// Wallet activity: Pro payments come out of the wallet.
GZ_TX.sub = { icon: 'crown-simple', c: 'var(--ink)', sign: '−' };

function ProBadge({ s = 'md' }) {
  const sm = s === 'sm';
  return <span className="gz-pro-badge" style={{ height: sm ? 20 : 24, fontSize: sm ? 11 : 12, padding: sm ? '0 7px 0 5px' : '0 9px 0 6px' }} title="Swipas Pro member"><Ic n="seal-check" fill s={sm ? 12 : 14} />PRO</span>;
}

// The card that sits on the profile (app and web). Opens the Pro page.
function ProPromo({ app, style }) {
  const pro = app.acctState.pro;
  if (pro) return (
    <button className="gz-pro-card on" style={style} onClick={() => app.setAcct('pro')}>
      <span className="gz-pro-ic"><Ic n="crown-simple" fill s={22} /></span>
      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 15 }}>Swipas Pro <ProBadge s="sm" /></span>
        <span className="gz-cap" style={{ color: 'rgba(255,255,255,.75)' }}>{gzProPlan(pro.plan).label + ' plan · '}{pro.auto ? 'Renews ' + gzProDate(pro.renews) : 'Ends ' + gzProDate(pro.renews)} · Manage plan</span>
      </span>
      <Ic n="caret-right" s={16} />
    </button>
  );
  return (
    <button className="gz-pro-card" style={style} onClick={() => app.setAcct('pro')}>
      <span className="gz-pro-ic"><Ic n="crown-simple" fill s={22} /></span>
      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>Go Pro from {gzNaira(2400)}/month</span>
        <span className="gz-cap" style={{ color: 'rgba(255,255,255,.75)' }}>Pro badge, no listing timer, priority alerts and disputes</span>
      </span>
      <span className="gz-pro-cta">See Pro</span>
    </button>
  );
}

function ProFeatureList({ on }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {GZ_PRO_FEATURES.map((x) => (
        <div key={x.t} className="gz-row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(73,79,223,.1)', color: 'var(--cobalt-500)' }}><Ic n={x.icon} fill={x.icon === 'seal-check'} s={22} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 15 }}>{x.t}{on && <Ic n="check-circle" fill s={16} style={{ color: 'var(--success)' }} />}</div>
            <div className="gz-cap gz-mute" style={{ lineHeight: 1.45 }}>{x.d}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// The Pro page: dark paywall in Swipas colours, with a plan picker.
function ProPaywall({ app, planK, setPlanK, onClose, onNext, onCode }) {
  const plan = gzProPlan(planK), full = GZ_PRO_PRICE * plan.months;
  const [info, setInfo] = useState(null);
  const ios = app.platform === 'ios';
  useEffect(() => { dispatchEvent(new CustomEvent('gz-dark-chrome', { detail: true })); return () => dispatchEvent(new CustomEvent('gz-dark-chrome', { detail: false })); }, []);
  return (
    <div className="gz-full gz-pw">
      <div className="gz-dream" aria-hidden="true">
        <span style={{ background: '#c3d0f4', width: 340, height: 220, left: -80, top: -40 }}></span>
        <span style={{ background: '#a9b2ee', width: 260, height: 200, right: -60, top: 10, animationDelay: '-5s' }}></span>
        <span style={{ background: '#b7a6ea', width: 170, height: 240, left: '46%', top: 40, animationDelay: '-9s' }}></span>
        <span className="streak" style={{ left: '30%', top: -20 }}></span>
        <span style={{ background: '#dfe6f8', width: 300, height: 140, left: -40, top: 190, animationDelay: '-3s' }}></span>
      </div>
      <div className="gz-row" style={{ padding: '8px 16px', justifyContent: 'flex-end', position: 'relative', zIndex: 2 }}>
        <button className="gz-iconbtn" onClick={onClose} aria-label="Close" style={{ color: '#fff', background: 'rgba(255,255,255,.12)' }}><Ic n="x" /></button>
      </div>
      <div className="gz-body" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ padding: '0 24px 28px', color: '#fff' }}>
          <div style={{ fontSize: 20, fontWeight: 600, color: 'rgba(255,255,255,.9)' }}>Upgrade to</div>
          <div className="gz-row" style={{ gap: 12, marginTop: GZ_XMAS ? 18 : 6, alignItems: 'center' }}>
            <GzLogo h={40} white />
            <span className="gz-pw-pill"><Ic n="seal-check" fill s={16} />PRO</span>
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.4, color: 'rgba(255,255,255,.92)', maxWidth: 300 }}>Sell faster, get trusted first and get help when you need it.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 32 }}>
            {GZ_PRO_FEATURES.map((x) => (
              <div key={x.t} style={{ display: 'grid', gridTemplateColumns: '48px minmax(0, 1fr)', columnGap: 14, rowGap: 4, alignItems: 'start' }}>
                <span aria-hidden="true" style={{ gridRow: 'span 2', width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(73,79,223,.45)', border: '1px solid rgba(255,255,255,.22)', color: '#fff' }}><Ic n={x.icon} fill s={24} /></span>
                <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{x.t}</div>
                <div style={{ gridColumn: 2, fontSize: 15, lineHeight: 1.4, color: 'rgba(255,255,255,.9)' }}>{x.d}</div>
              </div>
            ))}
          </div>
          <div className="gz-row" style={{ gap: 8, marginTop: 28, fontSize: 15, fontWeight: 600, color: '#fff' }}><Ic n="gift" fill s={18} />Save up to 20% on longer plans</div>
        </div>
      </div>
      <div className="gz-pw-sheet" style={{ paddingBottom: ios ? 34 : 16 }}>
        <div role="radiogroup" aria-label="Choose a plan" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {GZ_PRO_PLANS.map((x) => {
            const on = x.k === planK;
            return (
              <button key={x.k} role="radio" aria-checked={on} className={'gz-pw-plan' + (on ? ' on' : '')} onClick={() => setPlanK(x.k)}>
                {x.best && <span className="gz-pw-tag">Best value</span>}
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>{x.label}</span>
                <span className="gz-display" style={{ fontSize: 19, lineHeight: 1.1 }}>{gzNaira(Math.round(x.price / x.months))}</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>per month</span>
                <span className={'gz-pw-off' + (x.off ? '' : ' none')}>{x.off ? 'Save ' + x.off + '%' : 'Flexible'}</span>
              </button>
            );
          })}
        </div>
        <div className="gz-row" style={{ justifyContent: 'center', gap: 8, alignItems: 'baseline', margin: '16px 0 12px' }}>
          {plan.off > 0 && <s style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-tertiary)' }}>{gzNaira(full)}</s>}
          <span className="gz-display" style={{ fontSize: 28 }}>{gzNaira(plan.price)}</span>
          <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>/{plan.months === 1 ? 'month' : plan.label}</span>
        </div>
        <button className="gz-btn primary block" style={{ height: 56, fontSize: 17, background: 'var(--ink)', color: '#fff' }} onClick={onNext}>Upgrade</button>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 10 }}>
          <button className="gz-pw-link" onClick={() => setInfo('compare')}>Free vs Pro</button>
          <button className="gz-pw-link" onClick={() => setInfo('billing')}>How billing works</button>
        </div>
        {onCode && <button className="gz-btn block" style={{ marginTop: 10, height: 48, fontSize: 15 }} onClick={onCode}><Ic n="ticket" s={18} />Use promo code</button>}
      </div>
      {info && (
        <Sheet onClose={() => setInfo(null)}>{(close) => <div style={{ color: 'var(--ink)' }}>{info === 'compare' ? <>
          <div className="gz-display" style={{ fontSize: 22, marginBottom: 12 }}>Free vs Pro</div>
          <div className="gz-row gz-cap gz-mute" style={{ gap: 8, padding: '4px 0 2px' }}><span style={{ flex: 1.4 }}></span><span style={{ flex: 1, textAlign: 'right' }}>Free</span><span style={{ flex: 1, textAlign: 'right', fontWeight: 600, color: 'var(--cobalt-500)' }}>Pro</span></div>
          {[['Badge on profile and listings', 'Verified', 'Pro verified'], ['Listing timer', '24 hours', 'Until sold'], ['Buyer item requests', 'Standard', 'First to know'], ['Dispute replies', 'Within 24 hrs', 'Within 2 hrs']].map(([k, a, b]) => (
            <div key={k} className="gz-row" style={{ gap: 8, padding: '12px 0', borderTop: '1px solid var(--hairline-light)', fontSize: 14 }}>
              <span style={{ flex: 1.4, minWidth: 0 }}>{k}</span><span className="gz-mute" style={{ flex: 1, textAlign: 'right' }}>{a}</span><span style={{ flex: 1, textAlign: 'right', fontWeight: 600, color: 'var(--cobalt-500)' }}>{b}</span>
            </div>
          ))}
          <button className="gz-btn block" style={{ marginTop: 12 }} onClick={close}>Got it</button>
        </> : <>
          <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>How billing works</div>
          <p className="gz-sm gz-mute" style={{ margin: '0 0 18px', lineHeight: 1.45 }}>Swipas Pro is prepaid. You pay once for the plan you pick, and nothing else is charged until it renews.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[['calendar-check', 'Pay once for your plan', 'Pick 1, 3 or 6 months and pay the full amount today. Longer plans cost less per month.'], ['wallet', 'Wallet or card', 'Pay from your Swipas wallet balance or by card through Paystack. Your receipt is ready straight away.'], ['arrows-clockwise', 'Renews automatically', 'When your plan ends, we charge the same amount for the same length, so Pro never lapses.'], ['x-circle', 'Cancel any time', 'Turn off auto-renew in Profile › Swipas Pro. You keep Pro until your plan ends, with no extra charge.']].map(([i, h, t]) => (
              <div key={h} className="gz-row" style={{ gap: 12, alignItems: 'flex-start' }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(73,79,223,.1)', color: 'var(--cobalt-500)' }}><Ic n={i} s={20} /></span>
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{h}</span><span className="gz-sm gz-mute" style={{ lineHeight: 1.45 }}>{t}</span></span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 20, padding: '14px 16px', borderRadius: 16, background: 'var(--surface-soft)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="gz-cap gz-mute" style={{ fontWeight: 600 }}>Your selected plan</div>
            {[['Plan', 'Swipas Pro, ' + plan.label], ['Pay today', gzNaira(plan.price) + (plan.off ? ' (' + plan.off + '% off)' : '')], ['Renews on', gzProDate(Date.now() + plan.months * 30 * 864e5)]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
          </div>
          <button className="gz-btn block" style={{ marginTop: 16 }} onClick={close}>Got it</button>
        </>}</div>}</Sheet>
      )}
    </div>
  );
}


/* ── Live (phone app and app.swipas.com) ─────────────────────────────────── */
// The signed-in person's plan from the server, in the shape acctState.pro uses (null when not Pro).
const gzProFromSub = (x) => {
  if (!x || Date.parse(x.period_end) <= Date.now()) return null;
  return { since: Date.parse(x.since), renews: Date.parse(x.period_end), method: x.method, plan: x.plan, auto: x.auto, card: x.card_label || '', err: x.renew_error || '', trial: !!x.trial };
};
async function gzLivePro() {
  const r = await gzApi('pro/status');
  return r.ok ? gzProFromSub(r.sub) : undefined;   // undefined: couldn't check, keep what we had
}
const GZ_PRO_ERR = { wallet_too_low: 'Your wallet balance is too low for this plan.', not_configured: 'Swipas Pro isn\u2019t switched on yet. Try again later.', provider_error: 'Paystack didn\u2019t answer. Try again in a minute.', offline: 'No connection. Check your internet and try again.', not_pro: 'Your plan has already ended.' };
const gzProErr = (r) => GZ_PRO_ERR[r && r.error] || 'That didn\u2019t go through. Try again.';
/** Buys a plan for real. Resolves { ok, pro, tx } or { ok: false, msg }. */
async function gzLiveProBuy(app, plan, method) {
  const r = await gzApi('pro/start', { plan: plan.k, method, web: !!GZ_WEB });
  if (!r.ok) return { ok: false, msg: gzProErr(r) };
  if (method === 'card') {
    const res = await gzPaystackPopup(r.accessCode, r.url);
    if (res === 'away') return { ok: false, away: true };
    if (res !== 'paid') return { ok: false, msg: res === 'cancelled' ? 'Payment cancelled. Nothing was taken.' : 'The payment didn\u2019t go through. Try again.' };
  }
  // Wait (up to ~30 s) for the server to see the card payment; wallet payments are done already.
  let pay = r.payment, sub = null;
  for (let i = 0; i < 15; i++) {
    const st = await gzApi('pro/status?ref=' + encodeURIComponent(r.reference));
    if (st.ok) { sub = st.sub; pay = st.payment || pay; }
    if (pay && pay.status === 'paid') break;
    if (pay && pay.status === 'failed') return { ok: false, msg: 'The payment didn\u2019t go through. Try again.' };
    await new Promise((z) => setTimeout(z, 2000));
  }
  if (!pay || pay.status !== 'paid') return { ok: false, msg: 'Paystack is still confirming. Your Pro badge switches on as soon as it\u2019s confirmed.' };
  app.liveOffers();   // wallet balance and history
  const pro = gzProFromSub(sub);
  const tx = { id: 'p' + pay.id, type: 'sub', amt: pay.amount, label: 'Swipas Pro \u00b7 ' + plan.label, at: Date.parse(pay.paid_at || Date.now()), ref: pay.reference,
    method: pay.method === 'wallet' ? 'Swipas wallet' : 'Card \u00b7 ' + (pay.card_label || 'Paystack'), planLabel: 'Swipas Pro, ' + plan.label + (plan.off ? ' (' + plan.off + '% off)' : ''),
    period: gzProDate(Date.parse(pay.period_start)) + ' \u2013 ' + gzProDate(Date.parse(pay.period_end)) };
  return { ok: true, pro, tx };
}

/** Starts a free month with the person's welcome code: checks it, ₦50 card check in Paystack, then waits for it. */
const GZ_TRIAL_ERR = {
  bad_code: 'That code doesn’t match your account. Check the code in your welcome email.',
  code_used: 'You’ve already used your welcome code.',
  code_expired: 'This code has expired. Codes last 30 days from the welcome email.',
  already_pro: 'You already have Swipas Pro.',
  card_not_reusable: 'That card can’t be charged again for Pro. Try a different card. Your ₦50 is being refunded.',
  card_failed: 'The card check didn’t go through. Try again or use another card.',
};
async function gzLiveProTrial(code) {
  const r = await gzApi('pro/trial', { code: code.trim(), web: !!GZ_WEB });
  if (!r.ok) return { ok: false, msg: GZ_TRIAL_ERR[r.error] || gzProErr(r) };
  const res = await gzPaystackPopup(r.accessCode, r.url);
  if (res === 'away') return { ok: false, away: true };
  if (res !== 'paid') return { ok: false, msg: res === 'cancelled' ? 'Card check cancelled. Nothing was taken.' : GZ_TRIAL_ERR.card_failed };
  for (let i = 0; i < 15; i++) {
    const st = await gzApi('pro/trial?ref=' + encodeURIComponent(r.reference));
    if (st.ok && st.status === 'paid') return { ok: true, pro: gzProFromSub(st.sub) };
    if (st.ok && st.status === 'failed') return { ok: false, msg: GZ_TRIAL_ERR[st.error] || GZ_TRIAL_ERR.card_failed };
    await new Promise((z) => setTimeout(z, 2000));
  }
  return { ok: false, msg: 'Paystack is still confirming your card. Your free month starts as soon as it’s confirmed.' };
}
function ProView({ app }) {
  const { acctState: st, setAcctState, wallet, toast } = app;
  const [step, setStep] = useState(st.pro ? 'manage' : 'plan');
  const [planK, setPlanK] = useState('m3'), plan = gzProPlan(planK), full = GZ_PRO_PRICE * plan.months;
  const [method, setMethod] = useState('wallet');
  const [pin, setPin] = useState(''), [tx, setTx] = useState(null), [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const [code, setCode] = useState(''), [codeErr, setCodeErr] = useState('');
  const exit = () => app.setAcct(null);
  const order = ['plan', 'method', 'pay'], i = order.indexOf(step === 'working' ? 'pay' : step);
  const sub = i >= 0 ? (i + 1) + ' of 3' : '', prog = i >= 0 ? (i + 1) / 3 : 1;
  // Live: card payments go through Paystack's own checkout (no saved card in the app).
  const card = GZ_LIVE ? { d: st.pro && st.pro.card ? st.pro.card : 'Secure checkout by Paystack' } : GZ_METHODS.find((x) => x.k === 'card');
  const short = wallet.bal < plan.price;
  const nextDate = gzProDate(Date.now() + plan.months * 30 * 864e5);
  useEffect(() => { if (short && method === 'wallet') setMethod('card'); }, [short]);
  useEffect(() => { if (pin.length === 4) { const x = setTimeout(() => setStep('working'), 250); return () => clearTimeout(x); } }, [pin]);
  // Live: the real payment runs while the "Starting Swipas Pro" steps play.
  const job = useRef(null);
  useEffect(() => { if (GZ_LIVE && step === 'working' && !job.current) job.current = gzLiveProBuy(app, plan, method); }, [step]);

  const activate = async () => {
    if (GZ_LIVE) {
      const r = await job.current; job.current = null;
      if (!r.ok) { if (!r.away) { setErr(r.msg); setStep('method'); } return; }
      setTx(r.tx);
      if (r.pro) setAcctState((s) => ({ ...s, pro: r.pro })); else app.livePro();
      setStep('done');
      return;
    }
    const now = Date.now(), renews = now + plan.months * 30 * 864e5, label = 'Swipas Pro · ' + plan.label;
    const extra = { method: method === 'wallet' ? 'Swipas wallet' : 'Card · ' + card.d, planLabel: 'Swipas Pro, ' + plan.label + (plan.off ? ' (' + plan.off + '% off)' : ''), period: gzProDate(now) + ' – ' + gzProDate(renews), renews };
    const x = method === 'wallet' ? app.walletTx('sub', plan.price, label, extra) : { id: 'p' + now, type: 'sub', amt: plan.price, label, when: 'Today', at: now, ref: gzRef('PRO'), ...extra };
    setTx(x);
    setAcctState((s) => ({ ...s, pro: { since: now, renews, method, plan: plan.k, auto: true, ref: x && x.ref } }));
    setStep('done');
  };
  // Auto-renew on or off (cancel keeps Pro until the paid period ends).
  const setAuto = async (on, close) => {
    if (GZ_LIVE) {
      setBusy(true); const r = await gzApi('pro/auto', { on }); setBusy(false);
      if (!r.ok) { toast({ msg: gzProErr(r), icon: 'warning-circle' }); return; }
      setAcctState((s) => ({ ...s, pro: gzProFromSub(r.sub) }));
    } else setAcctState((s) => ({ ...s, pro: { ...s.pro, auto: on } }));
    toast(on ? { msg: 'Auto-renew is back on', icon: 'arrow-clockwise' } : { msg: 'Pro cancelled. It stays on until ' + gzProDate(st.pro.renews), icon: 'calendar-x' });
    if (close) close();
  };

  if (step === 'plan') return <ProPaywall app={app} planK={planK} setPlanK={setPlanK} onClose={exit} onNext={() => { setErr(''); setStep('method'); }} onCode={() => { setCodeErr(''); setStep('code'); }} />;

  // Promo code: the person's own welcome code gives a free month (card needed; ₦3,000 a month after).
  // Same end as the server (supabase/pro-trial.sql): 07:00 UTC, when the daily job charges, on the day a month from now.
  const trialEndAt = (() => { const d = new Date(Date.now() + 31 * 864e5); d.setUTCHours(7, 0, 0, 0); return +d; })();
  const trialEnd = gzProDate(trialEndAt), codeOk = /^\s*SW-?[A-Z0-9]{5}\s*$/i.test(code);
  const useCode = async () => {
    setCodeErr('');
    if (!GZ_LIVE) {
      const now = Date.now();
      setAcctState((s) => ({ ...s, pro: { since: now, renews: trialEndAt, method: 'card', plan: 'm1', auto: true, card: 'Visa ·· 4081', trial: true } }));
      setStep('codedone'); return;
    }
    setBusy(true);
    const r = await gzLiveProTrial(code);
    setBusy(false);
    if (r.away) return;
    if (!r.ok) { setCodeErr(r.msg); return; }
    setAcctState((s) => ({ ...s, pro: r.pro }));
    setStep('codedone');
  };
  if (step === 'code') return (
    <FlowShell app={app} title="Use promo code" sub="" prog={1} onBack={() => setStep('plan')} foot={<button className="gz-btn primary block" disabled={!codeOk || busy} onClick={useCode}>{busy ? 'Checking…' : 'Add card and start free month'}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Enter the code from your welcome email for a free month of Swipas Pro. It only works on your account.</p>
      <label className="gz-label" htmlFor="gz-pro-code">Promo code</label>
      <input id="gz-pro-code" className="gz-input" style={{ marginTop: 8, textTransform: 'uppercase', letterSpacing: 2, fontWeight: 600, borderColor: codeErr ? 'var(--danger-text)' : undefined }} autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={9} placeholder="SW-7K3QX"
        value={code} onChange={(e) => { setCode(e.target.value.replace(/\s/g, '').toUpperCase()); setCodeErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && codeOk && !busy) useCode(); }} aria-invalid={!!codeErr} aria-describedby={codeErr ? 'gz-pro-code-err' : undefined} />
      {codeErr && <div id="gz-pro-code-err" role="alert" className="gz-cap" style={{ color: 'var(--danger-text)', marginTop: 8 }}>{codeErr}</div>}
      <div style={{ ...acctCard, marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Free month', 'Today – ' + trialEnd], ['Card check', gzNaira(50) + ', refunded straight away'], ['After that', gzNaira(GZ_PRO_PRICE) + ' a month until you cancel'], ['Reminder', 'Email 3 days before you pay']].map(([k, v]) => <div key={k} className="gz-between gz-sm" style={{ gap: 12 }}><span className="gz-mute">{k}</span><span style={{ fontWeight: 600, textAlign: 'right' }}>{v}</span></div>)}
      </div>
      <p className="gz-cap gz-mute" style={{ margin: '16px 0 0' }}>Cancel any time before {trialEnd} from this screen and you won’t be charged. By starting, you agree to the <a href="https://www.swipas.com/policies" target="_blank" rel="noopener" style={{ color: 'inherit', textDecoration: 'underline' }}>Swipas Pro terms</a>.</p>
      {GZ_LIVE && <div className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', gap: 6, marginTop: 20 }}><Ic n="lock-simple" s={14} />Card details go to Paystack, never to Swipas</div>}
    </FlowShell>
  );
  if (step === 'codedone') return (
    <FlowShell app={app} sub="" prog={1} onBack={exit} foot={<>
      <button className="gz-btn primary block" onClick={() => { exit(); app.setTab('sell'); }}>List an item with no timer</button>
      <button className="gz-btn block" onClick={() => setStep('manage')}>Manage plan</button>
    </>}>
      <GzDone success icon="crown-simple" h="Your free month has started" p={`Pro is on until ${gzProDate(st.pro ? st.pro.renews : Date.now() + 30 * 864e5)}. We’ll email you 3 days before your first ${gzNaira(GZ_PRO_PRICE)} payment. The ${gzNaira(50)} card check is on its way back to you.`}>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}><span className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 17 }}>{GZ_ME.name}<ProBadge /></span></div>
      </GzDone>
    </FlowShell>
  );

  if (step === 'method') return (
    <FlowShell app={app} title="How do you want to pay?" sub={sub} prog={prog} onBack={() => setStep('plan')} foot={<button className="gz-btn primary block" disabled={method === 'wallet' && short} onClick={() => { setPin(''); setErr(''); setStep(GZ_LIVE && method === 'card' ? 'working' : 'pay'); }}>Continue</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>{gzNaira(plan.price)} today for {plan.label} of Pro. It renews every {plan.months === 1 ? 'month' : plan.label} until you cancel.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className={'gz-opt' + (method === 'wallet' ? ' on' : '')} onClick={() => setMethod('wallet')} disabled={short} style={short ? { opacity: 0.55 } : undefined}>
          <Ic n="wallet" s={24} />
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>Swipas wallet</span><span className="gz-cap gz-mute">{short ? `Balance ${gzNaira(wallet.bal)}. Not enough for Pro.` : `Balance ${gzNaira(wallet.bal)}`}</span></span>
          <span className="gz-radio"></span>
        </button>
        <button className={'gz-opt' + (method === 'card' ? ' on' : '')} onClick={() => setMethod('card')}>
          <Ic n="credit-card" s={24} />
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>Card</span><span className="gz-cap gz-mute">{card.d}</span></span>
          <span className="gz-radio"></span>
        </button>
      </div>
      {err && <div className="gz-cap" role="alert" style={{ color: 'var(--danger-text)', marginTop: 16 }}>{err}</div>}
      <div style={{ ...acctCard, marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Plan', 'Swipas Pro, ' + plan.label], ...(plan.off ? [['You save', gzNaira(full - plan.price) + ' (' + plan.off + '% off)']] : []), ['Starts', 'Today'], ['Next payment', nextDate]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
        <div className="gz-between" style={{ borderTop: '1px solid var(--hairline-light)', paddingTop: 10 }}><span style={{ fontWeight: 600 }}>Due today</span><span className="gz-display" style={{ fontSize: 20 }}>{gzNaira(plan.price)}</span></div>
      </div>
      {GZ_LIVE && method === 'card' && <div className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', gap: 6, marginTop: 20 }}><Ic n="lock-simple" s={14} />Card details go to Paystack, never to Swipas</div>}
    </FlowShell>
  );

  if (step === 'pay' && method === 'card') return (
    <FlowShell app={app} title="Enter your card PIN" sub={sub} prog={prog} onBack={() => setStep('method')}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Paying {gzNaira(plan.price)} for {plan.label} of Swipas Pro from {card.d}.</p>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 16, margin: '8px 0 28px' }}>{[0, 1, 2, 3].map((k) => <span key={k} style={{ width: 16, height: 16, borderRadius: '50%', background: k < pin.length ? 'var(--ink)' : 'transparent', border: '2px solid var(--ink)', transition: 'background 120ms var(--ease-out)' }}></span>)}</div>
      <PinPad onKey={(k) => setPin((q) => k === 'del' ? q.slice(0, -1) : (q + k).slice(0, 4))} />
    </FlowShell>
  );

  if (step === 'pay') return (
    <FlowShell app={app} title="Confirm payment" sub={sub} prog={prog} onBack={() => setStep('method')} foot={<SwipeToPay label={`Swipe to pay ${gzNaira(plan.price)}`} onDone={() => setStep('working')} />}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>We'll take {gzNaira(plan.price)} from your Swipas wallet now, and again when your plan renews on {nextDate}.</p>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Wallet balance', gzNaira(wallet.bal)], ['Swipas Pro', '−' + gzNaira(plan.price)], ['Balance after', gzNaira(wallet.bal - plan.price)]].map(([k, v], n) => <div key={k} className="gz-between gz-sm" style={n === 2 ? { borderTop: '1px solid var(--hairline-light)', paddingTop: 10 } : undefined}><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
      </div>
    </FlowShell>
  );

  if (step === 'working') return (
    <FlowShell app={app} title="Starting Swipas Pro" sub={sub} prog={prog} onBack={() => {}}>
      <GzWorking lines={[method === 'card' ? (GZ_LIVE ? 'Paying by card with Paystack' : 'Charging ' + card.d) : 'Paying from your wallet', 'Adding your Pro badge', 'Switching on Pro features']} onDone={activate} />
    </FlowShell>
  );

  if (step === 'done') return (
    <FlowShell app={app} sub="" prog={1} onBack={exit} foot={<>
      <button className="gz-btn primary block" onClick={() => { exit(); app.setTab('sell'); }}>List an item with no timer</button>
      <button className="gz-btn block" onClick={() => setStep('manage')}>Manage plan</button>
      {tx && <button className="gz-btn block" onClick={() => app.setReceipt(gzTxReceipt(tx))}><Ic n="receipt" s={18} />View receipt</button>}
    </>}>
      <GzDone success icon="crown-simple" h="You're Pro now" p={`Your Pro badge is live and all four features are on. Next payment ${gzProDate(st.pro ? st.pro.renews : Date.now() + 30 * 864e5)}.`}>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}><span className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 17 }}>{GZ_ME.name}<ProBadge /></span></div>
      </GzDone>
    </FlowShell>
  );

  // manage
  const p = st.pro;
  if (!p) return null;
  const paidWith = p.method === 'wallet' ? 'Swipas wallet' : 'Card · ' + (GZ_LIVE ? p.card || 'Paystack' : card.d);
  return (
    <AcctShell app={app} title="Swipas Pro">
      <div className="gz-pro-hero" style={{ padding: 20 }}>
        <div className="gz-between" style={{ alignItems: 'center' }}><span className="gz-pro-ic"><Ic n="crown-simple" fill s={22} /></span><ProBadge /></div>
        <div className="gz-display" style={{ fontSize: 22, marginTop: 12 }}>{p.trial ? (p.auto ? 'Your free month' : 'Your free month is ending') : p.auto ? 'Your plan is active' : 'Your plan is ending'}</div>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,.8)', marginTop: 2 }}>{p.trial && p.auto ? `Free until ${gzProDate(p.renews)}, then ${gzNaira(GZ_PRO_PRICE)} a month` : p.auto ? `${gzProPlan(p.plan).label} · ${gzNaira(gzProPlan(p.plan).price)} renews ${gzProDate(p.renews)}` : `Pro stays on until ${gzProDate(p.renews)}`}</div>
      </div>
      {p.err && p.auto && <div className="gz-row gz-cap" role="alert" style={{ gap: 8, alignItems: 'flex-start', marginTop: 12, padding: 14, borderRadius: 16, background: 'var(--surface-soft)' }}><Ic n="warning-circle" s={18} style={{ flexShrink: 0, color: 'var(--danger-text)' }} /><span>We couldn't renew your plan: {p.err}. We'll try again, or pay now from the Pro page.</span></div>}
      {p.trial && p.auto && p.renews - Date.now() < 3 * 864e5 && <div className="gz-row gz-cap" role="status" style={{ gap: 8, alignItems: 'flex-start', marginTop: 12, padding: 14, borderRadius: 16, background: 'var(--surface-soft)' }}><Ic n="calendar-dots" s={18} style={{ flexShrink: 0 }} /><span>Your free month ends on {gzProDate(p.renews)}. We’ll charge {gzNaira(GZ_PRO_PRICE)} to {p.card || 'your card'} that day. Cancel before then and you won’t be charged.</span></div>}
      <div className="gz-label" style={{ margin: '24px 0 14px' }}>Your Pro features</div>
      <ProFeatureList on />
      <div className="gz-label" style={{ margin: '28px 0 8px' }}>Billing</div>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Plan', 'Swipas Pro, ' + (p.trial ? 'free month' : gzProPlan(p.plan).label)], ['Member since', gzProDate(p.since)], [p.trial ? 'Card on file' : 'Paid with', paidWith], [p.auto ? (p.trial ? 'First payment' : 'Next payment') : 'Ends', (p.auto && p.trial ? gzNaira(GZ_PRO_PRICE) + ' on ' : '') + gzProDate(p.renews)]].map(([k, v]) => <div key={k} className="gz-between gz-sm"><span className="gz-mute">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>)}
      </div>
      <div className="gz-between" style={{ ...acctCard, marginTop: 8, alignItems: 'center' }}>
        <div><div style={{ fontWeight: 600, fontSize: 15 }}>Auto-renew</div><div className="gz-cap gz-mute">{p.auto ? 'Renews every ' + (gzProPlan(p.plan).months === 1 ? 'month' : gzProPlan(p.plan).label) + ' so Pro never lapses' : 'Off. Pro ends on ' + gzProDate(p.renews)}</div></div>
        <button className={'gz-toggle' + (p.auto ? ' on' : '')} role="switch" aria-checked={p.auto} aria-label="Auto-renew" disabled={busy} onClick={() => { if (p.auto) setAsk(true); else setAuto(true); }}></button>
      </div>
      {p.auto && <button className="gz-btn outline block" style={{ marginTop: 24, color: 'var(--danger)' }} onClick={() => setAsk(true)}>Cancel Pro</button>}
      {ask && (
        <Sheet onClose={() => setAsk(false)}>{(close) => <>
          <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
            <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>Cancel Swipas Pro?</div>
            <div className="gz-sm gz-mute" style={{ marginBottom: 20 }}>You keep Pro until {gzProDate(p.renews)}{p.trial ? ' and you won’t be charged' : ''}. After that your badge goes and your listings get the 24-hour timer again.</div>
          </div>
          <button className="gz-btn block" disabled={busy} style={{ height: 56, fontSize: 17, background: 'var(--danger)', color: '#fff' }} onClick={() => setAuto(false, close)}>Cancel Pro</button>
          <button className="gz-btn block" style={{ marginTop: 6, height: 52, fontSize: 16 }} onClick={close}>Keep Pro</button>
        </>}</Sheet>
      )}
    </AcctShell>
  );
}

Object.assign(window, { GZ_PRO_PRICE, GZ_PRO_PLANS, gzProPlan, ProPaywall, GZ_PRO_FEATURES, ProBadge, ProPromo, ProView, gzIsPro, gzProDate, gzLivePro, gzProFromSub });

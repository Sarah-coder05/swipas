// Live payments (like 21-live.jsx): escrow held by Pandascrow (or Paystack for the older setup,
// with the Swipas wallet for its refunds), and the seller's payout bank account. The server
// routes are /api/pay/*; the money rules are in supabase/payments-setup.sql and pandascrow.sql.

/** The Swipas loader, sized for buttons. */
function GzLogoSpin({ s = 18 }) {
  return (
    <svg className="gz-logospin" viewBox="110 72 272 304" width={s} height={s} fill="currentColor" aria-hidden="true">
      <path className="a" d="M117.132,79.627l74.819,0l89.125,93.435l-93.787,97.945l-75.728,0l94.316,-97.945l-88.745,-93.435Z" />
      <path className="b" d="M373.945,176.081l-74.962,-0.123l-90.262,91.696l92.581,100.142l75.723,-0.129l-93.11,-99.093l90.03,-92.494Z" fillOpacity="0.59" />
    </svg>
  );
}
const gzBusy = (label) => <span className="gz-row" style={{ gap: 8, justifyContent: 'center' }}><GzLogoSpin />{label}</span>;

/* ── Talking to the server ───────────────────────────────────────────────── */
async function gzApi(path, body) {
  try {
    const { data } = await gzSb().auth.getSession();
    const token = data.session && data.session.access_token;
    if (!token) return { ok: false, error: 'unauthorized' };
    const r = await fetch(GZ_API + '/api/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: 'Bearer ' + token, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return await r.json().catch(() => ({ ok: false, error: 'server_error' }));
  } catch (_) { return { ok: false, error: 'offline' }; }
}
const gzPayApi = (path, body) => gzApi('pay/' + path, body);

/** Who holds the money for new payments: 'pandascrow', 'paystack' or null (not switched on). */
let gzPayProv = null;
function gzPayProvider() {
  if (!gzPayProv) gzPayProv = fetch(GZ_API + '/api/pay/config').then((r) => r.json()).then((j) => j.provider || null).catch(() => { gzPayProv = null; return null; });
  return gzPayProv;
}
function useGzPayProvider() {
  const [p, setP] = useState(undefined);
  useEffect(() => { let on = true; gzPayProvider().then((x) => on && setP(x)); return () => { on = false; }; }, []);
  return p;
}
/** The signed-in person's payout bank account ({ account_name, bank_name }), or null. */
function useGzMyBank(tick) {
  const [b, setB] = useState(undefined);
  useEffect(() => {
    const me = gzLive.me; if (!me) { setB(null); return; }
    gzSb().from('payout_accounts').select('account_name,bank_name').eq('user_id', me.id).maybeSingle().then(({ data }) => setB(data || null));
  }, [tick]);
  return b;
}

/* ── Deleting the account (Google Play requires it; supabase/account-delete.sql) ── */
const gzAccountCheck = () => gzApi('account/delete');
async function gzAccountDelete() {
  const r = await gzApi('account/delete', {});
  if (r.ok) { try { await gzSb().auth.signOut(); } catch (_) {} gzLive.me = null; gzLive.profile = null; }
  return r;
}
const GZ_PAY_ERR = {
  offline: 'No connection. Check your internet and try again.',
  not_configured: 'Payments are not switched on yet. Try again later.',
  not_ready: 'Pick a meetup spot and time first.',
  price_locked: 'The price can’t change while a deal is in progress.',
  already_paid: 'This deal is already paid for.',
  wallet_too_low: 'Your wallet balance is too low for this.',
  not_held: 'This payment has already been closed.',
  not_allowed: 'You can’t do that on this deal.',
  bad_amount: 'That amount isn’t allowed.',
  account_not_found: 'We couldn’t find that account. Check the number and bank.',
  paystack_error: 'Paystack didn’t answer. Try again in a minute.',
  provider_error: 'The payment service didn’t answer. Try again in a minute.',
  seller_no_bank: 'The seller hasn’t added a bank account yet, so they can’t be paid. We’ve shown them how. Try again soon.',
  bad_code: 'That code isn’t right. Check the latest code from Pandascrow (email or SMS) and try again.',
  update_app: 'Payments have changed. Update Swipas and try again.',
  below_min: 'Escrow starts at ₦5,000, so this deal can’t be paid through Swipas. Agree a price of ₦5,000 or more with the seller.',
  own_email: 'This email is the one Swipas uses with Pandascrow, so it can’t be the buyer. Buy from an account with a different email.',
  pandascrow_handles: 'Pandascrow is handling this one. Follow it in the Pandascrow dashboard.',
};
const gzPayErr = (r) => GZ_PAY_ERR[r && r.error] || 'That didn’t go through. Try again.';

const GZ_PAY_COLS = 'id,offer_id,amount,method,reference,status,handed_over_at,released_amount,fee,seller_amount,refunded_amount,payout_status,created_at';
/** Latest payment for each offer (ignoring checkouts that were replaced). */
async function gzLivePayments(offerIds) {
  if (!offerIds.length) return {};
  // Name the columns: the app may not read payments.access_code, so select('*') is refused.
  const { data, error } = await gzSb().from('payments').select(GZ_PAY_COLS).in('offer_id', offerIds).neq('status', 'expired').order('created_at', { ascending: false });
  if (error) console.warn('payments', error.message);
  const by = {};
  (data || []).forEach((p) => { if (!by[p.offer_id]) by[p.offer_id] = p; });
  // A Paystack checkout still waiting: ask the server to check with Paystack (the chat updates
  // by itself when the payment changes).
  Object.values(by).forEach((p) => {
    if (p.status === 'pending' && (p.method === 'paystack' || p.method === 'pandascrow') && !gzPayChecked[p.reference]) {
      gzPayChecked[p.reference] = true;
      gzPayApi('status?ref=' + encodeURIComponent(p.reference));
    }
  });
  return by;
}
const gzPayChecked = {};
/** Checkouts opened in the last 15 minutes count as "being confirmed"; older ones were abandoned. */
const gzPayRecent = (p) => Date.now() - Date.parse(p.created_at) < 15 * 60e3;
/** The shape the chat screens already use for escrow (t.escrow). */
function gzLiveEscrow(p) {
  if (!p) return null;
  if (p.status === 'pending') return p.method !== 'wallet' && gzPayRecent(p) ? { id: p.id, amt: p.amount, ref: p.reference, method: p.method, state: 'confirming' } : null;
  return {
    id: p.id, amt: p.amount, ref: p.reference, method: p.method,
    state: { held: 'held', disputed: 'disputed', released: 'released', refunded: 'refunded' }[p.status],
    handedOver: p.handed_over_at ? Date.parse(p.handed_over_at) : null,
    released: p.released_amount, refund: p.refunded_amount, sellerGets: p.seller_amount, fee: p.fee, payout: p.payout_status,
  };
}

/** Wallet balance and history, in the shape WalletView expects. */
async function gzLiveWallet() {
  const me = gzLive.me; if (!me) return null;
  const [{ data: w }, { data: tx }] = await Promise.all([
    gzSb().from('wallets').select('balance').eq('user_id', me.id).maybeSingle(),
    gzSb().from('wallet_tx').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(100),
  ]);
  return {
    bal: (w && w.balance) || 0,
    tx: (tx || []).map((x) => ({
      id: 'w' + x.id, type: x.kind === 'escrow' ? 'escrow' : x.kind === 'refund' ? 'refund' : x.kind === 'sub' ? 'sub' : 'topup', amt: Math.abs(x.amount), label: x.note || 'Wallet',
      at: Date.parse(x.created_at), when: new Date(x.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      status: x.kind === 'escrow' ? 'Held in escrow' : x.kind === 'refund' ? 'Refunded to wallet' : x.kind === 'sub' ? 'Paid' : 'Added', ref: 'TX-' + x.id,
      ...(x.kind === 'sub' ? { planLabel: x.note.replace('Swipas Pro · ', 'Swipas Pro, '), method: 'Swipas wallet' } : {}),
    })),
  };
}

/** Opens Paystack's checkout over the app. Resolves 'paid', 'cancelled' or 'failed'. */
let gzPaystackJs = null;
function gzPaystackPopup(accessCode, url) {
  if (!gzPaystackJs) {
    gzPaystackJs = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://js.paystack.co/v2/inline.js';
      s.onload = () => res(window.PaystackPop); s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  return gzPaystackJs.then((PP) => new Promise((res) => {
    const pop = new PP();
    pop.resumeTransaction(accessCode, { onSuccess: () => res('paid'), onCancel: () => res('cancelled'), onError: () => res('failed') });
  })).catch(() => {
    // Couldn't load the popup: open Paystack's checkout page instead (it comes back to /pay/done).
    gzPaystackJs = null;
    location.href = url;
    return 'away';
  });
}

/** Waits (up to ~30 s) for the server to see the money. */
async function gzWaitHeld(ref) {
  for (let i = 0; i < 15; i++) {
    const r = await gzPayApi('status?ref=' + encodeURIComponent(ref));
    if (r.ok && r.payment && r.payment.status !== 'pending') return r.payment.status;
    await new Promise((z) => setTimeout(z, 2000));
  }
  return 'pending';
}

/* ── Buyer: pay into escrow to book the meetup (design 10) ───────────────── */
// The meetup is only booked once the money is secured; the seller hears about both together.
function LiveFund({ app, t, it, s, meet, onExit }) {
  const fn = s.name.split(' ')[0], amt = t.deal, m = meet || t.meet, bal = app.wallet.bal, canW = bal >= amt;
  const prov = useGzPayProvider(), pzd = prov === 'pandascrow';
  const [step, setStep] = useState('intro'), [method, setMethod] = useState(canW ? 'wallet' : 'paystack'), [err, setErr] = useState(''), [ref, setRef] = useState('');
  useEffect(() => { if (pzd) setMethod('pandascrow'); }, [pzd]);
  const order = ['intro', 'method', 'done'], i = Math.max(0, order.indexOf(step === 'working' ? 'method' : step));
  const prog = i / 2, sub = step === 'done' ? '' : (i + 1) + ' of 2';
  const METHODS = pzd ? [
    { k: 'pandascrow', t: 'Card, bank transfer or USSD', d: 'Secure checkout by Pandascrow, a licensed escrow service', icon: 'credit-card' },
  ] : [
    { k: 'paystack', t: 'Card, bank transfer or USSD', d: 'Secure checkout by Paystack', icon: 'credit-card' },
    { k: 'wallet', t: 'Swipas wallet', d: canW ? `Balance ${gzNaira(bal)}` : `Balance ${gzNaira(bal)}. Not enough for this`, icon: 'wallet', off: !canW },
  ];
  async function go() {
    setErr(''); setStep('working');
    const r = await gzPayApi('start', { offerId: t.id, method, spot: m && m.spot, when: m && m.when, web: !!GZ_WEB });
    // A refused start may still have left a payment row for a moment: refresh so nobody sees it as paying.
    if (!r.ok) { setErr(gzPayErr(r)); setStep('method'); app.liveOffers(); return; }
    if (r.reference) setRef(r.reference);
    // Pandascrow's checkout is its own page; it comes back to /pay/done, then to Swipas.
    if (method === 'pandascrow') { location.href = r.url; return; }
    if (method === 'paystack') {
      const res = await gzPaystackPopup(r.accessCode, r.url);
      if (res === 'away') return;
      if (res !== 'paid') { setErr(res === 'cancelled' ? 'Payment cancelled. Nothing was taken.' : 'The payment didn’t go through. Try again.'); setStep('method'); return; }
      const st = await gzWaitHeld(r.reference);
      if (st === 'pending') { app.toast({ msg: 'Paystack is still confirming. We’ll update the chat when it’s secured.', icon: 'clock' }); app.liveOffers(); onExit(); return; }
    }
    app.liveOffers();
    setStep('done');
  }
  if (step === 'intro') return (
    <FlowShell app={app} title="Pay into escrow to book" sub={sub} prog={prog} onBack={onExit} foot={<SwipeToPay label={`Swipe to secure ${gzNaira(amt)}`} onDone={() => setStep('method')} />}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Your inspection with {fn}{m ? ` at ${m.spot}, ${m.when.toLowerCase()}` : ''} is booked once this payment is secured. {fn} isn't paid until you inspect and release it.</p>
      <div className="gz-row" style={{ gap: 12, padding: 12, borderRadius: 16, border: '1px solid var(--hairline-light)', marginBottom: 20 }}>
        <Thumb item={it} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{it.title}</div><div className="gz-cap gz-mute">{m ? `${m.spot} · ${m.when}` : ''}</div></div>
        <div className="gz-display" style={{ fontSize: 20 }}>{gzNaira(amt)}</div>
      </div>
      <EscrowSteps at={0} />
      <div className="gz-row gz-cap" style={{ gap: 8, marginTop: 20, alignItems: 'flex-start', ...acctCard, padding: 14 }}><Ic n={pzd ? 'shield-check' : 'wallet'} s={18} style={{ flexShrink: 0 }} /><span>{pzd ? `Your money is held by Pandascrow, a licensed escrow service, not by ${fn} or Swipas. If the item isn't right or ${fn} doesn't show, you walk away and Pandascrow refunds you after a quick review.` : `If the item isn't right or ${fn} doesn't show, you walk away and the full ${gzNaira(amt)} goes to your Swipas wallet, ready for your next buy.`}</span></div>
    </FlowShell>
  );
  if (step === 'method' || step === 'working') return (
    <FlowShell app={app} title="How do you want to pay?" sub={sub} prog={prog} onBack={() => step === 'method' && setStep('intro')}
      foot={<button className="gz-btn primary block" disabled={step === 'working' || prov === undefined} onClick={go}>{step === 'working' ? gzBusy(pzd ? 'Opening checkout' : 'Securing') : `Secure ${gzNaira(amt)}`}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>{pzd ? `The money is held by Pandascrow, not by ${fn}.` : `The money goes to Swipas escrow, not to ${fn}.`}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {METHODS.map((x) => (
          <button key={x.k} className={'gz-opt' + (method === x.k ? ' on' : '')} disabled={x.off || step === 'working'} style={x.off ? { opacity: 0.5 } : undefined} onClick={() => !x.off && setMethod(x.k)}>
            <Ic n={x.icon} s={24} />
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{x.t}</span><span className="gz-cap gz-mute">{x.d}</span></span>
            <span className="gz-radio"></span>
          </button>
        ))}
      </div>
      {err && <div className="gz-cap" role="alert" style={{ color: 'var(--danger-text)', marginTop: 16 }}>{err}</div>}
      <div className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', gap: 6, marginTop: 20 }}><Ic n="lock-simple" s={14} />Card details go to {pzd ? 'Pandascrow' : 'Paystack'}, never to Swipas</div>
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<button className="gz-btn primary block" onClick={onExit}>Back to chat</button>}>
      <GzDone success icon="shield-check" h="Inspection booked" p={`${gzNaira(amt)} is secured in escrow until you confirm you've received the item. ${fn} has been told to meet you${m ? ` at ${m.spot}, ${m.when.toLowerCase()}` : ''}.`}>
        <div style={{ ...acctCard, textAlign: 'left', marginTop: 24 }}><EscrowSteps at={1} /></div>
        {ref && <div className="gz-cap gz-mute" style={{ marginTop: 12 }}>Reference {ref}</div>}
      </GzDone>
    </FlowShell>
  );
}

/* ── Seller: what's happening with the money ─────────────────────────────── */
function LiveSellerPay({ app, t, s }) {
  const fn = s.name.split(' ')[0], e = t.escrow, pzd = e ? e.method === 'pandascrow' : false;
  const [busy, setBusy] = useState(false), [bank, setBank] = useState(false), [off, setOff] = useState(false), [tick, setTick] = useState(0);
  const prov = useGzPayProvider(), myBank = useGzMyBank(tick);
  const needBank = prov === 'pandascrow' && myBank === null && t.raw === 'accepted' && (!e || e.state === 'confirming');
  const call = async (path, body, ok) => { setBusy(true); const r = await gzPayApi(path, body); setBusy(false); app.toast(r.ok ? { msg: ok, icon: 'check-circle' } : { msg: gzPayErr(r), icon: 'warning-circle' }); app.liveOffers(); return r.ok; };
  const box = { display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 16, background: 'var(--surface-soft)', marginTop: 8 };
  let body;
  if (needBank) body = <>
    <div className="gz-row gz-cap" style={{ gap: 8, alignItems: 'flex-start' }}><Ic n="bank" s={18} style={{ flexShrink: 0 }} /><span>Add the bank account you want to be paid into. {fn} can't pay into escrow until you do.</span></div>
    <button className="gz-btn primary" onClick={() => setBank(true)}>Add bank account</button>
  </>;
  else if ((!e || e.state === 'confirming') && t.raw === 'accepted') body = <div className="gz-row gz-cap" style={{ gap: 8, alignItems: 'flex-start' }}>{e ? <GzLogoSpin s={18} /> : <Ic n="clock" s={18} style={{ flexShrink: 0 }} />}<span>{e ? `${fn} is paying ${gzNaira(e.amt)} now. It's being confirmed.` : `Waiting for ${fn} to secure the payment in escrow.`} Don't hand anything over until you see "secured" here.</span></div>;
  else if (e && e.state === 'held') body = <>
    <div className="gz-row" style={{ gap: 10, alignItems: 'flex-start' }}><Ic n="shield-check" fill s={20} style={{ color: 'var(--success)', flexShrink: 0 }} /><div><div className="gz-sm" style={{ fontWeight: 600 }}>{gzNaira(e.amt)} secured in escrow</div><div className="gz-cap gz-mute">{pzd ? (e.handedOver ? `You handed it over. ${fn} releases it with the code Pandascrow sent them. If they report a problem, Pandascrow looks into it. If they go quiet, email support@swipas.com and we'll take it to Pandascrow.` : `Held by Pandascrow. ${fn} checks the item at the meetup and releases it to you.${e.sellerGets ? ` You get ${gzNaira(e.sellerGets)} after fees, straight to your bank.` : ''}`) : e.handedOver ? `You handed it over. ${fn} has until ${new Date(e.handedOver + 864e5).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} to release it or report a problem, then it's released to you automatically.` : `${fn} checks the item at the meetup and releases it to you. You get ${gzNaira(e.amt - gzFee(e.amt))} after the Swipas fee.`}</div></div></div>
    {!e.handedOver && <button className="gz-btn primary" disabled={busy} onClick={() => call('handover', { paymentId: e.id }, pzd ? `Done. ${fn} can now release the payment.` : `Done. ${fn} has 24 hours to release it or report a problem.`)}>I've handed it over</button>}
    {!e.handedOver && (off
      ? <div className="gz-row" style={{ gap: 8 }}><button className="gz-btn outline" style={{ flex: 1 }} onClick={() => setOff(false)}>Keep the deal</button><button className="gz-btn" style={{ flex: 1, color: 'var(--danger-text)' }} disabled={busy} onClick={() => call('refund', { paymentId: e.id, reason: 'Seller called it off' }, pzd ? `Deal called off. Pandascrow will review it and refund ${fn}.` : `Deal called off. ${fn}'s money is back in their wallet.`)}>Call it off</button></div>
      : <button className="gz-sm" style={{ textDecoration: 'underline', padding: 4, color: 'var(--text-secondary)' }} onClick={() => setOff(true)}>Can't make it? Call off the deal</button>)}
  </>;
  else if (e && e.state === 'disputed') body = <div className="gz-row gz-cap" style={{ gap: 8, alignItems: 'flex-start' }}><Ic n="shield-warning" s={18} style={{ flexShrink: 0 }} /><span>{pzd ? `This deal is with Pandascrow for review. The money stays in escrow until they refund ${fn} or release it to you. Pandascrow will email you.` : `${fn} reported a problem. The money stays in escrow while Swipas support looks into it. We'll message you.`}</span></div>;
  else if (e && e.state === 'released') body = <>
    <div className="gz-row" style={{ gap: 10, alignItems: 'flex-start' }}><Ic n="hand-coins" fill s={20} style={{ color: 'var(--success)', flexShrink: 0 }} /><div><div className="gz-sm" style={{ fontWeight: 600 }}>{gzNaira(e.sellerGets)} is yours</div><div className="gz-cap gz-mute">{e.payout === 'paid' ? 'Paid to your bank account.' : e.payout === 'waiting_account' ? 'Add your bank account and we’ll pay it straight in.' : e.payout === 'failed' ? 'The bank transfer didn’t go through. Check your bank details, or contact support.' : 'On its way to your bank account.'} {pzd ? `(${gzNaira(e.released)} minus ${gzNaira(e.fee || 0)} in fees)` : `(${gzNaira(e.released)} minus the ${gzNaira(e.fee || gzFee(e.released))} Swipas fee)`}</div></div></div>
    {(e.payout === 'waiting_account' || e.payout === 'failed') && <button className="gz-btn primary" onClick={() => setBank(true)}>{e.payout === 'failed' ? 'Check bank details' : 'Add bank account'}</button>}
  </>;
  else return null;
  return <div style={box}>{body}{bank && <PayoutSheet app={app} onExit={() => { setBank(false); setTick((x) => x + 1); }} />}</div>;
}

/* ── Seller: payout bank account ─────────────────────────────────────────── */
let gzBanksCache = null;
function PayoutSheet({ app, onExit }) {
  const [banks, setBanks] = useState(gzBanksCache), [q, setQ] = useState(''), [code, setCode] = useState(''), [num, setNum] = useState('');
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState(false);
  useEffect(() => { if (!banks) gzPayApi('banks').then((r) => { if (r.ok) { gzBanksCache = r.banks; setBanks(r.banks); } else setErr(gzPayErr(r)); }); }, []);
  useEffect(() => { setName(''); }, [code, num]);
  const bank = (banks || []).find((b) => b.code === code);
  const shown = (banks || []).filter((b) => !q || b.name.toLowerCase().includes(q.toLowerCase())).slice(0, 40);
  async function check() { setBusy(true); setErr(''); const r = await gzPayApi('bank', { bankCode: code, accountNumber: num }); setBusy(false); if (r.ok) setName(r.accountName); else setErr(gzPayErr(r)); }
  async function save() { setBusy(true); setErr(''); const r = await gzPayApi('bank', { bankCode: code, accountNumber: num, confirm: true }); setBusy(false); if (r.ok) { setDone(true); app.liveOffers(); } else setErr(gzPayErr(r)); }
  if (done) return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<button className="gz-btn primary block" onClick={onExit}>Done</button>}>
      <GzDone icon="bank" h="Bank account saved" p={`Your sales are paid to ${name}, ${bank ? bank.name : ''}. Anything waiting is on its way now.`} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} title="Where should we pay you?" sub="" prog={0.5} onBack={onExit}
      foot={name ? <button className="gz-btn primary block" disabled={busy} onClick={save}>{busy ? gzBusy('Saving') : `Yes, pay ${name.split(' ')[0]}`}</button>
        : <button className="gz-btn primary block" disabled={busy || !code || num.length !== 10} onClick={check}>{busy ? gzBusy('Checking') : 'Check account'}</button>}>
      <p className="gz-mute" style={{ margin: '0 0 16px', fontSize: 15 }}>Your sales are paid straight into this account. It must be in your own name.</p>
      <label className="gz-cap gz-mute" htmlFor="pbacct">Account number</label>
      <input id="pbacct" className="gz-input" inputMode="numeric" maxLength={10} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 digits" style={{ margin: '6px 0 16px' }} />
      <label className="gz-cap gz-mute" htmlFor="pbq">Bank</label>
      {bank ? (
        <button className="gz-opt on" style={{ marginTop: 6 }} onClick={() => { setCode(''); setQ(''); }}><Ic n="bank" s={22} /><span style={{ flex: 1, fontWeight: 600 }}>{bank.name}</span><span className="gz-cap gz-mute">Change</span></button>
      ) : <>
        <input id="pbq" className="gz-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search banks" disabled={!banks} style={{ margin: '6px 0 8px' }} />
        {!banks && !err && <div className="gz-row" style={{ justifyContent: 'center', padding: 20 }}><GzLogoSpin s={36} /></div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
          {shown.map((b) => <button key={b.code + b.name} className="gz-opt" onClick={() => setCode(b.code)}><span style={{ fontSize: 15 }}>{b.name}</span></button>)}
        </div>
      </>}
      {name && <div className="gz-row" style={{ gap: 10, marginTop: 16, padding: 14, borderRadius: 14, background: 'var(--surface-soft)' }}><Ic n="check-circle" fill s={20} style={{ color: 'var(--success)' }} /><div><div className="gz-cap gz-mute">Account name</div><div style={{ fontWeight: 600 }}>{name}</div></div></div>}
      {err && <div className="gz-cap" role="alert" style={{ color: 'var(--danger-text)', marginTop: 12 }}>{err}</div>}
    </FlowShell>
  );
}

Object.assign(window, { GzLogoSpin, gzBusy, gzApi, gzPayApi, gzPayProvider, useGzPayProvider, useGzMyBank, gzAccountCheck, gzAccountDelete, gzPayErr, gzLivePayments, gzLiveEscrow, gzLiveWallet, LiveFund, LiveSellerPay, PayoutSheet });

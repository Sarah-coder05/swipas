const gzWhen = (ts) => new Date(ts).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const gzRef = (p) => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
const GZ_RC = {
  topup: { icon: 'plus', bg: 'var(--success)', status: 'Successful', badge: 'ok' },
  refund: { icon: 'arrow-counter-clockwise', bg: 'var(--success)', status: 'Refunded', badge: 'ok' },
  escrow: { icon: 'lock-key', bg: 'var(--ink)', status: 'Held in escrow', badge: 'cobalt' },
  purchase: { icon: 'bag', bg: 'var(--success)', status: 'Completed', badge: 'ok' },
  sale: { icon: 'hand-coins', bg: 'var(--success)', status: 'Paid', badge: 'ok' },
  sub: { icon: 'crown-simple', bg: 'var(--cobalt-500)', status: 'Paid', badge: 'ok' },
};

function ReceiptView({ app, r }) {
  const k = GZ_RC[r.kind], [copied, setCopied] = useState(false);
  const share = () => {
    const txt = [r.heading, (r.sign || '') + gzNaira(r.amt), ...r.rows.map(([a, b]) => a + ': ' + b), 'Reference: ' + r.ref].join('\n');
    if (navigator.share) navigator.share({ title: 'Swipas receipt', text: txt }).catch(() => {});
    else { navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {}); app.toast({ msg: 'Receipt copied', icon: 'copy' }); }
  };
  return (
    <div className="gz-full" style={{ zIndex: 70 }}>
      <Header title="Receipt" left={<button className="gz-iconbtn" onClick={() => app.setReceipt(null)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body"><div style={{ padding: '8px 16px 24px' }}>
        <div style={{ background: 'var(--surface-soft)', borderRadius: 20, overflow: 'hidden' }}>
          <div style={{ padding: '28px 20px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
            <span style={{ width: 52, height: 52, borderRadius: '50%', background: k.bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n={k.icon} s={26} /></span>
            <div className="gz-sm gz-mute" style={{ marginTop: 6 }}>{r.heading}</div>
            <div className="gz-display" style={{ fontSize: 40, lineHeight: 1.05 }}>{r.sign || ''}{gzNaira(r.amt)}</div>
            <span className={'gz-badge ' + k.badge}>{r.status || k.status}</span>
          </div>
          <div style={{ borderTop: '2px dashed var(--hairline-strong, #c9c9cd)', margin: '0 16px' }}></div>
          <div style={{ padding: '8px 20px 16px' }}>
            {r.rows.filter(Boolean).map(([a, b]) => <div key={a} className="gz-between gz-sm" style={{ gap: 16, padding: '10px 0', borderBottom: '1px solid var(--hairline-light)' }}><span className="gz-mute" style={{ flexShrink: 0 }}>{a}</span><span style={{ fontWeight: 600, textAlign: 'right' }}>{b}</span></div>)}
            <div className="gz-between gz-sm" style={{ gap: 16, padding: '10px 0', alignItems: 'center' }}>
              <span className="gz-mute">Reference</span>
              <button className="gz-row" style={{ gap: 6, fontWeight: 600 }} onClick={() => { navigator.clipboard && navigator.clipboard.writeText(r.ref).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>{r.ref}<Ic n={copied ? 'check' : 'copy'} s={14} /></button>
            </div>
          </div>
        </div>
        <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginTop: 14 }}>Questions about this transaction? Contact Swipas support with the reference above.</div>
      </div></div>
      <div style={{ padding: '12px 16px 28px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button className="gz-btn primary block" onClick={share}><Ic n="share-network" s={18} />Share receipt</button>
        <button className="gz-btn block" onClick={() => app.setReceipt(null)}>Done</button>
      </div>
    </div>
  );
}

const gzTxReceipt = (x) => {
  const base = [['Date', gzWhen(x.at)]];
  if (x.type === 'topup') return { kind: 'topup', heading: 'Money added to wallet', amt: x.amt, sign: '+', ref: x.ref, rows: [['Method', x.method || 'Card'], ['To', 'Swipas wallet'], ...base] };
  if (x.type === 'sub') return { kind: 'sub', heading: 'Swipas Pro subscription', amt: x.amt, sign: '\u2212', ref: x.ref, rows: [['Plan', x.planLabel || 'Swipas Pro, 1 month'], ['Period', x.period || '1 month'], ['Paid with', x.method || 'Swipas wallet'], ...base] };
  if (x.type === 'refund') return { kind: 'refund', heading: 'Refund to wallet', amt: x.amt, sign: '+', ref: x.ref, rows: [['Item', x.item || x.label.replace('Refund · ', '')], ['Reason', x.reason || 'Escrow refund'], ['To', 'Swipas wallet'], ...base] };
  return { kind: 'escrow', heading: 'Escrow payment', amt: x.amt, sign: '\u2212', ref: x.ref, status: x.status, rows: [['Item', x.item || x.label.replace('Escrow · ', '')], ['Paid from', 'Swipas wallet'], ['Held by', 'Swipas escrow'], ...base] };
};
const gzBuyReceipt = (t, it, s) => {
  const e = t.escrow || {}, amt = (t.paid && t.paid.amt) || e.released || t.offer, m = (t.paid && t.paid.method) || e.method;
  return { kind: 'purchase', heading: 'You bought ' + it.title, amt, ref: e.ref || 'GZ-' + t.id.slice(-6).toUpperCase(), rows: [['Seller', s.name], ['Agreed price', gzNaira(amt)], ['Paid with', (e.ref ? 'Escrow · ' : '') + ({ wallet: 'Swipas wallet', card: 'Card', bank: 'Bank transfer' }[m] || 'Card')], e.refund ? ['Refunded to wallet', gzNaira(e.refund)] : null, t.meet ? ['Meetup', t.meet.spot] : null, ['Date', gzWhen(t.paidAt || Date.now())]] };
};
const gzSaleReceipt = (o, m) => {
  const amt = o.counter || o.amt;
  return { kind: 'sale', heading: 'You sold ' + m.title, amt, sign: '+', ref: o.ref || 'SALE-' + o.id.toUpperCase(), rows: [['Buyer', o.buyer.name], ['Sale price', gzNaira(amt)], ['Paid via', 'Swipas escrow'], ['Payout to', 'Bank account •••• 0912'], ['Payout status', 'On its way'], o.meet ? ['Meetup', o.meet.spot] : null, ['Date', gzWhen(o.paidAt || Date.now())]] };
};
Object.assign(window, { ReceiptView, gzTxReceipt, gzBuyReceipt, gzSaleReceipt, gzWhen, gzRef });

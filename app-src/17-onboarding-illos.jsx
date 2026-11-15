function OnbIlloTimer({ now }) {
  const arc = 'M40 150 A110 110 0 0 1 260 150', L = Math.PI * 110;
  return (
    <div className="oi-wrap">
      <svg className="oi-arc" viewBox="0 0 300 300" aria-hidden="true">
        <path d={arc} fill="none" stroke="var(--hairline-light)" strokeWidth="10" strokeLinecap="round" />
        <path className="oi-arc-fill" d={arc} fill="none" stroke="var(--ink)" strokeWidth="10" strokeLinecap="round" strokeDasharray={L} style={{ '--l': L }} />
        {[0, 6, 12, 18, 24].map((h) => { const a = Math.PI - (h / 24) * Math.PI; return <circle key={h} cx={150 + Math.cos(a) * 88} cy={150 - Math.sin(a) * 88} r="2.5" fill="var(--faint)" />; })}
        <text x="40" y="176" textAnchor="middle" className="oi-arc-t">Posted</text>
        <text x="260" y="176" textAnchor="middle" className="oi-arc-t">Gone</text>
        <text x="150" y="104" textAnchor="middle" className="oi-arc-h">24h</text>
        <text x="150" y="124" textAnchor="middle" className="oi-arc-t">live window</text>
        <g className="oi-arc-dot">
          <circle className="oi-arc-halo" cx="40" cy="150" r="22" fill="var(--ink)" opacity=".12" />
          <circle cx="40" cy="150" r="12" fill="var(--ink)" stroke="#fff" strokeWidth="4" />
        </g>
      </svg>
      <div className="oi-lcard oi-float">
        <div className="oi-thumb"><span></span></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="gz-between" style={{ gap: 8 }}><span className="oi-bar" style={{ flex: 1, maxWidth: 70 }}></span><span className="oi-chip"><span className="oi-chip-live"><i></i>Live</span><span className="oi-chip-sold">Sold</span></span></div>
          <div className="gz-display" style={{ fontSize: 20, letterSpacing: '-0.3px', marginTop: 6, lineHeight: 1 }}>{gzClock(24 * GZ_H - ((now - GZ_T0) % (24 * GZ_H)))}</div>
          <div className="oi-drain"><span></span></div>
        </div>
      </div>
    </div>
  );
}

function OnbIlloSwipe() {
  const card = (k, tone, price) => (
    <div className={'oi-scard ' + k}>
      <div className="oi-photo" style={{ height: '62%', background: `color-mix(in oklch, ${tone} 18%, white)` }}>
        <span className="oi-blob" style={{ background: `color-mix(in oklch, ${tone} 50%, white)` }}></span>
        {price && <span className="oi-ptag">{price}</span>}
        {price && <span className="oi-ttag"><Ic n="timer" s={11} />5h left</span>}
      </div>
      <span className="oi-bar" style={{ width: '72%', marginTop: 12 }}></span>
      <span className="oi-bar" style={{ width: '44%', marginTop: 8, opacity: .55 }}></span>
    </div>
  );
  return (
    <div className="oi-wrap">
      <div className="oi-stack">
        {card('b2', 'var(--orange)')}
        {card('b1', 'var(--pink)')}
        <div className="oi-top">
          {card('', 'var(--cobalt-500)', gzNaira(18000))}
          <span className="oi-ov save"><span><Ic n="heart" fill s={26} /></span></span>
          <span className="oi-ov pass"><span><Ic n="x" s={26} /></span></span>
          <span className="oi-ov offer"><span className="oi-otag">Offer {gzNaira(15000)}</span></span>
          <span className="oi-touch"></span>
        </div>
      </div>
      <div className="oi-acts">
        {[['pass', 'x', 'Pass'], ['offer', 'arrow-up', 'Offer'], ['save', 'heart', 'Save']].map(([k, i, l]) => <div key={k} className={'oi-act ' + k}><span><Ic n={i} fill={k === 'save'} s={20} /></span>{l}</div>)}
      </div>
    </div>
  );
}

function OnbIlloPay() {
  return (
    <div className="oi-wrap">
      <div className="oi-vcard oi-float">
        <span className="oi-vlock"><span className="oi-lk o"><Ic n="lock-simple-open" s={22} /></span><span className="oi-lk c"><Ic n="lock-simple" s={22} /></span><span className="oi-lk d"><Ic n="check" s={22} /></span></span>
        <div style={{ minWidth: 0 }}>
          <div className="gz-display" style={{ fontSize: 24, lineHeight: 1, letterSpacing: '-0.4px' }}>{gzNaira(25000)}</div>
          <div className="oi-vst"><span className="s1">Paid by you</span><span className="s2">Held in escrow</span><span className="s3">Released to seller</span></div>
        </div>
      </div>
      <div className="oi-flow">
        <div className="oi-ftrack"><span className="oi-ffill"></span><span className="oi-ffill g"></span><span className="oi-fdot"></span></div>
        <div className="oi-fnode" style={{ left: 0 }}><Ic n="wallet" s={24} /></div>
        <div className="oi-fnode oi-fmid" style={{ left: '50%' }}><Ic n="shield-check" fill s={24} /></div>
        <div className="oi-fnode" style={{ left: '100%' }}><Ic n="storefront" s={24} /><span className="oi-paid"><Ic n="check" s={12} /></span></div>
        <span className="oi-fl" style={{ left: 0 }}>You</span><span className="oi-fl" style={{ left: '50%' }}>Escrow</span><span className="oi-fl" style={{ left: '100%' }}>Seller</span>
        <span className="oi-check"><Ic n="magnifying-glass" s={13} />Item checked</span>
      </div>
      <div className="oi-steps">{['Pay', 'Inspect', 'Release'].map((t, i) => <div key={t} className={'oi-step k' + i}><span className="oi-seg"><i></i></span>{t}</div>)}</div>
    </div>
  );
}

function OnbIllo({ i, now }) {
  return i === 0 ? <OnbIlloTimer now={now} /> : i === 1 ? <OnbIlloSwipe /> : <OnbIlloPay />;
}
Object.assign(window, { OnbIllo });

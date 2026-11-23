const GZ_IDS = [
  { k: 'nin', t: 'NIN slip', d: 'National Identity Number slip or card', icon: 'identification-card', sides: 1, num: 'NIN', len: 11 },
  { k: 'dl', t: "Driver's licence", d: 'FRSC licence, front and back', icon: 'steering-wheel', sides: 2, num: 'Licence number', len: 12 },
  { k: 'pp', t: 'International passport', d: 'The photo page only', icon: 'airplane-tilt', sides: 1, num: 'Passport number', len: 9 },
  { k: 'vc', t: "Voter's card", d: 'Permanent voter card, front and back', icon: 'check-square-offset', sides: 2, num: 'VIN', len: 19 },
];
const gzReadImg = (f, cb) => { const r = new FileReader(); r.onload = () => cb(r.result); r.onerror = () => cb(null); r.readAsDataURL(f); };

function FlowShell({ app, title, sub, prog, onBack, dark, foot, children }) {
  useEffect(() => { if (!dark) return; dispatchEvent(new CustomEvent('gz-dark-chrome', { detail: true })); return () => dispatchEvent(new CustomEvent('gz-dark-chrome', { detail: false })); }, [dark]);
  return (
    <div className="gz-full" style={dark ? { background: '#000', color: '#fff' } : undefined}>
      <div className="gz-row" style={{ padding: '8px 16px', gap: 12 }}>
        <button className="gz-iconbtn" onClick={onBack} aria-label="Back" style={dark ? { color: '#fff', background: 'rgba(255,255,255,.14)' } : undefined}><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>
        <div style={{ flex: 1, height: 4, borderRadius: 2, background: dark ? 'rgba(255,255,255,.2)' : 'var(--surface-soft)', overflow: 'hidden' }}><div style={{ width: prog * 100 + '%', height: '100%', background: dark ? '#fff' : 'var(--ink)', transition: 'width 320ms var(--ease-out)' }}></div></div>
        <span className="gz-cap" style={{ width: 44, textAlign: 'right', color: dark ? 'rgba(255,255,255,.72)' : 'var(--text-secondary)' }}>{sub}</span>
      </div>
      <div className="gz-body"><div style={{ padding: '12px 20px 24px', animation: 'gzFade 200ms var(--ease-out)' }}>
        {title && <h2 className="gz-display" style={{ fontSize: 28, lineHeight: 1.15, margin: '0 0 8px' }}>{title}</h2>}
        {children}
      </div></div>
      {foot && <div style={{ padding: app.platform === 'ios' ? '8px 20px 34px' : '8px 20px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>{foot}</div>}
    </div>
  );
}

function GzWorking({ lines, onDone }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (i >= lines.length) { const t = setTimeout(onDone, 300); return () => clearTimeout(t); } const t = setTimeout(() => setI(i + 1), 850); return () => clearTimeout(t); }, [i]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 24 }}>
      {lines.map((l, k) => (
        <div key={l} className="gz-row" style={{ gap: 12, fontSize: 15, opacity: k <= i ? 1 : 0.35, transition: 'opacity 200ms var(--ease-out)' }}>
          <span style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: k < i ? 'var(--ink)' : 'var(--surface-soft)', color: k < i ? '#fff' : 'inherit' }}>
            {k < i ? <Ic n="check" s={14} /> : k === i ? <Ic n="spinner-gap" s={16} style={{ animation: 'gzSpin 800ms linear infinite' }} /> : null}
          </span>{l}
        </div>
      ))}
    </div>
  );
}

function GzDone({ icon, h, p, children, success }) {
  if (success) return (
    <div style={{ textAlign: 'center', paddingTop: 48 }}>
      <span className="gz-win" role="img" aria-label={h}>
        <span className="gz-win-ring"></span><span className="gz-win-ring r2"></span>
        {Array.from({ length: 14 }).map((_, i) => <span key={i} className="gz-win-bit" style={{ '--a': (i * 360 / 14 + (i % 2) * 11) + 'deg', '--d': (62 + (i % 3) * 14) + 'px', '--c': ['var(--success)', 'var(--teal, #00a87e)', 'var(--yellow, #f5c518)', 'var(--pink, #e94c8b)', 'var(--cobalt-400, #494fdf)', 'var(--orange, #ec7e00)'][i % 6], '--r': (i % 4) * 45 + 'deg', '--dl': (i % 3) * 30 + 'ms' }}></span>)}
        <span className="gz-win-disc"><Ic n={icon} fill s={48} /></span>
      </span>
      <h2 className="gz-display gz-win-h" style={{ fontSize: 28, lineHeight: 1.15, margin: '0 0 8px' }}>{h}</h2>
      <p className="gz-mute gz-win-p" style={{ margin: '0 auto', fontSize: 15, maxWidth: 300 }}>{p}</p>
      {children}
    </div>
  );
  return (
    <div style={{ textAlign: 'center', paddingTop: 48 }}>
      <span style={{ width: 88, height: 88, borderRadius: '50%', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-soft)', animation: 'gzPop 320ms var(--ease-out)' }}><Ic n={icon} fill s={44} /></span>
      <h2 className="gz-display" style={{ fontSize: 28, lineHeight: 1.15, margin: '0 0 8px' }}>{h}</h2>
      <p className="gz-mute" style={{ margin: '0 auto', fontSize: 15, maxWidth: 300 }}>{p}</p>
      {children}
    </div>
  );
}

function IdFlow({ app, onExit, onSubmitted, next }) {
  const [step, setStep] = useState('intro');
  const [type, setType] = useState(null);
  const [img, setImg] = useState({ front: null, back: null });
  const [side, setSide] = useState('front');
  const [form, setForm] = useState({ name: 'Malik Adeyemi', num: '', dob: '' });
  const cam = useRef(null), lib = useRef(null);
  const T = GZ_IDS.find((x) => x.k === type);
  const order = ['intro', 'type', 'capture', 'check', 'details', 'sending', 'done'];
  const prog = (order.indexOf(step) + (side === 'back' && ['capture', 'check'].includes(step) ? 0.5 : 0)) / (order.length - 1);
  const pick = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; gzReadImg(f, (u) => { if (!u) return app.toast("Couldn't read that image"); setImg((x) => ({ ...x, [side]: u })); setStep('check'); }); };
  const back = () => {
    if (step === 'intro' || step === 'done') return onExit();
    if (step === 'type') return setStep('intro');
    if (step === 'capture') { if (side === 'back') { setSide('front'); return setStep('check'); } return setStep('type'); }
    if (step === 'check') return setStep('capture');
    if (step === 'details') { setSide(T.sides === 2 ? 'back' : 'front'); return setStep('check'); }
  };
  const nameErr = form.name.trim() && !(gzNameOk(form.name, 3) && /\S\s+\S/.test(form.name.trim())) ? 'Enter your first and last name as on your ID' : '';
  const numErr = T && form.num.length === T.len && !gzIdOk(T, form.num) ? GZ_ID_HINT[T.k] : '';
  const dobErr = gzDobErr(form.dob);
  const okDetails = !!T && form.name.trim() && !nameErr && gzIdOk(T, form.num) && dobErr === '';
  const fmtDob = (v) => { const d = v.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); };
  const inputs = <><input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={pick} /><input ref={lib} type="file" accept="image/*" hidden onChange={pick} /></>;

  if (step === 'intro') return (
    <FlowShell app={app} title="Verify your ID" sub="1 of 6" prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('type')}>Get started</button>}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Unlock high-value listings like phones and laptops. Takes 2 minutes.</p>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[['identification-card', 'A valid government ID', 'Not expired, with a clear photo of you'], ['camera', 'Your phone camera', 'Or a clear photo from your gallery'], ['lock-simple', 'Kept private', 'Only our trust team sees your ID. Buyers never do.']].map(([i, t, d]) => (
          <div key={t} className="gz-row" style={{ gap: 14, alignItems: 'flex-start' }}><Ic n={i} s={22} style={{ marginTop: 1 }} /><div><div style={{ fontWeight: 600, fontSize: 15 }}>{t}</div><div className="gz-cap gz-mute">{d}</div></div></div>
        ))}
      </div>
    </FlowShell>
  );
  if (step === 'type') return (
    <FlowShell app={app} title="Choose your ID" sub="2 of 6" prog={prog} onBack={back} foot={<button className="gz-btn primary block" disabled={!type} onClick={() => { setSide('front'); setStep('capture'); }}>Continue</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>Use one you have with you.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {GZ_IDS.map((x) => (
          <button key={x.k} className={'gz-opt' + (type === x.k ? ' on' : '')} onClick={() => setType(x.k)}>
            <Ic n={x.icon} s={24} />
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{x.t}</span><span className="gz-cap gz-mute">{x.d}</span></span>
            <span className="gz-radio"></span>
          </button>
        ))}
      </div>
    </FlowShell>
  );
  if (step === 'capture') return (
    <FlowShell app={app} dark sub="3 of 6" prog={prog} onBack={back} foot={<>
      {inputs}
      <button onClick={() => cam.current.click()} aria-label="Take photo" style={{ width: 72, height: 72, borderRadius: '50%', margin: '0 auto', border: '4px solid #fff', background: 'transparent', padding: 4, cursor: 'pointer' }}><span style={{ display: 'block', width: '100%', height: '100%', borderRadius: '50%', background: '#fff' }}></span></button>
      <button className="gz-btn block" style={{ background: 'transparent', color: '#fff', height: 44, fontSize: 15 }} onClick={() => lib.current.click()}><Ic n="image" s={18} />Upload from gallery</button>
    </>}>
      <div style={{ textAlign: 'center', marginTop: 8 }}>
        <div className="gz-display" style={{ fontSize: 24 }}>{T.sides === 2 ? (side === 'front' ? 'Front of your ' : 'Back of your ') : 'Your '}{T.t.replace('International ', '').toLowerCase().replace(/^nin/, 'NIN')}{T.k === 'pp' ? ' photo page' : ''}</div>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,.72)', marginTop: 6 }}>Place it on a dark, flat surface and fit it inside the frame</div>
      </div>
      <div style={{ position: 'relative', aspectRatio: '1.586', margin: '40px 0 24px', borderRadius: 16, background: 'rgba(255,255,255,.06)' }}>
        {[[0, 0, '0 0'], [1, 0, '0 0'], [0, 1, '0 0'], [1, 1, '0 0']].map(([x, y], i) => (
          <span key={i} style={{ position: 'absolute', [x ? 'right' : 'left']: -2, [y ? 'bottom' : 'top']: -2, width: 36, height: 36, borderStyle: 'solid', borderColor: '#fff', borderWidth: `${y ? 0 : 3}px ${x ? 3 : 0}px ${y ? 3 : 0}px ${x ? 0 : 3}px`, borderRadius: `${!x && !y ? 16 : 0}px ${x && !y ? 16 : 0}px ${x && y ? 16 : 0}px ${!x && y ? 16 : 0}px` }}></span>
        ))}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,.4)' }}><Ic n={T.icon} s={56} /></div>
        <span style={{ position: 'absolute', left: 16, right: 16, height: 2, background: 'rgba(255,255,255,.7)', borderRadius: 2, animation: 'gzScan 2.2s ease-in-out infinite alternate' }}></span>
      </div>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 16, fontSize: 13, color: 'rgba(255,255,255,.72)' }}>
        <span className="gz-row" style={{ gap: 6 }}><Ic n="sun" s={16} />Good light</span><span className="gz-row" style={{ gap: 6 }}><Ic n="drop-slash" s={16} />No glare</span><span className="gz-row" style={{ gap: 6 }}><Ic n="corners-out" s={16} />All corners</span>
      </div>
    </FlowShell>
  );
  if (step === 'check') {
    const last = T.sides === 1 || side === 'back';
    return (
      <FlowShell app={app} title="Check your photo" sub="4 of 6" prog={prog} onBack={back} foot={<>
        {inputs}
        <button className="gz-btn primary block" onClick={() => { if (last) setStep('details'); else { setSide('back'); setStep('capture'); } }}>{last ? 'Looks good' : 'Looks good, now the back'}</button>
        <button className="gz-btn block" onClick={() => setStep('capture')}>Retake</button>
      </>}>
        <p className="gz-mute" style={{ margin: '0 0 16px', fontSize: 15 }}>We'll reject blurry or cropped photos, which slows things down.</p>
        <div style={{ aspectRatio: '1.586', borderRadius: 16, overflow: 'hidden', background: 'var(--surface-soft)', marginBottom: 16 }}>{img[side] && <img src={img[side]} alt={`${side} of ID`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}</div>
        {T.sides === 2 && side === 'back' && img.front && <div className="gz-row gz-cap gz-mute" style={{ gap: 8, marginBottom: 16 }}><img src={img.front} alt="" style={{ width: 48, height: 30, objectFit: 'cover', borderRadius: 4 }} />Front added</div>}
        <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {['All four corners are in the photo', 'Text and numbers are sharp', 'No glare over your photo or name'].map((t) => <div key={t} className="gz-row gz-sm" style={{ gap: 10 }}><Ic n="check-circle" fill s={18} style={{ color: 'var(--success)' }} />{t}</div>)}
        </div>
      </FlowShell>
    );
  }
  if (step === 'details') return (
    <FlowShell app={app} title="Confirm your details" sub="5 of 6" prog={prog} onBack={back} foot={<button className="gz-btn primary block" disabled={!okDetails} onClick={() => setStep('sending')}>Submit ID</button>}>
      <p className="gz-mute" style={{ margin: '0 0 20px', fontSize: 15 }}>These must match your {T.t} exactly.</p>
      <div className="gz-field"><span className="gz-label">Full name</span><input className="gz-input" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: gzAlpha(e.target.value).slice(0, 60) })} />{nameErr && <GzErr msg={nameErr} />}</div>
      <div className="gz-field"><span className="gz-label">{T.num}</span><input className="gz-input" inputMode={T.k === 'nin' ? 'numeric' : 'text'} placeholder={T.k === 'nin' ? '11 digits' : 'As printed on the ID'} value={form.num} onChange={(e) => setForm({ ...form, num: gzIdNorm(T, e.target.value) })} />{numErr ? <GzErr msg={numErr} /> : <span className="gz-cap gz-mute" style={{ alignSelf: 'flex-end' }}>{form.num.length}/{T.len}</span>}</div>
      <div className="gz-field"><span className="gz-label">Date of birth</span><input className="gz-input" inputMode="numeric" placeholder="DD/MM/YYYY" value={form.dob} onChange={(e) => setForm({ ...form, dob: fmtDob(e.target.value) })} />{dobErr && <GzErr msg={dobErr} />}</div>
      <div className="gz-cap gz-mute gz-row" style={{ gap: 8, alignItems: 'flex-start' }}><Ic n="lock-simple" s={14} style={{ marginTop: 2 }} />Encrypted and used only to confirm who you are.</div>
    </FlowShell>
  );
  if (step === 'sending') return (
    <FlowShell app={app} title="Submitting your ID" sub="6 of 6" prog={prog} onBack={() => {}}>
      <GzWorking lines={['Uploading photos', 'Checking the document', 'Matching your details']} onDone={() => { onSubmitted(); setStep('done'); }} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={next ? <><button className="gz-btn primary block" onClick={next}>Continue to selfie check</button><button className="gz-btn block" onClick={onExit}>Do it later</button></> : <button className="gz-btn primary block" onClick={onExit}>Done</button>}>
      <GzDone icon="identification-card" h="ID submitted" p={next ? 'One more step. A quick selfie confirms the ID belongs to you.' : 'We usually review IDs in under 2 hours. We\u2019ll notify you.'} />
    </FlowShell>
  );
}

const GZ_LIVENESS = [
  { t: 'Centre your face in the oval', ic: 'user-focus' },
  { t: 'Turn your head slowly to the left', ic: 'arrow-bend-up-left' },
  { t: 'Now to the right', ic: 'arrow-bend-up-right' },
  { t: 'Blink twice', ic: 'eye-closed' },
];
function SelfieFlow({ app, onExit, onSubmitted }) {
  const [step, setStep] = useState('intro');
  const [shot, setShot] = useState(null);
  const [live, setLive] = useState(-1);
  const [camOk, setCamOk] = useState(null);
  const vid = useRef(null), stream = useRef(null), lib = useRef(null);
  const stop = () => { if (stream.current) { stream.current.getTracks().forEach((t) => t.stop()); stream.current = null; } };
  useEffect(() => () => stop(), []);
  useEffect(() => {
    if (step !== 'camera') return;
    setLive(-1); setCamOk(null);
    let dead = false;
    (navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }) : Promise.reject())
      .then((s) => { if (dead) return s.getTracks().forEach((t) => t.stop()); stream.current = s; if (vid.current) { vid.current.srcObject = s; vid.current.play().catch(() => {}); } setCamOk(true); setLive(0); })
      .catch(() => { if (!dead) setCamOk(false); });
    return () => { dead = true; stop(); };
  }, [step]);
  useEffect(() => {
    if (live < 0 || step !== 'camera') return;
    const t = setTimeout(() => {
      if (live < GZ_LIVENESS.length - 1) return setLive(live + 1);
      const v = vid.current, cv = document.createElement('canvas'), S = 480;
      cv.width = cv.height = S;
      if (v && v.videoWidth) { const k = Math.min(v.videoWidth, v.videoHeight), c = cv.getContext('2d'); c.translate(S, 0); c.scale(-1, 1); c.drawImage(v, (v.videoWidth - k) / 2, (v.videoHeight - k) / 2, k, k, 0, 0, S, S); }
      setShot(cv.toDataURL('image/jpeg', 0.85)); stop(); setStep('review');
    }, 1700);
    return () => clearTimeout(t);
  }, [live, step]);
  const pick = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; gzReadImg(f, (u) => { if (!u) return; stop(); setShot(u); setStep('review'); }); };
  const order = ['intro', 'camera', 'review', 'sending', 'done'], prog = order.indexOf(step) / (order.length - 1);
  const back = () => step === 'intro' || step === 'done' ? onExit() : step === 'camera' ? setStep('intro') : step === 'review' ? setStep('camera') : null;

  if (step === 'intro') return (
    <FlowShell app={app} title="Selfie check" sub="1 of 4" prog={prog} onBack={back} foot={<button className="gz-btn primary block" onClick={() => setStep('camera')}><Ic n="camera" s={20} />Start camera</button>}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Move your head when asked. This proves the ID is yours.</p>
      <div style={{ width: 160, height: 200, margin: '0 auto 24px', borderRadius: '50%', border: '3px dashed var(--faint)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--stone)' }}><Ic n="user" s={72} /></div>
      <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[['sun', 'Face a window or bright light'], ['eyeglasses', 'Remove glasses and hats'], ['smiley-blank', 'Keep a neutral expression']].map(([i, t]) => <div key={t} className="gz-row gz-sm" style={{ gap: 10 }}><Ic n={i} s={18} />{t}</div>)}
      </div>
    </FlowShell>
  );
  if (step === 'camera') {
    const L = GZ_LIVENESS[Math.max(0, live)];
    return (
      <FlowShell app={app} dark sub="2 of 4" prog={prog + (live + 1) / GZ_LIVENESS.length / 4} onBack={back} foot={<>
        <input ref={lib} type="file" accept="image/*" capture="user" hidden onChange={pick} />
        {camOk === false && <button className="gz-btn primary block" style={{ background: '#fff', color: '#000' }} onClick={() => lib.current.click()}><Ic n="camera" s={20} />Take a selfie</button>}
        {camOk !== false && <div style={{ height: 52 }}></div>}
      </>}>
        <div style={{ position: 'relative', width: 260, height: 330, margin: '24px auto 28px' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', background: 'rgba(255,255,255,.08)' }}>
            <video ref={vid} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: camOk ? 'block' : 'none' }}></video>
            {!camOk && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,.4)' }}><Ic n="user" s={96} /></div>}
          </div>
          <svg viewBox="0 0 260 330" style={{ position: 'absolute', inset: -6, width: 272, height: 342, overflow: 'visible' }} aria-hidden="true">
            <ellipse cx="136" cy="171" rx="133" ry="168" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="4" />
            <ellipse cx="136" cy="171" rx="133" ry="168" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={`${((live + 1) / GZ_LIVENESS.length) * 100} 100`} transform="rotate(-90 136 171)" style={{ transition: 'stroke-dasharray 600ms var(--ease-out)' }} />
          </svg>
        </div>
        <div key={live} style={{ textAlign: 'center', animation: 'gzFade 220ms var(--ease-out)' }}>
          {camOk === null && <div style={{ fontSize: 15, color: 'rgba(255,255,255,.72)' }}>Starting camera…</div>}
          {camOk && <><Ic n={L.ic} s={28} /><div className="gz-display" style={{ fontSize: 22, marginTop: 8 }}>{L.t}</div></>}
          {camOk === false && <><div className="gz-display" style={{ fontSize: 22 }}>Camera not available</div><div style={{ fontSize: 14, color: 'rgba(255,255,255,.72)', marginTop: 6, maxWidth: 280, marginInline: 'auto' }}>Allow camera access, or take a selfie with your phone's camera instead.</div></>}
        </div>
      </FlowShell>
    );
  }
  if (step === 'review') return (
    <FlowShell app={app} title="Use this selfie?" sub="3 of 4" prog={prog} onBack={back} foot={<><button className="gz-btn primary block" onClick={() => setStep('sending')}>Submit selfie</button><button className="gz-btn block" onClick={() => setStep('camera')}>Retake</button></>}>
      <p className="gz-mute" style={{ margin: '0 0 24px', fontSize: 15 }}>Make sure your face is clear and well lit.</p>
      <div style={{ width: 220, height: 280, margin: '0 auto', borderRadius: '50%', overflow: 'hidden', background: 'var(--surface-soft)' }}>{shot && <img src={shot} alt="Your selfie" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}</div>
    </FlowShell>
  );
  if (step === 'sending') return (
    <FlowShell app={app} title="Checking your selfie" sub="4 of 4" prog={prog} onBack={() => {}}>
      <GzWorking lines={['Uploading selfie', 'Confirming it\u2019s a live photo', 'Comparing with your ID']} onDone={() => { onSubmitted(); setStep('done'); }} />
    </FlowShell>
  );
  return (
    <FlowShell app={app} sub="" prog={1} onBack={onExit} foot={<button className="gz-btn primary block" onClick={onExit}>Done</button>}>
      <GzDone icon="hourglass-medium" h="You're in review" p="We usually finish in under 2 hours. You'll get a notification when you're a verified seller." />
    </FlowShell>
  );
}

Object.assign(window, { IdFlow, SelfieFlow, FlowShell, GzWorking, GzDone });

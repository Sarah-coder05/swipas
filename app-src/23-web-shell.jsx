// Swipas on a computer (app.swipas.com, design: Swipas App Prototype (12)). Web build only.
// The same app state as the phone app (20-app.jsx) drives this layout: a top bar, wide pages,
// side drawers and centred dialogs. Under 860px wide it switches to a top bar and bottom tabs.

const GZX_MQ = '(max-width: 860px)';
function useGzxMobile() {
  const [m, setM] = useState(() => window.__gzxForceMobile || matchMedia(GZX_MQ).matches);
  useEffect(() => { const q = matchMedia(GZX_MQ), h = () => setM(window.__gzxForceMobile || q.matches); q.addEventListener('change', h); return () => q.removeEventListener('change', h); }, []);
  return m;
}
const gzxLoc = (f) => `${GZ_ME.area.split(',')[0]} · ${gzKmLabel(f.km)}`;
const GZX_TABS = [['discover', 'Discover', 'compass'], ['saved', 'Saved', 'heart'], ['sell', 'Sell', 'plus'], ['inbox', 'Inbox', 'chat-circle'], ['profile', 'Profile', 'user-circle']];

function GzxTopNav({ app, S, go, badges }) {
  const dot = app.notifs.some((n) => !n.read);
  return (
    <header className="gzx-nav">
      <button className="gzx-nav-logo" onClick={() => go('discover')} aria-label="Swipas home"><GzLogo h={22} white /></button>
      <nav className="gzx-nav-links">{[['discover', 'Discover', 'compass'], ['saved', 'Saved', 'heart'], ['inbox', 'Inbox', 'chat-circle']].map(([k, l, ic]) => <button key={k} className={S.tab === k ? 'on' : ''} aria-current={S.tab === k ? 'page' : undefined} onClick={() => go(k)}><Ic n={ic} fill={S.tab === k} s={18} />{l}{badges[k] ? <span className="gzx-n">{badges[k]}</span> : null}</button>)}</nav>
      <div className="gzx-nav-r">
        <button className={'gzx-probtn' + (app.acctState.pro ? ' on' : '')} onClick={() => app.setAcct('pro')}><Ic n="crown-simple" fill s={16} />{app.acctState.pro ? 'Pro' : 'Go Pro'}</button>
        <button className="gzx-icb" onClick={() => app.setNotifOpen(true)} aria-label="Notifications"><Ic n="bell" />{dot && <span className="dot"></span>}</button>
        <button className="gzx-sellbtn" onClick={() => go('sell')}><Ic n="plus" s={18} />Sell an item</button>
        <button className={'gzx-me' + (S.tab === 'profile' ? ' on' : '')} onClick={() => go('profile')} aria-label="Your profile"><Avatar name={GZ_ME.name} size={36} /></button>
      </div>
    </header>
  );
}
function GzxMobileTop({ app, go }) {
  const dot = app.notifs.some((n) => !n.read);
  return (
    <header className="gzx-mtop">
      <button className="gzx-nav-logo" onClick={() => go('discover')} aria-label="Swipas home"><GzLogo h={20} white /></button>
      <button className="gzx-loc" onClick={() => app.setSheet({ type: 'loc' })}><Ic n="map-pin" fill s={14} />{gzxLoc(app.f)}</button>
      <button className={'gzx-probtn sm' + (app.acctState.pro ? ' on' : '')} onClick={() => app.setAcct('pro')} aria-label="Swipas Pro"><Ic n="crown-simple" fill s={16} />{app.acctState.pro ? 'Pro' : 'Go Pro'}</button>
      <button className="gzx-icb" onClick={() => app.setNotifOpen(true)} aria-label="Notifications"><Ic n="bell" />{dot && <span className="dot"></span>}</button>
    </header>
  );
}
function GzxBottomNav({ tab, go, badges }) {
  return (
    <nav className="gzx-bnav">
      {GZX_TABS.map(([k, l, ic]) => <button key={k} className={(tab === k ? 'on ' : '') + (k === 'sell' ? 'sell' : '')} onClick={() => go(k)} aria-label={l}><span className="ic"><Ic n={ic} fill={tab === k && k !== 'sell'} />{badges[k] ? <span className="gzx-n">{badges[k]}</span> : null}</span>{l}</button>)}
    </nav>
  );
}
function GzxToast({ t, onAct }) {
  if (!t) return null;
  return <div className="gzx-toast" key={t.k} role="status">{t.icon && <Ic n={t.icon} fill s={20} />}<span>{t.msg}</span>{t.act && <button onClick={onAct}>{t.act}</button>}</div>;
}

function WebShell({ app, S }) {
  const mobile = useGzxMobile();
  const [mode, setMode] = useState(S.start === 'login' ? 'login' : 'signup');
  const badges = { inbox: S.unread, saved: app.saved.filter((x) => !S.seenSaved.includes(x)).length };
  const closeAll = () => { app.setThread(null); app.setListMgr(null); app.setHistory(false); app.setAcct(null); app.setNotifOpen(false); app.setReceipt(null); app.setListing(null); app.setRelist(null); app.setEditId(null); };
  const go = (x) => { S.setTab(x); if (x === 'saved' || S.tab === 'saved') S.setSeenSaved(app.saved); closeAll(); app.setSheet(null); };
  useEffect(() => { window.scrollTo(0, 0); }, [S.tab]);
  const cls = 'gzx' + (mobile ? ' m' : '');
  if (S.onb && !S.liveReady) return <div className={cls}><div className="gzx-boot" aria-label="Loading"><GzLogoSpin s={36} /></div></div>;
  if (S.onb) return <div className={cls}><GzxAuth mode={mode} setMode={setMode} invite={S.invite} mobile={mobile} onDone={S.onbDone} /></div>;
  const sheet = S.sheet, sItem = sheet && sheet.item, ids = app.decided.map((d) => d.id);
  const inlineThread = !mobile && S.tab === 'inbox';
  const lm = S.listingId && app.mine.find((x) => x.id === S.listingId), rm = S.relistId && app.mine.find((x) => x.id === S.relistId), em = S.editId && app.mine.find((x) => x.id === S.editId);
  const drawer = [
    !inlineThread && S.th && <ThreadView key="th" app={app} t={S.th} />,
    S.listMgr && <ListingsManager key="lm" app={app} init={S.listMgr} />,
    S.history && <SalesHistoryView key="h" app={app} />,
    S.acct && <AccountView key="a" app={app} which={S.acct} />,
    S.notifOpen && <NotifCenter key="n" app={app} />,
    S.receipt && <ReceiptView key="r" app={app} r={S.receipt} />,
    lm && <ListingOffersView key="lo" app={app} m={lm} />,
    rm && <RelistView key={'rl' + S.relistId} app={app} m={rm} />,
    em && <EditListingView key={'ed' + S.editId} app={app} m={em} />,
  ].filter(Boolean);
  const shareIt = S.shareId && (app.mine.find((x) => x.id === S.shareId) || gzFind(S.shareId));
  const logout = () => { if (GZ_LIVE) gzLiveSignOut(); closeAll(); setMode('login'); S.signedOut(); };
  let page;
  if (S.tab === 'saved') page = <GzxSaved app={app} S={S} />;
  else if (S.tab === 'sell') page = <GzxSell app={app} mobile={mobile} />;
  else if (S.tab === 'inbox') page = <GzxInbox app={app} S={S} mobile={mobile} />;
  else if (S.tab === 'profile') page = <GzxProfile app={app} S={S} mobile={mobile} />;
  else page = <GzxDiscover app={app} S={S} mobile={mobile} />;
  return (
    <div className={cls}>
      {mobile ? <GzxMobileTop app={app} go={go} /> : <GzxTopNav app={app} S={S} go={go} badges={badges} />}
      <main className="gzx-main" data-screen-label={S.tab}>{page}</main>
      {mobile && <GzxBottomNav tab={S.tab} go={go} badges={badges} />}
      {sheet && sheet.type === 'detail' && <GzxDetail key={sItem.id} it={sItem} app={app} S={S} mobile={mobile} />}
      {drawer.length > 0 && <>{!mobile && <div className="gzx-scrim" style={{ zIndex: 305 }} onClick={closeAll}></div>}<div className="gz web gzx-drawer">{drawer}</div></>}
      <div className="gz web gzx-dlg">
        {sheet && sheet.type === 'offer' && <OfferSheet key={sItem.id} item={sItem} now={app.now} onClose={() => app.setSheet(null)} onSend={S.sendOffer} />}
        {sheet && sheet.type === 'filter' && <FilterSheet f={app.f} setF={app.setF} onClose={() => app.setSheet(null)} count={(ff) => S.filterFn(ff).filter((i) => !ids.includes(i.id)).length} />}
        {sheet && sheet.type === 'loc' && <LocationSheet f={app.f} setF={app.setF} onClose={() => app.setSheet(null)} />}
        {sheet && sheet.type === 'report' && <ReportSheet key={sItem.id} item={sItem} onClose={() => app.setSheet(null)} onSubmit={S.submitReport} />}
        {shareIt && <ShareListingSheet key={S.shareId} app={app} m={shareIt} onClose={() => app.setShareId(null)} />}
        {sheet && sheet.type === 'logout' && (
          <Sheet onClose={() => app.setSheet(null)}>
            <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
              <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>Log out of Swipas?</div>
              <div className="gz-sm gz-mute" style={{ marginBottom: 20 }}>{app.mine.some((m) => m.exp > app.now) ? 'Your live listings stay up and you can still get offers. ' : ''}{GZ_LIVE ? "You'll need your email to log back in." : "You'll need your phone number or email to log back in."}</div>
            </div>
            <button className="gz-btn block" style={{ height: 56, fontSize: 17, background: 'var(--danger)', color: '#fff' }} onClick={logout}>Log out</button>
            <button className="gz-btn block" style={{ marginTop: 6, height: 52, fontSize: 16 }} onClick={() => app.setSheet(null)}>Cancel</button>
          </Sheet>
        )}
        {sheet && sheet.type === 'delete' && <DeleteAccountSheet app={app} onClose={() => app.setSheet(null)} onDeleted={() => { closeAll(); setMode('signup'); S.signedOut(); app.toast({ msg: 'Your account has been deleted', icon: 'check-circle' }); }} />}
        {S.ceo && <CeoWelcome r={S.ceo} onClose={() => S.setCeo(false)} />}
      </div>
      <div className="gz web gzx-float"><PushBanner app={app} /></div>
      <GzxToast t={S.t} onAct={S.onToastAct} />
    </div>
  );
}
Object.assign(window, { useGzxMobile, GzxTopNav, GzxMobileTop, GzxBottomNav, GzxToast, WebShell, gzxLoc });

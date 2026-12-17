function PushBanner({ app }) {
  const p = app.push;
  if (!p) return null;
  return (
    <button key={p.id} className="gz-push" onClick={() => app.openNotif(p)}>
      <span className="gz-push-ic"><Ic n={p.icon} s={20} /></span>
      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
        <span className="gz-between" style={{ alignItems: 'baseline', gap: 8 }}><span style={{ fontWeight: 600, fontSize: 14 }}>{p.title}</span><span style={{ fontSize: 12, color: 'rgba(255,255,255,.72)', flexShrink: 0 }}>now</span></span>
        <span style={{ display: 'block', fontSize: 13, lineHeight: '18px', color: 'rgba(255,255,255,.72)' }}>{p.body}</span>
        {p.act && <span style={{ display: 'inline-flex', marginTop: 8, padding: '6px 12px', borderRadius: 999, background: '#fff', color: 'var(--ink)', fontSize: 13, fontWeight: 600 }}>{p.act}</span>}
      </span>
    </button>
  );
}

const gzAgo = (ms) => ms < 60000 ? 'now' : ms < 3600000 ? Math.floor(ms / 60000) + 'm' : Math.floor(ms / 3600000) + 'h';
function NotifCenter({ app }) {
  const { notifs, setNotifOpen, openNotif, setNotifs } = app;
  useEffect(() => () => setNotifs((xs) => xs.map((x) => ({ ...x, read: true }))), []);
  return (
    <div className="gz-full">
      <Header title="Notifications" left={<button className="gz-iconbtn" onClick={() => setNotifOpen(false)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body">
        {!notifs.length && <div className="gz-sm gz-mute" style={{ padding: '40px 32px', textAlign: 'center' }}>Meetup updates and reminders appear here.</div>}
        <div className="gz-list">
          {notifs.map((n) => (
            <button key={n.id} className="gz-li" onClick={() => openNotif(n)} style={{ alignItems: 'flex-start' }}>
              <span style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: n.read ? 'var(--surface-soft)' : 'var(--ink)', color: n.read ? 'var(--ink)' : '#fff' }}><Ic n={n.icon} s={20} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gz-between" style={{ alignItems: 'baseline', gap: 8 }}><span style={{ fontWeight: 600, fontSize: 15 }}>{n.title}</span><span className="gz-cap gz-mute" style={{ flexShrink: 0 }}>{n.at ? gzAgo(app.now - n.at) : n.when}</span></div>
                <div className="gz-sm gz-mute">{n.body}</div>
                {n.act && <span className="gz-badge" style={{ marginTop: 8 }}>{n.act}</span>}
              </div>
              {!n.read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--cobalt)', marginTop: 6, flexShrink: 0 }}></span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const gzMeetSeq = (t, meet, amt, reschedule) => {
  const s = GZ_SELLERS[t.seller], fn = s.name.split(' ')[0], spot = meet.spot.split(',')[0], when = meet.when.toLowerCase();
  if (reschedule) return [
    { d: 800, icon: 'calendar-dots', title: 'Meetup updated', body: `Now at ${spot}, ${when}. ${fn} has been told.` },
    { d: 5000, icon: 'user-check', title: `${fn} confirmed the new time`, body: `See you at ${meet.spot}, ${when}.`, msg: `New time works. See you at ${spot}.` },
  ];
  return [
    { d: 800, icon: 'calendar-check', title: 'Inspection booked', body: `${meet.spot}, ${when}. ${gzNaira(amt)} is secured in escrow.` },
    { d: 5000, icon: 'user-check', title: `${fn} confirmed your meetup`, body: `They'll bring the item to ${spot}, ${when}.`, msg: `Confirmed. I'll be at ${spot}, ${when}.` },
    { d: 11000, icon: 'alarm', title: 'Meetup in 1 hour', body: `Leave in about 20 minutes to reach ${spot} on time. Share your trip with a trusted contact.`, act: 'Get directions' },
    { d: 17000, icon: 'map-pin-area', title: `You're at ${spot}`, body: `Let ${fn} know you've arrived, then inspect the item before you release payment.`, act: "I've arrived", arrive: true },
  ];
};
// Meetup changes: once a meetup is paid for, each person can move or cancel meetups 3 times in
// 24 hours (enforced by the database: supabase/meetup-limit.sql).
const GZ_MEET_MAX = 3, GZ_MEET_WIN = 24 * GZ_H;
const gzMeetQuota = (log, now) => {
  const recent = (log || []).filter((x) => now - x < GZ_MEET_WIN).sort((a, b) => a - b);
  return { used: recent.length, left: Math.max(0, GZ_MEET_MAX - recent.length), resetIn: recent.length ? Math.max(0, recent[0] + GZ_MEET_WIN - now) : 0 };
};
const gzMeetWait = (ms) => { const t = Math.max(1, Math.ceil(ms / GZ_M)), h = Math.floor(t / 60), m = t % 60; return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; };
function MeetQuotaNote({ q, style }) {
  if (q.used < 2) return null;
  const out = q.left === 0;
  return (
    <div role="status" className="gz-row" style={{ gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 12, background: 'color-mix(in srgb, var(--warning, #f5a524) 9%, var(--white, #fff))', color: 'var(--black, #191c1f)', textAlign: 'left', ...style }}>
      <Ic n={out ? 'lock-simple' : 'info'} s={18} style={{ flexShrink: 0, marginTop: 1, color: '#a35a00' }} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, lineHeight: 1.4 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{out ? 'Meetup change limit reached' : '1 meetup change left'}</span>
        <span className="gz-cap" style={{ color: 'var(--text-secondary)' }}>{out ? `You can reschedule or cancel again in ${gzMeetWait(q.resetIn)}.` : `You've made ${q.used} changes in the last 24 hours. This resets in ${gzMeetWait(q.resetIn)}.`}</span>
      </span>
    </div>
  );
}
Object.assign(window, { PushBanner, NotifCenter, gzMeetSeq, GZ_MEET_MAX, gzMeetQuota, gzMeetWait, MeetQuotaNote });

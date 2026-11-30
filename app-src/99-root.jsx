// Swipas web app entry (swipas.com/app).
// On phones the app fills the screen. On larger screens it sits in a phone frame.
// URL options: ?start=discover|saved|sell|inbox|profile  ?invite=1  ?returning=1

const GZ_WEB_Q = new URLSearchParams(location.search);
const GZ_WEB_START = ['discover', 'saved', 'sell', 'inbox', 'profile'].includes(GZ_WEB_Q.get('start')) ? GZ_WEB_Q.get('start') : 'onboarding';
const GZ_WEB_PLATFORM = /android/i.test(navigator.userAgent) ? 'android' : 'ios';
const gzWebPhone = () => GZ_LIVE || matchMedia('(max-width: 600px), (max-height: 640px) and (pointer: coarse)').matches;

function WebRoot() {
  const [phone, setPhone] = useState(gzWebPhone);
  const [sc, setSc] = useState(1);
  const [darkChrome, setDarkChrome] = useState(false);
  useEffect(() => {
    const fit = () => { setPhone(gzWebPhone()); setSc(Math.min(1, (innerHeight - 40) / 874, (innerWidth - 32) / 402)); };
    fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
  }, []);
  useEffect(() => { const h = (e) => setDarkChrome(!!e.detail); addEventListener('gz-dark-chrome', h); return () => removeEventListener('gz-dark-chrome', h); }, []);

  const app = <SwipasApp platform={GZ_WEB_PLATFORM} start={GZ_LIVE ? 'onboarding' : GZ_WEB_START} invite={GZ_WEB_Q.get('invite') === '1'} newUser={GZ_WEB_Q.get('returning') !== '1'} />;
  if (phone) return <div className="gz-web-full">{app}</div>;
  return (
    <div className="gz-web-stage">
      <aside className="gz-web-side">
        <a href="/" className="gz-web-logo" aria-label="Swipas home"><img src="/assets/swipas-logo.svg" alt="Swipas" /></a>
        <h1>Nearby deals in 24 hrs.</h1>
        <p>This is a preview of the Swipas app with sample listings. Swipe, make offers and explore every screen. Nothing you do here is real.</p>
        <p className="gz-web-tip"><i className="ph ph-device-mobile"></i><span>Open <b>swipas.com/app</b> on your phone for the full-screen version.</span></p>
        <a href="/#get" className="gz-web-cta">Join the waitlist</a>
      </aside>
      <div className="gz-web-device" style={{ zoom: sc }}>
        <IOSDevice dark={darkChrome}>{app}</IOSDevice>
      </div>
    </div>
  );
}

// app.swipas.com (the web build): the computer layout, signed in with real accounts.
// "Keep me logged in" unticked: forget the sign-in once the browser has been closed.
function gzxForgetTempSession() {
  try {
    if (localStorage.getItem('swipas-web-temp') === '1' && !sessionStorage.getItem('swipas-web-open')) {
      localStorage.removeItem('swipas-app'); localStorage.removeItem('swipas-web-temp');
    }
  } catch (_) {}
}
if (GZ_WEB) gzxForgetTempSession();

ReactDOM.createRoot(document.getElementById('root')).render(GZ_WEB
  ? <SwipasApp web platform="web" start={GZ_WEB_Q.get('start') === 'login' ? 'login' : 'signup'} newUser />
  : <WebRoot />);

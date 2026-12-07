// The picture shown when someone shares a swipas.com link (WhatsApp, LinkedIn, X, iMessage…).
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Swipas. Nearby secondhand deals in 24hrs. Get Swipas at swipas.com.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const font = (w: number) => readFile(join(process.cwd(), `public/fonts/saprona-${w}.ttf`));

/** [colour, x, y, rotation, icon] — the same item stickers as the homepage (Phosphor Fill glyphs: couch, TV, bike, T-shirt). */
const STICK: [string, number, number, number, string][] = [
  ['#00a87e', 760, 70, -10, '\ue7f6'],
  ['#e61e49', 1010, 140, 12, '\ueae6'],
  ['#ec7e00', 790, 380, 9, '\ue0d6'],
  ['#007bc2', 1000, 430, -14, '\ue670'],
];

export default async function Image() {
  const [f500, f400, icons] = await Promise.all([font(500), font(400), readFile(join(process.cwd(), 'public/fonts/phosphor-fill-normal.ttf'))]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(135deg, #e4e9f8 0%, #f1f2f6 55%, #dfe6f8 100%)', fontFamily: 'Saprona', color: '#191c1f' }}>
        {STICK.map(([c, x, y, r, ic]) => (
          <div key={c} style={{ position: 'absolute', left: x, top: y, width: 150, height: 150, borderRadius: 34, background: c, transform: `rotate(${r}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: 'Phosphor', fontSize: 72 }}>{ic}</div>
        ))}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 0 0 80px', width: 760 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 36 }}>
            <svg width="54" height="60" viewBox="110 72 272 304" fill="#191c1f">
              <path d="M117.132,79.627l74.819,0l89.125,93.435l-93.787,97.945l-75.728,0l94.316,-97.945l-88.745,-93.435Z" />
              <path d="M373.945,176.081l-74.962,-0.123l-90.262,91.696l92.581,100.142l75.723,-0.129l-93.11,-99.093l90.03,-92.494Z" fillOpacity="0.59" />
            </svg>
            <span style={{ fontSize: 48, fontWeight: 500, letterSpacing: -1 }}>Swipas</span>
          </div>
          <div style={{ fontSize: 76, fontWeight: 500, lineHeight: 1, letterSpacing: -3 }}>Nearby</div>
          <div style={{ fontSize: 76, fontWeight: 500, lineHeight: 1.04, letterSpacing: -3 }}>secondhand</div>
          <div style={{ fontSize: 76, fontWeight: 500, lineHeight: 1.04, letterSpacing: -3 }}>deals in 24hrs.</div>
          <div style={{ fontSize: 32, fontWeight: 400, marginTop: 30, color: '#505a63' }}>Swipe deals from people near you.</div>
          <div style={{ display: 'flex', marginTop: 34 }}>
            <div style={{ display: 'flex', background: '#000', color: '#fff', borderRadius: 999, padding: '16px 30px', fontSize: 28, fontWeight: 500 }}>Get Swipas · swipas.com</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Saprona', data: f500, style: 'normal', weight: 500 },
        { name: 'Saprona', data: f400, style: 'normal', weight: 400 },
        { name: 'Phosphor', data: icons, style: 'normal', weight: 400 },
      ],
    },
  );
}

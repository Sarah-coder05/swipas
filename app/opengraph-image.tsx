// The picture shown when someone shares a swipas.com link (WhatsApp, LinkedIn, X, iMessage…).
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Swipas. Nearby secondhand deals in 24hrs.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const font = (w: number) => readFile(join(process.cwd(), `public/fonts/saprona-${w}.ttf`));

export default async function Image() {
  const [f500, f400] = await Promise.all([font(500), font(400)]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#000', color: '#fff', fontFamily: 'Saprona', padding: '80px 88px' }}>
        <div style={{ fontSize: 40, fontWeight: 500, letterSpacing: -0.5 }}>Swipas</div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', fontSize: 112, fontWeight: 500, lineHeight: 1, letterSpacing: -3 }}>
          <span>Nearby</span>
          <span>secondhand</span>
          <span>deals in 24hrs</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 'auto', fontSize: 28, fontWeight: 400, color: '#d8dbe0' }}>
          <div style={{ width: 12, height: 12, borderRadius: 999, background: '#6d6cf0' }} />
          swipas.com
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Saprona', data: f500, style: 'normal', weight: 500 },
        { name: 'Saprona', data: f400, style: 'normal', weight: 400 },
      ],
    },
  );
}

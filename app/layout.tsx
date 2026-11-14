import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SITE_DESC, SITE_NAME, SITE_TITLE, SITE_URL } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: '%s · Swipas' },
  description: SITE_DESC,
  applicationName: SITE_NAME,
  keywords: ['Swipas', 'marketplace', 'Abuja', 'Nigeria', 'buy and sell', 'second-hand', 'local deals'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESC,
    url: '/',
    locale: 'en_NG',
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESC },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

/** Tells search engines who Swipas is (helps "Swipas" searches show the right site name and logo). */
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': SITE_URL + '/#org', name: SITE_NAME, url: SITE_URL, logo: SITE_URL + '/assets/swipas-logo.svg', description: SITE_DESC, email: 'support@swipas.com' },
    { '@type': 'WebSite', '@id': SITE_URL + '/#site', name: SITE_NAME, alternateName: 'Swipas marketplace', url: SITE_URL, publisher: { '@id': SITE_URL + '/#org' } },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}

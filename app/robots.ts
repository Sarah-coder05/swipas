import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** /robots.txt: let search engines in, point them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/app-live'] },
    sitemap: SITE_URL + '/sitemap.xml',
    host: SITE_URL,
  };
}

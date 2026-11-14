import type { MetadataRoute } from 'next';
import { GWP_NEWS } from '@/lib/pages-data';
import { SITE_URL } from '@/lib/site';

/** /sitemap.xml: every public page, for Google Search Console. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: SITE_URL + path, lastModified: now, priority });
  return [
    page('/', 1),
    page('/about', 0.8),
    page('/press', 0.7),
    ...GWP_NEWS.map((n) => page('/press/' + n[5].replace(/^news-/, ''), 0.5)),
    page('/safety', 0.7),
    page('/prohibited', 0.6),
    page('/terms', 0.3),
    page('/privacy', 0.3),
  ];
}

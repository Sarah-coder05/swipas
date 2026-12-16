import type { MetadataRoute } from 'next';
import { listPress } from '@/lib/press-server';
import { SITE_URL } from '@/lib/site';

/** /sitemap.xml: every public page, for Google Search Console. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const press = await listPress();
  const now = new Date();
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: SITE_URL + path, lastModified: now, priority });
  return [
    page('/', 1),
    page('/about', 0.8),
    page('/press', 0.7),
    ...press.map((p) => ({ ...page('/press/' + p.slug, 0.5), lastModified: p.published_at ? new Date(p.published_at) : now })),
    page('/safety', 0.7),
    page('/prohibited', 0.6),
    page('/list-your-item', 0.7),
    page('/terms', 0.3),
    page('/privacy', 0.3),
    page('/policies', 0.3),
    page('/delete-account', 0.2),
  ];
}

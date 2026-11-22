// Reads published press stories for the public pages. The result is cached and tagged
// "press"; publishing from the admin calls /api/admin/press-revalidate, which clears it.
import { SUPABASE_KEY, SUPABASE_URL } from './supabase-config';
import { PRESS_FIELDS, type PressPost } from './press';

export const PRESS_TAG = 'press';

async function query(params: string): Promise<PressPost[]> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/press_posts?select=${PRESS_FIELDS}&status=eq.published&${params}`, {
      headers: { apikey: SUPABASE_KEY },
      // Also refresh every 10 minutes, in case a publish didn't clear the cache.
      next: { tags: [PRESS_TAG], revalidate: 600 },
    });
    if (!res.ok) return [];
    return (await res.json()) as PressPost[];
  } catch {
    return [];
  }
}

/** Newest first. */
export const listPress = () => query('order=published_at.desc');

export async function getPress(slug: string): Promise<PressPost | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return (await query('slug=eq.' + slug + '&limit=1'))[0] ?? null;
}

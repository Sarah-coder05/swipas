// Press stories: shared types and helpers (safe in the browser and on the server).
// Stories live in Supabase (public.press_posts, see supabase/press-setup.sql) and are
// written and published from www.swipas.com/admin (Press tab).

export const PRESS_TAGS = ['Launch', 'Product', 'Story', 'Company', 'Safety'] as const;
export type PressTag = (typeof PRESS_TAGS)[number];

/** Icon, label colour and soft cover tint for each tag. */
export const TAG_LOOK: Record<PressTag, { icon: string; color: string; tint: string }> = {
  Launch: { icon: 'rocket-launch', color: 'var(--teal)', tint: '#e2f3ee' },
  Product: { icon: 'sparkle', color: 'var(--pink)', tint: '#f6e7f1' },
  Story: { icon: 'book-open-text', color: 'var(--orange)', tint: '#fbeee6' },
  Company: { icon: 'users-three', color: 'var(--light-blue)', tint: '#e4e9f8' },
  Safety: { icon: 'shield-check', color: 'var(--teal)', tint: '#fbf3df' },
};
export const tagLook = (t: string) => TAG_LOOK[t as PressTag] ?? TAG_LOOK.Product;

/** What the public pages need. The admin reads the full row (see PressRow in lib/admin/data). */
export type PressPost = {
  slug: string;
  title: string;
  tag: string;
  dek: string;
  body: string;
  quote: string;
  quote_by: string;
  cover_url: string | null;
  published_at: string | null;
};
export const PRESS_FIELDS = 'slug,title,tag,dek,body,quote,quote_by,cover_url,published_at';

/** Paragraphs are separated by a blank line in the editor. */
export const paragraphs = (body: string) => body.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

export const pressDate = (t: string | null) => (t ? new Date(t) : new Date()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });

/** "Waitlist opens in Abuja!" → "waitlist-opens-in-abuja" */
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');

/** Slugs the site already uses under /press. */
export const RESERVED_SLUGS = ['preview'];

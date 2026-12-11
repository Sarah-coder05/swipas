// "List your item" (pre-launch item interest): the choices and checks shared by the public form
// (components/pages/ListYourItem.tsx), the server (/api/item-interest) and the super admin tab.
// The database checks the same rules again (supabase/item-interest.sql).

export const II_CATS: [string, string][] = [
  ['Phones & tablets', 'device-mobile'], ['Electronics', 'television-simple'], ['Appliances', 'washing-machine'], ['Furniture & home', 'armchair'],
  ['Fashion', 't-shirt'], ['Baby & kids', 'baby'], ['Sports & fitness', 'barbell'], ['Other', 'dots-three'],
];
export const II_CONDS = ['New', 'Like new', 'Good', 'Fair'] as const;
export const II_WHEN = ['Right away', 'Within a month', 'Just curious'] as const;
export const II_CITIES = ['Abuja', 'Lagos', 'Port Harcourt', 'Ibadan', 'Kano', 'Other'] as const;
export const II_HEARD = ['WhatsApp', 'Instagram', 'TikTok', 'X (Twitter)', 'Facebook', 'A friend', 'Other'] as const;
export const II_STATUSES = ['New', 'Contacted', 'Listed', 'Unsubscribed'] as const;
export type IIStatus = (typeof II_STATUSES)[number];

/** Lowest price the form accepts (the design's ₦2,000; listings in the app currently start at ₦5,000). */
export const II_MIN_PRICE = 2000;
export const II_MAX_ITEMS = 5;
/** What people agree to on the form. Stored wording, so it can be shown back if anyone asks. */
export const II_CONSENT = 'Email me when Swipas launches, plus occasional news about Swipas. I can unsubscribe any time.';

export const iiEmailOk = (v: string) => v.length <= 254 && /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v) && !/\.\./.test(v);
/** Nigerian mobile: 0 then 7, 8 or 9, then 0 or 1, then 8 digits (spaces allowed). */
export const iiPhoneOk = (v: string) => !v || /^0[789][01]\d{8}$/.test(v.replace(/\s/g, ''));

export type IIItemIn = { name: string; category: string; category_other: string | null; condition: string; price_ngn: number | null; timing: string; photo: boolean };
export type IISubmission = { first_name: string; email: string; phone: string | null; city: string; area: string | null; heard_from: string | null; consent: boolean; items: IIItemIn[] };

/** Checks a submission the way the form does. Returns the first problem, or null. */
export function iiProblem(s: IISubmission): string | null {
  if (!Array.isArray(s.items) || s.items.length < 1 || s.items.length > II_MAX_ITEMS) return 'items';
  for (const it of s.items) {
    if (typeof it.name !== 'string' || it.name.trim().length < 3 || it.name.trim().length > 60) return 'item_name';
    if (!II_CATS.some(([c]) => c === it.category)) return 'item_category';
    if (it.category === 'Other' && (typeof it.category_other !== 'string' || it.category_other.trim().length < 2 || it.category_other.trim().length > 40)) return 'item_category';
    if (!(II_CONDS as readonly string[]).includes(it.condition)) return 'item_condition';
    if (!(II_WHEN as readonly string[]).includes(it.timing)) return 'item_timing';
    if (it.price_ngn != null && (!Number.isInteger(it.price_ngn) || it.price_ngn < II_MIN_PRICE || it.price_ngn > 100_000_000)) return 'item_price';
  }
  if (typeof s.first_name !== 'string' || s.first_name.replace(/[^A-Za-z]/g, '').length < 2 || s.first_name.trim().length > 40) return 'first_name';
  if (typeof s.email !== 'string' || !iiEmailOk(s.email)) return 'email';
  if (s.phone != null && (typeof s.phone !== 'string' || !iiPhoneOk(s.phone))) return 'phone';
  if (typeof s.city !== 'string' || s.city.trim().length < 2 || s.city.trim().length > 40) return 'city';
  if (s.area != null && (typeof s.area !== 'string' || s.area.length > 60)) return 'area';
  if (s.heard_from != null && (typeof s.heard_from !== 'string' || s.heard_from.length > 70)) return 'heard_from';
  if (s.consent !== true) return 'consent';
  return null;
}

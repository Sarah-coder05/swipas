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

/** Most second-hand items someone can say they have. */
export const II_MAX_COUNT = 99;
/** What people agree to on the form. Stored wording, so it can be shown back if anyone asks. */
export const II_CONSENT = 'Email me when Swipas launches, plus occasional news about Swipas. I can unsubscribe any time.';

export const iiEmailOk = (v: string) => v.length <= 254 && /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v) && !/\.\./.test(v);
/** Nigerian mobile: 0 then 7, 8 or 9, then 0 or 1, then 8 digits (spaces allowed). */
export const iiPhoneOk = (v: string) => !v || /^0[789][01]\d{8}$/.test(v.replace(/\s/g, ''));

export type IISubmission = {
  first_name: string; email: string; phone: string | null; city: string; area: string | null; heard_from: string | null; consent: boolean;
  item_count: number; categories: string[]; category_other: string | null; conditions: string[]; timing: string;
};

/** Checks a submission the way the form does. Returns the first problem, or null. */
export function iiProblem(s: IISubmission): string | null {
  if (!Number.isInteger(s.item_count) || s.item_count < 1 || s.item_count > II_MAX_COUNT) return 'item_count';
  if (!Array.isArray(s.categories) || s.categories.length < 1 || s.categories.length > II_CATS.length || !s.categories.every((c) => II_CATS.some(([k]) => k === c))) return 'categories';
  if (s.categories.includes('Other') && (typeof s.category_other !== 'string' || s.category_other.trim().length < 2 || s.category_other.trim().length > 40)) return 'categories';
  if (!Array.isArray(s.conditions) || s.conditions.length < 1 || s.conditions.length > II_CONDS.length || !s.conditions.every((c) => (II_CONDS as readonly string[]).includes(c))) return 'conditions';
  if (!(II_WHEN as readonly string[]).includes(s.timing)) return 'timing';
  if (typeof s.first_name !== 'string' || s.first_name.replace(/[^A-Za-z]/g, '').length < 2 || s.first_name.trim().length > 40) return 'first_name';
  if (typeof s.email !== 'string' || !iiEmailOk(s.email)) return 'email';
  if (s.phone != null && (typeof s.phone !== 'string' || !iiPhoneOk(s.phone))) return 'phone';
  if (typeof s.city !== 'string' || s.city.trim().length < 2 || s.city.trim().length > 40) return 'city';
  if (s.area != null && (typeof s.area !== 'string' || s.area.length > 60)) return 'area';
  if (s.heard_from != null && (typeof s.heard_from !== 'string' || s.heard_from.length > 70)) return 'heard_from';
  if (s.consent !== true) return 'consent';
  return null;
}

'use client';
// Shared pieces for the admin pages (www.swipas.com/admin): Supabase client, types and labels.
import type { CSSProperties } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase-config';

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'swipas-admin' },
    });
  }
  return client;
}

export type Role = 'admin' | 'super_admin' | 'editor';
/** `press`: an admin who also writes press stories (sent for review, like a press editor). */
export type Admin = { email: string; name: string; role: Role; press?: boolean; added_by: string | null; created_at: string };
/** Can open the Press tab. */
export const canPress = (a: Pick<Admin, 'role' | 'press'>) => a.role === 'super_admin' || a.role === 'editor' || (a.role === 'admin' && !!a.press);
/** What each role is called on screen, and what it can open. */
export const ROLES: { id: Role; label: string; desc: string }[] = [
  { id: 'admin', label: 'Admin', desc: 'Sellers and waitlist' },
  { id: 'super_admin', label: 'Super admin', desc: 'Everything, including the team and publishing press stories' },
  { id: 'editor', label: 'Press editor', desc: 'Press only. Writes stories for a super admin to approve' },
];
export const roleLabel = (r: Role) => ROLES.find((x) => x.id === r)?.label ?? r;
/** Each person's roles. An admin can also hold the Press editor role (admins.press). */
export const rolesOf = (a: Pick<Admin, 'role' | 'press'>): Role[] => (a.role === 'admin' && a.press ? ['admin', 'editor'] : [a.role]);
export const personRole = (a: Pick<Admin, 'role' | 'press'>) => rolesOf(a).map(roleLabel).join(' + ');
/** The choices in the Role menus on the Team page. */
export const ACCESS = [
  { id: 'admin', role: 'admin', press: false, label: 'Admin' },
  { id: 'editor', role: 'editor', press: false, label: 'Press editor' },
  { id: 'admin_press', role: 'admin', press: true, label: 'Admin + Press editor' },
  { id: 'super_admin', role: 'super_admin', press: false, label: 'Super admin' },
] as const;
export type AccessId = (typeof ACCESS)[number]['id'];
export const accessOf = (a: Pick<Admin, 'role' | 'press'>): AccessId => (a.role === 'admin' && a.press ? 'admin_press' : a.role);
export type StageId = 'new' | 'contacted' | 'interested' | 'onboarding' | 'converted' | 'closed';
export type Seller = {
  id: number;
  waitlist_id: number | null;
  source: 'waitlist' | 'manual' | 'lead_sheet';
  name: string;
  email: string | null;
  phone: string | null;
  area: string | null;
  category: string | null;
  sells: string | null;
  link: string | null;
  channel: string | null;
  found_on: string | null;
  address: string | null;
  handle: string | null;
  website: string | null;
  legacy_id: string | null;
  stage: StageId;
  closed_reason: string | null;
  assignee: string | null;
  checklist: Record<string, boolean>;
  stage_at: string;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
};
export type SellerEvent = { id: number; seller_id: number; at: string; by_email: string | null; kind: 'created' | 'stage' | 'assign' | 'check' | 'edit' | 'note'; text: string };
export type PressRow = {
  id: number; slug: string; title: string; tag: string; dek: string; body: string; quote: string; quote_by: string;
  cover_url: string | null; status: 'draft' | 'review' | 'published'; published_at: string | null;
  created_at: string; created_by: string | null; updated_at: string; updated_by: string | null;
};
export type PayRow = {
  id: string; offer_id: string; amount: number; method: 'payscrow' | 'pandascrow' | 'paystack' | 'wallet'; reference: string;
  status: 'pending' | 'held' | 'disputed' | 'released' | 'refunded' | 'expired';
  handed_over_at: string | null; dispute_note: string | null; released_amount: number | null; fee: number | null; seller_amount: number | null;
  refunded_amount: number | null; closed_by: string | null; payout_status: 'none' | 'waiting_account' | 'processing' | 'paid' | 'failed';
  payout_error: string | null; created_at: string; buyer_id: string; seller_id: string;
  /** Buyer or seller is on Swipas Pro: their reported problems go first (priority dispute resolution). */
  pro?: boolean;
  buyer: { name: string } | null; seller: { name: string } | null; offers: { listings: { title: string } | null } | null;
};
export const PAY_FIELDS = 'id,offer_id,buyer_id,seller_id,amount,method,reference,status,handed_over_at,dispute_note,released_amount,fee,seller_amount,refunded_amount,closed_by,payout_status,payout_error,created_at,'
  + 'buyer:profiles!payments_buyer_id_fkey(name),seller:profiles!payments_seller_id_fkey(name),offers(listings(title))';
export type Signup = { id: number; name: string; email: string; role: 'Buy' | 'Sell' | 'Both'; created_at: string; flagged: boolean };

export const STAGES: { id: Exclude<StageId, 'closed'>; label: string; desc: string; next: string | null }[] = [
  { id: 'new', label: 'New', desc: 'Not contacted yet', next: 'Mark contacted' },
  { id: 'contacted', label: 'Contacted', desc: 'Message sent, waiting to hear back', next: 'Mark interested' },
  { id: 'interested', label: 'Interested', desc: 'Replied and wants to sell', next: 'Start onboarding' },
  { id: 'onboarding', label: 'Onboarding', desc: 'Setting up their account and first items', next: 'Mark converted' },
  { id: 'converted', label: 'Converted', desc: 'First listing is ready', next: null },
];
export const CLOSED = { id: 'closed' as const, label: 'Closed', desc: 'Not a fit right now' };
export const ORDER = STAGES.map((s) => s.id) as StageId[];
export const LABEL: Record<StageId, string> = Object.fromEntries([...STAGES, CLOSED].map((s) => [s.id, s.label])) as Record<StageId, string>;
export const TIPS: Record<string, string> = {
  new: 'Send the first message. Start with sellers who left a phone number or joined most recently.',
  contacted: 'Waiting on replies. Follow up after 3 days, then close the lead if there is still no answer.',
  interested: 'Agree on what they will list first, then start onboarding.',
  onboarding: 'Work through the checklist: account, photos and prices, first listing.',
  converted: 'Ready sellers. Check in before launch and ask who else they know.',
  closed: 'Closed leads. Reopen anyone worth another try.',
  followup: 'Contacted 3 or more days ago with no change. Send a reminder or close the lead.',
};
export const REASONS = ['Not interested', 'No reply after follow-ups', 'Wrong or dead number', 'Duplicate lead', 'Other'];
export const CHECKS: [string, string][] = [
  ['account', 'Seller account created'],
  ['photos', 'Item photos and prices received'],
  ['listing', 'First listing ready'],
];
export const CATS = ['Clothing & Apparel', 'Shoes & Handbags', 'Mobile Phones & Gadgets', 'Electronics & Appliances', 'Furniture & Home', "Family & Children's Items", 'Pet Items', 'Accessories & General Stores'];

export const DAY = 86_400_000;
export const FOLLOW_DAYS = 3;
export const isDue = (s: Seller) => s.stage === 'contacted' && Date.now() - Date.parse(s.stage_at) >= FOLLOW_DAYS * DAY;
export const stageVars = (id: string) => {
  const k = id === 'followup' ? 'contacted' : id || 'new';
  return { '--c': `var(--s-${k})`, '--cb': `var(--s-${k}-bg)` } as CSSProperties;
};

export const fmt = (t: string | number) => {
  try {
    return new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};
export const SOURCE_LABEL = (s: Pick<Seller, 'source' | 'channel'>) => (s.source === 'waitlist' ? 'Waitlist' : s.source === 'lead_sheet' ? s.channel || 'Lead sheet' : 'Team');
export const fmtDay = (t: string | number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const ago = (t: string | number) => {
  const d = Math.floor((Date.now() - new Date(t).getTime()) / DAY);
  return d <= 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`;
};
export const pct = (a: number, b: number) => (b ? Math.round((a * 100) / b) : 0);
export const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? '';
export const initial = (n: string | null | undefined) => (n || '?').trim().charAt(0).toUpperCase() || '?';

/** Nigerian numbers → a WhatsApp chat link ("0803…" or "234803…"). */
export function waLink(phone: string | null, text: string) {
  const d = String(phone || '').split(',')[0].replace(/\D/g, '');
  let n = '';
  if (d.length === 11 && d[0] === '0' && '789'.includes(d[1])) n = '234' + d.slice(1);
  else if (d.length === 13 && d.startsWith('234')) n = d;
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : '';
}
export const safeUrl = (u: string | null) => {
  let s = String(u || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
};

export function firstMessage(s: Seller, me: string) {
  const who = firstName(s.name) || 'there';
  if (s.source === 'waitlist') {
    return `Hello ${who}, this is ${me} from Swipas. Thanks for joining our waitlist as a seller! We'd love to help you get your first items ready before we launch. Can I share how it works?`;
  }
  const raw = s.sells?.trim() || 'items';
  const items = raw.charAt(0).toLowerCase() + raw.slice(1);
  return `Hello ${who}, this is ${me} from Swipas, a new marketplace in Abuja where every listing lasts 24 hours. We'd like to help you list your ${items} for free so more buyers near you can find them. Can I share how it works?`;
}

/** Turns database error codes into plain sentences. */
export function errText(msg: string | undefined) {
  if (!msg) return 'Something went wrong. Check your connection and try again.';
  if (msg.includes('last_super_admin')) return 'The team needs at least one super admin. Make someone else a super admin first.';
  if (msg.includes('row-level security') && msg.includes('press_posts')) return 'You don’t have permission to do that. Only a super admin can publish or change a live story.';
  if (msg.includes('duplicate key') && msg.includes('press_posts_slug')) return 'Another story already uses that web address. Change it a little.';
  if (msg.includes('duplicate key') && msg.includes('admins_pkey')) return 'That email is already on the team.';
  if (msg.includes('duplicate key') && msg.includes('waitlist_id')) return 'That person is already in the seller pipeline.';
  if (msg.includes('row-level security') || msg.includes('permission denied')) return "You don't have permission to do that.";
  return 'That change did not save. Check your connection and try again.';
}

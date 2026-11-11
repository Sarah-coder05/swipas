// Shared waitlist rules, used by both the form (client) and the API route (server).

export type Role = 'Buy' | 'Sell' | 'Both';
export const ROLES: readonly Role[] = ['Buy', 'Sell', 'Both'];

export const NAME_RE = /^[A-Za-z'-]{2,}( +[A-Za-z'-]{2,})+$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normName = (s: string) => s.trim().replace(/\s+/g, ' ');
export const normEmail = (s: string) => s.trim().toLowerCase();

/** What POST /api/waitlist returns. */
export type JoinResult =
  | { ok: true; status: 'joined' | 'already_joined' }
  | { ok: false; error: 'invalid_name' | 'invalid_email' | 'invalid_role' | 'bad_request' | 'server_error' };

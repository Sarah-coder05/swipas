// Public Supabase settings. The publishable key is designed to be public: on its own it can
// only call the waitlist functions, and admin data is protected by row level security.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://vwwhngfxjtazvyiiusbo.supabase.co';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_sZOqM0q4FzQ6p7MTx68U1A_TTOt6Tmd';

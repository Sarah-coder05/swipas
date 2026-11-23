// A shared listing (swipas.com/l/<id>): what anyone may see without signing in. Comes from the
// database function public.listing_card (supabase/listing-flow.sql): photo, title, price,
// condition, area name and time left. Nothing about the seller or where exactly they are.
import { SUPABASE_KEY, SUPABASE_URL } from './supabase-config';

export type ListingCard = { id: string; title: string; price: number; condition: string; area: string; photo: string | null; expires_at: string; status: 'live' | 'sold' | 'ended' };

export const listingPhoto = (path: string | null) => (path ? `${SUPABASE_URL}/storage/v1/object/public/listing-photos/${path}` : null);

export async function getListingCard(id: string): Promise<ListingCard | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/listing_card`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id }),
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as ListingCard[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

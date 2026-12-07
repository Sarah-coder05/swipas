-- Swipas listing numbers for sellers (7 Dec 2026): views, saves, offers and save rate on each
-- listing's ⋯ menu and in My listings.
-- A view is one person seeing the listing (its card on top of their Discover stack, or its
-- details opened), counted once per person. Sellers see the counts, never who.
-- Run once in Supabase → SQL Editor, after app-setup.sql and offers-setup.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.

create table if not exists public.listing_views (
  listing_id uuid not null references public.listings (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (listing_id, user_id)
);
alter table public.listing_views enable row level security;
revoke all on public.listing_views from anon, authenticated;   -- only through the functions below

-- Count a view by the signed-in person (not on their own listing). Safe to call again.
create or replace function public.record_view(p_listing uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.listing_views (listing_id, user_id)
  select l.id, auth.uid() from public.listings l
   where l.id = p_listing and auth.uid() is not null and l.seller_id <> auth.uid()
  on conflict do nothing;
$$;
revoke all on function public.record_view(uuid) from public, anon;
grant execute on function public.record_view(uuid) to authenticated;

-- The signed-in seller's numbers for each of their listings.
create or replace function public.my_listing_stats()
returns table (listing_id uuid, views integer, saves integer, offers integer)
language sql stable security definer set search_path = '' as $$
  select l.id,
         (select count(*)::integer from public.listing_views v where v.listing_id = l.id),
         (select count(*)::integer from public.saves s where s.listing_id = l.id),
         (select count(distinct o.buyer_id)::integer from public.offers o where o.listing_id = l.id)
    from public.listings l
   where l.seller_id = auth.uid();
$$;
revoke all on function public.my_listing_stats() from public, anon;
grant execute on function public.my_listing_stats() to authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'views table exists' as "check", to_regclass('public.listing_views') is not null as ok
union all
select 'nobody reads views directly', not has_table_privilege('authenticated', 'public.listing_views', 'select')
union all
select 'app can count a view', has_function_privilege('authenticated', 'public.record_view(uuid)', 'execute')
union all
select 'sellers can read their numbers', has_function_privilege('authenticated', 'public.my_listing_stats()', 'execute')
   and not has_function_privilege('anon', 'public.my_listing_stats()', 'execute');

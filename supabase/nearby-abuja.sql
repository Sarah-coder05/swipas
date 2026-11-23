-- Distance filter up to the edge of Abuja (23 Nov 2026). Run after app-setup.sql. Safe to run again.
-- The app's distance slider now goes up to "All of Abuja" (about 90–100 km from most areas), so the
-- feed accepts up to 150 km instead of 50, and only ever returns listings inside the Federal
-- Capital Territory, whatever distance is asked for.
-- The last statement prints a check table: every row should say ok = true.

-- Inside the FCT: the same rough outline the app uses for "All of Abuja" (app-src/07-discover.jsx,
-- GZ_FCT), as (lng, lat) points. It follows the border to within a few km, so towns right on the
-- edge (like Suleja or Madalla) may count either way.
create or replace function public.in_abuja(p_lat double precision, p_lng double precision) returns boolean
language sql immutable set search_path = '' as $$
  select point(p_lng, p_lat) <@ polygon '((7.30,9.35),(7.55,9.27),(7.63,9.05),(7.60,8.80),(7.40,8.55),(7.00,8.38),(6.78,8.55),(6.74,8.85),(6.95,9.10),(7.10,9.30))'
$$;

create or replace function public.nearby_listings(p_lat double precision, p_lng double precision, p_km double precision default 10)
returns table (
  id uuid, seller_id uuid, seller_name text, title text, description text, price integer, negotiable boolean,
  condition text, categories text[], photos text[], area text, windows text[], live_at timestamptz, expires_at timestamptz, km double precision
)
language sql stable security invoker set search_path = '' as $$
  select l.id, l.seller_id, p.name, l.title, l.description, l.price, l.negotiable, l.condition, l.categories, l.photos, l.area, l.windows,
         l.live_at, l.expires_at, d.km
  from public.listings l
  join public.profiles p on p.id = l.seller_id
  cross join lateral (
    select 6371 * 2 * asin(sqrt(power(sin(radians(l.lat - p_lat) / 2), 2) + cos(radians(p_lat)) * cos(radians(l.lat)) * power(sin(radians(l.lng - p_lng) / 2), 2))) as km
  ) d
  where l.status = 'live' and l.expires_at > now() and l.seller_id <> auth.uid()
    and d.km <= least(greatest(p_km, 1), 150)
    and public.in_abuja(l.lat, l.lng)
    and not exists (select 1 from public.swipes s where s.user_id = auth.uid() and s.listing_id = l.id)
  order by d.km
  limit 200;
$$;
revoke all on function public.nearby_listings(double precision, double precision, double precision) from public, anon;
grant execute on function public.nearby_listings(double precision, double precision, double precision) to authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'Wuse 2 is in Abuja' as check, public.in_abuja(9.0765, 7.4794) as ok
union all select 'Abaji (south-west FCT) is in Abuja', public.in_abuja(8.47, 6.94)
union all select 'Bwari (north FCT) is in Abuja', public.in_abuja(9.28, 7.38)
union all select 'Lagos is not', not public.in_abuja(6.52, 3.38)
union all select 'Keffi (Nasarawa) is not', not public.in_abuja(8.85, 7.87)
union all select 'Minna (Niger) is not', not public.in_abuja(9.61, 6.55)
union all select 'Kaduna is not', not public.in_abuja(10.52, 7.44)
union all select 'feed accepts up to 150 km', pg_get_functiondef('public.nearby_listings(double precision, double precision, double precision)'::regprocedure) like '%150)%'
union all select 'feed only returns listings in Abuja', pg_get_functiondef('public.nearby_listings(double precision, double precision, double precision)'::regprocedure) like '%in_abuja(l.lat, l.lng)%'
union all select 'app users can still call the feed', has_function_privilege('authenticated', 'public.nearby_listings(double precision, double precision, double precision)', 'execute');

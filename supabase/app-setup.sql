-- Swipas app, version 1: profiles, listings (24 hours), photos, saves and swipes.
-- Run once in Supabase → SQL Editor, after admin-setup.sql.
--
-- Security model
--   * Only signed-in app users can read listings, and only live ones (plus their own).
--   * People can only create and change their own profile, listings, saves and swipes.
--   * Every listing ends 24 hours after it goes live; the database sets that time, not the phone.

-- ── Profiles ───────────────────────────────────────────────────────────────
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 2 and 60),
  zone       text check (zone is null or char_length(zone) <= 60),
  area       text check (area is null or char_length(area) <= 80),
  lat        double precision check (lat is null or lat between -90 and 90),
  lng        double precision check (lng is null or lng between -180 and 180),
  interests  text[] not null default '{}' check (cardinality(interests) <= 30),
  photo_url  text check (photo_url is null or char_length(photo_url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "signed-in people see profiles" on public.profiles for select to authenticated using (true);
create policy "people create their own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "people edit their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, name, zone, area, lat, lng, interests, photo_url) on public.profiles to authenticated;
grant update (id, name, zone, area, lat, lng, interests, photo_url) on public.profiles to authenticated; -- id: needed for upsert; the policy keeps it = auth.uid()
-- Admins can see app users too.
create policy "admins see profiles" on public.profiles for select to authenticated using (public.is_admin());

-- ── Listings ───────────────────────────────────────────────────────────────
create table public.listings (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 3 and 60),
  description text not null default '' check (char_length(description) <= 1000),
  price       integer not null check (price between 100 and 100000000),
  negotiable  boolean not null default true,
  condition   text not null check (condition in ('New', 'Like new', 'Good', 'Fair', 'Old')),
  categories  text[] not null check (cardinality(categories) between 1 and 3),
  photos      text[] not null check (cardinality(photos) between 1 and 5),
  area        text check (area is null or char_length(area) <= 80),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  windows     text[] not null default '{}' check (cardinality(windows) <= 2),
  status      text not null default 'live' check (status in ('live', 'removed', 'sold')),
  created_at  timestamptz not null default now(),
  live_at     timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '24 hours'
);
create index listings_live_idx on public.listings (expires_at) where status = 'live';
create index listings_seller_idx on public.listings (seller_id, created_at desc);
alter table public.listings enable row level security;

create policy "people see live listings and their own" on public.listings for select to authenticated
  using ((status = 'live' and expires_at > now()) or seller_id = auth.uid() or public.is_admin());
create policy "people post their own listings" on public.listings for insert to authenticated with check (seller_id = auth.uid());
create policy "people edit their own listings" on public.listings for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy "admins take listings down" on public.listings for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.listings from anon, authenticated;
grant select on public.listings to authenticated;
grant insert (seller_id, title, description, price, negotiable, condition, categories, photos, area, lat, lng, windows) on public.listings to authenticated;
grant update (title, description, price, negotiable, condition, categories, photos, windows, status) on public.listings to authenticated;

-- The 24-hour clock is set here, never by the phone.
create or replace function public.listings_clock() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now(); new.live_at := now(); new.expires_at := now() + interval '24 hours'; new.status := 'live';
  end if;
  new.title := btrim(new.title);
  return new;
end;
$$;
create trigger listings_clock before insert or update on public.listings for each row execute function public.listings_clock();

-- Relist: another 24 hours, only for the seller, only once it has ended or been taken down by them.
create or replace function public.relist_listing(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_exp timestamptz;
begin
  update public.listings
     set status = 'live', live_at = now(), expires_at = now() + interval '24 hours'
   where id = p_id and seller_id = auth.uid() and status <> 'sold'
  returning expires_at into v_exp;
  if v_exp is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  return v_exp;
end;
$$;
revoke all on function public.relist_listing(uuid) from public, anon;
grant execute on function public.relist_listing(uuid) to authenticated;

-- ── Saves and swipes ───────────────────────────────────────────────────────
create table public.saves (
  user_id    uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create table public.swipes (
  user_id    uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  action     text not null check (action in ('save', 'pass', 'offer', 'report')),
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
alter table public.saves enable row level security;
alter table public.swipes enable row level security;
create policy "own saves" on public.saves for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own swipes" on public.swipes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.saves, public.swipes from anon, authenticated;
grant select, insert, delete on public.saves, public.swipes to authenticated;

-- Sellers see how many people saved each of their listings (not who).
create or replace function public.my_listing_saves() returns table (listing_id uuid, saves bigint)
language sql stable security definer set search_path = '' as $$
  select s.listing_id, count(*) from public.saves s join public.listings l on l.id = s.listing_id
  where l.seller_id = auth.uid() group by s.listing_id;
$$;
revoke all on function public.my_listing_saves() from public, anon;
grant execute on function public.my_listing_saves() to authenticated;

-- ── Nearby feed ────────────────────────────────────────────────────────────
-- Live listings within p_km of a point, nearest first, without the person's own
-- listings or ones they have already swiped.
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
  where l.status = 'live' and l.expires_at > now() and l.seller_id <> auth.uid() and d.km <= least(greatest(p_km, 1), 50)
    and not exists (select 1 from public.swipes s where s.user_id = auth.uid() and s.listing_id = l.id)
  order by d.km
  limit 200;
$$;
revoke all on function public.nearby_listings(double precision, double precision, double precision) from public, anon;
grant execute on function public.nearby_listings(double precision, double precision, double precision) to authenticated;

-- ── Photos ─────────────────────────────────────────────────────────────────
-- Public bucket (listing photos are meant to be seen); people can only upload into their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "people upload their own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "people remove their own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Sign-in code limits (used by /api/app/login) ───────────────────────────
create table public.app_code_sends (
  email   text not null,
  sent_at timestamptz not null default now()
);
create index app_code_sends_idx on public.app_code_sends (email, sent_at desc);
alter table public.app_code_sends enable row level security;
revoke all on public.app_code_sends from anon, authenticated;

select 'ok' as app_setup;

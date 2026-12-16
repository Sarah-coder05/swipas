-- Listing to payment, as in app design (10) (23 Nov 2026). Run after payments-setup.sql and
-- nearby-abuja.sql. Safe to run again. The last statement prints a check table: every row
-- should say ok = true.
--
--   1. Swipas fee: 5% of the sale, at least ₦200 (no maximum since 16 Dec 2026), taken from the seller's
--      payout only when the item sells. Paystack's charges come out of this fee.
--   2. "Reason for selling" (optional, up to 80 characters) on listings.
--   3. Edit a live listing: title, price, condition, reason, open to offers. The 24-hour
--      timer keeps running. The price is locked while a deal is agreed or money is in escrow.
--   4. Pay into escrow to book: the buyer picks the meetup and pays in one step. The chat
--      only says the inspection is booked once the money is secured.
--   5. Shared listing links (swipas.com/l/…): anyone can see a listing's photo, title, price
--      and time left. Nothing about the seller or where they are.

-- ── 1. Fee ─────────────────────────────────────────────────────────────────
create or replace function public.swipas_fee(p integer) returns integer
language sql immutable set search_path = '' as $$
  select least(greatest(200, round(p * 0.05)::integer), p)   -- never more than the sale itself (no maximum since 16 Dec 2026)
$$;

-- ── 2. Reason for selling ──────────────────────────────────────────────────
alter table public.listings add column if not exists reason text not null default '';
alter table public.listings drop constraint if exists listings_reason_len;
alter table public.listings add constraint listings_reason_len check (char_length(reason) <= 80);
grant insert (reason) on public.listings to authenticated;
grant update (reason) on public.listings to authenticated;

-- The feed returns the reason too (its columns change, so it is dropped and made again).
drop function if exists public.nearby_listings(double precision, double precision, double precision);
create function public.nearby_listings(p_lat double precision, p_lng double precision, p_km double precision default 10)
returns table (
  id uuid, seller_id uuid, seller_name text, title text, description text, reason text, price integer, negotiable boolean,
  condition text, categories text[], photos text[], area text, windows text[], live_at timestamptz, expires_at timestamptz, km double precision
)
language sql stable security invoker set search_path = '' as $$
  select l.id, l.seller_id, p.name, l.title, l.description, l.reason, l.price, l.negotiable, l.condition, l.categories, l.photos, l.area, l.windows,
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

-- ── 3. Price locked during a deal ──────────────────────────────────────────
create or replace function public.listings_price_lock() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.price is distinct from old.price and (
       exists (select 1 from public.offers o where o.listing_id = old.id and o.status = 'accepted')
    or exists (select 1 from public.payments p join public.offers o on o.id = p.offer_id
                where o.listing_id = old.id and p.status in ('pending', 'held', 'disputed'))) then
    raise exception 'price_locked' using errcode = 'P0001', hint = 'The price can''t change while a deal is in progress.';
  end if;
  return new;
end;
$$;
revoke all on function public.listings_price_lock() from public, anon, authenticated;
drop trigger if exists listings_price_lock on public.listings;
create trigger listings_price_lock before update of price on public.listings for each row execute function public.listings_price_lock();

-- ── 4. Pay into escrow to book ─────────────────────────────────────────────
-- pay_start now takes the meetup too. It is saved on the offer straight away (Paystack needs a
-- moment), but nobody is told until the money is held.
drop function if exists public.pay_start(uuid, uuid, text, text);
create or replace function public.pay_start(p_user uuid, p_offer uuid, p_method text, p_reference text, p_spot text default null, p_when text default null)
returns public.payments
language plpgsql security definer set search_path = '' as $$
declare o public.offers; pay public.payments; deal integer; l public.listings;
begin
  select * into o from public.offers where id = p_offer for update;
  if o.id is null or o.buyer_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if o.status <> 'accepted' then raise exception 'not_ready' using errcode = 'P0001'; end if;
  select * into pay from public.payments where offer_id = o.id and status in ('held', 'disputed');
  if pay.id is not null then raise exception 'already_paid' using errcode = 'P0001'; end if;
  if coalesce(btrim(p_spot), '') <> '' and coalesce(btrim(p_when), '') <> '' then
    update public.offers set meet_spot = left(btrim(p_spot), 120), meet_when = left(btrim(p_when), 60), meet_confirmed = false, updated_at = now()
     where id = o.id returning * into o;
  end if;
  if o.meet_spot is null then raise exception 'not_ready' using errcode = 'P0001'; end if;
  -- An unfinished checkout is replaced by the new one.
  update public.payments set status = 'expired', updated_at = now() where offer_id = o.id and status = 'pending';
  deal := coalesce(o.counter, o.amount);
  select * into l from public.listings where id = o.listing_id;

  insert into public.payments (offer_id, buyer_id, seller_id, amount, method, reference, status)
  values (o.id, o.buyer_id, o.seller_id, deal, p_method, p_reference, 'pending') returning * into pay;

  if p_method = 'wallet' then
    perform public.wallet_add(p_user, -deal, 'escrow', pay.id, 'Escrow · ' || l.title);
    update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
    perform public.pay_say(o.id, o.buyer_id, public.pay_booked_text(o.id, deal));
  end if;
  return pay;
end;
$$;

-- "Booked an inspection at Jabi Lake Mall, today 2–4 pm. ₦20,000 is secured in escrow."
create or replace function public.pay_booked_text(p_offer uuid, p_amount integer) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce('Booked an inspection at ' || o.meet_spot || ', ' || lower(o.meet_when) || '. ', '')
         || public.naira(p_amount) || ' is secured in escrow. It''s released to you once I''ve checked the item.'
  from public.offers o where o.id = p_offer
$$;

create or replace function public.pay_paystack_paid(p_reference text, p_amount_kobo bigint) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where reference = p_reference for update;
  if pay.id is null then raise exception 'unknown_reference' using errcode = 'P0001'; end if;
  if pay.status <> 'pending' then return pay; end if;   -- already handled
  if p_amount_kobo < pay.amount::bigint * 100 then raise exception 'amount_mismatch' using errcode = 'P0001'; end if;
  update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, public.pay_booked_text(pay.offer_id, pay.amount));
  return pay;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public.pay_start(uuid, uuid, text, text, text, text)', 'public.pay_booked_text(uuid, integer)', 'public.pay_paystack_paid(text, bigint)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ── 5. Shared listing links ────────────────────────────────────────────────
create or replace function public.listing_card(p_id uuid)
returns table (id uuid, title text, price integer, condition text, area text, photo text, expires_at timestamptz, status text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.title, l.price, l.condition, split_part(coalesce(l.area, 'Abuja'), ',', 1), l.photos[1], l.expires_at,
         case when l.status = 'live' and l.expires_at > now() then 'live' when l.status = 'sold' then 'sold' else 'ended' end
  from public.listings l where l.id = p_id and l.status <> 'removed'
$$;
revoke all on function public.listing_card(uuid) from public;
grant execute on function public.listing_card(uuid) to anon, authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'fee on ₦2,000 is ₦200 (minimum)' as check, public.swipas_fee(2000) = 200 as ok
union all select 'fee on ₦10,000 is ₦500 (5%)', public.swipas_fee(10000) = 500
union all select 'fee on ₦500,000 is ₦25,000 (no cap)', public.swipas_fee(500000) = 25000
union all select 'listings have a reason column', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'listings' and column_name = 'reason')
union all select 'app can save a reason', has_column_privilege('authenticated', 'public.listings', 'reason', 'UPDATE') and has_column_privilege('authenticated', 'public.listings', 'reason', 'INSERT')
union all select 'feed returns the reason', pg_get_function_result('public.nearby_listings(double precision, double precision, double precision)'::regprocedure) like '%reason text%'
union all select 'feed still only inside Abuja', pg_get_functiondef('public.nearby_listings(double precision, double precision, double precision)'::regprocedure) like '%in_abuja(l.lat, l.lng)%'
union all select 'app users can still call the feed', has_function_privilege('authenticated', 'public.nearby_listings(double precision, double precision, double precision)', 'execute')
union all select 'price lock is on', exists (select 1 from pg_trigger where tgname = 'listings_price_lock' and not tgisinternal)
union all select 'pay_start takes the meetup', to_regprocedure('public.pay_start(uuid, uuid, text, text, text, text)') is not null
union all select 'old pay_start is gone', to_regprocedure('public.pay_start(uuid, uuid, text, text)') is null
union all select 'app users cannot call pay_start', not has_function_privilege('authenticated', 'public.pay_start(uuid, uuid, text, text, text, text)', 'execute')
union all select 'server can call pay_start', has_function_privilege('service_role', 'public.pay_start(uuid, uuid, text, text, text, text)', 'execute')
union all select 'shared links work without signing in', has_function_privilege('anon', 'public.listing_card(uuid)', 'execute');

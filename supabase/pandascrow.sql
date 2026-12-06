-- Swipas payments through Pandascrow (3 Dec 2026).
-- Run once in Supabase → SQL Editor, after payments-setup.sql and listing-flow.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
--
-- What changes
--   * A payment can now be method 'pandascrow'. Pandascrow holds the money, not Swipas, and
--     pays the seller's bank itself when the buyer releases it with the code Pandascrow emails them.
--   * Pandascrow deals release the full amount only (no "we agreed a lower price"), and a
--     walk-away is refunded by Pandascrow, not to the Swipas wallet.
--   * Older Paystack and wallet payments keep working exactly as before.

-- ── Payments: the new method, and Pandascrow's escrow id and checkout link ──
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('paystack', 'wallet', 'pandascrow'));
alter table public.payments add column if not exists pz_escrow_id bigint;
alter table public.payments add column if not exists pz_url text check (pz_url is null or char_length(pz_url) <= 600);
create unique index if not exists payments_pz_escrow on public.payments (pz_escrow_id) where pz_escrow_id is not null;
-- The app reads payments by named columns only (see payments-setup.sql), so these two stay
-- private to the server: nobody else gets the checkout link.

-- ── 1. The escrow was created at Pandascrow ────────────────────────────────
-- p_fee and p_seller come from Pandascrow's fee breakdown, so the app can show the seller
-- what they'll get before anyone pays.
create or replace function public.pay_pz_created(p_payment uuid, p_escrow bigint, p_url text, p_fee integer, p_seller integer) returns void
language sql security definer set search_path = '' as $$
  update public.payments set pz_escrow_id = p_escrow, pz_url = left(p_url, 600), fee = p_fee, seller_amount = p_seller, updated_at = now()
   where id = p_payment and method = 'pandascrow' and status = 'pending';
$$;

-- ── 2. Pandascrow has the buyer's money (the server checked with Pandascrow). Safe to call twice. ──
create or replace function public.pay_pz_paid(p_payment uuid) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment and method = 'pandascrow' for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if pay.status not in ('pending', 'expired') then return pay; end if;   -- already handled
  -- A checkout that was replaced but still got paid: Pandascrow has the money, so it counts,
  -- unless another payment for this deal is already holding money (the server then cancels
  -- this escrow at Pandascrow so the buyer gets it back).
  if pay.status = 'expired' and exists (select 1 from public.payments where offer_id = pay.offer_id and id <> pay.id and status in ('held', 'disputed', 'released')) then
    return pay;
  end if;
  update public.payments set status = 'expired', updated_at = now() where offer_id = pay.offer_id and id <> pay.id and status = 'pending';
  update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, public.pay_booked_text(pay.offer_id, pay.amount));
  return pay;
end;
$$;

-- ── 3. Handover: same as before, the message depends on who holds the money ──
create or replace function public.pay_handed_over(p_user uuid, p_payment uuid) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.seller_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  if pay.handed_over_at is not null then return pay; end if;
  update public.payments set handed_over_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.seller_id, case when pay.method = 'pandascrow'
    then 'I''ve handed it over. Please check it and release the payment with the code Pandascrow emailed you.'
    else 'I''ve handed it over. Please check it and release the payment. If you don''t report a problem, it''s released automatically in 24 hours.' end);
  return pay;
end;
$$;

-- ── 4. Release (Pandascrow: always the full amount, fees already known) ─────
create or replace function public.pay_release(p_user uuid, p_payment uuid, p_amount integer, p_by text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; o public.offers; l public.listings; f integer; back integer; has_account boolean; pzd boolean;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and pay.buyer_id is distinct from p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'auto', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  pzd := pay.method = 'pandascrow';
  -- Pandascrow settles its own disputes, so its decision can close a disputed payment too.
  if pay.status not in ('held', 'disputed') or (pay.status = 'disputed' and p_by <> 'admin' and not pzd) then raise exception 'not_held' using errcode = 'P0001'; end if;
  if pzd then p_amount := pay.amount; end if;
  if p_amount is null or p_amount < 1 or p_amount > pay.amount then raise exception 'bad_amount' using errcode = 'P0001'; end if;

  f := case when pzd then coalesce(pay.fee, 0) else public.swipas_fee(p_amount) end;
  back := pay.amount - p_amount;
  has_account := pzd or exists (select 1 from public.payout_accounts where user_id = pay.seller_id);
  update public.payments set status = 'released', released_amount = p_amount, fee = f,
         seller_amount = case when pzd then coalesce(pay.seller_amount, p_amount - f) else p_amount - f end, refunded_amount = back,
         closed_by = p_by, closed_at = now(), updated_at = now(), payout_status = case when has_account then 'processing' else 'waiting_account' end
   where id = pay.id returning * into pay;
  select * into o from public.offers where id = pay.offer_id;
  select * into l from public.listings where id = o.listing_id;
  if back > 0 then perform public.wallet_add(pay.buyer_id, back, 'refund', pay.id, 'Refund · ' || l.title || ' (lower price agreed)'); end if;

  -- The deal is done: same as the seller marking it sold.
  perform set_config('swipas.pay', '1', true);
  update public.offers set status = 'completed', updated_at = now() where id = o.id;
  update public.listings set status = 'sold' where id = o.listing_id;
  update public.offers set status = 'declined', closed_by_sale = true, updated_at = now()
   where listing_id = o.listing_id and id <> o.id and status in ('pending', 'countered');
  perform set_config('swipas.pay', '', true);

  perform public.pay_say(o.id, pay.buyer_id, case
    when p_by = 'buyer' then 'Released ' || public.naira(p_amount) || ' from escrow. Thanks!'
    when pzd then 'Pandascrow released ' || public.naira(p_amount) || ' from escrow.'
    when p_by = 'auto' then public.naira(p_amount) || ' was released automatically, 24 hours after handover.'
    else 'Swipas support released ' || public.naira(p_amount) || ' from escrow.' end);
  return pay;
end;
$$;

-- ── 5. Refund (Pandascrow refunds the buyer itself; older payments go to the wallet) ──
create or replace function public.pay_refund(p_user uuid, p_payment uuid, p_by text, p_reason text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; l public.listings; pzd boolean;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and (pay.buyer_id is distinct from p_user or pay.status <> 'held' or pay.handed_over_at is not null) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by = 'seller' and (pay.seller_id is distinct from p_user or pay.status <> 'held') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'seller', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status not in ('held', 'disputed') then raise exception 'not_held' using errcode = 'P0001'; end if;
  pzd := pay.method = 'pandascrow';

  select l2.* into l from public.listings l2 join public.offers o on o.listing_id = l2.id where o.id = pay.offer_id;
  update public.payments set status = 'refunded', refunded_amount = pay.amount, closed_by = p_by, closed_at = now(), updated_at = now()
   where id = pay.id returning * into pay;
  if not pzd then perform public.wallet_add(pay.buyer_id, pay.amount, 'refund', pay.id, 'Refund · ' || l.title); end if;
  perform set_config('swipas.pay', '1', true);
  update public.offers set status = 'cancelled', meet_spot = null, meet_when = null, meet_confirmed = false, updated_at = now() where id = pay.offer_id;
  perform set_config('swipas.pay', '', true);
  perform public.pay_say(pay.offer_id, case when p_by = 'seller' then pay.seller_id else pay.buyer_id end, case
    when p_by = 'buyer' and pzd then 'I''ve walked away from this deal. Pandascrow is refunding my ' || public.naira(pay.amount) || '.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when p_by = 'seller' and pzd then 'I''ve called off this deal. Pandascrow is refunding your ' || public.naira(pay.amount) || '.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when pzd then 'Pandascrow refunded ' || public.naira(pay.amount) || ' to the buyer.'
    when p_by = 'buyer' then 'I''ve walked away from this deal. ' || public.naira(pay.amount) || ' went back to my Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when p_by = 'seller' then 'I''ve called off this deal. Your ' || public.naira(pay.amount) || ' is back in your Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    else 'Swipas support refunded ' || public.naira(pay.amount) || ' to the buyer''s wallet.' end);
  return pay;
end;
$$;

-- ── 6. Problem after handover (Pandascrow's team decides for Pandascrow deals) ──
create or replace function public.pay_dispute(p_user uuid, p_payment uuid, p_note text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.buyer_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  update public.payments set status = 'disputed', dispute_note = left(coalesce(p_note, ''), 500), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, case when pay.method = 'pandascrow'
    then 'I''ve reported a problem with this item. The money stays in escrow while Pandascrow looks into it.'
    else 'I''ve reported a problem with this item. The money stays in escrow while Swipas support looks into it.' end);
  return pay;
end;
$$;

-- Only the server (service role) can call these.
do $$
declare f text;
begin
  foreach f in array array[
    'public.pay_pz_created(uuid, bigint, text, integer, integer)', 'public.pay_pz_paid(uuid)',
    'public.pay_handed_over(uuid, uuid)', 'public.pay_release(uuid, uuid, integer, text)',
    'public.pay_refund(uuid, uuid, text, text)', 'public.pay_dispute(uuid, uuid, text)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'pandascrow is an allowed method' as "check",
       pg_get_constraintdef(c.oid) like '%pandascrow%' as ok
  from pg_constraint c where c.conname = 'payments_method_check' and c.conrelid = 'public.payments'::regclass
union all
select 'escrow id and link columns exist',
       (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name in ('pz_escrow_id', 'pz_url')) = 2
union all
select 'app users cannot read the checkout link',
       not has_column_privilege('authenticated', 'public.payments', 'pz_url', 'select')
union all
select 'payment functions are server only',
       not has_function_privilege('authenticated', 'public.pay_pz_paid(uuid)', 'execute')
   and not has_function_privilege('anon', 'public.pay_release(uuid, uuid, integer, text)', 'execute')
   and has_function_privilege('service_role', 'public.pay_pz_created(uuid, bigint, text, integer, integer)', 'execute');

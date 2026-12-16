-- Swipas payments through Payscrow (16 Dec 2026). Replaces Pandascrow for new payments.
-- Run once in Supabase → SQL Editor, after payments-setup.sql, listing-flow.sql and pandascrow.sql.
-- Safe to run again. The last statement prints a check table: every row should say ok = true.
--
-- What changes
--   * A payment can now be method 'payscrow'. Payscrow holds the money, not Swipas, and pays the
--     seller's bank (and Swipas's share of the fee to Swipas's bank) when the buyer releases it
--     with the code Payscrow sends them, or when Payscrow's review period ends.
--   * The Swipas fee is 5% with a ₦200 minimum and no maximum (the ₦10,000 cap is gone).
--   * Payscrow's own fee comes out of the seller's 5% Swipas fee: the buyer pays the price only,
--     and the seller gets the price minus the Swipas fee (see lib/payscrow.ts).
--   * Payscrow needs a Nigerian phone number for the buyer and the seller. It's kept in
--     user_phones: each person can read their own, nobody else (not even the other side of a deal).
--   * Pandascrow payments already started keep working exactly as before.

-- ── Payments: the new method, and Payscrow's ids and checkout link ──────────
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('paystack', 'wallet', 'pandascrow', 'payscrow'));
alter table public.payments add column if not exists ps_number text check (ps_number is null or char_length(ps_number) <= 60);   -- e.g. MKT-00012345
alter table public.payments add column if not exists ps_tx_id text check (ps_tx_id is null or char_length(ps_tx_id) <= 120);   -- needed to release with the buyer's code
alter table public.payments add column if not exists ps_url text check (ps_url is null or char_length(ps_url) <= 600);
create unique index if not exists payments_ps_number on public.payments (ps_number) where ps_number is not null;
-- The app reads payments by named columns only (payments-setup.sql), so these stay server-only.

-- ── Swipas fee: 5%, at least ₦200, no maximum ──────────────────────────────
create or replace function public.swipas_fee(p integer) returns integer
language sql immutable set search_path = '' as $$
  select least(greatest(200, round(p * 0.05)::integer), p)   -- never more than the sale itself
$$;

-- ── Phone numbers for Payscrow (private) ───────────────────────────────────
create table if not exists public.user_phones (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  phone      text not null check (phone ~ '^0[7-9][01][0-9]{8}$'),   -- 080…, 070…, 090…, 081…, 091…
  updated_at timestamptz not null default now()
);
alter table public.user_phones enable row level security;
drop policy if exists "people read their own phone" on public.user_phones;
create policy "people read their own phone" on public.user_phones for select to authenticated using (user_id = auth.uid());
revoke all on public.user_phones from anon, authenticated;
grant select on public.user_phones to authenticated;   -- own row only (policy above); the server writes it

-- ── 1. The order was created at Payscrow ───────────────────────────────────
create or replace function public.pay_ps_created(p_payment uuid, p_number text, p_url text, p_fee integer, p_seller integer) returns void
language sql security definer set search_path = '' as $$
  update public.payments set ps_number = left(p_number, 60), ps_url = left(p_url, 600), fee = p_fee, seller_amount = p_seller, updated_at = now()
   where id = p_payment and method = 'payscrow' and status = 'pending';
$$;

-- ── 2. Payscrow has the buyer's money (the server checked with Payscrow). Safe to call twice. ──
-- p_tx_id comes from Payscrow's signed "paid" notification; it may arrive after the status check.
create or replace function public.pay_ps_paid(p_payment uuid, p_tx_id text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment and method = 'payscrow' for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if nullif(btrim(coalesce(p_tx_id, '')), '') is not null and pay.ps_tx_id is null then
    update public.payments set ps_tx_id = left(btrim(p_tx_id), 120), updated_at = now() where id = pay.id returning * into pay;
  end if;
  if pay.status not in ('pending', 'expired') then return pay; end if;   -- already handled
  -- A replaced checkout that still got paid while another payment holds the money: the server
  -- asks Payscrow to refund this one.
  if pay.status = 'expired' and exists (select 1 from public.payments where offer_id = pay.offer_id and id <> pay.id and status in ('held', 'disputed', 'released')) then
    return pay;
  end if;
  update public.payments set status = 'expired', updated_at = now() where offer_id = pay.offer_id and id <> pay.id and status = 'pending';
  update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, public.pay_booked_text(pay.offer_id, pay.amount));
  return pay;
end;
$$;

-- Who holds the money, for chat messages ('' for Swipas's own escrow).
create or replace function public.pay_holder(p_method text) returns text
language sql immutable set search_path = '' as $$
  select case p_method when 'payscrow' then 'Payscrow' when 'pandascrow' then 'Pandascrow' else '' end
$$;

-- ── 3. Handover ────────────────────────────────────────────────────────────
create or replace function public.pay_handed_over(p_user uuid, p_payment uuid) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; h text;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.seller_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  if pay.handed_over_at is not null then return pay; end if;
  h := public.pay_holder(pay.method);
  update public.payments set handed_over_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.seller_id, case
    when pay.method = 'payscrow' then 'I''ve handed it over. Please check it and release the payment with the code Payscrow sent you. If you don''t report a problem, Payscrow releases it automatically after its review period.'
    when h <> '' then 'I''ve handed it over. Please check it and release the payment with the code ' || h || ' emailed you.'
    else 'I''ve handed it over. Please check it and release the payment. If you don''t report a problem, it''s released automatically in 24 hours.' end);
  return pay;
end;
$$;

-- ── 4. Release (Payscrow and Pandascrow: always the full amount, fees already known) ──
create or replace function public.pay_release(p_user uuid, p_payment uuid, p_amount integer, p_by text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; o public.offers; l public.listings; f integer; back integer; has_account boolean; ext boolean; h text;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and pay.buyer_id is distinct from p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'auto', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  h := public.pay_holder(pay.method);
  ext := h <> '';
  -- The escrow service settles its own disputes, so its decision can close a disputed payment too.
  if pay.status not in ('held', 'disputed') or (pay.status = 'disputed' and p_by <> 'admin' and not ext) then raise exception 'not_held' using errcode = 'P0001'; end if;
  if ext then p_amount := pay.amount; end if;
  if p_amount is null or p_amount < 1 or p_amount > pay.amount then raise exception 'bad_amount' using errcode = 'P0001'; end if;

  f := case when ext then coalesce(pay.fee, public.swipas_fee(p_amount)) else public.swipas_fee(p_amount) end;
  back := pay.amount - p_amount;
  has_account := ext or exists (select 1 from public.payout_accounts where user_id = pay.seller_id);
  update public.payments set status = 'released', released_amount = p_amount, fee = f,
         seller_amount = case when ext then coalesce(pay.seller_amount, p_amount - f) else p_amount - f end, refunded_amount = back,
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
    when ext then h || ' released ' || public.naira(p_amount) || ' from escrow.'
    when p_by = 'auto' then public.naira(p_amount) || ' was released automatically, 24 hours after handover.'
    else 'Swipas support released ' || public.naira(p_amount) || ' from escrow.' end);
  return pay;
end;
$$;

-- ── 5. Refund (the escrow service refunds the buyer itself; older payments go to the wallet) ──
create or replace function public.pay_refund(p_user uuid, p_payment uuid, p_by text, p_reason text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; l public.listings; ext boolean; h text;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and (pay.buyer_id is distinct from p_user or pay.status <> 'held' or pay.handed_over_at is not null) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by = 'seller' and (pay.seller_id is distinct from p_user or pay.status <> 'held') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'seller', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status not in ('held', 'disputed') then raise exception 'not_held' using errcode = 'P0001'; end if;
  h := public.pay_holder(pay.method);
  ext := h <> '';

  select l2.* into l from public.listings l2 join public.offers o on o.listing_id = l2.id where o.id = pay.offer_id;
  update public.payments set status = 'refunded', refunded_amount = pay.amount, closed_by = p_by, closed_at = now(), updated_at = now()
   where id = pay.id returning * into pay;
  if not ext then perform public.wallet_add(pay.buyer_id, pay.amount, 'refund', pay.id, 'Refund · ' || l.title); end if;
  perform set_config('swipas.pay', '1', true);
  update public.offers set status = 'cancelled', meet_spot = null, meet_when = null, meet_confirmed = false, updated_at = now() where id = pay.offer_id;
  perform set_config('swipas.pay', '', true);
  perform public.pay_say(pay.offer_id, case when p_by = 'seller' then pay.seller_id else pay.buyer_id end, case
    when p_by = 'buyer' and ext then 'I''ve walked away from this deal. ' || h || ' is refunding my ' || public.naira(pay.amount) || '.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when p_by = 'seller' and ext then 'I''ve called off this deal. ' || h || ' is refunding your ' || public.naira(pay.amount) || '.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when ext then h || ' refunded ' || public.naira(pay.amount) || ' to the buyer.'
    when p_by = 'buyer' then 'I''ve walked away from this deal. ' || public.naira(pay.amount) || ' went back to my Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when p_by = 'seller' then 'I''ve called off this deal. Your ' || public.naira(pay.amount) || ' is back in your Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    else 'Swipas support refunded ' || public.naira(pay.amount) || ' to the buyer''s wallet.' end);
  return pay;
end;
$$;

-- ── 6. Problem after handover (the escrow service's team decides for its deals) ──
create or replace function public.pay_dispute(p_user uuid, p_payment uuid, p_note text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; h text;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.buyer_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  h := public.pay_holder(pay.method);
  update public.payments set status = 'disputed', dispute_note = left(coalesce(p_note, ''), 500), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, 'I''ve reported a problem with this item. The money stays in escrow while '
    || case when h <> '' then h else 'Swipas support' end || ' looks into it.');
  return pay;
end;
$$;

-- Only the server (service role) can call these.
do $$
declare f text;
begin
  foreach f in array array[
    'public.pay_ps_created(uuid, text, text, integer, integer)', 'public.pay_ps_paid(uuid, text)',
    'public.pay_handed_over(uuid, uuid)', 'public.pay_release(uuid, uuid, integer, text)',
    'public.pay_refund(uuid, uuid, text, text)', 'public.pay_dispute(uuid, uuid, text)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'payscrow is an allowed method' as "check",
       pg_get_constraintdef(c.oid) like '%payscrow%' as ok
  from pg_constraint c where c.conname = 'payments_method_check' and c.conrelid = 'public.payments'::regclass
union all
select 'Payscrow id, transaction and link columns exist',
       (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name in ('ps_number', 'ps_tx_id', 'ps_url')) = 3
union all
select 'app users cannot read the Payscrow ids or checkout link',
       not has_column_privilege('authenticated', 'public.payments', 'ps_url', 'select')
   and not has_column_privilege('authenticated', 'public.payments', 'ps_tx_id', 'select')
union all
select 'phone numbers: own row only, server writes',
       (select relrowsecurity from pg_class where oid = 'public.user_phones'::regclass)
   and not has_table_privilege('authenticated', 'public.user_phones', 'insert')
   and not has_table_privilege('anon', 'public.user_phones', 'select')
union all
select 'payment functions are server only',
       not has_function_privilege('authenticated', 'public.pay_ps_paid(uuid, text)', 'execute')
   and not has_function_privilege('anon', 'public.pay_release(uuid, uuid, integer, text)', 'execute')
   and has_function_privilege('service_role', 'public.pay_ps_created(uuid, text, text, integer, integer)', 'execute')
union all
select 'Swipas fee has no ₦10,000 cap (₦500,000 → ₦25,000)', public.swipas_fee(500000) = 25000 and public.swipas_fee(2000) = 200
union all
select 'chat names the right escrow service',
       public.pay_holder('payscrow') = 'Payscrow' and public.pay_holder('pandascrow') = 'Pandascrow' and public.pay_holder('paystack') = '';

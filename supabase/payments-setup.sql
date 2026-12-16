-- Swipas payments: escrow with Paystack, a wallet for refunds, and seller payouts (22 Nov 2026).
-- Run once in Supabase → SQL Editor, after offers-setup.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
-- Later changes live in listing-flow.sql (fee 5%, minimum ₦200, pay-to-book pay_start). If you ever run
-- this file again, run listing-flow.sql straight after it.
--
-- How money moves
--   1. The buyer secures the agreed price before the meetup, with Paystack (card, transfer,
--      USSD) or from their Swipas wallet. The money is held: payments.status = 'held'.
--   2. At the meetup the buyer inspects the item and releases it (all of it, or a lower agreed
--      price). The seller gets the released amount minus the 5% Swipas fee, paid to their bank
--      account by Paystack Transfer. Anything not released goes back to the buyer's wallet.
--   3. Before the seller hands the item over, the buyer can walk away (or the seller can call
--      the deal off): the full amount goes back to the buyer's wallet, never to their card.
--   4. After the seller taps "Handed over", the buyer has 24 hours to release or report a
--      problem. Silence means the item was fine and the money is released automatically.
--      A reported problem ('disputed') waits for a super admin.
--
-- Security
--   * People can read their own wallet, payments and payout account. Nobody can write any of
--     them directly: every change goes through the functions below, which only the server
--     (service role, from www.swipas.com/api/pay/*) can call, after checking who is asking.
--   * An offer with money held can't be cancelled, declined or marked sold by the app; only
--     the payment functions can close it.

-- ── Minimum listing price ──────────────────────────────────────────────────
-- New listings and price changes must be at least ₦2,000. Older cheaper listings are left
-- alone, and can still be marked sold or taken down.
alter table public.listings drop constraint if exists listings_min_price;
create or replace function public.listings_min_price() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (tg_op = 'INSERT' or new.price is distinct from old.price) and new.price < 2000 then
    raise exception 'price_too_low' using errcode = 'P0001', hint = 'The lowest price on Swipas is ₦2,000.';
  end if;
  return new;
end;
$$;
drop trigger if exists listings_min_price on public.listings;
create trigger listings_min_price before insert or update of price on public.listings for each row execute function public.listings_min_price();

-- ── Settings ───────────────────────────────────────────────────────────────
create or replace function public.swipas_fee(p integer) returns integer
language sql immutable set search_path = '' as $$ select round(p * 0.05)::integer $$;   -- 5%

-- ── Wallet ─────────────────────────────────────────────────────────────────
create table if not exists public.wallets (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  balance    integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.wallet_tx (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     integer not null check (amount <> 0),   -- + money in, − money out
  kind       text not null check (kind in ('refund', 'escrow', 'adjust')),
  payment_id uuid,
  note       text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists wallet_tx_user_idx on public.wallet_tx (user_id, created_at desc);

-- ── Payments (escrow) ──────────────────────────────────────────────────────
create table if not exists public.payments (
  id              uuid primary key default gen_random_uuid(),
  offer_id        uuid not null references public.offers (id) on delete restrict,
  buyer_id        uuid not null references public.profiles (id) on delete restrict,
  seller_id       uuid not null references public.profiles (id) on delete restrict,
  amount          integer not null check (amount between 100 and 100000000),   -- agreed price
  method          text not null check (method in ('paystack', 'wallet')),
  reference       text not null unique check (char_length(reference) <= 100),
  access_code     text,
  status          text not null default 'pending'
                  check (status in ('pending', 'held', 'disputed', 'released', 'refunded', 'expired')),
  handed_over_at  timestamptz,
  dispute_note    text check (dispute_note is null or char_length(dispute_note) <= 500),
  released_amount integer,
  fee             integer,
  seller_amount   integer,
  refunded_amount integer,
  closed_by       text check (closed_by is null or closed_by in ('buyer', 'seller', 'auto', 'admin')),
  payout_status   text not null default 'none'
                  check (payout_status in ('none', 'waiting_account', 'processing', 'paid', 'failed')),
  transfer_code   text,
  payout_error    text,
  held_at         timestamptz,
  closed_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- One open payment per offer.
create unique index if not exists payments_one_open on public.payments (offer_id) where status in ('pending', 'held', 'disputed');
create index if not exists payments_buyer_idx on public.payments (buyer_id, created_at desc);
create index if not exists payments_seller_idx on public.payments (seller_id, created_at desc);
create index if not exists payments_auto_idx on public.payments (handed_over_at) where status = 'held';

-- ── Seller bank accounts (checked with Paystack before saving) ─────────────
create table if not exists public.payout_accounts (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  bank_code      text not null,
  bank_name      text not null,
  account_number text not null check (account_number ~ '^[0-9]{10}$'),
  account_name   text not null,
  recipient_code text not null,
  updated_at     timestamptz not null default now()
);

-- ── Who can read what ──────────────────────────────────────────────────────
alter table public.wallets enable row level security;
alter table public.wallet_tx enable row level security;
alter table public.payments enable row level security;
alter table public.payout_accounts enable row level security;
drop policy if exists "own wallet" on public.wallets;
drop policy if exists "own wallet history" on public.wallet_tx;
drop policy if exists "buyer and seller see the payment" on public.payments;
drop policy if exists "super admins see payments" on public.payments;
drop policy if exists "own payout account" on public.payout_accounts;
create policy "own wallet" on public.wallets for select to authenticated using (user_id = auth.uid());
create policy "own wallet history" on public.wallet_tx for select to authenticated using (user_id = auth.uid());
create policy "buyer and seller see the payment" on public.payments for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "super admins see payments" on public.payments for select to authenticated using (public.is_super_admin());
create policy "own payout account" on public.payout_accounts for select to authenticated using (user_id = auth.uid());
-- Super admins see which item a payment was for (admin Payments tab).
drop policy if exists "super admins see offers" on public.offers;
create policy "super admins see offers" on public.offers for select to authenticated using (public.is_super_admin());
revoke all on public.wallets, public.wallet_tx, public.payments, public.payout_accounts from anon, authenticated;
grant select on public.wallets, public.wallet_tx, public.payout_accounts to authenticated;
-- Never show the Paystack checkout code to the other person.
grant select (id, offer_id, buyer_id, seller_id, amount, method, reference, status, handed_over_at, dispute_note, released_amount, fee,
  seller_amount, refunded_amount, closed_by, payout_status, held_at, closed_at, created_at, updated_at) on public.payments to authenticated;

-- ── Guard: money held means the offer can only be closed by the payment functions ──
create or replace function public.offers_pay_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status
     and coalesce(current_setting('swipas.pay', true), '') <> '1'
     and exists (select 1 from public.payments p where p.offer_id = old.id and p.status in ('held', 'disputed')) then
    raise exception 'payment_held' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists offers_pay_guard on public.offers;
create trigger offers_pay_guard before update on public.offers for each row execute function public.offers_pay_guard();

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.wallet_add(p_user uuid, p_amount integer, p_kind text, p_payment uuid, p_note text) returns integer
language plpgsql security definer set search_path = '' as $$
declare b integer;
begin
  insert into public.wallets (user_id, balance) values (p_user, 0) on conflict (user_id) do nothing;
  update public.wallets set balance = balance + p_amount, updated_at = now() where user_id = p_user returning balance into b;
  if b < 0 then raise exception 'wallet_too_low' using errcode = 'P0001'; end if;
  insert into public.wallet_tx (user_id, amount, kind, payment_id, note) values (p_user, p_amount, p_kind, p_payment, left(p_note, 200));
  return b;
end;
$$;

create or replace function public.pay_say(p_offer uuid, p_from uuid, p_text text) returns void
language sql security definer set search_path = '' as $$
  insert into public.messages (offer_id, sender_id, body) values (p_offer, p_from, left(p_text, 1000));
$$;

-- ── 1. Start: a Paystack checkout, or straight from the wallet ─────────────
create or replace function public.pay_start(p_user uuid, p_offer uuid, p_method text, p_reference text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare o public.offers; pay public.payments; deal integer; l public.listings;
begin
  select * into o from public.offers where id = p_offer for update;
  if o.id is null or o.buyer_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if o.status <> 'accepted' or o.meet_spot is null then raise exception 'not_ready' using errcode = 'P0001'; end if;
  select * into pay from public.payments where offer_id = o.id and status in ('held', 'disputed');
  if pay.id is not null then raise exception 'already_paid' using errcode = 'P0001'; end if;
  -- An unfinished checkout is replaced by the new one.
  update public.payments set status = 'expired', updated_at = now() where offer_id = o.id and status = 'pending';
  deal := coalesce(o.counter, o.amount);
  select * into l from public.listings where id = o.listing_id;

  insert into public.payments (offer_id, buyer_id, seller_id, amount, method, reference, status)
  values (o.id, o.buyer_id, o.seller_id, deal, p_method, p_reference, 'pending') returning * into pay;

  if p_method = 'wallet' then
    perform public.wallet_add(p_user, -deal, 'escrow', pay.id, 'Escrow · ' || l.title);
    update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
    perform public.pay_say(o.id, o.buyer_id, public.naira(deal) || ' is secured in escrow. It''s released to you once I''ve checked the item.');
  end if;
  return pay;
end;
$$;

-- ── 2. Paystack says the money arrived (webhook or a check). Safe to call twice. ──
create or replace function public.pay_paystack_paid(p_reference text, p_amount_kobo bigint) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where reference = p_reference for update;
  if pay.id is null then raise exception 'unknown_reference' using errcode = 'P0001'; end if;
  if pay.status <> 'pending' then return pay; end if;   -- already handled
  if p_amount_kobo < pay.amount::bigint * 100 then raise exception 'amount_mismatch' using errcode = 'P0001'; end if;
  update public.payments set status = 'held', held_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, public.naira(pay.amount) || ' is secured in escrow. It''s released to you once I''ve checked the item.');
  return pay;
end;
$$;

-- Money arrived for a checkout we had already replaced or closed: keep it for the buyer.
create or replace function public.pay_paystack_orphan(p_reference text, p_amount_kobo bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where reference = p_reference for update;
  if pay.id is null or pay.status <> 'expired' then return; end if;
  update public.payments set status = 'refunded', refunded_amount = (p_amount_kobo / 100)::integer, closed_by = 'auto', closed_at = now(), updated_at = now() where id = pay.id;
  perform public.wallet_add(pay.buyer_id, (p_amount_kobo / 100)::integer, 'refund', pay.id, 'Refund · payment for a replaced checkout');
end;
$$;

-- ── 3. Seller hands the item over: the buyer has 24 hours from now ──────────
create or replace function public.pay_handed_over(p_user uuid, p_payment uuid) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.seller_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  if pay.handed_over_at is not null then return pay; end if;
  update public.payments set handed_over_at = now(), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.seller_id, 'I''ve handed it over. Please check it and release the payment. If you don''t report a problem, it''s released automatically in 24 hours.');
  return pay;
end;
$$;

-- ── 4. Release: the buyer (or auto, or a super admin) pays the seller ───────
-- p_amount may be lower than the amount held if they agreed a lower price; the rest goes
-- back to the buyer's wallet. Returns the payment; the server then sends the payout.
create or replace function public.pay_release(p_user uuid, p_payment uuid, p_amount integer, p_by text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; o public.offers; l public.listings; f integer; back integer; has_account boolean;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and pay.buyer_id is distinct from p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'auto', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status not in ('held', 'disputed') or (pay.status = 'disputed' and p_by <> 'admin') then raise exception 'not_held' using errcode = 'P0001'; end if;
  if p_amount is null or p_amount < 1 or p_amount > pay.amount then raise exception 'bad_amount' using errcode = 'P0001'; end if;

  f := public.swipas_fee(p_amount);
  back := pay.amount - p_amount;
  has_account := exists (select 1 from public.payout_accounts where user_id = pay.seller_id);
  update public.payments set status = 'released', released_amount = p_amount, fee = f, seller_amount = p_amount - f, refunded_amount = back,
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

  perform public.pay_say(o.id, pay.buyer_id, case p_by
    when 'buyer' then 'Released ' || public.naira(p_amount) || ' from escrow. Thanks!'
    when 'auto' then public.naira(p_amount) || ' was released automatically, 24 hours after handover.'
    else 'Swipas support released ' || public.naira(p_amount) || ' from escrow.' end);
  return pay;
end;
$$;

-- ── 5. Refund to the buyer's wallet (walk away before handover, deal called off, admin) ──
create or replace function public.pay_refund(p_user uuid, p_payment uuid, p_by text, p_reason text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments; l public.listings;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_by = 'buyer' and (pay.buyer_id is distinct from p_user or pay.status <> 'held' or pay.handed_over_at is not null) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by = 'seller' and (pay.seller_id is distinct from p_user or pay.status <> 'held') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_by not in ('buyer', 'seller', 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status not in ('held', 'disputed') then raise exception 'not_held' using errcode = 'P0001'; end if;

  select l2.* into l from public.listings l2 join public.offers o on o.listing_id = l2.id where o.id = pay.offer_id;
  update public.payments set status = 'refunded', refunded_amount = pay.amount, closed_by = p_by, closed_at = now(), updated_at = now()
   where id = pay.id returning * into pay;
  perform public.wallet_add(pay.buyer_id, pay.amount, 'refund', pay.id, 'Refund · ' || l.title);
  perform set_config('swipas.pay', '1', true);
  update public.offers set status = 'cancelled', meet_spot = null, meet_when = null, meet_confirmed = false, updated_at = now() where id = pay.offer_id;
  perform set_config('swipas.pay', '', true);
  perform public.pay_say(pay.offer_id, case when p_by = 'seller' then pay.seller_id else pay.buyer_id end, case p_by
    when 'buyer' then 'I''ve walked away from this deal. ' || public.naira(pay.amount) || ' went back to my Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    when 'seller' then 'I''ve called off this deal. Your ' || public.naira(pay.amount) || ' is back in your Swipas wallet.' || coalesce(' Reason: ' || nullif(btrim(p_reason), ''), '')
    else 'Swipas support refunded ' || public.naira(pay.amount) || ' to the buyer''s wallet.' end);
  return pay;
end;
$$;

-- ── 6. Buyer reports a problem after handover: a super admin decides ────────
create or replace function public.pay_dispute(p_user uuid, p_payment uuid, p_note text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare pay public.payments;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null or pay.buyer_id <> p_user then raise exception 'not_allowed' using errcode = '42501'; end if;
  if pay.status <> 'held' then raise exception 'not_held' using errcode = 'P0001'; end if;
  update public.payments set status = 'disputed', dispute_note = left(coalesce(p_note, ''), 500), updated_at = now() where id = pay.id returning * into pay;
  perform public.pay_say(pay.offer_id, pay.buyer_id, 'I''ve reported a problem with this item. The money stays in escrow while Swipas support looks into it.');
  return pay;
end;
$$;

-- ── 7. Payout bookkeeping (called by the server after Paystack replies) ──────
create or replace function public.pay_payout_update(p_payment uuid, p_status text, p_transfer text, p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.payments set payout_status = p_status, transfer_code = coalesce(p_transfer, transfer_code), payout_error = p_error, updated_at = now()
   where id = p_payment;
$$;

-- Only the server (service role) can call these.
do $$
declare f text;
begin
  foreach f in array array[
    'public.wallet_add(uuid, integer, text, uuid, text)', 'public.pay_say(uuid, uuid, text)',
    'public.pay_start(uuid, uuid, text, text)', 'public.pay_paystack_paid(text, bigint)', 'public.pay_paystack_orphan(text, bigint)',
    'public.pay_handed_over(uuid, uuid)', 'public.pay_release(uuid, uuid, integer, text)', 'public.pay_refund(uuid, uuid, text, text)',
    'public.pay_dispute(uuid, uuid, text)', 'public.pay_payout_update(uuid, text, text, text)', 'public.offers_pay_guard()'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- Both sides see payment changes live.
do $$ begin
  alter publication supabase_realtime add table public.payments;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.wallets;
exception when duplicate_object then null; end $$;

-- ── Self-test: two pretend people buy and sell, then everything is undone ───
create temp table if not exists pay_check (n int, "check" text, ok boolean);
truncate pay_check;
do $$
declare
  r text := ''; b uuid := gen_random_uuid(); s uuid := gen_random_uuid();
  l1 uuid; l2 uuid; o1 uuid; o2 uuid; p public.payments; n int; failed boolean; w int;
begin
  begin
    insert into auth.users (id, email, aud, role) values (b, 'zz-test-buyer@example.com', 'authenticated', 'authenticated'), (s, 'zz-test-seller@example.com', 'authenticated', 'authenticated');
    insert into public.profiles (id, name) values (b, 'Test buyer'), (s, 'Test seller');
    failed := false;
    begin insert into public.listings (seller_id, title, price, condition, categories, photos, lat, lng) values (s, 'Too cheap', 1500, 'Good', '{x}', '{x.jpg}', 9, 7); exception when others then failed := true; end;
    r := r || '1|listing under ₦2,000 is refused|' || failed::text || ';';
    insert into public.listings (seller_id, title, price, condition, categories, photos, lat, lng) values (s, 'Test fan', 10000, 'Good', '{x}', '{x.jpg}', 9, 7) returning id into l1;
    insert into public.listings (seller_id, title, price, condition, categories, photos, lat, lng) values (s, 'Test lamp', 5000, 'Good', '{x}', '{x.jpg}', 9, 7) returning id into l2;
    insert into public.offers (listing_id, buyer_id, seller_id, amount, status, meet_spot, meet_when) values (l1, b, s, 10000, 'accepted', 'Jabi Lake Mall', 'Today 2-4pm') returning id into o1;
    insert into public.offers (listing_id, buyer_id, seller_id, amount, status, meet_spot, meet_when) values (l2, b, s, 5000, 'accepted', 'Jabi Lake Mall', 'Today 2-4pm') returning id into o2;

    -- Paystack: pay ₦10,000, held, then released at a lower agreed price of ₦8,000.
    p := public.pay_start(b, o1, 'paystack', 'zz-test-ref-1');
    r := r || '2|checkout starts as pending|' || (p.status = 'pending')::text || ';';
    failed := false;
    begin perform public.pay_paystack_paid('zz-test-ref-1', 500000); exception when others then failed := true; end;
    r := r || '3|underpayment is refused|' || failed::text || ';';
    p := public.pay_paystack_paid('zz-test-ref-1', 1000000);
    p := public.pay_paystack_paid('zz-test-ref-1', 1000000);
    r := r || '4|paid: money held (and a repeat is harmless)|' || (p.status = 'held')::text || ';';
    failed := false;
    begin update public.offers set status = 'cancelled' where id = o1; exception when others then failed := true; end;
    r := r || '5|offer with money held cannot be cancelled by the app|' || failed::text || ';';
    failed := false;
    begin perform public.pay_release(s, p.id, 10000, 'buyer'); exception when others then failed := true; end;
    r := r || '6|seller cannot release to themselves|' || failed::text || ';';
    p := public.pay_handed_over(s, p.id);
    failed := false;
    begin perform public.pay_refund(b, p.id, 'buyer', 'changed mind'); exception when others then failed := true; end;
    r := r || '7|after handover the buyer cannot just walk away|' || failed::text || ';';
    p := public.pay_release(b, p.id, 8000, 'buyer');
    r := r || '8|released ₦8,000: seller gets ₦7,600, fee ₦400|' || (p.seller_amount = 7600 and p.fee = 400 and p.status = 'released')::text || ';';
    select balance into w from public.wallets where user_id = b;
    r := r || '9|the other ₦2,000 is in the buyer''s wallet|' || (w = 2000)::text || ';';
    r := r || '10|offer completed and listing sold|' || ((select status from public.offers where id = o1) = 'completed' and (select status from public.listings where id = l1) = 'sold')::text || ';';
    r := r || '11|seller has no bank account yet: payout waits|' || (p.payout_status = 'waiting_account')::text || ';';

    -- Wallet: not enough for ₦5,000, top up for the test, then pay and walk away before handover.
    failed := false;
    begin perform public.pay_start(b, o2, 'wallet', 'zz-test-ref-2'); exception when others then failed := true; end;
    r := r || '12|wallet payment refused when the balance is too low|' || failed::text || ';';
    perform public.wallet_add(b, 3000, 'adjust', null, 'test');
    p := public.pay_start(b, o2, 'wallet', 'zz-test-ref-3');
    select balance into w from public.wallets where user_id = b;
    r := r || '13|paid ₦5,000 from the wallet: held, wallet now ₦0|' || (p.status = 'held' and w = 0)::text || ';';
    p := public.pay_refund(b, p.id, 'buyer', 'not as described');
    select balance into w from public.wallets where user_id = b;
    r := r || '14|walked away: ₦5,000 back in the wallet, offer cancelled|' || (w = 5000 and (select status from public.offers where id = o2) = 'cancelled')::text || ';';
    select count(*) into n from public.wallet_tx where user_id = b;
    r := r || '15|every wallet change is recorded|' || (n = 4)::text || ';';
    raise exception 'undo_test';
  exception when others then
    if sqlerrm <> 'undo_test' then r := r || '99|self-test ran to the end (error: ' || replace(sqlerrm, ';', ',') || ')|false;'; end if;
  end;
  insert into pay_check select split_part(x, '|', 1)::int, split_part(x, '|', 2), split_part(x, '|', 3)::boolean
    from unnest(string_to_array(rtrim(r, ';'), ';')) x;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select n, "check", ok from pay_check
union all
select 100, 'tables exist' as check, (to_regclass('public.payments') is not null and to_regclass('public.wallets') is not null and to_regclass('public.wallet_tx') is not null and to_regclass('public.payout_accounts') is not null) as ok
union all select 101, 'row level security on all four', (select bool_and(relrowsecurity) from pg_class where oid in ('public.payments'::regclass, 'public.wallets'::regclass, 'public.wallet_tx'::regclass, 'public.payout_accounts'::regclass))
union all select 102, 'app users cannot write money tables', not (has_table_privilege('authenticated', 'public.wallets', 'update') or has_table_privilege('authenticated', 'public.payments', 'insert') or has_table_privilege('authenticated', 'public.wallet_tx', 'insert'))
union all select 103, 'app users cannot call payment functions', not has_function_privilege('authenticated', 'public.pay_release(uuid, uuid, integer, text)', 'execute')
union all select 104, 'server can call payment functions', has_function_privilege('service_role', 'public.pay_release(uuid, uuid, integer, text)', 'execute')
union all select 105, 'fee on ₦10,000 is ₦500', public.swipas_fee(10000) = 500
union all select 106, 'new listings start at ₦2,000', exists (select 1 from pg_trigger where tgname = 'listings_min_price')
union all select 107, 'offer guard installed', exists (select 1 from pg_trigger where tgname = 'offers_pay_guard')
union all select 108, 'test people removed', not exists (select 1 from auth.users where email like 'zz-test-%@example.com')
order by 1;

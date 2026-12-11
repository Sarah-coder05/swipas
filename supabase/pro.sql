-- Swipas Pro (11 Dec 2026, App Prototype design of 7 Dec).
-- Run once in Supabase → SQL Editor, after payments-setup.sql, pandascrow.sql and listing-flow.sql.
-- Safe to run again. The last statement prints a check table: every row should say ok = true.
--
-- What Pro is
--   * Plans: 1 month ₦3,000, 3 months ₦8,100, 6 months ₦14,400. A month is 30 days.
--   * Paid from the Swipas wallet, or by card through Paystack. Card plans renew by charging the
--     saved Paystack card; wallet plans renew from the wallet. Renewals run from /api/pro/cron.
--   * Turning auto-renew off keeps Pro until the paid period ends, then it lapses.
--   * Pro sellers can choose, per listing, to keep it up until it sells (listings.keep_up).
--     Free listings always end after 24 hours. When Pro lapses, those listings get 24 hours.
--   * profiles.pro_until is public (everyone signed in can see who is Pro, for the badge).
--
-- Security
--   * People can read their own Pro plan and Pro payments. Nobody can write them directly: every
--     change goes through the functions below, which only the server (service role) can call.
--   * profiles.pro_until can't be changed by the app (it isn't in the profile update grant).
--   * The saved Paystack card code (card_auth) is never readable by the app.

-- ── Prices ─────────────────────────────────────────────────────────────────
create or replace function public.pro_price(p_plan text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plan when 'm1' then 3000 when 'm3' then 8100 when 'm6' then 14400 end
$$;
create or replace function public.pro_months(p_plan text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plan when 'm1' then 1 when 'm3' then 3 when 'm6' then 6 end
$$;

-- ── Who is Pro (public, for the badge) ─────────────────────────────────────
alter table public.profiles add column if not exists pro_until timestamptz;
create or replace function public.is_pro(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select pro_until > now() from public.profiles where id = p_user), false)
$$;
revoke all on function public.is_pro(uuid) from public, anon;
grant execute on function public.is_pro(uuid) to authenticated;

-- ── Plans and payments ─────────────────────────────────────────────────────
create table if not exists public.pro_subs (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  plan        text not null check (plan in ('m1', 'm3', 'm6')),
  method      text not null check (method in ('wallet', 'card')),
  since       timestamptz not null default now(),
  period_end  timestamptz not null,
  auto        boolean not null default true,
  card_label  text check (card_label is null or char_length(card_label) <= 60),   -- e.g. "Visa ·· 4081"
  card_auth   text,                                                               -- Paystack authorization_code (server only)
  renew_tries integer not null default 0,
  renew_error text check (renew_error is null or char_length(renew_error) <= 300),
  updated_at  timestamptz not null default now()
);
create table if not exists public.pro_payments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  plan         text not null check (plan in ('m1', 'm3', 'm6')),
  amount       integer not null check (amount > 0),
  method       text not null check (method in ('wallet', 'card')),
  reference    text not null unique check (char_length(reference) <= 100),
  access_code  text,
  status       text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  renewal      boolean not null default false,
  card_label   text,
  period_start timestamptz,
  period_end   timestamptz,
  created_at   timestamptz not null default now(),
  paid_at      timestamptz
);
create index if not exists pro_payments_user_idx on public.pro_payments (user_id, created_at desc);
create index if not exists pro_subs_due_idx on public.pro_subs (period_end);

alter table public.pro_subs enable row level security;
alter table public.pro_payments enable row level security;
drop policy if exists "own pro plan" on public.pro_subs;
drop policy if exists "own pro payments" on public.pro_payments;
drop policy if exists "super admins see pro plans" on public.pro_subs;
drop policy if exists "super admins see pro payments" on public.pro_payments;
create policy "own pro plan" on public.pro_subs for select to authenticated using (user_id = auth.uid());
create policy "own pro payments" on public.pro_payments for select to authenticated using (user_id = auth.uid());
create policy "super admins see pro plans" on public.pro_subs for select to authenticated using (public.is_super_admin());
create policy "super admins see pro payments" on public.pro_payments for select to authenticated using (public.is_super_admin());
revoke all on public.pro_subs, public.pro_payments from anon, authenticated;
grant select (user_id, plan, method, since, period_end, auto, card_label, renew_error, updated_at) on public.pro_subs to authenticated;
grant select (id, user_id, plan, amount, method, reference, status, renewal, card_label, period_start, period_end, created_at, paid_at) on public.pro_payments to authenticated;

-- Pro payments out of the wallet show in the wallet history as 'sub'.
alter table public.wallet_tx drop constraint if exists wallet_tx_kind_check;
alter table public.wallet_tx add constraint wallet_tx_kind_check check (kind in ('refund', 'escrow', 'adjust', 'sub'));

-- ── A payment arrived: switch Pro on (or extend it) ─────────────────────────
-- A renewal or an early top-up adds the plan's length to the end of the current period.
create or replace function public.pro_apply(p_payment uuid, p_card_auth text) returns public.pro_payments
language plpgsql security definer set search_path = '' as $$
declare pay public.pro_payments; s public.pro_subs; v_start timestamptz; v_end timestamptz;
begin
  select * into pay from public.pro_payments where id = p_payment for update;
  select * into s from public.pro_subs where user_id = pay.user_id for update;
  v_start := greatest(now(), coalesce(s.period_end, now()));
  v_end := v_start + make_interval(days => 30 * public.pro_months(pay.plan));
  update public.pro_payments set status = 'paid', paid_at = now(), period_start = v_start, period_end = v_end where id = pay.id returning * into pay;
  insert into public.pro_subs (user_id, plan, method, since, period_end, auto, card_label, card_auth)
  values (pay.user_id, pay.plan, pay.method, now(), v_end, true, pay.card_label, p_card_auth)
  on conflict (user_id) do update set
    plan = excluded.plan, method = excluded.method, period_end = excluded.period_end,
    since = case when public.pro_subs.period_end < now() then now() else public.pro_subs.since end,
    auto = case when pay.renewal then public.pro_subs.auto else true end,
    card_label = coalesce(excluded.card_label, public.pro_subs.card_label),
    card_auth = coalesce(excluded.card_auth, public.pro_subs.card_auth),
    renew_tries = 0, renew_error = null, updated_at = now();
  update public.profiles set pro_until = v_end where id = pay.user_id;
  return pay;
end;
$$;

-- ── 1. Pay from the wallet (new plan, or a renewal) ────────────────────────
create or replace function public.pro_pay_wallet(p_user uuid, p_plan text, p_reference text, p_renewal boolean) returns public.pro_payments
language plpgsql security definer set search_path = '' as $$
declare pay public.pro_payments; v_price integer := public.pro_price(p_plan);
begin
  if v_price is null then raise exception 'bad_plan' using errcode = 'P0001'; end if;
  insert into public.pro_payments (user_id, plan, amount, method, reference, renewal)
  values (p_user, p_plan, v_price, 'wallet', p_reference, coalesce(p_renewal, false)) returning * into pay;
  perform public.wallet_add(p_user, -v_price, 'sub', null, 'Swipas Pro · ' || public.pro_months(p_plan) || case when public.pro_months(p_plan) = 1 then ' month' else ' months' end);
  return public.pro_apply(pay.id, null);
end;
$$;

-- ── 2. Card through Paystack: start a checkout, then confirm it ─────────────
create or replace function public.pro_card_start(p_user uuid, p_plan text, p_reference text, p_renewal boolean) returns public.pro_payments
language plpgsql security definer set search_path = '' as $$
declare pay public.pro_payments; v_price integer := public.pro_price(p_plan);
begin
  if v_price is null then raise exception 'bad_plan' using errcode = 'P0001'; end if;
  insert into public.pro_payments (user_id, plan, amount, method, reference, renewal)
  values (p_user, p_plan, v_price, 'card', p_reference, coalesce(p_renewal, false)) returning * into pay;
  return pay;
end;
$$;

-- Paystack says the money arrived (webhook, a check or a renewal charge). Safe to call twice.
create or replace function public.pro_card_paid(p_reference text, p_amount_kobo bigint, p_card_auth text, p_card_label text) returns public.pro_payments
language plpgsql security definer set search_path = '' as $$
declare pay public.pro_payments;
begin
  select * into pay from public.pro_payments where reference = p_reference for update;
  if pay.id is null then raise exception 'unknown_reference' using errcode = 'P0001'; end if;
  if pay.status = 'paid' then return pay; end if;
  if p_amount_kobo < pay.amount::bigint * 100 then raise exception 'amount_mismatch' using errcode = 'P0001'; end if;
  update public.pro_payments set card_label = left(p_card_label, 60) where id = pay.id;
  return public.pro_apply(pay.id, p_card_auth);
end;
$$;

create or replace function public.pro_card_failed(p_reference text) returns void
language sql security definer set search_path = '' as $$
  update public.pro_payments set status = 'failed' where reference = p_reference and status = 'pending';
$$;

-- ── 3. Auto-renew on or off ────────────────────────────────────────────────
create or replace function public.pro_set_auto(p_user uuid, p_on boolean) returns public.pro_subs
language plpgsql security definer set search_path = '' as $$
declare s public.pro_subs;
begin
  update public.pro_subs set auto = p_on, renew_tries = 0, renew_error = null, updated_at = now()
   where user_id = p_user and period_end > now() returning * into s;
  if s.user_id is null then raise exception 'not_pro' using errcode = 'P0001'; end if;
  return s;
end;
$$;

-- ── 4. Renewals: what's due, and recording a failed attempt ────────────────
-- Plans ending within the next 26 hours with auto-renew on (tried at most 3 times). The cron runs
-- once a day, so 26 hours means nobody's Pro lapses between runs; a renewal adds to the end date.
create or replace function public.pro_due() returns setof public.pro_subs
language sql stable security definer set search_path = '' as $$
  select * from public.pro_subs where auto and renew_tries < 3 and period_end < now() + interval '26 hours' order by period_end limit 100;
$$;
create or replace function public.pro_renew_failed(p_user uuid, p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.pro_subs set renew_tries = renew_tries + 1, renew_error = left(p_error, 300), updated_at = now() where user_id = p_user;
$$;

-- ── 5. Lapsed plans: their "until it sells" listings get 24 hours ──────────
create or replace function public.pro_lapse() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.listings l set keep_up = false
   where l.keep_up and not public.is_pro(l.seller_id);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ── Listings: "keep it up until it sells" (Pro only) ───────────────────────
alter table public.listings add column if not exists keep_up boolean not null default false;
grant insert (keep_up) on public.listings to authenticated;
grant update (keep_up) on public.listings to authenticated;
-- Runs after listings_clock (triggers run in name order), so it has the last word on expires_at.
create or replace function public.listings_keep_up() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.keep_up and not public.is_pro(new.seller_id) then new.keep_up := false; end if;
  if new.keep_up then
    new.expires_at := 'infinity';
  elsif tg_op = 'UPDATE' and old.keep_up and new.status = 'live' then
    new.expires_at := now() + interval '24 hours';   -- switched off, or Pro lapsed
  end if;
  return new;
end;
$$;
drop trigger if exists listings_keep_up on public.listings;
create trigger listings_keep_up before insert or update on public.listings for each row execute function public.listings_keep_up();

-- Only the server calls the money functions.
do $$
declare f text;
begin
  foreach f in array array['pro_apply(uuid, text)', 'pro_pay_wallet(uuid, text, text, boolean)', 'pro_card_start(uuid, text, text, boolean)',
    'pro_card_paid(text, bigint, text, text)', 'pro_card_failed(text)', 'pro_set_auto(uuid, boolean)', 'pro_due()', 'pro_renew_failed(uuid, text)', 'pro_lapse()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'Pro tables exist' as "check", to_regclass('public.pro_subs') is not null and to_regclass('public.pro_payments') is not null as ok
union all
select 'prices are 3,000 / 8,100 / 14,400', public.pro_price('m1') = 3000 and public.pro_price('m3') = 8100 and public.pro_price('m6') = 14400
union all
select 'app cannot set pro_until', not has_column_privilege('authenticated', 'public.profiles', 'pro_until', 'update')
union all
select 'app cannot read the saved card code', not has_column_privilege('authenticated', 'public.pro_subs', 'card_auth', 'select')
union all
select 'app cannot write Pro plans', not has_table_privilege('authenticated', 'public.pro_subs', 'insert') and not has_table_privilege('authenticated', 'public.pro_subs', 'update')
union all
select 'only the server can take Pro payments', not has_function_privilege('authenticated', 'public.pro_pay_wallet(uuid, text, text, boolean)', 'execute')
   and has_function_privilege('service_role', 'public.pro_pay_wallet(uuid, text, text, boolean)', 'execute')
union all
select 'wallet can record Pro payments', pg_get_constraintdef((select oid from pg_constraint where conname = 'wallet_tx_kind_check')) like '%sub%'
union all
select 'listings can stay up until sold', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'listings' and column_name = 'keep_up')
   and exists (select 1 from pg_trigger where tgname = 'listings_keep_up')
union all
select 'everyone can see who is Pro', has_function_privilege('authenticated', 'public.is_pro(uuid)', 'execute');

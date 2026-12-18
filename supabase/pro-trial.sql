-- Swipas Pro: a free month with a personal welcome code (18 Dec 2026).
-- Run once in Supabase → SQL Editor, after pro.sql. Safe to run again. The last statement prints a
-- check table: every row should say ok = true.
--
-- How it works
--   * Each person gets their own code (e.g. SW-7K3QX), emailed to them. Codes are made:
--       - for new sign-ups, only while the "welcome codes" switch is on (off until launch), and
--       - for everyone already signed up, when a super admin presses "Send codes to everyone".
--   * The month to use a code starts when it's emailed. Unused codes expire after 30 days.
--   * Using it (Profile → Swipas Pro → Use promo code): the code must be the person's own, and they
--     add a card. Paystack only saves a card by charging it, so we take ₦50 and refund it at once.
--   * The free month runs to 07:00 (UTC, when the daily job runs) on the day a month from now, so the
--     first ₦3,000 charge happens on the day the free month ends. A reminder goes out 3 days before.
--   * Cancelling during the free month: no charge, Pro ends when the free month does.
--
-- Security: people can read their own code and free-month status. Everything else goes through
-- the functions below, which only the server can call. Super admins can read all codes.

-- ── 1. The switch (one row) ────────────────────────────────────────────────
create table if not exists public.pro_settings (
  id           boolean primary key default true check (id),
  welcome_auto boolean not null default false,   -- new sign-ups get a code
  auto_since   timestamptz,
  updated_at   timestamptz not null default now()
);
insert into public.pro_settings (id) values (true) on conflict (id) do nothing;
alter table public.pro_settings enable row level security;
revoke all on public.pro_settings from anon, authenticated;
grant select on public.pro_settings to authenticated;
drop policy if exists "super admins see pro settings" on public.pro_settings;
create policy "super admins see pro settings" on public.pro_settings for select to authenticated using (public.is_super_admin());

-- ── 2. Codes ───────────────────────────────────────────────────────────────
create table if not exists public.pro_codes (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  code        text not null unique check (code ~ '^SW-[A-Z2-9]{5}$'),
  created_at  timestamptz not null default now(),
  emailed_at  timestamptz,
  expires_at  timestamptz,
  used_at     timestamptz,
  email_error text check (email_error is null or char_length(email_error) <= 300)
);
create index if not exists pro_codes_unsent_idx on public.pro_codes (created_at) where emailed_at is null;
alter table public.pro_codes enable row level security;
revoke all on public.pro_codes from anon, authenticated;
grant select (user_id, code, created_at, emailed_at, expires_at, used_at) on public.pro_codes to authenticated;
drop policy if exists "own pro code" on public.pro_codes;
drop policy if exists "super admins see pro codes" on public.pro_codes;
create policy "own pro code" on public.pro_codes for select to authenticated using (user_id = auth.uid());
create policy "super admins see pro codes" on public.pro_codes for select to authenticated using (public.is_super_admin());

-- A new code: SW- and 5 letters/digits, leaving out 0, O, 1 and I so it's easy to type.
create or replace function public.pro_code_make() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := 'SW-';
    for i in 1..5 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from public.pro_codes where code = c);
  end loop;
  return c;
end;
$$;

-- Gives someone a code (if they don't have one). Not emailed yet.
create or replace function public.pro_code_issue(p_user uuid) returns public.pro_codes
language plpgsql security definer set search_path = '' as $$
declare r public.pro_codes;
begin
  insert into public.pro_codes (user_id, code) values (p_user, public.pro_code_make()) on conflict (user_id) do nothing;
  select * into r from public.pro_codes where user_id = p_user;
  return r;
end;
$$;

-- "Send codes to everyone": a code for every account that doesn't have one yet. Returns how many.
create or replace function public.pro_code_issue_all() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer := 0; u uuid;
begin
  for u in select p.id from public.profiles p where not exists (select 1 from public.pro_codes c where c.user_id = p.id) loop
    perform public.pro_code_issue(u); n := n + 1;
  end loop;
  return n;
end;
$$;

-- New sign-ups get a code while the switch is on.
create or replace function public.pro_code_on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select welcome_auto from public.pro_settings where id) then perform public.pro_code_issue(new.id); end if;
  return new;
end;
$$;
drop trigger if exists pro_code_on_signup on public.profiles;
create trigger pro_code_on_signup after insert on public.profiles for each row execute function public.pro_code_on_signup();

create or replace function public.pro_set_welcome_auto(p_on boolean) returns public.pro_settings
language sql security definer set search_path = '' as $$
  update public.pro_settings set welcome_auto = p_on, auto_since = case when p_on and not welcome_auto then now() else auto_since end, updated_at = now()
   where id returning *;
$$;

-- Codes waiting to be emailed (optionally one person's), with where to send them.
create or replace function public.pro_codes_unsent(p_user uuid default null, p_limit integer default 100)
returns table (user_id uuid, code text, email text, name text)
language sql stable security definer set search_path = '' as $$
  select c.user_id, c.code, u.email::text, p.name
    from public.pro_codes c join auth.users u on u.id = c.user_id join public.profiles p on p.id = c.user_id
   where c.emailed_at is null and c.used_at is null and (p_user is null or c.user_id = p_user) and u.email is not null
   order by c.created_at limit greatest(1, least(p_limit, 100))
$$;

-- The email went out: the 30 days to use it start now.
create or replace function public.pro_code_emailed(p_users uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.pro_codes set emailed_at = now(), expires_at = now() + interval '30 days', email_error = null
   where user_id = any (p_users) and emailed_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;
create or replace function public.pro_code_email_failed(p_users uuid[], p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.pro_codes set email_error = left(p_error, 300) where user_id = any (p_users) and emailed_at is null;
$$;

-- ── 3. Using a code: the ₦50 card check, then the free month ───────────────
alter table public.pro_subs add column if not exists trial boolean not null default false;
alter table public.pro_subs add column if not exists trial_reminded_at timestamptz;
grant select (trial) on public.pro_subs to authenticated;

create table if not exists public.pro_trial_checks (
  reference  text primary key check (char_length(reference) <= 100),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     integer not null default 50,
  status     text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  error      text check (error is null or char_length(error) <= 300),
  created_at timestamptz not null default now()
);
alter table public.pro_trial_checks enable row level security;
revoke all on public.pro_trial_checks from anon, authenticated;
grant select (reference, user_id, amount, status, error, created_at) on public.pro_trial_checks to authenticated;
drop policy if exists "own trial checks" on public.pro_trial_checks;
create policy "own trial checks" on public.pro_trial_checks for select to authenticated using (user_id = auth.uid());

-- Checks the code and starts the ₦50 card check. Errors: bad_code, code_used, code_expired, already_pro.
create or replace function public.pro_trial_check_start(p_user uuid, p_code text, p_reference text) returns public.pro_trial_checks
language plpgsql security definer set search_path = '' as $$
declare c public.pro_codes; r public.pro_trial_checks;
begin
  select * into c from public.pro_codes where code = upper(btrim(p_code));
  if c.user_id is null or c.user_id <> p_user or c.emailed_at is null then raise exception 'bad_code' using errcode = 'P0001'; end if;
  if c.used_at is not null then raise exception 'code_used' using errcode = 'P0001'; end if;
  if c.expires_at < now() then raise exception 'code_expired' using errcode = 'P0001'; end if;
  if public.is_pro(p_user) then raise exception 'already_pro' using errcode = 'P0001'; end if;
  insert into public.pro_trial_checks (reference, user_id) values (p_reference, p_user) returning * into r;
  return r;
end;
$$;

-- Paystack took the ₦50 and gave us a card we can charge again: start the free month. Safe to call twice.
create or replace function public.pro_trial_begin(p_reference text, p_amount_kobo bigint, p_card_auth text, p_card_label text) returns public.pro_subs
language plpgsql security definer set search_path = '' as $$
declare k public.pro_trial_checks; s public.pro_subs; v_end timestamptz;
begin
  select * into k from public.pro_trial_checks where reference = p_reference for update;
  if k.reference is null then raise exception 'unknown_reference' using errcode = 'P0001'; end if;
  if k.status in ('paid', 'refunded') then select * into s from public.pro_subs where user_id = k.user_id; return s; end if;
  if p_amount_kobo < k.amount::bigint * 100 then raise exception 'amount_mismatch' using errcode = 'P0001'; end if;
  if coalesce(p_card_auth, '') = '' then raise exception 'card_not_reusable' using errcode = 'P0001'; end if;
  update public.pro_trial_checks set status = 'paid' where reference = k.reference;
  update public.pro_codes set used_at = now() where user_id = k.user_id and used_at is null;
  -- To 07:00 UTC (the daily job) on the day a month from now: at least 30 days.
  v_end := date_trunc('day', now() + interval '31 days') + interval '7 hours';
  insert into public.pro_subs (user_id, plan, method, since, period_end, auto, card_label, card_auth, trial)
  values (k.user_id, 'm1', 'card', now(), v_end, true, left(p_card_label, 60), p_card_auth, true)
  on conflict (user_id) do update set
    plan = 'm1', method = 'card', since = now(), period_end = v_end, auto = true, trial = true, trial_reminded_at = null,
    card_label = excluded.card_label, card_auth = excluded.card_auth, renew_tries = 0, renew_error = null, updated_at = now()
  returning * into s;
  -- A day's grace on the badge, so Pro doesn't blink off while the first charge goes through.
  update public.profiles set pro_until = v_end + interval '1 day' where id = k.user_id;
  return s;
end;
$$;

create or replace function public.pro_trial_check_done(p_reference text, p_status text, p_error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.pro_trial_checks set status = p_status, error = left(p_error, 300)
   where reference = p_reference and p_status in ('failed', 'refunded') and status in ('pending', 'paid');
$$;

-- ── 4. Charging after the free month, and the reminder ─────────────────────
-- A paid plan ends the free month (same as pro.sql, plus: trial = false).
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
    trial = false, trial_reminded_at = null,
    renew_tries = 0, renew_error = null, updated_at = now();
  update public.profiles set pro_until = v_end where id = pay.user_id;
  return pay;
end;
$$;

-- Due for renewal: paid plans in the 26 hours before they end (as before); a free month only once it
-- has ended (its end is set to the daily job's time, so that's the same day).
create or replace function public.pro_due() returns setof public.pro_subs
language sql stable security definer set search_path = '' as $$
  select * from public.pro_subs
   where auto and renew_tries < 3
     and ((not trial and period_end < now() + interval '26 hours') or (trial and period_end < now() + interval '1 hour'))
   order by period_end limit 100;
$$;

-- Cancelling the free month ends Pro with it (no grace day); turning it back on restores the grace.
create or replace function public.pro_set_auto(p_user uuid, p_on boolean) returns public.pro_subs
language plpgsql security definer set search_path = '' as $$
declare s public.pro_subs;
begin
  update public.pro_subs set auto = p_on, renew_tries = 0, renew_error = null, updated_at = now()
   where user_id = p_user and period_end > now() returning * into s;
  if s.user_id is null then raise exception 'not_pro' using errcode = 'P0001'; end if;
  if s.trial then
    update public.profiles set pro_until = s.period_end + case when p_on then interval '1 day' else interval '0' end where id = p_user;
  end if;
  return s;
end;
$$;

-- Free months ending in the next 3 days that haven't had their reminder.
create or replace function public.pro_trial_reminders_due() returns table (user_id uuid, email text, name text, period_end timestamptz, card_label text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, u.email::text, p.name, s.period_end, s.card_label
    from public.pro_subs s join auth.users u on u.id = s.user_id join public.profiles p on p.id = s.user_id
   where s.trial and s.auto and s.trial_reminded_at is null and s.period_end < now() + interval '3 days 2 hours' and s.period_end > now()
   limit 100
$$;
create or replace function public.pro_trial_reminded(p_users uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.pro_subs set trial_reminded_at = now() where user_id = any (p_users);
$$;

-- ── 5. Admin numbers ───────────────────────────────────────────────────────
create or replace function public.pro_code_stats() returns table (accounts bigint, issued bigint, emailed bigint, used bigint, expired bigint, waiting bigint, on_trial bigint, converted bigint)
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.profiles),
         (select count(*) from public.pro_codes),
         (select count(*) from public.pro_codes where emailed_at is not null),
         (select count(*) from public.pro_codes where used_at is not null),
         (select count(*) from public.pro_codes where used_at is null and expires_at < now()),
         (select count(*) from public.pro_codes where emailed_at is null),
         (select count(*) from public.pro_subs where trial and period_end > now()),
         (select count(*) from public.pro_codes c where c.used_at is not null and exists (select 1 from public.pro_payments x where x.user_id = c.user_id and x.status = 'paid' and x.paid_at > c.used_at))
  where public.is_super_admin() or auth.role() = 'service_role'
$$;

-- Only the server calls these (the stats also answer super admins).
do $$
declare f text;
begin
  foreach f in array array['pro_code_make()', 'pro_code_issue(uuid)', 'pro_code_issue_all()', 'pro_set_welcome_auto(boolean)', 'pro_codes_unsent(uuid, integer)',
    'pro_code_emailed(uuid[])', 'pro_code_email_failed(uuid[], text)', 'pro_trial_check_start(uuid, text, text)', 'pro_trial_begin(text, bigint, text, text)',
    'pro_trial_check_done(text, text, text)', 'pro_apply(uuid, text)', 'pro_due()', 'pro_set_auto(uuid, boolean)', 'pro_trial_reminders_due()', 'pro_trial_reminded(uuid[])'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke all on function public.pro_code_stats() from public, anon;
grant execute on function public.pro_code_stats() to authenticated, service_role;
revoke all on function public.pro_code_on_signup() from public, anon, authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'welcome codes switch exists and starts OFF (until launch)' as "check",
       (select not welcome_auto from public.pro_settings where id) as ok
union all
select 'codes look like SW-7K3QX', public.pro_code_make() ~ '^SW-[A-HJ-NP-Z2-9]{5}$'
union all
select 'people read only their own code; the app can''t write codes',
       (select relrowsecurity from pg_class where oid = 'public.pro_codes'::regclass)
   and not has_table_privilege('authenticated', 'public.pro_codes', 'insert')
   and not has_table_privilege('authenticated', 'public.pro_codes', 'update')
   and not has_table_privilege('anon', 'public.pro_codes', 'select')
union all
select 'only the server can use a code or start a free month',
       not has_function_privilege('authenticated', 'public.pro_trial_check_start(uuid, text, text)', 'execute')
   and not has_function_privilege('authenticated', 'public.pro_trial_begin(text, bigint, text, text)', 'execute')
   and has_function_privilege('service_role', 'public.pro_trial_begin(text, bigint, text, text)', 'execute')
union all
select 'new sign-ups get a code only while the switch is on', exists (select 1 from pg_trigger where tgname = 'pro_code_on_signup')
union all
select 'a free month is charged when it ends, paid plans as before',
       pg_get_functiondef('public.pro_due()'::regprocedure) like '%trial and period_end < now() + interval ''1 hour''%'
union all
select 'a paid plan ends the free month', pg_get_functiondef('public.pro_apply(uuid, text)'::regprocedure) like '%trial = false%'
union all
select 'app can see whether a plan is a free month', has_column_privilege('authenticated', 'public.pro_subs', 'trial', 'select')
   and not has_column_privilege('authenticated', 'public.pro_subs', 'card_auth', 'select');

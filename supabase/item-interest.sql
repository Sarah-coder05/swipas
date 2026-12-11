-- Swipas "List your item": pre-launch item interest (11 Dec 2026). Form: www.swipas.com/list-your-item,
-- super admin tab: www.swipas.com/admin#items.
-- Run in Supabase → SQL Editor (the Swipas project), after admin-setup.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
--
-- Roles: reuses the existing staff table public.admins (role 'admin' | 'super_admin' | 'editor')
-- and public.is_super_admin(), instead of a second roles table. admins can only be changed by
-- super admins today (admin-setup.sql); the check below confirms regular admins can't.
--
-- Security model
--   * Only super admins can read or update submissions, items and photos (RLS + column grants).
--   * Nobody signed out can read anything. New submissions arrive only through
--     submit_item_interest(), which only the server can call (after the Turnstile and
--     rate-limit checks in /api/item-interest). The app's anon key can't call it directly,
--     otherwise the bot check could be skipped.
--   * Photos live in the private bucket item-photos under pending/. The server hands the
--     browser a one-time signed upload link per photo; super admins view them with signed URLs.

-- ── Submissions ────────────────────────────────────────────────────────────
create table if not exists public.item_leads (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  first_name        text not null check (char_length(btrim(first_name)) between 1 and 40),
  email             text not null check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and char_length(email) <= 254),
  phone             text check (phone is null or phone ~ '^0[7-9][01][0-9]{8}$'),
  city              text not null check (char_length(btrim(city)) between 2 and 40),
  area              text check (area is null or char_length(area) <= 60),
  heard_from        text check (heard_from is null or char_length(heard_from) <= 70),
  consent           boolean not null,
  status            text not null default 'New' check (status in ('New', 'Contacted', 'Listed', 'Unsubscribed')),
  contacted_at      timestamptz,
  unsubscribe_token uuid not null default gen_random_uuid() unique
);
create index if not exists item_leads_created_idx on public.item_leads (created_at desc);
create index if not exists item_leads_email_idx on public.item_leads (email);

create table if not exists public.item_lead_items (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references public.item_leads (id) on delete cascade,
  position   smallint not null check (position between 1 and 5),
  name       text not null check (char_length(btrim(name)) between 3 and 60),
  category   text not null check (category in ('Phones & tablets', 'Electronics', 'Appliances', 'Furniture & home', 'Fashion', 'Baby & kids', 'Sports & fitness', 'Other')),
  category_other text check (category_other is null or char_length(btrim(category_other)) between 2 and 40),
  condition  text not null check (condition in ('New', 'Like new', 'Good', 'Fair', 'Old')),
  price_ngn  integer check (price_ngn is null or price_ngn between 2000 and 100000000),
  timing     text not null check (timing in ('Right away', 'Within a month', 'Just curious')),
  photo_path text check (photo_path is null or (photo_path ~ '^pending/[0-9a-f-]{36}/[1-5]\.jpg$')),
  unique (lead_id, position)
);

alter table public.item_leads enable row level security;
alter table public.item_lead_items enable row level security;
drop policy if exists "super admins see item leads" on public.item_leads;
drop policy if exists "super admins update item leads" on public.item_leads;
drop policy if exists "super admins see lead items" on public.item_lead_items;
create policy "super admins see item leads" on public.item_leads for select to authenticated using (public.is_super_admin());
create policy "super admins update item leads" on public.item_leads for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "super admins see lead items" on public.item_lead_items for select to authenticated using (public.is_super_admin());
revoke all on public.item_leads, public.item_lead_items from anon, authenticated;
grant select on public.item_leads, public.item_lead_items to authenticated;      -- rows still filtered by RLS
grant update (status, contacted_at) on public.item_leads to authenticated;

-- Moving to Contacted (or later) stamps contacted_at once.
create or replace function public.item_leads_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status in ('Contacted', 'Listed') and old.contacted_at is null then
    new.contacted_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists item_leads_status on public.item_leads;
create trigger item_leads_status before update on public.item_leads for each row execute function public.item_leads_status();

-- ── Submit (server only) ───────────────────────────────────────────────────
-- p: { first_name, email, phone?, city, area?, heard_from?, consent, items: [{ name, category,
--      condition, price_ngn?, timing, photo_path? }] }
create or replace function public.submit_item_interest(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; it jsonb; n int := 0;
begin
  if jsonb_typeof(p -> 'items') <> 'array' or jsonb_array_length(p -> 'items') not between 1 and 5 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  if coalesce((p ->> 'consent')::boolean, false) is not true then raise exception 'no_consent' using errcode = '22023'; end if;
  insert into public.item_leads (first_name, email, phone, city, area, heard_from, consent)
  values (btrim(p ->> 'first_name'), lower(btrim(p ->> 'email')), nullif(regexp_replace(coalesce(p ->> 'phone', ''), '\s', '', 'g'), ''),
          btrim(p ->> 'city'), nullif(btrim(coalesce(p ->> 'area', '')), ''), nullif(btrim(coalesce(p ->> 'heard_from', '')), ''), true)
  returning id into v_id;
  for it in select * from jsonb_array_elements(p -> 'items') loop
    n := n + 1;
    insert into public.item_lead_items (lead_id, position, name, category, category_other, condition, price_ngn, timing, photo_path)
    values (v_id, n, btrim(it ->> 'name'), it ->> 'category', case when it ->> 'category' = 'Other' then nullif(btrim(coalesce(it ->> 'category_other', '')), '') end, it ->> 'condition', nullif(it ->> 'price_ngn', '')::integer, it ->> 'timing', nullif(it ->> 'photo_path', ''));
  end loop;
  return v_id;
end;
$$;
revoke all on function public.submit_item_interest(jsonb) from public, anon, authenticated;
grant execute on function public.submit_item_interest(jsonb) to service_role;

-- ── Unsubscribe link (anyone holding the token) ────────────────────────────
create or replace function public.unsubscribe_item_interest(p_token uuid) returns boolean
language sql security definer set search_path = '' as $$
  with u as (update public.item_leads set status = 'Unsubscribed' where unsubscribe_token = p_token returning 1)
  select exists (select 1 from u);
$$;
revoke all on function public.unsubscribe_item_interest(uuid) from public;
grant execute on function public.unsubscribe_item_interest(uuid) to anon, authenticated;

-- ── Rate limit: 5 submissions per IP per hour (server only) ────────────────
create table if not exists public.item_interest_hits (ip_hash text not null, at timestamptz not null default now());
create index if not exists item_interest_hits_idx on public.item_interest_hits (ip_hash, at desc);
alter table public.item_interest_hits enable row level security;   -- no policies: only the service role
revoke all on public.item_interest_hits from anon, authenticated;
create or replace function public.item_interest_allow(p_ip_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.item_interest_hits where at < now() - interval '1 day';
  if (select count(*) from public.item_interest_hits where ip_hash = p_ip_hash and at > now() - interval '1 hour') >= 5 then return false; end if;
  insert into public.item_interest_hits (ip_hash) values (p_ip_hash);
  return true;
end;
$$;
revoke all on function public.item_interest_allow(text) from public, anon, authenticated;
grant execute on function public.item_interest_allow(text) to service_role;

-- ── Photos: private bucket, images only, 5 MB ─────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-photos', 'item-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "super admins view item photos" on storage.objects;
create policy "super admins view item photos" on storage.objects for select to authenticated
  using (bucket_id = 'item-photos' and public.is_super_admin());
-- No insert policy: uploads only through signed upload links the server creates.

-- ── Numbers for the dashboard (super admins only; everyone else gets zeros) ──
-- Runs as the caller, so the RLS rules above decide what it can count.
create or replace function public.item_interest_stats() returns jsonb
language sql stable set search_path = '' as $$
  with p as (select * from public.item_leads where status <> 'Unsubscribed'),
       i as (select i.* from public.item_lead_items i join p on p.id = i.lead_id),
       d as (select generate_series(((now() at time zone 'Africa/Lagos')::date - 13), (now() at time zone 'Africa/Lagos')::date, interval '1 day')::date as day)
  select jsonb_build_object(
    'people', (select count(*) from p),
    'week',   (select count(*) from p where created_at > now() - interval '7 days'),
    'items',  (select count(*) from i),
    'value',  (select coalesce(sum(price_ngn), 0) from i),
    'ready',  (select count(*) from i where timing = 'Right away'),
    'all',    (select count(*) from public.item_leads),
    'cats',   coalesce((select jsonb_agg(jsonb_build_object('c', category, 'n', n) order by n desc) from (select category, count(*) n from i group by category) x), '[]'::jsonb),
    'days',   (select jsonb_agg(jsonb_build_object('d', d.day, 'n', (select count(*) from p where (p.created_at at time zone 'Africa/Lagos')::date = d.day)) order by d.day) from d),
    'cities', coalesce((select jsonb_agg(distinct city) from public.item_leads), '[]'::jsonb)
  );
$$;
revoke all on function public.item_interest_stats() from public, anon;
grant execute on function public.item_interest_stats() to authenticated;

-- ── Live updates in the dashboard (RLS still applies) ──────────────────────
do $$ begin
  alter publication supabase_realtime add table public.item_leads;
exception when duplicate_object then null; end $$;

-- ── Check: anonymous, a regular admin and a super admin ────────────────────
create temp table if not exists item_check (n int, "check" text, ok boolean);
truncate item_check;
do $$
declare
  r text := '';
  a constant text := 'zz-test-admin@example.com';
  sa constant text := 'zz-test-super@example.com';
  lead uuid; total int; n int;
begin
  begin
    lead := public.submit_item_interest('{"first_name":"Test","email":"zz-test-lead@example.com","city":"Abuja","consent":true,
      "items":[{"name":"Test fridge","category":"Appliances","condition":"Good","price_ngn":50000,"timing":"Right away"}]}'::jsonb);
    select count(*) into total from public.item_leads;
    insert into public.admins (email, name, role) values (a, 'Test admin', 'admin'), (sa, 'Test super', 'super_admin');

    set local role anon;
    begin select count(*) into n from public.item_leads; exception when others then n := 0; end;
    r := r || '1|Anonymous sees no submissions|' || (n = 0)::text || ';';
    reset role;

    perform set_config('request.jwt.claims', json_build_object('email', a, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select count(*) into n from public.item_leads;
    r := r || '2|Regular admin sees no submissions|' || (n = 0)::text || ';';
    select count(*) into n from public.item_lead_items;
    r := r || '3|Regular admin sees no items|' || (n = 0)::text || ';';
    update public.item_leads set status = 'Listed' where id = lead;
    get diagnostics n = row_count;
    r := r || '4|Regular admin can''t change a status|' || (n = 0)::text || ';';
    reset role;

    perform set_config('request.jwt.claims', json_build_object('email', sa, 'role', 'authenticated')::text, true);
    set local role authenticated;
    select count(*) into n from public.item_leads;
    r := r || '5|Super admin sees every submission|' || (n = total)::text || ';';
    update public.item_leads set status = 'Contacted' where id = lead;
    get diagnostics n = row_count;
    r := r || '6|Super admin can change a status|' || (n = 1)::text || ';';
    r := r || '7|Contacted stamps contacted_at|' || ((select contacted_at is not null from public.item_leads where id = lead))::text || ';';
    reset role;
    raise exception 'undo';   -- roll back the test rows
  exception when others then
    if sqlerrm <> 'undo' then r := r || '0|Test ran without errors (' || replace(sqlerrm, '|', '/') || ')|false;'; end if;
  end;
  insert into item_check select split_part(x, '|', 1)::int, split_part(x, '|', 2), split_part(x, '|', 3)::boolean
    from unnest(string_to_array(rtrim(r, ';'), ';')) x;
end $$;

select n, "check", ok from item_check
union all select 90, 'anon can''t call submit_item_interest directly', not has_function_privilege('anon', 'public.submit_item_interest(jsonb)', 'execute')
union all select 91, 'photo bucket is private', not (select public from storage.buckets where id = 'item-photos')
union all select 93, 'anon can''t read the dashboard numbers', not has_function_privilege('anon', 'public.item_interest_stats()', 'execute')
union all select 92, 'regular admins can''t change roles', not exists (select 1 from pg_policies where tablename = 'admins' and cmd in ('UPDATE', 'INSERT') and qual not like '%is_super_admin%' and coalesce(with_check, '') not like '%is_super_admin%')
order by 1;

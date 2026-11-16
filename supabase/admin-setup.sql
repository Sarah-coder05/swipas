-- Swipas admin (www.swipas.com/admin): team, seller onboarding pipeline and history.
-- Run once in Supabase → SQL Editor. Safe to run on top of the waitlist setup.
--
-- Security model
--   * Only people listed in public.admins can read or change anything here (row level security).
--   * Super admins manage the team; admins work the pipeline.
--   * Sellers who join the waitlist as "Sell" or "Both" are added to the pipeline automatically.

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.my_email() returns text
language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- ── Team ───────────────────────────────────────────────────────────────────
create table public.admins (
  email      text primary key check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and char_length(email) <= 254),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  role       text not null default 'admin' check (role in ('admin', 'super_admin')),
  added_by   text,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public.my_email());
$$;
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public.my_email() and role = 'super_admin');
$$;

create policy "admins can see the team" on public.admins for select to authenticated using (public.is_admin());
create policy "super admins add people" on public.admins for insert to authenticated with check (public.is_super_admin());
create policy "super admins edit people" on public.admins for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "super admins remove others" on public.admins for delete to authenticated using (public.is_super_admin() and email <> public.my_email());

revoke all on public.admins from anon, authenticated;
grant select, insert, delete on public.admins to authenticated;
grant update (name, role) on public.admins to authenticated;

create or replace function public.admins_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.email := lower(btrim(new.email));
    new.name := btrim(new.name);
    new.added_by := nullif(public.my_email(), '');
    new.created_at := now();
    return new;
  end if;
  -- Never leave the team without a super admin.
  if old.role = 'super_admin' and (tg_op = 'DELETE' or new.role <> 'super_admin')
     and not exists (select 1 from public.admins where role = 'super_admin' and email <> old.email) then
    raise exception 'last_super_admin' using errcode = '22023';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.name := btrim(new.name);
  return new;
end;
$$;
create trigger admins_guard before insert or update or delete on public.admins
  for each row execute function public.admins_guard();

-- ── Seller pipeline ────────────────────────────────────────────────────────
create table public.sellers (
  id            bigint generated always as identity primary key,
  waitlist_id   bigint unique references public.waitlist (id) on delete set null,
  source        text not null default 'manual' check (source in ('waitlist', 'manual')),
  name          text not null check (char_length(btrim(name)) between 1 and 100),
  email         text check (email is null or char_length(email) <= 254),
  phone         text check (phone is null or char_length(phone) <= 40),
  area          text check (area is null or char_length(area) <= 80),
  category      text check (category is null or char_length(category) <= 60),
  sells         text check (sells is null or char_length(sells) <= 300),
  link          text check (link is null or char_length(link) <= 300),
  stage         text not null default 'new' check (stage in ('new', 'contacted', 'interested', 'onboarding', 'converted', 'closed')),
  closed_reason text check (closed_reason is null or char_length(closed_reason) <= 100),
  assignee      text references public.admins (email) on update cascade on delete set null,
  checklist     jsonb not null default '{}'::jsonb,
  stage_at      timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  created_by    text,
  updated_at    timestamptz not null default now(),
  updated_by    text
);
create index sellers_stage_idx on public.sellers (stage);
create index sellers_assignee_idx on public.sellers (assignee);
alter table public.sellers enable row level security;

create policy "admins see sellers" on public.sellers for select to authenticated using (public.is_admin());
create policy "admins add sellers" on public.sellers for insert to authenticated with check (public.is_admin());
create policy "admins update sellers" on public.sellers for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "super admins delete sellers" on public.sellers for delete to authenticated using (public.is_super_admin());

revoke all on public.sellers from anon, authenticated;
grant select, delete on public.sellers to authenticated;
grant insert (waitlist_id, source, name, email, phone, area, category, sells, link, stage, assignee, checklist) on public.sellers to authenticated;
grant update (name, email, phone, area, category, sells, link, stage, closed_reason, assignee, checklist) on public.sellers to authenticated;

-- History: one row per change or note.
create table public.seller_events (
  id        bigint generated always as identity primary key,
  seller_id bigint not null references public.sellers (id) on delete cascade,
  at        timestamptz not null default now(),
  by_email  text,
  kind      text not null check (kind in ('created', 'stage', 'assign', 'check', 'edit', 'note')),
  text      text not null default '' check (char_length(text) <= 2000)
);
create index seller_events_seller_idx on public.seller_events (seller_id, at desc);
alter table public.seller_events enable row level security;

create policy "admins see history" on public.seller_events for select to authenticated using (public.is_admin());
create policy "admins add notes" on public.seller_events for insert to authenticated
  with check (public.is_admin() and kind = 'note' and by_email = public.my_email() and char_length(btrim(text)) > 0);

revoke all on public.seller_events from anon, authenticated;
grant select on public.seller_events to authenticated;
grant insert (seller_id, kind, text, by_email) on public.seller_events to authenticated;

-- Keep timestamps and "who changed it" honest, and log every change to the history.
create or replace function public.sellers_before() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now(); new.updated_at := now(); new.stage_at := now();
    new.created_by := nullif(public.my_email(), ''); new.updated_by := new.created_by;
  else
    new.updated_at := now();
    new.updated_by := nullif(public.my_email(), '');
    if new.stage is distinct from old.stage then new.stage_at := now(); end if;
  end if;
  if new.stage <> 'closed' then new.closed_reason := null; end if;
  new.name := btrim(new.name);
  return new;
end;
$$;
create trigger sellers_before before insert or update on public.sellers
  for each row execute function public.sellers_before();

create or replace function public.sellers_after() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me text := nullif(public.my_email(), '');
  k text;
begin
  if tg_op = 'INSERT' then
    insert into public.seller_events (seller_id, by_email, kind, text)
    values (new.id, me, 'created', case when new.source = 'waitlist' then 'Joined the waitlist as a seller' else 'Added to the pipeline' end);
    if new.assignee is not null then
      insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'assign', new.assignee);
    end if;
    return new;
  end if;
  if new.stage is distinct from old.stage then
    insert into public.seller_events (seller_id, by_email, kind, text)
    values (new.id, me, 'stage', new.stage || coalesce(':' || new.closed_reason, ''));
  end if;
  if new.assignee is distinct from old.assignee then
    insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'assign', coalesce(new.assignee, ''));
  end if;
  if new.checklist is distinct from old.checklist then
    for k in select jsonb_object_keys(new.checklist) union select jsonb_object_keys(old.checklist) loop
      if (new.checklist -> k) is distinct from (old.checklist -> k) then
        insert into public.seller_events (seller_id, by_email, kind, text)
        values (new.id, me, 'check', k || ':' || coalesce(new.checklist ->> k, 'false'));
      end if;
    end loop;
  end if;
  if (new.name, new.email, new.phone, new.area, new.category, new.sells, new.link)
     is distinct from (old.name, old.email, old.phone, old.area, old.category, old.sells, old.link) then
    insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'edit', 'Details updated');
  end if;
  return new;
end;
$$;
create trigger sellers_after after insert or update on public.sellers
  for each row execute function public.sellers_after();

-- ── Waitlist → pipeline ────────────────────────────────────────────────────
-- Admins can read the waitlist; super admins can delete rows (for example test signups).
create policy "admins see the waitlist" on public.waitlist for select to authenticated using (public.is_admin());
create policy "super admins delete waitlist rows" on public.waitlist for delete to authenticated using (public.is_super_admin());
grant select, delete on public.waitlist to authenticated;

create or replace function public.waitlist_to_sellers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role in ('Sell', 'Both') and not new.flagged then
    insert into public.sellers (waitlist_id, source, name, email)
    values (new.id, 'waitlist', new.name, new.email)
    on conflict (waitlist_id) do nothing;
  end if;
  return new;
end;
$$;
create trigger waitlist_to_sellers after insert on public.waitlist
  for each row execute function public.waitlist_to_sellers();

-- Sellers already on the waitlist.
insert into public.sellers (waitlist_id, source, name, email)
select id, 'waitlist', name, email from public.waitlist
where role in ('Sell', 'Both') and not flagged
order by created_at
on conflict (waitlist_id) do nothing;

-- Internal helpers are not callable from the website.
revoke all on function public.admins_guard(), public.sellers_before(), public.sellers_after(), public.waitlist_to_sellers() from public, anon, authenticated;
revoke all on function public.is_admin(), public.is_super_admin(), public.my_email() from public, anon;
grant execute on function public.is_admin(), public.is_super_admin(), public.my_email() to authenticated;

-- Live updates: everyone on the team sees changes without reloading.
alter publication supabase_realtime add table public.sellers, public.seller_events, public.admins;

-- ── First super admins ─────────────────────────────────────────────────────
-- They can add everyone else from the Team tab.
insert into public.admins (email, name, role) values
  ('chris@swipas.com', 'Chris', 'super_admin'),
  ('swipas.24hr@gmail.com', 'Swipas', 'super_admin');

select (select count(*) from public.admins) as admins, (select count(*) from public.sellers) as sellers_in_pipeline;

-- Meetup change limit (17 Dec 2026 design). Run once in Supabase → SQL Editor, after offers-setup.sql,
-- listing-flow.sql and payscrow.sql. Safe to run again. The last statement prints a check table:
-- every row should say ok = true.
--
-- What changes
--   * Once a meetup is paid for (money held in escrow), each person can move or cancel meetups at most
--     3 times in any 24 hours, across all their deals. The 4th try is refused with 'meet_limit'.
--     Counted: the buyer moving a paid meetup, the seller moving a paid meetup, and the seller calling
--     a paid meetup off (the refund route asks meet_take first).
--   * Sellers can now move a paid meetup themselves (respond_offer action 'reschedule').
--   * Each person can read their own changes (the app shows "1 meetup change left" from them).
--     Rows older than a day are deleted as new ones come in.

-- ── 1. The log ─────────────────────────────────────────────────────────────
create table if not exists public.meet_changes (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  offer_id uuid,
  kind text not null check (kind in ('reschedule', 'cancel')),
  at timestamptz not null default now()
);
create index if not exists meet_changes_user_at on public.meet_changes (user_id, at desc);
alter table public.meet_changes enable row level security;
revoke all on public.meet_changes from anon, authenticated;
grant select on public.meet_changes to authenticated;
drop policy if exists meet_changes_own on public.meet_changes;
create policy meet_changes_own on public.meet_changes for select to authenticated using (user_id = auth.uid());

-- ── 2. Take one change, or refuse ──────────────────────────────────────────
create or replace function public.meet_take(p_user uuid, p_offer uuid, p_kind text) returns integer
language plpgsql security definer set search_path = '' as $$
declare used integer;
begin
  -- One person at a time, so two quick taps can't both squeeze in as the 3rd change.
  perform pg_advisory_xact_lock(hashtextextended('meet:' || p_user::text, 0));
  delete from public.meet_changes where user_id = p_user and at < now() - interval '1 day';
  select count(*) into used from public.meet_changes where user_id = p_user and at > now() - interval '24 hours';
  if used >= 3 then
    raise exception 'meet_limit' using errcode = 'P0001', hint = 'You can move or cancel meetups 3 times in 24 hours.';
  end if;
  insert into public.meet_changes (user_id, offer_id, kind) values (p_user, p_offer, p_kind);
  return 2 - used;   -- changes left after this one
end;
$$;
revoke all on function public.meet_take(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.meet_take(uuid, uuid, text) to service_role;

-- ── 3. respond_offer: count moves of a paid meetup, and let the seller move it ─
create or replace function public.respond_offer(p_id uuid, p_action text, p_amount integer default null,
                                                p_spot text default null, p_when text default null)
returns public.offers
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  o public.offers;
  l public.listings;
  deal integer;
  msg text;
  paid boolean;
begin
  select * into o from public.offers where id = p_id for update;
  if o.id is null or me is null or (me <> o.buyer_id and me <> o.seller_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into l from public.listings where id = o.listing_id;
  deal := coalesce(o.counter, o.amount);
  paid := exists (select 1 from public.payments p where p.offer_id = o.id and p.status in ('held', 'disputed'));

  if me = o.seller_id then
    if p_action = 'accept' and o.status = 'pending' then
      if exists (select 1 from public.offers x where x.listing_id = o.listing_id and x.id <> o.id and x.status = 'accepted') then
        raise exception 'other_offer_accepted' using errcode = 'P0001';
      end if;
      update public.offers set status = 'accepted', counter = null, updated_at = now() where id = o.id returning * into o;
      msg := 'Deal. I accept ' || public.naira(o.amount) || '. Pick a meetup spot and time that works for you.';
    elsif p_action = 'decline' and o.status in ('pending', 'countered') then
      update public.offers set status = 'declined', updated_at = now() where id = o.id returning * into o;
      msg := 'Sorry, I can''t accept this offer.';
    elsif p_action = 'counter' and o.status = 'pending' then
      if p_amount is null or p_amount <= o.amount or p_amount > l.price then raise exception 'bad_amount' using errcode = 'P0001'; end if;
      update public.offers set status = 'countered', counter = p_amount, updated_at = now() where id = o.id returning * into o;
      msg := 'Can you do ' || public.naira(p_amount) || '?';
    elsif p_action = 'confirm' and o.status = 'accepted' and o.meet_spot is not null then
      update public.offers set meet_confirmed = true, updated_at = now() where id = o.id returning * into o;
      msg := 'Confirmed. See you at ' || o.meet_spot || ', ' || lower(o.meet_when) || '.';
    elsif p_action = 'reschedule' and o.status = 'accepted' and o.meet_spot is not null and paid then
      if coalesce(btrim(p_spot), '') = '' or coalesce(btrim(p_when), '') = '' then raise exception 'bad_meetup' using errcode = 'P0001'; end if;
      perform public.meet_take(me, o.id, 'reschedule');
      update public.offers set meet_spot = left(btrim(p_spot), 120), meet_when = left(btrim(p_when), 60), meet_confirmed = false, updated_at = now()
       where id = o.id returning * into o;
      msg := 'I''ve moved our meetup to ' || o.meet_spot || ', ' || lower(o.meet_when) || '. Your payment stays in escrow.';
    elsif p_action = 'sold' and o.status = 'accepted' then
      update public.offers set status = 'completed', updated_at = now() where id = o.id returning * into o;
      update public.listings set status = 'sold' where id = o.listing_id;
      update public.offers set status = 'declined', closed_by_sale = true, updated_at = now()
       where listing_id = o.listing_id and id <> o.id and status in ('pending', 'countered');
      msg := 'Marked as sold for ' || public.naira(deal) || '. Thanks!';
    else
      raise exception 'not_allowed' using errcode = '42501';
    end if;
  else
    if p_action = 'accept_counter' and o.status = 'countered' then
      if exists (select 1 from public.offers x where x.listing_id = o.listing_id and x.id <> o.id and x.status = 'accepted') then
        raise exception 'other_offer_accepted' using errcode = 'P0001';
      end if;
      update public.offers set status = 'accepted', updated_at = now() where id = o.id returning * into o;
      msg := 'Deal at ' || public.naira(o.counter) || '.';
    elsif p_action = 'cancel' and o.status in ('pending', 'countered', 'accepted') then
      update public.offers set status = 'cancelled', meet_spot = null, meet_when = null, meet_confirmed = false, updated_at = now()
       where id = o.id returning * into o;
      msg := 'I''ve cancelled my offer.';
    elsif p_action = 'book' and o.status = 'accepted' then
      if coalesce(btrim(p_spot), '') = '' or coalesce(btrim(p_when), '') = '' then raise exception 'bad_meetup' using errcode = 'P0001'; end if;
      -- Moving a meetup that's already paid for counts towards the limit; picking the first one doesn't.
      if paid and o.meet_spot is not null then perform public.meet_take(me, o.id, 'reschedule'); end if;
      update public.offers set meet_spot = left(btrim(p_spot), 120), meet_when = left(btrim(p_when), 60), meet_confirmed = false, updated_at = now()
       where id = o.id returning * into o;
      msg := 'Let''s meet at ' || o.meet_spot || ', ' || lower(o.meet_when) || '.';
    else
      raise exception 'not_allowed' using errcode = '42501';
    end if;
  end if;

  insert into public.messages (offer_id, sender_id, body) values (o.id, me, msg);
  return o;
end;
$$;
revoke all on function public.respond_offer(uuid, text, integer, text, text) from public, anon;
grant execute on function public.respond_offer(uuid, text, integer, text, text) to authenticated;

-- ── 4. Self-test: 3 changes go through, the 4th is refused (test rows are removed) ─
create temporary table if not exists meet_selftest (ok boolean);
truncate meet_selftest;
do $$
declare u uuid := gen_random_uuid(); refused boolean := false;
begin
  perform public.meet_take(u, null, 'reschedule');
  perform public.meet_take(u, null, 'reschedule');
  perform public.meet_take(u, null, 'cancel');
  begin perform public.meet_take(u, null, 'reschedule'); exception when others then refused := sqlerrm = 'meet_limit'; end;
  insert into meet_selftest values (refused and (select count(*) from public.meet_changes where user_id = u) = 3);
  delete from public.meet_changes where user_id = u;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'meetup change log exists, each person reads only their own' as "check",
       (select relrowsecurity from pg_class where oid = 'public.meet_changes'::regclass)
   and has_table_privilege('authenticated', 'public.meet_changes', 'select')
   and not has_table_privilege('authenticated', 'public.meet_changes', 'insert')
   and not has_table_privilege('anon', 'public.meet_changes', 'select') as ok
union all
select 'only the server can take a meetup change',
       not has_function_privilege('authenticated', 'public.meet_take(uuid, uuid, text)', 'execute')
   and has_function_privilege('service_role', 'public.meet_take(uuid, uuid, text)', 'execute')
union all
select '3 changes in 24 hours go through, the 4th is refused', (select ok from meet_selftest)
union all
select 'sellers can move a paid meetup (respond_offer reschedule)',
       pg_get_functiondef('public.respond_offer(uuid, text, integer, text, text)'::regprocedure) like '%''reschedule''%meet_take%'
union all
select 'app users can still call respond_offer',
       has_function_privilege('authenticated', 'public.respond_offer(uuid, text, integer, text, text)', 'execute');

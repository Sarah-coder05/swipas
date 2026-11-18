-- Swipas app: real offers and chat between buyer and seller. Run once in Supabase → SQL Editor,
-- after app-setup.sql.
--
-- Security model
--   * Only the buyer and the seller of an offer can see it and its messages.
--   * Offers change only through make_offer() and respond_offer(), which check who is asking and
--     what is allowed (only the seller can accept, only the buyer can cancel, and so on).
--   * Both sides get live updates (Supabase Realtime respects these rules).

-- ── Offers ─────────────────────────────────────────────────────────────────
create table public.offers (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references public.listings (id) on delete cascade,
  buyer_id       uuid not null references public.profiles (id) on delete cascade,
  seller_id      uuid not null references public.profiles (id) on delete cascade,
  amount         integer not null check (amount between 100 and 100000000),
  counter        integer check (counter is null or counter between 100 and 100000000),
  status         text not null default 'pending'
                 check (status in ('pending', 'countered', 'accepted', 'declined', 'cancelled', 'completed')),
  meet_spot      text check (meet_spot is null or char_length(meet_spot) <= 120),
  meet_when      text check (meet_when is null or char_length(meet_when) <= 60),
  meet_confirmed boolean not null default false,
  closed_by_sale boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);
create index offers_buyer_idx on public.offers (buyer_id, updated_at desc);
create index offers_seller_idx on public.offers (seller_id, updated_at desc);
alter table public.offers enable row level security;
create policy "buyer and seller see the offer" on public.offers for select to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid());
revoke all on public.offers from anon, authenticated;
grant select on public.offers to authenticated;

-- A buyer can still see a listing they made an offer on after it ends.
create policy "buyers see listings they made offers on" on public.listings for select to authenticated
  using (exists (select 1 from public.offers o where o.listing_id = listings.id and o.buyer_id = auth.uid()));
-- …and the seller's name on it (profiles are already visible to signed-in people).

-- ── Messages ───────────────────────────────────────────────────────────────
create table public.messages (
  id         bigint generated always as identity primary key,
  offer_id   uuid not null references public.offers (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_offer_idx on public.messages (offer_id, created_at);
alter table public.messages enable row level security;
create policy "buyer and seller see messages" on public.messages for select to authenticated
  using (exists (select 1 from public.offers o where o.id = offer_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())));
create policy "buyer and seller send messages" on public.messages for insert to authenticated
  with check (sender_id = auth.uid()
    and exists (select 1 from public.offers o where o.id = offer_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())));
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant insert (offer_id, sender_id, body) on public.messages to authenticated;

-- New messages bump the offer so both inboxes sort by latest activity.
create or replace function public.messages_touch_offer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.offers set updated_at = now() where id = new.offer_id;
  return new;
end;
$$;
create trigger messages_touch_offer after insert on public.messages for each row execute function public.messages_touch_offer();

create or replace function public.naira(p integer) returns text
language sql immutable set search_path = '' as $$ select '₦' || to_char(p, 'FM999,999,999,990') $$;

-- ── Making an offer ────────────────────────────────────────────────────────
-- One conversation per buyer per listing. Offering again (after a decline, a cancel or a counter)
-- updates the same conversation.
create or replace function public.make_offer(p_listing uuid, p_amount integer, p_note text default '')
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  l public.listings;
  o public.offers;
  note text := btrim(coalesce(p_note, ''));
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = me) then raise exception 'no_profile' using errcode = '42501'; end if;
  select * into l from public.listings where id = p_listing;
  if l.id is null or l.status <> 'live' or l.expires_at <= now() then raise exception 'listing_not_live' using errcode = 'P0001'; end if;
  if l.seller_id = me then raise exception 'own_listing' using errcode = 'P0001'; end if;
  if p_amount is null or p_amount < 100 or p_amount > l.price then raise exception 'bad_amount' using errcode = 'P0001'; end if;
  if char_length(note) > 1000 then note := left(note, 1000); end if;

  select * into o from public.offers where listing_id = p_listing and buyer_id = me for update;
  if o.id is null then
    insert into public.offers (listing_id, buyer_id, seller_id, amount)
    values (p_listing, me, l.seller_id, p_amount) returning * into o;
  elsif o.status in ('accepted', 'completed') then
    raise exception 'already_agreed' using errcode = 'P0001';
  else
    update public.offers
       set amount = p_amount, counter = null, status = 'pending', meet_spot = null, meet_when = null,
           meet_confirmed = false, closed_by_sale = false, updated_at = now()
     where id = o.id returning * into o;
  end if;

  insert into public.messages (offer_id, sender_id, body)
  values (o.id, me, case when note = '' then 'I''d like to offer ' || public.naira(p_amount) || '.' else note end);
  return o.id;
end;
$$;
revoke all on function public.make_offer(uuid, integer, text) from public, anon;
grant execute on function public.make_offer(uuid, integer, text) to authenticated;

-- ── Responding ─────────────────────────────────────────────────────────────
-- Seller: accept, decline, counter (p_amount), confirm (the meetup), sold.
-- Buyer:  accept_counter, cancel, book (p_spot, p_when).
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
begin
  select * into o from public.offers where id = p_id for update;
  if o.id is null or me is null or (me <> o.buyer_id and me <> o.seller_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into l from public.listings where id = o.listing_id;
  deal := coalesce(o.counter, o.amount);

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

-- ── Live updates ───────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.offers, public.messages;

select 'ok' as offers_setup;

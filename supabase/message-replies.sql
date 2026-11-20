-- Swipe-to-reply in chats (design, 20 Nov 2026). Run after offers-setup.sql.
-- A message can quote an earlier message from the same offer. Additive and safe to re-run:
-- older app versions keep working, they just don't send reply_to.

alter table public.messages
  add column if not exists reply_to bigint references public.messages (id) on delete set null;

-- Is message `msg` part of offer `offer`? A policy on messages can't query messages itself
-- (Postgres stops with "infinite recursion detected in policy"), so the check runs in this
-- function, which reads the table without re-applying the policies. Returns only true/false.
create or replace function public.message_in_offer(msg bigint, offer uuid) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.messages m where m.id = msg and m.offer_id = offer) $$;
revoke all on function public.message_in_offer(bigint, uuid) from public, anon;
grant execute on function public.message_in_offer(bigint, uuid) to authenticated;

-- Same rule as before, plus: a reply must point at a message in the same conversation.
drop policy if exists "buyer and seller send messages" on public.messages;
create policy "buyer and seller send messages" on public.messages for insert to authenticated
  with check (sender_id = auth.uid()
    and exists (select 1 from public.offers o where o.id = offer_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid()))
    and (reply_to is null or public.message_in_offer(reply_to, offer_id)));

grant insert (reply_to) on public.messages to authenticated;

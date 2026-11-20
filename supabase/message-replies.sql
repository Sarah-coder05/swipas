-- Swipe-to-reply in chats (design, 20 Nov 2026). Run after offers-setup.sql.
-- A message can quote an earlier message from the same offer. Additive and safe to re-run:
-- older app versions keep working, they just don't send reply_to.

alter table public.messages
  add column if not exists reply_to bigint references public.messages (id) on delete set null;

-- Same rule as before, plus: a reply must point at a message in the same conversation.
drop policy if exists "buyer and seller send messages" on public.messages;
create policy "buyer and seller send messages" on public.messages for insert to authenticated
  with check (sender_id = auth.uid()
    and exists (select 1 from public.offers o where o.id = offer_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid()))
    and (reply_to is null or exists (select 1 from public.messages r where r.id = messages.reply_to and r.offer_id = messages.offer_id)));

grant insert (reply_to) on public.messages to authenticated;

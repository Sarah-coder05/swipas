-- Deleting an account (29 Nov 2026). Google Play requires apps with sign-up to let people delete
-- their account. Run after payments-setup.sql and listing-flow.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
--
-- What happens (the app calls /api/account/delete, which uses these):
--   * Deleted: the sign-in, profile, listings and their photos, offers and chats (for both sides),
--     saves, swipes, wallet history and bank details.
--   * Kept without the person's name: payment records (amount, reference, dates), which the law
--     says a business must keep. They lose their link to the person, the offer and the listing.
--   * Not allowed yet while money is still in play: money held in escrow or disputed, a payout
--     still owed to them, or credit left in their wallet. The app says what to sort out first.

-- ── 1. Payment records outlive the account ────────────────────────────────
-- They used to block deleting anyone who had ever paid or been paid. Same link names as before,
-- because the admin Payments page looks the buyer and seller up by them.
alter table public.payments alter column buyer_id drop not null;
alter table public.payments alter column seller_id drop not null;
alter table public.payments alter column offer_id drop not null;
alter table public.payments drop constraint if exists payments_buyer_id_fkey;
alter table public.payments drop constraint if exists payments_seller_id_fkey;
alter table public.payments drop constraint if exists payments_offer_id_fkey;
alter table public.payments add constraint payments_buyer_id_fkey foreign key (buyer_id) references public.profiles (id) on delete set null;
alter table public.payments add constraint payments_seller_id_fkey foreign key (seller_id) references public.profiles (id) on delete set null;
alter table public.payments add constraint payments_offer_id_fkey foreign key (offer_id) references public.offers (id) on delete set null;

-- ── 2. Can this account be deleted right now? ─────────────────────────────
-- Returns null when it can, otherwise why not: deal_open, payout_owed or wallet_balance.
create or replace function public.account_delete_check(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.payments
                  where (buyer_id = p_user or seller_id = p_user) and status in ('held', 'disputed')) then 'deal_open'
    when exists (select 1 from public.payments
                  where seller_id = p_user and status = 'released' and coalesce(seller_amount, 0) > 0
                    and payout_status in ('waiting_account', 'processing', 'failed')) then 'payout_owed'
    when coalesce((select balance from public.wallets where user_id = p_user), 0) > 0 then 'wallet_balance'
  end
$$;

-- ── 3. Get ready to delete ─────────────────────────────────────────────────
-- Checks again (inside the same transaction as the locks) and closes unfinished checkouts.
-- The server then removes the photos and deletes the sign-in, and everything else goes with it.
create or replace function public.account_delete_prepare(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare why text;
begin
  perform 1 from public.profiles where id = p_user for update;
  why := public.account_delete_check(p_user);
  if why is not null then raise exception '%', why using errcode = 'P0001'; end if;
  update public.payments set status = 'expired', updated_at = now()
   where (buyer_id = p_user or seller_id = p_user) and status = 'pending';
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public.account_delete_check(uuid)', 'public.account_delete_prepare(uuid)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'payments keep their records when a buyer is deleted' as check,
       (select confdeltype = 'n' from pg_constraint where conname = 'payments_buyer_id_fkey') as ok
union all select 'payments keep their records when a seller is deleted', (select confdeltype = 'n' from pg_constraint where conname = 'payments_seller_id_fkey')
union all select 'payments keep their records when an offer goes', (select confdeltype = 'n' from pg_constraint where conname = 'payments_offer_id_fkey')
union all select 'profiles go with the sign-in', (select confdeltype = 'c' from pg_constraint where conname = 'profiles_id_fkey')
union all select 'a brand-new account can be deleted', public.account_delete_check(gen_random_uuid()) is null
union all select 'app users cannot call the delete functions', not has_function_privilege('authenticated', 'public.account_delete_prepare(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.account_delete_check(uuid)', 'execute')
union all select 'server can call them', has_function_privilege('service_role', 'public.account_delete_prepare(uuid)', 'execute')
  and has_function_privilege('service_role', 'public.account_delete_check(uuid)', 'execute');

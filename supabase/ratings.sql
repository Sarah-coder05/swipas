-- Swipas ratings (7 Dec 2026): after a completed deal, the buyer and the seller each rate the
-- other once, 1 to 5 stars. A person's average and number of sales show on their profile and
-- on their listings.
-- Run once in Supabase → SQL Editor, after offers-setup.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.

create table if not exists public.ratings (
  id         bigint generated always as identity primary key,
  offer_id   uuid not null references public.offers (id) on delete cascade,
  rater_id   uuid references public.profiles (id) on delete set null,     -- kept if the rater deletes their account
  ratee_id   uuid not null references public.profiles (id) on delete cascade,
  stars      smallint not null check (stars between 1 and 5),
  comment    text check (comment is null or char_length(comment) <= 300),
  created_at timestamptz not null default now(),
  unique (offer_id, rater_id)
);
create index if not exists ratings_ratee_idx on public.ratings (ratee_id);

alter table public.ratings enable row level security;
drop policy if exists "signed-in people see ratings" on public.ratings;
drop policy if exists "rate the other side of a completed deal" on public.ratings;
create policy "signed-in people see ratings" on public.ratings for select to authenticated using (true);
-- Only someone in the deal, only once it's completed, and only the other person.
create policy "rate the other side of a completed deal" on public.ratings for insert to authenticated
  with check (
    rater_id = auth.uid()
    and exists (
      select 1 from public.offers o
       where o.id = offer_id and o.status = 'completed'
         and ((o.buyer_id = auth.uid() and o.seller_id = ratee_id) or (o.seller_id = auth.uid() and o.buyer_id = ratee_id))
    )
  );
revoke all on public.ratings from anon, authenticated;
grant select, insert on public.ratings to authenticated;
-- Ratings can't be changed or deleted from the app (no update/delete grant or policy).

-- Average rating, number of ratings and number of sales for a set of people.
create or replace function public.profile_stats(p_ids uuid[])
returns table (id uuid, rating numeric, ratings integer, sales integer)
language sql stable security definer set search_path = '' as $$
  select u.id,
         (select round(avg(r.stars)::numeric, 1) from public.ratings r where r.ratee_id = u.id),
         (select count(*)::integer from public.ratings r where r.ratee_id = u.id),
         (select count(*)::integer from public.offers o where o.seller_id = u.id and o.status = 'completed')
    from unnest(p_ids[1:500]) as u(id)
$$;
revoke all on function public.profile_stats(uuid[]) from public, anon;
grant execute on function public.profile_stats(uuid[]) to authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'ratings table exists' as "check", to_regclass('public.ratings') is not null as ok
union all
select 'ratings are protected by row security', (select relrowsecurity from pg_class where oid = 'public.ratings'::regclass)
union all
select 'app can add ratings but not change them',
       has_table_privilege('authenticated', 'public.ratings', 'insert')
   and not has_table_privilege('authenticated', 'public.ratings', 'update')
   and not has_table_privilege('authenticated', 'public.ratings', 'delete')
union all
select 'one rating per person per deal',
       exists (select 1 from pg_constraint where conrelid = 'public.ratings'::regclass and contype = 'u')
union all
select 'profile stats work', (select count(*) from public.profile_stats(array[gen_random_uuid()])) = 1;

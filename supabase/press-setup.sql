-- Press stories (www.swipas.com/press), written and published from www.swipas.com/admin.
-- Run once in Supabase → SQL Editor, after admin-setup.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
--
-- Who can do what
--   * Anyone (no sign-in needed) can read stories that are published.
--   * People on the admin team can read, write, publish and delete any story, and upload covers.

-- ── Stories ────────────────────────────────────────────────────────────────
create table if not exists public.press_posts (
  id           bigint generated always as identity primary key,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title        text not null check (char_length(btrim(title)) between 1 and 140),
  tag          text not null default 'Product' check (tag in ('Launch', 'Product', 'Story', 'Company', 'Safety')),
  dek          text not null default '' check (char_length(dek) <= 300),
  body         text not null default '' check (char_length(body) <= 20000),
  quote        text not null default '' check (char_length(quote) <= 400),
  quote_by     text not null default '' check (char_length(quote_by) <= 100),
  cover_url    text check (cover_url is null or (cover_url ~ '^https://' and char_length(cover_url) <= 500)),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  created_by   text,
  updated_at   timestamptz not null default now(),
  updated_by   text
);
alter table public.press_posts enable row level security;

drop policy if exists "anyone reads published stories" on public.press_posts;
drop policy if exists "admins read all stories" on public.press_posts;
drop policy if exists "admins add stories" on public.press_posts;
drop policy if exists "admins edit stories" on public.press_posts;
drop policy if exists "admins delete stories" on public.press_posts;
create policy "anyone reads published stories" on public.press_posts for select to anon, authenticated using (status = 'published');
create policy "admins read all stories" on public.press_posts for select to authenticated using (public.is_admin());
create policy "admins add stories" on public.press_posts for insert to authenticated with check (public.is_admin());
create policy "admins edit stories" on public.press_posts for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete stories" on public.press_posts for delete to authenticated using (public.is_admin());

revoke all on public.press_posts from anon, authenticated;
grant select on public.press_posts to anon, authenticated;
grant insert (slug, title, tag, dek, body, quote, quote_by, cover_url, status, published_at) on public.press_posts to authenticated;
grant update (slug, title, tag, dek, body, quote, quote_by, cover_url, status, published_at) on public.press_posts to authenticated;
grant delete on public.press_posts to authenticated;

-- Stamps who changed what, and sets the publish date the first time a story goes live.
create or replace function public.press_posts_before() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.title := btrim(new.title);
  new.updated_at := now();
  new.updated_by := nullif(public.my_email(), '');
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := new.updated_by;
  end if;
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end;
$$;
drop trigger if exists press_posts_before on public.press_posts;
create trigger press_posts_before before insert or update on public.press_posts
  for each row execute function public.press_posts_before();

-- ── Cover images (Storage bucket "press", public to read) ───────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('press', 'press', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins upload press covers" on storage.objects;
drop policy if exists "admins replace press covers" on storage.objects;
drop policy if exists "admins delete press covers" on storage.objects;
create policy "admins upload press covers" on storage.objects for insert to authenticated with check (bucket_id = 'press' and public.is_admin());
create policy "admins replace press covers" on storage.objects for update to authenticated using (bucket_id = 'press' and public.is_admin()) with check (bucket_id = 'press' and public.is_admin());
create policy "admins delete press covers" on storage.objects for delete to authenticated using (bucket_id = 'press' and public.is_admin());

-- ── The six stories that were on the site before, so nothing disappears ─────
insert into public.press_posts (slug, title, tag, dek, body, quote, quote_by, status, published_at) values
('waitlist', 'Swipas opens its waitlist in Abuja', 'Launch',
 'Buyers and sellers in Abuja can now reserve their spot on Swipas ahead of launch.',
 $b$Swipas is a local marketplace for secondhand items where every listing ends in 24 hours. Starting today, people in Abuja can join the waitlist on swipas.com and be among the first to buy and sell when the app goes live.

Waitlist members get early access in the order they sign up. Anyone who invites a friend moves up the list.

The first areas to go live will be Wuse 2, Maitama, Garki, Asokoro, Jabi, Gwarinpa, Utako and Wuye.$b$,
 'We wanted selling something to feel as quick as posting a photo. Twenty-four hours keeps every listing fresh.', 'Founder, Swipas',
 'published', '2026-11-10 09:00+01'),
('escrow', 'Introducing escrow for in-person meetups', 'Product',
 'Payments now wait safely until the buyer has seen the item in person.',
 $b$When a buyer pays on Swipas, the money is held by our licensed payment partner. It is only released to the seller once the buyer has inspected the item at the meetup and tapped Release.

If something isn’t as described, the buyer can open a dispute instead. Our team reviews the chat, photos and meetup details before deciding what happens to the funds.

If neither side acts within 24 hours of the meetup, payment is released to the seller automatically.$b$,
 'Cash at a meetup is stressful for both sides. Escrow means nobody has to carry money or take a risk.', 'Head of Payments, Swipas',
 'published', '2026-10-22 09:00+01'),
('24h', 'Why every Swipas listing ends in 24 hours', 'Story',
 'A short timer keeps the feed fresh and helps people decide faster.',
 $b$Most secondhand listings sit online for weeks after the item has gone. On Swipas, every listing closes 24 hours after it goes live.

Buyers know that everything they see is still available. Sellers get a clear moment to lower the price or relist once.$b$,
 'The timer is the product. It’s what makes the feed worth opening every day.', 'Head of Product, Swipas',
 'published', '2026-10-08 09:00+01'),
('spots', 'Suggested meeting spots arrive in Wuse and Garki', 'Product',
 'Swipas now suggests busy, public places to meet near both people.',
 $b$When an offer is accepted, Swipas suggests a few meeting spots between the buyer and seller, such as malls, supermarkets and filling stations with good lighting and foot traffic.

Both people can see the spot, the time and each other’s rating before they leave home.$b$,
 'A good meeting spot does more for safety than any setting in the app.', 'Trust & Safety Lead, Swipas',
 'published', '2026-09-24 09:00+01'),
('team', 'Meet the team building Swipas', 'Company',
 'A small team in Abuja building a faster way to buy and sell secondhand locally.',
 $b$Swipas started with a simple question: why does selling a used TV take three weeks and twenty phone calls?

The team brings together people from payments, logistics and consumer apps, and is hiring across engineering and operations.$b$,
 'We test every feature at real meetups before it ships.', 'Founder, Swipas',
 'published', '2026-09-09 09:00+01'),
('safety', 'Our approach to safety and prohibited items', 'Safety',
 'How we decide what can and can’t be sold on Swipas.',
 $b$Our Prohibited items list covers weapons, drugs, counterfeits, stolen goods and other items that put people at risk or break Nigerian law.

Listings are checked automatically when they’re posted and reviewed by our team when reported. Repeat or serious breaks lead to suspension.$b$,
 'Clear rules make it easier for honest sellers and harder for everyone else.', 'Trust & Safety Lead, Swipas',
 'published', '2026-08-28 09:00+01')
on conflict (slug) do nothing;

-- ── Check ──────────────────────────────────────────────────────────────────
select 'table exists' as check, to_regclass('public.press_posts') is not null as ok
union all select 'row level security on', relrowsecurity from pg_class where oid = 'public.press_posts'::regclass
union all select '5 table policies', (select count(*) = 5 from pg_policies where schemaname = 'public' and tablename = 'press_posts')
union all select 'cover bucket is public', coalesce((select public from storage.buckets where id = 'press'), false)
union all select '3 cover upload policies', (select count(*) = 3 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like '%press covers')
union all select 'visitors can read, not write', has_table_privilege('anon', 'public.press_posts', 'select') and not has_table_privilege('anon', 'public.press_posts', 'insert')
union all select 'published stories: ' || (select count(*) from public.press_posts where status = 'published'), true;

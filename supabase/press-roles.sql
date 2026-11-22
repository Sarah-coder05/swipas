-- Roles for the admin (22 Nov 2026). Run once in Supabase → SQL Editor, after press-setup.sql.
-- Safe to run again. The last statement prints a check table: every row should say ok = true.
--
--   super_admin  everything: sellers, waitlist, team, and press (approve and publish)
--   admin        sellers and waitlist. No press.
--   editor       "Press editor": press only. Writes drafts and submits them for review;
--                cannot publish, change or delete a live story, and cannot see anything else.
--   admin + press  an admin with the "Also writes press stories" box ticked (admins.press):
--                sellers and waitlist as usual, plus Press with the same limits as a press editor.

-- ── New role ───────────────────────────────────────────────────────────────
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.admins'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%role%' loop
    execute format('alter table public.admins drop constraint %I', c);
  end loop;
end $$;
alter table public.admins add constraint admins_role_check check (role in ('admin', 'super_admin', 'editor'));
alter table public.admins add column if not exists press boolean not null default false;
grant update (name, role, press) on public.admins to authenticated;

-- Sellers, waitlist, history, app profiles and listings all check is_admin(): press editors are not admins.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public.my_email() and role in ('admin', 'super_admin'));
$$;

-- Who can open the Press tab.
create or replace function public.can_write_press() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public.my_email() and (role in ('super_admin', 'editor') or (role = 'admin' and press)));
$$;
revoke all on function public.can_write_press() from public, anon;
grant execute on function public.can_write_press() to authenticated;

-- Everyone on the team can see their own row (a press editor sees only that one).
drop policy if exists "everyone sees themselves" on public.admins;
create policy "everyone sees themselves" on public.admins for select to authenticated using (email = public.my_email());

-- ── Press: draft → review → published ──────────────────────────────────────
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.press_posts'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%status%' loop
    execute format('alter table public.press_posts drop constraint %I', c);
  end loop;
end $$;
alter table public.press_posts add constraint press_posts_status_check check (status in ('draft', 'review', 'published'));

drop policy if exists "admins read all stories" on public.press_posts;
drop policy if exists "admins add stories" on public.press_posts;
drop policy if exists "admins edit stories" on public.press_posts;
drop policy if exists "admins delete stories" on public.press_posts;
drop policy if exists "press team reads all stories" on public.press_posts;
drop policy if exists "press team adds stories" on public.press_posts;
drop policy if exists "press team edits stories" on public.press_posts;
drop policy if exists "press team deletes stories" on public.press_posts;
create policy "press team reads all stories" on public.press_posts for select to authenticated using (public.can_write_press());
-- Only a super admin can publish, or touch a story that is live.
create policy "press team adds stories" on public.press_posts for insert to authenticated
  with check (public.is_super_admin() or (public.can_write_press() and status <> 'published'));
create policy "press team edits stories" on public.press_posts for update to authenticated
  using (public.is_super_admin() or (public.can_write_press() and status <> 'published'))
  with check (public.is_super_admin() or (public.can_write_press() and status <> 'published'));
create policy "press team deletes stories" on public.press_posts for delete to authenticated
  using (public.is_super_admin() or (public.can_write_press() and status <> 'published'));

-- Cover and story images.
drop policy if exists "admins upload press covers" on storage.objects;
drop policy if exists "admins replace press covers" on storage.objects;
drop policy if exists "admins delete press covers" on storage.objects;
create policy "admins upload press covers" on storage.objects for insert to authenticated with check (bucket_id = 'press' and public.can_write_press());
create policy "admins replace press covers" on storage.objects for update to authenticated using (bucket_id = 'press' and public.can_write_press()) with check (bucket_id = 'press' and public.can_write_press());
create policy "admins delete press covers" on storage.objects for delete to authenticated using (bucket_id = 'press' and public.is_super_admin());

-- ── Check: act as a test press editor and a test admin, then undo everything ─
create temp table if not exists role_check (n int, "check" text, ok boolean);
truncate role_check;
do $$
declare
  r text := '';
  ed constant text := 'zz-test-editor@example.com';
  ad constant text := 'zz-test-admin@example.com';
  ap constant text := 'zz-test-adminpress@example.com';
  n int; failed boolean;
begin
  begin
    insert into public.admins (email, name, role) values (ed, 'Test editor', 'editor'), (ad, 'Test admin', 'admin');
    insert into public.admins (email, name, role, press) values (ap, 'Test admin with press', 'admin', true);

    -- As the press editor
    perform set_config('request.jwt.claims', json_build_object('email', ed, 'role', 'authenticated')::text, true);
    set local role authenticated;
    r := r || '1|editor is not an admin|' || (not public.is_admin())::text || ';';
    r := r || '2|editor can use Press|' || public.can_write_press()::text || ';';
    select count(*) into n from public.sellers;    r := r || '3|editor sees no sellers|' || (n = 0)::text || ';';
    select count(*) into n from public.waitlist;   r := r || '4|editor sees no waitlist|' || (n = 0)::text || ';';
    select count(*) into n from public.admins;     r := r || '5|editor sees only themselves on the team|' || (n = 1)::text || ';';
    insert into public.press_posts (slug, title, body, status) values ('zz-test-draft', 'Test', 'x', 'draft');
    update public.press_posts set status = 'review' where slug = 'zz-test-draft';
    get diagnostics n = row_count;                 r := r || '6|editor can write and submit for review|' || (n = 1)::text || ';';
    failed := false;
    begin update public.press_posts set status = 'published' where slug = 'zz-test-draft'; exception when others then failed := true; end;
    r := r || '7|editor cannot publish|' || failed::text || ';';
    update public.press_posts set title = title || '!' where status = 'published';
    get diagnostics n = row_count;                 r := r || '8|editor cannot change live stories|' || (n = 0)::text || ';';
    delete from public.press_posts where status = 'published';
    get diagnostics n = row_count;                 r := r || '9|editor cannot delete live stories|' || (n = 0)::text || ';';

    -- As a regular admin
    reset role;
    perform set_config('request.jwt.claims', json_build_object('email', ad, 'role', 'authenticated')::text, true);
    set local role authenticated;
    r := r || '10|admin is still an admin|' || public.is_admin()::text || ';';
    r := r || '11|admin cannot use Press|' || (not public.can_write_press())::text || ';';
    select count(*) into n from public.press_posts where status <> 'published'; r := r || '12|admin cannot see drafts|' || (n = 0)::text || ';';
    failed := false;
    begin insert into public.press_posts (slug, title, status) values ('zz-test-admin', 'Test', 'draft'); exception when others then failed := true; end;
    r := r || '13|admin cannot add stories|' || failed::text || ';';

    -- As an admin who also writes press stories
    reset role;
    perform set_config('request.jwt.claims', json_build_object('email', ap, 'role', 'authenticated')::text, true);
    set local role authenticated;
    r := r || '14|admin with press is still an admin|' || public.is_admin()::text || ';';
    r := r || '15|admin with press can use Press|' || public.can_write_press()::text || ';';
    insert into public.press_posts (slug, title, body, status) values ('zz-test-ap', 'Test', 'x', 'review');
    get diagnostics n = row_count;                 r := r || '16|admin with press can send for review|' || (n = 1)::text || ';';
    failed := false;
    begin update public.press_posts set status = 'published' where slug = 'zz-test-ap'; exception when others then failed := true; end;
    r := r || '17|admin with press cannot publish|' || failed::text || ';';

    raise exception 'undo_test';
  exception when others then
    if sqlerrm <> 'undo_test' then r := r || '99|test ran to the end (error: ' || replace(sqlerrm, ';', ',') || ')|false;'; end if;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  insert into role_check select split_part(x, '|', 1)::int, split_part(x, '|', 2), split_part(x, '|', 3)::boolean
    from unnest(string_to_array(rtrim(r, ';'), ';')) x;
end $$;

select n, "check", ok from role_check
union all select 100, 'test rows removed', not exists (select 1 from public.admins where email like 'zz-test-%@example.com') and not exists (select 1 from public.press_posts where slug like 'zz-test-%')
union all select 101, 'your super admins: ' || coalesce((select string_agg(name, ', ') from public.admins where role = 'super_admin'), 'none!'), exists (select 1 from public.admins where role = 'super_admin')
order by 1;

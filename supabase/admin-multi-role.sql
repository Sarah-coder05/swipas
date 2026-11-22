-- Lets one person be both an Admin and a Press editor (22 Nov 2026). Run after press-roles.sql.
-- Safe to run again. The last statement prints a check table: every row should say ok = true.
--
-- admins.role stays the main role (admin, super_admin or editor). admins.press = true on an
-- admin adds the Press editor role on top: Press with the same limits as a press editor
-- (drafts and send for review; only super admins publish). Turning it off removes it again.

alter table public.admins add column if not exists press boolean not null default false;
grant update (name, role, press) on public.admins to authenticated;

create or replace function public.can_write_press() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public.my_email() and (role in ('super_admin', 'editor') or (role = 'admin' and press)));
$$;

-- ── Check: act as a test Admin, then as the same person with Press added, then undo ──
create temp table if not exists role_check2 (n int, "check" text, ok boolean);
truncate role_check2;
do $$
declare
  r text := '';
  ap constant text := 'zz-test-adminpress@example.com';
  n int; failed boolean;
begin
  begin
    insert into public.admins (email, name, role) values (ap, 'Test person', 'admin');
    perform set_config('request.jwt.claims', json_build_object('email', ap, 'role', 'authenticated')::text, true);
    set local role authenticated;
    r := r || '1|Admin only: no Press|' || (not public.can_write_press())::text || ';';
    reset role;
    update public.admins set press = true where email = ap;
    set local role authenticated;
    r := r || '2|Admin + Press editor: still an admin|' || public.is_admin()::text || ';';
    r := r || '3|Admin + Press editor: can use Press|' || public.can_write_press()::text || ';';
    insert into public.press_posts (slug, title, body, status) values ('zz-test-ap', 'Test', 'x', 'review');
    get diagnostics n = row_count;  r := r || '4|Admin + Press editor: can send for review|' || (n = 1)::text || ';';
    failed := false;
    begin update public.press_posts set status = 'published' where slug = 'zz-test-ap'; exception when others then failed := true; end;
    r := r || '5|Admin + Press editor: cannot publish|' || failed::text || ';';
    reset role;
    update public.admins set press = false where email = ap;
    set local role authenticated;
    r := r || '6|Press editor role removed again: no Press|' || (not public.can_write_press())::text || ';';
    raise exception 'undo_test';
  exception when others then
    if sqlerrm <> 'undo_test' then r := r || '99|test ran to the end (error: ' || replace(sqlerrm, ';', ',') || ')|false;'; end if;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  insert into role_check2 select split_part(x, '|', 1)::int, split_part(x, '|', 2), split_part(x, '|', 3)::boolean
    from unnest(string_to_array(rtrim(r, ';'), ';')) x;
end $$;

select n, "check", ok from role_check2
union all select 100, 'test rows removed', not exists (select 1 from public.admins where email like 'zz-test-%@example.com') and not exists (select 1 from public.press_posts where slug like 'zz-test-%')
order by 1;

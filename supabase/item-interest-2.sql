-- Swipas "List your item", update 2 (11 Dec 2026): the form now asks HOW MANY second-hand items
-- someone has, plus categories and conditions (more than one allowed for each), instead of one row per item.
-- Run in Supabase → SQL Editor (the Swipas project), AFTER item-interest.sql. Safe to run again.
-- The last statement prints a check table: every row should say ok = true.
--
-- The answers now live on item_leads itself. item_lead_items stays for sign-ups made before
-- this change; their answers are copied across below so the dashboard shows everyone the same way.

alter table public.item_leads
  add column if not exists item_count     smallint,
  add column if not exists categories     text[],
  add column if not exists category_other text,
  add column if not exists conditions     text[],
  add column if not exists timing         text;

-- An earlier copy of this script used a single "condition"; move it into "conditions".
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'item_leads' and column_name = 'condition') then
    execute 'update public.item_leads set conditions = array[condition] where conditions is null and condition is not null';
    execute 'alter table public.item_leads drop column condition';
  end if;
end $$;

-- Copy older sign-ups (one row per item) into the new columns.
update public.item_leads l set
  item_count     = x.n,
  categories     = x.cats,
  category_other = x.other,
  conditions     = x.conds,
  timing         = x.tim
from (
  select lead_id,
         count(*)::smallint as n,
         array_agg(distinct category order by category) as cats,
         (array_agg(category_other order by position) filter (where category_other is not null))[1] as other,
         array_agg(distinct case when condition = 'Old' then 'Fair' else condition end) as conds,
         (array_agg(timing order by case timing when 'Right away' then 1 when 'Within a month' then 2 else 3 end))[1] as tim
  from public.item_lead_items group by lead_id
) x
where x.lead_id = l.id and l.item_count is null;

alter table public.item_leads alter column item_count set not null,
  alter column categories set not null, alter column conditions set not null, alter column timing set not null;

alter table public.item_leads drop constraint if exists item_leads_item_count_check;
alter table public.item_leads drop constraint if exists item_leads_categories_check;
alter table public.item_leads drop constraint if exists item_leads_category_other_check;
alter table public.item_leads drop constraint if exists item_leads_conditions_check;
alter table public.item_leads drop constraint if exists item_leads_timing_check;
alter table public.item_leads
  add constraint item_leads_item_count_check check (item_count between 1 and 99),
  add constraint item_leads_categories_check check (cardinality(categories) between 1 and 8 and categories <@ array['Phones & tablets', 'Electronics', 'Appliances', 'Furniture & home', 'Fashion', 'Baby & kids', 'Sports & fitness', 'Other']),
  add constraint item_leads_category_other_check check (category_other is null or ('Other' = any (categories) and char_length(btrim(category_other)) between 2 and 40)),
  add constraint item_leads_conditions_check check (cardinality(conditions) between 1 and 4 and conditions <@ array['New', 'Like new', 'Good', 'Fair']),
  add constraint item_leads_timing_check check (timing in ('Right away', 'Within a month', 'Just curious'));
create index if not exists item_leads_categories_idx on public.item_leads using gin (categories);

-- ── Submit (server only) ───────────────────────────────────────────────────
-- p: { first_name, email, phone?, city, area?, heard_from?, consent, item_count, categories: [..],
--      category_other?, conditions: [..], timing }
create or replace function public.submit_item_interest(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; cats text[]; conds text[];
begin
  if coalesce((p ->> 'consent')::boolean, false) is not true then raise exception 'no_consent' using errcode = '22023'; end if;
  if jsonb_typeof(p -> 'categories') <> 'array' then raise exception 'bad_categories' using errcode = '22023'; end if;
  if jsonb_typeof(p -> 'conditions') <> 'array' then raise exception 'bad_conditions' using errcode = '22023'; end if;
  select array_agg(distinct c order by c) into cats from jsonb_array_elements_text(p -> 'categories') c;
  select array_agg(distinct c) into conds from jsonb_array_elements_text(p -> 'conditions') c;
  insert into public.item_leads (first_name, email, phone, city, area, heard_from, consent, item_count, categories, category_other, conditions, timing)
  values (btrim(p ->> 'first_name'), lower(btrim(p ->> 'email')), nullif(regexp_replace(coalesce(p ->> 'phone', ''), '\s', '', 'g'), ''),
          btrim(p ->> 'city'), nullif(btrim(coalesce(p ->> 'area', '')), ''), nullif(btrim(coalesce(p ->> 'heard_from', '')), ''), true,
          (p ->> 'item_count')::smallint, cats,
          case when 'Other' = any (cats) then nullif(btrim(coalesce(p ->> 'category_other', '')), '') end,
          conds, p ->> 'timing')
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.submit_item_interest(jsonb) from public, anon, authenticated;
grant execute on function public.submit_item_interest(jsonb) to service_role;

-- ── Numbers for the dashboard (super admins only; everyone else gets zeros) ──
-- items = total second-hand items people said they have; cats = how many people picked each category.
create or replace function public.item_interest_stats() returns jsonb
language sql stable set search_path = '' as $$
  with p as (select * from public.item_leads where status <> 'Unsubscribed'),
       d as (select generate_series(((now() at time zone 'Africa/Lagos')::date - 13), (now() at time zone 'Africa/Lagos')::date, interval '1 day')::date as day)
  select jsonb_build_object(
    'people', (select count(*) from p),
    'week',   (select count(*) from p where created_at > now() - interval '7 days'),
    'items',  (select coalesce(sum(item_count), 0) from p),
    'ready',  (select coalesce(sum(item_count), 0) from p where timing = 'Right away'),
    'all',    (select count(*) from public.item_leads),
    'cats',   coalesce((select jsonb_agg(jsonb_build_object('c', c, 'n', n) order by n desc) from (select c, count(*) n from p, unnest(p.categories) c group by c) x), '[]'::jsonb),
    'days',   (select jsonb_agg(jsonb_build_object('d', d.day, 'n', (select count(*) from p where (p.created_at at time zone 'Africa/Lagos')::date = d.day)) order by d.day) from d),
    'cities', coalesce((select jsonb_agg(distinct city) from public.item_leads), '[]'::jsonb)
  );
$$;
revoke all on function public.item_interest_stats() from public, anon;
grant execute on function public.item_interest_stats() to authenticated;

-- ── Check ──────────────────────────────────────────────────────────────────
create temp table if not exists item_check2 (n int, "check" text, ok boolean);
truncate item_check2;
do $$
declare r text := ''; lead uuid; row public.item_leads;
begin
  begin
    lead := public.submit_item_interest('{"first_name":"Test","email":"zz-test-lead@example.com","city":"Abuja","consent":true,
      "item_count":4,"categories":["Fashion","Appliances","Other"],"category_other":"Books","conditions":["Good","Like new"],"timing":"Right away"}'::jsonb);
    select * into row from public.item_leads where id = lead;
    r := r || '1|A new sign-up saves the count and every category|' || (row.item_count = 4 and row.categories = array['Appliances', 'Fashion', 'Other'] and row.category_other = 'Books' and cardinality(row.conditions) = 2)::text || ';';
    begin
      perform public.submit_item_interest('{"first_name":"Test","email":"zz-test-lead@example.com","city":"Abuja","consent":true,
        "item_count":0,"categories":["Fashion"],"conditions":["Good","Like new"],"timing":"Right away"}'::jsonb);
      r := r || '2|Zero items is refused|false;';
    exception when check_violation then r := r || '2|Zero items is refused|true;';
    end;
    begin
      perform public.submit_item_interest('{"first_name":"Test","email":"zz-test-lead@example.com","city":"Abuja","consent":true,
        "item_count":2,"categories":["Cars"],"conditions":["Good","Like new"],"timing":"Right away"}'::jsonb);
      r := r || '3|An unknown category is refused|false;';
    exception when check_violation then r := r || '3|An unknown category is refused|true;';
    end;
    raise exception 'undo';   -- roll back the test rows
  exception when others then
    if sqlerrm <> 'undo' then r := r || '0|Test ran without errors (' || replace(sqlerrm, '|', '/') || ')|false;'; end if;
  end;
  insert into item_check2 select split_part(x, '|', 1)::int, split_part(x, '|', 2), split_part(x, '|', 3)::boolean
    from unnest(string_to_array(rtrim(r, ';'), ';')) x;
end $$;

select n, "check", ok from item_check2
union all select 4, 'Older sign-ups were copied across', not exists (select 1 from public.item_leads where item_count is null)
union all select 5, 'Only the server can submit', not has_function_privilege('anon', 'public.submit_item_interest(jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.submit_item_interest(jsonb)', 'execute')
union all select 6, 'Regular admins still can''t read sign-ups', exists (select 1 from pg_policies where tablename = 'item_leads' and cmd = 'SELECT' and qual like '%is_super_admin%')
order by 1;

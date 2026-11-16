-- Extra seller details for leads from the old Seller Onboarding lead sheet. Run once (step 1 of the import).
alter table public.sellers drop constraint if exists sellers_source_check;
alter table public.sellers add constraint sellers_source_check check (source in ('waitlist', 'manual', 'lead_sheet'));
alter table public.sellers
  add column if not exists legacy_id text unique,
  add column if not exists channel   text check (channel is null or char_length(channel) <= 40),
  add column if not exists found_on  text check (found_on is null or char_length(found_on) <= 80),
  add column if not exists address   text check (address is null or char_length(address) <= 200),
  add column if not exists handle    text check (handle is null or char_length(handle) <= 80),
  add column if not exists website   text check (website is null or char_length(website) <= 200);
comment on column public.sellers.legacy_id is 'Row id in the old lead sheet tracker (L0001…), used to avoid importing twice.';
grant update (address, handle, website) on public.sellers to authenticated;
grant insert (address, handle, website) on public.sellers to authenticated;

-- Log edits to the new details too.
create or replace function public.sellers_after() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me text := nullif(public.my_email(), '');
  k text;
begin
  if tg_op = 'INSERT' then
    insert into public.seller_events (seller_id, by_email, kind, text)
    values (new.id, me, 'created', case when new.source = 'waitlist' then 'Joined the waitlist as a seller' else 'Added to the pipeline' end);
    if new.assignee is not null then
      insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'assign', new.assignee);
    end if;
    return new;
  end if;
  if new.stage is distinct from old.stage then
    insert into public.seller_events (seller_id, by_email, kind, text)
    values (new.id, me, 'stage', new.stage || coalesce(':' || new.closed_reason, ''));
  end if;
  if new.assignee is distinct from old.assignee then
    insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'assign', coalesce(new.assignee, ''));
  end if;
  if new.checklist is distinct from old.checklist then
    for k in select jsonb_object_keys(new.checklist) union select jsonb_object_keys(old.checklist) loop
      if (new.checklist -> k) is distinct from (old.checklist -> k) then
        insert into public.seller_events (seller_id, by_email, kind, text)
        values (new.id, me, 'check', k || ':' || coalesce(new.checklist ->> k, 'false'));
      end if;
    end loop;
  end if;
  if (new.name, new.email, new.phone, new.area, new.category, new.sells, new.link, new.address, new.handle, new.website)
     is distinct from (old.name, old.email, old.phone, old.area, old.category, old.sells, old.link, old.address, old.handle, old.website) then
    insert into public.seller_events (seller_id, by_email, kind, text) values (new.id, me, 'edit', 'Details updated');
  end if;
  return new;
end;
$$;
revoke all on function public.sellers_after() from public, anon, authenticated;

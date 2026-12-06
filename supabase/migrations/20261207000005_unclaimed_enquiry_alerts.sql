-- BizHub Migration: Enquiries to unclaimed listings
--
-- An enquiry sent to a team-added listing (no owner yet) used to notify nobody.
-- 1. The admin now gets a bell alert, so the team can pass it on / send the
--    business a claim link.
-- 2. When an owner takes over a listing (claim link, approved request or
--    merge), they get one alert saying how many unanswered enquiries wait for them.

begin;

-- 1 ---------------------------------------------------------------------------
create or replace function public.enquiries_notify_admin_unclaimed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_name text;
begin
  -- The receiving side is the one without an owner (the sender always owns theirs)
  select business_name into listing_name
    from public.contractors where id = new.contractor_id and claimed_by is null;
  if listing_name is null then
    select name into listing_name
      from public.companies where id = new.company_id and claimed_by is null;
  end if;
  if listing_name is null then
    return new;
  end if;

  perform public.notify_admins(
    'Enquiry for an unclaimed listing',
    listing_name || ' got an enquiry from ' || public.enquiry_party_name(new, new.initiated_by)
      || '. Pass it on and send them a claim link so they can reply.',
    'enquiry', new.id
  );
  return new;
end;
$$;

drop trigger if exists enquiries_notify_admin_unclaimed on public.enquiries;
create trigger enquiries_notify_admin_unclaimed
  after insert on public.enquiries
  for each row execute function public.enquiries_notify_admin_unclaimed();

-- 2 ---------------------------------------------------------------------------
create or replace function public.listing_claimed_notify_waiting()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  waiting int;
  kind text := case TG_TABLE_NAME when 'companies' then 'company' else 'contractor' end;
  -- to_jsonb: the same function serves both tables (name vs business_name)
  listing_name text := coalesce(to_jsonb(new) ->> 'name', to_jsonb(new) ->> 'business_name', 'your listing');
begin
  if old.claimed_by is not null or new.claimed_by is null then
    return new;
  end if;

  -- Unanswered enquiries other businesses sent to this listing
  if kind = 'company' then
    select count(*) into waiting from public.enquiries
     where company_id = new.id and status = 'new' and initiated_by is distinct from new.claimed_by;
  else
    select count(*) into waiting from public.enquiries
     where contractor_id = new.id and status = 'new' and initiated_by is distinct from new.claimed_by;
  end if;
  if waiting = 0 then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
  values (
    new.claimed_by,
    'new_enquiry',
    case when waiting = 1 then '1 enquiry is waiting for you' else waiting || ' enquiries are waiting for you' end,
    'Businesses contacted ' || listing_name || ' before you claimed it. Reply from your Enquiries inbox.',
    kind::notification_entity_type,
    new.id
  );
  return new;
end;
$$;

drop trigger if exists contractors_claimed_notify_waiting on public.contractors;
create trigger contractors_claimed_notify_waiting
  after update of claimed_by on public.contractors
  for each row execute function public.listing_claimed_notify_waiting();

drop trigger if exists companies_claimed_notify_waiting on public.companies;
create trigger companies_claimed_notify_waiting
  after update of claimed_by on public.companies
  for each row execute function public.listing_claimed_notify_waiting();

revoke execute on function public.enquiries_notify_admin_unclaimed() from public, anon, authenticated;
revoke execute on function public.listing_claimed_notify_waiting() from public, anon, authenticated;

commit;

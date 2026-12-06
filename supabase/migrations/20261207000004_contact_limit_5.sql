-- BizHub Migration: Lower the daily contact-reveal limit from 20 to 5
--
-- Each signed-in member can reveal the phone/email of 5 new businesses per
-- rolling 24 hours (was 20). Unchanged: contacts already revealed stay visible,
-- and businesses you have an enquiry with don't count. Same function as
-- 20261203000004_contact_view_limit.sql with only daily_limit changed.

begin;

create or replace function public.contact_for(p_kind text, p_id uuid, p_reveal boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  daily_limit constant int := 5;
  uid uuid := auth.uid();
  target_company uuid;     -- business whose contact this is (company side)
  target_contractor uuid;  -- business whose contact this is (contractor side)
  owner_id uuid;
  is_free boolean;
  used int;
  c record;
begin
  if uid is null then
    return jsonb_build_object('state', 'anon');
  end if;
  if p_kind not in ('company', 'contractor', 'requirement') or p_id is null then
    return jsonb_build_object('state', 'not_found');
  end if;

  -- Resolve the target (only active listings / published job posts)
  if p_kind = 'company' then
    select id, claimed_by into target_company, owner_id from companies where id = p_id and status = 'active';
    if target_company is null then return jsonb_build_object('state', 'not_found'); end if;
  elsif p_kind = 'contractor' then
    select id, claimed_by into target_contractor, owner_id from contractors where id = p_id and status = 'active';
    if target_contractor is null then return jsonb_build_object('state', 'not_found'); end if;
  else
    select r.company_id, co.claimed_by into target_company, owner_id
      from requirements r join companies co on co.id = r.company_id
      where r.id = p_id and r.status = 'published';
    if target_company is null then return jsonb_build_object('state', 'not_found'); end if;
  end if;

  -- coalesce: an unowned listing (owner_id null) must mean "not the owner", never NULL
  is_free := public.is_admin() or coalesce(owner_id = uid, false);

  if not is_free and not public.has_complete_profile(uid) then
    return jsonb_build_object('state', 'incomplete');
  end if;

  if not is_free then
    is_free := exists (
      select 1 from contact_views v where v.viewer_id = uid and v.target_kind = p_kind and v.target_id = p_id
    ) or exists (
      -- Businesses you already have an enquiry with
      select 1 from enquiries e
      where (target_company is not null and e.company_id = target_company
             and e.contractor_id in (select id from contractors where claimed_by = uid))
         or (target_contractor is not null and e.contractor_id = target_contractor
             and e.company_id in (select id from companies where claimed_by = uid))
    );
  end if;

  if not is_free then
    -- Serialise this user's reveals so parallel requests can't overshoot the limit
    perform pg_advisory_xact_lock(hashtext('contact_for:' || uid::text));
    select count(*) into used from contact_views where viewer_id = uid and created_at > now() - interval '24 hours';

    if not p_reveal then
      return jsonb_build_object('state', 'hidden', 'remaining', greatest(daily_limit - used, 0), 'limit', daily_limit);
    end if;
    if used >= daily_limit then
      return jsonb_build_object('state', 'limit', 'remaining', 0, 'limit', daily_limit);
    end if;
    insert into contact_views (viewer_id, target_kind, target_id) values (uid, p_kind, p_id)
      on conflict (viewer_id, target_kind, target_id) do nothing;
  end if;

  -- Fetch the contact
  if p_kind = 'company' then
    select contact_name, phone, email::text as email into c from company_contacts where company_id = p_id;
  elsif p_kind = 'contractor' then
    select contact_name, phone, email::text as email into c from contractor_contacts where contractor_id = p_id;
  else
    select contact_name, phone, email::text as email into c from requirement_contacts where requirement_id = p_id;
    if not found then
      -- Job posts without their own HR contact fall back to the company's contact
      select contact_name, phone, email::text as email into c from company_contacts where company_id = target_company;
    end if;
  end if;

  return jsonb_build_object(
    'state', 'visible',
    'contact_name', c.contact_name,
    'phone', c.phone,
    'email', c.email
  );
end;
$$;

revoke all on function public.contact_for(text, uuid, boolean) from public, anon;
grant execute on function public.contact_for(text, uuid, boolean) to authenticated;

commit;

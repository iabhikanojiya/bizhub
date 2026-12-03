-- WorkBridge Migration: 019 Daily limit on revealing contact details
--
-- Before: any signed-in user with a complete profile could SELECT the whole of
-- company_contacts / contractor_contacts / requirement_contacts through the API
-- (one request = every phone number on the site).
--
-- After:
-- 1. The contact tables are readable only by their owner and the admin.
-- 2. Everyone else gets one business's contact at a time through
--    public.contact_for(kind, id, reveal), which
--      - requires a signed-in user with a complete profile,
--      - is free for: the admin, the listing's owner, contacts the user already
--        revealed, and businesses the user has an enquiry with,
--      - otherwise logs the reveal in contact_views and allows at most
--        DAILY_LIMIT (20) new businesses per rolling 24 hours,
--      - with reveal = false only reports whether it's free / how many are left,
--        so simply opening a page never uses up the allowance.
-- 3. admin_contact_view_stats() lets the admin see who reveals the most.
-- 4. The deprecated contact columns on companies / contractors / requirements
--    (publicly readable, currently all empty) are forced to stay empty.

begin;

-- 1. Reveal log -----------------------------------------------------------------
create table if not exists public.contact_views (
  id uuid primary key default gen_random_uuid(),
  viewer_id uuid not null references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('company', 'contractor', 'requirement')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (viewer_id, target_kind, target_id)
);
create index if not exists contact_views_viewer_time on public.contact_views (viewer_id, created_at desc);

alter table public.contact_views enable row level security;
drop policy if exists "contact_views_read_own" on public.contact_views;
create policy "contact_views_read_own"
  on public.contact_views for select to authenticated
  using (viewer_id = auth.uid() or public.is_admin());
-- No insert/update/delete policies: rows are written only by contact_for().
grant select on public.contact_views to authenticated;

-- 2. Contact tables: owner + admin only -----------------------------------------
drop policy if exists "company_contacts_read" on public.company_contacts;
create policy "company_contacts_read"
  on public.company_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.companies c where c.id = company_contacts.company_id and c.claimed_by = auth.uid())
  );

drop policy if exists "contractor_contacts_read" on public.contractor_contacts;
create policy "contractor_contacts_read"
  on public.contractor_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.contractors ct where ct.id = contractor_contacts.contractor_id and ct.claimed_by = auth.uid())
  );

drop policy if exists "requirement_contacts_read" on public.requirement_contacts;
create policy "requirement_contacts_read"
  on public.requirement_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.requirements r join public.companies c on c.id = r.company_id
      where r.id = requirement_contacts.requirement_id and c.claimed_by = auth.uid()
    )
  );

-- 3. contact_for ------------------------------------------------------------------
create or replace function public.contact_for(p_kind text, p_id uuid, p_reveal boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  daily_limit constant int := 20;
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

-- 4. Admin overview -------------------------------------------------------------------
create or replace function public.admin_contact_view_stats(p_days int default 7)
returns table (
  viewer_id uuid,
  email text,
  role text,
  business_name text,
  last_24h bigint,
  in_period bigint,
  last_view_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  return query
    select
      v.viewer_id,
      p.email::text,
      p.role::text,
      coalesce(
        (select co.name from companies co where co.claimed_by = v.viewer_id limit 1),
        (select ct.business_name from contractors ct where ct.claimed_by = v.viewer_id limit 1)
      ),
      count(*) filter (where v.created_at > now() - interval '24 hours'),
      count(*),
      max(v.created_at)
    from contact_views v
    left join profiles p on p.id = v.viewer_id
    where v.created_at > now() - make_interval(days => greatest(p_days, 1))
    group by v.viewer_id, p.email, p.role
    order by 5 desc, 6 desc
    limit 200;
end;
$$;

revoke all on function public.admin_contact_view_stats(int) from public, anon;
grant execute on function public.admin_contact_view_stats(int) to authenticated;

-- 5. Deprecated public contact columns must stay empty --------------------------
alter table public.companies drop constraint if exists companies_legacy_contact_empty;
alter table public.companies add constraint companies_legacy_contact_empty check (phone is null and email is null);
alter table public.contractors drop constraint if exists contractors_legacy_contact_empty;
alter table public.contractors add constraint contractors_legacy_contact_empty check (phone is null and email is null);
alter table public.requirements drop constraint if exists requirements_legacy_contact_empty;
alter table public.requirements add constraint requirements_legacy_contact_empty
  check (contact_name is null and contact_phone is null and contact_email is null);

commit;

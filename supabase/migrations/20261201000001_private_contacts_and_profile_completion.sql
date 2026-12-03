-- WorkBridge Migration: 011 Private contacts + profile completion
--
-- Purpose
--   1. Contact details (contact person, phone, email) move out of the publicly
--      readable companies / contractors / requirements rows into private tables.
--      They are readable only by the owner, the admin, or a signed-in user whose
--      own profile is complete (public.has_complete_profile()).
--   2. public.has_complete_profile() defines the minimum data a company needs
--      before posting a requirement, and a contractor needs before sending an
--      enquiry. The app checks it too, but the database is the final authority.
--   3. Contractors get service_cities (cities they can supply workers to).
--   4. Enquiries can only be created by a complete profile, on behalf of the
--      business that user owns.
--
-- Data handling
--   Existing phone / email / contact_* values are COPIED into the private tables
--   first, then cleared from the public columns in the same transaction, so no
--   contact data is lost and none stays publicly readable.
--   The old columns are kept (not dropped) so older code keeps compiling; the app
--   no longer reads or writes them.

begin;

-- ============================================================================
-- 1. Contractors: cities served
-- ============================================================================
alter table public.contractors
  add column if not exists service_cities text[] not null default '{}';

update public.contractors
  set service_cities = array[city]
  where city is not null and btrim(city) <> '' and cardinality(service_cities) = 0;

-- ============================================================================
-- 2. Private contact tables
-- ============================================================================
create table if not exists public.company_contacts (
  company_id uuid primary key references public.companies(id) on delete cascade,
  contact_name text,
  phone text,
  email citext,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint company_contacts_phone_format check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  constraint company_contacts_email_format check (email is null or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

create table if not exists public.contractor_contacts (
  contractor_id uuid primary key references public.contractors(id) on delete cascade,
  contact_name text,
  phone text,
  email citext,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint contractor_contacts_phone_format check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  constraint contractor_contacts_email_format check (email is null or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

create table if not exists public.requirement_contacts (
  requirement_id uuid primary key references public.requirements(id) on delete cascade,
  contact_name text,
  phone text,
  email citext,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint requirement_contacts_phone_format check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  constraint requirement_contacts_email_format check (email is null or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

drop trigger if exists company_contacts_updated_at on public.company_contacts;
create trigger company_contacts_updated_at before update on public.company_contacts
  for each row execute function public.handle_updated_at();
drop trigger if exists contractor_contacts_updated_at on public.contractor_contacts;
create trigger contractor_contacts_updated_at before update on public.contractor_contacts
  for each row execute function public.handle_updated_at();
drop trigger if exists requirement_contacts_updated_at on public.requirement_contacts;
create trigger requirement_contacts_updated_at before update on public.requirement_contacts
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. Copy existing contact data, then clear the public columns
-- ============================================================================
insert into public.company_contacts (company_id, phone, email)
  select id, phone, email from public.companies
  where phone is not null or email is not null
  on conflict (company_id) do nothing;

insert into public.contractor_contacts (contractor_id, phone, email)
  select id, phone, email from public.contractors
  where phone is not null or email is not null
  on conflict (contractor_id) do nothing;

insert into public.requirement_contacts (requirement_id, contact_name, phone, email)
  select id, contact_name, contact_phone, contact_email from public.requirements
  where contact_name is not null or contact_phone is not null or contact_email is not null
  on conflict (requirement_id) do nothing;

update public.companies set phone = null, email = null where phone is not null or email is not null;
update public.contractors set phone = null, email = null where phone is not null or email is not null;
update public.requirements set contact_name = null, contact_phone = null, contact_email = null
  where contact_name is not null or contact_phone is not null or contact_email is not null;

comment on column public.companies.phone is 'Deprecated: use public.company_contacts (private).';
comment on column public.companies.email is 'Deprecated: use public.company_contacts (private).';
comment on column public.contractors.phone is 'Deprecated: use public.contractor_contacts (private).';
comment on column public.contractors.email is 'Deprecated: use public.contractor_contacts (private).';
comment on column public.requirements.contact_name is 'Deprecated: use public.requirement_contacts (private).';
comment on column public.requirements.contact_phone is 'Deprecated: use public.requirement_contacts (private).';
comment on column public.requirements.contact_email is 'Deprecated: use public.requirement_contacts (private).';

-- ============================================================================
-- 4. Profile completion
-- ============================================================================
create or replace function public.has_complete_profile(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when uid is null then false
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'admin' and p.is_active) then true
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'company') then exists (
      select 1
      from public.companies c
      join public.company_contacts cc on cc.company_id = c.id
      where c.claimed_by = uid
        and c.status = 'active'
        and nullif(btrim(c.name), '') is not null
        and nullif(btrim(c.industry), '') is not null
        and nullif(btrim(c.city), '') is not null
        and nullif(btrim(cc.contact_name), '') is not null
        and nullif(btrim(cc.phone), '') is not null
        and nullif(btrim(cc.email::text), '') is not null
    )
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'contractor') then exists (
      select 1
      from public.contractors ct
      join public.contractor_contacts ctc on ctc.contractor_id = ct.id
      where ct.claimed_by = uid
        and ct.status = 'active'
        and nullif(btrim(ct.business_name), '') is not null
        and nullif(btrim(ct.city), '') is not null
        and coalesce(ct.worker_capacity, 0) > 0
        and cardinality(ct.service_cities) > 0
        and exists (select 1 from public.contractor_categories x where x.contractor_id = ct.id)
        and nullif(btrim(ctc.contact_name), '') is not null
        and nullif(btrim(ctc.phone), '') is not null
    )
    else false
  end;
$$;

revoke all on function public.has_complete_profile(uuid) from public;
grant execute on function public.has_complete_profile(uuid) to authenticated, service_role;

-- ============================================================================
-- 5. RLS on private contact tables
-- ============================================================================
alter table public.company_contacts enable row level security;
alter table public.contractor_contacts enable row level security;
alter table public.requirement_contacts enable row level security;

-- No anon access at all; authenticated access is governed by the policies below
revoke all on public.company_contacts from anon;
revoke all on public.contractor_contacts from anon;
revoke all on public.requirement_contacts from anon;
grant select, insert, update, delete on public.company_contacts to authenticated;
grant select, insert, update, delete on public.contractor_contacts to authenticated;
grant select, insert, update, delete on public.requirement_contacts to authenticated;
grant all on public.company_contacts to service_role;
grant all on public.contractor_contacts to service_role;
grant all on public.requirement_contacts to service_role;

-- Company contacts
drop policy if exists "company_contacts_read" on public.company_contacts;
create policy "company_contacts_read" on public.company_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.companies c where c.id = company_contacts.company_id and c.claimed_by = auth.uid())
    or (
      public.has_complete_profile(auth.uid())
      and exists (select 1 from public.companies c where c.id = company_contacts.company_id and c.status = 'active')
    )
  );

drop policy if exists "company_contacts_write" on public.company_contacts;
create policy "company_contacts_write" on public.company_contacts for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.companies c where c.id = company_contacts.company_id and c.claimed_by = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.companies c where c.id = company_contacts.company_id and c.claimed_by = auth.uid())
  );

-- Contractor contacts
drop policy if exists "contractor_contacts_read" on public.contractor_contacts;
create policy "contractor_contacts_read" on public.contractor_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.contractors ct where ct.id = contractor_contacts.contractor_id and ct.claimed_by = auth.uid())
    or (
      public.has_complete_profile(auth.uid())
      and exists (select 1 from public.contractors ct where ct.id = contractor_contacts.contractor_id and ct.status = 'active')
    )
  );

drop policy if exists "contractor_contacts_write" on public.contractor_contacts;
create policy "contractor_contacts_write" on public.contractor_contacts for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.contractors ct where ct.id = contractor_contacts.contractor_id and ct.claimed_by = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.contractors ct where ct.id = contractor_contacts.contractor_id and ct.claimed_by = auth.uid())
  );

-- Requirement (job post) contacts: the HR / concerned person for that post
drop policy if exists "requirement_contacts_read" on public.requirement_contacts;
create policy "requirement_contacts_read" on public.requirement_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.requirements r join public.companies c on c.id = r.company_id
      where r.id = requirement_contacts.requirement_id and c.claimed_by = auth.uid()
    )
    or (
      public.has_complete_profile(auth.uid())
      and exists (select 1 from public.requirements r where r.id = requirement_contacts.requirement_id and r.status = 'published')
    )
  );

drop policy if exists "requirement_contacts_write" on public.requirement_contacts;
create policy "requirement_contacts_write" on public.requirement_contacts for all to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.requirements r join public.companies c on c.id = r.company_id
      where r.id = requirement_contacts.requirement_id and c.claimed_by = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.requirements r join public.companies c on c.id = r.company_id
      where r.id = requirement_contacts.requirement_id and c.claimed_by = auth.uid()
    )
  );

-- ============================================================================
-- 6. Requirements: only complete company profiles may create / publish
-- ============================================================================
drop policy if exists "requirements_company_insert" on public.requirements;
create policy "requirements_company_insert" on public.requirements for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.has_complete_profile(auth.uid())
      and exists (select 1 from public.companies c where c.id = requirements.company_id and c.claimed_by = auth.uid())
    )
  );

-- ============================================================================
-- 7. Enquiries: complete profile, acting for the business the user owns
--    Contractor -> company (optionally about one requirement of that company)
--    Company    -> contractor
-- ============================================================================
drop policy if exists "enquiries_insert_authenticated" on public.enquiries;
create policy "enquiries_insert_authenticated" on public.enquiries for insert to authenticated
  with check (
    initiated_by = auth.uid()
    and status = 'new'
    and public.has_complete_profile(auth.uid())
    and (
      (
        exists (select 1 from public.contractors ct where ct.id = enquiries.contractor_id and ct.claimed_by = auth.uid())
        and company_id is not null
        and (
          requirement_id is null
          or exists (
            select 1 from public.requirements r
            where r.id = enquiries.requirement_id and r.company_id = enquiries.company_id and r.status = 'published'
          )
        )
      )
      or (
        exists (select 1 from public.companies c where c.id = enquiries.company_id and c.claimed_by = auth.uid())
        and contractor_id is not null
        and requirement_id is null
      )
    )
  );

commit;

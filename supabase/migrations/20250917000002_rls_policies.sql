-- WorkBridge Migration: 002 RLS Policies
-- Enables Row Level Security on all tables and defines policies for public, company, contractor, admin.

-- ============================================================================
-- Enable RLS
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.contractors enable row level security;
alter table public.categories enable row level security;
alter table public.locations enable row level security;
alter table public.requirements enable row level security;
alter table public.enquiries enable row level security;
alter table public.profile_claims enable row level security;
alter table public.notifications enable row level security;
alter table public.contractor_categories enable row level security;
alter table public.company_categories enable row level security;

-- ============================================================================
-- Helper: Revoke default permissions and grant minimal
-- ============================================================================
-- Note: Supabase roles: anon, authenticated, service_role
-- We will create policies that explicitly allow anon/authenticated as needed.

-- ============================================================================
-- Profiles
-- ============================================================================
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Allow handle_new_user trigger (security definer) to work via service_role bypass
-- No anon access
-- Note: service_role bypasses RLS automatically

-- ============================================================================
-- Categories (public read active, admin manage)
-- ============================================================================
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "categories_admin_read" on public.categories;
create policy "categories_admin_read"
  on public.categories for select
  to authenticated
  using (public.is_admin());

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Locations (public read)
-- ============================================================================
drop policy if exists "locations_public_read" on public.locations;
create policy "locations_public_read"
  on public.locations for select
  to anon, authenticated
  using (true);

drop policy if exists "locations_admin_write" on public.locations;
create policy "locations_admin_write"
  on public.locations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Companies
-- Public: can read active companies (and maybe pending? spec says active only)
-- Company owner: can read/update own claimed company
-- Admin: full access
-- ============================================================================
drop policy if exists "companies_public_read" on public.companies;
create policy "companies_public_read"
  on public.companies for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists "companies_owner_read" on public.companies;
create policy "companies_owner_read"
  on public.companies for select
  to authenticated
  using (
    claimed_by = auth.uid()
    or created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "companies_owner_update" on public.companies;
create policy "companies_owner_update"
  on public.companies for update
  to authenticated
  using (
    claimed_by = auth.uid()
    or public.is_admin()
  )
  with check (
    claimed_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "companies_owner_insert" on public.companies;
create policy "companies_owner_insert"
  on public.companies for insert
  to authenticated
  with check (
    -- Any authenticated company user can create, but admin can create for anyone
    -- For now allow authenticated to insert; claimed_by will be set to self or null
    created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "companies_admin_all" on public.companies;
create policy "companies_admin_all"
  on public.companies for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Contractors (same as companies)
-- ============================================================================
drop policy if exists "contractors_public_read" on public.contractors;
create policy "contractors_public_read"
  on public.contractors for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists "contractors_owner_read" on public.contractors;
create policy "contractors_owner_read"
  on public.contractors for select
  to authenticated
  using (
    claimed_by = auth.uid()
    or created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "contractors_owner_update" on public.contractors;
create policy "contractors_owner_update"
  on public.contractors for update
  to authenticated
  using (
    claimed_by = auth.uid()
    or public.is_admin()
  )
  with check (
    claimed_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "contractors_owner_insert" on public.contractors;
create policy "contractors_owner_insert"
  on public.contractors for insert
  to authenticated
  with check (
    created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "contractors_admin_all" on public.contractors;
create policy "contractors_admin_all"
  on public.contractors for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Contractor Categories / Company Categories
-- Public can read mappings for active entities; owners/admins can manage
-- ============================================================================
drop policy if exists "contractor_categories_public_read" on public.contractor_categories;
create policy "contractor_categories_public_read"
  on public.contractor_categories for select
  to anon, authenticated
  using (true);

drop policy if exists "contractor_categories_owner_write" on public.contractor_categories;
create policy "contractor_categories_owner_write"
  on public.contractor_categories for all
  to authenticated
  using (
    public.is_contractor_owner(contractor_id)
    or public.is_admin()
  )
  with check (
    public.is_contractor_owner(contractor_id)
    or public.is_admin()
  );

drop policy if exists "company_categories_public_read" on public.company_categories;
create policy "company_categories_public_read"
  on public.company_categories for select
  to anon, authenticated
  using (true);

drop policy if exists "company_categories_owner_write" on public.company_categories;
create policy "company_categories_owner_write"
  on public.company_categories for all
  to authenticated
  using (
    public.is_company_owner(company_id)
    or public.is_admin()
  )
  with check (
    public.is_company_owner(company_id)
    or public.is_admin()
  );

-- ============================================================================
-- Requirements
-- Public: can read published requirements (and maybe closed? spec says published)
-- Company owner: can read own drafts, create/edit own requirements
-- Contractor: can read published
-- Admin: can create on behalf of any company
-- ============================================================================
drop policy if exists "requirements_public_read" on public.requirements;
create policy "requirements_public_read"
  on public.requirements for select
  to anon, authenticated
  using (
    status = 'published'
    or public.is_admin()
    or exists (
      select 1 from public.companies c
      where c.id = requirements.company_id
      and (c.claimed_by = auth.uid() or c.created_by = auth.uid())
    )
  );

drop policy if exists "requirements_company_insert" on public.requirements;
create policy "requirements_company_insert"
  on public.requirements for insert
  to authenticated
  with check (
    -- Company owner can create for own company
    exists (
      select 1 from public.companies c
      where c.id = company_id
      and (c.claimed_by = auth.uid() or public.is_admin())
    )
    or public.is_admin()
  );

drop policy if exists "requirements_company_update" on public.requirements;
create policy "requirements_company_update"
  on public.requirements for update
  to authenticated
  using (
    exists (
      select 1 from public.companies c
      where c.id = requirements.company_id
      and (c.claimed_by = auth.uid() or public.is_admin())
    )
    or created_by = auth.uid()
    or public.is_admin()
  )
  with check (
    exists (
      select 1 from public.companies c
      where c.id = requirements.company_id
      and (c.claimed_by = auth.uid() or public.is_admin())
    )
    or created_by = auth.uid()
    or public.is_admin()
  );

drop policy if exists "requirements_company_delete" on public.requirements;
create policy "requirements_company_delete"
  on public.requirements for delete
  to authenticated
  using (
    exists (
      select 1 from public.companies c
      where c.id = requirements.company_id
      and (c.claimed_by = auth.uid() or public.is_admin())
    )
    or public.is_admin()
  );

drop policy if exists "requirements_admin_all" on public.requirements;
create policy "requirements_admin_all"
  on public.requirements for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Enquiries
-- Users can see enquiries where they are either company owner or contractor owner or initiated_by
-- Can create enquiries if authenticated (either as company or contractor) with proper checks
-- ============================================================================
drop policy if exists "enquiries_select_involved" on public.enquiries;
create policy "enquiries_select_involved"
  on public.enquiries for select
  to authenticated
  using (
    initiated_by = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.companies c where c.id = enquiries.company_id and c.claimed_by = auth.uid())
    or exists (select 1 from public.contractors ct where ct.id = enquiries.contractor_id and ct.claimed_by = auth.uid())
  );

drop policy if exists "enquiries_insert_authenticated" on public.enquiries;
create policy "enquiries_insert_authenticated"
  on public.enquiries for insert
  to authenticated
  with check (
    initiated_by = auth.uid()
    and (
      -- Must reference at least one of the two parties and have permission to initiate
      -- Allow any authenticated user to initiate, but initiated_by must match
      true
    )
  );

drop policy if exists "enquiries_update_involved" on public.enquiries;
create policy "enquiries_update_involved"
  on public.enquiries for update
  to authenticated
  using (
    initiated_by = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.companies c where c.id = enquiries.company_id and c.claimed_by = auth.uid())
    or exists (select 1 from public.contractors ct where ct.id = enquiries.contractor_id and ct.claimed_by = auth.uid())
  )
  with check (
    initiated_by = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.companies c where c.id = enquiries.company_id and c.claimed_by = auth.uid())
    or exists (select 1 from public.contractors ct where ct.id = enquiries.contractor_id and ct.claimed_by = auth.uid())
  );

drop policy if exists "enquiries_admin_all" on public.enquiries;
create policy "enquiries_admin_all"
  on public.enquiries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Profile Claims
-- Claimant can read/create own claims, admin can manage all, target owners can read?
-- ============================================================================
drop policy if exists "profile_claims_select_own" on public.profile_claims;
create policy "profile_claims_select_own"
  on public.profile_claims for select
  to authenticated
  using (
    claimant_user_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "profile_claims_insert_own" on public.profile_claims;
create policy "profile_claims_insert_own"
  on public.profile_claims for insert
  to authenticated
  with check (
    claimant_user_id = auth.uid()
  );

drop policy if exists "profile_claims_update_own" on public.profile_claims;
create policy "profile_claims_update_own"
  on public.profile_claims for update
  to authenticated
  using (
    claimant_user_id = auth.uid()
    or public.is_admin()
  )
  with check (
    claimant_user_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "profile_claims_admin_all" on public.profile_claims;
create policy "profile_claims_admin_all"
  on public.profile_claims for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Notifications
-- User can only read/update own notifications
-- ============================================================================
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_insert_service" on public.notifications;
create policy "notifications_insert_service"
  on public.notifications for insert
  to authenticated
  with check (
    public.is_admin()
    or user_id = auth.uid()
  );

drop policy if exists "notifications_admin_all" on public.notifications;
create policy "notifications_admin_all"
  on public.notifications for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- Additional Security: Revoke anon write on all tables (default is no write, but ensure)
-- ============================================================================
-- Ensure anon cannot insert/update/delete by not creating policies for anon write.
-- All write policies are for authenticated only.

-- ============================================================================
-- Force RLS for table owners (ensures even postgres owner respects RLS for anon/auth)
-- ============================================================================
-- Supabase uses service_role bypass; we don't need to force for authenticated.
-- But we enable force for extra safety on sensitive tables where we want anon blocked.
-- Uncomment if needed:
-- alter table public.profiles force row level security;
-- alter table public.profile_claims force row level security;
-- alter table public.notifications force row level security;

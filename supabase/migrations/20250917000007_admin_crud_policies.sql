-- WorkBridge Migration: 007 Admin CRUD Policies (explicit, idempotent)
-- Purpose: Ensure authenticated Admin (profiles.role='admin' via is_admin()) has full CRUD on all application tables
-- without weakening existing Company/Contractor RLS and without opening tables to anon.
-- This migration is additive and safe to re-run; it replaces/ensures admin policies and grants.
-- RLS remains enabled; service_role bypasses RLS (not used in browser).

-- ============================================================================
-- Ensure is_admin() helper is correct (from 001, re-assert for clarity)
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
    and role = 'admin'
    and is_active = true
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ============================================================================
-- Helper: ensure RLS enabled (idempotent, already enabled in 002 but re-assert)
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
-- Grants: ensure authenticated has table privileges so RLS can be evaluated
-- (anon already has SELECT on public tables via 004, but re-assert)
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;

-- Public read (anon) - already in 004, re-assert for clarity
grant select on table public.categories to anon, authenticated;
grant select on table public.locations to anon, authenticated;
grant select on table public.companies to anon, authenticated;
grant select on table public.contractors to anon, authenticated;
grant select on table public.contractor_categories to anon, authenticated;
grant select on table public.company_categories to anon, authenticated;
grant select on table public.requirements to anon, authenticated;

-- Authenticated full CRUD (RLS will filter)
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.locations to authenticated;
grant select, insert, update, delete on table public.companies to authenticated;
grant select, insert, update, delete on table public.contractors to authenticated;
grant select, insert, update, delete on table public.contractor_categories to authenticated;
grant select, insert, update, delete on table public.company_categories to authenticated;
grant select, insert, update, delete on table public.requirements to authenticated;
grant select, insert, update, delete on table public.enquiries to authenticated;
grant select, insert, update, delete on table public.profile_claims to authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;

alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- ============================================================================
-- Admin policies: ensure each table has explicit admin ALL/select/insert/update/delete
-- Using DROP IF EXISTS + CREATE to make migration idempotent and to fix any missing admin policy
-- All admin policies use USING/WITH CHECK (is_admin()) — never USING(true)
-- ============================================================================

-- Profiles: admin can read/update any profile, and the existing policies already cover this,
-- but ensure the admin ALL policy is present and correct
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Companies
drop policy if exists "companies_admin_all" on public.companies;
create policy "companies_admin_all" on public.companies for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Ensure restrictive owner policies remain (they are permissive, so admin bypasses via admin_all)
-- No change to companies_public_read, companies_owner_* — they remain

-- Contractors
drop policy if exists "contractors_admin_all" on public.contractors;
create policy "contractors_admin_all" on public.contractors for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Categories
drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "categories_admin_read" on public.categories;
create policy "categories_admin_read" on public.categories for select to authenticated using (public.is_admin());

-- Locations
drop policy if exists "locations_admin_write" on public.locations;
create policy "locations_admin_write" on public.locations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Requirements
drop policy if exists "requirements_admin_all" on public.requirements;
create policy "requirements_admin_all" on public.requirements for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Enquiries
drop policy if exists "enquiries_admin_all" on public.enquiries;
create policy "enquiries_admin_all" on public.enquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profile claims
drop policy if exists "profile_claims_admin_all" on public.profile_claims;
create policy "profile_claims_admin_all" on public.profile_claims for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Notifications
drop policy if exists "notifications_admin_all" on public.notifications;
create policy "notifications_admin_all" on public.notifications for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Contractor categories
drop policy if exists "contractor_categories_admin_all" on public.contractor_categories;
create policy "contractor_categories_admin_all" on public.contractor_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Company categories
drop policy if exists "company_categories_admin_all" on public.company_categories;
create policy "company_categories_admin_all" on public.company_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- Ensure no anon write (already ensured by 002, but re-assert: no anon INSERT/UPDATE/DELETE policies exist)
-- This migration does not add any anon write policies.
-- ============================================================================
-- RLS remains enabled on all 11 tables; no table is made publicly writable.

-- WorkBridge Migration: 004 API Grants
-- Purpose: Grant minimum PostgreSQL table privileges to anon/authenticated so existing RLS policies can take effect.
-- Context: After 001+002+003, `GET /api/supabase-health` (anon) failed with "permission denied for table categories"
--          because RLS was enabled but no GRANT SELECT had been given to the API roles.
--          In Postgres, RLS is a second layer; the role must first have TABLE privilege via GRANT, then RLS decides row visibility.
--          This migration adds explicit, minimal GRANTs without weakening RLS or exposing private data.

-- ============================================================================
-- Schema usage (required before any table access)
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- ============================================================================
-- Sequences (for PK defaults if any future tables use serial/identity)
-- gen_random_uuid() does not need sequences, but future tables might.
-- Grant minimal usage so INSERTs with default ids can work.
-- ============================================================================
grant usage, select on all sequences in schema public to anon, authenticated;
-- Ensure future sequences also get privileges
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;

-- ============================================================================
-- Public-readable tables: anon gets SELECT only (RLS limits rows to active/published)
-- ============================================================================
-- categories: public read where is_active = true (policy: categories_public_read)
grant select on table public.categories to anon, authenticated;

-- locations: public read where true (policy: locations_public_read)
grant select on table public.locations to anon, authenticated;

-- companies: public read where status = 'active' (policy: companies_public_read)
grant select on table public.companies to anon, authenticated;

-- contractors: public read where status = 'active' (policy: contractors_public_read)
grant select on table public.contractors to anon, authenticated;

-- contractor_categories / company_categories: public read where true (junction mappings)
grant select on table public.contractor_categories to anon, authenticated;
grant select on table public.company_categories to anon, authenticated;

-- requirements: public read where status = 'published' OR owner/admin (policy: requirements_public_read)
grant select on table public.requirements to anon, authenticated;

-- ============================================================================
-- Authenticated write privileges: only where existing RLS policies allow INSERT/UPDATE/DELETE
-- RLS remains the gate; GRANT just enables the SQL operation to reach RLS.
-- ============================================================================

-- profiles: authenticated users insert own (id=auth.uid()), update own, admin all
grant select, insert, update, delete on table public.profiles to authenticated;

-- categories: authenticated admin write (categories_admin_write FOR ALL)
-- (anon already has SELECT above; authenticated needs write)
grant insert, update, delete on table public.categories to authenticated;

-- locations: authenticated admin write
grant insert, update, delete on table public.locations to authenticated;

-- companies: authenticated owners insert/update, admin all
grant insert, update, delete on table public.companies to authenticated;

-- contractors: same as companies
grant insert, update, delete on table public.contractors to authenticated;

-- contractor_categories / company_categories: owners/admin write (FOR ALL)
grant insert, update, delete on table public.contractor_categories to authenticated;
grant insert, update, delete on table public.company_categories to authenticated;

-- requirements: authenticated company owners insert/update/delete, admin all
grant insert, update, delete on table public.requirements to authenticated;

-- enquiries: private, authenticated only (select involved, insert authenticated, update involved, admin all)
-- No anon grant at all
grant select, insert, update, delete on table public.enquiries to authenticated;

-- profile_claims: private, authenticated claimant/admin only
grant select, insert, update, delete on table public.profile_claims to authenticated;

-- notifications: private, authenticated user/admin only
grant select, insert, update, delete on table public.notifications to authenticated;

-- ============================================================================
-- Functions: ensure anon/authenticated can execute RLS helper functions
-- (SECURITY DEFINER functions still need EXECUTE privilege to be called in policies)
-- ============================================================================
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_company_owner(uuid) to anon, authenticated;
grant execute on function public.is_contractor_owner(uuid) to anon, authenticated;

-- ============================================================================
-- Default privileges for future tables created by owner (postgres)
-- Ensures new application tables automatically get correct API grants without manual patch.
-- Keeps RLS as primary authorization; grants are still minimal.
-- ============================================================================
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- ============================================================================
-- Verification notes (do not change RLS):
-- - RLS remains ENABLED on all 11 tables (set in 002).
-- - Existing 40 policies unchanged; they now have underlying GRANTs to be effective.
-- - anon can never INSERT/UPDATE/DELETE (no such grants), and cannot SELECT private tables (profiles, enquiries, profile_claims, notifications).
-- - authenticated cannot bypass RLS; e.g., anon SELECT on companies still limited to status='active' by policy.
-- ============================================================================

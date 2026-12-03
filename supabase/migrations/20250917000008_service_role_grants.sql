-- WorkBridge Migration: 008 Service Role Grants
-- Purpose: Ensure service_role (used by supabase.auth.admin and server-side service client) has full table privileges
-- Previously, 004 and 007 granted to anon/authenticated but service_role had only REFERENCES/TRIGGER/TRUNCATE,
-- causing "permission denied for table profiles" when using service_role client (e.g., admin user creation via Dashboard).

grant usage on schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

grant all on table public.profiles to service_role;
grant all on table public.companies to service_role;
grant all on table public.contractors to service_role;
grant all on table public.categories to service_role;
grant all on table public.locations to service_role;
grant all on table public.requirements to service_role;
grant all on table public.enquiries to service_role;
grant all on table public.profile_claims to service_role;
grant all on table public.notifications to service_role;
grant all on table public.contractor_categories to service_role;
grant all on table public.company_categories to service_role;

alter default privileges in schema public grant all on tables to service_role;

grant execute on function public.is_admin() to service_role;
grant execute on function public.is_company_owner(uuid) to service_role;
grant execute on function public.is_contractor_owner(uuid) to service_role;
grant execute on function public.handle_new_user() to service_role;

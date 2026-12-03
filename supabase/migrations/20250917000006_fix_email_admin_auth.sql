-- WorkBridge Migration: 006 Fix email admin auth and phone nullability
-- Purpose: Allow Supabase Dashboard email/password admin creation without breaking phone OTP flow
-- Fixes "Database error creating new user" when adding email user via Dashboard

-- ============================================================================
-- 1. Make profiles.phone nullable (email admin has phone = NULL)
-- ============================================================================
-- Drop the old NOT NULL constraint on phone (if exists, safe to re-add as nullable)
alter table public.profiles alter column phone drop not null;

-- Drop old unique constraint on phone (was `phone text unique not null`)
-- The exact constraint name may be `profiles_phone_key`; use IF EXISTS for safety
alter table public.profiles drop constraint if exists profiles_phone_key;
drop index if exists profiles_phone_key;
drop index if exists idx_profiles_phone;

-- Recreate phone_format to allow NULL
alter table public.profiles drop constraint if exists phone_format;
alter table public.profiles add constraint phone_format check (
  phone is null or phone ~ '^\+?[0-9]{10,15}$' or phone ~ '^[6-9][0-9]{9}$'
);

-- Unique only where phone is not null (allows multiple NULLs for email admins, if we ever have more than one, but single admin will be enforced separately)
create unique index if not exists profiles_phone_unique_not_null on public.profiles (phone) where phone is not null;
create index if not exists idx_profiles_phone on public.profiles (phone);

-- ============================================================================
-- 2. Enforce exactly ONE admin (first admin can exist, second must fail)
-- ============================================================================
-- Use a partial unique index on a constant where role='admin' — only one row with role='admin' can exist
-- This is safer than a trigger and works even for service_role inserts
create unique index if not exists unique_single_admin on public.profiles ((role = 'admin'::user_role)) where role = 'admin';

-- ============================================================================
-- 3. Update handle_new_user() to support BOTH phone (company/contractor) and email (admin)
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  admin_count int;
begin
  -- Determine requested role from metadata, if any
  requested_role := nullif(btrim(coalesce(new.raw_user_meta_data->>'role', '')), '');

  -- Case 1: Email user (admin) — new.email present, phone is null/empty
  -- Supabase Dashboard "Add user" with email/password creates auth.users with email, no phone
  if new.email is not null and (new.phone is null or btrim(new.phone) = '') then
    -- For email users, only admin is meaningful in this project
    -- Allow admin if this is the first admin, or if creator is already admin, or if running as service_role (auth.uid() is null, e.g., Dashboard)
    if requested_role = 'admin' or requested_role is null then
      select count(*) into admin_count from public.profiles where role = 'admin';
      if admin_count = 0 then
        requested_role := 'admin';
      elsif public.is_admin() or auth.uid() is null then
        -- service_role or existing admin can create another admin, but unique_single_admin will block second one
        -- So we allow the attempt; the unique index will enforce single admin
        requested_role := coalesce(requested_role, 'admin');
        if requested_role != 'admin' then
          requested_role := 'admin';
        end if;
      else
        -- Normal email signup without admin privilege should not become admin
        -- For safety, default email users without explicit admin request to admin only if no admins exist
        -- Otherwise, they would be company, but email users shouldn't be company in this project
        -- So we still set to admin for the very first user, otherwise company as fallback
        if admin_count = 0 then
          requested_role := 'admin';
        else
          requested_role := 'company';
        end if;
      end if;
    else
      -- If email user explicitly requested company/contractor (unlikely), respect it but never auto-admin
      if requested_role not in ('company', 'contractor', 'admin') then
        requested_role := 'company';
      end if;
    end if;
  else
    -- Case 2: Phone user (company/contractor) — existing behavior preserved
    if requested_role is null or requested_role = '' then
      requested_role := 'company';
    end if;
    if requested_role not in ('company', 'contractor') then
      -- Never allow phone users to become admin via this path
      -- If someone tries to set role=admin via phone, coerce to company
      requested_role := 'company';
    end if;
  end if;

  -- Insert with proper null handling for phone (email admin has phone = NULL, not '')
  insert into public.profiles (id, phone, full_name, email, role)
  values (
    new.id,
    nullif(btrim(coalesce(new.phone, new.raw_user_meta_data->>'phone', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
    nullif(btrim(coalesce(new.email, new.raw_user_meta_data->>'email', '')), '')::citext,
    requested_role::user_role
  )
  on conflict (id) do update set
    -- For phone users, keep phone as is; for email users, keep email
    -- Do not overwrite role on conflict (preserve existing role, per spec)
    phone = coalesce(excluded.phone, public.profiles.phone),
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    updated_at = now();

  return new;
end;
$$;

-- Ensure the trigger still exists (it was created in 001, but ensure it points to new function)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. Keep existing enforce_profile_role_protection as is (from 005)
-- It already allows test phones to self-correct and blocks non-admin role changes
-- The new unique_single_admin index will provide the hard single-admin guarantee
-- even if someone bypasses the trigger via service_role
-- ============================================================================
-- No change to enforce_profile_role_protection needed; it already checks:
--   if new.role = 'admin' and not is_admin() and auth.uid() is not null then raise
-- For service_role (auth.uid() is null), first admin creation is allowed, second will be blocked by unique index

-- Verify: The first admin can be created via Dashboard, second attempt will fail with unique violation
-- Test with: insert into auth.users ... or via Dashboard Add user → then check profiles

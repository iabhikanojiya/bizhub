-- WorkBridge Migration: 009 Google OAuth role onboarding
-- Purpose: Google OAuth becomes the only sign-in method for Company and Contractor users.
--   * Signup establishes identity only. It never assigns a role, and never admin.
--   * A signed-in user without a role (profiles.role IS NULL) is routed to /onboarding,
--     where they choose company or contractor once.
--   * The admin role can only be granted from a trusted backend context
--     (SQL editor, migrations, service role) — never from a user session.
-- Forward-only and additive. Does not delete or rewrite users, profiles, business records
-- or profile_claims. Existing roles (including the existing admin) are preserved.
--
-- Replaces behaviour introduced in:
--   006 handle_new_user(): any email-bearing signup with no phone was treated as an admin
--       candidate. Google users always have an email and no phone, so the first Google user
--       would have become admin and every later Google signup would have failed on
--       unique_single_admin.
--   005 enforce_profile_role_protection(): hard-coded test phone numbers could switch roles.

-- ============================================================================
-- 1. profiles.role may be NULL until the user completes onboarding
-- ============================================================================
alter table public.profiles alter column role drop not null;

-- ============================================================================
-- 2. handle_new_user(): identity only, never a role
-- ============================================================================
-- Client-supplied metadata (raw_user_meta_data.role) is ignored on purpose.
-- Google supplies full_name / name and avatar_url / picture.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, full_name, email, avatar_url, role)
  values (
    new.id,
    nullif(btrim(coalesce(new.phone, '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), ''),
    nullif(btrim(coalesce(new.email, '')), '')::citext,
    nullif(btrim(coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')), ''),
    null
  )
  on conflict (id) do update set
    -- Never touch role on conflict
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    updated_at = now();

  return new;
end;
$$;

-- ============================================================================
-- 3. Role protection
-- ============================================================================
-- Rules for requests made with an end-user JWT (auth.uid() is not null):
--   * Nobody can set role = 'admin' (not even an existing admin, via the API).
--   * A user may set their OWN role exactly once, from NULL to company/contractor,
--     and only if their session was authenticated with Google.
--   * Admins may change non-admin roles.
--   * Any other role change is rejected.
-- Requests without an end-user JWT (SQL editor, migrations, service role, auth triggers)
-- are trusted backend contexts and may grant roles, including admin. anon has no
-- INSERT/UPDATE grant or policy on profiles, so it never reaches this trigger.
-- The unique_single_admin index (006) still limits the platform to one admin.
create or replace function public.enforce_profile_role_protection()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  via_google boolean := coalesce((auth.jwt() -> 'app_metadata' -> 'providers') ? 'google', false);
begin
  if auth.uid() is null then
    return new;
  end if;

  if TG_OP = 'INSERT' then
    if new.role = 'admin' then
      raise exception 'The admin role can only be granted by a trusted backend';
    end if;
    if new.role is not null and not public.is_admin() then
      raise exception 'Roles are assigned through onboarding';
    end if;
    return new;
  end if;

  if TG_OP = 'UPDATE' and new.role is distinct from old.role then
    if new.role = 'admin' then
      raise exception 'The admin role can only be granted by a trusted backend';
    end if;
    if public.is_admin() then
      return new;
    end if;
    if old.role is null
       and new.role in ('company', 'contractor')
       and new.id = auth.uid()
       and via_google then
      return new;
    end if;
    raise exception 'Only admins can change roles';
  end if;

  return new;
end;
$$;

-- Triggers profiles_role_protection / profiles_role_insert_protection (001) and
-- on_auth_user_created (006) already point at these functions; no trigger changes needed.

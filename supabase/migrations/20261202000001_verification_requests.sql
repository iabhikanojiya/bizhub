-- WorkBridge Migration: 012 Verification requests
--
-- Purpose
--   Owners can ask for verification; only admins can grant it.
--   1. companies / contractors get verification_requested_at and verification_note
--      (the admin's reason when a request is rejected — shown to the owner).
--   2. public.request_verification(p_gst) — the ONLY way an owner can change their own
--      verification_status, and only unverified -> pending, only with a complete profile.
--   3. The protected-fields triggers allow exactly that transition when it comes from
--      request_verification(); every other change to these fields remains admin-only.

begin;

alter table public.companies
  add column if not exists verification_requested_at timestamptz,
  add column if not exists verification_note text;

alter table public.contractors
  add column if not exists verification_requested_at timestamptz,
  add column if not exists verification_note text;

-- ----------------------------------------------------------------------------
-- Protected fields: allow the owner's request transition, nothing else
-- ----------------------------------------------------------------------------
create or replace function public.enforce_company_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  via_request boolean := coalesce(current_setting('wb.verification_request', true), '') = 'on';
begin
  if public.is_admin() then
    return new;
  end if;
  if TG_OP = 'UPDATE' then
    if new.verification_status is distinct from old.verification_status
       and not (via_request and old.verification_status = 'unverified' and new.verification_status = 'pending') then
      raise exception 'Only admins can change verification_status';
    end if;
    if (new.verification_requested_at is distinct from old.verification_requested_at
        or new.verification_note is distinct from old.verification_note) and not via_request then
      raise exception 'Only admins can change verification details';
    end if;
    if new.claimed_by is distinct from old.claimed_by then
      raise exception 'Only admins or secure claim flow can change claimed_by';
    end if;
    if new.claimed_at is distinct from old.claimed_at then
      raise exception 'Only admins can change claimed_at';
    end if;
    if new.status is distinct from old.status and new.status = 'suspended' then
      raise exception 'Only admins can suspend';
    end if;
  end if;
  if TG_OP = 'INSERT' then
    if new.verification_status <> 'unverified' then
      raise exception 'New profiles start unverified';
    end if;
    if new.claimed_by is not null and new.claimed_by != auth.uid() then
      raise exception 'Cannot set claimed_by to another user';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.enforce_contractor_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  via_request boolean := coalesce(current_setting('wb.verification_request', true), '') = 'on';
begin
  if public.is_admin() then
    return new;
  end if;
  if TG_OP = 'UPDATE' then
    if new.verification_status is distinct from old.verification_status
       and not (via_request and old.verification_status = 'unverified' and new.verification_status = 'pending') then
      raise exception 'Only admins can change verification_status';
    end if;
    if (new.verification_requested_at is distinct from old.verification_requested_at
        or new.verification_note is distinct from old.verification_note) and not via_request then
      raise exception 'Only admins can change verification details';
    end if;
    if new.claimed_by is distinct from old.claimed_by then
      raise exception 'Only admins or secure claim flow can change claimed_by';
    end if;
    if new.claimed_at is distinct from old.claimed_at then
      raise exception 'Only admins can change claimed_at';
    end if;
    if new.status is distinct from old.status and new.status = 'suspended' then
      raise exception 'Only admins can suspend';
    end if;
  end if;
  if TG_OP = 'INSERT' then
    if new.verification_status <> 'unverified' then
      raise exception 'New profiles start unverified';
    end if;
    if new.claimed_by is not null and new.claimed_by != auth.uid() then
      raise exception 'Cannot set claimed_by to another user';
    end if;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Owner requests verification for their own listing
-- ----------------------------------------------------------------------------
create or replace function public.request_verification(p_gst text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_role user_role;
  gst_clean text := nullif(upper(btrim(coalesce(p_gst, ''))), '');
  current_status verification_status;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  select role into user_role from public.profiles where id = uid;
  if user_role is null or user_role not in ('company', 'contractor') then
    raise exception 'Only company and contractor accounts can request verification';
  end if;
  if not public.has_complete_profile(uid) then
    raise exception 'Complete your profile before requesting verification';
  end if;
  if gst_clean is not null and gst_clean !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$' then
    raise exception 'Enter a valid 15-character GSTIN';
  end if;

  if user_role = 'company' then
    select verification_status into current_status from public.companies where claimed_by = uid limit 1;
  else
    select verification_status into current_status from public.contractors where claimed_by = uid limit 1;
  end if;
  if current_status is null then
    raise exception 'No business listing found';
  end if;
  if current_status <> 'unverified' then
    return current_status::text; -- already pending or verified: nothing to do
  end if;

  perform set_config('wb.verification_request', 'on', true);
  if user_role = 'company' then
    update public.companies
      set verification_status = 'pending',
          verification_requested_at = now(),
          verification_note = null,
          gst = coalesce(gst_clean, gst)
      where claimed_by = uid;
  else
    update public.contractors
      set verification_status = 'pending',
          verification_requested_at = now(),
          verification_note = null,
          gst = coalesce(gst_clean, gst)
      where claimed_by = uid;
  end if;
  perform set_config('wb.verification_request', 'off', true);
  return 'pending';
end;
$$;

revoke all on function public.request_verification(text) from public;
grant execute on function public.request_verification(text) to authenticated;

-- ----------------------------------------------------------------------------
-- Data clean-up: "pending" means an owner asked for review. Team-listed profiles
-- (no owner) can't ask, so seed rows marked pending go back to unverified; the
-- admin verifies them directly. The protection triggers only exempt signed-in
-- admins, so they are paused for this one statement.
-- ----------------------------------------------------------------------------
alter table public.companies disable trigger companies_protected;
alter table public.contractors disable trigger contractors_protected;

update public.companies set verification_status = 'unverified'
  where claimed_by is null and verification_status = 'pending';
update public.contractors set verification_status = 'unverified'
  where claimed_by is null and verification_status = 'pending';

alter table public.companies enable trigger companies_protected;
alter table public.contractors enable trigger contractors_protected;

commit;

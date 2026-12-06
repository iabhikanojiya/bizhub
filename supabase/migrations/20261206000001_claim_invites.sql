-- BizHub Migration: Claim invite links for team-added contractor listings
--
-- The admin adds a contractor (claimed_by is NULL), generates a one-time link and
-- sends it to the real owner. When the owner opens the link and signs in with
-- Google, they become the owner of that existing listing instead of creating a
-- duplicate one during onboarding.
--
-- * Only a SHA-256 hash of each token is stored; the raw token is shown to the
--   admin once, when the link is generated.
-- * A link works once and expires after 14 days. Generating a new link for the
--   same listing cancels the earlier unused ones.
-- * Ownership moves only through redeem_claim_invite(); the contractor trigger
--   accepts the change only while that function runs, only from "no owner" to
--   the signed-in caller.

begin;

create table if not exists public.claim_invites (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  token_hash text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz
);
create index if not exists idx_claim_invites_contractor on public.claim_invites(contractor_id);

alter table public.claim_invites enable row level security;

-- Admin can read invites (history); every write goes through the functions below
drop policy if exists "claim_invites_admin_select" on public.claim_invites;
create policy "claim_invites_admin_select" on public.claim_invites
  for select to authenticated using (public.is_admin());

revoke all on public.claim_invites from anon, authenticated;
grant select on public.claim_invites to authenticated;
grant all on public.claim_invites to service_role;

create or replace function public.claim_token_hash(p_token text)
returns text
language sql
immutable
set search_path = public
as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- ----------------------------------------------------------------------------
-- Contractor protected fields: allow the claim-invite flow to set the owner
-- (same as 20261202000001_verification_requests.sql, plus the via_claim branch)
-- ----------------------------------------------------------------------------
create or replace function public.enforce_contractor_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  via_request boolean := coalesce(current_setting('wb.verification_request', true), '') = 'on';
  via_claim boolean := coalesce(current_setting('wb.claim_invite', true), '') = 'on';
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
    if new.claimed_by is distinct from old.claimed_by
       and not (via_claim and old.claimed_by is null and new.claimed_by = auth.uid()) then
      raise exception 'Only admins or secure claim flow can change claimed_by';
    end if;
    if new.claimed_at is distinct from old.claimed_at
       and not (via_claim and old.claimed_at is null and new.claimed_by = auth.uid()) then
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
-- Admin: generate a link for an unowned contractor. Returns the raw token.
-- ----------------------------------------------------------------------------
create or replace function public.create_contractor_claim_invite(p_contractor_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
  raw_token text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can create claim links';
  end if;

  select claimed_by into owner from public.contractors where id = p_contractor_id for update;
  if not found then
    raise exception 'Contractor not found';
  end if;
  if owner is not null then
    raise exception 'This listing already has an owner';
  end if;

  -- One live link per listing: cancel any earlier unused link
  update public.claim_invites
     set revoked_at = now()
   where contractor_id = p_contractor_id and used_at is null and revoked_at is null;

  -- 2 × gen_random_uuid() = 244 random bits, as 64 hex characters
  raw_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.claim_invites (contractor_id, token_hash, created_by, expires_at)
  values (p_contractor_id, public.claim_token_hash(raw_token), auth.uid(), now() + interval '14 days');

  return raw_token;
end;
$$;

-- ----------------------------------------------------------------------------
-- Anyone holding the link: what does it point to, and can it still be used?
-- status: valid | expired | used | revoked | taken | invalid
-- ----------------------------------------------------------------------------
create or replace function public.get_claim_invite(p_token text)
returns table (status text, contractor_id uuid, business_name text, city text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  inv public.claim_invites;
  ct public.contractors;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return query select 'invalid'::text, null::uuid, null::text, null::text;
    return;
  end if;

  select * into inv from public.claim_invites where token_hash = public.claim_token_hash(p_token);
  if not found then
    return query select 'invalid'::text, null::uuid, null::text, null::text;
    return;
  end if;

  select * into ct from public.contractors where id = inv.contractor_id;

  return query select
    case
      when inv.used_at is not null then 'used'
      when inv.revoked_at is not null then 'revoked'
      when inv.expires_at <= now() then 'expired'
      when ct.claimed_by is not null then 'taken'
      else 'valid'
    end,
    ct.id, ct.business_name, ct.city;
end;
$$;

-- ----------------------------------------------------------------------------
-- Signed-in owner: take over the listing the link points to.
-- Returns: claimed | invalid | expired | used | revoked | taken | already_owner | wrong_role
-- ----------------------------------------------------------------------------
create or replace function public.redeem_claim_invite(p_token text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inv public.claim_invites;
  owner uuid;
  my_role user_role;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return 'invalid';
  end if;

  select * into inv from public.claim_invites
   where token_hash = public.claim_token_hash(p_token)
   for update;
  if not found then return 'invalid'; end if;
  if inv.used_at is not null then return 'used'; end if;
  if inv.revoked_at is not null then return 'revoked'; end if;
  if inv.expires_at <= now() then return 'expired'; end if;

  select claimed_by into owner from public.contractors where id = inv.contractor_id for update;
  if owner is not null then return 'taken'; end if;

  select role into my_role from public.profiles where id = uid;
  if my_role is not null and my_role <> 'contractor' then
    return 'wrong_role';
  end if;
  if exists (select 1 from public.contractors where claimed_by = uid)
     or exists (select 1 from public.companies where claimed_by = uid) then
    return 'already_owner';
  end if;

  -- New account: becomes a contractor (role trigger still requires a Google session)
  if my_role is null then
    update public.profiles set role = 'contractor' where id = uid;
  end if;

  perform set_config('wb.claim_invite', 'on', true);
  update public.contractors
     set claimed_by = uid, claimed_at = now()
   where id = inv.contractor_id;
  perform set_config('wb.claim_invite', 'off', true);

  update public.claim_invites set used_at = now(), used_by = uid where id = inv.id;

  return 'claimed';
end;
$$;

revoke execute on function public.create_contractor_claim_invite(uuid) from public, anon;
revoke execute on function public.redeem_claim_invite(text) from public, anon;
revoke execute on function public.get_claim_invite(text) from public;
grant execute on function public.create_contractor_claim_invite(uuid) to authenticated;
grant execute on function public.redeem_claim_invite(text) to authenticated;
grant execute on function public.get_claim_invite(text) to anon, authenticated;

commit;

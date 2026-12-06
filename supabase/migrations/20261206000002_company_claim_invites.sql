-- BizHub Migration: Claim invite links for team-added company listings too
--
-- Extends 20261206000001_claim_invites.sql: an invite now points at either a
-- contractor or a company. The owner who redeems it becomes a contractor or a
-- company account to match the listing.

begin;

alter table public.claim_invites alter column contractor_id drop not null;
alter table public.claim_invites
  add column if not exists company_id uuid references public.companies(id) on delete cascade;
alter table public.claim_invites drop constraint if exists claim_invites_one_target;
alter table public.claim_invites
  add constraint claim_invites_one_target check (num_nonnulls(contractor_id, company_id) = 1);
create index if not exists idx_claim_invites_company on public.claim_invites(company_id);

-- ----------------------------------------------------------------------------
-- Company protected fields: allow the claim-invite flow to set the owner
-- (same as 20261202000001_verification_requests.sql, plus the via_claim branch)
-- ----------------------------------------------------------------------------
create or replace function public.enforce_company_protected_fields()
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
-- Admin: generate a link for an unowned company. Returns the raw token.
-- ----------------------------------------------------------------------------
create or replace function public.create_company_claim_invite(p_company_id uuid)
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

  select claimed_by into owner from public.companies where id = p_company_id for update;
  if not found then
    raise exception 'Company not found';
  end if;
  if owner is not null then
    raise exception 'This listing already has an owner';
  end if;

  update public.claim_invites
     set revoked_at = now()
   where company_id = p_company_id and used_at is null and revoked_at is null;

  raw_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.claim_invites (company_id, token_hash, created_by, expires_at)
  values (p_company_id, public.claim_token_hash(raw_token), auth.uid(), now() + interval '14 days');

  return raw_token;
end;
$$;

-- ----------------------------------------------------------------------------
-- Link preview: now also says which kind of listing it is
-- status: valid | expired | used | revoked | taken | invalid
-- ----------------------------------------------------------------------------
drop function if exists public.get_claim_invite(text);
create function public.get_claim_invite(p_token text)
returns table (status text, kind text, listing_id uuid, business_name text, city text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  inv public.claim_invites;
  l_kind text;
  l_id uuid;
  l_name text;
  l_city text;
  l_owner uuid;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return query select 'invalid'::text, null::text, null::uuid, null::text, null::text;
    return;
  end if;

  select * into inv from public.claim_invites where token_hash = public.claim_token_hash(p_token);
  if not found then
    return query select 'invalid'::text, null::text, null::uuid, null::text, null::text;
    return;
  end if;

  if inv.company_id is not null then
    l_kind := 'company';
    select c.id, c.name, c.city, c.claimed_by into l_id, l_name, l_city, l_owner
      from public.companies c where c.id = inv.company_id;
  else
    l_kind := 'contractor';
    select ct.id, ct.business_name, ct.city, ct.claimed_by into l_id, l_name, l_city, l_owner
      from public.contractors ct where ct.id = inv.contractor_id;
  end if;

  return query select
    case
      when inv.used_at is not null then 'used'
      when inv.revoked_at is not null then 'revoked'
      when inv.expires_at <= now() then 'expired'
      when l_owner is not null then 'taken'
      else 'valid'
    end,
    l_kind, l_id, l_name, l_city;
end;
$$;

-- ----------------------------------------------------------------------------
-- Signed-in owner: take over the company or contractor the link points to.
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
  target_role user_role;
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

  if inv.company_id is not null then
    target_role := 'company';
    select claimed_by into owner from public.companies where id = inv.company_id for update;
  else
    target_role := 'contractor';
    select claimed_by into owner from public.contractors where id = inv.contractor_id for update;
  end if;
  if owner is not null then return 'taken'; end if;

  select role into my_role from public.profiles where id = uid;
  if my_role is not null and my_role <> target_role then
    return 'wrong_role';
  end if;
  if exists (select 1 from public.contractors where claimed_by = uid)
     or exists (select 1 from public.companies where claimed_by = uid) then
    return 'already_owner';
  end if;

  -- New account: gets the listing's account type (role trigger still requires a Google session)
  if my_role is null then
    update public.profiles set role = target_role where id = uid;
  end if;

  perform set_config('wb.claim_invite', 'on', true);
  if target_role = 'company' then
    update public.companies set claimed_by = uid, claimed_at = now() where id = inv.company_id;
  else
    update public.contractors set claimed_by = uid, claimed_at = now() where id = inv.contractor_id;
  end if;
  perform set_config('wb.claim_invite', 'off', true);

  update public.claim_invites set used_at = now(), used_by = uid where id = inv.id;

  return 'claimed';
end;
$$;

revoke execute on function public.create_company_claim_invite(uuid) from public, anon;
grant execute on function public.create_company_claim_invite(uuid) to authenticated;
revoke execute on function public.get_claim_invite(text) from public;
grant execute on function public.get_claim_invite(text) to anon, authenticated;

commit;

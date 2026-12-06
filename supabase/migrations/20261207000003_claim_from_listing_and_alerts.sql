-- BizHub Migration: Claim from the listing page + admin alerts
--
-- 1. "Is this your business? Claim this listing" on public company/contractor
--    pages. A brand-new Google account can send the request straight away: it
--    becomes a company/contractor account matching the listing (before, only
--    users who had picked an account type during onboarding could request).
-- 2. Admin alerts in the notification bell:
--      * a new claim request is waiting       → links to Admin → Claim requests
--      * an owner used a claim link            → links to the listing's admin page

begin;

-- 1 ---------------------------------------------------------------------------
create or replace function public.request_listing_claim(p_kind text, p_listing_id uuid, p_phone text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  my_role user_role;
  owner uuid;
  phone_clean text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  claim_id uuid;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  if p_kind not in ('company', 'contractor') then
    raise exception 'Unknown listing type';
  end if;
  select role into my_role from public.profiles where id = uid;
  if my_role is not null and my_role::text <> p_kind then
    raise exception 'Your account type doesn''t match this listing';
  end if;
  if exists (select 1 from public.contractors where claimed_by = uid)
     or exists (select 1 from public.companies where claimed_by = uid) then
    raise exception 'Your account already has a business listing';
  end if;
  if phone_clean ~ '^[6-9][0-9]{9}$' then
    phone_clean := '+91' || phone_clean;
  end if;
  if phone_clean !~ '^\+?[0-9]{10,15}$' then
    raise exception 'Enter a valid 10-digit mobile number';
  end if;

  if p_kind = 'company' then
    select claimed_by into owner from public.companies where id = p_listing_id;
  else
    select claimed_by into owner from public.contractors where id = p_listing_id;
  end if;
  if not found then
    raise exception 'Listing not found';
  end if;
  if owner is not null then
    raise exception 'This business is already managed by another account';
  end if;

  -- New account claiming from a listing page: it becomes this kind of account
  -- (the role trigger still requires a Google session)
  if my_role is null then
    update public.profiles set role = p_kind::user_role where id = uid;
  end if;

  -- One open request per user
  update public.profile_claims
     set status = 'cancelled'
   where claimant_user_id = uid and status = 'pending'
     and not (profile_type::text = p_kind and profile_id = p_listing_id);

  select id into claim_id from public.profile_claims
   where claimant_user_id = uid and status = 'pending'
     and profile_type::text = p_kind and profile_id = p_listing_id;
  if claim_id is not null then
    update public.profile_claims set phone = phone_clean where id = claim_id;
    return claim_id;
  end if;

  insert into public.profile_claims (profile_type, profile_id, claimant_user_id, phone, status)
  values (p_kind::claim_profile_type, p_listing_id, uid, phone_clean, 'pending')
  returning id into claim_id;
  return claim_id;
end;
$$;

-- 2 ---------------------------------------------------------------------------
create or replace function public.notify_admins(p_title text, p_message text, p_entity_type notification_entity_type, p_entity_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
  select p.id, 'profile_claimed', p_title, p_message, p_entity_type, p_entity_id
    from public.profiles p
   where p.role = 'admin' and coalesce(p.is_active, true);
$$;
revoke execute on function public.notify_admins(text, text, notification_entity_type, uuid) from public, anon, authenticated;

create or replace function public.profile_claims_notify_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_name text;
begin
  if new.status <> 'pending' then
    return new;
  end if;
  if TG_OP = 'UPDATE' and old.status = 'pending' then
    return new;
  end if;
  if new.profile_type = 'company' then
    select name into listing_name from public.companies where id = new.profile_id;
  else
    select business_name into listing_name from public.contractors where id = new.profile_id;
  end if;
  perform public.notify_admins(
    'New claim request',
    coalesce(listing_name, 'A listing') || ': someone says it''s their business. Call ' || new.phone || ' to confirm.',
    'profile_claim', new.id
  );
  return new;
end;
$$;

drop trigger if exists profile_claims_notify_admin on public.profile_claims;
create trigger profile_claims_notify_admin
  after insert or update of status on public.profile_claims
  for each row execute function public.profile_claims_notify_admin();

create or replace function public.claim_invites_notify_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_name text;
begin
  if old.used_at is not null or new.used_at is null then
    return new;
  end if;
  if new.company_id is not null then
    select name into listing_name from public.companies where id = new.company_id;
    perform public.notify_admins('Claim link used', coalesce(listing_name, 'A company') || ' was claimed by its owner.', 'company', new.company_id);
  else
    select business_name into listing_name from public.contractors where id = new.contractor_id;
    perform public.notify_admins('Claim link used', coalesce(listing_name, 'A contractor') || ' was claimed by its owner.', 'contractor', new.contractor_id);
  end if;
  return new;
end;
$$;

drop trigger if exists claim_invites_notify_admin on public.claim_invites;
create trigger claim_invites_notify_admin
  after update of used_at on public.claim_invites
  for each row execute function public.claim_invites_notify_admin();

revoke execute on function public.profile_claims_notify_admin() from public, anon, authenticated;
revoke execute on function public.claim_invites_notify_admin() from public, anon, authenticated;

commit;

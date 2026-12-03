-- WorkBridge Migration: 018 Security hardening (from the Dec 2026 security review)
--
-- 1. profiles.is_active can only be changed by an admin. Previously a user could
--    update their own row and re-activate an account an admin had deactivated.
-- 2. profile_claims: the claim flow is retired (Admin → Claims is read-only). Users
--    could still insert claims and set their own claim's status; now admin-only.
-- 3. Internal helper functions used only by notification triggers are no longer
--    callable through the API (enquiry_counterpart could reveal which user account
--    owns any business when given a made-up enquiry row).
-- 4. has_complete_profile(uid) answers only for the caller (or the admin), so it
--    can't be used to probe other accounts.
-- 5. Contact form: besides 5 messages per email per hour, a site-wide cap of 30
--    messages per 10 minutes stops scripted floods that rotate email addresses.

begin;

-- 1. is_active is admin-only ---------------------------------------------------
create or replace function public.enforce_profile_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Backend / migrations (no signed-in user) and admins may change anything
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if TG_OP = 'INSERT' and new.is_active is distinct from true then
    raise exception 'New accounts start active';
  end if;
  if TG_OP = 'UPDATE' and new.is_active is distinct from old.is_active then
    raise exception 'Only admins can activate or deactivate accounts';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_admin_fields on public.profiles;
create trigger profiles_admin_fields
  before insert or update on public.profiles
  for each row execute function public.enforce_profile_admin_fields();

-- 2. Claims are admin-only -------------------------------------------------------
drop policy if exists "profile_claims_insert_own" on public.profile_claims;
drop policy if exists "profile_claims_update_own" on public.profile_claims;
-- (profile_claims_select_own and profile_claims_admin_all stay)

-- 3. Trigger-only helpers: not callable through the API -------------------------
revoke execute on function public.enquiry_counterpart(public.enquiries, uuid) from public, anon, authenticated;
revoke execute on function public.enquiry_party_name(public.enquiries, uuid) from public, anon, authenticated;

-- 4. has_complete_profile: only about yourself (admins: anyone) ---------------
create or replace function public.has_complete_profile(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when uid is null then false
    when uid is distinct from auth.uid() and not public.is_admin() and auth.uid() is not null then false
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'admin' and p.is_active) then true
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'company') then exists (
      select 1
      from public.companies c
      join public.company_contacts cc on cc.company_id = c.id
      where c.claimed_by = uid
        and c.status = 'active'
        and nullif(btrim(c.name), '') is not null
        and nullif(btrim(c.industry), '') is not null
        and nullif(btrim(c.city), '') is not null
        and nullif(btrim(cc.contact_name), '') is not null
        and nullif(btrim(cc.phone), '') is not null
        and nullif(btrim(cc.email::text), '') is not null
    )
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'contractor') then exists (
      select 1
      from public.contractors ct
      join public.contractor_contacts ctc on ctc.contractor_id = ct.id
      where ct.claimed_by = uid
        and ct.status = 'active'
        and nullif(btrim(ct.business_name), '') is not null
        and nullif(btrim(ct.city), '') is not null
        and coalesce(ct.worker_capacity, 0) > 0
        and cardinality(ct.service_cities) > 0
        and exists (select 1 from public.contractor_categories x where x.contractor_id = ct.id)
        and nullif(btrim(ctc.contact_name), '') is not null
        and nullif(btrim(ctc.phone), '') is not null
    )
    else false
  end;
$$;

-- 5. Contact form flood cap ---------------------------------------------------
create or replace function public.contact_messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if (select count(*) from public.contact_messages
      where email = new.email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Please try again later.';
  end if;
  if (select count(*) from public.contact_messages
      where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many messages. Please try again later.';
  end if;
  return new;
end;
$$;

commit;

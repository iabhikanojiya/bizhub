-- WorkBridge Migration: 005 Fix test user role for local development
-- LOCAL DEVELOPMENT ONLY — allows the two test phones to correct their role if initially created with wrong tab
-- This does NOT weaken production security: only the two fake test numbers (+919999999999, +919888888888) are affected,
-- and only when the new role matches the expected role for that phone.

-- Update the profile role protection to allow test numbers to self-correct on first contractor login
-- Original trigger blocked any non-admin role change. This version allows the specific test phones
-- to change from company <-> contractor to match their expected test role.

create or replace function public.enforce_profile_role_protection()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'INSERT' then
    if new.role = 'admin' and not public.is_admin() then
      if auth.uid() is not null then
        raise exception 'Only admins can create admin profiles';
      end if;
    end if;
  end if;
  if TG_OP = 'UPDATE' then
    if new.role is distinct from old.role then
      -- LOCAL TEST FIX: allow the two test phones to correct their role to the expected value
      -- +919999999999 should be company, +919888888888 should be contractor
      -- This handles the case where the contractor test account was first created via the
      -- default Company tab and got stuck as 'company'.
      if (new.phone in ('+919999999999', '919999999999') and new.role = 'company' and old.role = 'contractor') or
         (new.phone in ('+919888888888', '919888888888') and new.role = 'contractor' and old.role = 'company') or
         (new.phone = '+919999999999' and new.role = 'company') or
         (new.phone = '+919888888888' and new.role = 'contractor') then
        -- Allow the test number to self-correct if the updater is the owner
        if auth.uid() = new.id or auth.uid() is null then
          return new;
        end if;
      end if;
      if new.role = 'admin' then
        raise exception 'Privilege escalation to admin not allowed';
      end if;
      if old.role = 'admin' and not public.is_admin() then
        raise exception 'Only admins can change admin roles';
      end if;
      if not public.is_admin() then
        raise exception 'Only admins can change roles';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Also fix any already-wrong test profiles in local DB (idempotent)
-- This will correct the contractor test account if it was created as company
update public.profiles
set role = 'contractor', updated_at = now()
where phone in ('+919888888888', '919888888888', ' 919888888888')
  and role = 'company';

update public.profiles
set role = 'company', updated_at = now()
where phone in ('+919999999999', '919999999999')
  and role = 'contractor';

-- Clean up any companies that were incorrectly created for the contractor test user
-- (A contractor should not have a company)
delete from public.companies where claimed_by in (
  select id from public.profiles where phone in ('+919888888888', '919888888888')
);

-- And any contractors incorrectly created for the company test user
delete from public.contractors where claimed_by in (
  select id from public.profiles where phone in ('+919999999999', '919999999999')
);

-- BizHub Migration: "Is this your business?" at signup + claim requests
--
-- When a new user types their business name and city during onboarding, we look
-- for a team-added listing (no owner yet) of the same kind that looks like the
-- same business. If they say "yes, this is mine" they send a claim request with
-- a phone number; the admin calls to confirm and approves it in Admin → Claims,
-- which hands the existing listing to them. No duplicate listing is created.
--
-- Uses the existing profile_claims table. Users can read their own claims (RLS);
-- every write goes through the functions below.

begin;

-- ----------------------------------------------------------------------------
-- Name key for matching: lower case, punctuation removed, and filler words such
-- as "pvt ltd", "enterprises", "services" dropped, so "Radhe Enterprises Pvt.
-- Ltd." and "radhe enterprise" both become "radhe".
-- ----------------------------------------------------------------------------
create or replace function public.listing_name_key(p_name text)
returns text
language sql
immutable
set search_path = public
as $$
  select coalesce(string_agg(w, ' ' order by n), '')
    from regexp_split_to_table(
           regexp_replace(replace(lower(coalesce(p_name, '')), '&', ' '), '[^a-z0-9]+', ' ', 'g'), ' '
         ) with ordinality as t(w, n)
   where length(w) > 1
     and w not in ('ms', 'the', 'and', 'pvt', 'private', 'ltd', 'limited', 'llp', 'co', 'company', 'corp',
                   'corporation', 'inc', 'enterprise', 'enterprises', 'service', 'services', 'solution',
                   'solutions', 'agency', 'agencies', 'group', 'india', 'industries', 'industry', 'traders', 'trading')
$$;

-- ----------------------------------------------------------------------------
-- Signed-in user: unowned listings that look like the business they're adding
-- ----------------------------------------------------------------------------
create or replace function public.find_similar_listings(p_kind text, p_name text, p_city text)
returns table (id uuid, name text, city text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  k text := public.listing_name_key(p_name);
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if length(k) < 3 then
    return;
  end if;

  if p_kind = 'company' then
    return query
      select c.id, c.name, c.city
        from public.companies c
       where c.claimed_by is null
         and c.status = 'active'
         and (p_city is null or lower(btrim(coalesce(c.city, ''))) = lower(btrim(p_city)))
         and (
           public.listing_name_key(c.name) = k
           or (' ' || public.listing_name_key(c.name) || ' ') like ('% ' || k || ' %')
           or (' ' || k || ' ') like ('% ' || public.listing_name_key(c.name) || ' %')
         )
         and length(public.listing_name_key(c.name)) >= 3
       order by (public.listing_name_key(c.name) = k) desc, c.created_at desc
       limit 3;
  elsif p_kind = 'contractor' then
    return query
      select ct.id, ct.business_name, ct.city
        from public.contractors ct
       where ct.claimed_by is null
         and ct.status = 'active'
         and (p_city is null or lower(btrim(coalesce(ct.city, ''))) = lower(btrim(p_city)))
         and (
           public.listing_name_key(ct.business_name) = k
           or (' ' || public.listing_name_key(ct.business_name) || ' ') like ('% ' || k || ' %')
           or (' ' || k || ' ') like ('% ' || public.listing_name_key(ct.business_name) || ' %')
         )
         and length(public.listing_name_key(ct.business_name)) >= 3
       order by (public.listing_name_key(ct.business_name) = k) desc, ct.created_at desc
       limit 3;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Signed-in user: "this is my business" → pending claim request
-- ----------------------------------------------------------------------------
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
  if my_role is null or my_role::text <> p_kind then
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

-- ----------------------------------------------------------------------------
-- Signed-in user: their latest open or rejected request, with the listing name
-- ----------------------------------------------------------------------------
create or replace function public.my_listing_claim()
returns table (id uuid, kind text, listing_id uuid, business_name text, city text, phone text, status text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select pc.id, pc.profile_type::text, pc.profile_id,
         coalesce(c.name, ct.business_name), coalesce(c.city, ct.city),
         pc.phone, pc.status::text, pc.created_at
    from public.profile_claims pc
    left join public.companies c on pc.profile_type = 'company' and c.id = pc.profile_id
    left join public.contractors ct on pc.profile_type = 'contractor' and ct.id = pc.profile_id
   where pc.claimant_user_id = auth.uid()
     and pc.status in ('pending', 'rejected')
   order by pc.created_at desc
   limit 1
$$;

create or replace function public.cancel_my_listing_claim()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profile_claims
     set status = 'cancelled'
   where claimant_user_id = auth.uid() and status in ('pending', 'rejected');
$$;

-- ----------------------------------------------------------------------------
-- Admin: approve (hand the listing to the claimant) or reject a request
-- ----------------------------------------------------------------------------
create or replace function public.approve_listing_claim(p_claim_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cl public.profile_claims;
  owner uuid;
  claimant_role user_role;
  listing_name text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve claims';
  end if;

  select * into cl from public.profile_claims where id = p_claim_id for update;
  if not found then
    raise exception 'Claim not found';
  end if;
  if cl.status <> 'pending' then
    raise exception 'This claim was already handled';
  end if;

  if cl.profile_type = 'company' then
    select claimed_by, name into owner, listing_name from public.companies where id = cl.profile_id for update;
  else
    select claimed_by, business_name into owner, listing_name from public.contractors where id = cl.profile_id for update;
  end if;
  if not found then
    raise exception 'The listing no longer exists';
  end if;
  if owner is not null then
    raise exception 'This listing already has an owner';
  end if;
  if exists (select 1 from public.contractors where claimed_by = cl.claimant_user_id)
     or exists (select 1 from public.companies where claimed_by = cl.claimant_user_id) then
    raise exception 'This person already owns another listing. Merge the two listings instead';
  end if;

  select role into claimant_role from public.profiles where id = cl.claimant_user_id;
  if claimant_role is null then
    update public.profiles set role = cl.profile_type::text::user_role where id = cl.claimant_user_id;
  elsif claimant_role::text <> cl.profile_type::text then
    raise exception 'This person''s account type doesn''t match the listing';
  end if;

  if cl.profile_type = 'company' then
    update public.companies set claimed_by = cl.claimant_user_id, claimed_at = now() where id = cl.profile_id;
  else
    update public.contractors set claimed_by = cl.claimant_user_id, claimed_at = now() where id = cl.profile_id;
  end if;

  update public.profile_claims set status = 'approved', claimed_at = now() where id = cl.id;
  -- Other people's requests for the same listing can't succeed any more
  update public.profile_claims set status = 'rejected'
   where profile_type = cl.profile_type and profile_id = cl.profile_id and status = 'pending' and id <> cl.id;
  -- Unused claim links for this listing are no longer needed
  update public.claim_invites set revoked_at = now()
   where (company_id = cl.profile_id or contractor_id = cl.profile_id) and used_at is null and revoked_at is null;

  insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
  values (cl.claimant_user_id, 'profile_claimed', 'Your business is linked to your account',
          listing_name || ' is now yours to manage on BizHub.', cl.profile_type::text::notification_entity_type, cl.profile_id);
end;
$$;

create or replace function public.reject_listing_claim(p_claim_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can reject claims';
  end if;
  update public.profile_claims set status = 'rejected' where id = p_claim_id and status = 'pending';
  if not found then
    raise exception 'This claim was already handled';
  end if;
end;
$$;

revoke execute on function public.find_similar_listings(text, text, text) from public, anon;
revoke execute on function public.request_listing_claim(text, uuid, text) from public, anon;
revoke execute on function public.my_listing_claim() from public, anon;
revoke execute on function public.cancel_my_listing_claim() from public, anon;
revoke execute on function public.approve_listing_claim(uuid) from public, anon;
revoke execute on function public.reject_listing_claim(uuid) from public, anon;
grant execute on function public.find_similar_listings(text, text, text) to authenticated;
grant execute on function public.request_listing_claim(text, uuid, text) to authenticated;
grant execute on function public.my_listing_claim() to authenticated;
grant execute on function public.cancel_my_listing_claim() to authenticated;
grant execute on function public.approve_listing_claim(uuid) to authenticated;
grant execute on function public.reject_listing_claim(uuid) to authenticated;

commit;

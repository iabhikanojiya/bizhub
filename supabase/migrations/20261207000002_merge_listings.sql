-- BizHub Migration: Merge an owner's own listing into the team-added duplicate
--
-- Case: the team listed "Radhe Enterprise"; the owner then signed up on their own
-- and created a second "Radhe Enterprises". The admin merges them:
--
--   * The TEAM listing survives (its id, public URL and history stay).
--   * The owner becomes its owner; their own listing is deleted afterwards.
--   * Details: what the owner entered wins; the team's details fill any gaps.
--   * Private contact, services/categories, enquiries, job posts, contact-view
--     history and notifications are moved over to the surviving listing.
--   * Verification keeps the better of the two (verified > pending > unverified).
--
-- Admin only. Runs in one transaction: it either fully happens or not at all.

begin;

create or replace function public.merge_listings(p_kind text, p_team_id uuid, p_owner_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_uid uuid;
  team_owner uuid;
  v_rank_team int;
  v_rank_own int;
begin
  if not public.is_admin() then
    raise exception 'Only admins can merge listings';
  end if;
  if p_team_id = p_owner_listing_id then
    raise exception 'Pick two different listings';
  end if;

  if p_kind = 'contractor' then
    -- Lock both rows
    select claimed_by into team_owner from public.contractors where id = p_team_id for update;
    if not found then raise exception 'Team listing not found'; end if;
    select claimed_by into owner_uid from public.contractors where id = p_owner_listing_id for update;
    if not found then raise exception 'Owner listing not found'; end if;
    if team_owner is not null then raise exception 'The team listing already has an owner'; end if;
    if owner_uid is null then raise exception 'The owner listing has no owner account'; end if;

    -- Details: owner's values win, team's fill the gaps
    update public.contractors t set
      business_name     = coalesce(nullif(btrim(o.business_name), ''), t.business_name),
      description       = coalesce(nullif(btrim(o.description), ''), t.description),
      logo_url          = coalesce(o.logo_url, t.logo_url),
      cover_image_url   = coalesce(o.cover_image_url, t.cover_image_url),
      website           = coalesce(nullif(btrim(o.website), ''), t.website),
      address           = coalesce(nullif(btrim(o.address), ''), t.address),
      city              = coalesce(nullif(btrim(o.city), ''), t.city),
      state             = coalesce(nullif(btrim(o.state), ''), t.state),
      pincode           = coalesce(nullif(btrim(o.pincode), ''), t.pincode),
      location_id       = coalesce(o.location_id, t.location_id),
      worker_capacity   = coalesce(o.worker_capacity, t.worker_capacity),
      experience_years  = coalesce(o.experience_years, t.experience_years),
      industries_served = case when cardinality(o.industries_served) > 0 then o.industries_served else t.industries_served end,
      gst               = coalesce(nullif(btrim(o.gst), ''), t.gst),
      service_cities    = case when cardinality(o.service_cities) > 0 then o.service_cities else t.service_cities end,
      banner_step_done  = o.banner_step_done or t.banner_step_done
    from public.contractors o
    where t.id = p_team_id and o.id = p_owner_listing_id;

    select case verification_status when 'verified' then 3 when 'pending' then 2 else 1 end into v_rank_team from public.contractors where id = p_team_id;
    select case verification_status when 'verified' then 3 when 'pending' then 2 else 1 end into v_rank_own from public.contractors where id = p_owner_listing_id;
    if v_rank_own > v_rank_team then
      update public.contractors t set
        verification_status = o.verification_status,
        verification_requested_at = o.verification_requested_at,
        verification_note = o.verification_note
      from public.contractors o
      where t.id = p_team_id and o.id = p_owner_listing_id;
    end if;

    -- Private contact: owner's values win
    insert into public.contractor_contacts (contractor_id, contact_name, phone, email)
    select p_team_id, o.contact_name, o.phone, o.email from public.contractor_contacts o where o.contractor_id = p_owner_listing_id
    on conflict (contractor_id) do update set
      contact_name = coalesce(nullif(btrim(excluded.contact_name), ''), contractor_contacts.contact_name),
      phone        = coalesce(excluded.phone, contractor_contacts.phone),
      email        = coalesce(excluded.email, contractor_contacts.email);

    -- Services: union
    insert into public.contractor_categories (contractor_id, category_id)
    select p_team_id, category_id from public.contractor_categories where contractor_id = p_owner_listing_id
    on conflict do nothing;

    -- Enquiries: the team listing's open direct enquiry from a company the owner
    -- already talks to is closed, so the owner's conversation is the one that stays open
    update public.enquiries t set status = 'closed'
     where t.contractor_id = p_team_id and t.requirement_id is null and t.status in ('new', 'contacted', 'in_progress')
       and exists (select 1 from public.enquiries o
                    where o.contractor_id = p_owner_listing_id and o.requirement_id is null
                      and o.company_id is not distinct from t.company_id and o.status in ('new', 'contacted', 'in_progress'));
    -- Same job post enquired from both listings: keep the owner's
    delete from public.enquiries t
     where t.contractor_id = p_team_id and t.requirement_id is not null
       and exists (select 1 from public.enquiries o where o.contractor_id = p_owner_listing_id and o.requirement_id = t.requirement_id);
    update public.enquiries set contractor_id = p_team_id where contractor_id = p_owner_listing_id;

    -- Contact-view history and notifications point at the surviving listing
    delete from public.contact_views v
     where v.target_kind = 'contractor' and v.target_id = p_owner_listing_id
       and exists (select 1 from public.contact_views k where k.viewer_id = v.viewer_id and k.target_kind = 'contractor' and k.target_id = p_team_id);
    update public.contact_views set target_id = p_team_id where target_kind = 'contractor' and target_id = p_owner_listing_id;
    update public.notifications set entity_id = p_team_id where entity_type = 'contractor' and entity_id = p_owner_listing_id;

    -- Hand over ownership (the unique owner index needs the old row released first), then remove the duplicate
    update public.contractors set claimed_by = null, claimed_at = null where id = p_owner_listing_id;
    update public.contractors set claimed_by = owner_uid, claimed_at = now() where id = p_team_id;
    delete from public.contractors where id = p_owner_listing_id;

  elsif p_kind = 'company' then
    select claimed_by into team_owner from public.companies where id = p_team_id for update;
    if not found then raise exception 'Team listing not found'; end if;
    select claimed_by into owner_uid from public.companies where id = p_owner_listing_id for update;
    if not found then raise exception 'Owner listing not found'; end if;
    if team_owner is not null then raise exception 'The team listing already has an owner'; end if;
    if owner_uid is null then raise exception 'The owner listing has no owner account'; end if;

    update public.companies t set
      name             = coalesce(nullif(btrim(o.name), ''), t.name),
      description      = coalesce(nullif(btrim(o.description), ''), t.description),
      logo_url         = coalesce(o.logo_url, t.logo_url),
      cover_image_url  = coalesce(o.cover_image_url, t.cover_image_url),
      website          = coalesce(nullif(btrim(o.website), ''), t.website),
      address          = coalesce(nullif(btrim(o.address), ''), t.address),
      city             = coalesce(nullif(btrim(o.city), ''), t.city),
      state            = coalesce(nullif(btrim(o.state), ''), t.state),
      pincode          = coalesce(nullif(btrim(o.pincode), ''), t.pincode),
      location_id      = coalesce(o.location_id, t.location_id),
      industry         = coalesce(nullif(btrim(o.industry), ''), t.industry),
      employee_count   = coalesce(nullif(btrim(o.employee_count), ''), t.employee_count),
      gst              = coalesce(nullif(btrim(o.gst), ''), t.gst),
      banner_step_done = o.banner_step_done or t.banner_step_done
    from public.companies o
    where t.id = p_team_id and o.id = p_owner_listing_id;

    select case verification_status when 'verified' then 3 when 'pending' then 2 else 1 end into v_rank_team from public.companies where id = p_team_id;
    select case verification_status when 'verified' then 3 when 'pending' then 2 else 1 end into v_rank_own from public.companies where id = p_owner_listing_id;
    if v_rank_own > v_rank_team then
      update public.companies t set
        verification_status = o.verification_status,
        verification_requested_at = o.verification_requested_at,
        verification_note = o.verification_note
      from public.companies o
      where t.id = p_team_id and o.id = p_owner_listing_id;
    end if;

    insert into public.company_contacts (company_id, contact_name, phone, email)
    select p_team_id, o.contact_name, o.phone, o.email from public.company_contacts o where o.company_id = p_owner_listing_id
    on conflict (company_id) do update set
      contact_name = coalesce(nullif(btrim(excluded.contact_name), ''), company_contacts.contact_name),
      phone        = coalesce(excluded.phone, company_contacts.phone),
      email        = coalesce(excluded.email, company_contacts.email);

    insert into public.company_categories (company_id, category_id)
    select p_team_id, category_id from public.company_categories where company_id = p_owner_listing_id
    on conflict do nothing;

    -- Job posts move with the company
    update public.requirements set company_id = p_team_id where company_id = p_owner_listing_id;

    update public.enquiries t set status = 'closed'
     where t.company_id = p_team_id and t.requirement_id is null and t.status in ('new', 'contacted', 'in_progress')
       and exists (select 1 from public.enquiries o
                    where o.company_id = p_owner_listing_id and o.requirement_id is null
                      and o.contractor_id is not distinct from t.contractor_id and o.status in ('new', 'contacted', 'in_progress'));
    update public.enquiries set company_id = p_team_id where company_id = p_owner_listing_id;

    delete from public.contact_views v
     where v.target_kind = 'company' and v.target_id = p_owner_listing_id
       and exists (select 1 from public.contact_views k where k.viewer_id = v.viewer_id and k.target_kind = 'company' and k.target_id = p_team_id);
    update public.contact_views set target_id = p_team_id where target_kind = 'company' and target_id = p_owner_listing_id;
    update public.notifications set entity_id = p_team_id where entity_type = 'company' and entity_id = p_owner_listing_id;

    update public.companies set claimed_by = null, claimed_at = null where id = p_owner_listing_id;
    update public.companies set claimed_by = owner_uid, claimed_at = now() where id = p_team_id;
    delete from public.companies where id = p_owner_listing_id;

  else
    raise exception 'Unknown listing type';
  end if;

  -- The team listing now has an owner: open links and requests for it are done
  update public.claim_invites set revoked_at = now()
   where (company_id = p_team_id or contractor_id = p_team_id) and used_at is null and revoked_at is null;
  update public.profile_claims set status = 'approved', claimed_at = now()
   where profile_id = p_team_id and claimant_user_id = owner_uid and status = 'pending';
  update public.profile_claims set status = 'rejected'
   where profile_id = p_team_id and claimant_user_id <> owner_uid and status = 'pending';
  update public.profile_claims set status = 'cancelled'
   where profile_id = p_owner_listing_id and status = 'pending';
end;
$$;

revoke execute on function public.merge_listings(text, uuid, uuid) from public, anon;
grant execute on function public.merge_listings(text, uuid, uuid) to authenticated;

commit;

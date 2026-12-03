-- WorkBridge Migration: 010 One listing per owner
-- Purpose: a user can own at most one company listing and at most one contractor listing.
--   Onboarding checks for an existing listing first; these unique partial indexes are the
--   final safeguard against repeated or concurrent submissions.
-- Forward-only. Never deletes, merges or reassigns records. If duplicate owners already
-- exist, the migration aborts before creating anything and lists the affected rows.
-- Admin-created listings (claimed_by IS NULL) are unaffected: NULLs are excluded.

-- ============================================================================
-- 1. Refuse to run if any owner already has more than one listing
-- ============================================================================
do $$
declare
  company_dupes text;
  contractor_dupes text;
begin
  select string_agg(format('owner %s -> companies %s', claimed_by, ids), E'\n')
    into company_dupes
  from (
    select claimed_by, string_agg(id::text, ', ' order by created_at) as ids
    from public.companies
    where claimed_by is not null
    group by claimed_by
    having count(*) > 1
  ) d;

  select string_agg(format('owner %s -> contractors %s', claimed_by, ids), E'\n')
    into contractor_dupes
  from (
    select claimed_by, string_agg(id::text, ', ' order by created_at) as ids
    from public.contractors
    where claimed_by is not null
    group by claimed_by
    having count(*) > 1
  ) d;

  if company_dupes is not null or contractor_dupes is not null then
    raise exception 'Duplicate listing owners found; nothing was changed. Resolve these rows (oldest listed first) and re-run:%',
      E'\n' || concat_ws(E'\n', company_dupes, contractor_dupes);
  end if;
end;
$$;

-- ============================================================================
-- 2. Unique owner per table (non-null only)
-- ============================================================================
create unique index if not exists companies_claimed_by_unique
  on public.companies (claimed_by)
  where claimed_by is not null;

create unique index if not exists contractors_claimed_by_unique
  on public.contractors (claimed_by)
  where claimed_by is not null;

-- The existing non-unique idx_companies_claimed_by / idx_contractors_claimed_by (001)
-- are left in place; they are redundant with these indexes but harmless.

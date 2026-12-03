-- WorkBridge Migration: 013 Remove sample (seed) businesses
--
-- Deletes the demo companies and contractors inserted by 20250917000003_seed.sql.
-- A row is removed only if BOTH are true:
--   * its slug is one of the seeded sample slugs, and
--   * it has no owner (claimed_by is null) — anything a real user signed up with is kept.
-- Their job posts, contacts, service links and enquiries are removed by the existing
-- ON DELETE CASCADE foreign keys. Categories and locations are kept.

begin;

delete from public.companies
where claimed_by is null
  and slug in (
    'shree-balaji-foods',
    'precision-auto-components',
    'nova-textiles-processors',
    'citykart-warehousing',
    'malwa-agro-processors',
    'kovai-engineering-works'
  );

delete from public.contractors
where claimed_by is null
  and slug in (
    'shakti-workforce-services',
    'national-facility-security',
    'apex-manpower-link',
    'ganesh-electrical-works',
    'swastik-logistics-crew'
  );

commit;

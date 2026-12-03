-- WorkBridge Migration: 003 Seed Data (Development)
-- Fictional data only — no real PII. Safe to run in dev.
-- Run after 001 and 002. Idempotent with ON CONFLICT.

-- ============================================================================
-- Categories (matches src/lib/constants.ts)
-- ============================================================================
insert into public.categories (name, slug, description, icon, sort_order, is_active)
values
  ('Manpower Supply', 'manpower-supply', 'Factory staffing, warehouse workers and production manpower.', 'Users', 1, true),
  ('Loading & Unloading', 'loading-unloading', 'Loading, unloading and material handling gangs.', 'Forklift', 2, true),
  ('Packing & Packaging', 'packing', 'Packing, packaging and dispatch helpers.', 'Package', 3, true),
  ('Housekeeping & Facility', 'housekeeping', 'Commercial and industrial housekeeping.', 'Sparkles', 4, true),
  ('Security Services', 'security', 'Security guards and industrial security.', 'ShieldCheck', 5, true),
  ('Machine Operation', 'machine-operation', 'Machine operators, helpers and technicians.', 'Cog', 6, true),
  ('Logistics & Transport', 'logistics', 'Employee transport and goods movement.', 'Truck', 7, true),
  ('Construction Labour', 'construction', 'Construction labour and civil helper gangs.', 'HardHat', 8, true),
  ('Electrical Work', 'electrical', 'Electrical contractors and maintenance.', 'Zap', 9, true),
  ('Canteen & Catering', 'catering', 'Canteen and catering operations.', 'UtensilsCrossed', 10, true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active,
  updated_at = now();

-- ============================================================================
-- Locations (matches src/lib/constants.ts LOCATIONS)
-- ============================================================================
insert into public.locations (city, state, country)
values
  ('Mumbai', 'Maharashtra', 'India'),
  ('Pune', 'Maharashtra', 'India'),
  ('Ahmedabad', 'Gujarat', 'India'),
  ('Surat', 'Gujarat', 'India'),
  ('Vadodara', 'Gujarat', 'India'),
  ('Indore', 'Madhya Pradesh', 'India'),
  ('Jaipur', 'Rajasthan', 'India'),
  ('Delhi NCR', 'Delhi', 'India'),
  ('Bengaluru', 'Karnataka', 'India'),
  ('Chennai', 'Tamil Nadu', 'India'),
  ('Hyderabad', 'Telangana', 'India'),
  ('Coimbatore', 'Tamil Nadu', 'India'),
  ('Ludhiana', 'Punjab', 'India'),
  ('Kolkata', 'West Bengal', 'India')
on conflict do nothing;

-- ============================================================================
-- Companies (fictional, mirrors mock/companies.ts but with DB slugs)
-- ============================================================================
-- Note: We use ON CONFLICT (slug) and explicit slugs to keep demo deterministic.
insert into public.companies (name, slug, description, phone, industry, city, address, website, gst, status, verification_status, employee_count)
values
  ('Shree Balaji Foods Pvt. Ltd.', 'shree-balaji-foods', 'Mid-sized food processing unit in Vatva GIDC manufacturing snacks and ready mixes. Regularly engages contractors for packing, loading and housekeeping.', '+919000000011', 'Food Processing', 'Ahmedabad', 'Plot 42, Phase II, Vatva GIDC, Ahmedabad 382445', 'https://shreebalajifoods.example', '24AABCS1234F1Z5', 'active', 'pending', '200–500'),
  ('Precision Auto Components', 'precision-auto-components', 'Auto ancillary plant supplying sheet-metal parts to OEMs. Needs machine helpers, material handlers and dispatch support.', '+919000000012', 'Automotive', 'Pune', 'J-210, MIDC Bhosari, Pune 411026', 'https://precisionauto.example', '27AAECP5678G1Z2', 'active', 'pending', '100–200'),
  ('Nova Textiles & Processors', 'nova-textiles-processors', 'Composite textile processing house in Surat with dyeing and finishing lines. Seasonal demand for contract workers.', '+919000000013', 'Textiles', 'Surat', 'Plot 18, Sachin GIDC, Surat 394230', null, null, 'active', 'pending', '200–500'),
  ('CityKart Warehousing', 'citykart-warehousing', '3PL warehouse operator with 1.2 lakh sq ft across Bhiwandi and Pune. Ongoing need for loaders, pickers, packers.', '+919000000014', 'Warehouse & Logistics', 'Mumbai', 'Gala 7, Anjur Logistics Park, Bhiwandi 421302', 'https://citykartlogistics.example', null, 'active', 'pending', '100–200'),
  ('Malwa Agro Processors', 'malwa-agro-processors', 'Soybean and wheat processing plant near Indore. Requires loading gangs and cleaning crews.', '+919000000015', 'Food Processing', 'Indore', 'Sanwer Road Industrial Area, Indore 452015', null, null, 'active', 'unverified', '50–100'),
  ('Kovai Engineering Works', 'kovai-engineering-works', 'Pump and motor component manufacturer in Coimbatore SIDCO. Looking for ITI fitters and machine operators.', '+919000000018', 'Manufacturing', 'Coimbatore', 'SF 112, SIDCO Industrial Estate, Coimbatore 641021', null, null, 'active', 'unverified', '10–50')
on conflict (slug) do update set
  description = excluded.description,
  phone = excluded.phone,
  industry = excluded.industry,
  city = excluded.city,
  address = excluded.address,
  updated_at = now();

-- ============================================================================
-- Contractors (fictional, mirrors mock/contractors.ts)
-- ============================================================================
insert into public.contractors (business_name, slug, description, phone, city, status, verification_status, worker_capacity, experience_years, industries_served, gst)
values
  ('Shakti Workforce Services', 'shakti-workforce-services', 'Manpower contractor supplying packing, loading and general helpers to FMCG and food units. PF/ESI compliant.', '+919000000021', 'Ahmedabad', 'active', 'pending', 120, 8, array['Food Processing','Manufacturing'], '24AASCS4321P1Z9'),
  ('National Facility & Security', 'national-facility-security', 'Facility management firm providing housekeeping, security guards and pantry staff for plants and warehouses.', '+919000000022', 'Pune', 'active', 'pending', 200, 12, array['Automotive','Pharmaceuticals'], '27AABCN8765Q1Z4'),
  ('Apex Manpower Link', 'apex-manpower-link', 'Loading, unloading and dispatch labour gangs for textile markets and transport hubs in Surat.', '+919000000029', 'Surat', 'active', 'pending', 80, 6, array['Textiles','Warehouse & Logistics'], null),
  ('Ganesh Electrical Works', 'ganesh-electrical-works', 'Licensed electrical contractor for industrial wiring, panel maintenance and breakdown support.', '+919000000023', 'Indore', 'active', 'pending', 25, 10, array['Manufacturing','Food Processing'], '23AASFG1122R1Z7'),
  ('Swastik Logistics Crew', 'swastik-logistics-crew', 'Warehouse crew provider: pickers, packers, sorters and forklift helpers for 3PL sites in Bhiwandi.', '+919000000025', 'Mumbai', 'active', 'unverified', 90, 5, array['Warehouse & Logistics','Retail'], null)
on conflict (slug) do update set
  description = excluded.description,
  phone = excluded.phone,
  city = excluded.city,
  updated_at = now();

-- ============================================================================
-- Junction examples: Link contractors to categories
-- ============================================================================
-- Shakti: manpower-supply, packing, loading-unloading
insert into public.contractor_categories (contractor_id, category_id)
select c.id, cat.id from public.contractors c, public.categories cat
where c.slug = 'shakti-workforce-services' and cat.slug in ('manpower-supply','packing','loading-unloading')
on conflict do nothing;

-- National Facility: housekeeping, security, catering
insert into public.contractor_categories (contractor_id, category_id)
select c.id, cat.id from public.contractors c, public.categories cat
where c.slug = 'national-facility-security' and cat.slug in ('housekeeping','security','catering')
on conflict do nothing;

-- Apex: loading-unloading, logistics, manpower-supply
insert into public.contractor_categories (contractor_id, category_id)
select c.id, cat.id from public.contractors c, public.categories cat
where c.slug = 'apex-manpower-link' and cat.slug in ('loading-unloading','logistics','manpower-supply')
on conflict do nothing;

-- Ganesh: electrical, machine-operation
insert into public.contractor_categories (contractor_id, category_id)
select c.id, cat.id from public.contractors c, public.categories cat
where c.slug = 'ganesh-electrical-works' and cat.slug in ('electrical','machine-operation')
on conflict do nothing;

-- ============================================================================
-- Requirements (fictional, linked to seeded companies)
-- ============================================================================
-- Use subqueries to resolve company_id/category_id/location_id dynamically
-- FIX: include published_at = now() for published status to satisfy published_at_check constraint when run via migration runner
insert into public.requirements (company_id, title, description, category_id, location_text, quantity, duration, start_date, status, source, published_at)
select
  (select id from public.companies where slug = 'shree-balaji-foods'),
  'Packing helpers for snacks unit — 2 shifts',
  'Need 25 packing helpers (male/female) for namkeen packing lines. Two shifts, 8 hours each. Contractor must provide supervisor, PF/ESI and handle attendance.',
  (select id from public.categories where slug = 'packing'),
  'Ahmedabad', 25, '6–12 months', '2026-10-05', 'published', 'company', now()
where not exists (select 1 from public.requirements where title = 'Packing helpers for snacks unit — 2 shifts');

insert into public.requirements (company_id, title, description, category_id, location_text, quantity, duration, start_date, status, source, published_at)
select
  (select id from public.companies where slug = 'citykart-warehousing'),
  'Loaders & pickers for Bhiwandi warehouse',
  'Need 40 loaders/pickers for inbound-outbound operations. Night shift allowance applicable. Forklift helper experience preferred.',
  (select id from public.categories where slug = 'loading-unloading'),
  'Mumbai', 40, '12+ months / Ongoing', '2026-09-20', 'published', 'company', now()
where not exists (select 1 from public.requirements where title = 'Loaders & pickers for Bhiwandi warehouse');

insert into public.requirements (company_id, title, description, category_id, location_text, quantity, duration, start_date, status, source, published_at)
select
  (select id from public.companies where slug = 'precision-auto-components'),
  'Machine helpers & material handlers — Bhosari plant',
  'Need 15 helpers for press shop and dispatch. ITI preferred but not mandatory. Annual rate contract with quarterly review.',
  (select id from public.categories where slug = 'machine-operation'),
  'Pune', 15, '12+ months / Ongoing', '2026-10-01', 'published', 'admin', now()
where not exists (select 1 from public.requirements where title = 'Machine helpers & material handlers — Bhosari plant');

insert into public.requirements (company_id, title, description, category_id, location_text, quantity, duration, start_date, status, source, published_at)
select
  (select id from public.companies where slug = 'nova-textiles-processors'),
  'Seasonal export-order helpers — Sachin GIDC',
  'Need 60 general helpers for 3 months during export season. Day shift, overtime on order peaks.',
  (select id from public.categories where slug = 'manpower-supply'),
  'Surat', 60, '3–6 months', '2026-09-25', 'published', 'admin', now()
where not exists (select 1 from public.requirements where title = 'Seasonal export-order helpers — Sachin GIDC');

-- Set published_at for published requirements
update public.requirements set published_at = now() where status = 'published' and published_at is null;

-- Note: No auth users, enquiries, or notifications seeded — those require real profiles.
-- See mock data in src/mock for frontend demo until Supabase auth is connected.

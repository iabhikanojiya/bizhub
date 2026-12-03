-- WorkBridge Supabase Migration: 001 Initial Schema
-- Description: Core enums, tables, constraints, triggers, and helper functions for the B2B marketplace
-- This migration establishes the normalized relational foundation without RLS (RLS in 002).
-- WARNING: Run in order. Requires pgcrypto extension for gen_random_uuid.
-- FIX 2025-09-17: Reordered to fix forward-reference error where is_admin() queried public.profiles before it existed.
--   All functions that reference tables (is_admin, is_company_owner, is_contractor_owner, handle_new_user, enforce_*) are now
--   defined AFTER tables, and their dependent triggers are created last. This allows the migration to run on an empty DB.

-- Enable extensions
create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ============================================================================
-- Enums
-- ============================================================================
do $$ begin
  create type user_role as enum ('company', 'contractor', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type entity_status as enum ('active', 'suspended', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type verification_status as enum ('unverified', 'pending', 'verified');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type requirement_status as enum ('draft', 'published', 'closed', 'expired');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type requirement_source as enum ('company', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type enquiry_status as enum ('new', 'contacted', 'in_progress', 'closed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type claim_status as enum ('pending', 'approved', 'rejected', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type claim_profile_type as enum ('company', 'contractor');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type notification_type as enum ('new_enquiry', 'requirement_published', 'profile_claimed', 'profile_verified', 'system');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type notification_entity_type as enum ('company', 'contractor', 'requirement', 'enquiry', 'profile_claim');
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- Helper Functions (independent of tables)
-- ============================================================================

-- Updated_at trigger
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Slug generation
create or replace function public.generate_slug(input_text text)
returns text
language plpgsql
as $$
declare
  slug text;
begin
  if input_text is null or btrim(input_text) = '' then
    return null;
  end if;
  slug := lower(btrim(input_text));
  -- replace non-alphanumeric with hyphen
  slug := regexp_replace(slug, '[^a-z0-9]+', '-', 'g');
  slug := regexp_replace(slug, '^-+|-+$', '', 'g');
  slug := regexp_replace(slug, '-{2,}', '-', 'g');
  if slug = '' then
    return null;
  end if;
  return slug;
end;
$$;

-- ============================================================================
-- Tables
-- ============================================================================

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique not null,
  full_name text,
  email citext,
  role user_role not null,
  avatar_url text,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint phone_format check (phone ~ '^\+?[0-9]{10,15}$' or phone ~ '^[6-9][0-9]{9}$'),
  constraint email_format check (email is null or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);
create index if not exists idx_profiles_phone on public.profiles(phone);
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_is_active on public.profiles(is_active);
create trigger profiles_updated_at before update on public.profiles for each row execute function public.handle_updated_at();

-- Locations
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  state text,
  country text default 'India' not null,
  pincode text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  created_at timestamptz default now() not null,
  constraint city_not_empty check (btrim(city) <> '')
);
create unique index if not exists idx_locations_city_state_country on public.locations(city, state, country);
create index if not exists idx_locations_city on public.locations(city);
create index if not exists idx_locations_state on public.locations(state);

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  description text,
  icon text,
  image_url text,
  is_active boolean default true not null,
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint name_not_empty check (btrim(name) <> ''),
  constraint slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
create index if not exists idx_categories_is_active on public.categories(is_active);
create index if not exists idx_categories_sort_order on public.categories(sort_order);
create trigger categories_updated_at before update on public.categories for each row execute function public.handle_updated_at();
-- Auto-generate slug if not provided
create or replace function public.categories_set_slug()
returns trigger
language plpgsql
as $$
begin
  if new.slug is null or btrim(new.slug) = '' then
    new.slug := public.generate_slug(new.name);
  end if;
  return new;
end;
$$;
create trigger categories_slug before insert or update on public.categories for each row execute function public.categories_set_slug();

-- Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  description text,
  logo_url text,
  cover_image_url text,
  phone text,
  email citext,
  website text,
  address text,
  city text,
  state text,
  pincode text,
  location_id uuid references public.locations(id) on delete set null,
  status entity_status default 'active' not null,
  verification_status verification_status default 'unverified' not null,
  claimed_by uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  industry text,
  employee_count text,
  gst text,
  constraint name_not_empty check (btrim(name) <> ''),
  constraint phone_format_company check (phone is null or phone ~ '^\+?[0-9]{10,15}$' or phone ~ '^[6-9][0-9]{9}$'),
  constraint claimed_consistency check ((claimed_by is null and claimed_at is null) or (claimed_by is not null))
);
create index if not exists idx_companies_status on public.companies(status);
create index if not exists idx_companies_verification_status on public.companies(verification_status);
create index if not exists idx_companies_city on public.companies(city);
create index if not exists idx_companies_location_id on public.companies(location_id);
create index if not exists idx_companies_claimed_by on public.companies(claimed_by);
create index if not exists idx_companies_slug on public.companies(slug);
create index if not exists idx_companies_phone on public.companies(phone);
create trigger companies_updated_at before update on public.companies for each row execute function public.handle_updated_at();
create or replace function public.companies_set_slug()
returns trigger language plpgsql as $$
begin
  if new.slug is null or btrim(new.slug) = '' then
    new.slug := public.generate_slug(new.name);
    -- Ensure uniqueness by appending suffix if needed (simple)
    if exists (select 1 from public.companies where slug = new.slug and id != new.id) then
      new.slug := new.slug || '-' || substr(gen_random_uuid()::text, 1, 6);
    end if;
  end if;
  return new;
end;
$$;
create trigger companies_slug before insert or update on public.companies for each row execute function public.companies_set_slug();

-- Contractors
create table if not exists public.contractors (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  slug text unique,
  description text,
  logo_url text,
  cover_image_url text,
  phone text,
  email citext,
  website text,
  address text,
  city text,
  state text,
  pincode text,
  location_id uuid references public.locations(id) on delete set null,
  status entity_status default 'active' not null,
  verification_status verification_status default 'unverified' not null,
  claimed_by uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  worker_capacity integer check (worker_capacity is null or worker_capacity > 0),
  experience_years integer check (experience_years is null or experience_years >= 0),
  industries_served text[],
  gst text,
  constraint business_name_not_empty check (btrim(business_name) <> ''),
  constraint phone_format_contractor check (phone is null or phone ~ '^\+?[0-9]{10,15}$' or phone ~ '^[6-9][0-9]{9}$'),
  constraint claimed_consistency_contractor check ((claimed_by is null and claimed_at is null) or (claimed_by is not null))
);
create index if not exists idx_contractors_status on public.contractors(status);
create index if not exists idx_contractors_verification_status on public.contractors(verification_status);
create index if not exists idx_contractors_city on public.contractors(city);
create index if not exists idx_contractors_location_id on public.contractors(location_id);
create index if not exists idx_contractors_claimed_by on public.contractors(claimed_by);
create index if not exists idx_contractors_slug on public.contractors(slug);
create index if not exists idx_contractors_phone on public.contractors(phone);
create trigger contractors_updated_at before update on public.contractors for each row execute function public.handle_updated_at();
create or replace function public.contractors_set_slug()
returns trigger language plpgsql as $$
begin
  if new.slug is null or btrim(new.slug) = '' then
    new.slug := public.generate_slug(new.business_name);
    if exists (select 1 from public.contractors where slug = new.slug and id != new.id) then
      new.slug := new.slug || '-' || substr(gen_random_uuid()::text, 1, 6);
    end if;
  end if;
  return new;
end;
$$;
create trigger contractors_slug before insert or update on public.contractors for each row execute function public.contractors_set_slug();

-- Junction: contractor_categories
create table if not exists public.contractor_categories (
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at timestamptz default now() not null,
  primary key (contractor_id, category_id)
);
create index if not exists idx_contractor_categories_category on public.contractor_categories(category_id);

-- Junction: company_categories
create table if not exists public.company_categories (
  company_id uuid not null references public.companies(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at timestamptz default now() not null,
  primary key (company_id, category_id)
);
create index if not exists idx_company_categories_category on public.company_categories(category_id);

-- Requirements
create table if not exists public.requirements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  location_id uuid references public.locations(id) on delete set null,
  quantity integer check (quantity is null or quantity > 0),
  unit text,
  start_date date,
  duration text,
  contact_name text,
  contact_phone text,
  contact_email citext,
  status requirement_status default 'draft' not null,
  source requirement_source default 'company' not null,
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  location_text text,
  constraint title_not_empty check (btrim(title) <> ''),
  constraint published_at_check check ((status = 'published' and published_at is not null) or status != 'published' or published_at is not null)
);
create index if not exists idx_requirements_status on public.requirements(status);
create index if not exists idx_requirements_company_id on public.requirements(company_id);
create index if not exists idx_requirements_category_id on public.requirements(category_id);
create index if not exists idx_requirements_location_id on public.requirements(location_id);
create index if not exists idx_requirements_published_at on public.requirements(published_at desc);
create index if not exists idx_requirements_expires_at on public.requirements(expires_at);
create index if not exists idx_requirements_created_at on public.requirements(created_at desc);
create trigger requirements_updated_at before update on public.requirements for each row execute function public.handle_updated_at();

-- Trigger to auto-set published_at when status becomes published
create or replace function public.requirements_published_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' and old.status != 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  if new.status != 'published' then
    null;
  end if;
  return new;
end;
$$;
create trigger requirements_published_at_trigger before update on public.requirements for each row execute function public.requirements_published_at();

-- Enquiries
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid references public.requirements(id) on delete set null,
  company_id uuid references public.companies(id) on delete cascade,
  contractor_id uuid references public.contractors(id) on delete cascade,
  initiated_by uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  status enquiry_status default 'new' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint message_not_empty check (btrim(message) <> ''),
  constraint at_least_one_party check (company_id is not null or contractor_id is not null),
  constraint enquiry_message_length check (char_length(message) >= 10 and char_length(message) <= 1000)
);
create index if not exists idx_enquiries_company_id on public.enquiries(company_id);
create index if not exists idx_enquiries_contractor_id on public.enquiries(contractor_id);
create index if not exists idx_enquiries_requirement_id on public.enquiries(requirement_id);
create index if not exists idx_enquiries_status on public.enquiries(status);
create index if not exists idx_enquiries_initiated_by on public.enquiries(initiated_by);
create index if not exists idx_enquiries_created_at on public.enquiries(created_at desc);
create unique index if not exists idx_enquiries_no_dup_active_requirement
  on public.enquiries(requirement_id, company_id, contractor_id)
  where requirement_id is not null and status in ('new', 'contacted', 'in_progress');
create unique index if not exists idx_enquiries_no_dup_active_direct
  on public.enquiries(company_id, contractor_id)
  where requirement_id is null and status in ('new', 'contacted', 'in_progress');
create trigger enquiries_updated_at before update on public.enquiries for each row execute function public.handle_updated_at();

-- Profile Claims
create table if not exists public.profile_claims (
  id uuid primary key default gen_random_uuid(),
  profile_type claim_profile_type not null,
  profile_id uuid not null,
  claimant_user_id uuid not null references public.profiles(id) on delete cascade,
  phone text not null,
  status claim_status default 'pending' not null,
  claimed_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint phone_format_claim check (phone ~ '^\+?[0-9]{10,15}$' or phone ~ '^[6-9][0-9]{9}$')
);
create index if not exists idx_profile_claims_profile on public.profile_claims(profile_type, profile_id);
create index if not exists idx_profile_claims_claimant on public.profile_claims(claimant_user_id);
create index if not exists idx_profile_claims_status on public.profile_claims(status);
create index if not exists idx_profile_claims_phone on public.profile_claims(phone);
create unique index if not exists idx_profile_claims_one_pending_per_profile
  on public.profile_claims(profile_type, profile_id, claimant_user_id)
  where status = 'pending';
create trigger profile_claims_updated_at before update on public.profile_claims for each row execute function public.handle_updated_at();

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  message text,
  entity_type notification_entity_type,
  entity_id uuid,
  is_read boolean default false not null,
  created_at timestamptz default now() not null,
  constraint title_not_empty check (btrim(title) <> '')
);
create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_is_read on public.notifications(user_id, is_read);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);
create index if not exists idx_notifications_type on public.notifications(type);
create index if not exists idx_notifications_entity on public.notifications(entity_type, entity_id);

-- ============================================================================
-- Helper Functions that depend on tables (defined AFTER tables to avoid
-- forward-reference error: "relation public.profiles does not exist")
-- ============================================================================

-- Check if current user is admin (server-side, based on profiles table)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
    and role = 'admin'
    and is_active = true
  );
$$;

-- Check if current user owns a company (claimed_by)
create or replace function public.is_company_owner(company_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.companies
    where id = company_id
    and claimed_by = auth.uid()
  );
$$;

-- Check if current user owns a contractor
create or replace function public.is_contractor_owner(contractor_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.contractors
    where id = contractor_id
    and claimed_by = auth.uid()
  );
$$;

-- Secure profile creation from auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'company');
  if requested_role not in ('company', 'contractor') then
    requested_role := 'company';
  end if;
  insert into public.profiles (id, phone, full_name, email, role)
  values (
    new.id,
    coalesce(new.phone, new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'full_name', null),
    coalesce(new.email, new.raw_user_meta_data->>'email', null),
    requested_role::user_role
  )
  on conflict (id) do update set
    phone = excluded.phone,
    email = coalesce(excluded.email, public.profiles.email),
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    updated_at = now();
  return new;
end;
$$;

-- Enforce verification_status and claimed_by can only be changed by admin
create or replace function public.enforce_company_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if TG_OP = 'UPDATE' then
    if new.verification_status is distinct from old.verification_status then
      raise exception 'Only admins can change verification_status';
    end if;
    if new.claimed_by is distinct from old.claimed_by then
      raise exception 'Only admins or secure claim flow can change claimed_by';
    end if;
    if new.claimed_at is distinct from old.claimed_at then
      raise exception 'Only admins can change claimed_at';
    end if;
    if new.status is distinct from old.status and new.status = 'suspended' then
      raise exception 'Only admins can suspend';
    end if;
  end if;
  if TG_OP = 'INSERT' then
    if new.verification_status = 'verified' and not public.is_admin() then
      raise exception 'Only admins can create verified profiles';
    end if;
    if new.claimed_by is not null and new.claimed_by != auth.uid() and not public.is_admin() then
      raise exception 'Cannot set claimed_by to another user';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.enforce_contractor_protected_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if TG_OP = 'UPDATE' then
    if new.verification_status is distinct from old.verification_status then
      raise exception 'Only admins can change verification_status';
    end if;
    if new.claimed_by is distinct from old.claimed_by then
      raise exception 'Only admins or secure claim flow can change claimed_by';
    end if;
    if new.claimed_at is distinct from old.claimed_at then
      raise exception 'Only admins can change claimed_at';
    end if;
    if new.status is distinct from old.status and new.status = 'suspended' then
      raise exception 'Only admins can suspend';
    end if;
  end if;
  if TG_OP = 'INSERT' then
    if new.verification_status = 'verified' and not public.is_admin() then
      raise exception 'Only admins can create verified profiles';
    end if;
    if new.claimed_by is not null and new.claimed_by != auth.uid() and not public.is_admin() then
      raise exception 'Cannot set claimed_by to another user';
    end if;
  end if;
  return new;
end;
$$;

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

-- Claim security: prevent claiming already claimed profile except by owner
create or replace function public.enforce_claim_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_phone text;
  claimant_phone text;
  already_claimed uuid;
begin
  if TG_OP = 'INSERT' then
    if new.profile_type = 'company' then
      select phone, claimed_by into target_phone, already_claimed from public.companies where id = new.profile_id;
    elsif new.profile_type = 'contractor' then
      select phone, claimed_by into target_phone, already_claimed from public.contractors where id = new.profile_id;
    end if;
    if target_phone is null then
      raise exception 'Profile not found';
    end if;
    if already_claimed is not null then
      raise exception 'Profile already claimed';
    end if;
    select phone into claimant_phone from public.profiles where id = new.claimant_user_id;
    if regexp_replace(claimant_phone, '[^0-9]', '', 'g') != regexp_replace(target_phone, '[^0-9]', '', 'g') then
      null;
    end if;
  end if;
  return new;
end;
$$;

-- ============================================================================
-- Triggers that depend on the above late functions (created LAST)
-- ============================================================================
create trigger profiles_role_protection before update on public.profiles for each row execute function public.enforce_profile_role_protection();
create trigger profiles_role_insert_protection before insert on public.profiles for each row execute function public.enforce_profile_role_protection();
create trigger companies_protected before insert or update on public.companies for each row execute function public.enforce_company_protected_fields();
create trigger contractors_protected before insert or update on public.contractors for each row execute function public.enforce_contractor_protected_fields();
create trigger profile_claims_security before insert on public.profile_claims for each row execute function public.enforce_claim_security();

-- Auth trigger for new user handling (depends on handle_new_user which is now defined)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

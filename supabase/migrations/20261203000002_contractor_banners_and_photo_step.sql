-- WorkBridge Migration: 017 Contractor banner images + onboarding photo step
--
-- 1. A public storage bucket "contractor-banners", mirroring "company-banners":
--    files at "<contractor id>/<file>", writable only by that contractor's owner
--    (or the admin); contractors.cover_image_url stores the path, checked by a constraint.
-- 2. banner_step_done on companies and contractors: whether the optional
--    "cover photo" onboarding step has been completed or skipped. Businesses that
--    already exist are marked done so nobody is sent back into onboarding.

begin;

-- 1. Contractor bucket -----------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contractor-banners', 'contractor-banners', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.owns_contractor_folder(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.contractors c
    where c.id::text = (storage.foldername(object_name))[1]
      and c.claimed_by = auth.uid()
  );
$$;

revoke all on function public.owns_contractor_folder(text) from public;
grant execute on function public.owns_contractor_folder(text) to authenticated;

drop policy if exists "contractor_banners_owner_insert" on storage.objects;
create policy "contractor_banners_owner_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'contractor-banners' and (public.owns_contractor_folder(name) or public.is_admin()));

drop policy if exists "contractor_banners_owner_update" on storage.objects;
create policy "contractor_banners_owner_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'contractor-banners' and (public.owns_contractor_folder(name) or public.is_admin()))
  with check (bucket_id = 'contractor-banners' and (public.owns_contractor_folder(name) or public.is_admin()));

drop policy if exists "contractor_banners_owner_delete" on storage.objects;
create policy "contractor_banners_owner_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'contractor-banners' and (public.owns_contractor_folder(name) or public.is_admin()));

drop policy if exists "contractor_banners_owner_select" on storage.objects;
create policy "contractor_banners_owner_select"
  on storage.objects for select to authenticated
  using (bucket_id = 'contractor-banners' and (public.owns_contractor_folder(name) or public.is_admin()));

alter table public.contractors drop constraint if exists contractors_cover_image_path;
alter table public.contractors
  add constraint contractors_cover_image_path check (
    cover_image_url is null
    or cover_image_url ~ ('^' || id::text || '/[A-Za-z0-9_-]{1,80}\.(webp|jpg|jpeg|png)$')
  );

comment on column public.contractors.cover_image_url is
  'Banner image: storage path in bucket contractor-banners ("<contractor id>/<file>"), or null for the service photo.';

-- 2. Onboarding photo step ---------------------------------------------------
-- Existing rows get true (they finished onboarding before this step existed);
-- the default then flips to false for businesses created from now on.
alter table public.companies add column if not exists banner_step_done boolean not null default true;
alter table public.companies alter column banner_step_done set default false;
alter table public.contractors add column if not exists banner_step_done boolean not null default true;
alter table public.contractors alter column banner_step_done set default false;

comment on column public.companies.banner_step_done is 'The optional cover-photo onboarding step was completed or skipped.';
comment on column public.contractors.banner_step_done is 'The optional cover-photo onboarding step was completed or skipped.';

commit;

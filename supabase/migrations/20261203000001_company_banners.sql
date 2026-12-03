-- WorkBridge Migration: 016 Company banner images
--
-- Companies can upload one banner photo, shown on their card in /companies and
-- on their public company page.
--
-- 1. A public storage bucket "company-banners" (images only, max 5 MB).
--    Files live at "<company id>/<file name>"; only the owner of that company
--    (or the admin) can upload, replace or delete files in its folder.
-- 2. companies.cover_image_url (already present, unused) stores the storage path,
--    e.g. "<company id>/1733200000000.webp" — never a full URL — and a check
--    constraint keeps it pointing inside the company's own folder, so nobody can
--    point their card at an arbitrary external image.

begin;

-- 1. Bucket ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-banners', 'company-banners', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Is the signed-in user the owner of the company whose id is the object's first folder?
create or replace function public.owns_company_folder(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.companies c
    where c.id::text = (storage.foldername(object_name))[1]
      and c.claimed_by = auth.uid()
  );
$$;

revoke all on function public.owns_company_folder(text) from public;
grant execute on function public.owns_company_folder(text) to authenticated;

drop policy if exists "company_banners_owner_insert" on storage.objects;
create policy "company_banners_owner_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'company-banners' and (public.owns_company_folder(name) or public.is_admin()));

drop policy if exists "company_banners_owner_update" on storage.objects;
create policy "company_banners_owner_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'company-banners' and (public.owns_company_folder(name) or public.is_admin()))
  with check (bucket_id = 'company-banners' and (public.owns_company_folder(name) or public.is_admin()));

drop policy if exists "company_banners_owner_delete" on storage.objects;
create policy "company_banners_owner_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'company-banners' and (public.owns_company_folder(name) or public.is_admin()));

-- Public bucket: files are served by URL without a policy. Listing / API reads are
-- limited to the owner (used to clean up old banners).
drop policy if exists "company_banners_owner_select" on storage.objects;
create policy "company_banners_owner_select"
  on storage.objects for select to authenticated
  using (bucket_id = 'company-banners' and (public.owns_company_folder(name) or public.is_admin()));

-- 2. Column format --------------------------------------------------------
alter table public.companies drop constraint if exists companies_cover_image_path;
alter table public.companies
  add constraint companies_cover_image_path check (
    cover_image_url is null
    or cover_image_url ~ ('^' || id::text || '/[A-Za-z0-9_-]{1,80}\.(webp|jpg|jpeg|png)$')
  );

comment on column public.companies.cover_image_url is
  'Banner image: storage path in bucket company-banners ("<company id>/<file>"), or null for the default photo.';

commit;

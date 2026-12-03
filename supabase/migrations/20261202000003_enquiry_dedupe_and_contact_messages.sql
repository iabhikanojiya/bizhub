-- WorkBridge Migration: 014 One enquiry per job post + Contact page messages
--
-- 1. A contractor can send ONE enquiry per job post (ever).
--    (Direct enquiries between the same two businesses are already limited to one open
--    at a time by idx_enquiries_no_dup_active_direct from the initial schema.)
--    Forward-only: if duplicates already exist the migration stops and lists them,
--    instead of deleting anything.
-- 2. contact_messages: Contact page submissions, readable only by the admin.

begin;

-- ============================================================================
-- 1. Enquiry duplicates
-- ============================================================================
do $$
declare
  dupes text;
begin
  select string_agg(format('contractor %s -> requirement %s (%s enquiries)', contractor_id, requirement_id, n), E'\n')
    into dupes
  from (
    select contractor_id, requirement_id, count(*) n
    from public.enquiries
    where requirement_id is not null
    group by contractor_id, requirement_id
    having count(*) > 1
  ) d;
  if dupes is not null then
    raise exception E'Duplicate job-post enquiries exist. Close or remove extras in Admin -> Enquiries, then re-run:\n%', dupes;
  end if;
end $$;

create unique index if not exists enquiries_one_per_post
  on public.enquiries (contractor_id, requirement_id)
  where requirement_id is not null;

-- ============================================================================
-- 2. Contact page messages
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email citext not null,
  phone text,
  sender_role text not null default 'other',
  subject text not null,
  message text not null,
  status text not null default 'new',
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint contact_messages_name_len check (char_length(btrim(name)) between 2 and 80),
  constraint contact_messages_email_format check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'),
  constraint contact_messages_phone_format check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  constraint contact_messages_role check (sender_role in ('company', 'contractor', 'other')),
  constraint contact_messages_subject_len check (char_length(btrim(subject)) between 2 and 150),
  constraint contact_messages_message_len check (char_length(btrim(message)) between 10 and 3000),
  constraint contact_messages_status check (status in ('new', 'read', 'handled'))
);

create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

drop trigger if exists contact_messages_updated_at on public.contact_messages;
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.handle_updated_at();

-- Basic flood protection: at most 5 messages per email per hour
create or replace function public.contact_messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.contact_messages
      where email = new.email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Please try again later.';
  end if;
  return new;
end;
$$;

drop trigger if exists contact_messages_rate_limit on public.contact_messages;
create trigger contact_messages_rate_limit before insert on public.contact_messages
  for each row execute function public.contact_messages_rate_limit();

alter table public.contact_messages enable row level security;

grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;

-- Anyone can send a message; it always starts as 'new' and can't impersonate another user
drop policy if exists "contact_messages_insert_anyone" on public.contact_messages;
create policy "contact_messages_insert_anyone" on public.contact_messages for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));

-- Only the admin can read and manage messages
drop policy if exists "contact_messages_admin_all" on public.contact_messages;
create policy "contact_messages_admin_all" on public.contact_messages for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

commit;

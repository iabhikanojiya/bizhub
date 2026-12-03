-- WorkBridge Migration: 015 Enquiry reply threads + in-app notifications
--
-- 1. enquiry_messages: replies inside an enquiry. Only the two businesses in the
--    enquiry (and the admin) can read; only they can write, and not once it's closed.
-- 2. enquiries.last_message_at for "latest activity" ordering.
-- 3. Enquiry updates by users are limited to the status (previously any column of an
--    enquiry could be changed by either party through the API).
-- 4. Notifications are created by the database for: new enquiry, new reply, status
--    change, verification approved / not approved.
-- 5. Realtime on notifications and enquiry_messages so the bell and threads update live.

alter type public.notification_type add value if not exists 'enquiry_reply';
alter type public.notification_type add value if not exists 'enquiry_status';

begin;

-- ============================================================================
-- 1. Thread messages
-- ============================================================================
create table if not exists public.enquiry_messages (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now() not null,
  constraint enquiry_messages_body_len check (char_length(btrim(body)) between 1 and 2000)
);

create index if not exists enquiry_messages_thread_idx on public.enquiry_messages (enquiry_id, created_at);

alter table public.enquiries add column if not exists last_message_at timestamptz;
update public.enquiries set last_message_at = created_at where last_message_at is null;
alter table public.enquiries alter column last_message_at set default now();

-- Is this user one of the two businesses in the enquiry?
create or replace function public.is_enquiry_party(p_enquiry_id uuid, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.enquiries e
    left join public.companies c on c.id = e.company_id
    left join public.contractors ct on ct.id = e.contractor_id
    where e.id = p_enquiry_id
      and uid is not null
      and (e.initiated_by = uid or c.claimed_by = uid or ct.claimed_by = uid)
  );
$$;
revoke all on function public.is_enquiry_party(uuid, uuid) from public;
grant execute on function public.is_enquiry_party(uuid, uuid) to authenticated;

alter table public.enquiry_messages enable row level security;
revoke all on public.enquiry_messages from anon;
grant select, insert on public.enquiry_messages to authenticated;
grant all on public.enquiry_messages to service_role;

drop policy if exists "enquiry_messages_read" on public.enquiry_messages;
create policy "enquiry_messages_read" on public.enquiry_messages for select to authenticated
  using (public.is_admin() or public.is_enquiry_party(enquiry_id));

drop policy if exists "enquiry_messages_write" on public.enquiry_messages;
create policy "enquiry_messages_write" on public.enquiry_messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_enquiry_party(enquiry_id)
    and exists (select 1 from public.enquiries e where e.id = enquiry_id and e.status <> 'closed')
  );

-- ============================================================================
-- 2. Users may only change an enquiry's status
-- ============================================================================
create or replace function public.enforce_enquiry_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() or coalesce(current_setting('wb.internal', true), '') = 'on' then
    return new;
  end if;
  if new.company_id is distinct from old.company_id
     or new.contractor_id is distinct from old.contractor_id
     or new.requirement_id is distinct from old.requirement_id
     or new.initiated_by is distinct from old.initiated_by
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the status of an enquiry can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists enquiries_enforce_update on public.enquiries;
create trigger enquiries_enforce_update before update on public.enquiries
  for each row execute function public.enforce_enquiry_update();

-- ============================================================================
-- 3. Notification helpers
-- ============================================================================
-- The owner on the *other* side of an enquiry from `actor`
create or replace function public.enquiry_counterpart(e public.enquiries, actor uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select case
    when actor = (select claimed_by from public.contractors where id = e.contractor_id)
      then (select claimed_by from public.companies where id = e.company_id)
    when actor = (select claimed_by from public.companies where id = e.company_id)
      then (select claimed_by from public.contractors where id = e.contractor_id)
    else null
  end;
$$;

create or replace function public.enquiry_party_name(e public.enquiries, actor uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    case
      when actor = (select claimed_by from public.contractors where id = e.contractor_id)
        then (select business_name from public.contractors where id = e.contractor_id)
      else (select name from public.companies where id = e.company_id)
    end,
    'A business'
  );
$$;

-- New enquiry -> notify the receiving business
create or replace function public.notify_new_enquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient uuid := public.enquiry_counterpart(new, new.initiated_by);
  about text;
begin
  if recipient is null then
    return new;
  end if;
  select title into about from public.requirements where id = new.requirement_id;
  insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
  values (
    recipient,
    'new_enquiry',
    'New enquiry from ' || public.enquiry_party_name(new, new.initiated_by),
    coalesce('About: ' || about || ' — ', '') || left(new.message, 140),
    'enquiry',
    new.id
  );
  return new;
end;
$$;

drop trigger if exists enquiries_notify_new on public.enquiries;
create trigger enquiries_notify_new after insert on public.enquiries
  for each row execute function public.notify_new_enquiry();

-- New reply -> notify the other side, bump activity, move New -> Contacted on first reply
create or replace function public.on_enquiry_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  e public.enquiries;
  recipient uuid;
begin
  select * into e from public.enquiries where id = new.enquiry_id;
  recipient := public.enquiry_counterpart(e, new.sender_id);

  perform set_config('wb.internal', 'on', true);
  update public.enquiries
    set last_message_at = new.created_at,
        status = case when e.status = 'new' and new.sender_id <> e.initiated_by then 'contacted'::enquiry_status else e.status end
    where id = e.id;
  perform set_config('wb.internal', 'off', true);

  if recipient is not null then
    insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
    values (
      recipient,
      'enquiry_reply',
      public.enquiry_party_name(e, new.sender_id) || ' replied',
      left(new.body, 140),
      'enquiry',
      e.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists enquiry_messages_after_insert on public.enquiry_messages;
create trigger enquiry_messages_after_insert after insert on public.enquiry_messages
  for each row execute function public.on_enquiry_message();

-- Status changed by one side -> notify the other side
create or replace function public.notify_enquiry_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  recipient uuid;
begin
  if new.status is not distinct from old.status or actor is null
     or coalesce(current_setting('wb.internal', true), '') = 'on' then
    return new;
  end if;
  recipient := public.enquiry_counterpart(new, actor);
  if recipient is null then
    return new;
  end if;
  insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
  values (
    recipient,
    'enquiry_status',
    public.enquiry_party_name(new, actor) || ' marked your enquiry ' || replace(new.status::text, '_', ' '),
    null,
    'enquiry',
    new.id
  );
  return new;
end;
$$;

drop trigger if exists enquiries_notify_status on public.enquiries;
create trigger enquiries_notify_status after update of status on public.enquiries
  for each row execute function public.notify_enquiry_status();

-- Verification decided by the admin -> notify the owner
create or replace function public.notify_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.claimed_by is null or new.verification_status is not distinct from old.verification_status then
    return new;
  end if;
  if new.verification_status = 'verified' then
    insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
    values (new.claimed_by, 'profile_verified', 'Your business is verified',
            'The Verified badge now shows on your public profile.',
            (case when TG_TABLE_NAME = 'companies' then 'company' else 'contractor' end)::notification_entity_type, new.id);
  elsif new.verification_status = 'unverified' and old.verification_status in ('pending', 'verified') then
    insert into public.notifications (user_id, type, title, message, entity_type, entity_id)
    values (new.claimed_by, 'system', 'Verification not approved',
            coalesce(new.verification_note, 'Open your dashboard to see details and request again.'),
            (case when TG_TABLE_NAME = 'companies' then 'company' else 'contractor' end)::notification_entity_type, new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists companies_notify_verification on public.companies;
create trigger companies_notify_verification after update of verification_status on public.companies
  for each row execute function public.notify_verification();
drop trigger if exists contractors_notify_verification on public.contractors;
create trigger contractors_notify_verification after update of verification_status on public.contractors
  for each row execute function public.notify_verification();

-- Users may mark their own notifications read, but not rewrite them
create or replace function public.enforce_notification_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if new.user_id is distinct from old.user_id or new.type is distinct from old.type
     or new.title is distinct from old.title or new.message is distinct from old.message
     or new.entity_type is distinct from old.entity_type or new.entity_id is distinct from old.entity_id then
    raise exception 'Only is_read can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists notifications_enforce_update on public.notifications;
create trigger notifications_enforce_update before update on public.notifications
  for each row execute function public.enforce_notification_update();

-- Notifications are created by the database only (no more self-inserted notifications)
drop policy if exists "notifications_insert_service" on public.notifications;

-- ============================================================================
-- 4. Realtime
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications') then
      alter publication supabase_realtime add table public.notifications;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'enquiry_messages') then
      alter publication supabase_realtime add table public.enquiry_messages;
    end if;
  end if;
end $$;

commit;

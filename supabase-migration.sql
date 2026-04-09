-- ════════════════════════════════════════════════════════════════
-- LEXIA MAROC — Full Database Migration
-- Run this in your Supabase SQL Editor (safe to re-run: uses IF NOT EXISTS)
-- ════════════════════════════════════════════════════════════════

-- ── Profiles (extends Supabase auth.users) ────────────────────
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text not null default '',
  business_context text,
  phone       text,
  city        text,
  id_number   text,
  profession  text,
  preferred_language text check (preferred_language in ('fr','ar')),
  primary_legal_need text,
  role        text not null default 'client' check (role in ('admin','client')),
  plan        text not null default 'free' check (plan in ('free','pro','enterprise')),
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- Add columns if upgrading from an older migration
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='email'
  ) then
    alter table profiles add column email text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='phone'
  ) then
    alter table profiles add column phone text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='city'
  ) then
    alter table profiles add column city text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='id_number'
  ) then
    alter table profiles add column id_number text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='business_context'
  ) then
    alter table profiles add column business_context text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='profession'
  ) then
    alter table profiles add column profession text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='preferred_language'
  ) then
    alter table profiles add column preferred_language text;
    alter table profiles add constraint profiles_preferred_language_check check (preferred_language in ('fr','ar'));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='primary_legal_need'
  ) then
    alter table profiles add column primary_legal_need text;
  end if;
end $$;

-- Backfill new business_context field from legacy firm_name when available
do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_name='profiles' and column_name='firm_name'
  ) then
    update profiles
    set business_context = firm_name
    where business_context is null
      and nullif(btrim(coalesce(firm_name, '')), '') is not null;
  end if;
end $$;

-- Require CIN for client profiles (kept NOT VALID to avoid failing on legacy rows)
do $$ begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_client_cin_required'
      and conrelid = 'profiles'::regclass
  ) then
    alter table profiles
      add constraint profiles_client_cin_required
      check (
        role = 'admin'
        or nullif(btrim(coalesce(id_number, '')), '') is not null
      )
      not valid;
  end if;
end $$;

-- Keep profile email synced for existing records
update profiles p
set email = u.email
from auth.users u
where p.id = u.id
  and (p.email is null or p.email <> u.email);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, business_context, phone, city, id_number, profession, preferred_language, primary_legal_need)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'business_context', new.raw_user_meta_data->>'firm_name'),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'id_number',
    new.raw_user_meta_data->>'profession',
    new.raw_user_meta_data->>'preferred_language',
    new.raw_user_meta_data->>'primary_legal_need'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- RLS on profiles: users see & edit only their own row; admins see all
-- ── Helper: check admin role WITHOUT triggering RLS (security definer) ──
-- This bypasses RLS when called from within a policy, preventing infinite recursion.
create or replace function auth_is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

alter table profiles enable row level security;

-- Insert: allow always — the trigger always inserts the correct auth user id
drop policy if exists "profiles_insert"        on profiles;
create policy "profiles_insert" on profiles
  for insert with check (true);

-- Select/update/delete: own row only
drop policy if exists "profiles_own"           on profiles;
drop policy if exists "profiles_own_select"    on profiles;
drop policy if exists "profiles_own_update"    on profiles;
drop policy if exists "profiles_own_delete"    on profiles;

create policy "profiles_own_select" on profiles
  for select using (auth.uid() = id);

create policy "profiles_own_update" on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "profiles_own_delete" on profiles
  for delete using (auth.uid() = id);

-- Admins can read all profiles
drop policy if exists "profiles_admin_read" on profiles;
create policy "profiles_admin_read" on profiles
  for select using (auth_is_admin());


-- ── Conversations ─────────────────────────────────────────────
create table if not exists conversations (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references auth.users(id) on delete cascade,
  title         text not null default 'Nouvelle conversation',
  language      text not null default 'fr',
  message_count int  not null default 0,
  last_message  text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- Add user_id column if upgrading from previous migration
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_name='conversations' and column_name='user_id'
  ) then
    alter table conversations add column user_id uuid references auth.users(id) on delete cascade;
  end if;

  -- Legacy fix: attach orphan conversations to client if handoff row exists
  if exists (
    select 1 from information_schema.tables
    where table_name='conversation_handoffs'
  ) then
    update conversations c
    set user_id = h.client_id
    from conversation_handoffs h
    where c.id = h.conversation_id
      and c.user_id is null;
  end if;

  -- Tighten schema only when clean (prevents migration failure on unknown legacy orphans)
  if not exists (
    select 1 from conversations where user_id is null
  ) then
    alter table conversations alter column user_id set not null;
  end if;
end $$;

create index if not exists idx_conversations_user_id
  on conversations(user_id, updated_at desc);

create index if not exists idx_conversations_updated
  on conversations(updated_at desc);


-- ── Messages ──────────────────────────────────────────────────
create table if not exists conversation_messages (
  id              uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role            text not null check (role in ('user','assistant')),
  content         text not null,
  metadata        jsonb,
  cited_articles  jsonb,
  feedback        smallint check (feedback in (-1, 1)),  -- -1 thumbs down, 1 thumbs up
  created_at      timestamptz default now()
);

-- Add feedback column if upgrading
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_name='conversation_messages' and column_name='feedback'
  ) then
    alter table conversation_messages add column feedback smallint check (feedback in (-1, 1));
  end if;
end $$;

create index if not exists idx_conv_messages_conv_id
  on conversation_messages(conversation_id, created_at asc);


-- ── Case Management (lawyer-only notes + client handoff) ─────
create table if not exists conversation_case_notes (
  conversation_id uuid primary key references conversations(id) on delete cascade,
  case_status     text not null default 'new' check (case_status in ('new','follow_up','in_review','waiting_client','resolved')),
  private_note    text,
  updated_by      uuid references auth.users(id) on delete set null,
  updated_at      timestamptz default now()
);

create index if not exists idx_case_notes_status
  on conversation_case_notes(case_status, updated_at desc);

create table if not exists conversation_handoffs (
  id              uuid default gen_random_uuid() primary key,
  conversation_id uuid not null unique references conversations(id) on delete cascade,
  client_id       uuid not null references auth.users(id) on delete cascade,
  reason          text not null,
  priority        text not null default 'normal' check (priority in ('normal','urgent')),
  status          text not null default 'requested' check (status in ('requested','in_review','resolved','closed')),
  requested_at    timestamptz default now(),
  updated_at      timestamptz default now()
);

create index if not exists idx_handoffs_status
  on conversation_handoffs(status, requested_at desc);

create or replace function set_row_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_case_notes_updated_at on conversation_case_notes;
create trigger trg_case_notes_updated_at
  before update on conversation_case_notes
  for each row execute function set_row_updated_at();

drop trigger if exists trg_handoffs_updated_at on conversation_handoffs;
create trigger trg_handoffs_updated_at
  before update on conversation_handoffs
  for each row execute function set_row_updated_at();


-- ── Trigger: update conversation stats on new message ─────────
create or replace function update_conversation_on_message()
returns trigger language plpgsql as $$
begin
  update conversations
  set
    updated_at    = now(),
    message_count = message_count + 1,
    last_message  = case when new.role = 'user' then left(new.content, 120) else last_message end
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_update_conversation on conversation_messages;
create trigger trg_update_conversation
  after insert on conversation_messages
  for each row execute function update_conversation_on_message();


-- ── RLS: Conversations & Messages ────────────────────────────
alter table conversations         enable row level security;
alter table conversation_messages enable row level security;
alter table conversation_case_notes enable row level security;
alter table conversation_handoffs enable row level security;

-- Users see only their own conversations
drop policy if exists "conversations_own" on conversations;
create policy "conversations_own" on conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Admins see all conversations
drop policy if exists "conversations_admin" on conversations;
create policy "conversations_admin" on conversations
  for select using (auth_is_admin());

drop policy if exists "conversations_admin_update" on conversations;
create policy "conversations_admin_update" on conversations
  for update using (auth_is_admin()) with check (auth_is_admin());

-- Messages: accessible if the parent conversation is accessible
drop policy if exists "messages_own" on conversation_messages;
create policy "messages_own" on conversation_messages
  for all using (
    exists (select 1 from conversations c where c.id = conversation_id and c.user_id = auth.uid())
  )
  with check (
    exists (select 1 from conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

drop policy if exists "messages_admin" on conversation_messages;
create policy "messages_admin" on conversation_messages
  for select using (auth_is_admin());

-- Case notes are private to admins/lawyers
drop policy if exists "case_notes_admin_all" on conversation_case_notes;
create policy "case_notes_admin_all" on conversation_case_notes
  for all using (auth_is_admin()) with check (auth_is_admin());

-- Handoff requests: clients request for their own conversation, admins manage
drop policy if exists "handoffs_client_select_own" on conversation_handoffs;
create policy "handoffs_client_select_own" on conversation_handoffs
  for select using (client_id = auth.uid());

drop policy if exists "handoffs_client_insert_own" on conversation_handoffs;
create policy "handoffs_client_insert_own" on conversation_handoffs
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "handoffs_client_update_requested" on conversation_handoffs;
create policy "handoffs_client_update_requested" on conversation_handoffs
  for update using (client_id = auth.uid() and status = 'requested')
  with check (client_id = auth.uid() and status = 'requested');

drop policy if exists "handoffs_admin_select" on conversation_handoffs;
create policy "handoffs_admin_select" on conversation_handoffs
  for select using (auth_is_admin());

drop policy if exists "handoffs_admin_update" on conversation_handoffs;
create policy "handoffs_admin_update" on conversation_handoffs
  for update using (auth_is_admin()) with check (auth_is_admin());


-- ── Admin helper view ─────────────────────────────────────────
drop view if exists admin_user_stats;
create view admin_user_stats as
select
  p.id,
  p.email,
  p.full_name,
  p.business_context,
  p.phone,
  p.city,
  p.id_number,
  p.profession,
  p.preferred_language,
  p.primary_legal_need,
  p.role,
  p.plan,
  p.created_at,
  count(distinct c.id)::int                                   as conversation_count,
  coalesce(sum(c.message_count), 0)::int                      as total_messages,
  max(c.updated_at)                                           as last_active
from profiles p
left join conversations c on c.user_id = p.id
where p.role <> 'admin'
group by p.id, p.email, p.full_name, p.business_context, p.phone, p.city, p.id_number, p.profession, p.preferred_language, p.primary_legal_need, p.role, p.plan, p.created_at;

drop view if exists admin_handoff_inbox;
create view admin_handoff_inbox as
select
  h.id,
  h.conversation_id,
  h.client_id,
  h.reason,
  h.priority,
  h.status,
  h.requested_at,
  h.updated_at,
  c.title as conversation_title,
  c.last_message,
  c.updated_at as conversation_updated_at,
  p.full_name as client_name,
  p.email as client_email,
  p.phone as client_phone,
  p.preferred_language
from conversation_handoffs h
join conversations c on c.id = h.conversation_id
left join profiles p on p.id = h.client_id;


-- ── Internal Assistant Logs + Reminders ─────────────────────
create table if not exists assistant_user_logs (
  id         uuid default gen_random_uuid() primary key,
  user_id    uuid references auth.users(id) on delete set null,
  admin_id   uuid references auth.users(id) on delete set null,
  query      text not null,
  response   text not null,
  actions    jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_assistant_user_logs_user
  on assistant_user_logs(user_id, created_at desc);

create index if not exists idx_assistant_user_logs_created
  on assistant_user_logs(created_at desc);

create table if not exists user_reminders (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  source_log_id uuid references assistant_user_logs(id) on delete set null,
  title         text not null,
  notes         text,
  reminder_at   timestamptz not null,
  status        text not null default 'pending' check (status in ('pending','done','canceled')),
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index if not exists idx_user_reminders_user
  on user_reminders(user_id, reminder_at asc);

create index if not exists idx_user_reminders_status
  on user_reminders(status, reminder_at asc);

drop trigger if exists trg_user_reminders_updated_at on user_reminders;
create trigger trg_user_reminders_updated_at
  before update on user_reminders
  for each row execute function set_row_updated_at();

alter table assistant_user_logs enable row level security;
alter table user_reminders      enable row level security;

drop policy if exists "assistant_logs_admin_select" on assistant_user_logs;
create policy "assistant_logs_admin_select" on assistant_user_logs
  for select using (auth_is_admin());

drop policy if exists "assistant_logs_admin_insert" on assistant_user_logs;
create policy "assistant_logs_admin_insert" on assistant_user_logs
  for insert with check (auth_is_admin());

drop policy if exists "assistant_logs_admin_update" on assistant_user_logs;
create policy "assistant_logs_admin_update" on assistant_user_logs
  for update using (auth_is_admin()) with check (auth_is_admin());

drop policy if exists "reminders_admin_select" on user_reminders;
create policy "reminders_admin_select" on user_reminders
  for select using (auth_is_admin());

drop policy if exists "reminders_admin_insert" on user_reminders;
create policy "reminders_admin_insert" on user_reminders
  for insert with check (auth_is_admin());

drop policy if exists "reminders_admin_update" on user_reminders;
create policy "reminders_admin_update" on user_reminders
  for update using (auth_is_admin()) with check (auth_is_admin());

-- ── Client Appointments ────────────────────
create table if not exists client_appointments (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid not null references profiles(id) on delete cascade,
  title         text not null,
  scheduled_at  timestamptz not null,
  status        text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index if not exists idx_client_appointments_user_id
  on client_appointments(user_id);

create index if not exists idx_client_appointments_scheduled_at
  on client_appointments(scheduled_at);

drop trigger if exists trg_client_appointments_updated_at on client_appointments;
create trigger trg_client_appointments_updated_at
  before update on client_appointments
  for each row execute function set_row_updated_at();

alter table client_appointments enable row level security;

-- Clients can view/insert their own appointments
drop policy if exists "appointments_user_select" on client_appointments;
create policy "appointments_user_select" on client_appointments
  for select using (auth.uid() = user_id);

drop policy if exists "appointments_user_insert" on client_appointments;
create policy "appointments_user_insert" on client_appointments
  for insert with check (auth.uid() = user_id);

-- Admins can view all appointments
drop policy if exists "appointments_admin_select" on client_appointments;
create policy "appointments_admin_select" on client_appointments
  for select using (auth_is_admin());

-- ── Admin Availability ─────────────────────────────────────────
create table if not exists admin_availability (
  id uuid default gen_random_uuid() primary key,
  admin_id uuid not null references auth.users(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'busy' check (status in ('available', 'busy')),
  title text,
  created_at timestamptz default now()
);

create index if not exists idx_admin_availability_time
  on admin_availability(start_time, end_time);

alter table admin_availability enable row level security;

-- Admins can manage their availability
drop policy if exists "availability_admin_all" on admin_availability;
create policy "availability_admin_all" on admin_availability
  for all using (auth_is_admin()) with check (auth_is_admin());

-- Users (clients or anonymous) can view availability so they can book
drop policy if exists "availability_public_read" on admin_availability;
create policy "availability_public_read" on admin_availability
  for select using (true);


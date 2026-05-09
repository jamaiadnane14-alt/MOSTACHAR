-- ════════════════════════════════════════════════════════════════
-- LEXIA MAROC — WhatsApp Tables Migration
-- Separate tables for WhatsApp users (phone-only, no auth.users).
-- Run this in Supabase SQL Editor AFTER the main migration.
-- Safe to re-run: uses IF NOT EXISTS.
-- ════════════════════════════════════════════════════════════════

-- ── WhatsApp Users (phone-based, no auth dependency) ──────────
create table if not exists whatsapp_users (
  id                  uuid primary key default gen_random_uuid(),
  phone               text unique not null,
  full_name           text not null default '',
  preferred_language  text default 'fr' check (preferred_language in ('fr','ar')),
  linked_profile_id   uuid references profiles(id) on delete set null,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index if not exists idx_wa_users_phone on whatsapp_users(phone);
create index if not exists idx_wa_users_linked on whatsapp_users(linked_profile_id)
  where linked_profile_id is not null;

-- ── WhatsApp Conversations ────────────────────────────────────
create table if not exists whatsapp_conversations (
  id                  uuid primary key default gen_random_uuid(),
  wa_user_id          uuid not null references whatsapp_users(id) on delete cascade,
  title               text not null default 'WhatsApp',
  language            text not null default 'fr',
  mode                text not null default 'agent' check (mode in ('agent','human')),
  message_count       int not null default 0,
  last_message        text,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

-- Backfill for existing installs (table created before mode column was added)
alter table whatsapp_conversations
  add column if not exists mode text not null default 'agent'
  check (mode in ('agent','human'));

create index if not exists idx_wa_conversations_user
  on whatsapp_conversations(wa_user_id, updated_at desc);

create index if not exists idx_wa_conversations_updated
  on whatsapp_conversations(updated_at desc);

-- ── WhatsApp Messages ─────────────────────────────────────────
create table if not exists whatsapp_messages (
  id                  uuid primary key default gen_random_uuid(),
  conversation_id     uuid not null references whatsapp_conversations(id) on delete cascade,
  role                text not null check (role in ('user','assistant')),
  content             text not null,
  metadata            jsonb,
  created_at          timestamptz default now()
);

create index if not exists idx_wa_messages_conv
  on whatsapp_messages(conversation_id, created_at asc);

-- Enable realtime for WhatsApp messages (needed for dashboard live updates)
alter publication supabase_realtime add table whatsapp_messages;

-- ── Trigger: update conversation stats on new WhatsApp message ─
create or replace function update_wa_conversation_on_message()
returns trigger language plpgsql as $$
begin
  update whatsapp_conversations
  set
    updated_at    = now(),
    message_count = message_count + 1,
    last_message  = case when new.role = 'user' then left(new.content, 120) else last_message end
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_update_wa_conversation on whatsapp_messages;
create trigger trg_update_wa_conversation
  after insert on whatsapp_messages
  for each row execute function update_wa_conversation_on_message();

-- ── Updated-at trigger for whatsapp_users ─────────────────────
drop trigger if exists trg_wa_users_updated_at on whatsapp_users;
create trigger trg_wa_users_updated_at
  before update on whatsapp_users
  for each row execute function set_row_updated_at();

-- ── RLS: service-role bypasses; admins can read via browser ───
alter table whatsapp_users         enable row level security;
alter table whatsapp_conversations enable row level security;
alter table whatsapp_messages      enable row level security;

-- Admin read/write on all WhatsApp tables
drop policy if exists "wa_users_admin" on whatsapp_users;
create policy "wa_users_admin" on whatsapp_users
  for all using (auth_is_admin()) with check (auth_is_admin());

drop policy if exists "wa_conversations_admin" on whatsapp_conversations;
create policy "wa_conversations_admin" on whatsapp_conversations
  for all using (auth_is_admin()) with check (auth_is_admin());

drop policy if exists "wa_messages_admin" on whatsapp_messages;
create policy "wa_messages_admin" on whatsapp_messages
  for all using (auth_is_admin()) with check (auth_is_admin());

-- ── Admin helper view: unified conversation list ──────────────
drop view if exists admin_all_conversations;
create view admin_all_conversations as
  -- Web client conversations
  select
    c.id,
    c.user_id,
    null::uuid as wa_user_id,
    'web' as source,
    c.title,
    null::text as mode,
    c.last_message,
    c.message_count,
    c.updated_at,
    c.created_at,
    p.full_name as client_name,
    p.email as client_email,
    p.phone as client_phone
  from conversations c
  left join profiles p on p.id = c.user_id

  union all

  -- WhatsApp conversations
  select
    wc.id,
    wu.linked_profile_id as user_id,
    wc.wa_user_id,
    'whatsapp' as source,
    wc.title,
    wc.mode,
    wc.last_message,
    wc.message_count,
    wc.updated_at,
    wc.created_at,
    wu.full_name as client_name,
    null as client_email,
    wu.phone as client_phone
  from whatsapp_conversations wc
  join whatsapp_users wu on wu.id = wc.wa_user_id

  ;

-- Note: ORDER BY is not allowed inside VIEW definition in Postgres.
-- Apply ordering at query time: SELECT * FROM admin_all_conversations ORDER BY updated_at DESC;

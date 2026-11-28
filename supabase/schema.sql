-- ============================================================================
-- আমরা (Amra) — Multi-User Messenger-Style Communication App
-- Supabase PostgreSQL + Auth + Realtime + Storage Setup / Upgrade Script
-- Run this entire script ONCE in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Profiles table (open to all registered users)
create table if not exists public.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  photo_url text not null default '' check (char_length(photo_url) <= 1500),
  availability text not null default 'available' check (availability in ('available', 'busy', 'sleeping', 'reply_later')),
  back_at_text text not null default '' check (char_length(back_at_text) <= 80),
  is_typing boolean not null default false,
  typing_conv_id text not null default '',
  typing_at timestamptz,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists typing_conv_id text not null default '';

-- Backfill profiles for any existing auth users who don't have a profile row yet
insert into public.profiles (uid, display_name)
select
  u.id,
  coalesce(
    nullif(left(trim(u.raw_user_meta_data ->> 'display_name'), 60), ''),
    nullif(left(split_part(coalesce(u.email, ''), '@', 1), 60), ''),
    'বন্ধু'
  )
from auth.users u
on conflict (uid) do nothing;

-- 2. Conversations table (one private 1-to-1 thread per pair of users)
create table if not exists public.conversations (
  id text primary key,
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  last_message_text text not null default '',
  last_message_type text not null default 'none',
  last_message_sender_uid text not null default '',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_distinct_users check (user_a <> user_b)
);

create index if not exists idx_conversations_user_a on public.conversations (user_a, last_message_at desc);
create index if not exists idx_conversations_user_b on public.conversations (user_b, last_message_at desc);

-- 3. Messages table (scoped to conversation_id + sender_uid + recipient_uid)
create table if not exists public.messages (
  id text primary key,
  conversation_id text not null default '',
  sender_uid uuid not null references auth.users(id) on delete cascade,
  recipient_uid uuid references auth.users(id) on delete cascade,
  type text not null check (type in ('text', 'image', 'voice', 'auto_note', 'call_log')),
  text text not null default '' check (char_length(text) <= 4000),
  media_url text not null default '' check (char_length(media_url) <= 1500),
  media_duration int not null default 0 check (media_duration >= 0 and media_duration <= 1800),
  waveform jsonb not null default '[]'::jsonb,
  reply_to_id text not null default '',
  reply_to_sender_uid text not null default '',
  reply_to_text text not null default '' check (char_length(reply_to_text) <= 300),
  reply_to_type text not null default 'none' check (reply_to_type in ('text', 'image', 'voice', 'auto_note', 'call_log', 'none')),
  status text not null default 'sent' check (status in ('sent', 'delivered', 'seen')),
  delivered_at timestamptz,
  seen_at timestamptz,
  is_edited boolean not null default false,
  edited_at timestamptz,
  is_deleted boolean not null default false,
  reply_later_flag boolean not null default false,
  reply_later_by text not null default '',
  reply_later_resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.messages
  add column if not exists conversation_id text not null default '';
alter table public.messages
  add column if not exists recipient_uid uuid references auth.users(id) on delete cascade;

create index if not exists idx_messages_conv_created on public.messages (conversation_id, created_at asc);
create index if not exists idx_messages_recipient on public.messages (recipient_uid, created_at desc);

-- Upgrade any legacy 2-user messages if exactly 2 profiles existed prior to multi-user upgrade
do $$
declare
  v_u1 uuid;
  v_u2 uuid;
  v_conv_id text;
begin
  if exists (select 1 from public.messages where conversation_id = '' or recipient_uid is null) then
    select uid into v_u1 from public.profiles order by created_at asc limit 1;
    select uid into v_u2 from public.profiles where uid <> v_u1 order by created_at asc limit 1;

    if v_u1 is not null and v_u2 is not null then
      v_conv_id := least(v_u1::text, v_u2::text) || '__' || greatest(v_u1::text, v_u2::text);
      insert into public.conversations (id, user_a, user_b, last_message_text, last_message_type, last_message_at)
      values (v_conv_id, least(v_u1, v_u2), greatest(v_u1, v_u2), '', 'none', now())
      on conflict (id) do nothing;

      update public.messages
      set conversation_id = v_conv_id,
          recipient_uid = case when sender_uid = v_u1 then v_u2 else v_u1 end
      where conversation_id = '' or recipient_uid is null;
    end if;
  end if;
end $$;

-- 4. Calls & ICE Candidates tables (peer-to-peer between any two users)
create table if not exists public.calls (
  id text primary key,
  conversation_id text not null default '',
  caller_uid uuid not null references auth.users(id) on delete cascade,
  callee_uid uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('audio', 'video')),
  status text not null check (status in ('ringing', 'active', 'ended', 'declined', 'missed')),
  offer_sdp text not null default '',
  offer_type text not null default '' check (offer_type in ('offer', '')),
  answer_sdp text not null default '',
  answer_type text not null default '' check (answer_type in ('answer', '')),
  duration_seconds int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);

alter table public.calls
  add column if not exists conversation_id text not null default '';

create index if not exists idx_calls_callee_status on public.calls (callee_uid, status, created_at desc);

create table if not exists public.call_candidates (
  id text primary key,
  call_id text not null references public.calls(id) on delete cascade,
  kind text not null check (kind in ('offer', 'answer')),
  sender_uid uuid not null references auth.users(id) on delete cascade,
  caller_uid uuid not null,
  callee_uid uuid not null,
  candidate text not null,
  sdp_mid text not null default '',
  sdp_mline_index int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_call_candidates_call_kind on public.call_candidates (call_id, kind, created_at asc);

-- 5. RPC Functions (Profile Registration, Conversation Creation, Clear Chat)
create or replace function public.ensure_user_profile(p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  v_clean_name := coalesce(nullif(left(trim(p_display_name), 60), ''), 'বন্ধু');

  insert into public.profiles (uid, display_name)
  values (v_uid, v_clean_name)
  on conflict (uid) do update
  set last_seen = now(),
      updated_at = now();

  return jsonb_build_object('ok', true, 'uid', v_uid);
end;
$$;

create or replace function public.get_or_create_conversation(p_partner_uid uuid)
returns public.conversations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ua uuid;
  v_ub uuid;
  v_conv_id text;
  v_row public.conversations%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;
  if p_partner_uid is null or p_partner_uid = v_uid then
    raise exception 'INVALID_PARTNER';
  end if;

  v_ua := least(v_uid, p_partner_uid);
  v_ub := greatest(v_uid, p_partner_uid);
  v_conv_id := v_ua::text || '__' || v_ub::text;

  insert into public.conversations (id, user_a, user_b)
  values (v_conv_id, v_ua, v_ub)
  on conflict (id) do nothing;

  select * into v_row
  from public.conversations
  where id = v_conv_id;

  return v_row;
end;
$$;

create or replace function public.clear_conversation_messages(p_conversation_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if not exists (
    select 1 from public.conversations
    where id = p_conversation_id
      and (user_a = v_uid or user_b = v_uid)
  ) then
    raise exception 'UNAUTHORIZED';
  end if;

  delete from public.messages where conversation_id = p_conversation_id;

  update public.conversations
  set last_message_text = '',
      last_message_type = 'none',
      last_message_sender_uid = '',
      updated_at = now()
  where id = p_conversation_id;
end;
$$;

-- Trigger to auto-create a profile whenever a new user registers via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 60), ''),
    nullif(left(split_part(coalesce(new.email, ''), '@', 1), 60), ''),
    'বন্ধু'
  );
  insert into public.profiles (uid, display_name)
  values (new.id, v_name)
  on conflict (uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 6. Row Level Security (Multi-User Open Registration, Strictly Private 1-to-1 Chats & Calls)
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.calls enable row level security;
alter table public.call_candidates enable row level security;

-- Profiles: any signed-in user can discover other users to chat/call, and edit only their own profile
drop policy if exists "Room members can read profiles" on public.profiles;
drop policy if exists "Authenticated users can read profiles" on public.profiles;
create policy "Authenticated users can read profiles"
  on public.profiles for select
  using (auth.uid() is not null);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = uid);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = uid)
  with check (auth.uid() = uid);

-- Conversations: strictly private to the two participants
drop policy if exists "Participants can read conversations" on public.conversations;
create policy "Participants can read conversations"
  on public.conversations for select
  using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "Participants can create conversations" on public.conversations;
create policy "Participants can create conversations"
  on public.conversations for insert
  with check ((auth.uid() = user_a or auth.uid() = user_b) and user_a <> user_b);

drop policy if exists "Participants can update conversations" on public.conversations;
create policy "Participants can update conversations"
  on public.conversations for update
  using (auth.uid() = user_a or auth.uid() = user_b)
  with check (auth.uid() = user_a or auth.uid() = user_b);

-- Messages: strictly private to sender & recipient
drop policy if exists "Room members can read messages" on public.messages;
drop policy if exists "Participants can read messages" on public.messages;
create policy "Participants can read messages"
  on public.messages for select
  using (auth.uid() = sender_uid or auth.uid() = recipient_uid);

drop policy if exists "Room members can send messages" on public.messages;
drop policy if exists "Users can send messages" on public.messages;
create policy "Users can send messages"
  on public.messages for insert
  with check (auth.uid() = sender_uid and recipient_uid is not null and sender_uid <> recipient_uid);

drop policy if exists "Room members can update messages" on public.messages;
drop policy if exists "Participants can update messages" on public.messages;
create policy "Participants can update messages"
  on public.messages for update
  using (auth.uid() = sender_uid or auth.uid() = recipient_uid)
  with check (auth.uid() = sender_uid or auth.uid() = recipient_uid);

drop policy if exists "Room members can delete messages" on public.messages;
drop policy if exists "Participants can delete messages" on public.messages;
create policy "Participants can delete messages"
  on public.messages for delete
  using (auth.uid() = sender_uid or auth.uid() = recipient_uid);

-- Calls: strictly private to caller & callee
drop policy if exists "Call participants can read calls" on public.calls;
create policy "Call participants can read calls"
  on public.calls for select
  using (auth.uid() = caller_uid or auth.uid() = callee_uid);

drop policy if exists "Caller can create calls" on public.calls;
create policy "Caller can create calls"
  on public.calls for insert
  with check (auth.uid() = caller_uid and caller_uid <> callee_uid);

drop policy if exists "Call participants can update calls" on public.calls;
create policy "Call participants can update calls"
  on public.calls for update
  using (auth.uid() = caller_uid or auth.uid() = callee_uid)
  with check (auth.uid() = caller_uid or auth.uid() = callee_uid);

-- ICE Candidates: strictly private to caller & callee
drop policy if exists "Call participants can read candidates" on public.call_candidates;
create policy "Call participants can read candidates"
  on public.call_candidates for select
  using (auth.uid() = caller_uid or auth.uid() = callee_uid);

drop policy if exists "Call participants can insert candidates" on public.call_candidates;
create policy "Call participants can insert candidates"
  on public.call_candidates for insert
  with check (
    auth.uid() = sender_uid
    and (auth.uid() = caller_uid or auth.uid() = callee_uid)
  );

-- 7. Enable Realtime
alter table public.profiles replica identity full;
alter table public.conversations replica identity full;
alter table public.messages replica identity full;
alter table public.calls replica identity full;
alter table public.call_candidates replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['profiles', 'conversations', 'messages', 'calls', 'call_candidates']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

-- 8. Storage Bucket & Policies for Voice Messages, Images & Avatars
insert into storage.buckets (id, name, public)
values ('amra-media', 'amra-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read amra-media" on storage.objects;
create policy "Public read amra-media"
  on storage.objects for select
  using (bucket_id = 'amra-media');

drop policy if exists "Room members upload amra-media" on storage.objects;
drop policy if exists "Authenticated users upload amra-media" on storage.objects;
create policy "Authenticated users upload amra-media"
  on storage.objects for insert
  with check (bucket_id = 'amra-media' and auth.uid() is not null);

drop policy if exists "Room members update amra-media" on storage.objects;
drop policy if exists "Authenticated users update amra-media" on storage.objects;
create policy "Authenticated users update amra-media"
  on storage.objects for update
  using (bucket_id = 'amra-media' and auth.uid() is not null);

drop policy if exists "Room members delete amra-media" on storage.objects;
drop policy if exists "Authenticated users delete amra-media" on storage.objects;
create policy "Authenticated users delete amra-media"
  on storage.objects for delete
  using (bucket_id = 'amra-media' and auth.uid() is not null);

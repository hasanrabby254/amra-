-- ============================================================================
-- আমরা (Amra) — Private Two-Person Communication App
-- Supabase PostgreSQL + Auth + Realtime + Storage Setup Script
-- Run this entire script ONCE in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tables
create table if not exists public.room_meta (
  id text primary key default 'main',
  member_uids uuid[] not null default '{}',
  member_count int not null default 0,
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.registration_gate (
  id text primary key default 'main',
  member_count int not null default 0,
  is_closed boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.registration_gate (id, member_count, is_closed)
values ('main', 0, false)
on conflict (id) do nothing;

create table if not exists public.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  photo_url text not null default '' check (char_length(photo_url) <= 1500),
  availability text not null default 'available' check (availability in ('available', 'busy', 'sleeping', 'reply_later')),
  back_at_text text not null default '' check (char_length(back_at_text) <= 80),
  is_typing boolean not null default false,
  typing_at timestamptz,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id text primary key,
  sender_uid uuid not null references auth.users(id) on delete cascade,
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

create index if not exists idx_messages_created_at on public.messages (created_at asc);

create table if not exists public.calls (
  id text primary key,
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

-- 2. Helper & Atomic 2-User Seat Claim Functions
create or replace function public.is_room_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.room_meta
    where id = 'main'
      and auth.uid() = any(member_uids)
  );
$$;

create or replace function public.claim_room_seat(p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.room_meta%rowtype;
  v_next_uids uuid[];
  v_count int;
  v_locked boolean;
  v_clean_name text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  v_clean_name := coalesce(nullif(left(trim(p_display_name), 60), ''), 'বন্ধু');

  insert into public.room_meta (id, member_uids, member_count, is_locked)
  values ('main', '{}', 0, false)
  on conflict (id) do nothing;

  select * into v_room
  from public.room_meta
  where id = 'main'
  for update;

  if v_uid = any(v_room.member_uids) then
    insert into public.profiles (uid, display_name)
    values (v_uid, v_clean_name)
    on conflict (uid) do nothing;

    return jsonb_build_object(
      'ok', true,
      'member_count', v_room.member_count,
      'is_locked', v_room.is_locked
    );
  end if;

  if v_room.is_locked or coalesce(array_length(v_room.member_uids, 1), 0) >= 2 then
    raise exception 'ROOM_FULL';
  end if;

  v_next_uids := array_append(v_room.member_uids, v_uid);
  v_count := coalesce(array_length(v_next_uids, 1), 0);
  v_locked := (v_count >= 2);

  update public.room_meta
  set member_uids = v_next_uids,
      member_count = v_count,
      is_locked = v_locked,
      updated_at = now()
  where id = 'main';

  insert into public.registration_gate (id, member_count, is_closed, updated_at)
  values ('main', v_count, v_locked, now())
  on conflict (id) do update
  set member_count = excluded.member_count,
      is_closed = excluded.is_closed,
      updated_at = excluded.updated_at;

  insert into public.profiles (uid, display_name)
  values (v_uid, v_clean_name)
  on conflict (uid) do nothing;

  return jsonb_build_object(
    'ok', true,
    'member_count', v_count,
    'is_locked', v_locked
  );
end;
$$;

create or replace function public.clear_room_messages()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_room_member() then
    raise exception 'UNAUTHORIZED';
  end if;
  delete from public.messages;
end;
$$;

-- 3. Row Level Security (Strict 2-User Isolation)
alter table public.room_meta enable row level security;
alter table public.registration_gate enable row level security;
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.calls enable row level security;
alter table public.call_candidates enable row level security;

drop policy if exists "Anyone can read registration gate" on public.registration_gate;
create policy "Anyone can read registration gate"
  on public.registration_gate for select
  using (true);

drop policy if exists "Room members can read room_meta" on public.room_meta;
create policy "Room members can read room_meta"
  on public.room_meta for select
  using (public.is_room_member());

drop policy if exists "Room members can read profiles" on public.profiles;
create policy "Room members can read profiles"
  on public.profiles for select
  using (public.is_room_member());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (public.is_room_member() and auth.uid() = uid);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (public.is_room_member() and auth.uid() = uid)
  with check (public.is_room_member() and auth.uid() = uid);

drop policy if exists "Room members can read messages" on public.messages;
create policy "Room members can read messages"
  on public.messages for select
  using (public.is_room_member());

drop policy if exists "Room members can send messages" on public.messages;
create policy "Room members can send messages"
  on public.messages for insert
  with check (public.is_room_member() and auth.uid() = sender_uid);

drop policy if exists "Room members can update messages" on public.messages;
create policy "Room members can update messages"
  on public.messages for update
  using (public.is_room_member())
  with check (public.is_room_member());

drop policy if exists "Room members can delete messages" on public.messages;
create policy "Room members can delete messages"
  on public.messages for delete
  using (public.is_room_member());

drop policy if exists "Call participants can read calls" on public.calls;
create policy "Call participants can read calls"
  on public.calls for select
  using (public.is_room_member() and (auth.uid() = caller_uid or auth.uid() = callee_uid));

drop policy if exists "Caller can create calls" on public.calls;
create policy "Caller can create calls"
  on public.calls for insert
  with check (public.is_room_member() and auth.uid() = caller_uid);

drop policy if exists "Call participants can update calls" on public.calls;
create policy "Call participants can update calls"
  on public.calls for update
  using (public.is_room_member() and (auth.uid() = caller_uid or auth.uid() = callee_uid))
  with check (public.is_room_member() and (auth.uid() = caller_uid or auth.uid() = callee_uid));

drop policy if exists "Call participants can read candidates" on public.call_candidates;
create policy "Call participants can read candidates"
  on public.call_candidates for select
  using (public.is_room_member() and (auth.uid() = caller_uid or auth.uid() = callee_uid));

drop policy if exists "Call participants can insert candidates" on public.call_candidates;
create policy "Call participants can insert candidates"
  on public.call_candidates for insert
  with check (
    public.is_room_member()
    and auth.uid() = sender_uid
    and (auth.uid() = caller_uid or auth.uid() = callee_uid)
  );

-- 4. Enable Realtime
alter table public.room_meta replica identity full;
alter table public.profiles replica identity full;
alter table public.messages replica identity full;
alter table public.calls replica identity full;
alter table public.call_candidates replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['room_meta', 'profiles', 'messages', 'calls', 'call_candidates']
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

-- 5. Storage Bucket & Policies for Voice Messages, Images & Avatars
insert into storage.buckets (id, name, public)
values ('amra-media', 'amra-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read amra-media" on storage.objects;
create policy "Public read amra-media"
  on storage.objects for select
  using (bucket_id = 'amra-media');

drop policy if exists "Room members upload amra-media" on storage.objects;
create policy "Room members upload amra-media"
  on storage.objects for insert
  with check (bucket_id = 'amra-media' and public.is_room_member());

drop policy if exists "Room members update amra-media" on storage.objects;
create policy "Room members update amra-media"
  on storage.objects for update
  using (bucket_id = 'amra-media' and public.is_room_member());

drop policy if exists "Room members delete amra-media" on storage.objects;
create policy "Room members delete amra-media"
  on storage.objects for delete
  using (bucket_id = 'amra-media' and public.is_room_member());

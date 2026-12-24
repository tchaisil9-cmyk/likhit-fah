-- ลิขิตฟ้า (ชะตาเหนือแผ่นดิน) — Initial Supabase Backend Schema
-- Includes:
--   1. private helper schema (is_admin, triggers — never exposed via Data API)
--   2. public.profiles (Google Auth profile + protected is_admin flag)
--   3. public.game_saves (5 cloud save slots per user)
--   4. public.user_meta (permanent achievements & ancestors sync)
--   5. public.game_logs (telemetry, sync events, client errors)
--   6. public.leaderboard_entries (public dynasty/ancestor rankings)

-- ---------------------------------------------------------------------------
-- 1. Private helper schema & functions
-- ---------------------------------------------------------------------------
create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_avatar text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    'จอมยุทธ์นิรนาม'
  );
  v_name := left(v_name, 60);

  v_avatar := nullif(btrim(coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    ''
  )), '');
  if v_avatar is not null and char_length(v_avatar) > 500 then
    v_avatar := null;
  end if;

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, v_name, v_avatar)
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function private.protect_profile_admin_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_admin is distinct from old.is_admin
     and current_user in ('authenticated', 'anon') then
    raise exception 'Permission denied: cannot modify is_admin';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. public.profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'จอมยุทธ์นิรนาม'
    check (char_length(display_name) between 1 and 60),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  is_admin boolean not null default false,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_last_seen on public.profiles (last_seen_at desc);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists trg_profiles_protect_admin on public.profiles;
create trigger trg_profiles_protect_admin
  before update on public.profiles
  for each row execute function private.protect_profile_admin_flag();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Admin check helper (in private schema, returns bool only, avoids RLS recursion)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.is_admin = true
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id and is_admin = false);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- 3. public.game_saves (5 cloud save slots per user)
-- ---------------------------------------------------------------------------
create table if not exists public.game_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot integer not null check (slot between 1 and 5),
  schema_version integer not null default 2 check (schema_version >= 1),
  summary jsonb not null default '{}'::jsonb,
  payload jsonb not null,
  client_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot)
);

create index if not exists idx_game_saves_updated_at on public.game_saves (updated_at desc);

drop trigger if exists trg_game_saves_updated_at on public.game_saves;
create trigger trg_game_saves_updated_at
  before update on public.game_saves
  for each row execute function private.set_updated_at();

alter table public.game_saves enable row level security;

drop policy if exists "game_saves_select_own_or_admin" on public.game_saves;
create policy "game_saves_select_own_or_admin"
  on public.game_saves for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "game_saves_insert_own" on public.game_saves;
create policy "game_saves_insert_own"
  on public.game_saves for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "game_saves_update_own" on public.game_saves;
create policy "game_saves_update_own"
  on public.game_saves for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "game_saves_delete_own_or_admin" on public.game_saves;
create policy "game_saves_delete_own_or_admin"
  on public.game_saves for delete
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 4. public.user_meta (achievements + permanent ancestors)
-- ---------------------------------------------------------------------------
create table if not exists public.user_meta (
  user_id uuid primary key references auth.users(id) on delete cascade,
  achievements jsonb not null default '[]'::jsonb
    check (jsonb_typeof(achievements) = 'array'),
  ancestors jsonb not null default '[]'::jsonb
    check (jsonb_typeof(ancestors) = 'array'),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_meta_updated_at on public.user_meta;
create trigger trg_user_meta_updated_at
  before update on public.user_meta
  for each row execute function private.set_updated_at();

alter table public.user_meta enable row level security;

drop policy if exists "user_meta_select_own_or_admin" on public.user_meta;
create policy "user_meta_select_own_or_admin"
  on public.user_meta for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "user_meta_insert_own" on public.user_meta;
create policy "user_meta_insert_own"
  on public.user_meta for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_meta_update_own" on public.user_meta;
create policy "user_meta_update_own"
  on public.user_meta for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 5. public.game_logs (telemetry, sync events, client errors)
-- ---------------------------------------------------------------------------
create table if not exists public.game_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (
    event_type in (
      'life_start',
      'death',
      'age_milestone',
      'save_sync',
      'save_load',
      'cloud_conflict',
      'auth_login',
      'client_error',
      'leaderboard_submit'
    )
  ),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_game_logs_created_at on public.game_logs (created_at desc);
create index if not exists idx_game_logs_type_created on public.game_logs (event_type, created_at desc);
create index if not exists idx_game_logs_user_created on public.game_logs (user_id, created_at desc);

alter table public.game_logs enable row level security;

drop policy if exists "game_logs_insert_own" on public.game_logs;
create policy "game_logs_insert_own"
  on public.game_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "game_logs_select_admin" on public.game_logs;
create policy "game_logs_select_admin"
  on public.game_logs for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "game_logs_delete_admin" on public.game_logs;
create policy "game_logs_delete_admin"
  on public.game_logs for delete
  to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 6. public.leaderboard_entries (public dynasty hall of fame)
-- ---------------------------------------------------------------------------
create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ancestor_id text not null check (char_length(ancestor_id) between 1 and 120),
  player_display_name text not null check (char_length(player_display_name) between 1 and 60),
  full_name text not null check (char_length(full_name) between 1 and 60),
  family_name text not null default '' check (char_length(family_name) <= 40),
  epitaph_title text not null default '' check (char_length(epitaph_title) <= 80),
  office_title text not null default '' check (char_length(office_title) <= 80),
  generation integer not null default 1 check (generation between 1 and 1000),
  age_at_death integer not null check (age_at_death between 0 and 200),
  qi_realm integer not null default 0 check (qi_realm between 0 and 5),
  final_wealth bigint not null default 0 check (final_wealth >= 0),
  score integer not null check (score between 0 and 10000000),
  cause_of_death text not null default '' check (char_length(cause_of_death) <= 120),
  created_at timestamptz not null default now(),
  unique (user_id, ancestor_id)
);

create index if not exists idx_leaderboard_score on public.leaderboard_entries (score desc, created_at asc);
create index if not exists idx_leaderboard_wealth on public.leaderboard_entries (final_wealth desc, created_at asc);
create index if not exists idx_leaderboard_gen on public.leaderboard_entries (generation desc, score desc);
create index if not exists idx_leaderboard_user on public.leaderboard_entries (user_id);

alter table public.leaderboard_entries enable row level security;

drop policy if exists "leaderboard_select_public" on public.leaderboard_entries;
create policy "leaderboard_select_public"
  on public.leaderboard_entries for select
  to anon, authenticated
  using (true);

drop policy if exists "leaderboard_insert_own" on public.leaderboard_entries;
create policy "leaderboard_insert_own"
  on public.leaderboard_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "leaderboard_update_own" on public.leaderboard_entries;
create policy "leaderboard_update_own"
  on public.leaderboard_entries for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "leaderboard_delete_own_or_admin" on public.leaderboard_entries;
create policy "leaderboard_delete_own_or_admin"
  on public.leaderboard_entries for delete
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 7. Explicit Data API role grants (safe alongside RLS)
-- ---------------------------------------------------------------------------
grant select on public.leaderboard_entries to anon;
grant select, insert, update, delete on public.leaderboard_entries to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.game_saves to authenticated;
grant select, insert, update on public.user_meta to authenticated;
grant insert, select, delete on public.game_logs to authenticated;
grant usage, select on sequence public.game_logs_id_seq to authenticated;

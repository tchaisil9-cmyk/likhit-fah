-- ลิขิตฟ้า — Security Hardening Migration (matches live DB)
-- 1. CHECK constraints on profiles, leaderboard_entries, user_meta, game_logs, game_saves
-- 2. Lock game_saves RLS to slot = 1 for regular players (slots 2-5 Admin only)
-- 3. Protect game_saves.admin_edited_at from non-admin tampering
-- 4. Lock leaderboard_entries UPDATE to Admins only
-- 5. Rate-limit game_logs to 30 rows / minute / user

-- Profiles display_name length cap
alter table public.profiles
  drop constraint if exists chk_profiles_display_name_len;
alter table public.profiles
  add constraint chk_profiles_display_name_len
  check (char_length(display_name) between 1 and 40);

-- Leaderboard range constraints
alter table public.leaderboard_entries
  drop constraint if exists chk_leaderboard_score_range,
  drop constraint if exists chk_leaderboard_age_range,
  drop constraint if exists chk_leaderboard_qi_range,
  drop constraint if exists chk_leaderboard_wealth_range;
alter table public.leaderboard_entries
  add constraint chk_leaderboard_score_range check (score >= 0 and score <= 50000),
  add constraint chk_leaderboard_age_range check (age_at_death >= 1 and age_at_death <= 180),
  add constraint chk_leaderboard_qi_range check (qi_realm >= 0 and qi_realm <= 5),
  add constraint chk_leaderboard_wealth_range check (final_wealth >= 0 and final_wealth <= 100000000000);

-- user_meta size cap (256 KB)
alter table public.user_meta
  drop constraint if exists chk_user_meta_size;
alter table public.user_meta
  add constraint chk_user_meta_size
  check (octet_length(achievements::text) + octet_length(ancestors::text) <= 262144);

-- game_logs index & meta size cap (4 KB)
create index if not exists idx_game_logs_user_created
  on public.game_logs (user_id, created_at desc);
alter table public.game_logs
  drop constraint if exists chk_game_logs_meta_size;
alter table public.game_logs
  add constraint chk_game_logs_meta_size
  check (octet_length(meta::text) <= 4096) not valid;

-- game_saves validation constraints (NOT VALID so legacy pre-v1.4 saves remain readable)
alter table public.game_saves
  drop constraint if exists chk_game_saves_payload_size,
  drop constraint if exists chk_game_saves_silver_range,
  drop constraint if exists chk_game_saves_bank_range,
  drop constraint if exists chk_game_saves_assets_cap,
  drop constraint if exists chk_game_saves_stats_range,
  drop constraint if exists chk_game_saves_qi_range;
alter table public.game_saves
  add constraint chk_game_saves_payload_size
  check (octet_length(payload::text) <= 524288) not valid;
alter table public.game_saves
  add constraint chk_game_saves_silver_range
  check (
    jsonb_typeof(payload -> 'state' -> 'silver') = 'number'
    and (payload -> 'state' ->> 'silver')::numeric between 0 and 100000000000
  ) not valid;
alter table public.game_saves
  add constraint chk_game_saves_bank_range
  check (
    (payload -> 'state' -> 'bankSavings') is null
    or jsonb_typeof(payload -> 'state' -> 'bankSavings') = 'null'
    or (
      jsonb_typeof(payload -> 'state' -> 'bankSavings') = 'number'
      and (payload -> 'state' ->> 'bankSavings')::numeric between 0 and 100000000000
    )
  ) not valid;
alter table public.game_saves
  add constraint chk_game_saves_assets_cap
  check (
    coalesce(case when jsonb_typeof(payload -> 'state' -> 'businesses') = 'array' then jsonb_array_length(payload -> 'state' -> 'businesses') else 0 end, 0) <= 10
    and coalesce(case when jsonb_typeof(payload -> 'state' -> 'properties') = 'array' then jsonb_array_length(payload -> 'state' -> 'properties') else 0 end, 0) <= 12
  ) not valid;
alter table public.game_saves
  add constraint chk_game_saves_stats_range
  check (
    jsonb_typeof(payload -> 'state' -> 'stats') = 'object'
    and coalesce((payload -> 'state' -> 'stats' ->> 'health')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'mind')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'intellect')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'charisma')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'martial')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'filial')::numeric, 0) between 0 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'reputation')::numeric, 0) between -100 and 100
    and coalesce((payload -> 'state' -> 'stats' ->> 'karma')::numeric, 0) between -100 and 100
  ) not valid;
alter table public.game_saves
  add constraint chk_game_saves_qi_range
  check (
    (payload -> 'state' -> 'jianghu' -> 'qiRealm') is null
    or (payload -> 'state' -> 'jianghu' ->> 'qiRealm')::numeric between 0 and 5
  ) not valid;

-- 1. Lock game_saves RLS to slot = 1 for regular players (slots 2-5 Admin only)
drop policy if exists "game_saves_select_own_or_admin" on public.game_saves;
create policy "game_saves_select_own_or_admin"
  on public.game_saves for select to authenticated
  using (((select auth.uid()) = user_id and slot = 1) or (select private.is_admin()));

drop policy if exists "game_saves_insert_own" on public.game_saves;
create policy "game_saves_insert_own"
  on public.game_saves for insert to authenticated
  with check (((select auth.uid()) = user_id and slot = 1) or (select private.is_admin()));

drop policy if exists "game_saves_update_own_or_admin" on public.game_saves;
create policy "game_saves_update_own_or_admin"
  on public.game_saves for update to authenticated
  using (((select auth.uid()) = user_id and slot = 1) or (select private.is_admin()))
  with check (((select auth.uid()) = user_id and slot = 1) or (select private.is_admin()));

drop policy if exists "game_saves_delete_own_or_admin" on public.game_saves;
create policy "game_saves_delete_own_or_admin"
  on public.game_saves for delete to authenticated
  using (((select auth.uid()) = user_id and slot = 1) or (select private.is_admin()));

-- 2. Protect game_saves.admin_edited_at from non-admin modification
create or replace function private.protect_game_save_admin_ts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not coalesce((select private.is_admin()), false) then
    if tg_op = 'INSERT' and new.admin_edited_at is not null then
      raise exception 'Permission denied: cannot set admin_edited_at';
    elsif tg_op = 'UPDATE' and new.admin_edited_at is distinct from old.admin_edited_at then
      raise exception 'Permission denied: cannot modify admin_edited_at';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_game_saves_protect_ts on public.game_saves;
create trigger trg_game_saves_protect_ts
  before insert or update on public.game_saves
  for each row execute function private.protect_game_save_admin_ts();

-- 3. Lock leaderboard_entries UPDATE to Admins only
drop policy if exists "leaderboard_update_own_or_admin" on public.leaderboard_entries;
create policy "leaderboard_update_admin_only"
  on public.leaderboard_entries for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 4. Rate-limit game_logs to 30 rows / minute / user
create or replace function private.validate_game_log_rate()
returns trigger language plpgsql set search_path = '' as $$
declare recent_count integer;
begin
  if new.user_id is not null and not coalesce((select private.is_admin()), false) then
    select count(*) into recent_count
    from public.game_logs gl
    where gl.user_id = new.user_id and gl.created_at > now() - interval '1 minute';
    if recent_count >= 30 then
      raise exception 'Rate limit exceeded: too many game_logs per minute';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_game_logs_rate on public.game_logs;
create trigger trg_game_logs_rate
  before insert on public.game_logs
  for each row execute function private.validate_game_log_rate();

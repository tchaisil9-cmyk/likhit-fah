-- ลิขิตฟ้า — Player Bug Reports & Full Admin Backend v3 Migration
-- 1. public.bug_reports table with rich <=16 KB auto-diagnostics snapshot
-- 2. Strict RLS: players read/insert own reports; admins read/update/delete all
-- 3. Rate-limit trigger (max 5 reports / 10 min / non-admin user)
-- 4. Extend game_logs.event_type CHECK to allow 'bug_report'
-- 5. Add bug_reports to supabase_realtime publication for live Admin notifications

create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  reporter_name text not null default 'ผู้เล่น'
    check (char_length(reporter_name) between 1 and 60),
  category text not null check (
    category in (
      'ui_visual',
      'gameplay_logic',
      'save_cloud',
      'romance_clan',
      'minigame',
      'audio_perf',
      'other'
    )
  ),
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  title text not null check (char_length(title) between 2 and 120),
  description text not null check (char_length(description) between 5 and 2000),
  steps_to_reproduce text not null default ''
    check (char_length(steps_to_reproduce) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'resolved', 'wontfix')),
  admin_note text not null default ''
    check (char_length(admin_note) <= 1000),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  app_version text not null default 'v1.8'
    check (char_length(app_version) <= 24),
  diagnostics jsonb not null default '{}'::jsonb
    check (octet_length(diagnostics::text) <= 16384),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bug_reports_status_created
  on public.bug_reports (status, created_at desc);

create index if not exists idx_bug_reports_user_created
  on public.bug_reports (user_id, created_at desc);

alter table public.bug_reports enable row level security;

revoke all on table public.bug_reports from public, anon;
grant select, insert, update, delete on table public.bug_reports to authenticated;

drop policy if exists "bug_reports_select_own_or_admin" on public.bug_reports;
create policy "bug_reports_select_own_or_admin"
  on public.bug_reports for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "bug_reports_insert_own" on public.bug_reports;
create policy "bug_reports_insert_own"
  on public.bug_reports for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'open'
    and admin_note = ''
    and resolved_by is null
    and resolved_at is null
  );

drop policy if exists "bug_reports_update_admin" on public.bug_reports;
create policy "bug_reports_update_admin"
  on public.bug_reports for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "bug_reports_delete_admin" on public.bug_reports;
create policy "bug_reports_delete_admin"
  on public.bug_reports for delete
  to authenticated
  using ((select private.is_admin()));

drop trigger if exists trg_bug_reports_updated_at on public.bug_reports;
create trigger trg_bug_reports_updated_at
  before update on public.bug_reports
  for each row execute function private.set_updated_at();

create or replace function private.validate_bug_report_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_count integer;
begin
  if new.user_id is not null and not coalesce((select private.is_admin()), false) then
    select count(*) into recent_count
    from public.bug_reports br
    where br.user_id = new.user_id
      and br.created_at > now() - interval '10 minutes';
    if recent_count >= 5 then
      raise exception 'ส่งรายงานบัคถี่เกินไป (สูงสุด 5 ครั้งใน 10 นาที) กรุณารอสักครู่แล้วลองใหม่';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.validate_bug_report_rate() from public;

drop trigger if exists trg_bug_reports_rate on public.bug_reports;
create trigger trg_bug_reports_rate
  before insert on public.bug_reports
  for each row execute function private.validate_bug_report_rate();

-- Extend game_logs event_type CHECK to include 'bug_report'
alter table public.game_logs
  drop constraint if exists game_logs_event_type_check;
alter table public.game_logs
  add constraint game_logs_event_type_check
  check (
    event_type in (
      'life_start',
      'death',
      'age_milestone',
      'save_sync',
      'save_load',
      'cloud_conflict',
      'auth_login',
      'client_error',
      'leaderboard_submit',
      'bug_report'
    )
  );

-- Enable Realtime INSERT notifications for online Admins
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bug_reports'
  ) then
    alter publication supabase_realtime add table public.bug_reports;
  end if;
end;
$$;

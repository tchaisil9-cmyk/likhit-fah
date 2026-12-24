-- ลิขิตฟ้า — Admin v2 Migration
-- 1. Allow admins to update other players' cloud saves (with audit logging)
-- 2. Add is_hidden moderation flag on leaderboard_entries (protected from non-admin edits)
-- 3. Add admin_messages & admin_message_receipts (deliver messages/gifts into Life Journal)
-- 4. Add admin_audit_logs (admin action history)

-- ---------------------------------------------------------------------------
-- 1. Allow admin UPDATE on public.game_saves
-- ---------------------------------------------------------------------------
drop policy if exists "game_saves_update_own" on public.game_saves;
drop policy if exists "game_saves_update_own_or_admin" on public.game_saves;
create policy "game_saves_update_own_or_admin"
  on public.game_saves for update
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 2. Leaderboard moderation (is_hidden)
-- ---------------------------------------------------------------------------
alter table public.leaderboard_entries
  add column if not exists is_hidden boolean not null default false;

create index if not exists idx_leaderboard_visible_score
  on public.leaderboard_entries (score desc, created_at asc)
  where is_hidden = false;

create or replace function private.protect_leaderboard_hidden_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_hidden is distinct from old.is_hidden
     and not (select private.is_admin()) then
    raise exception 'Permission denied: only admins can change is_hidden';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_leaderboard_protect_hidden on public.leaderboard_entries;
create trigger trg_leaderboard_protect_hidden
  before update on public.leaderboard_entries
  for each row execute function private.protect_leaderboard_hidden_flag();

drop policy if exists "leaderboard_select_public" on public.leaderboard_entries;
drop policy if exists "leaderboard_select_anon" on public.leaderboard_entries;
drop policy if exists "leaderboard_select_auth" on public.leaderboard_entries;

create policy "leaderboard_select_anon"
  on public.leaderboard_entries for select
  to anon
  using (is_hidden = false);

create policy "leaderboard_select_auth"
  on public.leaderboard_entries for select
  to authenticated
  using (
    is_hidden = false
    or (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "leaderboard_update_own" on public.leaderboard_entries;
drop policy if exists "leaderboard_update_own_or_admin" on public.leaderboard_entries;
create policy "leaderboard_update_own_or_admin"
  on public.leaderboard_entries for update
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "leaderboard_insert_own" on public.leaderboard_entries;
create policy "leaderboard_insert_own"
  on public.leaderboard_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id and is_hidden = false);

-- ---------------------------------------------------------------------------
-- 3. public.admin_messages & public.admin_message_receipts
-- ---------------------------------------------------------------------------
create table if not exists public.admin_messages (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references auth.users(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  body text not null check (char_length(body) between 1 and 600),
  tone text not null default 'gold' check (tone in ('gold','good','neutral','bad','danger')),
  gift_silver bigint not null default 0 check (gift_silver between 0 and 100000000),
  gift_health integer not null default 0 check (gift_health between 0 and 100),
  gift_mind integer not null default 0 check (gift_mind between 0 and 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_messages_recipient_created
  on public.admin_messages (recipient_id, created_at desc);

alter table public.admin_messages enable row level security;

drop policy if exists "admin_messages_select_target_or_admin" on public.admin_messages;
create policy "admin_messages_select_target_or_admin"
  on public.admin_messages for select
  to authenticated
  using (
    recipient_id is null
    or recipient_id = (select auth.uid())
    or (select private.is_admin())
  );

drop policy if exists "admin_messages_insert_admin" on public.admin_messages;
create policy "admin_messages_insert_admin"
  on public.admin_messages for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "admin_messages_delete_admin" on public.admin_messages;
create policy "admin_messages_delete_admin"
  on public.admin_messages for delete
  to authenticated
  using ((select private.is_admin()));

create table if not exists public.admin_message_receipts (
  message_id uuid not null references public.admin_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

alter table public.admin_message_receipts enable row level security;

drop policy if exists "admin_receipts_select_own_or_admin" on public.admin_message_receipts;
create policy "admin_receipts_select_own_or_admin"
  on public.admin_message_receipts for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "admin_receipts_insert_own" on public.admin_message_receipts;
create policy "admin_receipts_insert_own"
  on public.admin_message_receipts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 4. public.admin_audit_logs
-- ---------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  admin_name text not null default 'Admin' check (char_length(admin_name) between 1 and 60),
  action text not null check (char_length(action) between 1 and 60),
  target_user_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_created on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "admin_audit_select_admin" on public.admin_audit_logs;
create policy "admin_audit_select_admin"
  on public.admin_audit_logs for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "admin_audit_insert_admin" on public.admin_audit_logs;
create policy "admin_audit_insert_admin"
  on public.admin_audit_logs for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "admin_audit_delete_admin" on public.admin_audit_logs;
create policy "admin_audit_delete_admin"
  on public.admin_audit_logs for delete
  to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 5. Grants
-- ---------------------------------------------------------------------------
grant select, insert, delete on public.admin_messages to authenticated;
grant select, insert on public.admin_message_receipts to authenticated;
grant select, insert, delete on public.admin_audit_logs to authenticated;
grant usage, select on sequence public.admin_audit_logs_id_seq to authenticated;

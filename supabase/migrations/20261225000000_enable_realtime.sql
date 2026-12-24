-- ลิขิตฟ้า — Realtime Sync for Admin Messages & Live Save Edits
-- 1. Track admin_edited_at on game_saves so player clients never echo their own uploads
-- 2. Add public.admin_messages and public.game_saves to supabase_realtime publication

alter table public.game_saves
  add column if not exists admin_edited_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'admin_messages'
  ) then
    alter publication supabase_realtime add table public.admin_messages;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'game_saves'
  ) then
    alter publication supabase_realtime add table public.game_saves;
  end if;
end $$;

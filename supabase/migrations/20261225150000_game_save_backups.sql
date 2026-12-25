-- ลิขิตฟ้า — Server-Side Rolling Save Backups & Anti-Cheat Restore RPC
-- Automatically snapshots old saves before DELETE, character/generation overwrite,
-- or large age drop (manual overwrite). Clients can only SELECT own backups and
-- invoke restore_game_save_backup(); INSERT/UPDATE are strictly server-side so
-- players cannot inject or tamper with backup JSON.

create table if not exists public.game_save_backups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot integer not null check (slot between 1 and 5),
  reason text not null check (reason in ('overwrite_char', 'manual_overwrite', 'delete', 'restore_swap')),
  schema_version integer not null default 2 check (schema_version >= 1),
  summary jsonb not null default '{}'::jsonb,
  payload jsonb not null,
  backed_up_at timestamptz not null default now()
);

create index if not exists idx_game_save_backups_user_time
  on public.game_save_backups (user_id, backed_up_at desc, id desc);

alter table public.game_save_backups enable row level security;

revoke all on table public.game_save_backups from public, anon;
revoke insert, update, truncate, references, trigger on table public.game_save_backups from authenticated;
grant select, delete on table public.game_save_backups to authenticated;

drop policy if exists "game_save_backups_select_own_or_admin" on public.game_save_backups;
create policy "game_save_backups_select_own_or_admin"
  on public.game_save_backups for select
  to authenticated
  using (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()));

drop policy if exists "game_save_backups_delete_admin_only" on public.game_save_backups;
create policy "game_save_backups_delete_admin_only"
  on public.game_save_backups for delete
  to authenticated
  using ((select private.is_admin()));

-- Trigger function: snapshot previous game_saves row before destructive change
create or replace function private.backup_game_save_before_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := null;
  v_old_name text;
  v_new_name text;
  v_old_fam text;
  v_new_fam text;
  v_old_gen integer;
  v_new_gen integer;
  v_old_age integer;
  v_new_age integer;
  v_keep integer;
begin
  if coalesce(current_setting('app.backup_skip', true), '') = '1' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  v_old_name := coalesce(btrim(old.summary ->> 'fullName'), '');
  if v_old_name = '' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  if tg_op = 'DELETE' then
    v_reason := 'delete';
  else
    if coalesce(current_setting('app.restoring_backup', true), '') = '1' then
      v_reason := 'restore_swap';
    else
      v_new_name := coalesce(btrim(new.summary ->> 'fullName'), '');
      v_old_fam := coalesce(btrim(old.summary ->> 'familyName'), '');
      v_new_fam := coalesce(btrim(new.summary ->> 'familyName'), '');
      v_old_gen := case when coalesce(old.summary ->> 'generation', '') ~ '^\d+$' then (old.summary ->> 'generation')::int else 0 end;
      v_new_gen := case when coalesce(new.summary ->> 'generation', '') ~ '^\d+$' then (new.summary ->> 'generation')::int else 0 end;
      v_old_age := case when coalesce(old.summary ->> 'age', '') ~ '^\d+$' then (old.summary ->> 'age')::int else 0 end;
      v_new_age := case when coalesce(new.summary ->> 'age', '') ~ '^\d+$' then (new.summary ->> 'age')::int else 0 end;

      if v_old_name <> v_new_name or v_old_fam <> v_new_fam or v_old_gen <> v_new_gen then
        v_reason := 'overwrite_char';
      elsif v_old_age > v_new_age + 1 then
        v_reason := 'manual_overwrite';
      else
        return new;
      end if;
    end if;
  end if;

  insert into public.game_save_backups (
    user_id, slot, reason, schema_version, summary, payload, backed_up_at
  ) values (
    old.user_id, old.slot, v_reason, old.schema_version, old.summary, old.payload, now()
  );

  -- Keep rolling window: 5 latest for admins, 3 latest for regular players (~0.4 MB/user)
  v_keep := case
    when exists (
      select 1 from public.profiles p where p.id = old.user_id and p.is_admin = true
    ) then 5
    else 3
  end;

  delete from public.game_save_backups b
  where b.user_id = old.user_id
    and b.id in (
      select old_b.id
      from public.game_save_backups old_b
      where old_b.user_id = old.user_id
      order by old_b.backed_up_at desc, old_b.id desc
      offset v_keep
    );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke all on function private.backup_game_save_before_change() from public;

drop trigger if exists trg_game_saves_backup on public.game_saves;
create trigger trg_game_saves_backup
  before update or delete on public.game_saves
  for each row execute function private.backup_game_save_before_change();

-- Atomic RPC to restore a server-recorded backup snapshot without exposing JSON editing
create or replace function public.restore_game_save_backup(
  p_backup_id uuid,
  p_target_slot integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
  v_bak public.game_save_backups%rowtype;
  v_slot integer;
  v_payload jsonb;
  v_slot_id text;
  v_admin_push boolean;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_is_admin := coalesce((select private.is_admin()), false);

  select * into v_bak
  from public.game_save_backups
  where id = p_backup_id;

  if not found then
    raise exception 'ไม่พบข้อมูลสำรองที่เลือก';
  end if;

  if not v_is_admin and v_bak.user_id <> v_uid then
    raise exception 'Permission denied';
  end if;

  v_slot := coalesce(p_target_slot, v_bak.slot);
  if v_is_admin then
    if v_slot < 1 or v_slot > 5 then
      raise exception 'ช่องเซฟไม่ถูกต้อง (ต้องอยู่ระหว่าง 1-5)';
    end if;
  else
    if v_bak.slot < 1 or v_bak.slot > 3 or v_slot < 1 or v_slot > 3 then
      raise exception 'ผู้เล่นปกติกู้คืนได้เฉพาะช่องเซฟ 1-3';
    end if;
  end if;

  v_slot_id := 'slot' || v_slot::text;
  v_payload := v_bak.payload;
  if jsonb_typeof(v_payload -> 'state') = 'object' then
    v_payload := jsonb_set(v_payload, '{state,slotId}', to_jsonb(v_slot_id), true);
  end if;

  v_admin_push := v_is_admin and v_bak.user_id <> v_uid;

  -- Remove consumed snapshot first inside this atomic tx so restore_swap won't prune an unrelated backup
  delete from public.game_save_backups where id = p_backup_id;

  -- Swap existing save (if any) into backups as 'restore_swap' before overwriting
  perform set_config('app.restoring_backup', '1', true);

  if v_admin_push then
    insert into public.game_saves (
      user_id, slot, schema_version, summary, payload, client_updated_at, admin_edited_at
    ) values (
      v_bak.user_id, v_slot, v_bak.schema_version, v_bak.summary, v_payload, now(), now()
    )
    on conflict (user_id, slot) do update set
      schema_version = excluded.schema_version,
      summary = excluded.summary,
      payload = excluded.payload,
      client_updated_at = now(),
      admin_edited_at = now();
  else
    insert into public.game_saves (
      user_id, slot, schema_version, summary, payload, client_updated_at
    ) values (
      v_bak.user_id, v_slot, v_bak.schema_version, v_bak.summary, v_payload, now()
    )
    on conflict (user_id, slot) do update set
      schema_version = excluded.schema_version,
      summary = excluded.summary,
      payload = excluded.payload,
      client_updated_at = now();
  end if;

  insert into public.game_logs (user_id, event_type, meta)
  values (
    v_uid,
    'save_load',
    jsonb_build_object(
      'kind', 'backup_restore',
      'targetUserId', v_bak.user_id,
      'slot', v_slot,
      'backupId', p_backup_id,
      'fullName', coalesce(v_bak.summary ->> 'fullName', ''),
      'generation', coalesce((v_bak.summary ->> 'generation')::int, 1),
      'age', coalesce((v_bak.summary ->> 'age')::int, 0)
    )
  );

  return jsonb_build_object(
    'ok', true,
    'user_id', v_bak.user_id,
    'slot', v_slot,
    'summary', v_bak.summary
  );
end;
$$;

revoke all on function public.restore_game_save_backup(uuid, integer) from public, anon;
grant execute on function public.restore_game_save_backup(uuid, integer) to authenticated;

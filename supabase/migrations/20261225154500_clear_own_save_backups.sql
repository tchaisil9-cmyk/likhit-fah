-- ลิขิตฟ้า — Safe RPC allowing players to clear their own rolling save backups
create or replace function public.clear_own_game_save_backups(
  p_max_slot integer default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
  v_cap integer;
  v_deleted integer := 0;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_is_admin := coalesce((select private.is_admin()), false);
  v_cap := case when v_is_admin then 5 else 3 end;
  if p_max_slot is not null then
    v_cap := least(v_cap, greatest(1, p_max_slot));
  end if;

  delete from public.game_save_backups
  where user_id = v_uid
    and slot between 1 and v_cap;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.clear_own_game_save_backups(integer) from public, anon;
grant execute on function public.clear_own_game_save_backups(integer) to authenticated;

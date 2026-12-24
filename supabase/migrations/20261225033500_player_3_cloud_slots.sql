-- ลิขิตฟ้า — Expand regular players' online cloud saves from 1 slot to 3 slots (Admin keeps 1-5)

drop policy if exists "game_saves_select_own_or_admin" on public.game_saves;
create policy "game_saves_select_own_or_admin"
  on public.game_saves for select to authenticated
  using (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()));

drop policy if exists "game_saves_insert_own" on public.game_saves;
create policy "game_saves_insert_own"
  on public.game_saves for insert to authenticated
  with check (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()));

drop policy if exists "game_saves_update_own_or_admin" on public.game_saves;
create policy "game_saves_update_own_or_admin"
  on public.game_saves for update to authenticated
  using (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()))
  with check (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()));

drop policy if exists "game_saves_delete_own_or_admin" on public.game_saves;
create policy "game_saves_delete_own_or_admin"
  on public.game_saves for delete to authenticated
  using (((select auth.uid()) = user_id and slot between 1 and 3) or (select private.is_admin()));

-- ลิขิตฟ้า — Expand game_saves payload limit from 512 KB to 1 MB (1,048,576 bytes)
-- Keep NOT VALID so legacy pre-v1.4 saves with undoHistory remain readable until re-saved.
alter table public.game_saves
  drop constraint if exists chk_game_saves_payload_size;

alter table public.game_saves
  add constraint chk_game_saves_payload_size
  check (octet_length(payload::text) <= 1048576) not valid;

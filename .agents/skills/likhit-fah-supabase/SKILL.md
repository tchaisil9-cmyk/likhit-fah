---
name: likhit-fah-supabase
description: >-
  Live Supabase backend reference for ลิขิตฟ้า (tianming-chronicle): schema,
  migrations, RLS policies, rolling anti-cheat game_save_backups, Realtime sync,
  Admin dashboard APIs, and Google Direct Sign-In notes. Use when modifying
  auth, cloud saves, backups, telemetry logs, leaderboard, or admin features.
---

# ลิขิตฟ้า — Supabase Online Backend Reference (`v1.7` Live — Schema same as `v1.6`)

Project ID: `znrsjbevmrsvvrgvfbrl` (`ap-southeast-1`, `https://znrsjbevmrsvvrgvfbrl.supabase.co`)
Local Env: `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key, **gitignored — never commit `.env*` or expose `service_role`**).

## 1. Security & Slot Rules

- **Cloud slot limits (enforced in both UI and RLS):**
  - Regular players: slots **`1–3`** (realtime auto-sync + switch/overwrite/delete).
  - Admins (`profiles.is_admin = true`): slots **`1–5`** (+ local 5 slots).
- **Anti-cheat JSON Import Lock:** Export/Import `.json` is strictly **Admin-only**. Never expose raw JSON import to regular players (prevents stat/wealth tampering and fake leaderboard entries).
- **All client-facing strings strictly pure Thai (`ไทยล้วน`, Arabic digits `0-9`).**
- **Ghost mode (`โหมดผี`):** In-memory only — never writes `localStorage` or Supabase.
- **No network calls inside `src/engine/`** — keep game engine pure & synchronous. Trigger Supabase calls strictly from `src/utils/cloudService.ts` and `src/App.tsx`.

## 2. Live Database Schema (`supabase/migrations/`)

1. `public.profiles` — `id`, `display_name` (1–40 chars), `avatar_url`, `is_admin` (protected by trigger), `last_seen_at`.
2. `public.game_saves` — unique `(user_id, slot)`, `schema_version`, `summary`, `payload` (≤ 512 KB, validated numeric ranges for silver/bank/assets/stats/qiRealm), `client_updated_at`, `admin_edited_at` (protected from non-admin tampering by `trg_game_saves_protect_ts`).
3. `public.game_save_backups` — server-side anti-cheat rolling backup snapshots:
   - Trigger `trg_game_saves_backup` snapshots `OLD` automatically on `DELETE`, character/family/generation overwrite (`overwrite_char`), age drop > 1 yr (`manual_overwrite`), or swap during restore (`restore_swap`).
   - Rolling window: **3 latest** for regular players, **5 latest** for admins.
   - `GRANT SELECT, DELETE` to `authenticated` (`INSERT`/`UPDATE`/`TRUNCATE`/`REFERENCES`/`TRIGGER` revoked from `authenticated` and `anon`!). RLS: `SELECT` own slots `1–3` or admin; `DELETE` admin only.
   - **`public.restore_game_save_backup(p_backup_id, p_target_slot)`** (`SECURITY DEFINER`): restores server-stored snapshot atomically (deletes consumed row *before* upsert so `restore_swap` won't prune unrelated backups), updates `state.slotId`, and sets `admin_edited_at = now()` if admin restores another player's backup (Realtime push).
   - **`public.clear_own_game_save_backups(p_max_slot)`** (`SECURITY DEFINER`): safely deletes only `auth.uid()` backups up to `min(p_max_slot, 3|5)`. UI button has a **5-second countdown confirmation modal**.
4. `public.user_meta` — permanent `achievements` + `ancestors` JSON arrays (≤ 256 KB).
5. `public.game_logs` — rate-limited to 30 rows/min/user (`trg_game_logs_rate`), `meta` ≤ 4 KB.
   - **Important DB `CHECK` constraint on `event_type`:** Only allows `'life_start'`, `'death'`, `'age_milestone'`, `'save_sync'`, `'save_load'`, `'cloud_conflict'`, `'auth_login'`, `'client_error'`, `'leaderboard_submit'`. Reuse an existing type with `meta.kind` (e.g., `'death_rewind'` under `'age_milestone'`, `'backup_restore'` under `'save_load'`) instead of inventing new `event_type` strings without a migration.
6. `public.leaderboard_entries` — `insert-only` for players, `UPDATE` admin-only, server-side range checks.
7. `public.admin_messages`, `public.admin_message_receipts`, `public.admin_audit_logs` — live GM inbox/gifts + admin action audit trail.

## 3. Migrations History (`supabase/migrations/`)

- `20261224133000_initial_backend.sql`
- `20261224163500_admin_v2.sql`
- `20261225000000_enable_realtime.sql`
- `20261225031000_security_hardening.sql`
- `20261225033500_player_3_cloud_slots.sql`
- `20261225150000_game_save_backups.sql`
- `20261225154500_clear_own_save_backups.sql`

## 4. Realtime & Next Auth Step

- `subscribeToRealtimeUpdates()` pushes instant `admin_messages` and admin save edits (`admin_edited_at` changed; defers cleanly if player is inside a minigame).
- **Planned Auth Upgrade:** `docs/google-direct-signin-plan.md` — Google Identity Services (`src/utils/googleIdentity.ts` + `GoogleSignInButton.tsx`) is scaffolded and ready to wire up when `VITE_GOOGLE_CLIENT_ID` is configured.
- **Note for Android MCP:** If `apply_migration` times out in the Android sandbox, apply DDL cleanly via `execute_sql` and keep the matching `.sql` file in `supabase/migrations/`.
- **Note for tests:** When `.env.local` exists locally, `getSupabase()` returns a live client. Always mock `supabaseClient.getSupabase` to return `null` inside tests covering the unconfigured offline branch (see `src/__tests__/googleIdentity.test.ts`).
- **Note for `supabase_mcp` RLS edits:** Prefer `ALTER POLICY ...` over `DROP POLICY / CREATE POLICY` when modifying existing RLS policies via MCP `execute_sql` (`DROP/CREATE POLICY` can time out on the MCP gateway, whereas `ALTER POLICY` and `ALTER TABLE ... ADD CONSTRAINT ... NOT VALID` complete in `< 1s`).

## 5. Free-Tier Capacity Snapshot (`25 ธ.ค. 2026`)

- Built `dist/`: `4.4 MB`
- Live Supabase DB total: **`13 MB` (`2.66%` of `500 MB` Free tier)**
- Post-v1.4 compressed save: ~`140 KB` raw (even smaller on disk via Postgres TOAST; 4 backups ≈ `152 kB` total table size).

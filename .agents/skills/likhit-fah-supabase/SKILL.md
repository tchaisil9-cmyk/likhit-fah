---
name: likhit-fah-supabase
description: >-
  Blueprint for adding optional online login, cloud saves, and backend event
  logs to ลิขิตฟ้า (tianming-chronicle) using Supabase. Use when the user asks
  to implement accounts, login, cloud sync, admin save inspection, or telemetry
  logging.
---

# ลิขิตฟ้า — Supabase Online Sync Blueprint (Planned)

> Not implemented yet as of `v1`. Before coding, confirm with the user:
> 1. Auth method: **Email + Password** vs **Google Login** (or both).
> 2. Supabase project URL + publishable (`anon`) key (placed in `.env.local`, **never** commit `.env*` and **never** expose `service_role` key in client code).

## 1. Security & Offline-First Rules

- **Keep local play working offline:** Guests continue using existing `localStorage` keys from `src/utils/storage.ts` (`SCHEMA_VERSION = 2`) with zero breaking changes.
- **Zero secrets in repo:** Store `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` (already ignored by `.gitignore`). Note: Vite embeds `VITE_*` vars into static builds, so security **must** come from Postgres **Row Level Security (RLS)**.
- **Pure Thai UI:** Keep all login/sync/error messages strictly Thai (`ไทยล้วน`).

## 2. Recommended Schema (with RLS)

1. `profiles`
   - `id uuid primary key references auth.users(id) on delete cascade`
   - `display_name text`
   - `is_admin boolean not null default false` (set via SQL console only, never writable by clients)
   - `created_at timestamptz default now()`
2. `game_saves`
   - `id uuid primary key default gen_random_uuid()`
   - `user_id uuid not null references auth.users(id) on delete cascade`
   - `slot integer not null check (slot between 1 and 5)`
   - `schema_version integer not null default 2`
   - `summary jsonb not null` (character name, age, realm, net worth, dynasty gen for fast list display)
   - `payload jsonb not null` (full serialized save matching Export JSON format)
   - `updated_at timestamptz not null default now()`
   - Unique index on `(user_id, slot)`
3. `game_logs`
   - `id bigint generated always as identity primary key`
   - `user_id uuid references auth.users(id) on delete set null`
   - `event_type text not null` (e.g., `life_start`, `death`, `age_milestone`, `save_sync`, `client_error`)
   - `meta jsonb not null default '{}'::jsonb`
   - `created_at timestamptz not null default now()`

### RLS Policies

- `profiles`: user can `select`/`update` own row (`auth.uid() = id`, disallow changing `is_admin`); admins can `select` all.
- `game_saves`: user has full CRUD where `auth.uid() = user_id`; admins can `select` all.
- `game_logs`: authenticated users can `insert` own rows (`auth.uid() = user_id`); only admins (`exists (select 1 from profiles where id = auth.uid() and is_admin)`) can `select`.

## 3. Integration Points

- Add `src/utils/supabaseClient.ts` (gracefully returns `null` when env vars are missing so local builds still work offline).
- Add `src/utils/cloudSave.ts` reusing `migrateState` and JSON serialization from `src/utils/storage.ts`:
  - Offer **อัปโหลดขึ้นคลาวด์ / ดึงลงเครื่อง** per slot in `DrawerMenu.tsx`, plus prompt to resolve conflicts by comparing `updated_at` / age.
- Keep `src/engine/` pure & synchronous (no network calls inside game logic!). Trigger cloud sync & logs strictly from UI/effect layer (`App.tsx` or `cloudSave.ts`).
- When deploying to GitHub Pages, configure repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or local `.env.local` during manual build) and add `https://tchaisil9-cmyk.github.io/likhit-fah/` to Supabase **Auth → Redirect URLs**.

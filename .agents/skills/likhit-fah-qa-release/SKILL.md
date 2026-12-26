---
name: likhit-fah-qa-release
description: >-
  QA verification gate, offline-safe testing, RLS/anti-cheat audit, sequential
  4-file version bump, and safe PC/Android GitHub Pages deploy runbook for
  ลิขิตฟ้า (tianming-chronicle). Use when running QA, writing tests, checking
  security, bumping versions, or deploying after the user says อัพขึ้น.
---

# ลิขิตฟ้า — QA, Security & Release Runbook

## 1. Hard Release & Secret Locks

- **Deploy Lock:** **Never** push or deploy to GitHub / `gh-pages` unless the user explicitly says **`อัพขึ้น`** *(docs/skills-only push to `main` allowed when explicitly asked)*.
- **Zero Secrets:** Never commit `.env*` files or expose `service_role` keys. Confirm `git diff --cached --name-only` contains zero `.env` paths before committing.
- **No Destructive Git:** Always `git fetch origin` first and inspect incoming commits from PC/Android before pushing — never force-push `main`.

## 2. Verification Gate (Run Before Every Release)

- **PC Windows (PowerShell):** Use `npm.cmd` (execution policy blocks `npm.ps1`):
  `npm.cmd run typecheck && npm.cmd test && npm.cmd run build`
- **PC macOS/Linux:** `npm run typecheck && npm test && npm run build`
- **Android Sandbox:**
  ```bash
  export PATH="/data/user/0/com.agy/files/usr/bin:$PATH"
  export HOME="/data/user/0/com.agy/files"
  node node_modules/typescript/bin/tsc --noEmit && \
  node node_modules/vitest/vitest.mjs run && \
  node node_modules/vite/bin/vite.js build
  ```
- **Pure-Thai Check:** Scan modified UI/data files for player-facing Chinese (`/[\u4e00-\u9fff]/`) and Thai digits (`/[\u0e50-\u0e59]/`); expect `0` matches.
- **Offline-Safe Tests:** When `.env.local` exists locally, `getSupabase()` returns a live client. Always mock `vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue(null)` in tests asserting unconfigured/offline behavior (see `src/__tests__/googleIdentity.test.ts`).

## 3. 4-File Sequential Version Bump (on Every `อัพขึ้น`)

Increment sequentially (`v1.7 → v1.8 → v1.9 ...`) across all 4 files:
1. `src/data/changelog.ts`: bump `APP_VERSION` + prepend release entry with **`size: 'small' | 'medium' | 'large'`** (`อัปเดตเล็ก` / `อัปเดตกลาง` / `อัปเดตใหญ่`), pure Thai + Arabic digits `0-9`.
2. `package.json`: `"version": "X.Y.0"`.
3. `src/utils/sentry.ts`: `release: 'likhit-fah@X.Y.0'`.
4. `public/sw.js`: bump `CACHE_NAME` sequentially (e.g., `likhit-fah-v15` → `likhit-fah-v16`).

## 4. Visual & Security Audit Checklist

- **Visual QA (`http://127.0.0.1:5173/?dev=1`, Admin only):** Check `390×844`, `390×640`, `1024px`, and `1440px+` in both **`xuan`** and **`ink`** themes — `0` console/page errors, `0` failed requests, `0` horizontal overflow.
- **Supabase Security:** Every new table needs RLS (`(select auth.uid())`, `(select private.is_admin())`), minimal `GRANT`/`REVOKE` (e.g. no client `INSERT`/`UPDATE` on `game_save_backups`), `SECURITY DEFINER` functions with `set search_path = ''`, and `game_logs.event_type` must reuse allowed `CHECK` values unless migrated.
- **Anti-Cheat:** Keep raw `.json` Import strictly **Admin-only**.
- **Size Budget:** Keep built `dist/` compact (~`4–5 MB`) and cloud save payloads `≤ 512 KB`.

## 5. Safe Deploy to `main` + `gh-pages`

1. `git fetch origin` → merge cleanly if `origin/main` moved ahead (re-run Verification Gate after any merge!).
2. Commit & push `main`.
3. Publish `dist/` + `.nojekyll` to `gh-pages` using a clean temporary `git worktree` (remove worktree afterward).
4. **Android TLS/DNS Env for Git Push:**
   ```bash
   export GIT_CONFIG_NOSYSTEM=1
   export SSL_CERT_FILE="/data/user/0/com.agy/files/usr/etc/tls/cert.pem"
   export GODEBUG="netdns=cgo"
   TOKEN="$(gh auth token)"
   git -c http.sslCAInfo="$SSL_CERT_FILE" \
     -c http.extraHeader="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$TOKEN" | base64 -w0)" \
     push origin main
   ```
   *(Never print `$TOKEN`.)*

---
name: likhit-fah-dev
description: >-
  Project conventions, architecture map, non-negotiable design locks,
  cross-platform dev/test/build commands, pure-Thai UI rules, and QA/deploy
  runbook for ลิขิตฟ้า (ชะตาเหนือแผ่นดิน) (tianming-chronicle). Use when
  developing, balancing, adding events/minigames, polishing UI, testing, or
  deploying this game on PC (Windows/macOS/Linux) or Android.
---

# ลิขิตฟ้า (ชะตาเหนือแผ่นดิน) — Project Runbook (`v1`)

Repo: `https://github.com/tchaisil9-cmyk/likhit-fah`
Live (GitHub Pages): `https://tchaisil9-cmyk.github.io/likhit-fah/`
Current Version: **`v1.8`** (`อัปเดตเล็ก`, Service Worker `likhit-fah-v16` in `public/sw.js`, `SCHEMA_VERSION = 2` in `src/utils/storage.ts`)

## 1. Non-Negotiable Design Locks

- **Title:** `ลิขิตฟ้า (ชะตาเหนือแผ่นดิน)` with golden `v1` pill on `TitleScreen`.
- **Pure Thai UI (`ไทยล้วน`):** **0** player-facing Chinese characters anywhere in UI, modals, SVG labels, or share cards. **Use Western/Arabic numerals (`0-9`) everywhere — never Thai numerals (`๐-๙`).**
  - Always use **`ภรรยารอง`** (never `อนุภรรยา` — `storage.ts` auto-heals legacy saves).
  - `src/components/common/SealBadge.tsx` renders Thai text on one centered auto-sized line (detects `/[\u0e00-\u0e7f]/`) so combining Thai vowels/tone marks never split.
- **No skip / auto-resolve** in any minigame (exams, duels, Fan-Tan, Sic Bo, Pai Gow, caravan haggle, 4 career minigames).
- **Per-activity yearly quotas** — never introduce a shared `แรงกาย` / AP / stamina pool. Romance quotas are **per-NPC** (`${key}:${npcId}`).
- **Safe Save Slot Allocation & Death Rewind (`src/App.tsx`, `src/engine/yearEngine.ts`):**
  - Never hardcode `slotId: 'slot1'` when starting/randomizing a new life. Use `findEmptyCloudSlot(isAdmin)`, prompt the pre-creation slot picker if full (`3/3` normal, `5/5` admin), and keep `BirthSummaryModal` previews strictly in-memory until the player clicks `เริ่มใช้ชีวิต`.
  - `MAX_DEATH_REWINDS = 3` per life for normal players, unlimited for effective admins (`isAdmin`).
- **Admin Power Toggle (`isRealAdmin` vs `isAdmin`):**
  - `isRealAdmin = Boolean(profile?.is_admin)` (keeps hidden slots 4–5 safe in `flushCloudUpload` / `handleContinueAutoSave` and shows the toggle card in `บัญชี (ออนไลน์)`).
  - `isAdmin = isRealAdmin && !adminTestAsPlayer` (`localStorage: tm_admin_as_player`) — controls Dev Mode, Admin Dashboard, 5-slot UI/picker, unlimited death rewinds, and unlimited matchmaker rerolls.
- **Romance, Matchmaker & Kinship Locks (`src/engine/romanceActions.ts`, `src/components/common/FamilyTreeView.tsx`):**
  - 4-stage romance: `คนคุย → คนรัก → คู่หมั้น → แต่งงาน` with 3 betrothal/wedding tiers, prenup, and 1-year pregnancy cycle (`pregnant: true` → delivers next year + `BabyNamingModal`).
  - Matchmaker (`จ้างแม่สื่อ`, `matchmaker_hire: 1`/yr, `แนะนำคนใหม่` 1/yr regular / unlimited admin): if `hasSpouse`, hide `หาคนคุย` and Matchmaker offers **`ภรรยารอง`** only; if no spouse, Matchmaker offers **`คนคุย`** only.
  - Family tree lives under `ความสัมพันธ์ → ผังตระกูล` (capped at `รุ่นทวด`, children nested under mother `motherId`, siblings share `รุ่น`, twins vs half-siblings via `getNpcRelationLabelTh`).
- **Critical Gotchas (Learned in v1.6):**
  - `ANCIENT_SURNAMES` entries are `{ th, hanzi }` — always access `.th` (never interpolate the object directly).
  - `appendLog` caps at `maxKeep = 220` — detect new log entries by comparing the last log's `.id`, **never** `next.logs.length > prev.logs.length`.
  - Use `HighlightText` for golden-bold (jade/cinnabar semantic) inline highlights in `ActivityOutcomeModal`, `EventModal`, and `FateTab`.
  - When writing tests for unconfigured Supabase branches (e.g. `googleIdentity.test.ts`), mock `supabaseClient.getSupabase` to return `null` so tests pass even when `.env.local` exists.
- **Unified customizable SVG portraits** (`src/components/common/ChinesePortrait.tsx`) with escalating Qi Aura VFX (Realm `0`–`5`). Do NOT revert to static cropped WebP portraits. See sibling skill `wuxia-svg-aura-vfx`.
- **10 real ink-wash WebP wealth assets** in `public/images/wealth/` (5 business + 5 property), always resolved via `import.meta.env.BASE_URL`.
- **Desktop ↔ Mobile UI Parity Lock (`src/components/screens/GameShell.tsx`, `src/styles/app.css`):**
  - Single unified `GAME_TABS` (`ชีวิต · การงาน · ทรัพย์สิน · ความสัมพันธ์ · กิจกรรม`), single `activeTab` state, and single `renderActiveTabPanel(isDesktop: boolean)`.
  - **Single-tree mount (`isDesktopLayout`):** Gate mobile vs desktop layouts with `matchMedia('(min-width: 1024px)')` (never mount both trees at once). Keep shared modals (`travelSheetOpen`, `QuestsModal`, `CharacterDetailModal`) outside both branches.
  - Keyboard shortcuts `1–5` and `Tab`/`Shift+Tab` use physical `e.code` (sync `DrawerMenu.tsx` cheat sheet) and bail when `document.querySelector('[role="dialog"][aria-modal="true"]')` is truthy.
  - `LifeTab` accepts `hideCenterDuplicates={isDesktop}`: suppresses duplicate `WarningBanner`, `SceneBanner`, and `JournalTimeline` on desktop; uses symmetric 2×2 quick buttons and `innerPalaceRank` title fallback in `สรุปชีวิตตอนนี้`, `roleShort`, and desktop left column.
  - `ActivitiesTab` accepts controllable `initialPathSubView` / `onPathSubViewChange` so `DevPanel` jump (`navRequest.target === 'exam'`) opens `activities → exam` directly.
  - Matching controls on both desktop & mobile: Golden Ticker Strip (`renderTickerStrip()` — inside `.tm-desk-ticker-wrap` on desktop), Ghost Mode pill (aligned height/padding on both), Achievements star shortcut, and **one single Undo button** beside `โตขึ้นอีกปี`.
  - Weighted `.tm-desk-tabs` (`0.78fr 0.92fr 1fr 1.38fr 0.92fr`) prevents `ความสัมพันธ์` from overflowing at `1024px–1440px`.
- **Single sources of truth (`src/engine/`):**
  - `isImprisoned(state)` — guards desktop Age-Up/Undo, hotkeys (`Space`/`Enter`/`Ctrl+Z`), official salary, palace allowance, and new `annualCase`.
  - `HEIRLOOM_SELL_RATIO` (`0.85`) — shared between `sellHeirloom` payout and `WealthTab.tsx` display.
  - `COMMONER_JOBS` / `doCommonerJob` — 3 zero-cost odd jobs (`laborer`, `scribe`, `peddler`), age 14+, `commoner_job` quota (`2`/year).
  - `SCHEMA_VERSION` (`2` in `src/utils/storage.ts`) — reconciles `prison` ↔ `underworld.inPrisonYears` safely on load. **Do NOT rename existing `localStorage` keys** so players keep saves across updates.
  - Single shared lazy `AudioContext` via `getSharedAudioContext()` / `unlockAudio()` in `src/utils/audio.ts` (handles `visibilitychange`, no eager `setInterval` before user gesture).
- **Luxury Card UX (`src/styles/app.css`):**
  - Wrap hover rules in `@media (hover: hover)` to prevent sticky tap highlight on mobile.
  - Sync both `xuan` (light parchment) and `ink` (dark ink) themes; check `meta[name="supported-color-schemes"]` for iOS dark mode safety.
  - `.tm-dev-fab` stays a compact bottom-right floating pill (never overlaps the golden ticker strip).
- **Dev Mode Admin-Only Lock:** Dev Mode button in `DrawerMenu`, floating `Dev` FAB, `DevPanelModal`, and `Ctrl+Shift+D`/`Alt+D` hotkey are **strictly hidden/blocked unless `profile?.is_admin === true`**.
- **GitHub Deploy Rule:** **Never** push or deploy to GitHub / GitHub Pages unless the user explicitly says **`อัพขึ้น`**.
- **Version Bump Rule on Every `อัพขึ้น`:** Increment the game version sequentially (`v1.7` → `v1.8` ...) across:
  1. `src/data/changelog.ts` (`APP_VERSION` + prepend new release entry to `CHANGELOG_RELEASES` **including `size: 'small' | 'medium' | 'large'`** → `อัปเดตเล็ก` / `อัปเดตกลาง` / `อัปเดตใหญ่`)
  2. `package.json` (`"version": "X.Y.0"`)
  3. `src/utils/sentry.ts` (`release: 'likhit-fah@X.Y.0'`)
  4. `public/sw.js` (`CACHE_NAME` bumped sequentially, e.g., `likhit-fah-v15` → `likhit-fah-v16`)
  Then run `typecheck`, `test`, `build`, commit & push to `main`, and publish `dist/` to `gh-pages`.

## 2. Quick Start & Commands (PC — macOS / Windows / Linux)

```bash
npm install
npm run dev          # http://127.0.0.1:5173 (Dev Mode: ?dev=1)
npm run typecheck    # tsc --noEmit
npm test             # vitest run (19 test files / 91+ tests)
npm run build        # tsc --noEmit && vite build
npm run preview      # http://127.0.0.1:4173
```

### PC Windows Shell Notes

- PowerShell execution policy blocks `npm.ps1` → always use **`npm.cmd`** (`npm.cmd run dev`, `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run build`).
- Local Windows helper scripts (`start_web.bat`, `stop_web.bat`) and the `README.md` launcher note are kept intentionally untracked/unstaged on PC.

### Android Sandbox Notes (if resuming on Antigravity Android)

- Quote paths containing spaces, export `PATH="/data/user/0/com.agy/files/usr/bin:$PATH"`, `HOME="/data/user/0/com.agy/files"`, `GIT_CONFIG_NOSYSTEM=1`.
- Invoke Node binaries directly (`node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/vitest/vitest.mjs run`, `node node_modules/vite/bin/vite.js build`).
- Never use `bwrap`, never invoke desktop `browser` subagent, avoid reserved ports `45157`/`45158`.

## 3. Architecture Map

```text
src/
  App.tsx                     # Root game loop, hotkeys, modals, travel & dev wiring
  types/game.ts               # All TS state/event/minigame/appearance types
  engine/
    actions.ts                # Player actions (jobs, wealth, clan, prison, heirlooms)
    ageGates.ts               # Age unlocks (0–3 baby, 4–11 child, 12–15 teen, 16+/18+ adult)
    appearance.ts             # Procedural genetics, age stages, gender distinctions, 12 baby styles
    careerMinigames.ts        # 4 career minigames (incl. abacus, lockpick)
    characterFactory.ts       # New life / family / NPC generation
    eventEngine.ts            # Event pool filtering, chains, prison events
    helpers.ts                # isImprisoned(), stats, clan/court helpers
    legacyEngine.ts           # Will, inheritance, multi-generation play
    minigames.ts              # Exam, duel, Fan-Tan, Sic Bo, Pai Gow (+ Qi cheat), haggle/caravan
    romanceActions.ts         # 4-stage romance, per-NPC quotas, matchmaker, pregnancy
    yearEngine.ts             # Yearly tick, fertility by age, NPC/parent births, death rewind
  data/
    changelog.ts              # APP_VERSION + CHANGELOG_RELEASES (with size: small|medium|large)
    court.ts, commerce.ts, martial.ts, health.ts, names.ts, origins.ts,
    regions.ts, titles.ts, achievements.ts, events/*.ts (9 files)
  utils/
    storage.ts                # localStorage saves (5 slots), Export/Import JSON, migrateState (v2)
    cloudService.ts           # Supabase auth, 3/5-slot cloud sync, backups RPC, admin API, realtime
    googleIdentity.ts         # Google Direct Sign-In (GIS + ID token) scaffold
    audio.ts, music.ts        # Procedural Web Audio SFX + dynamic BGM
    currency.ts, rng.ts, shareCard.ts, sentry.ts
  components/
    common/                   # ChinesePortrait, FamilyTreeView, HighlightText, AppearanceEditor, SealBadge, SceneBanner, GoogleSignInButton
    screens/                  # TitleScreen, CreateScreen, GameShell
    tabs/                     # LifeTab, WorkTab, WealthTab, ClanTab, ActivitiesTab, CourtTab, JianghuTab, FateTab
    modals/                   # MatchmakerModal, BabyNamingModal, AccountCloudSection, AdminDashboardModal, ChangelogModal, MinigameModal, etc.
  styles/                     # theme.css, app.css, animations.css
  __tests__/                  # Vitest unit & regression suites (incl. qa_polish.test.ts)
public/
  images/wealth/*.webp        # 10 real ink-wash wealth assets
  sw.js                       # PWA offline cache (bump CACHE_NAME on every deploy!)
```

## 4. QA Verification Checklist

Before declaring any feature complete (or before deploying):

1. Run `typecheck`, `test`, and `build` — expect `0` errors, all tests passing, clean build.
2. Open `http://127.0.0.1:5173/?dev=1` (Dev FAB → **มินิเกม/NPC** has shortcuts: prison 2 yrs/release, Fan-Tan, Pai Gow, +heirloom, +5 caravan cargo, jump to Caravan/Exam).
3. Inspect mobile viewports **`390×844`** and **`390×640`** + desktop layout:
   - `0` console/page errors, `0` failed network requests, `0` horizontal overflow.
   - Verify both **`xuan`** (light) and **`ink`** (dark) themes.
   - Confirm **`0` Chinese characters** in rendered DOM.
   - Visually inspect screenshots before finishing.
4. On GitHub Pages deploy (only when user says **`อัพขึ้น`**):
   - Increment the game version (`v1.7` → `v1.8` ...) in `src/data/changelog.ts` (including `size`), `package.json`, and `src/utils/sentry.ts`.
   - Bump `CACHE_NAME` in `public/sw.js`.
   - Run `typecheck`, `test`, and `build` (`dist/`).
   - Push `main` and publish `dist/` to `gh-pages` branch.

## 5. Related Skills & Current Backend

- **UI Craft / Themes / Responsive Parity:** `.agents/skills/likhit-fah-ui-craft/SKILL.md`
- **Narrative / Romance / Balance / Kinship:** `.agents/skills/likhit-fah-narrative-balance/SKILL.md`
- **Interactive Minigames:** `.agents/skills/likhit-fah-minigames/SKILL.md`
- **QA / Security / Release Runbook:** `.agents/skills/likhit-fah-qa-release/SKILL.md`
- **SVG Portraits & Qi Aura VFX:** `.agents/skills/wuxia-svg-aura-vfx/SKILL.md`
- **Live Supabase Backend (Sync, Backups, Realtime, Admin, Security):** `.agents/skills/likhit-fah-supabase/SKILL.md`
- **Planned Auth Upgrade:** `docs/google-direct-signin-plan.md` (GIS + ID token scaffold added in `f1ff247`)

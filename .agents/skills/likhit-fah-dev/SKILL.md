---
name: likhit-fah-dev
description: >-
  Project conventions, design locks, Android shell commands, and QA verification
  runbook for ลิขิตฟ้า (ชะตาเหนือแผ่นดิน) at /data/user/0/com.agy/files/workspace/tianming-chronicle.
  Use when developing, testing, balancing, polishing UI, or deploying this game.
---

# ลิขิตฟ้า (ชะตาเหนือแผ่นดิน) — Project Runbook

## 1. Non-Negotiable Design Locks

- **Title:** `ลิขิตฟ้า (ชะตาเหนือแผ่นดิน)`
- **No skip / auto-resolve** in any minigame (exams, duels, gambling, haggle, career).
- **Per-activity yearly quotas** — never add a shared `แรงกาย` / AP / stamina pool.
- **Unified customizable SVG portraits** (`src/components/common/ChinesePortrait.tsx`). Do NOT revert to static cropped WebP portraits.
- **10 real ink-wash WebP wealth assets** in `public/images/wealth/` (5 business + 5 property), always resolved via `import.meta.env.BASE_URL`.
- **Single sources of truth (from `src/engine`):**
  - `isImprisoned(state)` — guards desktop Age-Up/Undo, hotkeys (`Space`/`Enter`/`Ctrl+Z`), salaries, and annual cases.
  - `HEIRLOOM_SELL_RATIO` (`0.85`) — shared between `sellHeirloom` payout and `WealthTab` display.
  - `COMMONER_JOBS` / `doCommonerJob` — age 14+, 0 silver entry, `commoner_job` quota (`2`/year).
  - `SCHEMA_VERSION` (`2` in `src/utils/storage.ts`) — reconcile `prison` ↔ `underworld.inPrisonYears` safely on load.
  - Single shared lazy `AudioContext` via `getSharedAudioContext()` / `unlockAudio()` in `src/utils/audio.ts`.
- **GitHub Deploy Rule:** **Never** push or deploy to GitHub / GitHub Pages unless the user explicitly says **`อัพขึ้น`**.

## 2. Android Shell & Verification Commands

Always quote Android paths, export `PATH` and `HOME`, and invoke Node tools directly via `node node_modules/...` (never bare `npx`/`tsc`/`vite`):

```bash
export PATH="/data/user/0/com.agy/files/usr/bin:$PATH"
export HOME="/data/user/0/com.agy/files"
export GIT_CONFIG_NOSYSTEM=1
cd "/data/user/0/com.agy/files/workspace/tianming-chronicle"

node node_modules/typescript/bin/tsc --noEmit && \
node node_modules/vitest/vitest.mjs run && \
node node_modules/vite/bin/vite.js build
```

## 3. Local Playtest Server & Mobile QA

- Bind Vite to `127.0.0.1:5173 --strictPort` (avoid reserved ports `45157`/`45158`).
- Playtest URL: `http://127.0.0.1:5173/?dev=1` (open **Dev → มินิเกม/NPC** for QA shortcuts: prison 2 yrs/release, Fan-Tan, Pai Gow, +heirloom, +5 caravan cargo, jump to Caravan/Exam).
- Headless Chromium checks:
  - Test viewports: `390×844` (standard phone) and `390×640` (short phone).
  - Verify `0` console errors, `0` page errors, `0` failed requests, `0` horizontal overflow, `.tm-dev-fab` anchored bottom-right (never overlapping golden ticker), and both `xuan` light & `ink` dark themes.
  - Visually inspect every captured screenshot with `read_file` before reporting completion.
- For SVG portrait / Qi aura work, also read and follow the global `wuxia-svg-aura-vfx` skill.

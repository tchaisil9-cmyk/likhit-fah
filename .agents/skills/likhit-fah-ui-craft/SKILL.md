---
name: likhit-fah-ui-craft
description: >-
  UI/UX, dual-theme (xuan/ink), iOS dark-mode safety, desktop-mobile single-tree
  parity, portal modals, hotkey guards, typography highlights, and lazy Web Audio
  rules for ลิขิตฟ้า (tianming-chronicle). Use when editing screens, tabs,
  modals, CSS, themes, audio, or responsive layouts.
---

# ลิขิตฟ้า — UI Craft & Responsive Parity

## 1. Dual-Theme Tokens (`src/styles/theme.css`)

- Always style against semantic CSS variables — never hardcode light-only text/backgrounds:
  - **`xuan` (light parchment):** `--bg-canvas: #f2ead8`, `--bg-surface: #fbf6eb`, `--bg-surface-elevated: #fffcf4`, `--text-primary: #211912`, `--accent-cinnabar: #b22b22`, `--accent-gold: #9a6e1d`, `--accent-jade: #286b57`.
  - **`ink` (midnight ink):** `--bg-canvas: #14110f`, `--bg-surface: #1d1815`, `--bg-surface-elevated: #261f1a`, `--text-primary: #f2e8d4`.
- **iOS Dark-Mode Inversion Guard:** Keep `color-scheme: only light` / `only dark`, `forced-color-adjust: none`, and `meta[name="supported-color-schemes"]` synced whenever theme toggles.
- **High-Contrast Pills:** On dark era/prison banners, override red/cinnabar text with pale blush (`#ffe7df` / `#ffe6e1`) or dark ink on warm cream (`#fff2ef`).

## 2. Desktop ↔ Mobile Single-Tree Parity (`src/components/screens/GameShell.tsx`)

- **One Tab Source:** Single `GAME_TABS` (`ชีวิต · การงาน · ทรัพย์สิน · ความสัมพันธ์ · กิจกรรม`), single `activeTab` state, and single `renderActiveTabPanel(isDesktop: boolean)`.
- **Single Mounted DOM Tree:** Gate mobile and desktop layouts in JS using `matchMedia('(min-width: 1024px)')` (`isDesktopLayout`). **Never** mount both trees simultaneously (prevents double SVG/portraits, double effects, and stray listeners).
- **Keep Shared Modals Outside Layout Branches:** `travelSheetOpen`, `QuestsModal`, and `CharacterDetailModal` stay mounted directly inside `.tm-shell` so resizing never drops open dialogs.
- **Desktop Center Ownership:** Pass `hideCenterDuplicates={isDesktop}` to `LifeTab` so desktop's center column is the sole owner of `SceneBanner` and full `JournalTimeline`, and the left column is the sole owner of `WarningBanner` (suppress `WarningBanner` inside `LifeTab` when `hideCenterDuplicates` is true).
- **Breakpoints (`src/styles/app.css`):** Weighted `.tm-desk-tabs` (`minmax(0, 0.78fr) 0.92fr 1fr 1.38fr 0.92fr`) prevents `ความสัมพันธ์` overflow at `1024px–1440px`. Fluid tiers at `1024px`, `1280px`, `1600px`, `2200px`, `3200px`.

## 3. Modals, Portals & Hotkey Hygiene

- Render overlay dialogs via `createPortal(..., document.body)` with `role="dialog" aria-modal="true"` so they escape sticky/overflow drawers and panels.
- Global shortcuts (`Space`/`Enter`/`1–5`/`Tab`/`Shift+Tab`/`Ctrl+Z`/`M`/`T`) MUST use physical `e.code` (Thai/EN keyboard safe) and bail out when `isInput`, `modalOpen`, `questsOpen`, `travelSheetOpen`, `charDetailOpen`, OR `Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'))` is true.
- Never duplicate Undo controls: keep **one** Undo button beside `โตขึ้นอีกปี`. Keep Ghost Mode pill (`โหมดผี · ไม่เซฟคลาวด์`) and Achievements star shortcut aligned cleanly on both mobile and desktop.
- Controllable sub-views (`initialPathSubView` / `onPathSubViewChange` in `ActivitiesTab`) keep `DevPanel` jumps (`navRequest.target === 'exam' | 'caravan'`) accurate.

## 4. Mobile Touch & Visual Polish

- Wrap every `:hover` rule inside `@media (hover: hover)` to prevent sticky tap highlights on mobile.
- **Inline Narrative Highlights:** Use `<HighlightText text={...} />` (`src/components/common/HighlightText.tsx`, pure React split — **never** `dangerouslySetInnerHTML`) for golden-bold (`tm-hl-gold`), success jade (`tm-hl-jade`), and warning cinnabar (`tm-hl-danger`) tokens.
- **Thai-Safe Badges & Currency:** Use `SealBadge` (single centered line for Thai marks), `CurrencyPill` (`ตำลึงทอง / ตำลึงเงิน / อีแปะ`, Arabic digits `0-9`), and `roleShort` fallback chain: `officeRank !== 0 → officeTitle`, `innerPalaceRank > 0 → innerPalaceTitle`, `sectId → 'ชาวยุทธ์'`, else `stageLabel` / `qiDef.name`.
- **Keep `.tm-dev-fab` compact** at bottom-right so it never covers the golden ticker strip.

## 5. Audio & Motion (`src/utils/audio.ts`, `src/utils/music.ts`)

- Use the single shared lazy `AudioContext` (`getSharedAudioContext()` / `unlockAudio()` on first pointer/key gesture; pause on `visibilitychange`, no eager `setInterval`).
- Respect `reducedMotion` across particles, ticker strip (`.is-static`), modals, and portrait auras.

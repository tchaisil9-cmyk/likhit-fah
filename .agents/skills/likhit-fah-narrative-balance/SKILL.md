---
name: likhit-fah-narrative-balance
description: >-
  Rules and constants for writing Thai events, story chains, HighlightText
  outcomes, economy balancing, 4-stage romance, matchmaker, pregnancy, fertility,
  and family kinship trees in ลิขิตฟ้า (tianming-chronicle). Use when editing
  src/data/events/*.ts, src/engine/actions.ts, yearEngine.ts, romanceActions.ts,
  ageGates.ts, or FamilyTreeView.tsx.
---

# ลิขิตฟ้า — Narrative, Romance & Balance Rules

## 1. Pure Thai & Terminology Lock

- **0** player-facing Chinese characters (`/[\u4e00-\u9fff]/`) and **0** Thai numerals (`/[\u0e50-\u0e59]/`). Use Arabic digits `0-9` everywhere.
- Always write **`ภรรยารอง`** — **never** `อนุภรรยา` (`src/utils/storage.ts` auto-heals legacy saves).
- Keep narrative text separate from `+/-` stat delta bars in `ActivityOutcomeModal` and event cards. Format key terms using `「ชื่อ」`, currency units (`ตำลึงทอง`/`ตำลึงเงิน`/`อีแปะ`), and trigger words (`ตั้งท้องแล้ว!`, `คลอดปีหน้า`, `ระวัง...`) so `HighlightText` highlights them automatically.

## 2. Event Corpus & Story Chains (`src/data/events/*.ts`)

- **9 files:** `childhood.ts`, `youth.ts`, `court.ts`, `jianghu.ts`, `commerce.ts`, `clan.ts`, `underworld.ts`, `chains.ts`, `index.ts`.
- Every event must pass `src/__tests__/eventEngine.test.ts`:
  - Zero raw `{placeholder}` leaks, zero `undefined`/`NaN` strings, zero invalid ID references.
  - Note: `EventEffect` has **no** `pregnant` field — pregnancy is driven strictly by `romanceActions.ts` + `yearEngine.ts`.
- Respect age gates (`src/engine/ageGates.ts`): baby `0–3`, child `4–11`, teen `12–15`, adult `16+`/`18+`.

## 3. Quotas & Yearly Simulation (`ageGates.ts`, `yearEngine.ts`)

- **Per-activity yearly quotas (`ACTIVITY_LIMITS`)** — NEVER introduce a shared AP/stamina pool.
- **Per-NPC romance quotas:** scope with `${key}:${npcId}` so interacting with one partner/crush does not exhaust another's quota.
- **Fertility & Family Caps:**
  - `getFertilityChanceByAge(age)` declines smoothly with age (mother ≤ 45, father ≤ 55 for passive parent births).
  - Player living children cap: `MAX_PLAYER_CHILDREN_LIVING = 12`, `have_child` quota: `2`/yr.
  - Parent siblings cap: `4` living / `5` total; sibling `nephew_niece` cap: `3`/sibling, `6` living total.
- **Death Rewind:** `MAX_DEATH_REWINDS = 3` per life for normal players, unlimited for effective admins (`isAdmin`).

## 4. Romance, Pregnancy & Matchmaker (`romanceActions.ts`, `MatchmakerModal.tsx`)

- **4 Stages:** `คนคุย → คนรัก → คู่หมั้น → แต่งงาน` with 3 betrothal item tiers, 3 wedding ceremony tiers, and optional prenup (`หนังสือสินสอดก่อนสมรส`).
- **1-Year Pregnancy Cycle:** Successful attempt sets `pregnant: true` with explicit `ผลการตั้งครรภ์` status banner; `advanceYear` delivers the newborn next year and triggers `BabyNamingModal` (custom name with fixed clan surname OR random button).
- **Matchmaker (`จ้างแม่สื่อ`) Rules:**
  - `matchmaker_hire: 1`/yr (locks button after picking until next year).
  - `แนะนำคนใหม่`: `1`/yr regular player, unlimited for effective admin (`isAdmin`).
  - If `hasSpouse`: hide `หาคนคุย` button & lock `meetNewCrush`; Matchmaker offers **`ภรรยารอง`** only (`8 ตำลึงเงิน`).
  - If no spouse: Matchmaker offers **`คนคุย`** only (`1 ตำลึงเงิน`).

## 5. Kinship & Family Tree (`src/components/common/FamilyTreeView.tsx`)

- Located under `ความสัมพันธ์ → ผังตระกูล` (removed from `DrawerMenu`).
- Displays living vs deceased up to **`รุ่นทวด`** (`gen - 3`), children nested under `motherId`, nephews/nieces under `parentNpcId`, siblings share same `รุ่น`.
- Use `getNpcRelationLabelTh(npc, playerAge, playerMotherId?)` for exact distinctions (`พี่ชาย`/`พี่สาว`/`น้องชาย`/`น้องสาว`/`แฝดชาย`/`แฝดหญิง`/half-siblings/adopted).
- History deletion requires 2-step confirmation (`DeleteConfirmDialog`).

## 6. Economy Constants (`src/engine/actions.ts`)

- Single sources of truth — never hardcode copies in UI:
  - `HEIRLOOM_SELL_RATIO = 0.85` (shared by `sellHeirloom`, `enforceAssetCaps`, and `WealthTab`).
  - `MAX_BUSINESSES = 10`, `MAX_PROPERTIES = 12` (excess liquidated at 85% via `enforceAssetCaps`).
  - `COMMONER_JOBS`: 3 zero-cost odd jobs (`laborer`, `scribe`, `peddler`), age 14+, `commoner_job: 2`/yr.
  - Yields `15–18.4%/yr`, tiered maintenance & wealth tax; `isImprisoned(state)` pauses salaries/allowances/new `annualCase`.

## 7. Critical Data Gotchas

- `ANCIENT_SURNAMES` entries are `{ th, hanzi }` — **always access `.th`**, never interpolate the object (prevents `[object Object]`).
- `appendLog` caps at `maxKeep = 220` — detect new log entries by comparing last log's `.id`, **never** `next.logs.length > prev.logs.length`.

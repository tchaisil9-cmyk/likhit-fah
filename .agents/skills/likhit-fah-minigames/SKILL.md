---
name: likhit-fah-minigames
description: >-
  Architecture and invariants for all interactive minigames in ลิขิตฟ้า
  (tianming-chronicle): exam, duel, 3 gambling halls (Sic Bo, Fan-Tan, Pai Gow),
  caravan haggle, and 4 career minigames (petition, meridian, abacus, lockpick).
  Use when editing src/engine/minigames.ts, careerMinigames.ts, MinigameModal,
  or CareerMinigameModal.
---

# ลิขิตฟ้า — Interactive Minigames

## 1. Non-Negotiable No-Skip Invariant

- Every minigame MUST be played manually to completion. **Never** add skip, instant-win, or auto-resolve buttons.

## 2. Minigame Catalog & Pure Engine Split

Keep all rules pure, synchronous, and deterministic (accept `rng: RngFn` — zero network calls or React imports in `src/engine/`):

### Core Minigames (`src/engine/minigames.ts` → `src/components/modals/MinigameModal.tsx`)
1. **Imperial Exam (สอบเคอจวี่):** `startExamMinigame`, `useExamHint`, `submitExamAnswer` (`getQiRealmHintBonus` scales hints with Qi realm).
2. **Martial Duel (ประลองยุทธ์):** `createPlayerDuelFighter`, `startDuelMinigame`, `resolveDuelTurn` (turn-based combat).
3. **Sic Bo / Dice Hall (ทอยเต๋า):** `startDiceMinigame`, `setDiceBet`, `toggleDiceQiCheat`, `rollDiceRound`, `accuseDiceDealer`, `cashOutDiceSession`.
4. **Fan-Tan (ถั่วโป):** `startFanTanMinigame`, `setFanTanBet`, `toggleFanTanQiCheat`, `playFanTanRound`, `cashOutFanTanSession`.
5. **Pai Gow (ไพ่กาว):** `startPaiGowMinigame`, `setPaiGowBet`, `togglePaiGowQiCheat`, `playPaiGowRound`, `cashOutPaiGowSession`.
6. **Caravan Haggle (ต่อรองการค้า):** `startHaggleMinigame`, `submitHaggleOffer`, `acceptMerchantPrice` — tactics `firm | flatter | rumor | walk_threat`, with `escortHired` and `banditEvent`.

### Career Minigames (`src/engine/careerMinigames.ts` → `src/components/modals/CareerMinigameModal.tsx`)
- `petition` (official), `meridian` (sect), `abacus` (merchant), `lockpick` (underworld).
- Launched/completed via `launchCareerMinigame` / `finishCareerMinigame`; feeds `getWorkLevelInfo(workXp)` (4 tiers `WORK_LEVEL_LABELS`).

## 3. State, Realtime & Migration Safety

- **Always set `state.phase === 'minigame'`** while any minigame is open: `App.tsx`'s Supabase Realtime listener checks `gamePhaseRef.current === 'minigame'` and queues incoming admin save edits into `deferredAdminSave` until the minigame exits (prevents wiping mid-game state!).
- When adding optional fields to any `activeMinigame` session type, **always backfill safely in `migrateState()`** (`src/utils/storage.ts`, e.g., `escortHired`, `banditEvent`, `lastRoundDealerCheated`).
- Validate bets and payouts server-side-compatible bounds (`0 <= silver <= 100_000_000_000` in Supabase `game_saves` CHECK constraints).

## 4. Controls, Layout & Testing

- Support comfortable mobile touch targets (390px viewport, no horizontal overflow) and clear keyboard navigation on desktop.
- Global `GameShell` shortcuts (`Space`/`Enter`/`1–5`/`Tab`/`Ctrl+Z`) must remain blocked while `modalOpen` / `[role="dialog"][aria-modal="true"]` is active.
- **No Chinese chars / no Thai digits (`๐-๙`)** in prompts, buttons, or result banners.
- Verify new logic deterministically in `src/__tests__/minigames.test.ts` (core) or `src/__tests__/round5.test.ts` (career/haggle/lockpick) using seeded/fixed `rng`.

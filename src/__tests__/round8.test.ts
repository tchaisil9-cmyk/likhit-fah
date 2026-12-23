import { describe, expect, it } from 'vitest';
import {
  attemptPrisonEscape,
  bribePrisonGuard,
  buyLuxuryItem,
  cashOutFanTanSession,
  cashOutPaiGowSession,
  createNewGame,
  finishDiceMinigame,
  finishFanTanMinigame,
  finishPaiGowMinigame,
  getBestSellRegions,
  getCaravanEscortCost,
  getExamStageLevel,
  getRegionGoodsTrend,
  giftHeirloomToNpc,
  imprisonCharacter,
  isImprisoned,
  pawnHeirloom,
  playFanTanRound,
  playPaiGowRound,
  redeemHeirloom,
  rollDiceRound,
  sellHeirloom,
  servePrisonYear,
  setFanTanBet,
  startCaravanHaggle,
  startDiceHall,
  startDiceMinigame,
  startFantanHall,
  startFanTanMinigame,
  startImperialExam,
  startPaiGowHall,
  startPaiGowMinigame,
  toggleDiceQiCheat,
  toggleDisplayHeirloom,
  toggleFanTanQiCheat,
  togglePaiGowQiCheat,
  trainInPrison,
  visitOpera,
  visitTavern,
} from '../engine';
import { createSeededRng } from '../utils/rng';
import type { GameState } from '../types/game';

function makeAdultState(overrides?: Partial<GameState>): GameState {
  const base = createNewGame({ originId: 'scholar', gender: 'male', rng: createSeededRng(42) });
  return {
    ...base,
    silver: 50000,
    character: { ...base.character, age: 22, lifeStage: 'prime' },
    ...overrides,
  };
}

describe('Round 8: Sequential Exams, Randomized Leisure, Prison, Gambling, Heirlooms & Caravan', () => {
  it('enforces sequential Imperial Exams without skipping tiers', () => {
    expect(getExamStageLevel('none')).toBe(0);
    expect(getExamStageLevel('xiucai')).toBe(1);
    expect(getExamStageLevel('juren')).toBe(2);
    expect(getExamStageLevel('jinshi')).toBe(3);

    const s0 = makeAdultState();
    expect(startImperialExam(s0, 'provincial', createSeededRng(1)).ok).toBe(false);
    expect(startImperialExam(s0, 'palace', createSeededRng(1)).ok).toBe(false);
    expect(startImperialExam(s0, 'county', createSeededRng(1)).ok).toBe(true);

    const s1 = { ...s0, court: { ...s0.court, examRank: 'xiucai' as const, lastExamYear: 0 }, yearlyActionCounts: {} };
    expect(startImperialExam(s1, 'palace', createSeededRng(1)).ok).toBe(false);
    const s1Age14 = { ...s1, character: { ...s1.character, age: 14 } };
    expect(startImperialExam(s1Age14, 'provincial', createSeededRng(1)).ok).toBe(true);

    const s2 = {
      ...s0,
      character: { ...s0.character, age: 16 },
      court: { ...s0.court, examRank: 'juren' as const, lastExamYear: 0 },
      yearlyActionCounts: {},
    };
    expect(startImperialExam(s2, 'palace', createSeededRng(1)).ok).toBe(true);
  });

  it('randomizes tavern and opera costs between 50% and 100% of cap', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = makeAdultState({ silver: 2000 });
      const tav = visitTavern(s, createSeededRng(seed));
      expect(tav.ok).toBe(true);
      const tavPaid = s.silver - tav.state.silver;
      expect(tavPaid).toBeGreaterThanOrEqual(400);
      expect(tavPaid).toBeLessThanOrEqual(800);

      const op = visitOpera(s, createSeededRng(seed + 100));
      expect(op.ok).toBe(true);
      const opPaid = s.silver - op.state.silver;
      expect(opPaid).toBeGreaterThanOrEqual(300);
      expect(opPaid).toBeLessThanOrEqual(600);
    }

    const lowSilver = makeAdultState({ silver: 250 });
    expect(visitTavern(lowSilver, createSeededRng(1)).ok).toBe(false);
    expect(visitOpera(lowSilver, createSeededRng(1)).ok).toBe(false);
  });

  it('handles full Imperial Prison lifecycle cleanly', () => {
    let s = makeAdultState({ silver: 30000 });
    expect(isImprisoned(s)).toBe(false);

    s = imprisonCharacter(s, 2, 'โกงพนันในโรงบ่อน', createSeededRng(7));
    expect(isImprisoned(s)).toBe(true);
    expect(s.prison?.yearsRemaining).toBe(2);

    const trained = trainInPrison(s, createSeededRng(8));
    expect(trained.ok).toBe(true);
    expect(trained.state.stats.martial).toBeGreaterThan(s.stats.martial);
    expect(trainInPrison(trained.state, createSeededRng(9)).ok).toBe(false);

    // Serve 2 years to get released
    const y1 = servePrisonYear(trained.state, createSeededRng(10));
    expect(y1.ok).toBe(true);
    expect(y1.state.prison?.yearsRemaining).toBe(1);
    const y2 = servePrisonYear(y1.state, createSeededRng(11));
    expect(y2.ok).toBe(true);
    expect(isImprisoned(y2.state)).toBe(false);

    // Bribe & escape paths
    const jailed = imprisonCharacter(makeAdultState({ silver: 50000 }), 2, 'วิวาท', createSeededRng(12));
    const bribed = bribePrisonGuard(jailed, () => 0.1);
    expect(bribed.ok).toBe(true);
    expect(bribed.state.prison?.yearsRemaining).toBe(1);

    const strong = { ...jailed, stats: { ...jailed.stats, martial: 90 }, jianghu: { ...jailed.jianghu, qiRealm: 4 as const } };
    const escaped = attemptPrisonEscape(strong, () => 0.05);
    expect(escaped.ok).toBe(true);
    expect(isImprisoned(escaped.state)).toBe(false);

    const failedEsc = attemptPrisonEscape(jailed, () => 0.99);
    expect(failedEsc.ok).toBe(true);
    expect((failedEsc.state.prison?.yearsRemaining ?? 0)).toBeGreaterThan(jailed.prison!.yearsRemaining);
  });

  it('supports Sic Bo, Fan-Tan, and Pai Gow with Qi cheat & soldier arrest', () => {
    const s = makeAdultState({ silver: 20000 });
    expect(startDiceHall(s, 1000).ok).toBe(true);
    expect(startFantanHall(s, 1000).ok).toBe(true);
    expect(startPaiGowHall(s, 1000).ok).toBe(true);

    // Sic Bo Qi cheat
    let dice = startDiceMinigame({ betAmount: 1000, canDetectCheat: true });
    dice = toggleDiceQiCheat(dice);
    expect(dice.qiCheatActive).toBe(true);
    dice = rollDiceRound(dice, () => 0.01, 70, 3);
    expect((dice.qiCheatUsedCount ?? 0)).toBe(1);
    expect((dice.playerSuspicion ?? 0)).toBeGreaterThan(0);

    // Force soldier arrest when finishing gambling session
    const arrested = finishDiceMinigame(
      s,
      { ...dice, caughtCheating: true, fendedOffThugs: true, arrestedBySoldiers: true, finished: true },
      createSeededRng(5),
    );
    expect(arrested.ok).toBe(true);
    expect(isImprisoned(arrested.state)).toBe(true);

    // Fan-Tan
    let ft = startFanTanMinigame({ betAmount: 1000 });
    ft = setFanTanBet(ft, 'even');
    ft = toggleFanTanQiCheat(ft);
    ft = playFanTanRound(ft, createSeededRng(15), 60, 2);
    expect(ft.beadCount).not.toBeNull();
    expect(ft.remainder).not.toBeNull();
    ft = cashOutFanTanSession(ft);
    expect(finishFanTanMinigame(s, ft, createSeededRng(16)).ok).toBe(true);

    // Pai Gow
    let pg = startPaiGowMinigame({ betAmount: 1000 });
    pg = togglePaiGowQiCheat(pg);
    pg = playPaiGowRound(pg, createSeededRng(17), 60, 2);
    expect(pg.playerTiles).not.toBeNull();
    expect(pg.dealerTiles).not.toBeNull();
    pg = cashOutPaiGowSession(pg);
    expect(finishPaiGowMinigame(s, pg, createSeededRng(18)).ok).toBe(true);
  });

  it('supports heirloom sell, pawn, redeem, display, and gift actions', () => {
    const s = makeAdultState({ silver: 20000 });
    expect(s.heirlooms.length).toBeGreaterThan(0);
    const h = s.heirlooms[0];

    const displayed = toggleDisplayHeirloom(s, h.id, createSeededRng(1));
    expect(displayed.ok).toBe(true);
    expect(displayed.state.heirlooms[0].displayed).toBe(true);

    const pawned = pawnHeirloom(displayed.state, h.id, createSeededRng(2));
    expect(pawned.ok).toBe(true);
    expect(pawned.state.heirlooms[0].pawned).toBe(true);
    expect(pawned.state.silver).toBe(displayed.state.silver + Math.round(h.value * 0.5));
    expect(sellHeirloom(pawned.state, h.id, createSeededRng(3)).ok).toBe(false);

    const redeemed = redeemHeirloom(pawned.state, h.id, createSeededRng(4));
    expect(redeemed.ok).toBe(true);
    expect(redeemed.state.heirlooms[0].pawned).toBe(false);
    expect(redeemed.state.silver).toBe(pawned.state.silver - Math.round(h.value * 0.65));

    const sold = sellHeirloom(redeemed.state, h.id, createSeededRng(5));
    expect(sold.ok).toBe(true);
    expect(sold.state.heirlooms.length).toBe(redeemed.state.heirlooms.length - 1);

    const npc = s.npcs.find((n) => n.alive)!;
    const gifted = giftHeirloomToNpc(s, h.id, npc.id, createSeededRng(6));
    expect(gifted.ok).toBe(true);
    expect(gifted.state.npcs.find((n) => n.id === npc.id)!.affinity).toBeGreaterThan(npc.affinity);
  });

  it('provides caravan escort cost, regional goods trends, and best sell regions', () => {
    const s = makeAdultState({ silver: 50000 });
    expect(getCaravanEscortCost('northern_frontier')).toBeGreaterThan(getCaravanEscortCost('capital'));
    const trend = getRegionGoodsTrend(s, 'jiangnan', 'silk');
    expect(['cheap', 'normal', 'expensive']).toContain(trend);
    const best = getBestSellRegions(s, 'silk');
    expect(best.length).toBe(6);
    expect(best[0].price).toBeGreaterThanOrEqual(best[best.length - 1].price);

    const withEscort = startCaravanHaggle(s, 'northern_frontier', 'silk', 'buy', 2, createSeededRng(20), { escort: true });
    expect(withEscort.ok).toBe(true);
    expect(withEscort.state.activeMinigame?.kind).toBe('haggle');
    expect(withEscort.state.silver).toBeLessThan(s.silver);
    void buyLuxuryItem;
  });
});

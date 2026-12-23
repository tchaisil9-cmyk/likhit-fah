import { describe, expect, it } from 'vitest';
import {
  LUXURY_ITEMS,
  MAX_UNDO_HISTORY,
  advanceYear,
  askRaiseAtOffice,
  buyLuxuryItem,
  createNewGame,
  depositToBank,
  getActivityRemaining,
  getAnnualLivingCost,
  resignOffice,
  slackOffAtOffice,
  undoLastYear,
  withdrawFromBank,
  workHardAtOffice,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('Round 4 engine upgrades (multi-year rewind, office actions, bank & luxuries)', () => {
  it('records up to MAX_UNDO_HISTORY (5) non-nested snapshots and rewinds step-by-step', () => {
    const rng = createSeededRng(401);
    let state = createNewGame({ originId: 'scholar', surname: 'ลู่', givenName: 'หมิง', rng });
    state.character.age = 20;

    // Advance 7 years -> history capped at 5
    for (let i = 0; i < 7; i++) {
      state = advanceYear(state, { skipEvent: true, rng });
    }
    expect(state.character.age).toBe(27);
    expect(MAX_UNDO_HISTORY).toBe(5);
    expect(state.undoHistory).toHaveLength(5);

    for (const snap of state.undoHistory!) {
      expect('undoSnapshot' in snap).toBe(false);
      expect('undoHistory' in snap).toBe(false);
    }

    // Rewind 5 times step by step: 27 -> 26 -> 25 -> 24 -> 23 -> 22
    for (let expectedAge = 26; expectedAge >= 22; expectedAge--) {
      state = undoLastYear(state);
      expect(state.character.age).toBe(expectedAge);
    }
    expect(state.undoHistory).toHaveLength(0);
    expect(state.undoSnapshot).toBeNull();

    // Calling undoLastYear when empty is a safe no-op
    expect(undoLastYear(state).character.age).toBe(22);

    // Fallback compatibility for older saves containing only undoSnapshot
    const legacyState = advanceYear(state, { skipEvent: true, rng });
    const strippedHistory = { ...legacyState, undoHistory: undefined };
    expect(strippedHistory.undoSnapshot).not.toBeNull();
    expect(undoLastYear(strippedHistory).character.age).toBe(22);
  });

  it('supports office daily work actions (workHard, slackOff, askRaise, resign) and sect disciple work', () => {
    const rng = createSeededRng(402);
    let state = createNewGame({ originId: 'official', gender: 'male', rng });
    state.character.age = 25;

    // Commoner cannot run official actions
    expect(workHardAtOffice(state, rng).ok).toBe(false);
    expect(askRaiseAtOffice(state, rng).ok).toBe(false);
    expect(resignOffice(state, rng).ok).toBe(false);

    // Promote to civil official rank 8
    state = {
      ...state,
      court: { ...state.court, officeRank: 8, track: 'civil', officeTitle: 'ขุนนางขั้นแปด', emperorFavor: 75, merit: 60 },
    };

    // work_hard quota = 2
    expect(getActivityRemaining(state, 'work_hard')).toBe(2);
    const w1 = workHardAtOffice(state, rng);
    expect(w1.ok).toBe(true);
    expect(w1.state.court.merit).toBeGreaterThan(state.court.merit);
    const w2 = workHardAtOffice(w1.state, rng);
    expect(w2.ok).toBe(true);
    expect(workHardAtOffice(w2.state, rng).ok).toBe(false);

    // work_slack quota = 1
    const s1 = slackOffAtOffice(w2.state, rng);
    expect(s1.ok).toBe(true);
    expect(slackOffAtOffice(s1.state, rng).ok).toBe(false);

    // work_raise quota = 1
    const r1 = askRaiseAtOffice(s1.state, rng);
    expect(r1.ok).toBe(true);
    expect(askRaiseAtOffice(r1.state, rng).ok).toBe(false);

    // Resign peacefully returns to commoner
    const resigned = resignOffice(r1.state, rng);
    expect(resigned.ok).toBe(true);
    expect(resigned.state.court.officeRank).toBe(0);
    expect(resigned.state.court.track).toBe('none');

    // Sect disciple can also workHardAtOffice
    const disciple = {
      ...resigned.state,
      yearlyActionCounts: {},
      jianghu: { ...resigned.state.jianghu, sectId: 'qingyun_sword' as const, sectRank: 2 },
    };
    const sectWork = workHardAtOffice(disciple, rng);
    expect(sectWork.ok).toBe(true);
  });

  it('handles savings bank deposits/withdrawals with 4% annual interest and bank_tx quota', () => {
    const rng = createSeededRng(403);
    let state = createNewGame({ originId: 'merchant', rng });
    state.character.age = 24;
    state.silver = 200000;
    state.bankSavings = 0;

    // Cannot withdraw from empty bank
    expect(withdrawFromBank(state, 1000, rng).ok).toBe(false);

    // Deposit 100,000 อีแปะ (10 ทอง)
    const dep = depositToBank(state, 100000, rng);
    expect(dep.ok).toBe(true);
    expect(dep.state.silver).toBe(100000);
    expect(dep.state.bankSavings).toBe(100000);

    // Withdraw 25,000 อีแปะ
    const wd = withdrawFromBank(dep.state, 25000, rng);
    expect(wd.ok).toBe(true);
    expect(wd.state.silver).toBe(125000);
    expect(wd.state.bankSavings).toBe(75000);

    // Advance 1 year -> 4% interest on 75,000 = 3,000 -> 78,000
    const nextYr = advanceYear(wd.state, { skipEvent: true, rng });
    expect(nextYr.bankSavings).toBe(78000);

    // Quota check: bank_tx = 3/year
    const tx1 = depositToBank(nextYr, 1000, rng);
    const tx2 = depositToBank(tx1.state, 1000, rng);
    const tx3 = depositToBank(tx2.state, 1000, rng);
    expect(tx3.ok).toBe(true);
    expect(depositToBank(tx3.state, 1000, rng).ok).toBe(false);
  });

  it('manages luxury collectibles without duplicates and computes realistic living cost', () => {
    const rng = createSeededRng(404);
    let state = createNewGame({ originId: 'official', rng });
    state.character.age = 30;
    state.silver = 5000000;
    state.stats.charisma = 40;
    state.stats.reputation = 10;

    expect(LUXURY_ITEMS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(LUXURY_ITEMS.map((i) => i.id)).size).toBe(LUXURY_ITEMS.length);

    const baseCost = getAnnualLivingCost(state);
    expect(baseCost).toBeGreaterThanOrEqual(0);

    const item1 = LUXURY_ITEMS[0];
    const item2 = LUXURY_ITEMS[1];
    const item3 = LUXURY_ITEMS[2];

    const b1 = buyLuxuryItem(state, item1.id, rng);
    expect(b1.ok).toBe(true);
    expect(b1.state.ownedLuxuries).toContain(item1.id);
    expect(b1.state.silver).toBe(state.silver - item1.price);
    expect(b1.state.stats.charisma).toBeGreaterThan(state.stats.charisma);

    // Duplicate purchase prevented
    expect(buyLuxuryItem(b1.state, item1.id, rng).ok).toBe(false);

    // Quota luxury_buy = 2/year
    const b2 = buyLuxuryItem(b1.state, item2.id, rng);
    expect(b2.ok).toBe(true);
    expect(buyLuxuryItem(b2.state, item3.id, rng).ok).toBe(false);

    // Living cost scales up with assets
    const richCost = getAnnualLivingCost({
      ...b2.state,
      properties: [
        {
          id: 'p1',
          type: 'mansion',
          name: 'จวนใหญ่',
          regionId: 'capital',
          value: 100000,
          yearlyYield: 5000,
        },
      ],
    });
    expect(richCost).toBeGreaterThanOrEqual(baseCost);
  });
});

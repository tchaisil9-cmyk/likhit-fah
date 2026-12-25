import { describe, expect, it } from 'vitest';
import { CIVIL_RANKS, INNER_PALACE_RANKS, MILITARY_RANKS } from '../data/court';
import { advanceYear, createNewGame, marryOrTakeConcubine, tryHaveChild } from '../engine';
import { createSeededRng } from '../utils/rng';

describe('Round 7: partner-specific childbirth & rank salary ladders', () => {
  it('tryHaveChild starts a 1-year pregnancy on selected partnerId and delivers next year', () => {
    const rng = createSeededRng(707);
    let state = createNewGame({ gender: 'male', regionId: 'capital', originId: 'random', rng });
    state = {
      ...state,
      character: { ...state.character, age: 25 },
      silver: 50000,
    };

    const m1 = marryOrTakeConcubine(state, false, rng);
    expect(m1.ok).toBe(true);
    state = m1.state;

    const m2 = marryOrTakeConcubine(state, true, rng);
    expect(m2.ok).toBe(true);
    state = m2.state;

    const concubine = state.npcs.find((n) => n.alive && n.relation === 'concubine');
    expect(concubine).toBeTruthy();

    // Force pregnancy roll to succeed (0.05 < chance) and verify 1-year pregnancy status
    const childRes = tryHaveChild(state, () => 0.05, concubine!.id);
    expect(childRes.ok).toBe(true);
    expect(childRes.message).toContain(concubine!.name);
    expect(childRes.message).toContain('ผลการตั้งครรภ์: ตั้งท้องแล้ว!');
    // Baby is NOT born yet in the same year
    expect(childRes.state.npcs.find((n) => n.relation === 'child')).toBeUndefined();
    expect(childRes.state.npcs.find((n) => n.id === concubine!.id)?.pregnant).toBe(true);

    // Advance 1 year -> baby is delivered with motherId pointing to concubine
    const nextYear = advanceYear(childRes.state, { skipEvent: true, rng });
    const born = nextYear.npcs.find((n) => n.relation === 'child');
    expect(born).toBeTruthy();
    expect(born!.motherId).toBe(concubine!.id);
    expect(nextYear.npcs.find((n) => n.id === concubine!.id)?.pregnant).toBe(false);

    // Passing a non-partner id fails gracefully
    const invalidRes = tryHaveChild(state, rng, 'missing_npc_id');
    expect(invalidRes.ok).toBe(false);
  });

  it('defines strictly increasing annual salaries/allowances across civil, military, and inner palace ladders', () => {
    expect(CIVIL_RANKS).toHaveLength(10);
    expect(MILITARY_RANKS).toHaveLength(10);
    expect(INNER_PALACE_RANKS.filter((r) => r.rank >= 1)).toHaveLength(4);

    for (let i = 1; i < CIVIL_RANKS.length; i++) {
      expect(CIVIL_RANKS[i].yearlySalary).toBeGreaterThan(CIVIL_RANKS[i - 1].yearlySalary);
    }
    for (let i = 1; i < MILITARY_RANKS.length; i++) {
      expect(MILITARY_RANKS[i].yearlySalary).toBeGreaterThan(MILITARY_RANKS[i - 1].yearlySalary);
    }
    const activePalace = INNER_PALACE_RANKS.filter((r) => r.rank >= 1);
    for (let i = 1; i < activePalace.length; i++) {
      expect(activePalace[i].yearlyAllowance).toBeGreaterThan(activePalace[i - 1].yearlyAllowance);
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  babyComfortParents,
  babyLearnSteps,
  checkAgeGate,
  childPlayVillage,
  createNewGame,
  cultivateQi,
  getActiveQuests,
  joinSect,
  joinUnderworld,
  openBusiness,
  practiceMartial,
  startDiceHall,
  startDuelChallenge,
  startImperialExam,
  studyBooks,
  travelRegion,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('age gating & baby/child lifecycle', () => {
  it('blocks adult actions strictly at age 0 and allows baby actions', () => {
    const rng = createSeededRng(101);
    const baby = createNewGame({ originId: 'scholar', gender: 'male', rng });
    expect(baby.character.age).toBe(0);

    // Blocked at age 0
    expect(travelRegion(baby, 'jiangnan', rng).ok).toBe(false);
    expect(studyBooks(baby, rng).ok).toBe(false);
    expect(practiceMartial(baby, rng).ok).toBe(false);
    expect(cultivateQi(baby, rng).ok).toBe(false);
    expect(joinSect(baby, 'qingyun_sword', rng).ok).toBe(false);
    expect(startImperialExam(baby, 'county', rng).ok).toBe(false);
    expect(startDuelChallenge(baby, undefined, undefined, rng).ok).toBe(false);
    expect(openBusiness(baby, 'inn', rng).ok).toBe(false);
    expect(startDiceHall(baby, 1000).ok).toBe(false);
    expect(joinUnderworld(baby, 'bandit', rng).ok).toBe(false);
    expect(childPlayVillage(baby, rng).ok).toBe(false);

    // Allowed baby actions at age 0
    const r1 = babyComfortParents(baby, rng);
    expect(r1.ok).toBe(true);
    expect(r1.state.stats.filial).toBeGreaterThanOrEqual(baby.stats.filial);

    const r2 = babyLearnSteps(r1.state, rng);
    expect(r2.ok).toBe(true);
    expect(r2.state.ap).toBe(0);

    // Quests tailored to baby age
    const quests = getActiveQuests(baby);
    expect(quests.length).toBeGreaterThanOrEqual(2);
    expect(quests.some((q) => q.id === 'q_baby_health')).toBe(true);
  });

  it('unlocks progression cleanly across childhood, youth, and adulthood', () => {
    expect(checkAgeGate(3, 'study_books').unlocked).toBe(false);
    expect(checkAgeGate(6, 'study_books').unlocked).toBe(true);
    expect(checkAgeGate(11, 'join_sect').unlocked).toBe(false);
    expect(checkAgeGate(12, 'join_sect').unlocked).toBe(true);
    expect(checkAgeGate(15, 'travel_region').unlocked).toBe(false);
    expect(checkAgeGate(16, 'travel_region').unlocked).toBe(true);
    expect(checkAgeGate(17, 'dice_hall').unlocked).toBe(false);
    expect(checkAgeGate(18, 'dice_hall').unlocked).toBe(true);
  });
});

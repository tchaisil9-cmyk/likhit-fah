import { describe, expect, it } from 'vitest';
import {
  askSupportFromNpc,
  babyComfortParents,
  babyLearnSteps,
  checkAgeGate,
  childPlayVillage,
  createNewGame,
  cultivateQi,
  getActiveQuests,
  getActivityRemaining,
  infantBondWithNpc,
  joinSect,
  joinUnderworld,
  mendRelationWithNpc,
  openBusiness,
  practiceMartial,
  sendGiftToNpc,
  spendTimeWithAllFamily,
  spendTimeWithNpc,
  startDiceHall,
  startDuelChallenge,
  startImperialExam,
  studyBooks,
  talkToNpc,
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

    // Allowed baby actions at age 0 (each has its own yearly quota instead of shared AP)
    const r1 = babyComfortParents(baby, rng);
    expect(r1.ok).toBe(true);
    expect(r1.state.stats.filial).toBeGreaterThanOrEqual(baby.stats.filial);
    expect(getActivityRemaining(r1.state, 'baby_comfort')).toBe(0);
    // Cannot repeat same action beyond yearly quota
    expect(babyComfortParents(r1.state, rng).ok).toBe(false);

    const r2 = babyLearnSteps(r1.state, rng);
    expect(r2.ok).toBe(true);
    expect(getActivityRemaining(r2.state, 'baby_steps')).toBe(0);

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

  it('supports realistic infant NPC bonding (age <= 3) and locks adult NPC actions until age 4 / 6', () => {
    const rng = createSeededRng(202);
    const baby = createNewGame({ originId: 'official', gender: 'male', rng });
    baby.silver = 20000;
    const parent = baby.npcs.find((n) => n.alive && n.relation === 'mother')!;
    expect(parent).toBeDefined();

    // Adult NPC interactions strictly locked at age 0-3
    expect(talkToNpc(baby, parent.id, rng).ok).toBe(false);
    expect(spendTimeWithNpc(baby, parent.id, rng).ok).toBe(false);
    expect(mendRelationWithNpc(baby, parent.id, rng).ok).toBe(false);
    expect(spendTimeWithAllFamily(baby, rng).ok).toBe(false);
    expect(askSupportFromNpc(baby, parent.id, rng).ok).toBe(false);
    expect(sendGiftToNpc(baby, parent.id, 1000, rng).ok).toBe(false);

    // Infant smile & cry bonding allowed up to npc_baby_bond quota (2/year)
    expect(getActivityRemaining(baby, 'npc_baby_bond')).toBe(2);
    const s1 = infantBondWithNpc(baby, parent.id, 'smile', rng);
    expect(s1.ok).toBe(true);
    expect(getActivityRemaining(s1.state, 'npc_baby_bond')).toBe(1);

    const s2 = infantBondWithNpc(s1.state, parent.id, 'cry', rng);
    expect(s2.ok).toBe(true);
    expect(getActivityRemaining(s2.state, 'npc_baby_bond')).toBe(0);

    // Exceeding quota fails
    expect(infantBondWithNpc(s2.state, parent.id, 'smile', rng).ok).toBe(false);

    // At age 4, infantBondWithNpc rejects while talk/spendTime/mend/family unlock, gift/askSupport remain locked until 6
    const age4 = {
      ...baby,
      character: { ...baby.character, age: 4 },
      yearlyActionCounts: {},
    };
    expect(infantBondWithNpc(age4, parent.id, 'smile', rng).ok).toBe(false);
    expect(talkToNpc(age4, parent.id, rng).ok).toBe(true);
    expect(askSupportFromNpc(age4, parent.id, rng).ok).toBe(false);
    expect(sendGiftToNpc(age4, parent.id, 1000, rng).ok).toBe(false);

    // At age 6, gift/askSupport unlock
    const age6 = {
      ...age4,
      character: { ...age4.character, age: 6 },
      yearlyActionCounts: {},
    };
    expect(sendGiftToNpc(age6, parent.id, 1000, rng).ok).toBe(true);
  });
});

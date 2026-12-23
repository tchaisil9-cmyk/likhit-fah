import { describe, expect, it } from 'vitest';
import * as careerMinigames from '../engine/careerMinigames';
import {
  PET_CATALOG,
  adoptChild,
  adoptPet,
  advanceYear,
  careForPet,
  createNewGame,
  finishCareerMinigame,
  getActivityRemaining,
  getWorkLevelInfo,
  launchCareerMinigame,
  renameCharacter,
  startAbacusMinigame,
  startLockpickMinigame,
  startMeridianMinigame,
  startPetitionMinigame,
  submitAbacusAnswer,
  submitLockpickGuess,
  submitMeridianSequence,
  submitPetitionChoice,
  visitOpera,
  visitTavern,
  visitTemple,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('Round 5 career minigames & leisure/life activities', () => {
  it('exposes ZERO skip, auto-resolve, or instant-win helpers in careerMinigames.ts', () => {
    for (const key of Object.keys(careerMinigames)) {
      expect(key).not.toMatch(/skip|auto.?resolve|instant.?win|fast.?finish|bypass/i);
    }
  });

  it('computes work level progression cleanly from workXp', () => {
    expect(getWorkLevelInfo(0).title).toBe('มือใหม่');
    expect(getWorkLevelInfo(0).level).toBe(1);
    const lv2 = getWorkLevelInfo(40);
    expect(lv2.level).toBeGreaterThanOrEqual(2);
    expect(lv2.title).toBe('ชำนาญ');
    const max = getWorkLevelInfo(500);
    expect(max.title).toBe('ปรมาจารย์');
    expect(max.level).toBe(4);
  });

  it('completes all 4 interactive career minigames (petition, meridian, abacus, lockpick)', () => {
    const rng = createSeededRng(501);
    const state = createNewGame({ originId: 'official', gender: 'male', rng });
    state.character.age = 26;
    state.silver = 50000;
    state.court.officeRank = 8;
    state.court.track = 'civil';

    // 1. Petition (3 rounds)
    let pet = startPetitionMinigame(state, rng);
    expect(pet.cases).toHaveLength(3);
    for (let i = 0; i < 3; i++) {
      const c = pet.cases[pet.currentIndex];
      pet = submitPetitionChoice(pet, c.isValid);
    }
    expect(pet.finished).toBe(true);
    expect(pet.correctCount).toBe(3);

    // 2. Meridian (3 rounds)
    let mer = startMeridianMinigame(state, rng);
    expect(mer.rounds).toHaveLength(3);
    for (let i = 0; i < 3; i++) {
      mer = submitMeridianSequence(mer, mer.rounds[mer.currentRound]);
    }
    expect(mer.finished).toBe(true);
    expect(mer.correctRounds).toBe(3);

    // 3. Abacus (3 rounds)
    let aba = startAbacusMinigame(state, rng);
    expect(aba.questions).toHaveLength(3);
    for (let i = 0; i < 3; i++) {
      const q = aba.questions[aba.currentIndex];
      aba = submitAbacusAnswer(aba, q.correctIndex);
    }
    expect(aba.finished).toBe(true);
    expect(aba.correctCount).toBe(3);

    // 4. Lockpick (3-digit secret code with clues)
    let lock = startLockpickMinigame(state, rng);
    const maxBefore = lock.attemptsRemaining;
    const wrongGuess: [number, number, number] = [
      (lock.secret[0] + 1) % 10,
      lock.secret[1],
      lock.secret[2],
    ];
    lock = submitLockpickGuess(lock, wrongGuess);
    expect(lock.finished).toBe(false);
    expect(lock.attemptsRemaining).toBe(maxBefore - 1);
    expect(lock.history).toHaveLength(1);
    expect(lock.history[0].clues).toEqual(['correct', 'correct', 'correct'].map((v, idx) => (idx === 0 ? lock.history[0].clues[0] : v)));
    expect(lock.history[0].clues[0]).not.toBe('correct');
    lock = submitLockpickGuess(lock, lock.secret);
    expect(lock.finished).toBe(true);
    expect(lock.unlocked).toBe(true);

    // Launch + finish awards XP, workLevel, silver, and marks career_minigame quota
    const launched = launchCareerMinigame(state, 'petition', rng);
    expect(launched.ok).toBe(true);
    expect(launched.state.phase).toBe('minigame');
    expect(launched.state.activeMinigame?.kind).toBe('petition');

    const xpBefore = state.workXp ?? 0;
    const finished = finishCareerMinigame(launched.state, pet, rng);
    expect(finished.ok).toBe(true);
    expect(finished.state.phase).toBe('playing');
    expect(finished.state.activeMinigame).toBeNull();
    expect(finished.state.workXp ?? 0).toBeGreaterThan(xpBefore);
    expect(finished.state.silver).toBeGreaterThanOrEqual(state.silver);
    expect(getActivityRemaining(finished.state, 'career_minigame')).toBe(0);

    // Cannot launch second career minigame in the same year
    expect(launchCareerMinigame(finished.state, 'abacus', rng).ok).toBe(false);
    // Resets next year
    const nextYr = advanceYear(finished.state, { skipEvent: true, rng });
    expect(getActivityRemaining(nextYr, 'career_minigame')).toBe(1);
  });

  it('enforces age gates, quotas, and costs for tavern, opera, temple, rename, pets, and adoption', () => {
    const rng = createSeededRng(502);
    const baby = createNewGame({ originId: 'scholar', surname: 'เฉิน', givenName: 'หมิง', rng });
    baby.silver = 50000;

    // Locked at age 0
    expect(visitTavern(baby, rng).ok).toBe(false);
    expect(visitOpera(baby, rng).ok).toBe(false);
    expect(visitTemple(baby, 'pray', rng).ok).toBe(false);
    expect(renameCharacter(baby, 'หวัง', 'หลง', rng).ok).toBe(false);
    expect(adoptPet(baby, 'cat', 'เสี่ยวหู่', rng).ok).toBe(false);
    expect(adoptChild(baby, rng).ok).toBe(false);

    // Age 6 unlocks temple & pets
    const child = { ...baby, character: { ...baby.character, age: 6 }, yearlyActionCounts: {} };
    expect(visitTemple(child, 'meditate', rng).ok).toBe(true);
    expect(visitTemple(visitTemple(child, 'pray', rng).state, 'meditate', rng).ok).toBe(true);
    expect(
      visitTemple(visitTemple(visitTemple(child, 'pray', rng).state, 'meditate', rng).state, 'pray', rng).ok,
    ).toBe(false);

    expect(PET_CATALOG).toHaveLength(4);
    let withPets: ReturnType<typeof createNewGame> = child;
    const p1 = adoptPet(withPets, 'cat', 'ส้ม', rng);
    expect(p1.ok).toBe(true);
    expect(p1.state.pets).toHaveLength(1);
    const petId = p1.state.pets![0].id;
    const cared = careForPet(p1.state, petId, rng);
    expect(cared.ok).toBe(true);
    expect(cared.state.pets![0].affinity).toBeGreaterThanOrEqual(p1.state.pets![0].affinity);
    // Max 3 pets
    withPets = adoptPet(adoptPet(cared.state, 'dog', 'ดำ', rng).state, 'bird', 'เขียว', rng).state;
    expect(withPets.pets).toHaveLength(3);
    expect(adoptPet(withPets, 'rabbit', 'ขาว', rng).ok).toBe(false);

    // Age 12 unlocks opera, age 16 unlocks tavern
    const teen12 = { ...child, character: { ...child.character, age: 12 }, yearlyActionCounts: {} };
    expect(visitOpera(teen12, rng).ok).toBe(true);
    expect(visitTavern(teen12, rng).ok).toBe(false);

    const teen16 = { ...teen12, character: { ...teen12.character, age: 16 }, yearlyActionCounts: {} };
    expect(visitTavern(teen16, rng).ok).toBe(true);
    expect(renameCharacter(teen16, 'หลี่', 'เซียว', rng).ok).toBe(false);

    // Age 18 unlocks rename (1,000 อีแปะ), age 20 unlocks adoptChild (3,000 อีแปะ)
    const adult18 = { ...teen16, character: { ...teen16.character, age: 18 }, yearlyActionCounts: {} };
    const renamed = renameCharacter(adult18, 'หลี่', 'เซียว', rng);
    expect(renamed.ok).toBe(true);
    expect(renamed.state.character.surname).toBe('หลี่');
    expect(renamed.state.character.givenName).toBe('เซียว');
    expect(renamed.state.character.fullName).toBe('หลี่เซียว');
    expect(renamed.state.familyName).toBe('หลี่');
    expect(renamed.state.silver).toBe(adult18.silver - 1000);
    expect(renameCharacter(renamed.state, 'จ้าว', 'เฟิง', rng).ok).toBe(false);
    expect(adoptChild(renamed.state, rng).ok).toBe(false);

    const adult20 = { ...renamed.state, character: { ...renamed.state.character, age: 20 }, yearlyActionCounts: {} };
    const childCountBefore = adult20.npcs.filter((n) => n.relation === 'child').length;
    const adopted = adoptChild(adult20, rng);
    expect(adopted.ok).toBe(true);
    expect(adopted.state.npcs.filter((n) => n.relation === 'child').length).toBe(childCountBefore + 1);
    expect(adopted.state.silver).toBe(adult20.silver - 3000);
    expect(adoptChild(adopted.state, rng).ok).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../data/achievements';
import { EPITAPH_TITLES } from '../data/titles';
import {
  buildAncestorRecord,
  calculateScore,
  continueAsHeir,
  createChildNpc,
  createNewGame,
  evaluateNewAchievements,
  selectEpitaphTitle,
  setWillShares,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('legacyEngine (epitaphs, 32+ titles, 28 achievements, will & inheritance)', () => {
  it('defines 32+ epitaph titles and EXACTLY 28 unique achievements', () => {
    expect(EPITAPH_TITLES.length).toBeGreaterThanOrEqual(32);
    expect(ACHIEVEMENTS).toHaveLength(28);
    expect(new Set(EPITAPH_TITLES.map((t) => t.id)).size).toBe(EPITAPH_TITLES.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(28);
  });

  it('scores higher achievements higher and selects appropriate epitaph titles', () => {
    const rng = createSeededRng(1);
    const humble = createNewGame({ originId: 'peasant', gender: 'male', rng });
    humble.character.age = 20;
    const humbleTitle = selectEpitaphTitle(humble);
    const humbleScore = calculateScore(humble, humbleTitle.scoreBonus);
    expect(humbleTitle.title.length).toBeGreaterThan(0);

    const legend = createNewGame({ originId: 'official', gender: 'male', rng });
    legend.character.age = 82;
    legend.silver = 1500000;
    legend.dynasty.isPlayerDynasty = true;
    legend.court.officeRank = -1;
    legend.court.track = 'civil';
    legend.jianghu.qiRealm = 5;
    const legendTitle = selectEpitaphTitle(legend);
    const legendScore = calculateScore(legend, legendTitle.scoreBonus);
    expect(legendScore).toBeGreaterThan(humbleScore);

    const anc = buildAncestorRecord(legend);
    expect(anc.epitaphTitle).toBe(legendTitle.title);
    expect(anc.score).toBe(legendScore);
    expect(anc.fullName).toBe(legend.character.fullName);
    expect(anc.highlights.length).toBeGreaterThanOrEqual(1);
  });

  it('evaluates achievements cleanly without duplicating already unlocked IDs', () => {
    const rng = createSeededRng(5);
    const state = createNewGame({ originId: 'merchant', gender: 'male', rng });
    state.silver = 600000;
    state.character.age = 92;
    state.character.totalExamsPassed = 1;
    state.stats.karma = 90;
    state.stats.filial = 96;
    state.generation = 5;

    const first = evaluateNewAchievements(state);
    expect(first.length).toBeGreaterThanOrEqual(5);

    state.unlockedAchievements = first;
    const second = evaluateNewAchievements(state);
    expect(second).toHaveLength(0);
  });

  it('applies will shares, converts disgruntled heirs into rivals, and preserves heirlooms/vendettas/genetics', () => {
    const rng = createSeededRng(77);
    let state = createNewGame({ originId: 'martial_clan', surname: 'มู่หรง', givenName: 'เฟิง', rng });
    state.character.age = 55;
    state.silver = 200000;
    state.clanPrestige = 45;
    state.storyFlags.clan_ancestral_oath = true;
    state.storyFlags.vendetta_northern_duke = true;
    state.jianghu.vendettas = ['vendetta_blood_lotus'];

    const favored = createChildNpc(state, null, 'male', rng);
    favored.age = 24;
    const neglected = createChildNpc(state, null, 'male', rng);
    neglected.age = 21;
    neglected.affinity = 10;

    state.npcs.push(favored, neglected);
    const willRes = setWillShares(
      state,
      { [favored.id]: 100, [neglected.id]: 0 },
      favored.id,
    );
    expect(willRes.ok).toBe(true);
    state = willRes.state;

    const updatedFavored = state.npcs.find((n) => n.id === favored.id)!;
    const updatedNeglected = state.npcs.find((n) => n.id === neglected.id)!;
    expect(updatedFavored.heirShare).toBe(100);
    expect(updatedFavored.memoryFlags).toContain('favored_heir');
    expect(updatedNeglected.heirShare).toBe(0);
    expect(updatedNeglected.memoryFlags).toContain('disinherited');

    const heirloomCount = state.heirlooms.length;
    const nextGen = continueAsHeir(state, favored.id, rng);

    expect(nextGen.generation).toBe(2);
    expect(nextGen.familyName).toBe('มู่หรง');
    expect(nextGen.silver).toBe(200000);
    expect(nextGen.heirlooms).toHaveLength(heirloomCount);
    expect(nextGen.storyFlags.clan_ancestral_oath).toBe(true);
    expect(nextGen.storyFlags.vendetta_northern_duke).toBe(true);
    expect(nextGen.storyFlags.clan_inheritance_feud).toBe(true);
    expect(nextGen.jianghu.vendettas).toContain('vendetta_blood_lotus');
    expect(nextGen.appearance).toEqual(updatedFavored.appearance);
    expect(nextGen.ancestors).toHaveLength(1);

    // Neglected sibling turned into rival!
    const rival = nextGen.npcs.find((n) => n.id === neglected.id)!;
    expect(rival.relation).toBe('rival');
    expect(rival.affinity).toBeLessThanOrEqual(-25);
    expect(rival.memoryFlags).toContain('disinherited');
  });

  it('creates imperial royal heirs when continuing in a player-founded dynasty', () => {
    const rng = createSeededRng(88);
    const state = createNewGame({ originId: 'official', surname: 'เย่', givenName: 'หลง', rng });
    state.dynasty.isPlayerDynasty = true;
    state.court.officeRank = -1;
    const child = createChildNpc(state, null, 'female', rng);
    child.age = 19;
    state.npcs.push(child);

    const heirState = continueAsHeir(state, child.id, rng);
    expect(heirState.dynasty.isPlayerDynasty).toBe(true);
    expect(heirState.character.customTitle).toBe('องค์หญิงแห่งราชวงศ์');
    expect(heirState.court.officeRank).toBe(3);
  });
});

import { describe, expect, it } from 'vitest';
import {
  MAX_DEATH_REWINDS,
  addConditionIfAbsent,
  advanceYear,
  buildAncestorRecord,
  canRewindDeath,
  continueAsHeir,
  createChildNpc,
  createNewGame,
  getDeathRewindTargetAge,
  getRemainingDeathRewinds,
  rewindFromDeath,
} from '../engine';
import { createSeededRng } from '../utils/rng';
import { migrateState } from '../utils/storage';
import type { GameState } from '../types/game';

function killState(state: GameState, cause = 'สิ้นอายุขัยตามกาลเวลา'): GameState {
  const dead: GameState = {
    ...state,
    phase: 'death',
    character: {
      ...state.character,
      alive: false,
      causeOfDeath: cause,
    },
  };
  const summary = buildAncestorRecord(dead);
  return {
    ...dead,
    deathSummary: summary,
    ancestors: [...dead.ancestors, summary],
  };
}

describe('death rewind (ย้อนเวลากลับเมื่อเสียชีวิต)', () => {
  it('allows regular players to rewind up to 3 times per life and persists counter across snapshots', () => {
    const rng = createSeededRng(101);
    let state = createNewGame({ gender: 'male', originId: 'orphan', rng });
    state = advanceYear(state, { skipEvent: true, rng });
    state = advanceYear(state, { skipEvent: true, rng });
    expect(state.character.age).toBe(2);

    // 1st death -> rewind to age 1
    let dead = killState(state);
    expect(canRewindDeath(dead, false)).toBe(true);
    expect(getRemainingDeathRewinds(dead, false)).toBe(3);
    expect(getDeathRewindTargetAge(dead)).toBe(1);
    const prevId1 = dead.deathSummary!.id;

    state = rewindFromDeath(dead, { isAdmin: false, rng });
    expect(state.phase).toBe('playing');
    expect(state.character.alive).toBe(true);
    expect(state.character.age).toBe(1);
    expect(state.deathSummary).toBeNull();
    expect(state.deathRewindsUsed).toBe(1);
    expect(state.ancestors.some((a) => a.id === prevId1)).toBe(false);
    expect(getRemainingDeathRewinds(state, false)).toBe(2);

    // Advance 1 year -> 2nd death -> rewind (used must become 2, not reset!)
    state = advanceYear(state, { skipEvent: true, rng });
    dead = killState(state);
    state = rewindFromDeath(dead, { isAdmin: false, rng });
    expect(state.deathRewindsUsed).toBe(2);
    expect(getRemainingDeathRewinds(state, false)).toBe(1);

    // 3rd death -> rewind (used becomes 3, remaining 0)
    state = advanceYear(state, { skipEvent: true, rng });
    dead = killState(state);
    state = rewindFromDeath(dead, { isAdmin: false, rng });
    expect(state.deathRewindsUsed).toBe(3);
    expect(getRemainingDeathRewinds(state, false)).toBe(0);

    // 4th death -> blocked for regular player
    state = advanceYear(state, { skipEvent: true, rng });
    dead = killState(state);
    expect(canRewindDeath(dead, false)).toBe(false);
    const blocked = rewindFromDeath(dead, { isAdmin: false, rng });
    expect(blocked.phase).toBe('death');
    expect(blocked.character.alive).toBe(false);
  });

  it('allows admins to rewind unlimited times even after 3+ rewinds', () => {
    const rng = createSeededRng(202);
    let state = createNewGame({ gender: 'female', originId: 'orphan', rng });
    state = advanceYear(state, { skipEvent: true, rng });
    state = { ...state, deathRewindsUsed: MAX_DEATH_REWINDS + 2 };

    const dead = killState(state);
    expect(canRewindDeath(dead, false)).toBe(false);
    expect(canRewindDeath(dead, true)).toBe(true);
    expect(getRemainingDeathRewinds(dead, true)).toBe(Infinity);

    const revived = rewindFromDeath(dead, { isAdmin: true, rng });
    expect(revived.phase).toBe('playing');
    expect(revived.character.alive).toBe(true);
    expect(revived.deathRewindsUsed).toBe(MAX_DEATH_REWINDS + 3);
  });

  it('revives cleanly 1 year earlier when undoSnapshot was stripped (e.g. after reload)', () => {
    const rng = createSeededRng(303);
    let state = createNewGame({ gender: 'male', originId: 'orphan', rng });
    const conditions = addConditionIfAbsent([], 'plague', 'โรคระบาด');
    state = {
      ...state,
      character: {
        ...state.character,
        age: 81,
        conditions,
      },
      stats: { ...state.stats, health: 0, mind: 10 },
      undoSnapshot: null,
      undoHistory: [],
    };
    const dead = killState(state);
    expect(getDeathRewindTargetAge(dead)).toBe(80);

    const revived = rewindFromDeath(dead, { isAdmin: false, rng });
    expect(revived.phase).toBe('playing');
    expect(revived.character.alive).toBe(true);
    expect(revived.character.age).toBe(80);
    expect(revived.character.conditions).toHaveLength(0);
    expect(revived.stats.health).toBeGreaterThanOrEqual(45);
    expect(revived.stats.mind).toBeGreaterThanOrEqual(40);
    expect(revived.deathRewindsUsed).toBe(1);
    expect(revived.deathSummary).toBeNull();
  });

  it('preserves deathRewindsUsed through migrateState and resets for inherited heir', () => {
    const rng = createSeededRng(404);
    const base = createNewGame({ gender: 'male', originId: 'orphan', rng });
    const saved = { ...base, deathRewindsUsed: 2 };
    const migrated = migrateState(saved);
    expect(migrated.deathRewindsUsed).toBe(2);

    const child = {
      ...createChildNpc(saved, null, 'male', rng),
      age: 18,
      isHeir: true,
      heirShare: 100,
    };
    const withChild: GameState = {
      ...saved,
      npcs: [...saved.npcs, child],
    };
    const dead = killState(withChild);
    const heirState = continueAsHeir(dead, child.id, rng);
    expect(heirState.deathRewindsUsed).toBe(0);
  });
});

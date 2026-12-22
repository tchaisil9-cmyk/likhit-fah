import { beforeEach, describe, expect, it } from 'vitest';
import { createNewGame } from '../engine/characterFactory';
import { buildAncestorRecord, makeCleanUndoSnapshot } from '../engine';
import { createSeededRng } from '../utils/rng';
import {
  ACHIEVEMENTS_KEY,
  ANCESTORS_KEY,
  SAVE_SLOT_IDS,
  appendPermanentAncestor,
  deleteSlot,
  exportSaveJson,
  importSaveJson,
  listSaveSlots,
  loadAchievements,
  loadAutoState,
  loadFromSlot,
  loadPermanentAncestors,
  loadSavedSettings,
  mergeAchievements,
  saveAchievements,
  saveAutoState,
  saveSettings,
  saveToSlot,
  stripUndoSnapshot,
} from '../utils/storage';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: mockStorage },
    configurable: true,
    writable: true,
  });
  return store;
}

describe('storage utilities (5 save slots, JSON export/import, permanent achievements/ancestors)', () => {
  beforeEach(() => {
    installMockLocalStorage();
  });

  it('has exactly 5 save slots and saves/loads/deletes cleanly', () => {
    expect(SAVE_SLOT_IDS).toHaveLength(5);
    expect(listSaveSlots().every((s) => s.empty)).toBe(true);

    const rng = createSeededRng(12);
    const state = createNewGame({ originId: 'merchant', surname: 'หลิน', givenName: 'อวิ๋น', rng });
    state.silver = 77777;
    state.unlockedAchievements = ['ach_test_1'];
    state.undoSnapshot = makeCleanUndoSnapshot(state);

    for (const slot of SAVE_SLOT_IDS) {
      expect(saveToSlot(slot, state)).toBe(true);
    }

    const slots = listSaveSlots();
    expect(slots).toHaveLength(5);
    expect(slots.every((s) => !s.empty && s.fullName === 'หลินอวิ๋น')).toBe(true);

    const loaded = loadFromSlot('slot3');
    expect(loaded).not.toBeNull();
    expect(loaded!.silver).toBe(77777);
    expect(loaded!.slotId).toBe('slot3');
    expect(loaded!.undoSnapshot).toBeNull();
    expect(loaded!.unlockedAchievements).toContain('ach_test_1');

    deleteSlot('slot3');
    expect(loadFromSlot('slot3')).toBeNull();
    expect(listSaveSlots().find((s) => s.slotId === 'slot3')?.empty).toBe(true);
  });

  it('persists auto-save and strips undoSnapshot', () => {
    const rng = createSeededRng(19);
    const state = createNewGame({ originId: 'scholar', rng });
    state.undoSnapshot = makeCleanUndoSnapshot(state);
    state.unlockedAchievements = ['ach_auto'];

    expect(stripUndoSnapshot(state).undoSnapshot).toBeNull();
    expect(saveAutoState(state)).toBe(true);

    const loaded = loadAutoState();
    expect(loaded).not.toBeNull();
    expect(loaded!.undoSnapshot).toBeNull();
    expect(loaded!.character.fullName).toBe(state.character.fullName);
    expect(loadAchievements()).toContain('ach_auto');
  });

  it('roundtrips JSON export/import including achievements & permanent ancestors', () => {
    const rng = createSeededRng(33);
    const state = createNewGame({ originId: 'official', surname: 'จ้าว', givenName: 'เหวิน', rng });
    state.silver = 123456;
    state.character.age = 42;
    state.unlockedAchievements = ['ach_1', 'ach_2'];
    state.undoSnapshot = makeCleanUndoSnapshot(state);

    saveAchievements(['ach_perm']);
    const anc = buildAncestorRecord(state);
    appendPermanentAncestor(anc);

    const exported = exportSaveJson(state);
    const parsed = JSON.parse(exported);
    expect(parsed.app).toBe('tianming-chronicle');
    expect(parsed.state.undoSnapshot).toBeNull();
    expect(parsed.achievements).toEqual(expect.arrayContaining(['ach_perm', 'ach_1', 'ach_2']));
    expect(parsed.ancestors.some((a: { id: string }) => a.id === anc.id)).toBe(true);

    // Wipe storage and re-import
    window.localStorage.clear();
    expect(loadAchievements()).toHaveLength(0);
    expect(loadPermanentAncestors()).toHaveLength(0);

    const imported = importSaveJson(exported);
    expect(imported.ok).toBe(true);
    expect(imported.state!.character.fullName).toBe('จ้าวเหวิน');
    expect(imported.state!.silver).toBe(123456);
    expect(imported.state!.undoSnapshot).toBeNull();
    expect(loadAchievements()).toEqual(expect.arrayContaining(['ach_perm', 'ach_1', 'ach_2']));
    expect(loadPermanentAncestors().some((a) => a.id === anc.id)).toBe(true);
  });

  it('rejects corrupt/invalid JSON safely', () => {
    expect(importSaveJson('{not json').ok).toBe(false);
    expect(importSaveJson('{"foo":"bar"}').ok).toBe(false);
    expect(importSaveJson('null').ok).toBe(false);
  });

  it('persists achievements & ancestors under dedicated keys and deduplicates', () => {
    expect(ACHIEVEMENTS_KEY).toBe('tianming_achievements');
    expect(ANCESTORS_KEY).toBe('tianming_ancestors');

    mergeAchievements(['a', 'b', 'a']);
    mergeAchievements(['b', 'c']);
    expect(loadAchievements()).toEqual(['a', 'b', 'c']);

    const rng = createSeededRng(99);
    const state = createNewGame({ originId: 'peasant', rng });
    const anc = buildAncestorRecord(state);
    appendPermanentAncestor(anc);
    appendPermanentAncestor(anc);
    expect(loadPermanentAncestors()).toHaveLength(1);
  });

  it('saves and loads user settings', () => {
    saveSettings({ theme: 'ink', soundEnabled: false, reducedMotion: true });
    expect(loadSavedSettings()).toEqual({
      theme: 'ink',
      soundEnabled: false,
      reducedMotion: true,
    });
  });
});

import type {
  AncestorRecord,
  ExportedSaveBundle,
  GameState,
  SaveSlotMeta,
} from '../types/game';
import { enforceAssetCaps } from '../engine/actions';
import { ANCIENT_SURNAMES } from '../data/names';

export const SCHEMA_VERSION = 2;
export const SAVE_SLOT_IDS = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5'] as const;
export const AUTO_SAVE_KEY = 'tianming_autosave';
export const SLOT_KEY_PREFIX = 'tianming_save_';
export const SLOT_META_KEY = 'tianming_slot_meta';
export const ACHIEVEMENTS_KEY = 'tianming_achievements';
export const ANCESTORS_KEY = 'tianming_ancestors';
export const SETTINGS_KEY = 'tianming_settings';

const SLOT_LABELS: Record<string, string> = {
  slot1: 'ช่องเซฟที่ 1',
  slot2: 'ช่องเซฟที่ 2',
  slot3: 'ช่องเซฟที่ 3',
  slot4: 'ช่องเซฟที่ 4',
  slot5: 'ช่องเซฟที่ 5',
};

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

/** Strip undoSnapshot and undoHistory (and any accidental nested snapshots) before persisting. */
export function stripUndoSnapshot(state: GameState): GameState {
  return {
    ...state,
    undoSnapshot: null,
    undoHistory: [],
  };
}

/** Make a shallow-cloned 1-layer snapshot without nested undoSnapshot. */
export function createUndoSnapshot(
  state: GameState,
): Omit<GameState, 'undoSnapshot'> {
  const { undoSnapshot: _omit, ...rest } = state;
  return JSON.parse(JSON.stringify(rest)) as Omit<GameState, 'undoSnapshot'>;
}

function readJson<T>(key: string): T | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function buildMeta(slotId: string, state: GameState): SaveSlotMeta {
  return {
    slotId,
    label: SLOT_LABELS[slotId] ?? slotId,
    updatedAt: new Date().toISOString(),
    fullName: state.character.fullName,
    familyName: state.familyName,
    generation: state.generation,
    age: state.character.age,
    eraName: `${state.dynasty.name} ปีที่ ${state.dynasty.reignYear}`,
    silver: state.silver,
    phase: state.phase,
    empty: false,
  };
}

export function loadAchievements(): string[] {
  const data = readJson<string[]>(ACHIEVEMENTS_KEY);
  return Array.isArray(data) ? Array.from(new Set(data.filter((x) => typeof x === 'string'))) : [];
}

export function saveAchievements(ids: string[]): void {
  const unique = Array.from(new Set(ids));
  writeJson(ACHIEVEMENTS_KEY, unique);
}

export function mergeAchievements(newIds: string[]): string[] {
  const existing = loadAchievements();
  const merged = Array.from(new Set([...existing, ...newIds]));
  saveAchievements(merged);
  return merged;
}

export function loadPermanentAncestors(): AncestorRecord[] {
  const data = readJson<AncestorRecord[]>(ANCESTORS_KEY);
  return Array.isArray(data) ? data : [];
}

export function savePermanentAncestors(records: AncestorRecord[]): void {
  // Keep latest 100 ancestors to prevent localStorage bloat
  writeJson(ANCESTORS_KEY, records.slice(-100));
}

export function appendPermanentAncestor(record: AncestorRecord): AncestorRecord[] {
  const current = loadPermanentAncestors();
  if (current.some((r) => r.id === record.id)) {
    return current;
  }
  const updated = [...current, record];
  savePermanentAncestors(updated);
  return updated;
}

export function removePermanentAncestor(recordId: string): AncestorRecord[] {
  return removePermanentAncestorsByIds([recordId]);
}

export function removePermanentAncestorsByIds(recordIds: string[]): AncestorRecord[] {
  if (recordIds.length === 0) return loadPermanentAncestors();
  const drop = new Set(recordIds);
  const current = loadPermanentAncestors();
  const updated = current.filter((r) => !drop.has(r.id));
  if (updated.length !== current.length) {
    savePermanentAncestors(updated);
  }
  return updated;
}

export function saveAutoState(state: GameState): boolean {
  const safe = stripUndoSnapshot({ ...state, logs: state.logs.slice(-220) });
  if (state.unlockedAchievements.length > 0) {
    mergeAchievements(state.unlockedAchievements);
  }
  return writeJson(AUTO_SAVE_KEY, safe);
}

export function loadAutoState(): GameState | null {
  const raw = readJson<GameState>(AUTO_SAVE_KEY);
  if (!raw || !raw.character || !raw.dynasty) return null;
  return migrateState(raw);
}

export function saveToSlot(slotId: string, state: GameState): boolean {
  const normalizedSlot = SAVE_SLOT_IDS.includes(slotId as (typeof SAVE_SLOT_IDS)[number])
    ? slotId
    : SAVE_SLOT_IDS[0];
  const safe = stripUndoSnapshot({
    ...state,
    slotId: normalizedSlot,
    logs: state.logs.slice(-220),
  });
  const ok = writeJson(`${SLOT_KEY_PREFIX}${normalizedSlot}`, safe);
  if (ok) {
    const allMeta = readJson<Record<string, SaveSlotMeta>>(SLOT_META_KEY) ?? {};
    allMeta[normalizedSlot] = buildMeta(normalizedSlot, safe);
    writeJson(SLOT_META_KEY, allMeta);
    mergeAchievements(safe.unlockedAchievements);
  }
  return ok;
}

export function loadFromSlot(slotId: string): GameState | null {
  const raw = readJson<GameState>(`${SLOT_KEY_PREFIX}${slotId}`);
  if (!raw || !raw.character || !raw.dynasty) return null;
  return migrateState(raw);
}

export function deleteSlot(slotId: string): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(`${SLOT_KEY_PREFIX}${slotId}`);
    const allMeta = readJson<Record<string, SaveSlotMeta>>(SLOT_META_KEY) ?? {};
    delete allMeta[slotId];
    writeJson(SLOT_META_KEY, allMeta);
  } catch {
    // ignore storage errors
  }
}

export function listSaveSlots(): SaveSlotMeta[] {
  const allMeta = readJson<Record<string, SaveSlotMeta>>(SLOT_META_KEY) ?? {};
  return SAVE_SLOT_IDS.map((slotId) => {
    const label = SLOT_LABELS[slotId] ?? slotId;
    const existing = allMeta[slotId];
    if (existing) return { ...existing, label };
    return {
      slotId,
      label,
      updatedAt: '',
      fullName: '',
      familyName: '',
      generation: 0,
      age: 0,
      eraName: '',
      silver: 0,
      phase: 'title',
      empty: true,
    };
  });
}

export function exportSaveJson(state: GameState): string {
  const safe = stripUndoSnapshot(state);
  const bundle: ExportedSaveBundle = {
    app: 'tianming-chronicle',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state: safe,
    achievements: Array.from(
      new Set([...loadAchievements(), ...safe.unlockedAchievements]),
    ),
    ancestors: loadPermanentAncestors(),
  };
  return JSON.stringify(bundle, null, 2);
}

export function importSaveJson(rawJson: string): {
  ok: boolean;
  state?: GameState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ExportedSaveBundle & GameState>;
    const candidateState =
      parsed.app === 'tianming-chronicle' && parsed.state
        ? parsed.state
        : (parsed as GameState);

    if (
      !candidateState ||
      typeof candidateState !== 'object' ||
      !candidateState.character ||
      !candidateState.dynasty ||
      !candidateState.stats
    ) {
      return { ok: false, error: 'ไฟล์บันทึกไม่ถูกต้องหรือข้อมูลเสียหาย' };
    }

    if (Array.isArray(parsed.achievements)) {
      mergeAchievements(parsed.achievements);
    }
    if (Array.isArray(parsed.ancestors) && parsed.ancestors.length > 0) {
      const existing = loadPermanentAncestors();
      const map = new Map<string, AncestorRecord>();
      for (const r of [...existing, ...parsed.ancestors]) {
        if (r && r.id) map.set(r.id, r);
      }
      savePermanentAncestors(Array.from(map.values()));
    }

    const migrated = migrateState(candidateState);
    return { ok: true, state: migrated };
  } catch {
    return { ok: false, error: 'ไม่สามารถอ่านรูปแบบ JSON ของไฟล์เซฟได้' };
  }
}

export function migrateState(raw: GameState): GameState {
  const permanentAch = loadAchievements();
  const mergedAch = Array.from(
    new Set([...(raw.unlockedAchievements ?? []), ...permanentAch]),
  );

  // Safely reconcile prison & legacy underworld.inPrisonYears (never negative)
  const rawLegacyPrison = Math.max(0, Math.round(raw.underworld?.inPrisonYears ?? 0));
  const rawPrison = raw.prison ?? null;
  let migratedPrison: GameState['prison'] = null;
  let syncedInPrisonYears = 0;

  if (rawPrison) {
    const rem = Math.max(0, Math.round(rawPrison.yearsRemaining ?? 0));
    const active = rem > 0 && rawPrison.inPrison !== false;
    syncedInPrisonYears = active ? rem : 0;
    migratedPrison = {
      ...rawPrison,
      inPrison: active,
      yearsRemaining: syncedInPrisonYears,
      totalSentence: Math.max(syncedInPrisonYears, Math.round(rawPrison.totalSentence ?? syncedInPrisonYears)),
      reason: rawPrison.reason ?? 'ต้องโทษราชอาญา',
      escapeAttempts: Math.max(0, Math.round(rawPrison.escapeAttempts ?? 0)),
      bribeCost: Math.max(0, Math.round(rawPrison.bribeCost ?? Math.max(3500, syncedInPrisonYears * 4000))),
      arrestedYear: rawPrison.arrestedYear ?? raw.dynasty.yearNumber,
    };
  } else if (rawLegacyPrison > 0) {
    syncedInPrisonYears = rawLegacyPrison;
    migratedPrison = {
      inPrison: true,
      yearsRemaining: rawLegacyPrison,
      totalSentence: rawLegacyPrison,
      reason: 'ต้องโทษราชอาญา',
      escapeAttempts: 0,
      bribeCost: Math.max(3500, rawLegacyPrison * 4000),
      arrestedYear: raw.dynasty.yearNumber,
    };
  }

  // Safely backfill newly added optional fields on activeMinigame
  let migratedMinigame = raw.activeMinigame ?? null;
  if (migratedMinigame && migratedMinigame.kind === 'haggle') {
    migratedMinigame = {
      ...migratedMinigame,
      escortHired: Boolean(migratedMinigame.escortHired),
      banditEvent: migratedMinigame.banditEvent ?? null,
    };
  } else if (migratedMinigame && migratedMinigame.kind === 'dice') {
    migratedMinigame = {
      ...migratedMinigame,
      lastRoundDealerCheated: Boolean(
        migratedMinigame.lastRoundDealerCheated ?? migratedMinigame.dealerCheated,
      ),
    };
  }

  const migrated: GameState = {
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    undoSnapshot: null,
    undoHistory: [],
    deathRewindsUsed: Math.max(0, Math.floor(raw.deathRewindsUsed ?? 0)),
    yearlyActionCounts: raw.yearlyActionCounts ?? {},
    unlockedAchievements: mergedAch,
    pendingAchievementToasts: [],
    prison: migratedPrison,
    activeMinigame: migratedMinigame,
    cargo: Array.isArray(raw.cargo) ? raw.cargo : [],
    marketRumors: Array.isArray(raw.marketRumors) ? raw.marketRumors : [],
    triggeredEventIds: Array.isArray(raw.triggeredEventIds)
      ? raw.triggeredEventIds
      : [],
    businesses: Array.isArray(raw.businesses) ? raw.businesses : [],
    properties: Array.isArray(raw.properties) ? raw.properties : [],
    npcs: Array.isArray(raw.npcs)
      ? raw.npcs.map((n, idx) => {
          if (!n) return n;
          let patched = n;
          if (typeof n.name === 'string' && n.name.includes('[object Object]')) {
            patched = {
              ...patched,
              name: n.name.replace(
                /\[object Object\]/g,
                ANCIENT_SURNAMES[(n.name.length + idx * 7) % ANCIENT_SURNAMES.length].th,
              ),
            };
          }
          if (typeof n.roleTitle === 'string' && n.roleTitle.includes('อนุภรรยา')) {
            patched = {
              ...patched,
              roleTitle: patched.roleTitle.replace(/อนุภรรยา/g, 'ภรรยารอง'),
            };
          }
          return patched;
        })
      : [],
    heirlooms: Array.isArray(raw.heirlooms) ? raw.heirlooms : [],
    ancestors: Array.isArray(raw.ancestors) ? raw.ancestors : [],
    logs: Array.isArray(raw.logs) ? raw.logs : [],
    character: {
      ...raw.character,
      conditions: Array.isArray(raw.character?.conditions)
        ? raw.character.conditions
        : [],
      traits: Array.isArray(raw.character?.traits) ? raw.character.traits : [],
      yearsInCurrentRegion: raw.character?.yearsInCurrentRegion ?? 0,
      hasDisguisedBefore: Boolean(raw.character?.hasDisguisedBefore),
      totalExamsPassed: raw.character?.totalExamsPassed ?? 0,
      totalDuelsWon: raw.character?.totalDuelsWon ?? 0,
      totalCaravansCompleted: raw.character?.totalCaravansCompleted ?? 0,
      timesCheaterCaught: raw.character?.timesCheaterCaught ?? 0,
      yearsExiled: Math.max(0, raw.character?.yearsExiled ?? 0),
      yearsImprisoned: Math.max(0, raw.character?.yearsImprisoned ?? 0),
      totalCharityGiven: raw.character?.totalCharityGiven ?? 0,
      totalBribesPaid: raw.character?.totalBribesPaid ?? 0,
    },
    court: {
      ...raw.court,
      disguisedAsMale: Boolean(raw.court?.disguisedAsMale),
      disguiseRisk: raw.court?.disguiseRisk ?? 0,
      innerPalaceRank: raw.court?.innerPalaceRank ?? 0,
      innerPalaceTitle: raw.court?.innerPalaceTitle ?? 'นอกวัง',
      annualCase: raw.court?.annualCase ?? null,
      annualCaseResolved: Boolean(raw.court?.annualCaseResolved),
      underInvestigation: Boolean(raw.court?.underInvestigation),
      investigationRisk: raw.court?.investigationRisk ?? 0,
      executionWarning: Boolean(raw.court?.executionWarning),
      exileYears: raw.court?.exileYears ?? 0,
      lastExamYear: raw.court?.lastExamYear ?? -99,
      memorialsSubmitted: raw.court?.memorialsSubmitted ?? 0,
      rivalsFramed: raw.court?.rivalsFramed ?? 0,
      factionStanding: raw.court?.factionStanding ?? {
        neutral: 0,
        reformist: 0,
        conservative: 0,
        eunuch: 0,
        prince: 0,
      },
    },
    jianghu: {
      ...raw.jianghu,
      sectMerit: raw.jianghu?.sectMerit ?? 0,
      betrayedSects: Array.isArray(raw.jianghu?.betrayedSects)
        ? raw.jianghu.betrayedSects
        : [],
      vendettas: Array.isArray(raw.jianghu?.vendettas)
        ? raw.jianghu.vendettas
        : [],
      techniques: Array.isArray(raw.jianghu?.techniques)
        ? raw.jianghu.techniques
        : [],
      duelWins: raw.jianghu?.duelWins ?? 0,
      duelLosses: raw.jianghu?.duelLosses ?? 0,
    },
    underworld: {
      ...raw.underworld,
      inPrisonYears: syncedInPrisonYears,
      rebellionStage: raw.underworld?.rebellionStage ?? 'dormant',
      totalHeists: raw.underworld?.totalHeists ?? 0,
      totalAssassinations: raw.underworld?.totalAssassinations ?? 0,
    },
    settings: {
      theme: raw.settings?.theme === 'ink' ? 'ink' : 'xuan',
      soundEnabled: raw.settings?.soundEnabled ?? true,
      musicEnabled: raw.settings?.musicEnabled ?? true,
      reducedMotion: raw.settings?.reducedMotion ?? false,
    },
  };
  return enforceAssetCaps(migrated).state;
}

export function loadSavedSettings(): GameState['settings'] | null {
  return readJson<GameState['settings']>(SETTINGS_KEY);
}

export function saveSettings(settings: GameState['settings']): void {
  writeJson(SETTINGS_KEY, settings);
}

export function triggerJsonDownload(filename: string, content: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

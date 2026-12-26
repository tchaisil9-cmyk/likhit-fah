import { afterEach, describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../engine';
import {
  CLOUD_SAVE_MAX_BYTES,
  buildCloudSaveBundle,
  computeNetWorth,
  detectCloudConflict,
  slotIdToNumber,
  slotNumberToId,
  uploadSaveToSlot,
  type CloudSaveRow,
} from '../utils/cloudService';
import * as supabaseClient from '../utils/supabaseClient';
import type { GameState, SaveSlotMeta } from '../types/game';

describe('Cloud Service helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it('converts and clamps slot ids cleanly (1..5)', () => {
    expect(slotIdToNumber('slot1')).toBe(1);
    expect(slotIdToNumber('slot5')).toBe(5);
    expect(slotIdToNumber('slot99')).toBe(5);
    expect(slotIdToNumber('bad')).toBe(1);
    expect(slotNumberToId(3)).toBe('slot3');
    expect(slotNumberToId(0)).toBe('slot1');
    expect(slotNumberToId(9)).toBe('slot5');
  });

  it('detects cloud save conflicts accurately', () => {
    const baseLocal: SaveSlotMeta = {
      slotId: 'slot1',
      label: 'ช่องเซฟที่ 1',
      updatedAt: '2026-12-24T12:00:00.000Z',
      fullName: 'หลี่เทียน',
      familyName: 'หลี่',
      generation: 1,
      age: 30,
      eraName: 'ต้าหมิง ปีที่ 5',
      silver: 10000,
      phase: 'playing',
      empty: false,
    };

    const sameCloud: CloudSaveRow = {
      id: 'id-1',
      user_id: 'user-1',
      slot: 1,
      schema_version: 2,
      summary: {
        fullName: 'หลี่เทียน',
        familyName: 'หลี่',
        generation: 1,
        age: 30,
        eraName: 'ต้าหมิง ปีที่ 5',
        silver: 10000,
        qiRealm: 1,
        officeTitle: 'ราษฎร',
        phase: 'playing',
        netWorth: 10000,
      },
      client_updated_at: '2026-12-24T12:00:01.000Z',
      updated_at: '2026-12-24T12:00:01.000Z',
    };

    expect(detectCloudConflict(baseLocal, sameCloud)).toBe('same');
    expect(
      detectCloudConflict(baseLocal, {
        ...sameCloud,
        client_updated_at: '2026-12-24T12:10:00.000Z',
        summary: { ...sameCloud.summary, age: 35 },
      }),
    ).toBe('cloud_newer');
    expect(
      detectCloudConflict(
        { ...baseLocal, updatedAt: '2026-12-24T12:20:00.000Z', age: 40 },
        sameCloud,
      ),
    ).toBe('local_newer');
    expect(
      detectCloudConflict(baseLocal, {
        ...sameCloud,
        summary: { ...sameCloud.summary, fullName: 'จางเฟย' },
      }),
    ).toBe('diverged');
    expect(detectCloudConflict({ ...baseLocal, empty: true }, sameCloud)).toBe('same');
  });

  it('computes net worth safely across liquid, bank, businesses, and properties', () => {
    const fakeState = {
      silver: 12000,
      bankSavings: 8000,
      businesses: [{ capital: 50000 }, { capital: 25000 }],
      properties: [{ value: 100000 }],
    } as unknown as GameState;
    expect(computeNetWorth(fakeState)).toBe(195000);
  });

  it('deduplicates ancestors, strips undoHistory, and caps legacy assets without mutating source state', () => {
    const state = createNewGame({ surname: 'หลี่', givenName: 'เทียน', gender: 'male' });
    state.undoHistory = [{ dummy: true } as unknown as NonNullable<GameState['undoHistory']>[number]];
    state.properties = Array.from({ length: 20 }, (_, i) => ({
      id: `p_${i}`,
      name: `จวน ${i}`,
      type: 'mansion' as const,
      value: 10000 + i,
      regionId: 'capital' as const,
      yearlyYield: 500,
    }));
    state.businesses = Array.from({ length: 15 }, (_, i) => ({
      id: `b_${i}`,
      name: `ร้าน ${i}`,
      type: 'inn' as const,
      level: 1,
      morale: 80,
      capital: 5000 + i,
      regionId: 'capital' as const,
      managerName: 'ผู้ดูแล',
      managerHonesty: 80,
      yearlyProfitBase: 600,
    }));
    const dupAnc: GameState['ancestors'][number] = {
      id: 'anc_1',
      familyName: 'หลี่',
      fullName: 'หลี่บรรพชน',
      generation: 1,
      gender: 'male',
      birthYear: 1,
      deathYear: 71,
      ageAtDeath: 70,
      causeOfDeath: 'ชราภาพ',
      originTitle: 'ชาวบ้าน',
      epitaphTitle: 'บัณฑิต',
      epitaphHanzi: '',
      highestAchievement: 'สอบผ่านระดับอำเภอ',
      score: 120,
      finalWealth: 1000,
      karmaLabel: 'กลาง',
      eraSummary: 'ยุคสงบสุข',
      highlights: [],
      appearance: state.appearance,
      qiRealm: 1,
      officeTitle: 'ราษฎร',
    };
    state.ancestors = [dupAnc, dupAnc];
    state.unlockedAchievements = ['ach_1', 'ach_1'];

    const { bundle, safeState, trimmedLogs } = buildCloudSaveBundle(state, 2);

    expect(bundle.ancestors).toEqual([]);
    expect(bundle.achievements).toEqual([]);
    expect(safeState.slotId).toBe('slot2');
    expect(safeState.undoHistory).toEqual([]);
    expect(safeState.undoSnapshot).toBeNull();
    expect(safeState.properties.length).toBeLessThanOrEqual(12);
    expect(safeState.businesses.length).toBeLessThanOrEqual(10);
    expect(safeState.ancestors.length).toBe(1);
    expect(safeState.unlockedAchievements).toEqual(['ach_1']);
    expect(trimmedLogs).toBe(false);
    // Original state must stay untouched
    expect(state.properties.length).toBe(20);
    expect(state.businesses.length).toBe(15);
    expect(state.undoHistory?.length).toBe(1);
  });

  it('auto-trims logs when approaching the soft size cap and rejects payloads over 1 MB', async () => {
    const state = createNewGame({ surname: 'จาง', givenName: 'หยาง', gender: 'male' });
    // Push 220 large logs (~990 KB UTF-8) to trigger gentle log trimming down to 100/40
    state.logs = Array.from({ length: 220 }, (_, i) => ({
      id: `big_${i}`,
      year: i,
      age: i,
      kind: 'event' as const,
      title: `เหตุการณ์ใหญ่ ${i}`,
      text: 'A'.repeat(4300),
      tone: 'neutral' as const,
    }));

    const res = buildCloudSaveBundle(state, 1);
    expect(res.trimmedLogs).toBe(true);
    expect(res.safeState.logs.length).toBeLessThanOrEqual(100);
    expect(res.bytes).toBeLessThan(CLOUD_SAVE_MAX_BYTES);

    // Oversized non-log data (> 1 MB) must abort before touching Supabase
    const upsertSpy = vi.fn();
    vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue({
      from: () => ({ upsert: upsertSpy }),
    } as unknown as ReturnType<typeof supabaseClient.getSupabase>);

    const hugeState = createNewGame({ surname: 'หวัง', givenName: 'ใหญ่', gender: 'male' });
    hugeState.character.fullName = 'X'.repeat(CLOUD_SAVE_MAX_BYTES + 1000);
    const up = await uploadSaveToSlot('u1', 'slot1', hugeState);
    expect(up.ok).toBe(false);
    expect(up.errorCode).toBe('payload_too_large');
    expect(up.error).toContain('เกินขีดจำกัดคลาวด์');
    expect(upsertSpy).not.toHaveBeenCalled();
  });

  it('classifies Postgres chk_game_saves_payload_size and 23514 errors cleanly', async () => {
    vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue({
      from: () => ({
        upsert: () => ({
          select: () => ({
            single: async () => ({
              data: null,
              error: {
                code: '23514',
                message: 'new row for relation "game_saves" violates check constraint "chk_game_saves_payload_size"',
              },
            }),
          }),
        }),
      }),
    } as unknown as ReturnType<typeof supabaseClient.getSupabase>);

    const state = createNewGame({ surname: 'เฉิน', givenName: 'อี้', gender: 'male' });
    const res = await uploadSaveToSlot('u1', 'slot1', state);
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('payload_too_large');
    expect(res.error).toContain('1 MB');
  });
});

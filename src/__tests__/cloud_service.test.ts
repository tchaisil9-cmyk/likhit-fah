import { describe, expect, it } from 'vitest';
import {
  computeNetWorth,
  detectCloudConflict,
  slotIdToNumber,
  slotNumberToId,
  type CloudSaveRow,
} from '../utils/cloudService';
import type { GameState, SaveSlotMeta } from '../types/game';

describe('Cloud Service helpers', () => {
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
      label: 'ม้วนเซฟที่ ๑',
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
});

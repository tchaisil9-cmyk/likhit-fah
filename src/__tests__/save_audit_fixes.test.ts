import { describe, expect, it } from 'vitest';
import {
  babyComfortParents,
  babyLearnSteps,
  buyProperty,
  calculateScore,
  childPlayVillage,
  createNewGame,
  doCommonerJob,
  enforceAssetCaps,
  establishPlayerDynasty,
  gatherSupplies,
  liquidateExcessAssetsAction,
  MAX_BUSINESSES,
  MAX_PROPERTIES,
  openBusiness,
  recruitFollowers,
  selectEpitaphTitle,
  sellBusiness,
  winPeopleSupport,
} from '../engine';
import { migrateState, stripUndoSnapshot } from '../utils/storage';
import { createSeededRng } from '../utils/rng';

describe('fixes learned from real player save audit', () => {
  it('strips both undoSnapshot and undoHistory when persisting saves', () => {
    const rng = createSeededRng(801);
    const s = createNewGame({ originId: 'merchant', rng });
    const withHistory = {
      ...s,
      undoSnapshot: { ...s, undoSnapshot: undefined as never, undoHistory: undefined as never },
      undoHistory: [
        { ...s, undoSnapshot: undefined as never, undoHistory: undefined as never },
        { ...s, undoSnapshot: undefined as never, undoHistory: undefined as never },
      ],
    };
    const stripped = stripUndoSnapshot(withHistory);
    expect(stripped.undoSnapshot).toBeNull();
    expect(stripped.undoHistory).toEqual([]);
  });

  it('blocks infant and child-only actions once character turns 12+', () => {
    const rng = createSeededRng(802);
    const teen = createNewGame({ originId: 'scholar', rng });
    teen.character.age = 12;

    expect(babyComfortParents(teen, rng).ok).toBe(false);
    expect(babyLearnSteps(teen, rng).ok).toBe(false);
    expect(childPlayVillage(teen, rng).ok).toBe(false);

    // Still allowed at age 11
    const child = { ...teen, character: { ...teen.character, age: 11 }, yearlyActionCounts: {} };
    expect(babyComfortParents(child, rng).ok).toBe(true);
    expect(babyLearnSteps(child, rng).ok).toBe(true);
    expect(childPlayVillage(child, rng).ok).toBe(true);
  });

  it('enforces property yearly quota, total property cap, and business cap', () => {
    const rng = createSeededRng(803);
    const s = createNewGame({ originId: 'merchant', rng });
    s.character.age = 25;
    s.silver = 50000000;

    // Property yearly quota = 2
    const p1 = buyProperty(s, 'farmland', rng);
    const p2 = buyProperty(p1.state, 'farmland', rng);
    expect(p1.ok).toBe(true);
    expect(p2.ok).toBe(true);
    expect(buyProperty(p2.state, 'farmland', rng).ok).toBe(false);

    // Property total cap = MAX_PROPERTIES
    const fullProps = {
      ...s,
      yearlyActionCounts: {},
      properties: Array.from({ length: MAX_PROPERTIES }, (_, i) => ({
        id: `p_${i}`,
        type: 'farmland' as const,
        name: `ที่ดิน ${i}`,
        regionId: 'capital' as const,
        value: 20000,
        yearlyYield: 2000,
      })),
    };
    expect(buyProperty(fullProps, 'farmland', rng).ok).toBe(false);

    // Business total cap = MAX_BUSINESSES
    const fullBiz = {
      ...s,
      yearlyActionCounts: {},
      businesses: Array.from({ length: MAX_BUSINESSES }, (_, i) => ({
        id: `b_${i}`,
        type: 'inn' as const,
        name: `ร้าน ${i}`,
        regionId: 'capital' as const,
        level: 1,
        capital: 28000,
        managerName: 'จาง',
        managerHonesty: 90,
        yearlyProfitBase: 4200,
        morale: 80,
      })),
    };
    expect(openBusiness(fullBiz, 'inn', rng).ok).toBe(false);
  });

  it('grants founder epitaph and +3000 dynasty score only to the actual founder', () => {
    const rng = createSeededRng(804);
    const s = createNewGame({ originId: 'official', rng });
    s.character.age = 40;
    const founded = establishPlayerDynasty(s, 'ราชวงศ์ทดสอบ', rng).state;
    expect(founded.storyFlags.dynasty_founder_life).toBe(true);
    expect(selectEpitaphTitle(founded).conditionKey).toBe('player_dynasty');

    // Descendant in same player dynasty without founder flag or crowned stage
    const descendant = {
      ...founded,
      storyFlags: {},
      underworld: { ...founded.underworld, rebellionStage: 'dormant' as const },
      court: { ...founded.court, officeRank: 2, track: 'civil' as const, innerPalaceRank: 0 },
      jianghu: { ...founded.jianghu, qiRealm: 3 as const },
    };
    expect(selectEpitaphTitle(descendant).conditionKey).not.toBe('player_dynasty');
    expect(calculateScore(founded)).toBeGreaterThan(calculateScore(descendant));
  });

  it('penalizes court officials plotting rebellion and restricts commoner jobs by rank/wealth', () => {
    const rng = createSeededRng(805);
    const official = createNewGame({ originId: 'official', rng });
    official.character.age = 30;
    official.silver = 100000;
    official.court.officeRank = -1;
    official.court.emperorFavor = 90;
    official.court.investigationRisk = 0;

    // Cannot work commoner odd job while holding office
    expect(doCommonerJob(official, 'peddler', rng).ok).toBe(false);

    // Rich commoner (>= 200,000 wen) cannot work daily odd jobs
    const richCommoner = {
      ...official,
      silver: 250000,
      court: { ...official.court, officeRank: 0 },
    };
    expect(doCommonerJob(richCommoner, 'peddler', rng).ok).toBe(false);

    // Plotting rebellion while Grand Chancellor lowers favor and raises investigation risk
    const r1 = recruitFollowers(official, rng);
    expect(r1.ok).toBe(true);
    expect(r1.state.court.emperorFavor).toBeLessThan(90);
    expect(r1.state.court.investigationRisk).toBeGreaterThan(0);

    const r2 = gatherSupplies(r1.state, rng);
    expect(r2.state.court.investigationRisk).toBeGreaterThan(r1.state.court.investigationRisk);

    const r3 = winPeopleSupport(r2.state, rng);
    expect(r3.state.court.emperorFavor).toBeLessThan(r2.state.court.emperorFavor);
  });

  it('force-liquidates excess businesses and properties at 85% via enforceAssetCaps and migrateState', () => {
    const rng = createSeededRng(806);
    const s = createNewGame({ originId: 'merchant', rng });
    s.silver = 0;
    s.businesses = Array.from({ length: 15 }, (_, i) => ({
      id: `b_${i}`,
      type: 'pawnshop' as const,
      name: `ร้าน ${i}`,
      regionId: 'capital' as const,
      level: i < 10 ? 5 : 1,
      capital: 100000,
      managerName: 'จาง',
      managerHonesty: 90,
      yearlyProfitBase: 16500,
      morale: 80,
    }));
    s.properties = Array.from({ length: 16 }, (_, i) => ({
      id: `p_${i}`,
      type: 'mansion' as const,
      name: `จวน ${i}`,
      regionId: 'capital' as const,
      value: 200000,
      yearlyYield: 8000,
    }));

    // Voluntary sellBusiness pays 85% of capital
    const soldOne = sellBusiness(s, 'b_14', rng);
    expect(soldOne.ok).toBe(true);
    expect(soldOne.state.businesses.length).toBe(14);
    expect(soldOne.state.silver).toBe(85000);

    // enforceAssetCaps keeps top 10 businesses & top 12 properties and pays 85%
    const enforced = enforceAssetCaps(soldOne.state, rng);
    expect(enforced.soldBusinesses).toBe(4);
    expect(enforced.soldProperties).toBe(4);
    expect(enforced.state.businesses.length).toBe(MAX_BUSINESSES);
    expect(enforced.state.properties.length).toBe(MAX_PROPERTIES);
    expect(enforced.state.businesses.every((b) => b.level === 5)).toBe(true);
    // 85,000 + 4 * 85,000 + 4 * 170,000 = 1,105,000
    expect(enforced.state.silver).toBe(1105000);

    // Manual action returns fail when already within cap
    expect(liquidateExcessAssetsAction(enforced.state, rng).ok).toBe(false);

    // migrateState automatically runs enforceAssetCaps and clears undoHistory
    const migrated = migrateState(s);
    expect(migrated.businesses.length).toBe(MAX_BUSINESSES);
    expect(migrated.properties.length).toBe(MAX_PROPERTIES);
    expect(migrated.undoHistory).toEqual([]);
  });
});

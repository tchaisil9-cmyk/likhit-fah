import { describe, expect, it } from 'vitest';
import { ALL_EVENTS } from '../data/events';
import { ILLNESSES } from '../data/health';
import { REGION_IDS } from '../data/regions';
import {
  advanceYear,
  applyEventChoice,
  createNewGame,
  disguiseAsMale,
  enterInnerPalace,
  establishPlayerDynasty,
  gatherSupplies,
  joinUnderworld,
  launchRebellionStage,
  makeCleanUndoSnapshot,
  recruitFollowers,
  removeDisguise,
  resolveAnnualCourtCase,
  startImperialExam,
  submitMemorial,
  treatCondition,
  travelRegion,
  undoLastYear,
  winPeopleSupport,
  addConditionIfAbsent,
  getTravelCost,
  getMaxApForState,
  computeDangerWarnings,
} from '../engine';
import { createSeededRng } from '../utils/rng';
import type { Gender, OriginId } from '../types/game';

describe('core simulation engine', () => {
  it('simulates multi-decade lives to death across all origins, genders, and regions with NO soft-locks', () => {
    const origins: OriginId[] = [
      'peasant',
      'merchant',
      'scholar',
      'official',
      'orphan',
      'martial_clan',
    ];

    for (let i = 0; i < origins.length; i++) {
      const originId = origins[i];
      const gender: Gender = i % 2 === 0 ? 'male' : 'female';
      const regionId = REGION_IDS[i % REGION_IDS.length];
      const rng = createSeededRng(1000 + i * 77);
      let state = createNewGame({ originId, gender, regionId, rng });

      let steps = 0;
      while (state.character.alive && state.phase !== 'death' && steps < 160) {
        steps++;
        state = advanceYear(state, { eventPool: ALL_EVENTS, rng });

        // AP bounds check
        expect(state.ap).toBeGreaterThanOrEqual(0);
        expect(state.ap).toBeLessThanOrEqual(state.maxAp);
        expect(state.maxAp).toBe(getMaxApForState(state));

        // Undo snapshot must NEVER nest undoSnapshot
        if (state.undoSnapshot) {
          expect('undoSnapshot' in state.undoSnapshot).toBe(false);
        }

        // Handle active event safely (guarantee non-disabled choice exists)
        if (state.phase === 'event' && state.activeEvent) {
          const selectable = state.activeEvent.choices.filter((c) => !c.disabled);
          expect(selectable.length).toBeGreaterThanOrEqual(1);
          const chosen = selectable[0];
          const res = applyEventChoice(state, chosen.id, rng);
          state = res.state;
          expect(res.resultText).not.toMatch(/\{[a-zA-Z0-9_]+\}|undefined|NaN/);
          // If an event triggered a minigame, exit back to playing for this soak loop
          if (state.phase === 'minigame') {
            state = { ...state, activeMinigame: null, phase: 'playing' };
          }
        }

        // Early childhood protection: must NEVER die at age 0-11
        if (state.character.age <= 11) {
          expect(state.character.alive).toBe(true);
          expect(state.phase).not.toBe('death');
        }
      }

      expect(state.character.alive).toBe(false);
      expect(state.phase).toBe('death');
      expect(state.deathSummary).not.toBeNull();
      expect(state.character.age).toBeGreaterThanOrEqual(12);
      expect(state.character.age).toBeLessThanOrEqual(160);
    }
  });

  it('protects children age 0-11 from lethal conditions and low-health death', () => {
    const rng = createSeededRng(555);
    let state = createNewGame({ originId: 'orphan', gender: 'female', rng });
    state.stats.health = 5;
    state.character.conditions = addConditionIfAbsent(
      state.character.conditions,
      'plague',
      'โรคระบาดวัยเยาว์',
    );

    for (let age = 1; age <= 11; age++) {
      state = advanceYear(state, { skipEvent: true, rng });
      expect(state.character.age).toBe(age);
      expect(state.character.alive).toBe(true);
      expect(state.stats.health).toBeGreaterThanOrEqual(18);
      expect(state.phase).not.toBe('death');
    }
  });

  it('persists illness/poison across years, reduces health, and cures properly', () => {
    const rng = createSeededRng(202);
    let state = createNewGame({ originId: 'official', gender: 'male', rng });
    state.character.age = 25;
    state.silver = 100000;
    state.stats.health = 85;
    state.character.conditions = addConditionIfAbsent(
      state.character.conditions,
      'gu_poison',
      'พิษจากศัตรู',
    );

    const warningsBefore = computeDangerWarnings(state);
    expect(warningsBefore.some((w) => w.id === 'warn_cond_gu_poison')).toBe(true);

    const healthBefore = state.stats.health;
    state = advanceYear(state, { skipEvent: true, rng });
    expect(state.character.conditions).toHaveLength(1);
    expect(state.character.conditions[0].yearsActive).toBe(1);
    expect(state.stats.health).toBeLessThan(healthBefore);

    // Cure requires appropriate method (e.g. qi_detox fails when qiRealm too low)
    const qiDef = ILLNESSES.gu_poison;
    if (qiDef.cureMethods.includes('qi_detox')) {
      const failQi = treatCondition(state, 'gu_poison', 'qi_detox', rng);
      expect(failQi.ok).toBe(false);
    }

    const cureMethod = qiDef.cureMethods.includes('physician') ? 'physician' : qiDef.cureMethods[0];
    const cured = treatCondition(state, 'gu_poison', cureMethod, rng);
    expect(cured.ok).toBe(true);
    expect(cured.state.character.conditions).toHaveLength(0);
    expect(cured.state.silver).toBeLessThan(state.silver);
  });

  it('handles regional travel costing 1 AP and silver accurately', () => {
    const rng = createSeededRng(303);
    let state = createNewGame({ originId: 'merchant', regionId: 'capital', rng });
    state.character.age = 22;
    state.ap = 5;
    state.maxAp = 5;
    state.silver = 50000;

    // Traveling to same region fails
    expect(travelRegion(state, 'capital', rng).ok).toBe(false);

    const cost = getTravelCost(state, 'jiangnan');
    const silverBefore = state.silver;
    const res = travelRegion(state, 'jiangnan', () => 0.99); // avoid random hazard
    expect(res.ok).toBe(true);
    expect(res.state.character.regionId).toBe('jiangnan');
    expect(res.state.yearlyActionCounts?.travel_region).toBe(1);
    expect(res.state.silver).toBe(silverBefore - cost);
    expect(res.state.character.yearsInCurrentRegion).toBe(0);

    // Per-activity yearly limit prevents traveling a second time in the same year
    expect(travelRegion(res.state, 'capital', rng).ok).toBe(false);
  });

  it('saves non-nested undoSnapshot and restores previous year state exactly', () => {
    const rng = createSeededRng(404);
    const start = createNewGame({ originId: 'scholar', surname: 'ซู', givenName: 'หมิง', rng });
    start.character.age = 20;
    start.silver = 30000;
    start.ap = 5;
    start.maxAp = 5;

    const year1 = advanceYear(start, { skipEvent: true, rng });
    expect(year1.character.age).toBe(21);
    expect(year1.undoSnapshot).not.toBeNull();
    expect('undoSnapshot' in year1.undoSnapshot!).toBe(false);

    const year2 = advanceYear(year1, { skipEvent: true, rng });
    expect(year2.character.age).toBe(22);
    expect(year2.undoSnapshot).not.toBeNull();
    expect('undoSnapshot' in year2.undoSnapshot!).toBe(false);
    // Double-check nested property is stripped even when passed manually
    const manual = makeCleanUndoSnapshot(year2);
    expect('undoSnapshot' in manual).toBe(false);

    const restored = undoLastYear(year2);
    expect(restored.character.age).toBe(21);
    expect(restored.dynasty.yearNumber).toBe(year1.dynasty.yearNumber);
    expect(restored.silver).toBe(year1.silver);
    // Multi-year undoHistory retains earlier snapshot for 1 more rewind, then clears
    expect(restored.undoHistory).toHaveLength(1);
    const restoredStart = undoLastYear(restored);
    expect(restoredStart.character.age).toBe(20);
    expect(restoredStart.undoSnapshot).toBeNull();
    expect(restoredStart.undoHistory).toHaveLength(0);
  });

  it('supports female disguise for exams/office and inner palace progression', () => {
    const rng = createSeededRng(606);
    let state = createNewGame({ originId: 'official', gender: 'female', rng });
    state.character.age = 18;
    state.stats.charisma = 90;
    state.ap = 5;
    state.maxAp = 5;

    // Cannot enter exam undisguised
    expect(startImperialExam(state, 'county', rng).ok).toBe(false);

    // Disguise enables exam and raises disguiseRisk on advanceYear when holding office
    const dRes = disguiseAsMale(state);
    expect(dRes.ok).toBe(true);
    expect(dRes.state.court.disguisedAsMale).toBe(true);
    expect(dRes.state.character.hasDisguisedBefore).toBe(true);
    expect(startImperialExam(dRes.state, 'county', rng).ok).toBe(true);

    // Cannot enter inner palace while disguised
    expect(enterInnerPalace(dRes.state, rng).ok).toBe(false);

    // Disguised official accrues disguiseRisk yearly
    let disguisedOfficial: ReturnType<typeof createNewGame> = {
      ...dRes.state,
      court: { ...dRes.state.court, officeRank: 8, track: 'civil', disguiseRisk: 20 },
    };
    disguisedOfficial = advanceYear(disguisedOfficial, { skipEvent: true, rng });
    expect(disguisedOfficial.court.disguiseRisk).toBeGreaterThan(20);

    // Remove disguise -> enter inner palace -> progress ranks
    const unDisguised = removeDisguise(dRes.state).state;
    expect(unDisguised.court.disguisedAsMale).toBe(false);
    expect(unDisguised.court.disguiseRisk).toBe(0);

    const p1 = enterInnerPalace(unDisguised, rng);
    expect(p1.ok).toBe(true);
    expect(p1.state.court.innerPalaceRank).toBe(1);

    // Same year blocked by per-activity inner_palace limit (1/year)
    expect(enterInnerPalace(p1.state, rng).ok).toBe(false);

    // Advance a year to reset yearly quota, then progress to rank 2
    const nextPalace = advanceYear(p1.state, { skipEvent: true, rng });
    const palace = { ...nextPalace, court: { ...nextPalace.court, emperorFavor: 95 } };
    const p2 = enterInnerPalace(palace, rng);
    expect(p2.ok).toBe(true);
    expect(p2.state.court.innerPalaceRank).toBe(2);
  });

  it('runs court annual cases and memorials for officials', () => {
    const rng = createSeededRng(707);
    let state = createNewGame({ originId: 'official', gender: 'male', rng });
    state.character.age = 26;
    state.court.officeRank = 8;
    state.court.track = 'civil';
    state.ap = 5;
    state.maxAp = 5;

    state = advanceYear(state, { skipEvent: true, rng });
    expect(state.court.annualCase).not.toBeNull();
    expect(state.court.annualCaseResolved).toBe(false);

    const firstOpt = state.court.annualCase!.options[0];
    const resolved = resolveAnnualCourtCase(state, firstOpt.id, rng);
    expect(resolved.ok).toBe(true);
    expect(resolved.state.court.annualCaseResolved).toBe(true);

    // Second resolution in same year is blocked
    expect(resolveAnnualCourtCase(resolved.state, firstOpt.id, rng).ok).toBe(false);

    const mem = submitMemorial({ ...resolved.state, ap: 5 }, rng);
    expect(mem.ok).toBe(true);
    expect(mem.state.court.memorialsSubmitted).toBe(1);
  });

  it('progresses underworld rebellion stages to player dynasty and imperial throne', () => {
    const rng = createSeededRng(808);
    let state = createNewGame({ originId: 'peasant', gender: 'male', surname: 'หลิว', givenName: 'ปัง', rng });
    state.character.age = 28;
    state.silver = 500000;
    state.stats.charisma = 85;
    state.ap = 5;
    state.maxAp = 5;

    state = joinUnderworld(state, 'bandit', rng).state;
    expect(state.underworld.role).toBe('bandit');

    // Cannot rebel before thresholds
    expect(launchRebellionStage(state, rng).ok).toBe(false);

    // Build army, supplies, and people's support (advancing 1 year per quota cycle)
    for (let i = 0; i < 3; i++) {
      state = advanceYear(state, { skipEvent: true, rng });
      state = recruitFollowers(state, rng).state;
      state = gatherSupplies(state, rng).state;
      state = winPeopleSupport(state, rng).state;
    }
    expect(state.underworld.followers).toBeGreaterThanOrEqual(150);
    expect(state.underworld.supplies).toBeGreaterThanOrEqual(100);
    expect(state.underworld.peopleSupport).toBeGreaterThanOrEqual(35);

    const stagesSeen = new Set<string>();
    for (let i = 0; i < 6 && !state.dynasty.isPlayerDynasty; i++) {
      state = advanceYear(state, { skipEvent: true, rng });
      const res = launchRebellionStage(state, rng);
      expect(res.ok).toBe(true);
      state = res.state;
      stagesSeen.add(state.underworld.rebellionStage);
    }

    expect(state.dynasty.isPlayerDynasty).toBe(true);
    expect(state.underworld.rebellionStage).toBe('crowned');
    expect(state.court.officeRank).toBe(-1);
    expect(state.dynasty.fallenDynasties.length).toBeGreaterThanOrEqual(1);
    expect(stagesSeen.has('crowned')).toBe(true);

    // Manual establishPlayerDynasty helper also works cleanly
    const fresh = createNewGame({ originId: 'official', surname: 'ถัง', rng });
    const crowned = establishPlayerDynasty(fresh, 'ราชวงศ์ต้าถัง', rng).state;
    expect(crowned.dynasty.name).toBe('ราชวงศ์ต้าถัง');
    expect(crowned.dynasty.isPlayerDynasty).toBe(true);
  });
});

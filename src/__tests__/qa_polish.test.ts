import { describe, expect, it } from 'vitest';
import {
  advanceYear,
  buyProperty,
  COMMONER_JOBS,
  createNewGame,
  doCommonerJob,
  establishPlayerDynasty,
  finishDiceMinigame,
  finishExamMinigame,
  finishHaggleMinigame,
  getEffectiveStats,
  getRegionGoodsTrend,
  giftHeirloomToNpc,
  HEIRLOOM_SELL_RATIO,
  imprisonCharacter,
  isImprisoned,
  pawnHeirloom,
  payGrudge,
  playFanTanRound,
  playPaiGowRound,
  redeemHeirloom,
  rollDiceRound,
  sellHeirloom,
  sellProperty,
  servePrisonYear,
  setDiceBet,
  startCaravanHaggle,
  startDiceMinigame,
  startExamMinigame,
  startFanTanMinigame,
  startPaiGowMinigame,
  toggleDiceQiCheat,
  toggleDisplayHeirloom,
} from '../engine';
import { applyEventChoice } from '../engine/eventEngine';
import { EXAM_QUESTIONS } from '../data/court';
import { PROPERTY_DEFS } from '../data/commerce';
import { UNDERWORLD_EVENTS } from '../data/events/underworld';
import { migrateState, SCHEMA_VERSION } from '../utils/storage';
import { createSeededRng } from '../utils/rng';
import type { GameState, HaggleMinigameState, ResolvedEvent } from '../types/game';

function makeAdultState(overrides?: Partial<GameState>): GameState {
  const base = createNewGame({ originId: 'scholar', gender: 'male', rng: createSeededRng(101) });
  return {
    ...base,
    silver: 50000,
    character: { ...base.character, age: 22, lifeStage: 'prime' },
    ...overrides,
  };
}

describe('QA Polish Regression Suite', () => {
  it('1. clamps negative imprisonYears to 0, keeps prison/legacy synced, and never decrements yearsImprisoned', () => {
    const base = makeAdultState();
    expect(isImprisoned(base)).toBe(false);

    const jailed = imprisonCharacter(base, 2, 'ต้องโทษทดสอบ', createSeededRng(1));
    expect(isImprisoned(jailed)).toBe(true);
    expect(jailed.prison?.inPrison).toBe(true);
    expect(jailed.prison?.yearsRemaining).toBe(2);
    expect(jailed.underworld.inPrisonYears).toBe(2);
    expect(jailed.character.yearsImprisoned).toBe(2);

    // Use real uw_prison_escape_tunnel event with imprisonYears: -5
    const tunnelDef = UNDERWORLD_EVENTS.find((e) => e.id === 'uw_prison_escape_tunnel')!;
    const crawlChoice = tunnelDef.choices[0];
    const resolved: ResolvedEvent = {
      definition: tunnelDef,
      title: tunnelDef.title,
      narrative: tunnelDef.narrative,
      choices: [
        {
          id: crawlChoice.id,
          label: crawlChoice.label,
          disabled: false,
          rawChoice: crawlChoice,
        },
      ],
      year: jailed.dynasty.yearNumber,
      age: jailed.character.age,
    };

    const escaped = applyEventChoice(
      { ...jailed, activeEvent: resolved, phase: 'event' },
      crawlChoice.id,
      () => 0.01,
    );
    expect(escaped.state.underworld.inPrisonYears).toBe(0);
    expect(escaped.state.prison?.inPrison).toBe(false);
    expect(escaped.state.prison?.yearsRemaining).toBe(0);
    expect(isImprisoned(escaped.state)).toBe(false);
    expect(escaped.state.character.yearsImprisoned).toBe(2);

    // Legacy-only state also detected by unified isImprisoned()
    const legacyOnly = makeAdultState({
      prison: null,
      underworld: { ...base.underworld, inPrisonYears: 3 },
    });
    expect(isImprisoned(legacyOnly)).toBe(true);
  });

  it('2. prevents gambling free-roll upside via bankroll tracking & catches Qi cheat from round 1', () => {
    // Player enters with 1000 silver and bets 1000 -> loses round 1 -> busts out immediately
    let dice = startDiceMinigame({
      betAmount: 1000,
      canDetectCheat: false,
      availableBankroll: 1000,
      maxRounds: 5,
    });
    expect(dice.availableBankroll).toBe(1000);
    // Attempting to raise bet above remaining bankroll gets capped
    dice = setDiceBet(dice, 'big', 5000);
    expect(dice.betAmount).toBe(1000);

    // Force a losing roll (rng sequence gives low sum for 'big')
    const loseRng = () => 0.0;
    dice = rollDiceRound(dice, loseRng);
    expect(dice.availableBankroll).toBe(0);
    expect(dice.netProfit).toBe(-1000);
    expect(dice.finished).toBe(true);

    // Trying to roll again while busted does nothing (no free-roll printing!)
    const afterBust = rollDiceRound(dice, () => 0.99);
    expect(afterBust.roundsPlayed).toBe(dice.roundsPlayed);
    expect(afterBust.netProfit).toBe(-1000);

    const exited = finishDiceMinigame(makeAdultState({ silver: 1000 }), afterBust, createSeededRng(3));
    expect(exited.state.silver).toBe(0);

    // Fan-Tan & Pai Gow bankroll capping
    let ft = startFanTanMinigame({ betAmount: 2000, availableBankroll: 1000 });
    expect(ft.betAmount).toBe(1000);
    ft = playFanTanRound(ft, () => 0.0);
    expect(ft.availableBankroll).toBeGreaterThanOrEqual(0);
    expect(ft.netProfit).toBe((ft.availableBankroll ?? 0) - 1000);

    let pg = startPaiGowMinigame({ betAmount: 2500, availableBankroll: 1000 });
    expect(pg.betAmount).toBe(1000);
    pg = playPaiGowRound(pg, createSeededRng(9));
    expect(pg.availableBankroll).toBeGreaterThanOrEqual(0);
    expect(pg.netProfit).toBe((pg.availableBankroll ?? 0) - 1000);

    // Qi cheat can be caught on round 1 even before suspicion reaches 35
    let cheatDice = startDiceMinigame({
      betAmount: 1000,
      canDetectCheat: false,
      availableBankroll: 10000,
    });
    cheatDice = toggleDiceQiCheat(cheatDice);
    // Low RNG catches player on round 1
    cheatDice = rollDiceRound(cheatDice, () => 0.01, 10, 0);
    expect(cheatDice.qiCheatUsedCount).toBe(1);
    expect(cheatDice.caughtCheating).toBe(true);
    expect(cheatDice.finished).toBe(true);
  });

  it('3. eliminates heirloom display/pawn/sell/gift exploit loop, applies HEIRLOOM_SELL_RATIO = 0.85, and excludes pawned items from getEffectiveStats', () => {
    expect(HEIRLOOM_SELL_RATIO).toBe(0.85);
    let s = makeAdultState({ silver: 20000 });
    s = { ...s, clanPrestige: 30, stats: { ...s.stats, charisma: 40 } };
    const h = s.heirlooms[0];
    const startPrestige = s.clanPrestige;
    const startCharisma = s.stats.charisma;

    // Loop display -> pawn -> redeem 5 times; stats must never inflate!
    let cur = s;
    for (let i = 0; i < 5; i++) {
      const disp = toggleDisplayHeirloom(cur, h.id, createSeededRng(10 + i));
      expect(disp.ok).toBe(true);
      expect(disp.state.clanPrestige).toBe(startPrestige + 2);
      expect(disp.state.stats.charisma).toBe(startCharisma + 2);

      const pawn = pawnHeirloom(disp.state, h.id, createSeededRng(20 + i));
      expect(pawn.ok).toBe(true);
      expect(pawn.state.clanPrestige).toBe(startPrestige);
      expect(pawn.state.stats.charisma).toBe(startCharisma);

      const effPawned = getEffectiveStats(pawn.state);
      const effBaseNoBonus = getEffectiveStats({ ...pawn.state, heirlooms: pawn.state.heirlooms.slice(1) });
      expect(effPawned).toEqual(effBaseNoBonus);

      const red = redeemHeirloom(pawn.state, h.id, createSeededRng(30 + i));
      expect(red.ok).toBe(true);
      cur = red.state;
    }

    // Selling displayed heirloom rolls back bonus and pays 85%
    const dispBeforeSell = toggleDisplayHeirloom(cur, h.id, createSeededRng(40)).state;
    const sold = sellHeirloom(dispBeforeSell, h.id, createSeededRng(41));
    expect(sold.ok).toBe(true);
    expect(sold.state.clanPrestige).toBe(startPrestige);
    expect(sold.state.stats.charisma).toBe(startCharisma);
    expect(sold.state.silver - dispBeforeSell.silver).toBe(Math.round(h.value * HEIRLOOM_SELL_RATIO));

    // Gifting displayed heirloom rolls back bonus
    const dispBeforeGift = toggleDisplayHeirloom(s, h.id, createSeededRng(42)).state;
    const npc = dispBeforeGift.npcs.find((n) => n.alive)!;
    const gifted = giftHeirloomToNpc(dispBeforeGift, h.id, npc.id, createSeededRng(43));
    expect(gifted.ok).toBe(true);
    expect(gifted.state.clanPrestige).toBe(startPrestige);
    expect(gifted.state.stats.charisma).toBe(startCharisma);
  });

  it('4. resolves caravan escortHired bandit defense vs unescorted hazard and normalizes goods trend by eraMod', () => {
    const s = makeAdultState({ silver: 50000 });
    const startedEscort = startCaravanHaggle(
      s,
      'northern_frontier',
      'silk',
      'buy',
      5,
      createSeededRng(1),
      { escort: true },
    );
    expect(startedEscort.ok).toBe(true);
    const escortHaggle = startedEscort.state.activeMinigame as HaggleMinigameState;
    expect(escortHaggle.escortHired).toBe(true);

    // Force bandit encounter (rng() === 0.01) WITH escort -> 0 loss, all 5 units arrive safely
    const escortDone = finishHaggleMinigame(
      startedEscort.state,
      { ...escortHaggle, finished: true, dealClosed: true, finalUnitPrice: 2000 },
      () => 0.01,
    );
    expect(escortDone.ok).toBe(true);
    expect(escortDone.state.cargo.find((c) => c.goodsId === 'silk')?.quantity).toBe(5);
    expect(escortDone.message).toContain('ผู้คุ้มกัน');

    // Force bandit encounter WITHOUT escort -> loses cargo units
    const startedNoEscort = startCaravanHaggle(
      s,
      'northern_frontier',
      'silk',
      'buy',
      5,
      createSeededRng(2),
      { escort: false },
    );
    const noEscortHaggle = startedNoEscort.state.activeMinigame as HaggleMinigameState;
    expect(noEscortHaggle.escortHired).toBe(false);
    const robbed = finishHaggleMinigame(
      startedNoEscort.state,
      { ...noEscortHaggle, finished: true, dealClosed: true, finalUnitPrice: 2000 },
      () => 0.01,
    );
    expect(robbed.ok).toBe(true);
    expect(robbed.state.cargo.find((c) => c.goodsId === 'silk')!.quantity).toBeLessThan(5);
    expect(robbed.tone).toBe('bad');

    // Trend normalization under high grainPriceMod (famine era) keeps cheap specialty 'cheap'
    const famineState = {
      ...s,
      dynasty: { ...s.dynasty, grainPriceMod: 2.2 },
      marketRumors: [],
    };
    expect(getRegionGoodsTrend(famineState, 'jiangnan', 'silk')).toBe('cheap');
  });

  it('5. supports commoner odd-jobs at age 14 with 0 silver entry, yearly quota, and prison block', () => {
    expect(COMMONER_JOBS.length).toBeGreaterThanOrEqual(3);
    const teen = makeAdultState({
      silver: 0,
      character: { ...makeAdultState().character, age: 14, lifeStage: 'youth' },
    });

    const job1 = doCommonerJob(teen, 'laborer', createSeededRng(1));
    expect(job1.ok).toBe(true);
    expect(job1.state.silver).toBeGreaterThan(0);

    const job2 = doCommonerJob(job1.state, 'scribe', createSeededRng(2));
    expect(job2.ok).toBe(true);
    expect(job2.state.stats.intellect).toBeGreaterThan(job1.state.stats.intellect);

    // Yearly quota of 2 enforced
    const job3 = doCommonerJob(job2.state, 'peddler', createSeededRng(3));
    expect(job3.ok).toBe(false);

    // Blocked under age 14
    const child = { ...teen, character: { ...teen.character, age: 13 } };
    expect(doCommonerJob(child, 'laborer', createSeededRng(4)).ok).toBe(false);

    // Blocked in prison
    const jailedTeen = imprisonCharacter(teen, 1, 'ทดสอบ', createSeededRng(5));
    expect(doCommonerJob(jailedTeen, 'laborer', createSeededRng(6)).ok).toBe(false);
  });

  it('6. handles sellProperty prestige deduction, finishExamMinigame no-downgrade, and establishPlayerDynasty track', () => {
    // sellProperty deducts prestigeBonus
    const s = makeAdultState({ silver: PROPERTY_DEFS.mansion.baseValue + 10000, clanPrestige: 40 });
    const bought = buyProperty(s, 'mansion', createSeededRng(1));
    expect(bought.ok).toBe(true);
    const mansionBonus = PROPERTY_DEFS.mansion.prestigeBonus;
    expect(bought.state.clanPrestige).toBe(40 + mansionBonus);
    const soldProp = sellProperty(bought.state, bought.state.properties[0].id, createSeededRng(2));
    expect(soldProp.ok).toBe(true);
    expect(soldProp.state.clanPrestige).toBe(40);

    // finishExamMinigame never downgrades zhuangyuan to juren or rank 3 to rank 7
    const zhuangyuan = makeAdultState({
      court: {
        ...s.court,
        examRank: 'zhuangyuan',
        officeRank: 3,
        officeTitle: 'เสนาบดี',
        track: 'civil',
      },
    });
    const provExam = startExamMinigame({
      tier: 'provincial',
      questionPool: EXAM_QUESTIONS,
      intellect: 90,
      rng: createSeededRng(1),
    });
    const provRes = finishExamMinigame(zhuangyuan, { ...provExam, finished: true, passed: true, correctCount: 4 });
    expect(provRes.state.court.examRank).toBe('zhuangyuan');
    expect(provRes.state.court.officeRank).toBe(3);

    // tongsheng advances cleanly to xiucai on county pass
    const tongsheng = makeAdultState({ court: { ...s.court, examRank: 'tongsheng' } });
    const countyExam = startExamMinigame({
      tier: 'county',
      questionPool: EXAM_QUESTIONS,
      intellect: 80,
      rng: createSeededRng(2),
    });
    const countyRes = finishExamMinigame(tongsheng, { ...countyExam, finished: true, passed: true, correctCount: 4 });
    expect(countyRes.state.court.examRank).toBe('xiucai');

    // establishPlayerDynasty ensures court.track = 'civil' when unset
    const rebel = makeAdultState({ court: { ...s.court, track: 'none' } });
    const crowned = establishPlayerDynasty(rebel, 'ราชวงศ์ใหม่ทดสอบ', createSeededRng(3));
    expect(crowned.ok).toBe(true);
    expect(crowned.state.court.track).toBe('civil');
    expect(crowned.state.dynasty.isPlayerDynasty).toBe(true);
  });

  it('7. suspends official salary and stops generating annualCase while imprisoned, and smooths living-cost cliff', () => {
    const official = makeAdultState({
      silver: 10000,
      court: {
        ...makeAdultState().court,
        officeRank: 6,
        track: 'civil',
        officeTitle: 'ขุนนางขั้น 6',
        annualCase: null,
        annualCaseResolved: false,
      },
    });
    const jailed = imprisonCharacter(official, 2, 'ต้องโทษทดสอบ', createSeededRng(1));
    const served = servePrisonYear(jailed, createSeededRng(2));
    expect(served.ok).toBe(true);
    expect(served.state.court.annualCase).toBeNull();
    // Official salary was suspended so silver should NOT jump upward from salary
    expect(served.state.silver).toBeLessThanOrEqual(jailed.silver);

    // Living cost smoothness around silver === 800
    const s800 = makeAdultState({ silver: 800 });
    const s801 = makeAdultState({ silver: 801 });
    const next800 = advanceYear(s800, { skipEvent: true, rng: createSeededRng(99) });
    const next801 = advanceYear(s801, { skipEvent: true, rng: createSeededRng(99) });
    expect(Math.abs(next801.silver - next800.silver)).toBeLessThanOrEqual(5);

    // payGrudge settles specific key (and supports fallback when omitted)
    const vendettaState = makeAdultState({
      silver: 50000,
      jianghu: { ...s800.jianghu, vendettas: ['clan_a', 'clan_b'] },
    });
    const paidSpecific = payGrudge(vendettaState, 'clan_b', createSeededRng(1));
    expect(paidSpecific.ok).toBe(true);
    expect(paidSpecific.state.jianghu.vendettas).toEqual(['clan_a']);
    const paidFallback = payGrudge({ ...paidSpecific.state, yearlyActionCounts: {} }, undefined, createSeededRng(2));
    expect(paidFallback.ok).toBe(true);
    expect(paidFallback.state.jianghu.vendettas).toEqual([]);
  });

  it('8. safely migrates stale saves missing new optional fields and reconciles prison state', () => {
    const base = makeAdultState();
    const stale = {
      ...base,
      schemaVersion: 1,
      prison: undefined,
      underworld: { ...base.underworld, inPrisonYears: 2 },
      character: { ...base.character, yearsImprisoned: -3 },
      activeMinigame: {
        kind: 'haggle' as const,
        title: 'old haggle',
        goodsId: 'silk' as const,
        goodsName: 'ผ้าไหม',
        regionId: 'jiangnan' as const,
        regionName: 'เจียงหนาน',
        mode: 'buy' as const,
        quantity: 2,
        marketPrice: 2000,
        currentOffer: 1800,
        merchantPrice: 2400,
        merchantPatience: 80,
        round: 1,
        maxRounds: 5,
        rumorHint: '',
        log: [],
        finished: false,
        dealClosed: false,
        finalUnitPrice: 2400,
        feedbackText: '',
      },
    } as unknown as GameState;

    const migrated = migrateState(stale);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.character.yearsImprisoned).toBe(0);
    expect(migrated.prison?.inPrison).toBe(true);
    expect(migrated.prison?.yearsRemaining).toBe(2);
    expect(migrated.underworld.inPrisonYears).toBe(2);
    expect(migrated.activeMinigame?.kind).toBe('haggle');
    if (migrated.activeMinigame?.kind === 'haggle') {
      expect(migrated.activeMinigame.escortHired).toBe(false);
      expect(migrated.activeMinigame.banditEvent).toBeNull();
    }
  });
});

import { CIVIL_RANKS, COURT_CASES, INNER_PALACE_RANKS, MILITARY_RANKS } from '../data/court';
import { DYNASTY_NAMES, ERA_MOOD_META, SEASON_META } from '../data/names';
import { MANUAL_MAP } from '../data/martial';
import { PROPERTY_DEFS } from '../data/commerce';
import { REGIONS } from '../data/regions';
import { TRAITS } from '../data/origins';
import type {
  EraMood,
  EventDefinition,
  GameState,
  NpcPerson,
  Season,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pick, rangeInt, type RngFn } from '../utils/rng';
import { getLifeStage } from './appearance';
import { createChildNpc, generateMarketRumors } from './characterFactory';
import { resolveEvent, selectYearlyEvent } from './eventEngine';
import {
  addConditionIfAbsent,
  appendLog,
  clampStats,
  getMaxApForState,
  hasTraitEffect,
  isImprisoned,
} from './helpers';
import { buildAncestorRecord, evaluateNewAchievements } from './legacyEngine';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

function nextEraMood(stability: number, current: EraMood, rng: RngFn): EraMood {
  if (stability >= 72) return rng() < 0.75 ? 'prosperous' : 'border_war';
  if (stability >= 50) return rng() < 0.45 ? 'declining' : current === 'famine' ? 'declining' : 'prosperous';
  if (stability >= 32) return rng() < 0.45 ? 'famine' : rng() < 0.7 ? 'border_war' : 'declining';
  return rng() < 0.65 ? 'chaos' : 'famine';
}

export const MAX_UNDO_HISTORY = 5;
export const MAX_DEATH_REWINDS = 3;
export const MAX_PLAYER_CHILDREN_LIVING = 12;
export const MAX_PARENT_SIBLINGS_LIVING = 4;
export const MAX_PARENT_SIBLINGS_TOTAL = 5;

/** Realistic declining annual childbirth probability by age (older = lower chance). */
export function getFertilityChanceByAge(age: number): number {
  if (age < 18) return 0;
  if (age <= 25) return 0.24; // 24% / year (peak youth)
  if (age <= 30) return 0.18; // 18% / year
  if (age <= 35) return 0.12; // 12% / year
  if (age <= 40) return 0.06; // 6% / year
  if (age <= 45) return 0.025; // 2.5% / year
  if (age <= 50) return 0.008; // 0.8% / year
  return 0;
}

export type UndoSnapshotData = Omit<GameState, 'undoSnapshot' | 'undoHistory'>;

/** Estimate annual living upkeep from age, household size, businesses, properties, and luxuries. */
export function getAnnualLivingCost(
  state: Pick<GameState, 'character' | 'businesses' | 'properties' | 'npcs' | 'ownedLuxuries'>,
): number {
  if (state.character.age < 16) return 0;
  const householdMembers = state.npcs.filter(
    (n) =>
      n.alive &&
      (n.relation === 'spouse' || n.relation === 'concubine' || n.relation === 'child'),
  ).length;
  const base = 250;
  const bizUpkeep = state.businesses.reduce(
    (sum, b) => sum + 350 + Math.max(0, b.level - 1) * 280,
    0,
  );
  const propUpkeep = state.properties.reduce(
    (sum, p) => sum + Math.max(400, Math.round(p.value * 0.015)),
    0,
  );
  const familyUpkeep = householdMembers * 260;
  const luxuryUpkeep = (state.ownedLuxuries?.length ?? 0) * 280;
  return base + bizUpkeep + propUpkeep + familyUpkeep + luxuryUpkeep;
}

/**
 * Create a clean year-start undo snapshot WITHOUT nesting undoSnapshot or undoHistory.
 */
export function makeCleanUndoSnapshot(state: GameState): UndoSnapshotData {
  const { undoSnapshot: _omitSnap, undoHistory: _omitHist, ...rest } = state;
  return JSON.parse(JSON.stringify(rest)) as UndoSnapshotData;
}

/**
 * Restore the most recent saved year-start snapshot (supports rewinding up to 5 years via undoHistory).
 */
export function undoLastYear(state: GameState): GameState {
  const history = state.undoHistory;
  if (history && history.length > 0) {
    const popped = history[history.length - 1];
    const remaining = history.slice(0, -1);
    const restored = JSON.parse(JSON.stringify(popped)) as UndoSnapshotData;
    return {
      ...restored,
      undoSnapshot: remaining.length > 0 ? remaining[remaining.length - 1] : null,
      undoHistory: remaining,
    };
  }
  if (!state.undoSnapshot) return state;
  const restored = JSON.parse(JSON.stringify(state.undoSnapshot)) as UndoSnapshotData;
  return {
    ...restored,
    undoSnapshot: null,
    undoHistory: [],
  };
}

/** Return how many death rewinds remain for this life (`Infinity` for admins). */
export function getRemainingDeathRewinds(state: GameState, isAdmin = false): number {
  if (isAdmin) return Infinity;
  const used = Math.max(0, Math.floor(state.deathRewindsUsed ?? 0));
  return Math.max(0, MAX_DEATH_REWINDS - used);
}

/** Whether the player is allowed to rewind time from the death screen. */
export function canRewindDeath(state: GameState, isAdmin = false): boolean {
  if (state.phase !== 'death') return false;
  return isAdmin || getRemainingDeathRewinds(state, false) > 0;
}

/** Preview the age the character will return to when rewinding from death. */
export function getDeathRewindTargetAge(state: GameState): number {
  const history = state.undoHistory;
  if (history && history.length > 0) {
    return history[history.length - 1].character.age;
  }
  if (state.undoSnapshot) {
    return state.undoSnapshot.character.age;
  }
  return Math.max(0, state.character.age - 1);
}

/**
 * Rewind time from the death screen (regular players: max 3 per life, admins: unlimited).
 * - Restores the latest year-start snapshot when available.
 * - Falls back to reviving 1 year earlier when snapshots were stripped (e.g. after reload).
 * - Always preserves & increments `deathRewindsUsed` and removes the premature ancestor entry.
 */
export function rewindFromDeath(
  state: GameState,
  options: { isAdmin?: boolean; rng?: RngFn } = {},
): GameState {
  const isAdmin = Boolean(options.isAdmin);
  if (!canRewindDeath(state, isAdmin)) return state;

  const rng = options.rng ?? Math.random;
  const prevUsed = Math.max(0, Math.floor(state.deathRewindsUsed ?? 0));
  const nextUsed = prevUsed + 1;
  const prevDeathId = state.deathSummary?.id ?? null;
  const hasSnapshot = Boolean(
    (state.undoHistory && state.undoHistory.length > 0) || state.undoSnapshot,
  );

  let restored: GameState;
  if (hasSnapshot) {
    const base = undoLastYear(state);
    restored = {
      ...base,
      character: {
        ...base.character,
        alive: true,
        causeOfDeath: null,
      },
      stats: clampStats({
        ...base.stats,
        health: Math.max(20, base.stats.health),
      }),
      phase: 'playing',
      activeEvent: null,
      activeMinigame: null,
      deathSummary: null,
    };
  } else {
    const rewindAge = Math.max(0, state.character.age - 1);
    const rewindYear = Math.max(1, state.dynasty.yearNumber - 1);
    const rewindReign = Math.max(1, state.dynasty.reignYear - 1);
    restored = {
      ...state,
      dynasty: {
        ...state.dynasty,
        yearNumber: rewindYear,
        reignYear: rewindReign,
      },
      character: {
        ...state.character,
        age: rewindAge,
        alive: true,
        causeOfDeath: null,
        conditions: [],
      },
      stats: clampStats({
        ...state.stats,
        health: Math.max(45, state.stats.health),
        mind: Math.max(40, state.stats.mind),
      }),
      phase: 'playing',
      activeEvent: null,
      activeMinigame: null,
      deathSummary: null,
      undoSnapshot: null,
      undoHistory: [],
    };
  }

  const remainingText = isAdmin
    ? 'ผู้ดูแล: ไม่จำกัด'
    : `เหลือสิทธิ์ ${Math.max(0, MAX_DEATH_REWINDS - nextUsed)}/${MAX_DEATH_REWINDS} ครั้ง`;

  restored = {
    ...restored,
    deathRewindsUsed: nextUsed,
    ancestors: prevDeathId
      ? restored.ancestors.filter((a) => a.id !== prevDeathId)
      : restored.ancestors,
    logs: appendLog(
      restored.logs,
      {
        year: restored.dynasty.yearNumber,
        age: restored.character.age,
        kind: 'milestone',
        title: 'ย้อนชะตาหนีพญามัจจุราช',
        text: hasSnapshot
          ? `เข็มกาลเวลาย้อนกลับสู่วัย ${restored.character.age} ปี (${remainingText})`
          : `ฟื้นคืนชะตาจากรอยต่อความเป็นความตาย สู่วัย ${restored.character.age} ปี (${remainingText})`,
        tone: 'gold',
      },
      rng,
    ),
  };

  return restored;
}

export interface AdvanceYearOptions {
  eventPool?: readonly EventDefinition[];
  skipEvent?: boolean;
  rng?: RngFn;
}

/**
 * Advance the simulation by 1 year.
 * Pure, side-effect-free, deterministic when given a seeded rng.
 */
export function advanceYear(
  state: GameState,
  options: AdvanceYearOptions = {},
): GameState {
  if (!state.character.alive || state.phase === 'death' || state.phase === 'heir_select') {
    return state;
  }
  const rng = options.rng ?? Math.random;

  // Save rolling snapshot history (up to MAX_UNDO_HISTORY years) WITHOUT nesting undoSnapshot/undoHistory
  const undoSnapshot = makeCleanUndoSnapshot(state);
  const prevHistory = state.undoHistory ?? (state.undoSnapshot ? [state.undoSnapshot] : []);
  const undoHistory = [...prevHistory, undoSnapshot].slice(-MAX_UNDO_HISTORY);
  let bankSavings = Math.max(0, Math.round(state.bankSavings ?? 0));

  const nextAge = state.character.age + 1;
  const nextYear = state.dynasty.yearNumber + 1;
  const nextSeason = SEASONS[(SEASONS.indexOf(state.dynasty.season) + 1) % SEASONS.length];

  const dynasty = {
    ...state.dynasty,
    yearNumber: nextYear,
    reignYear: state.dynasty.reignYear + 1,
    season: nextSeason,
  };
  const character = {
    ...state.character,
    age: nextAge,
    lifeStage: getLifeStage(nextAge),
    yearsInCurrentRegion: state.character.yearsInCurrentRegion + 1,
    conditions: state.character.conditions.map((c) => ({ ...c })),
  };
  let stats = { ...state.stats };
  let silver = state.silver;
  const court = { ...state.court };
  const jianghu = { ...state.jianghu, vendettas: [...state.jianghu.vendettas] };
  const underworld = { ...state.underworld };
  let clanPrestige = state.clanPrestige;
  let logs = [...state.logs];
  const businesses = state.businesses.map((b) => ({ ...b }));
  const properties = state.properties.map((p) => ({ ...p }));
  let npcs: NpcPerson[] = state.npcs.map((n) => ({ ...n, memoryFlags: [...n.memoryFlags] }));

  // Rotate emperor every 28-40 years if not newly player-crowned
  if (!dynasty.isPlayerDynasty && dynasty.reignYear > 28 && rng() < 0.08) {
    const def = pick(DYNASTY_NAMES, rng);
    dynasty.emperorTitle = pick(def.reignTitles, rng);
    dynasty.reignYear = 1;
    dynasty.stability = clamp(dynasty.stability + 8, 10, 95);
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'life',
        title: 'ผลัดแผ่นดินเปลี่ยนรัชศก',
        text: `จักรพรรดิองค์ใหม่เสด็จขึ้นครองราชย์ เปิดศักราชรัชศก${dynasty.emperorTitle} ปีที่ 1`,
        tone: 'gold',
      },
      rng,
    );
  }

  // Stability & mood drift
  const stabilityDrift = rangeInt(-4, 4, rng) + (dynasty.isPlayerDynasty ? 2 : -1);
  dynasty.stability = clamp(dynasty.stability + stabilityDrift, 5, 100);
  const newMood = nextEraMood(dynasty.stability, dynasty.mood, rng);
  if (newMood !== dynasty.mood) {
    dynasty.mood = newMood;
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'warning',
        title: ERA_MOOD_META[newMood].label,
        text: ERA_MOOD_META[newMood].description,
        tone: newMood === 'prosperous' ? 'good' : 'bad',
      },
      rng,
    );
  }

  const targetGrainMod =
    dynasty.mood === 'prosperous'
      ? 0.9
      : dynasty.mood === 'declining'
        ? 1.15
        : dynasty.mood === 'border_war'
          ? 1.4
          : dynasty.mood === 'famine'
            ? 1.85
            : 2.1;
  dynasty.grainPriceMod = Number(
    clamp(dynasty.grainPriceMod + (targetGrainMod - dynasty.grainPriceMod) * 0.35 + (rng() - 0.5) * 0.1, 0.65, 2.35).toFixed(2),
  );

  // Market rumors refresh
  let marketRumors = state.marketRumors.filter((r) => r.expiresYear >= nextYear);
  if (marketRumors.length < 2) {
    marketRumors = [...marketRumors, ...generateMarketRumors(nextYear, rng, 2)];
  }

  // Prison countdown (supports structured PrisonState and legacy underworld.inPrisonYears)
  const wasImprisoned = isImprisoned(state);
  let prison = state.prison ? { ...state.prison } : null;
  if (prison && prison.inPrison !== false && prison.yearsRemaining > 0) {
    prison.yearsRemaining = Math.max(0, prison.yearsRemaining - 1);
    underworld.inPrisonYears = prison.yearsRemaining;
    stats = clampStats({ ...stats, health: stats.health - 4, mind: stats.mind - 6 });
    if (prison.yearsRemaining <= 0) {
      prison = { ...prison, inPrison: false, yearsRemaining: 0 };
      underworld.inPrisonYears = 0;
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'underworld',
          title: 'พ้นโทษจากคุกหลวง',
          text: 'ประตูเหล็กเปิดออกอีกครั้ง เจ้าก้าวออกจากคุกหลวงสู่แสงตะวันอย่างเป็นอิสระ',
          tone: 'good',
        },
        rng,
      );
    }
  } else if (underworld.inPrisonYears > 0) {
    underworld.inPrisonYears = Math.max(0, underworld.inPrisonYears - 1);
    stats = clampStats({ ...stats, health: stats.health - 4, mind: stats.mind - 6 });
    if (underworld.inPrisonYears === 0) {
      if (prison) {
        prison = { ...prison, inPrison: false, yearsRemaining: 0 };
      }
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'underworld',
          title: 'พ้นโทษจากคุกหลวง',
          text: 'ประตูเหล็กเปิดออกอีกครั้ง เจ้าก้าวออกจากเรือนจำสู่แสงตะวันในรอบหลายปี',
          tone: 'good',
        },
        rng,
      );
    }
  } else {
    underworld.inPrisonYears = 0;
    if (prison && prison.yearsRemaining <= 0) {
      prison = { ...prison, inPrison: false, yearsRemaining: 0 };
    }
  }

  // Business income & manager honesty / embezzlement
  let yearlyIncome = 0;
  let embezzledTotal = 0;
  const moodBizMult =
    dynasty.mood === 'prosperous'
      ? 1.2
      : dynasty.mood === 'declining'
        ? 0.95
        : dynasty.mood === 'famine'
          ? 0.72
          : dynasty.mood === 'border_war'
            ? 0.85
            : 0.65;

  for (const biz of businesses) {
    const base = biz.yearlyProfitBase * (1 + (biz.level - 1) * 0.35);
    const apothecaryBonus = biz.type === 'apothecary' && (dynasty.mood === 'famine' || dynasty.mood === 'chaos') ? 1.45 : 1;
    const rawProfit = Math.round(base * moodBizMult * apothecaryBonus * (0.85 + rng() * 0.3));
    if (biz.managerHonesty < 62 && rng() < (70 - biz.managerHonesty) / 90) {
      const stolen = Math.round(rawProfit * (0.18 + rng() * 0.28));
      embezzledTotal += stolen;
      yearlyIncome += Math.max(0, rawProfit - stolen);
      biz.managerHonesty = clamp(biz.managerHonesty - 3, 10, 100);
    } else {
      yearlyIncome += rawProfit;
    }
  }
  if (embezzledTotal > 0) {
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'commerce',
        title: 'บัญชีรั่วไหล!',
        text: `สงสัยว่าผู้จัดการกิจการแอบยักยอกกำไรไปราว ${formatCurrency(embezzledTotal, { compact: true })} ควรตรวจสอบและเปลี่ยนผู้ดูแล`,
        tone: 'bad',
      },
      rng,
    );
  }

  // Property yields & prestige/mind perks
  for (const prop of properties) {
    yearlyIncome += prop.yearlyYield;
    const def = PROPERTY_DEFS[prop.type];
    if (def && def.mindBonus > 0 && rng() < 0.35) {
      stats = clampStats({ ...stats, mind: stats.mind + 1 });
    }
  }

  // Court salary & Inner Palace allowance
  if (court.officeRank !== 0) {
    if (wasImprisoned) {
      // Suspend full official salary and stop generating new annual cases while jailed
      court.annualCase = null;
      court.annualCaseResolved = true;
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'court',
          title: 'ระงับเงินเดือนราชการชั่วคราว',
          text: 'เงินเดือนประจำปีและคดีความราชสำนักถูกระงับระหว่างต้องโทษในคุกหลวง',
          tone: 'bad',
        },
        rng,
      );
    } else {
      court.yearsInOffice += 1;
      const list = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
      const rankDef = list.find((r) => r.rank === court.officeRank);
      if (rankDef) {
        yearlyIncome += rankDef.yearlySalary;
      }
      // Prepare fresh annual court case
      court.annualCase = pick(COURT_CASES, rng);
      court.annualCaseResolved = false;
    }

    // Investigation & execution risk from corruption
    if (court.corruption >= 50) {
      court.investigationRisk = clamp(court.investigationRisk + Math.round((court.corruption - 40) / 5), 0, 100);
      if (court.investigationRisk >= 60) court.underInvestigation = true;
      if (court.investigationRisk >= 88) {
        court.executionWarning = true;
        logs = appendLog(
          logs,
          {
            year: nextYear,
            age: nextAge,
            kind: 'warning',
            title: 'ราชโองการจับกุมจ่อคอ!',
            text: 'กรมตรวจราชการรวบรวมหลักฐานสินบนครบแล้ว เร่งติดสินบนปิดคดีหรือหลบหนีโดยด่วน!',
            tone: 'danger',
          },
          rng,
        );
      }
    } else if (court.investigationRisk > 0) {
      court.investigationRisk = clamp(court.investigationRisk - 3, 0, 100);
      if (court.investigationRisk < 50) {
        court.underInvestigation = false;
        court.executionWarning = false;
      }
    }

    // Disguise risk tick for female disguised officials
    if (character.gender === 'female' && court.disguisedAsMale) {
      court.disguiseRisk = clamp(court.disguiseRisk + rangeInt(2, 5, rng), 0, 100);
      if (court.disguiseRisk >= 65) {
        logs = appendLog(
          logs,
          {
            year: nextYear,
            age: nextAge,
            kind: 'warning',
            title: 'ความลับปลอมตัวเริ่มสั่นคลอน',
            text: `สายตาขุนนางในท้องพระโรงเริ่มจับผิดฐานะของเจ้า (ความเสี่ยง ${court.disguiseRisk}%)`,
            tone: 'danger',
          },
          rng,
        );
      }
    }
  }

  if (character.gender === 'female' && !court.disguisedAsMale && court.innerPalaceRank >= 1 && !wasImprisoned) {
    const pDef = INNER_PALACE_RANKS.find((r) => r.rank === court.innerPalaceRank);
    if (pDef) yearlyIncome += pDef.yearlyAllowance;
  }

  // Taxes (office rank shields base merchant taxes; progressive surtax applies to very high annual income)
  const taxRate = court.officeRank !== 0 ? 0.05 : dynasty.mood === 'chaos' ? 0.16 : 0.1;
  const baseTax = yearlyIncome > 0 ? Math.round(yearlyIncome * taxRate) : 0;
  const midExcess = Math.max(0, yearlyIncome - 50000);
  const highExcess = Math.max(0, yearlyIncome - 150000);
  const wealthSurtax = Math.round(midExcess * 0.06 + highExcess * 0.1);
  const taxes = baseTax + wealthSurtax;
  const netIncome = yearlyIncome - taxes;
  silver = Math.max(0, silver + netIncome);

  if (yearlyIncome > 0) {
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'commerce',
        title: `สรุปบัญชีปีที่ ${nextYear}`,
        text: `รายรับสุทธิ ${formatCurrency(netIncome, { compact: true, signed: true })}${
          taxes > 0
            ? ` (หักภาษีแผ่นดิน ${formatCurrency(baseTax, { compact: true })}${
                wealthSurtax > 0 ? ` + ภาษีมั่งคั่ง ${formatCurrency(wealthSurtax, { compact: true })}` : ''
              })`
            : ''
        }`,
        tone: 'good',
      },
      rng,
    );
  }

  // Bank savings annual 4% interest
  if (bankSavings > 0) {
    const interest = Math.round(bankSavings * 0.04);
    if (interest > 0) {
      bankSavings += interest;
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'commerce',
          title: 'ดอกเบี้ยหอเงินตรา',
          text: `เงินฝากในหอเงินตราออกดอกผล 4% รับเพิ่ม ${formatCurrency(interest, { compact: true, signed: true })} (ยอดฝากรวม ${formatCurrency(bankSavings, { compact: true })})`,
          tone: 'good',
        },
        rng,
      );
    }
  }

  // Yearly living cost from age 16 with smooth progressive scaling (no cliff at 800 wen)
  const livingCost = getAnnualLivingCost({
    character,
    businesses,
    properties,
    npcs,
    ownedLuxuries: state.ownedLuxuries,
  });
  if (livingCost > 0 && silver > 0) {
    const ratio = silver <= 300 ? 0 : silver >= 1500 ? 1 : (silver - 300) / 1200;
    const charge = Math.min(silver, Math.round(livingCost * ratio));
    silver = Math.max(0, silver - charge);
  }

  // NPC aging, mortality, jealousy & household schemes
  const spouse = npcs.find((n) => n.alive && n.relation === 'spouse');
  const concubines = npcs.filter((n) => n.alive && n.relation === 'concubine');
  if (spouse && concubines.length > 0) {
    for (const partner of [spouse, ...concubines]) {
      partner.jealousy = clamp((partner.jealousy ?? 0) + rangeInt(3, 8, rng), 0, 100);
    }
    const maxJealousy = Math.max(spouse.jealousy ?? 0, ...concubines.map((c) => c.jealousy ?? 0));
    if (maxJealousy >= 88 && rng() < 0.25 && nextAge >= 12) {
      if (!character.conditions.some((c) => c.id === 'palace_cold_poison')) {
        character.conditions = addConditionIfAbsent(
          character.conditions,
          'palace_cold_poison',
          'ศึกหึงหวงในเรือนหลัง',
        );
        logs = appendLog(
          logs,
          {
            year: nextYear,
            age: nextAge,
            kind: 'clan',
            title: 'พิษเย็นกลางถ้วยชา!',
            text: 'ความริษยาในเรือนในเดือดพล่าน มีคนแอบหยอดพิษเย็นในน้ำชาของเจ้า!',
            tone: 'danger',
          },
          rng,
        );
      }
    }
  }

  for (const npc of npcs) {
    if (!npc.alive) continue;
    npc.age += 1;
    if (npc.age >= 68) {
      const deathChance = clamp((npc.age - 64) * 0.045, 0.05, 0.55);
      if (rng() < deathChance) {
        npc.alive = false;
        npc.deathCause = 'สิ้นอายุขัยตามกาลเวลา';
        const grief = npc.relation === 'spouse' || npc.relation === 'mother' || npc.relation === 'father' ? 12 : 6;
        stats = clampStats({ ...stats, mind: stats.mind - grief });
        logs = appendLog(
          logs,
          {
            year: nextYear,
            age: nextAge,
            kind: 'clan',
            title: 'อาลัยแด่ผู้ล่วงลับ',
            text: `${npc.name} (${npc.roleTitle}) ได้จากโลกนี้ไปอย่างสงบในวัย ${npc.age} ปี`,
            tone: 'bad',
          },
          rng,
        );
      }
    }
  }

  // Deliver babies for any living NPC who was pregnant from last year (1-year pregnancy cycle!)
  const pregnantMothers = npcs.filter((n) => n.alive && n.pregnant);
  for (const mother of pregnantMothers) {
    mother.pregnant = false;
    const child = createChildNpc(
      { familyName: state.familyName, appearance: state.appearance, character, npcs, dynasty, stats },
      mother,
      undefined,
      rng,
    );
    npcs = [...npcs, child];
    clanPrestige = clamp(clanPrestige + 2, 0, 100);
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'clan',
        title: 'ข่าวดี: คลอดทายาทแล้ว!',
        text: `「${mother.name}」ให้กำเนิด${child.name} (${child.roleTitle}) อย่างปลอดภัย หลังตั้งครรภ์ครบ 1 ปี!`,
        tone: 'gold',
      },
      rng,
    );
  }

  // Passive natural conception chance with any non-pregnant fertile spouse/concubine (delivers next year!)
  const livingChildren = npcs.filter((n) => n.alive && n.relation === 'child');
  const fertilePartners = npcs.filter(
    (n) =>
      n.alive &&
      !n.pregnant &&
      (n.relation === 'spouse' || n.relation === 'concubine') &&
      getFertilityChanceByAge(n.age) > 0,
  );
  const chosenPartner =
    fertilePartners.length > 0 ? pick(fertilePartners, rng) : null;
  const playerFertility = chosenPartner
    ? Math.min(getFertilityChanceByAge(nextAge), getFertilityChanceByAge(chosenPartner.age))
    : 0;
  if (
    chosenPartner &&
    playerFertility > 0 &&
    livingChildren.length < MAX_PLAYER_CHILDREN_LIVING &&
    rng() < playerFertility
  ) {
    chosenPartner.pregnant = true;
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'clan',
        title: 'ข่าวดี: ตั้งครรภ์ทายาท!',
        text: `หมอหลวงตรวจพบว่า「${chosenPartner.name}」ตั้งครรภ์แล้ว! ทายาทจะลืมตาดูโลกในปีหน้า`,
        tone: 'gold',
      },
      rng,
    );
  }

  // Passive NPC parents childbirth (adds younger brothers/sisters for the player, strictly capped to prevent save bloat)
  const fatherNpc = npcs.find((n) => n.alive && n.relation === 'father');
  const motherNpc = npcs.find((n) => n.alive && n.relation === 'mother');
  const allSiblings = npcs.filter((n) => n.relation === 'sibling');
  const livingSiblings = allSiblings.filter((n) => n.alive);
  if (
    fatherNpc &&
    motherNpc &&
    motherNpc.age <= 45 &&
    fatherNpc.age <= 55 &&
    livingSiblings.length < MAX_PARENT_SIBLINGS_LIVING &&
    allSiblings.length < MAX_PARENT_SIBLINGS_TOTAL
  ) {
    const parentChance =
      Math.min(
        getFertilityChanceByAge(motherNpc.age),
        getFertilityChanceByAge(Math.min(fatherNpc.age, 48)),
      ) * 0.65;
    if (parentChance > 0 && rng() < parentChance) {
      const rawNewSib = createChildNpc(
        {
          familyName: state.familyName,
          appearance: motherNpc.appearance,
          character: { ...character, gender: motherNpc.gender },
          npcs,
          dynasty,
          stats,
        },
        fatherNpc,
        undefined,
        rng,
      );
      const sibRoleLabel = rawNewSib.gender === 'male' ? 'น้องชายร่วมอุทร' : 'น้องสาวร่วมอุทร';
      const newSibling: NpcPerson = {
        ...rawNewSib,
        id: `sib_${nextYear}_${allSiblings.length}`,
        relation: 'sibling',
        age: 0,
        roleTitle: sibRoleLabel,
        affinity: rangeInt(55, 85, rng),
        isHeir: false,
        heirShare: 0,
        motherId: motherNpc.id,
        motherName: motherNpc.name,
        memoryFlags: [],
      };
      npcs = [...npcs, newSibling];
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'clan',
          title: `ข่าวดีในครอบครัว: ได้${rawNewSib.gender === 'male' ? 'น้องชาย' : 'น้องสาว'}ใหม่`,
          text: `บิดาและมารดาให้กำเนิด${sibRoleLabel}นาม「${newSibling.name}」 เพิ่มสมาชิกใหม่ในตระกูล${state.familyName}!`,
          tone: 'gold',
        },
        rng,
      );
    }
  }

  // Passive NPC sibling childbirth (generates nephews/nieces linked to their sibling parent!)
  let livingNephews = npcs.filter((n) => n.alive && n.relation === 'nephew_niece').length;
  if (livingNephews < 6) {
    const eligibleSiblings = npcs.filter(
      (n) => n.alive && n.relation === 'sibling' && n.age >= 20 && n.age <= 45,
    );
    for (const sib of eligibleSiblings) {
      if (livingNephews >= 6) break;
      const sibKidsCount = npcs.filter(
        (n) => n.relation === 'nephew_niece' && n.parentNpcId === sib.id,
      ).length;
      if (sibKidsCount >= 3) continue;
      const chance = getFertilityChanceByAge(sib.age) * 0.65;
      if (chance <= 0 || rng() >= chance) continue;
      const rawChild = createChildNpc(
        {
          familyName: state.familyName,
          appearance: sib.appearance,
          character: { ...character, gender: sib.gender },
          npcs,
          dynasty,
          stats,
        },
        null,
        undefined,
        rng,
      );
      const sibLabel =
        sib.age > nextAge
          ? sib.gender === 'male'
            ? 'พี่ชาย'
            : 'พี่สาว'
          : sib.age < nextAge
            ? sib.gender === 'male'
              ? 'น้องชาย'
              : 'น้องสาว'
            : 'พี่น้อง';
      const kidLabel = rawChild.gender === 'male' ? 'หลานชาย' : 'หลานสาว';
      const nephewNpc: NpcPerson = {
        ...rawChild,
        id: `nep_${nextYear}_${sib.id}_${livingNephews}`,
        relation: 'nephew_niece',
        roleTitle: `${kidLabel} (บุตรของ${sib.name})`,
        affinity: rangeInt(45, 78, rng),
        isHeir: false,
        heirShare: 0,
        motherId: undefined,
        motherName: undefined,
        parentNpcId: sib.id,
        parentNpcName: sib.name,
        memoryFlags: [],
      };
      npcs = [...npcs, nephewNpc];
      livingNephews += 1;
      clanPrestige = clamp(clanPrestige + 1, 0, 100);
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'clan',
          title: `ข่าวดีในตระกูล: ได้${kidLabel}ใหม่`,
          text: `${sibLabel}「${sib.name}」ให้กำเนิด${kidLabel}นาม「${nephewNpc.name}」 สืบต่อความรุ่งเรืองให้ตระกูล${state.familyName}!`,
          tone: 'gold',
        },
        rng,
      );
    }
  }

  // Qi deviation check for forbidden manual users
  if (jianghu.equippedTechnique && nextAge >= 12) {
    const manual = MANUAL_MAP[jianghu.equippedTechnique];
    if (manual && manual.deviationRisk > 0 && rng() < manual.deviationRisk * 0.35) {
      character.conditions = addConditionIfAbsent(character.conditions, 'qi_deviation', manual.name);
      logs = appendLog(
        logs,
        {
          year: nextYear,
          age: nextAge,
          kind: 'jianghu',
          title: 'ธาตุไฟเข้าแทรก!',
          text: `การฝึก「${manual.name}」ฝืนธรรมชาติจนลมปราณไหลย้อนกลับ รีบหาทางคลายชีพจรโดยด่วน!`,
          tone: 'danger',
        },
        rng,
      );
    }
  }

  // Active illness / poison ticking
  let fatalCause: string | null = null;
  for (const cond of character.conditions) {
    cond.yearsActive += 1;
    const loss = hasTraitEffect({ character }, TRAITS, 'iron_constitution')
      ? Math.max(2, cond.yearlyHealthLoss - 3)
      : cond.yearlyHealthLoss;
    stats = clampStats({ ...stats, health: stats.health - loss });

    // Only check instant fatal illness risk past early childhood (age >= 12)
    if (nextAge >= 12 && stats.health <= 28 && rng() < cond.fatalRiskBase) {
      fatalCause = `ทนพิษ${cond.name}ไม่ไหว สิ้นลมหายใจอย่างอนาถ`;
    }
  }

  // Natural health decay after age 50 (mitigated by Qi Realm!)
  const qiLifespanBonus = jianghu.qiRealm * 5;
  if (nextAge >= 50 + Math.floor(qiLifespanBonus * 0.5)) {
    const decay = nextAge >= 72 ? rangeInt(3, 6, rng) : rangeInt(1, 3, rng);
    stats = clampStats({ ...stats, health: stats.health - decay });
  }

  // Mild random recovery/growth in childhood & youth
  if (nextAge <= 11) {
    if (stats.health < 18) stats.health = 18;
    stats = clampStats({ ...stats, intellect: stats.intellect + (rng() < 0.45 ? 1 : 0) });
  }

  // Death check (early childhood 0-11 protected from unfair death!)
  if (nextAge >= 12 && !fatalCause) {
    if (stats.health <= 0) {
      fatalCause =
        character.conditions.length > 0
          ? `ป่วยหนักด้วย${character.conditions[0].name}จนสิ้นอายุขัย`
          : 'สุขภาพทรุดโทรมเกินเยียวยา สิ้นลมอย่างสงบ';
    } else if (nextAge >= 74 + qiLifespanBonus) {
      const oldDeathChance = clamp((nextAge - (70 + qiLifespanBonus)) * 0.055, 0.04, 0.72);
      if (rng() < oldDeathChance) {
        fatalCause = 'สิ้นอายุขัยตามกาลเวลา';
      }
    }
  }

  // Reset AP for the new year
  const maxAp = getMaxApForState({ character, stats });
  const headerLog = `${SEASON_META[nextSeason].label} · อายุ ${nextAge} ปี ณ ${REGIONS[character.regionId].name}`;
  if (!fatalCause && logs.length > 0) {
    logs = appendLog(
      logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'life',
        text: `เข้าสู่ปีที่ ${nextYear} (รัชศก${dynasty.emperorTitle} ปีที่ ${dynasty.reignYear}) — ${headerLog}`,
        tone: 'neutral',
      },
      rng,
    );
  }

  let nextState: GameState = {
    ...state,
    phase: fatalCause ? 'death' : 'playing',
    clanPrestige,
    dynasty,
    character,
    stats,
    silver,
    bankSavings,
    ap: maxAp,
    maxAp,
    yearlyActionCounts: {},
    court,
    jianghu,
    businesses,
    properties,
    marketRumors,
    underworld,
    prison,
    npcs,
    logs,
    activeEvent: null,
    activeMinigame: null,
    undoSnapshot,
    undoHistory,
  };

  if (fatalCause) {
    nextState.character = {
      ...nextState.character,
      alive: false,
      causeOfDeath: fatalCause,
    };
    nextState.deathSummary = buildAncestorRecord(nextState);
    nextState.logs = appendLog(
      nextState.logs,
      {
        year: nextYear,
        age: nextAge,
        kind: 'milestone',
        title: `สิ้นชะตาในวัย ${nextAge} ปี`,
        text: `${nextState.character.fullName} ลาลับจากโลกมนุษย์ — ${fatalCause} (ฉายา: ${nextState.deathSummary.epitaphTitle})`,
        tone: 'danger',
      },
      rng,
    );
  } else if (!options.skipEvent && options.eventPool && options.eventPool.length > 0) {
    const pickedEvent = selectYearlyEvent(options.eventPool, nextState, { rng });
    if (pickedEvent) {
      nextState.activeEvent = resolveEvent(pickedEvent, nextState);
      nextState.phase = 'event';
    }
  }

  const newlyUnlocked = evaluateNewAchievements(nextState);
  if (newlyUnlocked.length > 0) {
    nextState.unlockedAchievements = Array.from(new Set([...nextState.unlockedAchievements, ...newlyUnlocked]));
    nextState.pendingAchievementToasts = Array.from(
      new Set([...nextState.pendingAchievementToasts, ...newlyUnlocked]),
    );
  }

  return nextState;
}

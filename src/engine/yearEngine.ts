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
} from './helpers';
import { buildAncestorRecord, evaluateNewAchievements } from './legacyEngine';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

function nextEraMood(stability: number, current: EraMood, rng: RngFn): EraMood {
  if (stability >= 72) return rng() < 0.75 ? 'prosperous' : 'border_war';
  if (stability >= 50) return rng() < 0.45 ? 'declining' : current === 'famine' ? 'declining' : 'prosperous';
  if (stability >= 32) return rng() < 0.45 ? 'famine' : rng() < 0.7 ? 'border_war' : 'declining';
  return rng() < 0.65 ? 'chaos' : 'famine';
}

/**
 * Create a clean 1-year undo snapshot WITHOUT nesting undoSnapshot inside itself.
 */
export function makeCleanUndoSnapshot(state: GameState): Omit<GameState, 'undoSnapshot'> {
  const { undoSnapshot: _omit, ...rest } = state;
  return JSON.parse(JSON.stringify(rest)) as Omit<GameState, 'undoSnapshot'>;
}

/**
 * Restore the saved 1-year undo snapshot cleanly (clearing undoSnapshot to prevent nesting).
 */
export function undoLastYear(state: GameState): GameState {
  if (!state.undoSnapshot) return state;
  const restored = JSON.parse(JSON.stringify(state.undoSnapshot)) as Omit<GameState, 'undoSnapshot'>;
  return {
    ...restored,
    undoSnapshot: null,
  };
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

  // Save 1-year snapshot cleanly WITHOUT nesting undoSnapshot
  const undoSnapshot = makeCleanUndoSnapshot(state);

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

  // Prison countdown
  if (underworld.inPrisonYears > 0) {
    underworld.inPrisonYears -= 1;
    stats = clampStats({ ...stats, health: stats.health - 4, mind: stats.mind - 6 });
    if (underworld.inPrisonYears === 0) {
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
    const base = biz.yearlyProfitBase * (1 + (biz.level - 1) * 0.45);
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
    court.yearsInOffice += 1;
    const list = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
    const rankDef = list.find((r) => r.rank === court.officeRank);
    if (rankDef) {
      yearlyIncome += rankDef.yearlySalary;
    }
    // Prepare fresh annual court case
    court.annualCase = pick(COURT_CASES, rng);
    court.annualCaseResolved = false;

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

  if (character.gender === 'female' && !court.disguisedAsMale && court.innerPalaceRank >= 1) {
    const pDef = INNER_PALACE_RANKS.find((r) => r.rank === court.innerPalaceRank);
    if (pDef) yearlyIncome += pDef.yearlyAllowance;
  }

  // Taxes (office rank shields part of merchant taxes)
  const taxRate = court.officeRank !== 0 ? 0.05 : dynasty.mood === 'chaos' ? 0.16 : 0.1;
  const taxes = yearlyIncome > 0 ? Math.round(yearlyIncome * taxRate) : 0;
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
          taxes > 0 ? ` (หักภาษีแผ่นดิน ${formatCurrency(taxes, { compact: true })})` : ''
        }`,
        tone: 'good',
      },
      rng,
    );
  }

  // Yearly living cost from age 16 if wealthy
  if (nextAge >= 16 && silver > 800) {
    silver = Math.max(0, silver - (businesses.length > 0 || properties.length > 0 ? 600 : 250));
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

  // Passive natural childbirth chance if married and fertile
  const livingChildren = npcs.filter((n) => n.alive && n.relation === 'child');
  if (
    spouse &&
    spouse.alive &&
    nextAge >= 18 &&
    nextAge <= 44 &&
    spouse.age <= 44 &&
    livingChildren.length < 5 &&
    rng() < 0.16
  ) {
    const child = createChildNpc(
      { familyName: state.familyName, appearance: state.appearance, character, npcs, dynasty, stats },
      spouse,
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
        title: 'ข่าวดีทายาทเกิดใหม่',
        text: `สกุล${state.familyName}ได้ต้อนรับ${child.name} (${child.roleTitle}) ลืมตาดูโลกแล้ว!`,
        tone: 'gold',
      },
      rng,
    );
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
          : 'พลานามัยทรุดโทรมเกินเยียวยา สิ้นลมอย่างสงบ';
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
        text: `ล่วงเข้าปีที่ ${nextYear} (รัชศก${dynasty.emperorTitle} ปีที่ ${dynasty.reignYear}) — ${headerLog}`,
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
    ap: maxAp,
    maxAp,
    court,
    jianghu,
    businesses,
    properties,
    marketRumors,
    underworld,
    npcs,
    logs,
    activeEvent: null,
    activeMinigame: null,
    undoSnapshot,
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

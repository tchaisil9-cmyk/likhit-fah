import {
  BUSINESS_DEFS,
  GOODS_DEFS,
  MANAGER_ARCHETYPES,
  PROPERTY_DEFS,
} from '../data/commerce';
import {
  CIVIL_RANKS,
  EXAM_QUESTIONS,
  INNER_PALACE_RANKS,
  MILITARY_RANKS,
} from '../data/court';
import { UNDERWORLD_EVENTS } from '../data/events/underworld';
import { ILLNESSES } from '../data/health';
import {
  DUEL_OPPONENT_MAP,
  DUEL_OPPONENTS,
  MANUAL_MAP,
  QI_REALM_MAP,
  SECTS,
} from '../data/martial';
import {
  ANCIENT_SURNAMES,
  BUSINESS_NAME_PREFIXES,
  FEMALE_GIVEN_NAMES,
  MALE_GIVEN_NAMES,
} from '../data/names';
import { TRAITS } from '../data/origins';
import { REGIONS, REGION_ERA_MODIFIERS } from '../data/regions';
import type {
  AppearanceDNA,
  BusinessType,
  ConditionId,
  CourtFaction,
  Currency,
  DiceMinigameState,
  DuelMinigameState,
  ExamMinigameState,
  ExamRank,
  FanTanMinigameState,
  GameState,
  Gender,
  GoodsId,
  HaggleMinigameState,
  NpcPerson,
  PaiGowMinigameState,
  PropertyType,
  QiRealm,
  RegionId,
  SectId,
  UnderworldState,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pick, rangeInt, uid, type RngFn } from '../utils/rng';
import { randomAppearance } from './appearance';
import {
  checkAgeGate,
  getActiveQuests,
  getActivityRemaining,
  markActivityUsed,
} from './ageGates';
import { createChildNpc, normalizeWillShares } from './characterFactory';
import {
  addConditionIfAbsent,
  appendLog,
  clampStats,
  getRegionMarketPrice,
  getTravelCost,
  hasTraitEffect,
  isImprisoned,
} from './helpers';

export { isImprisoned };

export const HEIRLOOM_SELL_RATIO = 0.85;
export const ASSET_SELL_RATIO = 0.85;
export const MAX_BUSINESSES = 10;
export const MAX_PROPERTIES = 12;
const HEIRLOOM_DISPLAY_PRESTIGE = 2;
const HEIRLOOM_DISPLAY_CHARISMA = 2;
const PRISON_EVENTS = UNDERWORLD_EVENTS.filter((e) => e.id.startsWith('uw_prison_'));
import { evaluateNewAchievements } from './legacyEngine';
import {
  createPlayerDuelFighter,
  getQiRealmHintBonus,
  startDiceMinigame,
  startDuelMinigame,
  startExamMinigame,
  startFanTanMinigame,
  startHaggleMinigame,
  startPaiGowMinigame,
} from './minigames';

export interface ActionResult {
  state: GameState;
  ok: boolean;
  message: string;
  tone?: 'good' | 'neutral' | 'bad' | 'danger';
}

function finalizeAchievements(state: GameState): GameState {
  const fresh = evaluateNewAchievements(state);
  if (fresh.length === 0) return state;
  return {
    ...state,
    unlockedAchievements: Array.from(new Set([...state.unlockedAchievements, ...fresh])),
    pendingAchievementToasts: Array.from(new Set([...state.pendingAchievementToasts, ...fresh])),
  };
}

function fail(state: GameState, message: string): ActionResult {
  return { state, ok: false, message, tone: 'bad' };
}

function okResult(
  state: GameState,
  message: string,
  kind: Parameters<typeof appendLog>[1]['kind'],
  title?: string,
  tone: 'good' | 'neutral' | 'bad' | 'danger' = 'good',
  rng: RngFn = Math.random,
): ActionResult {
  const next = finalizeAchievements({
    ...state,
    logs: appendLog(
      state.logs,
      {
        year: state.dynasty.yearNumber,
        age: state.character.age,
        kind,
        title,
        text: message,
        tone,
      },
      rng,
    ),
  });
  return { state: next, ok: true, message, tone };
}

// ==================== TRAVEL & CARAVAN ====================

export function travelRegion(
  state: GameState,
  targetRegion: RegionId,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'travel_region');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเดินทางข้ามแคว้น (${gate.reason})`);
  if (state.character.regionId === targetRegion) return fail(state, 'เจ้าพำนักอยู่ในภูมิภาคนี้แล้ว');
  if (getActivityRemaining(state, 'travel_region') < 1) {
    return fail(state, 'ปีนี้เจ้าเดินทางข้ามแคว้นครบโควตาแล้ว ลองปีหน้า');
  }
  const cost = getTravelCost(state, targetRegion);
  if (state.silver < cost) {
    return fail(state, `ค่าเดินทางไม่พอ (ต้องการ ${formatCurrency(cost, { compact: true })})`);
  }

  const region = REGIONS[targetRegion];
  const hazard = clamp(
    region.hazardLevel + REGION_ERA_MODIFIERS[state.dynasty.mood].hazardDelta,
    5,
    90,
  );

  let silver = state.silver - cost;
  let stats = { ...state.stats };
  let conditions = [...state.character.conditions];
  let encounterMsg = '';
  let tone: 'good' | 'neutral' | 'bad' | 'danger' = 'good';

  if (rng() * 100 < hazard) {
    const roll = rng();
    if (roll < 0.4) {
      // Bandit road encounter
      if (stats.martial >= 55) {
        silver += 2500;
        encounterMsg = ` ระหว่างทางถูกโจรป่าดักปล้น แต่เจ้าไล่ตะเพิดได้สำเร็จและยึดเงินคืนมาบางส่วน!`;
      } else {
        const lost = Math.min(silver, rangeInt(800, 3200, rng));
        silver -= lost;
        stats = clampStats({ ...stats, health: stats.health - 6 });
        encounterMsg = ` ระหว่างทางถูกโจรป่าปล้นชิง เสียไป ${formatCurrency(lost, { compact: true })} และบาดเจ็บเล็กน้อย`;
        tone = 'bad';
      }
    } else if (roll < 0.72) {
      // Imperial checkpoint fee
      const toll = Math.min(silver, rangeInt(500, 1800, rng));
      silver -= toll;
      encounterMsg = ` ด่านตรวจทหารเรียกเก็บค่าผ่านทางเพิ่ม ${formatCurrency(toll, { compact: true })}`;
      tone = 'neutral';
    } else {
      // Wandering master encounter!
      stats = clampStats({ ...stats, martial: stats.martial + 4, intellect: stats.intellect + 2 });
      encounterMsg = ' บังเอิญพบยอดฝีมือพเนจรกลางโรงเตี๊ยม ชี้แนะเคล็ดวิชาให้จนฝีมือรุดหน้า!';
    }
  }

  // Regional climate illness risk
  if (targetRegion === 'northern_frontier' && state.character.age >= 12 && rng() < 0.14) {
    conditions = addConditionIfAbsent(conditions, 'frost_fever', 'อากาศหนาวเหน็บด่านเหนือ');
    encounterMsg += ' ความเย็นยะเยือกทำให้ล้มป่วยด้วยไข้หนาวแดนเหนือ!';
    tone = 'bad';
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'travel_region'),
    silver,
    stats,
    character: {
      ...state.character,
      regionId: targetRegion,
      yearsInCurrentRegion: 0,
      conditions,
    },
  };

  return okResult(
    next,
    `เดินทางสู่${region.name} (จ่ายค่าเดินทาง ${formatCurrency(cost, { compact: true })})${encounterMsg}`,
    'travel',
    `เยือน${region.shortTitle}`,
    tone,
    rng,
  );
}

export function getCaravanEscortCost(regionId: RegionId): Currency {
  const hazard = REGIONS[regionId]?.hazardLevel ?? 20;
  return Math.round(1200 + hazard * 30);
}

export function getRegionGoodsTrend(
  state: Pick<GameState, 'dynasty' | 'marketRumors'>,
  regionId: RegionId,
  goodsId: GoodsId,
): 'cheap' | 'normal' | 'expensive' {
  const base = GOODS_DEFS[goodsId].basePrice;
  const eraMod = 0.75 + state.dynasty.grainPriceMod * 0.25;
  const normalizedBase = Math.max(1, base * eraMod);
  const price = getRegionMarketPrice(state, regionId, goodsId);
  const ratio = price / normalizedBase;
  if (ratio <= 0.88) return 'cheap';
  if (ratio >= 1.15) return 'expensive';
  return 'normal';
}

export function getBestSellRegions(
  state: Pick<GameState, 'dynasty' | 'marketRumors'>,
  goodsId: GoodsId,
): { regionId: RegionId; price: Currency; trend: 'cheap' | 'normal' | 'expensive' }[] {
  const ids = Object.keys(REGIONS) as RegionId[];
  return ids
    .map((regionId) => ({
      regionId,
      price: getRegionMarketPrice(state, regionId, goodsId),
      trend: getRegionGoodsTrend(state, regionId, goodsId),
    }))
    .sort((a, b) => b.price - a.price);
}

export function startCaravanHaggle(
  state: GameState,
  targetRegion: RegionId,
  goodsId: GoodsId,
  mode: 'buy' | 'sell',
  quantity: number,
  rng: RngFn = Math.random,
  options?: { escort?: boolean },
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'caravan_haggle');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยออกกองคาราวาน (${gate.reason})`);
  if (getActivityRemaining(state, 'caravan') < 1) {
    return fail(state, 'ปีนี้เจ้าออกกองคาราวานครบโควตาแล้ว ลองปีหน้า');
  }
  const qty = Math.max(1, Math.min(20, Math.round(quantity)));

  if (mode === 'sell') {
    const owned = state.cargo.find((c) => c.goodsId === goodsId);
    if (!owned || owned.quantity < qty) {
      return fail(state, 'สินค้าชนิดนี้ในกองคาราวานมีไม่เพียงพอ');
    }
  }

  const escortFee = options?.escort ? getCaravanEscortCost(targetRegion) : 0;
  const travelFee =
    (targetRegion === state.character.regionId ? 0 : Math.round(getTravelCost(state, targetRegion) * 0.6)) +
    escortFee;
  if (state.silver < travelFee) {
    return fail(state, `ค่าคุ้มกันคาราวานไม่พอ (ต้องการ ${formatCurrency(travelFee)})`);
  }

  const marketPrice = getRegionMarketPrice(state, targetRegion, goodsId);
  const matchingRumor = state.marketRumors.find(
    (r) => r.regionId === targetRegion && r.goodsId === goodsId,
  );

  const session = startHaggleMinigame({
    goodsId,
    goodsName: GOODS_DEFS[goodsId].name,
    regionId: targetRegion,
    regionName: REGIONS[targetRegion].name,
    mode,
    quantity: qty,
    marketPrice,
    rumorHint: matchingRumor?.headline ?? 'ตลาดยามนี้ราคาเคลื่อนไหวตามกลไกอุปสงค์อุปทาน',
    escortHired: Boolean(options?.escort),
  });

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'caravan'),
    silver: state.silver - travelFee,
    activeMinigame: session,
    phase: 'minigame',
  };

  return {
    state: next,
    ok: true,
    message: `เปิดฉากต่อรอง${mode === 'buy' ? 'ซื้อ' : 'ขาย'}${GOODS_DEFS[goodsId].name} ณ ${REGIONS[targetRegion].name}${options?.escort ? ' (จ้างผู้คุ้มกันแล้ว)' : ''}`,
    tone: 'neutral',
  };
}

export function finishHaggleMinigame(
  state: GameState,
  haggle: HaggleMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  if (!haggle.finished) return fail(state, 'การต่อรองยังไม่สิ้นสุด');

  let silver = state.silver;
  let cargo = state.cargo.map((c) => ({ ...c }));
  let totalCaravans = state.character.totalCaravansCompleted;
  let msg = haggle.feedbackText;
  let tone: 'good' | 'neutral' | 'bad' = haggle.dealClosed ? 'good' : 'bad';

  let stats = state.stats;
  let banditNote = '';

  if (haggle.dealClosed) {
    const totalCost = Math.round(haggle.finalUnitPrice * haggle.quantity);
    if (haggle.mode === 'buy') {
      if (silver < totalCost) {
        return okResult(
          { ...state, activeMinigame: null, phase: 'playing' },
          `ตกลงราคาได้แต่ทรัพย์ในถุงไม่พอจ่าย ${formatCurrency(totalCost, { compact: true })}`,
          'commerce',
          'ซื้อขายคลาดเคลื่อน',
          'bad',
          rng,
        );
      }
      silver -= totalCost;
      const existing = cargo.find((c) => c.goodsId === haggle.goodsId);
      if (existing) {
        const totalQty = existing.quantity + haggle.quantity;
        existing.unitCostPaid = Math.round((existing.unitCostPaid * existing.quantity + totalCost) / totalQty);
        existing.quantity = totalQty;
      } else {
        cargo.push({ goodsId: haggle.goodsId, quantity: haggle.quantity, unitCostPaid: haggle.finalUnitPrice });
      }
      msg = `ซื้อ${haggle.goodsName} ${haggle.quantity} หน่วย สำเร็จที่ราคารวม ${formatCurrency(totalCost, { compact: true })}`;

      // Caravan bandit hazard check
      const hazard = REGIONS[haggle.regionId]?.hazardLevel ?? 20;
      const martialRelief = Math.min(0.12, state.stats.martial * 0.0012);
      const banditChance = clamp(0.14 + hazard * 0.0028 - martialRelief, 0.12, 0.34);
      if (rng() < banditChance) {
        if (haggle.escortHired) {
          banditNote = ' — ระหว่างทางพบโจรป่าดักซุ่ม ทว่าผู้คุ้มกันคาราวานขับไล่แตกกระเจิง สินค้าปลอดภัยครบถ้วน!';
        } else {
          const lossFactor = clamp(0.22 - state.stats.martial * 0.0015, 0.08, 0.22);
          const cargoItem = cargo.find((c) => c.goodsId === haggle.goodsId);
          if (cargoItem && cargoItem.quantity > 1) {
            const stolenQty = Math.max(1, Math.min(cargoItem.quantity - 1, Math.floor(haggle.quantity * lossFactor)));
            cargoItem.quantity -= stolenQty;
            banditNote = ` — ถูกโจรป่าดักปล้นกลางทาง! เสีย${haggle.goodsName} ${stolenQty} หน่วย (ควรจ้างผู้คุ้มกันคาราวาน)`;
          } else {
            const toll = Math.min(silver, Math.max(300, Math.round(totalCost * lossFactor)));
            silver = Math.max(0, silver - toll);
            banditNote = ` — ถูกโจรป่าดักรีดค่าผ่านทาง ${formatCurrency(toll, { compact: true })}! (ควรจ้างผู้คุ้มกันคาราวาน)`;
          }
          stats = clampStats({ ...stats, mind: stats.mind - 2 });
          tone = 'bad';
        }
      }
    } else {
      const existing = cargo.find((c) => c.goodsId === haggle.goodsId);
      const soldQty = existing ? Math.min(existing.quantity, haggle.quantity) : 0;
      const earned = Math.round(haggle.finalUnitPrice * soldQty);
      silver += earned;
      if (existing) {
        existing.quantity -= soldQty;
        if (existing.quantity <= 0) {
          cargo = cargo.filter((c) => c.goodsId !== haggle.goodsId);
        }
      }
      totalCaravans += 1;
      msg = `ขาย${haggle.goodsName} ${soldQty} หน่วย รับเงิน ${formatCurrency(earned, { compact: true })}!`;

      // Caravan bandit hazard check on return proceeds
      const hazard = REGIONS[haggle.regionId]?.hazardLevel ?? 20;
      const martialRelief = Math.min(0.12, state.stats.martial * 0.0012);
      const banditChance = clamp(0.14 + hazard * 0.0028 - martialRelief, 0.12, 0.34);
      if (rng() < banditChance) {
        if (haggle.escortHired) {
          banditNote = ' — ระหว่างทางกลับพบโจรป่าดักซุ่ม ทว่าผู้คุ้มกันคาราวานขับไล่ได้สิ้นซาก เงินกำไรปลอดภัย!';
        } else {
          const lossFactor = clamp(0.22 - state.stats.martial * 0.0015, 0.08, 0.22);
          const stolen = Math.min(silver, Math.max(200, Math.round(earned * lossFactor)));
          silver = Math.max(0, silver - stolen);
          banditNote = ` — ถูกโจรป่าดักปล้นระหว่างทาง! เสียเงิน ${formatCurrency(stolen, { compact: true })} (ควรจ้างผู้คุ้มกันคาราวาน)`;
          stats = clampStats({ ...stats, mind: stats.mind - 2 });
          tone = 'bad';
        }
      }
    }
  }

  const next: GameState = {
    ...state,
    silver,
    stats,
    cargo,
    character: {
      ...state.character,
      totalCaravansCompleted: totalCaravans,
    },
    activeMinigame: null,
    phase: 'playing',
  };

  return okResult(next, `${msg}${banditNote}`, 'commerce', 'สรุปการต่อรองคาราวาน', tone, rng);
}

// ==================== SELF-CULTIVATION ====================

export function studyBooks(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'study_books');
  if (!gate.unlocked) return fail(state, `อายุยังน้อยเกินไปที่จะร่ำเรียนตำรา (${gate.reason})`);
  if (getActivityRemaining(state, 'study_books') < 1) {
    return fail(state, 'ปีนี้เจ้าร่ำเรียนครบโควตาแล้ว พักสายตาแล้วค่อยเริ่มปีหน้า');
  }
  const gain = rangeInt(3, 6, rng) + (hasTraitEffect(state, TRAITS, 'eidetic_memory') ? 3 : 0);
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'study_books'),
    stats: clampStats({
      ...state.stats,
      intellect: state.stats.intellect + gain,
      mind: state.stats.mind + 2,
      reputation: state.stats.reputation + (state.character.age >= 12 ? 1 : 0),
    }),
  };
  return okResult(next, `คร่ำเคร่งอ่านคัมภีร์โบราณ ปัญญาเพิ่ม +${gain}`, 'life', 'ร่ำเรียนตำรา', 'good', rng);
}

export function practiceMartial(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'basic_body');
  if (!gate.unlocked) return fail(state, `ร่างกายยังเล็กเกินไปสำหรับฝึกยุทธ์ (${gate.reason})`);
  if (getActivityRemaining(state, 'practice_martial') < 1) {
    return fail(state, 'ปีนี้เจ้าฝึกยุทธ์ครบโควตาแล้ว พักฟื้นร่างกายก่อน');
  }
  const gain = rangeInt(3, 6, rng) + (hasTraitEffect(state, TRAITS, 'natural_meridians') ? 2 : 0);
  const qiGain = rangeInt(8, 15, rng);
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'practice_martial'),
    stats: clampStats({
      ...state.stats,
      martial: state.stats.martial + gain,
      health: state.stats.health + 2,
    }),
    jianghu: {
      ...state.jianghu,
      qiProgress: clamp(state.jianghu.qiProgress + qiGain, 0, 100),
    },
  };
  return okResult(
    next,
    `ฝึกหมัดมวยและเพลงกระบี่กลางลานดิน วรยุทธ์ +${gain}, ลมปราณคืบหน้า +${qiGain}%`,
    'jianghu',
    'ฝึกฝนยุทธ์',
    'good',
    rng,
  );
}

export function cultivateQi(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'cultivate_qi');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเดินลมปราณ (${gate.reason})`);
  if (getActivityRemaining(state, 'cultivate_qi') < 1) {
    return fail(state, 'ปีนี้เจ้าเดินลมปราณไปแล้ว ต้องรอปีหน้า');
  }

  const manual = state.jianghu.equippedTechnique ? MANUAL_MAP[state.jianghu.equippedTechnique] : null;
  const blocked = hasTraitEffect(state, TRAITS, 'blocked_meridians');
  const natural = hasTraitEffect(state, TRAITS, 'natural_meridians');
  const gain = Math.max(
    8,
    rangeInt(18, 30, rng) + (manual?.qiGainBonus ?? 0) + (natural ? 14 : 0) - (blocked ? 10 : 0),
  );

  let qiRealm = state.jianghu.qiRealm;
  let qiProgress = state.jianghu.qiProgress + gain;
  let stats = { ...state.stats };
  let conditions = [...state.character.conditions];
  let extra = '';
  let tone: 'good' | 'bad' = 'good';

  // Check Qi deviation risk for forbidden manuals
  if (manual && manual.deviationRisk > 0 && rng() < manual.deviationRisk * 0.55) {
    conditions = addConditionIfAbsent(conditions, 'qi_deviation', `ฝึก「${manual.name}」`);
    extra = ' ทว่าลมปราณคลั่งตีกลับ เกิดอาการธาตุไฟเข้าแทรก!';
    tone = 'bad';
  }

  if (qiProgress >= 100 && qiRealm < 5) {
    const nextRealm = (qiRealm + 1) as QiRealm;
    const reqMartial = QI_REALM_MAP[nextRealm]?.minMartial ?? 0;
    if (stats.martial >= reqMartial - 8) {
      qiRealm = nextRealm;
      qiProgress = 0;
      stats = clampStats({ ...stats, health: stats.health + 10, mind: stats.mind + 8, martial: stats.martial + 6 });
      extra += ` ทะลวงด่านสำเร็จ! บรรลุขั้น「${QI_REALM_MAP[nextRealm].name}」!`;
    } else {
      qiProgress = 100;
      extra += ` ปราณเต็มเปี่ยมแล้ว แต่ต้องฝึกวรยุทธ์ให้ถึง ${reqMartial - 8} เพื่อทะลวงขั้นถัดไป`;
    }
  } else {
    qiProgress = Math.min(100, qiProgress);
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'cultivate_qi'),
    stats,
    character: { ...state.character, conditions },
    jianghu: { ...state.jianghu, qiRealm, qiProgress },
  };
  return okResult(next, `นั่งสมาธิเดินลมปราณ (+${gain}%)${extra}`, 'jianghu', 'เดินลมปราณ', tone, rng);
}

export function equipManual(state: GameState, manualId: string): ActionResult {
  if (!state.jianghu.techniques.includes(manualId) || !MANUAL_MAP[manualId]) {
    return fail(state, 'เจ้ายังมิได้ครอบครองเคล็ดวิชานี้');
  }
  return {
    state: {
      ...state,
      jianghu: { ...state.jianghu, equippedTechnique: manualId },
    },
    ok: true,
    message: `สวมใส่เคล็ดวิชา「${MANUAL_MAP[manualId].name}」แล้ว`,
    tone: 'good',
  };
}

export function learnManual(state: GameState, manualId: string, rng: RngFn = Math.random): ActionResult {
  const manual = MANUAL_MAP[manualId];
  if (!manual) return fail(state, 'ไม่พบเคล็ดวิชาดังกล่าว');
  if (state.jianghu.techniques.includes(manualId)) return fail(state, 'เจ้าเรียนรู้วิชานี้แล้ว');
  if (getActivityRemaining(state, 'learn_manual') < 1) {
    return fail(state, 'ปีนี้เจ้าศึกษาเคล็ดวิชาใหม่ครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.jianghu.qiRealm < manual.minQiRealm) {
    return fail(state, `ต้องมีลมปราณขั้น「${QI_REALM_MAP[manual.minQiRealm].name}」ขึ้นไป`);
  }
  if (state.silver < manual.price) {
    return fail(state, `ทรัพย์ไม่พอซื้อตำรา (ต้องการ ${formatCurrency(manual.price, { compact: true })})`);
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'learn_manual'),
    silver: state.silver - manual.price,
    stats: clampStats({ ...state.stats, martial: state.stats.martial + manual.martialBonus }),
    jianghu: {
      ...state.jianghu,
      techniques: [...state.jianghu.techniques, manualId],
      equippedTechnique: state.jianghu.equippedTechnique ?? manualId,
    },
  };
  return okResult(
    next,
    `สำเร็จเคล็ดวิชา「${manual.name}」 วรยุทธ์เพิ่ม +${manual.martialBonus}!`,
    'jianghu',
    'บรรลุวิชาใหม่',
    'good',
    rng,
  );
}

// ==================== COURT, EXAM, PALACE & DISGUISE ====================

const EXAM_RANK_ORDER: Record<ExamRank, number> = {
  none: 0,
  tongsheng: 1,
  xiucai: 2,
  juren: 3,
  jinshi: 4,
  tanhua: 5,
  bangyan: 6,
  zhuangyuan: 7,
};

function promoteExamRank(current: ExamRank, next: ExamRank): ExamRank {
  return EXAM_RANK_ORDER[next] > EXAM_RANK_ORDER[current] ? next : current;
}

export function getExamStageLevel(rank: ExamRank): number {
  if (rank === 'none' || rank === 'tongsheng') return 0;
  if (rank === 'xiucai') return 1;
  if (rank === 'juren') return 2;
  return 3;
}

export function startImperialExam(
  state: GameState,
  tier: 'county' | 'provincial' | 'palace',
  rng: RngFn = Math.random,
): ActionResult {
  const stageLevel = getExamStageLevel(state.court.examRank);
  if (state.character.age < 12) return fail(state, 'อายุยังน้อยเกินกว่าจะเข้าห้องสอบเคอจวี่ (เปิดเมื่ออายุ 12 ปี)');
  if (tier === 'provincial') {
    if (stageLevel < 1) return fail(state, 'ต้องสอบระดับอำเภอ (ซิ่วไฉ) ให้ผ่านก่อนจึงลงสอบระดับมณฑลได้');
    if (state.character.age < 14) return fail(state, 'การสอบระดับมณฑลเปิดเมื่ออายุ 14 ปี');
  }
  if (tier === 'palace') {
    if (stageLevel < 2) return fail(state, 'ต้องสอบระดับมณฑล (จวี่เหริน) ให้ผ่านก่อนจึงลงสอบหน้าพระพักตร์ได้');
    if (state.character.age < 16) return fail(state, 'การสอบหน้าพระพักตร์เปิดเมื่ออายุ 16 ปี');
  }
  if (state.character.gender === 'female' && !state.court.disguisedAsMale) {
    return fail(state, 'ตามกฎราชวงศ์ สตรีมิอาจเข้าสอบตรงๆ ต้องปลอมตัวเป็นชายเสียก่อน!');
  }
  if (getActivityRemaining(state, 'exam') < 1 || state.court.lastExamYear === state.dynasty.yearNumber) {
    return fail(state, 'ปีนี้เจ้าเข้าสอบไปแล้ว ต้องรอปีหน้า');
  }
  const bonusHints =
    (hasTraitEffect(state, TRAITS, 'eidetic_memory') ? 1 : 0) +
    getQiRealmHintBonus(state.jianghu.qiRealm);
  const session = startExamMinigame({
    tier,
    questionPool: EXAM_QUESTIONS,
    intellect: state.stats.intellect,
    bonusHints,
    rng,
  });
  return {
    state: {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'exam'),
      court: { ...state.court, lastExamYear: state.dynasty.yearNumber },
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: `ก้าวเข้าสู่${session.title}!`,
    tone: 'neutral',
  };
}

export function finishExamMinigame(
  state: GameState,
  exam: ExamMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  if (!exam.finished) return fail(state, 'ยังทำข้อสอบไม่ครบ');

  const court = { ...state.court };
  let stats = { ...state.stats };
  let silver = state.silver;
  let totalExams = state.character.totalExamsPassed;
  let clanPrestige = state.clanPrestige;

  if (exam.passed) {
    totalExams += 1;
    clanPrestige = clamp(clanPrestige + 8, 0, 100);
    if (exam.tier === 'county') {
      court.examRank = promoteExamRank(court.examRank, 'xiucai');
      silver += 6000;
      stats = clampStats({ ...stats, reputation: stats.reputation + 15, mind: stats.mind + 12 });
    } else if (exam.tier === 'provincial') {
      court.examRank = promoteExamRank(court.examRank, 'juren');
      silver += 15000;
      stats = clampStats({ ...stats, reputation: stats.reputation + 24, mind: stats.mind + 16 });
      if (court.officeRank === 0) {
        court.officeRank = 9;
        court.track = 'civil';
        court.officeTitle = CIVIL_RANKS[0].title;
      }
    } else {
      if (exam.correctCount === 5) {
        court.examRank = promoteExamRank(court.examRank, 'zhuangyuan');
        if (court.officeRank === 0 || court.officeRank > 6) {
          court.officeRank = 6;
          court.track = 'civil';
          court.officeTitle = CIVIL_RANKS.find((r) => r.rank === 6)?.title ?? CIVIL_RANKS[0].title;
        }
        silver += 45000;
      } else {
        court.examRank = promoteExamRank(court.examRank, 'jinshi');
        if (court.officeRank === 0 || court.officeRank > 7) {
          court.officeRank = 7;
          court.track = 'civil';
          court.officeTitle = CIVIL_RANKS.find((r) => r.rank === 7)?.title ?? CIVIL_RANKS[0].title;
        }
        silver += 25000;
      }
      stats = clampStats({ ...stats, reputation: stats.reputation + 35, mind: stats.mind + 22 });
    }
    if (court.disguisedAsMale) {
      court.disguiseRisk = clamp(court.disguiseRisk + 10, 0, 100);
    }
  } else {
    stats = clampStats({ ...stats, mind: stats.mind - 8 });
  }

  const next: GameState = {
    ...state,
    silver,
    stats,
    clanPrestige,
    court,
    character: { ...state.character, totalExamsPassed: totalExams },
    activeMinigame: null,
    phase: 'playing',
  };

  return okResult(
    next,
    exam.feedbackText,
    'court',
    exam.passed ? 'ประกาศผลสอบเคอจวี่' : 'พลาดหวังจากสนามสอบ',
    exam.passed ? 'good' : 'bad',
    rng,
  );
}

export function resolveAnnualCourtCase(
  state: GameState,
  optionId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const c = state.court.annualCase;
  if (!c || state.court.annualCaseResolved) return fail(state, 'ปีนี้ไม่มีคดีความค้างพิจารณา');
  const opt = c.options.find((o) => o.id === optionId);
  if (!opt) return fail(state, 'ไม่พบคำตัดสินที่เลือก');

  const court = {
    ...state.court,
    merit: Math.max(0, state.court.merit + opt.meritDelta),
    emperorFavor: clamp(state.court.emperorFavor + opt.favorDelta, 0, 100),
    corruption: clamp(state.court.corruption + opt.corruptionDelta, 0, 100),
    annualCaseResolved: true,
  };
  const silver = Math.max(0, state.silver + opt.silverDelta);
  const stats = clampStats({
    ...state.stats,
    karma: state.stats.karma + opt.karmaDelta,
    reputation: state.stats.reputation + opt.reputationDelta,
  });

  // Auto-promote when merit threshold is reached
  const rankList = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
  let promoMsg = '';
  const idx = rankList.findIndex((r) => r.rank === court.officeRank);
  if (idx >= 0 && idx < rankList.length - 1 && court.merit >= rankList[idx + 1].requiredMerit) {
    court.officeRank = rankList[idx + 1].rank;
    court.officeTitle = rankList[idx + 1].title;
    promoMsg = ` โปรดเกล้าฯ เลื่อนขั้นเป็น「${court.officeTitle}」!`;
  }

  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'court_case'), silver, stats, court },
    `ตัดสิน「${c.title}」: ${opt.label} (${opt.flavor})${promoMsg}`,
    'court',
    'พิจารณาคดีประจำปี',
    opt.corruptionDelta > 0 ? 'neutral' : 'good',
    rng,
  );
}

export function submitMemorial(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.court.officeRank === 0) return fail(state, 'ต้องรับราชการเสียก่อนจึงจะถวายฎีกาได้');
  if (getActivityRemaining(state, 'memorial') < 1) {
    return fail(state, 'ปีนี้เจ้าถวายฎีกาไปแล้ว ลองปีหน้า');
  }

  const success = state.stats.intellect >= 40 || rng() < 0.65;
  const meritGain = success ? rangeInt(8, 16, rng) : 2;
  const favorGain = success ? rangeInt(4, 9, rng) : -4;
  const court = {
    ...state.court,
    merit: state.court.merit + meritGain,
    emperorFavor: clamp(state.court.emperorFavor + favorGain, 0, 100),
    memorialsSubmitted: state.court.memorialsSubmitted + 1,
  };
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'memorial'), court },
    success
      ? `ฎีกาของเจ้าถูกใจองค์จักรพรรดิ! ผลงาน +${meritGain}, ความโปรดปราน +${favorGain}`
      : 'ฎีกาถูกฝ่ายตรงข้ามติติงกลางท้องพระโรง',
    'court',
    'ถวายฎีกา',
    success ? 'good' : 'bad',
    rng,
  );
}

export function takeFactionSide(state: GameState, faction: CourtFaction): ActionResult {
  if (state.court.officeRank === 0) return fail(state, 'ต้องเป็นขุนนางก่อนจึงเลือกขั้วอำนาจได้');
  const nextStanding = {
    ...state.court.factionStanding,
    [faction]: clamp((state.court.factionStanding[faction] ?? 0) + 12, -100, 100),
  };
  return {
    state: {
      ...state,
      court: { ...state.court, faction, factionStanding: nextStanding },
    },
    ok: true,
    message: 'เปลี่ยนขั้วอำนาจในราชสำนักเรียบร้อยแล้ว',
    tone: 'neutral',
  };
}

export function frameRivalInCourt(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.court.officeRank === 0) return fail(state, 'ต้องรับราชการจึงจะเดินเกมการเมืองได้');
  if (getActivityRemaining(state, 'frame_rival') < 1) {
    return fail(state, 'ปีนี้เจ้าเดินแผนใส่ร้ายคู่แข่งไปแล้ว ลองปีหน้า');
  }
  const success = state.stats.intellect + state.stats.charisma >= 95 || rng() < 0.58;
  const court = {
    ...state.court,
    merit: state.court.merit + (success ? 18 : 0),
    investigationRisk: clamp(state.court.investigationRisk + (success ? 8 : 22), 0, 100),
    rivalsFramed: state.court.rivalsFramed + (success ? 1 : 0),
  };
  const stats = clampStats({
    ...state.stats,
    karma: state.stats.karma - 14,
    reputation: state.stats.reputation + (success ? 4 : -15),
  });
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'frame_rival'), court, stats },
    success
      ? 'ใส่ร้ายศัตรูทางการเมืองสำเร็จ! ผลงาน +18 แต่กรรมหนักและเสี่ยงถูกจับตา'
      : 'แผนการรั่วไหล ถูกศัตรูย้อนศร ความเสี่ยงถูกสอบสวนพุ่งสูง!',
    'court',
    'เกมการเมืองท้องพระโรง',
    success ? 'neutral' : 'bad',
    rng,
  );
}

export function bribeOfficials(
  state: GameState,
  amount: Currency,
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'bribe') < 1) {
    return fail(state, 'ปีนี้เจ้าส่งสินบนปิดปากไปแล้ว หากทำถี่เกินไปจะถูกจับผิดได้');
  }
  const safeAmt = Math.max(2000, Math.round(amount));
  if (state.silver < safeAmt) return fail(state, 'ทรัพย์สินไม่พอจ่ายสินบนปิดปาก');
  const reduction = Math.round(safeAmt / 500);
  const court = {
    ...state.court,
    investigationRisk: clamp(state.court.investigationRisk - reduction, 0, 100),
    disguiseRisk: clamp(state.court.disguiseRisk - Math.round(reduction * 0.8), 0, 100),
    executionWarning: safeAmt >= 25000 ? false : state.court.executionWarning,
    underInvestigation: state.court.investigationRisk - reduction >= 55,
  };
  const stats = clampStats({ ...state.stats, karma: state.stats.karma - 6 });
  const character = { ...state.character, totalBribesPaid: state.character.totalBribesPaid + safeAmt };
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'bribe'), silver: state.silver - safeAmt, court, stats, character },
    `ส่งตั๋วเงิน ${formatCurrency(safeAmt, { compact: true })} เข้าหลังจวน ลดความเสี่ยงคดีความและปิดปากผู้คนได้ชั่วคราว`,
    'court',
    'ติดสินบนใต้โต๊ะ',
    'neutral',
    rng,
  );
}

export function enterInnerPalace(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.character.gender !== 'female') return fail(state, 'เส้นทางวังหลังสงวนไว้สำหรับตัวละครหญิง');
  if (state.court.disguisedAsMale) return fail(state, 'ต้องเปิดเผยตัวตนหญิงแท้ก่อนเข้าวังหลัง');
  if (state.character.age < 14) return fail(state, 'อายุยังน้อยเกินกว่าจะเข้าคัดเลือกนางสนม');
  if (getActivityRemaining(state, 'inner_palace') < 1) {
    return fail(state, 'ปีนี้เจ้าเข้าเฝ้าและชิงความโปรดปรานในวังหลังครบแล้ว ลองปีหน้า');
  }

  const court = { ...state.court };
  if (court.innerPalaceRank === 0) {
    court.innerPalaceRank = 1;
    court.innerPalaceTitle = INNER_PALACE_RANKS[1].title;
    court.emperorFavor = clamp(court.emperorFavor + 18, 0, 100);
    return okResult(
      { ...state, yearlyActionCounts: markActivityUsed(state, 'inner_palace'), court },
      'เจ้าผ่านการคัดเลือกเข้าวังหลวง เป็น「นางกำนัลตำหนักใน」แล้ว!',
      'court',
      'ก้าวเข้าสู่วังหลัง',
      'good',
      rng,
    );
  }

  const nextRank = court.innerPalaceRank + 1;
  if (nextRank > 4) return fail(state, 'เจ้าครองตำแหน่งสูงสุดแห่งวังหลังแล้ว');
  const target = INNER_PALACE_RANKS[nextRank];
  const favorGain = rangeInt(10, 22, rng) + Math.round(state.stats.charisma * 0.12);
  court.emperorFavor = clamp(court.emperorFavor + favorGain, 0, 100);

  if (court.emperorFavor >= target.favorReq) {
    court.innerPalaceRank = nextRank;
    court.innerPalaceTitle = target.title;
    return okResult(
      { ...state, yearlyActionCounts: markActivityUsed(state, 'inner_palace'), court },
      `องค์จักรพรรดิทรงโปรดปรานยิ่งนัก! แต่งตั้งเจ้าเป็น「${target.title}」!`,
      'court',
      'เลื่อนขั้นวังหลัง',
      'good',
      rng,
    );
  }

  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'inner_palace'), court },
    `เจ้าถวายงานปรนนิบัติอย่างละเมียดละไม ความโปรดปราน +${favorGain} (ต้องการ ${target.favorReq} เพื่อเลื่อนเป็น${target.title})`,
    'court',
    'ชิงความโปรดปราน',
    'neutral',
    rng,
  );
}

export function disguiseAsMale(state: GameState): ActionResult {
  if (state.character.gender !== 'female') return fail(state, 'ตัวละครชายไม่จำเป็นต้องปลอมตัว');
  if (state.character.age < 16) return fail(state, 'ยังไม่ถึงวัยปลอมตัวเป็นชายเข้าสอบ (เปิดเมื่ออายุ 16 ปี)');
  if (state.court.innerPalaceRank >= 1) return fail(state, 'อยู่ในวังหลังแล้วไม่อาจปลอมตัวเป็นชายได้');
  return {
    state: {
      ...state,
      character: { ...state.character, hasDisguisedBefore: true },
      court: {
        ...state.court,
        disguisedAsMale: true,
        disguiseRisk: Math.max(12, state.court.disguiseRisk),
      },
    },
    ok: true,
    message: 'รวบผมมัดจุกบัณฑิต สวมชุดชายปลอมตัวสำเร็จ! บัดนี้เจ้าเข้าสอบเคอจวี่และรับราชการได้แล้ว (ระวังความเสี่ยงความลับแตก)',
    tone: 'neutral',
  };
}

export function removeDisguise(state: GameState): ActionResult {
  return {
    state: {
      ...state,
      court: { ...state.court, disguisedAsMale: false, disguiseRisk: 0 },
    },
    ok: true,
    message: 'ถอดคราบบัณฑิตชาย กลับคืนสู่โฉมสตรีที่แท้จริงแล้ว',
    tone: 'neutral',
  };
}

// ==================== JIANGHU & SECTS ====================

export function joinSect(state: GameState, sectId: SectId, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'join_sect');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยฝากตัวเข้าสำนัก (${gate.reason})`);
  const sect = SECTS[sectId];
  if (!sect) return fail(state, 'ไม่พบสำนักยุทธ์นี้');
  if (state.jianghu.betrayedSects.includes(sectId)) return fail(state, 'สำนักนี้ไม่รับศิษย์ทรยศกลับเข้าประตูอีก!');
  if (getActivityRemaining(state, 'sect_join') < 1) {
    return fail(state, 'ปีนี้เจ้าฝากตัวเข้าสำนักไปแล้ว ลองปีหน้า');
  }
  const req = sect.entryRequirement;
  if (req.minMartial && state.stats.martial < req.minMartial) {
    return fail(state, `ต้องมีวรยุทธ์อย่างน้อย ${req.minMartial}`);
  }
  if (req.minKarma !== undefined && state.stats.karma < req.minKarma) {
    return fail(state, `ค่าธรรมะต่ำเกินเกณฑ์ (ต้องการ >= ${req.minKarma})`);
  }
  if (req.maxKarma !== undefined && state.stats.karma > req.maxKarma) {
    return fail(state, `จิตใจยังมีธรรมะมากเกินไปสำหรับสำนักนี้ (ต้องการ <= ${req.maxKarma})`);
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'sect_join'),
    jianghu: {
      ...state.jianghu,
      sectId,
      sectRank: 1,
      sectMerit: 0,
      jianghuFame: clamp(state.jianghu.jianghuFame + 8, 0, 100),
    },
  };
  return okResult(next, `คำนับฝากตัวเป็นศิษย์「${sect.name}」แล้ว!`, 'jianghu', 'เข้าสู่สำนักยุทธ์', 'good', rng);
}

export function leaveOrBetraySect(state: GameState, betray: boolean, rng: RngFn = Math.random): ActionResult {
  const sectId = state.jianghu.sectId;
  if (!sectId) return fail(state, 'เจ้าไม่ได้สังกัดสำนักใด');
  const sect = SECTS[sectId];
  const jianghu = { ...state.jianghu };
  let stats = { ...state.stats };
  if (betray) {
    jianghu.betrayedSects = Array.from(new Set([...jianghu.betrayedSects, sectId]));
    jianghu.vendettas = Array.from(new Set([...jianghu.vendettas, `vendetta_${sectId}`]));
    stats = clampStats({ ...stats, karma: stats.karma - 24, reputation: stats.reputation - 18 });
  }
  jianghu.sectId = null;
  jianghu.sectRank = 0;

  return okResult(
    { ...state, jianghu, stats },
    betray
      ? `แปรพักตร์ออกจาก「${sect.name}」! ${sect.betrayalPenaltyDesc}`
      : `อำลาสำนัก「${sect.name}」อย่างสันติ กลับสู่ชีวิตพเนจร`,
    'jianghu',
    betray ? 'ทรยศสำนัก!' : 'อำลาสำนัก',
    betray ? 'danger' : 'neutral',
    rng,
  );
}

export function challengeSectRank(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (!state.jianghu.sectId) return fail(state, 'เจ้ายังไม่ได้เข้าสังกัดสำนักยุทธ์ใด');
  if (state.jianghu.sectRank >= 5) return fail(state, 'เจ้าครองตำแหน่งเจ้าสำนักสูงสุดแล้ว');
  const oppIndex = clamp(state.jianghu.sectRank + 2, 0, DUEL_OPPONENTS.length - 1);
  const opponent = DUEL_OPPONENTS[oppIndex];
  return startDuelChallenge(state, opponent?.id, { isSectChallenge: true }, rng);
}

export function startDuelChallenge(
  state: GameState,
  opponentId?: string,
  options?: { isSectChallenge?: boolean; isVendetta?: boolean },
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'duel');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยประลองยุทธ์ (${gate.reason})`);
  const limitKey = options?.isSectChallenge ? 'sect_challenge' : 'duel';
  if (getActivityRemaining(state, limitKey) < 1) {
    return fail(
      state,
      options?.isSectChallenge
        ? 'ปีนี้เจ้าท้าชิงตำแหน่งในสำนักไปแล้ว ลองปีหน้า'
        : 'ปีนี้เจ้าประลองยุทธ์ไปแล้ว ลองปีหน้า',
    );
  }
  const tpl =
    (opponentId ? DUEL_OPPONENT_MAP[opponentId] : undefined) ??
    DUEL_OPPONENTS[Math.min(DUEL_OPPONENTS.length - 1, Math.floor(state.stats.martial / 10))];
  const manual = state.jianghu.equippedTechnique ? MANUAL_MAP[state.jianghu.equippedTechnique] : null;
  const session = startDuelMinigame({
    title: options?.isSectChallenge
      ? `ศึกประลองเลื่อนขั้นสำนัก กับ ${tpl.name}`
      : options?.isVendetta
        ? `ศึกชำระหนี้แค้น กับ ${tpl.name}`
        : `ท้าประลองยุทธ์ กับ ${tpl.name}`,
    player: createPlayerDuelFighter(state, manual),
    opponent: {
      name: tpl.name,
      title: tpl.title,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      qi: tpl.maxQi,
      maxQi: tpl.maxQi,
      attack: Math.round(12 + tpl.martial * 0.42 + tpl.qiRealm * 5),
      defense: Math.round(8 + tpl.martial * 0.24 + tpl.qiRealm * 3),
      qiRealm: tpl.qiRealm,
      techniqueName: null,
      appearance: randomAppearance('male', undefined, rng),
    },
    opponentId: tpl.id,
    rewardSilver: tpl.rewardSilver,
    rewardFame: tpl.rewardFame,
    isSectChallenge: options?.isSectChallenge,
    isVendetta: options?.isVendetta,
  });

  return {
    state: {
      ...state,
      yearlyActionCounts: markActivityUsed(state, options?.isSectChallenge ? 'sect_challenge' : 'duel'),
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: `เปิดฉากประลองกับ${tpl.name}!`,
    tone: 'neutral',
  };
}

export function finishDuelMinigame(
  state: GameState,
  duel: DuelMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  if (!duel.finished) return fail(state, 'การประลองยังไม่จบ');
  const jianghu = { ...state.jianghu, vendettas: [...state.jianghu.vendettas] };
  let stats = { ...state.stats };
  let silver = state.silver;
  let conditions = [...state.character.conditions];
  let totalWins = state.character.totalDuelsWon;
  let msg = duel.feedbackText;

  if (duel.victory) {
    silver += duel.rewardSilver;
    jianghu.duelWins += 1;
    totalWins += 1;
    jianghu.jianghuFame = clamp(jianghu.jianghuFame + duel.rewardFame, 0, 100);
    stats = clampStats({ ...stats, martial: stats.martial + 3, mind: stats.mind + 8 });
    if (duel.isSectChallenge && jianghu.sectId && jianghu.sectRank < 5) {
      jianghu.sectRank += 1;
      msg += ` เลื่อนตำแหน่งเป็น「${SECTS[jianghu.sectId].rankTitles[jianghu.sectRank]}」!`;
    }
    if (duel.isVendetta && jianghu.vendettas.length > 0) {
      jianghu.vendettas.shift();
      jianghu.grudgesPaid += 1;
      msg += ' ล้างหนี้แค้นลงได้หนึ่งบัญชี!';
    }
  } else {
    jianghu.duelLosses += 1;
    stats = clampStats({ ...stats, health: Math.max(8, stats.health - 12), mind: stats.mind - 6 });
    if (rng() < 0.4 && state.character.age >= 12) {
      conditions = addConditionIfAbsent(conditions, 'chronic_wound', `พ่ายแพ้${duel.opponent.name}`);
      msg += ' ทิ้งแผลเรื้อรังจากการประลองติดกาย!';
    }
  }

  return okResult(
    {
      ...state,
      silver,
      stats,
      jianghu,
      character: { ...state.character, conditions, totalDuelsWon: totalWins },
      activeMinigame: null,
      phase: 'playing',
    },
    msg,
    'jianghu',
    duel.victory ? 'ชัยชนะกลางลานประลอง' : 'พ่ายแพ้ศึกประลอง',
    duel.victory ? 'good' : 'bad',
    rng,
  );
}

export function payGrudge(state: GameState, vendettaKey?: string, rng: RngFn = Math.random): ActionResult {
  const targetKey = vendettaKey ?? state.jianghu.vendettas[0];
  if (!targetKey || !state.jianghu.vendettas.includes(targetKey)) return fail(state, 'ไม่พบหนี้แค้นนี้');
  if (getActivityRemaining(state, 'pay_grudge') < 1) {
    return fail(state, 'ปีนี้เจ้าสะสางหนี้แค้นไปแล้ว ลองปีหน้า');
  }
  const settlementCost = 15000;
  if (state.silver >= settlementCost) {
    return okResult(
      {
        ...state,
        yearlyActionCounts: markActivityUsed(state, 'pay_grudge'),
        silver: state.silver - settlementCost,
        jianghu: {
          ...state.jianghu,
          vendettas: state.jianghu.vendettas.filter((v) => v !== targetKey),
          grudgesPaid: state.jianghu.grudgesPaid + 1,
        },
      },
      `จ่ายเงินชดเชย ${formatCurrency(settlementCost, { compact: true })} สงบศึกและล้างหนี้แค้นเก่าสำเร็จ`,
      'jianghu',
      'สะสางความแค้น',
      'good',
      rng,
    );
  }
  return startDuelChallenge(state, undefined, { isVendetta: true }, rng);
}

// ==================== COMMERCE, WEALTH & GAMBLING ====================

export function openBusiness(
  state: GameState,
  type: BusinessType,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'commerce_business');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเปิดกิจการ (${gate.reason})`);
  const def = BUSINESS_DEFS[type];
  if (!def) return fail(state, 'ไม่พบกิจการประเภทนี้');
  if (getActivityRemaining(state, 'open_business') < 1) {
    return fail(state, 'ปีนี้เจ้าเปิดกิจการใหม่ครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.businesses.length >= MAX_BUSINESSES) {
    return fail(state, `ดูแลกิจการครบสูงสุด ${MAX_BUSINESSES} แห่งแล้ว แนะนำขยายระดับกิจการเดิมแทน`);
  }
  if (state.silver < def.baseCost) {
    return fail(state, `เงินทุนไม่พอเปิดกิจการ (ต้องการ ${formatCurrency(def.baseCost, { compact: true })})`);
  }
  const arch = pick(MANAGER_ARCHETYPES, rng);
  const managerName = `${pick(ANCIENT_SURNAMES, rng).th}${pick(MALE_GIVEN_NAMES, rng)}`;
  const name = pick(BUSINESS_NAME_PREFIXES[type], rng);

  const biz = {
    id: uid('biz', rng),
    type,
    name,
    regionId: state.character.regionId,
    level: 1,
    capital: def.baseCost,
    managerName,
    managerHonesty: rangeInt(arch.honestyMin, arch.honestyMax, rng),
    yearlyProfitBase: def.baseProfit,
    morale: 78,
  };

  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'open_business'),
      silver: state.silver - def.baseCost,
      businesses: [...state.businesses, biz],
    },
    `เปิดกิจการ「${name}」สำเร็จ แต่งตั้ง${managerName} (${arch.title}) เป็นผู้ดูแล`,
    'commerce',
    'ก่อตั้งกิจการใหม่',
    'good',
    rng,
  );
}

export function upgradeBusiness(
  state: GameState,
  businessId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return fail(state, 'ไม่พบกิจการ');
  const def = BUSINESS_DEFS[biz.type];
  if (biz.level >= def.maxLevel) return fail(state, 'กิจการขยายถึงระดับสูงสุดแล้ว');
  if (getActivityRemaining(state, 'upgrade_business') < 1) {
    return fail(state, 'ปีนี้เจ้าขยายกิจการครบโควตาแล้ว ลองปีหน้า');
  }
  const cost = Math.round(def.baseCost * (0.75 * biz.level));
  if (state.silver < cost) return fail(state, `เงินทุนไม่พอขยายกิจการ (ต้องการ ${formatCurrency(cost, { compact: true })})`);

  const businesses = state.businesses.map((b) =>
    b.id === businessId ? { ...b, level: b.level + 1, capital: b.capital + cost } : b,
  );
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'upgrade_business'), silver: state.silver - cost, businesses },
    `ขยายกิจการ「${biz.name}」ขึ้นเป็นระดับ ${biz.level + 1}!`,
    'commerce',
    'ขยายกิจการ',
    'good',
    rng,
  );
}

export function replaceBusinessManager(
  state: GameState,
  businessId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const fee = 3000;
  if (state.silver < fee) return fail(state, `ต้องมีเงินค่าจ้างผู้จัดการใหม่ ${formatCurrency(fee, { compact: true })}`);
  const arch = MANAGER_ARCHETYPES[0]; // Hires dependable replacement pool
  const newManager = `${pick(ANCIENT_SURNAMES, rng).th}${pick(MALE_GIVEN_NAMES, rng)}`;
  const businesses = state.businesses.map((b) =>
    b.id === businessId
      ? { ...b, managerName: newManager, managerHonesty: rangeInt(arch.honestyMin, arch.honestyMax, rng) }
      : b,
  );
  return okResult(
    { ...state, silver: state.silver - fee, businesses },
    `ปลดผู้จัดการเก่าและแต่งตั้ง${newManager}ผู้ซื่อสัตย์เข้ามาดูแลแทนแล้ว`,
    'commerce',
    'เปลี่ยนผู้จัดการกิจการ',
    'good',
    rng,
  );
}

export function sellBusiness(
  state: GameState,
  businessId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const biz = state.businesses.find((b) => b.id === businessId);
  if (!biz) return fail(state, 'ไม่พบกิจการนี้');
  const price = Math.round(biz.capital * ASSET_SELL_RATIO);
  return okResult(
    {
      ...state,
      silver: state.silver + price,
      businesses: state.businesses.filter((b) => b.id !== businessId),
    },
    `ขายกิจการ「${biz.name}」ได้รับเงินสด ${formatCurrency(price, { compact: true })} (85% ของทุน)`,
    'commerce',
    'ขายกิจการการค้า',
    'neutral',
    rng,
  );
}

export interface EnforceAssetCapsResult {
  state: GameState;
  soldBusinesses: number;
  soldProperties: number;
  payout: Currency;
}

/** Force-liquidate excess businesses (> MAX_BUSINESSES) and properties (> MAX_PROPERTIES) at 85% value. */
export function enforceAssetCaps(
  state: GameState,
  rng: RngFn = Math.random,
): EnforceAssetCapsResult {
  const overBiz = state.businesses.length > MAX_BUSINESSES;
  const overProp = state.properties.length > MAX_PROPERTIES;
  if (!overBiz && !overProp) {
    return { state, soldBusinesses: 0, soldProperties: 0, payout: 0 };
  }

  let businesses = state.businesses;
  let soldBusinesses = 0;
  let payout = 0;
  if (overBiz) {
    const sortedBiz = [...state.businesses].sort(
      (a, b) =>
        b.level - a.level ||
        b.capital - a.capital ||
        b.yearlyProfitBase - a.yearlyProfitBase,
    );
    const kept = sortedBiz.slice(0, MAX_BUSINESSES);
    const excess = sortedBiz.slice(MAX_BUSINESSES);
    soldBusinesses = excess.length;
    for (const b of excess) {
      payout += Math.round(Math.max(0, b.capital) * ASSET_SELL_RATIO);
    }
    businesses = kept;
  }

  let properties = state.properties;
  let soldProperties = 0;
  let prestigeDrop = 0;
  if (overProp) {
    const sortedProp = [...state.properties].sort(
      (a, b) => b.value - a.value || b.yearlyYield - a.yearlyYield,
    );
    const kept = sortedProp.slice(0, MAX_PROPERTIES);
    const excess = sortedProp.slice(MAX_PROPERTIES);
    soldProperties = excess.length;
    for (const p of excess) {
      payout += Math.round(Math.max(0, p.value) * ASSET_SELL_RATIO);
      prestigeDrop += PROPERTY_DEFS[p.type]?.prestigeBonus ?? 0;
    }
    properties = kept;
  }

  const parts: string[] = [];
  if (soldBusinesses > 0) parts.push(`กิจการ ${soldBusinesses} แห่ง`);
  if (soldProperties > 0) parts.push(`อสังหาฯ ${soldProperties} แห่ง`);
  const summary = `บังคับขายทรัพย์สินเกินเพดาน (${parts.join(' และ ')}) ตามกฎหมายเพดานทรัพย์สินใหม่ รับเงินสดคืน ${formatCurrency(payout, { compact: true })} (85% ของมูลค่า)`;

  const nextState: GameState = {
    ...state,
    silver: state.silver + payout,
    clanPrestige: clamp(state.clanPrestige - Math.min(prestigeDrop, 40), 0, 100),
    businesses,
    properties,
    logs: appendLog(
      state.logs,
      {
        year: state.dynasty.yearNumber,
        age: state.character.age,
        kind: 'commerce',
        title: 'บังคับขายทรัพย์สินเกินเพดาน',
        text: summary,
        tone: 'neutral',
      },
      rng,
    ),
  };

  return { state: nextState, soldBusinesses, soldProperties, payout };
}

export function liquidateExcessAssetsAction(
  state: GameState,
  rng: RngFn = Math.random,
): ActionResult {
  const res = enforceAssetCaps(state, rng);
  if (res.soldBusinesses === 0 && res.soldProperties === 0) {
    return fail(state, 'ไม่มีทรัพย์สินเกินเพดานให้บังคับขาย');
  }
  const parts: string[] = [];
  if (res.soldBusinesses > 0) parts.push(`กิจการ ${res.soldBusinesses} แห่ง`);
  if (res.soldProperties > 0) parts.push(`อสังหาฯ ${res.soldProperties} แห่ง`);
  return {
    state: finalizeAchievements(res.state),
    ok: true,
    message: `บังคับขายส่วนเกินเรียบร้อย (${parts.join(' และ ')}) รับเงินสดคืน ${formatCurrency(res.payout, { compact: true })}`,
    tone: 'neutral',
  };
}

export function buyProperty(
  state: GameState,
  type: PropertyType,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'property');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยซื้ออสังหาริมทรัพย์ (${gate.reason})`);
  const def = PROPERTY_DEFS[type];
  if (!def) return fail(state, 'ไม่พบอสังหาริมทรัพย์นี้');
  if (getActivityRemaining(state, 'buy_property') < 1) {
    return fail(state, 'ปีนี้เจ้าซื้ออสังหาริมทรัพย์ครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.properties.length >= MAX_PROPERTIES) {
    return fail(state, `ครอบครองอสังหาริมทรัพย์ครบสูงสุด ${MAX_PROPERTIES} แห่งแล้ว`);
  }
  if (state.silver < def.baseValue) {
    return fail(state, `ทรัพย์สินไม่พอซื้อ (ต้องการ ${formatCurrency(def.baseValue, { compact: true })})`);
  }
  const prop = {
    id: uid('prop', rng),
    type,
    name: `${def.name} ณ ${REGIONS[state.character.regionId].shortTitle}`,
    regionId: state.character.regionId,
    value: def.baseValue,
    yearlyYield: def.yearlyYield,
  };
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'buy_property'),
      silver: state.silver - def.baseValue,
      clanPrestige: clamp(state.clanPrestige + def.prestigeBonus, 0, 100),
      stats: clampStats({ ...state.stats, mind: state.stats.mind + def.mindBonus }),
      properties: [...state.properties, prop],
    },
    `ซื้อโฉนด「${prop.name}」สำเร็จ บารมีตระกูลเพิ่ม +${def.prestigeBonus}!`,
    'commerce',
    'ซื้ออสังหาริมทรัพย์',
    'good',
    rng,
  );
}

export function sellProperty(state: GameState, propertyId: string, rng: RngFn = Math.random): ActionResult {
  const prop = state.properties.find((p) => p.id === propertyId);
  if (!prop) return fail(state, 'ไม่พบโฉนดนี้');
  const def = PROPERTY_DEFS[prop.type];
  const prestigeDrop = def?.prestigeBonus ?? 0;
  const price = Math.round(prop.value * 0.85);
  return okResult(
    {
      ...state,
      silver: state.silver + price,
      clanPrestige: clamp(state.clanPrestige - prestigeDrop, 0, 100),
      properties: state.properties.filter((p) => p.id !== propertyId),
    },
    `ขาย「${prop.name}」ได้รับเงินสด ${formatCurrency(price, { compact: true })}${prestigeDrop > 0 ? ` (บารมีตระกูล -${prestigeDrop})` : ''}`,
    'commerce',
    'ขายอสังหาริมทรัพย์',
    'neutral',
    rng,
  );
}

export function startDiceHall(state: GameState, betAmount: Currency): ActionResult {
  const gate = checkAgeGate(state.character.age, 'dice_hall');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าโรงบ่อน (${gate.reason})`);
  if (getActivityRemaining(state, 'dice_hall') < 1) {
    return fail(state, 'ปีนี้เจ้าเข้าโรงบ่อนครบโควตาแล้ว ลองปีหน้า');
  }
  const safeBet = Math.max(500, Math.round(betAmount));
  if (state.silver < safeBet) return fail(state, 'เงินสดไม่พอวางเดิมพันในโรงบ่อน');
  const canDetect = state.stats.intellect >= 65 || hasTraitEffect(state, TRAITS, 'hawk_eye');
  const session = startDiceMinigame({ betAmount: safeBet, canDetectCheat: canDetect, availableBankroll: state.silver });
  return {
    state: {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'dice_hall'),
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: 'ก้าวเข้าสู่โรงบ่อนทอยเต๋า!',
    tone: 'neutral',
  };
}

export function startFantanHall(state: GameState, betAmount: Currency): ActionResult {
  const gate = checkAgeGate(state.character.age, 'dice_hall');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าโรงบ่อน (${gate.reason})`);
  if (getActivityRemaining(state, 'dice_hall') < 1) {
    return fail(state, 'ปีนี้เจ้าเข้าโรงบ่อนครบโควตาแล้ว ลองปีหน้า');
  }
  const safeBet = Math.max(500, Math.round(betAmount));
  if (state.silver < safeBet) return fail(state, 'เงินสดไม่พอวางเดิมพันในโรงบ่อน');
  const session = startFanTanMinigame({ betAmount: safeBet, availableBankroll: state.silver });
  return {
    state: {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'dice_hall'),
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: 'ก้าวเข้าสู่โต๊ะทายถ้วยซ่อนเม็ด (ฟานถาน)!',
    tone: 'neutral',
  };
}

export function startPaiGowHall(state: GameState, betAmount: Currency): ActionResult {
  const gate = checkAgeGate(state.character.age, 'dice_hall');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าโรงบ่อน (${gate.reason})`);
  if (getActivityRemaining(state, 'dice_hall') < 1) {
    return fail(state, 'ปีนี้เจ้าเข้าโรงบ่อนครบโควตาแล้ว ลองปีหน้า');
  }
  const safeBet = Math.max(500, Math.round(betAmount));
  if (state.silver < safeBet) return fail(state, 'เงินสดไม่พอวางเดิมพันในโรงบ่อน');
  const session = startPaiGowMinigame({ betAmount: safeBet, availableBankroll: state.silver });
  return {
    state: {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'dice_hall'),
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: 'ก้าวเข้าสู่โต๊ะไพ่แต้มจีนโบราณ!',
    tone: 'neutral',
  };
}

function finalizeGamblingSession(
  state: GameState,
  netProfit: Currency,
  caughtCheating: boolean,
  fendedOffThugs: boolean,
  arrestedBySoldiers: boolean,
  caughtDealerCheat: number,
  label: string,
  rng: RngFn,
): ActionResult {
  let next: GameState = {
    ...state,
    silver: Math.max(0, state.silver + netProfit),
    stats: clampStats({
      ...state.stats,
      health: caughtCheating && !fendedOffThugs ? state.stats.health - 10 : state.stats.health,
      reputation: caughtCheating ? state.stats.reputation - 10 : state.stats.reputation,
    }),
    character: {
      ...state.character,
      timesCheaterCaught: state.character.timesCheaterCaught + caughtDealerCheat,
    },
    activeMinigame: null,
    phase: 'playing',
  };

  let msg = `ลุกจาก${label} ผลสุทธิ ${formatCurrency(netProfit, { compact: true, signed: true })}`;
  let tone: 'good' | 'bad' | 'danger' = netProfit >= 0 ? 'good' : 'bad';

  if (caughtCheating) {
    tone = arrestedBySoldiers ? 'danger' : 'bad';
    msg += fendedOffThugs
      ? ' — ถูกจับได้ว่าแผ่ปราณโกง แต่วรยุทธ์สูงส่งจึงซัดนักเลงกระเด็นไปได้'
      : ' — ถูกจับได้ว่าแผ่ปราณโกงและถูกนักเลงประจำบ่อนรุมทำร้าย';
    if (arrestedBySoldiers) {
      const years = rangeInt(1, 3, rng);
      next = imprisonCharacter(next, years, 'โกงพนันในโรงบ่อนและขัดขืนทหาร', rng);
      msg += ` ทหารหลวงเข้าจับกุมส่งเข้าคุกหลวง ${years} ปี!`;
    }
  }

  return okResult(next, msg, 'commerce', `ออกจาก${label}`, tone, rng);
}

export function finishDiceMinigame(
  state: GameState,
  dice: DiceMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  const caughtDealer = dice.accuseResult?.includes('จับได้คาหนังคาเขา') ? 1 : 0;
  return finalizeGamblingSession(
    state,
    dice.netProfit,
    Boolean(dice.caughtCheating),
    Boolean(dice.fendedOffThugs),
    Boolean(dice.arrestedBySoldiers),
    caughtDealer,
    'โรงบ่อนทอยเต๋า',
    rng,
  );
}

export function finishFanTanMinigame(
  state: GameState,
  session: FanTanMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  return finalizeGamblingSession(
    state,
    session.netProfit,
    session.caughtCheating,
    session.fendedOffThugs,
    session.arrestedBySoldiers,
    0,
    'โต๊ะฟานถาน',
    rng,
  );
}

export function finishPaiGowMinigame(
  state: GameState,
  session: PaiGowMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  return finalizeGamblingSession(
    state,
    session.netProfit,
    session.caughtCheating,
    session.fendedOffThugs,
    session.arrestedBySoldiers,
    0,
    'โต๊ะไพ่แต้มจีน',
    rng,
  );
}

export function giveCharity(state: GameState, amount: Currency, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'charity') < 1) {
    return fail(state, 'ปีนี้เจ้าตั้งโรงทานบริจาคครบโควตาแล้ว ลองปีหน้า');
  }
  const safeAmt = Math.max(1000, Math.round(amount));
  if (state.silver < safeAmt) return fail(state, 'ทรัพย์ไม่พอทำทาน');
  const karmaGain = clamp(Math.round(safeAmt / 1500), 2, 18);
  const repGain = clamp(Math.round(safeAmt / 2000), 2, 15);
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'charity'),
      silver: state.silver - safeAmt,
      stats: clampStats({ ...state.stats, karma: state.stats.karma + karmaGain, reputation: state.stats.reputation + repGain }),
      character: { ...state.character, totalCharityGiven: state.character.totalCharityGiven + safeAmt },
    },
    `ตั้งโรงทานแจกจ่ายข้าวต้ม ${formatCurrency(safeAmt, { compact: true })} ได้กุศล +${karmaGain}, เกียรติยศ +${repGain}`,
    'life',
    'บริจาคช่วยราษฎร',
    'good',
    rng,
  );
}

// ==================== HEALTH & HEALING ====================

export function treatCondition(
  state: GameState,
  conditionId: ConditionId,
  method: 'physician' | 'herbal' | 'qi_detox',
  rng: RngFn = Math.random,
): ActionResult {
  const cond = state.character.conditions.find((c) => c.id === conditionId);
  if (!cond) return fail(state, 'เจ้าไม่ได้ป่วยด้วยอาการนี้');
  const def = ILLNESSES[conditionId];
  if (!def.cureMethods.includes(method)) return fail(state, 'วิธีนี้ไม่อาจรักษาอาการดังกล่าวได้');

  let cost = 0;
  if (method === 'physician') cost = def.physicianCost;
  if (method === 'herbal') cost = def.herbalCost;
  if (method === 'qi_detox' && state.jianghu.qiRealm < def.qiMinRealm) {
    return fail(state, `ต้องมีลมปราณขั้น「${QI_REALM_MAP[def.qiMinRealm].name}」ขึ้นไป`);
  }
  if (state.silver < cost) {
    return fail(state, `ทรัพย์ไม่พอค่ารักษา (ต้องการ ${formatCurrency(cost, { compact: true })})`);
  }

  const next: GameState = {
    ...state,
    silver: state.silver - cost,
    stats: clampStats({ ...state.stats, health: state.stats.health + 12, mind: state.stats.mind + 6 }),
    character: {
      ...state.character,
      conditions: state.character.conditions.filter((c) => c.id !== conditionId),
    },
  };
  const label = method === 'physician' ? 'หมอเทวดารักษา' : method === 'herbal' ? 'ดื่มยาสมุนไพร' : 'เดินลมปราณขับพิษ';
  return okResult(next, `${label}สำเร็จ! อาการ「${cond.name}」หายขาดแล้ว`, 'health', 'บำบัดโรคภัย', 'good', rng);
}

// ==================== CLAN, MARRIAGE, CHILDREN & WILL ====================

export function marryOrTakeConcubine(
  state: GameState,
  asConcubine = false,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 16) return fail(state, 'อายุยังน้อยเกินกว่าจะออกเรือน');
  const partnerLimitKey = asConcubine ? 'concubine' : 'marry';
  if (getActivityRemaining(state, partnerLimitKey) < 1) {
    return fail(
      state,
      asConcubine
        ? 'ปีนี้เจ้ารับภรรยารองเข้าเรือนไปแล้ว ลองปีหน้า'
        : 'ปีนี้เจ้าจัดพิธีมงคลวิวาห์ไปแล้ว ลองปีหน้า',
    );
  }
  const hasSpouse = state.npcs.some((n) => n.alive && n.relation === 'spouse');
  if (!asConcubine && hasSpouse) return fail(state, 'เจ้ามีคู่ครองเอกอยู่แล้ว');
  if (asConcubine && !hasSpouse) return fail(state, 'ต้องแต่งคู่ครองเอกก่อนจึงรับภรรยารองได้');
  const cost = asConcubine ? 8000 : 5000;
  if (state.silver < cost) return fail(state, `ค่าสินสอดไม่พอ (ต้องการ ${formatCurrency(cost, { compact: true })})`);

  const partnerGender: Gender = state.character.gender === 'male' ? 'female' : 'male';
  const name = `${pick(ANCIENT_SURNAMES, rng).th}${pick(
    partnerGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES,
    rng,
  )}`;

  const npcs = state.npcs.map((n) => {
    if (asConcubine && n.alive && (n.relation === 'spouse' || n.relation === 'concubine')) {
      return {
        ...n,
        jealousy: clamp((n.jealousy ?? 0) + 28, 0, 100),
        affinity: clamp(n.affinity - 10, -100, 100),
        memoryFlags: Array.from(new Set([...n.memoryFlags, 'jealous_feud'])),
      };
    }
    return n;
  });

  const newPartner: NpcPerson = {
    id: uid('npc', rng),
    name,
    gender: partnerGender,
    relation: asConcubine ? 'concubine' : 'spouse',
    age: Math.max(16, state.character.age + rangeInt(-5, 3, rng)),
    alive: true,
    affinity: rangeInt(55, 82, rng),
    jealousy: asConcubine ? 35 : 0,
    stats: { health: 75, intellect: rangeInt(45, 78, rng), charisma: rangeInt(55, 88, rng), martial: rangeInt(15, 45, rng) },
    roleTitle: asConcubine ? 'ภรรยารองเรือนหลัง' : partnerGender === 'female' ? 'ภรรยาเอก' : 'สามีคู่ชีวิต',
    traits: [],
    memoryFlags: asConcubine ? ['jealous_feud'] : ['arranged_marriage'],
    appearance: randomAppearance(partnerGender, undefined, rng),
    regionId: state.character.regionId,
    isPrimarySpouse: !asConcubine,
  };

  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, partnerLimitKey),
      silver: state.silver - cost,
      npcs: [...npcs, newPartner],
      clanPrestige: clamp(state.clanPrestige + (asConcubine ? 1 : 4), 0, 100),
    },
    asConcubine
      ? `รับ${name}เข้าเป็นภรรยารองเรือนหลังสำเร็จ (ระวังไฟหึงหวงในจวน!)`
      : `เข้าพิธีวิวาห์กับ${name} อย่างสมเกียรติ`,
    'clan',
    asConcubine ? 'รับภรรยารอง' : 'เกี้ยวมงคลวิวาห์',
    'good',
    rng,
  );
}

export function tryHaveChild(
  state: GameState,
  rng: RngFn = Math.random,
  partnerId?: string,
): ActionResult {
  if (getActivityRemaining(state, 'have_child') < 1) {
    return fail(state, 'ปีนี้เจ้ามีข่าวดีเรื่องทายาทไปแล้ว ลองปีหน้า');
  }
  const partner = partnerId
    ? state.npcs.find(
        (n) =>
          n.alive &&
          n.id === partnerId &&
          (n.relation === 'spouse' || n.relation === 'concubine'),
      )
    : state.npcs.find(
        (n) => n.alive && (n.relation === 'spouse' || n.relation === 'concubine'),
      );
  if (!partner) return fail(state, 'ต้องมีคู่ครองหรือภรรยารองก่อน');
  if (partner.pregnant) {
    return fail(state, `「${partner.name}」กำลังตั้งครรภ์อยู่แล้ว (ทายาทจะคลอดในปีหน้า)`);
  }
  const canConceive = state.character.age >= 18 && partner.age <= 44;
  const chance = canConceive
    ? partner.age <= 25
      ? 0.36
      : partner.age <= 32
        ? 0.28
        : partner.age <= 38
          ? 0.2
          : 0.1
    : 0;
  const becamePregnant = canConceive && rng() < chance;
  const nextNpcs = becamePregnant
    ? state.npcs.map((n) => (n.id === partner.id ? { ...n, pregnant: true } : n))
    : state.npcs;
  const story = `เจ้าและ「${partner.name}」ใช้ค่ำคืนแห่งความผูกพันร่วมกันเพื่อหวังสืบสกุล${state.familyName}`;
  const statusLine = becamePregnant
    ? 'ผลการตั้งครรภ์: ตั้งท้องแล้ว! (ทายาทจะคลอดในปีหน้า)'
    : 'ผลการตั้งครรภ์: ไม่ตั้งท้องในครั้งนี้';
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'have_child'),
      npcs: nextNpcs,
    },
    `${story}\n\n${statusLine}`,
    'clan',
    becamePregnant ? 'ตั้งครรภ์ทายาทแล้ว!' : 'สานสายใยสืบสกุล',
    'good',
    rng,
  );
}

export function educateChild(
  state: GameState,
  childId: string,
  focus: 'intellect' | 'martial' | 'charisma',
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'educate_child') < 1) {
    return fail(state, 'ปีนี้เจ้าอบรมสั่งสอนทายาทไปแล้ว ลองปีหน้า');
  }
  const fee = 2000;
  if (state.silver < fee) return fail(state, `ค่าจ้างครูไม่พอ (ต้องการ ${formatCurrency(fee, { compact: true })})`);
  const npcs = state.npcs.map((n) => {
    if (n.id !== childId) return n;
    return {
      ...n,
      affinity: clamp(n.affinity + 8, -100, 100),
      stats: { ...n.stats, [focus]: clamp(n.stats[focus] + rangeInt(5, 10, rng), 0, 100) },
      memoryFlags: Array.from(new Set([...n.memoryFlags, 'nurtured_well'])),
    };
  });
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'educate_child'), silver: state.silver - fee, npcs, stats: clampStats({ ...state.stats, filial: state.stats.filial + 2 }) },
    'ส่งบุตรร่ำเรียนกับอาจารย์ผู้ทรงคุณวุฒิ ความสัมพันธ์แน่นแฟ้นขึ้น',
    'clan',
    'อบรมสั่งสอนทายาท',
    'good',
    rng,
  );
}

export function disciplineChild(state: GameState, childId: string, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'discipline_child') < 1) {
    return fail(state, 'ปีนี้เจ้ากวดขันทายาทไปแล้ว ลองปีหน้า');
  }
  const npcs = state.npcs.map((n) => {
    if (n.id !== childId) return n;
    return {
      ...n,
      affinity: clamp(n.affinity - 6, -100, 100),
      stats: { ...n.stats, intellect: clamp(n.stats.intellect + 6, 0, 100), martial: clamp(n.stats.martial + 4, 0, 100) },
      memoryFlags: Array.from(new Set([...n.memoryFlags, 'strict_discipline'])),
    };
  });
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'discipline_child'), npcs },
    'อบรมบุตรด้วยไม้เรียวและกฎตระกูลอย่างเข้มงวด',
    'clan',
    'กวดขันทายาท',
    'neutral',
    rng,
  );
}

export function setWillShares(
  state: GameState,
  shares: Record<string, number>,
  primaryHeirId?: string,
): ActionResult {
  let npcs = state.npcs.map((n) => {
    if (!n.alive || n.relation !== 'child') return n;
    const raw = shares[n.id];
    const nextShare = raw !== undefined ? Math.max(0, Math.round(raw)) : n.heirShare ?? 0;
    const isHeir = primaryHeirId ? n.id === primaryHeirId : n.isHeir;
    const flags = new Set(n.memoryFlags);
    if (nextShare === 0) {
      flags.add('disinherited');
      flags.delete('favored_heir');
    } else if (isHeir) {
      flags.add('favored_heir');
      flags.delete('disinherited');
    }
    return { ...n, heirShare: nextShare, isHeir, memoryFlags: Array.from(flags) };
  });
  npcs = normalizeWillShares(npcs);
  return {
    state: { ...state, npcs },
    ok: true,
    message: 'สลักพินัยกรรมแบ่งสัดส่วนมรดกเรียบร้อยแล้ว (ทายาทที่ถูกตัดส่วนแบ่งอาจเคียดแค้นกลายเป็นคู่ปรับ!)',
    tone: 'neutral',
  };
}

export function reconcileHousehold(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'reconcile') < 1) {
    return fail(state, 'ปีนี้เจ้าจัดเลี้ยงน้ำชาปรองดองเรือนในไปแล้ว ลองปีหน้า');
  }
  const npcs = state.npcs.map((n) => {
    if (!n.alive || (n.relation !== 'spouse' && n.relation !== 'concubine' && n.relation !== 'child')) return n;
    return {
      ...n,
      affinity: clamp(n.affinity + 10, -100, 100),
      jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 25, 0, 100) : n.jealousy,
      memoryFlags: Array.from(new Set([...n.memoryFlags, 'reconciled'])),
    };
  });
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'reconcile'), npcs, stats: clampStats({ ...state.stats, mind: state.stats.mind + 6 }) },
    'จัดเลี้ยงน้ำชารวมครอบครัว ไกล่เกลี่ยความบาดหมางในเรือนหลังให้คลี่คลายลง',
    'clan',
    'ปรองดองเรือนใน',
    'good',
    rng,
  );
}

export function sendGiftToNpc(
  state: GameState,
  npcId: string,
  amount: Currency,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 6) {
    return fail(state, 'เจ้ายังเล็กเกินกว่าจะเลือกซื้อของกำนัลด้วยตนเอง (เปิดเมื่ออายุ 6 ปี)');
  }
  if (getActivityRemaining(state, 'send_gift') < 1) {
    return fail(state, 'ปีนี้เจ้ามอบของกำนัลครบโควตาแล้ว ลองปีหน้า');
  }
  const safeAmt = Math.max(1000, Math.round(amount));
  if (state.silver < safeAmt) return fail(state, 'ทรัพย์สินไม่พอซื้อของกำนัล');
  const npcs = state.npcs.map((n) => {
    if (n.id !== npcId) return n;
    return {
      ...n,
      affinity: clamp(n.affinity + clamp(Math.round(safeAmt / 400), 6, 28), -100, 100),
      jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 18, 0, 100) : n.jealousy,
      memoryFlags: Array.from(new Set([...n.memoryFlags, 'gifted_treasure'])),
    };
  });
  return okResult(
    { ...state, yearlyActionCounts: markActivityUsed(state, 'send_gift'), silver: state.silver - safeAmt, npcs },
    `มอบของกำนัลมูลค่า ${formatCurrency(safeAmt, { compact: true })} ผูกไมตรีแน่นแฟ้นยิ่งขึ้น`,
    'clan',
    'มอบของกำนัล',
    'good',
    rng,
  );
}

// ==================== UNDERWORLD & REBELLION ====================

export function joinUnderworld(
  state: GameState,
  role: UnderworldState['role'],
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'underworld');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าสายนอกคอก (${gate.reason})`);
  if (role === 'none') return fail(state, 'เลือกเส้นทางใต้ดินให้ชัดเจน');
  if (getActivityRemaining(state, 'underworld_action') < 1) {
    return fail(state, 'ปีนี้เจ้าเคลื่อนไหวในโลกใต้ดินไปแล้ว ลองปีหน้า');
  }
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'underworld_action'),
      underworld: { ...state.underworld, role, notoriety: clamp(state.underworld.notoriety + 12, 0, 100) },
      stats: clampStats({ ...state.stats, karma: state.stats.karma - (role === 'beggar_guild' ? 0 : 12) }),
    },
    'ก้าวเข้าสู่โลกใต้ดิน เงามืดของยุทธภพได้เปิดทางให้เจ้าแล้ว',
    'underworld',
    'เข้าสู่สายมืด',
    'neutral',
    rng,
  );
}

export function recruitFollowers(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'recruit_followers') < 1) {
    return fail(state, 'ปีนี้เจ้าซ่องสุมกำลังพลไปแล้ว ลองปีหน้า');
  }
  const cost = 5000;
  if (state.silver < cost) return fail(state, `ต้องมีเงินปลุกระดมพล ${formatCurrency(cost, { compact: true })}`);
  const gained = rangeInt(40, 90, rng) + Math.round(state.stats.charisma * 0.8);
  const inOffice = state.court.officeRank !== 0 && state.underworld.rebellionStage !== 'crowned';
  const nextRisk = inOffice ? clamp(state.court.investigationRisk + 14, 0, 100) : state.court.investigationRisk;
  const court = inOffice
    ? {
        ...state.court,
        emperorFavor: clamp(state.court.emperorFavor - 12, 0, 100),
        investigationRisk: nextRisk,
        underInvestigation: state.court.underInvestigation || nextRisk >= 60,
      }
    : state.court;
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'recruit_followers'),
      silver: state.silver - cost,
      court,
      stats: inOffice
        ? clampStats({ ...state.stats, karma: state.stats.karma - 6, reputation: state.stats.reputation - 4 })
        : state.stats,
      underworld: {
        ...state.underworld,
        followers: state.underworld.followers + gained,
        notoriety: clamp(state.underworld.notoriety + 8, 0, 100),
      },
    },
    `ซ่องสุมกำลังพลเพิ่มได้ +${gained} นาย!${inOffice ? ' (ราชสำนักเริ่มระแวง: ความโปรดปราน -12 · ความเสี่ยงสอบสวน +14%)' : ''}`,
    'underworld',
    'ระดมพลก่อการ',
    inOffice ? 'bad' : 'neutral',
    rng,
  );
}

export function gatherSupplies(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'gather_supplies') < 1) {
    return fail(state, 'ปีนี้เจ้าสะสมเสบียงอาวุธไปแล้ว ลองปีหน้า');
  }
  const cost = 4000;
  if (state.silver < cost) return fail(state, `ต้องมีเงินกว้านซื้อเสบียง ${formatCurrency(cost, { compact: true })}`);
  const gained = rangeInt(50, 100, rng);
  const inOffice = state.court.officeRank !== 0 && state.underworld.rebellionStage !== 'crowned';
  const nextRisk = inOffice ? clamp(state.court.investigationRisk + 10, 0, 100) : state.court.investigationRisk;
  const court = inOffice
    ? {
        ...state.court,
        emperorFavor: clamp(state.court.emperorFavor - 6, 0, 100),
        investigationRisk: nextRisk,
        underInvestigation: state.court.underInvestigation || nextRisk >= 60,
      }
    : state.court;
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'gather_supplies'),
      silver: state.silver - cost,
      court,
      stats: inOffice ? clampStats({ ...state.stats, karma: state.stats.karma - 3 }) : state.stats,
      underworld: { ...state.underworld, supplies: state.underworld.supplies + gained },
    },
    `ลักลอบสะสมเสบียงอาวุธเพิ่ม +${gained} หน่วย${inOffice ? ' (ราชสำนักจับตา: ความโปรดปราน -6 · ความเสี่ยงสอบสวน +10%)' : ''}`,
    'underworld',
    'สะสมเสบียง',
    inOffice ? 'bad' : 'neutral',
    rng,
  );
}

export function winPeopleSupport(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (getActivityRemaining(state, 'win_support') < 1) {
    return fail(state, 'ปีนี้เจ้าแจกเสบียงครองใจราษฎรไปแล้ว ลองปีหน้า');
  }
  const gain = rangeInt(8, 15, rng);
  const inOffice = state.court.officeRank !== 0 && state.underworld.rebellionStage !== 'crowned';
  const court = inOffice
    ? {
        ...state.court,
        emperorFavor: clamp(state.court.emperorFavor - 5, 0, 100),
        investigationRisk: clamp(state.court.investigationRisk + 6, 0, 100),
      }
    : state.court;
  return okResult(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'win_support'),
      court,
      underworld: {
        ...state.underworld,
        peopleSupport: clamp(state.underworld.peopleSupport + gain, 0, 100),
      },
      stats: clampStats({ ...state.stats, reputation: state.stats.reputation + 4 }),
    },
    `แจกเสบียงและปลอบขวัญราษฎร ใจประชาชนหนุนหลังเพิ่ม +${gain}%${inOffice ? ' (วังหลวงกังขาในบารมี: ความโปรดปราน -5)' : ''}`,
    'underworld',
    'ครองใจราษฎร',
    inOffice ? 'neutral' : 'good',
    rng,
  );
}

export function establishPlayerDynasty(
  state: GameState,
  customDynastyName?: string,
  rng: RngFn = Math.random,
): ActionResult {
  const newName = customDynastyName?.trim() || `ราชวงศ์ต้า${state.familyName}`;
  const oldDynasty = state.dynasty.name;
  const next: GameState = {
    ...state,
    clanPrestige: 100,
    storyFlags: { ...state.storyFlags, dynasty_founder_life: true },
    dynasty: {
      ...state.dynasty,
      name: newName,
      emperorTitle: 'เทียนมิ่ง',
      reignYear: 1,
      mood: 'prosperous',
      stability: 85,
      isPlayerDynasty: true,
      fallenDynasties: Array.from(new Set([...state.dynasty.fallenDynasties, oldDynasty])),
    },
    court: {
      ...state.court,
      track: state.court.track === 'none' ? 'civil' : state.court.track,
      officeRank: -1,
      officeTitle: state.character.gender === 'female' ? 'จักรพรรดินีปฐมกษัตริย์' : 'ปฐมกษัตริย์ผู้สถาปนาราชวงศ์',
      emperorFavor: 100,
      executionWarning: false,
      underInvestigation: false,
      investigationRisk: 0,
    },
    underworld: {
      ...state.underworld,
      rebellionStage: 'crowned',
      rebellionProgress: 100,
      bounty: 0,
      notoriety: 0,
    },
  };
  return okResult(
    next,
    `ฟ้าเปลี่ยนแผ่นดิน! โค่นล้ม${oldDynasty}สำเร็จ สถาปนา「${newName}」 รัชศกเทียนมิ่ง ปีที่ 1! ทายาทรุ่นต่อไปจะถือกำเนิดในฐานะองค์ชายและองค์หญิง!`,
    'milestone',
    'สถาปนาราชวงศ์ใหม่!',
    'good',
    rng,
  );
}

export function launchRebellionStage(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'rebellion');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยก่อการกบฏ (${gate.reason})`);
  if (getActivityRemaining(state, 'launch_rebellion') < 1) {
    return fail(state, 'ปีนี้เจ้าสั่งเคลื่อนทัพกบฏไปแล้ว ลองปีหน้า');
  }
  const u = state.underworld;
  if (u.followers < 150 || u.supplies < 100 || u.peopleSupport < 35) {
    return fail(state, 'ต้องมีกำลังพล >= 150, เสบียง >= 100 และใจราษฎร >= 35% จึงชูธงกบฏได้');
  }

  const boost = 25 + (state.dynasty.stability <= 40 ? 15 : 0);
  const progress = clamp(u.rebellionProgress + boost, 0, 100);
  let stage: UnderworldState['rebellionStage'] = 'whispering';
  if (progress >= 100) stage = 'crowned';
  else if (progress >= 75) stage = 'siege';
  else if (progress >= 50) stage = 'uprising';

  const updated: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'launch_rebellion'),
    dynasty: { ...state.dynasty, stability: clamp(state.dynasty.stability - 12, 5, 100) },
    underworld: {
      ...u,
      role: 'rebel_leader',
      rebellionProgress: progress,
      rebellionStage: stage,
      notoriety: clamp(u.notoriety + 15, 0, 100),
      bounty: u.bounty + 25000,
    },
  };

  if (stage === 'crowned') {
    return establishPlayerDynasty(updated, undefined, rng);
  }

  const stageLabels: Record<UnderworldState['rebellionStage'], string> = {
    dormant: 'ซุ่มซ่อน',
    whispering: 'ปลุกระดมลับ',
    uprising: 'ชูธงก่อกบฏทั่วแคว้น',
    siege: 'ยกทัพล้อมเมืองหลวง!',
    crowned: 'ครองราชย์',
  };

  return okResult(
    updated,
    `การก่อการก้าวเข้าสู่ขั้น「${stageLabels[stage]}」 (ความคืบหน้า ${progress}%)`,
    'underworld',
    'ทัพกบฏรุกคืบ',
    'good',
    rng,
  );
}

export function clearBounty(state: GameState, rng: RngFn = Math.random): ActionResult {
  const cost = Math.max(10000, Math.round(state.underworld.bounty * 0.75));
  if (state.silver < cost) return fail(state, `ต้องมีเงินล้างโทษ ${formatCurrency(cost, { compact: true })}`);
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      underworld: { ...state.underworld, bounty: 0, notoriety: Math.max(0, state.underworld.notoriety - 45) },
    },
    `จ่ายเงินล้างมลทินและปิดบัญชีหมายจับ (${formatCurrency(cost, { compact: true })}) สำเร็จ`,
    'underworld',
    'ล้างมือจากหมายจับ',
    'good',
    rng,
  );
}

export function updateAppearanceCustom(state: GameState, patch: Partial<AppearanceDNA>): GameState {
  return {
    ...state,
    appearance: {
      ...state.appearance,
      ...patch,
    },
  };
}

export function dismissAchievementToasts(state: GameState): GameState {
  return { ...state, pendingAchievementToasts: [] };
}

// ==================== INFANT / CHILD / SOCIAL ACTIONS ====================

export function babyComfortParents(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.character.age > 11) {
    return fail(state, 'โตเกินวัยอ้อนบิดามารดาแล้ว (ทำได้ตั้งแต่อายุ 0–11 ปี)');
  }
  if (getActivityRemaining(state, 'baby_comfort') < 1) {
    return fail(state, 'ปีนี้เจ้าอ้อนบิดามารดาไปแล้ว ลองกิจกรรมอื่นหรือโตขึ้นอีกปี');
  }
  const isBaby = state.character.age <= 3;
  const gainFilial = rangeInt(3, 6, rng);
  const gainMind = rangeInt(4, 7, rng);
  const npcs = state.npcs.map((n) =>
    n.alive && (n.relation === 'father' || n.relation === 'mother')
      ? { ...n, affinity: clamp(n.affinity + rangeInt(4, 8, rng), -100, 100) }
      : n,
  );
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'baby_comfort'),
    stats: clampStats({
      ...state.stats,
      filial: state.stats.filial + gainFilial,
      mind: state.stats.mind + gainMind,
      charisma: state.stats.charisma + (rng() < 0.5 ? 1 : 0),
    }),
    npcs,
  };
  return okResult(
    next,
    isBaby
      ? `เจ้าส่งเสียงอ้อแอ้แล้วยิ้มแป้นให้บิดามารดาจนทั้งคู่หัวเราะด้วยความเอ็นดู (กตัญญู +${gainFilial}, ขวัญใจ +${gainMind})`
      : `เจ้าช่วยบิดามารดารินน้ำชาและรับฟังคำสอนอย่างตั้งใจ (กตัญญู +${gainFilial}, ขวัญใจ +${gainMind})`,
    'clan',
    isBaby ? 'ยิ้มอ้อนบิดามารดา' : 'ปรนนิบัติบิดามารดา',
    'good',
    rng,
  );
}

export function babyLearnSteps(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.character.age > 11) {
    return fail(state, 'โตเกินวัยคัดลายมือและฟังนิทานผู้เฒ่าแล้ว (ทำได้ตั้งแต่อายุ 0–11 ปี)');
  }
  if (getActivityRemaining(state, 'baby_steps') < 1) {
    return fail(state, 'ปีนี้เจ้าฝึกก้าวเดินและเรียนรู้ไปแล้ว ลองโตขึ้นอีกปี');
  }
  const isBaby = state.character.age <= 3;
  const hpGain = rangeInt(2, 5, rng);
  const intGain = rangeInt(1, 3, rng);
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'baby_steps'),
    stats: clampStats({
      ...state.stats,
      health: state.stats.health + hpGain,
      intellect: state.stats.intellect + intGain,
      mind: state.stats.mind + 3,
    }),
  };
  return okResult(
    next,
    isBaby
      ? `เจ้าพยายามคลานและก้าวเดินเตาะแตะกลางลานบ้าน แม้ล้มบ้างแต่ก็หัวเราะชอบใจ (กาย +${hpGain}, ปัญญา +${intGain})`
      : `เจ้าหัดคัดลายมือพู่กันและฟังนิทานพงศาวดารจีนจากผู้เฒ่าในบ้าน (กาย +${hpGain}, ปัญญา +${intGain})`,
    'life',
    isBaby ? 'หัดพูดและหัดเดิน' : 'คัดลายมือและฟังนิทาน',
    'good',
    rng,
  );
}

export function childPlayVillage(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'village_play');
  if (!gate.unlocked) return fail(state, `ยังเล็กเกินไปที่จะออกไปวิ่งเล่น (${gate.reason})`);
  if (state.character.age > 11) {
    return fail(state, 'โตเกินวัยวิ่งเล่นซ่อนหากับเด็กในตรอกแล้ว (ทำได้ช่วงอายุ 4–11 ปี)');
  }
  if (getActivityRemaining(state, 'child_play') < 1) {
    return fail(state, 'ปีนี้เจ้าวิ่งเล่นครบโควตาแล้ว');
  }
  const hpGain = rangeInt(2, 5, rng);
  const martialGain = rangeInt(1, 3, rng);
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'child_play'),
    stats: clampStats({
      ...state.stats,
      health: state.stats.health + hpGain,
      martial: state.stats.martial + martialGain,
      mind: state.stats.mind + 5,
    }),
  };
  return okResult(
    next,
    `เจ้าวิ่งเล่นซ่อนหากับเด็กในตรอกจนเหงื่อชุ่ม ร่างกายคล่องแคล่วขึ้น (กาย +${hpGain}, พื้นฐานยุทธ์ +${martialGain})`,
    'life',
    'วิ่งเล่นกับสหาย',
    'good',
    rng,
  );
}

export function spendTimeWithAllFamily(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.character.age < 4) {
    return fail(state, 'เจ้ายังอยู่ในวัยทารก ลองยิ้มอ้อนหรือร้องไห้เรียกให้ผู้ใหญ่มาอุ้มแทน (เปิดเมื่ออายุ 4 ปี)');
  }
  if (getActivityRemaining(state, 'family_time') < 1) {
    return fail(state, 'ปีนี้เจ้าจัดสำรับรวมญาติไปแล้ว');
  }
  const aliveFamily = state.npcs.filter(
    (n) =>
      n.alive &&
      (n.relation === 'father' ||
        n.relation === 'mother' ||
        n.relation === 'spouse' ||
        n.relation === 'concubine' ||
        n.relation === 'child' ||
        n.relation === 'sibling'),
  );
  if (aliveFamily.length === 0) return fail(state, 'ไม่มีคนในครอบครัวที่ยังมีชีวิตอยู่');
  const ids = new Set(aliveFamily.map((n) => n.id));
  const npcs = state.npcs.map((n) =>
    ids.has(n.id) ? { ...n, affinity: clamp(n.affinity + rangeInt(4, 9, rng), -100, 100) } : n,
  );
  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'family_time'),
    stats: clampStats({
      ...state.stats,
      mind: state.stats.mind + 6,
      filial: state.stats.filial + 3,
    }),
    npcs,
  };
  return okResult(
    next,
    `เจ้าจัดสำรับอาหารนั่งล้อมวงพูดคุยกับคนในเรือนอย่างอบอุ่น ความสัมพันธ์ทุกคนดีขึ้น`,
    'clan',
    'ใช้เวลากับครอบครัว',
    'good',
    rng,
  );
}

// ==================== INDIVIDUAL NPC INTERACTIONS ====================

export function infantBondWithNpc(
  state: GameState,
  npcId: string,
  mode: 'smile' | 'cry',
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age > 3) {
    return fail(state, 'เจ้าพ้นวัยทารกแล้ว ลองพูดคุยหรือใช้เวลาร่วมกันแทน');
  }
  if (getActivityRemaining(state, 'npc_baby_bond') < 1) {
    return fail(state, 'ปีนี้เจ้าอ้อนคนในเรือนครบโควตาแล้ว ลองปีหน้า');
  }
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');

  const isParent = npc.relation === 'father' || npc.relation === 'mother';
  const relGain = mode === 'smile' ? rangeInt(7, 12, rng) : rangeInt(4, 8, rng);
  const mindGain = mode === 'smile' ? rangeInt(3, 5, rng) : rangeInt(2, 4, rng);
  const filialGain = isParent ? (mode === 'smile' ? rangeInt(2, 4, rng) : 1) : 0;
  const healthGain = mode === 'cry' && rng() < 0.45 ? 1 : 0;

  const text =
    mode === 'smile'
      ? pick(
          [
            `เจ้าแย้มยิ้มไร้เดียงสาแล้วยื่นแขนน้อยๆ ซุกเข้าหาอ้อมอกของ${npc.name} จนอีกฝ่ายใจละลาย โอบกอดเจ้าไว้แน่นไม่ยอมวาง`,
            `เสียงหัวเราะคิกคักและดวงตาใสแจ๋วของเจ้าทำให้${npc.name}ลืมความเหน็ดเหนื่อยไปสิ้น ลูบศีรษะเจ้าอย่างทะนุถนอม`,
          ],
          rng,
        )
      : pick(
          [
            `เจ้าส่งเสียงร้องอ้อแอ้เรียกหาจน${npc.name}รีบสาวเท้าเข้ามาอุ้มขึ้นแนบอก กล่อมเบาๆ ด้วยน้ำเสียงอบอุ่น`,
            `เจ้าเบะปากสะอื้นไห้เบาๆ ทำให้${npc.name}ตกใจรีบเข้ามาปลอบขวัญ พัดวีและเช็ดน้ำตาให้เจ้าอย่างอ่อนโยน`,
          ],
          rng,
        );

  const npcs = state.npcs.map((n) =>
    n.id === npcId ? { ...n, affinity: clamp(n.affinity + relGain, -100, 100) } : n,
  );

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'npc_baby_bond'),
    stats: clampStats({
      ...state.stats,
      mind: state.stats.mind + mindGain,
      filial: state.stats.filial + filialGain,
      health: state.stats.health + healthGain,
    }),
    npcs,
  };
  return okResult(
    next,
    `${text} (ความสัมพันธ์กับ${npc.name} +${relGain})`,
    'clan',
    mode === 'smile' ? `ยิ้มอ้อน${npc.name}` : `ร้องเรียก${npc.name}`,
    'good',
    rng,
  );
}

export function talkToNpc(
  state: GameState,
  npcId: string,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 4) {
    return fail(state, 'เจ้ายังอยู่ในวัยทารก พูดจาไม่ชัดคำ (เปิดเมื่ออายุ 4 ปี)');
  }
  if (getActivityRemaining(state, 'npc_chat') < 1) {
    return fail(state, 'ปีนี้เจ้าสนทนาไถ่ถามสารทุกข์สุกดิบครบโควตาแล้ว ลองปีหน้า');
  }
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');

  const isHostile = npc.affinity < -20 || npc.relation === 'rival';
  const relGain = isHostile ? rangeInt(2, 5, rng) : rangeInt(4, 9, rng);
  const mindGain = isHostile ? 1 : rangeInt(2, 4, rng);
  const filialGain = npc.relation === 'father' || npc.relation === 'mother' ? rangeInt(1, 3, rng) : 0;

  const linesByRel: Record<string, string[]> = {
    father: [
      `บิดาวางพู่กันลงแล้วเล่าเรื่องสมัยหนุ่มให้ฟัง พร้อมตบบ่าเจ้าเบาๆ ด้วยความภูมิใจ`,
      `เจ้าเอ่ยปากชมฝีมือเขียนอักษรของบิดา ท่านยิ้มกว้างจนตาหยีแล้วสอนคติเตือนใจให้หนึ่งบท`,
    ],
    mother: [
      `มารดาช่วยปัดฝุ่นบนไหล่เจ้าพลางถามไถ่เรื่องข้าวปลาอาหารด้วยน้ำเสียงอ่อนโยน`,
      `เจ้าหยอกล้อมารดาจนท่านหัวเราะคิกคัก ก่อนจะแอบยัดขนมเปี๊ยะอุ่นๆ ใส่มือเจ้า`,
    ],
    spouse: [
      `เจ้าและ${npc.name}นั่งคุยใต้ชายคาแลกเปลี่ยนความในใจ สายลมเย็นพัดพาความอบอุ่นเข้ามาเต็มเรือน`,
      `เจ้าเอ่ยคำชื่นชมความใส่ใจของ${npc.name} จนอีกฝ่ายแก้มแดงระเรื่อด้วยความปลื้มปิติ`,
    ],
    concubine: [
      `เจ้าสนทนาอย่างนุ่มนวลกับ${npc.name} ทำให้นางรู้สึกว่ายังอยู่ในสายตาและไม่น้อยใจ`,
    ],
    child: [
      `${npc.name}เล่าเรื่องสนุกๆ ให้ฟังไม่หยุด เจ้าคอยพยักหน้าและชี้แนะด้วยความเมตตา`,
      `เจ้ายิ้มให้กำลังใจ${npc.name} บุตรของเจ้าแววตาเป็นประกายด้วยความเชื่อมั่น`,
    ],
    sibling: [
      `เจ้ากับ${npc.name}หยอกล้อรื้อฟื้นความหลังวัยเยาว์ เสียงหัวเราะดังก้องไปทั่วลานบ้าน`,
    ],
    default: [
      `เจ้าประสานมือคารวะและสนทนาแลกเปลี่ยนข่าวสารบ้านเมืองกับ${npc.name} อย่างออกรส`,
      `คำพูดอันชาญฉลาดและนอบน้อมของเจ้าทำให้${npc.name}รู้สึกประทับใจมิใช่น้อย`,
    ],
  };

  const pool = linesByRel[npc.relation] ?? linesByRel.default;
  const text = pick(pool, rng);

  const npcs = state.npcs.map((n) =>
    n.id === npcId
      ? {
          ...n,
          affinity: clamp(n.affinity + relGain, -100, 100),
          jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 3, 0, 100) : n.jealousy,
        }
      : n,
  );

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'npc_chat'),
    stats: clampStats({
      ...state.stats,
      mind: state.stats.mind + mindGain,
      filial: state.stats.filial + filialGain,
      charisma: state.stats.charisma + (rng() < 0.35 ? 1 : 0),
    }),
    npcs,
  };
  return okResult(next, `${text} (ความสัมพันธ์กับ${npc.name} +${relGain})`, 'clan', `สนทนากับ${npc.name}`, 'good', rng);
}

export function spendTimeWithNpc(
  state: GameState,
  npcId: string,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 4) {
    return fail(state, 'เจ้ายังอยู่ในวัยทารก ต้องรอโตกว่านี้จึงชวนจิบชาหรือเดินเล่นได้ (เปิดเมื่ออายุ 4 ปี)');
  }
  if (getActivityRemaining(state, 'npc_time') < 1) {
    return fail(state, 'ปีนี้เจ้าปลีกตัวไปใช้เวลาร่วมกันครบโควตาแล้ว');
  }
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');

  const relGain = rangeInt(7, 13, rng);
  const mindGain = rangeInt(4, 7, rng);
  const filialGain = npc.relation === 'father' || npc.relation === 'mother' ? rangeInt(2, 5, rng) : 0;
  const scenes = [
    `เจ้าชวน${npc.name}จิบชาร้อนกลางศาลาสระบัว ชมปลาคราฟแหวกว่ายและพูดคุยอย่างสงบใจ`,
    `เจ้าเดินเล่นตลาดโคมไฟยามค่ำเคียงข้าง${npc.name} เสียงขลุ่ยแว่วมาแต่ไกล ทำให้ความสัมพันธ์แน่นแฟ้นขึ้นมาก`,
    `เจ้ากับ${npc.name}ช่วยกันปรุงน้ำแกงและนั่งล้อมสำรับอาหารอย่างเรียบง่ายแต่มากด้วยความสุข`,
  ];

  const npcs = state.npcs.map((n) =>
    n.id === npcId
      ? {
          ...n,
          affinity: clamp(n.affinity + relGain, -100, 100),
          jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 8, 0, 100) : n.jealousy,
        }
      : n,
  );

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'npc_time'),
    stats: clampStats({
      ...state.stats,
      mind: state.stats.mind + mindGain,
      filial: state.stats.filial + filialGain,
      health: state.stats.health + (rng() < 0.4 ? 1 : 0),
    }),
    npcs,
  };
  return okResult(
    next,
    `${pick(scenes, rng)} (ความสัมพันธ์กับ${npc.name} +${relGain})`,
    'clan',
    `ใช้เวลาร่วมกับ${npc.name}`,
    'good',
    rng,
  );
}

export function askSupportFromNpc(
  state: GameState,
  npcId: string,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 6) {
    return fail(state, 'เจ้ายังเล็กเกินกว่าจะขอเบี้ยอัฐหรือความช่วยเหลือ (เปิดเมื่ออายุ 6 ปี)');
  }
  if (getActivityRemaining(state, 'npc_support') < 1) {
    return fail(state, 'ปีนี้เจ้าเอ่ยปากขอความอนุเคราะห์ไปแล้ว อย่าทำให้ผู้อื่นลำบากใจ');
  }
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');

  const chance = clamp(0.35 + (npc.affinity + 20) / 140, 0.15, 0.92);
  const success = rng() < chance;
  const age = state.character.age;

  if (success) {
    const gift =
      age <= 11
        ? rangeInt(250, 900, rng)
        : age <= 17
          ? rangeInt(800, 2200, rng)
          : rangeInt(1500, 4500, rng);
    const next: GameState = {
      ...state,
      silver: state.silver + gift,
      yearlyActionCounts: markActivityUsed(state, 'npc_support'),
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + 3,
      }),
      npcs: state.npcs.map((n) =>
        n.id === npcId ? { ...n, affinity: clamp(n.affinity - 2, -100, 100) } : n,
      ),
    };
    return okResult(
      next,
      `${npc.name}ยิ้มอ่อนโยนแล้วหยิบถุงเงิน ${formatCurrency(gift, { compact: true })} มอบให้ พร้อมกำชับให้ใช้จ่ายอย่างรู้คุณค่า`,
      'commerce',
      `ขอความช่วยเหลือจาก${npc.name}`,
      'good',
      rng,
    );
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'npc_support'),
    stats: clampStats({
      ...state.stats,
      mind: state.stats.mind - 4,
    }),
    npcs: state.npcs.map((n) =>
      n.id === npcId ? { ...n, affinity: clamp(n.affinity - 5, -100, 100) } : n,
    ),
  };
  return okResult(
    next,
    `${npc.name}ถอนหายใจเบาๆ กล่าวว่าช่วงนี้ตระกูลต้องประหยัด เจ้าจึงต้องกลับมามือเปล่าพร้อมบทเรียนเรื่องการพึ่งพาตนเอง`,
    'clan',
    `ขอความช่วยเหลือจาก${npc.name}`,
    'bad',
    rng,
  );
}

export function mendRelationWithNpc(
  state: GameState,
  npcId: string,
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 4) {
    return fail(state, 'เจ้ายังอยู่ในวัยทารก ยังมิอาจเอ่ยปากขออภัยเป็นเรื่องเป็นราว (เปิดเมื่ออายุ 4 ปี)');
  }
  if (getActivityRemaining(state, 'npc_mend') < 1) {
    return fail(state, 'ปีนี้เจ้าเอ่ยปากขออภัยไปแล้ว ให้เวลาช่วยเยียวยาใจก่อน');
  }
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');

  const chance = clamp(0.42 + state.stats.charisma * 0.004 + (npc.affinity + 60) * 0.002, 0.25, 0.88);
  const ok = rng() < chance;
  if (ok) {
    const gain = rangeInt(10, 18, rng);
    const next: GameState = {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'npc_mend'),
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + 4,
        karma: state.stats.karma + 2,
      }),
      npcs: state.npcs.map((n) =>
        n.id === npcId
          ? {
              ...n,
              affinity: clamp(n.affinity + gain, -100, 100),
              jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 20, 0, 100) : n.jealousy,
            }
          : n,
      ),
    };
    return okResult(
      next,
      `เจ้าน้อมกายขออภัยอย่างจริงใจต่อหน้า${npc.name} อารมณ์ขุ่นเคืองที่ค้างคาใจค่อยๆ คลายลง (ความสัมพันธ์ +${gain})`,
      'clan',
      `ปรับความเข้าใจกับ${npc.name}`,
      'good',
      rng,
    );
  }

  const next: GameState = {
    ...state,
    yearlyActionCounts: markActivityUsed(state, 'npc_mend'),
    stats: clampStats({ ...state.stats, mind: state.stats.mind - 3 }),
    npcs: state.npcs.map((n) =>
      n.id === npcId ? { ...n, affinity: clamp(n.affinity - 3, -100, 100) } : n,
    ),
  };
  return okResult(
    next,
    `${npc.name}ยังคงเบือนหน้าหนีและเอ่ยว่า "คำพูดนั้นเอ่ยไปแล้วไม่อาจเก็บคืน" บรรยากาศยังคงตึงเครียด`,
    'clan',
    `ปรับความเข้าใจกับ${npc.name}`,
    'bad',
    rng,
  );
}

// ==================== CAREER / OFFICE DAILY ACTIONS ====================

export { getAnnualLivingCost } from './yearEngine';
import { advanceYear } from './yearEngine';

export function workHardAtOffice(state: GameState, rng: RngFn = Math.random): ActionResult {
  const isOfficial = state.court.officeRank !== 0;
  const isSect = Boolean(state.jianghu.sectId);
  if (!isOfficial && !isSect) {
    return fail(state, 'เจ้ายังไม่ได้รับราชการหรือเข้าสังกัดสำนักยุทธ์ใด');
  }
  if (getActivityRemaining(state, 'work_hard') < 1) {
    return fail(state, 'ปีนี้เจ้าทุ่มเทงานประจำตำแหน่งครบโควตาแล้ว ลองปีหน้า');
  }

  if (isOfficial) {
    const meritGain = rangeInt(10, 18, rng);
    const favorGain = rangeInt(2, 6, rng);
    const bonus = rangeInt(1200, 3200, rng);
    const court = {
      ...state.court,
      merit: state.court.merit + meritGain,
      emperorFavor: clamp(state.court.emperorFavor + favorGain, 0, 100),
    };
    const stats = clampStats({
      ...state.stats,
      reputation: state.stats.reputation + rangeInt(2, 5, rng),
      mind: state.stats.mind - 3,
    });
    return okResult(
      {
        ...state,
        silver: state.silver + bonus,
        court,
        stats,
        yearlyActionCounts: markActivityUsed(state, 'work_hard'),
      },
      `เจ้าตรากตรำสะสางฎีกาและบัญชีหลวงจนดึกดื่น ผลงาน +${meritGain}, ความโปรดปราน +${favorGain} และได้รับเบี้ยรางวัล ${formatCurrency(bonus)}`,
      'court',
      'ตั้งใจรับราชการ',
      'good',
      rng,
    );
  }

  const qiGain = rangeInt(10, 18, rng);
  const meritGain = rangeInt(8, 15, rng);
  const bonus = rangeInt(800, 2000, rng);
  const sectName = state.jianghu.sectId ? SECTS[state.jianghu.sectId].name : 'สำนัก';
  return okResult(
    {
      ...state,
      silver: state.silver + bonus,
      jianghu: {
        ...state.jianghu,
        qiProgress: clamp(state.jianghu.qiProgress + qiGain, 0, 100),
        sectMerit: state.jianghu.sectMerit + meritGain,
        jianghuFame: clamp(state.jianghu.jianghuFame + 3, 0, 100),
      },
      stats: clampStats({ ...state.stats, mind: state.stats.mind - 2 }),
      yearlyActionCounts: markActivityUsed(state, 'work_hard'),
    },
    `เจ้าทุ่มเทดูแลภารกิจของ「${sectName}」จนศิษย์พี่ชื่นชม ลมปราณ +${qiGain}%, ความดีความชอบ +${meritGain} และรับส่วนแบ่ง ${formatCurrency(bonus)}`,
    'jianghu',
    'ขยันรับใช้สำนัก',
    'good',
    rng,
  );
}

export function slackOffAtOffice(state: GameState, rng: RngFn = Math.random): ActionResult {
  const isOfficial = state.court.officeRank !== 0;
  const isSect = Boolean(state.jianghu.sectId);
  if (!isOfficial && !isSect) {
    return fail(state, 'เจ้ายังไม่มีตำแหน่งงานให้แอบอู้พักผ่อน');
  }
  if (getActivityRemaining(state, 'work_slack') < 1) {
    return fail(state, 'ปีนี้เจ้าแอบอู้พักผ่อนไปแล้ว หากบ่อยเกินไปจะถูกจับได้!');
  }

  const caught = rng() < 0.34;
  if (isOfficial) {
    const court = {
      ...state.court,
      emperorFavor: clamp(state.court.emperorFavor - (caught ? 6 : 0), 0, 100),
      merit: Math.max(0, state.court.merit - (caught ? 5 : 0)),
    };
    const stats = clampStats({ ...state.stats, mind: state.stats.mind + (caught ? 3 : 8) });
    return okResult(
      { ...state, court, stats, yearlyActionCounts: markActivityUsed(state, 'work_slack') },
      caught
        ? 'แอบงีบในหอเอกสารแล้วถูกเสนาบดีเดินมาเจอเข้า! โดนตำหนิจนความโปรดปราน -6 และผลงาน -5'
        : 'เจ้าแอบหนีบหนังสือไปงีบหลับหลังม่านไหมในหอเอกสาร จิบชาหอมสบายใจ ขวัญกำลังใจ +8',
      'court',
      'แอบอู้พักผ่อน',
      caught ? 'bad' : 'good',
      rng,
    );
  }

  const jianghu = {
    ...state.jianghu,
    sectMerit: Math.max(0, state.jianghu.sectMerit - (caught ? 4 : 0)),
  };
  const stats = clampStats({ ...state.stats, mind: state.stats.mind + (caught ? 3 : 8) });
  return okResult(
    { ...state, jianghu, stats, yearlyActionCounts: markActivityUsed(state, 'work_slack') },
    caught
      ? 'อู้ฝึกไปจิบน้ำชาใต้ต้นไผ่แล้วถูกผู้อาวุโสจับได้! ถูกลดความดีความชอบ -4'
      : 'เจ้าแอบหลบไปนอนชมเมฆริมผาและจิบชาหอมอย่างสำราญใจ ขวัญกำลังใจ +8',
    'jianghu',
    'อู้ฝึกพักใจ',
    caught ? 'bad' : 'good',
    rng,
  );
}

export function askRaiseAtOffice(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.court.officeRank === 0) {
    return fail(state, 'ต้องรับราชการเสียก่อนจึงจะทูลขอเพิ่มเบี้ยหวัดได้');
  }
  if (getActivityRemaining(state, 'work_raise') < 1) {
    return fail(state, 'ปีนี้เจ้าทูลขอเพิ่มเบี้ยหวัดไปแล้ว ลองปีหน้า');
  }

  const score = state.court.emperorFavor * 0.6 + state.court.merit * 0.35 + rng() * 35;
  if (score >= 52) {
    const bonus = Math.round(rangeInt(3000, 9000, rng) + Math.max(0, state.court.merit * 40));
    return okResult(
      {
        ...state,
        silver: state.silver + bonus,
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 5 }),
        yearlyActionCounts: markActivityUsed(state, 'work_raise'),
      },
      `ราชสำนักเห็นแก่ความเหน็ดเหนื่อย พระราชทานเบี้ยหวัดพิเศษเพิ่ม ${formatCurrency(bonus)}!`,
      'court',
      'ทูลขอเพิ่มเบี้ยหวัด',
      'good',
      rng,
    );
  }

  return okResult(
    {
      ...state,
      court: { ...state.court, emperorFavor: clamp(state.court.emperorFavor - 3, 0, 100) },
      stats: clampStats({ ...state.stats, mind: state.stats.mind - 4 }),
      yearlyActionCounts: markActivityUsed(state, 'work_raise'),
    },
    'ท้องพระโรงเอ่ยเตือนว่า "ท้องพระคลังยามนี้ตึงมือ จงสร้างผลงานเพิ่มก่อน" (ความโปรดปราน -3)',
    'court',
    'ทูลขอเพิ่มเบี้ยหวัด',
    'bad',
    rng,
  );
}

export function resignOffice(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.court.officeRank === 0) {
    return fail(state, 'เจ้าไม่ได้ดำรงตำแหน่งขุนนางอยู่');
  }
  const prevTitle = state.court.officeTitle;
  return okResult(
    {
      ...state,
      court: {
        ...state.court,
        officeRank: 0,
        officeTitle: 'ราษฎรสามัญ',
        track: 'none',
        annualCase: null,
        annualCaseResolved: false,
      },
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 8, reputation: state.stats.reputation + 2 }),
    },
    `เจ้าถอดหมวกขุนนางวางบนโต๊ะ ถวายฎีกาลาออกจากตำแหน่ง「${prevTitle}」อย่างสง่างาม กลับคืนสู่ชีวิตอิสระ`,
    'court',
    'ลาออกจากตำแหน่ง',
    'neutral',
    rng,
  );
}

// ==================== SAVINGS BANK (หอเงินตรา) & LUXURY COLLECTIBLES ====================

export interface LuxuryItemDef {
  id: string;
  name: string;
  hanzi: string;
  category: 'mount' | 'treasure' | 'estate';
  price: Currency;
  charismaBonus: number;
  reputationBonus: number;
  desc: string;
}

export const LUXURY_ITEMS: LuxuryItemDef[] = [
  {
    id: 'lux_ferghana_horse',
    name: 'ม้าเหงื่อโลหิตแดนตะวันตก',
    hanzi: '汗血馬',
    category: 'mount',
    price: 45000,
    charismaBonus: 6,
    reputationBonus: 8,
    desc: 'อาชาศึกขนแดงชาดฝีเท้าปานลมกรด สัญลักษณ์แห่งเกียรติยศของขุนพลและผู้ดี',
  },
  {
    id: 'lux_sandalwood_sedan',
    name: 'เกี้ยวไม้จันทร์หอมแปดคนหาม',
    hanzi: '檀香轎',
    category: 'mount',
    price: 65000,
    charismaBonus: 9,
    reputationBonus: 10,
    desc: 'เกี้ยวแกะสลักมังกรเมฆาส่งกลิ่นหอมจรุง ผู้คนทั่วถนนหลวงล้วนหลีกทางให้',
  },
  {
    id: 'lux_jade_guqin',
    name: 'กู่ฉินหยกขาวโบราณ',
    hanzi: '白玉琴',
    category: 'treasure',
    price: 38000,
    charismaBonus: 7,
    reputationBonus: 6,
    desc: 'เครื่องดนตรีล้ำค่าสมัยบรรพชน เสียงใสกังวานราวหยกกระทบกันกลางสายลม',
  },
  {
    id: 'lux_ancestral_armor',
    name: 'ชุดเกราะทองคำบรรพชน',
    hanzi: '金甲胄',
    category: 'treasure',
    price: 88000,
    charismaBonus: 8,
    reputationBonus: 14,
    desc: 'เกราะเกล็ดทองเหลืองอร่ามสลักลายพยัคฆ์ แค่แขวนในห้องโถงก็น่าเกรงขาม',
  },
  {
    id: 'lux_calligraphy_scroll',
    name: 'ม้วนอักษรพู่กันมหาปราชญ์',
    hanzi: '古墨寶',
    category: 'treasure',
    price: 52000,
    charismaBonus: 5,
    reputationBonus: 11,
    desc: 'ลายมือแท้จากกวีเอกยุคเก่า ยิ่งเก็บนานยิ่งทรงคุณค่าในหมู่บัณฑิต',
  },
  {
    id: 'lux_private_junk',
    name: 'เรือสำเภาใบไหมส่วนตัว',
    hanzi: '錦帆船',
    category: 'mount',
    price: 120000,
    charismaBonus: 11,
    reputationBonus: 15,
    desc: 'เรือสำเภาสามชั้นประดับโคมทอง เหมาะแก่การล่องเจียงหนานและต้อนรับขุนนางใหญ่',
  },
  {
    id: 'lux_lotus_island_manor',
    name: 'คฤหาสน์เกาะสระบัวส่วนตัว',
    hanzi: '蓮島莊',
    category: 'estate',
    price: 185000,
    charismaBonus: 14,
    reputationBonus: 20,
    desc: 'เกาะสระบัวกลางทะเลสาบเงียบสงบ ศาลาหยกขาวตั้งตระหง่านเหนือหมอกเช้า',
  },
];

export function depositToBank(
  state: GameState,
  amount: Currency,
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'bank_tx') < 1) {
    return fail(state, 'ปีนี้เจ้าทำธุรกรรมที่หอเงินตราครบโควตาแล้ว ลองปีหน้า');
  }
  const safeAmt = Math.max(1, Math.round(amount));
  if (state.silver < safeAmt) {
    return fail(state, `เงินสดติดตัวไม่พอฝาก (ต้องการ ${formatCurrency(safeAmt)})`);
  }
  const nextSavings = Math.max(0, Math.round((state.bankSavings ?? 0) + safeAmt));
  return okResult(
    {
      ...state,
      silver: state.silver - safeAmt,
      bankSavings: nextSavings,
      yearlyActionCounts: markActivityUsed(state, 'bank_tx'),
    },
    `ฝากเงินเข้าหอเงินตรา ${formatCurrency(safeAmt)} รับดอกเบี้ย 4%/ปี (ยอดฝากรวม ${formatCurrency(nextSavings)})`,
    'commerce',
    'ฝากเงินหอเงินตรา',
    'good',
    rng,
  );
}

export function withdrawFromBank(
  state: GameState,
  amount: Currency,
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'bank_tx') < 1) {
    return fail(state, 'ปีนี้เจ้าทำธุรกรรมที่หอเงินตราครบโควตาแล้ว ลองปีหน้า');
  }
  const currentSavings = Math.max(0, Math.round(state.bankSavings ?? 0));
  const safeAmt = Math.min(currentSavings, Math.max(1, Math.round(amount)));
  if (currentSavings <= 0 || safeAmt <= 0) {
    return fail(state, 'ไม่มีเงินฝากคงเหลือในหอเงินตรา');
  }
  const nextSavings = currentSavings - safeAmt;
  return okResult(
    {
      ...state,
      silver: state.silver + safeAmt,
      bankSavings: nextSavings,
      yearlyActionCounts: markActivityUsed(state, 'bank_tx'),
    },
    `ถอนเงินจากหอเงินตรา ${formatCurrency(safeAmt)} เรียบร้อย (คงเหลือฝาก ${formatCurrency(nextSavings)})`,
    'commerce',
    'ถอนเงินหอเงินตรา',
    'neutral',
    rng,
  );
}

export function buyLuxuryItem(
  state: GameState,
  itemId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = LUXURY_ITEMS.find((x) => x.id === itemId);
  if (!item) return fail(state, 'ไม่พบของสะสมชิ้นนี้');
  const owned = state.ownedLuxuries ?? [];
  if (owned.includes(itemId)) return fail(state, `เจ้าครอบครอง「${item.name}」อยู่แล้ว`);
  if (getActivityRemaining(state, 'luxury_buy') < 1) {
    return fail(state, 'ปีนี้เจ้าเลือกซื้อของสะสมล้ำค่าครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.silver < item.price) {
    return fail(state, `เงินสดไม่พอซื้อ (ต้องการ ${formatCurrency(item.price)})`);
  }
  return okResult(
    {
      ...state,
      silver: state.silver - item.price,
      ownedLuxuries: [...owned, itemId],
      stats: clampStats({
        ...state.stats,
        charisma: state.stats.charisma + item.charismaBonus,
        reputation: state.stats.reputation + item.reputationBonus,
        mind: state.stats.mind + 5,
      }),
      yearlyActionCounts: markActivityUsed(state, 'luxury_buy'),
    },
    `ได้ครอบครอง「${item.name}」 (${formatCurrency(item.price)})! บารมี +${item.charismaBonus}, เกียรติยศ +${item.reputationBonus}`,
    'commerce',
    'ซื้อของสะสมคหบดี',
    'good',
    rng,
  );
}

// ==================== ROUND 5: LEISURE, TEMPLE, RENAME, PETS & ADOPTION ====================

export interface PetCatalogItem {
  kind: 'cat' | 'dog' | 'bird' | 'rabbit';
  label: string;
  price: Currency;
  desc: string;
}

export const PET_CATALOG: PetCatalogItem[] = [
  {
    kind: 'cat',
    label: 'แมวส้มจวน',
    price: 1500,
    desc: 'แมวอ้วนขนส้มจอมขี้อ้อน ช่วยจับหนูในคลังและเยียวยาจิตใจยามเหน็ดเหนื่อย',
  },
  {
    kind: 'dog',
    label: 'สุนัขเฝ้าเรือน',
    price: 2000,
    desc: 'สหายสี่ขาซื่อสัตย์ เห่าเตือนภัยยามดึกและคอยต้อนรับหน้าประตูจวนเสมอ',
  },
  {
    kind: 'bird',
    label: 'นกขุนทอง',
    price: 2500,
    desc: 'นกน้อยเสียงใสพูดเลียนคำทักทายได้ สร้างสีสันในศาลาสวนหลังบ้าน',
  },
  {
    kind: 'rabbit',
    label: 'กระต่ายหยก',
    price: 1200,
    desc: 'กระต่ายขนขาวนุ่มดุจหิมะ เป็นที่รักยิ่งของเด็กๆ และผู้คนในเรือนใน',
  },
];

export function visitTavern(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'tavern');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าโรงเตี๊ยม (${gate.reason})`);
  if (getActivityRemaining(state, 'tavern_visit') < 1) {
    return fail(state, 'ปีนี้เจ้าแวะโรงเตี๊ยมบ่อยแล้ว ระวังสุราทำร้ายสุขภาพ');
  }
  if (state.silver < 400) {
    return fail(state, `ทรัพย์ไม่พอค่าอาหารสุรา (ต้องการอย่างน้อย ${formatCurrency(400)})`);
  }
  const cost = Math.min(state.silver, Math.round(rangeInt(400, 800, rng)));
  const scene = pick(
    [
      'เจ้าจิบสุราดอกเหมยอุ่นๆ เคล้ากับเนื้อตุ๋นเครื่องเทศ ฟังนักเล่านิทานขับขานตำนานยุทธภพอย่างเพลิดเพลิน',
      'เสียงดีดผีผาแว่วก้องทั่วหอสุรา เจ้าได้แลกเปลี่ยนข่าวสารบ้านเมืองกับสหายแปลกหน้าจนจิตใจปลอดโปร่ง',
    ],
    rng,
  );
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + rangeInt(6, 10, rng),
        charisma: state.stats.charisma + (rng() < 0.45 ? 2 : 1),
        health: state.stats.health - (rng() < 0.25 ? 2 : 0),
      }),
      yearlyActionCounts: markActivityUsed(state, 'tavern_visit'),
    },
    `${scene} (จ่ายจริง ${formatCurrency(cost)})`,
    'life',
    'โรงเตี๊ยมและหอสุรา',
    'good',
    rng,
  );
}

export function visitOpera(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'opera');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยชมโรงงิ้ว (${gate.reason})`);
  if (getActivityRemaining(state, 'opera_visit') < 1) {
    return fail(state, 'ปีนี้เจ้าชมโรงงิ้วครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.silver < 300) {
    return fail(state, `ทรัพย์ไม่พอซื้อตั๋วโรงงิ้ว (ต้องการอย่างน้อย ${formatCurrency(300)})`);
  }
  const cost = Math.min(state.silver, Math.round(rangeInt(300, 600, rng)));
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + rangeInt(5, 9, rng),
        intellect: state.stats.intellect + 1,
        charisma: state.stats.charisma + 2,
      }),
      yearlyActionCounts: markActivityUsed(state, 'opera_visit'),
    },
    `เจ้านั่งจิบชาชมงิ้วชุดใหญ่บนระเบียงไม้ เรื่องราววีรบุรุษและบทกวีช่วยเติมเต็มขวัญกำลังใจและรสนิยม (จ่ายจริง ${formatCurrency(cost)})`,
    'life',
    'ชมโรงงิ้ว',
    'good',
    rng,
  );
}

export function visitTemple(
  state: GameState,
  mode: 'pray' | 'meditate',
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'temple');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าวัดสงบจิต (${gate.reason})`);
  if (getActivityRemaining(state, 'temple_visit') < 1) {
    return fail(state, 'ปีนี้เจ้าเดินทางไปสักการะที่วัดครบโควตาแล้ว ลองปีหน้า');
  }
  const cost = mode === 'pray' ? 500 : 0;
  if (state.silver < cost) {
    return fail(state, `ทรัพย์ไม่พอทำบุญจุดธูป (ต้องการ ${formatCurrency(cost)})`);
  }

  if (mode === 'pray') {
    return okResult(
      {
        ...state,
        silver: state.silver - cost,
        character: { ...state.character, totalCharityGiven: state.character.totalCharityGiven + cost },
        stats: clampStats({
          ...state.stats,
          karma: state.stats.karma + rangeInt(4, 8, rng),
          mind: state.stats.mind + rangeInt(4, 7, rng),
          filial: state.stats.filial + 2,
        }),
        yearlyActionCounts: markActivityUsed(state, 'temple_visit'),
      },
      'เจ้าจุดธูปขอพรให้วงศ์ตระกูลอยู่เย็นเป็นสุข กลิ่นควันธูปบางเบาทำให้จิตใจสงบและสั่งสมบุญกุศล',
      'life',
      'ไหว้พระขอพร',
      'good',
      rng,
    );
  }

  return okResult(
    {
      ...state,
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + rangeInt(7, 12, rng),
        health: state.stats.health + 2,
        karma: state.stats.karma + 2,
      }),
      yearlyActionCounts: markActivityUsed(state, 'temple_visit'),
    },
    'เจ้านั่งสงบจิตใต้ต้นโพธิ์ใหญ่กลางลานวัด ฟังเสียงระฆังทองเหลืองจนคลายความกังวลไปสิ้น',
    'life',
    'นั่งสมาธิสงบใจ',
    'good',
    rng,
  );
}

export function renameCharacter(
  state: GameState,
  newSurname: string,
  newGivenName: string,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'rename');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเปลี่ยนชื่อ-นามสกุล (${gate.reason})`);
  if (getActivityRemaining(state, 'rename_char') < 1) {
    return fail(state, 'ปีนี้เจ้าจดทะเบียนเปลี่ยนชื่อไปแล้ว ลองปีหน้า');
  }
  const surname = newSurname.trim();
  const givenName = newGivenName.trim();
  if (!surname || !givenName) {
    return fail(state, 'กรุณากรอกทั้งแซ่และชื่อให้ครบถ้วน');
  }
  const cost = 1000;
  if (state.silver < cost) {
    return fail(state, `ค่าธรรมเนียมคัดทะเบียนไม่พอ (ต้องการ ${formatCurrency(cost)})`);
  }
  const fullName = `${surname}${givenName}`;
  const oldName = state.character.fullName;
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      familyName: surname,
      character: {
        ...state.character,
        surname,
        givenName,
        fullName,
      },
      yearlyActionCounts: markActivityUsed(state, 'rename_char'),
    },
    `เปลี่ยนชื่อจาก「${oldName}」เป็น「${fullName}」และสลักลงทะเบียนตระกูลเรียบร้อยแล้ว (${formatCurrency(cost)})`,
    'life',
    'เปลี่ยนชื่อ-นามสกุล',
    'neutral',
    rng,
  );
}

export function adoptPet(
  state: GameState,
  kind: 'cat' | 'dog' | 'bird' | 'rabbit',
  name: string,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'pet');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเลี้ยงสัตว์ (${gate.reason})`);
  const existing = state.pets ?? [];
  if (existing.length >= 3) {
    return fail(state, 'ในจวนมีสัตว์เลี้ยงครบ 3 ตัวแล้ว ดูแลเท่าที่มีให้ทั่วถึงก่อน');
  }
  const def = PET_CATALOG.find((p) => p.kind === kind);
  if (!def) return fail(state, 'ไม่พบชนิดสัตว์เลี้ยงนี้');
  if (state.silver < def.price) {
    return fail(state, `ทรัพย์ไม่พอรับเลี้ยง${def.label} (ต้องการ ${formatCurrency(def.price)})`);
  }
  const cleanName = name.trim() || def.label;
  const pet = {
    id: uid('pet', rng),
    kind,
    name: cleanName,
    age: 0,
    affinity: 65,
  };
  return okResult(
    {
      ...state,
      silver: state.silver - def.price,
      pets: [...existing, pet],
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 6 }),
    },
    `รับเลี้ยง${def.label}ชื่อ「${cleanName}」เข้าจวนแล้ว! เสียงร้องและท่วงท่าน่ารักช่วยให้เรือนมีชีวิตชีวาขึ้นมาก`,
    'clan',
    `รับเลี้ยง${cleanName}`,
    'good',
    rng,
  );
}

export function careForPet(
  state: GameState,
  petId: string,
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'pet_care') < 1) {
    return fail(state, 'ปีนี้เจ้าเล่นและดูแลสัตว์เลี้ยงครบโควตาแล้ว ลองปีหน้า');
  }
  const pets = state.pets ?? [];
  const target = pets.find((p) => p.id === petId);
  if (!target) return fail(state, 'ไม่พบสัตว์เลี้ยงตัวนี้ในจวน');
  const updatedPets = pets.map((p) =>
    p.id === petId ? { ...p, affinity: clamp(p.affinity + rangeInt(8, 15, rng), 0, 100) } : p,
  );
  return okResult(
    {
      ...state,
      pets: updatedPets,
      stats: clampStats({
        ...state.stats,
        mind: state.stats.mind + rangeInt(4, 8, rng),
        health: state.stats.health + (rng() < 0.4 ? 1 : 0),
      }),
      yearlyActionCounts: markActivityUsed(state, 'pet_care'),
    },
    `เจ้าป้อนอาหารและลูบขนเล่นกับ「${target.name}」อย่างเอ็นดู ขวัญกำลังใจสดใสขึ้นมาก`,
    'clan',
    `ดูแล${target.name}`,
    'good',
    rng,
  );
}

export function adoptChild(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'adopt_child');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยรับบุตรบุญธรรม (${gate.reason})`);
  if (getActivityRemaining(state, 'adopt_child') < 1) {
    return fail(state, 'ปีนี้เจ้ารับบุตรบุญธรรมเข้าสกุลไปแล้ว ลองปีหน้า');
  }
  const cost = 3000;
  if (state.silver < cost) {
    return fail(state, `ทรัพย์ไม่พอจัดพิธีรับบุตรบุญธรรม (ต้องการ ${formatCurrency(cost)})`);
  }
  const child = createChildNpc(state, null, undefined, rng);
  const adoptedChild = {
    ...child,
    age: rangeInt(2, 8, rng),
    roleTitle: child.gender === 'male' ? 'บุตรบุญธรรมแห่งสกุล' : 'ธิดาบุญธรรมแห่งสกุล',
    memoryFlags: Array.from(new Set([...child.memoryFlags, 'saved_life'])),
  };
  const nextNpcs = normalizeWillShares([...state.npcs, adoptedChild]);
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      npcs: nextNpcs,
      clanPrestige: clamp(state.clanPrestige + 3, 0, 100),
      stats: clampStats({
        ...state.stats,
        karma: state.stats.karma + 6,
        mind: state.stats.mind + 6,
      }),
      yearlyActionCounts: markActivityUsed(state, 'adopt_child'),
    },
    `รับอุปการะ「${adoptedChild.name}」วัย ${adoptedChild.age} ปี เข้าเป็น${adoptedChild.roleTitle} สกุล${state.familyName} (${formatCurrency(cost)})`,
    'clan',
    'รับบุตรบุญธรรม',
    'good',
    rng,
  );
}

// ==================== COMMONER ODD-JOBS (งานรับจ้างสามัญ) ====================

export type CommonerJobId = 'laborer' | 'scribe' | 'peddler';

export interface CommonerJobDef {
  id: CommonerJobId;
  name: string;
  hanzi: string;
  description: string;
  minSilver: number;
  basePayMin: number;
  basePayMax: number;
  statGains: Partial<Record<'health' | 'mind' | 'intellect' | 'charisma' | 'martial', number>>;
  healthCost: number;
  mindCost: number;
  workXpGain: number;
}

export const COMMONER_JOBS: readonly CommonerJobDef[] = [
  {
    id: 'laborer',
    name: 'แบกหามรับจ้าง',
    hanzi: '力工',
    description: 'รับจ้างขนของท่าเรือและงานก่อสร้าง ลงทุน 0 อีแปะ ได้แรงกายและเงินเลี้ยงชีพ',
    minSilver: 0,
    basePayMin: 350,
    basePayMax: 680,
    statGains: { martial: 2 },
    healthCost: 2,
    mindCost: 1,
    workXpGain: 12,
  },
  {
    id: 'scribe',
    name: 'คัดลอกหนังสือ',
    hanzi: '抄書',
    description: 'รับจ้างคัดลอกตำราและเอกสารให้ร้านหนังสือ ลงทุน 0 อีแปะ ลับปัญญา',
    minSilver: 0,
    basePayMin: 300,
    basePayMax: 580,
    statGains: { intellect: 2 },
    healthCost: 0,
    mindCost: 2,
    workXpGain: 14,
  },
  {
    id: 'peddler',
    name: 'แผงลอยตลาดนัด',
    hanzi: '小販',
    description: 'ช่วยเรียกลูกค้าและจัดแผงของเบ็ดเตล็ดในตลาดเช้า ลงทุน 0 อีแปะ เพิ่มวาทศิลป์',
    minSilver: 0,
    basePayMin: 380,
    basePayMax: 720,
    statGains: { charisma: 2 },
    healthCost: 1,
    mindCost: 1,
    workXpGain: 12,
  },
];

export function doCommonerJob(
  state: GameState,
  jobId: CommonerJobId = 'laborer',
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 14) {
    return fail(state, 'งานรับจ้างทั่วไปเปิดเมื่ออายุ 14 ปีขึ้นไป');
  }
  if (isImprisoned(state)) {
    return fail(state, 'ไม่สามารถออกไปทำงานรับจ้างระหว่างถูกจองจำในคุกหลวงได้');
  }
  if (state.court.officeRank !== 0) {
    return fail(state, 'ขุนนางราชสำนักไม่อาจลงไปรับจ้างทั่วไปได้');
  }
  if (state.silver >= 200000) {
    return fail(state, 'ผู้มีฐานะระดับ 20 ตำลึงทองขึ้นไปไม่จำเป็นต้องรับจ้างรายวันแล้ว');
  }
  if (getActivityRemaining(state, 'commoner_job') < 1) {
    return fail(state, 'ปีนี้เจ้ารับจ้างทั่วไปครบโควตาแล้ว ลองปีหน้า');
  }
  const job = COMMONER_JOBS.find((j) => j.id === jobId);
  if (!job) {
    return fail(state, 'ไม่พบงานรับจ้างที่เลือก');
  }

  const workLevel = state.workLevel ?? 1;
  const statBonus =
    job.id === 'laborer'
      ? Math.round(state.stats.martial * 4)
      : job.id === 'scribe'
        ? Math.round(state.stats.intellect * 4)
        : Math.round(state.stats.charisma * 4);
  const pay = rangeInt(job.basePayMin, job.basePayMax, rng) + (workLevel - 1) * 120 + statBonus;
  const nextXp = (state.workXp ?? 0) + job.workXpGain;
  const nextLevel = Math.min(4, 1 + Math.floor(nextXp / 100));

  const nextStats = clampStats({
    ...state.stats,
    health: state.stats.health - job.healthCost + (job.statGains.health ?? 0),
    mind: state.stats.mind - job.mindCost + (job.statGains.mind ?? 0),
    intellect: state.stats.intellect + (job.statGains.intellect ?? 0),
    charisma: state.stats.charisma + (job.statGains.charisma ?? 0),
    martial: state.stats.martial + (job.statGains.martial ?? 0),
  });

  return okResult(
    {
      ...state,
      silver: state.silver + pay,
      stats: nextStats,
      workXp: nextXp,
      workLevel: nextLevel,
      yearlyActionCounts: markActivityUsed(state, 'commoner_job'),
    },
    `ทำงาน「${job.name}」ได้รับค่าแรง ${formatCurrency(pay, { compact: true })}`,
    'commerce',
    job.name,
    'good',
    rng,
  );
}

// ==================== ROUND 8: PRISON SYSTEM (คุกหลวง) ====================

export function imprisonCharacter(
  state: GameState,
  years: number,
  reason: string,
  rng: RngFn = Math.random,
): GameState {
  const safeYears = Math.max(1, Math.round(years));
  const prevRem = Math.max(0, state.prison?.yearsRemaining ?? state.underworld.inPrisonYears ?? 0);
  const prevTotal = Math.max(0, state.prison?.totalSentence ?? prevRem);
  const nextRem = prevRem + safeYears;
  const bribeCost = Math.max(3500, nextRem * 4000);
  const nextPrison = {
    inPrison: true,
    yearsRemaining: nextRem,
    totalSentence: prevTotal + safeYears,
    reason: reason || 'ต้องโทษราชอาญา',
    escapeAttempts: state.prison?.escapeAttempts ?? 0,
    bribeCost,
    arrestedYear: state.prison?.arrestedYear ?? state.dynasty.yearNumber,
  };
  return {
    ...state,
    prison: nextPrison,
    underworld: {
      ...state.underworld,
      inPrisonYears: nextRem,
    },
    character: {
      ...state.character,
      yearsImprisoned: state.character.yearsImprisoned + safeYears,
    },
    logs: appendLog(
      state.logs,
      {
        year: state.dynasty.yearNumber,
        age: state.character.age,
        kind: 'underworld',
        title: 'ถูกจองจำในคุกหลวง',
        text: `ถูกตัดสินจำคุกหลวง ${safeYears} ปี ข้อหา「${nextPrison.reason}」`,
        tone: 'danger',
      },
      rng,
    ),
  };
}

export function servePrisonYear(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (!isImprisoned(state)) {
    return fail(state, 'เจ้ามิได้ถูกจองจำอยู่ในคุกหลวง');
  }
  const triggerPrisonEvent = PRISON_EVENTS.length > 0 && rng() < 0.55;
  const ticked = advanceYear(
    state,
    triggerPrisonEvent ? { eventPool: PRISON_EVENTS, rng } : { skipEvent: true, rng },
  );
  if (!ticked.character.alive) {
    return {
      state: ticked,
      ok: true,
      message: `สิ้นลมในคุกหลวง — ${ticked.character.causeOfDeath ?? 'สิ้นอายุขัย'}`,
      tone: 'danger',
    };
  }
  const released = !isImprisoned(ticked);
  return {
    state: ticked,
    ok: true,
    message: released
      ? 'ครบกำหนดโทษแล้ว! ประตูคุกหลวงเปิดออก เจ้าได้คืนสู่อิสรภาพ!'
      : `ผ่านไปอีก 1 ปีหลังลูกกรงเหล็ก (เหลือโทษอีก ${ticked.prison?.yearsRemaining ?? 0} ปี)`,
    tone: released ? 'good' : 'neutral',
  };
}

export function bribePrisonGuard(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (!isImprisoned(state) || !state.prison) {
    return fail(state, 'เจ้ามิได้ถูกจองจำอยู่ในคุกหลวง');
  }
  if (getActivityRemaining(state, 'prison_bribe') < 1) {
    return fail(state, 'ปีนี้เจ้าพยายามติดสินบนผู้คุมไปแล้ว รอปีหน้าก่อนจะถูกสงสัย');
  }
  const cost = state.prison.bribeCost;
  if (state.silver < cost) {
    return fail(state, `ทรัพย์ไม่พอติดสินบนผู้คุม (ต้องการ ${formatCurrency(cost)})`);
  }
  const success = rng() < 0.72;
  if (success) {
    const remAfter = Math.max(0, state.prison.yearsRemaining - 1);
    const released = remAfter === 0;
    return okResult(
      {
        ...state,
        silver: state.silver - cost,
        prison: released
          ? { ...state.prison, inPrison: false, yearsRemaining: 0 }
          : { ...state.prison, inPrison: true, yearsRemaining: remAfter, bribeCost: Math.round(cost * 0.9) },
        underworld: { ...state.underworld, inPrisonYears: remAfter },
        yearlyActionCounts: markActivityUsed(state, 'prison_bribe'),
        stats: clampStats({ ...state.stats, karma: state.stats.karma - 4 }),
      },
      released
        ? `ยัดตั๋วเงิน ${formatCurrency(cost)} ให้ผู้คุมใหญ่ ถูกปล่อยตัวออกจากคุกหลวงทันที!`
        : `ผู้คุมยอมช่วยผ่อนโทษให้ 1 ปี (จ่าย ${formatCurrency(cost)}, เหลือโทษอีก ${remAfter} ปี)`,
      'underworld',
      'ติดสินบนผู้คุม',
      'good',
      rng,
    );
  }
  const newYears = state.prison.yearsRemaining + 1;
  return okResult(
    {
      ...state,
      silver: state.silver - cost,
      prison: {
        ...state.prison,
        inPrison: true,
        yearsRemaining: newYears,
        totalSentence: state.prison.totalSentence + 1,
        bribeCost: Math.round(cost * 1.35),
      },
      underworld: { ...state.underworld, inPrisonYears: newYears },
      yearlyActionCounts: markActivityUsed(state, 'prison_bribe'),
      stats: clampStats({ ...state.stats, mind: state.stats.mind - 5 }),
    },
    `ผู้คุมรับเงินแล้วกลับนำเรื่องไปฟ้องหัวหน้า! เสีย ${formatCurrency(cost)} และถูกเพิ่มโทษอีก 1 ปี (เหลือ ${newYears} ปี)`,
    'underworld',
    'ติดสินบนล้มเหลว',
    'danger',
    rng,
  );
}

export function trainInPrison(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (!isImprisoned(state)) {
    return fail(state, 'เจ้ามิได้ถูกจองจำอยู่ในคุกหลวง');
  }
  if (getActivityRemaining(state, 'prison_train') < 1) {
    return fail(state, 'ปีนี้เจ้าฝึกวิชาในคุกไปแล้ว พักฟื้นร่างกายก่อน');
  }
  const martialGain = rangeInt(3, 6, rng);
  const qiGain = rangeInt(10, 18, rng);
  return okResult(
    {
      ...state,
      stats: clampStats({
        ...state.stats,
        martial: state.stats.martial + martialGain,
        mind: state.stats.mind + 4,
      }),
      jianghu: {
        ...state.jianghu,
        qiProgress: clamp(state.jianghu.qiProgress + qiGain, 0, 100),
      },
      yearlyActionCounts: markActivityUsed(state, 'prison_train'),
    },
    `เจ้าอาศัยความมืดในห้องขังฝึกหมัดเงียบและโคจรลมปราณ (วรยุทธ์ +${martialGain}, ลมปราณ +${qiGain}%)`,
    'jianghu',
    'ฝึกวิชาในคุกหลวง',
    'good',
    rng,
  );
}

export function attemptPrisonEscape(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (!isImprisoned(state) || !state.prison) {
    return fail(state, 'เจ้ามิได้ถูกจองจำอยู่ในคุกหลวง');
  }
  if (getActivityRemaining(state, 'prison_escape') < 1) {
    return fail(state, 'ปีนี้เจ้าวางแผนแหกคุกไปแล้ว ผู้คุมกำลังคุมเข้ม');
  }
  const chance = clamp(
    0.22 + state.stats.martial * 0.0055 + state.jianghu.qiRealm * 0.08,
    0.18,
    0.85,
  );
  const attempts = state.prison.escapeAttempts + 1;
  if (rng() < chance) {
    return okResult(
      {
        ...state,
        prison: { ...state.prison, inPrison: false, yearsRemaining: 0 },
        underworld: {
          ...state.underworld,
          inPrisonYears: 0,
          notoriety: clamp(state.underworld.notoriety + 18, 0, 100),
          bounty: state.underworld.bounty + 8000,
        },
        stats: clampStats({
          ...state.stats,
          reputation: state.stats.reputation - 12,
          mind: state.stats.mind + 10,
        }),
        yearlyActionCounts: markActivityUsed(state, 'prison_escape'),
      },
      'อาศัยค่ำคืนเดือนมืดสะเดาะโซ่ตรวนและพุ่งข้ามกำแพงคุกหลวงสำเร็จ! บัดนี้เป็นอิสระแต่มีหมายจับติดตามตัว',
      'underworld',
      'แหกคุกหลวงสำเร็จ!',
      'good',
      rng,
    );
  }
  const addYears = rng() < 0.45 ? 2 : 1;
  const newRem = state.prison.yearsRemaining + addYears;
  return okResult(
    {
      ...state,
      prison: {
        ...state.prison,
        inPrison: true,
        yearsRemaining: newRem,
        totalSentence: state.prison.totalSentence + addYears,
        escapeAttempts: attempts,
        bribeCost: Math.round(state.prison.bribeCost * 1.2),
      },
      underworld: { ...state.underworld, inPrisonYears: newRem },
      stats: clampStats({
        ...state.stats,
        health: Math.max(8, state.stats.health - 12),
        mind: state.stats.mind - 8,
      }),
      yearlyActionCounts: markActivityUsed(state, 'prison_escape'),
    },
    `แผนแหกคุกล้มเหลว! ถูกทหารยามจับได้ทุบตีบาดเจ็บและเพิ่มโทษอีก ${addYears} ปี (เหลือโทษรวม ${newRem} ปี)`,
    'underworld',
    'แหกคุกล้มเหลว',
    'danger',
    rng,
  );
}

// ==================== ROUND 8: HEIRLOOM ACTIONS ====================

function rollbackHeirloomDisplayBonus(
  state: GameState,
  item: GameState['heirlooms'][number],
): { clanPrestige: number; charisma: number } {
  if (!item.displayed) {
    return { clanPrestige: state.clanPrestige, charisma: state.stats.charisma };
  }
  const pDrop = item.displayBonusApplied?.prestige ?? HEIRLOOM_DISPLAY_PRESTIGE;
  const cDrop = item.displayBonusApplied?.charisma ?? HEIRLOOM_DISPLAY_CHARISMA;
  return {
    clanPrestige: clamp(state.clanPrestige - pDrop, 0, 100),
    charisma: clamp(state.stats.charisma - cDrop, 0, 100),
  };
}

export function sellHeirloom(
  state: GameState,
  heirloomId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = state.heirlooms.find((h) => h.id === heirloomId);
  if (!item) return fail(state, 'ไม่พบของวิเศษชิ้นนี้');
  if (item.pawned) return fail(state, 'ของชิ้นนี้ถูกจำนำอยู่ กรุณาไถ่คืนก่อนขาย');
  const price = Math.round(item.value * HEIRLOOM_SELL_RATIO);
  const rolled = rollbackHeirloomDisplayBonus(state, item);
  return okResult(
    {
      ...state,
      silver: state.silver + price,
      clanPrestige: rolled.clanPrestige,
      heirlooms: state.heirlooms.filter((h) => h.id !== heirloomId),
      stats: clampStats({ ...state.stats, charisma: rolled.charisma, mind: state.stats.mind - 2 }),
    },
    `ขายของวิเศษ「${item.name}」ได้รับเงินสด ${formatCurrency(price)} (${Math.round(HEIRLOOM_SELL_RATIO * 100)}% ของมูลค่า)`,
    'commerce',
    'ขายของวิเศษตระกูล',
    'neutral',
    rng,
  );
}

export function pawnHeirloom(
  state: GameState,
  heirloomId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = state.heirlooms.find((h) => h.id === heirloomId);
  if (!item) return fail(state, 'ไม่พบของวิเศษชิ้นนี้');
  if (item.pawned) return fail(state, 'ของชิ้นนี้อยู่ในโรงรับจำนำแล้ว');
  const cashNow = Math.round(item.value * 0.5);
  const debt = Math.round(item.value * 0.65);
  const rolled = rollbackHeirloomDisplayBonus(state, item);
  return okResult(
    {
      ...state,
      silver: state.silver + cashNow,
      clanPrestige: rolled.clanPrestige,
      stats: clampStats({ ...state.stats, charisma: rolled.charisma }),
      heirlooms: state.heirlooms.map((h) =>
        h.id === heirloomId
          ? { ...h, pawned: true, pawnDebt: debt, displayed: false, displayBonusApplied: undefined }
          : h,
      ),
    },
    `จำนำ「${item.name}」รับเงินสด ${formatCurrency(cashNow)} (ไถ่คืนได้ในราคา ${formatCurrency(debt)})`,
    'commerce',
    'จำนำของวิเศษ',
    'neutral',
    rng,
  );
}

export function redeemHeirloom(
  state: GameState,
  heirloomId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = state.heirlooms.find((h) => h.id === heirloomId);
  if (!item || !item.pawned) return fail(state, 'ของชิ้นนี้ไม่ได้ถูกจำนำไว้');
  const debt = item.pawnDebt ?? Math.round(item.value * 0.65);
  if (state.silver < debt) {
    return fail(state, `เงินสดไม่พอไถ่คืน (ต้องการ ${formatCurrency(debt)})`);
  }
  return okResult(
    {
      ...state,
      silver: state.silver - debt,
      heirlooms: state.heirlooms.map((h) =>
        h.id === heirloomId ? { ...h, pawned: false, pawnDebt: undefined } : h,
      ),
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 4 }),
    },
    `ไถ่คืน「${item.name}」จากโรงรับจำนำสำเร็จ (${formatCurrency(debt)})`,
    'commerce',
    'ไถ่คืนของวิเศษ',
    'good',
    rng,
  );
}

export function toggleDisplayHeirloom(
  state: GameState,
  heirloomId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = state.heirlooms.find((h) => h.id === heirloomId);
  if (!item) return fail(state, 'ไม่พบของวิเศษชิ้นนี้');
  if (item.pawned) return fail(state, 'ไม่สามารถตั้งโชว์ของที่ถูกจำนำอยู่ได้');
  const nextDisplayed = !item.displayed;
  if (nextDisplayed) {
    const nextPrestige = clamp(state.clanPrestige + HEIRLOOM_DISPLAY_PRESTIGE, 0, 100);
    const nextCharisma = clamp(state.stats.charisma + HEIRLOOM_DISPLAY_CHARISMA, 0, 100);
    const applied = {
      prestige: nextPrestige - state.clanPrestige,
      charisma: nextCharisma - state.stats.charisma,
    };
    return okResult(
      {
        ...state,
        clanPrestige: nextPrestige,
        stats: clampStats({ ...state.stats, charisma: nextCharisma }),
        heirlooms: state.heirlooms.map((h) =>
          h.id === heirloomId ? { ...h, displayed: true, displayBonusApplied: applied } : h,
        ),
      },
      `นำ「${item.name}」ตั้งโชว์ในห้องโถงใหญ่ บารมีตระกูลและสง่าราศีเพิ่มขึ้น!`,
      'clan',
      'ตั้งโชว์ของวิเศษ',
      'neutral',
      rng,
    );
  }
  const rolled = rollbackHeirloomDisplayBonus(state, item);
  return okResult(
    {
      ...state,
      clanPrestige: rolled.clanPrestige,
      stats: clampStats({ ...state.stats, charisma: rolled.charisma }),
      heirlooms: state.heirlooms.map((h) =>
        h.id === heirloomId ? { ...h, displayed: false, displayBonusApplied: undefined } : h,
      ),
    },
    `เก็บ「${item.name}」กลับเข้าหีบไม้เก็บรักษาอย่างมิดชิด`,
    'clan',
    'เก็บของวิเศษ',
    'neutral',
    rng,
  );
}

export function giftHeirloomToNpc(
  state: GameState,
  heirloomId: string,
  npcId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const item = state.heirlooms.find((h) => h.id === heirloomId);
  if (!item) return fail(state, 'ไม่พบของวิเศษชิ้นนี้');
  if (item.pawned) return fail(state, 'ของชิ้นนี้ถูกจำนำอยู่ กรุณาไถ่คืนก่อนมอบให้ผู้อื่น');
  const target = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!target) return fail(state, 'ไม่พบบุคคลผู้นี้แล้ว');
  const boost = item.rarity === 'imperial' ? 45 : item.rarity === 'rare' ? 38 : item.rarity === 'fine' ? 34 : 30;
  const rolled = rollbackHeirloomDisplayBonus(state, item);
  return okResult(
    {
      ...state,
      clanPrestige: rolled.clanPrestige,
      stats: clampStats({ ...state.stats, charisma: rolled.charisma }),
      heirlooms: state.heirlooms.filter((h) => h.id !== heirloomId),
      npcs: state.npcs.map((n) =>
        n.id === npcId
          ? {
              ...n,
              affinity: clamp(n.affinity + boost, -100, 100),
              jealousy: n.jealousy !== undefined ? clamp(n.jealousy - 30, 0, 100) : n.jealousy,
              memoryFlags: Array.from(new Set([...n.memoryFlags, 'gifted_treasure'])),
            }
          : n,
      ),
    },
    `มอบของวิเศษ「${item.name}」ให้แก่${target.name}! อีกฝ่ายซาบซึ้งใจยิ่งนัก (ความสัมพันธ์ +${boost})`,
    'clan',
    'มอบของวิเศษล้ำค่า',
    'good',
    rng,
  );
}

// ==================== QUEST REWARDS ====================

export function claimQuestReward(
  state: GameState,
  questId: string,
  rng: RngFn = Math.random,
): ActionResult {
  const quest = getActiveQuests(state).find((q) => q.id === questId);
  if (!quest) return fail(state, 'ไม่พบภารกิจนี้ในช่วงวัยปัจจุบัน');
  if (!quest.completed) return fail(state, `ภารกิจ「${quest.title}」ยังไม่สำเร็จ`);
  if (quest.claimed) return fail(state, `รับรางวัลภารกิจ「${quest.title}」ไปแล้ว`);

  const reward = quest.reward;
  const nextStats = { ...state.stats };
  if (reward.stats) {
    for (const [k, v] of Object.entries(reward.stats) as Array<[keyof typeof nextStats, number | undefined]>) {
      if (typeof v === 'number') nextStats[k] += v;
    }
  }

  const nextState: GameState = {
    ...state,
    silver: state.silver + (reward.silver ?? 0),
    clanPrestige: clamp(state.clanPrestige + (reward.clanPrestige ?? 0), 0, 100),
    stats: clampStats(nextStats),
    court: reward.merit
      ? { ...state.court, merit: state.court.merit + reward.merit }
      : state.court,
    jianghu: reward.jianghuFame
      ? { ...state.jianghu, jianghuFame: state.jianghu.jianghuFame + reward.jianghuFame }
      : state.jianghu,
    claimedQuestIds: Array.from(new Set([...(state.claimedQuestIds ?? []), quest.id])),
  };

  return okResult(
    nextState,
    `รับรางวัลภารกิจ「${quest.title}」สำเร็จ! ได้รับ ${reward.label}`,
    'milestone',
    'รางวัลภารกิจชีวิต',
    'good',
    rng,
  );
}

export function claimAllQuestRewards(
  state: GameState,
  rng: RngFn = Math.random,
): ActionResult {
  const claimable = getActiveQuests(state).filter((q) => q.completed && !q.claimed);
  if (claimable.length === 0) return fail(state, 'ยังไม่มีรางวัลภารกิจให้กดรับ');
  let cur = state;
  let totalSilver = 0;
  for (const q of claimable) {
    const r = claimQuestReward(cur, q.id, rng);
    if (r.ok) {
      cur = r.state;
      totalSilver += q.reward.silver ?? 0;
    }
  }
  return okResult(
    cur,
    `รับรางวัลภารกิจทั้งหมด ${claimable.length} รายการ${totalSilver > 0 ? ` (รับเงินรวม ${formatCurrency(totalSilver, { compact: true })})` : ''}`,
    'milestone',
    'รับรางวัลภารกิจทั้งหมด',
    'good',
    rng,
  );
}

// ==================== GRAND PROJECTS (LATE-GAME WEALTH SINKS) ====================

export interface GrandProjectDef {
  id:
    | 'relief_granary'
    | 'frontier_supply'
    | 'clan_academy'
    | 'martial_sect_patron'
    | 'grand_pagoda'
    | 'ancestral_monument';
  title: string;
  subtitle: string;
  cost: Currency;
  oncePerLife: boolean;
  flagKey?: string;
  minAge: number;
  effectLabel: string;
}

export const GRAND_PROJECTS: GrandProjectDef[] = [
  {
    id: 'relief_granary',
    title: 'สร้างยุ้งฉางหลวงช่วยราษฎร',
    subtitle: 'กักตุนข้าวเปลือกช่วยผู้ประสบภัยแล้งทั่วแคว้น (ทำซ้ำได้)',
    cost: 150000,
    oncePerLife: false,
    minAge: 18,
    effectLabel: 'แผ่นดินมั่นคง +6 · คุณธรรม +16 · ชื่อเสียง +18 · บารมี +6 · ผลงาน +15',
  },
  {
    id: 'frontier_supply',
    title: 'ส่งเสบียงหนุนทัพชายแดน',
    subtitle: 'บริจาคเสบียงและม้าศึกเสริมแนวป้องกันแผ่นดิน (ทำซ้ำได้)',
    cost: 250000,
    oncePerLife: false,
    minAge: 18,
    effectLabel: 'แผ่นดินมั่นคง +8 · ชื่อเสียง +22 · บารมี +8 · ผลงาน +30 · ความโปรดปราน +10',
  },
  {
    id: 'clan_academy',
    title: 'ก่อตั้งสำนักศึกษาประจำตระกูล',
    subtitle: 'เปิดหอตำราอบรมบุตรหลานและบัณฑิตยากไร้ (ครั้งเดียวต่อรุ่น)',
    cost: 300000,
    oncePerLife: true,
    flagKey: 'proj_clan_academy',
    minAge: 20,
    effectLabel: 'บารมี +12 · ปัญญา +8 · ความสุข +8 · ลูกหลานสนิท +10 และปัญญา +6',
  },
  {
    id: 'martial_sect_patron',
    title: 'อุปถัมภ์สำนักยุทธ์สร้างหอฝึก',
    subtitle: 'บริจาคทรัพย์สร้างลานประลองและซื้อตำราวิชา (ครั้งเดียวต่อรุ่น)',
    cost: 350000,
    oncePerLife: true,
    flagKey: 'proj_martial_sect_patron',
    minAge: 18,
    effectLabel: 'ชื่อเสียงยุทธภพ +28 · ปราณ +35 · วรยุทธ์ +8 · บารมี +10',
  },
  {
    id: 'grand_pagoda',
    title: 'บูรณะมหาเจดีย์และสร้างตำหนักบุญ',
    subtitle: 'มหากุศลครั้งใหญ่ที่ชาวบ้านกล่าวขานไปทั่วแผ่นดิน (ครั้งเดียวต่อรุ่น)',
    cost: 500000,
    oncePerLife: true,
    flagKey: 'proj_grand_pagoda',
    minAge: 20,
    effectLabel: 'คุณธรรม +30 · ความสุข +14 · สุขภาพ +6 · ชื่อเสียง +30 · บารมี +18',
  },
  {
    id: 'ancestral_monument',
    title: 'สร้างศาลบรรพชนหินอ่อนประจำตระกูล',
    subtitle: 'สลักชื่อวงศ์ตระกูลไว้กลางนครหลวงให้ลูกหลานสืบไป (ครั้งเดียวต่อรุ่น)',
    cost: 800000,
    oncePerLife: true,
    flagKey: 'proj_ancestral_monument',
    minAge: 22,
    effectLabel: 'บารมี +25 · ชื่อเสียง +40 · ความสุข +16 · ความโปรดปราน +12 · กตัญญู +15',
  },
];

export function fundGrandProject(
  state: GameState,
  projectId: GrandProjectDef['id'],
  rng: RngFn = Math.random,
): ActionResult {
  const def = GRAND_PROJECTS.find((p) => p.id === projectId);
  if (!def) return fail(state, 'ไม่พบโครงการนี้');
  if (state.character.age < def.minAge) {
    return fail(state, `ต้องมีอายุ ${def.minAge} ปีขึ้นไปจึงจะลงทุนโครงการใหญ่ได้`);
  }
  if (def.oncePerLife && def.flagKey && state.storyFlags[def.flagKey]) {
    return fail(state, `เจ้าได้สร้าง「${def.title}」สำเร็จแล้วในชาตินี้`);
  }
  if (getActivityRemaining(state, 'grand_project') < 1) {
    return fail(state, 'ปีนี้เจ้าลงทุนโครงการใหญ่ครบโควตาแล้ว ลองปีหน้า');
  }
  if (state.silver < def.cost) {
    return fail(state, `เงินสดติดตัวไม่พอ (ต้องการ ${formatCurrency(def.cost, { compact: true })})`);
  }

  let silver = state.silver - def.cost;
  let clanPrestige = state.clanPrestige;
  let stats = { ...state.stats };
  let dynasty = { ...state.dynasty };
  let court = { ...state.court };
  let jianghu = { ...state.jianghu };
  let npcs = state.npcs;
  const storyFlags = { ...state.storyFlags };
  let totalCharityGiven = state.character.totalCharityGiven;

  if (def.id === 'relief_granary') {
    dynasty.stability = clamp(dynasty.stability + 6, 5, 100);
    dynasty.grainPriceMod = Number(clamp(dynasty.grainPriceMod - 0.18, 0.65, 2.35).toFixed(2));
    stats = clampStats({ ...stats, karma: stats.karma + 16, reputation: stats.reputation + 18, mind: stats.mind + 5 });
    clanPrestige = clamp(clanPrestige + 6, 0, 100);
    court.merit += 15;
    totalCharityGiven += def.cost;
  } else if (def.id === 'frontier_supply') {
    dynasty.stability = clamp(dynasty.stability + 8, 5, 100);
    stats = clampStats({ ...stats, reputation: stats.reputation + 22, karma: stats.karma + 8 });
    clanPrestige = clamp(clanPrestige + 8, 0, 100);
    court.merit += 30;
    court.emperorFavor = clamp(court.emperorFavor + 10, 0, 100);
    court.investigationRisk = clamp(court.investigationRisk - 10, 0, 100);
    totalCharityGiven += def.cost;
  } else if (def.id === 'clan_academy') {
    clanPrestige = clamp(clanPrestige + 12, 0, 100);
    stats = clampStats({ ...stats, intellect: stats.intellect + 8, mind: stats.mind + 8, reputation: stats.reputation + 14 });
    npcs = npcs.map((n) =>
      n.alive && n.relation === 'child'
        ? {
            ...n,
            affinity: clamp(n.affinity + 10, -100, 100),
            stats: { ...n.stats, intellect: clamp(n.stats.intellect + 6, 0, 100) },
          }
        : n,
    );
  } else if (def.id === 'martial_sect_patron') {
    jianghu = {
      ...jianghu,
      jianghuFame: jianghu.jianghuFame + 28,
      qiProgress: jianghu.qiProgress + 35,
    };
    stats = clampStats({ ...stats, martial: stats.martial + 8, reputation: stats.reputation + 10 });
    clanPrestige = clamp(clanPrestige + 10, 0, 100);
  } else if (def.id === 'grand_pagoda') {
    stats = clampStats({
      ...stats,
      karma: stats.karma + 30,
      mind: stats.mind + 14,
      health: stats.health + 6,
      reputation: stats.reputation + 30,
    });
    clanPrestige = clamp(clanPrestige + 18, 0, 100);
    totalCharityGiven += def.cost;
  } else if (def.id === 'ancestral_monument') {
    clanPrestige = clamp(clanPrestige + 25, 0, 100);
    stats = clampStats({
      ...stats,
      reputation: stats.reputation + 40,
      mind: stats.mind + 16,
      filial: stats.filial + 15,
    });
    court.emperorFavor = clamp(court.emperorFavor + 12, 0, 100);
  }

  if (def.flagKey) {
    storyFlags[def.flagKey] = true;
  }

  return okResult(
    {
      ...state,
      silver,
      clanPrestige,
      stats,
      dynasty,
      court,
      jianghu,
      npcs,
      storyFlags,
      character: { ...state.character, totalCharityGiven },
      yearlyActionCounts: markActivityUsed(state, 'grand_project'),
    },
    `สำเร็จโครงการ「${def.title}」 (ใช้ทุน ${formatCurrency(def.cost, { compact: true })})! ${def.effectLabel}`,
    'milestone',
    'โครงการใหญ่แห่งแผ่นดิน',
    'good',
    rng,
  );
}

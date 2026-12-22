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
  GameState,
  Gender,
  GoodsId,
  HaggleMinigameState,
  NpcPerson,
  PropertyType,
  QiRealm,
  RegionId,
  SectId,
  UnderworldState,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pick, rangeInt, uid, type RngFn } from '../utils/rng';
import { randomAppearance } from './appearance';
import { checkAgeGate } from './ageGates';
import { createChildNpc, normalizeWillShares } from './characterFactory';
import {
  addConditionIfAbsent,
  appendLog,
  clampStats,
  getRegionMarketPrice,
  getTravelCost,
  hasTraitEffect,
} from './helpers';
import { evaluateNewAchievements } from './legacyEngine';
import {
  createPlayerDuelFighter,
  getQiRealmHintBonus,
  startDiceMinigame,
  startDuelMinigame,
  startExamMinigame,
  startHaggleMinigame,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว กรุณาล่วงไปอีก 1 ปี');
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
    ap: state.ap - 1,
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

export function startCaravanHaggle(
  state: GameState,
  targetRegion: RegionId,
  goodsId: GoodsId,
  mode: 'buy' | 'sell',
  quantity: number,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'caravan_haggle');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยออกกองคาราวาน (${gate.reason})`);
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const qty = Math.max(1, Math.min(20, Math.round(quantity)));

  if (mode === 'sell') {
    const owned = state.cargo.find((c) => c.goodsId === goodsId);
    if (!owned || owned.quantity < qty) {
      return fail(state, 'สินค้าชนิดนี้ในกองคาราวานมีไม่เพียงพอ');
    }
  }

  const travelFee = targetRegion === state.character.regionId ? 0 : Math.round(getTravelCost(state, targetRegion) * 0.6);
  if (state.silver < travelFee) {
    return fail(state, `ค่าคุ้มกันคาราวานไม่พอ (ต้องการ ${formatCurrency(travelFee, { compact: true })})`);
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
  });

  const next: GameState = {
    ...state,
    ap: state.ap - 1,
    silver: state.silver - travelFee,
    activeMinigame: session,
    phase: 'minigame',
  };

  return {
    state: next,
    ok: true,
    message: `เปิดฉากต่อรอง${mode === 'buy' ? 'ซื้อ' : 'ขาย'}${GOODS_DEFS[goodsId].name} ณ ${REGIONS[targetRegion].name}`,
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
    }
  }

  const next: GameState = {
    ...state,
    silver,
    cargo,
    character: {
      ...state.character,
      totalCaravansCompleted: totalCaravans,
    },
    activeMinigame: null,
    phase: 'playing',
  };

  return okResult(next, msg, 'commerce', 'สรุปการต่อรองคาราวาน', tone, rng);
}

// ==================== SELF-CULTIVATION ====================

export function studyBooks(state: GameState, rng: RngFn = Math.random): ActionResult {
  const gate = checkAgeGate(state.character.age, 'study_books');
  if (!gate.unlocked) return fail(state, `อายุยังน้อยเกินไปที่จะร่ำเรียนตำรา (${gate.reason})`);
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const gain = rangeInt(3, 6, rng) + (hasTraitEffect(state, TRAITS, 'eidetic_memory') ? 3 : 0);
  const next: GameState = {
    ...state,
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const gain = rangeInt(3, 6, rng) + (hasTraitEffect(state, TRAITS, 'natural_meridians') ? 2 : 0);
  const qiGain = rangeInt(8, 15, rng);
  const next: GameState = {
    ...state,
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');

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
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  if (state.jianghu.qiRealm < manual.minQiRealm) {
    return fail(state, `ต้องมีลมปราณขั้น「${QI_REALM_MAP[manual.minQiRealm].name}」ขึ้นไป`);
  }
  if (state.silver < manual.price) {
    return fail(state, `ทรัพย์ไม่พอซื้อตำรา (ต้องการ ${formatCurrency(manual.price, { compact: true })})`);
  }

  const next: GameState = {
    ...state,
    ap: state.ap - 1,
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

export function startImperialExam(
  state: GameState,
  tier: 'county' | 'provincial' | 'palace',
  rng: RngFn = Math.random,
): ActionResult {
  if (state.character.age < 12) return fail(state, 'อายุยังน้อยเกินกว่าจะเข้าห้องสอบเคอจวี่ (เปิดเมื่ออายุ 12 ปี)');
  if (tier !== 'county' && state.character.age < 16) {
    return fail(state, 'การสอบระดับมณฑลและหน้าพระพักตร์เปิดเมื่ออายุ 16 ปี');
  }
  if (state.character.gender === 'female' && !state.court.disguisedAsMale) {
    return fail(state, 'ตามกฎราชวงศ์ สตรีมิอาจเข้าสอบตรงๆ ต้องปลอมตัวเป็นชายเสียก่อน!');
  }
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  if (state.court.lastExamYear === state.dynasty.yearNumber) {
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
      ap: state.ap - 1,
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
      court.examRank = court.examRank === 'none' ? 'xiucai' : court.examRank;
      silver += 6000;
      stats = clampStats({ ...stats, reputation: stats.reputation + 15, mind: stats.mind + 12 });
    } else if (exam.tier === 'provincial') {
      court.examRank = 'juren';
      silver += 15000;
      stats = clampStats({ ...stats, reputation: stats.reputation + 24, mind: stats.mind + 16 });
      if (court.officeRank === 0) {
        court.officeRank = 9;
        court.track = 'civil';
        court.officeTitle = CIVIL_RANKS[0].title;
      }
    } else {
      if (exam.correctCount === 5) {
        court.examRank = 'zhuangyuan';
        court.officeRank = 6;
        court.track = 'civil';
        court.officeTitle = CIVIL_RANKS.find((r) => r.rank === 6)?.title ?? CIVIL_RANKS[0].title;
        silver += 45000;
      } else {
        court.examRank = 'jinshi';
        court.officeRank = court.officeRank === 0 ? 7 : court.officeRank;
        court.track = 'civil';
        court.officeTitle = CIVIL_RANKS.find((r) => r.rank === 7)?.title ?? CIVIL_RANKS[0].title;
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
    { ...state, silver, stats, court },
    `ตัดสิน「${c.title}」: ${opt.label} (${opt.flavor})${promoMsg}`,
    'court',
    'พิจารณาคดีประจำปี',
    opt.corruptionDelta > 0 ? 'neutral' : 'good',
    rng,
  );
}

export function submitMemorial(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.court.officeRank === 0) return fail(state, 'ต้องรับราชการเสียก่อนจึงจะถวายฎีกาได้');
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');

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
    { ...state, ap: state.ap - 1, court },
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    { ...state, ap: state.ap - 1, court, stats },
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
    { ...state, silver: state.silver - safeAmt, court, stats, character },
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');

  const court = { ...state.court };
  if (court.innerPalaceRank === 0) {
    court.innerPalaceRank = 1;
    court.innerPalaceTitle = INNER_PALACE_RANKS[1].title;
    court.emperorFavor = clamp(court.emperorFavor + 18, 0, 100);
    return okResult(
      { ...state, ap: state.ap - 1, court },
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
      { ...state, ap: state.ap - 1, court },
      `องค์จักรพรรดิทรงโปรดปรานยิ่งนัก! แต่งตั้งเจ้าเป็น「${target.title}」!`,
      'court',
      'เลื่อนขั้นวังหลัง',
      'good',
      rng,
    );
  }

  return okResult(
    { ...state, ap: state.ap - 1, court },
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    state: { ...state, ap: state.ap - 1, activeMinigame: session, phase: 'minigame' },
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

export function payGrudge(state: GameState, vendettaKey: string, rng: RngFn = Math.random): ActionResult {
  if (!state.jianghu.vendettas.includes(vendettaKey)) return fail(state, 'ไม่พบหนี้แค้นนี้');
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const settlementCost = 15000;
  if (state.silver >= settlementCost) {
    return okResult(
      {
        ...state,
        ap: state.ap - 1,
        silver: state.silver - settlementCost,
        jianghu: {
          ...state.jianghu,
          vendettas: state.jianghu.vendettas.filter((v) => v !== vendettaKey),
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
      ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const cost = Math.round(def.baseCost * (0.65 * biz.level));
  if (state.silver < cost) return fail(state, `เงินทุนไม่พอขยายกิจการ (ต้องการ ${formatCurrency(cost, { compact: true })})`);

  const businesses = state.businesses.map((b) =>
    b.id === businessId ? { ...b, level: b.level + 1, capital: b.capital + cost } : b,
  );
  return okResult(
    { ...state, ap: state.ap - 1, silver: state.silver - cost, businesses },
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

export function buyProperty(
  state: GameState,
  type: PropertyType,
  rng: RngFn = Math.random,
): ActionResult {
  const gate = checkAgeGate(state.character.age, 'property');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยซื้ออสังหาริมทรัพย์ (${gate.reason})`);
  const def = PROPERTY_DEFS[type];
  if (!def) return fail(state, 'ไม่พบอสังหาริมทรัพย์นี้');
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
  const price = Math.round(prop.value * 0.85);
  return okResult(
    {
      ...state,
      silver: state.silver + price,
      properties: state.properties.filter((p) => p.id !== propertyId),
    },
    `ขาย「${prop.name}」ได้รับเงินสด ${formatCurrency(price, { compact: true })}`,
    'commerce',
    'ขายอสังหาริมทรัพย์',
    'neutral',
    rng,
  );
}

export function startDiceHall(state: GameState, betAmount: Currency): ActionResult {
  const gate = checkAgeGate(state.character.age, 'dice_hall');
  if (!gate.unlocked) return fail(state, `ยังไม่ถึงวัยเข้าโรงบ่อน (${gate.reason})`);
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const safeBet = Math.max(500, Math.round(betAmount));
  if (state.silver < safeBet) return fail(state, 'เงินสดไม่พอวางเดิมพันในโรงบ่อน');
  const canDetect = state.stats.intellect >= 65 || hasTraitEffect(state, TRAITS, 'hawk_eye');
  const session = startDiceMinigame({ betAmount: safeBet, canDetectCheat: canDetect });
  return {
    state: { ...state, ap: state.ap - 1, activeMinigame: session, phase: 'minigame' },
    ok: true,
    message: 'ก้าวเข้าสู่โรงบ่อนทอยเต๋า!',
    tone: 'neutral',
  };
}

export function finishDiceMinigame(
  state: GameState,
  dice: DiceMinigameState,
  rng: RngFn = Math.random,
): ActionResult {
  const nextSilver = Math.max(0, state.silver + dice.netProfit);
  const caught = dice.accuseResult?.includes('จับได้คาหนังคาเขา') ? 1 : 0;
  return okResult(
    {
      ...state,
      silver: nextSilver,
      character: {
        ...state.character,
        timesCheaterCaught: state.character.timesCheaterCaught + caught,
      },
      activeMinigame: null,
      phase: 'playing',
    },
    `ลุกจากโรงบ่อน ผลสุทธิ ${formatCurrency(dice.netProfit, { compact: true, signed: true })}`,
    'commerce',
    'ออกจากโรงบ่อน',
    dice.netProfit >= 0 ? 'good' : 'bad',
    rng,
  );
}

export function giveCharity(state: GameState, amount: Currency, rng: RngFn = Math.random): ActionResult {
  const safeAmt = Math.max(1000, Math.round(amount));
  if (state.silver < safeAmt) return fail(state, 'ทรัพย์ไม่พอทำทาน');
  const karmaGain = clamp(Math.round(safeAmt / 1500), 2, 18);
  const repGain = clamp(Math.round(safeAmt / 2000), 2, 15);
  return okResult(
    {
      ...state,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const hasSpouse = state.npcs.some((n) => n.alive && n.relation === 'spouse');
  if (!asConcubine && hasSpouse) return fail(state, 'เจ้ามีคู่ครองเอกอยู่แล้ว');
  if (asConcubine && !hasSpouse) return fail(state, 'ต้องแต่งคู่ครองเอกก่อนจึงรับอนุภรรยาได้');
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
    roleTitle: asConcubine ? 'อนุภรรยาเรือนหลัง' : partnerGender === 'female' ? 'ภรรยาเอก' : 'สามีคู่ชีวิต',
    traits: [],
    memoryFlags: asConcubine ? ['jealous_feud'] : ['arranged_marriage'],
    appearance: randomAppearance(partnerGender, undefined, rng),
    regionId: state.character.regionId,
    isPrimarySpouse: !asConcubine,
  };

  return okResult(
    {
      ...state,
      ap: state.ap - 1,
      silver: state.silver - cost,
      npcs: [...npcs, newPartner],
      clanPrestige: clamp(state.clanPrestige + (asConcubine ? 1 : 4), 0, 100),
    },
    asConcubine
      ? `รับ${name}เข้าเป็นอนุภรรยาเรือนหลังสำเร็จ (ระวังไฟหึงหวงในจวน!)`
      : `เข้าพิธีวิวาห์กับ${name} อย่างสมเกียรติ`,
    'clan',
    asConcubine ? 'รับอนุภรรยา' : 'เกี้ยวมงคลวิวาห์',
    'good',
    rng,
  );
}

export function tryHaveChild(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const partner = state.npcs.find((n) => n.alive && (n.relation === 'spouse' || n.relation === 'concubine'));
  if (!partner) return fail(state, 'ต้องมีคู่ครองหรืออนุภรรยาก่อน');
  const child = createChildNpc(state, partner, undefined, rng);
  return okResult(
    { ...state, ap: state.ap - 1, npcs: [...state.npcs, child] },
    `ได้บุตรสืบสกุลนาม「${child.name}」 หน้าตาละม้ายคล้ายพ่อแม่!`,
    'clan',
    'ทายาทกำเนิดใหม่',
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    { ...state, ap: state.ap - 1, silver: state.silver - fee, npcs, stats: clampStats({ ...state.stats, filial: state.stats.filial + 2 }) },
    'ส่งบุตรร่ำเรียนกับอาจารย์ผู้ทรงคุณวุฒิ ความสัมพันธ์แน่นแฟ้นขึ้น',
    'clan',
    'อบรมสั่งสอนทายาท',
    'good',
    rng,
  );
}

export function disciplineChild(state: GameState, childId: string, rng: RngFn = Math.random): ActionResult {
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    { ...state, ap: state.ap - 1, npcs },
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    { ...state, ap: state.ap - 1, npcs, stats: clampStats({ ...state.stats, mind: state.stats.mind + 6 }) },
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
    { ...state, silver: state.silver - safeAmt, npcs },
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  return okResult(
    {
      ...state,
      ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const cost = 5000;
  if (state.silver < cost) return fail(state, `ต้องมีเงินปลุกระดมพล ${formatCurrency(cost, { compact: true })}`);
  const gained = rangeInt(40, 90, rng) + Math.round(state.stats.charisma * 0.8);
  return okResult(
    {
      ...state,
      ap: state.ap - 1,
      silver: state.silver - cost,
      underworld: {
        ...state.underworld,
        followers: state.underworld.followers + gained,
        notoriety: clamp(state.underworld.notoriety + 8, 0, 100),
      },
    },
    `ซ่องสุมกำลังพลเพิ่มได้ +${gained} นาย!`,
    'underworld',
    'ระดมพลก่อการ',
    'neutral',
    rng,
  );
}

export function gatherSupplies(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const cost = 4000;
  if (state.silver < cost) return fail(state, `ต้องมีเงินกว้านซื้อเสบียง ${formatCurrency(cost, { compact: true })}`);
  const gained = rangeInt(50, 100, rng);
  return okResult(
    {
      ...state,
      ap: state.ap - 1,
      silver: state.silver - cost,
      underworld: { ...state.underworld, supplies: state.underworld.supplies + gained },
    },
    `ลักลอบสะสมเสบียงอาวุธเพิ่ม +${gained} หน่วย`,
    'underworld',
    'สะสมเสบียง',
    'neutral',
    rng,
  );
}

export function winPeopleSupport(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const gain = rangeInt(8, 15, rng);
  return okResult(
    {
      ...state,
      ap: state.ap - 1,
      underworld: {
        ...state.underworld,
        peopleSupport: clamp(state.underworld.peopleSupport + gain, 0, 100),
      },
      stats: clampStats({ ...state.stats, reputation: state.stats.reputation + 4 }),
    },
    `แจกเสบียงและปลอบขวัญราษฎร ใจประชาชนหนุนหลังเพิ่ม +${gain}%`,
    'underworld',
    'ครองใจราษฎร',
    'good',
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const isBaby = state.character.age <= 3;
  const hpGain = rangeInt(2, 5, rng);
  const intGain = rangeInt(1, 3, rng);
  const next: GameState = {
    ...state,
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
  const hpGain = rangeInt(2, 5, rng);
  const martialGain = rangeInt(1, 3, rng);
  const next: GameState = {
    ...state,
    ap: state.ap - 1,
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
  if (state.ap < 1) return fail(state, 'แรงกายปีนี้หมดแล้ว');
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
    ap: state.ap - 1,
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

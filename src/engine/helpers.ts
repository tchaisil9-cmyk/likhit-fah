import { GOODS_DEFS } from '../data/commerce';
import { ILLNESSES } from '../data/health';
import { REGIONS, REGION_ERA_MODIFIERS } from '../data/regions';
import type {
  ConditionId,
  CoreStats,
  Currency,
  GameState,
  GoodsId,
  IllnessCondition,
  LogEntry,
  LogKind,
  NpcPerson,
  RegionId,
  StatKey,
  WarningItem,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, uid, type RngFn } from '../utils/rng';

export const STAT_LABELS_TH: Record<StatKey, string> = {
  health: 'สุขภาพ',
  mind: 'ความสุข',
  intellect: 'ปัญญา',
  charisma: 'เสน่ห์',
  martial: 'วรยุทธ์',
  reputation: 'ชื่อเสียง',
  karma: 'คุณธรรม',
  filial: 'ความกตัญญู',
};

export const NPC_MEMORY_LABELS_TH: Record<string, string> = {
  saved_life: 'เคยช่วยชีวิต',
  betrayed: 'เคยถูกหักหลัง',
  sued_in_court: 'เคยฟ้องร้องในศาล',
  favored_heir: 'ได้รับเลือกเป็นทายาทเอก',
  disinherited: 'ถูกตัดสิทธิ์มรดก',
  spared_enemy: 'เคยไว้ชีวิต',
  humiliated: 'เคยถูกเหยียดหยาม',
  gifted_treasure: 'เคยได้รับของกำนัลล้ำค่า',
  protected_in_court: 'เคยได้รับการปกป้องในราชสำนัก',
  reconciled: 'เคยคืนดีกันแล้ว',
  arranged_marriage: 'สมรสตามคำผู้ใหญ่',
  jealous_feud: 'บาดหมางในเรือนใน',
  strict_discipline: 'ถูกสั่งสอนเข้มงวด',
  nurtured_well: 'ได้รับการอบรมอย่างดียิ่ง',
};

export const RELATION_LABELS_TH: Record<NpcPerson['relation'], string> = {
  father: 'พ่อ',
  mother: 'แม่',
  spouse: 'คู่แต่งงาน',
  concubine: 'ภรรยารอง',
  lover: 'คนรัก',
  crush: 'คนคุย',
  child: 'ลูก',
  sibling: 'พี่น้อง',
  nephew_niece: 'หลาน',
  mentor: 'อาจารย์',
  rival: 'คู่ปรับ',
  friend: 'เพื่อน',
  patron: 'ผู้อุปถัมภ์',
};

/** Exact Thai kinship label distinguishing older/younger siblings, twins, half-siblings, and adopted siblings. */
export function getNpcRelationLabelTh(
  npc: Pick<NpcPerson, 'relation' | 'gender' | 'age' | 'motherId' | 'roleTitle' | 'romanceStage'>,
  playerAge: number,
  playerMotherId?: string,
): string {
  if (npc.relation === 'lover' && npc.romanceStage === 'engaged') {
    return 'คู่หมั้น';
  }
  if (npc.relation === 'nephew_niece') {
    return npc.gender === 'male' ? 'หลานชาย' : 'หลานสาว';
  }
  if (npc.relation === 'sibling') {
    const isMale = npc.gender === 'male';
    const isAdopted = Boolean(npc.roleTitle?.includes('บุญธรรม'));
    if (isAdopted) {
      if (npc.age > playerAge) return isMale ? 'พี่ชายบุญธรรม' : 'พี่สาวบุญธรรม';
      if (npc.age < playerAge) return isMale ? 'น้องชายบุญธรรม' : 'น้องสาวบุญธรรม';
      return isMale ? 'พี่น้องบุญธรรม (ชาย)' : 'พี่น้องบุญธรรม (หญิง)';
    }
    if (npc.age > playerAge) return isMale ? 'พี่ชาย' : 'พี่สาว';
    if (npc.age < playerAge) return isMale ? 'น้องชาย' : 'น้องสาว';
    // Same age: check motherId when both are known to distinguish twins vs half-siblings
    if (playerMotherId && npc.motherId && playerMotherId !== npc.motherId) {
      return isMale ? 'พี่น้องต่างมารดา (ชาย)' : 'พี่น้องต่างมารดา (หญิง)';
    }
    return isMale ? 'แฝดชาย' : 'แฝดหญิง';
  }
  return RELATION_LABELS_TH[npc.relation];
}

/** Translate any NPC memory flag key cleanly into Thai prose without raw snake_case leaks. */
export function formatMemoryFlagTh(flag: string): string {
  if (NPC_MEMORY_LABELS_TH[flag]) return NPC_MEMORY_LABELS_TH[flag];
  return 'มีเรื่องราวผูกพันในอดีต';
}

export function clampStats(stats: CoreStats): CoreStats {
  return {
    health: Math.round(clamp(stats.health, 0, 100)),
    mind: Math.round(clamp(stats.mind, 0, 100)),
    intellect: Math.round(clamp(stats.intellect, 0, 100)),
    charisma: Math.round(clamp(stats.charisma, 0, 100)),
    martial: Math.round(clamp(stats.martial, 0, 100)),
    reputation: Math.round(clamp(stats.reputation, -100, 100)),
    karma: Math.round(clamp(stats.karma, -100, 100)),
    filial: Math.round(clamp(stats.filial, 0, 100)),
  };
}

export function applyStatDelta(base: CoreStats, delta?: Partial<CoreStats>): CoreStats {
  if (!delta) return base;
  return clampStats({
    health: base.health + (delta.health ?? 0),
    mind: base.mind + (delta.mind ?? 0),
    intellect: base.intellect + (delta.intellect ?? 0),
    charisma: base.charisma + (delta.charisma ?? 0),
    martial: base.martial + (delta.martial ?? 0),
    reputation: base.reputation + (delta.reputation ?? 0),
    karma: base.karma + (delta.karma ?? 0),
    filial: base.filial + (delta.filial ?? 0),
  });
}

/** Single source of truth for whether the character is currently imprisoned. */
export function isImprisoned(
  state: Pick<GameState, 'prison' | 'underworld'> | {
    prison?: GameState['prison'];
    underworld?: Pick<GameState['underworld'], 'inPrisonYears'>;
  },
): boolean {
  const prisonRem =
    state.prison && state.prison.inPrison !== false ? state.prison.yearsRemaining : 0;
  const legacyRem = state.underworld?.inPrisonYears ?? 0;
  return prisonRem > 0 || legacyRem > 0;
}

/** Calculate effective stats factoring in active illnesses, poisons, and unpawned heirloom bonuses. */
export function getEffectiveStats(state: Pick<GameState, 'stats' | 'character' | 'heirlooms'>): CoreStats {
  let effective: CoreStats = { ...state.stats };
  for (const heirloom of state.heirlooms) {
    if (heirloom.pawned) continue;
    effective = applyStatDelta(effective, heirloom.bonuses);
  }
  for (const cond of state.character.conditions) {
    effective = applyStatDelta(effective, cond.statPenalties);
  }
  return clampStats(effective);
}

export function createIllnessInstance(id: ConditionId, source: string): IllnessCondition {
  const def = ILLNESSES[id];
  return {
    id: def.id,
    name: def.name,
    hanzi: def.hanzi ?? '',
    kind: def.kind,
    severity: def.severity,
    yearsActive: 0,
    statPenalties: { ...def.statPenalties },
    yearlyHealthLoss: def.yearlyHealthLoss,
    fatalRiskBase: def.fatalRiskBase,
    source,
    cureHint: def.cureHint,
  };
}

export function addConditionIfAbsent(
  conditions: IllnessCondition[],
  id: ConditionId,
  source: string,
): IllnessCondition[] {
  if (conditions.some((c) => c.id === id)) return conditions;
  return [...conditions, createIllnessInstance(id, source)];
}

export function appendLog(
  logs: LogEntry[],
  entry: {
    year: number;
    age: number;
    kind: LogKind;
    title?: string;
    text: string;
    tone?: LogEntry['tone'];
  },
  rng: RngFn = Math.random,
  maxKeep = 220,
): LogEntry[] {
  const item: LogEntry = {
    id: uid('log', rng),
    year: entry.year,
    age: entry.age,
    kind: entry.kind,
    title: entry.title,
    text: entry.text,
    tone: entry.tone ?? 'neutral',
  };
  const next = [...logs, item];
  return next.length > maxKeep ? next.slice(next.length - maxKeep) : next;
}

/** Calculate market unit price for a trade good in a given region factoring rumors & era grainPriceMod. */
export function getRegionMarketPrice(
  state: Pick<GameState, 'dynasty' | 'marketRumors'>,
  regionId: RegionId,
  goodsId: GoodsId,
): Currency {
  const good = GOODS_DEFS[goodsId];
  const region = REGIONS[regionId];
  const regionMod = region.priceModifiers[goodsId] ?? 1;
  const eraMod = 0.75 + state.dynasty.grainPriceMod * 0.25;
  let rumorMod = 1;
  for (const rumor of state.marketRumors) {
    if (
      rumor.goodsId === goodsId &&
      rumor.expiresYear >= state.dynasty.yearNumber &&
      (rumor.regionId === regionId)
    ) {
      rumorMod *= rumor.multiplier;
    }
  }
  return Math.max(100, Math.round(good.basePrice * regionMod * eraMod * rumorMod));
}

export function getTravelCost(state: Pick<GameState, 'dynasty'>, toRegion: RegionId): Currency {
  const region = REGIONS[toRegion];
  const eraMult = REGION_ERA_MODIFIERS[state.dynasty.mood].travelCostMult;
  return Math.round(region.travelCost * eraMult);
}

export function getMaxApForState(state: Pick<GameState, 'character' | 'stats'>): number {
  if (state.character.age <= 5) return 2;
  if (state.character.age <= 11) return 3;
  if (state.character.age >= 70 || state.stats.health < 25) return 3;
  if (state.character.age >= 58 || state.stats.health < 45) return 4;
  return 5;
}

export function getTotalNetWorth(state: Pick<GameState, 'silver' | 'properties' | 'businesses' | 'heirlooms'>): Currency {
  const propValue = state.properties.reduce((sum, p) => sum + p.value, 0);
  const bizValue = state.businesses.reduce((sum, b) => sum + b.capital * b.level, 0);
  const heirloomValue = state.heirlooms.reduce((sum, h) => sum + h.value, 0);
  return Math.round(state.silver + propValue + bizValue + heirloomValue);
}

export function getKarmaLabel(karma: number): string {
  if (karma >= 70) return 'คนดีมีคุณธรรม';
  if (karma >= 35) return 'ฝ่ายดี';
  if (karma > -20) return 'เป็นกลาง';
  if (karma > -60) return 'เจ้าเล่ห์';
  return 'ฝ่ายร้าย';
}

export function hasTraitEffect(
  state: Pick<GameState, 'character'>,
  traitDefs: { id: string; effectKey?: string }[],
  effectKey: string,
): boolean {
  return state.character.traits.some((tid) => {
    const def = traitDefs.find((t) => t.id === tid);
    return def?.effectKey === effectKey;
  });
}

/** Generate cinnabar-red warning banners with clear Thai remedies whenever player is at risk. */
export function computeDangerWarnings(state: GameState): WarningItem[] {
  const warnings: WarningItem[] = [];

  if (state.stats.health <= 30 && state.character.alive) {
    warnings.push({
      id: 'warn_low_health',
      severity: state.stats.health <= 15 ? 'critical' : 'warn',
      title: 'สุขภาพแย่มาก!',
      description: `ร่างกายทรุดโทรมเหลือเพียง ${state.stats.health}/100 เสี่ยงเสียชีวิตหากไม่รีบรักษา`,
      remedyHint: 'ไปหอโอสถ เชิญหมอหลวง หรือพักผ่อนฟื้นฟูลมปราณทันที',
    });
  }

  for (const cond of state.character.conditions) {
    warnings.push({
      id: `warn_cond_${cond.id}`,
      severity: cond.severity >= 3 || state.stats.health <= 35 ? 'critical' : 'warn',
      title: `อาการ${cond.name}กำเริบ`,
      description: `กำลังลดสุขภาพปีละ ${cond.yearlyHealthLoss} หน่วย (เป็นมา ${cond.yearsActive + 1} ปี)`,
      remedyHint: cond.cureHint,
    });
  }

  if (state.court.executionWarning) {
    warnings.push({
      id: 'warn_execution',
      severity: 'critical',
      title: 'กำลังจะถูกจับกุม!',
      description: 'ราชสำนักเตรียมพิจารณาโทษประหารหรือริบทรัพย์ยกครัว!',
      remedyHint: 'รีบติดสินบนขุนนางใหญ่ ยื่นฎีกาขออภัยโทษ หรือหนีออกจากเมืองหลวง',
    });
  } else if (state.court.underInvestigation || state.court.investigationRisk >= 60) {
    warnings.push({
      id: 'warn_investigation',
      severity: 'warn',
      title: 'กำลังถูกสอบสวน',
      description: `ความเสี่ยงถูกสอบสวนเรื่องสินบนสูงถึง ${state.court.investigationRisk}%`,
      remedyHint: 'หยุดรับสินบน จ่ายเงินปิดปาก หรือหาขั้วอำนาจหนุนหลัง',
    });
  }

  if (state.court.disguisedAsMale && state.court.disguiseRisk >= 55) {
    warnings.push({
      id: 'warn_disguise',
      severity: state.court.disguiseRisk >= 80 ? 'critical' : 'warn',
      title: 'มีคนสงสัยว่าปลอมตัว!',
      description: `มีคนเริ่มสงสัยตัวจริงของคุณ (ความเสี่ยง ${state.court.disguiseRisk}%)`,
      remedyHint: 'ลาออกจากตำแหน่ง ติดสินบนปิดปาก หรือย้ายเมืองชั่วคราว',
    });
  }

  if (state.underworld.notoriety >= 65 || state.underworld.bounty >= 20000) {
    warnings.push({
      id: 'warn_bounty',
      severity: state.underworld.notoriety >= 85 ? 'critical' : 'warn',
      title: 'หมายจับทั่วแผ่นดิน',
      description: `ค่าหัวสูงถึง ${formatCurrency(state.underworld.bounty, { compact: true })} มือปราบและนักล่าค่าหัวกำลังไล่ล่า`,
      remedyHint: 'หลบเข้าสู่หุบเขายุทธภพ จ่ายเงินล้างโทษ หรือเตรียมกำลังก่อกบฏ',
    });
  }

  if (state.jianghu.vendettas.length > 0 && state.character.age >= 12) {
    warnings.push({
      id: 'warn_vendetta',
      severity: 'warn',
      title: `มีศัตรูตามล้างแค้น ${state.jianghu.vendettas.length} ราย`,
      description: 'ศัตรูอาจส่งมือสังหารมาดักซุ่มหรือสืบความแค้นไปถึงลูกหลาน',
      remedyHint: 'ฝึกวรยุทธ์เตรียมรับมือ หรือจัดการในหน้ายุทธภพ',
    });
  }

  const jealousSpouse = state.npcs.find(
    (n) => n.alive && (n.relation === 'spouse' || n.relation === 'concubine') && (n.jealousy ?? 0) >= 75,
  );
  if (jealousSpouse) {
    warnings.push({
      id: 'warn_jealousy',
      severity: 'warn',
      title: 'คู่ครองกำลังหึงหนัก!',
      description: `${jealousSpouse.name} กำลังโกรธและหึงหวง เสี่ยงเกิดเรื่องใส่ร้ายหรือวางยาพิษ!`,
      remedyHint: 'เข้าหน้าสัมพันธ์เพื่อพูดคุยหรือให้ของขวัญปลอบใจ',
    });
  }

  const disgruntledChild = state.npcs.find(
    (n) => n.alive && n.relation === 'child' && n.age >= 14 && (n.heirShare ?? 0) === 0 && n.affinity <= 20,
  );
  if (disgruntledChild) {
    warnings.push({
      id: 'warn_heir_feud',
      severity: 'warn',
      title: 'ลูกไม่พอใจเรื่องแบ่งมรดก',
      description: `${disgruntledChild.name} ไม่พอใจการจัดสรรพินัยกรรม อาจกลายเป็นคู่ปรับของทายาทหลัก!`,
      remedyHint: 'ปรับสัดส่วนมรดกในหน้าสัมพันธ์ให้สมดุลขึ้น',
    });
  }

  if (state.stats.mind <= 20 && state.character.alive) {
    warnings.push({
      id: 'warn_mind',
      severity: 'warn',
      title: 'ความสุขต่ำมาก!',
      description: 'ความเครียดสูงอาจทำให้เสียสุขภาพหรือป่วยเรื้อรัง',
      remedyHint: 'ท่องเที่ยวพักใจ คุยกับครอบครัว หรือซื้อบ้านพักตากอากาศ',
    });
  }

  return warnings;
}

export function getOfficeRankLabel(officeRank: number): string {
  if (officeRank === -1) return 'ขุนนางสูงสุด';
  if (officeRank === 0) return 'ชาวบ้านทั่วไป';
  return `ขั้นที่ ${officeRank}`;
}

export function pickRandomRivalName(
  names: { surnames: { th: string }[]; male: string[]; female: string[] },
  gender: 'male' | 'female',
  rng: RngFn = Math.random,
): string {
  const s = names.surnames[Math.floor(rng() * names.surnames.length) % names.surnames.length].th;
  const gPool = gender === 'male' ? names.male : names.female;
  const g = gPool[Math.floor(rng() * gPool.length) % gPool.length];
  return `${s}${g}`;
}

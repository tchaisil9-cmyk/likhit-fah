import { CIVIL_RANKS, MILITARY_RANKS } from '../data/court';
import { ILLNESSES } from '../data/health';
import { DUEL_OPPONENT_MAP, DUEL_OPPONENTS, MANUAL_MAP, SECTS } from '../data/martial';
import { ANCIENT_SURNAMES, FEMALE_GIVEN_NAMES, MALE_GIVEN_NAMES } from '../data/names';
import { EXAM_QUESTIONS } from '../data/court';
import { GOODS_DEFS } from '../data/commerce';
import { REGIONS } from '../data/regions';
import { HEIRLOOM_MAP } from '../data/titles';
import { TRAITS } from '../data/origins';
import type {
  EventChoice,
  EventDefinition,
  EventEffect,
  EventMinigameTrigger,
  GameState,
  Gender,
  NpcPerson,
  ResolvedEvent,
  ResolvedEventChoice,
  SectId,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pick, uid, weightedPick, type RngFn } from '../utils/rng';
import { randomAppearance } from './appearance';
import {
  STAT_LABELS_TH,
  addConditionIfAbsent,
  appendLog,
  applyStatDelta,
  clampStats,
  getEffectiveStats,
  getRegionMarketPrice,
  hasTraitEffect,
  isImprisoned,
} from './helpers';
import {
  createPlayerDuelFighter,
  getQiRealmHintBonus,
  startDiceMinigame,
  startDuelMinigame,
  startExamMinigame,
  startHaggleMinigame,
} from './minigames';
import { buildAncestorRecord, evaluateNewAchievements } from './legacyEngine';

/**
 * Safely interpolate supported Thai narrative tokens.
 * Unknown `{token}` placeholders are stripped cleanly so zero raw keys leak.
 */
export function interpolateThaiText(
  template: string,
  state: GameState,
  speakerNpc?: NpcPerson | null,
): string {
  if (!template) return '';
  const regionName = REGIONS[state.character.regionId]?.name ?? 'เมืองหลวง';
  const sectName = state.jianghu.sectId ? SECTS[state.jianghu.sectId]?.name ?? '' : 'ไร้นามสำนัก';
  const spouse = state.npcs.find((n) => n.alive && n.relation === 'spouse');
  const child = state.npcs.find((n) => n.alive && n.relation === 'child');
  const rival = state.npcs.find((n) => n.alive && n.relation === 'rival');
  const mentor = state.npcs.find((n) => n.alive && n.relation === 'mentor');
  const father = state.npcs.find((n) => n.alive && n.relation === 'father');
  const mother = state.npcs.find((n) => n.alive && n.relation === 'mother');

  const dict: Record<string, string> = {
    playerName: state.character.fullName,
    fullName: state.character.fullName,
    givenName: state.character.givenName,
    familyName: state.familyName,
    surname: state.familyName,
    regionName,
    dynastyName: state.dynasty.name,
    emperorTitle: state.dynasty.emperorTitle,
    reignYear: String(state.dynasty.reignYear),
    age: String(state.character.age),
    year: String(state.dynasty.yearNumber),
    sectName,
    officeTitle: state.court.officeTitle,
    speakerName: speakerNpc?.name ?? 'ผู้มาเยือนลึกลับ',
    spouseName: spouse?.name ?? 'คู่ครอง',
    childName: child?.name ?? 'บุตร',
    rivalName: rival?.name ?? 'คู่ปรับ',
    mentorName: mentor?.name ?? 'อาจารย์',
    fatherName: father?.name ?? 'บิดา',
    motherName: mother?.name ?? 'มารดา',
  };

  return template
    .replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, key: string) => dict[key] ?? '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function isEventEligible(def: EventDefinition, state: GameState): boolean {
  if (def.oncePerLife && state.triggeredEventIds.includes(def.id)) return false;
  if (def.oncePerDynasty && state.storyFlags[`dyn_ev_${def.id}`]) return false;

  const req = def.requirements;
  // Early childhood protection (0-11): only allow childhood events or events explicitly permitting <= 11
  if (state.character.age <= 11) {
    if (def.category !== 'childhood' && def.category !== 'chain') {
      if (!req || req.minAge === undefined || req.minAge > 11) return false;
    }
  }

  if (!req) return true;

  if (req.minAge !== undefined && state.character.age < req.minAge) return false;
  if (req.maxAge !== undefined && state.character.age > req.maxAge) return false;
  if (req.lifeStages && !req.lifeStages.includes(state.character.lifeStage)) return false;
  if (req.gender && state.character.gender !== req.gender) return false;
  if (req.origins && !req.origins.includes(state.character.originId)) return false;
  if (req.regions && !req.regions.includes(state.character.regionId)) return false;
  if (req.eraMoods && !req.eraMoods.includes(state.dynasty.mood)) return false;

  if (req.minStats) {
    for (const [k, minV] of Object.entries(req.minStats)) {
      if (state.stats[k as keyof typeof state.stats] < (minV ?? 0)) return false;
    }
  }
  if (req.maxStats) {
    for (const [k, maxV] of Object.entries(req.maxStats)) {
      if (state.stats[k as keyof typeof state.stats] > (maxV ?? 100)) return false;
    }
  }
  if (req.minSilver !== undefined && state.silver < req.minSilver) return false;
  if (req.hasSect !== undefined && Boolean(state.jianghu.sectId) !== req.hasSect) return false;
  if (req.sectIds && (!state.jianghu.sectId || !req.sectIds.includes(state.jianghu.sectId))) return false;
  if (req.minSectRank !== undefined && state.jianghu.sectRank < req.minSectRank) return false;
  if (req.minQiRealm !== undefined && state.jianghu.qiRealm < req.minQiRealm) return false;
  if (req.hasOffice !== undefined && (state.court.officeRank !== 0) !== req.hasOffice) return false;
  if (req.maxOfficeRank !== undefined && (state.court.officeRank === 0 || (state.court.officeRank > req.maxOfficeRank && state.court.officeRank !== -1))) return false;
  if (req.minOfficeRank !== undefined && (state.court.officeRank === 0 || (state.court.officeRank < req.minOfficeRank && state.court.officeRank !== -1))) return false;
  if (req.isDisguised !== undefined && state.court.disguisedAsMale !== req.isDisguised) return false;
  if (req.minDisguiseRisk !== undefined && state.court.disguiseRisk < req.minDisguiseRisk) return false;
  if (req.minInnerPalaceRank !== undefined && state.court.innerPalaceRank < req.minInnerPalaceRank) return false;
  if (req.hasBusiness !== undefined && (state.businesses.length > 0) !== req.hasBusiness) return false;
  if (req.hasSpouse !== undefined && state.npcs.some((n) => n.alive && n.relation === 'spouse') !== req.hasSpouse) return false;
  if (req.hasConcubine !== undefined && state.npcs.some((n) => n.alive && n.relation === 'concubine') !== req.hasConcubine) return false;
  if (req.hasChild !== undefined && state.npcs.some((n) => n.alive && n.relation === 'child') !== req.hasChild) return false;
  if (req.underworldRoles && !req.underworldRoles.includes(state.underworld.role)) return false;
  if (req.hasCondition && !state.character.conditions.some((c) => c.id === req.hasCondition)) return false;
  if (req.hasVendetta !== undefined && (state.jianghu.vendettas.length > 0) !== req.hasVendetta) return false;
  if (req.isExiled !== undefined && state.court.exiled !== req.isExiled) return false;
  if (req.inPrison !== undefined && isImprisoned(state) !== req.inPrison) return false;
  if (req.minGeneration !== undefined && state.generation < req.minGeneration) return false;
  if (req.maxNotoriety !== undefined && state.underworld.notoriety > req.maxNotoriety) return false;
  if (req.minNotoriety !== undefined && state.underworld.notoriety < req.minNotoriety) return false;
  if (req.minRebellionProgress !== undefined && state.underworld.rebellionProgress < req.minRebellionProgress) return false;

  if (req.requiredFlags) {
    for (const [fk, fv] of Object.entries(req.requiredFlags)) {
      if (state.storyFlags[fk] !== fv) return false;
    }
  }
  if (req.forbiddenFlags) {
    for (const fk of req.forbiddenFlags) {
      if (state.storyFlags[fk]) return false;
    }
  }
  if (req.requiredMemoryFlag) {
    const hasMemory = state.npcs.some((n) => n.alive && n.memoryFlags.includes(req.requiredMemoryFlag!));
    if (!hasMemory) return false;
  }

  return true;
}

export function selectYearlyEvent(
  eventPool: readonly EventDefinition[],
  state: GameState,
  options?: { categoryFilter?: EventDefinition['category']; rng?: RngFn },
): EventDefinition | null {
  const rng = options?.rng ?? Math.random;
  let eligible = eventPool.filter((ev) => isEventEligible(ev, state));
  if (options?.categoryFilter) {
    const filtered = eligible.filter((ev) => ev.category === options.categoryFilter);
    if (filtered.length > 0) eligible = filtered;
  }
  if (eligible.length === 0) return null;

  return weightedPick(
    eligible,
    (ev) => {
      let w = Math.max(1, ev.weight);
      if (ev.category === 'chain') w *= 2.2;
      if (ev.requirements?.regions?.includes(state.character.regionId)) w *= 1.4;
      if (ev.requirements?.requiredMemoryFlag) w *= 1.6;
      if (ev.requirements?.minDisguiseRisk && state.court.disguisedAsMale) w *= 1.8;
      if (state.triggeredEventIds.includes(ev.id)) w *= 0.22;
      return w;
    },
    rng,
  );
}

function calcStatCheckChance(state: GameState, choice: EventChoice): number {
  const sc = choice.statCheck;
  if (!sc) return 100;
  const statVal = getEffectiveStats(state)[sc.stat];
  let bonus = 0;
  if (sc.bonusTraitKeys) {
    for (const key of sc.bonusTraitKeys) {
      if (hasTraitEffect(state, TRAITS, key)) bonus += 16;
    }
  }
  return Math.round(clamp(50 + (statVal - sc.difficulty) * 1.15 + bonus, 10, 96));
}

export function resolveEvent(def: EventDefinition, state: GameState): ResolvedEvent {
  const speakerNpc = def.speakerRelation
    ? state.npcs.find((n) => n.alive && n.relation === def.speakerRelation) ?? null
    : null;

  const choices: ResolvedEventChoice[] = def.choices.map((ch) => {
    let disabled = false;
    let disabledReason: string | undefined;

    if (ch.costSilver && state.silver < ch.costSilver) {
      disabled = true;
      disabledReason = `ทรัพย์ไม่พอ (ต้องการ ${formatCurrency(ch.costSilver, { compact: true })})`;
    } else if (ch.requireTrait && !state.character.traits.includes(ch.requireTrait)) {
      disabled = true;
      disabledReason = 'ไม่มีพรสวรรค์ที่เหมาะสม';
    } else if (ch.requireFlag && !state.storyFlags[ch.requireFlag]) {
      disabled = true;
      disabledReason = 'ยังไม่บรรลุเงื่อนไขเรื่องราว';
    } else if (ch.requireStats) {
      for (const [k, minVal] of Object.entries(ch.requireStats)) {
        const key = k as keyof typeof state.stats;
        if (state.stats[key] < (minVal ?? 0)) {
          disabled = true;
          disabledReason = `ต้องการ${STAT_LABELS_TH[key]}อย่างน้อย ${minVal}`;
          break;
        }
      }
    }

    const successChance = ch.statCheck ? calcStatCheckChance(state, ch) : undefined;
    const statCheckSummary = ch.statCheck
      ? `ทดสอบ${STAT_LABELS_TH[ch.statCheck.stat]} (โอกาสสำเร็จ ${successChance}%)`
      : undefined;

    return {
      id: ch.id,
      label: interpolateThaiText(ch.label, state, speakerNpc),
      hint: ch.hint ? interpolateThaiText(ch.hint, state, speakerNpc) : undefined,
      disabled,
      disabledReason,
      costSilver: ch.costSilver,
      costAp: ch.costAp,
      statCheckSummary,
      successChance,
      rawChoice: ch,
    };
  });

  // Always guarantee at least 1 selectable choice to prevent soft-locks!
  if (choices.length > 0 && choices.every((c) => c.disabled)) {
    choices[choices.length - 1] = {
      ...choices[choices.length - 1],
      disabled: false,
      disabledReason: undefined,
    };
  }

  return {
    definition: def,
    title: interpolateThaiText(def.title, state, speakerNpc),
    narrative: interpolateThaiText(def.narrative, state, speakerNpc),
    speakerNpc,
    choices,
    year: state.dynasty.yearNumber,
    age: state.character.age,
  };
}

function buildMinigameFromTrigger(state: GameState, trigger: EventMinigameTrigger, rng: RngFn) {
  if (trigger.kind === 'exam') {
    const bonusHints =
      (hasTraitEffect(state, TRAITS, 'eidetic_memory') ? 1 : 0) + getQiRealmHintBonus(state.jianghu.qiRealm);
    return startExamMinigame({
      tier: trigger.examTier ?? 'county',
      questionPool: EXAM_QUESTIONS,
      intellect: state.stats.intellect,
      bonusHints,
      title: trigger.contextTitle,
      rng,
    });
  }
  if (trigger.kind === 'duel') {
    const template =
      (trigger.opponentId ? DUEL_OPPONENT_MAP[trigger.opponentId] : undefined) ??
      pick(DUEL_OPPONENTS, rng);
    const manual = state.jianghu.equippedTechnique ? MANUAL_MAP[state.jianghu.equippedTechnique] : null;
    const playerFighter = createPlayerDuelFighter(state, manual);
    return startDuelMinigame({
      title: trigger.contextTitle ?? `ประลองกับ${template.name}`,
      player: playerFighter,
      opponent: {
        name: template.name,
        title: template.title,
        hp: template.maxHp,
        maxHp: template.maxHp,
        qi: template.maxQi,
        maxQi: template.maxQi,
        attack: Math.round(12 + template.martial * 0.42 + template.qiRealm * 5),
        defense: Math.round(8 + template.martial * 0.24 + template.qiRealm * 3),
        qiRealm: template.qiRealm,
        techniqueName: null,
        appearance: randomAppearance('male', undefined, rng),
      },
      opponentId: template.id,
      rewardSilver: template.rewardSilver,
      rewardFame: template.rewardFame,
      isVendetta: state.jianghu.vendettas.length > 0,
    });
  }
  if (trigger.kind === 'dice') {
    const canDetect =
      state.stats.intellect >= 65 || hasTraitEffect(state, TRAITS, 'hawk_eye');
    return startDiceMinigame({
      betAmount: trigger.betAmount ?? 2000,
      canDetectCheat: canDetect,
      title: trigger.contextTitle,
      availableBankroll: state.silver,
    });
  }
  const goodsId = trigger.goodsId ?? 'silk';
  const marketPrice = getRegionMarketPrice(state, state.character.regionId, goodsId);
  return startHaggleMinigame({
    title: trigger.contextTitle,
    goodsId,
    goodsName: GOODS_DEFS[goodsId].name,
    regionId: state.character.regionId,
    regionName: REGIONS[state.character.regionId].name,
    mode: 'buy',
    quantity: 3,
    marketPrice,
    rumorHint: 'ใช้ไหวพริบและวาทศิลป์กดดันพ่อค้าก่อนความอดทนอีกฝ่ายหมด',
  });
}

function applySingleEffect(
  state: GameState,
  eff: EventEffect,
  eventTitle: string,
  rng: RngFn,
): { state: GameState; minigameTriggered: boolean; died: boolean } {
  let next = { ...state };
  let stats = applyStatDelta(next.stats, eff.stats);
  let silver = next.silver;
  if (eff.silver) silver += eff.silver;
  if (eff.silverPercent) silver += Math.round(silver * eff.silverPercent);
  silver = Math.max(0, Math.round(silver));

  const ap = clamp(next.ap + (eff.ap ?? 0), 0, next.maxAp);
  const court = { ...next.court };
  const jianghu = { ...next.jianghu, vendettas: [...next.jianghu.vendettas], techniques: [...next.jianghu.techniques] };
  const underworld = { ...next.underworld };
  const character = { ...next.character, conditions: [...next.character.conditions] };
  let npcs = next.npcs.map((n) => ({ ...n, memoryFlags: [...n.memoryFlags] }));
  let heirlooms = [...next.heirlooms];
  const storyFlags = { ...next.storyFlags };
  let clanPrestige = next.clanPrestige;
  const dynasty = { ...next.dynasty };

  if (eff.merit) court.merit = Math.max(0, court.merit + eff.merit);
  if (eff.emperorFavor) court.emperorFavor = clamp(court.emperorFavor + eff.emperorFavor, 0, 100);
  if (eff.corruption) court.corruption = clamp(court.corruption + eff.corruption, 0, 100);
  if (eff.disguiseRisk) court.disguiseRisk = clamp(court.disguiseRisk + eff.disguiseRisk, 0, 100);
  if (eff.investigationRisk) {
    court.investigationRisk = clamp(court.investigationRisk + eff.investigationRisk, 0, 100);
    if (court.investigationRisk >= 65) court.underInvestigation = true;
  }
  if (eff.innerPalaceRankDelta && character.gender === 'female') {
    court.innerPalaceRank = clamp(court.innerPalaceRank + eff.innerPalaceRankDelta, 0, 4);
    const titles = ['อยู่นอกเขตวังหลวง', 'นางกำนัลตำหนักใน', 'สนมรองชั้นเจี๋ยอวี๋', 'สนมเอกกุ้ยเฟย', 'ฮองเฮา / ไทเฮาแห่งแผ่นดิน'];
    court.innerPalaceTitle = titles[court.innerPalaceRank] ?? titles[0];
  }
  if (eff.promoteOffice && court.officeRank !== 0 && court.officeRank !== -1) {
    const rankList = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
    const idx = rankList.findIndex((r) => r.rank === court.officeRank);
    if (idx >= 0 && idx < rankList.length - 1) {
      court.officeRank = rankList[idx + 1].rank;
      court.officeTitle = rankList[idx + 1].title;
    }
  }
  if (eff.demoteOffice && court.officeRank !== 0) {
    const rankList = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
    const idx = rankList.findIndex((r) => r.rank === court.officeRank);
    if (idx > 0) {
      court.officeRank = rankList[idx - 1].rank;
      court.officeTitle = rankList[idx - 1].title;
    }
  }
  if (eff.dismissOffice) {
    court.officeRank = 0;
    court.officeTitle = 'ราษฎรสามัญ';
    court.track = 'none';
  }
  if (eff.exposeDisguise) {
    court.disguisedAsMale = false;
    court.disguiseRisk = 0;
    stats = clampStats({ ...stats, reputation: stats.reputation - 25 });
  }
  if (eff.exile) {
    court.exiled = true;
    character.regionId = 'yunnan_exile';
    character.yearsExiled += 1;
  }

  if (eff.jianghuFame) jianghu.jianghuFame = clamp(jianghu.jianghuFame + eff.jianghuFame, 0, 100);
  if (eff.qiProgress) jianghu.qiProgress = clamp(jianghu.qiProgress + eff.qiProgress, 0, 100);
  if (eff.sectMerit) jianghu.sectMerit = Math.max(0, jianghu.sectMerit + eff.sectMerit);
  if (eff.sectRankDelta && jianghu.sectId) {
    jianghu.sectRank = clamp(jianghu.sectRank + eff.sectRankDelta, 1, 5);
  }
  if (eff.joinSectId) {
    jianghu.sectId = eff.joinSectId;
    jianghu.sectRank = Math.max(1, jianghu.sectRank);
  }
  if (eff.leaveSect) {
    jianghu.sectId = null;
    jianghu.sectRank = 0;
  }
  if (eff.betraySect && jianghu.sectId) {
    const betrayed = jianghu.sectId as SectId;
    jianghu.betrayedSects = Array.from(new Set([...jianghu.betrayedSects, betrayed]));
    jianghu.vendettas = Array.from(new Set([...jianghu.vendettas, `vendetta_${betrayed}`]));
    jianghu.sectId = null;
    jianghu.sectRank = 0;
    stats = clampStats({ ...stats, karma: stats.karma - 25, reputation: stats.reputation - 20 });
  }
  if (eff.addVendetta) {
    jianghu.vendettas = Array.from(new Set([...jianghu.vendettas, eff.addVendetta]));
  }
  if (eff.removeVendetta) {
    jianghu.vendettas = jianghu.vendettas.filter((v) => v !== eff.removeVendetta);
    jianghu.grudgesPaid += 1;
  }
  if (eff.addManualId && MANUAL_MAP[eff.addManualId] && !jianghu.techniques.includes(eff.addManualId)) {
    jianghu.techniques.push(eff.addManualId);
    if (!jianghu.equippedTechnique) jianghu.equippedTechnique = eff.addManualId;
  }
  if (eff.addHeirloomId && HEIRLOOM_MAP[eff.addHeirloomId]) {
    if (!heirlooms.some((h) => h.id === eff.addHeirloomId)) {
      heirlooms.push({ ...HEIRLOOM_MAP[eff.addHeirloomId], generationAcquired: next.generation });
    }
  }

  if (eff.notoriety) underworld.notoriety = clamp(underworld.notoriety + eff.notoriety, 0, 100);
  if (eff.bounty) underworld.bounty = Math.max(0, underworld.bounty + eff.bounty);
  if (eff.followers) underworld.followers = Math.max(0, underworld.followers + eff.followers);
  if (eff.supplies) underworld.supplies = Math.max(0, underworld.supplies + eff.supplies);
  if (eff.peopleSupport) underworld.peopleSupport = clamp(underworld.peopleSupport + eff.peopleSupport, 0, 100);
  if (eff.rebellionProgress) underworld.rebellionProgress = clamp(underworld.rebellionProgress + eff.rebellionProgress, 0, 100);
  if (eff.imprisonYears) {
    const deltaYears = Math.round(eff.imprisonYears);
    const prevRem = Math.max(0, next.prison?.yearsRemaining ?? underworld.inPrisonYears ?? 0);
    const prevTotal = Math.max(0, next.prison?.totalSentence ?? prevRem);
    if (deltaYears > 0) {
      const nextRem = prevRem + deltaYears;
      underworld.inPrisonYears = nextRem;
      character.yearsImprisoned = Math.max(0, character.yearsImprisoned) + deltaYears;
      next.prison = {
        inPrison: true,
        yearsRemaining: nextRem,
        totalSentence: prevTotal + deltaYears,
        reason: next.prison?.reason ?? eventTitle,
        escapeAttempts: next.prison?.escapeAttempts ?? 0,
        bribeCost: next.prison?.bribeCost ?? Math.max(4000, nextRem * 3500),
        arrestedYear: next.prison?.arrestedYear ?? dynasty.yearNumber,
      };
    } else if (deltaYears < 0) {
      const nextRem = Math.max(0, prevRem + deltaYears);
      underworld.inPrisonYears = nextRem;
      if (nextRem <= 0) {
        next.prison = next.prison
          ? { ...next.prison, inPrison: false, yearsRemaining: 0 }
          : null;
      } else {
        next.prison = {
          inPrison: true,
          yearsRemaining: nextRem,
          totalSentence: Math.max(prevTotal, nextRem),
          reason: next.prison?.reason ?? eventTitle,
          escapeAttempts: next.prison?.escapeAttempts ?? 0,
          bribeCost: Math.max(3500, Math.min(next.prison?.bribeCost ?? nextRem * 3500, nextRem * 4000)),
          arrestedYear: next.prison?.arrestedYear ?? dynasty.yearNumber,
        };
      }
    }
  }
  if (eff.dynastyStability) dynasty.stability = clamp(dynasty.stability + eff.dynastyStability, 0, 100);
  if (eff.clanPrestige) clanPrestige = clamp(clanPrestige + eff.clanPrestige, 0, 100);

  if (eff.addCondition && ILLNESSES[eff.addCondition]) {
    // Poison-immune trait protects from poisons
    const isPoison = ILLNESSES[eff.addCondition].kind === 'poison';
    if (!(isPoison && hasTraitEffect(next, TRAITS, 'poison_immune'))) {
      character.conditions = addConditionIfAbsent(character.conditions, eff.addCondition, eventTitle);
    }
  }
  if (eff.cureCondition) {
    character.conditions = character.conditions.filter((c) => c.id !== eff.cureCondition);
  }
  if (eff.moveRegion && REGIONS[eff.moveRegion]) {
    character.regionId = eff.moveRegion;
    character.yearsInCurrentRegion = 0;
  }

  if (eff.setFlags) {
    Object.assign(storyFlags, eff.setFlags);
  }
  if (eff.clearFlags) {
    for (const fk of eff.clearFlags) delete storyFlags[fk];
  }

  if (eff.npcAffinityDelta) {
    npcs = npcs.map((n) => {
      if (!n.alive) return n;
      if (eff.npcAffinityDelta?.relation && n.relation !== eff.npcAffinityDelta.relation) return n;
      return { ...n, affinity: clamp(n.affinity + eff.npcAffinityDelta!.amount, -100, 100) };
    });
  }
  if (eff.npcJealousyDelta) {
    npcs = npcs.map((n) => {
      if (!n.alive || (n.relation !== 'spouse' && n.relation !== 'concubine')) return n;
      return { ...n, jealousy: clamp((n.jealousy ?? 0) + eff.npcJealousyDelta!, 0, 100) };
    });
  }
  if (eff.addNpcMemory) {
    const target = npcs.find(
      (n) => n.alive && (!eff.addNpcMemory?.relation || n.relation === eff.addNpcMemory.relation),
    );
    if (target) {
      target.memoryFlags = Array.from(new Set([...target.memoryFlags, eff.addNpcMemory.flag]));
    }
  }
  if (eff.spawnNpc) {
    const g: Gender = eff.spawnNpc.gender ?? (rng() < 0.5 ? 'male' : 'female');
    const name = `${pick(ANCIENT_SURNAMES, rng).th}${pick(
      g === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES,
      rng,
    )}`;
    npcs.push({
      id: uid('npc', rng),
      name,
      gender: g,
      relation: eff.spawnNpc.relation,
      age: Math.max(16, character.age + (eff.spawnNpc.relation === 'mentor' ? 24 : 0)),
      alive: true,
      affinity: eff.spawnNpc.affinity ?? 45,
      stats: { health: 70, intellect: 60, charisma: 60, martial: 55 },
      roleTitle: eff.spawnNpc.roleTitle,
      traits: [],
      memoryFlags: eff.spawnNpc.memoryFlag ? [eff.spawnNpc.memoryFlag] : [],
      appearance: randomAppearance(g, undefined, rng),
      regionId: character.regionId,
    });
  }
  if (eff.killNpcRelation) {
    const victim = npcs.find((n) => n.alive && n.relation === eff.killNpcRelation);
    if (victim) {
      victim.alive = false;
      victim.deathCause = eventTitle;
    }
  }

  let died = false;
  // Childhood protection (0-11): prevent unfair instant death from events
  if (eff.deathCause && character.age >= 12) {
    character.alive = false;
    character.causeOfDeath = eff.deathCause;
    died = true;
  } else if (stats.health <= 0 && character.age >= 12) {
    character.alive = false;
    character.causeOfDeath = eff.deathCause ?? 'บอบช้ำเกินเยียวยาจากเหตุการณ์ร้าย';
    died = true;
  } else if (character.age <= 11 && stats.health < 15) {
    stats.health = 15;
  }

  next = {
    ...next,
    stats,
    silver,
    ap,
    court,
    jianghu,
    underworld,
    character,
    npcs,
    heirlooms,
    storyFlags,
    clanPrestige,
    dynasty,
  };

  let minigameTriggered = false;
  if (eff.triggerMinigame && !died) {
    const session = buildMinigameFromTrigger(next, eff.triggerMinigame, rng);
    next.activeMinigame = session;
    next.phase = 'minigame';
    minigameTriggered = true;
  }

  return { state: next, minigameTriggered, died };
}

/** Apply the player's selected choice on the active ResolvedEvent. */
export function applyEventChoice(
  state: GameState,
  choiceId: string,
  rng: RngFn = Math.random,
): { state: GameState; resultText: string; tone: 'good' | 'neutral' | 'bad' | 'danger' } {
  const active = state.activeEvent;
  if (!active) return { state, resultText: '', tone: 'neutral' };

  const resolvedChoice = active.choices.find((c) => c.id === choiceId);
  if (!resolvedChoice || resolvedChoice.disabled) {
    return { state, resultText: 'ไม่อาจเลือกทางนี้ได้ในยามนี้', tone: 'neutral' };
  }

  const ch = resolvedChoice.rawChoice;
  let next: GameState = {
    ...state,
    silver: Math.max(0, state.silver - (ch.costSilver ?? 0)),
    ap: Math.max(0, state.ap - (ch.costAp ?? 0)),
    triggeredEventIds: Array.from(new Set([...state.triggeredEventIds, active.definition.id])),
    storyFlags: active.definition.oncePerDynasty
      ? { ...state.storyFlags, [`dyn_ev_${active.definition.id}`]: true }
      : { ...state.storyFlags },
  };

  let resultText = interpolateThaiText(ch.resultText, next, active.speakerNpc);
  let effectToApply = ch.effect;
  let tone: 'good' | 'neutral' | 'bad' | 'danger' = 'neutral';

  if (ch.statCheck) {
    const chancePct = calcStatCheckChance(next, ch);
    const passed = rng() * 100 < chancePct;
    if (passed) {
      resultText = interpolateThaiText(ch.statCheck.successText, next, active.speakerNpc);
      effectToApply = { ...ch.effect, ...ch.statCheck.successEffect };
      tone = 'good';
    } else {
      resultText = interpolateThaiText(ch.statCheck.failText, next, active.speakerNpc);
      effectToApply = { ...ch.effect, ...ch.statCheck.failEffect };
      tone = 'bad';
    }
  } else if (effectToApply.deathCause) {
    tone = 'danger';
  } else if ((effectToApply.silver ?? 0) > 0 || (effectToApply.merit ?? 0) > 0 || (effectToApply.stats?.mind ?? 0) > 0) {
    tone = 'good';
  } else if (effectToApply.addCondition || (effectToApply.stats?.health ?? 0) < 0) {
    tone = 'bad';
  }

  const applied = applySingleEffect(next, effectToApply, active.title, rng);
  next = applied.state;

  next.logs = appendLog(
    next.logs,
    {
      year: next.dynasty.yearNumber,
      age: next.character.age,
      kind: active.definition.category === 'childhood' || active.definition.category === 'youth' ? 'event' : active.definition.category === 'era' ? 'life' : active.definition.category === 'chain' ? 'milestone' : active.definition.category,
      title: active.title,
      text: `${active.title}: ${resultText}`,
      tone: applied.died ? 'danger' : tone,
    },
    rng,
  );

  next.activeEvent = null;
  if (applied.died) {
    next.phase = 'death';
    next.deathSummary = buildAncestorRecord(next);
  } else if (!applied.minigameTriggered) {
    next.phase = 'playing';
  }

  const freshAch = evaluateNewAchievements(next);
  if (freshAch.length > 0) {
    next.unlockedAchievements = Array.from(new Set([...next.unlockedAchievements, ...freshAch]));
    next.pendingAchievementToasts = Array.from(new Set([...next.pendingAchievementToasts, ...freshAch]));
  }

  return { state: next, resultText, tone: applied.died ? 'danger' : tone };
}

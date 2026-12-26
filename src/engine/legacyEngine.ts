import { ACHIEVEMENTS } from '../data/achievements';
import { ANCIENT_SURNAMES, FEMALE_GIVEN_NAMES, MALE_GIVEN_NAMES } from '../data/names';
import { ORIGIN_MAP, TRAITS } from '../data/origins';
import { EPITAPH_TITLES } from '../data/titles';
import type {
  AncestorRecord,
  CoreStats,
  Currency,
  EpitaphTitleDef,
  GameState,
  NpcPerson,
  StoryFlagValue,
} from '../types/game';
import { pick, pickMany, uid, type RngFn } from '../utils/rng';
import { getLifeStage, randomAppearance } from './appearance';
import { appendLog, clampStats, getKarmaLabel, getMaxApForState, getTotalNetWorth } from './helpers';

function matchesAchievementKey(state: GameState, key: string): boolean {
  const livingChildren = state.npcs.filter((n) => n.relation === 'child');
  switch (key) {
    case 'passed_any_exam':
      return state.character.totalExamsPassed >= 1 || state.court.examRank !== 'none';
    case 'is_zhuangyuan':
      return state.court.examRank === 'zhuangyuan';
    case 'rank_supreme':
      return state.court.officeRank === -1;
    case 'is_empress':
      return state.court.innerPalaceRank >= 4;
    case 'disguised_success':
      return state.character.hasDisguisedBefore && (state.court.examRank !== 'none' || state.court.officeRank !== 0);
    case 'joined_sect':
      return state.jianghu.sectId !== null;
    case 'is_sect_leader':
      return state.jianghu.sectRank >= 5;
    case 'qi_realm_4':
      return state.jianghu.qiRealm >= 4;
    case 'qi_realm_5':
      return state.jianghu.qiRealm >= 5;
    case 'duel_wins_5':
      return state.jianghu.duelWins >= 5 || state.character.totalDuelsWon >= 5;
    case 'owns_business':
      return state.businesses.length >= 1;
    case 'wealth_50_gold':
      return state.silver >= 500000;
    case 'business_empire':
      return state.businesses.length >= 3 && state.properties.length >= 2;
    case 'caravans_3':
      return state.character.totalCaravansCompleted >= 3;
    case 'caught_cheater':
      return state.character.timesCheaterCaught >= 1;
    case 'has_spouse':
      return state.npcs.some((n) => n.relation === 'spouse');
    case 'children_4':
      return livingChildren.length >= 4;
    case 'filial_95':
      return state.stats.filial >= 95;
    case 'charity_50000':
      return state.character.totalCharityGiven >= 50000;
    case 'has_underworld_role':
      return state.underworld.role !== 'none';
    case 'survived_prison':
      return state.character.alive && state.character.yearsImprisoned >= 1 && state.underworld.inPrisonYears === 0;
    case 'karma_high':
      return state.stats.karma >= 85;
    case 'karma_low':
      return state.stats.karma <= -85;
    case 'player_dynasty':
      return state.underworld.rebellionStage === 'crowned' || Boolean(state.storyFlags.dynasty_founder_life);
    case 'generation_3':
      return state.generation >= 3;
    case 'generation_5':
      return state.generation >= 5;
    case 'age_90':
      return state.character.age >= 90;
    case 'grudge_paid':
      return state.jianghu.grudgesPaid >= 1;
    default:
      return false;
  }
}

/** Return newly unlocked achievement IDs (not yet in state.unlockedAchievements). */
export function evaluateNewAchievements(state: GameState): string[] {
  const existing = new Set(state.unlockedAchievements);
  const unlocked: string[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (!existing.has(ach.id) && matchesAchievementKey(state, ach.checkKey)) {
      unlocked.push(ach.id);
    }
  }
  return unlocked;
}

function matchesEpitaphCondition(state: GameState, key: string): boolean {
  const netWorth = getTotalNetWorth(state);
  const childrenCount = state.npcs.filter((n) => n.relation === 'child').length;
  switch (key) {
    case 'player_dynasty':
      return state.underworld.rebellionStage === 'crowned' || Boolean(state.storyFlags.dynasty_founder_life);
    case 'empress':
      return state.court.innerPalaceRank >= 4;
    case 'qi_realm_5':
      return state.jianghu.qiRealm >= 5;
    case 'grand_civil':
      return state.court.officeRank === -1 && state.court.track === 'civil';
    case 'grand_military':
      return state.court.officeRank === -1 && state.court.track === 'military';
    case 'disguised_official':
      return state.character.hasDisguisedBefore && (state.court.officeRank !== 0 || state.court.examRank !== 'none');
    case 'zhuangyuan':
      return state.court.examRank === 'zhuangyuan';
    case 'sect_leader':
      return state.jianghu.sectRank >= 5;
    case 'ultra_wealth':
      return netWorth >= 1000000;
    case 'qi_realm_4':
      return state.jianghu.qiRealm >= 4;
    case 'demon_karma':
      return state.stats.karma <= -75;
    case 'saint_karma':
      return state.stats.karma >= 75;
    case 'high_office':
      return state.court.officeRank >= 1 && state.court.officeRank <= 3;
    case 'corrupt_official':
      return state.court.corruption >= 65 && state.court.officeRank !== 0;
    case 'grudge_payer':
      return state.jianghu.grudgesPaid >= 2;
    case 'rebel_leader':
      return state.underworld.role === 'rebel_leader' || state.underworld.rebellionProgress >= 60;
    case 'assassin_role':
      return state.underworld.role === 'assassin' || state.underworld.totalAssassinations >= 3;
    case 'wealthy_merchant':
      return state.businesses.length >= 2 && netWorth >= 250000;
    case 'age_90':
      return state.character.age >= 90;
    case 'many_children':
      return childrenCount >= 4;
    case 'duel_wins_8':
      return state.jianghu.duelWins >= 8;
    case 'concubine_rank':
      return state.court.innerPalaceRank >= 2;
    case 'exiled_scholar':
      return state.character.yearsExiled >= 1 && state.court.examRank !== 'none';
    case 'cheat_catcher':
      return state.character.timesCheaterCaught >= 1;
    case 'caravan_master':
      return state.character.totalCaravansCompleted >= 4;
    case 'beggar_role':
      return state.underworld.role === 'beggar_guild';
    case 'great_charity':
      return state.character.totalCharityGiven >= 40000;
    case 'mid_office':
      return state.court.officeRank >= 4 && state.court.officeRank <= 6;
    case 'exam_jinshi':
      return (
        state.court.examRank === 'jinshi' ||
        state.court.examRank === 'tanhua' ||
        state.court.examRank === 'bangyan'
      );
    case 'bandit_role':
      return state.underworld.role === 'bandit';
    case 'qi_realm_2':
      return state.jianghu.qiRealm >= 2;
    case 'imprisoned':
      return state.character.yearsImprisoned >= 2;
    case 'high_filial':
      return state.stats.filial >= 85;
    case 'died_young':
      return state.character.age < 25;
    case 'age_65':
      return state.character.age >= 65;
    case 'default':
    default:
      return true;
  }
}

export function selectEpitaphTitle(state: GameState): EpitaphTitleDef {
  const sorted = [...EPITAPH_TITLES].sort((a, b) => b.priority - a.priority);
  for (const title of sorted) {
    if (matchesEpitaphCondition(state, title.conditionKey)) {
      return title;
    }
  }
  return EPITAPH_TITLES[EPITAPH_TITLES.length - 1];
}

export function calculateScore(state: GameState, titleScoreBonus = 0): number {
  const netWorth = getTotalNetWorth(state);
  const wealthScore = Math.min(2500, Math.round(netWorth / 400));
  const ageScore = state.character.age * 18;
  const statScore = Math.round(
    (state.stats.intellect + state.stats.charisma + state.stats.martial + state.stats.filial) * 5 +
      Math.max(0, state.stats.reputation) * 8 +
      Math.abs(state.stats.karma) * 4,
  );
  const officeScore =
    state.court.officeRank === -1
      ? 1800
      : state.court.officeRank > 0
        ? (10 - state.court.officeRank) * 140
        : 0;
  const palaceScore = state.court.innerPalaceRank * 320;
  const qiScore = state.jianghu.qiRealm * 280 + state.jianghu.sectRank * 160;
  const examScore = state.character.totalExamsPassed * 200;
  const duelScore = state.jianghu.duelWins * 90;
  const caravanScore = state.character.totalCaravansCompleted * 110;
  const clanScore = state.clanPrestige * 15 + state.npcs.filter((n) => n.relation === 'child').length * 120;
  const isFounder =
    state.underworld.rebellionStage === 'crowned' || Boolean(state.storyFlags.dynasty_founder_life);
  const dynastyScore = isFounder ? 3000 : state.dynasty.isPlayerDynasty ? 600 : 0;

  return Math.round(
    titleScoreBonus +
      wealthScore +
      ageScore +
      statScore +
      officeScore +
      palaceScore +
      qiScore +
      examScore +
      duelScore +
      caravanScore +
      clanScore +
      dynastyScore,
  );
}

export function buildAncestorRecord(state: GameState): AncestorRecord {
  const epitaph = selectEpitaphTitle(state);
  const score = calculateScore(state, epitaph.scoreBonus);
  const netWorth = getTotalNetWorth(state);
  const originName = ORIGIN_MAP[state.character.originId]?.name ?? 'สามัญชน';

  const highlights = state.logs
    .filter((l) => l.kind === 'milestone' || l.tone === 'gold')
    .slice(-5)
    .map((l) => l.title ?? l.text.slice(0, 64));

  if (highlights.length === 0) {
    highlights.push(`ใช้ชีวิตใน${state.dynasty.name}จนอายุ ${state.character.age} ปี`);
  }

  return {
    id: uid('anc'),
    generation: state.generation,
    familyName: state.familyName,
    fullName: state.character.fullName,
    gender: state.character.gender,
    birthYear: state.character.birthYear,
    deathYear: state.dynasty.yearNumber,
    ageAtDeath: state.character.age,
    causeOfDeath: state.character.causeOfDeath ?? 'สิ้นอายุขัยตามกาลเวลา',
    originTitle: originName,
    epitaphTitle: epitaph.title,
    epitaphHanzi: epitaph.hanzi ?? '',
    highestAchievement: epitaph.description,
    score,
    finalWealth: netWorth,
    karmaLabel: getKarmaLabel(state.stats.karma),
    eraSummary: `${state.dynasty.name} รัชศก${state.dynasty.emperorTitle} ปีที่ ${state.dynasty.reignYear}`,
    highlights,
    appearance: { ...state.appearance },
    qiRealm: state.jianghu.qiRealm,
    officeTitle:
      state.court.innerPalaceRank >= 2
        ? state.court.innerPalaceTitle
        : state.court.officeRank !== 0
          ? state.court.officeTitle
          : 'สามัญชน',
  };
}

/**
 * Continue playing as a selected child/heir NPC, preserving:
 * - familyName, clanPrestige, dynasty (isPlayerDynasty -> imperial heir!)
 * - will-based silver shares, properties/businesses/heirlooms
 * - clan_ and vendetta_ storyFlags & jianghu vendettas
 * - NPC memories; disgruntled heirs turn into rivals!
 * - genetic appearance inherited from parents
 */
export function continueAsHeir(
  state: GameState,
  heirNpcId: string,
  rng: RngFn = Math.random,
): GameState {
  const heir = state.npcs.find((n) => n.id === heirNpcId && n.alive);
  if (!heir) return state;

  const ancestor = state.deathSummary ?? buildAncestorRecord(state);
  const nextAncestors = state.ancestors.some((a) => a.id === ancestor.id)
    ? state.ancestors
    : [...state.ancestors, ancestor];

  const livingChildren = state.npcs.filter((n) => n.alive && n.relation === 'child');
  const defaultShare = livingChildren.length > 0 ? Math.floor(100 / livingChildren.length) : 100;
  const heirSharePct = Math.max(0, Math.min(100, heir.heirShare ?? defaultShare));
  const inheritedSilver: Currency = Math.round(state.silver * (heirSharePct / 100));

  // Preserve clan_ and vendetta_ storyFlags across generations
  const carriedFlags: Record<string, StoryFlagValue> = {};
  for (const [k, v] of Object.entries(state.storyFlags)) {
    if (k.startsWith('clan_') || k.startsWith('vendetta_')) {
      carriedFlags[k] = v;
    }
  }
  if (state.jianghu.vendettas.length > 0) {
    carriedFlags.vendetta_inherited = true;
  }

  // Carry over family NPCs with memories intact; turn disgruntled heirs into rivals!
  const carriedNpcs: NpcPerson[] = [];
  for (const npc of state.npcs) {
    if (npc.id === heir.id) continue;
    if (!npc.alive) continue;

    if (npc.relation === 'child') {
      const share = npc.heirShare ?? defaultShare;
      const disgruntled =
        share === 0 || (share < 20 && npc.affinity <= 35) || npc.memoryFlags.includes('disinherited');
      if (disgruntled) {
        carriedNpcs.push({
          ...npc,
          relation: 'rival',
          roleTitle: npc.gender === 'male' ? 'พี่น้องผู้แค้นเคืองเรื่องมรดก' : 'พี่น้องสาวผู้ริษยาเรื่องมรดก',
          affinity: Math.min(-25, npc.affinity - 45),
          memoryFlags: Array.from(new Set([...npc.memoryFlags, 'disinherited'])),
          isHeir: false,
        });
      } else {
        carriedNpcs.push({
          ...npc,
          relation: 'sibling',
          roleTitle: npc.gender === 'male' ? 'พี่น้องร่วมสายเลือด' : 'พี่น้องสาวร่วมสายเลือด',
          isHeir: false,
        });
      }
    } else if (npc.relation === 'spouse' || npc.relation === 'concubine') {
      carriedNpcs.push({
        ...npc,
        relation: npc.gender === 'female' ? 'mother' : 'father',
        roleTitle: npc.relation === 'concubine' ? 'แม่รองแห่งจวนเก่า' : npc.gender === 'female' ? 'มารดาผู้เฒ่า' : 'บิดาผู้เฒ่า',
        jealousy: 0,
      });
    } else if (npc.relation === 'rival') {
      carriedNpcs.push({
        ...npc,
        roleTitle: `ศัตรูเก่าของรุ่นที่ ${state.generation}`,
        memoryFlags: Array.from(new Set([...npc.memoryFlags])),
      });
    } else if (npc.relation === 'friend' || npc.relation === 'mentor' || npc.relation === 'patron') {
      carriedNpcs.push({ ...npc });
    }
  }

  // Fallback: if all relatives died, keep one remembered rival if any
  const hasDisgruntledRival = carriedNpcs.some(
    (n) => n.relation === 'rival' && n.memoryFlags.includes('disinherited'),
  );
  if (hasDisgruntledRival) {
    carriedFlags.clan_inheritance_feud = true;
  }

  const nextGeneration = state.generation + 1;
  const heirNameParts = heir.name.startsWith(state.familyName)
    ? heir.name.slice(state.familyName.length)
    : heir.name;
  const givenName =
    heirNameParts.length > 0
      ? heirNameParts
      : pick(heir.gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng);
  const fullName = `${state.familyName}${givenName}`;

  const traits = pickMany(
    TRAITS.filter((t) => t.polarity !== 'negative'),
    1,
    rng,
  ).concat(pickMany(TRAITS, 1, rng)).map((t) => t.id);

  const uniqueTraits = Array.from(new Set(traits));

  const nextStats: CoreStats = clampStats({
    health: Math.max(55, heir.stats.health + 6),
    mind: 68,
    intellect: Math.max(30, heir.stats.intellect),
    charisma: Math.max(30, heir.stats.charisma),
    martial: Math.max(15, heir.stats.martial),
    reputation: Math.round(state.clanPrestige * 0.4),
    karma: 10,
    filial: 75,
  });

  const maxAp = getMaxApForState({ character: { age: heir.age } as GameState['character'], stats: nextStats });
  const isImperialHeir = state.dynasty.isPlayerDynasty;

  const newLogs = appendLog(
    [],
    {
      year: state.dynasty.yearNumber,
      age: heir.age,
      kind: 'milestone',
      title: `รุ่นที่ ${nextGeneration}: สืบชะตาวงศ์ตระกูล${state.familyName}`,
      text: `${fullName} ก้าวขึ้นสืบสานนามสกุล${state.familyName} ต่อจาก${state.character.fullName} (ได้รับมรดก ${heirSharePct}%)${
        isImperialHeir ? ' ในฐานะสายเลือดมังกรแห่งราชวงศ์ใหม่!' : ''
      }${hasDisgruntledRival ? ' ทว่าพี่น้องผู้ไม่พอใจส่วนแบ่งมรดกกำลังก่อความบาดหมาง!' : ''}`,
      tone: 'gold',
    },
    rng,
  );

  // Assign random surname only unused import guard
  void ANCIENT_SURNAMES;

  const nextState: GameState = {
    ...state,
    phase: 'playing',
    generation: nextGeneration,
    clanPrestige: Math.min(100, Math.max(10, state.clanPrestige + Math.round(ancestor.score / 1500))),
    dynasty: {
      ...state.dynasty,
    },
    character: {
      surname: state.familyName,
      givenName,
      fullName,
      ...(heir.motherId ? { motherId: heir.motherId } : {}),
      gender: heir.gender,
      age: heir.age,
      birthYear: state.dynasty.yearNumber - heir.age,
      originId: isImperialHeir ? 'official' : state.character.originId,
      traits: uniqueTraits,
      regionId: heir.regionId ?? state.character.regionId,
      alive: true,
      causeOfDeath: null,
      lifeStage: getLifeStage(heir.age),
      conditions: [],
      customTitle: isImperialHeir
        ? heir.gender === 'male'
          ? 'องค์ชายรัชทายาท'
          : 'องค์หญิงแห่งราชวงศ์'
        : null,
      yearsInCurrentRegion: 0,
      hasDisguisedBefore: false,
      totalExamsPassed: 0,
      totalDuelsWon: 0,
      totalCaravansCompleted: 0,
      timesCheaterCaught: 0,
      yearsExiled: 0,
      yearsImprisoned: 0,
      totalCharityGiven: 0,
      totalBribesPaid: 0,
    },
    appearance: { ...heir.appearance },
    stats: nextStats,
    silver: inheritedSilver,
    ap: maxAp,
    maxAp,
    yearlyActionCounts: {},
    court: {
      examRank: 'none',
      track: 'none',
      officeRank: isImperialHeir ? 3 : 0,
      officeTitle: isImperialHeir
        ? heir.gender === 'male'
          ? 'อ๋องผู้สำเร็จราชการ'
          : 'องค์หญิงพระญาติผู้ใหญ่'
        : 'ราษฎรสามัญ',
      emperorFavor: isImperialHeir ? 50 : Math.round(state.clanPrestige * 0.15),
      faction: 'neutral',
      factionStanding: { neutral: 20, reformist: 0, conservative: 0, eunuch: 0, prince: isImperialHeir ? 40 : 0 },
      corruption: 0,
      exiled: false,
      exileYears: 0,
      disguisedAsMale: false,
      disguiseRisk: 0,
      innerPalaceRank: 0,
      innerPalaceTitle: 'อยู่นอกเขตวังหลวง',
      yearsInOffice: 0,
      merit: 0,
      annualCase: null,
      annualCaseResolved: false,
      underInvestigation: false,
      investigationRisk: 0,
      executionWarning: false,
      lastExamYear: 0,
      memorialsSubmitted: 0,
      rivalsFramed: 0,
    },
    jianghu: {
      sectId: null,
      sectRank: 0,
      sectMerit: 0,
      qiRealm: heir.stats.martial >= 55 ? 2 : heir.stats.martial >= 35 ? 1 : 0,
      qiProgress: 10,
      techniques: state.jianghu.techniques.slice(0, 1),
      equippedTechnique: state.jianghu.techniques[0] ?? null,
      jianghuFame: Math.round(state.jianghu.jianghuFame * 0.2),
      vendettas: [...state.jianghu.vendettas],
      betrayedSects: [],
      grudgesPaid: 0,
      duelWins: 0,
      duelLosses: 0,
    },
    businesses: heirSharePct >= 40 ? state.businesses.map((b) => ({ ...b })) : state.businesses.slice(0, 1).map((b) => ({ ...b })),
    properties: heirSharePct >= 40 ? state.properties.map((p) => ({ ...p })) : state.properties.slice(0, 1).map((p) => ({ ...p })),
    cargo: [],
    underworld: {
      role: 'none',
      notoriety: 0,
      bounty: 0,
      followers: 0,
      supplies: 0,
      peopleSupport: isImperialHeir ? 45 : 10,
      rebellionProgress: 0,
      rebellionStage: 'dormant',
      inPrisonYears: 0,
      totalHeists: 0,
      totalAssassinations: 0,
    },
    npcs: carriedNpcs,
    heirlooms: state.heirlooms.map((h) => ({ ...h })),
    storyFlags: carriedFlags,
    triggeredEventIds: [],
    logs: newLogs,
    activeEvent: null,
    activeMinigame: null,
    ancestors: nextAncestors,
    deathSummary: null,
    undoSnapshot: null,
    undoHistory: [],
    deathRewindsUsed: 0,
    pendingAchievementToasts: [],
  };

  const newlyUnlocked = evaluateNewAchievements(nextState);
  if (newlyUnlocked.length > 0) {
    nextState.unlockedAchievements = Array.from(new Set([...nextState.unlockedAchievements, ...newlyUnlocked]));
    nextState.pendingAchievementToasts = newlyUnlocked;
  }
  return nextState;
}

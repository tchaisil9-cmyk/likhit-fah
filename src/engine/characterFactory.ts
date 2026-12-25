import {
  ANCIENT_SURNAMES,
  DYNASTY_NAMES,
  FEMALE_GIVEN_NAMES,
  MALE_GIVEN_NAMES,
} from '../data/names';
import { GOODS_LIST, MARKET_RUMOR_TEMPLATES } from '../data/commerce';
import { ORIGIN_MAP, ORIGINS, TRAITS } from '../data/origins';
import { REGIONS, REGION_IDS } from '../data/regions';
import { HEIRLOOM_MAP } from '../data/titles';
import type {
  AppearanceDNA,
  CoreStats,
  GameSettings,
  GameState,
  Gender,
  Heirloom,
  MarketRumor,
  NpcPerson,
  OriginId,
  RegionId,
  StoryFlagValue,
  TraitId,
} from '../types/game';
import { pick, pickMany, rangeInt, uid, type RngFn } from '../utils/rng';
import { getLifeStage, inheritAppearance, randomAppearance } from './appearance';
import { appendLog, clampStats, getMaxApForState } from './helpers';

export interface CreateNewGameOptions {
  originId?: OriginId | 'random';
  gender?: Gender | 'random';
  surname?: string;
  givenName?: string;
  appearance?: AppearanceDNA;
  regionId?: RegionId;
  slotId?: string;
  settings?: Partial<GameSettings>;
  unlockedAchievements?: string[];
  existingAncestors?: GameState['ancestors'];
  rng?: RngFn;
}

const DEFAULT_SETTINGS: GameSettings = {
  theme: 'xuan',
  soundEnabled: true,
  reducedMotion: false,
};

function selectStartingTraits(rng: RngFn): TraitId[] {
  const positives = TRAITS.filter((t) => t.polarity === 'positive');
  const negatives = TRAITS.filter((t) => t.polarity === 'negative');
  const mixed = TRAITS.filter((t) => t.polarity === 'mixed');

  // 55% chance: 2 positive traits; 45% chance: 1 positive + 1 negative/mixed for flavor
  if (rng() < 0.55) {
    return pickMany(positives, 2, rng).map((t) => t.id);
  }
  const p = pick(positives, rng);
  const pool = rng() < 0.55 ? negatives : mixed;
  const n = pick(pool, rng);
  return [p.id, n.id];
}

export function generateMarketRumors(
  currentYear: number,
  rng: RngFn = Math.random,
  count = 3,
): MarketRumor[] {
  const selected = pickMany(MARKET_RUMOR_TEMPLATES, count, rng);
  return selected.map((tpl) => ({
    id: uid('rumor', rng),
    regionId: tpl.preferredRegion ?? pick(REGION_IDS, rng),
    goodsId: tpl.goodsId ?? pick(GOODS_LIST, rng).id,
    multiplier: tpl.multiplier,
    headline: tpl.headline,
    expiresYear: currentYear + rangeInt(2, 4, rng),
  }));
}

export function createStartingFamily(params: {
  surname: string;
  originId: OriginId;
  regionId: RegionId;
  playerAppearance: AppearanceDNA;
  rng: RngFn;
}): NpcPerson[] {
  const { surname, originId, regionId, rng } = params;
  const npcs: NpcPerson[] = [];

  if (originId === 'orphan') {
    // Orphan has a street sibling/friend and an old mentor or rival
    const friendGender: Gender = rng() < 0.5 ? 'male' : 'female';
    const friendName = `${pick(ANCIENT_SURNAMES, rng).th}${pick(
      friendGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES,
      rng,
    )}`;
    npcs.push({
      id: uid('npc', rng),
      name: friendName,
      gender: friendGender,
      relation: 'friend',
      age: rangeInt(4, 9, rng),
      alive: true,
      affinity: rangeInt(55, 78, rng),
      stats: { health: 68, intellect: 52, charisma: 48, martial: 55 },
      roleTitle: 'สหายร่วมตรอกคนยาก',
      traits: [],
      memoryFlags: ['saved_life'],
      appearance: randomAppearance(friendGender, 'orphan', rng),
      regionId,
    });
    return npcs;
  }

  const fatherApp = randomAppearance('male', originId, rng);
  const motherApp = randomAppearance('female', originId, rng);
  const motherSurname = pick(ANCIENT_SURNAMES, rng).th;

  const fatherRoleMap: Record<OriginId, string> = {
    peasant: 'ชาวนาผู้ตรากตรำ',
    merchant: 'พ่อค้าเจ้าของกองเกวียน',
    scholar: 'บัณฑิตชราผู้ตกอับ',
    official: 'ขุนนางประจำกรมเมืองหลวง',
    orphan: 'บิดาผู้สูญหาย',
    martial_clan: 'อดีตเจ้าสำนักตระกูลยุทธ์',
  };

  npcs.push({
    id: uid('npc', rng),
    name: `${surname}${pick(MALE_GIVEN_NAMES, rng)}`,
    gender: 'male',
    relation: 'father',
    age: rangeInt(26, 38, rng),
    alive: true,
    affinity: rangeInt(52, 82, rng),
    stats: {
      health: originId === 'peasant' || originId === 'martial_clan' ? 78 : 65,
      intellect: originId === 'scholar' || originId === 'official' ? 78 : 54,
      charisma: originId === 'official' || originId === 'merchant' ? 70 : 50,
      martial: originId === 'martial_clan' ? 76 : 32,
    },
    roleTitle: fatherRoleMap[originId],
    traits: [],
    memoryFlags: [],
    appearance: fatherApp,
    regionId,
  });

  npcs.push({
    id: uid('npc', rng),
    name: `${motherSurname}${pick(FEMALE_GIVEN_NAMES, rng)}`,
    gender: 'female',
    relation: 'mother',
    age: rangeInt(22, 34, rng),
    alive: true,
    affinity: rangeInt(65, 92, rng),
    stats: {
      health: 66,
      intellect: originId === 'scholar' ? 68 : 52,
      charisma: 64,
      martial: originId === 'martial_clan' ? 50 : 18,
    },
    roleTitle: originId === 'official' ? 'ฮูหยินใหญ่ประจำจวน' : 'มารดาผู้เปี่ยมเมตตา',
    traits: [],
    memoryFlags: [],
    appearance: motherApp,
    regionId,
  });

  // 65% chance of having an older sibling
  if (rng() < 0.65) {
    const sibGender: Gender = rng() < 0.5 ? 'male' : 'female';
    npcs.push({
      id: uid('npc', rng),
      name: `${surname}${pick(sibGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng)}`,
      gender: sibGender,
      relation: 'sibling',
      age: rangeInt(2, 6, rng),
      alive: true,
      affinity: rangeInt(40, 76, rng),
      stats: { health: 72, intellect: 55, charisma: 55, martial: 40 },
      roleTitle: sibGender === 'male' ? 'พี่ชายร่วมอุทร' : 'พี่สาวร่วมอุทร',
      traits: [],
      memoryFlags: [],
      appearance: inheritAppearance(fatherApp, motherApp, sibGender, rng),
      regionId,
    });
  }

  // Martial clan starts with a family rival!
  if (originId === 'martial_clan') {
    const rivalGender: Gender = rng() < 0.8 ? 'male' : 'female';
    npcs.push({
      id: uid('npc', rng),
      name: `${pick(ANCIENT_SURNAMES, rng).th}${pick(
        rivalGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES,
        rng,
      )}`,
      gender: rivalGender,
      relation: 'rival',
      age: rangeInt(24, 42, rng),
      alive: true,
      affinity: -68,
      stats: { health: 78, intellect: 62, charisma: 55, martial: 72 },
      roleTitle: 'ศัตรูผู้ทำลายสำนักเก่า',
      traits: [],
      memoryFlags: ['betrayed'],
      appearance: randomAppearance(rivalGender, 'martial_clan', rng),
      regionId,
    });
  }

  return npcs;
}

/** Create a brand new Generation 1 life from origin or random "ชะตาฟ้ากำหนด". */
export function createNewGame(options: CreateNewGameOptions = {}): GameState {
  const rng = options.rng ?? Math.random;

  const originId: OriginId =
    !options.originId || options.originId === 'random'
      ? pick(ORIGINS, rng).id
      : options.originId;
  const origin = ORIGIN_MAP[originId];

  const gender: Gender =
    !options.gender || options.gender === 'random'
      ? rng() < 0.5
        ? 'male'
        : 'female'
      : options.gender;

  const surname =
    options.surname && options.surname.trim().length > 0
      ? options.surname.trim()
      : pick(ANCIENT_SURNAMES, rng).th;
  const givenName =
    options.givenName && options.givenName.trim().length > 0
      ? options.givenName.trim()
      : pick(gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng);
  const fullName = `${surname}${givenName}`;

  const traits = selectStartingTraits(rng);
  const baseStats: CoreStats = {
    health: 70,
    mind: 68,
    intellect: 50,
    charisma: 50,
    martial: 22,
    reputation: 0,
    karma: 10,
    filial: 55,
  };

  let stats = clampStats({
    health: baseStats.health + (origin.statBonuses.health ?? 0),
    mind: baseStats.mind + (origin.statBonuses.mind ?? 0),
    intellect: baseStats.intellect + (origin.statBonuses.intellect ?? 0),
    charisma: baseStats.charisma + (origin.statBonuses.charisma ?? 0),
    martial: baseStats.martial + (origin.statBonuses.martial ?? 0),
    reputation: baseStats.reputation + (origin.statBonuses.reputation ?? 0),
    karma: baseStats.karma + (origin.statBonuses.karma ?? 0),
    filial: baseStats.filial + (origin.statBonuses.filial ?? 0),
  });

  for (const tid of traits) {
    const def = TRAITS.find((t) => t.id === tid);
    if (!def) continue;
    stats = clampStats({
      health: stats.health + (def.statMods.health ?? 0),
      mind: stats.mind + (def.statMods.mind ?? 0),
      intellect: stats.intellect + (def.statMods.intellect ?? 0),
      charisma: stats.charisma + (def.statMods.charisma ?? 0),
      martial: stats.martial + (def.statMods.martial ?? 0),
      reputation: stats.reputation + (def.statMods.reputation ?? 0),
      karma: stats.karma + (def.statMods.karma ?? 0),
      filial: stats.filial + (def.statMods.filial ?? 0),
    });
  }

  const dynastyDef = pick(DYNASTY_NAMES, rng);
  const emperorTitle = pick(dynastyDef.reignTitles, rng);
  const regionId = options.regionId ?? origin.startingRegion;

  const appearance = options.appearance
    ? { ...options.appearance }
    : randomAppearance(gender, originId, rng);

  const npcs = createStartingFamily({
    surname,
    originId,
    regionId,
    playerAppearance: appearance,
    rng,
  });

  const heirlooms: Heirloom[] = [];
  if (origin.startingHeirloomId && HEIRLOOM_MAP[origin.startingHeirloomId]) {
    heirlooms.push({
      ...HEIRLOOM_MAP[origin.startingHeirloomId],
      generationAcquired: 1,
    });
  }

  const storyFlags: Record<string, StoryFlagValue> = {
    ...(origin.startingStoryFlags ?? {}),
  };

  const vendettas: string[] = [];
  if (originId === 'martial_clan') {
    vendettas.push('vendetta_blood_lotus');
    storyFlags.vendetta_clan_feud = true;
  }

  const initialAge = 0;
  const maxAp = getMaxApForState({ character: { age: initialAge } as GameState['character'], stats });
  const regionName = REGIONS[regionId].name;

  const logs = appendLog(
    [],
    {
      year: 1,
      age: 0,
      kind: 'milestone',
      title: `ถือกำเนิดใต้${dynastyDef.name}`,
      text: `รัชศก${emperorTitle} ปีที่ 1 — ${fullName} ลืมตาดูโลก ณ ${regionName} ในฐานะ「${origin.name}」 ลิขิตฟ้าได้เริ่มจารึกหน้าแรกแล้ว`,
      tone: 'gold',
    },
    rng,
  );

  return {
    schemaVersion: 1,
    slotId: options.slotId ?? 'slot_1',
    phase: 'playing',
    generation: 1,
    familyName: surname,
    clanPrestige: originId === 'official' ? 28 : originId === 'scholar' ? 18 : 10,
    dynasty: {
      name: dynastyDef.name,
      reignYear: 1,
      emperorTitle,
      mood: 'prosperous',
      stability: 78,
      grainPriceMod: 1.0,
      yearNumber: 1,
      isPlayerDynasty: false,
      season: 'spring',
      fallenDynasties: [],
    },
    character: {
      surname,
      givenName,
      fullName,
      gender,
      age: 0,
      birthYear: 1,
      originId,
      traits,
      regionId,
      alive: true,
      causeOfDeath: null,
      lifeStage: getLifeStage(0),
      conditions: [],
      customTitle: null,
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
    appearance,
    stats,
    silver: origin.startingSilver,
    ap: maxAp,
    maxAp,
    yearlyActionCounts: {},
    court: {
      examRank: 'none',
      track: 'none',
      officeRank: 0,
      officeTitle: 'ราษฎรสามัญ',
      emperorFavor: originId === 'official' ? 12 : 0,
      faction: 'neutral',
      factionStanding: {
        neutral: 20,
        reformist: 0,
        conservative: originId === 'official' ? 15 : 0,
        eunuch: 0,
        prince: 0,
      },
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
      qiRealm: 0,
      qiProgress: 0,
      techniques: originId === 'martial_clan' ? ['basic_breath_art'] : [],
      equippedTechnique: originId === 'martial_clan' ? 'basic_breath_art' : null,
      jianghuFame: originId === 'martial_clan' ? 8 : 0,
      vendettas,
      betrayedSects: [],
      grudgesPaid: 0,
      duelWins: 0,
      duelLosses: 0,
    },
    businesses: [],
    properties: [],
    cargo: [],
    marketRumors: generateMarketRumors(1, rng, 3),
    underworld: {
      role: 'none',
      notoriety: 0,
      bounty: 0,
      followers: 0,
      supplies: 0,
      peopleSupport: 10,
      rebellionProgress: 0,
      rebellionStage: 'dormant',
      inPrisonYears: 0,
      totalHeists: 0,
      totalAssassinations: 0,
    },
    npcs,
    heirlooms,
    storyFlags,
    triggeredEventIds: [],
    logs,
    activeEvent: null,
    activeMinigame: null,
    ancestors: options.existingAncestors ? [...options.existingAncestors] : [],
    deathSummary: null,
    undoSnapshot: null,
    deathRewindsUsed: 0,
    unlockedAchievements: options.unlockedAchievements ? [...options.unlockedAchievements] : [],
    pendingAchievementToasts: [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(options.settings ?? {}),
    },
  };
}

/** Create a biological/adopted child NPC inheriting parent AppearanceDNA genetics. */
export function createChildNpc(
  state: Pick<GameState, 'familyName' | 'appearance' | 'character' | 'npcs' | 'dynasty' | 'stats'>,
  otherParent?: NpcPerson | null,
  forcedGender?: Gender,
  rng: RngFn = Math.random,
): NpcPerson {
  const gender: Gender = forcedGender ?? (rng() < 0.5 ? 'male' : 'female');
  const given = pick(gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng);
  const name = `${state.familyName}${given}`;
  const parentBApp = otherParent?.appearance ?? randomAppearance(
    state.character.gender === 'male' ? 'female' : 'male',
    state.character.originId,
    rng,
  );
  const appearance = inheritAppearance(state.appearance, parentBApp, gender, rng);

  const hasHeirAlready = state.npcs.some((n) => n.alive && n.relation === 'child' && n.isHeir);
  const isImperial = state.dynasty.isPlayerDynasty;

  return {
    id: uid('child', rng),
    name,
    gender,
    relation: 'child',
    age: 0,
    alive: true,
    affinity: rangeInt(65, 88, rng),
    stats: {
      health: rangeInt(62, 85, rng),
      intellect: Math.round((state.stats.intellect + (otherParent?.stats.intellect ?? 50)) / 2 + rangeInt(-8, 12, rng)),
      charisma: Math.round((state.stats.charisma + (otherParent?.stats.charisma ?? 50)) / 2 + rangeInt(-8, 12, rng)),
      martial: Math.round((state.stats.martial + (otherParent?.stats.martial ?? 25)) / 2 + rangeInt(-8, 10, rng)),
    },
    roleTitle: isImperial
      ? gender === 'male'
        ? 'องค์ชายรัชทายาท'
        : 'องค์หญิงแห่งราชวงศ์'
      : gender === 'male'
        ? 'บุตรชายในสกุล'
        : 'ธิดาในสกุล',
    traits: [],
    memoryFlags: hasHeirAlready ? [] : ['favored_heir'],
    appearance,
    regionId: state.character.regionId,
    isHeir: !hasHeirAlready,
    heirShare: hasHeirAlready ? 0 : 100,
    ...(otherParent ? { motherId: otherParent.id, motherName: otherParent.name } : {}),
  };
}

/** Normalize living children's will inheritance shares to sum to 100%. */
export function normalizeWillShares(npcs: NpcPerson[]): NpcPerson[] {
  const livingChildren = npcs.filter((n) => n.alive && n.relation === 'child');
  if (livingChildren.length === 0) return npcs;

  const total = livingChildren.reduce((sum, c) => sum + Math.max(0, c.heirShare ?? 0), 0);
  if (total === 100) return npcs;

  if (total === 0) {
    const even = Math.floor(100 / livingChildren.length);
    let rem = 100 - even * livingChildren.length;
    return npcs.map((n) => {
      if (!n.alive || n.relation !== 'child') return n;
      const bonus = rem > 0 ? 1 : 0;
      rem -= bonus;
      return { ...n, heirShare: even + bonus, isHeir: n.id === livingChildren[0].id };
    });
  }

  let running = 0;
  return npcs.map((n) => {
    if (!n.alive || n.relation !== 'child') return n;
    const isLast = n.id === livingChildren[livingChildren.length - 1].id;
    const share = isLast ? Math.max(0, 100 - running) : Math.round((Math.max(0, n.heirShare ?? 0) / total) * 100);
    running += share;
    return { ...n, heirShare: share };
  });
}

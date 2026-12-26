export type ThemeMode = 'xuan' | 'ink';
export type EraMood = 'prosperous' | 'declining' | 'famine' | 'border_war' | 'chaos';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type LifeStage = 'childhood' | 'youth' | 'prime' | 'middle' | 'elder';
export type Gender = 'male' | 'female';
/** Currency is stored in อีแปะ (wen/cash). 1,000 อีแปะ = 1 ตำลึงเงิน, 10 ตำลึงเงิน = 1 ตำลึงทอง. */
export type Currency = number;

export type GamePhase =
  | 'title'
  | 'create'
  | 'playing'
  | 'event'
  | 'minigame'
  | 'death'
  | 'heir_select';

export type RegionId =
  | 'capital'
  | 'jiangnan'
  | 'northern_frontier'
  | 'yunnan_exile'
  | 'jianghu_valley'
  | 'fujian_coast';

export interface RegionDef {
  id: RegionId;
  name: string;
  hanzi?: string;
  shortTitle: string;
  description: string;
  travelCost: Currency;
  travelAp: number;
  hazardLevel: number; // 0-100 chance modifier for road encounters
  priceModifiers: Record<GoodsId, number>;
  specialties: GoodsId[];
  climate: 'temperate' | 'humid' | 'frigid' | 'mountain' | 'coastal';
  accentColor: string;
}

export type ConditionId =
  | 'qi_deviation'
  | 'gu_poison'
  | 'plague'
  | 'chronic_wound'
  | 'frost_fever'
  | 'palace_cold_poison'
  | 'dysentery'
  | 'heart_demon';

export type CureMethod = 'physician' | 'herbal' | 'qi_detox';

export interface IllnessDef {
  id: ConditionId;
  name: string;
  hanzi?: string;
  kind: 'illness' | 'poison' | 'qi' | 'wound';
  description: string;
  severity: 1 | 2 | 3;
  statPenalties: Partial<CoreStats>;
  yearlyHealthLoss: number;
  fatalRiskBase: number; // 0-1 per year if untreated and health low
  cureMethods: CureMethod[];
  physicianCost: Currency;
  herbalCost: Currency;
  qiMinRealm: QiRealm;
  cureHint: string;
}

export interface IllnessCondition {
  id: ConditionId;
  name: string;
  hanzi?: string;
  kind: 'illness' | 'poison' | 'qi' | 'wound';
  severity: 1 | 2 | 3;
  yearsActive: number;
  statPenalties: Partial<CoreStats>;
  yearlyHealthLoss: number;
  fatalRiskBase: number;
  source: string;
  cureHint: string;
}

export type OriginId =
  | 'peasant'
  | 'merchant'
  | 'scholar'
  | 'official'
  | 'orphan'
  | 'martial_clan';

export interface OriginDef {
  id: OriginId;
  name: string;
  hanzi?: string;
  subtitle: string;
  description: string;
  startingRegion: RegionId;
  startingSilver: Currency;
  statBonuses: Partial<CoreStats>;
  startingHeirloomId?: string;
  startingStoryFlags?: Record<string, StoryFlagValue>;
  parentWealthLevel: 'poor' | 'modest' | 'wealthy' | 'noble';
  specialNote: string;
}

export type TraitId = string;

export interface TraitDef {
  id: TraitId;
  name: string;
  hanzi?: string;
  polarity: 'positive' | 'negative' | 'mixed';
  description: string;
  statMods: Partial<CoreStats>;
  tags: string[];
  /** Special engine hooks e.g. 'hawk_eye', 'dragon_destiny', 'blocked_meridians', 'widow_curse' */
  effectKey?: string;
}

export interface CoreStats {
  health: number; // พลานามัย 0-100
  mind: number; // จิตใจ/ขวัญกำลังใจ 0-100
  intellect: number; // ปัญญา 0-100
  charisma: number; // รูปโฉม/บารมี 0-100
  martial: number; // วรยุทธ์/พลังฝีมือ 0-100
  reputation: number; // เกียรติยศ -100..+100
  karma: number; // ธรรมะ(+)/อธรรม(-) -100..+100
  filial: number; // ความกตัญญู 0-100
}

export type StatKey = keyof CoreStats;

export type FaceShape =
  | 'oval'
  | 'square'
  | 'sharp'
  | 'round'
  | 'noble'
  | 'heart'
  | 'diamond'
  | 'gentle_jade';
export type ForeheadStyle =
  | 'soft_rounded'
  | 'parted_curtain'
  | 'side_sweep'
  | 'full_wispy'
  | 'noble_high'
  | 'widow_peak';
export type EyeStyle =
  | 'calm'
  | 'phoenix'
  | 'sharp'
  | 'gentle'
  | 'narrow'
  | 'wide'
  | 'starry'
  | 'fox'
  | 'heroic'
  | 'sleepy';
export type BrowStyle =
  | 'sword'
  | 'willow'
  | 'thick'
  | 'arched'
  | 'straight'
  | 'dragon_wing'
  | 'crescent'
  | 'feathered';
export type NoseStyle = 'straight' | 'delicate' | 'aquiline' | 'button';
export type MouthStyle =
  | 'neutral'
  | 'smile'
  | 'firm'
  | 'smirk'
  | 'serene'
  | 'cherry'
  | 'cool_parted'
  | 'warm_grin';
export type HairStyle =
  | 'topknot'
  | 'scholar_bun'
  | 'wild_long'
  | 'braided'
  | 'cloud_bun'
  | 'twin_buns'
  | 'court_updo'
  | 'shaved_monk'
  | 'ponytail'
  | 'half_up'
  | 'high_hero_tail'
  | 'rogue_braid'
  | 'twin_braids'
  | 'low_ribbon_bun'
  | 'flower_side_bun'
  | 'loop_buns'
  | 'braided_crown'
  | 'bangs_sweet_bun'
  | 'dragon_crown_hair'
  | 'wavy_noble';
export type BeardStyle =
  | 'none'
  | 'stubble'
  | 'goatee'
  | 'scholar_beard'
  | 'general_beard'
  | 'sage_beard';
export type MarkStyle =
  | 'none'
  | 'beauty_mole'
  | 'tear_mole'
  | 'forehead_vermilion'
  | 'gold_leaf_mark'
  | 'demon_mark'
  | 'cheek_scar'
  | 'brow_scar'
  | 'eye_patch'
  | 'burn_mark';
export type AccessoryStyle =
  | 'none'
  | 'jade_pin'
  | 'gold_pin'
  | 'phoenix_hairpin'
  | 'jade_crown'
  | 'gold_dragon_crown'
  | 'flower_comb'
  | 'sheer_veil'
  | 'cloth_headband'
  | 'assassin_mask'
  | 'pearl_earrings'
  | 'silk_ribbon'
  | 'straw_hat'
  | 'scholar_cap'
  | 'iron_band'
  | 'bamboo_hat';

export interface AppearanceDNA {
  faceShape: FaceShape;
  foreheadStyle?: ForeheadStyle;
  skinTone: string;
  eyeStyle: EyeStyle;
  eyeColor?: string;
  browStyle: BrowStyle;
  noseStyle: NoseStyle;
  mouthStyle: MouthStyle;
  hairStyle: HairStyle;
  hairColor: string;
  beardStyle: BeardStyle;
  markStyle: MarkStyle;
  accessoryStyle: AccessoryStyle;
  robeColor: string;
  robeTrimColor: string;
  overrideRobe?: 'auto' | 'custom';
}

export type ExpressionMode = 'calm' | 'happy' | 'sad' | 'angry' | 'injured' | 'shocked';

export type WardrobePreset =
  | 'peasant'
  | 'scholar'
  | 'official_low'
  | 'official_mid'
  | 'official_high'
  | 'military_general'
  | 'emperor'
  | 'empress'
  | 'palace_maid'
  | 'concubine'
  | 'sect_righteous'
  | 'sect_unorthodox'
  | 'sect_wandering'
  | 'bandit'
  | 'assassin'
  | 'merchant'
  | 'beggar'
  | 'prisoner';

export interface AgingVisuals {
  wrinkleLevel: 0 | 1 | 2 | 3;
  grayRatio: number; // 0..1
  effectiveHairColor: string;
  effectiveBeardColor: string;
}

export interface CharacterState {
  surname: string;
  givenName: string;
  fullName: string;
  gender: Gender;
  age: number;
  birthYear: number;
  originId: OriginId;
  traits: TraitId[];
  regionId: RegionId;
  alive: boolean;
  causeOfDeath: string | null;
  lifeStage: LifeStage;
  conditions: IllnessCondition[];
  customTitle: string | null;
  yearsInCurrentRegion: number;
  hasDisguisedBefore: boolean;
  totalExamsPassed: number;
  totalDuelsWon: number;
  totalCaravansCompleted: number;
  timesCheaterCaught: number;
  yearsExiled: number;
  yearsImprisoned: number;
  totalCharityGiven: Currency;
  totalBribesPaid: Currency;
  /** Mother/other-parent NPC ID preserved when continuing as an heir (used to distinguish twins vs half-siblings). */
  motherId?: string;
}

export interface DynastyState {
  name: string;
  reignYear: number;
  emperorTitle: string;
  mood: EraMood;
  stability: number; // 0-100
  grainPriceMod: number; // 0.6 - 2.4
  yearNumber: number; // years elapsed since gen 1 birth
  isPlayerDynasty: boolean;
  season: Season;
  fallenDynasties: string[];
}

export type ExamRank =
  | 'none'
  | 'tongsheng'
  | 'xiucai'
  | 'juren'
  | 'jinshi'
  | 'zhuangyuan'
  | 'bangyan'
  | 'tanhua';

export type CourtTrack = 'none' | 'civil' | 'military';
export type CourtFaction = 'neutral' | 'reformist' | 'conservative' | 'eunuch' | 'prince';

export interface CourtCaseOption {
  id: string;
  label: string;
  flavor: string;
  karmaDelta: number;
  reputationDelta: number;
  meritDelta: number;
  favorDelta: number;
  silverDelta: Currency;
  corruptionDelta: number;
  intellectCheck?: number;
}

export interface CourtCase {
  id: string;
  title: string;
  summary: string;
  difficulty: 1 | 2 | 3;
  options: CourtCaseOption[];
}

export interface CourtState {
  examRank: ExamRank;
  track: CourtTrack;
  /** 0 = ราษฎร, 9 = ขั้น 9 ล่าง → 1 = ขั้น 1 เอก, -1 = อัครเสนาบดี/แม่ทัพใหญ่/อ๋อง/จักรพรรดิ */
  officeRank: number;
  officeTitle: string;
  emperorFavor: number; // 0-100
  faction: CourtFaction;
  factionStanding: Record<CourtFaction, number>; // -100..+100
  corruption: number; // 0-100
  exiled: boolean;
  exileYears: number;
  disguisedAsMale: boolean;
  disguiseRisk: number; // 0-100
  innerPalaceRank: number; // 0=นอกวัง, 1=นางกำนัล, 2=สนมรอง, 3=สนมเอก, 4=ฮองเฮา/ไทเฮา
  innerPalaceTitle: string;
  yearsInOffice: number;
  merit: number;
  annualCase: CourtCase | null;
  annualCaseResolved: boolean;
  underInvestigation: boolean;
  investigationRisk: number; // 0-100
  executionWarning: boolean;
  lastExamYear: number;
  memorialsSubmitted: number;
  rivalsFramed: number;
}

export type SectId =
  | 'qingyun_sword'
  | 'taihe_temple'
  | 'canglang_palace'
  | 'blood_lotus'
  | 'ghost_bamboo'
  | 'wandering_gourd';

export type SectAlignment = 'righteous' | 'unorthodox' | 'wandering';

export interface SectDef {
  id: SectId;
  name: string;
  hanzi?: string;
  alignment: SectAlignment;
  regionId: RegionId;
  philosophy: string;
  rules: string[];
  betrayalPenaltyDesc: string;
  entryRequirement: {
    minMartial?: number;
    maxKarma?: number;
    minKarma?: number;
    gender?: Gender;
  };
  signatureManualIds: string[];
  robeColor: string;
  robeTrimColor: string;
  rankTitles: string[]; // index 0..5
}

export type ManualTier = 'low' | 'mid' | 'high' | 'forbidden';

export interface ManualDef {
  id: string;
  name: string;
  hanzi?: string;
  tier: ManualTier;
  sectId: SectId | null;
  element: 'metal' | 'wood' | 'water' | 'fire' | 'earth' | 'yin' | 'yang';
  description: string;
  martialBonus: number;
  qiGainBonus: number;
  duelAttackBonus: number;
  duelDefenseBonus: number;
  duelQiCostMod: number;
  deviationRisk: number; // risk of qi_deviation per year if forbidden/high
  price: Currency;
  minQiRealm: QiRealm;
  alignmentReq?: SectAlignment;
}

export type QiRealm = 0 | 1 | 2 | 3 | 4 | 5;

export interface QiRealmDef {
  realm: QiRealm;
  name: string;
  hanzi?: string;
  description: string;
  minMartial: number;
  healthBonus: number;
  lifespanBonus: number;
  duelPowerBonus: number;
  auraColor: string;
}

export interface DuelOpponentTemplate {
  id: string;
  name: string;
  title: string;
  hanzi?: string;
  alignment: SectAlignment;
  sectId: SectId | null;
  martial: number;
  qiRealm: QiRealm;
  maxHp: number;
  maxQi: number;
  preferredStyle: DuelMove;
  rewardSilver: Currency;
  rewardFame: number;
}

export interface JianghuState {
  sectId: SectId | null;
  sectRank: number; // 0=นอกสำนัก, 1=ศิษย์นอก, 2=ศิษย์ใน, 3=ศิษย์เอก, 4=ผู้อาวุโส, 5=เจ้าสำนัก
  sectMerit: number;
  qiRealm: QiRealm;
  qiProgress: number; // 0-100
  techniques: string[];
  equippedTechnique: string | null;
  jianghuFame: number; // 0-100
  vendettas: string[]; // NPC or sect IDs holding a grudge (persists across generations)
  betrayedSects: SectId[];
  grudgesPaid: number;
  duelWins: number;
  duelLosses: number;
}

export type BusinessType = 'inn' | 'apothecary' | 'caravan' | 'kiln' | 'pawnshop';

export interface BusinessDef {
  type: BusinessType;
  name: string;
  hanzi?: string;
  description: string;
  baseCost: Currency;
  baseProfit: Currency;
  maxLevel: number;
  riskFactor: number;
}

export interface Business {
  id: string;
  type: BusinessType;
  name: string;
  regionId: RegionId;
  level: number;
  capital: Currency;
  managerName: string;
  managerHonesty: number; // 0-100
  yearlyProfitBase: Currency;
  morale: number;
}

export type PropertyType = 'farmland' | 'courtyard' | 'mansion' | 'villa' | 'warehouse';

export interface PropertyDef {
  type: PropertyType;
  name: string;
  hanzi?: string;
  description: string;
  baseValue: Currency;
  yearlyYield: Currency;
  prestigeBonus: number;
  mindBonus: number;
}

export interface Property {
  id: string;
  type: PropertyType;
  name: string;
  regionId: RegionId;
  value: Currency;
  yearlyYield: Currency;
}

export type GoodsId = 'silk' | 'tea' | 'herbs' | 'salt' | 'porcelain' | 'ironware';

export interface GoodsDef {
  id: GoodsId;
  name: string;
  hanzi?: string;
  basePrice: Currency; // per unit
  description: string;
  volatility: number; // 0.1 - 0.5
}

export interface CaravanCargo {
  goodsId: GoodsId;
  quantity: number;
  unitCostPaid: Currency;
}

export interface MarketRumor {
  id: string;
  regionId: RegionId;
  goodsId: GoodsId;
  multiplier: number;
  headline: string;
  expiresYear: number;
}

export interface UnderworldState {
  role: 'none' | 'bandit' | 'spy' | 'assassin' | 'beggar_guild' | 'rebel_leader';
  notoriety: number; // 0-100
  bounty: Currency;
  followers: number;
  supplies: number;
  peopleSupport: number; // 0-100
  rebellionProgress: number; // 0-100
  rebellionStage: 'dormant' | 'whispering' | 'uprising' | 'siege' | 'crowned';
  inPrisonYears: number;
  totalHeists: number;
  totalAssassinations: number;
}

export type NpcRelation =
  | 'father'
  | 'mother'
  | 'spouse'
  | 'concubine'
  | 'lover'
  | 'crush'
  | 'child'
  | 'sibling'
  | 'nephew_niece'
  | 'mentor'
  | 'rival'
  | 'friend'
  | 'patron';

export interface NpcPerson {
  id: string;
  name: string;
  gender: Gender;
  relation: NpcRelation;
  age: number;
  alive: boolean;
  affinity: number; // -100..+100
  jealousy?: number; // 0-100 for spouse/concubine
  stats: Pick<CoreStats, 'health' | 'intellect' | 'charisma' | 'martial'>;
  roleTitle: string;
  traits: string[];
  memoryFlags: string[]; // e.g. 'saved_life', 'betrayed', 'sued_in_court', 'favored_heir', 'disinherited'
  appearance: AppearanceDNA;
  regionId?: RegionId;
  sectId?: SectId | null;
  isHeir?: boolean;
  heirShare?: number; // 0-100 percentage
  isPrimarySpouse?: boolean;
  grandparentId?: string;
  /** ID of the spouse/concubine parent who bore this child (for family root tree branching). */
  motherId?: string;
  /** Cached display name of the other parent for quick display even if archived. */
  motherName?: string;
  /** Parent NPC ID for collateral kin such as nephews/nieces (children of siblings). */
  parentNpcId?: string;
  /** Cached display name of the sibling parent for nephews/nieces. */
  parentNpcName?: string;
  /** Romantic affection meter (0-100) for crushes, lovers, fiancés, and spouses. */
  romance?: number;
  /** Progression stage for romantic relationships. */
  romanceStage?: 'talking' | 'dating' | 'engaged' | 'married';
  /** Name of betrothal gift accepted when engaged. */
  betrothalItem?: string;
  /** Whether a prenuptial property agreement was signed before marriage. */
  hasPrenup?: boolean;
  /** Whether this NPC is currently pregnant (delivers child automatically next year). */
  pregnant?: boolean;
  deathCause?: string;
}

export type HeirloomCategory = 'manual' | 'weapon' | 'jade' | 'scroll' | 'title_deed';
export type HeirloomRarity = 'common' | 'fine' | 'rare' | 'imperial';

export interface Heirloom {
  id: string;
  name: string;
  hanzi?: string;
  category: HeirloomCategory;
  rarity: HeirloomRarity;
  description: string;
  bonuses: Partial<CoreStats>;
  value: Currency;
  generationAcquired: number;
  pawned?: boolean;
  pawnDebt?: Currency;
  displayed?: boolean;
  displayBonusApplied?: { prestige: number; charisma: number };
}

export interface PrisonState {
  inPrison?: boolean;
  yearsRemaining: number;
  totalSentence: number;
  reason: string;
  escapeAttempts: number;
  bribeCost: Currency;
  arrestedYear: number;
}

export type AchievementCategory = 'court' | 'jianghu' | 'commerce' | 'clan' | 'underworld' | 'legacy';

export interface AchievementDef {
  id: string;
  title: string;
  hanzi?: string; // 1-2 seal chars
  category: AchievementCategory;
  description: string;
  rarity: 'common' | 'rare' | 'legendary';
  checkKey: string;
}

export interface EpitaphTitleDef {
  id: string;
  title: string;
  hanzi?: string;
  description: string;
  priority: number;
  scoreBonus: number;
  conditionKey: string;
}

export type StoryFlagValue = number | boolean | string;

export type EventCategory =
  | 'childhood'
  | 'youth'
  | 'court'
  | 'jianghu'
  | 'commerce'
  | 'clan'
  | 'underworld'
  | 'chain'
  | 'travel'
  | 'era';

export interface EventRequirements {
  minAge?: number;
  maxAge?: number;
  lifeStages?: LifeStage[];
  gender?: Gender;
  origins?: OriginId[];
  regions?: RegionId[];
  eraMoods?: EraMood[];
  minStats?: Partial<CoreStats>;
  maxStats?: Partial<CoreStats>;
  minSilver?: Currency;
  hasSect?: boolean;
  sectIds?: SectId[];
  minSectRank?: number;
  minQiRealm?: QiRealm;
  hasOffice?: boolean;
  maxOfficeRank?: number; // lower number = higher office (1..9)
  minOfficeRank?: number;
  isDisguised?: boolean;
  minDisguiseRisk?: number;
  minInnerPalaceRank?: number;
  hasBusiness?: boolean;
  hasSpouse?: boolean;
  hasConcubine?: boolean;
  hasChild?: boolean;
  underworldRoles?: UnderworldState['role'][];
  hasCondition?: ConditionId;
  requiredFlags?: Record<string, StoryFlagValue>;
  forbiddenFlags?: string[];
  requiredMemoryFlag?: string;
  hasVendetta?: boolean;
  isExiled?: boolean;
  inPrison?: boolean;
  minGeneration?: number;
  maxNotoriety?: number;
  minNotoriety?: number;
  minRebellionProgress?: number;
}

export interface EventMinigameTrigger {
  kind: 'exam' | 'duel' | 'dice' | 'haggle';
  opponentId?: string;
  goodsId?: GoodsId;
  betAmount?: Currency;
  examTier?: 'county' | 'provincial' | 'palace';
  contextTitle?: string;
}

export interface EventEffect {
  stats?: Partial<CoreStats>;
  silver?: Currency;
  silverPercent?: number; // -0.5..+0.5
  ap?: number;
  merit?: number;
  emperorFavor?: number;
  corruption?: number;
  disguiseRisk?: number;
  investigationRisk?: number;
  innerPalaceRankDelta?: number;
  jianghuFame?: number;
  qiProgress?: number;
  sectMerit?: number;
  sectRankDelta?: number;
  notoriety?: number;
  bounty?: Currency;
  followers?: number;
  supplies?: number;
  peopleSupport?: number;
  rebellionProgress?: number;
  dynastyStability?: number;
  clanPrestige?: number;
  exile?: boolean;
  imprisonYears?: number;
  addCondition?: ConditionId;
  cureCondition?: ConditionId;
  addVendetta?: string;
  removeVendetta?: string;
  addManualId?: string;
  addHeirloomId?: string;
  setFlags?: Record<string, StoryFlagValue>;
  clearFlags?: string[];
  npcAffinityDelta?: { relation?: NpcRelation; amount: number };
  npcJealousyDelta?: number;
  addNpcMemory?: { relation?: NpcRelation; flag: string };
  spawnNpc?: {
    relation: NpcRelation;
    gender?: Gender;
    roleTitle: string;
    affinity?: number;
    memoryFlag?: string;
  };
  killNpcRelation?: NpcRelation;
  moveRegion?: RegionId;
  leaveSect?: boolean;
  joinSectId?: SectId;
  betraySect?: boolean;
  promoteOffice?: boolean;
  demoteOffice?: boolean;
  dismissOffice?: boolean;
  exposeDisguise?: boolean;
  deathCause?: string;
  triggerMinigame?: EventMinigameTrigger;
}

export interface EventStatCheck {
  stat: StatKey;
  difficulty: number; // 0..100
  bonusTraitKeys?: string[];
  successText: string;
  successEffect: EventEffect;
  failText: string;
  failEffect: EventEffect;
}

export interface EventChoice {
  id: string;
  label: string;
  hint?: string;
  costSilver?: Currency;
  costAp?: number;
  requireStats?: Partial<CoreStats>;
  requireTrait?: TraitId;
  requireFlag?: string;
  resultText: string;
  effect: EventEffect;
  statCheck?: EventStatCheck;
}

export interface EventDefinition {
  id: string;
  category: EventCategory;
  title: string;
  hanzi?: string;
  narrative: string;
  speakerRelation?: NpcRelation;
  speakerTitle?: string;
  weight: number;
  oncePerLife?: boolean;
  oncePerDynasty?: boolean;
  chainId?: string;
  chainStage?: number;
  requirements?: EventRequirements;
  choices: EventChoice[];
  dangerWarning?: string;
}

export interface ResolvedEventChoice {
  id: string;
  label: string;
  hint?: string;
  disabled: boolean;
  disabledReason?: string;
  costSilver?: Currency;
  costAp?: number;
  statCheckSummary?: string;
  successChance?: number;
  rawChoice: EventChoice;
}

export interface ResolvedEvent {
  definition: EventDefinition;
  title: string;
  narrative: string;
  speakerNpc?: NpcPerson | null;
  choices: ResolvedEventChoice[];
  year: number;
  age: number;
  pendingResultText?: string;
  pendingOutcomeTone?: 'good' | 'neutral' | 'bad' | 'danger';
  pendingDeath?: boolean;
}

export interface ExamQuestion {
  id: string;
  topic: 'confucian' | 'daoist' | 'poetry' | 'history' | 'statecraft' | 'strategy';
  difficulty: 1 | 2 | 3;
  question: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface ExamMinigameState {
  kind: 'exam';
  tier: 'county' | 'provincial' | 'palace';
  title: string;
  questions: ExamQuestion[];
  currentIndex: number;
  correctCount: number;
  eliminatedOptions: number[]; // indices eliminated by intellect/talent hint
  hintUsedForCurrent: boolean;
  hintsRemaining: number;
  answersLog: { questionId: string; chosen: number; correct: boolean }[];
  finished: boolean;
  passed: boolean;
  feedbackText: string;
}

export type DuelMove = 'heavy' | 'defend' | 'dodge' | 'qi';

export interface DuelFighter {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  attack: number;
  defense: number;
  qiRealm: QiRealm;
  techniqueName: string | null;
  appearance?: AppearanceDNA;
}

export interface DuelMinigameState {
  kind: 'duel';
  title: string;
  opponentId?: string;
  player: DuelFighter;
  opponent: DuelFighter;
  round: number;
  maxRounds: number;
  log: string[];
  lastSlash: 'none' | 'player' | 'opponent' | 'clash';
  lastDamageToPlayer: number;
  lastDamageToOpponent: number;
  rewardSilver: Currency;
  rewardFame: number;
  isSectChallenge?: boolean;
  isVendetta?: boolean;
  finished: boolean;
  victory: boolean;
  feedbackText: string;
}

export type DiceBetType = 'big' | 'small' | 'triple' | 'odd' | 'even';

export interface DiceMinigameState {
  kind: 'dice';
  title: string;
  betAmount: Currency;
  selectedBet: DiceBetType;
  dice: [number, number, number] | null;
  dealerSuspicion: number; // 0-100, rises when cheating occurs
  dealerCheated: boolean;
  lastRoundDealerCheated?: boolean;
  canDetectCheat: boolean;
  roundsPlayed: number;
  maxRounds: number;
  netProfit: Currency;
  startingBankroll?: Currency;
  availableBankroll?: Currency;
  accuseResult: string | null;
  qiCheatActive?: boolean;
  qiCheatUsedCount?: number;
  playerSuspicion?: number; // 0-100
  caughtCheating?: boolean;
  fendedOffThugs?: boolean;
  arrestedBySoldiers?: boolean;
  finished: boolean;
  feedbackText: string;
  log: string[];
}

export type FanTanBetType = 'rem1' | 'rem2' | 'rem3' | 'rem4' | 'odd' | 'even';

export interface FanTanMinigameState {
  kind: 'fantan';
  title: string;
  betAmount: Currency;
  selectedBet: FanTanBetType;
  beadCount: number | null;
  remainder: 1 | 2 | 3 | 4 | null;
  roundsPlayed: number;
  maxRounds: number;
  netProfit: Currency;
  startingBankroll?: Currency;
  availableBankroll?: Currency;
  qiCheatActive: boolean;
  qiCheatUsedCount: number;
  playerSuspicion: number; // 0-100
  caughtCheating: boolean;
  fendedOffThugs: boolean;
  arrestedBySoldiers: boolean;
  finished: boolean;
  feedbackText: string;
  log: string[];
}

export interface PaiGowMinigameState {
  kind: 'paigow';
  title: string;
  betAmount: Currency;
  playerTiles: [number, number] | null;
  dealerTiles: [number, number] | null;
  playerScore: number | null;
  dealerScore: number | null;
  lastOutcome: 'win' | 'lose' | 'push' | null;
  roundsPlayed: number;
  maxRounds: number;
  netProfit: Currency;
  startingBankroll?: Currency;
  availableBankroll?: Currency;
  qiCheatActive: boolean;
  qiCheatUsedCount: number;
  playerSuspicion: number; // 0-100
  caughtCheating: boolean;
  fendedOffThugs: boolean;
  arrestedBySoldiers: boolean;
  finished: boolean;
  feedbackText: string;
  log: string[];
}

export interface HaggleMinigameState {
  kind: 'haggle';
  title: string;
  goodsId: GoodsId;
  goodsName: string;
  regionId: RegionId;
  regionName: string;
  mode: 'buy' | 'sell';
  quantity: number;
  marketPrice: Currency; // unit price
  currentOffer: Currency; // unit offer
  merchantPrice: Currency; // merchant current asking/bid unit price
  merchantPatience: number; // 0-100
  round: number;
  maxRounds: number;
  rumorHint: string;
  log: string[];
  finished: boolean;
  dealClosed: boolean;
  finalUnitPrice: Currency;
  feedbackText: string;
  escortHired?: boolean;
  banditEvent?: string | null;
}

export type PetKind = 'cat' | 'dog' | 'bird' | 'rabbit';

export interface PetRecord {
  id: string;
  kind: PetKind;
  name: string;
  age: number;
  affinity: number; // 0-100
}

export interface PetitionCase {
  id: string;
  title: string;
  body: string;
  sealNote: string;
  isValid: boolean; // true = should approve, false = forged/flawed -> should reject
  explanation: string;
}

export interface PetitionMinigameState {
  kind: 'petition';
  title: string;
  cases: PetitionCase[];
  currentIndex: number;
  correctCount: number;
  answersLog: { caseId: string; approved: boolean; correct: boolean }[];
  finished: boolean;
  score: number; // 0..3
  feedbackText: string;
}

export interface MeridianMinigameState {
  kind: 'meridian';
  title: string;
  pointLabels: string[]; // 5 acupoint names
  rounds: number[][]; // 3 sequences of indices 0..4
  currentRound: number;
  correctRounds: number;
  attemptsLog: { round: number; input: number[]; correct: boolean }[];
  finished: boolean;
  score: number; // 0..3
  feedbackText: string;
}

export interface AbacusQuestion {
  id: string;
  prompt: string;
  choices: [Currency, Currency, Currency, Currency];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface AbacusMinigameState {
  kind: 'abacus';
  title: string;
  questions: AbacusQuestion[];
  currentIndex: number;
  correctCount: number;
  answersLog: { questionId: string; chosen: number; correct: boolean }[];
  finished: boolean;
  score: number; // 0..3
  feedbackText: string;
}

export interface LockpickGuessFeedback {
  guess: [number, number, number];
  clues: ['correct' | 'high' | 'low', 'correct' | 'high' | 'low', 'correct' | 'high' | 'low'];
}

export interface LockpickMinigameState {
  kind: 'lockpick';
  title: string;
  secret: [number, number, number];
  attemptsRemaining: number;
  maxAttempts: number;
  history: LockpickGuessFeedback[];
  finished: boolean;
  unlocked: boolean;
  score: number; // 0..3
  feedbackText: string;
}

export type MinigameSession =
  | ExamMinigameState
  | DuelMinigameState
  | DiceMinigameState
  | FanTanMinigameState
  | PaiGowMinigameState
  | HaggleMinigameState
  | PetitionMinigameState
  | MeridianMinigameState
  | AbacusMinigameState
  | LockpickMinigameState;

export type LogKind =
  | 'life'
  | 'event'
  | 'court'
  | 'jianghu'
  | 'commerce'
  | 'clan'
  | 'underworld'
  | 'health'
  | 'warning'
  | 'milestone'
  | 'travel';

export interface LogEntry {
  id: string;
  year: number;
  age: number;
  kind: LogKind;
  title?: string;
  text: string;
  tone?: 'good' | 'neutral' | 'bad' | 'danger' | 'gold';
}

export interface WarningItem {
  id: string;
  severity: 'warn' | 'critical';
  title: string;
  description: string;
  remedyHint: string;
}

export interface AncestorRecord {
  id: string;
  generation: number;
  familyName: string;
  fullName: string;
  gender: Gender;
  birthYear: number;
  deathYear: number;
  ageAtDeath: number;
  causeOfDeath: string;
  originTitle: string;
  epitaphTitle: string;
  epitaphHanzi: string;
  highestAchievement: string;
  score: number;
  finalWealth: Currency;
  karmaLabel: string;
  eraSummary: string;
  highlights: string[];
  appearance: AppearanceDNA;
  qiRealm: QiRealm;
  officeTitle: string;
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  updatedAt: string;
  fullName: string;
  familyName: string;
  generation: number;
  age: number;
  eraName: string;
  silver: Currency;
  phase: GamePhase;
  empty: boolean;
}

export interface ExportedSaveBundle {
  app: 'tianming-chronicle';
  schemaVersion: number;
  exportedAt: string;
  state: GameState;
  achievements: string[];
  ancestors: AncestorRecord[];
}

export interface GameSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  musicEnabled?: boolean;
  reducedMotion: boolean;
}

export interface GameState {
  schemaVersion: number;
  slotId: string;
  phase: GamePhase;
  generation: number;
  familyName: string;
  clanPrestige: number; // 0-100
  dynasty: DynastyState;
  character: CharacterState;
  appearance: AppearanceDNA;
  stats: CoreStats;
  silver: Currency;
  /** Deposits stored in หอเงินตรา (earns 4% yearly interest). */
  bankSavings?: Currency;
  /** Luxury collectible IDs owned by the character (mounts, carriages, treasures, estates). */
  ownedLuxuries?: string[];
  /** Household pets adopted by the character. */
  pets?: PetRecord[];
  /** Accumulated career minigame / job mastery XP. */
  workXp?: number;
  /** Derived career mastery level (1..4). */
  workLevel?: number;
  /** Active Imperial Prison sentence if imprisoned. */
  prison?: PrisonState | null;
  ap: number;
  maxAp: number;
  /** Per-activity yearly usage counters (reset every year). Replaces shared AP pool in UI. */
  yearlyActionCounts?: Record<string, number>;
  /** Pinned habit IDs (max 2) that auto-run silently whenever aging up 1 year. */
  yearlyRoutine?: string[];
  court: CourtState;
  jianghu: JianghuState;
  businesses: Business[];
  properties: Property[];
  cargo: CaravanCargo[];
  marketRumors: MarketRumor[];
  underworld: UnderworldState;
  npcs: NpcPerson[];
  heirlooms: Heirloom[];
  storyFlags: Record<string, StoryFlagValue>;
  triggeredEventIds: string[];
  logs: LogEntry[];
  activeEvent: ResolvedEvent | null;
  activeMinigame: MinigameSession | null;
  ancestors: AncestorRecord[];
  deathSummary: AncestorRecord | null;
  undoSnapshot: Omit<GameState, 'undoSnapshot' | 'undoHistory'> | null;
  /** Rolling history of up to 5 previous year-start snapshots for multi-year rewind. */
  undoHistory?: Array<Omit<GameState, 'undoSnapshot' | 'undoHistory'>>;
  /** Number of death rewinds consumed in this life (regular players: max 3, admins: unlimited). */
  deathRewindsUsed?: number;
  unlockedAchievements: string[];
  pendingAchievementToasts: string[];
  /** Claimed life-quest reward IDs (prevents duplicate reward claims). */
  claimedQuestIds?: string[];
  settings: GameSettings;
}

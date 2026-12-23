import type {
  AccessoryStyle,
  AgingVisuals,
  AppearanceDNA,
  BeardStyle,
  BrowStyle,
  CoreStats,
  ExpressionMode,
  EyeStyle,
  FaceShape,
  ForeheadStyle,
  GameState,
  Gender,
  HairStyle,
  MarkStyle,
  MouthStyle,
  NoseStyle,
  OriginId,
  SectAlignment,
  WardrobePreset,
} from '../types/game';

export type RngFn = () => number;

export const SKIN_TONES = [
  '#f4e2ce', // งาช้างขาวนวล
  '#edd0b4', // ขาวอบอุ่น
  '#e2be99', // น้ำผึ้งอ่อน
  '#d2a679', // สีแทนกรำแดด
  '#c49164', // กรำศึกแดนเหนือ
  '#efe3d8', // ซีดขุนนางในวัง
] as const;

export const HAIR_COLORS = [
  '#1b1a18', // ดำหมึก
  '#26201c', // ดำน้ำตาลเข้ม
  '#312722', // น้ำตาลไหม้
  '#1f232b', // ดำอมน้ำเงิน
] as const;

export const ROBE_COLORS = [
  '#465c69', // ครามหม่น
  '#6e7b6a', // เขียวหยกหม่น
  '#7d5a4f', // น้ำตาลป่าน
  '#2d3540', // กรมท่าเข้ม
  '#6f2222', // แดงชาดเข้ม
  '#d8cbb8', // ขาวงาช้าง
  '#3c4f44', // เขียวไผ่
  '#564256', // ม่วงหม่น
] as const;

export const TRIM_COLORS = [
  '#c9a24b', // ทองคำเก่า
  '#b93a32', // แดงชาด
  '#d9d2c5', // เงินผ้าไหม
  '#2b2723', // หมึกดำ
  '#5a7d6f', // หยกเขียว
] as const;

const FOREHEAD_STYLES_DEFAULT: ForeheadStyle[] = [
  'soft_rounded',
  'parted_curtain',
  'side_sweep',
  'full_wispy',
  'soft_rounded',
  'parted_curtain',
];

const FACE_SHAPES: FaceShape[] = [
  'oval',
  'square',
  'sharp',
  'round',
  'noble',
  'heart',
  'diamond',
  'gentle_jade',
];
const EYE_STYLES: EyeStyle[] = [
  'calm',
  'phoenix',
  'sharp',
  'gentle',
  'narrow',
  'wide',
  'starry',
  'fox',
  'heroic',
  'sleepy',
];
const BROW_STYLES: BrowStyle[] = [
  'sword',
  'willow',
  'thick',
  'arched',
  'straight',
  'dragon_wing',
  'crescent',
  'feathered',
];
const NOSE_STYLES: NoseStyle[] = ['straight', 'delicate', 'aquiline', 'button'];
const MOUTH_STYLES: MouthStyle[] = [
  'neutral',
  'smile',
  'firm',
  'smirk',
  'serene',
  'cherry',
  'cool_parted',
  'warm_grin',
];

const EYE_COLORS = [
  '#3a271c', // น้ำตาลหมึก
  '#4e3524', // น้ำตาลอำพัน
  '#2f6b58', // เขียวหยกมรกต
  '#2d4c73', // ครามทะเลลึก
  '#5c3b6e', // ม่วงอเมทิสต์
  '#1e1a18', // ดำรัตติกาล
] as const;

const MALE_HAIR_STYLES: HairStyle[] = [
  'topknot',
  'scholar_bun',
  'wild_long',
  'braided',
  'ponytail',
  'half_up',
  'high_hero_tail',
  'rogue_braid',
  'twin_braids',
  'dragon_crown_hair',
  'wavy_noble',
];
const FEMALE_HAIR_STYLES: HairStyle[] = [
  'cloud_bun',
  'court_updo',
  'braided',
  'ponytail',
  'wild_long',
  'half_up',
  'low_ribbon_bun',
  'flower_side_bun',
  'loop_buns',
  'braided_crown',
  'bangs_sweet_bun',
  'wavy_noble',
];

const MALE_BEARD_STYLES: BeardStyle[] = [
  'none',
  'none',
  'stubble',
  'goatee',
  'scholar_beard',
  'general_beard',
  'sage_beard',
];

const MALE_ACCESSORIES: AccessoryStyle[] = [
  'none',
  'jade_pin',
  'jade_crown',
  'gold_dragon_crown',
  'scholar_cap',
  'straw_hat',
  'iron_band',
  'cloth_headband',
  'bamboo_hat',
  'silk_ribbon',
];
const FEMALE_ACCESSORIES: AccessoryStyle[] = [
  'none',
  'jade_pin',
  'gold_pin',
  'phoenix_hairpin',
  'flower_comb',
  'pearl_earrings',
  'silk_ribbon',
  'bamboo_hat',
];

const POSITIVE_MARKS_MALE: MarkStyle[] = ['none', 'none', 'none', 'none', 'none', 'tear_mole', 'beauty_mole'];
const POSITIVE_MARKS_FEMALE: MarkStyle[] = [
  'none',
  'none',
  'none',
  'beauty_mole',
  'tear_mole',
  'forehead_vermilion',
  'gold_leaf_mark',
];
const ALL_MARKS_MALE: MarkStyle[] = [
  'none',
  'none',
  'none',
  'none',
  'tear_mole',
  'cheek_scar',
  'brow_scar',
];
const ALL_MARKS_FEMALE: MarkStyle[] = [
  'none',
  'none',
  'none',
  'beauty_mole',
  'tear_mole',
  'forehead_vermilion',
  'gold_leaf_mark',
];

function pickOne<T>(items: readonly T[], rng: RngFn): T {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * items.length);
  return items[idx];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [40, 36, 32];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return [40, 36, 32];
  return [r, g, b];
}

function toHex(r: number, g: number, b: number): string {
  const byte = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}

export function blendHexColors(hexA: string, hexB: string, ratioB: number): string {
  const t = clamp(ratioB, 0, 1);
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Generate a character appearance DNA tuned by gender and optional origin flavor. */
export function randomAppearance(
  gender: Gender,
  originId?: OriginId,
  rng: RngFn = Math.random,
): AppearanceDNA {
  const faceShape = pickOne(FACE_SHAPES, rng);
  const foreheadStyle: ForeheadStyle = pickOne(FOREHEAD_STYLES_DEFAULT, rng);
  let skinTone: string = pickOne(SKIN_TONES, rng);
  if (originId === 'peasant' || originId === 'orphan') {
    skinTone = pickOne(['#d2a679', '#e2be99', '#c49164'] as const, rng);
  } else if (originId === 'official' || originId === 'scholar') {
    skinTone = pickOne(['#f4e2ce', '#edd0b4', '#efe3d8'] as const, rng);
  }

  const eyeStyle = pickOne(EYE_STYLES, rng);
  const eyeColor = pickOne(EYE_COLORS, rng);
  const browStyle =
    gender === 'female'
      ? pickOne(['willow', 'arched', 'crescent', 'straight'] as const, rng)
      : pickOne(['sword', 'dragon_wing', 'feathered', 'thick', 'straight'] as const, rng);
  const noseStyle = pickOne(NOSE_STYLES, rng);
  const mouthStyle =
    gender === 'female'
      ? pickOne(['cherry', 'smile', 'serene', 'neutral', 'warm_grin'] as const, rng)
      : pickOne(['neutral', 'smirk', 'firm', 'cool_parted', 'warm_grin', 'smile'] as const, rng);

  let hairStyle = pickOne(gender === 'male' ? MALE_HAIR_STYLES : FEMALE_HAIR_STYLES, rng);
  if (originId === 'scholar' && gender === 'male' && rng() < 0.65) {
    hairStyle = pickOne(['scholar_bun', 'half_up', 'wavy_noble'] as const, rng);
  } else if (originId === 'martial_clan' && rng() < 0.55) {
    hairStyle =
      gender === 'male'
        ? pickOne(['high_hero_tail', 'rogue_braid', 'half_up', 'ponytail'] as const, rng)
        : pickOne(['ponytail', 'wild_long', 'half_up'] as const, rng);
  }

  const hairColor = pickOne(HAIR_COLORS, rng);
  const beardStyle: BeardStyle = gender === 'male' ? pickOne(['none', 'none', 'none', 'none', 'stubble', 'goatee'] as const, rng) : 'none';

  let markStyle: MarkStyle;
  if (originId === 'martial_clan' || originId === 'orphan') {
    markStyle = pickOne(gender === 'male' ? ALL_MARKS_MALE : ALL_MARKS_FEMALE, rng);
  } else {
    markStyle = pickOne(gender === 'male' ? POSITIVE_MARKS_MALE : POSITIVE_MARKS_FEMALE, rng);
  }

  let accessoryStyle = pickOne(gender === 'male' ? MALE_ACCESSORIES : FEMALE_ACCESSORIES, rng);
  if (originId === 'peasant' && rng() < 0.65) {
    accessoryStyle = gender === 'male' ? 'straw_hat' : 'silk_ribbon';
  } else if (originId === 'scholar' && gender === 'male' && rng() < 0.55) {
    accessoryStyle = 'scholar_cap';
  } else if (originId === 'official' && rng() < 0.6) {
    accessoryStyle = gender === 'male' ? 'jade_pin' : 'gold_pin';
  }

  let robeColor: string =
    gender === 'female'
      ? pickOne(['#d4868f', '#c96f7b', '#8eb3ab', '#b894b8', '#d9a480', '#9f4a56'] as const, rng)
      : pickOne(ROBE_COLORS, rng);
  let robeTrimColor: string =
    gender === 'female'
      ? pickOne(['#e6c373', '#faf2e6', '#d9a1ab', '#5e9684'] as const, rng)
      : pickOne(TRIM_COLORS, rng);
  if (originId === 'peasant' && gender === 'male') {
    robeColor = pickOne(['#7d5a4f', '#66635a', '#465c69'] as const, rng);
    robeTrimColor = '#3a322c';
  } else if (originId === 'peasant' && gender === 'female') {
    // Keep soft feminine hues even for humble village women
    robeTrimColor = '#f4ead8';
  } else if (originId === 'merchant') {
    robeColor = pickOne(['#5b6b57', '#7b4f3a', '#4c596b'] as const, rng);
    robeTrimColor = '#c9a24b';
  } else if (originId === 'scholar') {
    robeColor = pickOne(['#d8cbb8', '#465c69', '#5a6e7c'] as const, rng);
    robeTrimColor = '#2b2723';
  } else if (originId === 'official') {
    robeColor = pickOne(['#2d3540', '#6f2222', '#3c4f44'] as const, rng);
    robeTrimColor = '#c9a24b';
  }

  return {
    faceShape,
    foreheadStyle,
    skinTone,
    eyeStyle,
    eyeColor,
    browStyle,
    noseStyle,
    mouthStyle,
    hairStyle,
    hairColor,
    beardStyle,
    markStyle,
    accessoryStyle,
    robeColor,
    robeTrimColor,
    overrideRobe: 'auto',
  };
}

/** Generate a child appearance DNA by blending genetic traits from both parents. */
export function inheritAppearance(
  parentA: AppearanceDNA,
  parentB: AppearanceDNA,
  gender: Gender,
  rng: RngFn = Math.random,
): AppearanceDNA {
  const fromA = () => rng() < 0.5;
  const pickParent = <T,>(a: T, b: T): T => (fromA() ? a : b);

  // Small genetic mutation chance (~12%) so descendants stay varied.
  const faceShape = rng() < 0.12 ? pickOne(FACE_SHAPES, rng) : pickParent(parentA.faceShape, parentB.faceShape);
  const skinMix = clamp(0.25 + rng() * 0.5, 0, 1);
  const skinTone = blendHexColors(parentA.skinTone, parentB.skinTone, skinMix);

  const eyeStyle = rng() < 0.12 ? pickOne(EYE_STYLES, rng) : pickParent(parentA.eyeStyle, parentB.eyeStyle);
  const browStyle = rng() < 0.15 ? pickOne(BROW_STYLES, rng) : pickParent(parentA.browStyle, parentB.browStyle);
  const noseStyle = rng() < 0.15 ? pickOne(NOSE_STYLES, rng) : pickParent(parentA.noseStyle, parentB.noseStyle);
  const mouthStyle = rng() < 0.15 ? pickOne(MOUTH_STYLES, rng) : pickParent(parentA.mouthStyle, parentB.mouthStyle);

  const hairColor =
    rng() < 0.1 ? pickOne(HAIR_COLORS, rng) : pickParent(parentA.hairColor, parentB.hairColor);

  const hairStyle = pickOne(gender === 'male' ? MALE_HAIR_STYLES : FEMALE_HAIR_STYLES, rng);
  const beardStyle: BeardStyle = gender === 'male' ? pickOne(['none', 'none', 'stubble', 'goatee'] as const, rng) : 'none';

  const foreheadStyle: ForeheadStyle =
    rng() < 0.45 && parentA.foreheadStyle
      ? parentA.foreheadStyle
      : rng() < 0.9 && parentB.foreheadStyle
        ? parentB.foreheadStyle
        : pickOne(FOREHEAD_STYLES_DEFAULT, rng);
  const eyeColor =
    rng() < 0.45 && parentA.eyeColor
      ? parentA.eyeColor
      : rng() < 0.9 && parentB.eyeColor
        ? parentB.eyeColor
        : pickOne(EYE_COLORS, rng);
  // Only non-traumatic marks (beauty_mole, tear_mole, forehead_vermilion, gold_leaf_mark) may be inherited genetically.
  let markStyle: MarkStyle = 'none';
  const inheritableMarks: MarkStyle[] = [];
  if (
    parentA.markStyle === 'beauty_mole' ||
    parentA.markStyle === 'tear_mole' ||
    parentA.markStyle === 'forehead_vermilion' ||
    parentA.markStyle === 'gold_leaf_mark'
  ) {
    inheritableMarks.push(parentA.markStyle);
  }
  if (
    parentB.markStyle === 'beauty_mole' ||
    parentB.markStyle === 'tear_mole' ||
    parentB.markStyle === 'forehead_vermilion' ||
    parentB.markStyle === 'gold_leaf_mark'
  ) {
    inheritableMarks.push(parentB.markStyle);
  }
  if (inheritableMarks.length > 0 && rng() < 0.45) {
    markStyle = pickOne(inheritableMarks, rng);
  } else if (rng() < 0.12) {
    markStyle = pickOne(gender === 'male' ? POSITIVE_MARKS_MALE : POSITIVE_MARKS_FEMALE, rng);
  }

  const accessoryStyle = pickOne(gender === 'male' ? MALE_ACCESSORIES : FEMALE_ACCESSORIES, rng);

  // Subtle family palette continuity
  const robeColor = rng() < 0.5 ? parentA.robeColor : pickOne(ROBE_COLORS, rng);
  const robeTrimColor = rng() < 0.5 ? parentB.robeTrimColor : pickOne(TRIM_COLORS, rng);

  return {
    faceShape,
    foreheadStyle,
    skinTone,
    eyeStyle,
    eyeColor,
    browStyle,
    noseStyle,
    mouthStyle,
    hairStyle,
    hairColor,
    beardStyle,
    markStyle,
    accessoryStyle,
    robeColor,
    robeTrimColor,
    overrideRobe: 'auto',
  };
}

export interface ResolvedWardrobe {
  preset: WardrobePreset;
  robeColor: string;
  robeTrimColor: string;
  label: string;
  showRankBadge: boolean;
  hat:
    | 'none'
    | 'scholar_cap'
    | 'official_wing_hat'
    | 'general_helm'
    | 'imperial_crown'
    | 'empress_coronet'
    | 'bamboo_hat'
    | 'straw_hat'
    | 'hood'
    | 'hairpin';
  effectiveHairStyle: HairStyle;
  isDisguised: boolean;
}

const SECT_ALIGNMENT_FALLBACK: Record<string, SectAlignment> = {
  qingyun_sword: 'righteous',
  taihe_temple: 'righteous',
  canglang_palace: 'wandering',
  blood_lotus: 'unorthodox',
  ghost_bamboo: 'unorthodox',
  wandering_gourd: 'wandering',
};

/** Resolve dynamic robe/hat/hair styling from role, rank, sect, dynasty throne, and disguise. */
export function resolveWardrobe(
  state: Pick<
    GameState,
    'appearance' | 'character' | 'court' | 'jianghu' | 'underworld' | 'businesses' | 'dynasty'
  >,
  sectAlignment?: SectAlignment,
): ResolvedWardrobe {
  const { appearance, character, court, jianghu, underworld, businesses, dynasty } = state;
  const isDisguised = Boolean(character.gender === 'female' && court.disguisedAsMale);
  const effectiveHairStyle: HairStyle = isDisguised
    ? court.officeRank !== 0 || court.examRank !== 'none'
      ? 'scholar_bun'
      : 'topknot'
    : appearance.hairStyle;

  const customWrap = (
    preset: WardrobePreset,
    label: string,
    hat: ResolvedWardrobe['hat'],
    showRankBadge = false,
  ): ResolvedWardrobe => {
    if (appearance.overrideRobe === 'custom') {
      return {
        preset,
        robeColor: appearance.robeColor,
        robeTrimColor: appearance.robeTrimColor,
        label,
        showRankBadge,
        hat,
        effectiveHairStyle,
        isDisguised,
      };
    }
    return {
      preset,
      robeColor: appearance.robeColor,
      robeTrimColor: appearance.robeTrimColor,
      label,
      showRankBadge,
      hat,
      effectiveHairStyle,
      isDisguised,
    };
  };

  if (underworld.inPrisonYears > 0) {
    return {
      ...customWrap('prisoner', 'ชุดนักโทษ', 'none', false),
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#7a7368',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#453e38',
    };
  }

  // Player dynasty founder or crowned rebel
  if (underworld.rebellionStage === 'crowned' || (dynasty.isPlayerDynasty && court.officeRank === -1)) {
    const isFemaleRuler = character.gender === 'female' && !isDisguised;
    return {
      preset: isFemaleRuler ? 'empress' : 'emperor',
      robeColor: '#d9a426',
      robeTrimColor: '#8c1d18',
      label: isFemaleRuler ? 'ฉลองพระองค์จักรพรรดินี' : 'ฉลองพระองค์มังกรทอง',
      showRankBadge: true,
      hat: isFemaleRuler ? 'empress_coronet' : 'imperial_crown',
      effectiveHairStyle,
      isDisguised,
    };
  }

  // Female inner palace route (only when not disguised)
  if (character.gender === 'female' && !isDisguised && court.innerPalaceRank >= 1) {
    if (court.innerPalaceRank >= 4) {
      return {
        preset: 'empress',
        robeColor: '#b32424',
        robeTrimColor: '#e5bc55',
        label: 'ฉลองพระองค์หงส์ทอง',
        showRankBadge: true,
        hat: 'empress_coronet',
        effectiveHairStyle: 'court_updo',
        isDisguised: false,
      };
    }
    if (court.innerPalaceRank >= 2) {
      return {
        preset: 'concubine',
        robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#8f2d4b',
        robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#dfb966',
        label: court.innerPalaceRank === 3 ? 'อาภรณ์สนมเอก' : 'อาภรณ์สนมรอง',
        showRankBadge: true,
        hat: 'hairpin',
        effectiveHairStyle: 'court_updo',
        isDisguised: false,
      };
    }
    return {
      preset: 'palace_maid',
      robeColor: '#d9a7a7',
      robeTrimColor: '#f0dfd4',
      label: 'ชุดนางกำนัลวังหลัง',
      showRankBadge: false,
      hat: 'hairpin',
      effectiveHairStyle: 'twin_buns',
      isDisguised: false,
    };
  }

  // Court officials
  if (court.officeRank !== 0) {
    const isMilitary = court.track === 'military';
    if (isMilitary && (court.officeRank <= 4 || court.officeRank === -1)) {
      return {
        preset: 'military_general',
        robeColor: '#363b42',
        robeTrimColor: '#b83227',
        label: 'ชุดเกราะขุนพล',
        showRankBadge: true,
        hat: 'general_helm',
        effectiveHairStyle,
        isDisguised,
      };
    }
    if (court.officeRank === -1 || court.officeRank <= 3) {
      return {
        preset: 'official_high',
        robeColor: '#7a1f24',
        robeTrimColor: '#d4af37',
        label: 'ชุดขุนนางชั้นเอก',
        showRankBadge: true,
        hat: 'official_wing_hat',
        effectiveHairStyle,
        isDisguised,
      };
    }
    if (court.officeRank <= 6) {
      return {
        preset: 'official_mid',
        robeColor: '#254a6b',
        robeTrimColor: '#c9a24b',
        label: 'ชุดขุนนางชั้นกลาง',
        showRankBadge: true,
        hat: 'official_wing_hat',
        effectiveHairStyle,
        isDisguised,
      };
    }
    return {
      preset: 'official_low',
      robeColor: '#2f5d4f',
      robeTrimColor: '#b8ab8e',
      label: 'ชุดขุนนางชั้นผู้น้อย',
      showRankBadge: true,
      hat: 'official_wing_hat',
      effectiveHairStyle,
      isDisguised,
    };
  }

  // Underworld outfits
  if (underworld.role === 'assassin' || underworld.role === 'spy') {
    return {
      preset: 'assassin',
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#1d2026',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#7c1e1e',
      label: underworld.role === 'assassin' ? 'ชุดนักฆ่าเงา' : 'ชุดสายลับราตรี',
      showRankBadge: false,
      hat: 'hood',
      effectiveHairStyle,
      isDisguised,
    };
  }
  if (underworld.role === 'bandit' || underworld.role === 'rebel_leader') {
    return {
      preset: 'bandit',
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#4c3528',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#a63429',
      label: underworld.role === 'rebel_leader' ? 'อาภรณ์ทัพกบฏ' : 'ชุดโจรภูเขา',
      showRankBadge: false,
      hat: 'bamboo_hat',
      effectiveHairStyle,
      isDisguised,
    };
  }
  if (underworld.role === 'beggar_guild') {
    return {
      preset: 'beggar',
      robeColor: '#696054',
      robeTrimColor: '#423b32',
      label: 'ชุดพรรคกระยาจก',
      showRankBadge: false,
      hat: 'none',
      effectiveHairStyle,
      isDisguised,
    };
  }

  // Sect robes
  if (jianghu.sectId) {
    const alignment = sectAlignment ?? SECT_ALIGNMENT_FALLBACK[jianghu.sectId] ?? 'wandering';
    if (alignment === 'righteous') {
      return {
        preset: 'sect_righteous',
        robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#e4e0d5',
        robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#3a6275',
        label: 'อาภรณ์สำนักฝ่ายธรรมะ',
        showRankBadge: false,
        hat: 'hairpin',
        effectiveHairStyle,
        isDisguised,
      };
    }
    if (alignment === 'unorthodox') {
      return {
        preset: 'sect_unorthodox',
        robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#2a1f28',
        robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#a1232d',
        label: 'อาภรณ์พรรคฝ่ายอธรรม',
        showRankBadge: false,
        hat: 'none',
        effectiveHairStyle,
        isDisguised,
      };
    }
    return {
      preset: 'sect_wandering',
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#4c6555',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#c7a76c',
      label: 'ชุดจอมยุทธ์พเนจร',
      showRankBadge: false,
      hat: 'bamboo_hat',
      effectiveHairStyle,
      isDisguised,
    };
  }

  // Scholar robe (exam rank or disguised female scholar)
  if (court.examRank !== 'none' || isDisguised) {
    return {
      preset: 'scholar',
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#dde1e4',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#2c4257',
      label: isDisguised ? 'ชุดบัณฑิต (ปลอมชาย)' : 'ชุดบัณฑิต',
      showRankBadge: false,
      hat: 'scholar_cap',
      effectiveHairStyle,
      isDisguised,
    };
  }

  // Merchant attire
  if (businesses.length > 0 || character.originId === 'merchant') {
    return {
      preset: 'merchant',
      robeColor: appearance.overrideRobe === 'custom' ? appearance.robeColor : '#63533d',
      robeTrimColor: appearance.overrideRobe === 'custom' ? appearance.robeTrimColor : '#cfa346',
      label: 'ชุดคหบดีการค้า',
      showRankBadge: false,
      hat: 'none',
      effectiveHairStyle,
      isDisguised,
    };
  }

  return {
    preset: 'peasant',
    robeColor: appearance.robeColor,
    robeTrimColor: appearance.robeTrimColor,
    label: 'ชุดชาวบ้านสามัญ',
    showRankBadge: false,
    hat: appearance.accessoryStyle === 'straw_hat' ? 'straw_hat' : 'none',
    effectiveHairStyle,
    isDisguised,
  };
}

/** Determine portrait expression from stats, active illnesses, and optional event tone. */
export function resolveExpression(
  stats: Pick<CoreStats, 'health' | 'mind'>,
  hasSevereCondition: boolean,
  eventTone?: 'good' | 'neutral' | 'bad' | 'danger',
): ExpressionMode {
  if (eventTone === 'danger') return 'shocked';
  if (stats.health < 25 || (hasSevereCondition && stats.health < 45)) return 'injured';
  if (eventTone === 'bad') return 'angry';
  if (eventTone === 'good' || stats.mind >= 78) return 'happy';
  if (stats.mind <= 30) return 'sad';
  return 'calm';
}

/** Compute wrinkle tier and hair graying from age. */
export function computeAging(age: number, baseHairColor: string): AgingVisuals {
  let wrinkleLevel: 0 | 1 | 2 | 3 = 0;
  if (age >= 68) wrinkleLevel = 3;
  else if (age >= 52) wrinkleLevel = 2;
  else if (age >= 36) wrinkleLevel = 1;

  let grayRatio = 0;
  if (age >= 75) grayRatio = 0.95;
  else if (age >= 62) grayRatio = 0.65 + ((age - 62) / 13) * 0.3;
  else if (age >= 48) grayRatio = 0.25 + ((age - 48) / 14) * 0.4;
  else if (age >= 38) grayRatio = ((age - 38) / 10) * 0.25;

  const targetSilver = age >= 70 ? '#e6e8eb' : '#aeb3b8';
  const effectiveHairColor = blendHexColors(baseHairColor, targetSilver, grayRatio);
  const effectiveBeardColor = blendHexColors(baseHairColor, '#dfe2e6', Math.min(1, grayRatio * 1.15));

  return {
    wrinkleLevel,
    grayRatio: Number(grayRatio.toFixed(2)),
    effectiveHairColor,
    effectiveBeardColor,
  };
}

/** Determine life stage label key from age. */
export function getLifeStage(age: number): 'childhood' | 'youth' | 'prime' | 'middle' | 'elder' {
  if (age <= 11) return 'childhood';
  if (age <= 19) return 'youth';
  if (age <= 39) return 'prime';
  if (age <= 59) return 'middle';
  return 'elder';
}

/** Simple beard visibility helper (children/women never render beard unless aged male). */
export function shouldShowBeard(gender: Gender, age: number, beardStyle: BeardStyle, isDisguised: boolean): boolean {
  if (isDisguised || gender === 'female') return false;
  if (age < 18) return false;
  return beardStyle !== 'none';
}

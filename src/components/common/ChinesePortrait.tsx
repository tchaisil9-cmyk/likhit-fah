import React, { forwardRef, useId, useMemo } from 'react';
import type {
  AccessoryStyle,
  AgingVisuals,
  AppearanceDNA,
  BeardStyle,
  BrowStyle,
  ExpressionMode,
  EyeStyle,
  FaceShape,
  Gender,
  HairStyle,
  MarkStyle,
  MouthStyle,
  NoseStyle,
  QiRealm,
  ThemeMode,
  WardrobePreset,
} from '../../types/game';

export interface PortraitRenderOptions {
  dna: AppearanceDNA;
  age?: number;
  gender?: Gender;
  expression?: ExpressionMode;
  wardrobe?: WardrobePreset;
  qiRealm?: QiRealm;
  disguisedAsMale?: boolean;
  /** Override dna.overrideRobe when previewing auto vs custom in editor */
  robeMode?: 'auto' | 'custom';
  size?: number;
  theme?: ThemeMode;
  showFrame?: boolean;
  showQiAura?: boolean;
  transparentBg?: boolean;
  reducedMotion?: boolean;
  title?: string;
  idPrefix?: string;
}

export interface ChinesePortraitProps extends Omit<PortraitRenderOptions, 'idPrefix'> {
  className?: string;
  style?: React.CSSProperties;
}

/* -------------------------------------------------------------------------- */
/*                               Safe Helpers                                 */
/* -------------------------------------------------------------------------- */

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*[\d.,\s%]+\)$/.test(trimmed)) return trimmed;
  return fallback;
}

function parseHex(hex: string): [number, number, number] {
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [42, 36, 32];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(safeColor(a, '#2a2420'));
  const [r2, g2, b2] = parseHex(safeColor(b, '#dedad0'));
  const k = Math.max(0, Math.min(1, t));
  return toHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function darken(hex: string, amount: number): string {
  return mixHex(hex, '#18110c', amount);
}

function lighten(hex: string, amount: number): string {
  return mixHex(hex, '#fff9ee', amount);
}

export function computePortraitAging(age = 24, baseHairColor = '#1f1a18'): AgingVisuals {
  const safeAge = Math.max(0, Math.min(120, age));
  let wrinkleLevel: 0 | 1 | 2 | 3 = 0;
  if (safeAge >= 65) wrinkleLevel = 3;
  else if (safeAge >= 50) wrinkleLevel = 2;
  else if (safeAge >= 32) wrinkleLevel = 1;

  let grayRatio = 0;
  if (safeAge >= 78) grayRatio = 0.92;
  else if (safeAge >= 65) grayRatio = 0.65 + ((safeAge - 65) / 13) * 0.27;
  else if (safeAge >= 45) grayRatio = ((safeAge - 45) / 20) * 0.65;

  const hairSafe = safeColor(baseHairColor, '#1f1a18');
  const silver = '#dfdad0';
  const effectiveHairColor = mixHex(hairSafe, silver, grayRatio);
  const effectiveBeardColor = mixHex(hairSafe, '#eae5db', Math.min(1, grayRatio * 1.12));

  return {
    wrinkleLevel,
    grayRatio,
    effectiveHairColor,
    effectiveBeardColor,
  };
}

/* -------------------------------------------------------------------------- */
/*                               Wardrobe Palette                             */
/* -------------------------------------------------------------------------- */

interface WardrobeColors {
  primary: string;
  trim: string;
  innerCollar: string;
  sash: string;
  badgeColor?: string;
  badgeKind?: 'crane' | 'pheasant' | 'qilin' | 'dragon' | 'phoenix' | 'lion' | 'taiji' | 'lotus' | 'gourd' | 'coin';
  autoHat?: 'official_low' | 'official_mid' | 'official_high' | 'general_helm' | 'emperor_crown' | 'empress_coronet' | 'concubine_buyao' | 'scholar_cap';
  furMantle?: boolean;
  scarfWrap?: boolean;
  patched?: boolean;
  cloudCollar?: boolean;
  armorPlates?: boolean;
}

const WARDROBE_MAP: Record<WardrobePreset, WardrobeColors> = {
  peasant: {
    primary: '#7c6e59',
    trim: '#574b3a',
    innerCollar: '#dfd4bf',
    sash: '#4f4335',
    patched: true,
  },
  scholar: {
    primary: '#d8dfdc',
    trim: '#3c5363',
    innerCollar: '#f5f2ea',
    sash: '#2f4352',
    autoHat: 'scholar_cap',
  },
  official_low: {
    primary: '#2c5b59',
    trim: '#1c3837',
    innerCollar: '#f2ecdf',
    sash: '#8c6e38',
    badgeColor: '#c9d4cc',
    badgeKind: 'pheasant',
    autoHat: 'official_low',
  },
  official_mid: {
    primary: '#2b476e',
    trim: '#1c2f4a',
    innerCollar: '#f5efe2',
    sash: '#b88c38',
    badgeColor: '#d9b561',
    badgeKind: 'crane',
    autoHat: 'official_mid',
  },
  official_high: {
    primary: '#8f2521',
    trim: '#5c1512',
    innerCollar: '#f8f0dc',
    sash: '#d9b14e',
    badgeColor: '#f0cc6c',
    badgeKind: 'qilin',
    autoHat: 'official_high',
  },
  military_general: {
    primary: '#6e231f',
    trim: '#b88d3b',
    innerCollar: '#e8dfd1',
    sash: '#36271f',
    badgeColor: '#d6ac4f',
    badgeKind: 'lion',
    armorPlates: true,
    autoHat: 'general_helm',
  },
  emperor: {
    primary: '#d8a62a',
    trim: '#7d1c16',
    innerCollar: '#fbf4df',
    sash: '#9c241c',
    badgeColor: '#fff1b3',
    badgeKind: 'dragon',
    autoHat: 'emperor_crown',
  },
  empress: {
    primary: '#b32821',
    trim: '#e2b84a',
    innerCollar: '#fcf2df',
    sash: '#d69e2e',
    badgeColor: '#f7d674',
    badgeKind: 'phoenix',
    cloudCollar: true,
    autoHat: 'empress_coronet',
  },
  palace_maid: {
    primary: '#d99aa3',
    trim: '#87a89f',
    innerCollar: '#fbf3ec',
    sash: '#6d948a',
  },
  concubine: {
    primary: '#b8465a',
    trim: '#dfb458',
    innerCollar: '#fdf4e6',
    sash: '#d19e3c',
    cloudCollar: true,
    autoHat: 'concubine_buyao',
  },
  sect_righteous: {
    primary: '#eaece8',
    trim: '#2f5a7a',
    innerCollar: '#ffffff',
    sash: '#38688c',
    badgeColor: '#366587',
    badgeKind: 'taiji',
  },
  sect_unorthodox: {
    primary: '#262024',
    trim: '#9e2428',
    innerCollar: '#4a1b20',
    sash: '#8c1d22',
    badgeColor: '#d44448',
    badgeKind: 'lotus',
  },
  sect_wandering: {
    primary: '#5e705c',
    trim: '#3c473a',
    innerCollar: '#dfd7c5',
    sash: '#9e7a47',
    badgeColor: '#d4ad61',
    badgeKind: 'gourd',
  },
  bandit: {
    primary: '#423934',
    trim: '#241e1b',
    innerCollar: '#8a7a6a',
    sash: '#7a2b22',
    furMantle: true,
  },
  assassin: {
    primary: '#1f2229',
    trim: '#3d2226',
    innerCollar: '#2d313b',
    sash: '#6e2124',
    scarfWrap: true,
  },
  merchant: {
    primary: '#593b52',
    trim: '#c99b44',
    innerCollar: '#f5ebda',
    sash: '#b8862e',
    badgeColor: '#e0bc66',
    badgeKind: 'coin',
  },
  beggar: {
    primary: '#87765a',
    trim: '#5c4e3a',
    innerCollar: '#b8a68a',
    sash: '#544636',
    patched: true,
  },
  prisoner: {
    primary: '#8f8779',
    trim: '#595247',
    innerCollar: '#c4baa8',
    sash: '#423d35',
    patched: true,
  },
};

function resolveWardrobeColors(
  dna: AppearanceDNA,
  wardrobe: WardrobePreset | undefined,
  robeMode: 'auto' | 'custom',
  disguisedAsMale: boolean,
): WardrobeColors {
  if (robeMode === 'custom') {
    const primary = safeColor(dna.robeColor, '#3f5963');
    const trim = safeColor(dna.robeTrimColor, '#c4a259');
    return {
      primary,
      trim,
      innerCollar: '#f4eee0',
      sash: darken(trim, 0.25),
    };
  }

  let effectivePreset: WardrobePreset = wardrobe ?? 'scholar';
  if (
    disguisedAsMale &&
    (effectivePreset === 'palace_maid' || effectivePreset === 'concubine' || effectivePreset === 'empress')
  ) {
    effectivePreset = 'scholar';
  }
  return WARDROBE_MAP[effectivePreset] ?? WARDROBE_MAP.scholar;
}

/* -------------------------------------------------------------------------- */
/*                             Geometry Builders                              */
/* -------------------------------------------------------------------------- */

function getFaceContour(shape: FaceShape): {
  path: string;
  jawY: number;
  width: number;
  cheekY: number;
  earX: number;
} {
  switch (shape) {
    case 'square':
      return {
        path: 'M62 84 C61 62 76 50 100 50 C124 50 139 62 138 84 L137 112 C136 128 124 137 100 138 C76 137 64 128 63 112 Z',
        jawY: 138,
        width: 38,
        cheekY: 108,
        earX: 60,
      };
    case 'sharp':
      return {
        path: 'M65 82 C64 60 78 49 100 49 C122 49 136 60 135 82 C134 106 122 128 100 142 C78 128 66 106 65 82 Z',
        jawY: 142,
        width: 35,
        cheekY: 104,
        earX: 63,
      };
    case 'round':
      return {
        path: 'M61 88 C60 63 77 50 100 50 C123 50 140 63 139 88 C140 116 126 137 100 138 C74 137 60 116 61 88 Z',
        jawY: 138,
        width: 39,
        cheekY: 108,
        earX: 59,
      };
    case 'noble':
      return {
        path: 'M64 82 C63 59 78 48 100 48 C122 48 137 59 136 82 C135 109 123 132 100 140 C77 132 65 109 64 82 Z',
        jawY: 140,
        width: 36,
        cheekY: 105,
        earX: 62,
      };
    case 'oval':
    default:
      return {
        path: 'M63 85 C63 61 78 49 100 49 C122 49 137 61 137 85 C136 112 123 136 100 139 C77 136 64 112 63 85 Z',
        jawY: 139,
        width: 37,
        cheekY: 106,
        earX: 61,
      };
  }
}

function renderQiAura(qiRealm: QiRealm, idPrefix: string, reducedMotion: boolean, isInk: boolean): string {
  if (qiRealm <= 0) return '';
  const animClass = reducedMotion
    ? ''
    : ' class="anim-qi-aura" style="transform-origin:100px 105px"';
  if (qiRealm === 1) {
    return `<g${animClass} opacity="0.55">
      <circle cx="100" cy="106" r="76" fill="none" stroke="${isInk ? '#8ecae6' : '#5e9692'}" stroke-width="1.2" stroke-dasharray="6 8" />
    </g>`;
  }
  if (qiRealm === 2) {
    return `<g${animClass} opacity="0.72">
      <circle cx="100" cy="106" r="79" fill="url(#${idPrefix}-qi)" />
      <circle cx="100" cy="106" r="74" fill="none" stroke="${isInk ? '#7dd3be' : '#3a8c76'}" stroke-width="1.6" stroke-dasharray="18 8 5 8" />
    </g>`;
  }
  if (qiRealm === 3) {
    return `<g${animClass}>
      <circle cx="100" cy="105" r="84" fill="url(#${idPrefix}-qi)" />
      <circle cx="100" cy="105" r="78" fill="none" stroke="#4ca88e" stroke-width="2" stroke-dasharray="28 10 6 10" opacity="0.82" />
      <circle cx="100" cy="105" r="85" fill="none" stroke="#d9b259" stroke-width="1.2" opacity="0.6" />
      <circle cx="30" cy="70" r="2.2" fill="#d9b259" opacity="0.85" />
      <circle cx="170" cy="68" r="2.4" fill="#63c2a5" opacity="0.8" />
      <circle cx="24" cy="126" r="1.8" fill="#63c2a5" opacity="0.7" />
      <circle cx="175" cy="130" r="2" fill="#d9b259" opacity="0.75" />
    </g>`;
  }
  if (qiRealm === 4) {
    const petals = Array.from({ length: 8 }, (_, i) => {
      const angle = (i * 45 * Math.PI) / 180;
      const x = 100 + Math.cos(angle) * 81;
      const y = 104 + Math.sin(angle) * 81;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.4" ry="8" transform="rotate(${i * 45 + 90} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#e0b857" opacity="0.52" />`;
    }).join('');
    return `<g${animClass}>
      <circle cx="100" cy="104" r="89" fill="url(#${idPrefix}-qi)" />
      <circle cx="100" cy="104" r="77" fill="none" stroke="#d9a83b" stroke-width="2.2" opacity="0.86" />
      <circle cx="100" cy="104" r="85" fill="none" stroke="#53b397" stroke-width="1.5" stroke-dasharray="14 8" opacity="0.78" />
      ${petals}
    </g>`;
  }
  // Qi Realm 5 — ราชันยุทธภพ
  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 30 * Math.PI) / 180;
    const x1 = 100 + Math.cos(angle) * 74;
    const y1 = 103 + Math.sin(angle) * 74;
    const x2 = 100 + Math.cos(angle) * 90;
    const y2 = 103 + Math.sin(angle) * 90;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${i % 2 === 0 ? '#e3b542' : '#c94336'}" stroke-width="${i % 2 === 0 ? '2' : '1.2'}" stroke-linecap="round" opacity="0.76" />`;
  }).join('');
  return `<g${animClass}>
    <circle cx="100" cy="103" r="93" fill="url(#${idPrefix}-qi)" />
    <circle cx="100" cy="103" r="75" fill="none" stroke="#e5b842" stroke-width="2.6" opacity="0.92" />
    <circle cx="100" cy="103" r="86" fill="none" stroke="#c94032" stroke-width="1.6" stroke-dasharray="22 8 6 8" opacity="0.8" />
    ${rays}
  </g>`;
}

function renderBackHair(style: HairStyle, hairColor: string, outline: string): string {
  const dark = darken(hairColor, 0.25);
  switch (style) {
    case 'wild_long':
      return `<g>
        <path d="M55 76 C44 106 38 148 34 194 L68 188 L132 188 L166 194 C162 148 156 106 145 76 C135 44 65 44 55 76 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <path d="M48 122 C44 148 44 170 46 188" fill="none" stroke="${dark}" stroke-width="1.4" opacity="0.6" />
        <path d="M152 122 C156 148 156 170 154 188" fill="none" stroke="${dark}" stroke-width="1.4" opacity="0.6" />
      </g>`;
    case 'braided':
      return `<g>
        <path d="M59 80 C56 112 52 145 50 184 C58 190 66 186 68 176 C66 145 68 118 72 95 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M54 134 Q61 138 66 134 M53 148 Q60 152 66 148 M52 162 Q59 166 65 162" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.7" />
        <path d="M58 76 C62 46 138 46 142 76 L142 128 C134 140 128 140 126 128 L74 128 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
      </g>`;
    case 'ponytail':
      return `<g>
        <path d="M100 50 C128 50 144 68 142 98 C154 126 156 164 146 192 C136 184 129 162 128 134 L72 134 L58 100 C56 68 72 50 100 50 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
      </g>`;
    case 'cloud_bun':
    case 'court_updo':
      return `<g>
        <ellipse cx="100" cy="40" rx="28" ry="18" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M56 80 C56 46 144 46 144 80 C148 116 145 144 136 164 L64 164 C55 144 52 116 56 80 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M62 136 C60 152 57 166 56 178" fill="none" stroke="${hairColor}" stroke-width="5" stroke-linecap="round" />
        <path d="M138 136 C140 152 143 166 144 178" fill="none" stroke="${hairColor}" stroke-width="5" stroke-linecap="round" />
      </g>`;
    case 'twin_buns':
      return `<g>
        <circle cx="56" cy="58" r="16" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <circle cx="144" cy="58" r="16" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M58 80 C58 50 142 50 142 80 L140 132 L60 132 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
      </g>`;
    case 'scholar_bun':
    case 'topknot':
      return `<g>
        <path d="M58 84 C58 48 142 48 142 84 C143 108 138 126 130 136 L70 136 C62 126 57 108 58 84 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <ellipse cx="100" cy="40" rx="${style === 'topknot' ? 14 : 18}" ry="13" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
      </g>`;
    case 'shaved_monk':
    default:
      return '';
  }
}

function renderRankEmblem(kind: NonNullable<WardrobeColors['badgeKind']>, color: string): string {
  const dark = darken(color, 0.35);
  switch (kind) {
    case 'dragon':
      return `<g transform="translate(100 189)">
        <circle r="15" fill="none" stroke="${color}" stroke-width="1.6" />
        <path d="M-8 3 C-9 -6 2 -11 8 -5 C11 -2 8 6 1 7 C-5 8 -3 0 2 -1" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" />
        <circle cx="5" cy="-4" r="1.4" fill="${color}" />
        <path d="M-11 7 Q0 12 11 7" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.8" />
      </g>`;
    case 'phoenix':
      return `<g transform="translate(100 189)">
        <path d="M0 -11 C4 -5 13 -6 14 2 C9 2 6 5 4 10 C1 6 -1 6 -4 10 C-6 5 -9 2 -14 2 C-13 -6 -4 -5 0 -11 Z" fill="none" stroke="${color}" stroke-width="1.7" />
        <circle cx="0" cy="-2" r="2.2" fill="${color}" />
      </g>`;
    case 'crane':
    case 'pheasant':
    case 'qilin':
      return `<g transform="translate(100 190)">
        <rect x="-15" y="-13" width="30" height="24" rx="2" fill="${darken(color, 0.72)}" stroke="${color}" stroke-width="1.5" />
        <path d="M-9 5 Q-3 -6 4 -2 Q8 -7 10 -1 Q5 5 -1 6 Z" fill="${color}" opacity="0.92" />
        <path d="M-10 8 Q0 4 10 8" fill="none" stroke="${color}" stroke-width="1" opacity="0.7" />
        ${kind === 'qilin' ? `<circle cx="0" cy="-8" r="2.2" fill="${color}" />` : ''}
      </g>`;
    case 'lion':
      return `<g transform="translate(100 190)">
        <circle r="12" fill="${darken(color, 0.55)}" stroke="${color}" stroke-width="2" />
        <circle r="7" fill="none" stroke="${color}" stroke-width="1.3" stroke-dasharray="2 2" />
        <circle cx="-3" cy="-2" r="1.4" fill="${color}" />
        <circle cx="3" cy="-2" r="1.4" fill="${color}" />
        <path d="M-4 4 Q0 7 4 4" fill="none" stroke="${color}" stroke-width="1.4" />
      </g>`;
    case 'taiji':
      return `<g transform="translate(100 191)">
        <circle r="11" fill="#f7f5ee" stroke="${color}" stroke-width="1.6" />
        <path d="M0 -11 A11 11 0 0 1 0 11 A5.5 5.5 0 0 1 0 0 A5.5 5.5 0 0 0 0 -11 Z" fill="${color}" />
        <circle cx="0" cy="-5.5" r="1.8" fill="${color}" />
        <circle cx="0" cy="5.5" r="1.8" fill="#f7f5ee" />
      </g>`;
    case 'lotus':
      return `<g transform="translate(100 191)">
        <path d="M0 -10 C4 -4 4 4 0 8 C-4 4 -4 -4 0 -10 Z" fill="${color}" opacity="0.9" />
        <path d="M0 7 C-8 6 -12 -1 -9 -6 C-5 -2 -3 3 0 7 Z" fill="${color}" opacity="0.72" />
        <path d="M0 7 C8 6 12 -1 9 -6 C5 -2 3 3 0 7 Z" fill="${color}" opacity="0.72" />
      </g>`;
    case 'gourd':
      return `<g transform="translate(100 190)">
        <circle cx="0" cy="-5" r="4.5" fill="${color}" stroke="${dark}" stroke-width="1" />
        <circle cx="0" cy="4.5" r="6.8" fill="${color}" stroke="${dark}" stroke-width="1" />
        <line x1="-5" y1="-1" x2="5" y2="-1" stroke="${dark}" stroke-width="1.6" />
      </g>`;
    case 'coin':
      return `<g transform="translate(100 191)">
        <circle r="9.5" fill="none" stroke="${color}" stroke-width="2" />
        <rect x="-3.4" y="-3.4" width="6.8" height="6.8" fill="none" stroke="${color}" stroke-width="1.6" />
      </g>`;
  }
}

function renderRobes(colors: WardrobeColors, idPrefix: string, outline: string): string {
  const shade = darken(colors.primary, 0.24);
  const light = lighten(colors.primary, 0.14);
  const trimShade = darken(colors.trim, 0.25);

  const furLayer = colors.furMantle
    ? `<path d="M36 164 Q58 148 80 156 Q100 166 120 156 Q142 148 164 164 L168 179 Q142 169 124 178 Q100 170 76 178 Q58 169 32 179 Z" fill="#6b5c4d" stroke="${outline}" stroke-width="1.4" />
       <path d="M44 168 L48 176 M62 162 L65 172 M138 162 L135 172 M156 168 L152 176" stroke="#b8a58e" stroke-width="1.3" stroke-linecap="round" opacity="0.7" />`
    : '';

  const cloudCollarLayer = colors.cloudCollar
    ? `<path d="M52 160 Q70 150 86 166 Q100 182 114 166 Q130 150 148 160 Q142 176 126 178 Q112 192 100 194 Q88 192 74 178 Q58 176 52 160 Z" fill="${colors.trim}" opacity="0.9" stroke="${trimShade}" stroke-width="1.3" />
       <circle cx="72" cy="168" r="2.2" fill="#fcf0d0" />
       <circle cx="128" cy="168" r="2.2" fill="#fcf0d0" />
       <circle cx="100" cy="186" r="2.4" fill="#fcf0d0" />`
    : '';

  const armorLayer = colors.armorPlates
    ? `<g>
        <path d="M30 170 Q50 150 74 156 L70 184 Q45 182 24 196 Z" fill="#4f4842" stroke="${colors.trim}" stroke-width="1.8" />
        <path d="M170 170 Q150 150 126 156 L130 184 Q155 182 176 196 Z" fill="#4f4842" stroke="${colors.trim}" stroke-width="1.8" />
        <path d="M35 177 Q52 164 71 168 M30 186 Q50 174 69 178" fill="none" stroke="${colors.trim}" stroke-width="1.4" opacity="0.85" />
        <path d="M165 177 Q148 164 129 168 M170 186 Q150 174 131 178" fill="none" stroke="${colors.trim}" stroke-width="1.4" opacity="0.85" />
        <circle cx="72" cy="160" r="4.2" fill="${colors.trim}" />
        <circle cx="128" cy="160" r="4.2" fill="${colors.trim}" />
      </g>`
    : '';

  const patchLayer = colors.patched
    ? `<g opacity="0.72">
        <rect x="48" y="182" width="22" height="16" rx="2" transform="rotate(-8 59 190)" fill="${darken(colors.primary, 0.16)}" stroke="${darken(colors.primary, 0.42)}" stroke-width="1" stroke-dasharray="3 2" />
        <rect x="134" y="190" width="18" height="14" rx="2" transform="rotate(6 143 197)" fill="${lighten(colors.primary, 0.08)}" stroke="${darken(colors.primary, 0.42)}" stroke-width="1" stroke-dasharray="3 2" />
      </g>`
    : '';

  const scarfLayer = colors.scarfWrap
    ? `<path d="M62 138 Q100 156 138 138 L146 164 Q100 178 54 164 Z" fill="#2c242b" stroke="${colors.trim}" stroke-width="1.5" />
       <path d="M68 148 Q100 162 132 148" fill="none" stroke="${darken(colors.primary, 0.35)}" stroke-width="1.3" opacity="0.8" />`
    : '';

  const emblemLayer =
    colors.badgeKind && colors.badgeColor ? renderRankEmblem(colors.badgeKind, colors.badgeColor) : '';

  return `<g>
    <defs>
      <linearGradient id="${idPrefix}-robe" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${light}" />
        <stop offset="55%" stop-color="${colors.primary}" />
        <stop offset="100%" stop-color="${shade}" />
      </linearGradient>
    </defs>
    <!-- Main Hanfu robe shoulders & wide sleeves -->
    <path d="M12 220 C16 188 34 164 68 152 L84 146 L116 146 L132 152 C166 164 184 188 188 220 Z" fill="url(#${idPrefix}-robe)" stroke="${outline}" stroke-width="1.8" />
    <!-- Subtle fabric drape folds -->
    <path d="M44 176 C40 192 38 206 38 220 M156 176 C160 192 162 206 162 220" fill="none" stroke="${shade}" stroke-width="1.6" opacity="0.58" />
    <path d="M62 184 Q78 200 72 220 M138 184 Q122 200 128 220" fill="none" stroke="${shade}" stroke-width="1.3" opacity="0.45" />
    ${cloudCollarLayer}
    <!-- Inner white/cream zhongyi collar (右任) -->
    <path d="M82 144 L100 178 L118 144 L125 148 L100 192 L75 148 Z" fill="${colors.innerCollar}" stroke="${outline}" stroke-width="1.2" />
    <!-- Outer crossed collar right panel over left (右任 yòurèn) -->
    <path d="M74 147 L118 220 L103 220 L66 153 Z" fill="${colors.trim}" stroke="${trimShade}" stroke-width="1.2" />
    <path d="M126 147 L96 196 L88 185 L118 145 Z" fill="${colors.trim}" stroke="${trimShade}" stroke-width="1.2" />
    <!-- Re-draw top trim fold neatly so right-over-left reads authentically -->
    <path d="M74 147 L101 188 L118 220" fill="none" stroke="${lighten(colors.trim, 0.28)}" stroke-width="1.2" opacity="0.7" />
    <!-- Sash / waist band hint -->
    <path d="M46 211 Q100 202 154 211 L156 220 L44 220 Z" fill="${colors.sash}" stroke="${outline}" stroke-width="1.2" opacity="0.92" />
    <rect x="92" y="206" width="16" height="9" rx="2" fill="${lighten(colors.trim, 0.16)}" stroke="${trimShade}" stroke-width="1" />
    ${emblemLayer}
    ${patchLayer}
    ${armorLayer}
    ${furLayer}
    ${scarfLayer}
  </g>`;
}

function renderWrinkles(level: 0 | 1 | 2 | 3, skinTone: string): string {
  if (level === 0) return '';
  const line = darken(skinTone, 0.36);
  const parts: string[] = [];
  if (level >= 1) {
    parts.push(`<path d="M81 112 Q78 119 80 124" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.38" stroke-linecap="round" />`);
    parts.push(`<path d="M119 112 Q122 119 120 124" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.38" stroke-linecap="round" />`);
  }
  if (level >= 2) {
    parts.push(`<path d="M84 74 Q100 71 116 74" fill="none" stroke="${line}" stroke-width="1" opacity="0.45" stroke-linecap="round" />`);
    parts.push(`<path d="M74 96 L69 94 M74 99 L69 101" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.45" stroke-linecap="round" />`);
    parts.push(`<path d="M126 96 L131 94 M126 99 L131 101" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.45" stroke-linecap="round" />`);
  }
  if (level >= 3) {
    parts.push(`<path d="M81 69 Q100 66 119 69" fill="none" stroke="${line}" stroke-width="1.15" opacity="0.52" stroke-linecap="round" />`);
    parts.push(`<path d="M86 78 Q100 76 114 78" fill="none" stroke="${line}" stroke-width="0.95" opacity="0.45" stroke-linecap="round" />`);
    parts.push(`<path d="M79 103 Q86 105 92 103" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.42" stroke-linecap="round" />`);
    parts.push(`<path d="M108 103 Q114 105 121 103" fill="none" stroke="${line}" stroke-width="0.9" opacity="0.42" stroke-linecap="round" />`);
    parts.push(`<path d="M79 113 Q74 122 79 130" fill="none" stroke="${line}" stroke-width="1.15" opacity="0.52" stroke-linecap="round" />`);
    parts.push(`<path d="M121 113 Q126 122 121 130" fill="none" stroke="${line}" stroke-width="1.15" opacity="0.52" stroke-linecap="round" />`);
  }
  return `<g>${parts.join('')}</g>`;
}

function renderEyePair(
  style: EyeStyle,
  expression: ExpressionMode,
  outline: string,
  eyeWhite: string,
): string {
  const irisColor = '#2b2019';
  const yBase = 95;
  const openMod =
    expression === 'happy'
      ? 0.25
      : expression === 'injured'
        ? 0.45
        : expression === 'shocked'
          ? 1.38
          : expression === 'angry'
            ? 0.78
            : expression === 'sad'
              ? 0.85
              : 1;

  if (expression === 'happy') {
    // Graceful smiling crescent eyes
    return `<g stroke="${outline}" fill="none" stroke-linecap="round">
      <path d="M76 ${yBase + 1} Q84 ${yBase - 5} 92 ${yBase + 1}" stroke-width="2.2" />
      <path d="M108 ${yBase + 1} Q116 ${yBase - 5} 124 ${yBase + 1}" stroke-width="2.2" />
    </g>`;
  }

  let rx = 7.4;
  let ry = 4.2 * openMod;
  let tilt = 0; // outer corner lift
  let pupilR = expression === 'shocked' ? 2.1 : 3.1;

  switch (style) {
    case 'phoenix':
      rx = 8.4;
      ry = 3.6 * openMod;
      tilt = -2.8;
      break;
    case 'sharp':
      rx = 8.0;
      ry = 3.2 * openMod;
      tilt = -2.1;
      break;
    case 'gentle':
      rx = 7.4;
      ry = 4.6 * openMod;
      tilt = 1.1;
      break;
    case 'narrow':
      rx = 8.2;
      ry = 2.6 * openMod;
      tilt = -0.8;
      break;
    case 'wide':
      rx = 7.8;
      ry = 5.4 * openMod;
      tilt = 0;
      pupilR = expression === 'shocked' ? 2.3 : 3.6;
      break;
    case 'calm':
    default:
      break;
  }

  if (expression === 'sad') tilt += 2.2;
  if (expression === 'angry') tilt -= 2.4;

  const drawSingle = (cx: number, side: -1 | 1) => {
    const xInner = cx - side * rx;
    const xOuter = cx + side * rx;
    const yOuter = yBase + tilt;
    const yInner = yBase - tilt * 0.35;
    const upperCtrlY = yBase - ry * 1.45;
    const lowerCtrlY = yBase + ry * 1.15;

    const whitePath = `M${xInner.toFixed(1)} ${yInner.toFixed(1)} Q${cx} ${upperCtrlY.toFixed(1)} ${xOuter.toFixed(1)} ${yOuter.toFixed(1)} Q${cx} ${lowerCtrlY.toFixed(1)} ${xInner.toFixed(1)} ${yInner.toFixed(1)} Z`;
    const wing =
      style === 'phoenix'
        ? `<path d="M${xOuter.toFixed(1)} ${yOuter.toFixed(1)} Q${(xOuter + side * 3.8).toFixed(1)} ${(yOuter - 2.2).toFixed(1)} ${(xOuter + side * 5.2).toFixed(1)} ${(yOuter - 3.6).toFixed(1)}" fill="none" stroke="${outline}" stroke-width="1.5" stroke-linecap="round" />`
        : '';

    return `<g>
      <path d="${whitePath}" fill="${eyeWhite}" stroke="none" />
      <circle cx="${cx}" cy="${(yBase + 0.1).toFixed(1)}" r="${pupilR}" fill="${irisColor}" />
      <circle cx="${(cx - 0.9).toFixed(1)}" cy="${(yBase - 1.1).toFixed(1)}" r="1.05" fill="#fffaf0" opacity="0.92" />
      <path d="M${xInner.toFixed(1)} ${yInner.toFixed(1)} Q${cx} ${upperCtrlY.toFixed(1)} ${xOuter.toFixed(1)} ${yOuter.toFixed(1)}" fill="none" stroke="${outline}" stroke-width="2.1" stroke-linecap="round" />
      <path d="M${(cx - side * rx * 0.72).toFixed(1)} ${(yBase + ry * 0.6).toFixed(1)} Q${cx} ${(lowerCtrlY + 0.4).toFixed(1)} ${(xOuter - side * 1.2).toFixed(1)} ${(yOuter + 0.8).toFixed(1)}" fill="none" stroke="${outline}" stroke-width="0.9" opacity="0.48" stroke-linecap="round" />
      ${wing}
    </g>`;
  };

  return `<g>${drawSingle(84, -1)}${drawSingle(116, 1)}</g>`;
}

function renderBrows(
  style: BrowStyle,
  expression: ExpressionMode,
  color: string,
): string {
  const browColor = darken(color, 0.1);
  let yOff = 0;
  let innerLift = 0;
  let outerLift = 0;

  if (expression === 'angry') {
    yOff = 2.6;
    innerLift = 3.2;
    outerLift = -2.2;
  } else if (expression === 'sad') {
    yOff = 1;
    innerLift = -3.4;
    outerLift = 2.4;
  } else if (expression === 'shocked') {
    yOff = -4.2;
  } else if (expression === 'happy') {
    yOff = -1.6;
  } else if (expression === 'injured') {
    yOff = 1.6;
    innerLift = -2.4;
  }

  const base = 85 + yOff;
  const strokeFor = (side: -1 | 1) => {
    const xIn = 100 + side * 8;
    const xOut = 100 + side * 26;
    const yIn = base + innerLift;
    const yOut = base + outerLift;

    switch (style) {
      case 'sword':
        return `<path d="M${xIn} ${yIn + 1} Q${100 + side * 18} ${yIn - 4.2} ${xOut} ${yOut - 3.6}" fill="none" stroke="${browColor}" stroke-width="3.2" stroke-linecap="round" />`;
      case 'willow':
        return `<path d="M${xIn} ${yIn + 0.5} Q${100 + side * 17} ${base - 4.6} ${xOut} ${yOut + 1.8}" fill="none" stroke="${browColor}" stroke-width="1.9" stroke-linecap="round" />`;
      case 'thick':
        return `<path d="M${xIn} ${yIn} Q${100 + side * 17} ${base - 2.6} ${xOut} ${yOut}" fill="none" stroke="${browColor}" stroke-width="4.2" stroke-linecap="round" />`;
      case 'arched':
        return `<path d="M${xIn} ${yIn + 1} Q${100 + side * 16} ${base - 6} ${xOut} ${yOut + 1}" fill="none" stroke="${browColor}" stroke-width="2.4" stroke-linecap="round" />`;
      case 'straight':
      default:
        return `<path d="M${xIn} ${yIn} L${xOut} ${yOut}" fill="none" stroke="${browColor}" stroke-width="2.8" stroke-linecap="round" />`;
    }
  };

  return `<g opacity="0.92">${strokeFor(-1)}${strokeFor(1)}</g>`;
}

function renderNose(style: NoseStyle, skinTone: string, outline: string): string {
  const shade = darken(skinTone, 0.25);
  switch (style) {
    case 'delicate':
      return `<g fill="none" stroke-linecap="round">
        <path d="M100 96 L99.2 109" stroke="${shade}" stroke-width="1" opacity="0.65" />
        <path d="M96 111 Q100 113.5 104 111" stroke="${outline}" stroke-width="1.2" opacity="0.72" />
      </g>`;
    case 'aquiline':
      return `<g fill="none" stroke-linecap="round">
        <path d="M100 92 Q103 103 101 111" stroke="${outline}" stroke-width="1.35" opacity="0.75" />
        <path d="M95.5 111.5 Q100 115 104.5 110.8" stroke="${outline}" stroke-width="1.35" opacity="0.78" />
      </g>`;
    case 'button':
      return `<g fill="none" stroke-linecap="round">
        <path d="M96 111 Q100 115.5 104 111" stroke="${outline}" stroke-width="1.3" opacity="0.78" />
        <circle cx="97.5" cy="111.6" r="0.9" fill="${shade}" />
        <circle cx="102.5" cy="111.6" r="0.9" fill="${shade}" />
      </g>`;
    case 'straight':
    default:
      return `<g fill="none" stroke-linecap="round">
        <path d="M100 92 L99 109.5" stroke="${shade}" stroke-width="1.15" opacity="0.68" />
        <path d="M95.5 110.5 Q100 114.2 104.5 110.5" stroke="${outline}" stroke-width="1.25" opacity="0.78" />
      </g>`;
  }
}

function renderMouth(
  style: MouthStyle,
  expression: ExpressionMode,
  isFeminine: boolean,
  outline: string,
): string {
  const lipColor = isFeminine ? '#bd5a54' : '#a8675c';
  const y = 123;

  if (expression === 'shocked') {
    return `<ellipse cx="100" cy="${y + 1}" rx="4.8" ry="5.6" fill="${darken(lipColor, 0.35)}" stroke="${outline}" stroke-width="1.2" />`;
  }
  if (expression === 'sad') {
    return `<g>
      <path d="M91 ${y + 3} Q100 ${y - 3.5} 109 ${y + 3}" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round" />
      <path d="M95 ${y + 2} Q100 ${y - 0.5} 105 ${y + 2}" fill="none" stroke="${lipColor}" stroke-width="2" opacity="0.55" stroke-linecap="round" />
    </g>`;
  }
  if (expression === 'angry') {
    return `<g>
      <path d="M90 ${y + 2.5} Q100 ${y - 1.5} 110 ${y + 2.5}" fill="none" stroke="${outline}" stroke-width="2.2" stroke-linecap="round" />
    </g>`;
  }
  if (expression === 'happy' || style === 'smile') {
    return `<g>
      <path d="M91 ${y - 1} Q100 ${y + 5.5} 109 ${y - 1}" fill="${lipColor}" opacity="0.4" />
      <path d="M90 ${y - 1} Q100 ${y + 6} 110 ${y - 1}" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round" />
    </g>`;
  }
  if (style === 'smirk') {
    return `<g>
      <path d="M92 ${y + 1} Q100 ${y + 2} 110 ${y - 3}" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round" />
    </g>`;
  }
  if (style === 'firm') {
    return `<g>
      <path d="M91 ${y} L109 ${y}" fill="none" stroke="${outline}" stroke-width="2.1" stroke-linecap="round" />
      <path d="M94 ${y + 2.5} Q100 ${y + 4} 106 ${y + 2.5}" fill="none" stroke="${lipColor}" stroke-width="1.1" opacity="0.55" />
    </g>`;
  }
  if (style === 'serene') {
    return `<g>
      <path d="M92 ${y} Q96 ${y - 2} 100 ${y - 0.5} Q104 ${y - 2} 108 ${y} Q100 ${y + 5} 92 ${y} Z" fill="${lipColor}" opacity="0.68" />
      <path d="M91.5 ${y} Q100 ${y + 2.4} 108.5 ${y}" fill="none" stroke="${outline}" stroke-width="1.4" stroke-linecap="round" />
    </g>`;
  }
  // neutral
  return `<g>
    <path d="M92 ${y} Q96 ${y - 1.5} 100 ${y} Q104 ${y - 1.5} 108 ${y} Q100 ${y + 3.5} 92 ${y} Z" fill="${lipColor}" opacity="0.55" />
    <path d="M91.5 ${y} Q100 ${y + 1.4} 108.5 ${y}" fill="none" stroke="${outline}" stroke-width="1.5" stroke-linecap="round" />
  </g>`;
}

function renderBeard(style: BeardStyle, color: string, outline: string, age: number): string {
  if (style === 'none' || age < 15) return '';
  switch (style) {
    case 'stubble':
      return `<g fill="${color}" opacity="0.34">
        <circle cx="88" cy="131" r="0.9" /><circle cx="93" cy="133" r="0.9" /><circle cx="100" cy="134" r="0.9" />
        <circle cx="107" cy="133" r="0.9" /><circle cx="112" cy="131" r="0.9" /><circle cx="96" cy="129" r="0.8" />
        <circle cx="104" cy="129" r="0.8" /><circle cx="91" cy="118" r="0.7" /><circle cx="109" cy="118" r="0.7" />
      </g>`;
    case 'goatee':
      return `<g>
        <path d="M92 117 Q100 114 108 117 Q104 119 100 117.5 Q96 119 92 117 Z" fill="${color}" />
        <path d="M95 129 Q100 144 105 129 Z" fill="${color}" stroke="${outline}" stroke-width="0.9" />
      </g>`;
    case 'scholar_beard':
      return `<g>
        <path d="M84 118 Q94 112 100 117 Q106 112 116 118 Q110 122 100 118.5 Q90 122 84 118 Z" fill="${color}" stroke="${outline}" stroke-width="0.8" />
        <path d="M93 130 C92 146 95 159 100 164 C105 159 108 146 107 130 Q100 133 93 130 Z" fill="${color}" stroke="${outline}" stroke-width="1" />
        <path d="M97 136 L98 156 M103 136 L102 156" stroke="${darken(color, 0.28)}" stroke-width="0.8" opacity="0.6" />
      </g>`;
    case 'general_beard':
      return `<g>
        <path d="M68 108 C65 126 74 142 100 149 C126 142 135 126 132 108 C128 118 122 126 114 128 Q100 131 86 128 C78 126 72 118 68 108 Z" fill="${color}" stroke="${outline}" stroke-width="1.2" />
        <path d="M82 117 Q94 111 100 116 Q106 111 118 117 Q110 123 100 119 Q90 123 82 117 Z" fill="${color}" stroke="${outline}" stroke-width="0.9" />
      </g>`;
    case 'sage_beard':
      return `<g>
        <path d="M80 118 Q92 111 100 116 Q108 111 120 118 C123 125 124 134 120 141 C116 131 112 123 100 119 C88 123 84 131 80 141 C76 134 77 125 80 118 Z" fill="${color}" stroke="${outline}" stroke-width="0.9" />
        <path d="M89 130 C86 155 88 178 100 192 C112 178 114 155 111 130 Q100 134 89 130 Z" fill="${color}" stroke="${outline}" stroke-width="1.1" />
        <path d="M94 138 C93 158 95 174 100 184 M106 138 C107 158 105 174 100 184" fill="none" stroke="${darken(color, 0.25)}" stroke-width="0.9" opacity="0.58" />
      </g>`;
  }
}

function renderFrontHair(style: HairStyle, hairColor: string, outline: string): string {
  const sheen = lighten(hairColor, 0.16);
  switch (style) {
    case 'shaved_monk':
      return `<g>
        <!-- Classic monk incense dots (戒疤) -->
        <circle cx="94" cy="61" r="1.2" fill="#8f6b56" opacity="0.7" />
        <circle cx="100" cy="60" r="1.2" fill="#8f6b56" opacity="0.7" />
        <circle cx="106" cy="61" r="1.2" fill="#8f6b56" opacity="0.7" />
        <circle cx="97" cy="65" r="1.1" fill="#8f6b56" opacity="0.55" />
        <circle cx="103" cy="65" r="1.1" fill="#8f6b56" opacity="0.55" />
      </g>`;
    case 'wild_long':
      return `<g>
        <path d="M58 84 C58 50 78 40 100 40 C122 40 142 50 142 84 C135 67 122 60 104 64 L96 72 L91 63 C78 60 66 67 58 84 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M62 76 C59 102 60 124 64 142" fill="none" stroke="${hairColor}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M138 76 C141 102 140 124 136 142" fill="none" stroke="${hairColor}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M74 52 Q100 45 124 52" fill="none" stroke="${sheen}" stroke-width="1.4" opacity="0.4" />
      </g>`;
    case 'cloud_bun':
    case 'court_updo':
      return `<g>
        <path d="M59 84 C59 50 77 41 100 41 C123 41 141 50 141 84 C134 64 118 57 100 62 C82 57 66 64 59 84 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M62 74 C60 96 63 114 68 124" fill="none" stroke="${hairColor}" stroke-width="4.2" stroke-linecap="round" />
        <path d="M138 74 C140 96 137 114 132 124" fill="none" stroke="${hairColor}" stroke-width="4.2" stroke-linecap="round" />
        <path d="M76 50 Q100 44 124 50" fill="none" stroke="${sheen}" stroke-width="1.6" opacity="0.4" />
      </g>`;
    case 'twin_buns':
      return `<g>
        <path d="M60 85 C60 52 78 44 100 44 C122 44 140 52 140 85 C132 69 122 65 110 68 Q100 72 90 68 C78 65 68 69 60 85 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <circle cx="56" cy="58" r="14" fill="none" stroke="${darken(hairColor, 0.25)}" stroke-width="1.2" opacity="0.6" />
        <circle cx="144" cy="58" r="14" fill="none" stroke="${darken(hairColor, 0.25)}" stroke-width="1.2" opacity="0.6" />
      </g>`;
    case 'braided':
    case 'ponytail':
      return `<g>
        <path d="M60 84 C60 50 78 42 100 42 C122 42 140 50 140 84 C133 65 118 59 100 61 C82 59 67 65 60 84 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M78 51 Q100 46 122 51" fill="none" stroke="${sheen}" stroke-width="1.4" opacity="0.38" />
      </g>`;
    case 'scholar_bun':
    case 'topknot':
    default:
      return `<g>
        <path d="M60 84 C60 51 78 43 100 43 C122 43 140 51 140 84 C133 65 120 60 100 60 C80 60 67 65 60 84 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M78 51 Q100 47 122 51" fill="none" stroke="${sheen}" stroke-width="1.4" opacity="0.38" />
      </g>`;
  }
}

function renderFaceMarks(style: MarkStyle, expression: ExpressionMode): string {
  const parts: string[] = [];
  if (style === 'beauty_mole') {
    parts.push(`<circle cx="77" cy="105" r="1.45" fill="#2e211b" />`);
  } else if (style === 'forehead_vermilion') {
    // Classic Chinese 花鈿 (huādiàn) lotus vermilion mark
    parts.push(`<path d="M100 71 C102.6 74.2 102.6 78 100 81 C97.4 78 97.4 74.2 100 71 Z" fill="#c22922" />`);
    parts.push(`<circle cx="95.5" cy="77.5" r="1.15" fill="#c22922" opacity="0.85" />`);
    parts.push(`<circle cx="104.5" cy="77.5" r="1.15" fill="#c22922" opacity="0.85" />`);
  } else if (style === 'cheek_scar') {
    parts.push(`<path d="M111 104 L125 119" stroke="#a64b42" stroke-width="1.9" stroke-linecap="round" opacity="0.82" />`);
    parts.push(`<path d="M114 109 L117 106 M119 115 L122 112" stroke="#8c3b34" stroke-width="1" stroke-linecap="round" opacity="0.7" />`);
  } else if (style === 'brow_scar') {
    parts.push(`<path d="M82 78 L86 96" stroke="#9e433c" stroke-width="1.8" stroke-linecap="round" opacity="0.86" />`);
    parts.push(`<path d="M81 86 L86 85" stroke="#f0d9c8" stroke-width="1" opacity="0.75" />`);
  } else if (style === 'burn_mark') {
    parts.push(`<path d="M122 86 C131 90 135 104 128 118 C122 121 116 116 116 108 C115 99 117 90 122 86 Z" fill="#9c4c3a" opacity="0.34" />`);
    parts.push(`<path d="M124 94 C129 98 128 109 124 114" fill="none" stroke="#7d382a" stroke-width="1.2" opacity="0.45" />`);
  }

  if (expression === 'injured') {
    parts.push(`<path d="M68 74 L92 68 L94 74 L70 80 Z" fill="#efe6d6" stroke="#8c7a66" stroke-width="0.9" opacity="0.92" />`);
    parts.push(`<path d="M76 72 L79 77 M85 70 L88 75" stroke="#b3342c" stroke-width="1" opacity="0.75" />`);
  }

  return parts.join('');
}

function renderEyePatch(style: MarkStyle): string {
  if (style !== 'eye_patch') return '';
  return `<g>
    <path d="M64 81 L132 104" stroke="#241e1b" stroke-width="2.1" />
    <path d="M74 93 C74 87 93 87 93 93 C93 102 88 106 83 106 C78 106 74 102 74 93 Z" fill="#1c1917" stroke="#52463c" stroke-width="1.2" />
  </g>`;
}

function renderAutoHeadgear(autoHat: WardrobeColors['autoHat'], outline: string): string {
  if (!autoHat) return '';
  switch (autoHat) {
    case 'emperor_crown':
      return `<g>
        <!-- Imperial 冕冠 flat mortarboard crown with jade bead tassels -->
        <rect x="64" y="34" width="72" height="15" rx="4" fill="#261f1b" stroke="#e0b543" stroke-width="1.8" />
        <polygon points="40,34 160,34 150,24 50,24" fill="#1c1714" stroke="#e5b842" stroke-width="1.8" />
        <rect x="52" y="25" width="96" height="4" fill="#d9a62a" opacity="0.6" />
        ${[52, 64, 76, 88, 100, 112, 124, 136, 148]
          .map(
            (x) => `<line x1="${x}" y1="34" x2="${x}" y2="54" stroke="#e8c35a" stroke-width="1" />
            <circle cx="${x}" cy="41" r="1.5" fill="#d9f0e4" />
            <circle cx="${x}" cy="48" r="1.5" fill="#e8c35a" />
            <circle cx="${x}" cy="55" r="1.7" fill="#c93b2e" />`,
          )
          .join('')}
      </g>`;
    case 'empress_coronet':
      return `<g>
        <!-- Ornate 鳳冠 phoenix coronet -->
        <path d="M58 58 Q100 18 142 58 L138 64 Q100 32 62 64 Z" fill="#d9ab3a" stroke="#7d5916" stroke-width="1.5" />
        <path d="M68 46 Q100 16 132 46" fill="none" stroke="#2c7b8c" stroke-width="4" stroke-linecap="round" />
        <circle cx="100" cy="30" r="5" fill="#c92e24" stroke="#f5d576" stroke-width="1.5" />
        <circle cx="80" cy="40" r="3.4" fill="#2c7b8c" stroke="#f5d576" stroke-width="1.2" />
        <circle cx="120" cy="40" r="3.4" fill="#2c7b8c" stroke="#f5d576" stroke-width="1.2" />
        <path d="M60 62 L57 86 M140 62 L143 86" stroke="#e6be53" stroke-width="1.4" />
        <circle cx="57" cy="88" r="2.6" fill="#fcf5e3" stroke="#b89232" stroke-width="0.8" />
        <circle cx="143" cy="88" r="2.6" fill="#fcf5e3" stroke="#b89232" stroke-width="0.8" />
      </g>`;
    case 'official_low':
    case 'official_mid':
    case 'official_high':
      return `<g>
        <!-- Classic Winged Official Gauze Hat (烏紗帽) -->
        <path d="M12 46 Q40 40 64 46 L64 53 Q38 56 12 52 Z" fill="#1e1c1a" stroke="#47403a" stroke-width="1.1" />
        <path d="M188 46 Q160 40 136 46 L136 53 Q162 56 188 52 Z" fill="#1e1c1a" stroke="#47403a" stroke-width="1.1" />
        <path d="M62 56 L62 34 Q100 18 138 34 L138 56 Z" fill="#211f1d" stroke="${outline}" stroke-width="1.4" />
        <path d="M64 40 Q100 32 136 40" fill="none" stroke="${autoHat === 'official_high' ? '#d9b14e' : '#574e45'}" stroke-width="2" />
        <circle cx="100" cy="49" r="${autoHat === 'official_high' ? '3.5' : '2.2'}" fill="${autoHat === 'official_high' ? '#e5be53' : autoHat === 'official_mid' ? '#b8a26a' : '#7a7268'}" />
      </g>`;
    case 'general_helm':
      return `<g>
        <!-- Crested War Helm with Vermilion Plume -->
        <path d="M100 22 C88 4 112 2 106 20" fill="#c72b22" stroke="#7d1712" stroke-width="1.1" />
        <path d="M100 22 C96 10 100 4 100 4" fill="none" stroke="#eb5a46" stroke-width="1.8" />
        <path d="M58 62 Q62 24 100 20 Q138 24 142 62 Z" fill="#4f4944" stroke="#d4aa46" stroke-width="1.8" />
        <path d="M58 58 Q100 48 142 58" fill="none" stroke="#d4aa46" stroke-width="3" />
        <polygon points="100,24 106,38 100,44 94,38" fill="#d4aa46" />
      </g>`;
    case 'concubine_buyao':
      return `<g>
        <line x1="68" y1="36" x2="138" y2="54" stroke="#d9ae40" stroke-width="2.6" stroke-linecap="round" />
        <circle cx="136" cy="53" r="4.2" fill="#c92e24" stroke="#f5d273" stroke-width="1.2" />
        <line x1="138" y1="56" x2="142" y2="74" stroke="#e8c35a" stroke-width="1" />
        <circle cx="142" cy="76" r="2.2" fill="#fcf5e6" />
      </g>`;
    case 'scholar_cap':
      return `<g>
        <path d="M62 56 L66 28 L100 22 L134 28 L138 56 Q100 46 62 56 Z" fill="#2c3e4f" stroke="${outline}" stroke-width="1.4" />
        <path d="M64 46 Q100 39 136 46" fill="none" stroke="#a6b5c2" stroke-width="1.3" opacity="0.65" />
        <circle cx="100" cy="48" r="3" fill="#7aa698" stroke="#e8e2d5" stroke-width="0.9" />
      </g>`;
  }
}

function renderAccessory(style: AccessoryStyle, outline: string): string {
  switch (style) {
    case 'jade_pin':
      return `<g>
        <line x1="72" y1="32" x2="132" y2="48" stroke="#4fa187" stroke-width="3" stroke-linecap="round" />
        <circle cx="72" cy="32" r="4.2" fill="#7ed1b6" stroke="#285949" stroke-width="1.1" />
      </g>`;
    case 'gold_pin':
      return `<g>
        <line x1="70" y1="34" x2="134" y2="47" stroke="#d9aa38" stroke-width="3" stroke-linecap="round" />
        <circle cx="70" cy="34" r="4.4" fill="#f7d979" stroke="#856214" stroke-width="1.1" />
      </g>`;
    case 'silk_ribbon':
      return `<g>
        <rect x="82" y="42" width="36" height="6" rx="2" fill="#b32c24" stroke="#6e1612" stroke-width="1" />
        <path d="M114 48 C128 60 132 76 128 96" fill="none" stroke="#b32c24" stroke-width="4.2" stroke-linecap="round" />
        <path d="M110 48 C122 64 123 78 118 92" fill="none" stroke="#cf3a32" stroke-width="3.2" stroke-linecap="round" />
      </g>`;
    case 'iron_band':
      return `<g>
        <path d="M60 66 Q100 54 140 66" fill="none" stroke="#3f434a" stroke-width="6.5" stroke-linecap="round" />
        <rect x="91" y="53" width="18" height="10" rx="2" fill="#787f8a" stroke="#25282e" stroke-width="1.1" />
      </g>`;
    case 'scholar_cap':
      return renderAutoHeadgear('scholar_cap', outline);
    case 'straw_hat':
      return `<g>
        <ellipse cx="100" cy="54" rx="74" ry="15" fill="#c9ab6b" stroke="#6e572b" stroke-width="1.6" />
        <path d="M58 51 Q100 18 142 51 Z" fill="#d9bc7a" stroke="#6e572b" stroke-width="1.5" />
        <path d="M36 53 Q100 62 164 53" fill="none" stroke="#9e7f43" stroke-width="1.1" stroke-dasharray="5 5" opacity="0.7" />
      </g>`;
    case 'bamboo_hat':
      return `<g>
        <path d="M16 58 Q100 8 184 58 Q100 44 16 58 Z" fill="#b8985c" stroke="#594624" stroke-width="1.7" />
        <path d="M36 53 L100 22 L164 53 M62 50 L100 22 L138 50" fill="none" stroke="#7d6336" stroke-width="1.1" opacity="0.65" />
        <path d="M84 50 Q100 44 116 50" fill="none" stroke="#3c2f1c" stroke-width="1.8" />
      </g>`;
    case 'none':
    default:
      return '';
  }
}

/* -------------------------------------------------------------------------- */
/*                           Pure SVG Body Builder                            */
/* -------------------------------------------------------------------------- */

function buildPortraitSvgInner(options: PortraitRenderOptions, idPrefix: string): string {
  const {
    dna,
    age = 24,
    gender = 'male',
    expression = 'calm',
    wardrobe,
    qiRealm = 0,
    disguisedAsMale = false,
    robeMode,
    theme = 'xuan',
    showFrame = true,
    showQiAura = true,
    transparentBg = false,
    reducedMotion = false,
  } = options;

  const isInk = theme === 'ink';
  const effectiveRobeMode = robeMode ?? dna.overrideRobe ?? 'auto';
  const aging = computePortraitAging(age, dna.hairColor);
  const outline = isInk ? '#181412' : '#261e18';
  const eyeWhite = '#faf6ee';
  const skinTone = safeColor(dna.skinTone, '#ebd2b4');
  const skinShadow = darken(skinTone, 0.14);
  const skinHighlight = lighten(skinTone, 0.16);
  const blushColor = expression === 'injured' ? '#8c9c8e' : '#d47c70';
  const blushOpacity = expression === 'happy' ? '0.26' : expression === 'sad' ? '0.1' : gender === 'female' && !disguisedAsMale ? '0.22' : '0.12';
  const isFeminineLip = gender === 'female' && !disguisedAsMale;

  const wardrobeColors = resolveWardrobeColors(dna, wardrobe, effectiveRobeMode, disguisedAsMale);

  // Disguised female auto-switches ornate feminine hair to neat scholar_bun
  let effectiveHairStyle: HairStyle = dna.hairStyle;
  if (
    disguisedAsMale &&
    gender === 'female' &&
    effectiveRobeMode === 'auto' &&
    (dna.hairStyle === 'cloud_bun' || dna.hairStyle === 'twin_buns' || dna.hairStyle === 'court_updo')
  ) {
    effectiveHairStyle = 'scholar_bun';
  }

  const face = getFaceContour(dna.faceShape);

  // Paper / Ink background tokens (concrete hex values so PNG export never breaks!)
  const bgTop = isInk ? '#262322' : '#f7efe0';
  const bgBottom = isInk ? '#121010' : '#e4d4b7';
  const haloColor = isInk ? 'rgba(218, 178, 96, 0.16)' : 'rgba(62, 50, 38, 0.12)';
  const mtnFar = isInk ? '#2f2b29' : '#d2c3aa';
  const mtnNear = isInk ? '#201d1b' : '#bcae94';
  const frameOuter = isInk ? '#b38d46' : '#8a6b39';
  const frameInner = isInk ? '#4a3d2b' : '#c9b38e';

  const qiInnerColor =
    qiRealm >= 5 ? 'rgba(230, 180, 62, 0.34)' : qiRealm >= 4 ? 'rgba(217, 172, 68, 0.28)' : 'rgba(76, 168, 142, 0.24)';

  const autoHat =
    effectiveRobeMode === 'auto' &&
    (dna.accessoryStyle === 'none' || wardrobe === 'emperor' || wardrobe === 'empress' || wardrobe === 'official_low' || wardrobe === 'official_mid' || wardrobe === 'official_high' || wardrobe === 'military_general')
      ? wardrobeColors.autoHat
      : undefined;

  const headgearMarkup = autoHat
    ? renderAutoHeadgear(autoHat, outline)
    : renderAccessory(dna.accessoryStyle, outline);

  const qiMarkup = showQiAura ? renderQiAura(qiRealm, idPrefix, reducedMotion, isInk) : '';
  const clipRect = showFrame ? `clip-path="url(#${idPrefix}-frame-clip)"` : '';

  // TRUE BABY STAGE (age 0–3): swaddled infant, chubby cheeks, bright eyes, wispy tuft hair!
  if (age <= 3) {
    const swaddleMain = isInk ? '#8c3b36' : gender === 'female' ? '#d98a96' : '#588276';
    const swaddleTrim = isInk ? '#c9a14a' : '#e6c57a';
    const tuftColor = safeColor(dna.hairColor, '#261f1b');
    const babyMouth =
      expression === 'sad' || expression === 'injured'
        ? `<path d="M93 116 Q100 110 107 116" fill="none" stroke="${outline}" stroke-width="2" stroke-linecap="round" />`
        : expression === 'shocked'
          ? `<ellipse cx="100" cy="115" rx="4.5" ry="5.5" fill="#9c4b47" stroke="${outline}" stroke-width="1.3" />`
          : expression === 'happy'
            ? `<path d="M91 111 Q100 122 109 111 Z" fill="#c96b68" stroke="${outline}" stroke-width="1.4" />`
            : `<path d="M94 113 Q100 117 106 113" fill="none" stroke="${outline}" stroke-width="1.8" stroke-linecap="round" />`;
    const babyEyes =
      expression === 'happy'
        ? `<path d="M77 95 Q84 87 91 95" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" />
           <path d="M109 95 Q116 87 123 95" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" />`
        : expression === 'sad' || expression === 'injured'
          ? `<path d="M77 96 Q84 91 91 96" fill="none" stroke="${outline}" stroke-width="2.4" stroke-linecap="round" />
             <path d="M109 96 Q116 91 123 96" fill="none" stroke="${outline}" stroke-width="2.4" stroke-linecap="round" />
             <ellipse cx="79" cy="103" rx="2.5" ry="4" fill="#89c4e1" opacity="0.85" />
             <ellipse cx="121" cy="103" rx="2.5" ry="4" fill="#89c4e1" opacity="0.85" />`
          : `<circle cx="84" cy="95" r="7" fill="#1d1815" />
             <circle cx="86.5" cy="92.5" r="2.3" fill="#fffaf0" />
             <circle cx="116" cy="95" r="7" fill="#1d1815" />
             <circle cx="118.5" cy="92.5" r="2.3" fill="#fffaf0" />`;

    return `<defs>
      <linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}" />
        <stop offset="100%" stop-color="${bgBottom}" />
      </linearGradient>
      <radialGradient id="${idPrefix}-halo" cx="50%" cy="46%" r="48%">
        <stop offset="0%" stop-color="${haloColor}" />
        <stop offset="100%" stop-color="rgba(0,0,0,0)" />
      </radialGradient>
      <radialGradient id="${idPrefix}-skin" cx="46%" cy="38%" r="65%">
        <stop offset="0%" stop-color="${skinHighlight}" />
        <stop offset="72%" stop-color="${skinTone}" />
        <stop offset="100%" stop-color="${skinShadow}" />
      </radialGradient>
      <clipPath id="${idPrefix}-frame-clip">
        <rect x="4" y="4" width="192" height="212" rx="14" ry="14" />
      </clipPath>
    </defs>
    <g ${clipRect}>
      ${transparentBg ? '' : `<rect x="0" y="0" width="200" height="220" fill="url(#${idPrefix}-bg)" />
      <circle cx="100" cy="106" r="82" fill="url(#${idPrefix}-halo)" />
      <path d="M0 166 Q50 144 100 162 Q150 142 200 168 L200 220 L0 220 Z" fill="${mtnFar}" opacity="0.4" />`}
      <!-- Swaddled Infant Body (ผ้าอ้อมจีนโบราณ) -->
      <path d="M40 220 Q42 152 68 136 Q100 124 132 136 Q158 152 160 220 Z" fill="${swaddleMain}" stroke="${outline}" stroke-width="2" />
      <path d="M56 146 Q100 184 148 152" fill="none" stroke="${swaddleTrim}" stroke-width="5" stroke-linecap="round" opacity="0.92" />
      <path d="M48 176 Q100 202 154 178" fill="none" stroke="${swaddleTrim}" stroke-width="3.5" opacity="0.72" />
      <!-- Auspicious longevity lock charm (長命鎖) -->
      <ellipse cx="100" cy="158" rx="14" ry="9" fill="#e6be58" stroke="#7d5918" stroke-width="1.5" />
      <text x="100" y="161" font-size="9" font-family="serif" font-weight="700" fill="#7d1e18" text-anchor="middle">福</text>
      <!-- Tiny ears -->
      <ellipse cx="56" cy="96" rx="8" ry="11" fill="${skinTone}" stroke="${outline}" stroke-width="1.6" />
      <ellipse cx="144" cy="96" rx="8" ry="11" fill="${skinTone}" stroke="${outline}" stroke-width="1.6" />
      <!-- Chubby round baby head -->
      <path d="M58 96 C58 58 76 48 100 48 C124 48 142 58 142 96 C142 126 125 138 100 138 C75 138 58 126 58 96 Z" fill="url(#${idPrefix}-skin)" stroke="${outline}" stroke-width="1.8" />
      <!-- Rosy baby cheeks -->
      <ellipse cx="73" cy="107" rx="10" ry="6.5" fill="#e5867d" opacity="0.34" />
      <ellipse cx="127" cy="107" rx="10" ry="6.5" fill="#e5867d" opacity="0.34" />
      <!-- Wispy baby hair tuft / lucky red knot -->
      <path d="M90 50 Q100 32 108 49 Q114 40 118 52" fill="${tuftColor}" stroke="${outline}" stroke-width="1.4" stroke-linejoin="round" />
      <circle cx="96" cy="48" r="4" fill="#c7352b" stroke="${outline}" stroke-width="1" />
      ${gender === 'female' ? '<circle cx="104" cy="49" r="3.5" fill="#e3a947" stroke="' + outline + '" stroke-width="0.9" />' : ''}
      <!-- Little vermilion dot for traditional baby blessing -->
      ${age <= 1 || dna.markStyle === 'forehead_vermilion' ? '<circle cx="100" cy="76" r="3.2" fill="#c73228" opacity="0.88" />' : ''}
      <!-- Cute brows -->
      <path d="M77 83 Q84 79 90 83" fill="none" stroke="${tuftColor}" stroke-width="2" stroke-linecap="round" />
      <path d="M110 83 Q116 79 123 83" fill="none" stroke="${tuftColor}" stroke-width="2" stroke-linecap="round" />
      <!-- Eyes -->
      ${babyEyes}
      <!-- Tiny button nose -->
      <path d="M98 103 Q100 107 102 103" fill="none" stroke="${darken(skinTone, 0.25)}" stroke-width="1.6" stroke-linecap="round" />
      <!-- Mouth -->
      ${babyMouth}
    </g>
    ${
      showFrame
        ? `<rect x="4" y="4" width="192" height="212" rx="14" ry="14" fill="none" stroke="${frameOuter}" stroke-width="2.2" />
           <rect x="9" y="9" width="182" height="202" rx="10" ry="10" fill="none" stroke="${frameInner}" stroke-width="1" opacity="0.72" />`
        : ''
    }`;
  }

  // Age-based head/body proportion transform (4–11 child, 12–17 youth, 60+ elder)
  const isChild = age >= 4 && age <= 11;
  const isYouth = age >= 12 && age <= 17;
  const isElder = age >= 60;
  const headTransform = isChild
    ? 'transform="translate(100 112) scale(1.06 0.96) translate(-100 -106)"'
    : isYouth
      ? 'transform="translate(100 106) scale(0.98 0.98) translate(-100 -104)"'
      : isElder
        ? 'transform="translate(0 5)"'
        : '';

  // Override beard off for kids & youth automatically
  const safeBeardStyle: BeardStyle = age < 18 ? 'none' : dna.beardStyle;
  // Auto cute kid hair & hats for age 4–11
  const safeHeadgearMarkup = isChild && effectiveRobeMode === 'auto' ? '' : headgearMarkup;
  if (isChild && effectiveRobeMode === 'auto') {
    effectiveHairStyle = gender === 'female' ? 'twin_buns' : 'topknot';
  }
  const safeBlushOpacity = isChild ? '0.28' : blushOpacity;

  return `<defs>
    <linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}" />
      <stop offset="100%" stop-color="${bgBottom}" />
    </linearGradient>
    <radialGradient id="${idPrefix}-halo" cx="50%" cy="42%" r="48%">
      <stop offset="0%" stop-color="${haloColor}" />
      <stop offset="100%" stop-color="rgba(0,0,0,0)" />
    </radialGradient>
    <radialGradient id="${idPrefix}-qi" cx="50%" cy="50%" r="50%">
      <stop offset="40%" stop-color="${qiInnerColor}" />
      <stop offset="100%" stop-color="rgba(0,0,0,0)" />
    </radialGradient>
    <radialGradient id="${idPrefix}-skin" cx="46%" cy="38%" r="65%">
      <stop offset="0%" stop-color="${skinHighlight}" />
      <stop offset="68%" stop-color="${skinTone}" />
      <stop offset="100%" stop-color="${skinShadow}" />
    </radialGradient>
    <clipPath id="${idPrefix}-frame-clip">
      <rect x="4" y="4" width="192" height="212" rx="14" ry="14" />
    </clipPath>
  </defs>

  <g ${clipRect}>
    <!-- Layer 1: Ink Wash Paper Backdrop & Distant Mountains -->
    ${transparentBg ? '' : `<rect x="0" y="0" width="200" height="220" fill="url(#${idPrefix}-bg)" />
    <circle cx="100" cy="96" r="88" fill="url(#${idPrefix}-halo)" />
    <path d="M0 156 Q44 126 88 148 Q138 118 200 150 L200 220 L0 220 Z" fill="${mtnFar}" opacity="0.5" />
    <path d="M0 176 Q52 150 108 168 Q154 148 200 172 L200 220 L0 220 Z" fill="${mtnNear}" opacity="0.38" />
    <!-- Soft ink brush halo stroke -->
    <circle cx="100" cy="101" r="68" fill="none" stroke="${isInk ? '#8a7a5c' : '#7a6852'}" stroke-width="1" opacity="0.22" stroke-dasharray="90 12 38 10" />`}

    <!-- Layer 2: Qi Aura Ring -->
    ${qiMarkup}

    <!-- Layer 3: Back Hair -->
    ${renderBackHair(effectiveHairStyle, aging.effectiveHairColor, outline)}

    <!-- Layer 4: Robes, Collar & Rank Embroidery -->
    <g ${isElder ? 'transform="translate(0 4)"' : isChild ? 'transform="translate(100 190) scale(0.9 0.92) translate(-100 -186)"' : ''}>
      ${renderRobes(wardrobeColors, idPrefix, outline)}
    </g>

    <g ${headTransform}>
      <!-- Layer 5: Neck & Ears -->
      <path d="M85 131 L84 156 Q100 165 116 156 L115 131 Z" fill="${skinShadow}" stroke="${outline}" stroke-width="1.2" />
      <path d="M86 132 Q100 143 114 132 L114 138 Q100 148 86 138 Z" fill="${darken(skinTone, 0.24)}" opacity="0.45" />
      <!-- Ears -->
      <ellipse cx="${face.earX}" cy="101" rx="6.5" ry="12" fill="${skinTone}" stroke="${outline}" stroke-width="1.3" />
      <path d="M${face.earX - 1.2} 96 Q${face.earX + 2.5} 101 ${face.earX - 1} 106" fill="none" stroke="${skinShadow}" stroke-width="1.1" />
      <ellipse cx="${200 - face.earX}" cy="101" rx="6.5" ry="12" fill="${skinTone}" stroke="${outline}" stroke-width="1.3" />
      <path d="M${201.2 - face.earX} 96 Q${197.5 - face.earX} 101 ${201 - face.earX} 106" fill="none" stroke="${skinShadow}" stroke-width="1.1" />

      <!-- Layer 6: Face Shape & Skin Wash -->
      <path d="${face.path}" fill="url(#${idPrefix}-skin)" stroke="${outline}" stroke-width="1.6" />
      <!-- Soft cheek blush -->
      <ellipse cx="77" cy="${face.cheekY}" rx="${isChild ? 10 : 8.5}" ry="${isChild ? 6 : 5}" fill="${blushColor}" opacity="${safeBlushOpacity}" />
      <ellipse cx="123" cy="${face.cheekY}" rx="${isChild ? 10 : 8.5}" ry="${isChild ? 6 : 5}" fill="${blushColor}" opacity="${safeBlushOpacity}" />

      <!-- Layer 7: Aging Wrinkles -->
      ${isChild || isYouth ? '' : renderWrinkles(aging.wrinkleLevel, skinTone)}

      <!-- Layer 8: Marks / Scars / Forehead Vermilion -->
      ${renderFaceMarks(dna.markStyle, expression)}

      <!-- Layer 9: Eyes (+ expression shifts) -->
      ${renderEyePair(dna.eyeStyle, expression, outline, eyeWhite)}

      <!-- Layer 10: Eyebrows (+ expression shifts) -->
      ${renderBrows(dna.browStyle, expression, aging.effectiveHairColor)}

      <!-- Layer 11: Nose -->
      ${renderNose(dna.noseStyle, skinTone, outline)}

      <!-- Layer 12: Mouth (+ expression shifts) -->
      ${renderMouth(dna.mouthStyle, expression, isFeminineLip, outline)}

      <!-- Layer 13: Beard -->
      ${renderBeard(safeBeardStyle, aging.effectiveBeardColor, outline, age)}

      <!-- Layer 14: Front Hair -->
      ${renderFrontHair(effectiveHairStyle, aging.effectiveHairColor, outline)}

      <!-- Layer 15: Eyepatch (above eye & front hairline) -->
      ${renderEyePatch(dna.markStyle)}

      <!-- Layer 16: Accessories & Official / Imperial Headgear -->
      ${safeHeadgearMarkup}
    </g>
  </g>

  ${
    showFrame
      ? `<rect x="4" y="4" width="192" height="212" rx="14" ry="14" fill="none" stroke="${frameOuter}" stroke-width="2.2" />
         <rect x="9" y="9" width="182" height="202" rx="10" ry="10" fill="none" stroke="${frameInner}" stroke-width="1" opacity="0.72" />`
      : ''
  }`;
}

/* -------------------------------------------------------------------------- */
/*                      Pure Export Helper for shareCard.ts                   */
/* -------------------------------------------------------------------------- */

export function renderPortraitSvgString(options: PortraitRenderOptions): string {
  const width = options.size ?? 200;
  const height = Math.round(width * 1.1);
  const idPrefix = options.idPrefix ?? 'tm-p-export';
  const body = buildPortraitSvgInner(options, idPrefix);
  const titleMarkup = options.title ? `<title>${escapeXml(options.title)}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="${width}" height="${height}" data-portrait="true">${titleMarkup}${body}</svg>`;
}

/* -------------------------------------------------------------------------- */
/*                          React Portrait Component                          */
/* -------------------------------------------------------------------------- */

export const ChinesePortrait = forwardRef<SVGSVGElement, ChinesePortraitProps>(
  function ChinesePortrait(
    {
      dna,
      age = 24,
      gender = 'male',
      expression = 'calm',
      wardrobe,
      qiRealm = 0,
      disguisedAsMale = false,
      robeMode,
      size = 140,
      theme = 'xuan',
      showFrame = true,
      showQiAura = true,
      transparentBg = false,
      reducedMotion = false,
      title,
      className = '',
      style,
    },
    ref,
  ) {
    const rawId = useId();
    const idPrefix = `tm-p-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const height = Math.round(size * 1.1);

    const innerHtml = useMemo(
      () =>
        buildPortraitSvgInner(
          {
            dna,
            age,
            gender,
            expression,
            wardrobe,
            qiRealm,
            disguisedAsMale,
            robeMode,
            theme,
            showFrame,
            showQiAura,
            transparentBg,
            reducedMotion,
          },
          idPrefix,
        ),
      [
        dna,
        age,
        gender,
        expression,
        wardrobe,
        qiRealm,
        disguisedAsMale,
        robeMode,
        theme,
        showFrame,
        showQiAura,
        transparentBg,
        reducedMotion,
        idPrefix,
      ],
    );

    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 200 220"
        width={size}
        height={height}
        data-portrait="true"
        role="img"
        aria-label={title ?? 'ภาพเหมือนตัวละคร'}
        className={`tm-portrait ${className}`.trim()}
        style={{
          display: 'block',
          flexShrink: 0,
          userSelect: 'none',
          ...style,
        }}
        dangerouslySetInnerHTML={{ __html: innerHtml }}
      />
    );
  },
);

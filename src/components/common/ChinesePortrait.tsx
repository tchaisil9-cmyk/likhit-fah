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
  ForeheadStyle,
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
    case 'heart':
      // Noticeably wide soft upper cheeks tapering to a delicate slender V-chin
      return {
        path: 'M57 84 C55 58 74 48 100 48 C126 48 145 58 143 84 C142 105 123 128 100 142 C77 128 58 105 57 84 Z',
        jawY: 142,
        width: 43,
        cheekY: 103,
        earX: 55,
      };
    case 'diamond':
      // Pronounced angled cheekbones + sculpted sleek jawline
      return {
        path: 'M66 76 C65 56 79 48 100 48 C121 48 135 56 134 76 L143 97 C142 110 130 124 115 135 L100 143 L85 135 C70 124 58 110 57 97 Z',
        jawY: 143,
        width: 43,
        cheekY: 100,
        earX: 57,
      };
    case 'gentle_jade':
      // Soft graceful elongated oval with calm rounded jaw
      return {
        path: 'M64 86 C63 59 78 47 100 47 C122 47 137 59 136 86 C135 117 122 138 100 141 C78 138 65 117 64 86 Z',
        jawY: 141,
        width: 36,
        cheekY: 107,
        earX: 62,
      };
    case 'square':
      // Distinct broad strong squared jawline (warrior/matron/hero)
      return {
        path: 'M60 84 C59 60 75 50 100 50 C125 50 141 60 140 84 L139 119 C138 133 124 138 100 138 C76 138 62 133 61 119 Z',
        jawY: 138,
        width: 40,
        cheekY: 107,
        earX: 58,
      };
    case 'sharp':
      // Narrow sleek aristocratic face with long crisp tapered chin
      return {
        path: 'M68 83 C67 60 80 48 100 48 C120 48 133 60 132 83 C131 111 118 134 100 146 C82 134 69 111 68 83 Z',
        jawY: 146,
        width: 32,
        cheekY: 104,
        earX: 65,
      };
    case 'round':
      // Distinctly plump wide cheerful cheeks + shorter soft chin
      return {
        path: 'M55 91 C54 63 73 51 100 51 C127 51 146 63 145 91 C146 118 128 135 100 135 C72 135 54 118 55 91 Z',
        jawY: 135,
        width: 45,
        cheekY: 109,
        earX: 53,
      };
    case 'noble':
      // Tall dignified imperial contour with structured chin
      return {
        path: 'M62 80 C61 55 76 45 100 45 C124 45 139 55 138 80 C137 110 124 133 108 142 L92 142 C76 133 63 110 62 80 Z',
        jawY: 142,
        width: 38,
        cheekY: 104,
        earX: 60,
      };
    case 'oval':
    default:
      // Classic balanced smooth egg-shaped oval
      return {
        path: 'M62 86 C62 61 77 49 100 49 C123 49 138 61 138 86 C137 113 123 136 100 139 C77 136 63 113 62 86 Z',
        jawY: 139,
        width: 38,
        cheekY: 106,
        earX: 60,
      };
  }
}

function renderBaguaRing(cx: number, cy: number, r: number, color: string, opacity = 0.82): string {
  // 8 carved trigram bars rotating evenly around a celestial meridian ring
  return Array.from({ length: 8 }, (_, i) => {
    const deg = i * 45;
    const solidTop = i % 2 === 0;
    const solidMid = i % 3 !== 0;
    return `<g transform="rotate(${deg} ${cx} ${cy})" opacity="${opacity}">
      <line x1="${cx - 6}" y1="${cy - r}" x2="${cx + 6}" y2="${cy - r}" stroke="${color}" stroke-width="${solidTop ? '1.8' : '1.4'}" stroke-linecap="round" ${solidTop ? '' : 'stroke-dasharray="4.2 3.6"'} />
      <line x1="${cx - 5}" y1="${cy - r + 4}" x2="${cx + 5}" y2="${cy - r + 4}" stroke="${color}" stroke-width="1.3" stroke-linecap="round" ${solidMid ? '' : 'stroke-dasharray="3.6 2.8"'} />
      <circle cx="${cx}" cy="${cy - r - 4.5}" r="1.4" fill="${color}" />
    </g>`;
  }).join('');
}

function renderQiAuraBack(
  qiRealm: QiRealm,
  idPrefix: string,
  reducedMotion: boolean,
  isInk: boolean,
  useFilter: boolean,
): string {
  if (qiRealm <= 0) return '';
  const glow = useFilter ? ` filter="url(#${idPrefix}-qi-glow)"` : '';
  const spinCW = reducedMotion ? '' : ' class="anim-qi-spin-cw" style="transform-origin:100px 104px"';
  const spinCWSlow = reducedMotion ? '' : ' class="anim-qi-spin-cw-slow" style="transform-origin:100px 104px"';
  const spinCCW = reducedMotion ? '' : ' class="anim-qi-spin-ccw" style="transform-origin:100px 104px"';
  const pulseCore = reducedMotion ? '' : ' class="anim-qi-core" style="transform-origin:100px 104px"';
  const flameA = reducedMotion ? '' : ' class="anim-qi-flame"';
  const flameB = reducedMotion ? '' : ' class="anim-qi-flame-delay"';

  if (qiRealm === 1) {
    // สัมผัสปราณ: Flowing celadon mist & gentle orbiting spirit motes
    const jade = isInk ? '#84e0cf' : '#2f8c7a';
    return `<g opacity="0.72">
      <circle cx="100" cy="105" r="78" fill="url(#${idPrefix}-qi)" />
      <g${spinCW}>
        <circle cx="100" cy="105" r="73" fill="none" stroke="${jade}" stroke-width="1.6" stroke-dasharray="34 18 14 18" stroke-linecap="round" opacity="0.72" />
        <circle cx="100" cy="32" r="2.6" fill="${jade}" />
        <circle cx="163" cy="141" r="2.2" fill="#e6cf85" />
        <circle cx="37" cy="141" r="2.2" fill="${jade}" />
      </g>
    </g>`;
  }

  if (qiRealm === 2) {
    // รวมปราณ: Swirling jade-cyan vortex rings + rising wisps
    const jade = isInk ? '#6ff0cb' : '#278f73';
    const cyan = isInk ? '#7ee4ff' : '#3d8fa8';
    return `<g${glow}>
      <circle${pulseCore} cx="100" cy="105" r="88" fill="url(#${idPrefix}-qi)" />
      <g${spinCW}>
        <circle cx="100" cy="104" r="76" fill="none" stroke="${jade}" stroke-width="2.1" stroke-dasharray="48 14 16 14" stroke-linecap="round" opacity="0.88" />
        <circle cx="100" cy="28" r="3" fill="#c7fff0" />
        <circle cx="176" cy="104" r="2.6" fill="${cyan}" />
        <circle cx="100" cy="180" r="2.4" fill="#c7fff0" />
        <circle cx="24" cy="104" r="2.6" fill="${jade}" />
      </g>
      <g${spinCCW}>
        <circle cx="100" cy="104" r="68" fill="none" stroke="${cyan}" stroke-width="1.35" stroke-dasharray="18 12" stroke-linecap="round" opacity="0.72" />
      </g>
      <path${flameA} d="M36 168 Q28 136 42 106 Q38 136 46 166 Z" fill="${jade}" opacity="0.42" />
      <path${flameB} d="M164 168 Q172 136 158 106 Q162 136 154 166 Z" fill="${cyan}" opacity="0.4" />
    </g>`;
  }

  if (qiRealm === 3) {
    // ทะลวงเส้นลมปราณ: Emerald-gold Bagua compass + rushing wind flames
    const emerald = isInk ? '#5ff5c3' : '#1f9976';
    const gold = isInk ? '#ffd86b' : '#cf9620';
    return `<g${glow}>
      <circle cx="100" cy="104" r="96" fill="url(#${idPrefix}-qi-eclipse)" opacity="0.58" />
      <circle${pulseCore} cx="100" cy="104" r="90" fill="url(#${idPrefix}-qi)" />
      <g${spinCWSlow}>
        <circle cx="100" cy="104" r="82" fill="none" stroke="${emerald}" stroke-width="2.1" opacity="0.88" />
        ${renderBaguaRing(100, 104, 79, gold, 0.92)}
      </g>
      <g${spinCCW}>
        <circle cx="100" cy="104" r="69" fill="none" stroke="${gold}" stroke-width="1.6" stroke-dasharray="28 10 8 10" stroke-linecap="round" opacity="0.85" />
        <circle cx="100" cy="35" r="3" fill="#fff0b8" />
        <circle cx="169" cy="104" r="2.8" fill="${emerald}" />
        <circle cx="31" cy="104" r="2.8" fill="${emerald}" />
      </g>
      <path${flameA} d="M30 176 Q14 134 38 92 Q28 134 44 172 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.62" />
      <path${flameB} d="M170 176 Q186 134 162 92 Q172 134 156 172 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.62" />
    </g>`;
  }

  if (qiRealm === 4) {
    // ปรมาจารย์ยุทธภพ: Golden-Jade Lotus Mandala + double vortex + roaring spirit flames
    const gold = '#ffd14f';
    const jade = '#4de8b8';
    const petals = Array.from({ length: 8 }, (_, i) => {
      const rot = i * 45;
      return `<g transform="rotate(${rot} 100 104)">
        <path d="M100 16 Q111 32 100 48 Q89 32 100 16 Z" fill="${i % 2 === 0 ? gold : jade}" stroke="#fff4c4" stroke-width="0.9" opacity="0.86" />
        <path d="M100 22 Q105 32 100 42 Q95 32 100 22 Z" fill="#fff8de" opacity="0.65" />
      </g>`;
    }).join('');
    return `<g${glow}>
      <circle cx="100" cy="104" r="98" fill="url(#${idPrefix}-qi-eclipse)" opacity="0.82" />
      <circle${pulseCore} cx="100" cy="104" r="92" fill="url(#${idPrefix}-qi)" />
      <!-- Back flame plumes -->
      <path${flameA} d="M22 190 Q4 136 32 76 Q22 130 48 176 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.72" />
      <path${flameB} d="M178 190 Q196 136 168 76 Q178 130 152 176 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.72" />
      <path${flameB} d="M62 152 Q52 94 78 50 Q70 96 82 146 Z" fill="${jade}" opacity="0.34" />
      <path${flameA} d="M138 152 Q148 94 122 50 Q130 96 118 146 Z" fill="${gold}" opacity="0.34" />
      <!-- Rotating Lotus Mandala -->
      <g${spinCWSlow}>
        ${petals}
        <circle cx="100" cy="104" r="81" fill="none" stroke="${gold}" stroke-width="2.4" opacity="0.92" />
      </g>
      <!-- Counter-rotating Bagua & energy ring -->
      <g${spinCCW}>
        <circle cx="100" cy="104" r="71" fill="none" stroke="${jade}" stroke-width="2" stroke-dasharray="32 10 8 10" stroke-linecap="round" opacity="0.9" />
        ${renderBaguaRing(100, 104, 67, '#ffe89c', 0.9)}
      </g>
    </g>`;
  }

  // Realm 5 — ขั้นราชันยุทธภพ: SOVEREIGN ECLIPSE + 16-RAY SUNBURST + CRIMSON DRAGON FLAME + BAGUA MANDALA!
  const rays = Array.from({ length: 16 }, (_, i) => {
    const rot = i * 22.5;
    const isMajor = i % 2 === 0;
    const tipY = isMajor ? 4 : 16;
    const halfW = isMajor ? 6.5 : 3.6;
    return `<polygon transform="rotate(${rot} 100 104)" points="100,${tipY} ${100 + halfW},44 ${100 - halfW},44" fill="${isMajor ? '#ffd859' : '#f04b37'}" opacity="${isMajor ? '0.88' : '0.78'}" />`;
  }).join('');
  const orbitNodes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 * Math.PI) / 180;
    const x = 100 + Math.cos(a) * 86;
    const y = 104 + Math.sin(a) * 86;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 === 0 ? '4.2' : '3'}" fill="${i % 2 === 0 ? '#fff5c4' : '#ff6b4f'}" stroke="#ffbe2e" stroke-width="1.2" />`;
  }).join('');
  return `<g${glow}>
    <!-- Sovereign Dark Eclipse Backdrop so gold/crimson/white lightning EXPLODES on both xuan & ink! -->
    <circle cx="100" cy="104" r="108" fill="url(#${idPrefix}-qi-eclipse)" opacity="0.96" />
    <circle${pulseCore} cx="100" cy="104" r="96" fill="url(#${idPrefix}-qi)" />
    <!-- Blazing Twin Dragon-Flame Plumes -->
    <path${flameA} d="M12 204 Q-4 134 28 60 Q14 126 52 178 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.88" />
    <path${flameB} d="M188 204 Q204 134 172 60 Q186 126 148 178 Z" fill="url(#${idPrefix}-qi-flame)" opacity="0.88" />
    <path${flameB} d="M40 198 Q26 124 62 56 Q48 118 72 172 Z" fill="#ffcf4a" opacity="0.46" />
    <path${flameA} d="M160 198 Q174 124 138 56 Q152 118 128 172 Z" fill="#ffcf4a" opacity="0.46" />
    <!-- Outer 16-Ray Imperial Sunburst -->
    <g${spinCWSlow}>
      ${rays}
      <circle cx="100" cy="104" r="88" fill="none" stroke="#ff533b" stroke-width="2.2" stroke-dasharray="22 8 6 8" opacity="0.9" />
      ${orbitNodes}
    </g>
    <!-- Mid Counter-Rotating Golden Celestial Bagua Ring -->
    <g${spinCCW}>
      <circle cx="100" cy="104" r="76" fill="none" stroke="#ffd859" stroke-width="3" opacity="0.96" />
      <circle cx="100" cy="104" r="69" fill="none" stroke="#fff3be" stroke-width="1.4" stroke-dasharray="14 6" opacity="0.88" />
      ${renderBaguaRing(100, 104, 72, '#ffe994', 0.98)}
    </g>
    <!-- Inner Blinding Radiant Halo -->
    <circle${pulseCore} cx="100" cy="104" r="60" fill="none" stroke="#fff6cf" stroke-width="2.2" opacity="0.82" />
  </g>`;
}

function renderQiAuraFront(
  qiRealm: QiRealm,
  idPrefix: string,
  reducedMotion: boolean,
  useFilter: boolean,
): string {
  if (qiRealm < 3) return '';
  const glow = useFilter ? ` filter="url(#${idPrefix}-qi-glow)"` : '';
  const boltA = reducedMotion ? '' : ' class="anim-qi-bolt"';
  const boltB = reducedMotion ? '' : ' class="anim-qi-bolt-alt"';
  const emberA = reducedMotion ? '' : ' class="anim-qi-ember"';
  const emberB = reducedMotion ? '' : ' class="anim-qi-ember-delay"';

  if (qiRealm === 3) {
    return `<g${glow} pointer-events="none">
      <circle${emberA} cx="26" cy="156" r="2.6" fill="#9effdf" />
      <circle${emberB} cx="174" cy="148" r="2.4" fill="#ffe484" />
      <circle${emberA} cx="164" cy="70" r="2.1" fill="#9effdf" />
      <circle${emberB} cx="34" cy="64" r="2.1" fill="#ffe484" />
    </g>`;
  }

  if (qiRealm === 4) {
    return `<g${glow} pointer-events="none">
      <!-- Crisp gold-jade lightning sparks framing shoulders/edges (never obscuring face) -->
      <path${boltA} d="M18 174 L30 146 L22 140 L38 112 L29 108 L42 84" fill="none" stroke="#ffd859" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
      <path${boltA} d="M18 174 L30 146 L22 140 L38 112 L29 108 L42 84" fill="none" stroke="#fff9de" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" />
      <path${boltB} d="M182 168 L170 140 L179 135 L164 106 L173 102 L159 78" fill="none" stroke="#5ef2c8" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
      <path${boltB} d="M182 168 L170 140 L179 135 L164 106 L173 102 L159 78" fill="none" stroke="#f0fffb" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" />
      <circle${emberA} cx="24" cy="166" r="3" fill="#ffe991" />
      <circle${emberB} cx="176" cy="158" r="2.8" fill="#7dffda" />
      <circle${emberA} cx="152" cy="54" r="2.4" fill="#fff5cc" />
      <circle${emberB} cx="46" cy="50" r="2.4" fill="#ffe06b" />
    </g>`;
  }

  // Realm 5 Sovereign: 4 Crackling Imperial White-Gold-Crimson Lightning Bolts + Soaring Golden Embers!
  return `<g${glow} pointer-events="none">
    <!-- Left outer blazing bolt -->
    <g${boltA}>
      <path d="M14 198 L29 162 L18 156 L38 118 L24 112 L42 74 L33 66 L48 38" fill="none" stroke="#ff4530" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" opacity="0.72" />
      <path d="M14 198 L29 162 L18 156 L38 118 L24 112 L42 74 L33 66 L48 38" fill="none" stroke="#ffd859" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
      <path d="M14 198 L29 162 L18 156 L38 118 L24 112 L42 74 L33 66 L48 38" fill="none" stroke="#ffffff" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round" />
    </g>
    <!-- Right outer blazing bolt -->
    <g${boltB}>
      <path d="M186 196 L171 158 L182 152 L162 114 L176 108 L158 72 L168 64 L152 36" fill="none" stroke="#ff4530" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" opacity="0.72" />
      <path d="M186 196 L171 158 L182 152 L162 114 L176 108 L158 72 L168 64 L152 36" fill="none" stroke="#ffd859" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
      <path d="M186 196 L171 158 L182 152 L162 114 L176 108 L158 72 L168 64 L152 36" fill="none" stroke="#ffffff" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round" />
    </g>
    <!-- Upper crown arcing spark -->
    <g${boltB}>
      <path d="M58 26 L80 14 L88 22 L100 10 L114 22 L124 14 L144 26" fill="none" stroke="#ffbf2e" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" opacity="0.92" />
      <path d="M58 26 L80 14 L88 22 L100 10 L114 22 L124 14 L144 26" fill="none" stroke="#ffffff" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" />
    </g>
    <!-- Soaring Spirit Embers -->
    <circle${emberA} cx="20" cy="184" r="3.4" fill="#fff4bd" />
    <circle${emberB} cx="180" cy="176" r="3.2" fill="#ff7354" />
    <circle${emberA} cx="166" cy="94" r="2.8" fill="#ffe16b" />
    <circle${emberB} cx="32" cy="88" r="2.8" fill="#fff4bd" />
    <circle${emberA} cx="72" cy="40" r="2.4" fill="#ffd859" />
    <circle${emberB} cx="128" cy="42" r="2.6" fill="#ff8463" />
  </g>`;
}

function renderBackHair(style: HairStyle, hairColor: string, outline: string): string {
  const dark = darken(hairColor, 0.3);
  const sheen = lighten(hairColor, 0.22);
  switch (style) {
    case 'half_up':
      return `<g>
        <path d="M54 74 C44 104 38 148 34 198 L68 188 L132 188 L166 198 C162 148 156 104 146 74 C135 40 65 40 54 74 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M48 118 C42 148 42 172 44 192 M152 118 C158 148 158 172 156 192" fill="none" stroke="${dark}" stroke-width="1.3" opacity="0.58" />
        <path d="M56 128 C54 148 54 166 56 180 M144 128 C146 148 146 166 144 180" fill="none" stroke="${sheen}" stroke-width="1.2" opacity="0.28" />
        <ellipse cx="100" cy="36" rx="15" ry="12" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M90 32 Q100 26 110 32" fill="none" stroke="${sheen}" stroke-width="1.6" opacity="0.34" />
        <rect x="87" y="42" width="26" height="5.5" rx="2.5" fill="#4f8072" stroke="${outline}" stroke-width="1" />
      </g>`;
    case 'high_hero_tail':
      return `<g>
        <path d="M100 38 C134 32 158 58 164 100 C170 138 162 178 142 204 C138 184 140 164 138 142 C132 162 126 176 118 188 C122 152 124 122 124 96 L118 122 Q100 128 80 122 C66 114 58 102 56 88 C56 54 74 42 100 38 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <ellipse cx="102" cy="36" rx="14" ry="11" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <rect x="92" y="34" width="18" height="7" rx="3" fill="#c9a14a" stroke="${outline}" stroke-width="1" />
        <path d="M148 76 C158 112 156 150 144 184" fill="none" stroke="${sheen}" stroke-width="1.8" opacity="0.28" />
        <path d="M140 94 C146 124 144 156 134 182" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.54" />
      </g>`;
    case 'rogue_braid':
      return `<g>
        <path d="M54 76 C46 108 42 148 40 192 L72 184 L132 184 L160 192 C158 148 154 108 146 76 C135 42 65 42 54 76 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M63 82 C57 110 56 142 58 176 C63 180 67 176 68 170 C67 140 68 112 72 86 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.2" />
        <path d="M59 114 Q64 118 68 114 M59 128 Q64 132 68 128 M59 142 Q64 146 68 142 M59 156 Q64 160 68 156" fill="none" stroke="${dark}" stroke-width="1.15" opacity="0.68" />
        <circle cx="63" cy="172" r="3.4" fill="#5da691" stroke="${outline}" stroke-width="0.9" />
      </g>`;
    case 'twin_braids':
      return `<g>
        <path d="M56 76 C58 44 142 44 144 76 L142 138 L58 138 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.35" />
        <path d="M60 88 C52 114 48 146 46 184 C54 190 62 186 64 178 C64 148 66 122 70 98 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M140 88 C148 114 152 146 154 184 C146 190 138 186 136 178 C136 148 134 122 130 98 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M53 122 Q59 127 65 122 M51 138 Q58 143 65 138 M49 154 Q57 159 64 154 M147 122 Q141 127 135 122 M149 138 Q142 143 135 138 M151 154 Q143 159 136 154" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.68" />
        <rect x="48" y="172" width="14" height="4.5" rx="2" fill="#c2332a" stroke="${outline}" stroke-width="0.8" />
        <rect x="138" y="172" width="14" height="4.5" rx="2" fill="#c2332a" stroke="${outline}" stroke-width="0.8" />
      </g>`;
    case 'low_ribbon_bun':
      return `<g>
        <path d="M56 80 C56 46 144 46 144 80 C145 112 139 138 132 150 L68 150 C61 138 55 112 56 80 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.35" />
        <ellipse cx="100" cy="136" rx="24" ry="14" fill="${hairColor}" stroke="${outline}" stroke-width="1.3" />
        <path d="M120 136 C134 148 140 166 138 184" fill="none" stroke="#c9808a" stroke-width="3.6" stroke-linecap="round" />
      </g>`;
    case 'flower_side_bun':
      return `<g>
        <path d="M55 78 C55 44 145 44 145 78 C148 118 144 150 134 172 L66 172 C56 150 52 118 55 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <circle cx="144" cy="70" r="16" fill="${hairColor}" stroke="${outline}" stroke-width="1.35" />
        <circle cx="139" cy="64" r="5" fill="#7fc7b0" stroke="#2f6b58" stroke-width="1" />
        <circle cx="147" cy="68" r="4.6" fill="#98d9c4" stroke="#2f6b58" stroke-width="1" />
        <circle cx="141" cy="73" r="4.4" fill="#6ab59d" stroke="#2f6b58" stroke-width="1" />
        <circle cx="143" cy="68" r="2.6" fill="#f7e39c" />
        <line x1="145" y1="75" x2="147" y2="96" stroke="#d9bc6a" stroke-width="1.1" />
        <circle cx="147" cy="98" r="2.5" fill="#faf3e4" stroke="#5e9684" stroke-width="0.8" />
      </g>`;
    case 'loop_buns':
      return `<g>
        <ellipse cx="62" cy="54" rx="18" ry="12" transform="rotate(-22 62 54)" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <ellipse cx="62" cy="54" rx="8" ry="5" transform="rotate(-22 62 54)" fill="${darken(hairColor, 0.3)}" opacity="0.45" />
        <ellipse cx="138" cy="54" rx="18" ry="12" transform="rotate(22 138 54)" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <ellipse cx="138" cy="54" rx="8" ry="5" transform="rotate(22 138 54)" fill="${darken(hairColor, 0.3)}" opacity="0.45" />
        <path d="M56 80 C56 46 144 46 144 80 L142 138 L58 138 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.35" />
      </g>`;
    case 'braided_crown':
      return `<g>
        <path d="M55 78 C55 42 145 42 145 78 C146 116 142 144 134 162 L66 162 C58 144 54 116 55 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M64 46 Q100 22 136 46" fill="none" stroke="${hairColor}" stroke-width="13" stroke-linecap="round" />
        <path d="M64 46 Q100 22 136 46" fill="none" stroke="${outline}" stroke-width="14.5" stroke-linecap="round" opacity="0.18" />
        <path d="M74 37 L79 44 M87 32 L92 40 M100 30 L104 38 M113 32 L117 40 M126 37 L129 44" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.65" />
      </g>`;
    case 'bangs_sweet_bun':
      return `<g>
        <ellipse cx="100" cy="36" rx="22" ry="15" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M55 78 C55 46 145 46 145 78 L142 146 L58 146 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.35" />
        <path d="M84 32 Q100 24 116 32" fill="none" stroke="${sheen}" stroke-width="1.8" opacity="0.34" />
        <rect x="82" y="42" width="36" height="5" rx="2.5" fill="#e6be58" stroke="#8a6518" stroke-width="0.9" />
      </g>`;
    case 'dragon_crown_hair':
      return `<g>
        <path d="M54 80 C54 44 146 44 146 80 C148 118 142 152 134 174 L66 174 C58 152 52 118 54 80 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <ellipse cx="100" cy="34" rx="16" ry="14" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M80 42 C78 24 88 26 94 34 Q100 18 106 34 C112 26 122 24 120 42 Z" fill="#e0b23f" stroke="#7d5912" stroke-width="1.3" />
        <circle cx="100" cy="37" r="3" fill="#c92e24" stroke="#f7dc84" stroke-width="0.9" />
      </g>`;
    case 'wavy_noble':
      return `<g>
        <path d="M52 72 C38 102 36 146 42 192 C54 188 64 192 72 182 L128 182 C136 192 146 188 158 192 C164 146 162 102 148 72 C136 38 64 38 52 72 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M48 104 C40 124 54 144 46 166 C42 176 46 184 50 188 M152 104 C160 124 146 144 154 166 C158 176 154 184 150 188" fill="none" stroke="${dark}" stroke-width="1.3" opacity="0.58" />
        <path d="M54 114 C48 134 58 150 52 170 M146 114 C152 134 142 150 148 170" fill="none" stroke="${sheen}" stroke-width="1.4" opacity="0.26" />
      </g>`;
    case 'wild_long':
      return `<g>
        <path d="M52 72 C38 106 30 150 26 202 C42 194 56 196 68 188 L132 188 C144 196 158 194 174 202 C170 150 162 106 148 72 C136 36 64 36 52 72 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <path d="M46 112 C38 142 36 168 38 194 M56 118 C52 146 50 170 52 188 M154 112 C162 142 164 168 162 194 M144 118 C148 146 150 170 148 188" fill="none" stroke="${dark}" stroke-width="1.35" opacity="0.62" />
        <path d="M44 128 C42 148 42 166 44 178 M156 128 C158 148 158 166 156 178" fill="none" stroke="${sheen}" stroke-width="1.2" opacity="0.28" />
      </g>`;
    case 'braided':
      return `<g>
        <path d="M54 74 C56 42 144 42 146 74 L145 140 C138 156 130 156 126 142 L74 142 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <!-- Thick side woven braid draped over shoulder -->
        <path d="M60 88 C52 114 48 146 46 186 C54 194 65 190 67 178 C66 148 69 122 73 98 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M53 116 Q61 122 69 116 M51 130 Q60 136 68 130 M49 144 Q59 150 67 144 M48 158 Q58 164 66 158 M48 172 Q57 177 65 171" fill="none" stroke="${dark}" stroke-width="1.3" opacity="0.72" />
        <rect x="49" y="175" width="16" height="5" rx="2" fill="#b3342c" stroke="${outline}" stroke-width="0.9" />
      </g>`;
    case 'ponytail':
      return `<g>
        <path d="M100 44 C132 44 150 64 148 96 C164 126 168 168 152 198 C142 186 138 168 135 144 C131 158 128 166 124 172 C122 144 124 122 126 102 L118 124 Q100 130 80 124 C66 116 58 106 56 96 C54 64 70 44 100 44 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M142 104 C154 134 156 162 148 184" fill="none" stroke="${sheen}" stroke-width="1.8" opacity="0.26" />
        <path d="M136 112 C145 138 146 164 140 182" fill="none" stroke="${dark}" stroke-width="1.3" opacity="0.58" />
      </g>`;
    case 'cloud_bun':
    case 'court_updo':
      return `<g>
        <path d="M70 48 C68 24 84 18 100 22 C116 18 132 24 130 48 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <ellipse cx="100" cy="34" rx="26" ry="15" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M80 31 Q100 23 120 31" fill="none" stroke="${sheen}" stroke-width="1.8" opacity="0.32" />
        <path d="M52 78 C52 44 148 44 148 78 C152 116 148 152 138 176 L62 176 C52 152 48 116 52 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <path d="M58 132 C54 152 50 172 48 190" fill="none" stroke="${hairColor}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M142 132 C146 152 150 172 152 190" fill="none" stroke="${hairColor}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M58 132 C54 152 50 172 48 190 M142 132 C146 152 150 172 152 190" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.45" />
      </g>`;
    case 'twin_buns':
      return `<g>
        <!-- Flowing crimson silk ribbons behind twin buns -->
        <path d="M46 66 C34 86 30 112 36 138" fill="none" stroke="#c2332a" stroke-width="4.2" stroke-linecap="round" />
        <path d="M52 70 C44 90 42 112 46 132" fill="none" stroke="#db584d" stroke-width="2.6" stroke-linecap="round" />
        <path d="M154 66 C166 86 170 112 164 138" fill="none" stroke="#c2332a" stroke-width="4.2" stroke-linecap="round" />
        <path d="M148 70 C156 90 158 112 154 132" fill="none" stroke="#db584d" stroke-width="2.6" stroke-linecap="round" />
        <circle cx="54" cy="56" r="17" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <circle cx="146" cy="56" r="17" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <path d="M42 52 Q54 43 64 50 M136 50 Q146 43 158 52" fill="none" stroke="${sheen}" stroke-width="1.6" opacity="0.34" />
        <path d="M55 78 C55 46 145 46 145 78 L142 136 L58 136 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
      </g>`;
    case 'scholar_bun':
    case 'topknot':
      return `<g>
        <path d="M55 82 C55 44 145 44 145 82 C146 112 140 134 132 146 L68 146 C60 134 54 112 55 82 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.4" />
        <ellipse cx="100" cy="36" rx="${style === 'topknot' ? 14 : 18}" ry="13" fill="${hairColor}" stroke="${outline}" stroke-width="1.5" />
        <path d="M90 32 Q100 25 110 32" fill="none" stroke="${sheen}" stroke-width="1.6" opacity="0.36" />
        <rect x="86" y="42" width="28" height="6" rx="3" fill="${style === 'topknot' ? '#5e9684' : '#3a4c5e'}" stroke="${outline}" stroke-width="1" />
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
  idPrefix: string,
  customEyeColor?: string,
  isFeminine = false,
): string {
  const baseIris = safeColor(customEyeColor, '#4f3526');
  const irisDark = darken(baseIris, 0.42);
  const irisMid = baseIris;
  const irisRim = lighten(baseIris, 0.28);
  const yBase = 95;
  const openMod =
    expression === 'happy'
      ? 0.25
      : expression === 'injured'
        ? 0.45
        : expression === 'shocked'
          ? 1.32
          : expression === 'angry'
            ? 0.78
            : expression === 'sad'
              ? 0.88
              : 1;

  if (expression === 'happy') {
    // Graceful manhua smiling crescent eyes with lash taper
    return `<g stroke="${outline}" fill="none" stroke-linecap="round">
      <path d="M74 ${yBase + 1.5} Q84 ${yBase - 6.2} 93 ${yBase + 1}" stroke-width="2.6" />
      <path d="M107 ${yBase + 1} Q116 ${yBase - 6.2} 126 ${yBase + 1.5}" stroke-width="2.6" />
      <path d="M77 ${yBase - 4.5} Q84 ${yBase - 7.8} 90 ${yBase - 4.5}" stroke-width="0.9" opacity="0.45" />
      <path d="M110 ${yBase - 4.5} Q116 ${yBase - 7.8} 123 ${yBase - 4.5}" stroke-width="0.9" opacity="0.45" />
    </g>`;
  }

  let rx = 8.4;
  let ry = 4.6 * openMod;
  let tilt = -0.6;
  let irisR = expression === 'shocked' ? 3.2 : 4.2;

  switch (style) {
    case 'phoenix':
      rx = 9.4;
      ry = 4.1 * openMod;
      tilt = -2.8;
      irisR = expression === 'shocked' ? 3.1 : 3.9;
      break;
    case 'sharp':
      rx = 8.8;
      ry = 3.6 * openMod;
      tilt = -2.1;
      irisR = expression === 'shocked' ? 2.9 : 3.6;
      break;
    case 'gentle':
      rx = 8.4;
      ry = 5.0 * openMod;
      tilt = 1.0;
      irisR = expression === 'shocked' ? 3.4 : 4.5;
      break;
    case 'narrow':
      rx = 9.0;
      ry = 3.0 * openMod;
      tilt = -0.9;
      irisR = expression === 'shocked' ? 2.7 : 3.2;
      break;
    case 'wide':
      rx = 8.8;
      ry = 5.9 * openMod;
      tilt = -0.2;
      irisR = expression === 'shocked' ? 3.6 : 4.9;
      break;
    case 'starry':
      rx = 9.0;
      ry = 5.4 * openMod;
      tilt = -0.8;
      irisR = expression === 'shocked' ? 3.5 : 4.7;
      break;
    case 'fox':
      rx = 9.6;
      ry = 3.8 * openMod;
      tilt = -3.4;
      irisR = expression === 'shocked' ? 2.9 : 3.8;
      break;
    case 'heroic':
      rx = 9.1;
      ry = 4.2 * openMod;
      tilt = -1.8;
      irisR = expression === 'shocked' ? 3.1 : 4.0;
      break;
    case 'sleepy':
      rx = 8.9;
      ry = 3.2 * openMod;
      tilt = 0.8;
      irisR = expression === 'shocked' ? 2.8 : 3.6;
      break;
    case 'calm':
    default:
      break;
  }

  if (expression === 'sad') tilt += 2.4;
  if (expression === 'angry') tilt -= 2.5;

  const drawSingle = (cx: number, side: -1 | 1) => {
    const xInner = cx - side * rx;
    const xOuter = cx + side * rx;
    const yOuter = yBase + tilt;
    const yInner = yBase - tilt * 0.35 + 0.4;
    const upperCtrlY = yBase - ry * 1.55;
    const lowerCtrlY = yBase + ry * 1.18;
    const clipId = `${idPrefix}-eye-${side < 0 ? 'l' : 'r'}`;

    const whitePath = `M${xInner.toFixed(1)} ${yInner.toFixed(1)} Q${cx} ${upperCtrlY.toFixed(1)} ${xOuter.toFixed(1)} ${yOuter.toFixed(1)} Q${cx} ${lowerCtrlY.toFixed(1)} ${xInner.toFixed(1)} ${yInner.toFixed(1)} Z`;
    const wing =
      style === 'phoenix' || style === 'sharp' || style === 'fox' || style === 'heroic'
        ? `<path d="M${(xOuter - side * 0.8).toFixed(1)} ${(yOuter + 0.2).toFixed(1)} Q${(xOuter + side * 3.4).toFixed(1)} ${(yOuter - 1.4).toFixed(1)} ${(xOuter + side * 5.2).toFixed(1)} ${(yOuter - 3.6).toFixed(1)}" fill="none" stroke="${outline}" stroke-width="1.65" stroke-linecap="round" />`
        : '';

    const lidCrease = `<path d="M${(xInner + side * 1.4).toFixed(1)} ${(yInner - ry - 2.1).toFixed(1)} Q${cx} ${(upperCtrlY - 3.0).toFixed(1)} ${(xOuter - side * 1.0).toFixed(1)} ${(yOuter - ry - 0.6).toFixed(1)}" fill="none" stroke="${darken('#d8b494', 0.25)}" stroke-width="0.95" opacity="0.58" stroke-linecap="round" />`;
    const eyeMakeup = isFeminine
      ? style === 'phoenix' || style === 'fox'
        ? `<ellipse cx="${(cx + side * 2.5).toFixed(1)}" cy="${(yBase - ry * 0.4).toFixed(1)}" rx="${(rx * 1.05).toFixed(1)}" ry="${(ry * 0.95).toFixed(1)}" fill="#c85c5e" opacity="0.22" />`
        : style === 'starry' || style === 'wide' || style === 'gentle'
          ? `<ellipse cx="${cx}" cy="${(yBase - ry * 0.35).toFixed(1)}" rx="${(rx * 1.0).toFixed(1)}" ry="${(ry * 0.8).toFixed(1)}" fill="#e38d93" opacity="0.18" />`
          : style === 'sleepy' || style === 'sharp'
            ? `<ellipse cx="${(cx + side * 1.5).toFixed(1)}" cy="${(yBase - ry * 0.3).toFixed(1)}" rx="${(rx * 1.0).toFixed(1)}" ry="${(ry * 0.85).toFixed(1)}" fill="#9c6a7d" opacity="0.22" />`
            : ''
      : '';
    const extraLash =
      isFeminine && (style === 'starry' || style === 'wide' || style === 'phoenix' || style === 'fox')
        ? `<path d="M${(xOuter - side * 0.5).toFixed(1)} ${(yOuter + 0.2).toFixed(1)} Q${(xOuter + side * 2.6).toFixed(1)} ${(yOuter - 0.6).toFixed(1)} ${(xOuter + side * 4.4).toFixed(1)} ${(yOuter - 2.6).toFixed(1)}" fill="none" stroke="${outline}" stroke-width="1.3" stroke-linecap="round" opacity="0.88" />`
        : '';

    return `<g>
      <defs>
        <clipPath id="${clipId}">
          <path d="${whitePath}" />
        </clipPath>
        <linearGradient id="${clipId}-iris" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${irisDark}" />
          <stop offset="55%" stop-color="${irisMid}" />
          <stop offset="100%" stop-color="${irisRim}" />
        </linearGradient>
      </defs>
      ${eyeMakeup}
      ${lidCrease}
      <path d="${whitePath}" fill="${eyeWhite}" stroke="none" />
      <g clip-path="url(#${clipId})">
        <!-- Upper sclera cast shadow -->
        <ellipse cx="${cx}" cy="${(yBase - ry * 0.95).toFixed(1)}" rx="${(rx * 1.1).toFixed(1)}" ry="${(ry * 0.72).toFixed(1)}" fill="rgba(54, 42, 34, 0.14)" />
        <!-- Layered manhua iris + pupil -->
        <circle cx="${cx}" cy="${(yBase + 0.15).toFixed(1)}" r="${irisR.toFixed(1)}" fill="url(#${clipId}-iris)" stroke="${irisDark}" stroke-width="0.8" />
        <circle cx="${cx}" cy="${(yBase + 0.25).toFixed(1)}" r="${(irisR * 0.48).toFixed(1)}" fill="#120d0a" />
        <!-- Warm lower iris bounce glow -->
        <ellipse cx="${cx}" cy="${(yBase + irisR * 0.56).toFixed(1)}" rx="${(irisR * 0.55).toFixed(1)}" ry="${(irisR * 0.2).toFixed(1)}" fill="#d6a87c" opacity="0.48" />
        <!-- Twin luminous catchlights -->
        <circle cx="${(cx - irisR * 0.34).toFixed(1)}" cy="${(yBase - irisR * 0.32).toFixed(1)}" r="${Math.max(1.15, irisR * 0.3).toFixed(2)}" fill="#fffdf6" opacity="0.96" />
        <circle cx="${(cx + irisR * 0.36).toFixed(1)}" cy="${(yBase + irisR * 0.28).toFixed(1)}" r="${Math.max(0.65, irisR * 0.14).toFixed(2)}" fill="#fff7e6" opacity="0.82" />
      </g>
      <!-- Tapered calligraphic upper lash -->
      <path d="M${xInner.toFixed(1)} ${yInner.toFixed(1)} Q${cx} ${(upperCtrlY - 0.8).toFixed(1)} ${(xOuter + side * 0.8).toFixed(1)} ${yOuter.toFixed(1)}" fill="none" stroke="${outline}" stroke-width="2.65" stroke-linecap="round" />
      <!-- Delicate lower lash accent -->
      <path d="M${(cx - side * rx * 0.65).toFixed(1)} ${(yBase + ry * 0.68).toFixed(1)} Q${cx} ${(lowerCtrlY + 0.45).toFixed(1)} ${(xOuter - side * 1.4).toFixed(1)} ${(yOuter + 1.0).toFixed(1)}" fill="none" stroke="${outline}" stroke-width="0.95" opacity="0.52" stroke-linecap="round" />
      ${wing}
      ${extraLash}
    </g>`;
  };

  const teardrop =
    expression === 'sad'
      ? `<g opacity="0.9">
          <path d="M77 ${yBase + 4} C75 ${yBase + 9} 73 ${yBase + 13} 75.5 ${yBase + 17} C78 ${yBase + 20} 81 ${yBase + 16} 79.5 ${yBase + 11} Z" fill="#9bd2eb" stroke="#5c98b5" stroke-width="0.7" />
          <circle cx="76.2" cy="${yBase + 12}" r="1" fill="#ffffff" opacity="0.9" />
          <circle cx="122" cy="${yBase + 6}" r="2.2" fill="#9bd2eb" opacity="0.82" />
        </g>`
      : '';

  return `<g>${drawSingle(83.5, -1)}${drawSingle(116.5, 1)}${teardrop}</g>`;
}

function renderBrows(
  style: BrowStyle,
  expression: ExpressionMode,
  color: string,
  isFeminine = false,
): string {
  const wScale = isFeminine ? 0.68 : 1.12;
  const sw = (n: number) => (n * wScale).toFixed(2);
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
        return `<path d="M${xIn} ${yIn + 1} Q${100 + side * 18} ${yIn - 4.2} ${xOut} ${yOut - 3.6}" fill="none" stroke="${browColor}" stroke-width="${sw(3.2)}" stroke-linecap="round" />`;
      case 'willow':
        return `<path d="M${xIn} ${yIn + 0.5} Q${100 + side * 17} ${base - 4.6} ${xOut} ${yOut + 1.8}" fill="none" stroke="${browColor}" stroke-width="${sw(1.9)}" stroke-linecap="round" />`;
      case 'thick':
        return `<path d="M${xIn} ${yIn} Q${100 + side * 17} ${base - 2.6} ${xOut} ${yOut}" fill="none" stroke="${browColor}" stroke-width="${sw(4.2)}" stroke-linecap="round" />`;
      case 'arched':
        return `<path d="M${xIn} ${yIn + 1} Q${100 + side * 16} ${base - 6} ${xOut} ${yOut + 1}" fill="none" stroke="${browColor}" stroke-width="${sw(2.4)}" stroke-linecap="round" />`;
      case 'dragon_wing':
        return `<path d="M${xIn} ${yIn + 1.4} Q${100 + side * 16} ${yIn - 3.6} ${xOut} ${yOut - 5.2} L${xOut + side * 2} ${yOut - 6.8}" fill="none" stroke="${browColor}" stroke-width="${sw(3.3)}" stroke-linecap="round" />`;
      case 'crescent':
        return `<path d="M${xIn} ${yIn + 1.6} Q${100 + side * 17} ${base - 5.8} ${xOut} ${yOut + 2.2}" fill="none" stroke="${browColor}" stroke-width="${sw(1.8)}" stroke-linecap="round" />`;
      case 'feathered':
        return `<g stroke="${browColor}" stroke-linecap="round" fill="none">
          <path d="M${xIn} ${yIn + 0.8} Q${100 + side * 17} ${base - 4.4} ${xOut} ${yOut - 2.6}" stroke-width="${sw(2.9)}" />
          <path d="M${xOut - side * 5} ${yOut - 1.5} L${xOut + side * 2.5} ${yOut - 4.8}" stroke-width="${sw(1.4)}" opacity="0.7" />
        </g>`;
      case 'straight':
      default:
        return `<path d="M${xIn} ${yIn} L${xOut} ${yOut}" fill="none" stroke="${browColor}" stroke-width="${sw(2.8)}" stroke-linecap="round" />`;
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
      <path d="M92.5 ${y - 0.6} Q100 ${y + 5.2} 107.5 ${y - 0.6} Z" fill="${lipColor}" opacity="0.56" />
      <path d="M92.2 ${y - 0.6} Q100 ${y + 5.4} 107.8 ${y - 0.6}" fill="none" stroke="${darken(lipColor, 0.36)}" stroke-width="1.45" stroke-linecap="round" />
    </g>`;
  }
  if (style === 'cherry') {
    return `<g>
      <path d="M94.5 ${y} Q97.2 ${y - 2.2} 100 ${y - 0.5} Q102.8 ${y - 2.2} 105.5 ${y} Q100 ${y + 5.2} 94.5 ${y} Z" fill="#c94b4d" opacity="0.82" />
      <path d="M94.2 ${y} Q100 ${y + 1.8} 105.8 ${y}" fill="none" stroke="#7d2528" stroke-width="1.15" stroke-linecap="round" />
      <ellipse cx="100" cy="${y + 2.6}" rx="2.4" ry="0.9" fill="#ffe6df" opacity="0.58" />
    </g>`;
  }
  if (style === 'cool_parted') {
    return `<g>
      <path d="M93.5 ${y + 0.2} Q100 ${y - 1.2} 106.5 ${y + 0.2}" fill="none" stroke="${darken(lipColor, 0.34)}" stroke-width="1.3" stroke-linecap="round" />
      <ellipse cx="100" cy="${y + 1.2}" rx="3.4" ry="1.4" fill="${darken(lipColor, 0.42)}" opacity="0.45" />
    </g>`;
  }
  if (style === 'warm_grin') {
    return `<g>
      <path d="M92 ${y - 0.8} Q100 ${y + 6.4} 108 ${y - 0.8} Z" fill="#faf5ec" stroke="${darken(lipColor, 0.36)}" stroke-width="1.2" />
      <path d="M92.4 ${y - 0.6} Q100 ${y + 2.4} 107.6 ${y - 0.6}" fill="none" stroke="${lipColor}" stroke-width="1.2" opacity="0.7" />
    </g>`;
  }
  if (style === 'smirk') {
    return `<g>
      <path d="M93 ${y + 0.5} Q100 ${y + 1.8} 107 ${y - 1.8}" fill="none" stroke="${darken(lipColor, 0.25)}" stroke-width="1.5" stroke-linecap="round" />
      <path d="M95 ${y + 1.8} Q100 ${y + 3.2} 105 ${y + 1.2}" fill="none" stroke="${lipColor}" stroke-width="1.2" opacity="0.55" stroke-linecap="round" />
    </g>`;
  }
  if (style === 'firm') {
    return `<g>
      <path d="M93.5 ${y} L106.5 ${y}" fill="none" stroke="${darken(lipColor, 0.28)}" stroke-width="1.6" stroke-linecap="round" />
      <path d="M95 ${y + 2} Q100 ${y + 3.4} 105 ${y + 2}" fill="none" stroke="${lipColor}" stroke-width="1.2" opacity="0.55" stroke-linecap="round" />
    </g>`;
  }
  if (style === 'serene') {
    return `<g>
      <path d="M93 ${y} Q96.5 ${y - 1.8} 100 ${y - 0.4} Q103.5 ${y - 1.8} 107 ${y} Q100 ${y + 4.4} 93 ${y} Z" fill="${lipColor}" opacity="0.72" />
      <path d="M93 ${y} Q100 ${y + 1.8} 107 ${y}" fill="none" stroke="${darken(lipColor, 0.35)}" stroke-width="1.15" stroke-linecap="round" />
    </g>`;
  }
  // neutral (soft painted Cupid's bow)
  return `<g>
    <path d="M93.5 ${y} Q96.8 ${y - 1.4} 100 ${y - 0.3} Q103.2 ${y - 1.4} 106.5 ${y} Q100 ${y + 3.2} 93.5 ${y} Z" fill="${lipColor}" opacity="0.62" />
    <path d="M93.5 ${y} Q100 ${y + 1.2} 106.5 ${y}" fill="none" stroke="${darken(lipColor, 0.34)}" stroke-width="1.2" stroke-linecap="round" />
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

function renderFrontHair(
  style: HairStyle,
  hairColor: string,
  outline: string,
  foreheadStyle?: ForeheadStyle,
): string {
  if (style === 'shaved_monk') {
    return `<g>
      <!-- Classic monk incense dots (戒疤) -->
      <circle cx="94" cy="61" r="1.25" fill="#8f6b56" opacity="0.72" />
      <circle cx="100" cy="60" r="1.25" fill="#8f6b56" opacity="0.72" />
      <circle cx="106" cy="61" r="1.25" fill="#8f6b56" opacity="0.72" />
      <circle cx="97" cy="65" r="1.15" fill="#8f6b56" opacity="0.58" />
      <circle cx="103" cy="65" r="1.15" fill="#8f6b56" opacity="0.58" />
    </g>`;
  }

  const sheen = lighten(hairColor, 0.24);
  const dark = darken(hairColor, 0.28);
  const effectiveForehead: ForeheadStyle =
    foreheadStyle ??
    (style === 'bangs_sweet_bun'
      ? 'full_wispy'
      : style === 'half_up' || style === 'wavy_noble' || style === 'flower_side_bun'
        ? 'parted_curtain'
        : 'soft_rounded');

  // Natural cheek-framing temple strands (soft curved ends, never sharp needles)
  const templeStrands =
    style === 'wild_long' || style === 'half_up' || style === 'wavy_noble' || style === 'flower_side_bun'
      ? `<path d="M62 72 C57 94 58 118 65 138 C64 118 65 98 69 80 Z" fill="${hairColor}" stroke="${outline}" stroke-width="0.9" />
         <path d="M138 72 C143 94 142 118 135 138 C136 118 135 98 131 80 Z" fill="${hairColor}" stroke="${outline}" stroke-width="0.9" />`
      : `<path d="M62 74 C59 92 61 108 66 120 C64 104 65 90 69 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="0.85" />
         <path d="M138 74 C141 92 139 108 134 120 C136 104 135 90 131 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="0.85" />`;

  let hairlineMarkup = '';
  switch (effectiveForehead) {
    case 'parted_curtain':
      hairlineMarkup = `
        <path d="M56 88 C55 48 75 39 100 39 C125 39 145 48 144 88 C136 74 125 69 114 75 C106 79 102 74 100 66 C98 74 94 79 86 75 C75 69 64 74 56 88 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round" />
        <path d="M100 41 L100 66" fill="none" stroke="${dark}" stroke-width="1" opacity="0.48" />
        <path d="M74 54 Q88 50 96 63 M126 54 Q112 50 104 63" fill="none" stroke="${sheen}" stroke-width="1.9" stroke-linecap="round" opacity="0.32" />`;
      break;
    case 'side_sweep':
      hairlineMarkup = `
        <path d="M56 88 C55 48 75 39 100 39 C125 39 145 48 144 88 C134 75 118 72 102 77 C86 82 72 80 56 88 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round" />
        <path d="M72 52 Q96 48 122 65" fill="none" stroke="${dark}" stroke-width="1" opacity="0.42" />
        <path d="M74 50 Q100 45 128 56" fill="none" stroke="${sheen}" stroke-width="2" stroke-linecap="round" opacity="0.34" />`;
      break;
    case 'full_wispy':
      hairlineMarkup = `
        <path d="M56 88 C55 48 75 39 100 39 C125 39 145 48 144 88 L134 78 L125 83 L115 76 L105 83 L100 77 L95 83 L85 76 L75 83 L66 78 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round" />
        <path d="M74 53 Q100 46 126 53" fill="none" stroke="${sheen}" stroke-width="2.1" stroke-linecap="round" opacity="0.34" />`;
      break;
    case 'noble_high':
      hairlineMarkup = `
        <path d="M56 88 C55 48 76 39 100 39 C124 39 145 48 144 88 C136 67 120 61 100 61 C80 61 64 67 56 88 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.25" />
        <path d="M75 51 Q100 44 125 51" fill="none" stroke="${sheen}" stroke-width="2" stroke-linecap="round" opacity="0.34" />`;
      break;
    case 'widow_peak':
      hairlineMarkup = `
        <path d="M56 88 C55 48 76 39 100 39 C124 39 145 48 144 88 C136 68 122 62 108 66 Q100 71 100 73 Q100 71 92 66 C78 62 64 68 56 88 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.25" stroke-linejoin="round" />
        <path d="M75 51 Q100 45 125 51" fill="none" stroke="${sheen}" stroke-width="2" stroke-linecap="round" opacity="0.34" />`;
      break;
    case 'soft_rounded':
    default:
      hairlineMarkup = `
        <path d="M56 88 C55 48 75 39 100 39 C125 39 145 48 144 88 C136 74 122 69 100 69 C78 69 64 74 56 88 Z" fill="${hairColor}" stroke="${outline}" stroke-width="1.2" />
        <path d="M74 52 Q100 45 126 52" fill="none" stroke="${sheen}" stroke-width="2.1" stroke-linecap="round" opacity="0.34" />
        <path d="M84 56 Q80 65 78 72 M100 54 L100 69 M116 56 Q120 65 122 72" fill="none" stroke="${dark}" stroke-width="0.9" opacity="0.32" />`;
      break;
  }

  return `<g>${hairlineMarkup}${templeStrands}</g>`;
}

function renderFaceMarks(style: MarkStyle, expression: ExpressionMode): string {
  const parts: string[] = [];
  if (style === 'beauty_mole') {
    parts.push(`<circle cx="77" cy="105" r="1.45" fill="#2e211b" />`);
  } else if (style === 'tear_mole') {
    parts.push(`<circle cx="122.5" cy="102" r="1.55" fill="#32231c" />`);
  } else if (style === 'gold_leaf_mark') {
    parts.push(`<path d="M100 70 C103.5 74 103.5 79 100 83 C96.5 79 96.5 74 100 70 Z" fill="#e6b842" stroke="#9e6d14" stroke-width="0.7" />`);
    parts.push(`<path d="M93 77 Q97 76 99 79 M107 77 Q103 76 101 79" fill="none" stroke="#c9352b" stroke-width="1.3" stroke-linecap="round" />`);
  } else if (style === 'demon_mark') {
    parts.push(`<path d="M100 66 L104 75 L100 84 L96 75 Z" fill="#b81f24" stroke="#f0b64a" stroke-width="0.9" />`);
    parts.push(`<path d="M89 72 Q94 74 96 76 M111 72 Q106 74 104 76" fill="none" stroke="#b81f24" stroke-width="1.3" stroke-linecap="round" />`);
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

function renderAccessory(style: AccessoryStyle, outline: string, jawY = 142): string {
  switch (style) {
    case 'phoenix_hairpin':
      return `<g>
        <path d="M68 42 Q100 26 132 42" fill="none" stroke="#d9ab3a" stroke-width="2.6" stroke-linecap="round" />
        <path d="M92 33 Q100 18 108 33 L100 39 Z" fill="#e6bc4a" stroke="#7d5912" stroke-width="1" />
        <circle cx="100" cy="32" r="3.4" fill="#c92e24" stroke="#f7dc84" stroke-width="0.9" />
        <line x1="69" y1="42" x2="66" y2="70" stroke="#e8c35a" stroke-width="1.2" />
        <circle cx="66" cy="72" r="2.7" fill="#fcf5e6" stroke="#b89232" stroke-width="0.8" />
        <line x1="131" y1="42" x2="134" y2="70" stroke="#e8c35a" stroke-width="1.2" />
        <circle cx="134" cy="72" r="2.7" fill="#fcf5e6" stroke="#b89232" stroke-width="0.8" />
      </g>`;
    case 'jade_crown':
      return `<g>
        <path d="M84 44 L86 28 Q100 22 114 28 L116 44 Z" fill="#5da691" stroke="#285949" stroke-width="1.2" />
        <line x1="70" y1="36" x2="130" y2="36" stroke="#7ed1b6" stroke-width="2.8" stroke-linecap="round" />
        <circle cx="100" cy="35" r="3.2" fill="#e8faf4" stroke="#285949" stroke-width="0.9" />
      </g>`;
    case 'gold_dragon_crown':
      return `<g>
        <path d="M82 44 C80 24 90 26 95 34 Q100 16 105 34 C110 26 120 24 118 44 Z" fill="#e0b23f" stroke="#7d5912" stroke-width="1.3" />
        <line x1="68" y1="37" x2="132" y2="37" stroke="#e8c156" stroke-width="2.8" stroke-linecap="round" />
        <circle cx="100" cy="37" r="3.3" fill="#c92e24" stroke="#f7dc84" stroke-width="0.9" />
      </g>`;
    case 'flower_comb':
      return `<g>
        <path d="M80 42 Q100 32 120 42 L116 49 Q100 42 84 49 Z" fill="#e6be58" stroke="#856214" stroke-width="1.1" />
        <circle cx="94" cy="40" r="3.6" fill="#f09aa3" stroke="#a64b56" stroke-width="0.8" />
        <circle cx="106" cy="40" r="3.6" fill="#f09aa3" stroke="#a64b56" stroke-width="0.8" />
        <circle cx="100" cy="36" r="4" fill="#f5bcc2" stroke="#a64b56" stroke-width="0.8" />
        <circle cx="100" cy="38" r="1.7" fill="#fce488" />
      </g>`;
    case 'sheer_veil':
      return `<g>
        <path d="M54 68 Q100 28 146 68 L164 186 Q130 198 100 186 Q70 198 36 186 Z" fill="#faf6ee" opacity="0.34" stroke="#dfd5c2" stroke-width="1.2" />
        <path d="M62 60 Q100 34 138 60" fill="none" stroke="#f5eedf" stroke-width="2.2" opacity="0.72" />
      </g>`;
    case 'cloth_headband':
      return `<g>
        <path d="M59 68 Q100 57 141 68 L142 75 Q100 64 58 75 Z" fill="#7d6b52" stroke="#3c2f20" stroke-width="1.1" />
        <path d="M138 72 C148 80 152 94 148 108" fill="none" stroke="#7d6b52" stroke-width="3.6" stroke-linecap="round" />
      </g>`;
    case 'assassin_mask':
      return `<g>
        <path d="M65 104 Q100 112 135 104 L132 136 Q100 150 68 136 Z" fill="#1e2026" stroke="#454a54" stroke-width="1.2" />
        <path d="M72 114 Q100 120 128 114 M76 124 Q100 130 124 124" fill="none" stroke="#333842" stroke-width="1" opacity="0.8" />
      </g>`;
    case 'pearl_earrings':
      return `<g>
        <line x1="61" y1="112" x2="61" y2="122" stroke="#d9b14e" stroke-width="1.1" />
        <circle cx="61" cy="125" r="3" fill="#fcf8ef" stroke="#b89232" stroke-width="0.9" />
        <line x1="139" y1="112" x2="139" y2="122" stroke="#d9b14e" stroke-width="1.1" />
        <circle cx="139" cy="125" r="3" fill="#fcf8ef" stroke="#b89232" stroke-width="0.9" />
      </g>`;
    case 'jade_pin':
      return `<g>
        <line x1="64" y1="34" x2="138" y2="48" stroke="#4fa187" stroke-width="3.2" stroke-linecap="round" />
        <path d="M64 34 Q58 26 68 25 Q75 30 68 37 Z" fill="#84d9be" stroke="#285949" stroke-width="1.1" />
        <line x1="64" y1="37" x2="62" y2="56" stroke="#c9b16a" stroke-width="1.1" />
        <circle cx="62" cy="58" r="2.6" fill="#f7f2e3" stroke="#5e9684" stroke-width="0.9" />
      </g>`;
    case 'gold_pin':
      return `<g>
        <line x1="64" y1="34" x2="138" y2="48" stroke="#d9aa38" stroke-width="3.2" stroke-linecap="round" />
        <path d="M64 34 Q57 25 69 24 Q76 30 68 38 Z" fill="#f7d979" stroke="#856214" stroke-width="1.1" />
        <line x1="64" y1="38" x2="62" y2="58" stroke="#e8c35a" stroke-width="1.1" />
        <circle cx="62" cy="60" r="2.8" fill="#c92e24" stroke="#f5d576" stroke-width="0.9" />
      </g>`;
    case 'silk_ribbon':
      return `<g>
        <!-- Neat crimson ribbon wrapped at the topknot base & fluttering gently off the right side -->
        <rect x="85" y="40" width="30" height="5.5" rx="2.5" fill="#b32c24" stroke="#6e1612" stroke-width="1" />
        <path d="M113 43 C130 48 140 60 143 78" fill="none" stroke="#b32c24" stroke-width="3.6" stroke-linecap="round" />
        <path d="M112 45 C126 54 134 68 135 84" fill="none" stroke="#d4473e" stroke-width="2.4" stroke-linecap="round" />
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
    case 'bamboo_hat': {
      const knotY = Math.max(jawY + 4, 145);
      return `<g>
        <!-- Conical bamboo douli hat: solid dome matching radial weave ribs & chin tie below jaw -->
        <path d="M12 60 Q58 39 100 20 Q142 39 188 60 Q100 45 12 60 Z" fill="#b89758" stroke="#4a391d" stroke-width="1.7" stroke-linejoin="round" />
        <path d="M26 57 Q100 22 174 57" fill="none" stroke="#dec083" stroke-width="1.2" opacity="0.58" />
        <path d="M44 54 Q100 32 156 54" fill="none" stroke="#d9bc7a" stroke-width="1" opacity="0.5" />
        <path d="M36 55 L100 21 L164 55 M62 52 L100 21 L138 52 M84 50 L100 21 L116 50" fill="none" stroke="#6e562c" stroke-width="1" opacity="0.62" />
        <ellipse cx="100" cy="21" rx="6" ry="2.8" fill="#8f723e" stroke="#4a391d" stroke-width="1" />
        <path d="M20 60 Q100 48 180 60" fill="none" stroke="rgba(42,28,16,0.28)" stroke-width="4" />
        <!-- Chin tie knot & attached short ribbon tails positioned cleanly below the chin -->
        <path d="M100 ${knotY} C96 ${knotY + 7} 93 ${knotY + 13} 91 ${knotY + 18} M100 ${knotY} C104 ${knotY + 7} 107 ${knotY + 13} 109 ${knotY + 18}" fill="none" stroke="#4a391d" stroke-width="1.35" stroke-linecap="round" opacity="0.82" />
        <circle cx="100" cy="${knotY}" r="2.2" fill="#5c4729" stroke="#3c2f1c" stroke-width="0.9" />
      </g>`;
    }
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
  const outline = isInk ? '#2a1f18' : '#4a3528';
  const eyeWhite = '#faf6ee';
  const skinTone = safeColor(dna.skinTone, '#ebd2b4');
  const skinShadow = darken(skinTone, 0.14);
  const skinHighlight = lighten(skinTone, 0.16);
  const blushColor = expression === 'injured' ? '#8c9c8e' : '#d47c70';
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
    qiRealm >= 5
      ? 'rgba(255, 206, 62, 0.72)'
      : qiRealm >= 4
        ? 'rgba(255, 198, 62, 0.56)'
        : qiRealm >= 3
          ? 'rgba(72, 206, 166, 0.48)'
          : 'rgba(76, 188, 158, 0.36)';
  const qiMidColor =
    qiRealm >= 5
      ? 'rgba(224, 58, 42, 0.52)'
      : qiRealm >= 4
        ? 'rgba(66, 196, 158, 0.32)'
        : 'rgba(218, 178, 72, 0.2)';
  const qiEclipseInner =
    qiRealm >= 5
      ? '#260b10'
      : qiRealm >= 4
        ? '#1a201b'
        : '#172924';
  const qiEclipseMid =
    qiRealm >= 5
      ? 'rgba(92, 18, 22, 0.62)'
      : qiRealm >= 4
        ? 'rgba(54, 42, 16, 0.42)'
        : 'rgba(26, 66, 56, 0.28)';
  const useQiGlowFilter = Boolean(showQiAura && qiRealm >= 2 && (options.size ?? 140) >= 52);

  const autoHat =
    effectiveRobeMode === 'auto' &&
    (dna.accessoryStyle === 'none' || wardrobe === 'emperor' || wardrobe === 'empress' || wardrobe === 'official_low' || wardrobe === 'official_mid' || wardrobe === 'official_high' || wardrobe === 'military_general')
      ? wardrobeColors.autoHat
      : undefined;

  const headgearMarkup = autoHat
    ? renderAutoHeadgear(autoHat, outline)
    : renderAccessory(dna.accessoryStyle, outline, face.jawY);

  const qiBackMarkup = showQiAura ? renderQiAuraBack(qiRealm, idPrefix, reducedMotion, isInk, useQiGlowFilter) : '';
  const qiFrontMarkup = showQiAura ? renderQiAuraFront(qiRealm, idPrefix, reducedMotion, useQiGlowFilter) : '';
  const clipRect = showFrame ? `clip-path="url(#${idPrefix}-frame-clip)"` : '';

  // TRUE BABY STAGE (age 0–3): richly varied swaddled infants honoring DNA traits!
  if (age <= 3) {
    const babyKey = `${dna.faceShape}|${dna.eyeStyle}|${dna.hairStyle}|${dna.mouthStyle}|${dna.eyeColor ?? ''}|${dna.skinTone}|${gender}`;
    let bh = 2166136261;
    for (let i = 0; i < babyKey.length; i += 1) {
      bh ^= babyKey.charCodeAt(i);
      bh = Math.imul(bh, 16777619);
    }
    const seed = Math.abs(bh);
    const variant = seed % 6; // 0..5 unique hair/cap style per gender
    const charmChar = ['โชค', 'ยืน', 'สงบ'][seed % 3];

    const boyPalettes: Array<[string, string]> = [
      ['#588276', '#e6c57a'], // jade & gold
      ['#557294', '#e3d6b8'], // sky indigo & cream
      ['#9c3f36', '#f0cf78'], // lucky crimson & gold
      ['#6f8a6e', '#ecdca8'], // bamboo sage
      ['#8a6a4d', '#f2e4c9'], // warm honey
    ];
    const girlPalettes: Array<[string, string]> = [
      ['#d98a96', '#f3d485'], // lotus pink & gold
      ['#c96f7b', '#f8ebd4'], // rose silk & ivory
      ['#b08db8', '#f0d890'], // wisteria & gold
      ['#e09a78', '#faf0db'], // apricot peach & cream
      ['#93b8af', '#f2c9cc'], // celadon jade & blossom
    ];
    const palettePool = gender === 'female' ? girlPalettes : boyPalettes;
    const [swaddleBase, swaddleTrimBase] = palettePool[(seed >> 3) % palettePool.length];
    const swaddleMain = isInk ? darken(swaddleBase, 0.25) : swaddleBase;
    const swaddleTrim = isInk ? '#c9a14a' : swaddleTrimBase;
    const tuftColor = safeColor(dna.hairColor, '#261f1b');
    const irisHex = safeColor(dna.eyeColor, '#2d2018');
    const headRx = dna.faceShape === 'round' ? 45 : dna.faceShape === 'sharp' || dna.faceShape === 'diamond' ? 40 : 42;
    const cheekY = 107;
    const cheekTint = gender === 'female' ? '#e87f86' : '#e58f7d';

    const babyMouth =
      expression === 'sad' || expression === 'injured'
        ? `<path d="M93 116 Q100 110 107 116" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round" />`
        : expression === 'angry'
          ? `<path d="M93 115 L107 115" fill="none" stroke="${outline}" stroke-width="2.1" stroke-linecap="round" />
             <circle cx="96" cy="117" r="1.4" fill="#d9706a" opacity="0.4" />`
          : expression === 'shocked'
            ? `<ellipse cx="100" cy="115" rx="4.4" ry="5.4" fill="#a8504b" stroke="${outline}" stroke-width="1.2" />`
            : expression === 'happy'
              ? `<path d="M91 111 Q100 122 109 111 Z" fill="#cf6c6b" stroke="${outline}" stroke-width="1.3" />`
              : `<path d="M94 113 Q100 117.5 106 113" fill="none" stroke="${outline}" stroke-width="1.7" stroke-linecap="round" />`;

    const babyEyes =
      expression === 'happy'
        ? `<path d="M77 95 Q84 87 91 95" fill="none" stroke="${outline}" stroke-width="2.5" stroke-linecap="round" />
           <path d="M109 95 Q116 87 123 95" fill="none" stroke="${outline}" stroke-width="2.5" stroke-linecap="round" />`
        : expression === 'sad' || expression === 'injured'
          ? `<path d="M77 96 Q84 91 91 96" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round" />
             <path d="M109 96 Q116 91 123 96" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round" />
             <ellipse cx="79" cy="103" rx="2.4" ry="4" fill="#89c4e1" opacity="0.88" />
             <ellipse cx="121" cy="103" rx="2.4" ry="4" fill="#89c4e1" opacity="0.88" />`
          : `<g>
               <circle cx="84" cy="95" r="${expression === 'shocked' ? 7.6 : 6.9}" fill="${irisHex}" stroke="${outline}" stroke-width="1" />
               <circle cx="84" cy="95.4" r="3.8" fill="#181210" />
               <circle cx="86.4" cy="92.3" r="2.2" fill="#fffdf6" />
               <circle cx="81.8" cy="97.4" r="1" fill="#fff4e0" opacity="0.85" />
               <circle cx="116" cy="95" r="${expression === 'shocked' ? 7.6 : 6.9}" fill="${irisHex}" stroke="${outline}" stroke-width="1" />
               <circle cx="116" cy="95.4" r="3.8" fill="#181210" />
               <circle cx="118.4" cy="92.3" r="2.2" fill="#fffdf6" />
               <circle cx="113.8" cy="97.4" r="1" fill="#fff4e0" opacity="0.85" />
               ${gender === 'female' ? `<path d="M76 92 Q78 88 81 89 M124 92 Q122 88 119 89" fill="none" stroke="${outline}" stroke-width="1.3" stroke-linecap="round" />` : ''}
             </g>`;

    // 6 distinct baby hairstyles / traditional lucky Tiger Cap per gender!
    let babyCrown = '';
    if (variant === 4) {
      // Iconic Ancient Chinese Lucky Tiger Cap (虎頭帽)
      const capMain = gender === 'female' ? '#c94c5b' : '#c9882a';
      const capTrim = gender === 'female' ? '#f7d88b' : '#f2dfba';
      babyCrown = `<g>
        <circle cx="67" cy="54" r="10" fill="${capMain}" stroke="${outline}" stroke-width="1.4" />
        <circle cx="67" cy="54" r="5" fill="${capTrim}" />
        <circle cx="133" cy="54" r="10" fill="${capMain}" stroke="${outline}" stroke-width="1.4" />
        <circle cx="133" cy="54" r="5" fill="${capTrim}" />
        <path d="M58 76 Q64 40 100 38 Q136 40 142 76 Q100 66 58 76 Z" fill="${capMain}" stroke="${outline}" stroke-width="1.5" />
        <path d="M59 75 Q100 65 141 75" fill="none" stroke="${capTrim}" stroke-width="4.5" stroke-linecap="round" />
        <path d="M90 54 H110 M92 59 H108 M94 64 H106 M100 54 V64" fill="none" stroke="${capTrim}" stroke-width="2" stroke-linecap="round" />
      </g>`;
    } else if (gender === 'female') {
      if (variant === 0) {
        // Mini twin buns with pink silk ribbons
        babyCrown = `<g>
          <circle cx="64" cy="56" r="11" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <circle cx="136" cy="56" r="11" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <path d="M56 64 C52 72 52 78 55 84 M144 64 C148 72 148 78 145 84" fill="none" stroke="#d95c6a" stroke-width="2.6" stroke-linecap="round" />
          <circle cx="64" cy="64" r="3" fill="#e87b88" />
          <circle cx="136" cy="64" r="3" fill="#e87b88" />
          <path d="M62 72 Q80 54 100 58 Q120 54 138 72 Q100 64 62 72 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.1" />
        </g>`;
      } else if (variant === 1) {
        // Satin ribbon headband with tiny lotus blossom
        babyCrown = `<g>
          <path d="M60 72 Q100 56 140 72 L139 78 Q100 63 61 78 Z" fill="#e07b88" stroke="#8f3642" stroke-width="1" />
          <circle cx="122" cy="64" r="5" fill="#f5b3be" stroke="#8f3642" stroke-width="0.9" />
          <circle cx="129" cy="67" r="4.2" fill="#f8ccd4" stroke="#8f3642" stroke-width="0.8" />
          <circle cx="124" cy="67" r="2" fill="#fce488" />
          <path d="M90 50 Q100 38 110 50" fill="${tuftColor}" stroke="${outline}" stroke-width="1.1" />
        </g>`;
      } else if (variant === 2) {
        // Peach tuft with gold bead & blossom clip
        babyCrown = `<g>
          <path d="M88 52 Q100 30 112 52 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <circle cx="100" cy="49" r="4.2" fill="#e6b842" stroke="#856214" stroke-width="1" />
          <circle cx="92" cy="51" r="3.4" fill="#d95c6a" />
          <circle cx="108" cy="51" r="3.4" fill="#d95c6a" />
        </g>`;
      } else if (variant === 3) {
        // Soft wispy baby bangs + tiny plum hairpin
        babyCrown = `<g>
          <path d="M60 74 Q74 48 100 48 Q126 48 140 74 L132 69 L123 74 L112 67 L100 74 L88 67 L77 74 L68 69 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round" />
          <circle cx="126" cy="56" r="4.2" fill="#f29aa5" stroke="#8f3642" stroke-width="0.8" />
          <circle cx="126" cy="56" r="1.6" fill="#fce488" />
        </g>`;
      } else {
        // Side knot bun with tiny golden bell charm
        babyCrown = `<g>
          <circle cx="132" cy="54" r="10.5" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <circle cx="128" cy="63" r="3.6" fill="#e6b842" stroke="#7d5918" stroke-width="0.9" />
          <path d="M66 66 Q88 50 118 56 Q96 58 66 66 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.1" />
        </g>`;
      }
    } else {
      if (variant === 0) {
        // Classic lucky peach tuft with red cord
        babyCrown = `<g>
          <path d="M89 51 Q100 28 111 51 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <rect x="92" y="47" width="16" height="4.5" rx="2" fill="#c7352b" stroke="${outline}" stroke-width="0.9" />
        </g>`;
      } else if (variant === 1) {
        // Fluffy baby bangs
        babyCrown = `<g>
          <path d="M61 73 Q76 48 100 48 Q124 48 139 73 L128 67 L116 74 L100 66 L84 74 L72 67 Z" fill="${tuftColor}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round" />
        </g>`;
      } else if (variant === 2) {
        // Tiny topknot bun with jade bead tie
        babyCrown = `<g>
          <circle cx="100" cy="40" r="10" fill="${tuftColor}" stroke="${outline}" stroke-width="1.3" />
          <rect x="89" y="46" width="22" height="4.8" rx="2" fill="#5da691" stroke="#285949" stroke-width="0.9" />
          <path d="M72 60 Q100 50 128 60" fill="none" stroke="${tuftColor}" stroke-width="4" stroke-linecap="round" />
        </g>`;
      } else if (variant === 3) {
        // Playful cowlick curl swirl
        babyCrown = `<g>
          <path d="M96 50 C92 34 114 30 109 42 C106 47 98 44 102 38" fill="none" stroke="${tuftColor}" stroke-width="4.5" stroke-linecap="round" />
          <path d="M78 58 Q96 48 118 54" fill="none" stroke="${tuftColor}" stroke-width="2.5" stroke-linecap="round" opacity="0.65" />
        </g>`;
      } else {
        // Adorable nearly-bald newborn wisps
        babyCrown = `<g stroke="${tuftColor}" stroke-linecap="round" fill="none">
          <path d="M94 50 Q92 40 96 36" stroke-width="2.2" />
          <path d="M100 49 Q101 36 107 35" stroke-width="2.4" />
          <path d="M106 50 Q112 42 115 41" stroke-width="2.1" />
        </g>`;
      }
    }

    const babyMole =
      dna.markStyle === 'beauty_mole'
        ? `<circle cx="77" cy="105" r="1.4" fill="#2e211b" />`
        : dna.markStyle === 'tear_mole'
          ? `<circle cx="122" cy="102" r="1.4" fill="#2e211b" />`
          : '';
    const babyBandage =
      expression === 'injured'
        ? `<path d="M72 72 L94 67 L96 73 L74 78 Z" fill="#efe6d6" stroke="#8c7a66" stroke-width="0.9" />`
        : '';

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
      <!-- Swaddled Infant Body (ผ้าอ้อมจีนโบราณหลากสี) -->
      <path d="M40 220 Q42 152 68 136 Q100 124 132 136 Q158 152 160 220 Z" fill="${swaddleMain}" stroke="${outline}" stroke-width="1.7" />
      <path d="M56 146 Q100 184 148 152" fill="none" stroke="${swaddleTrim}" stroke-width="5" stroke-linecap="round" opacity="0.92" />
      <path d="M48 176 Q100 202 154 178" fill="none" stroke="${swaddleTrim}" stroke-width="3.5" opacity="0.72" />
      <!-- Auspicious Thai longevity lock charm -->
      <ellipse cx="100" cy="158" rx="16" ry="9.5" fill="#e6be58" stroke="#7d5918" stroke-width="1.4" />
      <text x="100" y="161" font-size="8" font-family="sans-serif" font-weight="800" fill="#7d1e18" text-anchor="middle">${charmChar}</text>
      <!-- Tiny ears -->
      <ellipse cx="${100 - headRx - 2}" cy="96" rx="7.5" ry="10.5" fill="${skinTone}" stroke="${outline}" stroke-width="1.4" />
      <ellipse cx="${100 + headRx + 2}" cy="96" rx="7.5" ry="10.5" fill="${skinTone}" stroke="${outline}" stroke-width="1.4" />
      <!-- Chubby baby head honoring faceShape -->
      <path d="M${100 - headRx} 96 C${100 - headRx} 58 ${100 - headRx * 0.57} 48 100 48 C${100 + headRx * 0.57} 48 ${100 + headRx} 58 ${100 + headRx} 96 C${100 + headRx} 126 ${100 + headRx * 0.6} 138 100 138 C${100 - headRx * 0.6} 138 ${100 - headRx} 126 ${100 - headRx} 96 Z" fill="url(#${idPrefix}-skin)" stroke="${outline}" stroke-width="1.5" />
      <!-- Rosy baby cheeks -->
      <ellipse cx="73" cy="${cheekY}" rx="10" ry="6.2" fill="${cheekTint}" opacity="0.34" />
      <ellipse cx="127" cy="${cheekY}" rx="10" ry="6.2" fill="${cheekTint}" opacity="0.34" />
      <!-- Varied baby hair / lucky Tiger Cap -->
      ${babyCrown}
      <!-- Little blessing vermilion dot (for newborn or selected mark) -->
      ${variant !== 4 && (age <= 1 || dna.markStyle === 'forehead_vermilion') ? '<circle cx="100" cy="76" r="3.1" fill="#c73228" opacity="0.88" />' : ''}
      ${babyMole}
      ${babyBandage}
      <!-- Cute brows -->
      <path d="M77 ${expression === 'angry' ? 84 : 83} Q84 ${expression === 'sad' ? 80 : 79} 90 ${expression === 'angry' ? 86 : 83}" fill="none" stroke="${tuftColor}" stroke-width="${gender === 'female' ? 1.6 : 2}" stroke-linecap="round" />
      <path d="M110 ${expression === 'angry' ? 86 : 83} Q116 ${expression === 'sad' ? 80 : 79} 123 ${expression === 'angry' ? 84 : 83}" fill="none" stroke="${tuftColor}" stroke-width="${gender === 'female' ? 1.6 : 2}" stroke-linecap="round" />
      <!-- Eyes -->
      ${babyEyes}
      <!-- Tiny button nose -->
      <path d="M98 103 Q100 107 102 103" fill="none" stroke="${darken(skinTone, 0.25)}" stroke-width="1.5" stroke-linecap="round" />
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
  // Auto cute kid hair & hats for age 4–11; mature adult women out of kid twin_buns!
  const isFeminineAdult = isFeminineLip && age >= 16;
  const safeHeadgearMarkup = isChild && effectiveRobeMode === 'auto' ? '' : headgearMarkup;
  if (isChild && effectiveRobeMode === 'auto') {
    effectiveHairStyle = gender === 'female' ? 'twin_buns' : 'topknot';
  } else if (isFeminineAdult && effectiveHairStyle === 'twin_buns' && age >= 20) {
    effectiveHairStyle = 'cloud_bun';
  }
  const safeBlushOpacity = isChild ? '0.32' : isFeminineLip ? '0.30' : '0.10';
  const neckLeft = isFeminineLip ? 90 : isChild ? 88 : 82;
  const neckRight = isFeminineLip ? 110 : isChild ? 112 : 118;
  const shoulderTransform = isElder
    ? isFeminineLip
      ? 'transform="translate(100 188) scale(0.86 1) translate(-100 -184)"'
      : 'transform="translate(0 4)"'
    : isChild
      ? 'transform="translate(100 190) scale(0.86 0.90) translate(-100 -186)"'
      : isFeminineLip
        ? 'transform="translate(100 188) scale(0.85 1) translate(-100 -188)"'
        : 'transform="translate(100 188) scale(1.04 1) translate(-100 -188)"';

  return `<defs>
    <linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}" />
      <stop offset="100%" stop-color="${bgBottom}" />
    </linearGradient>
    <radialGradient id="${idPrefix}-halo" cx="50%" cy="42%" r="48%">
      <stop offset="0%" stop-color="${haloColor}" />
      <stop offset="100%" stop-color="rgba(0,0,0,0)" />
    </radialGradient>
    <radialGradient id="${idPrefix}-qi" cx="50%" cy="48%" r="50%">
      <stop offset="0%" stop-color="${qiInnerColor}" />
      <stop offset="56%" stop-color="${qiMidColor}" />
      <stop offset="100%" stop-color="rgba(0,0,0,0)" />
    </radialGradient>
    <radialGradient id="${idPrefix}-qi-eclipse" cx="50%" cy="48%" r="52%">
      <stop offset="0%" stop-color="${qiEclipseInner}" />
      <stop offset="58%" stop-color="${qiEclipseMid}" />
      <stop offset="100%" stop-color="rgba(0,0,0,0)" />
    </radialGradient>
    <linearGradient id="${idPrefix}-qi-flame" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="${qiRealm >= 5 ? '#ff3d2e' : qiRealm >= 4 ? '#f59f24' : '#2ea885'}" />
      <stop offset="55%" stop-color="${qiRealm >= 5 ? '#ffd046' : '#ffe073'}" />
      <stop offset="100%" stop-color="rgba(255,250,214,0)" />
    </linearGradient>
    ${
      useQiGlowFilter
        ? `<filter id="${idPrefix}-qi-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="${qiRealm >= 5 ? '3.4' : qiRealm >= 4 ? '2.6' : '2'}" result="qiBlur" />
      <feMerge>
        <feMergeNode in="qiBlur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>`
        : ''
    }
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

    <!-- Layer 2: Epic Multi-Layer Qi Aura (Back: Eclipse, Mandala, Sunburst, Bagua, Dragon Flames) -->
    ${qiBackMarkup}

    <!-- Layer 3: Back Hair -->
    ${renderBackHair(effectiveHairStyle, aging.effectiveHairColor, outline)}

    <!-- Layer 4: Robes, Collar & Rank Embroidery (gender-tailored shoulders!) -->
    <g ${shoulderTransform}>
      ${renderRobes(wardrobeColors, idPrefix, outline)}
    </g>

    <g ${headTransform}>
      <!-- Layer 5: Neck & Ears (slender swan neck for women, broader sturdy neck for men!) -->
      <path d="M${neckLeft} 131 L${neckLeft - 1} 156 Q100 165 ${neckRight + 1} 156 L${neckRight} 131 Z" fill="${skinShadow}" stroke="${outline}" stroke-width="1.2" />
      <path d="M${neckLeft + 1} 132 Q100 144 ${neckRight - 1} 132 L${neckRight - 1} 139 Q100 149 ${neckLeft + 1} 139 Z" fill="${darken(skinTone, 0.24)}" opacity="0.45" />
      <!-- Subtle pearl/jade ear studs on adult women when not wearing another earring -->
      ${
        isFeminineAdult && dna.accessoryStyle !== 'pearl_earrings'
          ? `<circle cx="${face.earX - 1}" cy="113" r="2.2" fill="#fcf5e3" stroke="#b89232" stroke-width="0.7" />
             <circle cx="${201 - face.earX}" cy="113" r="2.2" fill="#fcf5e3" stroke="#b89232" stroke-width="0.7" />`
          : ''
      }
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
      ${renderEyePair(dna.eyeStyle, expression, outline, eyeWhite, idPrefix, dna.eyeColor, isFeminineLip)}

      <!-- Layer 10: Eyebrows (+ expression shifts, thinner for women / bolder for men!) -->
      ${renderBrows(dna.browStyle, expression, aging.effectiveHairColor, isFeminineLip)}

      <!-- Layer 11: Nose -->
      ${renderNose(dna.noseStyle, skinTone, outline)}

      <!-- Layer 12: Mouth (+ expression shifts) -->
      ${renderMouth(dna.mouthStyle, expression, isFeminineLip, outline)}

      <!-- Layer 13: Beard -->
      ${renderBeard(safeBeardStyle, aging.effectiveBeardColor, outline, age)}

      <!-- Layer 14: Front Hair & Selectable Forehead / Bangs -->
      ${renderFrontHair(effectiveHairStyle, aging.effectiveHairColor, outline, dna.foreheadStyle)}

      <!-- Layer 15: Eyepatch (above eye & front hairline) -->
      ${renderEyePatch(dna.markStyle)}

      <!-- Layer 16: Accessories & Official / Imperial Headgear -->
      ${safeHeadgearMarkup}
    </g>

    <!-- Layer 17: Foreground Qi Lightning Arcs & Soaring Spirit Embers -->
    ${qiFrontMarkup}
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
            size,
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
        size,
        idPrefix,
      ],
    );

    const qiFrameClass =
      showQiAura && qiRealm >= 1
        ? showFrame
          ? `tm-qi-frame-${qiRealm}`
          : transparentBg
            ? `tm-qi-drop-${qiRealm}`
            : ''
        : '';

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
        className={`tm-portrait ${qiFrameClass} ${className}`.trim()}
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

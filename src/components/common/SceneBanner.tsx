import React from 'react';
import { ChinesePortrait } from './ChinesePortrait';
import type {
  AppearanceDNA,
  ExpressionMode,
  GameState,
  Gender,
  QiRealm,
  ThemeMode,
  WardrobePreset,
} from '../../types/game';

export interface SceneBannerProps {
  state: GameState;
  wardrobe: WardrobePreset;
  expression: ExpressionMode;
  theme: ThemeMode;
  reducedMotion?: boolean;
}

type SceneKind = 'nursery' | 'school' | 'court' | 'jianghu' | 'market' | 'frontier' | 'coast';

function resolveSceneKind(state: GameState): SceneKind {
  if (state.character.age <= 3) return 'nursery';
  if (state.character.age <= 11) return 'school';
  if (state.court.officeRank !== 0 || state.court.innerPalaceRank > 0 || state.dynasty.isPlayerDynasty) {
    return 'court';
  }
  if (state.jianghu.sectId || state.character.regionId === 'jianghu_valley') return 'jianghu';
  if (state.character.regionId === 'northern_frontier' || state.dynasty.mood === 'border_war') {
    return 'frontier';
  }
  if (state.character.regionId === 'fujian_coast') return 'coast';
  return 'market';
}

const SCENE_LABELS: Record<SceneKind, { title: string; subtitle: string; skyTop: string; skyBot: string; accent: string }> = {
  nursery: {
    title: 'เรือนอบอุ่นยามแรกเกิด',
    subtitle: 'อ้อมกอดบิดามารดาและโคมแดงมงคล',
    skyTop: '#f5e4d2',
    skyBot: '#ebd0b3',
    accent: '#b83b2e',
  },
  school: {
    title: 'ศาลาสำนักศึกษาหมู่บ้าน',
    subtitle: 'กลิ่นน้ำหมึกและเสียงท่องคัมภีร์',
    skyTop: '#dce9e2',
    skyBot: '#edf2e8',
    accent: '#2c5e4b',
  },
  court: {
    title: 'ท้องพระโรงทองแห่งราชสำนัก',
    subtitle: 'ขุนนางน้อยใหญ่ยืนเรียงรายรอรับราชโองการ',
    skyTop: '#f2e0be',
    skyBot: '#dfd0af',
    accent: '#9c261c',
  },
  jianghu: {
    title: 'ลานประลองกลางหุบเขาเมฆา',
    subtitle: 'สายลมภูเขาพัดผ่านยอดไผ่และป้ายสำนัก',
    skyTop: '#d2e2de',
    skyBot: '#e8eee9',
    accent: '#264d47',
  },
  market: {
    title: 'ตลาดการค้าสะพานโค้งเจียงหนาน',
    subtitle: 'เรือสินค้าและโคมผ้าไหมเรียงรายสองฝั่งคลอง',
    skyTop: '#e3e8e0',
    skyBot: '#f0e7d4',
    accent: '#9a6d25',
  },
  frontier: {
    title: 'ป้อมปราการพรมแดนเหนือ',
    subtitle: 'ธงรบสะบัดกลางสายลมหนาวและภูเขาหิมะ',
    skyTop: '#cbd6df',
    skyBot: '#e2e6e9',
    accent: '#3e5466',
  },
  coast: {
    title: 'ท่าเรือสำเภาชายฝั่งฝูเจี้ยน',
    subtitle: 'เกลียวคลื่นทะเลบูรพาและใบเรือออกสมุทร',
    skyTop: '#cde3ea',
    skyBot: '#e9f0f2',
    accent: '#2a6275',
  },
};

const INK_SKIES: Record<SceneKind, [string, string]> = {
  nursery: ['#2a201d', '#3a2b25'],
  school: ['#1c2825', '#26342f'],
  court: ['#2d241b', '#3a2b1e'],
  jianghu: ['#1b2628', '#273536'],
  market: ['#232629', '#302b24'],
  frontier: ['#1b222a', '#2a313a'],
  coast: ['#182830', '#243740'],
};

export const SceneBanner: React.FC<SceneBannerProps> = ({
  state,
  wardrobe,
  expression,
  theme,
  reducedMotion,
}) => {
  const kind = resolveSceneKind(state);
  const meta = SCENE_LABELS[kind];
  const isInk = theme === 'ink';
  const [skyTop, skyBot] = isInk ? INK_SKIES[kind] : [meta.skyTop, meta.skyBot];

  const dna: AppearanceDNA = state.appearance;
  const age = state.character.age;
  const gender: Gender = state.character.gender;
  const qiRealm: QiRealm = state.jianghu.qiRealm;

  return (
    <div className="tm-scene-banner" aria-label={meta.title}>
      <svg
        viewBox="0 0 420 156"
        preserveAspectRatio="xMidYMid slice"
        className="tm-scene-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sc-bg-${kind}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="420" height="156" fill={`url(#sc-bg-${kind})`} />

        {/* Distant moon / sun */}
        <circle cx="348" cy="36" r="22" fill={isInk ? '#e8d7a8' : '#fff5df'} opacity={isInk ? 0.24 : 0.78} />

        {/* Distant layered mountains */}
        <path
          d="M0 108 Q68 62 146 98 Q232 54 316 92 Q370 68 420 96 L420 156 L0 156 Z"
          fill={isInk ? '#181c1e' : '#b7b9ad'}
          opacity={isInk ? 0.55 : 0.42}
        />

        {/* Scene-specific architecture */}
        {kind === 'court' && (
          <g opacity={isInk ? 0.65 : 0.8}>
            <rect x="14" y="18" width="16" height="128" fill="#8f241c" />
            <rect x="390" y="18" width="16" height="128" fill="#8f241c" />
            <path d="M26 42 Q210 18 394 42 L394 56 L26 56 Z" fill="#9c2920" />
            <rect x="52" y="128" width="316" height="28" fill="#c7b28f" />
            <rect x="180" y="128" width="60" height="28" fill="#9c2920" opacity="0.85" />
          </g>
        )}
        {kind === 'nursery' && (
          <g opacity={isInk ? 0.72 : 0.9}>
            {/* Hanging red lanterns */}
            <line x1="68" y1="0" x2="68" y2="28" stroke="#6b4e2b" strokeWidth="2" />
            <ellipse cx="68" cy="40" rx="13" ry="15" fill="#c43327" />
            <line x1="68" y1="55" x2="68" y2="70" stroke="#d9b24e" strokeWidth="2.5" />
            <line x1="352" y1="0" x2="352" y2="28" stroke="#6b4e2b" strokeWidth="2" />
            <ellipse cx="352" cy="40" rx="13" ry="15" fill="#c43327" />
            <line x1="352" y1="55" x2="352" y2="70" stroke="#d9b24e" strokeWidth="2.5" />
            {/* Wooden floor & screen */}
            <rect x="0" y="122" width="420" height="34" fill={isInk ? '#3d2a20' : '#c9ab87'} />
            <rect x="30" y="64" width="66" height="66" rx="4" fill="none" stroke={isInk ? '#8c6e46' : '#8a6842'} strokeWidth="2" opacity="0.5" />
          </g>
        )}
        {(kind === 'school' || kind === 'market' || kind === 'jianghu') && (
          <g opacity={isInk ? 0.65 : 0.85}>
            {/* Classic upturned roof silhouette */}
            <path d="M18 68 Q62 50 106 68 L98 76 L26 76 Z" fill={isInk ? '#121717' : '#3a4a44'} />
            <rect x="34" y="76" width="56" height="50" fill={isInk ? '#2a2a26' : '#e6dac4'} opacity="0.72" />
            <path d="M312 72 Q358 54 402 72 L394 80 L320 80 Z" fill={isInk ? '#121717' : '#3a4a44'} />
            <rect x="328" y="80" width="58" height="46" fill={isInk ? '#2a2a26' : '#e6dac4'} opacity="0.72" />
            {/* Ground terrace */}
            <rect x="0" y="126" width="420" height="30" fill={isInk ? '#1e2220' : '#c8c2b2'} />
            {/* Bamboo leaves */}
            <path d="M108 130 Q104 90 112 44" stroke="#3c664e" strokeWidth="3" fill="none" opacity="0.7" />
            <path d="M300 130 Q306 86 298 48" stroke="#3c664e" strokeWidth="3" fill="none" opacity="0.7" />
          </g>
        )}
        {kind === 'frontier' && (
          <g opacity="0.85">
            <rect x="20" y="64" width="64" height="68" fill={isInk ? '#2c333a' : '#7b8287'} />
            <rect x="20" y="56" width="14" height="10" fill={isInk ? '#2c333a' : '#7b8287'} />
            <rect x="45" y="56" width="14" height="10" fill={isInk ? '#2c333a' : '#7b8287'} />
            <rect x="70" y="56" width="14" height="10" fill={isInk ? '#2c333a' : '#7b8287'} />
            <line x1="340" y1="28" x2="340" y2="128" stroke="#4f4338" strokeWidth="3" />
            <path d="M340 30 L388 44 L340 58 Z" fill="#a82820" />
            <rect x="0" y="126" width="420" height="30" fill={isInk ? '#222830' : '#cbd0d4'} />
          </g>
        )}
        {kind === 'coast' && (
          <g opacity="0.88">
            <path d="M292 98 L368 98 L354 114 L302 114 Z" fill="#593d26" />
            <path d="M326 42 L352 96 L326 96 Z" fill="#f2ead9" />
            <rect x="0" y="114" width="420" height="42" fill={isInk ? '#183742' : '#5e96ab'} opacity="0.72" />
            <path d="M0 124 Q55 116 110 124 T220 124 T330 124 T440 124" fill="none" stroke="#e4f2f7" strokeWidth="2" opacity="0.65" />
          </g>
        )}
      </svg>

      <div className="tm-scene-character">
        <ChinesePortrait
          dna={dna}
          age={age}
          gender={gender}
          expression={expression}
          wardrobe={wardrobe}
          qiRealm={qiRealm}
          disguisedAsMale={state.court.disguisedAsMale}
          size={92}
          theme={theme}
          showFrame={false}
          showQiAura={qiRealm >= 3}
          transparentBg
          reducedMotion={reducedMotion}
        />
      </div>

      <div className="tm-scene-caption">
        <span className="tm-scene-tag" style={{ background: meta.accent }}>
          {meta.title}
        </span>
        <span className="tm-scene-sub">{meta.subtitle}</span>
      </div>
    </div>
  );
};

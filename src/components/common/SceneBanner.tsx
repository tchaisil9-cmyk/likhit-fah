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

const SCENE_LABELS: Record<SceneKind, { title: string; subtitle: string; accent: string }> = {
  nursery: {
    title: 'เรือนอบอุ่นยามแรกเกิด',
    subtitle: 'อ้อมกอดบิดามารดาและโคมแดงมงคล',
    accent: '#b83b2e',
  },
  school: {
    title: 'ศาลาสำนักศึกษาหมู่บ้าน',
    subtitle: 'กลิ่นน้ำหมึกและเสียงท่องคัมภีร์',
    accent: '#2c5e4b',
  },
  court: {
    title: 'ท้องพระโรงทองแห่งราชสำนัก',
    subtitle: 'ขุนนางน้อยใหญ่ยืนเรียงรายรอรับราชโองการ',
    accent: '#9c261c',
  },
  jianghu: {
    title: 'ลานประลองกลางหุบเขาเมฆา',
    subtitle: 'สายลมภูเขาพัดผ่านยอดไผ่และป้ายสำนัก',
    accent: '#264d47',
  },
  market: {
    title: 'ตลาดการค้าสะพานโค้งเจียงหนาน',
    subtitle: 'เรือสินค้าและโคมผ้าไหมเรียงรายสองฝั่งคลอง',
    accent: '#9a6d25',
  },
  frontier: {
    title: 'ป้อมปราการพรมแดนเหนือ',
    subtitle: 'ธงรบสะบัดกลางสายลมหนาวและภูเขาหิมะ',
    accent: '#3e5466',
  },
  coast: {
    title: 'ท่าเรือสำเภาชายฝั่งฝูเจี้ยน',
    subtitle: 'เกลียวคลื่นทะเลบูรพาและใบเรือออกสมุทร',
    accent: '#2a6275',
  },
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

  const dna: AppearanceDNA = state.appearance;
  const age = state.character.age;
  const gender: Gender = state.character.gender;
  const qiRealm: QiRealm = state.jianghu.qiRealm;

  return (
    <div className="tm-scene-banner" aria-label={meta.title}>
      <img
        src={`${import.meta.env.BASE_URL}images/scenes/${kind}.webp`}
        alt={meta.title}
        className={`tm-scene-photo ${isInk ? 'is-ink' : ''} ${reducedMotion ? '' : 'anim-scene-pan'}`}
        loading="lazy"
        decoding="async"
      />
      <div className={`tm-scene-scrim ${isInk ? 'is-ink' : ''}`} aria-hidden="true" />

      <div className={`tm-scene-character ${reducedMotion ? '' : 'anim-portrait-idle'}`}>
        <ChinesePortrait
          dna={dna}
          age={age}
          gender={gender}
          expression={expression}
          wardrobe={wardrobe}
          qiRealm={qiRealm}
          disguisedAsMale={state.court.disguisedAsMale}
          size={108}
          theme={theme}
          showFrame={false}
          showQiAura={qiRealm >= 1}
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

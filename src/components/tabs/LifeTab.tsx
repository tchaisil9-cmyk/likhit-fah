import React from 'react';
import {
  ChevronRight,
  Newspaper,
  Stethoscope,
} from 'lucide-react';
import { SceneBanner, WarningBanner } from '../common';
import { JournalTimeline } from './FateTab';
import { ILLNESSES, QI_REALM_MAP, REGIONS, SEASON_META, ERA_MOOD_META } from '../../data';
import {
  getLifeStageThaiLabel,
  treatCondition,
  type ActionResult,
} from '../../engine';
import type { ExpressionMode, GameState, ThemeMode, WardrobePreset, WarningItem } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface LifeTabProps {
  state: GameState;
  warnings: WarningItem[];
  wardrobe: WardrobePreset;
  expression: ExpressionMode;
  theme: ThemeMode;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
  onOpenTab: (tab: 'life' | 'work' | 'wealth' | 'relations' | 'activities') => void;
  /** On desktop the center column already renders the full JournalTimeline and SceneBanner. */
  hideCenterDuplicates?: boolean;
}

export const LifeTab: React.FC<LifeTabProps> = ({
  state,
  warnings,
  wardrobe,
  expression,
  theme,
  reducedMotion,
  onAction,
  onOpenTab,
  hideCenterDuplicates = false,
}) => {
  const { age } = state.character;
  const stageLabel = getLifeStageThaiLabel(age);
  const latestLog = state.logs[state.logs.length - 1];

  return (
    <div className="tm-stack" style={{ gap: '0.68rem' }}>
      {!hideCenterDuplicates && warnings.length > 0 && (
        <WarningBanner
          warnings={warnings}
          reducedMotion={reducedMotion}
          compact
          onRemedy={(w) => {
            const hasOfficeOrSect =
              state.court.officeRank !== 0 ||
              state.court.innerPalaceRank > 0 ||
              Boolean(state.jianghu.sectId);
            if (w.id.includes('disguise') || w.id.includes('investigation') || w.id.includes('execution')) {
              onOpenTab(state.court.officeRank !== 0 || state.court.innerPalaceRank > 0 ? 'work' : 'activities');
            } else if (w.id.includes('vendetta') || w.id.includes('bounty')) {
              onOpenTab(hasOfficeOrSect ? 'work' : 'activities');
            } else if (w.id.includes('jealousy') || w.id.includes('heir')) {
              onOpenTab('relations');
            } else if (w.id.includes('debt') || w.id.includes('pawn') || w.id.includes('wealth')) {
              onOpenTab('wealth');
            } else {
              onOpenTab('activities');
            }
          }}
        />
      )}

      {!hideCenterDuplicates ? (
        <>
          {/* Clean Journal Timeline (Top, like One More Life screenshot #2) */}
          <div className="tm-card" style={{ padding: '0.65rem 0.78rem' }}>
            <JournalTimeline logs={state.logs.slice(-8)} />
          </div>

          {/* Live Illustrated Scene Banner with Player Inside! */}
          <SceneBanner
            state={state}
            wardrobe={wardrobe}
            expression={expression}
            theme={theme}
            reducedMotion={reducedMotion}
          />
        </>
      ) : (
        <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
          <h2 className="tm-oml-heading" style={{ margin: 0 }}>สรุปชีวิตตอนนี้</h2>
          <div className="tm-row-between" style={{ fontSize: '0.82rem' }}>
            <span className="tm-muted">ราชวงศ์และยุคสมัย</span>
            <strong>{state.dynasty.name} · {ERA_MOOD_META[state.dynasty.mood].label}</strong>
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.82rem' }}>
            <span className="tm-muted">ถิ่นที่อยู่ / ฤดู</span>
            <strong>{REGIONS[state.character.regionId].shortTitle} · {SEASON_META[state.dynasty.season].label}</strong>
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.82rem' }}>
            <span className="tm-muted">รุ่นตระกูล / วัย</span>
            <strong>รุ่นที่ {state.generation} · อายุ {age} ปี ({stageLabel})</strong>
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.82rem' }}>
            <span className="tm-muted">ตำแหน่ง / ขั้นลมปราณ</span>
            <strong>
              {state.court.officeRank !== 0
                ? state.court.officeTitle
                : state.court.innerPalaceRank > 0
                  ? state.court.innerPalaceTitle
                  : QI_REALM_MAP[state.jianghu.qiRealm].name}
            </strong>
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.82rem' }}>
            <span className="tm-muted">ความมั่นคงแผ่นดิน</span>
            <strong>{state.dynasty.stability}%</strong>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.4rem', paddingTop: '0.2rem' }}>
            <button type="button" className="tm-btn tm-btn-sm" onClick={() => onOpenTab('work')}>
              การงาน
            </button>
            <button type="button" className="tm-btn tm-btn-sm" onClick={() => onOpenTab('wealth')}>
              ทรัพย์สิน
            </button>
            <button type="button" className="tm-btn tm-btn-sm" onClick={() => onOpenTab('relations')}>
              ความสัมพันธ์
            </button>
            <button type="button" className="tm-btn tm-btn-sm tm-btn-primary" onClick={() => onOpenTab('activities')}>
              กิจกรรม
            </button>
          </div>
        </div>
      )}

      {/* Active illness / poison card if sick */}
      {state.character.conditions.length > 0 && (
        <div className="tm-oml-list">
          {state.character.conditions.map((cond) => {
            const def = ILLNESSES[cond.id];
            return (
              <button
                key={cond.id}
                type="button"
                className="tm-oml-row"
                onClick={() => onAction(treatCondition(state, cond.id, 'physician'))}
              >
                <span className="tm-oml-icon tone-cinnabar">
                  <Stethoscope size={19} />
                </span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title" style={{ color: 'var(--danger-text)' }}>
                    ป่วยเป็น「{cond.name}」
                  </div>
                  <div className="tm-oml-sub">
                    แตะเพื่อพบหมอ ({def ? formatCurrency(def.physicianCost, { compact: true }) : '-'}) · {cond.cureHint}
                  </div>
                </div>
                <ChevronRight size={18} className="tm-oml-chevron" />
              </button>
            );
          })}
        </div>
      )}

      {/* Headline News / Stage Summary Row (Screenshot #2 "ข่าวรั่ว ฉบับอายุ 45") */}
      <button
        type="button"
        className="tm-card"
        onClick={() => onOpenTab('activities')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.72rem',
          textAlign: 'left',
          padding: '0.68rem 0.85rem',
        }}
      >
        <span className="tm-oml-icon tone-jade">
          <Newspaper size={20} />
        </span>
        <div className="tm-oml-body">
          <div className="tm-oml-title">
            บันทึกฉบับอายุ {age} ปี · {stageLabel}
          </div>
          <div className="tm-oml-sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {latestLog?.text ?? `กำลังใช้ชีวิตใน${stageLabel}`}
          </div>
        </div>
        <ChevronRight size={18} className="tm-oml-chevron" />
      </button>
    </div>
  );
};

import React from 'react';
import {
  Baby,
  CalendarPlus,
  ChevronRight,
  Lock,
  Newspaper,
  Smile,
  Stethoscope,
  Undo2,
  BookOpen,
} from 'lucide-react';
import { SceneBanner, WarningBanner } from '../common';
import { JournalTimeline } from './FateTab';
import { ILLNESSES } from '../../data';
import {
  babyComfortParents,
  babyLearnSteps,
  checkAgeGate,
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
  canUndo: boolean;
  onAdvanceYear: () => void;
  onUndoYear: () => void;
  onAction: (result: ActionResult) => void;
  onOpenTab: (tab: 'life' | 'work' | 'wealth' | 'relations' | 'activities') => void;
}

export const LifeTab: React.FC<LifeTabProps> = ({
  state,
  warnings,
  wardrobe,
  expression,
  theme,
  reducedMotion,
  canUndo,
  onAdvanceYear,
  onUndoYear,
  onAction,
  onOpenTab,
}) => {
  const { age } = state.character;
  const stageLabel = getLifeStageThaiLabel(age);
  const gStudy = checkAgeGate(age, 'study_books');
  const latestLog = state.logs[state.logs.length - 1];

  return (
    <div className="tm-stack" style={{ gap: '0.68rem' }}>
      {warnings.length > 0 && (
        <WarningBanner
          warnings={warnings}
          reducedMotion={reducedMotion}
          compact
          onRemedy={(w) => {
            if (w.id.includes('disguise') || w.id.includes('investigation') || w.id.includes('execution')) {
              onOpenTab('work');
            } else if (w.id.includes('vendetta')) {
              onOpenTab('work');
            } else if (w.id.includes('jealousy') || w.id.includes('heir')) {
              onOpenTab('relations');
            } else {
              onOpenTab('activities');
            }
          }}
        />
      )}

      {/* Clean Journal Timeline (Top, like One More Life screenshot #2) */}
      <div className="tm-card" style={{ padding: '0.65rem 0.78rem' }}>
        <JournalTimeline logs={state.logs.slice(-6)} />
      </div>

      {/* Live Illustrated Scene Banner with Player Inside! */}
      <SceneBanner
        state={state}
        wardrobe={wardrobe}
        expression={expression}
        theme={theme}
        reducedMotion={reducedMotion}
      />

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
            {latestLog?.text ?? `กำลังใช้ชีวิตใน${stageLabel} แรงกายเหลือ ${state.ap}/${state.maxAp}`}
          </div>
        </div>
        <ChevronRight size={18} className="tm-oml-chevron" />
      </button>

      {/* Quick age-appropriate 1-tap strip */}
      <div className="tm-oml-list">
        {age <= 3 ? (
          <>
            <button
              type="button"
              className="tm-oml-row"
              disabled={state.ap < 1}
              onClick={() => onAction(babyComfortParents(state))}
            >
              <span className="tm-oml-icon tone-cinnabar"><Smile size={19} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">ยิ้มอ้อนบิดามารดา</div>
                <div className="tm-oml-sub">วัยทารก · เพิ่มความกตัญญูและความเอ็นดู (1 แรงกาย)</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
            <button
              type="button"
              className="tm-oml-row"
              disabled={state.ap < 1}
              onClick={() => onAction(babyLearnSteps(state))}
            >
              <span className="tm-oml-icon tone-jade"><Baby size={19} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">หัดพูดและหัดเดิน</div>
                <div className="tm-oml-sub">วัยทารก · เพิ่มพลานามัยและปัญญา (1 แรงกาย)</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          </>
        ) : (
          <button
            type="button"
            className={`tm-oml-row ${!gStudy.unlocked ? 'is-locked' : ''}`}
            disabled={!gStudy.unlocked}
            onClick={() => onOpenTab('activities')}
          >
            <span className={`tm-oml-icon ${gStudy.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
              {gStudy.unlocked ? <BookOpen size={19} /> : <Lock size={17} />}
            </span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">ทำกิจกรรมประจำปี (แรงกาย {state.ap}/{state.maxAp})</div>
              <div className="tm-oml-sub">
                {gStudy.unlocked
                  ? 'แตะเพื่อเปิดรายการกิจกรรมที่เหมาะกับวัยนี้'
                  : `ยังเป็น${stageLabel} · กิจกรรมผู้ใหญ่จะค่อยๆ ปลดล็อกตามอายุ`}
              </div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        )}
      </div>

      {/* Main Age Advance CTA Row (Screenshot #2: Hourglass Undo + Big Jade "โตขึ้นอีกปี X → Y") */}
      <div className="tm-life-age-row">
        <button
          type="button"
          className="tm-undo-square-btn"
          disabled={!canUndo}
          onClick={onUndoYear}
          title={canUndo ? 'ย้อนชะตา 1 ปี' : 'ยังไม่มีย้อนหลัง'}
          aria-label="ย้อนชะตา 1 ปี"
        >
          <Undo2 size={20} />
        </button>
        <button
          type="button"
          className="tm-jade-age-cta"
          onClick={onAdvanceYear}
        >
          <CalendarPlus size={20} />
          <span>โตขึ้นอีกปี {age} → {age + 1}</span>
        </button>
      </div>
    </div>
  );
};

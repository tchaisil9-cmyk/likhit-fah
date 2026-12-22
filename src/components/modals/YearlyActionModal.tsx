import React, { useEffect } from 'react';
import {
  Baby,
  BookOpen,
  Footprints,
  HeartHandshake,
  Smile,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { SealBadge } from '../common';
import {
  babyComfortParents,
  babyLearnSteps,
  checkAgeGate,
  childPlayVillage,
  cultivateQi,
  getLifeStageThaiLabel,
  giveCharity,
  practiceMartial,
  studyBooks,
  type ActionResult,
} from '../../engine';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface YearlyActionModalProps {
  state: GameState;
  reducedMotion: boolean;
  onSelectAction: (result: ActionResult) => void;
  onSkip: () => void;
}

interface YearlyChoice {
  id: string;
  label: string;
  hint: string;
  costAp: number;
  costSilver?: number;
  disabled: boolean;
  disabledReason?: string;
  icon: React.ReactNode;
  run: () => ActionResult;
}

function buildChoices(state: GameState): YearlyChoice[] {
  const { age } = state.character;
  const ap = state.ap;
  const candidates: YearlyChoice[] = [];

  if (age <= 3) {
    candidates.push(
      {
        id: 'baby_comfort',
        label: 'ยิ้มอ้อนบิดามารดา',
        hint: 'วัยทารก · เพิ่มความกตัญญูและความเอ็นดู',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <Smile size={18} />,
        run: () => babyComfortParents(state),
      },
      {
        id: 'baby_steps',
        label: 'หัดพูดและหัดเดิน',
        hint: 'วัยทารก · เพิ่มพลานามัยและปัญญา',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <Baby size={18} />,
        run: () => babyLearnSteps(state),
      },
    );
    return candidates;
  }

  const gListen = checkAgeGate(age, 'listen_story');
  const gPlay = checkAgeGate(age, 'village_play');
  const gStudy = checkAgeGate(age, 'study_books');
  const gMartial = checkAgeGate(age, 'practice_martial');
  const gQi = checkAgeGate(age, 'cultivate_qi');
  const gCharity = checkAgeGate(age, 'charity');

  // Childhood (4–11)
  if (age <= 11) {
    if (gStudy.unlocked) {
      candidates.push({
        id: 'study',
        label: 'อ่านตำราและคัดอักษร',
        hint: 'เสริมปัญญาเพื่อเตรียมสอบจอหงวน',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <BookOpen size={18} />,
        run: () => studyBooks(state),
      });
    }
    if (gPlay.unlocked) {
      candidates.push({
        id: 'play',
        label: 'วิ่งเล่นในหมู่บ้าน',
        hint: 'เสริมพลานามัยและขวัญใจ',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <Footprints size={18} />,
        run: () => childPlayVillage(state),
      });
    }
    if (gListen.unlocked) {
      candidates.push({
        id: 'listen',
        label: 'คัดลายมือและฟังนิทาน',
        hint: 'เพิ่มปัญญาและขวัญใจ',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <BookOpen size={18} />,
        run: () => babyLearnSteps(state),
      });
    }
    if (candidates.length < 3) {
      candidates.push({
        id: 'comfort',
        label: 'อ้อนบิดามารดา',
        hint: 'เพิ่มความกตัญญูและความเอ็นดู',
        costAp: 1,
        disabled: ap < 1,
        disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
        icon: <Smile size={18} />,
        run: () => babyComfortParents(state),
      });
    }
    return candidates.slice(0, 3);
  }

  // Teen / Adult / Elder (12+)
  if (gStudy.unlocked) {
    candidates.push({
      id: 'study',
      label: 'อ่านตำราศึกษาวิชา',
      hint: 'เพิ่มปัญญาและเตรียมก้าวหน้าในราชสำนัก',
      costAp: 1,
      disabled: ap < 1,
      disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
      icon: <BookOpen size={18} />,
      run: () => studyBooks(state),
    });
  }
  if (gMartial.unlocked) {
    candidates.push({
      id: 'martial',
      label: 'ฝึกวรยุทธ์',
      hint: 'เพิ่มวรยุทธ์และพลานามัย',
      costAp: 1,
      disabled: ap < 1,
      disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
      icon: <Swords size={18} />,
      run: () => practiceMartial(state),
    });
  }
  if (gQi.unlocked) {
    candidates.push({
      id: 'qi',
      label: 'เดินลมปราณ',
      hint: 'บ่มเพาะตบะและฟื้นฟูขวัญใจ',
      costAp: 1,
      disabled: ap < 1,
      disabledReason: ap < 1 ? 'แรงกายไม่พอ' : undefined,
      icon: <Wind size={18} />,
      run: () => cultivateQi(state),
    });
  }
  if (candidates.length < 3 && gCharity.unlocked) {
    candidates.push({
      id: 'charity',
      label: 'ทำทานช่วยเหลือผู้ยากไร้',
      hint: 'สร้างกุศล เพิ่มธรรมะและเกียรติยศ',
      costAp: 1,
      costSilver: 1000,
      disabled: ap < 1 || state.silver < 1000,
      disabledReason: ap < 1 ? 'แรงกายไม่พอ' : state.silver < 1000 ? 'เงินไม่พอ' : undefined,
      icon: <HeartHandshake size={18} />,
      run: () => giveCharity(state, 1000),
    });
  }

  return candidates.slice(0, 3);
}

export const YearlyActionModal: React.FC<YearlyActionModalProps> = ({
  state,
  reducedMotion,
  onSelectAction,
  onSkip,
}) => {
  const { age } = state.character;
  const stageLabel = getLifeStageThaiLabel(age);
  const choices = buildChoices(state);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= choices.length) {
        const picked = choices[num - 1];
        if (picked && !picked.disabled) {
          e.preventDefault();
          onSelectAction(picked.run());
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, onSelectAction, onSkip]);

  return (
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yearly-action-title"
    >
      <div className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}>
        <div className="tm-row-between" style={{ marginBottom: '0.65rem' }}>
          <div className="tm-row">
            <SealBadge
              text={age <= 3 ? '幼' : '歲'}
              size={34}
              tone="jade"
              animate={!reducedMotion}
              reducedMotion={reducedMotion}
            />
            <div>
              <h2 id="yearly-action-title" style={{ margin: 0, fontSize: '1.08rem' }}>
                กิจกรรมประจำปี · {stageLabel}
              </h2>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                ปีที่ {state.dynasty.reignYear} · อายุ {age} ปี · แรงกาย {state.ap}/{state.maxAp}
              </div>
            </div>
          </div>
          <span className="tm-badge tm-badge-jade">เลือก 1 อย่าง</span>
        </div>

        <p style={{ margin: '0 0 0.7rem', fontSize: '0.9rem', lineHeight: 1.55 }} className="tm-muted">
          ในปีนี้เจ้าจะเลือกทำสิ่งใด? เลือกแล้วจะบันทึกผลและปิดหน้าต่างนี้ทันที
        </p>

        <div className="tm-event-choice-list">
          {choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              className="tm-event-choice-btn"
              disabled={choice.disabled}
              onClick={() => onSelectAction(choice.run())}
            >
              <div className="tm-row" style={{ alignItems: 'flex-start', width: '100%' }}>
                <span className="tm-choice-hotkey">{idx + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="tm-row" style={{ gap: '0.4rem', fontWeight: 700, fontSize: '0.93rem' }}>
                    {choice.icon}
                    <span>{choice.label}</span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.78rem', marginTop: '0.16rem' }}>
                    {choice.hint}
                  </div>
                  <div className="tm-row tm-wrap" style={{ gap: '0.32rem', marginTop: '0.32rem' }}>
                    <span className="tm-badge tm-badge-indigo">
                      <Zap size={11} />
                      ใช้ {choice.costAp} แรงกาย
                    </span>
                    {choice.costSilver !== undefined && choice.costSilver > 0 && (
                      <span className="tm-badge tm-badge-gold">
                        {formatCurrency(choice.costSilver, { compact: true })}
                      </span>
                    )}
                    {choice.disabled && choice.disabledReason && (
                      <span className="tm-badge tm-badge-cinnabar">{choice.disabledReason}</span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="tm-btn tm-btn-block"
          style={{ marginTop: '0.7rem' }}
          onClick={onSkip}
        >
          ข้ามปีนี้
        </button>
      </div>
    </div>
  );
};

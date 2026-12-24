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
  getActivityLimit,
  getActivityRemaining,
  getLifeStageThaiLabel,
  giveCharity,
  practiceMartial,
  studyBooks,
  type ActionResult,
  type ActivityLimitKey,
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
  limitKey: ActivityLimitKey;
  label: string;
  hint: string;
  costSilver?: number;
  disabled: boolean;
  disabledReason?: string;
  icon: React.ReactNode;
  run: () => ActionResult;
}

function makeQuotaInfo(state: GameState, key: ActivityLimitKey) {
  const remaining = getActivityRemaining(state, key);
  const limit = getActivityLimit(key);
  return { remaining, limit, exhausted: remaining <= 0 };
}

function buildChoices(state: GameState): YearlyChoice[] {
  const { age } = state.character;
  const candidates: YearlyChoice[] = [];

  if (age <= 3) {
    const qComfort = makeQuotaInfo(state, 'baby_comfort');
    const qSteps = makeQuotaInfo(state, 'baby_steps');
    candidates.push(
      {
        id: 'baby_comfort',
        limitKey: 'baby_comfort',
        label: 'ยิ้มอ้อนบิดามารดา',
        hint: 'วัยทารก · เพิ่มความกตัญญูและความเอ็นดู',
        disabled: qComfort.exhausted,
        disabledReason: qComfort.exhausted ? 'ครบปีนี้แล้ว' : undefined,
        icon: <Smile size={18} />,
        run: () => babyComfortParents(state),
      },
      {
        id: 'baby_steps',
        limitKey: 'baby_steps',
        label: 'หัดพูดและหัดเดิน',
        hint: 'วัยทารก · เพิ่มพลานามัยและปัญญา',
        disabled: qSteps.exhausted,
        disabledReason: qSteps.exhausted ? 'ครบปีนี้แล้ว' : undefined,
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
      const q = makeQuotaInfo(state, 'study_books');
      candidates.push({
        id: 'study',
        limitKey: 'study_books',
        label: 'อ่านตำราและคัดอักษร',
        hint: 'เสริมปัญญาเพื่อเตรียมสอบจอหงวน',
        disabled: q.exhausted,
        disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
        icon: <BookOpen size={18} />,
        run: () => studyBooks(state),
      });
    }
    if (gPlay.unlocked) {
      const q = makeQuotaInfo(state, 'child_play');
      candidates.push({
        id: 'play',
        limitKey: 'child_play',
        label: 'วิ่งเล่นในหมู่บ้าน',
        hint: 'เสริมพลานามัยและขวัญใจ',
        disabled: q.exhausted,
        disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
        icon: <Footprints size={18} />,
        run: () => childPlayVillage(state),
      });
    }
    if (gListen.unlocked) {
      const q = makeQuotaInfo(state, 'baby_steps');
      candidates.push({
        id: 'listen',
        limitKey: 'baby_steps',
        label: 'คัดลายมือและฟังนิทาน',
        hint: 'เพิ่มปัญญาและขวัญใจ',
        disabled: q.exhausted,
        disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
        icon: <BookOpen size={18} />,
        run: () => babyLearnSteps(state),
      });
    }
    if (candidates.length < 3) {
      const q = makeQuotaInfo(state, 'baby_comfort');
      candidates.push({
        id: 'comfort',
        limitKey: 'baby_comfort',
        label: 'อ้อนบิดามารดา',
        hint: 'เพิ่มความกตัญญูและความเอ็นดู',
        disabled: q.exhausted,
        disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
        icon: <Smile size={18} />,
        run: () => babyComfortParents(state),
      });
    }
    return candidates.slice(0, 3);
  }

  // Teen / Adult / Elder (12+)
  if (gStudy.unlocked) {
    const q = makeQuotaInfo(state, 'study_books');
    candidates.push({
      id: 'study',
      limitKey: 'study_books',
      label: 'อ่านตำราศึกษาวิชา',
      hint: 'เพิ่มปัญญาและเตรียมก้าวหน้าในราชสำนัก',
      disabled: q.exhausted,
      disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
      icon: <BookOpen size={18} />,
      run: () => studyBooks(state),
    });
  }
  if (gMartial.unlocked) {
    const q = makeQuotaInfo(state, 'practice_martial');
    candidates.push({
      id: 'martial',
      limitKey: 'practice_martial',
      label: 'ฝึกวรยุทธ์',
      hint: 'เพิ่มวรยุทธ์และพลานามัย',
      disabled: q.exhausted,
      disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
      icon: <Swords size={18} />,
      run: () => practiceMartial(state),
    });
  }
  if (gQi.unlocked) {
    const q = makeQuotaInfo(state, 'cultivate_qi');
    candidates.push({
      id: 'qi',
      limitKey: 'cultivate_qi',
      label: 'เดินลมปราณ',
      hint: 'บ่มเพาะตบะและฟื้นฟูขวัญใจ',
      disabled: q.exhausted,
      disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : undefined,
      icon: <Wind size={18} />,
      run: () => cultivateQi(state),
    });
  }
  if (candidates.length < 3 && gCharity.unlocked) {
    const q = makeQuotaInfo(state, 'charity');
    candidates.push({
      id: 'charity',
      limitKey: 'charity',
      label: 'ทำทานช่วยเหลือผู้ยากไร้',
      hint: 'สร้างกุศล เพิ่มธรรมะและเกียรติยศ',
      costSilver: 1000,
      disabled: q.exhausted || state.silver < 1000,
      disabledReason: q.exhausted ? 'ครบปีนี้แล้ว' : state.silver < 1000 ? 'เงินไม่พอ' : undefined,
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
              text={age <= 3 ? 'ทารก' : 'ปี'}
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
                ปีที่ {state.dynasty.reignYear} · อายุ {age} ปี
              </div>
            </div>
          </div>
          <span className="tm-badge tm-badge-jade">เลือก 1 อย่าง</span>
        </div>

        <p style={{ margin: '0 0 0.7rem', fontSize: '0.9rem', lineHeight: 1.55 }} className="tm-muted">
          ในปีนี้เจ้าจะเลือกทำสิ่งใด? เลือกแล้วจะบันทึกผลและปิดหน้าต่างนี้ทันที
        </p>

        <div className="tm-event-choice-list">
          {choices.map((choice, idx) => {
            const rem = getActivityRemaining(state, choice.limitKey);
            const lim = getActivityLimit(choice.limitKey);
            return (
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
                      <span className={`tm-badge ${rem > 0 ? 'tm-badge-indigo' : 'tm-badge-cinnabar'}`}>
                        <Zap size={11} />
                        {rem > 0 ? `เหลือ ${rem}/${lim}` : 'ครบปีนี้แล้ว'}
                      </span>
                      {choice.costSilver !== undefined && choice.costSilver > 0 && (
                        <span className="tm-badge tm-badge-gold">
                          {formatCurrency(choice.costSilver, { compact: true })}
                        </span>
                      )}
                      {choice.disabled && choice.disabledReason && choice.disabledReason !== 'ครบปีนี้แล้ว' && (
                        <span className="tm-badge tm-badge-cinnabar">{choice.disabledReason}</span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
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

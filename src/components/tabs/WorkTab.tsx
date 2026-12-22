import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Crown,
  Flame,
  Lock,
  ScrollText,
  Sparkles,
  Swords,
} from 'lucide-react';
import { CourtTab } from './CourtTab';
import { JianghuTab } from './JianghuTab';
import { EXAM_RANK_LABELS, QI_REALM_MAP, SECTS } from '../../data';
import { checkAgeGate, getLifeStageThaiLabel, type ActionResult } from '../../engine';
import type { GameState } from '../../types/game';

export interface WorkTabProps {
  state: GameState;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
}

type WorkSubView = 'hub' | 'court' | 'jianghu';

export const WorkTab: React.FC<WorkTabProps> = ({ state, reducedMotion, onAction }) => {
  const [subView, setSubView] = useState<WorkSubView>('hub');
  const { age } = state.character;
  const stageLabel = getLifeStageThaiLabel(age);

  const gExam = checkAgeGate(age, 'tongsheng_exam');
  const gCourt = checkAgeGate(age, 'court_politics');
  const gSect = checkAgeGate(age, 'join_sect');
  const gPalace = checkAgeGate(age, 'inner_palace');
  const gUnderworld = checkAgeGate(age, 'underworld');

  const sectName = state.jianghu.sectId ? SECTS[state.jianghu.sectId]?.name ?? 'สำนักยุทธ์' : null;
  const qiDef = QI_REALM_MAP[state.jianghu.qiRealm];
  const currentTitle =
    state.court.officeRank !== 0
      ? state.court.officeTitle
      : state.court.innerPalaceRank > 0
        ? state.court.innerPalaceTitle
        : sectName
          ? `ศิษย์${sectName}`
          : age <= 3
            ? 'ทารกในอ้อมกอดบิดามารดา'
            : age <= 11
              ? 'นักเรียนสำนักศึกษาหมู่บ้าน'
              : 'ราษฎรสามัญ';

  const currentProgress =
    state.court.officeRank !== 0
      ? Math.min(100, state.court.merit)
      : state.jianghu.sectId
        ? Math.min(100, state.jianghu.qiProgress)
        : Math.min(100, state.stats.intellect);

  if (subView === 'court') {
    return (
      <div className="tm-stack" style={{ gap: '0.55rem' }}>
        <button
          type="button"
          className="tm-btn tm-btn-sm"
          style={{ width: 'fit-content' }}
          onClick={() => setSubView('hub')}
        >
          <ArrowLeft size={15} />
          <span>กลับหน้ารวมการงาน</span>
        </button>
        <CourtTab state={state} onAction={onAction} />
      </div>
    );
  }

  if (subView === 'jianghu') {
    return (
      <div className="tm-stack" style={{ gap: '0.55rem' }}>
        <button
          type="button"
          className="tm-btn tm-btn-sm"
          style={{ width: 'fit-content' }}
          onClick={() => setSubView('hub')}
        >
          <ArrowLeft size={15} />
          <span>กลับหน้ารวมการงาน</span>
        </button>
        <JianghuTab state={state} reducedMotion={reducedMotion} onAction={onAction} />
      </div>
    );
  }

  return (
    <div className="tm-stack" style={{ gap: '0.2rem' }}>
      <h2 className="tm-oml-heading">การงานและวิถีชีวิต</h2>

      {/* Current Role (Screenshot #5 "ตอนนี้") */}
      <div className="tm-oml-section-label">ตอนนี้</div>
      <div className="tm-card" style={{ display: 'flex', alignItems: 'center', gap: '0.78rem' }}>
        <span className="tm-oml-icon tone-indigo">
          {state.court.officeRank !== 0 ? (
            <Crown size={22} />
          ) : state.jianghu.sectId ? (
            <Swords size={22} />
          ) : (
            <BookOpen size={22} />
          )}
        </span>
        <div className="tm-oml-body">
          <div className="tm-oml-title">{currentTitle}</div>
          <div className="tm-oml-sub">
            {stageLabel} · วุฒิ: {EXAM_RANK_LABELS[state.court.examRank].title} · ลมปราณ: {qiDef.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <span className="tm-badge" style={{ fontSize: '0.68rem' }}>ความก้าวหน้า</span>
            <div className="tm-stat-track" style={{ flex: 1 }}>
              <div
                className="tm-stat-fill"
                style={{ width: `${currentProgress}%`, background: 'var(--accent-gold)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* All Paths (Screenshot #5 "ทั้งหมด") */}
      <div className="tm-oml-section-label">ทั้งหมด</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!gExam.unlocked ? 'is-locked' : ''}`}
          disabled={!gExam.unlocked}
          onClick={() => setSubView('court')}
        >
          <span className={`tm-oml-icon ${gExam.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <ScrollText size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gExam.unlocked && <Lock size={14} />}
              <span>สอบเคอจวี่และไต่เต้าขุนนาง</span>
            </div>
            <div className="tm-oml-sub">
              {!gExam.unlocked ? gExam.reason : 'สอบถงเซิง → จิ้นซื่อ → จ้วงหยวน · พิจารณาคดีและขั้วอำนาจ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gCourt.unlocked ? 'is-locked' : ''}`}
          disabled={!gCourt.unlocked}
          onClick={() => setSubView('court')}
        >
          <span className={`tm-oml-icon ${gCourt.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Crown size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gCourt.unlocked && <Lock size={14} />}
              <span>การเมืองราชสำนัก &amp; ขั้วอำนาจ</span>
            </div>
            <div className="tm-oml-sub">
              {!gCourt.unlocked ? gCourt.reason : 'ถวายฎีกา เลือกฝ่าย ใส่ร้ายคู่ปรับ ติดสินบน'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        {state.character.gender === 'female' && (
          <button
            type="button"
            className={`tm-oml-row ${!gPalace.unlocked ? 'is-locked' : ''}`}
            disabled={!gPalace.unlocked}
            onClick={() => setSubView('court')}
          >
            <span className={`tm-oml-icon ${gPalace.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
              <Sparkles size={20} />
            </span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">
                {!gPalace.unlocked && <Lock size={14} />}
                <span>วังหลังและเส้นทางปลอมตัว</span>
              </div>
              <div className="tm-oml-sub">
                {!gPalace.unlocked ? gPalace.reason : 'คัดเลือกเข้าวังหลัง หรือปลอมตัวเป็นชายสอบเคอจวี่'}
              </div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        )}

        <button
          type="button"
          className={`tm-oml-row ${!gSect.unlocked ? 'is-locked' : ''}`}
          disabled={!gSect.unlocked}
          onClick={() => setSubView('jianghu')}
        >
          <span className={`tm-oml-icon ${gSect.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gSect.unlocked && <Lock size={14} />}
              <span>สำนักยุทธภพ &amp; เคล็ดวิชา</span>
            </div>
            <div className="tm-oml-sub">
              {!gSect.unlocked ? gSect.reason : 'เข้า 6 สำนักหลัก เรียน 19 เคล็ดวิชา ชำระหนี้แค้น'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gUnderworld.unlocked ? 'is-locked' : ''}`}
          disabled={!gUnderworld.unlocked}
          onClick={() => setSubView('court')}
        >
          <span className={`tm-oml-icon ${gUnderworld.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Flame size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gUnderworld.unlocked && <Lock size={14} />}
              <span>สายนอกคอก &amp; ก่อกบฏชิงแผ่นดิน</span>
            </div>
            <div className="tm-oml-sub">
              {!gUnderworld.unlocked ? gUnderworld.reason : 'โจรป่า สายลับ มือสังหาร พรรคกระยาจก ชูธงสถาปนาราชวงศ์'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>
    </div>
  );
};

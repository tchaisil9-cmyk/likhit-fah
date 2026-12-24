import React from 'react';
import {
  Baby,
  BookOpen,
  Briefcase,
  ChevronRight,
  Coffee,
  Coins,
  Compass,
  Crown,
  LogOut,
  Sparkles,
  Swords,
} from 'lucide-react';
import { CourtTab } from './CourtTab';
import { JianghuTab } from './JianghuTab';
import {
  CIVIL_RANKS,
  EXAM_RANK_LABELS,
  MILITARY_RANKS,
  QI_REALM_MAP,
  SECTS,
} from '../../data';
import {
  askRaiseAtOffice,
  COMMONER_JOBS,
  doCommonerJob,
  getActivityLimit,
  getActivityRemaining,
  getLifeStageThaiLabel,
  getWorkLevelInfo,
  launchCareerMinigame,
  resignOffice,
  slackOffAtOffice,
  workHardAtOffice,
  type ActionResult,
  type ActivityLimitKey,
  type CareerMinigameKind,
} from '../../engine';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface WorkTabProps {
  state: GameState;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
  onOpenTab?: (tab: 'life' | 'work' | 'wealth' | 'relations' | 'activities') => void;
}

function renderQuotaPill(state: GameState, key: ActivityLimitKey) {
  const rem = getActivityRemaining(state, key);
  const lim = getActivityLimit(key);
  return (
    <span className={`tm-quota-pill ${rem === 0 ? 'is-done' : ''}`}>
      {rem === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${rem}/${lim}`}
    </span>
  );
}

export const WorkTab: React.FC<WorkTabProps> = ({
  state,
  reducedMotion,
  onAction,
  onOpenTab,
}) => {
  const { age } = state.character;
  const stageLabel = getLifeStageThaiLabel(age);
  const sectName = state.jianghu.sectId ? SECTS[state.jianghu.sectId]?.name ?? 'สำนักยุทธ์' : null;
  const qiDef = QI_REALM_MAP[state.jianghu.qiRealm];
  const isOfficial = state.court.officeRank !== 0 || state.court.innerPalaceRank > 0;
  const hasOffice = state.court.officeRank !== 0;
  const hasSect = Boolean(state.jianghu.sectId);
  const hasPendingCase = Boolean(
    hasOffice && state.court.annualCase && !state.court.annualCaseResolved,
  );

  const rankList = state.court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
  const rankDef = hasOffice
    ? rankList.find((r) => r.rank === state.court.officeRank)
    : undefined;

  const currentTitle =
    hasOffice
      ? state.court.officeTitle
      : state.court.innerPalaceRank > 0
        ? state.court.innerPalaceTitle
        : sectName
          ? `ศิษย์${sectName}`
          : age <= 3
            ? 'ทารกในอ้อมกอดบิดามารดา'
            : age <= 11
              ? 'นักเรียนสำนักศึกษาหมู่บ้าน'
              : 'ราษฎรสามัญ (ยังไม่มีสังกัดอาชีพ)';

  const progressLabel =
    hasOffice
      ? 'ผลงานราชการ'
      : hasSect
        ? 'ความคืบหน้าลมปราณ'
        : 'ความพร้อมสอบ/ปัญญา';

  const currentProgress =
    hasOffice
      ? Math.min(100, state.court.merit)
      : hasSect
        ? Math.min(100, state.jianghu.qiProgress)
        : Math.min(100, state.stats.intellect);

  const remWorkHard = getActivityRemaining(state, 'work_hard');
  const remSlack = getActivityRemaining(state, 'work_slack');
  const remRaise = getActivityRemaining(state, 'work_raise');
  const remCareerMini = getActivityRemaining(state, 'career_minigame');
  const remCommonerJob = getActivityRemaining(state, 'commoner_job');
  const workInfo = getWorkLevelInfo(state.workXp);
  const workPct = Math.min(100, Math.round((workInfo.currentXp / Math.max(1, workInfo.nextThreshold)) * 100));

  const specialMinigame: { kind: CareerMinigameKind; label: string; desc: string } | null = hasOffice
    ? { kind: 'petition', label: 'งานพิเศษ: ตรวจฎีกาจับพิรุธ', desc: 'มินิเกม 3 ฉบับ · รับโบนัสเงินและ XP' }
    : hasSect
      ? { kind: 'meridian', label: 'งานพิเศษ: จุดชีพจรเดินลมปราณ', desc: 'มินิเกมจำลำดับ 3 รอบ · รับลมปราณและ XP' }
      : state.businesses.length > 0
        ? { kind: 'abacus', label: 'งานพิเศษ: ดีดลูกคิดทอนเงินเร็ว', desc: 'มินิเกมคิดเงิน 3 ข้อ · รับกำไรและ XP' }
        : state.underworld.role !== 'none'
          ? { kind: 'lockpick', label: 'งานพิเศษ: สะเดาะกลอนลับ', desc: 'มินิเกมรหัส 3 หลัก · รับทรัพย์และ XP' }
          : null;

  return (
    <div className="tm-stack" style={{ gap: '0.6rem' }}>
      <h2 className="tm-oml-heading">การงาน</h2>

      {/* Current Role Hero Card ("ตอนนี้") */}
      <div className="tm-oml-section-label">ตอนนี้</div>
      <div className="tm-card tm-work-hero-card">
        <span className="tm-oml-icon tone-indigo" style={{ width: 46, height: 46 }}>
          {isOfficial ? (
            <Crown size={22} />
          ) : hasSect ? (
            <Swords size={22} />
          ) : age <= 3 ? (
            <Baby size={22} />
          ) : (
            <BookOpen size={22} />
          )}
        </span>
        <div className="tm-oml-body">
          <div className="tm-oml-title" style={{ flexWrap: 'wrap' }}>
            <span>{currentTitle}</span>
            {(hasOffice || hasSect) && (
              <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>
                {workInfo.title}
              </span>
            )}
            {hasPendingCase && (
              <span className="tm-badge tm-badge-cinnabar" style={{ fontSize: '0.66rem' }}>
                มีคดีรอตัดสิน!
              </span>
            )}
          </div>
          <div className="tm-oml-sub">
            {hasOffice
              ? `${state.court.officeRank === -1 ? 'ยอดขุนนาง' : `ขั้น ${state.court.officeRank}/9`} · ทำมา ${state.court.yearsInOffice} ปี${rankDef ? ` · เบี้ยหวัด ${formatCurrency(rankDef.yearlySalary, { compact: true })}/ปี` : ''}`
              : `${stageLabel} · วุฒิ: ${EXAM_RANK_LABELS[state.court.examRank].title} · ปราณ: ${qiDef.name}`}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 7 }}>
            <span className="tm-badge" style={{ fontSize: '0.66rem', whiteSpace: 'nowrap' }}>
              {progressLabel} {currentProgress}%
            </span>
            <div className="tm-stat-track" style={{ flex: 1 }}>
              <div
                className="tm-stat-fill"
                style={{ width: `${currentProgress}%`, background: 'var(--accent-gold)' }}
              />
            </div>
          </div>
          {(hasOffice || hasSect) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
              <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.64rem', whiteSpace: 'nowrap' }}>
                XP {workInfo.currentXp}/{workInfo.nextThreshold}
              </span>
              <div className="tm-stat-track" style={{ flex: 1, height: 5 }}>
                <div
                  className="tm-stat-fill"
                  style={{ width: `${workPct}%`, background: 'var(--accent-jade)' }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Standalone career special minigame for merchants (abacus) & underworld (lockpick) */}
      {!(hasOffice || hasSect) && specialMinigame && (
        <>
          <div className="tm-oml-section-label">งานพิเศษประจำเส้นทาง</div>
          <div className="tm-oml-list">
            <button
              type="button"
              className={`tm-oml-row ${remCareerMini <= 0 ? 'is-locked' : ''}`}
              disabled={remCareerMini <= 0}
              onClick={() => onAction(launchCareerMinigame(state, specialMinigame.kind))}
            >
              <span className="tm-oml-icon tone-indigo"><Sparkles size={19} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>{specialMinigame.label}</span>
                  {renderQuotaPill(state, 'career_minigame')}
                </div>
                <div className="tm-oml-sub">{specialMinigame.desc}</div>
              </div>
              <ChevronRight size={17} className="tm-oml-chevron" />
            </button>
          </div>
        </>
      )}

      {/* Daily Position Actions ("ทำอะไรที่ตำแหน่ง") */}
      {(hasOffice || hasSect) && (
        <>
          <div className="tm-oml-section-label">ทำอะไรที่ตำแหน่ง</div>
          <div className="tm-oml-list">
            <button
              type="button"
              className={`tm-oml-row ${remWorkHard <= 0 ? 'is-locked' : ''}`}
              disabled={remWorkHard <= 0}
              onClick={() => onAction(workHardAtOffice(state))}
            >
              <span className="tm-oml-icon tone-jade"><Briefcase size={19} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>{hasOffice ? 'ตั้งใจรับราชการ' : 'ทุ่มเทภารกิจสำนัก'}</span>
                  {renderQuotaPill(state, 'work_hard')}
                </div>
                <div className="tm-oml-sub">
                  {hasOffice ? 'เพิ่มผลงาน เกียรติยศ และรางวัลพิเศษ' : 'เพิ่มความคืบหน้าลมปราณและชื่อเสียงยุทธภพ'}
                </div>
              </div>
              <ChevronRight size={17} className="tm-oml-chevron" />
            </button>

            {specialMinigame && (
              <button
                type="button"
                className={`tm-oml-row ${remCareerMini <= 0 ? 'is-locked' : ''}`}
                disabled={remCareerMini <= 0}
                onClick={() => onAction(launchCareerMinigame(state, specialMinigame.kind))}
              >
                <span className="tm-oml-icon tone-indigo"><Sparkles size={19} /></span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title">
                    <span>{specialMinigame.label}</span>
                    {renderQuotaPill(state, 'career_minigame')}
                  </div>
                  <div className="tm-oml-sub">{specialMinigame.desc}</div>
                </div>
                <ChevronRight size={17} className="tm-oml-chevron" />
              </button>
            )}

            <button
              type="button"
              className={`tm-oml-row ${remSlack <= 0 ? 'is-locked' : ''}`}
              disabled={remSlack <= 0}
              onClick={() => onAction(slackOffAtOffice(state))}
            >
              <span className="tm-oml-icon tone-gold"><Coffee size={19} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>แอบอู้พักผ่อน</span>
                  {renderQuotaPill(state, 'work_slack')}
                </div>
                <div className="tm-oml-sub">ฟื้นขวัญกำลังใจ +8 แต่เสี่ยงถูกจับได้</div>
              </div>
              <ChevronRight size={17} className="tm-oml-chevron" />
            </button>

            {hasOffice && (
              <>
                <button
                  type="button"
                  className={`tm-oml-row ${remRaise <= 0 ? 'is-locked' : ''}`}
                  disabled={remRaise <= 0}
                  onClick={() => onAction(askRaiseAtOffice(state))}
                >
                  <span className="tm-oml-icon tone-gold"><Coins size={19} /></span>
                  <div className="tm-oml-body">
                    <div className="tm-oml-title">
                      <span>ทูลขอเพิ่มเบี้ยหวัด</span>
                      {renderQuotaPill(state, 'work_raise')}
                    </div>
                    <div className="tm-oml-sub">ขึ้นกับความโปรดปรานและผลงานราชการ</div>
                  </div>
                  <ChevronRight size={17} className="tm-oml-chevron" />
                </button>

                <button
                  type="button"
                  className="tm-oml-row"
                  onClick={() => onAction(resignOffice(state))}
                >
                  <span className="tm-oml-icon tone-cinnabar"><LogOut size={19} /></span>
                  <div className="tm-oml-body">
                    <div className="tm-oml-title">ลาออกจากตำแหน่ง</div>
                    <div className="tm-oml-sub">ถวายคืนตราประจำตำแหน่ง กลับคืนสู่สามัญชน</div>
                  </div>
                  <ChevronRight size={17} className="tm-oml-chevron" />
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Commoner Day-Labor Jobs (age 14+, 0 silver entry, shared quota 2/yr) */}
      {age >= 14 && (
        <>
          <div className="tm-row-between" style={{ marginTop: '0.15rem' }}>
            <div className="tm-oml-section-label" style={{ margin: 0 }}>
              งานรับจ้างสามัญชน (ลงทุน 0 อีแปะ)
            </div>
            {renderQuotaPill(state, 'commoner_job')}
          </div>
          <div className="tm-oml-list">
            {COMMONER_JOBS.map((job) => (
              <button
                key={job.id}
                type="button"
                className={`tm-oml-row ${remCommonerJob <= 0 ? 'is-locked' : ''}`}
                disabled={remCommonerJob <= 0}
                onClick={() => onAction(doCommonerJob(state, job.id))}
              >
                <span className="tm-oml-icon tone-gold">
                  <Coins size={19} />
                </span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title">
                    <span>{job.name}</span>
                    <span className="tm-badge" style={{ fontSize: '0.64rem' }}>
                      {job.basePayMin}–{job.basePayMax} อีแปะ
                    </span>
                  </div>
                  <div className="tm-oml-sub">{job.description}</div>
                </div>
                <ChevronRight size={17} className="tm-oml-chevron" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Full career panel OR prompt to pick a path in ActivitiesTab */}
      {isOfficial ? (
        <CourtTab state={state} onAction={onAction} />
      ) : hasSect ? (
        <JianghuTab state={state} reducedMotion={reducedMotion} onAction={onAction} />
      ) : (
        <div className="tm-card tm-stack" style={{ textAlign: 'center', padding: '1.15rem 1rem', gap: '0.6rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
            {age <= 3
              ? 'ยังอยู่ในวัยทารก'
              : age <= 11
                ? 'ยังอยู่ในวัยร่ำเรียนเบื้องต้น'
                : 'ยังไม่ได้เลือกสังกัดอาชีพ'}
          </div>
          <div className="tm-muted" style={{ fontSize: '0.84rem', lineHeight: 1.55 }}>
            {age <= 11
              ? 'สามารถฝึกฝนพื้นฐานและอ่านตำราได้ในแท็บกิจกรรม เมื่ออายุถึงเกณฑ์จึงจะเปิดเส้นทางขุนนาง สำนักยุทธ์ และนอกคอก'
              : 'เลือกเส้นทางชีวิตของคุณได้ ทั้งสอบเคอจวี่ ราชสำนัก วังหลัง สำนักยุทธภพ หรือสายนอกคอกในแท็บกิจกรรม'}
          </div>
          {onOpenTab && (
            <button
              type="button"
              className="tm-btn tm-btn-primary tm-btn-block"
              onClick={() => onOpenTab('activities')}
            >
              <Compass size={16} />
              <span>ไปเลือกเส้นทางในแท็บกิจกรรม</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

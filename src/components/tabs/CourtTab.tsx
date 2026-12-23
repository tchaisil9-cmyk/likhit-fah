import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Gavel,
  Info,
  ScrollText,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  CIVIL_RANKS,
  COURT_FACTIONS,
  EXAM_RANK_LABELS,
  INNER_PALACE_RANKS,
  MILITARY_RANKS,
} from '../../data';
import {
  bribeOfficials,
  clearBounty,
  disguiseAsMale,
  enterInnerPalace,
  establishPlayerDynasty,
  frameRivalInCourt,
  gatherSupplies,
  getActivityLimit,
  getActivityRemaining,
  joinUnderworld,
  launchRebellionStage,
  recruitFollowers,
  removeDisguise,
  resolveAnnualCourtCase,
  startImperialExam,
  submitMemorial,
  takeFactionSide,
  winPeopleSupport,
  type ActionResult,
} from '../../engine';
import type { CourtFaction, GameState, UnderworldState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export type CourtSectionFilter = 'all' | 'exam' | 'politics' | 'palace' | 'underworld';

export interface CourtTabProps {
  state: GameState;
  onAction: (result: ActionResult) => void;
  sectionFilter?: CourtSectionFilter;
}

const UNDERWORLD_ROLES: { id: UnderworldState['role']; label: string; desc: string }[] = [
  { id: 'bandit', label: 'โจรป่าค่ายภูเขา', desc: 'ปล้นชิงคาราวาน สะสมกองกำลัง' },
  { id: 'spy', label: 'สายลับเงาวัง', desc: 'สืบข่าวราชสำนัก หาจุดอ่อนขุนนาง' },
  { id: 'assassin', label: 'มือสังหารเงาจันทร์', desc: 'รับจ้างปลิดชีพเป้าหมายลับ' },
  { id: 'beggar_guild', label: 'พรรคกระยาจก', desc: 'หูตาครอบคลุมทุกตรอกซอกซอย' },
  { id: 'rebel_leader', label: 'ผู้นำกบฏชิงแผ่นดิน', desc: 'ชูธงโค่นล้มราชวงศ์เก่า' },
];

const REBELLION_STAGE_LABELS: Record<UnderworldState['rebellionStage'], string> = {
  dormant: 'ยังซุ่มซ่อน',
  whispering: 'ปลุกระดมลับ',
  uprising: 'ชูธงก่อกบฏทั่วแคว้น',
  siege: 'ยกทัพล้อมเมืองหลวง',
  crowned: 'ปราบดาภิเษกครองแผ่นดิน',
};

const REBELLION_STEP_ORDER: { id: UnderworldState['rebellionStage']; shortLabel: string }[] = [
  { id: 'dormant', shortLabel: 'ซุ่มซ่อน' },
  { id: 'whispering', shortLabel: 'ปลุกระดม' },
  { id: 'uprising', shortLabel: 'ชูธงกบฏ' },
  { id: 'siege', shortLabel: 'ล้อมวัง' },
  { id: 'crowned', shortLabel: 'ปราบดาภิเษก' },
];

function getExamStageLevel(rank: GameState['court']['examRank']): number {
  switch (rank) {
    case 'xiucai':
      return 1;
    case 'juren':
      return 2;
    case 'jinshi':
    case 'tanhua':
    case 'bangyan':
    case 'zhuangyuan':
      return 3;
    default:
      return 0;
  }
}

export const CourtTab: React.FC<CourtTabProps> = ({
  state,
  onAction,
  sectionFilter = 'all',
}) => {
  const { court, character, underworld, dynasty } = state;
  const examMeta = EXAM_RANK_LABELS[court.examRank];
  const examLevel = getExamStageLevel(court.examRank);
  const factionList = Object.keys(COURT_FACTIONS) as CourtFaction[];
  const [showRankTable, setShowRankTable] = useState(false);
  const [rankTableTrack, setRankTableTrack] = useState<'civil' | 'military' | 'palace'>(
    court.track === 'military' ? 'military' : 'civil',
  );
  const [showRebelGuide, setShowRebelGuide] = useState(false);

  const currentRankList = court.track === 'military' ? MILITARY_RANKS : CIVIL_RANKS;
  const currentRankDef =
    court.officeRank !== 0 ? currentRankList.find((r) => r.rank === court.officeRank) : undefined;
  const currentPalaceDef =
    court.innerPalaceRank >= 1 ? INNER_PALACE_RANKS[court.innerPalaceRank] : undefined;
  const annualStipend =
    (currentRankDef?.yearlySalary ?? 0) + (currentPalaceDef?.yearlyAllowance ?? 0);

  const showStatus = sectionFilter !== 'underworld';
  const showPalace = sectionFilter === 'all' || sectionFilter === 'palace';
  const showExam = sectionFilter === 'all' || sectionFilter === 'exam';
  const showPolitics = sectionFilter === 'all' || sectionFilter === 'politics';
  const showUnderworld = sectionFilter === 'all' || sectionFilter === 'underworld';

  const remPalace = getActivityRemaining(state, 'inner_palace');
  const limPalace = getActivityLimit('inner_palace');
  const remExam = getActivityRemaining(state, 'exam');
  const remMemorial = getActivityRemaining(state, 'memorial');
  const limMemorial = getActivityLimit('memorial');
  const remFrame = getActivityRemaining(state, 'frame_rival');
  const limFrame = getActivityLimit('frame_rival');
  const remBribe = getActivityRemaining(state, 'bribe');
  const remUnderworld = getActivityRemaining(state, 'underworld_action');
  const remRecruit = getActivityRemaining(state, 'recruit_followers');
  const limRecruit = getActivityLimit('recruit_followers');
  const remSupplies = getActivityRemaining(state, 'gather_supplies');
  const limSupplies = getActivityLimit('gather_supplies');
  const remSupport = getActivityRemaining(state, 'win_support');
  const limSupport = getActivityLimit('win_support');
  const remRebellion = getActivityRemaining(state, 'launch_rebellion');

  return (
    <div className="tm-stack" style={{ gap: '0.75rem' }}>
      {/* Current Court Status */}
      {showStatus && (
        <div className="tm-card tm-card-gold">
          <div className="tm-section-header">
            <h3 className="tm-section-title">
              <Crown size={16} />
              <span>ราชสำนักและตำแหน่งขุนนาง</span>
            </h3>
            <span className="tm-badge tm-badge-gold">
              ความโปรดปราน {court.emperorFavor}%
            </span>
          </div>

          <div className="tm-row-between" style={{ marginBottom: '0.35rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {court.officeTitle || 'ราษฎรสามัญ'}
              </div>
              <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                วุฒิเคอจวี่: {examMeta.title} · ผลงานราชการ: {court.merit} · มลทินสินบน: {court.corruption}%
              </div>
              {annualStipend > 0 && (
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-jade)', marginTop: 2 }}>
                  ค่าตำแหน่ง / เบี้ยหวัดประจำปี: {formatCurrency(annualStipend, { compact: true })}/ปี
                </div>
              )}
            </div>
            {court.officeRank !== 0 && (
              <span className="tm-badge tm-badge-indigo">
                {court.officeRank === -1 ? 'ยอดขุนนาง' : `ขั้น ${court.officeRank}`}
              </span>
            )}
          </div>

          {(court.executionWarning || court.underInvestigation || court.investigationRisk >= 45) && (
            <div className="tm-warning-banner" style={{ marginTop: '0.45rem' }}>
              <div className="tm-warning-title">
                <ShieldAlert size={15} />
                <span>
                  {court.executionWarning
                    ? 'ราชโองการประหารจ่อคอ!'
                    : `ความเสี่ยงถูกสอบสวน ${court.investigationRisk}%`}
                </span>
              </div>
              <div className="tm-warning-remedy">
                จ่ายสินบนปิดปากเพื่อลดความเสี่ยงคดีความและปลดคำสั่งจับกุม
              </div>
            </div>
          )}
        </div>
      )}

      {/* Female Inner Palace / Disguise as Male */}
      {showPalace && character.gender === 'female' && (
        <div className="tm-card">
          <div className="tm-section-header">
            <h3 className="tm-section-title">
              <Sparkles size={16} />
              <span>เส้นทางสตรี: วังหลัง & ปลอมตัวเป็นชาย</span>
            </h3>
            {court.disguisedAsMale && (
              <span className="tm-badge tm-badge-cinnabar">
                เสี่ยงความลับแตก {court.disguiseRisk}%
              </span>
            )}
          </div>

          <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            {court.disguisedAsMale
              ? 'บัดนี้เจ้ารวบผมสวมชุดบัณฑิตชาย สามารถเข้าสอบเคอจวี่และขึ้นเป็นขุนนางได้ ทว่าหากความลับแตกอาจต้องโทษทัณฑ์!'
              : court.innerPalaceRank >= 1
                ? `ตำแหน่งปัจจุบัน: ${INNER_PALACE_RANKS[court.innerPalaceRank]?.title ?? court.innerPalaceTitle}`
                : 'สตรีสามารถเลือกเข้าวังหลังเพื่อไต่เต้าสู่ตำแหน่งฮองเฮา หรือปลอมตัวเป็นชายเข้าสอบเคอจวี่ได้'}
          </div>

          <div className="tm-row tm-wrap" style={{ gap: '0.45rem' }}>
            {!court.disguisedAsMale && (
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-gold"
                disabled={remPalace <= 0 || character.age < 14 || court.innerPalaceRank >= 4}
                onClick={() => onAction(enterInnerPalace(state))}
              >
                {court.innerPalaceRank === 0
                  ? `เข้าคัดเลือกนางกำนัลวังหลัง (${remPalace > 0 ? `เหลือ ${remPalace}/${limPalace}` : 'ครบปีนี้แล้ว'})`
                  : `ชิงความโปรดปรานเลื่อนขั้น (${remPalace > 0 ? `เหลือ ${remPalace}/${limPalace}` : 'ครบปีนี้แล้ว'})`}
              </button>
            )}

            {court.innerPalaceRank === 0 && !court.disguisedAsMale && (
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-primary"
                onClick={() => onAction(disguiseAsMale(state))}
              >
                <UserCheck size={14} />
                ปลอมตัวเป็นชายเพื่อเข้าสอบ
              </button>
            )}

            {court.disguisedAsMale && (
              <button
                type="button"
                className="tm-btn tm-btn-sm"
                onClick={() => onAction(removeDisguise(state))}
              >
                คืนสู่โฉมสตรีที่แท้จริง
              </button>
            )}
          </div>
        </div>
      )}

      {/* Imperial Exams */}
      {showExam && (
        <>
          <div className="tm-card">
            <div className="tm-section-header">
              <h3 className="tm-section-title">
                <ScrollText size={16} />
                <span>สนามสอบเคอจวี่ (เรียง 3 ขั้น · ข้อสอบ 5 ข้อ)</span>
              </h3>
              {court.lastExamYear === dynasty.yearNumber && (
                <span className="tm-badge">ปีนี้เข้าสอบแล้ว</span>
              )}
            </div>

            {/* Exam progression stepper */}
            <div className="tm-exam-stepper" aria-label="ลำดับขั้นการสอบเคอจวี่">
              {[
                { lv: 1, num: '1', name: 'ระดับอำเภอ', rank: 'ซิ่วไฉ' },
                { lv: 2, num: '2', name: 'ระดับมณฑล', rank: 'จวี่เหริน' },
                { lv: 3, num: '3', name: 'หน้าพระพักตร์', rank: 'จิ้นซื่อ/จอหงวน' },
              ].map((step) => {
                const passed = examLevel >= step.lv;
                const isNext = examLevel + 1 === step.lv;
                return (
                  <div
                    key={step.lv}
                    className={`tm-exam-step ${passed ? 'is-passed' : ''} ${isNext ? 'is-next' : ''}`}
                  >
                    <div className="tm-exam-step-head">
                      {passed ? <CheckCircle2 size={13} /> : <span>{step.num}</span>}
                      <strong>{step.name}</strong>
                    </div>
                    <span className="tm-exam-step-sub">
                      {passed ? `ผ่านแล้ว (${step.rank})` : step.rank}
                    </span>
                  </div>
                );
              })}
            </div>

            {character.gender === 'female' && !court.disguisedAsMale && (
              <div className="tm-warning-banner" style={{ marginBottom: '0.5rem' }}>
                <div className="tm-warning-remedy">
                  สตรีไม่สามารถเข้าสอบเคอจวี่ได้โดยตรง — โปรดปลอมตัวเป็นชายก่อนในเมนู「วังหลังและเส้นทางปลอมตัว」
                </div>
              </div>
            )}

            {examLevel >= 3 ? (
              <div
                style={{
                  padding: '0.68rem 0.8rem',
                  borderRadius: 12,
                  background: 'rgba(31, 122, 88, 0.1)',
                  border: '1px solid rgba(31, 122, 88, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: 'var(--accent-jade)',
                }}
              >
                <CheckCircle2 size={18} />
                <span>สอบผ่านครบทั้ง 3 ขั้นแล้ว! (วุฒิสูงสุด: {examMeta.title})</span>
              </div>
            ) : (
              <div className="tm-action-grid">
                {examLevel < 1 && (
                  <button
                    type="button"
                    className="tm-action-card"
                    disabled={remExam <= 0 || character.age < 12 || court.lastExamYear === dynasty.yearNumber}
                    onClick={() => onAction(startImperialExam(state, 'county'))}
                  >
                    <span className="tm-action-card-title">1. สอบระดับอำเภอ</span>
                    <span className="tm-action-card-meta">ซิ่วไฉ · ผ่าน 3/5 ข้อ · 6 เงิน</span>
                  </button>
                )}
                {examLevel < 2 && (() => {
                  const lockedByCounty = examLevel < 1;
                  return (
                    <button
                      type="button"
                      className={`tm-action-card ${lockedByCounty ? 'is-locked' : ''}`}
                      disabled={
                        lockedByCounty ||
                        remExam <= 0 ||
                        character.age < 14 ||
                        court.lastExamYear === dynasty.yearNumber
                      }
                      onClick={() => onAction(startImperialExam(state, 'provincial'))}
                    >
                      <span className="tm-action-card-title">2. สอบระดับมณฑล</span>
                      <span className="tm-action-card-meta">
                        {lockedByCounty
                          ? 'ต้องสอบระดับอำเภอให้ผ่านก่อน'
                          : 'จวี่เหริน · บรรจุขั้น 9 · 1.5 ทอง'}
                      </span>
                    </button>
                  );
                })()}
                {examLevel < 3 && (() => {
                  const lockedByCounty = examLevel < 1;
                  const lockedByProvincial = examLevel < 2;
                  return (
                    <button
                      type="button"
                      className={`tm-action-card ${lockedByProvincial ? 'is-locked' : ''}`}
                      disabled={
                        lockedByProvincial ||
                        remExam <= 0 ||
                        character.age < 16 ||
                        court.lastExamYear === dynasty.yearNumber
                      }
                      onClick={() => onAction(startImperialExam(state, 'palace'))}
                    >
                      <span className="tm-action-card-title">3. สอบหน้าพระพักตร์</span>
                      <span className="tm-action-card-meta">
                        {lockedByCounty
                          ? 'ต้องสอบระดับอำเภอให้ผ่านก่อน'
                          : lockedByProvincial
                            ? 'ต้องสอบระดับมณฑลให้ผ่านก่อน'
                            : 'จิ้นซื่อ/จอหงวน · ขั้น 6–7 · สูงสุด 4.5 ทอง'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Collapsible Official Rank & Yearly Salary Ladder */}
          <div className="tm-card">
            <button
              type="button"
              className="tm-disclosure-btn"
              onClick={() => setShowRankTable((v) => !v)}
              aria-expanded={showRankTable}
            >
              <span className="tm-row" style={{ gap: '0.45rem' }}>
                <Crown size={16} />
                <strong>ทำเนียบตำแหน่ง &amp; เบี้ยหวัดประจำปี</strong>
              </span>
              {showRankTable ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {showRankTable && (
              <div className="tm-stack" style={{ gap: '0.5rem', marginTop: '0.6rem' }}>
                <div className="tm-option-pills">
                  <button
                    type="button"
                    className={`tm-pill-btn ${rankTableTrack === 'civil' ? 'active' : ''}`}
                    onClick={() => setRankTableTrack('civil')}
                  >
                    ฝ่ายบุ๋น (10 ขั้น)
                  </button>
                  <button
                    type="button"
                    className={`tm-pill-btn ${rankTableTrack === 'military' ? 'active' : ''}`}
                    onClick={() => setRankTableTrack('military')}
                  >
                    ฝ่ายบู๊ (10 ขั้น)
                  </button>
                  {character.gender === 'female' && (
                    <button
                      type="button"
                      className={`tm-pill-btn ${rankTableTrack === 'palace' ? 'active' : ''}`}
                      onClick={() => setRankTableTrack('palace')}
                    >
                      วังหลัง (4 ขั้น)
                    </button>
                  )}
                </div>

                <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                  ระบบจ่ายเบี้ยหวัดเข้ากระเป๋าให้อัตโนมัติทุกครั้งที่อายุเพิ่ม 1 ปี (ตามขั้นยศที่ถืออยู่)
                </div>

                <div className="tm-stack" style={{ gap: '0.28rem' }}>
                  {rankTableTrack === 'palace'
                    ? INNER_PALACE_RANKS.filter((r) => r.rank >= 1).map((r) => {
                        const isCurrent = court.innerPalaceRank === r.rank;
                        return (
                          <div
                            key={r.rank}
                            className={`tm-rank-table-row ${isCurrent ? 'is-current' : ''}`}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                {r.title} {isCurrent && <span className="tm-badge tm-badge-jade">ยศปัจจุบัน</span>}
                              </div>
                              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                                ความโปรดปรานที่ต้องใช้ {r.favorReq}%
                              </div>
                            </div>
                            <span className="tm-rank-salary">
                              {formatCurrency(r.yearlyAllowance, { compact: true })}/ปี
                            </span>
                          </div>
                        );
                      })
                    : (rankTableTrack === 'military' ? MILITARY_RANKS : CIVIL_RANKS).map((r) => {
                        const isCurrent =
                          court.officeRank === r.rank &&
                          ((rankTableTrack === 'military' && court.track === 'military') ||
                            (rankTableTrack === 'civil' && court.track !== 'military'));
                        return (
                          <div
                            key={r.rank}
                            className={`tm-rank-table-row ${isCurrent ? 'is-current' : ''}`}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                                {r.title} {isCurrent && <span className="tm-badge tm-badge-jade">ยศปัจจุบัน</span>}
                              </div>
                              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                                ผลงานขั้นต่ำ {r.requiredMerit}
                              </div>
                            </div>
                            <span className="tm-rank-salary">
                              {formatCurrency(r.yearlySalary, { compact: true })}/ปี
                            </span>
                          </div>
                        );
                      })}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Annual Court Case */}
      {showPolitics && court.annualCase && !court.annualCaseResolved && (
        <div className="tm-card tm-card-gold">
          <div className="tm-section-header">
            <h3 className="tm-section-title">
              <Gavel size={16} />
              <span>คดีความประจำปี: {court.annualCase.title}</span>
            </h3>
            <span className="tm-badge tm-badge-cinnabar">รอพิจารณา</span>
          </div>
          <p style={{ margin: '0 0 0.55rem', fontSize: '0.86rem' }}>{court.annualCase.summary}</p>
          <div className="tm-stack" style={{ gap: '0.4rem' }}>
            {court.annualCase.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="tm-event-choice-btn"
                onClick={() => onAction(resolveAnnualCourtCase(state, opt.id))}
              >
                <strong style={{ fontSize: '0.86rem' }}>{opt.label}</strong>
                <span className="tm-muted" style={{ fontSize: '0.76rem' }}>{opt.flavor}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Official Actions & Factions */}
      {showPolitics && (
        <div className="tm-card">
          <div className="tm-section-header">
            <h3 className="tm-section-title">การเมืองและขั้วอำนาจ</h3>
          </div>
          {court.officeRank === 0 && (
            <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>
              ยังมิได้รับตำแหน่งขุนนาง — เข้าสอบเคอจวี่เพื่อบรรจุรับราชการก่อน จึงจะถวายฎีกา ใส่ร้ายคู่ปรับ และเลือกขั้วอำนาจได้
            </div>
          )}
          <div className="tm-action-grid" style={{ marginBottom: '0.6rem' }}>
            <button
              type="button"
              className="tm-action-card"
              disabled={court.officeRank === 0 || remMemorial <= 0}
              onClick={() => onAction(submitMemorial(state))}
            >
              <span className="tm-action-card-title">ถวายฎีกา</span>
              <span className="tm-action-card-meta">
                {remMemorial > 0 ? `เหลือ ${remMemorial}/${limMemorial}` : 'ครบปีนี้แล้ว'} · เพิ่มผลงาน
              </span>
            </button>
            <button
              type="button"
              className="tm-action-card"
              disabled={court.officeRank === 0 || remFrame <= 0}
              onClick={() => onAction(frameRivalInCourt(state))}
            >
              <span className="tm-action-card-title">ใส่ร้ายศัตรูการเมือง</span>
              <span className="tm-action-card-meta">
                {remFrame > 0 ? `เหลือ ${remFrame}/${limFrame}` : 'ครบปีนี้แล้ว'} · เสี่ยงถูกสอบสวน · -กรรม
              </span>
            </button>
            <button
              type="button"
              className="tm-action-card"
              disabled={remBribe <= 0 || state.silver < 5000}
              onClick={() => onAction(bribeOfficials(state, 5000))}
            >
              <span className="tm-action-card-title">ติดสินบนปิดปาก</span>
              <span className="tm-action-card-meta">
                {remBribe > 0 ? formatCurrency(5000, { compact: true }) : 'ครบปีนี้แล้ว'} · ลดเสี่ยงคดี/ปลอมตัว
              </span>
            </button>
            <button
              type="button"
              className="tm-action-card"
              disabled={remBribe <= 0 || state.silver < 25000 || !court.executionWarning}
              onClick={() => onAction(bribeOfficials(state, 25000))}
            >
              <span className="tm-action-card-title">ติดสินบนใหญ่ล้างโทษประหาร</span>
              <span className="tm-action-card-meta">
                {remBribe > 0 ? formatCurrency(25000, { compact: true }) : 'ครบปีนี้แล้ว'}
              </span>
            </button>
          </div>

          <div className="tm-muted" style={{ fontSize: '0.78rem', marginBottom: '0.32rem' }}>
            เลือกขั้วอำนาจในท้องพระโรง:
          </div>
          <div className="tm-option-pills">
            {factionList.map((fid) => {
              const f = COURT_FACTIONS[fid];
              return (
                <button
                  key={fid}
                  type="button"
                  disabled={court.officeRank === 0}
                  className={`tm-pill-btn ${court.faction === fid ? 'active' : ''}`}
                  onClick={() => onAction(takeFactionSide(state, fid))}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Underworld & Rebellion */}
      {showUnderworld && (
        <div className="tm-card" style={{ borderColor: 'var(--danger-border)' }}>
          <div className="tm-section-header">
            <h3 className="tm-section-title" style={{ color: 'var(--accent-cinnabar)' }}>
              <Flame size={16} />
              <span>สายนอกคอกและก่อกบฏชิงแผ่นดิน</span>
            </h3>
            <span className="tm-badge tm-badge-cinnabar">
              {REBELLION_STAGE_LABELS[underworld.rebellionStage]}
            </span>
          </div>

          <div className="tm-row tm-wrap" style={{ gap: '0.35rem', marginBottom: '0.5rem' }}>
            <span className="tm-badge">กำลังพล {underworld.followers}</span>
            <span className="tm-badge">เสบียง {underworld.supplies}</span>
            <span className="tm-badge tm-badge-jade">ใจราษฎร {underworld.peopleSupport}%</span>
            <span className="tm-badge tm-badge-cinnabar">ความคืบหน้ากบฏ {underworld.rebellionProgress}%</span>
            {underworld.bounty > 0 && (
              <span className="tm-badge tm-badge-cinnabar">
                ค่าหัว {formatCurrency(underworld.bounty, { compact: true })}
              </span>
            )}
          </div>

          {/* Collapsible compact guide explaining what rebellion is & its rewards */}
          <div
            style={{
              marginBottom: '0.55rem',
              border: '1px solid var(--border-subtle)',
              borderRadius: 12,
              background: 'var(--bg-surface-muted)',
              padding: '0.45rem 0.65rem',
            }}
          >
            <button
              type="button"
              className="tm-disclosure-btn"
              onClick={() => setShowRebelGuide((v) => !v)}
              aria-expanded={showRebelGuide}
            >
              <span className="tm-row" style={{ gap: '0.38rem', fontSize: '0.8rem', fontWeight: 700 }}>
                <Info size={15} />
                <span>สายนี้คืออะไร &amp; ชิงแผ่นดินแล้วได้อะไร?</span>
              </span>
              {showRebelGuide ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showRebelGuide && (
              <div className="tm-stack" style={{ gap: '0.45rem', marginTop: '0.5rem', fontSize: '0.78rem' }}>
                <div className="tm-muted">
                  เป็นเส้นทางนอกระบบสำหรับซ่องสุมกำลังพล เสบียง และใจราษฎร เพื่อโค่นล้มราชวงศ์เก่าและสถาปนาราชวงศ์ของตระกูลเจ้าเอง
                </div>
                <div className="tm-rebel-stepper">
                  {REBELLION_STEP_ORDER.map((st, idx) => {
                    const curIdx = REBELLION_STEP_ORDER.findIndex(
                      (x) => x.id === underworld.rebellionStage,
                    );
                    const done = idx < curIdx;
                    const active = idx === curIdx;
                    return (
                      <span
                        key={st.id}
                        className={`tm-badge ${
                          active
                            ? 'tm-badge-cinnabar'
                            : done
                              ? 'tm-badge-jade'
                              : ''
                        }`}
                        style={{ fontSize: '0.64rem' }}
                      >
                        {idx + 1}. {st.shortLabel}
                      </span>
                    );
                  })}
                </div>
                <div className="tm-stack" style={{ gap: '0.2rem' }}>
                  <strong>รางวัลเมื่อปราบดาภิเษกสำเร็จ:</strong>
                  <span>• สถาปนา「ราชวงศ์ต้า{state.familyName}」 รัชศกเทียนมิ่ง ปีที่ 1</span>
                  <span>• ขึ้นเป็นปฐมกษัตริย์ / จักรพรรดินี (เบี้ยหวัด <strong>11 ทอง/ปี</strong> + ฉลองพระองค์มังกร)</span>
                  <span>• ล้างค่าหัวและคดีความทั้งหมด · บารมีตระกูลเต็ม 100</span>
                  <span>• โบนัสคะแนนตำนาน <strong>+3,000</strong> และทายาทรุ่นต่อไปเกิดเป็นองค์ชาย/องค์หญิง</span>
                </div>
              </div>
            )}
          </div>

          {underworld.role === 'none' && (
            <div className="tm-option-pills" style={{ marginBottom: '0.55rem' }}>
              {UNDERWORLD_ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="tm-pill-btn"
                  disabled={remUnderworld <= 0}
                  onClick={() => onAction(joinUnderworld(state, r.id))}
                  title={r.desc}
                >
                  เข้าสาย: {r.label}
                </button>
              ))}
            </div>
          )}

          <div className="tm-action-grid">
            <button
              type="button"
              className="tm-action-card"
              disabled={remRecruit <= 0 || state.silver < 5000}
              onClick={() => onAction(recruitFollowers(state))}
            >
              <span className="tm-action-card-title">ซ่องสุมกำลังพล</span>
              <span className="tm-action-card-meta">
                {remRecruit > 0 ? `เหลือ ${remRecruit}/${limRecruit}` : 'ครบปีนี้แล้ว'} · {formatCurrency(5000, { compact: true })}
              </span>
            </button>
            <button
              type="button"
              className="tm-action-card"
              disabled={remSupplies <= 0 || state.silver < 4000}
              onClick={() => onAction(gatherSupplies(state))}
            >
              <span className="tm-action-card-title">สะสมเสบียงอาวุธ</span>
              <span className="tm-action-card-meta">
                {remSupplies > 0 ? `เหลือ ${remSupplies}/${limSupplies}` : 'ครบปีนี้แล้ว'} · {formatCurrency(4000, { compact: true })}
              </span>
            </button>
            <button
              type="button"
              className="tm-action-card"
              disabled={remSupport <= 0}
              onClick={() => onAction(winPeopleSupport(state))}
            >
              <span className="tm-action-card-title">ปลอบขวัญครองใจราษฎร</span>
              <span className="tm-action-card-meta">
                {remSupport > 0 ? `เหลือ ${remSupport}/${limSupport}` : 'ครบปีนี้แล้ว'} · เพิ่มใจราษฎร
              </span>
            </button>
            {underworld.bounty > 0 && (
              <button
                type="button"
                className="tm-action-card"
                onClick={() => onAction(clearBounty(state))}
              >
                <span className="tm-action-card-title">ล้างหมายจับ</span>
                <span className="tm-action-card-meta">
                  {formatCurrency(Math.max(10000, Math.round(underworld.bounty * 0.75)), { compact: true })}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="tm-btn tm-btn-primary tm-btn-block"
            style={{ marginTop: '0.55rem' }}
            disabled={
              dynasty.isPlayerDynasty ||
              remRebellion <= 0 ||
              underworld.followers < 150 ||
              underworld.supplies < 100 ||
              underworld.peopleSupport < 35
            }
            onClick={() =>
              onAction(
                underworld.rebellionStage === 'siege'
                  ? establishPlayerDynasty(state)
                  : launchRebellionStage(state),
              )
            }
          >
            <Flame size={16} />
            <span>
              {dynasty.isPlayerDynasty
                ? `ราชวงศ์${dynasty.name} ครองแผ่นดินแล้ว!`
                : underworld.rebellionStage === 'siege'
                  ? 'บุกยึดพระราชวัง สถาปนาราชวงศ์ใหม่!'
                  : 'ชูธงรุกคืบก่อกบฏ (ต้องมีพล 150, เสบียง 100, ใจราษฎร 35%)'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

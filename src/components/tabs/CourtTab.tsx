import React from 'react';
import {
  Crown,
  Flame,
  Gavel,
  ScrollText,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  COURT_FACTIONS,
  EXAM_RANK_LABELS,
  INNER_PALACE_RANKS,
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

export interface CourtTabProps {
  state: GameState;
  onAction: (result: ActionResult) => void;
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

export const CourtTab: React.FC<CourtTabProps> = ({ state, onAction }) => {
  const { court, character, underworld, dynasty } = state;
  const examMeta = EXAM_RANK_LABELS[court.examRank];
  const factionList = Object.keys(COURT_FACTIONS) as CourtFaction[];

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

      {/* Female Inner Palace / Disguise as Male */}
      {character.gender === 'female' && (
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
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <ScrollText size={16} />
            <span>สนามสอบเคอจวี่ (มินิเกมข้อสอบ 5 ข้อ)</span>
          </h3>
          {court.lastExamYear === dynasty.yearNumber && (
            <span className="tm-badge">ปีนี้เข้าสอบแล้ว</span>
          )}
        </div>
        <div className="tm-action-grid">
          <button
            type="button"
            className="tm-action-card"
            disabled={remExam <= 0 || character.age < 12 || court.lastExamYear === dynasty.yearNumber}
            onClick={() => onAction(startImperialExam(state, 'county'))}
          >
            <span className="tm-action-card-title">สอบระดับอำเภอ</span>
            <span className="tm-action-card-meta">ซิ่วไฉ · ผ่าน 3/5 ข้อ</span>
          </button>
          <button
            type="button"
            className="tm-action-card"
            disabled={remExam <= 0 || character.age < 14 || court.lastExamYear === dynasty.yearNumber}
            onClick={() => onAction(startImperialExam(state, 'provincial'))}
          >
            <span className="tm-action-card-title">สอบระดับมณฑล</span>
            <span className="tm-action-card-meta">จวี่เหริน · บรรจุขั้น 9</span>
          </button>
          <button
            type="button"
            className="tm-action-card"
            disabled={remExam <= 0 || character.age < 16 || court.lastExamYear === dynasty.yearNumber}
            onClick={() => onAction(startImperialExam(state, 'palace'))}
          >
            <span className="tm-action-card-title">สอบหน้าพระพักตร์</span>
            <span className="tm-action-card-meta">จิ้นซื่อ / จอหงวน · ผ่าน 4/5</span>
          </button>
        </div>
      </div>

      {/* Annual Court Case */}
      {court.annualCase && !court.annualCaseResolved && (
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
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">การเมืองและขั้วอำนาจ</h3>
        </div>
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

      {/* Underworld & Rebellion */}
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

        <div className="tm-row tm-wrap" style={{ gap: '0.35rem', marginBottom: '0.55rem' }}>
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
    </div>
  );
};

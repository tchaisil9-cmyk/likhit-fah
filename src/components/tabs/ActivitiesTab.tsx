import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Baby,
  BookOpen,
  Check,
  ChevronRight,
  Coins,
  Compass,
  Crown,
  Dices,
  Flame,
  Footprints,
  HeartHandshake,
  Landmark,
  Lock,
  Music,
  Palette,
  PawPrint,
  PenLine,
  Repeat,
  ScrollText,
  Smile,
  Sparkles,
  Stethoscope,
  Swords,
  UserPlus,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import { CourtTab } from './CourtTab';
import { JianghuTab } from './JianghuTab';
import { ILLNESSES, SECTS } from '../../data';
import {
  adoptChild,
  adoptPet,
  babyComfortParents,
  babyLearnSteps,
  careForPet,
  checkAgeGate,
  childPlayVillage,
  cultivateQi,
  getActivityLimit,
  getActivityRemaining,
  giveCharity,
  PET_CATALOG,
  practiceMartial,
  renameCharacter,
  startDiceHall,
  startDuelChallenge,
  startFantanHall,
  startPaiGowHall,
  studyBooks,
  treatCondition,
  visitOpera,
  visitTavern,
  visitTemple,
  type ActionResult,
  type ActivityLimitKey,
} from '../../engine';
import type { GameState, PetKind } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export type ActivitiesPathSubView =
  | 'hub'
  | 'exam'
  | 'politics'
  | 'palace'
  | 'jianghu'
  | 'underworld'
  | 'gambling';

export interface ActivitiesTabProps {
  state: GameState;
  reducedMotion?: boolean;
  onAction: (result: ActionResult) => void;
  onOpenTravel: () => void;
  onOpenCustomize: () => void;
  onToggleRoutine?: (habitId: string) => void;
  onOpenCaravan?: () => void;
  initialPathSubView?: ActivitiesPathSubView;
  onPathSubViewChange?: (sub: ActivitiesPathSubView) => void;
}

const ROUTINE_OPTIONS: Array<{
  id: string;
  label: string;
  desc: string;
  minAge: number;
  maxAge?: number;
}> = [
  { id: 'baby_comfort', label: 'ยิ้มอ้อนบิดามารดา', desc: 'เพิ่มกตัญญูและความสุข (วัยทารก)', minAge: 0, maxAge: 3 },
  { id: 'baby_steps', label: 'หัดพูดและหัดเดิน / คัดลายมือ', desc: 'เพิ่มสุขภาพและปัญญา', minAge: 0, maxAge: 11 },
  { id: 'child_play', label: 'วิ่งเล่นกับสหาย', desc: 'เสริมกายและพื้นฐานยุทธ์', minAge: 4, maxAge: 11 },
  { id: 'study_books', label: 'ร่ำเรียนคัมภีร์สำนักศึกษา', desc: 'เพิ่มปัญญาเตรียมสอบขุนนาง', minAge: 6 },
  { id: 'practice_martial', label: 'ฝึกเพลงหมัดและกระบี่', desc: 'เพิ่มวรยุทธ์และสุขภาพ', minAge: 6 },
  { id: 'cultivate_qi', label: 'นั่งฌานเดินลมปราณ', desc: 'สะสมพลังปราณเลื่อนขั้น', minAge: 12 },
  { id: 'family_time', label: 'ใช้เวลากับครอบครัว', desc: 'เพิ่มความสนิทสนมทั้งบ้าน', minAge: 4 },
];

function renderQuotaBadge(state: GameState, key: ActivityLimitKey) {
  const rem = getActivityRemaining(state, key);
  const max = getActivityLimit(key);
  return (
    <span className={`tm-quota-pill ${rem === 0 ? 'is-done' : ''}`}>
      {rem === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${rem}/${max}`}
    </span>
  );
}

export const ActivitiesTab: React.FC<ActivitiesTabProps> = ({
  state,
  reducedMotion = false,
  onAction,
  onOpenTravel,
  onOpenCustomize,
  onToggleRoutine,
  onOpenCaravan,
  initialPathSubView,
  onPathSubViewChange,
}) => {
  const [pathSubView, setPathSubViewState] = useState<ActivitiesPathSubView>(
    initialPathSubView ?? 'hub',
  );

  useEffect(() => {
    if (initialPathSubView !== undefined) {
      setPathSubViewState(initialPathSubView);
    }
  }, [initialPathSubView]);

  const setPathSubView = (next: ActivitiesPathSubView) => {
    setPathSubViewState(next);
    onPathSubViewChange?.(next);
  };
  const [gambleBet, setGambleBet] = useState<number>(1000);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [templeOpen, setTempleOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [petsOpen, setPetsOpen] = useState(false);
  const [newSurname, setNewSurname] = useState(state.character.surname);
  const [newGivenName, setNewGivenName] = useState(state.character.givenName);
  const [petNameDraft, setPetNameDraft] = useState('เสี่ยวฮวา');
  const [selectedPetKind, setSelectedPetKind] = useState<PetKind>('cat');
  const pinnedRoutine = state.yearlyRoutine ?? [];
  const pets = state.pets ?? [];
  const { age } = state.character;
  const gListen = checkAgeGate(age, 'listen_story');
  const gPlay = checkAgeGate(age, 'village_play');
  const gStudy = checkAgeGate(age, 'study_books');
  const gBody = checkAgeGate(age, 'basic_body');
  const gMartial = checkAgeGate(age, 'practice_martial');
  const gQi = checkAgeGate(age, 'cultivate_qi');
  const gTravel = checkAgeGate(age, 'travel_region');
  const gDuel = checkAgeGate(age, 'duel');
  const gDice = checkAgeGate(age, 'dice_hall');
  const gCharity = checkAgeGate(age, 'charity');
  const gExam = checkAgeGate(age, 'tongsheng_exam');
  const gCourt = checkAgeGate(age, 'court_politics');
  const gSect = checkAgeGate(age, 'join_sect');
  const gPalace = checkAgeGate(age, 'inner_palace');
  const gUnderworld = checkAgeGate(age, 'underworld');
  const gTavern = checkAgeGate(age, 'tavern');
  const gOpera = checkAgeGate(age, 'opera');
  const gTemple = checkAgeGate(age, 'temple');
  const gRename = checkAgeGate(age, 'rename');
  const gPet = checkAgeGate(age, 'pet');
  const gAdopt = checkAgeGate(age, 'adopt_child');

  const remBabyComfort = getActivityRemaining(state, 'baby_comfort');
  const remBabySteps = getActivityRemaining(state, 'baby_steps');
  const remPlay = getActivityRemaining(state, 'child_play');
  const remStudy = getActivityRemaining(state, 'study_books');
  const remMartial = getActivityRemaining(state, 'practice_martial');
  const remQi = getActivityRemaining(state, 'cultivate_qi');
  const remTravel = getActivityRemaining(state, 'travel_region');
  const remCaravan = getActivityRemaining(state, 'caravan');
  const remCharity = getActivityRemaining(state, 'charity');
  const remDuel = getActivityRemaining(state, 'duel');
  const remDice = getActivityRemaining(state, 'dice_hall');
  const remExam = getActivityRemaining(state, 'exam');
  const remTavern = getActivityRemaining(state, 'tavern_visit');
  const remOpera = getActivityRemaining(state, 'opera_visit');
  const remTemple = getActivityRemaining(state, 'temple_visit');
  const remRename = getActivityRemaining(state, 'rename_char');
  const remPetCare = getActivityRemaining(state, 'pet_care');
  const remAdopt = getActivityRemaining(state, 'adopt_child');

  const sectName = state.jianghu.sectId ? SECTS[state.jianghu.sectId]?.name ?? 'สำนักยุทธ์' : null;
  const isOfficial = state.court.officeRank !== 0;
  const hasPendingCase = Boolean(
    isOfficial && state.court.annualCase && !state.court.annualCaseResolved,
  );
  const canTakeExamGender =
    state.character.gender === 'male' || state.court.disguisedAsMale;
  const canQuickExam =
    gExam.unlocked &&
    canTakeExamGender &&
    state.court.examRank !== 'jinshi' &&
    state.court.examRank !== 'zhuangyuan' &&
    state.court.lastExamYear !== state.dynasty.yearNumber;

  const firstCondition = state.character.conditions[0];
  const firstDef = firstCondition ? ILLNESSES[firstCondition.id] : null;

  if (pathSubView !== 'hub' && pathSubView !== 'gambling') {
    const subViewTitles: Record<Exclude<typeof pathSubView, 'hub' | 'gambling'>, string> = {
      exam: 'สอบขุนนางและไต่เต้าขุนนาง',
      politics: 'การเมืองราชสำนัก & ขั้วอำนาจ',
      palace: 'วังหลังและเส้นทางปลอมตัว',
      jianghu: 'สำนักยุทธภพ & เคล็ดวิชา',
      underworld: 'สายนอกคอก & ก่อกบฏชิงแผ่นดิน',
    };
    return (
      <div className="tm-stack anim-tab-stage" style={{ gap: '0.55rem' }}>
        <div className="tm-row" style={{ gap: '0.55rem', alignItems: 'center' }}>
          <button
            type="button"
            className="tm-btn tm-btn-sm"
            style={{ width: 'fit-content', flexShrink: 0 }}
            onClick={() => setPathSubView('hub')}
          >
            <ArrowLeft size={15} />
            <span>กลับหน้ากิจกรรม</span>
          </button>
        </div>
        <h2 className="tm-oml-heading" style={{ marginTop: 0 }}>
          {subViewTitles[pathSubView]}
        </h2>
        {pathSubView === 'jianghu' ? (
          <JianghuTab state={state} reducedMotion={reducedMotion} onAction={onAction} />
        ) : (
          <CourtTab state={state} sectionFilter={pathSubView} onAction={onAction} />
        )}
      </div>
    );
  }

  if (pathSubView === 'gambling') {
    const canGamble = gDice.unlocked && remDice > 0 && state.silver >= gambleBet;
    return (
      <div className="tm-stack anim-tab-stage" style={{ gap: '0.65rem' }}>
        <button
          type="button"
          className="tm-btn tm-btn-sm"
          style={{ width: 'fit-content' }}
          onClick={() => setPathSubView('hub')}
        >
          <ArrowLeft size={15} />
          <span>กลับหน้ากิจกรรม</span>
        </button>

        <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.55rem' }}>
          <div className="tm-row-between">
            <h2 className="tm-section-title" style={{ margin: 0 }}>
              <Dices size={18} />
              <span>โรงบ่อนใต้ดิน (3 เกมพนันโบราณ)</span>
            </h2>
            {gDice.unlocked && renderQuotaBadge(state, 'dice_hall')}
          </div>

          <div className="tm-muted" style={{ fontSize: '0.8rem' }}>
            เลือกยอดเดิมพันแล้วเข้าโต๊ะเกมที่ต้องการ (เล่นด้วยตนเองทุกตา)
          </div>

          <select
            className="tm-select"
            value={gambleBet}
            onChange={(e) => setGambleBet(Number(e.target.value))}
            aria-label="เลือกยอดเดิมพันโรงบ่อน"
          >
            <option value={500}>ตาละ 500 อีแปะ</option>
            <option value={1000}>ตาละ 1 ตำลึงเงิน</option>
            <option value={2000}>ตาละ 2 ตำลึงเงิน</option>
            <option value={5000}>ตาละ 5 ตำลึงเงิน</option>
            <option value={10000}>ตาละ 1 ตำลึงทอง</option>
          </select>

          <div className="tm-gamble-cheat-box">
            <strong>คำเตือนเรื่อง「แผ่ปราณโกง」</strong>
            <div style={{ marginTop: 2 }}>
              ในทั้ง 3 เกมสามารถแอบใช้ลมปราณโกงได้ แต่ยิ่งใช้บ่อยความน่าสงสัยยิ่งสูง — หากถูกจับได้
              ผู้มีวรยุทธ์สูงอาจต้านนักเลงบ่อนได้ <strong>แต่ทหารหลวงยังจับเข้าคุกหลวงได้!</strong>
            </div>
          </div>

          <div className="tm-stack" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="tm-action-card"
              style={{ width: '100%' }}
              disabled={!canGamble}
              onClick={() => onAction(startDiceHall(state, gambleBet))}
            >
              <span className="tm-action-card-title">
                <Dices size={15} />
                ไฮโลเต๋าโบราณ (Sic Bo)
              </span>
              <span className="tm-action-card-meta">
                ทายสูง/ต่ำ/คู่/คี่/ตอง จากเต๋า 3 ลูก · จับผิดเจ้ามือขี้โกงได้
              </span>
            </button>

            <button
              type="button"
              className="tm-action-card"
              style={{ width: '100%' }}
              disabled={!canGamble}
              onClick={() => onAction(startFantanHall(state, gambleBet))}
            >
              <span className="tm-action-card-title">
                <Coins size={15} />
                ทายถ้วยซ่อนเม็ด (Fan-Tan)
              </span>
              <span className="tm-action-card-meta">
                เปิดถ้วยนับเม็ดเหลือเศษ 1/2/3/4 หรือคู่/คี่ · จ่ายสูงสุด 3 เท่า
              </span>
            </button>

            <button
              type="button"
              className="tm-action-card"
              style={{ width: '100%' }}
              disabled={!canGamble}
              onClick={() => onAction(startPaiGowHall(state, gambleBet))}
            >
              <span className="tm-action-card-title">
                <Sparkles size={15} />
                ไพ่แต้มจีนโบราณ (Pai Gow)
              </span>
              <span className="tm-action-card-meta">
                เทียบแต้มป้ายกระดูก 2 ใบกับเจ้ามือ (มีโบนัสไพ่คู่!)
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tm-stack" style={{ gap: '0.2rem' }}>
      <h2 className="tm-oml-heading">กิจกรรม</h2>

      {/* Yearly Auto-Routine (inspired by One More Life's ทำทุกปี) */}
      {onToggleRoutine && (
        <div className="tm-oml-list" style={{ marginBottom: '0.35rem' }}>
          <button
            type="button"
            className="tm-oml-row is-featured"
            onClick={() => setRoutineOpen(true)}
          >
            <span className="tm-oml-icon tone-gold"><Repeat size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">
                <span>กิจวัตรประจำปี (ทำอัตโนมัติ)</span>
                <span className="tm-quota-pill">
                  ตั้งไว้ {pinnedRoutine.length}/2
                </span>
              </div>
              <div className="tm-oml-sub">
                {pinnedRoutine.length > 0
                  ? pinnedRoutine
                      .map((id) => ROUTINE_OPTIONS.find((o) => o.id === id)?.label ?? id)
                      .join(' · ')
                  : 'เลือกฝึก/เรียน/ดูแลบ้านอัตโนมัติทุกครั้งที่โตขึ้นอีกปี'}
              </div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        </div>
      )}

      {/* Self-improvement / Age-appropriate actions (per-activity yearly limits!) */}
      <div className="tm-oml-section-label">ทำเอง (จำกัดต่อกิจกรรม · รีเซ็ตทุกปี)</div>
      <div className="tm-oml-list">
        {age <= 3 ? (
          <>
            <button
              type="button"
              className={`tm-oml-row ${remBabyComfort < 1 ? 'is-locked' : ''}`}
              disabled={remBabyComfort < 1}
              onClick={() => onAction(babyComfortParents(state))}
            >
              <span className="tm-oml-icon tone-cinnabar"><Smile size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>ยิ้มอ้อนบิดามารดา</span>
                  {renderQuotaBadge(state, 'baby_comfort')}
                </div>
                <div className="tm-oml-sub">เพิ่มความกตัญญูและความเอ็นดู</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
            <button
              type="button"
              className={`tm-oml-row ${remBabySteps < 1 ? 'is-locked' : ''}`}
              disabled={remBabySteps < 1}
              onClick={() => onAction(babyLearnSteps(state))}
            >
              <span className="tm-oml-icon tone-jade"><Baby size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>หัดพูดและหัดเดิน</span>
                  {renderQuotaBadge(state, 'baby_steps')}
                </div>
                <div className="tm-oml-sub">เสริมสุขภาพและปัญญาแรกวัย</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          </>
        ) : age <= 11 ? (
          <>
            <button
              type="button"
              className={`tm-oml-row ${!gListen.unlocked || remBabySteps < 1 ? 'is-locked' : ''}`}
              disabled={!gListen.unlocked || remBabySteps < 1}
              onClick={() => onAction(babyLearnSteps(state))}
            >
              <span className="tm-oml-icon tone-gold"><BookOpen size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  {!gListen.unlocked && <Lock size={14} />}
                  <span>คัดลายมือและฟังนิทาน</span>
                  {gListen.unlocked && renderQuotaBadge(state, 'baby_steps')}
                </div>
                <div className="tm-oml-sub">
                  {!gListen.unlocked ? gListen.reason : 'เพิ่มปัญญาและความสุข'}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>

            <button
              type="button"
              className={`tm-oml-row ${!gPlay.unlocked || remPlay < 1 ? 'is-locked' : ''}`}
              disabled={!gPlay.unlocked || remPlay < 1}
              onClick={() => onAction(childPlayVillage(state))}
            >
              <span className="tm-oml-icon tone-jade"><Footprints size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  {!gPlay.unlocked && <Lock size={14} />}
                  <span>วิ่งเล่นกับสหายในหมู่บ้าน</span>
                  {gPlay.unlocked && renderQuotaBadge(state, 'child_play')}
                </div>
                <div className="tm-oml-sub">
                  {!gPlay.unlocked ? gPlay.reason : 'สุขภาพแข็งแรงและคล่องแคล่ว'}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          </>
        ) : null}

        <button
          type="button"
          className={`tm-oml-row ${!gStudy.unlocked || remStudy < 1 ? 'is-locked' : ''}`}
          disabled={!gStudy.unlocked || remStudy < 1}
          onClick={() => onAction(studyBooks(state))}
        >
          <span className={`tm-oml-icon ${gStudy.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
            <BookOpen size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gStudy.unlocked && <Lock size={14} />}
              <span>ร่ำเรียนคัมภีร์สำนักศึกษา</span>
              {gStudy.unlocked && renderQuotaBadge(state, 'study_books')}
            </div>
            <div className="tm-oml-sub">
              {!gStudy.unlocked ? (
                gStudy.reason
              ) : (
                <>
                  <div>อ่านคัมภีร์โบราณและเตรียมสอบขุนนาง</div>
                  <div className="tm-activity-chips">
                    <span className="tm-activity-chip is-pos">ปัญญา +</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gBody.unlocked || remMartial < 1 ? 'is-locked' : ''}`}
          disabled={!gBody.unlocked || remMartial < 1}
          onClick={() => onAction(practiceMartial(state))}
        >
          <span className={`tm-oml-icon ${gBody.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBody.unlocked && <Lock size={14} />}
              <span>{gMartial.unlocked ? 'ฝึกเพลงหมัดและกระบี่' : 'ฝึกพื้นฐานร่างกาย'}</span>
              {gBody.unlocked && renderQuotaBadge(state, 'practice_martial')}
            </div>
            <div className="tm-oml-sub">
              {!gBody.unlocked ? (
                gBody.reason
              ) : (
                <>
                  <div>ฝึกหมัดมวยและเพลงกระบี่กลางลานดิน</div>
                  <div className="tm-activity-chips">
                    <span className="tm-activity-chip is-pos">วรยุทธ์ +</span>
                    <span className="tm-activity-chip is-pos">ลมปราณ +</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gQi.unlocked || remQi < 1 ? 'is-locked' : ''}`}
          disabled={!gQi.unlocked || remQi < 1}
          onClick={() => onAction(cultivateQi(state))}
        >
          <span className={`tm-oml-icon ${gQi.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Wind size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gQi.unlocked && <Lock size={14} />}
              <span>นั่งฌานเดินลมปราณ</span>
              {gQi.unlocked && renderQuotaBadge(state, 'cultivate_qi')}
            </div>
            <div className="tm-oml-sub">
              {!gQi.unlocked ? (
                gQi.reason
              ) : (
                <>
                  <div>นั่งสมาธิเดินลมปราณทะลวงด่าน</div>
                  <div className="tm-activity-chips">
                    <span className="tm-activity-chip is-pos">พลังปราณ +</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>

      {/* Going out / Leisure */}
      <div className="tm-oml-section-label">ออกไปข้างนอก</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!gTavern.unlocked || remTavern < 1 || state.silver < 400 ? 'is-locked' : ''}`}
          disabled={!gTavern.unlocked || remTavern < 1 || state.silver < 400}
          onClick={() => onAction(visitTavern(state))}
        >
          <span className={`tm-oml-icon ${gTavern.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Utensils size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTavern.unlocked && <Lock size={14} />}
              <span>โรงเตี๊ยมและหอสุราอาหาร</span>
              {gTavern.unlocked && renderQuotaBadge(state, 'tavern_visit')}
            </div>
            <div className="tm-oml-sub">
              {!gTavern.unlocked ? (
                gTavern.reason
              ) : (
                <>
                  <div>นั่งจิบสุราอาหาร พักผ่อนและฟังข่าวสารในตลาด</div>
                  <div className="tm-activity-chips">
                    <span className="tm-activity-chip is-cost">จ่าย 400–800 อีแปะ</span>
                    <span className="tm-activity-chip is-pos">ความสุข +</span>
                    <span className="tm-activity-chip is-info">ข่าวลือ</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gOpera.unlocked || remOpera < 1 || state.silver < 300 ? 'is-locked' : ''}`}
          disabled={!gOpera.unlocked || remOpera < 1 || state.silver < 300}
          onClick={() => onAction(visitOpera(state))}
        >
          <span className={`tm-oml-icon ${gOpera.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Music size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gOpera.unlocked && <Lock size={14} />}
              <span>ชมโรงงิ้วโบราณ</span>
              {gOpera.unlocked && renderQuotaBadge(state, 'opera_visit')}
            </div>
            <div className="tm-oml-sub">
              {!gOpera.unlocked ? (
                gOpera.reason
              ) : (
                <>
                  <div>รับชมงิ้วชุดใหญ่ เติมสุนทรียะและผ่อนคลายอารมณ์</div>
                  <div className="tm-activity-chips">
                    <span className="tm-activity-chip is-cost">จ่าย 300–600 อีแปะ</span>
                    <span className="tm-activity-chip is-pos">ความสุข +</span>
                    <span className="tm-activity-chip is-pos">เสน่ห์ +</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gTravel.unlocked || remTravel < 1 ? 'is-locked' : ''}`}
          disabled={!gTravel.unlocked || remTravel < 1}
          onClick={onOpenTravel}
        >
          <span className={`tm-oml-icon ${gTravel.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
            <Compass size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTravel.unlocked && <Lock size={14} />}
              <span>เดินทางข้ามแว่นแคว้น</span>
              {gTravel.unlocked && renderQuotaBadge(state, 'travel_region')}
            </div>
            <div className="tm-oml-sub">
              {!gTravel.unlocked ? gTravel.reason : 'ไปเมืองหลวง เจียงหนาน ด่านเหนือ หรือหุบเขายุทธภพ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gTravel.unlocked || remCaravan < 1 ? 'is-locked' : ''}`}
          disabled={!gTravel.unlocked || remCaravan < 1}
          onClick={() => {
            if (onOpenCaravan) onOpenCaravan();
            else onOpenTravel();
          }}
        >
          <span className={`tm-oml-icon ${gTravel.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Coins size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTravel.unlocked && <Lock size={14} />}
              <span>ส่งคาราวานสินค้าข้ามเมือง</span>
              {gTravel.unlocked && renderQuotaBadge(state, 'caravan')}
            </div>
            <div className="tm-oml-sub">
              {!gTravel.unlocked
                ? gTravel.reason
                : remCaravan < 1
                  ? 'ปีนี้ส่งคาราวานครบโควตาแล้ว'
                  : 'เปิดกระดานราคา 6 เมืองและส่งคาราวานค้าขาย'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>

      {/* Errands & Personal Affairs (ธุระ) */}
      <div className="tm-oml-section-label">ธุระ</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!firstCondition ? 'is-locked' : ''}`}
          disabled={!firstCondition || !firstDef}
          onClick={() => {
            if (firstCondition && firstDef) {
              onAction(treatCondition(state, firstCondition.id, 'physician'));
            }
          }}
        >
          <span className={`tm-oml-icon ${firstCondition ? 'tone-cinnabar' : 'tone-jade'}`}>
            <Stethoscope size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              <span>{firstCondition ? `ให้หมอหลวงรักษา「${firstCondition.name}」` : 'โรงหมอ / ตรวจสุขภาพ'}</span>
              <span className="tm-quota-pill">
                {firstCondition ? 'รักษาได้ทันที' : 'แข็งแรงดี'}
              </span>
            </div>
            <div className="tm-oml-sub">
              {firstCondition && firstDef
                ? `ค่าหมอ ${formatCurrency(firstDef.physicianCost, { compact: true })} · ${firstCondition.cureHint}`
                : 'ขณะนี้ร่างกายแข็งแรงดี ไม่มีโรคภัยเบียดเบียน'}
            </div>
          </div>
          {firstCondition && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gTemple.unlocked || remTemple < 1 ? 'is-locked' : ''}`}
          disabled={!gTemple.unlocked || remTemple < 1}
          onClick={() => setTempleOpen(true)}
        >
          <span className={`tm-oml-icon ${gTemple.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Landmark size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTemple.unlocked && <Lock size={14} />}
              <span>เข้าวัดสงบจิต</span>
              {gTemple.unlocked && renderQuotaBadge(state, 'temple_visit')}
            </div>
            <div className="tm-oml-sub">
              {!gTemple.unlocked ? gTemple.reason : 'จุดธูปอธิษฐานหรือนั่งสมาธิล้างใจ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gRename.unlocked || remRename < 1 ? 'is-locked' : ''}`}
          disabled={!gRename.unlocked || remRename < 1}
          onClick={() => {
            setNewSurname(state.character.surname);
            setNewGivenName(state.character.givenName);
            setRenameOpen(true);
          }}
        >
          <span className={`tm-oml-icon ${gRename.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
            <PenLine size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gRename.unlocked && <Lock size={14} />}
              <span>เปลี่ยนชื่อ-นามสกุล</span>
              {gRename.unlocked && renderQuotaBadge(state, 'rename_char')}
            </div>
            <div className="tm-oml-sub">
              {!gRename.unlocked ? gRename.reason : 'ค่าธรรมเนียม 1 ตำลึงเงิน'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gPet.unlocked ? 'is-locked' : ''}`}
          disabled={!gPet.unlocked}
          onClick={() => setPetsOpen(true)}
        >
          <span className={`tm-oml-icon ${gPet.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <PawPrint size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gPet.unlocked && <Lock size={14} />}
              <span>สัตว์เลี้ยง ({pets.length}/3)</span>
              {gPet.unlocked && pets.length > 0 && renderQuotaBadge(state, 'pet_care')}
            </div>
            <div className="tm-oml-sub">
              {!gPet.unlocked ? gPet.reason : 'เลี้ยงแมว สุนัข นกขุนทอง หรือกระต่ายหยก'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gAdopt.unlocked || remAdopt < 1 || state.silver < 3000 ? 'is-locked' : ''}`}
          disabled={!gAdopt.unlocked || remAdopt < 1 || state.silver < 3000}
          onClick={() => onAction(adoptChild(state))}
        >
          <span className={`tm-oml-icon ${gAdopt.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <UserPlus size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gAdopt.unlocked && <Lock size={14} />}
              <span>รับบุตรบุญธรรม</span>
              {gAdopt.unlocked && renderQuotaBadge(state, 'adopt_child')}
            </div>
            <div className="tm-oml-sub">
              {!gAdopt.unlocked ? gAdopt.reason : 'จ่าย 3 ตำลึงเงิน · สืบสกุลต่อได้'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gCharity.unlocked || remCharity < 1 || state.silver < 1000 ? 'is-locked' : ''}`}
          disabled={!gCharity.unlocked || remCharity < 1 || state.silver < 1000}
          onClick={() => onAction(giveCharity(state, 1000))}
        >
          <span className={`tm-oml-icon ${gCharity.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <HeartHandshake size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gCharity.unlocked && <Lock size={14} />}
              <span>บริจาคโรงทานช่วยผู้ยากไร้</span>
              {gCharity.unlocked && renderQuotaBadge(state, 'charity')}
            </div>
            <div className="tm-oml-sub">
              {!gCharity.unlocked
                ? gCharity.reason
                : remCharity < 1
                  ? 'ปีนี้บริจาคครบโควตาแล้ว'
                  : 'จ่าย 1 ตำลึงเงิน · เพิ่มธรรมะและชื่อเสียง'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button type="button" className="tm-oml-row" onClick={onOpenCustomize}>
          <span className="tm-oml-icon tone-gold"><Palette size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">แต่งหน้าตา ทรงผม และเสื้อผ้า</div>
            <div className="tm-oml-sub">ปรับโฉมหรือเลือกให้ชุดเปลี่ยนตามยศอัตโนมัติ</div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>

      {/* Risky Activities (เสี่ยง) */}
      <div className="tm-oml-section-label">เสี่ยง</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!gDice.unlocked ? 'is-locked' : ''}`}
          disabled={!gDice.unlocked}
          onClick={() => setPathSubView('gambling')}
        >
          <span className={`tm-oml-icon ${gDice.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Dices size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gDice.unlocked && <Lock size={14} />}
              <span>โรงบ่อนใต้ดิน (3 เกม · โกงด้วยปราณได้)</span>
              {gDice.unlocked && renderQuotaBadge(state, 'dice_hall')}
            </div>
            <div className="tm-oml-sub">
              {!gDice.unlocked ? gDice.reason : 'ไฮโลเต๋า · ทายถ้วยซ่อนเม็ด · ไพ่แต้มจีน (ระวังคุกหลวง!)'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gDuel.unlocked || remDuel < 1 ? 'is-locked' : ''}`}
          disabled={!gDuel.unlocked || remDuel < 1}
          onClick={() => onAction(startDuelChallenge(state))}
        >
          <span className={`tm-oml-icon ${gDuel.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gDuel.unlocked && <Lock size={14} />}
              <span>ท้าประลองยุทธ์ (มินิเกม)</span>
              {gDuel.unlocked && renderQuotaBadge(state, 'duel')}
            </div>
            <div className="tm-oml-sub">
              {!gDuel.unlocked ? gDuel.reason : 'ประลองกระบี่ผลัดตากับจอมยุทธ์ใต้หล้า'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>

      {/* 5 Life Paths & Careers (moved from WorkTab) */}
      <div className="tm-oml-section-label">เส้นทางชีวิต &amp; อาชีพ</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!gExam.unlocked ? 'is-locked' : ''}`}
          disabled={!gExam.unlocked}
          onClick={() => setPathSubView('exam')}
        >
          <span className={`tm-oml-icon ${gExam.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <ScrollText size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gExam.unlocked && <Lock size={14} />}
              <span>สอบขุนนางและไต่เต้าขุนนาง</span>
              {canQuickExam && remExam > 0 && (
                <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.64rem' }}>พร้อมสอบ</span>
              )}
            </div>
            <div className="tm-oml-sub">
              {!gExam.unlocked ? gExam.reason : 'สอบระดับอำเภอ → มณฑล → หน้าพระพักตร์ ชิงตำแหน่งจอหงวน'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gCourt.unlocked ? 'is-locked' : ''}`}
          disabled={!gCourt.unlocked}
          onClick={() => setPathSubView('politics')}
        >
          <span className={`tm-oml-icon ${gCourt.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Crown size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gCourt.unlocked && <Lock size={14} />}
              <span>การเมืองราชสำนัก &amp; ขั้วอำนาจ</span>
              {hasPendingCase && (
                <span className="tm-badge tm-badge-cinnabar" style={{ fontSize: '0.64rem' }}>คดีรอ!</span>
              )}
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
            onClick={() => setPathSubView('palace')}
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
                {!gPalace.unlocked ? gPalace.reason : 'คัดเลือกเข้าวังหลัง หรือปลอมตัวเป็นชายสอบขุนนาง'}
              </div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        )}

        <button
          type="button"
          className={`tm-oml-row ${!gSect.unlocked ? 'is-locked' : ''}`}
          disabled={!gSect.unlocked}
          onClick={() => setPathSubView('jianghu')}
        >
          <span className={`tm-oml-icon ${gSect.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gSect.unlocked && <Lock size={14} />}
              <span>สำนักยุทธภพ &amp; เคล็ดวิชา</span>
              {sectName && (
                <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.64rem' }}>
                  {sectName}
                </span>
              )}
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
          onClick={() => setPathSubView('underworld')}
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

      {/* Temple Sheet */}
      {templeOpen && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setTempleOpen(false)}
        >
          <div className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`} onClick={(e) => e.stopPropagation()}>
            <div className="tm-row-between">
              <strong style={{ fontSize: '1.05rem' }}>เข้าวัดสงบจิต</strong>
              <button type="button" className="tm-icon-btn" onClick={() => setTempleOpen(false)} aria-label="ปิด">
                <X size={18} />
              </button>
            </div>
            <div className="tm-stack" style={{ gap: '0.5rem' }}>
              <button
                type="button"
                className="tm-btn tm-btn-gold tm-btn-block"
                disabled={remTemple < 1 || state.silver < 500}
                onClick={() => {
                  setTempleOpen(false);
                  onAction(visitTemple(state, 'pray'));
                }}
              >
                จุดธูปอธิษฐานขอพร (500 อีแปะ)
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-jade tm-btn-block"
                disabled={remTemple < 1}
                onClick={() => {
                  setTempleOpen(false);
                  onAction(visitTemple(state, 'meditate'));
                }}
              >
                นั่งสมาธิเจริญสติ (ฟรี)
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Rename Sheet */}
      {renameOpen && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setRenameOpen(false)}
        >
          <div className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`} onClick={(e) => e.stopPropagation()}>
            <div className="tm-row-between">
              <strong style={{ fontSize: '1.05rem' }}>เปลี่ยนชื่อ-นามสกุล (1 ตำลึงเงิน)</strong>
              <button type="button" className="tm-icon-btn" onClick={() => setRenameOpen(false)} aria-label="ปิด">
                <X size={18} />
              </button>
            </div>
            <div className="tm-stack" style={{ gap: '0.5rem' }}>
              <label className="tm-stack" style={{ gap: '0.2rem' }}>
                <span className="tm-muted">แซ่ (สกุลใหม่)</span>
                <input className="tm-input" value={newSurname} maxLength={12} onChange={(e) => setNewSurname(e.target.value)} />
              </label>
              <label className="tm-stack" style={{ gap: '0.2rem' }}>
                <span className="tm-muted">ชื่อตัวใหม่</span>
                <input className="tm-input" value={newGivenName} maxLength={16} onChange={(e) => setNewGivenName(e.target.value)} />
              </label>
              <button
                type="button"
                className="tm-btn tm-btn-primary tm-btn-block"
                disabled={remRename < 1 || state.silver < 1000}
                onClick={() => {
                  setRenameOpen(false);
                  onAction(renameCharacter(state, newSurname, newGivenName));
                }}
              >
                ยืนยันเปลี่ยนชื่อ
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Pets Sheet */}
      {petsOpen && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPetsOpen(false)}
        >
          <div className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`} onClick={(e) => e.stopPropagation()}>
            <div className="tm-row-between">
              <strong style={{ fontSize: '1.05rem' }}>สัตว์เลี้ยงประจำจวน ({pets.length}/3)</strong>
              <button type="button" className="tm-icon-btn" onClick={() => setPetsOpen(false)} aria-label="ปิด">
                <X size={18} />
              </button>
            </div>

            {pets.length > 0 && (
              <div className="tm-stack" style={{ gap: '0.4rem' }}>
                {pets.map((p) => (
                  <div key={p.id} className="tm-pet-row">
                    <div>
                      <strong>{p.name}</strong>
                      <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                        อายุ {p.age} ปี · ความเชื่อง {p.affinity}%
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-jade"
                      disabled={remPetCare < 1}
                      onClick={() => {
                        setPetsOpen(false);
                        onAction(careForPet(state, p.id));
                      }}
                    >
                      ป้อนอาหาร/ลูบเล่น
                    </button>
                  </div>
                ))}
              </div>
            )}

            {pets.length < 3 && (
              <div className="tm-stack" style={{ gap: '0.45rem', marginTop: '0.35rem' }}>
                <div className="tm-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                  รับเลี้ยงสัตว์ใหม่
                </div>
                <div className="tm-option-pills">
                  {PET_CATALOG.map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      className={`tm-pill-btn ${selectedPetKind === item.kind ? 'active' : ''}`}
                      onClick={() => setSelectedPetKind(item.kind)}
                    >
                      {item.label} ({formatCurrency(item.price, { compact: true })})
                    </button>
                  ))}
                </div>
                <input
                  className="tm-input"
                  value={petNameDraft}
                  maxLength={16}
                  onChange={(e) => setPetNameDraft(e.target.value)}
                  placeholder="ตั้งชื่อสัตว์เลี้ยง"
                />
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    setPetsOpen(false);
                    onAction(adoptPet(state, selectedPetKind, petNameDraft));
                  }}
                >
                  รับเลี้ยงเข้าจวน
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}

      {/* Yearly Routine Picker Sheet */}
      {routineOpen && onToggleRoutine && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="routine-sheet-title"
          onClick={() => setRoutineOpen(false)}
        >
          <div
            className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tm-row-between">
              <div className="tm-row" style={{ gap: '0.45rem' }}>
                <span className="tm-oml-icon tone-gold" style={{ width: 36, height: 36 }}>
                  <Repeat size={18} />
                </span>
                <div>
                  <h2 id="routine-sheet-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                    กิจวัตรประจำปี (สูงสุด 2 อย่าง)
                  </h2>
                  <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                    ระบบจะทำให้อัตโนมัติและบันทึกลงสมุดทุกครั้งที่กดโตขึ้นอีกปี
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setRoutineOpen(false)}
                aria-label="ปิด"
              >
                <X size={18} />
              </button>
            </div>

            <div className="tm-oml-list">
              {ROUTINE_OPTIONS.map((opt) => {
                const pinned = pinnedRoutine.includes(opt.id);
                const lockedAge =
                  age < opt.minAge || (opt.maxAge !== undefined && age > opt.maxAge);
                const full = !pinned && pinnedRoutine.length >= 2;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`tm-oml-row ${lockedAge || full ? 'is-locked' : ''}`}
                    disabled={(!pinned && lockedAge) || full}
                    onClick={() => onToggleRoutine(opt.id)}
                  >
                    <span className={`tm-oml-icon ${pinned ? 'tone-jade' : 'tone-muted'}`}>
                      {pinned ? <Check size={18} /> : lockedAge ? <Lock size={16} /> : <Repeat size={16} />}
                    </span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>{opt.label}</span>
                        {pinned && <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.64rem' }}>เปิดใช้</span>}
                      </div>
                      <div className="tm-oml-sub">
                        {lockedAge
                          ? age < opt.minAge
                            ? `เปิดเมื่ออายุ ${opt.minAge} ปี`
                            : `เหมาะสำหรับอายุไม่เกิน ${opt.maxAge} ปี`
                          : opt.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="tm-outcome-confirm-btn"
              style={{ height: 42 }}
              onClick={() => setRoutineOpen(false)}
            >
              เสร็จสิ้น
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

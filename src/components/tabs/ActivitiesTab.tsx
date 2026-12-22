import React from 'react';
import {
  Baby,
  BookOpen,
  ChevronRight,
  Coins,
  Compass,
  Dices,
  Footprints,
  HeartHandshake,
  Lock,
  Palette,
  Smile,
  Stethoscope,
  Swords,
  Wind,
} from 'lucide-react';
import { ILLNESSES } from '../../data';
import {
  babyComfortParents,
  babyLearnSteps,
  checkAgeGate,
  childPlayVillage,
  cultivateQi,
  giveCharity,
  practiceMartial,
  startDiceHall,
  startDuelChallenge,
  studyBooks,
  treatCondition,
  type ActionResult,
} from '../../engine';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface ActivitiesTabProps {
  state: GameState;
  onAction: (result: ActionResult) => void;
  onOpenTravel: () => void;
  onOpenCustomize: () => void;
}

export const ActivitiesTab: React.FC<ActivitiesTabProps> = ({
  state,
  onAction,
  onOpenTravel,
  onOpenCustomize,
}) => {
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

  const firstCondition = state.character.conditions[0];
  const firstDef = firstCondition ? ILLNESSES[firstCondition.id] : null;

  return (
    <div className="tm-stack" style={{ gap: '0.2rem' }}>
      <h2 className="tm-oml-heading">กิจกรรม</h2>

      {/* Self-improvement / Age-appropriate actions */}
      <div className="tm-oml-section-label">ทำเอง (แรงกาย {state.ap}/{state.maxAp})</div>
      <div className="tm-oml-list">
        {age <= 3 ? (
          <>
            <button
              type="button"
              className="tm-oml-row"
              disabled={state.ap < 1}
              onClick={() => onAction(babyComfortParents(state))}
            >
              <span className="tm-oml-icon tone-cinnabar"><Smile size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">ยิ้มอ้อนบิดามารดา</div>
                <div className="tm-oml-sub">ใช้ 1 แรงกาย · เพิ่มความกตัญญูและความเอ็นดู</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
            <button
              type="button"
              className="tm-oml-row"
              disabled={state.ap < 1}
              onClick={() => onAction(babyLearnSteps(state))}
            >
              <span className="tm-oml-icon tone-jade"><Baby size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">หัดพูดและหัดเดิน</div>
                <div className="tm-oml-sub">ใช้ 1 แรงกาย · เสริมพลานามัยและปัญญาแรกวัย</div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`tm-oml-row ${!gListen.unlocked ? 'is-locked' : ''}`}
              disabled={!gListen.unlocked || state.ap < 1}
              onClick={() => onAction(babyLearnSteps(state))}
            >
              <span className="tm-oml-icon tone-gold"><BookOpen size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  {!gListen.unlocked && <Lock size={14} />}
                  <span>คัดลายมือและฟังนิทาน</span>
                </div>
                <div className="tm-oml-sub">
                  {!gListen.unlocked ? gListen.reason : 'ใช้ 1 แรงกาย · เพิ่มปัญญาและขวัญใจ'}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>

            <button
              type="button"
              className={`tm-oml-row ${!gPlay.unlocked ? 'is-locked' : ''}`}
              disabled={!gPlay.unlocked || state.ap < 1}
              onClick={() => onAction(childPlayVillage(state))}
            >
              <span className="tm-oml-icon tone-jade"><Footprints size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  {!gPlay.unlocked && <Lock size={14} />}
                  <span>วิ่งเล่นกับสหายในหมู่บ้าน</span>
                </div>
                <div className="tm-oml-sub">
                  {!gPlay.unlocked ? gPlay.reason : 'ใช้ 1 แรงกาย · สุขภาพแข็งแรงและคล่องแคล่ว'}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          </>
        )}

        <button
          type="button"
          className={`tm-oml-row ${!gStudy.unlocked ? 'is-locked' : ''}`}
          disabled={!gStudy.unlocked || state.ap < 1}
          onClick={() => onAction(studyBooks(state))}
        >
          <span className={`tm-oml-icon ${gStudy.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
            <BookOpen size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gStudy.unlocked && <Lock size={14} />}
              <span>ร่ำเรียนคัมภีร์สำนักศึกษา</span>
            </div>
            <div className="tm-oml-sub">
              {!gStudy.unlocked ? gStudy.reason : 'ใช้ 1 แรงกาย · เพิ่มปัญญาเตรียมสอบเคอจวี่'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gBody.unlocked ? 'is-locked' : ''}`}
          disabled={!gBody.unlocked || state.ap < 1}
          onClick={() => onAction(practiceMartial(state))}
        >
          <span className={`tm-oml-icon ${gBody.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBody.unlocked && <Lock size={14} />}
              <span>{gMartial.unlocked ? 'ฝึกเพลงหมัดและกระบี่' : 'ฝึกพื้นฐานร่างกาย'}</span>
            </div>
            <div className="tm-oml-sub">
              {!gBody.unlocked ? gBody.reason : 'ใช้ 1 แรงกาย · เพิ่มวรยุทธ์และพลานามัย'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gQi.unlocked ? 'is-locked' : ''}`}
          disabled={!gQi.unlocked || state.ap < 1}
          onClick={() => onAction(cultivateQi(state))}
        >
          <span className={`tm-oml-icon ${gQi.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Wind size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gQi.unlocked && <Lock size={14} />}
              <span>นั่งฌานเดินลมปราณ</span>
            </div>
            <div className="tm-oml-sub">
              {!gQi.unlocked ? gQi.reason : 'ใช้ 1 แรงกาย · เลื่อนขั้นพลังปราณ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className="tm-oml-row"
          onClick={() => {
            if (firstCondition && firstDef) {
              onAction(treatCondition(state, firstCondition.id, 'physician'));
            } else {
              onAction(babyComfortParents(state));
            }
          }}
        >
          <span className="tm-oml-icon tone-jade"><Stethoscope size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {firstCondition ? `ให้หมอหลวงรักษา「${firstCondition.name}」` : 'ตรวจสุขภาพ / ดูแลบิดามารดา'}
            </div>
            <div className="tm-oml-sub">
              {firstCondition && firstDef
                ? `ค่าหมอ ${formatCurrency(firstDef.physicianCost, { compact: true })}`
                : 'ขณะนี้ร่างกายแข็งแรงดี ไม่มีโรคภัยเบียดเบียน'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>

      {/* Going out / World actions */}
      <div className="tm-oml-section-label">ออกไปข้างนอก</div>
      <div className="tm-oml-list">
        <button
          type="button"
          className={`tm-oml-row ${!gTravel.unlocked ? 'is-locked' : ''}`}
          disabled={!gTravel.unlocked}
          onClick={onOpenTravel}
        >
          <span className={`tm-oml-icon ${gTravel.unlocked ? 'tone-indigo' : 'tone-muted'}`}>
            <Compass size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTravel.unlocked && <Lock size={14} />}
              <span>เดินทางข้ามแว่นแคว้น</span>
            </div>
            <div className="tm-oml-sub">
              {!gTravel.unlocked ? gTravel.reason : 'ไปเมืองหลวง เจียงหนาน ด่านเหนือ หรือหุบเขายุทธภพ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gDuel.unlocked ? 'is-locked' : ''}`}
          disabled={!gDuel.unlocked || state.ap < 1}
          onClick={() => onAction(startDuelChallenge(state))}
        >
          <span className={`tm-oml-icon ${gDuel.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Swords size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gDuel.unlocked && <Lock size={14} />}
              <span>ท้าประลองยุทธ์ (มินิเกม)</span>
            </div>
            <div className="tm-oml-sub">
              {!gDuel.unlocked ? gDuel.reason : 'ประลองกระบี่ผลัดตากับจอมยุทธ์ใต้หล้า'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gDice.unlocked ? 'is-locked' : ''}`}
          disabled={!gDice.unlocked || state.ap < 1}
          onClick={() => onAction(startDiceHall(state, 1000))}
        >
          <span className={`tm-oml-icon ${gDice.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Dices size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gDice.unlocked && <Lock size={14} />}
              <span>โรงบ่อนทอยเต๋า (มินิเกม)</span>
            </div>
            <div className="tm-oml-sub">
              {!gDice.unlocked ? gDice.reason : 'เดิมพัน 1 ตำลึงเงิน · จับผิดเจ้ามือขี้โกงได้'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gCharity.unlocked ? 'is-locked' : ''}`}
          disabled={!gCharity.unlocked || state.ap < 1 || state.silver < 1000}
          onClick={() => onAction(giveCharity(state, 1000))}
        >
          <span className={`tm-oml-icon ${gCharity.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <HeartHandshake size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gCharity.unlocked && <Lock size={14} />}
              <span>บริจาคโรงทานช่วยผู้ยากไร้</span>
            </div>
            <div className="tm-oml-sub">
              {!gCharity.unlocked ? gCharity.reason : 'จ่าย 1 ตำลึงเงิน · เพิ่มธรรมะและเกียรติยศ'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button type="button" className="tm-oml-row" onClick={onOpenCustomize}>
          <span className="tm-oml-icon tone-gold"><Palette size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">แต่งหน้าตา ทรงผม และอาภรณ์</div>
            <div className="tm-oml-sub">ปรับโฉมหรือเลือกให้ชุดเปลี่ยนตามยศอัตโนมัติ</div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        <button
          type="button"
          className={`tm-oml-row ${!gTravel.unlocked ? 'is-locked' : ''}`}
          disabled={!gTravel.unlocked}
          onClick={onOpenTravel}
        >
          <span className={`tm-oml-icon ${gTravel.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Coins size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gTravel.unlocked && <Lock size={14} />}
              <span>ส่งคาราวานสินค้าข้ามเมือง</span>
            </div>
            <div className="tm-oml-sub">
              {!gTravel.unlocked ? gTravel.reason : 'ดูราคาสินค้าและไปหน้าทรัพย์สินเพื่อค้าขาย'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>
      </div>
    </div>
  );
};

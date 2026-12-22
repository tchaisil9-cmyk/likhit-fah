import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  Gift,
  Heart,
  ScrollText,
  Users,
} from 'lucide-react';
import { ChinesePortrait } from '../common';
import {
  disciplineChild,
  educateChild,
  formatMemoryFlagTh,
  marryOrTakeConcubine,
  reconcileHousehold,
  RELATION_LABELS_TH,
  sendGiftToNpc,
  setWillShares,
  spendTimeWithAllFamily,
  tryHaveChild,
  type ActionResult,
} from '../../engine';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface ClanTabProps {
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
}

export const ClanTab: React.FC<ClanTabProps> = ({
  state,
  theme,
  reducedMotion,
  onAction,
}) => {
  const livingNpcs = useMemo(() => state.npcs.filter((n) => n.alive), [state.npcs]);
  const livingChildren = useMemo(
    () => livingNpcs.filter((n) => n.relation === 'child'),
    [livingNpcs],
  );
  const hasSpouse = livingNpcs.some((n) => n.relation === 'spouse');
  const hasPartner = livingNpcs.some((n) => n.relation === 'spouse' || n.relation === 'concubine');

  const [draftShares, setDraftShares] = useState<Record<string, number>>({});
  const [primaryHeirId, setPrimaryHeirId] = useState<string | undefined>(
    livingChildren.find((c) => c.isHeir)?.id ?? livingChildren[0]?.id,
  );

  const effectiveShares = useMemo(() => {
    const out: Record<string, number> = {};
    const equal = livingChildren.length > 0 ? Math.floor(100 / livingChildren.length) : 100;
    for (const c of livingChildren) {
      out[c.id] = draftShares[c.id] ?? c.heirShare ?? equal;
    }
    return out;
  }, [draftShares, livingChildren]);

  const disgruntledRisk = livingChildren.some(
    (c) => (effectiveShares[c.id] ?? 0) === 0 || ((effectiveShares[c.id] ?? 0) < 20 && c.affinity <= 35),
  );

  return (
    <div className="tm-stack" style={{ gap: '0.75rem' }}>
      {/* Clan Overview & Actions */}
      <div className="tm-card tm-card-gold">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Users size={16} />
            <span>ตระกูล{state.familyName} · รุ่นที่ {state.generation}</span>
          </h3>
          <span className="tm-badge tm-badge-gold">บารมี {state.clanPrestige}/100</span>
        </div>

        <div className="tm-action-grid">
          {!hasSpouse ? (
            <button
              type="button"
              className="tm-action-card"
              disabled={state.ap < 1 || state.character.age < 16 || state.silver < 5000}
              onClick={() => onAction(marryOrTakeConcubine(state, false))}
            >
              <span className="tm-action-card-title">
                <Heart size={14} />
                เกี้ยวมงคลวิวาห์
              </span>
              <span className="tm-action-card-meta">1 แรงกาย · {formatCurrency(5000, { compact: true })}</span>
            </button>
          ) : (
            <button
              type="button"
              className="tm-action-card"
              disabled={state.ap < 1 || state.silver < 8000}
              onClick={() => onAction(marryOrTakeConcubine(state, true))}
            >
              <span className="tm-action-card-title">
                <Heart size={14} />
                รับอนุภรรยาเรือนหลัง
              </span>
              <span className="tm-action-card-meta">1 แรงกาย · {formatCurrency(8000, { compact: true })}</span>
            </button>
          )}

          <button
            type="button"
            className="tm-action-card"
            disabled={state.ap < 1 || !hasPartner}
            onClick={() => onAction(tryHaveChild(state))}
          >
            <span className="tm-action-card-title">
              <Baby size={14} />
              กำเนิดทายาทสืบสกุล
            </span>
            <span className="tm-action-card-meta">1 แรงกาย · ถ่ายทอดพันธุกรรม</span>
          </button>

          <button
            type="button"
            className="tm-action-card"
            disabled={state.ap < 1}
            onClick={() => onAction(spendTimeWithAllFamily(state))}
          >
            <span className="tm-action-card-title">
              <Users size={14} />
              ใช้เวลากับทุกคน
            </span>
            <span className="tm-action-card-meta">1 แรงกาย · เพิ่มความสัมพันธ์ทั้งบ้าน</span>
          </button>

          <button
            type="button"
            className="tm-action-card"
            disabled={state.ap < 1}
            onClick={() => onAction(reconcileHousehold(state))}
          >
            <span className="tm-action-card-title">
              <Users size={14} />
              เลี้ยงน้ำชาปรองดอง
            </span>
            <span className="tm-action-card-meta">1 แรงกาย · ลดไฟหึงหวงเรือนใน</span>
          </button>
        </div>
      </div>

      {/* Will & Inheritance Share Editor */}
      {livingChildren.length > 0 && (
        <div className="tm-card">
          <div className="tm-section-header">
            <h3 className="tm-section-title">
              <ScrollText size={16} />
              <span>พินัยกรรมและสัดส่วนมรดก</span>
            </h3>
          </div>

          {disgruntledRisk && (
            <div className="tm-warning-banner" style={{ marginBottom: '0.55rem' }}>
              <div className="tm-warning-title">
                <AlertTriangle size={14} />
                <span>คำเตือนศึกสายเลือด!</span>
              </div>
              <div className="tm-warning-remedy">
                ทายาทที่ได้ส่วนแบ่งน้อยเกินไปหรือถูกตัดสิทธิ์อาจแปรพักตร์กลายเป็นคู่ปรับของทายาทเอกในรุ่นถัดไป
              </div>
            </div>
          )}

          <div className="tm-stack" style={{ gap: '0.5rem' }}>
            {livingChildren.map((child) => {
              const val = effectiveShares[child.id] ?? 0;
              return (
                <div key={child.id} className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
                  <div className="tm-row-between" style={{ marginBottom: '0.2rem' }}>
                    <label className="tm-row" style={{ gap: '0.35rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="primaryHeir"
                        checked={primaryHeirId === child.id || (!primaryHeirId && child.isHeir)}
                        onChange={() => setPrimaryHeirId(child.id)}
                      />
                      <strong style={{ fontSize: '0.86rem' }}>{child.name}</strong>
                    </label>
                    <span className="tm-badge tm-badge-gold">{val}%</span>
                  </div>
                  <input
                    type="range"
                    className="tm-range"
                    min={0}
                    max={100}
                    step={5}
                    value={val}
                    onChange={(e) =>
                      setDraftShares((prev) => ({
                        ...prev,
                        [child.id]: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="tm-btn tm-btn-primary tm-btn-sm tm-btn-block"
            style={{ marginTop: '0.5rem' }}
            onClick={() => onAction(setWillShares(state, effectiveShares, primaryHeirId))}
          >
            สลักพินัยกรรม (ปรับสมดุลรวม 100%)
          </button>
        </div>
      )}

      {/* NPC Portraits & Relationships */}
      <div className="tm-stack" style={{ gap: '0.52rem' }}>
        <h3 className="tm-section-title" style={{ margin: '0.1rem 0' }}>
          สมาชิกวงศ์ตระกูลและผู้เกี่ยวข้อง ({livingNpcs.length})
        </h3>
        {livingNpcs.map((npc) => (
          <div key={npc.id} className="tm-npc-card">
            <ChinesePortrait
              dna={npc.appearance}
              age={npc.age}
              gender={npc.gender}
              size={66}
              theme={theme}
              showFrame
              reducedMotion={reducedMotion}
            />
            <div className="tm-npc-body">
              <div className="tm-npc-name-row">
                <strong>{npc.name}</strong>
                <span className="tm-badge tm-badge-indigo">
                  {RELATION_LABELS_TH[npc.relation]} · {npc.age} ปี
                </span>
              </div>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>{npc.roleTitle}</div>

              <div className="tm-row tm-wrap" style={{ gap: '0.3rem', marginTop: '0.28rem' }}>
                <span
                  className={`tm-badge ${
                    npc.affinity >= 40
                      ? 'tm-badge-jade'
                      : npc.affinity < 0
                        ? 'tm-badge-cinnabar'
                        : ''
                  }`}
                >
                  ความสัมพันธ์ {npc.affinity}
                </span>
                {npc.jealousy !== undefined && npc.jealousy > 0 && (
                  <span
                    className={`tm-badge ${
                      npc.jealousy >= 65 ? 'tm-badge-cinnabar' : 'tm-badge-gold'
                    }`}
                  >
                    ไฟหึงหวง {npc.jealousy}%
                  </span>
                )}
                {npc.isPrimarySpouse && (
                  <span className="tm-badge tm-badge-gold">คู่ครองเอก</span>
                )}
                {npc.isHeir && (
                  <span className="tm-badge tm-badge-gold">ทายาทเอก</span>
                )}
                {npc.memoryFlags.map((flag) => (
                  <span key={flag} className="tm-badge">
                    {formatMemoryFlagTh(flag)}
                  </span>
                ))}
              </div>

              <div className="tm-npc-actions">
                <button
                  type="button"
                  className="tm-btn tm-btn-sm"
                  disabled={state.silver < 1500}
                  onClick={() => onAction(sendGiftToNpc(state, npc.id, 1500))}
                >
                  <Gift size={12} />
                  ของกำนัล ({formatCurrency(1500, { compact: true })})
                </button>
                {npc.relation === 'child' && (
                  <>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-jade"
                      disabled={state.ap < 1 || state.silver < 2000}
                      onClick={() => onAction(educateChild(state, npc.id, 'intellect'))}
                    >
                      จ้างอาจารย์สอนบุ๋น
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      disabled={state.ap < 1 || state.silver < 2000}
                      onClick={() => onAction(educateChild(state, npc.id, 'martial'))}
                    >
                      ฝึกยุทธ์ให้บุตร
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      disabled={state.ap < 1}
                      onClick={() => onAction(disciplineChild(state, npc.id))}
                    >
                      กวดขันเข้มงวด
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

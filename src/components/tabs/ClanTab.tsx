import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Baby,
  BookOpen,
  ChevronRight,
  Clock,
  Coins,
  Gift,
  Heart,
  HeartHandshake,
  Lock,
  MessageCircle,
  ScrollText,
  ShieldAlert,
  Smile,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { ChinesePortrait } from '../common';
import {
  askSupportFromNpc,
  disciplineChild,
  educateChild,
  formatMemoryFlagTh,
  getActivityLimit,
  getActivityRemaining,
  infantBondWithNpc,
  marryOrTakeConcubine,
  mendRelationWithNpc,
  reconcileHousehold,
  RELATION_LABELS_TH,
  sendGiftToNpc,
  setWillShares,
  spendTimeWithAllFamily,
  spendTimeWithNpc,
  talkToNpc,
  tryHaveChild,
  type ActionResult,
} from '../../engine';
import type { GameState, NpcPerson, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface ClanTabProps {
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
}

function affinityPct(val: number): number {
  return Math.max(0, Math.min(100, (val + 100) / 2));
}

function affinityColor(val: number): string {
  if (val >= 55) return '#1f7a58';
  if (val >= 20) return '#d49a2a';
  if (val >= -15) return '#d97724';
  return '#b83227';
}

function affinityLabel(val: number): string {
  if (val >= 75) return 'รักใคร่สนิทสนม';
  if (val >= 40) return 'อบอุ่นเป็นมิตร';
  if (val >= 10) return 'คุ้นเคย';
  if (val >= -15) return 'เฉยชา';
  if (val >= -50) return 'หมางเมิน';
  return 'เคียดแค้น';
}

function renderQuotaPill(state: GameState, key: Parameters<typeof getActivityRemaining>[1]) {
  const rem = getActivityRemaining(state, key);
  const lim = getActivityLimit(key);
  return (
    <span className={`tm-quota-pill ${rem === 0 ? 'is-done' : ''}`}>
      {rem === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${rem}/${lim}`}
    </span>
  );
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
  const npcGroups = useMemo(() => {
    const parents = livingNpcs.filter((n) => n.relation === 'father' || n.relation === 'mother');
    const partners = livingNpcs.filter((n) => n.relation === 'spouse' || n.relation === 'concubine');
    const children = livingNpcs.filter((n) => n.relation === 'child');
    const others = livingNpcs.filter(
      (n) =>
        n.relation !== 'father' &&
        n.relation !== 'mother' &&
        n.relation !== 'spouse' &&
        n.relation !== 'concubine' &&
        n.relation !== 'child',
    );
    return [
      { key: 'parents', label: 'พ่อแม่', npcs: parents },
      { key: 'partners', label: 'คู่ครองและอนุภรรยา', npcs: partners },
      { key: 'children', label: 'บุตร/ทายาท', npcs: children },
      { key: 'others', label: 'พี่น้องและคนใกล้ชิด', npcs: others },
    ].filter((g) => g.npcs.length > 0);
  }, [livingNpcs]);

  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [willOpen, setWillOpen] = useState(false);
  const [draftShares, setDraftShares] = useState<Record<string, number>>({});
  const [primaryHeirId, setPrimaryHeirId] = useState<string | undefined>(
    livingChildren.find((c) => c.isHeir)?.id ?? livingChildren[0]?.id,
  );

  // Always reflect fresh NPC data from gameState
  const selectedNpc: NpcPerson | null = useMemo(
    () => (selectedNpcId ? livingNpcs.find((n) => n.id === selectedNpcId) ?? null : null),
    [livingNpcs, selectedNpcId],
  );

  useEffect(() => {
    if (!selectedNpc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNpcId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNpc]);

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

  const remMarry = getActivityRemaining(state, 'marry');
  const remConcubine = getActivityRemaining(state, 'concubine');
  const remChild = getActivityRemaining(state, 'have_child');
  const remFamily = getActivityRemaining(state, 'family_time');
  const remReconcile = getActivityRemaining(state, 'reconcile');
  const remChat = getActivityRemaining(state, 'npc_chat');
  const remTime = getActivityRemaining(state, 'npc_time');
  const remSupport = getActivityRemaining(state, 'npc_support');
  const remMend = getActivityRemaining(state, 'npc_mend');
  const remGift = getActivityRemaining(state, 'send_gift');
  const remEducate = getActivityRemaining(state, 'educate_child');
  const remDiscipline = getActivityRemaining(state, 'discipline_child');
  const remBabyBond = getActivityRemaining(state, 'npc_baby_bond');
  const isInfant = state.character.age <= 3;
  const canTalkAge = state.character.age >= 4;
  const canGiftOrAskAge = state.character.age >= 6;

  const hasJealousy = livingNpcs.some((n) => (n.jealousy ?? 0) > 15);

  const runNpcAction = (res: ActionResult) => {
    // Keep sheet closed briefly so the animated ActivityOutcomeModal takes full center stage
    setSelectedNpcId(null);
    onAction(res);
  };

  const canAskSupport = (npc: NpcPerson) =>
    npc.relation === 'father' ||
    npc.relation === 'mother' ||
    npc.relation === 'spouse' ||
    npc.relation === 'sibling';

  const canMend = (npc: NpcPerson) => npc.affinity < 30 || (npc.jealousy ?? 0) > 20;

  const npcExpr = (npc: NpcPerson): 'calm' | 'happy' | 'angry' | 'sad' =>
    npc.affinity < -15 ? 'angry' : npc.affinity < 0 ? 'sad' : npc.age <= 7 ? 'happy' : 'calm';

  const renderNpcRow = (npc: NpcPerson) => {
    const pct = affinityPct(npc.affinity);
    const color = affinityColor(npc.affinity);
    return (
      <button
        key={npc.id}
        type="button"
        className="tm-oml-npc-row"
        onClick={() => setSelectedNpcId(npc.id)}
      >
        <div className="tm-npc-round-avatar">
          <ChinesePortrait
            dna={npc.appearance}
            age={npc.age}
            gender={npc.gender}
            expression={npcExpr(npc)}
            robeMode="custom"
            size={48}
            theme={theme}
            showFrame={false}
            transparentBg
            reducedMotion={reducedMotion}
          />
        </div>
        <div className="tm-oml-body">
          <div className="tm-oml-title" style={{ flexWrap: 'wrap' }}>
            <span>{npc.name}</span>
            <span className="tm-npc-rel-chip">{RELATION_LABELS_TH[npc.relation]}</span>
            {npc.isHeir && <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>ทายาทเอก</span>}
            {npc.isPrimarySpouse && <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>คู่ครองเอก</span>}
          </div>
          <div className="tm-oml-sub">
            {npc.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ {npc.age} ปี · {npc.roleTitle}
          </div>
          <div className="tm-npc-bar-row">
            <span className="tm-npc-bar-label">ความสัมพันธ์</span>
            <div className="tm-npc-bar-track">
              <div
                className="tm-npc-bar-fill"
                style={{ width: `${pct}%`, background: color }}
              />
            </div>
          </div>
          {npc.jealousy !== undefined && npc.jealousy > 15 && (
            <div className="tm-npc-bar-row" style={{ marginTop: 3 }}>
              <span className="tm-npc-bar-label" style={{ color: 'var(--danger-text)' }}>ไฟหึงหวง</span>
              <div className="tm-npc-bar-track">
                <div
                  className="tm-npc-bar-fill"
                  style={{
                    width: `${Math.min(100, npc.jealousy)}%`,
                    background: npc.jealousy >= 65 ? 'var(--accent-cinnabar)' : 'var(--accent-gold-bright)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
        <ChevronRight size={18} className="tm-oml-chevron" />
      </button>
    );
  };

  return (
    <div className="tm-stack" style={{ gap: '0.25rem' }}>
      <div className="tm-row-between" style={{ marginBottom: '0.2rem' }}>
        <h2 className="tm-oml-heading" style={{ margin: 0 }}>
          ความสัมพันธ์
        </h2>
        <span className="tm-badge tm-badge-gold">
          ตระกูล{state.familyName} · รุ่น {state.generation} · บารมี {state.clanPrestige}
        </span>
      </div>

      {/* Top Clean One More Life-Style Actions List */}
      <div className="tm-oml-list" style={{ marginTop: '0.35rem' }}>
        <button
          type="button"
          className={`tm-oml-row ${!canTalkAge || remFamily <= 0 ? 'is-locked' : ''}`}
          disabled={!canTalkAge || remFamily <= 0}
          onClick={() => onAction(spendTimeWithAllFamily(state))}
        >
          <span className={`tm-oml-icon ${canTalkAge ? 'tone-indigo' : 'tone-muted'}`}>
            <Users size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!canTalkAge && <Lock size={14} />}
              <span>ใช้เวลากับทุกคน</span>
              {canTalkAge && renderQuotaPill(state, 'family_time')}
            </div>
            <div className="tm-oml-sub">
              {!canTalkAge
                ? 'เปิดเมื่ออายุ 4 ปี'
                : 'จัดสำรับรวมญาติ เพิ่มความสัมพันธ์ทั้งบ้าน'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        {state.character.age >= 16 && (
          !hasSpouse ? (
            <button
              type="button"
              className={`tm-oml-row ${remMarry <= 0 || state.silver < 5000 ? 'is-locked' : ''}`}
              disabled={remMarry <= 0 || state.silver < 5000}
              onClick={() => onAction(marryOrTakeConcubine(state, false))}
            >
              <span className="tm-oml-icon tone-cinnabar"><Heart size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>เกี้ยวมงคลวิวาห์</span>
                  {renderQuotaPill(state, 'marry')}
                </div>
                <div className="tm-oml-sub">
                  สู่ขอคู่ครองเอก · {formatCurrency(5000, { compact: true })}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          ) : (
            <button
              type="button"
              className={`tm-oml-row ${remConcubine <= 0 || state.silver < 8000 ? 'is-locked' : ''}`}
              disabled={remConcubine <= 0 || state.silver < 8000}
              onClick={() => onAction(marryOrTakeConcubine(state, true))}
            >
              <span className="tm-oml-icon tone-cinnabar"><Heart size={20} /></span>
              <div className="tm-oml-body">
                <div className="tm-oml-title">
                  <span>รับอนุภรรยาเรือนหลัง</span>
                  {renderQuotaPill(state, 'concubine')}
                </div>
                <div className="tm-oml-sub">
                  ขยายวงศ์ตระกูล · {formatCurrency(8000, { compact: true })}
                </div>
              </div>
              <ChevronRight size={18} className="tm-oml-chevron" />
            </button>
          )
        )}

        {hasJealousy && (
          <button
            type="button"
            className={`tm-oml-row ${remReconcile <= 0 ? 'is-locked' : ''}`}
            disabled={remReconcile <= 0}
            onClick={() => onAction(reconcileHousehold(state))}
          >
            <span className="tm-oml-icon tone-gold"><HeartHandshake size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">
                <span>เลี้ยงน้ำชาปรองดอง</span>
                {renderQuotaPill(state, 'reconcile')}
              </div>
              <div className="tm-oml-sub">ลดไฟหึงหวงและความขัดแย้งในเรือนหลัง</div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        )}

        {livingChildren.length > 0 && (
          <button
            type="button"
            className="tm-oml-row"
            onClick={() => setWillOpen((v) => !v)}
          >
            <span className="tm-oml-icon tone-gold"><ScrollText size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">พินัยกรรมและสัดส่วนมรดก</div>
              <div className="tm-oml-sub">
                {disgruntledRisk
                  ? 'ระวัง! มีทายาทเสี่ยงแปรพักตร์'
                  : `ทายาท ${livingChildren.length} คน · แตะเพื่อ${willOpen ? 'ซ่อน' : 'จัดสรร'}`}
              </div>
            </div>
            <ChevronRight
              size={18}
              className="tm-oml-chevron"
              style={{ transform: willOpen ? 'rotate(90deg)' : undefined, transition: 'transform 0.16s ease' }}
            />
          </button>
        )}
      </div>

      {/* Collapsible Will Editor */}
      {willOpen && livingChildren.length > 0 && (
        <div className="tm-card anim-scroll-unfold" style={{ marginTop: '0.5rem' }}>
          {disgruntledRisk && (
            <div className="tm-warning-banner" style={{ marginBottom: '0.55rem' }}>
              <div className="tm-warning-title">
                <AlertTriangle size={14} />
                <span>คำเตือนศึกสายเลือด!</span>
              </div>
              <div className="tm-warning-remedy">
                ทายาทที่ได้ส่วนแบ่งน้อยเกินไปหรือถูกตัดสิทธิ์อาจแปรพักตร์กลายเป็นคู่ปรับของทายาทเอก
              </div>
            </div>
          )}

          <div className="tm-stack" style={{ gap: '0.45rem' }}>
            {livingChildren.map((child) => {
              const val = effectiveShares[child.id] ?? 0;
              return (
                <div key={child.id} className="tm-card" style={{ padding: '0.48rem 0.62rem' }}>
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

      {/* Grouped NPC Roster (พ่อแม่ · คู่ครองและอนุภรรยา · บุตร/ทายาท · พี่น้องและคนใกล้ชิด) */}
      {npcGroups.map((group) => (
        <React.Fragment key={group.key}>
          <div className="tm-oml-section-label">
            {group.label} ({group.npcs.length})
          </div>
          <div className="tm-oml-list">
            {group.npcs.map(renderNpcRow)}
          </div>
        </React.Fragment>
      ))}

      {/* Tappable NPC Detail & Interaction Sheet (portaled to body so it floats cleanly above bottom nav) */}
      {selectedNpc && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="npc-sheet-title"
          onClick={() => setSelectedNpcId(null)}
        >
          <div
            className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Header */}
            <div className="tm-npc-sheet-head">
              <div className="tm-npc-sheet-avatar">
                <ChinesePortrait
                  dna={selectedNpc.appearance}
                  age={selectedNpc.age}
                  gender={selectedNpc.gender}
                  expression={npcExpr(selectedNpc)}
                  robeMode="custom"
                  size={68}
                  theme={theme}
                  showFrame={false}
                  transparentBg
                  reducedMotion={reducedMotion}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tm-row tm-wrap" style={{ gap: '0.35rem' }}>
                  <h2 id="npc-sheet-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                    {selectedNpc.name}
                  </h2>
                  <span className="tm-npc-rel-chip">{RELATION_LABELS_TH[selectedNpc.relation]}</span>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                  {selectedNpc.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ {selectedNpc.age} ปี · {selectedNpc.roleTitle}
                </div>
              </div>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setSelectedNpcId(null)}
                aria-label="ปิดหน้าต่าง"
              >
                <X size={18} />
              </button>
            </div>

            {/* Relation Status Box */}
            <div className="tm-npc-sheet-stats">
              <div className="tm-row-between" style={{ fontSize: '0.84rem' }}>
                <strong>ความสัมพันธ์</strong>
                <span style={{ fontWeight: 800, color: affinityColor(selectedNpc.affinity) }}>
                  {affinityLabel(selectedNpc.affinity)} ({selectedNpc.affinity})
                </span>
              </div>
              <div className="tm-npc-bar-track" style={{ height: 8, marginTop: 5 }}>
                <div
                  className="tm-npc-bar-fill"
                  style={{
                    width: `${affinityPct(selectedNpc.affinity)}%`,
                    background: affinityColor(selectedNpc.affinity),
                  }}
                />
              </div>

              {selectedNpc.jealousy !== undefined && selectedNpc.jealousy > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div className="tm-row-between" style={{ fontSize: '0.8rem' }}>
                    <span style={{ fontWeight: 700, color: 'var(--danger-text)' }}>ไฟหึงหวง</span>
                    <span style={{ fontWeight: 700 }}>{selectedNpc.jealousy}%</span>
                  </div>
                  <div className="tm-npc-bar-track" style={{ height: 6, marginTop: 4 }}>
                    <div
                      className="tm-npc-bar-fill"
                      style={{
                        width: `${Math.min(100, selectedNpc.jealousy)}%`,
                        background: selectedNpc.jealousy >= 65 ? 'var(--accent-cinnabar)' : 'var(--accent-gold-bright)',
                      }}
                    />
                  </div>
                </div>
              )}

              {selectedNpc.memoryFlags.length > 0 && (
                <div className="tm-row tm-wrap" style={{ gap: '0.3rem', marginTop: 8 }}>
                  {selectedNpc.memoryFlags.map((flag) => (
                    <span key={flag} className="tm-badge">
                      {formatMemoryFlagTh(flag)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Clean Action Rows inside NPC Sheet */}
            <div className="tm-oml-section-label" style={{ marginTop: '0.15rem' }}>
              การปฏิสัมพันธ์
            </div>
            <div className="tm-oml-list">
              {isInfant && (
                <>
                  <button
                    type="button"
                    className={`tm-oml-row ${remBabyBond <= 0 ? 'is-locked' : ''}`}
                    disabled={remBabyBond <= 0}
                    onClick={() => runNpcAction(infantBondWithNpc(state, selectedNpc.id, 'smile'))}
                  >
                    <span className="tm-oml-icon tone-jade"><Smile size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ยิ้มอ้อนและซุกอ้อมอก</span>
                        {renderQuotaPill(state, 'npc_baby_bond')}
                      </div>
                      <div className="tm-oml-sub">วัยทารก · สร้างความผูกพันและความเอ็นดู</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remBabyBond <= 0 ? 'is-locked' : ''}`}
                    disabled={remBabyBond <= 0}
                    onClick={() => runNpcAction(infantBondWithNpc(state, selectedNpc.id, 'cry'))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><Baby size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ร้องไห้เรียกให้มาอุ้ม</span>
                        {renderQuotaPill(state, 'npc_baby_bond')}
                      </div>
                      <div className="tm-oml-sub">วัยทารก · เรียกความสนใจให้ผู้ใหญ่เข้ามาปลอบ</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>
                </>
              )}

              <button
                type="button"
                className={`tm-oml-row ${!canTalkAge || remChat <= 0 ? 'is-locked' : ''}`}
                disabled={!canTalkAge || remChat <= 0}
                onClick={() => runNpcAction(talkToNpc(state, selectedNpc.id))}
              >
                <span className={`tm-oml-icon ${canTalkAge ? 'tone-jade' : 'tone-muted'}`}>
                  <MessageCircle size={19} />
                </span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title">
                    {!canTalkAge && <Lock size={14} />}
                    <span>สนทนาและชมเชย</span>
                    {canTalkAge && renderQuotaPill(state, 'npc_chat')}
                  </div>
                  <div className="tm-oml-sub">
                    {!canTalkAge ? 'เปิดเมื่ออายุ 4 ปี' : 'ฟรี · ไถ่ถามสารทุกข์สุกดิบ เพิ่มความสนิทสนม'}
                  </div>
                </div>
                <ChevronRight size={17} className="tm-oml-chevron" />
              </button>

              <button
                type="button"
                className={`tm-oml-row ${!canTalkAge || remTime <= 0 ? 'is-locked' : ''}`}
                disabled={!canTalkAge || remTime <= 0}
                onClick={() => runNpcAction(spendTimeWithNpc(state, selectedNpc.id))}
              >
                <span className={`tm-oml-icon ${canTalkAge ? 'tone-indigo' : 'tone-muted'}`}>
                  <Clock size={19} />
                </span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title">
                    {!canTalkAge && <Lock size={14} />}
                    <span>จิบชา / ใช้เวลาร่วมกัน</span>
                    {canTalkAge && renderQuotaPill(state, 'npc_time')}
                  </div>
                  <div className="tm-oml-sub">
                    {!canTalkAge ? 'เปิดเมื่ออายุ 4 ปี' : 'ฟรี · กระชับสายใยอย่างลึกซึ้งและผ่อนคลายใจ'}
                  </div>
                </div>
                <ChevronRight size={17} className="tm-oml-chevron" />
              </button>

              <button
                type="button"
                className={`tm-oml-row ${!canGiftOrAskAge || remGift <= 0 || state.silver < 1500 ? 'is-locked' : ''}`}
                disabled={!canGiftOrAskAge || remGift <= 0 || state.silver < 1500}
                onClick={() => runNpcAction(sendGiftToNpc(state, selectedNpc.id, 1500))}
              >
                <span className={`tm-oml-icon ${canGiftOrAskAge ? 'tone-gold' : 'tone-muted'}`}>
                  <Gift size={19} />
                </span>
                <div className="tm-oml-body">
                  <div className="tm-oml-title">
                    {!canGiftOrAskAge && <Lock size={14} />}
                    <span>มอบของกำนัล</span>
                    {canGiftOrAskAge && renderQuotaPill(state, 'send_gift')}
                  </div>
                  <div className="tm-oml-sub">
                    {!canGiftOrAskAge
                      ? 'เปิดเมื่ออายุ 6 ปี'
                      : `จ่าย ${formatCurrency(1500, { compact: true })} · เพิ่มความสัมพันธ์รวดเร็ว`}
                  </div>
                </div>
                <ChevronRight size={17} className="tm-oml-chevron" />
              </button>

              {canAskSupport(selectedNpc) && (
                <button
                  type="button"
                  className={`tm-oml-row ${!canGiftOrAskAge || remSupport <= 0 ? 'is-locked' : ''}`}
                  disabled={!canGiftOrAskAge || remSupport <= 0}
                  onClick={() => runNpcAction(askSupportFromNpc(state, selectedNpc.id))}
                >
                  <span className={`tm-oml-icon ${canGiftOrAskAge ? 'tone-gold' : 'tone-muted'}`}>
                    <Coins size={19} />
                  </span>
                  <div className="tm-oml-body">
                    <div className="tm-oml-title">
                      {!canGiftOrAskAge && <Lock size={14} />}
                      <span>ขอเงินค่าขนม / ความช่วยเหลือ</span>
                      {canGiftOrAskAge && renderQuotaPill(state, 'npc_support')}
                    </div>
                    <div className="tm-oml-sub">
                      {!canGiftOrAskAge
                        ? 'เปิดเมื่ออายุ 6 ปี'
                        : 'ขึ้นกับความสนิทสนม อาจได้รับหรือถูกปฏิเสธ'}
                    </div>
                  </div>
                  <ChevronRight size={17} className="tm-oml-chevron" />
                </button>
              )}

              {canMend(selectedNpc) && (
                <button
                  type="button"
                  className={`tm-oml-row ${!canTalkAge || remMend <= 0 ? 'is-locked' : ''}`}
                  disabled={!canTalkAge || remMend <= 0}
                  onClick={() => runNpcAction(mendRelationWithNpc(state, selectedNpc.id))}
                >
                  <span className={`tm-oml-icon ${canTalkAge ? 'tone-cinnabar' : 'tone-muted'}`}>
                    <HeartHandshake size={19} />
                  </span>
                  <div className="tm-oml-body">
                    <div className="tm-oml-title">
                      {!canTalkAge && <Lock size={14} />}
                      <span>ขออภัยและปรับความเข้าใจ</span>
                      {canTalkAge && renderQuotaPill(state, 'npc_mend')}
                    </div>
                    <div className="tm-oml-sub">
                      {!canTalkAge ? 'เปิดเมื่ออายุ 4 ปี' : 'คลายปมบาดหมางและลดไฟหึงหวง'}
                    </div>
                  </div>
                  <ChevronRight size={17} className="tm-oml-chevron" />
                </button>
              )}

              {(selectedNpc.relation === 'spouse' || selectedNpc.relation === 'concubine') && (
                <button
                  type="button"
                  className={`tm-oml-row ${state.character.age < 16 || remChild <= 0 ? 'is-locked' : ''}`}
                  disabled={state.character.age < 16 || remChild <= 0}
                  onClick={() => runNpcAction(tryHaveChild(state, Math.random, selectedNpc.id))}
                >
                  <span className={`tm-oml-icon ${state.character.age >= 16 ? 'tone-cinnabar' : 'tone-muted'}`}>
                    <Baby size={19} />
                  </span>
                  <div className="tm-oml-body">
                    <div className="tm-oml-title">
                      {state.character.age < 16 && <Lock size={14} />}
                      <span>กำเนิดทายาทสืบสกุล</span>
                      {state.character.age >= 16 && renderQuotaPill(state, 'have_child')}
                    </div>
                    <div className="tm-oml-sub">
                      {state.character.age < 16
                        ? 'เปิดเมื่ออายุ 16 ปี'
                        : `ให้กำเนิดบุตรร่วมกับ${selectedNpc.name} ถ่ายทอดพันธุกรรม`}
                    </div>
                  </div>
                  <ChevronRight size={17} className="tm-oml-chevron" />
                </button>
              )}

              {selectedNpc.relation === 'child' && (
                <>
                  <button
                    type="button"
                    className={`tm-oml-row ${remEducate <= 0 || state.silver < 2000 ? 'is-locked' : ''}`}
                    disabled={remEducate <= 0 || state.silver < 2000}
                    onClick={() => runNpcAction(educateChild(state, selectedNpc.id, 'intellect'))}
                  >
                    <span className="tm-oml-icon tone-indigo"><BookOpen size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>จ้างอาจารย์สอนบุ๋น</span>
                        {renderQuotaPill(state, 'educate_child')}
                      </div>
                      <div className="tm-oml-sub">
                        จ่าย {formatCurrency(2000, { compact: true })} · เสริมปัญญาบุตร (ใช้โควตาฝึกอบรมร่วมกัน/ปี)
                      </div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remEducate <= 0 || state.silver < 2000 ? 'is-locked' : ''}`}
                    disabled={remEducate <= 0 || state.silver < 2000}
                    onClick={() => runNpcAction(educateChild(state, selectedNpc.id, 'martial'))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><Swords size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ฝึกยุทธ์ให้บุตร</span>
                        {renderQuotaPill(state, 'educate_child')}
                      </div>
                      <div className="tm-oml-sub">
                        จ่าย {formatCurrency(2000, { compact: true })} · เสริมวรยุทธ์บุตร (ใช้โควตาฝึกอบรมร่วมกัน/ปี)
                      </div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remDiscipline <= 0 ? 'is-locked' : ''}`}
                    disabled={remDiscipline <= 0}
                    onClick={() => runNpcAction(disciplineChild(state, selectedNpc.id))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><ShieldAlert size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>กวดขันอย่างเข้มงวด</span>
                        {renderQuotaPill(state, 'discipline_child')}
                      </div>
                      <div className="tm-oml-sub">เพิ่มความสามารถแต่อาจทำให้บุตรน้อยใจ</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

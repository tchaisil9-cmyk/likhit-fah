import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Baby,
  BookOpen,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  Flame,
  Flower2,
  Gem,
  Gift,
  GitFork,
  Heart,
  HeartCrack,
  HeartHandshake,
  Lock,
  Mail,
  MessageCircle,
  ScrollText,
  ShieldAlert,
  Smile,
  Sparkles,
  Swords,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { ChinesePortrait, FamilyTreeView } from '../common';
import { MatchmakerModal } from '../modals/MatchmakerModal';
import {
  askSupportFromNpc,
  BETROTHAL_ITEMS,
  disciplineChild,
  doRomanceAction,
  educateChild,
  formatMemoryFlagTh,
  getActivityLimit,
  getActivityRemaining,
  getNpcRelationLabelTh,
  hireMatchmaker,
  infantBondWithNpc,
  meetNewCrush,
  mendRelationWithNpc,
  reconcileHousehold,
  sendGiftToNpc,
  setWillShares,
  spendTimeWithAllFamily,
  spendTimeWithNpc,
  talkToNpc,
  WEDDING_TIERS,
  type ActionResult,
  type BetrothalItemDef,
  type WeddingTierDef,
} from '../../engine';
import type { GameState, NpcPerson, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface ClanTabProps {
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
  onDeleteAncestors?: (ids: string[], label: string) => void;
  isAdmin?: boolean;
  onSilentUpdateState?: (next: GameState) => void;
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

function renderQuotaPill(
  state: GameState,
  key: Parameters<typeof getActivityRemaining>[1],
  scopeId?: string,
) {
  const rem = getActivityRemaining(state, key, scopeId);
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
  onDeleteAncestors,
  isAdmin = false,
  onSilentUpdateState,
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
    const lovers = livingNpcs.filter((n) => n.relation === 'lover');
    const crushes = livingNpcs.filter((n) => n.relation === 'crush');
    const children = livingNpcs.filter((n) => n.relation === 'child');
    const others = livingNpcs.filter(
      (n) =>
        n.relation !== 'father' &&
        n.relation !== 'mother' &&
        n.relation !== 'spouse' &&
        n.relation !== 'concubine' &&
        n.relation !== 'lover' &&
        n.relation !== 'crush' &&
        n.relation !== 'child',
    );
    return [
      { key: 'partners', label: 'คู่ครองและภรรยารอง', npcs: partners },
      { key: 'lovers', label: 'คนรักและคู่หมั้น', npcs: lovers },
      { key: 'crushes', label: 'คนคุย', npcs: crushes },
      { key: 'parents', label: 'พ่อแม่', npcs: parents },
      { key: 'children', label: 'บุตร/ทายาท', npcs: children },
      { key: 'others', label: 'พี่น้องและคนใกล้ชิด', npcs: others },
    ].filter((g) => g.npcs.length > 0);
  }, [livingNpcs]);

  const [subView, setSubView] = useState<'list' | 'tree'>('list');
  const [matchmakerOpen, setMatchmakerOpen] = useState(false);
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [proposeNpcId, setProposeNpcId] = useState<string | null>(null);
  const [selectedBetrothal, setSelectedBetrothal] = useState<BetrothalItemDef['id']>('jade_hairpin');
  const [weddingNpcId, setWeddingNpcId] = useState<string | null>(null);
  const [selectedWeddingTier, setSelectedWeddingTier] = useState<WeddingTierDef['id']>('family');
  const [withPrenup, setWithPrenup] = useState(false);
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

  const remMeetCrush = getActivityRemaining(state, 'meet_crush');
  const remMatchmakerHire = getActivityRemaining(state, 'matchmaker_hire');
  const selId = selectedNpc?.id;
  const remRomLetter = getActivityRemaining(state, 'romance_letter', selId);
  const remRomCompliment = getActivityRemaining(state, 'romance_compliment', selId);
  const remRomFlirt = getActivityRemaining(state, 'romance_flirt', selId);
  const remRomDate = getActivityRemaining(state, 'romance_date', selId);
  const remRomConfess = getActivityRemaining(state, 'romance_confess', selId);
  const remRomIntimacy = getActivityRemaining(state, 'romance_intimacy', selId);
  const remRomMeal = getActivityRemaining(state, 'romance_meal', selId);
  const remRomBorrow = getActivityRemaining(state, 'romance_borrow', selId);
  const remRomSnoop = getActivityRemaining(state, 'romance_snoop', selId);
  const remRomTease = getActivityRemaining(state, 'romance_tease', selId);
  const remRomInsult = getActivityRemaining(state, 'romance_insult', selId);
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

  const isRomanticNpc = (npc: NpcPerson) =>
    npc.relation === 'crush' ||
    npc.relation === 'lover' ||
    npc.relation === 'spouse' ||
    npc.relation === 'concubine';

  const getNpcRomanceVal = (npc: NpcPerson) =>
    npc.romance ?? (npc.relation === 'spouse' ? 75 : npc.relation === 'lover' ? 60 : 30);

  const renderNpcRow = (npc: NpcPerson) => {
    const pct = affinityPct(npc.affinity);
    const color = affinityColor(npc.affinity);
    const romantic = isRomanticNpc(npc);
    const romanceVal = getNpcRomanceVal(npc);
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
            <span className={`tm-npc-rel-chip ${romantic ? 'is-romance' : ''}`}>
              {getNpcRelationLabelTh(npc, state.character.age, state.character.motherId)}
            </span>
            {npc.isHeir && <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>ทายาทเอก</span>}
            {npc.isPrimarySpouse && <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>คู่ครองเอก</span>}
            {npc.pregnant && <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.64rem' }}>ตั้งท้อง · คลอดปีหน้า</span>}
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
          {romantic && (
            <div className="tm-npc-bar-row" style={{ marginTop: 3 }}>
              <span className="tm-npc-bar-label" style={{ color: '#c0396a' }}>โรแมนติก</span>
              <div className="tm-npc-bar-track">
                <div
                  className="tm-npc-bar-fill tm-romance-bar-fill"
                  style={{ width: `${Math.min(100, Math.max(0, romanceVal))}%` }}
                />
              </div>
            </div>
          )}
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

  const deceasedCount = useMemo(() => {
    const deadNpcs = state.npcs.filter(
      (n) =>
        !n.alive &&
        (n.relation === 'father' ||
          n.relation === 'mother' ||
          n.relation === 'spouse' ||
          n.relation === 'concubine' ||
          n.relation === 'sibling' ||
          n.relation === 'nephew_niece' ||
          n.relation === 'child'),
    ).length;
    const seen = new Set<string>();
    let clanAnc = 0;
    for (const a of state.ancestors) {
      if (a.familyName === state.familyName && !seen.has(a.id)) {
        seen.add(a.id);
        clanAnc++;
      }
    }
    return deadNpcs + clanAnc;
  }, [state.ancestors, state.familyName, state.npcs]);

  return (
    <div className="tm-stack" style={{ gap: '0.25rem' }}>
      <div className="tm-row-between" style={{ marginBottom: '0.2rem', flexWrap: 'wrap', gap: '0.35rem' }}>
        <h2 className="tm-oml-heading" style={{ margin: 0 }}>
          ความสัมพันธ์
        </h2>
        <span className="tm-badge tm-badge-gold">
          ตระกูล{state.familyName} · รุ่น {state.generation} · บารมี {state.clanPrestige}
        </span>
      </div>

      {/* Sub-view Switcher: รายชื่อผู้คน vs ผังตระกูล (รากต้นไม้) */}
      <div className="tm-option-pills" style={{ margin: '0.2rem 0 0.25rem' }}>
        <button
          type="button"
          className={`tm-pill-btn ${subView === 'list' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={() => setSubView('list')}
        >
          <Users size={14} />
          <span>ผู้คน ({livingNpcs.length})</span>
        </button>
        <button
          type="button"
          className={`tm-pill-btn ${subView === 'tree' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={() => setSubView('tree')}
        >
          <GitFork size={14} />
          <span>ผังตระกูล</span>
          {deceasedCount > 0 && (
            <span style={{ fontSize: '0.68rem', opacity: 0.85 }}>
              (ล่วงลับ {deceasedCount})
            </span>
          )}
        </button>
      </div>

      {subView === 'tree' ? (
        <FamilyTreeView
          state={state}
          theme={theme}
          reducedMotion={reducedMotion}
          onSelectLivingNpc={(id) => setSelectedNpcId(id)}
          onDeleteAncestors={onDeleteAncestors}
        />
      ) : (
        <>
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

        {!hasSpouse && (
          <button
            type="button"
            className={`tm-oml-row ${state.character.age < 14 || remMeetCrush <= 0 ? 'is-locked' : ''}`}
            disabled={state.character.age < 14 || remMeetCrush <= 0}
            onClick={() => onAction(meetNewCrush(state))}
          >
            <span className={`tm-oml-icon ${state.character.age >= 14 ? 'tone-cinnabar' : 'tone-muted'}`}>
              <Sparkles size={20} />
            </span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">
                {state.character.age < 14 && <Lock size={14} />}
                <span>หาคนคุย (แวะงานชมโคม)</span>
                {state.character.age >= 14 && renderQuotaPill(state, 'meet_crush')}
              </div>
              <div className="tm-oml-sub">
                {state.character.age < 14
                  ? 'เปิดเมื่ออายุ 14 ปี'
                  : 'พบปะสานสัมพันธ์: คนคุย → คนรัก → คู่หมั้น → แต่งงาน'}
              </div>
            </div>
            <ChevronRight size={18} className="tm-oml-chevron" />
          </button>
        )}

        <button
          type="button"
          className={`tm-oml-row ${state.character.age < 14 || remMatchmakerHire <= 0 ? 'is-locked' : ''}`}
          disabled={state.character.age < 14 || remMatchmakerHire <= 0}
          onClick={() => setMatchmakerOpen(true)}
        >
          <span className={`tm-oml-icon ${state.character.age >= 14 && remMatchmakerHire > 0 ? 'tone-gold' : 'tone-muted'}`}>
            <HeartHandshake size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {state.character.age < 14 && <Lock size={14} />}
              <span>จ้างแม่สื่อ (เลือกคู่จาก 4 คน)</span>
              {state.character.age >= 14 && renderQuotaPill(state, 'matchmaker_hire')}
            </div>
            <div className="tm-oml-sub">
              {state.character.age < 14
                ? 'เปิดเมื่ออายุ 14 ปี'
                : remMatchmakerHire <= 0
                  ? 'ปีนี้เจ้าเลือกคู่ผ่านแม่สื่อแล้ว'
                  : hasSpouse
                    ? 'มีภรรยาเอกแล้ว — จัดหาได้เฉพาะภรรยารอง (8 ตำลึงเงิน)'
                    : 'ยังไม่มีภรรยา — จัดหาได้เฉพาะคนคุย (1 ตำลึงเงิน)'}
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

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

      {/* Grouped NPC Roster (พ่อแม่ · คู่ครองและภรรยารอง · บุตร/ทายาท · พี่น้องและคนใกล้ชิด) */}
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
        </>
      )}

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
                  <span className={`tm-npc-rel-chip ${isRomanticNpc(selectedNpc) ? 'is-romance' : ''}`}>
                    {getNpcRelationLabelTh(selectedNpc, state.character.age, state.character.motherId)}
                  </span>
                  {selectedNpc.pregnant && (
                    <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.66rem' }}>ตั้งท้อง · คลอดปีหน้า</span>
                  )}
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

              {isRomanticNpc(selectedNpc) && (
                <div style={{ marginTop: 8 }}>
                  <div className="tm-row-between" style={{ fontSize: '0.8rem' }}>
                    <span style={{ fontWeight: 700, color: '#c0396a' }}>โรแมนติก / จิตใจปฏิพัทธ์</span>
                    <span style={{ fontWeight: 700 }}>{getNpcRomanceVal(selectedNpc)}%</span>
                  </div>
                  <div className="tm-npc-bar-track" style={{ height: 7, marginTop: 4 }}>
                    <div
                      className="tm-npc-bar-fill tm-romance-bar-fill"
                      style={{ width: `${Math.min(100, Math.max(0, getNpcRomanceVal(selectedNpc)))}%` }}
                    />
                  </div>
                  {selectedNpc.betrothalItem && (
                    <div className="tm-muted" style={{ fontSize: '0.72rem', marginTop: 4 }}>
                      ของหมั้น: {selectedNpc.betrothalItem}
                      {selectedNpc.hasPrenup ? ' · มีหนังสือสินสอดก่อนสมรส' : ''}
                    </div>
                  )}
                </div>
              )}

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

            {/* Romance Progression Actions (คนคุย → คนรัก → คู่หมั้น → แต่งงาน) */}
            {isRomanticNpc(selectedNpc) && (
              <>
                <div className="tm-romance-sec-label">
                  เรื่องหัวใจ ({getNpcRelationLabelTh(selectedNpc, state.character.age, state.character.motherId)})
                </div>
                <div className="tm-oml-list">
                  {/* Stage-up primary button */}
                  {selectedNpc.relation === 'crush' && (
                    <button
                      type="button"
                      className="tm-oml-row"
                      onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'ask_date'))}
                    >
                      <span className="tm-oml-icon tone-cinnabar"><Heart size={19} /></span>
                      <div className="tm-oml-body">
                        <div className="tm-oml-title">ขอคบเป็นคนรัก</div>
                        <div className="tm-oml-sub">เลื่อนขั้นจากคนคุย → คนรัก (ขึ้นกับค่าโรแมนติกและเสน่ห์)</div>
                      </div>
                      <ChevronRight size={17} className="tm-oml-chevron" />
                    </button>
                  )}

                  {selectedNpc.relation === 'lover' && selectedNpc.romanceStage !== 'engaged' && (
                    <button
                      type="button"
                      className="tm-oml-row"
                      onClick={() => {
                        setSelectedBetrothal('jade_hairpin');
                        setProposeNpcId(selectedNpc.id);
                      }}
                    >
                      <span className="tm-oml-icon tone-gold"><Gem size={19} /></span>
                      <div className="tm-oml-body">
                        <div className="tm-oml-title">สู่ขอหมั้นหมาย</div>
                        <div className="tm-oml-sub">เลือกของหมั้น 3 ระดับ เพื่อก้าวสู่สถานะคู่หมั้น</div>
                      </div>
                      <ChevronRight size={17} className="tm-oml-chevron" />
                    </button>
                  )}

                  {selectedNpc.relation === 'lover' && selectedNpc.romanceStage === 'engaged' && (
                    <button
                      type="button"
                      className="tm-oml-row"
                      onClick={() => {
                        setSelectedWeddingTier('family');
                        setWithPrenup(false);
                        setWeddingNpcId(selectedNpc.id);
                      }}
                    >
                      <span className="tm-oml-icon tone-gold"><HeartHandshake size={19} /></span>
                      <div className="tm-oml-body">
                        <div className="tm-oml-title">จัดงานมงคลวิวาห์</div>
                        <div className="tm-oml-sub">เลือกระดับงานแต่งและหนังสือสินสอดก่อนสมรส</div>
                      </div>
                      <ChevronRight size={17} className="tm-oml-chevron" />
                    </button>
                  )}

                  <button
                    type="button"
                    className={`tm-oml-row ${remRomLetter <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomLetter <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'letter'))}
                  >
                    <span className="tm-oml-icon tone-indigo"><Mail size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ส่งจดหมายรัก</span>
                        {renderQuotaPill(state, 'romance_letter', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">ฟรี · เพิ่มค่าความสัมพันธ์และโรแมนติก</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remRomCompliment <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomCompliment <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'compliment'))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><Flower2 size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ชมโฉม</span>
                        {renderQuotaPill(state, 'romance_compliment', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">ฟรี · คำชมหวานชื่นให้ใจพองโต</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  {selectedNpc.relation === 'crush' && (
                    <button
                      type="button"
                      className={`tm-oml-row ${remRomFlirt <= 0 ? 'is-locked' : ''}`}
                      disabled={remRomFlirt <= 0}
                      onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'flirt'))}
                    >
                      <span className="tm-oml-icon tone-gold"><Smile size={19} /></span>
                      <div className="tm-oml-body">
                        <div className="tm-oml-title">
                          <span>หยอดคำหวาน</span>
                          {renderQuotaPill(state, 'romance_flirt', selectedNpc.id)}
                        </div>
                        <div className="tm-oml-sub">เสน่ห์สูงมีโอกาสสำเร็จมาก</div>
                      </div>
                      <ChevronRight size={17} className="tm-oml-chevron" />
                    </button>
                  )}

                  <button
                    type="button"
                    className={`tm-oml-row ${remRomDate <= 0 || state.silver < 600 ? 'is-locked' : ''}`}
                    disabled={remRomDate <= 0 || state.silver < 600}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'date'))}
                  >
                    <span className="tm-oml-icon tone-jade"><Sparkles size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ชวนเดินชมโคม</span>
                        {renderQuotaPill(state, 'romance_date', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">จ่าย {formatCurrency(600, { compact: true })} · เพิ่มโรแมนติกสูง</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  {selectedNpc.relation !== 'crush' && (
                    <>
                      <button
                        type="button"
                        className={`tm-oml-row ${remRomConfess <= 0 ? 'is-locked' : ''}`}
                        disabled={remRomConfess <= 0}
                        onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'confess_love'))}
                      >
                        <span className="tm-oml-icon tone-cinnabar"><Heart size={19} /></span>
                        <div className="tm-oml-body">
                          <div className="tm-oml-title">
                            <span>บอกรักซาบซึ้ง</span>
                            {renderQuotaPill(state, 'romance_confess', selectedNpc.id)}
                          </div>
                          <div className="tm-oml-sub">เพิ่มความรักและความผูกพันอย่างลึกซึ้ง</div>
                        </div>
                        <ChevronRight size={17} className="tm-oml-chevron" />
                      </button>

                      <button
                        type="button"
                        className={`tm-oml-row ${remRomIntimacy <= 0 ? 'is-locked' : ''}`}
                        disabled={remRomIntimacy <= 0}
                        onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'intimacy'))}
                      >
                        <span className="tm-oml-icon tone-cinnabar"><Flame size={19} /></span>
                        <div className="tm-oml-body">
                          <div className="tm-oml-title">
                            <span>ร่วมหออุ่นเตียง</span>
                            {renderQuotaPill(state, 'romance_intimacy', selectedNpc.id)}
                          </div>
                          <div className="tm-oml-sub">เพิ่มความใกล้ชิด · มีโอกาสให้กำเนิดทายาท</div>
                        </div>
                        <ChevronRight size={17} className="tm-oml-chevron" />
                      </button>
                    </>
                  )}
                </div>

                <div className="tm-romance-sec-label">ใช้เวลาด้วยกัน</div>
                <div className="tm-oml-list">
                  <button
                    type="button"
                    className={`tm-oml-row ${remRomMeal <= 0 || state.silver < 400 ? 'is-locked' : ''}`}
                    disabled={remRomMeal <= 0 || state.silver < 400}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'meal'))}
                  >
                    <span className="tm-oml-icon tone-gold"><Utensils size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ชวนร่วมโต๊ะอาหาร</span>
                        {renderQuotaPill(state, 'romance_meal', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">จ่าย {formatCurrency(400, { compact: true })} · ดื่มชาเสวยสำรับร่วมกัน</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>
                </div>

                <div className="tm-romance-sec-label">เรื่องเงิน</div>
                <div className="tm-oml-list">
                  <button
                    type="button"
                    className={`tm-oml-row ${remRomBorrow <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomBorrow <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'borrow_money'))}
                  >
                    <span className="tm-oml-icon tone-gold"><Coins size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ขอยืมเงิน</span>
                        {renderQuotaPill(state, 'romance_borrow', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">อาจได้เงินใช้หรือทำอีกฝ่ายขุ่นเคือง</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>
                </div>

                <div className="tm-romance-sec-label is-risk">เสี่ยง</div>
                <div className="tm-oml-list">
                  <button
                    type="button"
                    className={`tm-oml-row ${remRomSnoop <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomSnoop <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'snoop_letters'))}
                  >
                    <span className="tm-oml-icon tone-indigo"><Eye size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>แอบตรวจหีบจดหมาย</span>
                        {renderQuotaPill(state, 'romance_snoop', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">ระวังถูกจับได้หรือพบความลับบาดใจ</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remRomTease <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomTease <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'tease'))}
                  >
                    <span className="tm-oml-icon tone-gold"><Smile size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>หยอกเย้าแกล้งกัน</span>
                        {renderQuotaPill(state, 'romance_tease', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">อาจฮาหรือโดนงอน</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className={`tm-oml-row ${remRomInsult <= 0 ? 'is-locked' : ''}`}
                    disabled={remRomInsult <= 0}
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'insult'))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><ShieldAlert size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title">
                        <span>ต่อว่า / ดูถูก</span>
                        {renderQuotaPill(state, 'romance_insult', selectedNpc.id)}
                      </div>
                      <div className="tm-oml-sub">ทำให้ความสัมพันธ์และคุณธรรมลดลง</div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>

                  <button
                    type="button"
                    className="tm-oml-row"
                    onClick={() => runNpcAction(doRomanceAction(state, selectedNpc.id, 'breakup'))}
                  >
                    <span className="tm-oml-icon tone-cinnabar"><HeartCrack size={19} /></span>
                    <div className="tm-oml-body">
                      <div className="tm-oml-title" style={{ color: 'var(--danger-text)' }}>
                        {selectedNpc.relation === 'crush'
                          ? 'ตัดใจจากคนคุย'
                          : selectedNpc.relation === 'lover'
                            ? selectedNpc.romanceStage === 'engaged'
                              ? 'ถอนหมั้น'
                              : 'เลิกรา'
                            : 'ขอหย่าขาด'}
                      </div>
                      <div className="tm-oml-sub">
                        {selectedNpc.relation === 'spouse' || selectedNpc.relation === 'concubine'
                          ? selectedNpc.hasPrenup
                            ? 'มีหนังสือสินสอด เสียค่าธรรมเนียมน้อย'
                            : 'อาจต้องแบ่งสินสมรส 25%'
                          : 'ยุติความสัมพันธ์ทันที'}
                      </div>
                    </div>
                    <ChevronRight size={17} className="tm-oml-chevron" />
                  </button>
                </div>
              </>
            )}

            {/* Clean Action Rows inside NPC Sheet */}
            <div className="tm-oml-section-label" style={{ marginTop: '0.55rem' }}>
              การปฏิสัมพันธ์ทั่วไป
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

      {/* Matchmaker Modal (จ้างแม่สื่อเลือกคู่ 4 คน) */}
      <MatchmakerModal
        open={matchmakerOpen}
        state={state}
        theme={theme}
        reducedMotion={reducedMotion}
        isAdmin={isAdmin}
        onClose={() => setMatchmakerOpen(false)}
        onSelectCandidate={(candidate, purpose) => {
          onAction(hireMatchmaker(state, candidate, purpose));
        }}
        onSilentUpdateState={onSilentUpdateState}
      />

      {/* Betrothal Proposal Modal (สู่ขอหมั้นหมาย — เลือกของหมั้น 3 ระดับ) */}
      {proposeNpcId && (() => {
        const target = livingNpcs.find((n) => n.id === proposeNpcId);
        if (!target) return null;
        return createPortal(
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="สู่ขอหมั้นหมาย"
            onClick={() => setProposeNpcId(null)}
            style={{ zIndex: 150 }}
          >
            <div
              className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 420 }}
            >
              <div className="tm-row-between" style={{ marginBottom: '0.55rem' }}>
                <div className="tm-row" style={{ gap: '0.4rem' }}>
                  <Gem size={18} color="var(--accent-gold)" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>สู่ขอหมั้นหมายกับ {target.name}</h3>
                </div>
                <button type="button" className="tm-icon-btn" onClick={() => setProposeNpcId(null)} aria-label="ปิดหน้าต่าง">
                  <X size={18} />
                </button>
              </div>
              <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.65rem' }}>
                เลือกของหมั้นแทนใจ ยิ่งล้ำค่ายิ่งเพิ่มโอกาสตอบตกลงและค่าโรแมนติก
              </div>
              <div className="tm-stack" style={{ gap: '0.45rem', marginBottom: '0.8rem' }}>
                {BETROTHAL_ITEMS.map((item) => {
                  const selected = selectedBetrothal === item.id;
                  const canAfford = state.silver >= item.cost;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`tm-origin-card ${selected ? 'selected' : ''}`}
                      disabled={!canAfford}
                      style={{ textAlign: 'left', opacity: canAfford ? 1 : 0.55 }}
                      onClick={() => setSelectedBetrothal(item.id)}
                    >
                      <div className="tm-row-between">
                        <strong style={{ fontSize: '0.88rem' }}>{item.name}</strong>
                        <span className="tm-badge tm-badge-gold">{formatCurrency(item.cost, { compact: true })}</span>
                      </div>
                      <div className="tm-muted" style={{ fontSize: '0.75rem', marginTop: 2 }}>
                        {item.desc} · โรแมนติก +{item.romanceBonus}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="tm-btn" style={{ flex: 1 }} onClick={() => setProposeNpcId(null)}>
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-gold"
                  style={{ flex: 1 }}
                  disabled={
                    state.silver < (BETROTHAL_ITEMS.find((b) => b.id === selectedBetrothal)?.cost ?? 0)
                  }
                  onClick={() => {
                    const id = proposeNpcId;
                    setProposeNpcId(null);
                    runNpcAction(doRomanceAction(state, id, 'propose', { betrothalId: selectedBetrothal }));
                  }}
                >
                  <Gem size={15} />
                  <span>ยื่นของหมั้น</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        );
      })()}

      {/* Wedding Ceremony Modal (จัดงานมงคลวิวาห์ — 3 ระดับ + หนังสือสินสอดก่อนสมรส) */}
      {weddingNpcId && (() => {
        const target = livingNpcs.find((n) => n.id === weddingNpcId);
        if (!target) return null;
        return createPortal(
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="จัดงานมงคลวิวาห์"
            onClick={() => setWeddingNpcId(null)}
            style={{ zIndex: 150 }}
          >
            <div
              className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 420 }}
            >
              <div className="tm-row-between" style={{ marginBottom: '0.55rem' }}>
                <div className="tm-row" style={{ gap: '0.4rem' }}>
                  <HeartHandshake size={18} color="var(--accent-cinnabar)" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>งานมงคลวิวาห์กับ {target.name}</h3>
                </div>
                <button type="button" className="tm-icon-btn" onClick={() => setWeddingNpcId(null)} aria-label="ปิดหน้าต่าง">
                  <X size={18} />
                </button>
              </div>
              <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.65rem' }}>
                เลือกรูปแบบพิธีแต่งงานและตัดสินใจเรื่องหนังสือสินสอดก่อนสมรส
              </div>
              <div className="tm-stack" style={{ gap: '0.45rem', marginBottom: '0.7rem' }}>
                {WEDDING_TIERS.map((tier) => {
                  const selected = selectedWeddingTier === tier.id;
                  const canAfford = state.silver >= tier.cost;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      className={`tm-origin-card ${selected ? 'selected' : ''}`}
                      disabled={!canAfford}
                      style={{ textAlign: 'left', opacity: canAfford ? 1 : 0.55 }}
                      onClick={() => setSelectedWeddingTier(tier.id)}
                    >
                      <div className="tm-row-between">
                        <strong style={{ fontSize: '0.88rem' }}>{tier.name}</strong>
                        <span className="tm-badge tm-badge-gold">{formatCurrency(tier.cost, { compact: true })}</span>
                      </div>
                      <div className="tm-muted" style={{ fontSize: '0.75rem', marginTop: 2 }}>
                        {tier.desc} · บารมี +{tier.prestigeGain} · ความสุข +{tier.mindGain}
                      </div>
                    </button>
                  );
                })}
              </div>

              <label
                className="tm-card tm-row"
                style={{ gap: '0.5rem', padding: '0.55rem 0.7rem', marginBottom: '0.8rem', cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={withPrenup}
                  onChange={(e) => setWithPrenup(e.target.checked)}
                />
                <div style={{ fontSize: '0.78rem', lineHeight: 1.4 }}>
                  <strong>ทำหนังสือสินสอดก่อนสมรส</strong>
                  <div className="tm-muted">แยกทรัพย์สินเดิมชัดเจน (ลดความเสียหายหากหย่าในอนาคต)</div>
                </div>
              </label>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="tm-btn" style={{ flex: 1 }} onClick={() => setWeddingNpcId(null)}>
                  ยังไม่พร้อม
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  style={{ flex: 1 }}
                  disabled={
                    state.silver < (WEDDING_TIERS.find((t) => t.id === selectedWeddingTier)?.cost ?? 0)
                  }
                  onClick={() => {
                    const id = weddingNpcId;
                    setWeddingNpcId(null);
                    runNpcAction(
                      doRomanceAction(state, id, 'wed', {
                        weddingTierId: selectedWeddingTier,
                        withPrenup,
                      }),
                    );
                  }}
                >
                  <Heart size={15} />
                  <span>จัดพิธีวิวาห์</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        );
      })()}
    </div>
  );
};

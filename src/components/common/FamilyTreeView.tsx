import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ChevronDown, ChevronUp, Crown, Heart, ScrollText, Skull, Sparkles, Trash2, Users, X } from 'lucide-react';
import { ChinesePortrait } from './ChinesePortrait';
import { getNpcRelationLabelTh } from '../../engine';
import type { AncestorRecord, GameState, NpcPerson, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface FamilyTreeViewProps {
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onSelectLivingNpc: (npcId: string) => void;
  onDeleteAncestors?: (ids: string[], label: string) => void;
}

export interface ClanArchiveByFamilyProps {
  ancestors: AncestorRecord[];
  theme: ThemeMode;
  reducedMotion: boolean;
  title?: string;
  onDeleteAncestors?: (ids: string[], label: string) => void;
}

interface PendingDelete {
  ids: string[];
  title: string;
  detail: string;
  label: string;
}

type MemorialDetail =
  | { kind: 'ancestor'; data: AncestorRecord }
  | { kind: 'npc'; data: NpcPerson };

const DeleteConfirmDialog: React.FC<{
  pending: PendingDelete;
  reducedMotion: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ pending, reducedMotion, onCancel, onConfirm }) =>
  createPortal(
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ยืนยันการลบประวัติตระกูล"
      onClick={onCancel}
      style={{ zIndex: 160 }}
    >
      <div
        className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 380 }}
      >
        <div className="tm-row" style={{ gap: '0.55rem', marginBottom: '0.55rem' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'var(--danger-bg)',
              border: '1.5px solid var(--danger-border)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={20} color="var(--accent-cinnabar)" />
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>{pending.title}</h3>
          </div>
        </div>
        <p className="tm-muted" style={{ fontSize: '0.84rem', lineHeight: 1.5, margin: '0 0 0.85rem' }}>
          {pending.detail}
        </p>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="tm-btn" style={{ flex: 1 }} onClick={onCancel}>
            ยกเลิก
          </button>
          <button type="button" className="tm-btn tm-btn-danger" style={{ flex: 1 }} onClick={onConfirm}>
            <Trash2 size={14} />
            <span>ยืนยันลบถาวร</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );

function groupByFamily(records: AncestorRecord[]): Array<{ familyName: string; items: AncestorRecord[] }> {
  const map = new Map<string, AncestorRecord[]>();
  for (const r of records) {
    const key = r.familyName || 'ไม่ทราบนามสกุล';
    const arr = map.get(key) ?? [];
    arr.push(r);
    map.set(key, arr);
  }
  return Array.from(map.entries())
    .map(([familyName, items]) => ({
      familyName,
      items: [...items].sort((a, b) => a.generation - b.generation || a.birthYear - b.birthYear),
    }))
    .sort((a, b) => b.items.length - a.items.length);
}

/** Standalone clan-grouped archive (used both in TitleScreen drawer & collapsible past-clans panel). */
export const ClanArchiveByFamily: React.FC<ClanArchiveByFamilyProps> = ({
  ancestors,
  theme,
  reducedMotion,
  title,
  onDeleteAncestors,
}) => {
  const [memorial, setMemorial] = useState<AncestorRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const groups = useMemo(() => groupByFamily(ancestors), [ancestors]);

  if (ancestors.length === 0) {
    return (
      <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1rem' }}>
        ยังไม่มีป้ายจารึกบรรพชน ใช้ชีวิตจนสิ้นอายุขัยเพื่อจารึกชื่อไว้ในผังตระกูล
      </div>
    );
  }

  return (
    <div className="tm-stack" style={{ gap: '0.65rem' }}>
      {title && (
        <div className="tm-row" style={{ gap: '0.4rem' }}>
          <ScrollText size={16} />
          <strong>{title}</strong>
        </div>
      )}

      {groups.map((group) => (
        <div key={group.familyName} className="tm-tree-archive-card">
          <div className="tm-row-between" style={{ marginBottom: '0.55rem', gap: '0.4rem' }}>
            <strong style={{ fontSize: '0.92rem' }}>ตระกูล{group.familyName}</strong>
            <div className="tm-row" style={{ gap: '0.32rem' }}>
              <span className="tm-badge">
                {group.items.length} นาม · รุ่น {Math.min(...group.items.map((i) => i.generation))}–
                {Math.max(...group.items.map((i) => i.generation))}
              </span>
              {onDeleteAncestors && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  style={{ padding: '0.24rem 0.42rem' }}
                  aria-label={`ลบประวัติทั้งตระกูล${group.familyName}`}
                  title={`ลบประวัติทั้งตระกูล${group.familyName}`}
                  onClick={() =>
                    setPendingDelete({
                      ids: group.items.map((i) => i.id),
                      label: `ตระกูล${group.familyName}`,
                      title: `ยืนยันลบทั้งตระกูล${group.familyName}?`,
                      detail: `รายชื่อบรรพชนทั้งหมด ${group.items.length} นามในตระกูล${group.familyName}จะถูกลบออกจากประวัติถาวร ไม่สามารถย้อนกลับได้`,
                    })
                  }
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>
          <div className="tm-tree-archive-chain">
            {group.items.map((anc, idx) => (
              <React.Fragment key={anc.id}>
                {idx > 0 && <div className="tm-tree-stem-short" aria-hidden="true" />}
                <button
                  type="button"
                  className="tm-tree-node is-dead tm-tree-node-wide"
                  onClick={() => setMemorial(anc)}
                >
                  <div className="tm-tree-avatar is-dead">
                    <ChinesePortrait
                      dna={anc.appearance}
                      age={anc.ageAtDeath}
                      gender={anc.gender}
                      expression="calm"
                      qiRealm={anc.qiRealm}
                      size={44}
                      theme={theme}
                      showFrame={false}
                      transparentBg
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <div className="tm-tree-node-body">
                    <div className="tm-tree-node-name">
                      <span>{anc.fullName}</span>
                      <span className="tm-tree-status is-dead">
                        <Skull size={10} />
                        ล่วงลับ
                      </span>
                    </div>
                    <div className="tm-tree-node-meta">
                      รุ่นที่ {anc.generation} · อายุ {anc.ageAtDeath} ปี · {anc.epitaphTitle}
                    </div>
                    <div className="tm-tree-node-meta">
                      {anc.score.toLocaleString('en-US')} แต้ม · {formatCurrency(anc.finalWealth, { compact: true })}
                    </div>
                  </div>
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
      ))}

      {memorial &&
        createPortal(
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="ป้ายจารึกบรรพชน"
            onClick={() => setMemorial(null)}
            style={{ zIndex: 140 }}
          >
            <div
              className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 400 }}
            >
              <div className="tm-row-between" style={{ marginBottom: '0.5rem' }}>
                <strong style={{ fontSize: '0.98rem' }}>ป้ายจารึกบรรพชน</strong>
                <button type="button" className="tm-icon-btn" onClick={() => setMemorial(null)} aria-label="ปิดหน้าต่าง">
                  <X size={18} />
                </button>
              </div>
              <div className="tm-stack" style={{ alignItems: 'center', gap: '0.4rem', textAlign: 'center' }}>
                <div className="tm-tree-avatar is-dead" style={{ width: 82, height: 82 }}>
                  <ChinesePortrait
                    dna={memorial.appearance}
                    age={memorial.ageAtDeath}
                    gender={memorial.gender}
                    expression="calm"
                    qiRealm={memorial.qiRealm}
                    size={76}
                    theme={theme}
                    showFrame={false}
                    transparentBg
                    reducedMotion={reducedMotion}
                  />
                </div>
                <strong style={{ fontSize: '1.15rem' }}>{memorial.fullName}</strong>
                <span className="tm-tree-status is-dead">
                  <Skull size={11} />
                  ล่วงลับ · อายุ {memorial.ageAtDeath} ปี (รุ่นที่ {memorial.generation} ตระกูล{memorial.familyName})
                </span>
                <div className="tm-badge tm-badge-cinnabar">{memorial.epitaphTitle}</div>
                <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                  สาเหตุ: {memorial.causeOfDeath}
                </div>
                <div className="tm-action-grid" style={{ width: '100%', textAlign: 'left', marginTop: '0.35rem' }}>
                  <div className="tm-card" style={{ padding: '0.45rem 0.6rem' }}>
                    <div className="tm-muted" style={{ fontSize: '0.72rem' }}>แต้มลิขิตฟ้า</div>
                    <strong>{memorial.score.toLocaleString('en-US')} แต้ม</strong>
                  </div>
                  <div className="tm-card" style={{ padding: '0.45rem 0.6rem' }}>
                    <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ทรัพย์สุดท้าย</div>
                    <strong>{formatCurrency(memorial.finalWealth, { compact: true })}</strong>
                  </div>
                </div>
                {memorial.highlights.length > 0 && (
                  <div className="tm-card" style={{ width: '100%', textAlign: 'left', padding: '0.55rem 0.7rem' }}>
                    <div className="tm-muted" style={{ fontSize: '0.72rem', marginBottom: '0.25rem' }}>เหตุการณ์สำคัญ</div>
                    {memorial.highlights.slice(0, 4).map((h, i) => (
                      <div key={i} style={{ fontSize: '0.78rem', lineHeight: 1.45 }}>• {h}</div>
                    ))}
                  </div>
                )}
                {onDeleteAncestors && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-danger tm-btn-block"
                    style={{ marginTop: '0.3rem' }}
                    onClick={() =>
                      setPendingDelete({
                        ids: [memorial.id],
                        label: memorial.fullName,
                        title: `ยืนยันลบประวัติ「${memorial.fullName}」?`,
                        detail: `ป้ายจารึกรุ่นที่ ${memorial.generation} ตระกูล${memorial.familyName} (อายุ ${memorial.ageAtDeath} ปี) จะถูกลบถาวร ไม่สามารถย้อนกลับได้`,
                      })
                    }
                  >
                    <Trash2 size={14} />
                    <span>ลบประวัตินี้</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {pendingDelete && (
        <DeleteConfirmDialog
          pending={pendingDelete}
          reducedMotion={reducedMotion}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const target = pendingDelete;
            setPendingDelete(null);
            if (memorial && target.ids.includes(memorial.id)) setMemorial(null);
            onDeleteAncestors?.(target.ids, target.label);
          }}
        />
      )}
    </div>
  );
};

/**
 * Interactive generational root-tree view for the active clan:
 * - Upper tiers capped strictly at Great-Grandparents (ทวด = generation - 3)
 * - Explicitly maps deceased previous-player ancestors into พ่อ/แม่, ปู่ย่า, ทวด tiers
 * - Shows exact generation tag on every sibling (same generation as player)
 * - Nests children directly under their mother/spouse branch so lineage is obvious
 */
export const FamilyTreeView: React.FC<FamilyTreeViewProps> = ({
  state,
  theme,
  reducedMotion,
  onSelectLivingNpc,
  onDeleteAncestors,
}) => {
  const [memorial, setMemorial] = useState<MemorialDetail | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [showArchive, setShowArchive] = useState(false);

  const currentGen = state.generation;
  const minShownGen = Math.max(1, currentGen - 3); // cap strictly at ทวด (great-grandparents)

  // All family NPCs (both living and deceased)
  const parents = useMemo(
    () => state.npcs.filter((n) => n.relation === 'father' || n.relation === 'mother'),
    [state.npcs],
  );
  const partners = useMemo(
    () => state.npcs.filter((n) => n.relation === 'spouse' || n.relation === 'concubine'),
    [state.npcs],
  );
  const siblings = useMemo(
    () =>
      state.npcs
        .filter((n) => n.relation === 'sibling')
        .sort((a, b) => b.age - a.age),
    [state.npcs],
  );
  const children = useMemo(
    () => state.npcs.filter((n) => n.relation === 'child'),
    [state.npcs],
  );
  const nephews = useMemo(
    () => state.npcs.filter((n) => n.relation === 'nephew_niece'),
    [state.npcs],
  );

  // Split deduplicated ancestors into:
  // - Great-grandparents (รุ่นทวด: currentGen - 3)
  // - Grandparents (รุ่นปู่ย่า/ตายาย: currentGen - 2)
  // - Parents (รุ่นพ่อแม่: currentGen - 1, merged with parent NPCs without duplicating by name)
  // - Archive (older than ทวด OR unrelated familyName)
  const {
    greatGrandparents,
    grandparents,
    ancestorParents,
    archivedAncestors,
    displayedClanAncestorsCount,
  } = useMemo(() => {
    const seen = new Set<string>();
    const parentNpcNames = new Set(parents.map((p) => p.name));
    const ggp: AncestorRecord[] = [];
    const gp: AncestorRecord[] = [];
    const ap: AncestorRecord[] = [];
    const archived: AncestorRecord[] = [];

    for (const anc of state.ancestors) {
      if (seen.has(anc.id)) continue;
      seen.add(anc.id);

      if (anc.familyName !== state.familyName) {
        archived.push(anc);
        continue;
      }

      if (anc.generation === currentGen - 3 && anc.generation >= minShownGen) {
        ggp.push(anc);
      } else if (anc.generation === currentGen - 2 && anc.generation >= minShownGen) {
        gp.push(anc);
      } else if (anc.generation === currentGen - 1 && anc.generation >= minShownGen) {
        if (!parentNpcNames.has(anc.fullName)) {
          ap.push(anc);
        }
      } else if (anc.generation < currentGen - 3) {
        archived.push(anc);
      } else if (anc.generation >= currentGen) {
        // Rare edge case (e.g. parallel run with same surname) -> keep in archive cleanly
        archived.push(anc);
      }
    }

    return {
      greatGrandparents: ggp,
      grandparents: gp,
      ancestorParents: ap,
      archivedAncestors: archived,
      displayedClanAncestorsCount: ggp.length + gp.length + ap.length,
    };
  }, [currentGen, minShownGen, parents, state.ancestors, state.familyName]);

  // Group children under their exact mother/spouse branch!
  const { motherGroups, unlinkedChildren } = useMemo(() => {
    const partnerIds = new Set(partners.map((p) => p.id));
    const byMother = new Map<string, NpcPerson[]>();
    const unlinked: NpcPerson[] = [];
    for (const child of children) {
      if (child.motherId && partnerIds.has(child.motherId)) {
        const list = byMother.get(child.motherId) ?? [];
        list.push(child);
        byMother.set(child.motherId, list);
      } else {
        unlinked.push(child);
      }
    }
    return {
      motherGroups: partners.map((partner) => ({
        partner,
        kids: byMother.get(partner.id) ?? [],
      })),
      unlinkedChildren: unlinked,
    };
  }, [children, partners]);

  // Group nephews/nieces under their exact sibling parent
  const { siblingGroups, unlinkedNephews } = useMemo(() => {
    const siblingIds = new Set(siblings.map((s) => s.id));
    const byParent = new Map<string, NpcPerson[]>();
    const unlinked: NpcPerson[] = [];
    for (const nep of nephews) {
      if (nep.parentNpcId && siblingIds.has(nep.parentNpcId)) {
        const list = byParent.get(nep.parentNpcId) ?? [];
        list.push(nep);
        byParent.set(nep.parentNpcId, list);
      } else {
        unlinked.push(nep);
      }
    }
    return {
      siblingGroups: siblings.map((sib) => ({
        sib,
        kids: byParent.get(sib.id) ?? [],
      })),
      unlinkedNephews: unlinked,
    };
  }, [nephews, siblings]);

  const familyNpcs = useMemo(
    () => [...parents, ...partners, ...siblings, ...children, ...nephews],
    [parents, partners, siblings, children, nephews],
  );
  const livingCount = 1 + familyNpcs.filter((n) => n.alive).length;
  const deceasedCount =
    displayedClanAncestorsCount + familyNpcs.filter((n) => !n.alive).length;

  const renderAncestorNode = (anc: AncestorRecord, relationTag: string) => (
    <button
      key={anc.id}
      type="button"
      className="tm-tree-node is-dead tm-tree-node-wide"
      onClick={() => setMemorial({ kind: 'ancestor', data: anc })}
    >
      <div className="tm-tree-avatar is-dead">
        <ChinesePortrait
          dna={anc.appearance}
          age={anc.ageAtDeath}
          gender={anc.gender}
          expression="calm"
          qiRealm={anc.qiRealm}
          size={44}
          theme={theme}
          showFrame={false}
          transparentBg
          reducedMotion={reducedMotion}
        />
      </div>
      <div className="tm-tree-node-body">
        <div className="tm-tree-node-name">
          <span className="tm-tree-name-text">{anc.fullName}</span>
        </div>
        <div className="tm-tree-node-tags">
          <span className="tm-tree-rel-tag">{relationTag}</span>
          <span className="tm-tree-rel-tag">รุ่นที่ {anc.generation}</span>
          <span className="tm-tree-status is-dead">
            <Skull size={9} />
            ล่วงลับ
          </span>
        </div>
        <div className="tm-tree-node-meta">
          อายุ {anc.ageAtDeath} ปี · {anc.causeOfDeath}
        </div>
      </div>
    </button>
  );

  const renderNpcNode = (npc: NpcPerson, genNumber?: number) => {
    const dead = !npc.alive;
    return (
      <button
        key={npc.id}
        type="button"
        className={`tm-tree-node ${dead ? 'is-dead' : 'is-living'}`}
        onClick={() => {
          if (dead) {
            setMemorial({ kind: 'npc', data: npc });
          } else {
            onSelectLivingNpc(npc.id);
          }
        }}
      >
        <div className={`tm-tree-avatar ${dead ? 'is-dead' : 'is-living'}`}>
          <ChinesePortrait
            dna={npc.appearance}
            age={npc.age}
            gender={npc.gender}
            expression={dead ? 'calm' : npc.affinity < -15 ? 'angry' : npc.affinity < 0 ? 'sad' : 'calm'}
            robeMode="custom"
            size={44}
            theme={theme}
            showFrame={false}
            transparentBg
            reducedMotion={reducedMotion}
          />
        </div>
        <div className="tm-tree-node-body">
          <div className="tm-tree-node-name">
            <span className="tm-tree-name-text">{npc.name}</span>
          </div>
          <div className="tm-tree-node-tags">
            <span className="tm-tree-rel-tag">{getNpcRelationLabelTh(npc, state.character.age, state.character.motherId)}</span>
            {genNumber !== undefined && genNumber >= 1 && (
              <span className="tm-tree-rel-tag">รุ่นที่ {genNumber}</span>
            )}
            <span className={`tm-tree-status ${dead ? 'is-dead' : 'is-living'}`}>
              {dead ? (
                <>
                  <Skull size={9} />
                  ล่วงลับ
                </>
              ) : (
                <>
                  <span className="tm-tree-live-dot" aria-hidden="true" />
                  มีชีวิต
                </>
              )}
            </span>
          </div>
          <div className="tm-tree-node-meta">
            {npc.age} ปี
            {npc.isHeir && ' · ทายาทเอก'}
            {npc.isPrimarySpouse && ' · คู่ครองเอก'}
            {npc.pregnant && ' · ตั้งท้อง (คลอดปีหน้า)'}
            {dead && npc.deathCause ? ` · ${npc.deathCause}` : ''}
          </div>
        </div>
      </button>
    );
  };

  const hasParentsTier = parents.length > 0 || ancestorParents.length > 0;

  return (
    <div className="tm-stack" style={{ gap: '0.65rem', marginTop: '0.35rem', paddingBottom: '3.5rem' }}>
      {/* Legend & Clan Summary */}
      <div className="tm-tree-summary">
        <div className="tm-row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.92rem' }}>
            รากเหง้าตระกูล{state.familyName} (รุ่นที่ {currentGen})
          </strong>
          <div className="tm-row" style={{ gap: '0.35rem' }}>
            <span className="tm-tree-status is-living">
              <span className="tm-tree-live-dot" aria-hidden="true" />
              มีชีวิต {livingCount}
            </span>
            <span className="tm-tree-status is-dead">
              <Skull size={10} />
              ล่วงลับ {deceasedCount}
            </span>
          </div>
        </div>
        <div className="tm-muted" style={{ fontSize: '0.74rem', marginTop: '0.2rem' }}>
          แสดงสายตระกูลสูงสุดถึงรุ่นทวด · แตะผู้มีชีวิตเพื่อพูดคุย · แตะผู้ล่วงลับเพื่อดูป้ายจารึก
        </div>
      </div>

      {/* Main Root Tree Canvas */}
      <div className="tm-tree-canvas">
        {/* Tier 1: Great-Grandparents (รุ่นทวด: currentGen - 3) */}
        {greatGrandparents.length > 0 && (
          <>
            <div className="tm-tree-tier-label">
              <ScrollText size={12} />
              <span>รุ่นทวด (รุ่นที่ {currentGen - 3})</span>
            </div>
            <div className="tm-tree-branch-row">
              {greatGrandparents.map((anc) =>
                renderAncestorNode(anc, anc.gender === 'male' ? 'ทวดชาย' : 'ทวดหญิง'),
              )}
            </div>
            <div className="tm-tree-stem" aria-hidden="true" />
          </>
        )}

        {/* Tier 2: Grandparents (รุ่นปู่ย่า/ตายาย: currentGen - 2) */}
        {grandparents.length > 0 && (
          <>
            <div className="tm-tree-tier-label">
              <ScrollText size={12} />
              <span>รุ่นปู่ – ย่า / ตา – ยาย (รุ่นที่ {currentGen - 2})</span>
            </div>
            <div className="tm-tree-branch-row">
              {grandparents.map((anc) =>
                renderAncestorNode(anc, anc.gender === 'male' ? 'ปู่/ตา' : 'ย่า/ยาย'),
              )}
            </div>
            <div className="tm-tree-stem" aria-hidden="true" />
          </>
        )}

        {/* Tier 3: Parents (รุ่นพ่อ – แม่: currentGen - 1, combining NPCs + deceased previous-player ancestor) */}
        {hasParentsTier && (
          <>
            <div className="tm-tree-tier-label">
              <Users size={12} />
              <span>
                รุ่นพ่อ – แม่ {currentGen > 1 ? `(รุ่นที่ ${currentGen - 1})` : ''}
              </span>
            </div>
            <div className="tm-tree-branch-row">
              {ancestorParents.map((anc) =>
                renderAncestorNode(anc, anc.gender === 'male' ? 'พ่อ' : 'แม่'),
              )}
              {parents.map((npc) =>
                renderNpcNode(npc, currentGen > 1 ? currentGen - 1 : undefined),
              )}
            </div>
            <div className="tm-tree-stem" aria-hidden="true" />
          </>
        )}

        {/* Tier 4: Current Generation (รุ่นปัจจุบัน: currentGen) */}
        <div className="tm-tree-tier-label">
          <Sparkles size={12} />
          <span>รุ่นปัจจุบัน (รุ่นที่ {currentGen})</span>
        </div>

        <div className="tm-tree-self-wrap">
          <div className="tm-tree-node is-self">
            <div className="tm-tree-avatar is-self">
              <ChinesePortrait
                dna={state.appearance}
                age={state.character.age}
                gender={state.character.gender}
                expression="calm"
                qiRealm={state.jianghu.qiRealm}
                size={52}
                theme={theme}
                showFrame={false}
                transparentBg
                reducedMotion={reducedMotion}
              />
            </div>
            <div className="tm-tree-node-body">
              <div className="tm-tree-node-name">
                <span className="tm-tree-name-text">{state.character.fullName}</span>
              </div>
              <div className="tm-tree-node-tags">
                <span className="tm-tree-rel-tag is-self">
                  <Crown size={9} />
                  ตัวคุณ · รุ่นที่ {currentGen}
                </span>
                <span className="tm-tree-status is-living">
                  <span className="tm-tree-live-dot" aria-hidden="true" />
                  มีชีวิต
                </span>
              </div>
              <div className="tm-tree-node-meta">
                {state.character.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ {state.character.age} ปี
              </div>
            </div>
          </div>
        </div>

        {/* Partners with Children Nested Directly Under Each Mother */}
        {motherGroups.length > 0 && (
          <div className="tm-tree-subbranch">
            <div className="tm-tree-tier-sublabel">
              <Heart size={11} />
              <span>คู่ครองและสายบุตรแยกตามมารดา (รุ่นที่ {currentGen} → รุ่นที่ {currentGen + 1})</span>
            </div>
            <div className="tm-stack" style={{ gap: '0.55rem', width: '100%' }}>
              {motherGroups.map(({ partner, kids }) => (
                <div key={partner.id} className="tm-tree-mother-group">
                  {renderNpcNode(partner, currentGen)}
                  {kids.length > 0 && (
                    <div className="tm-tree-mother-children">
                      <div className="tm-tree-mother-children-label">
                        บุตรของ {partner.name} ({kids.length} คน · รุ่นที่ {currentGen + 1})
                      </div>
                      {kids.map((kid) => renderNpcNode(kid, currentGen + 1))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Siblings explicitly tagged with the SAME generation as player (+ their children = หลาน!) */}
        {(siblings.length > 0 || unlinkedNephews.length > 0) && (
          <div className="tm-tree-subbranch">
            <div className="tm-tree-tier-sublabel">
              <Users size={11} />
              <span>พี่น้องร่วมตระกูล (รุ่นที่ {currentGen}){nephews.length > 0 ? ` · หลาน ${nephews.length} คน` : ''}</span>
            </div>
            <div className="tm-stack" style={{ gap: '0.55rem', width: '100%' }}>
              {siblingGroups.map(({ sib, kids }) => (
                <div key={sib.id} className="tm-tree-mother-group">
                  {renderNpcNode(sib, currentGen)}
                  {kids.length > 0 && (
                    <div className="tm-tree-mother-children">
                      <div className="tm-tree-mother-children-label">
                        บุตรของ {sib.name} ({kids.length} คน · รุ่นที่ {currentGen + 1})
                      </div>
                      {kids.map((nep) => renderNpcNode(nep, currentGen + 1))}
                    </div>
                  )}
                </div>
              ))}
              {unlinkedNephews.length > 0 && (
                <div className="tm-tree-mother-group">
                  <div className="tm-tree-mother-children-label" style={{ marginBottom: '0.2rem' }}>
                    หลานในสกุล ({unlinkedNephews.length} คน · รุ่นที่ {currentGen + 1})
                  </div>
                  <div className="tm-stack" style={{ gap: '0.35rem' }}>
                    {unlinkedNephews.map((nep) => renderNpcNode(nep, currentGen + 1))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Unlinked / Adopted / Legacy children without motherId */}
        {(unlinkedChildren.length > 0 || children.length === 0) && (
          <>
            <div className="tm-tree-stem" aria-hidden="true" />
            <div className="tm-tree-tier-label">
              <Users size={12} />
              <span>
                {children.length === 0
                  ? `บุตรและทายาท (รุ่นที่ ${currentGen + 1})`
                  : `บุตรบุญธรรม / บุตรจากเซฟก่อนหน้า (${unlinkedChildren.length} คน · รุ่นที่ ${currentGen + 1})`}
              </span>
            </div>
            {children.length === 0 ? (
              <div className="tm-tree-empty-branch">
                ยังไม่มีบุตร/ทายาทสืบสานตระกูล{state.familyName}
              </div>
            ) : (
              <div className="tm-tree-branch-row">
                {unlinkedChildren.map((kid) => renderNpcNode(kid, currentGen + 1))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Collapsible Archive: Ancestors older than ทวด + other past clans */}
      {archivedAncestors.length > 0 && (
        <div className="tm-card" style={{ padding: '0.6rem 0.72rem' }}>
          <button
            type="button"
            className="tm-row-between"
            style={{
              width: '100%',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: 'inherit',
              textAlign: 'left',
            }}
            onClick={() => setShowArchive((v) => !v)}
          >
            <div>
              <strong style={{ fontSize: '0.84rem' }}>
                บรรพชนเก่ากว่าทวดและตระกูลอื่น ({archivedAncestors.length} นาม)
              </strong>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                แยกเก็บตามนามสกุล ไม่ให้ผังหลักรกเกินรุ่นทวด
              </div>
            </div>
            {showArchive ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
          {showArchive && (
            <div style={{ marginTop: '0.6rem' }}>
              <ClanArchiveByFamily
                ancestors={archivedAncestors}
                theme={theme}
                reducedMotion={reducedMotion}
                onDeleteAncestors={onDeleteAncestors}
              />
            </div>
          )}
        </div>
      )}

      {/* Memorial Detail Modal for Deceased NPC / Ancestor */}
      {memorial &&
        createPortal(
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="ป้ายจารึกผู้ล่วงลับ"
            onClick={() => setMemorial(null)}
            style={{ zIndex: 140 }}
          >
            <div
              className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 400 }}
            >
              <div className="tm-row-between" style={{ marginBottom: '0.5rem' }}>
                <strong style={{ fontSize: '0.98rem' }}>
                  {memorial.kind === 'ancestor' ? 'ป้ายจารึกบรรพชน' : 'ป้ายรำลึกผู้ล่วงลับ'}
                </strong>
                <button type="button" className="tm-icon-btn" onClick={() => setMemorial(null)} aria-label="ปิดหน้าต่าง">
                  <X size={18} />
                </button>
              </div>

              {memorial.kind === 'ancestor' ? (
                <div className="tm-stack" style={{ alignItems: 'center', gap: '0.4rem', textAlign: 'center' }}>
                  <div className="tm-tree-avatar is-dead" style={{ width: 82, height: 82 }}>
                    <ChinesePortrait
                      dna={memorial.data.appearance}
                      age={memorial.data.ageAtDeath}
                      gender={memorial.data.gender}
                      expression="calm"
                      qiRealm={memorial.data.qiRealm}
                      size={76}
                      theme={theme}
                      showFrame={false}
                      transparentBg
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <strong style={{ fontSize: '1.15rem' }}>{memorial.data.fullName}</strong>
                  <span className="tm-tree-status is-dead">
                    <Skull size={11} />
                    ล่วงลับ · อายุ {memorial.data.ageAtDeath} ปี (รุ่นที่ {memorial.data.generation})
                  </span>
                  <div className="tm-badge tm-badge-cinnabar">{memorial.data.epitaphTitle}</div>
                  <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                    สาเหตุ: {memorial.data.causeOfDeath}
                  </div>
                  <div className="tm-action-grid" style={{ width: '100%', textAlign: 'left', marginTop: '0.35rem' }}>
                    <div className="tm-card" style={{ padding: '0.45rem 0.6rem' }}>
                      <div className="tm-muted" style={{ fontSize: '0.72rem' }}>แต้มลิขิตฟ้า</div>
                      <strong>{memorial.data.score.toLocaleString('en-US')} แต้ม</strong>
                    </div>
                    <div className="tm-card" style={{ padding: '0.45rem 0.6rem' }}>
                      <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ทรัพย์สุดท้าย</div>
                      <strong>{formatCurrency(memorial.data.finalWealth, { compact: true })}</strong>
                    </div>
                  </div>
                  {onDeleteAncestors && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger tm-btn-block"
                      style={{ marginTop: '0.3rem' }}
                      onClick={() =>
                        setPendingDelete({
                          ids: [memorial.data.id],
                          label: memorial.data.fullName,
                          title: `ยืนยันลบประวัติ「${memorial.data.fullName}」?`,
                          detail: `ป้ายจารึกรุ่นที่ ${memorial.data.generation} ตระกูล${memorial.data.familyName} (อายุ ${memorial.data.ageAtDeath} ปี) จะถูกลบถาวร ไม่สามารถย้อนกลับได้`,
                        })
                      }
                    >
                      <Trash2 size={14} />
                      <span>ลบประวัตินี้</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="tm-stack" style={{ alignItems: 'center', gap: '0.4rem', textAlign: 'center' }}>
                  <div className="tm-tree-avatar is-dead" style={{ width: 82, height: 82 }}>
                    <ChinesePortrait
                      dna={memorial.data.appearance}
                      age={memorial.data.age}
                      gender={memorial.data.gender}
                      expression="calm"
                      robeMode="custom"
                      size={76}
                      theme={theme}
                      showFrame={false}
                      transparentBg
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <strong style={{ fontSize: '1.15rem' }}>{memorial.data.name}</strong>
                  <span className="tm-tree-status is-dead">
                    <Skull size={11} />
                    ล่วงลับ · {getNpcRelationLabelTh(memorial.data, state.character.age, state.character.motherId)} · อายุ {memorial.data.age} ปี
                  </span>
                  <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                    {memorial.data.roleTitle}
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                    สาเหตุการจากไป: {memorial.data.deathCause ?? 'สิ้นอายุขัยตามกาลเวลา'}
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {pendingDelete && (
        <DeleteConfirmDialog
          pending={pendingDelete}
          reducedMotion={reducedMotion}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const target = pendingDelete;
            setPendingDelete(null);
            if (memorial && memorial.kind === 'ancestor' && target.ids.includes(memorial.data.id)) {
              setMemorial(null);
            }
            onDeleteAncestors?.(target.ids, target.label);
          }}
        />
      )}
    </div>
  );
};

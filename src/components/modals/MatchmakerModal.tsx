import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, RefreshCw, Sparkles, UserCheck, Users, X } from 'lucide-react';
import { ChinesePortrait } from '../common';
import {
  generateMatchmakerCandidates,
  getActivityRemaining,
  markActivityUsed,
  MATCHMAKER_FEES,
  type MatchmakerCandidate,
  type MatchmakerPurpose,
} from '../../engine';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { playSound } from '../../utils/audio';

export interface MatchmakerModalProps {
  open: boolean;
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onSelectCandidate: (candidate: MatchmakerCandidate, purpose: MatchmakerPurpose) => void;
  onSilentUpdateState?: (next: GameState) => void;
}

export const MatchmakerModal: React.FC<MatchmakerModalProps> = ({
  open,
  state,
  theme,
  reducedMotion,
  isAdmin = false,
  onClose,
  onSelectCandidate,
  onSilentUpdateState,
}) => {
  const hasSpouse = useMemo(
    () => state.npcs.some((n) => n.alive && n.relation === 'spouse'),
    [state.npcs],
  );
  const activeCrushes = useMemo(
    () => state.npcs.filter((n) => n.alive && n.relation === 'crush').length,
    [state.npcs],
  );

  const purpose: MatchmakerPurpose = hasSpouse ? 'concubine' : 'crush';
  const [refreshNonce, setRefreshNonce] = useState(0);

  const candidates = useMemo(
    () => generateMatchmakerCandidates(state, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, refreshNonce, state.character.gender, state.character.age],
  );

  if (!open) return null;

  const fee = MATCHMAKER_FEES[purpose];
  const canAfford = state.silver >= fee;
  const remHire = getActivityRemaining(state, 'matchmaker_hire');
  const remQuota =
    purpose === 'crush'
      ? getActivityRemaining(state, 'meet_crush')
      : getActivityRemaining(state, 'concubine');
  const blockedReason =
    remHire <= 0
      ? 'ปีนี้เจ้าเลือกคู่ผ่านแม่สื่อไปแล้ว'
      : purpose === 'crush' && state.character.age < 14
        ? 'ต้องอายุ 14 ปีขึ้นไป'
        : purpose === 'crush' && activeCrushes >= 4
          ? 'มีคนคุยครบ 4 คนแล้ว'
          : purpose === 'concubine' && state.character.age < 16
            ? 'ต้องอายุ 16 ปีขึ้นไป'
            : remQuota <= 0
              ? 'ใช้โควตาปีนี้ครบแล้ว'
              : !canAfford
                ? `เงินไม่พอ (ต้องการ ${formatCurrency(fee, { compact: true })})`
                : null;

  const remReroll = isAdmin ? Infinity : getActivityRemaining(state, 'matchmaker_reroll');
  const canReroll = isAdmin || remReroll > 0;

  const actionBtnLabel = purpose === 'crush' ? 'เลือกเป็นคนคุย' : 'รับเป็นภรรยารอง';

  return createPortal(
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="สำนักงานแม่สื่อ"
      onClick={onClose}
      style={{ zIndex: 145 }}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 460, maxHeight: '88dvh', overflowY: 'auto' }}
      >
        {/* Header */}
        <div className="tm-row-between" style={{ marginBottom: '0.45rem' }}>
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <span
              className="tm-oml-icon tone-cinnabar"
              style={{ width: 34, height: 34, borderRadius: 10 }}
            >
              <Users size={18} />
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>จ้างแม่สื่อเลือกคู่</h2>
              <div className="tm-muted" style={{ fontSize: '0.73rem' }}>
                คัดสรร{state.character.gender === 'male' ? 'หญิงสาว' : 'ชายหนุ่ม'}ที่ยังโสดมาให้เลือก 4 คน
              </div>
            </div>
          </div>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
            <X size={18} />
          </button>
        </div>

        {/* Single-mode status banner matching spouse status */}
        <div
          className="tm-muted"
          style={{
            fontSize: '0.76rem',
            marginBottom: '0.5rem',
            padding: '0.42rem 0.65rem',
            borderRadius: 10,
            background: 'rgba(184, 132, 31, 0.1)',
            border: '1px solid var(--border-gold)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.4rem',
          }}
        >
          <span>
            {hasSpouse ? (
              <>
                <Heart size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                มีภรรยาเอกแล้ว — จัดหาได้เฉพาะ <strong>ภรรยารอง</strong>
              </>
            ) : (
              <>
                <Sparkles size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                ยังไม่มีภรรยา — จัดหาได้เฉพาะ <strong>คนคุย</strong>
              </>
            )}
          </span>
          <strong style={{ color: 'var(--accent-gold)', whiteSpace: 'nowrap' }}>
            {formatCurrency(fee, { compact: true })}
          </strong>
        </div>

        {blockedReason && (
          <div
            className="tm-muted"
            style={{
              fontSize: '0.76rem',
              marginBottom: '0.5rem',
              color: 'var(--danger-text)',
              fontWeight: 600,
            }}
          >
            หมายเหตุ: {blockedReason}
          </div>
        )}

        {/* 4 Single Candidates */}
        <div className="tm-stack" style={{ gap: '0.48rem', marginBottom: '0.75rem' }}>
          {candidates.map((cand) => (
            <div
              key={cand.id}
              className="tm-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.62rem',
                padding: '0.55rem 0.68rem',
              }}
            >
              <div className="tm-npc-round-avatar" style={{ width: 52, height: 52 }}>
                <ChinesePortrait
                  dna={cand.appearance}
                  age={cand.age}
                  gender={cand.gender}
                  expression="calm"
                  robeMode="custom"
                  size={48}
                  theme={theme}
                  showFrame={false}
                  transparentBg
                  reducedMotion={reducedMotion}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.88rem' }}>{cand.name}</strong>
                  <span className="tm-badge" style={{ fontSize: '0.64rem' }}>โสด · {cand.age} ปี</span>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.74rem', marginTop: 1 }}>
                  {cand.roleTitle}
                </div>
                <div className="tm-muted" style={{ fontSize: '0.69rem', marginTop: 2 }}>
                  เสน่ห์ {cand.stats.charisma} · ปัญญา {cand.stats.intellect} · วรยุทธ์ {cand.stats.martial} · สุขภาพ {cand.stats.health}
                </div>
              </div>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-gold"
                style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                disabled={Boolean(blockedReason)}
                onClick={() => {
                  playSound('guzheng');
                  onSelectCandidate(cand, purpose);
                  onClose();
                }}
              >
                <UserCheck size={14} />
                <span>{actionBtnLabel}</span>
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="tm-btn"
            style={{ flex: 1 }}
            disabled={!canReroll}
            onClick={() => {
              if (!canReroll) return;
              playSound('brush');
              if (!isAdmin && onSilentUpdateState) {
                onSilentUpdateState({
                  ...state,
                  yearlyActionCounts: markActivityUsed(state, 'matchmaker_reroll'),
                });
              }
              setRefreshNonce((n) => n + 1);
            }}
          >
            <RefreshCw size={14} />
            <span>
              {isAdmin
                ? 'แนะนำคนใหม่ (ไม่จำกัด)'
                : canReroll
                  ? `แนะนำคนใหม่ (เหลือ ${remReroll}/1)`
                  : 'แนะนำคนใหม่ (ครบปีนี้แล้ว)'}
            </span>
          </button>
          <button type="button" className="tm-btn tm-btn-ghost" style={{ flex: 0.7 }} onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

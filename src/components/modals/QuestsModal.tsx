import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Gift, Sparkles, Target, X } from 'lucide-react';
import {
  claimAllQuestRewards,
  claimQuestReward,
  getActiveQuests,
  getLifeStageThaiLabel,
  type ActionResult,
} from '../../engine';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface QuestsModalProps {
  open: boolean;
  state: GameState;
  onAction: (result: ActionResult) => void;
  onClose: () => void;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({ open, state, onAction, onClose }) => {
  if (!open) return null;
  const quests = getActiveQuests(state);
  const doneCount = quests.filter((q) => q.completed).length;
  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;

  return createPortal(
    <div className="tm-modal-backdrop" onClick={onClose}>
      <div className="tm-modal-panel anim-ink-reveal" onClick={(e) => e.stopPropagation()}>
        <div className="tm-section-header">
          <h2 className="tm-section-title">
            <Target size={18} color="#b8841f" />
            <span>
              ภารกิจช่วง{getLifeStageThaiLabel(state.character.age)} ({doneCount}/{quests.length})
            </span>
          </h2>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่างภารกิจ">
            <X size={18} />
          </button>
        </div>

        {claimableCount >= 2 && (
          <button
            type="button"
            className="tm-btn tm-btn-primary"
            style={{ width: '100%', marginBottom: '0.65rem' }}
            onClick={() => onAction(claimAllQuestRewards(state))}
          >
            <Sparkles size={15} />
            <span>รับรางวัลภารกิจทั้งหมด ({claimableCount} รายการ)</span>
          </button>
        )}

        <div className="tm-stack" style={{ gap: '0.6rem' }}>
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
            const progressText =
              q.id === 'q_adult_wealth'
                ? `${formatCurrency(q.progress, { compact: true })} / ${formatCurrency(q.target, { compact: true })}`
                : q.id === 'q_adult_karma'
                  ? `${q.progress}%`
                  : `${q.progress}/${q.target}`;
            const canClaim = q.completed && !q.claimed;
            return (
              <div
                key={q.id}
                className="tm-card"
                style={{
                  borderColor: canClaim
                    ? 'var(--accent-gold)'
                    : q.completed
                      ? 'var(--accent-jade)'
                      : 'var(--border-subtle)',
                  background: canClaim
                    ? 'rgba(201, 151, 56, 0.1)'
                    : q.completed
                      ? 'var(--accent-jade-soft)'
                      : 'var(--bg-surface)',
                }}
              >
                <div className="tm-row-between">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {q.completed ? (
                      <CheckCircle2 size={16} color={canClaim ? 'var(--accent-gold)' : 'var(--accent-jade)'} />
                    ) : (
                      <Target size={15} color="var(--accent-gold)" />
                    )}
                    <span>{q.title}</span>
                  </strong>
                  <span className={`tm-badge ${q.claimed ? 'tm-badge-jade' : canClaim ? 'tm-badge-gold' : ''}`}>
                    {q.claimed ? 'รับแล้ว' : canClaim ? 'พร้อมรับ!' : q.badge}
                  </span>
                </div>
                <p className="tm-muted" style={{ margin: '0.25rem 0 0.35rem', fontSize: '0.82rem' }}>
                  {q.description}
                </p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.76rem',
                    color: 'var(--accent-gold)',
                    fontWeight: 600,
                    marginBottom: '0.45rem',
                  }}
                >
                  <Gift size={13} />
                  <span>รางวัล: {q.reward.label}</span>
                </div>
                <div className="tm-stat-track">
                  <div
                    className="tm-stat-fill"
                    style={{
                      width: `${pct}%`,
                      background: q.completed ? 'var(--accent-jade)' : 'var(--accent-gold)',
                    }}
                  />
                </div>
                <div className="tm-row-between" style={{ marginTop: 6, gap: 8 }}>
                  <span className="tm-muted" style={{ fontSize: '0.74rem' }}>
                    {q.claimed ? 'รับรางวัลเรียบร้อยแล้ว' : q.completed ? 'สำเร็จแล้ว กดรับรางวัลได้เลย!' : progressText}
                  </span>
                  {canClaim && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      onClick={() => onAction(claimQuestReward(state, q.id))}
                    >
                      <Gift size={13} />
                      <span>รับรางวัล</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
};

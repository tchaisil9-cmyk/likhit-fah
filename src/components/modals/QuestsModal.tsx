import React from 'react';
import { CheckCircle2, Target, X } from 'lucide-react';
import { getActiveQuests, getLifeStageThaiLabel } from '../../engine';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface QuestsModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({ open, state, onClose }) => {
  if (!open) return null;
  const quests = getActiveQuests(state);
  const doneCount = quests.filter((q) => q.completed).length;

  return (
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

        <div className="tm-stack" style={{ gap: '0.6rem' }}>
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
            const progressText =
              q.id === 'q_adult_wealth'
                ? `${formatCurrency(q.progress, { compact: true })} / ${formatCurrency(q.target, { compact: true })}`
                : `${q.progress}/${q.target}`;
            return (
              <div
                key={q.id}
                className="tm-card"
                style={{
                  borderColor: q.completed ? 'var(--accent-jade)' : 'var(--border-subtle)',
                  background: q.completed ? 'var(--accent-jade-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="tm-row-between">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {q.completed ? (
                      <CheckCircle2 size={16} color="var(--accent-jade)" />
                    ) : (
                      <Target size={15} color="var(--accent-gold)" />
                    )}
                    <span>{q.title}</span>
                  </strong>
                  <span className={`tm-badge ${q.completed ? 'tm-badge-jade' : 'tm-badge-gold'}`}>
                    {q.badge}
                  </span>
                </div>
                <p className="tm-muted" style={{ margin: '0.25rem 0 0.45rem', fontSize: '0.82rem' }}>
                  {q.description}
                </p>
                <div className="tm-stat-track">
                  <div
                    className="tm-stat-fill"
                    style={{
                      width: `${pct}%`,
                      background: q.completed ? 'var(--accent-jade)' : 'var(--accent-gold)',
                    }}
                  />
                </div>
                <div className="tm-muted" style={{ fontSize: '0.74rem', marginTop: 4, textAlign: 'right' }}>
                  {q.completed ? 'สำเร็จแล้ว!' : progressText}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

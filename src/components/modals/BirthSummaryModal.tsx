import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Brain, Dices, Heart, Smile, Sparkles, X } from 'lucide-react';
import { ORIGIN_MAP, REGIONS, TRAIT_MAP } from '../../data';
import { RELATION_LABELS_TH } from '../../engine';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { ChinesePortrait } from '../common/ChinesePortrait';

export interface BirthSummaryModalProps {
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  slotLabel?: string;
  onReroll: () => void;
  onStartLife: () => void;
  onCancel?: () => void;
}

export const BirthSummaryModal: React.FC<BirthSummaryModalProps> = ({
  state,
  theme,
  reducedMotion,
  slotLabel,
  onReroll,
  onStartLife,
  onCancel,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartLife();
      } else if (e.key === 'Escape' && onCancel) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, onStartLife]);

  const origin = ORIGIN_MAP[state.character.originId];
  const region = REGIONS[state.character.regionId];
  const family = state.npcs.filter(
    (n) =>
      n.alive &&
      (n.relation === 'father' || n.relation === 'mother' || n.relation === 'sibling'),
  );
  const traits = state.character.traits
    .map((id) => TRAIT_MAP[id])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const startStats = [
    { label: 'สุขภาพ', val: state.stats.health, color: '#249464', icon: <Heart size={13} /> },
    { label: 'ความสุข', val: state.stats.mind, color: '#d49a2a', icon: <Smile size={13} /> },
    { label: 'ปัญญา', val: state.stats.intellect, color: '#3b6ea5', icon: <Brain size={13} /> },
    { label: 'เสน่ห์', val: state.stats.charisma, color: '#c85a7d', icon: <Sparkles size={13} /> },
  ];

  return createPortal(
    <div
      className="tm-modal-backdrop tm-char-detail-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="birth-summary-title"
    >
      <div
        className={`tm-birth-card ${reducedMotion ? '' : 'anim-outcome-pop'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="tm-birth-head">
          <div className="tm-birth-avatar">
            <ChinesePortrait
              dna={state.appearance}
              age={state.character.age}
              gender={state.character.gender}
              expression="happy"
              size={72}
              theme={theme}
              showFrame={false}
              transparentBg
              reducedMotion={reducedMotion}
            />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="tm-row-between" style={{ gap: '0.35rem', alignItems: 'flex-start' }}>
              <div className="tm-muted" style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                จุติสู่ใต้หล้า · รัชศก{state.dynasty.name} ปีที่ {state.dynasty.reignYear}
              </div>
              {onCancel && (
                <button
                  type="button"
                  className="tm-icon-btn"
                  onClick={onCancel}
                  aria-label="ยกเลิกและกลับ"
                  style={{ width: 28, height: 28, flexShrink: 0 }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <h2 id="birth-summary-title" style={{ margin: '2px 0', fontSize: '1.22rem' }}>
              {state.character.fullName}
            </h2>
            <div className="tm-row tm-wrap" style={{ gap: '0.35rem', alignItems: 'center' }}>
              <span className="tm-muted" style={{ fontSize: '0.78rem' }}>
                {state.character.gender === 'male' ? 'ชาย' : 'หญิง'} · {region.shortTitle} · {origin.name}
              </span>
              {slotLabel && (
                <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.66rem' }}>
                  {slotLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Origin summary */}
        <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--text-primary)' }}>
          {origin.description}
        </p>

        {/* Starting Cash & Traits */}
        <div className="tm-row tm-wrap" style={{ gap: '0.35rem' }}>
          <span className="tm-badge tm-badge-gold">
            ทรัพย์แรกเกิด {formatCurrency(state.silver, { compact: true })}
          </span>
          {traits.map((t) => (
            <span
              key={t.id}
              className={`tm-badge ${
                t.polarity === 'positive'
                  ? 'tm-badge-jade'
                  : t.polarity === 'negative'
                    ? 'tm-badge-cinnabar'
                    : ''
              }`}
            >
              {t.name}
            </span>
          ))}
        </div>

        {/* Family list */}
        {family.length > 0 && (
          <div className="tm-birth-box">
            <div className="tm-muted" style={{ fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.35rem' }}>
              ครอบครัว ({family.length})
            </div>
            <div className="tm-stack" style={{ gap: '0.38rem' }}>
              {family.map((npc) => (
                <div key={npc.id} className="tm-row" style={{ gap: '0.5rem' }}>
                  <div className="tm-npc-round-avatar" style={{ width: 36, height: 36 }}>
                    <ChinesePortrait
                      dna={npc.appearance}
                      age={npc.age}
                      gender={npc.gender}
                      size={36}
                      theme={theme}
                      showFrame={false}
                      transparentBg
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="tm-row tm-wrap" style={{ gap: '0.3rem', fontSize: '0.84rem' }}>
                      <strong>{npc.name}</strong>
                      <span className="tm-npc-rel-chip">{RELATION_LABELS_TH[npc.relation]}</span>
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                      อายุ {npc.age} ปี · {npc.roleTitle}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Starting core stats */}
        <div className="tm-birth-stats-grid">
          {startStats.map((s) => (
            <div key={s.label} className="tm-birth-stat-cell">
              <div className="tm-row-between" style={{ fontSize: '0.76rem' }}>
                <span className="tm-row" style={{ gap: '0.25rem', color: s.color, fontWeight: 700 }}>
                  {s.icon}
                  {s.label}
                </span>
                <strong>{s.val}</strong>
              </div>
              <div className="tm-npc-bar-track" style={{ height: 5, marginTop: 4 }}>
                <div
                  className="tm-npc-bar-fill"
                  style={{ width: `${Math.max(0, Math.min(100, s.val))}%`, background: s.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="tm-row" style={{ gap: '0.55rem' }}>
          <button type="button" className="tm-btn" style={{ flex: 1 }} onClick={onReroll}>
            <Dices size={16} />
            <span>สุ่มใหม่</span>
          </button>
          <button
            type="button"
            className="tm-outcome-confirm-btn"
            style={{ flex: 1.5, height: 44 }}
            onClick={onStartLife}
            autoFocus
          >
            เริ่มใช้ชีวิต (0 → 1)
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

import React from 'react';
import { Coins, Sparkles, Zap } from 'lucide-react';
import { ChinesePortrait, SealBadge } from '../common';
import { RELATION_LABELS_TH } from '../../engine';
import type { ResolvedEvent, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface EventModalProps {
  event: ResolvedEvent;
  theme: ThemeMode;
  reducedMotion: boolean;
  onChoose: (choiceId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  event,
  theme,
  reducedMotion,
  onChoose,
}) => {
  const speaker = event.speakerNpc;

  return (
    <div className="tm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}>
        <div className="tm-row-between" style={{ marginBottom: '0.6rem' }}>
          <div className="tm-row">
            <SealBadge
              text={event.definition.hanzi || '命'}
              size={34}
              tone={event.definition.dangerWarning ? 'cinnabar' : 'gold'}
              animate={!reducedMotion}
              reducedMotion={reducedMotion}
            />
            <div>
              <h2 id="event-title" style={{ margin: 0, fontSize: '1.12rem' }}>
                {event.title}
              </h2>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                ปีที่ {event.year} · อายุ {event.age} ปี
              </div>
            </div>
          </div>
          <span className="tm-badge tm-badge-gold">ลิขิตจร</span>
        </div>

        {event.definition.dangerWarning && (
          <div className="tm-warning-banner" style={{ marginBottom: '0.65rem' }}>
            <div className="tm-warning-title">คำเตือนภัยอันตราย</div>
            <div>{event.definition.dangerWarning}</div>
          </div>
        )}

        {speaker && (
          <div
            className="tm-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.7rem',
              marginBottom: '0.65rem',
              background: 'var(--bg-surface-muted)',
              padding: '0.55rem 0.7rem',
            }}
          >
            <ChinesePortrait
              dna={speaker.appearance}
              age={speaker.age}
              gender={speaker.gender}
              size={64}
              theme={theme}
              showFrame
              reducedMotion={reducedMotion}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{speaker.name}</div>
              <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                {RELATION_LABELS_TH[speaker.relation]} · {speaker.roleTitle}
              </div>
            </div>
          </div>
        )}

        <p
          style={{
            margin: '0 0 0.7rem',
            fontSize: '0.95rem',
            lineHeight: 1.7,
            whiteSpace: 'pre-line',
          }}
        >
          {event.narrative}
        </p>

        <div className="tm-event-choice-list">
          {event.choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              className="tm-event-choice-btn"
              disabled={choice.disabled}
              onClick={() => onChoose(choice.id)}
            >
              <div className="tm-row" style={{ alignItems: 'flex-start', width: '100%' }}>
                <span className="tm-choice-hotkey">{idx + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{choice.label}</div>
                  {choice.hint && (
                    <div className="tm-muted" style={{ fontSize: '0.78rem', marginTop: '0.12rem' }}>
                      {choice.hint}
                    </div>
                  )}
                  <div
                    className="tm-row tm-wrap"
                    style={{ gap: '0.32rem', marginTop: '0.32rem' }}
                  >
                    {choice.costSilver !== undefined && choice.costSilver > 0 && (
                      <span className="tm-badge tm-badge-gold">
                        <Coins size={11} />
                        {formatCurrency(choice.costSilver, { compact: true })}
                      </span>
                    )}
                    {choice.costAp !== undefined && choice.costAp > 0 && (
                      <span className="tm-badge tm-badge-indigo">
                        <Zap size={11} />
                        ใช้กำลัง {choice.costAp} หน่วย
                      </span>
                    )}
                    {choice.statCheckSummary && (
                      <span className="tm-badge tm-badge-jade">
                        <Sparkles size={11} />
                        {choice.statCheckSummary}
                      </span>
                    )}
                    {choice.disabled && choice.disabledReason && (
                      <span className="tm-badge tm-badge-cinnabar">{choice.disabledReason}</span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="tm-muted" style={{ marginTop: '0.7rem', fontSize: '0.76rem', textAlign: 'center' }}>
          กดปุ่มตัวเลข 1–{Math.min(4, event.choices.length)} เพื่อตัดสินใจอย่างรวดเร็ว
        </div>
      </div>
    </div>
  );
};

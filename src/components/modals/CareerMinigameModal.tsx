import React, { useEffect, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  KeyRound,
  Minus,
  Plus,
  ScrollText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { SealBadge } from '../common';
import {
  submitAbacusAnswer,
  submitLockpickGuess,
  submitMeridianSequence,
  submitPetitionChoice,
  type CareerMinigameSession,
} from '../../engine';
import type { ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { playSound } from '../../utils/audio';

export interface CareerMinigameModalProps {
  session: CareerMinigameSession;
  theme?: ThemeMode;
  reducedMotion: boolean;
  onUpdateSession: (next: CareerMinigameSession) => void;
  onCompleteSession: (finalSession: CareerMinigameSession) => void;
}

export const CareerMinigameModal: React.FC<CareerMinigameModalProps> = ({
  session,
  reducedMotion,
  onUpdateSession,
  onCompleteSession,
}) => {
  // Meridian flash state
  const [meridianPhase, setMeridianPhase] = useState<'showing' | 'input'>('showing');
  const [activeFlashIdx, setActiveFlashIdx] = useState<number | null>(null);
  const [tappedSeq, setTappedSeq] = useState<number[]>([]);

  // Lockpick dial state
  const [dials, setDials] = useState<[number, number, number]>([5, 5, 5]);

  const meridianRound = session.kind === 'meridian' ? session.currentRound : -1;
  const meridianSeq =
    session.kind === 'meridian' && !session.finished
      ? session.rounds[session.currentRound] ?? []
      : [];

  useEffect(() => {
    if (session.kind !== 'meridian' || session.finished) return;
    setTappedSeq([]);
    if (reducedMotion) {
      setMeridianPhase('input');
      setActiveFlashIdx(null);
      return;
    }

    setMeridianPhase('showing');
    let step = 0;
    const timers: number[] = [];

    const flashNext = () => {
      if (step >= meridianSeq.length) {
        setActiveFlashIdx(null);
        setMeridianPhase('input');
        return;
      }
      setActiveFlashIdx(meridianSeq[step]);
      const tOff = window.setTimeout(() => {
        setActiveFlashIdx(null);
        step += 1;
        const tNext = window.setTimeout(flashNext, 220);
        timers.push(tNext);
      }, 520);
      timers.push(tOff);
    };

    const startTimer = window.setTimeout(flashNext, 280);
    timers.push(startTimer);

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.kind, meridianRound, session.finished, reducedMotion]);

  const handleMeridianTap = (idx: number) => {
    if (session.kind !== 'meridian' || session.finished || meridianPhase !== 'input') return;
    playSound('brush');
    const nextTapped = [...tappedSeq, idx];
    setTappedSeq(nextTapped);
    if (nextTapped.length >= meridianSeq.length) {
      const next = submitMeridianSequence(session, nextTapped);
      onUpdateSession(next);
      setTappedSeq([]);
    }
  };

  const adjustDial = (slot: 0 | 1 | 2, delta: number) => {
    setDials((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[slot] = (next[slot] + delta + 10) % 10;
      return next;
    });
  };

  const sealText =
    session.kind === 'petition'
      ? 'ฎีกา'
      : session.kind === 'meridian'
        ? 'ปราณ'
        : session.kind === 'abacus'
          ? 'คิดเงิน'
          : 'กลอน';

  return (
    <div className="tm-modal-backdrop" role="dialog" aria-modal="true" aria-label={session.title}>
      <div className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-scroll-unfold'}`}>
        <div className="tm-row-between" style={{ marginBottom: '0.65rem' }}>
          <div className="tm-row">
            <SealBadge
              text={sealText}
              size={34}
              tone={session.kind === 'lockpick' ? 'cinnabar' : 'gold'}
              reducedMotion={reducedMotion}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{session.title}</h2>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                ลงมือทำด้วยตนเองเพื่อรับประสบการณ์ทำงานและรางวัล
              </div>
            </div>
          </div>

          {session.kind === 'petition' && (
            <span className="tm-badge tm-badge-indigo">
              ฉบับ {Math.min(session.currentIndex + 1, session.cases.length)}/{session.cases.length}
            </span>
          )}
          {session.kind === 'meridian' && (
            <span className="tm-badge tm-badge-jade">
              รอบ {Math.min(session.currentRound + 1, session.rounds.length)}/{session.rounds.length}
            </span>
          )}
          {session.kind === 'abacus' && (
            <span className="tm-badge tm-badge-gold">
              ข้อ {Math.min(session.currentIndex + 1, session.questions.length)}/{session.questions.length}
            </span>
          )}
          {session.kind === 'lockpick' && (
            <span className="tm-badge tm-badge-cinnabar">
              เหลือ {session.attemptsRemaining}/{session.maxAttempts} ครั้ง
            </span>
          )}
        </div>

        {/* ==================== 1. PETITION INSPECTION ==================== */}
        {session.kind === 'petition' && (() => {
          const item = session.cases[session.currentIndex];
          return (
            <div className="tm-stack" style={{ gap: '0.7rem' }}>
              {!session.finished && item && (
                <>
                  <div className="tm-petition-card">
                    <div className="tm-row-between" style={{ marginBottom: '0.35rem' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <ScrollText size={16} />
                        {item.title}
                      </strong>
                      <span className="tm-badge tm-badge-gold">ถูกแล้ว {session.correctCount}</span>
                    </div>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.92rem', lineHeight: 1.65 }}>
                      {item.body}
                    </p>
                    <div className="tm-petition-seal-note">
                      ข้อสังเกตตราประทับ: {item.sealNote}
                    </div>
                  </div>

                  <div className="tm-muted" style={{ fontSize: '0.82rem', textAlign: 'center' }}>
                    {session.feedbackText}
                  </div>

                  <div className="tm-row" style={{ gap: '0.55rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-jade"
                      style={{ flex: 1 }}
                      onClick={() => {
                        playSound('seal');
                        onUpdateSession(submitPetitionChoice(session, true));
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>ประทับตราอนุมัติ</span>
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-danger"
                      style={{ flex: 1 }}
                      onClick={() => {
                        playSound('brush');
                        onUpdateSession(submitPetitionChoice(session, false));
                      }}
                    >
                      <XCircle size={16} />
                      <span>ตีกลับแก้ไข</span>
                    </button>
                  </div>
                </>
              )}

              {session.finished && (
                <div className="tm-card tm-card-gold" style={{ textAlign: 'center' }}>
                  <p style={{ fontWeight: 700, margin: '0 0 0.65rem' }}>{session.feedbackText}</p>
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary tm-btn-block"
                    onClick={() => {
                      playSound('seal');
                      onCompleteSession(session);
                    }}
                  >
                    <span>ปิดแฟ้มฎีการับผลงาน ({session.score}/3)</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 2. MERIDIAN SEQUENCE ==================== */}
        {session.kind === 'meridian' && (
          <div className="tm-stack" style={{ gap: '0.7rem' }}>
            {!session.finished ? (
              <>
                <div className="tm-card" style={{ textAlign: 'center', background: 'var(--bg-surface-muted)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                    {meridianPhase === 'showing' ? 'จำลำดับชีพจรที่ส่องแสง...' : 'แตะตามลำดับจุดชีพจร'}
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                    {reducedMotion
                      ? `ลำดับรอบนี้: ${meridianSeq.map((i) => session.pointLabels[i]).join(' → ')}`
                      : `แตะแล้ว ${tappedSeq.length}/${meridianSeq.length} จุด`}
                  </div>
                </div>

                <div className="tm-meridian-grid">
                  {session.pointLabels.map((label, idx) => {
                    const isFlash = activeFlashIdx === idx;
                    const tapPos = tappedSeq.indexOf(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`tm-meridian-point ${isFlash ? 'is-flashing' : ''} ${tapPos >= 0 ? 'is-tapped' : ''}`}
                        disabled={meridianPhase === 'showing'}
                        onClick={() => handleMeridianTap(idx)}
                      >
                        <Sparkles size={16} />
                        <span>{label}</span>
                        {tapPos >= 0 && <span className="tm-meridian-order">{tapPos + 1}</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="tm-muted" style={{ fontSize: '0.82rem', textAlign: 'center' }}>
                  {session.feedbackText}
                </div>
              </>
            ) : (
              <div className="tm-card tm-card-gold" style={{ textAlign: 'center' }}>
                <p style={{ fontWeight: 700, margin: '0 0 0.65rem' }}>{session.feedbackText}</p>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    playSound('guzheng');
                    onCompleteSession(session);
                  }}
                >
                  <span>เก็บปราณรับรางวัล ({session.score}/3)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== 3. ABACUS MATH ==================== */}
        {session.kind === 'abacus' && (() => {
          const q = session.questions[session.currentIndex];
          return (
            <div className="tm-stack" style={{ gap: '0.7rem' }}>
              {!session.finished && q && (
                <>
                  <div className="tm-abacus-card">
                    <div className="tm-row-between" style={{ marginBottom: '0.35rem' }}>
                      <span className="tm-badge tm-badge-gold">
                        <Calculator size={12} /> โจทย์บัญชีร้านค้า
                      </span>
                      <span className="tm-muted" style={{ fontSize: '0.78rem' }}>
                        ถูกแล้ว {session.correctCount} ข้อ
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, lineHeight: 1.6 }}>
                      {q.prompt}
                    </p>
                  </div>

                  <div className="tm-action-grid">
                    {q.choices.map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="tm-abacus-choice"
                        onClick={() => {
                          playSound('coin');
                          onUpdateSession(submitAbacusAnswer(session, idx));
                        }}
                      >
                        {formatCurrency(val)}
                      </button>
                    ))}
                  </div>

                  <div className="tm-muted" style={{ fontSize: '0.82rem', textAlign: 'center' }}>
                    {session.feedbackText}
                  </div>
                </>
              )}

              {session.finished && (
                <div className="tm-card tm-card-gold" style={{ textAlign: 'center' }}>
                  <p style={{ fontWeight: 700, margin: '0 0 0.65rem' }}>{session.feedbackText}</p>
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary tm-btn-block"
                    onClick={() => {
                      playSound('coin');
                      onCompleteSession(session);
                    }}
                  >
                    <span>ลงบัญชีรับผลตอบแทน ({session.score}/3)</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 4. LOCKPICK TUMBLERS ==================== */}
        {session.kind === 'lockpick' && (
          <div className="tm-stack" style={{ gap: '0.7rem' }}>
            {!session.finished ? (
              <>
                <div className="tm-lockpick-tray">
                  {([0, 1, 2] as const).map((slot) => (
                    <div key={slot} className="tm-lockpick-dial">
                      <button
                        type="button"
                        className="tm-icon-btn"
                        aria-label={`เพิ่มหลักที่ ${slot + 1}`}
                        onClick={() => adjustDial(slot, 1)}
                      >
                        <Plus size={16} />
                      </button>
                      <div className="tm-lockpick-value">{dials[slot]}</div>
                      <button
                        type="button"
                        className="tm-icon-btn"
                        aria-label={`ลดหลักที่ ${slot + 1}`}
                        onClick={() => adjustDial(slot, -1)}
                      >
                        <Minus size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    playSound('sword');
                    onUpdateSession(submitLockpickGuess(session, dials));
                  }}
                >
                  <KeyRound size={16} />
                  <span>ลองเปิดกลไก ({dials.join(' - ')})</span>
                </button>

                <div className="tm-muted" style={{ fontSize: '0.82rem', textAlign: 'center' }}>
                  {session.feedbackText}
                </div>

                {session.history.length > 0 && (
                  <div className="tm-card tm-stack" style={{ gap: '0.32rem', maxHeight: 150, overflowY: 'auto' }}>
                    {session.history.map((h, i) => (
                      <div key={i} className="tm-row-between" style={{ fontSize: '0.78rem' }}>
                        <strong>ครั้งที่ {i + 1}: [{h.guess.join(' ')}]</strong>
                        <div className="tm-row" style={{ gap: '0.28rem' }}>
                          {h.clues.map((c, ci) => (
                            <span
                              key={ci}
                              className={`tm-badge ${
                                c === 'correct'
                                  ? 'tm-badge-jade'
                                  : c === 'high'
                                    ? 'tm-badge-cinnabar'
                                    : 'tm-badge-gold'
                              }`}
                            >
                              {c === 'correct' ? 'ถูกช่อง!' : c === 'high' ? 'มากไป' : 'น้อยไป'}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="tm-card tm-card-gold" style={{ textAlign: 'center' }}>
                <p style={{ fontWeight: 700, margin: '0 0 0.65rem' }}>{session.feedbackText}</p>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    playSound(session.unlocked ? 'seal' : 'alert');
                    onCompleteSession(session);
                  }}
                >
                  <span>{session.unlocked ? 'เปิดหีบรับของล้ำค่า!' : 'ถอนตัวจากกลไก'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

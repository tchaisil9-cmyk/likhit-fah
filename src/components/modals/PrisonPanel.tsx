import React from 'react';
import {
  AlertTriangle,
  Clock,
  Coins,
  KeyRound,
  Lock,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import { ChinesePortrait, SealBadge } from '../common';
import {
  attemptPrisonEscape,
  bribePrisonGuard,
  getActivityRemaining,
  servePrisonYear,
  trainInPrison,
  type ActionResult,
} from '../../engine';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { playSound } from '../../utils/audio';
import { clamp } from '../../utils/rng';

export interface PrisonPanelProps {
  gameState: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onAction: (result: ActionResult, choiceLabel?: string) => void;
}

export const PrisonPanel: React.FC<PrisonPanelProps> = ({
  gameState,
  theme,
  reducedMotion,
  onAction,
}) => {
  const prison = gameState.prison;
  if (!prison || prison.yearsRemaining <= 0) {
    return null;
  }

  const bribeRem = getActivityRemaining(gameState, 'prison_bribe');
  const trainRem = getActivityRemaining(gameState, 'prison_train');
  const escapeRem = getActivityRemaining(gameState, 'prison_escape');
  const canAffordBribe = gameState.silver >= prison.bribeCost;

  const servedYears = Math.max(0, prison.totalSentence - prison.yearsRemaining);
  const progressPct = clamp(
    Math.round((servedYears / Math.max(1, prison.totalSentence)) * 100),
    0,
    100,
  );

  // Matches engine formula in src/engine/actions.ts attemptPrisonEscape
  const escapeChancePct = Math.round(
    clamp(
      0.22 + gameState.stats.martial * 0.0055 + gameState.jianghu.qiRealm * 0.08,
      0.18,
      0.85,
    ) * 100,
  );

  const securityLevel =
    prison.escapeAttempts >= 2
      ? { label: 'คุมเข้มสูงสุด', tone: 'tm-badge-cinnabar', mood: 'โกรธแค้นและจับตาไม่กะพริบ' }
      : prison.escapeAttempts === 1
        ? { label: 'เข้มงวดพิเศษ', tone: 'tm-badge-gold', mood: 'ระแวงสงสัย เพิ่มเวรยาม' }
        : { label: 'ยามปกติ', tone: 'tm-badge-indigo', mood: 'เฉยชา เปิดช่องให้เจรจาได้' };

  const recentLogs = gameState.logs.slice(-3).reverse();

  return (
    <div
      className={`tm-prison-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        padding: '0.85rem',
      }}
    >
      {/* Hero Banner with Iron Bars Motif */}
      <div
        className="tm-card tm-prison-hero"
        style={{
          position: 'relative',
          overflow: 'hidden',
          background:
            'linear-gradient(155deg, rgba(28, 22, 18, 0.92) 0%, rgba(56, 32, 26, 0.88) 100%)',
          color: '#f5ead6',
          border: '2px solid var(--accent-cinnabar)',
          padding: '1rem',
        }}
      >
        {/* Subtle vertical iron bars overlay */}
        <div
          className="tm-prison-bars"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0px, transparent 34px, rgba(12, 9, 7, 0.34) 34px, rgba(12, 9, 7, 0.34) 40px)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="tm-row-between" style={{ marginBottom: '0.65rem', gap: '0.5rem' }}>
            <div className="tm-row" style={{ gap: '0.55rem' }}>
              <SealBadge text="天牢" size={40} tone="cinnabar" reducedMotion={reducedMotion} />
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#fdf3e2' }}>
                  คุกหลวงแห่งราชสำนัก
                </h2>
                <div style={{ fontSize: '0.76rem', color: 'rgba(245, 234, 214, 0.78)' }}>
                  ต้องโทษตั้งแต่ปีที่ {prison.arrestedYear} · {gameState.character.fullName}
                </div>
              </div>
            </div>
            <span className="tm-badge tm-badge-cinnabar" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              <Lock size={12} />
              เหลือ {prison.yearsRemaining} ปี
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              flexWrap: 'wrap',
            }}
          >
            <ChinesePortrait
              dna={gameState.appearance}
              age={gameState.character.age}
              gender={gameState.character.gender}
              expression={gameState.stats.health < 45 ? 'injured' : 'sad'}
              size={78}
              theme={theme}
              showFrame
              showQiAura={gameState.jianghu.qiRealm >= 2}
              qiRealm={gameState.jianghu.qiRealm}
              reducedMotion={reducedMotion}
            />

            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: '0.74rem', color: 'rgba(245, 234, 214, 0.72)' }}>ข้อหาที่ถูกตัดสิน</div>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#ffcec8', lineHeight: 1.4, marginBottom: '0.45rem' }}>
                「{prison.reason}」
              </div>

              <div className="tm-row-between" style={{ fontSize: '0.72rem', color: 'rgba(245, 234, 214, 0.8)', marginBottom: '0.2rem' }}>
                <span>รับโทษไปแล้ว {servedYears}/{prison.totalSentence} ปี</span>
                <span>{progressPct}%</span>
              </div>
              <div
                style={{
                  height: 7,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.16)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${progressPct}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--accent-cinnabar), var(--accent-gold-bright))',
                    transition: reducedMotion ? 'none' : 'width 0.35s ease',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Meta Grid */}
      <div
        className="tm-prison-meta-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '0.5rem',
        }}
      >
        <div className="tm-card" style={{ padding: '0.6rem 0.75rem' }}>
          <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ระดับการคุมเข้ม</div>
          <div className="tm-row" style={{ marginTop: '0.2rem', flexWrap: 'wrap', gap: '0.35rem' }}>
            <span className={`tm-badge ${securityLevel.tone}`}>{securityLevel.label}</span>
          </div>
          <div className="tm-muted" style={{ fontSize: '0.72rem', marginTop: '0.2rem' }}>
            ท่าทีผู้คุม: {securityLevel.mood}
          </div>
        </div>

        <div className="tm-card" style={{ padding: '0.6rem 0.75rem' }}>
          <div className="tm-muted" style={{ fontSize: '0.72rem' }}>สถิติและทรัพยากร</div>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, marginTop: '0.18rem' }}>
            แหกคุกมาแล้ว {prison.escapeAttempts} ครั้ง
          </div>
          <div className="tm-muted" style={{ fontSize: '0.72rem', marginTop: '0.15rem' }}>
            เงินติดตัว: {formatCurrency(gameState.silver)} · วรยุทธ์ {gameState.stats.martial} · ปราณขั้น {gameState.jianghu.qiRealm}
          </div>
        </div>
      </div>

      {/* Escape Penalty Warning */}
      <div
        className="tm-prison-warn-box"
        style={{
          borderRadius: 12,
          padding: '0.6rem 0.75rem',
          background: 'var(--danger-bg)',
          border: '1.5px solid var(--danger-border)',
          color: 'var(--danger-text)',
          fontSize: '0.78rem',
          lineHeight: 1.48,
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.45rem',
        }}
      >
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>คำเตือนคุกหลวง:</strong> ระหว่างถูกจองจำจะไม่สามารถออกไปใช้ชีวิตหรือค้าขายข้างนอกได้ — หาก
          <strong>วางแผนแหกคุกล้มเหลว</strong> จะถูกทุบตีบาดเจ็บ (พลานามัย -12) และ
          <strong>ถูกเพิ่มโทษจำคุกอีก +1 ถึง +2 ปี!</strong>
        </div>
      </div>

      {/* 4 Prison Actions */}
      <div className="tm-action-grid" style={{ gap: '0.55rem' }}>
        <button
          type="button"
          className="tm-action-card"
          onClick={() => {
            playSound('gong');
            onAction(servePrisonYear(gameState), 'รอพ้นโทษ (+1 ปี)');
          }}
        >
          <span className="tm-action-card-title">
            <Clock size={16} />
            รอพ้นโทษ (+1 ปี)
          </span>
          <span className="tm-action-card-meta">
            {prison.yearsRemaining <= 1
              ? 'ปีสุดท้าย! ผ่านปีนี้จะคืนสู่อิสรภาพทันที'
              : `จำคุกต่อไปอีก 1 ปี (จะเหลือ ${prison.yearsRemaining - 1} ปี)`}
          </span>
        </button>

        <button
          type="button"
          className="tm-action-card"
          disabled={bribeRem < 1 || !canAffordBribe}
          onClick={() => {
            playSound('coin');
            onAction(bribePrisonGuard(gameState), 'ติดสินบนผู้คุม');
          }}
        >
          <span className="tm-action-card-title">
            <Coins size={16} />
            ติดสินบนผู้คุม
          </span>
          <span className="tm-action-card-meta">
            จ่าย {formatCurrency(prison.bribeCost)} · โอกาสสำเร็จ 72% (ลด 1 ปี) · เหลือโควตา {bribeRem}/ปี
          </span>
          <span className="tm-muted" style={{ fontSize: '0.7rem', color: 'var(--danger-text)' }}>
            {bribeRem < 1
              ? 'ปีนี้ติดสินบนไปแล้ว'
              : !canAffordBribe
                ? 'เงินไม่พอติดสินบน'
                : 'หากล้มเหลวเสียเงินและโดนเพิ่มโทษ +1 ปี'}
          </span>
        </button>

        <button
          type="button"
          className="tm-action-card"
          disabled={trainRem < 1}
          onClick={() => {
            playSound('sword');
            onAction(trainInPrison(gameState), 'ฝึกวิชาในคุก');
          }}
        >
          <span className="tm-action-card-title">
            <Swords size={16} />
            ฝึกวิชาในคุก
          </span>
          <span className="tm-action-card-meta">
            ฝึกหมัดเงียบ &amp; โคจรลมปราณ (วรยุทธ์ +3..6, ปราณ +10..18%) · เหลือ {trainRem}/ปี
          </span>
        </button>

        <button
          type="button"
          className="tm-action-card"
          disabled={escapeRem < 1}
          style={{
            borderColor: escapeRem > 0 ? 'var(--danger-border)' : undefined,
          }}
          onClick={() => {
            playSound('seal');
            onAction(attemptPrisonEscape(gameState), 'วางแผนแหกคุก');
          }}
        >
          <span className="tm-action-card-title" style={{ color: 'var(--danger-text)' }}>
            <KeyRound size={16} />
            วางแผนแหกคุก
          </span>
          <span className="tm-action-card-meta">
            โอกาสสำเร็จประมาณ <strong>{escapeChancePct}%</strong> · เหลือโควตา {escapeRem}/ปี
          </span>
          <span style={{ fontSize: '0.7rem', color: 'var(--danger-text)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <AlertTriangle size={11} />
            {escapeRem < 1
              ? 'ปีนี้ลองแหกคุกไปแล้ว ผู้คุมกำลังจับตา'
              : 'พลาด = เพิ่มโทษ +1..2 ปี & บาดเจ็บ! สำเร็จ = มีค่าหัว'}
          </span>
        </button>
      </div>

      {/* Recent Prison Log */}
      {recentLogs.length > 0 && (
        <div className="tm-card" style={{ padding: '0.6rem 0.75rem' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, marginBottom: '0.3rem' }}>
            บันทึกล่าสุดในคุกหลวง
          </div>
          <div className="tm-stack" style={{ gap: '0.22rem' }}>
            {recentLogs.map((entry, idx) => (
              <div
                key={`${entry.year}-${idx}`}
                className="tm-muted"
                style={{ fontSize: '0.76rem', lineHeight: 1.4 }}
              >
                <strong>ปี {entry.year}:</strong> {entry.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PrisonPanel;

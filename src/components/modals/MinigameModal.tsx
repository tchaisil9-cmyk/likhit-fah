import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Coins,
  Dice5,
  Eye,
  Handshake,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Wind,
} from 'lucide-react';
import { ChinesePortrait, SealBadge } from '../common';
import {
  acceptMerchantPrice,
  accuseDiceDealer,
  cashOutDiceSession,
  cashOutFanTanSession,
  cashOutPaiGowSession,
  playFanTanRound,
  playPaiGowRound,
  resolveDuelTurn,
  rollDiceRound,
  setDiceBet,
  setFanTanBet,
  setPaiGowBet,
  submitExamAnswer,
  submitHaggleOffer,
  toggleDiceQiCheat,
  toggleFanTanQiCheat,
  togglePaiGowQiCheat,
  useExamHint,
  type HaggleTactic,
} from '../../engine';
import type {
  DiceBetType,
  DuelMove,
  FanTanBetType,
  GameState,
  MinigameSession,
  ThemeMode,
} from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { playSound } from '../../utils/audio';

export interface MinigameModalProps {
  session: MinigameSession;
  gameState: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onUpdateSession: (next: MinigameSession) => void;
  onCompleteSession: (finalSession: MinigameSession) => void;
}

const TOPIC_LABELS: Record<string, string> = {
  confucian: 'ปรัชญาขงจื๊อ',
  daoist: 'คัมภีร์เต๋า',
  poetry: 'โคลงกวี',
  history: 'พงศาวดาร',
  statecraft: 'ศาสตร์ปกครอง',
  strategy: 'พิชัยสงคราม',
};

const DICE_BET_OPTIONS: { id: DiceBetType; label: string; desc: string }[] = [
  { id: 'big', label: 'สูง (11–17)', desc: 'จ่าย 1 เท่า' },
  { id: 'small', label: 'ต่ำ (4–10)', desc: 'จ่าย 1 เท่า' },
  { id: 'odd', label: 'คี่', desc: 'จ่าย 1 เท่า' },
  { id: 'even', label: 'คู่', desc: 'จ่าย 1 เท่า' },
  { id: 'triple', label: 'ตอง', desc: 'จ่าย 8 เท่า' },
];

const FANTAN_BET_OPTIONS: { id: FanTanBetType; label: string; desc: string }[] = [
  { id: 'rem1', label: 'เศษ 1', desc: 'จ่าย 3 เท่า' },
  { id: 'rem2', label: 'เศษ 2', desc: 'จ่าย 3 เท่า' },
  { id: 'rem3', label: 'เศษ 3', desc: 'จ่าย 3 เท่า' },
  { id: 'rem4', label: 'เศษ 4', desc: 'จ่าย 3 เท่า' },
  { id: 'odd', label: 'คี่ (1,3)', desc: 'จ่าย 1 เท่า' },
  { id: 'even', label: 'คู่ (2,4)', desc: 'จ่าย 1 เท่า' },
];

const BET_PRESETS = [500, 1000, 2500, 5000];

const HAGGLE_TACTICS: { id: HaggleTactic; label: string; desc: string }[] = [
  { id: 'firm', label: 'ยืนกรานหนักแน่น', desc: 'สมดุล' },
  { id: 'flatter', label: 'ชมเชยผูกไมตรี', desc: 'ถนอมความอดทน' },
  { id: 'rumor', label: 'อ้างข่าวลือตลาด', desc: 'ใช้ปัญญา' },
  { id: 'walk_threat', label: 'ขู่เดินหนี', desc: 'ได้ผลแรง แต่เสียความอดทนมาก' },
];

/** 3x3 pip positions for values 1..6 */
const PIP_GRID: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const PipFace: React.FC<{ value: number; redClassic?: boolean; size?: number }> = ({
  value,
  redClassic = false,
  size = 44,
}) => {
  const safeVal = Math.max(1, Math.min(6, Math.round(value)));
  const active = PIP_GRID[safeVal] ?? [4];
  const isRed = redClassic && (safeVal === 1 || safeVal === 4);
  const dotSize = Math.max(6, Math.round(size * (safeVal === 1 && redClassic ? 0.28 : 0.2)));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(3, 1fr)',
        width: size,
        height: size,
        padding: Math.max(3, Math.round(size * 0.08)),
        alignItems: 'center',
        justifyItems: 'center',
      }}
      aria-hidden="true"
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: '999px',
            background: active.includes(idx)
              ? isRed
                ? '#b22b22'
                : '#231911'
              : 'transparent',
            boxShadow: active.includes(idx)
              ? 'inset 0 1px 1px rgba(255,255,255,0.22)'
              : 'none',
          }}
        />
      ))}
    </div>
  );
};

const DominoTile: React.FC<{
  top?: number;
  bottom?: number;
  revealed: boolean;
  isDealer?: boolean;
  isPairHighlight?: boolean;
  animClass?: string;
}> = ({ top = 0, bottom = 0, revealed, isDealer = false, isPairHighlight = false, animClass = '' }) => (
  <div
    className={`tm-domino-tile ${isDealer ? 'is-dealer' : ''} ${revealed ? 'is-revealed' : ''} ${animClass}`}
    style={{
      width: 'clamp(42px, 12.5vw, 58px)',
      height: 'clamp(82px, 24vw, 112px)',
      borderRadius: 10,
      border: isPairHighlight
        ? '2.5px solid var(--accent-gold-bright)'
        : isDealer
          ? '2px solid #4a3522'
          : '2px solid #2e5f50',
      background: revealed
        ? 'linear-gradient(180deg, #fcf6e6 0%, #efe2c4 100%)'
        : isDealer
          ? 'linear-gradient(145deg, #3c2a1e 0%, #241811 100%)'
          : 'linear-gradient(145deg, #1f4d3f 0%, #143229 100%)',
      boxShadow: isPairHighlight
        ? '0 0 14px rgba(201, 148, 42, 0.5), var(--shadow-md)'
        : 'var(--shadow-md)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '4px 3px',
      transition: 'transform 0.36s ease, box-shadow 0.36s ease',
      position: 'relative',
      flexShrink: 0,
    }}
  >
    {revealed ? (
      <>
        <PipFace value={top} redClassic size={34} />
        <div
          style={{
            width: '78%',
            height: 2,
            borderRadius: 2,
            background: 'rgba(74, 53, 34, 0.4)',
          }}
        />
        <PipFace value={bottom} redClassic size={34} />
      </>
    ) : (
      <div
        style={{
          flex: 1,
          width: '100%',
          borderRadius: 6,
          border: '1px dashed rgba(226, 180, 92, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent-gold-bright)',
          fontFamily: 'var(--font-serif-cn)',
          fontSize: '1.25rem',
          fontWeight: 700,
        }}
      >
        ไพ่
      </div>
    )}
  </div>
);

const QiCheatControls: React.FC<{
  active: boolean;
  suspicion: number;
  usedCount: number;
  martial: number;
  qiRealm: number;
  caughtCheating: boolean;
  fendedOffThugs: boolean;
  arrestedBySoldiers: boolean;
  finished: boolean;
  reducedMotion: boolean;
  onToggle: () => void;
  hintText: string;
}> = ({
  active,
  suspicion,
  usedCount,
  martial,
  qiRealm,
  caughtCheating,
  fendedOffThugs,
  arrestedBySoldiers,
  finished,
  reducedMotion,
  onToggle,
  hintText,
}) => {
  const canFendThugs = martial >= 55 || qiRealm >= 3;
  const suspicionColor =
    suspicion >= 70
      ? 'var(--accent-cinnabar)'
      : suspicion >= 35
        ? 'var(--accent-gold-bright)'
        : 'var(--accent-jade)';
  const suspicionTone =
    suspicion >= 70 ? 'อันตรายสูงมาก!' : suspicion >= 35 ? 'เจ้ามือเริ่มจับตา' : 'ยังแนบเนียน';

  return (
    <div
      className={`tm-cheat-panel ${active && !reducedMotion ? 'anim-qi-glow' : ''}`}
      style={{
        borderRadius: 12,
        padding: '0.6rem 0.72rem',
        background: active ? 'var(--accent-jade-soft)' : 'var(--bg-surface)',
        border: active
          ? '1.5px solid var(--accent-jade)'
          : caughtCheating
            ? '1.5px solid var(--danger-border)'
            : '1px solid var(--border-subtle)',
        boxShadow: active && !reducedMotion ? '0 0 14px rgba(40, 107, 87, 0.24)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
      }}
    >
      <div className="tm-row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700 }}>
          <Sparkles size={14} color={suspicion >= 70 ? 'var(--accent-cinnabar)' : 'var(--accent-jade)'} />
          <span>ระดับความสงสัยในบ่อน</span>
          <span
            style={{
              color: suspicionColor,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {suspicion}%
          </span>
        </div>
        <span
          className={`tm-badge ${
            suspicion >= 70 ? 'tm-badge-cinnabar' : suspicion >= 35 ? 'tm-badge-gold' : 'tm-badge-jade'
          }`}
          style={{ fontSize: '0.68rem' }}
        >
          {suspicionTone}
        </span>
      </div>

      <div
        className="tm-suspicion-track"
        style={{
          height: 7,
          borderRadius: 999,
          background: 'var(--bg-surface-muted)',
          overflow: 'hidden',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="tm-suspicion-fill"
          style={{
            width: `${Math.max(0, Math.min(100, suspicion))}%`,
            height: '100%',
            background: suspicionColor,
            transition: reducedMotion ? 'none' : 'width 0.3s ease, background 0.3s ease',
          }}
        />
      </div>

      {!finished && (
        <div className="tm-row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`tm-btn tm-btn-sm tm-cheat-btn ${active ? 'tm-btn-jade is-armed' : ''}`}
            onClick={onToggle}
            style={{
              fontWeight: 700,
              borderColor: active ? 'var(--accent-jade)' : 'var(--border-gold)',
            }}
          >
            <Wind size={14} />
            <span>{active ? 'ยกเลิกแผ่ปราณโกง' : 'แผ่ปราณโกง'}</span>
            {usedCount > 0 && (
              <span style={{ opacity: 0.78, fontSize: '0.7rem' }}>(ใช้แล้ว {usedCount})</span>
            )}
          </button>

          <span
            className={`tm-badge ${canFendThugs ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}
            style={{ fontSize: '0.68rem' }}
          >
            <Shield size={11} />
            {canFendThugs
              ? `วรยุทธ์ ${martial}/ปราณขั้น ${qiRealm}: รับมือนักเลงได้`
              : `วรยุทธ์ ${martial}/ปราณขั้น ${qiRealm}: เสี่ยงโดนนักเลงรุม`}
          </span>
        </div>
      )}

      <div
        className="tm-muted"
        style={{
          fontSize: '0.71rem',
          lineHeight: 1.45,
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.32rem',
        }}
      >
        <ShieldAlert size={13} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-cinnabar)' }} />
        <span>
          {hintText} · <strong>ระวัง:</strong> แม้วรยุทธ์สูงจะต้านนักเลงประจำบ่อนได้
          แต่<strong>ทหารหลวง</strong>ยังจับกุมส่งเข้า<strong>คุกหลวง</strong>ได้ (35%–56%)
        </span>
      </div>

      {caughtCheating && (
        <div
          style={{
            marginTop: '0.15rem',
            padding: '0.5rem 0.65rem',
            borderRadius: 9,
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger-text)',
            fontSize: '0.78rem',
            fontWeight: 600,
            lineHeight: 1.45,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.15rem' }}>
            <AlertTriangle size={14} />
            <span>
              {arrestedBySoldiers
                ? 'ถูกทหารหลวงจับกุม! เมื่อออกจากโรงบ่อนจะถูกคุมตัวเข้าคุกหลวง'
                : fendedOffThugs
                  ? 'ฝ่าวงล้อมนักเลงและหลบหนีทหารหลวงมาได้หวุดหวิด!'
                  : 'ถูกจับได้และนักเลงยึดเงินเดิมพันปรับเพิ่ม!'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const MinigameModal: React.FC<MinigameModalProps> = ({
  session,
  gameState,
  theme,
  reducedMotion,
  onUpdateSession,
  onCompleteSession,
}) => {
  const [slashTick, setSlashTick] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);
  const [diceRolling, setDiceRolling] = useState(false);
  const [bowlLifted, setBowlLifted] = useState(false);
  const [bowlShaking, setBowlShaking] = useState(false);
  const [tilesFlipping, setTilesFlipping] = useState(false);
  const [offerPrice, setOfferPrice] = useState<number>(
    session.kind === 'haggle' ? session.currentOffer : 1000,
  );

  useEffect(() => {
    if (session.kind === 'haggle') {
      setOfferPrice(session.currentOffer);
    }
  }, [session.kind, session.kind === 'haggle' ? session.currentOffer : 0]);

  useEffect(() => {
    if (session.kind === 'fantan') {
      setBowlLifted(session.beadCount !== null);
    }
  }, [session.kind, session.kind === 'fantan' ? session.roundsPlayed : -1]);

  const handleDuelMove = (move: DuelMove) => {
    if (session.kind !== 'duel' || session.finished) return;
    const next = resolveDuelTurn(session, move);
    playSound('sword');
    if (!reducedMotion) {
      setSlashTick((t) => t + 1);
      if (next.lastDamageToPlayer > 0 || next.lastSlash === 'clash') {
        setShakeTick((t) => t + 1);
      }
    }
    onUpdateSession(next);
  };

  const handleRollDice = () => {
    if (session.kind !== 'dice' || session.finished || diceRolling) return;
    playSound('dice');
    setDiceRolling(true);
    const next = rollDiceRound(
      session,
      Math.random,
      gameState.stats.martial,
      gameState.jianghu.qiRealm,
    );
    onUpdateSession(next);
    window.setTimeout(() => setDiceRolling(false), reducedMotion ? 20 : 480);
  };

  const handlePlayFanTan = () => {
    if (session.kind !== 'fantan' || session.finished || bowlShaking) return;
    playSound('bowl_shake');
    setBowlLifted(false);
    setBowlShaking(true);
    const next = playFanTanRound(
      session,
      Math.random,
      gameState.stats.martial,
      gameState.jianghu.qiRealm,
    );
    onUpdateSession(next);
    window.setTimeout(() => {
      setBowlShaking(false);
      setBowlLifted(true);
      playSound(next.caughtCheating ? 'prison_clang' : 'bowl_lift');
    }, reducedMotion ? 20 : 360);
  };

  const handlePlayPaiGow = () => {
    if (session.kind !== 'paigow' || session.finished || tilesFlipping) return;
    playSound('tile_flip');
    setTilesFlipping(true);
    const next = playPaiGowRound(
      session,
      Math.random,
      gameState.stats.martial,
      gameState.jianghu.qiRealm,
    );
    onUpdateSession(next);
    window.setTimeout(() => {
      setTilesFlipping(false);
      if (next.caughtCheating) {
        playSound('prison_clang');
      } else if (next.lastOutcome === 'win') {
        playSound('coin');
      }
    }, reducedMotion ? 20 : 420);
  };

  const sealText =
    session.kind === 'exam'
      ? 'สอบ'
      : session.kind === 'duel'
        ? 'ยุทธ์'
        : session.kind === 'dice'
          ? 'เต๋า'
          : session.kind === 'fantan'
            ? 'ทายเศษ'
            : session.kind === 'paigow'
              ? 'ไพ่เกา'
              : 'เจรจา';

  return (
    <div className="tm-modal-backdrop" role="dialog" aria-modal="true" aria-label={session.title}>
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-scroll-unfold'} ${
          shakeTick > 0 && !reducedMotion && session.kind === 'duel' ? 'anim-screen-shake' : ''
        }`}
        key={session.kind === 'duel' ? `duel-panel-${shakeTick}` : session.kind}
      >
        <div className="tm-row-between" style={{ marginBottom: '0.65rem' }}>
          <div className="tm-row">
            <SealBadge
              text={sealText}
              size={34}
              tone={session.kind === 'duel' ? 'cinnabar' : 'gold'}
              reducedMotion={reducedMotion}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{session.title}</h2>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                ต้องลงมือตัดสินใจด้วยตนเองทุกขั้นตอน
              </div>
            </div>
          </div>
          {session.kind === 'exam' && (
            <span className="tm-badge tm-badge-indigo">
              ข้อ {Math.min(session.currentIndex + 1, session.questions.length)}/{session.questions.length}
            </span>
          )}
          {session.kind === 'duel' && (
            <span className="tm-badge tm-badge-cinnabar">
              ผลัด {session.round}/{session.maxRounds}
            </span>
          )}
          {(session.kind === 'dice' || session.kind === 'fantan' || session.kind === 'paigow') && (
            <span className="tm-badge tm-badge-gold">
              ตาที่ {session.roundsPlayed}/{session.maxRounds}
            </span>
          )}
          {session.kind === 'haggle' && (
            <span className="tm-badge tm-badge-gold">
              รอบ {session.round}/{session.maxRounds}
            </span>
          )}
        </div>

        {/* ==================== 1. IMPERIAL EXAM ==================== */}
        {session.kind === 'exam' && (() => {
          const q = session.questions[session.currentIndex];
          return (
            <div className="tm-stack" style={{ gap: '0.65rem' }}>
              <div className="tm-card" style={{ background: 'var(--bg-surface-muted)' }}>
                <div className="tm-row-between" style={{ marginBottom: '0.35rem' }}>
                  <span className="tm-badge tm-badge-gold">
                    <BookOpen size={11} />
                    {TOPIC_LABELS[q.topic] ?? 'ตำราหลวง'}
                  </span>
                  <span className="tm-muted" style={{ fontSize: '0.78rem' }}>
                    ตอบถูกแล้ว {session.correctCount} ข้อ
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, lineHeight: 1.65 }}>
                  {q.question}
                </p>
              </div>

              {!session.finished && (
                <>
                  <div className="tm-row-between">
                    <span className="tm-muted" style={{ fontSize: '0.8rem' }}>
                      {session.feedbackText}
                    </span>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-jade"
                      disabled={session.hintUsedForCurrent || session.hintsRemaining <= 0}
                      onClick={() => {
                        playSound('brush');
                        onUpdateSession(useExamHint(session, gameState.stats.intellect));
                      }}
                    >
                      <Sparkles size={14} />
                      <span>ทบทวนตัดตัวเลือก ({session.hintsRemaining})</span>
                    </button>
                  </div>

                  <div className="tm-event-choice-list" style={{ marginTop: 0 }}>
                    {q.choices.map((choiceText, idx) => {
                      const eliminated = session.eliminatedOptions.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          className="tm-event-choice-btn"
                          disabled={eliminated}
                          style={eliminated ? { textDecoration: 'line-through', opacity: 0.42 } : undefined}
                          onClick={() => {
                            playSound('brush');
                            onUpdateSession(submitExamAnswer(session, idx));
                          }}
                        >
                          <div className="tm-row">
                            <span className="tm-choice-hotkey">{idx + 1}</span>
                            <span>{choiceText}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {session.finished && (
                <div className="tm-card tm-card-gold" style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                    <SealBadge
                      text={session.passed ? 'ผ่าน' : 'ตก'}
                      size={52}
                      tone={session.passed ? 'cinnabar' : 'ink'}
                      animate={!reducedMotion}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <p style={{ fontWeight: 700, margin: '0 0 0.7rem' }}>{session.feedbackText}</p>
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary tm-btn-block"
                    onClick={() => {
                      playSound(session.passed ? 'seal' : 'gong');
                      onCompleteSession(session);
                    }}
                  >
                    <span>รับประกาศผลสอบ</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 2. TURN-BASED DUEL ==================== */}
        {session.kind === 'duel' && (
          <div className="tm-stack" style={{ gap: '0.7rem' }}>
            <div className="tm-duel-arena">
              {slashTick > 0 && !reducedMotion && session.lastSlash !== 'none' && (
                <div
                  key={`slash-${slashTick}`}
                  className={`tm-sword-slash-fx ${
                    session.lastSlash === 'opponent' ? 'anim-sword-slash-rev' : 'anim-sword-slash'
                  }`}
                />
              )}

              <div className="tm-duel-fighters">
                <div style={{ textAlign: 'center' }}>
                  <ChinesePortrait
                    dna={session.player.appearance ?? gameState.appearance}
                    age={gameState.character.age}
                    gender={gameState.character.gender}
                    expression={session.player.hp < session.player.maxHp * 0.35 ? 'injured' : 'angry'}
                    size={86}
                    theme={theme}
                    showFrame
                    showQiAura={session.player.qiRealm >= 2}
                    qiRealm={session.player.qiRealm}
                    reducedMotion={reducedMotion}
                  />
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: '0.25rem' }}>
                    {session.player.name}
                  </div>
                  <div className="tm-stat-track" style={{ marginTop: '0.25rem' }}>
                    <div
                      className="tm-stat-fill"
                      style={{
                        width: `${Math.max(0, (session.player.hp / Math.max(1, session.player.maxHp)) * 100)}%`,
                        background: 'var(--stat-health)',
                      }}
                    />
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    กาย {session.player.hp}/{session.player.maxHp}
                  </div>
                  <div className="tm-stat-track" style={{ marginTop: '0.18rem', height: 5 }}>
                    <div
                      className="tm-stat-fill"
                      style={{
                        width: `${Math.max(0, (session.player.qi / Math.max(1, session.player.maxQi)) * 100)}%`,
                        background: 'var(--accent-jade)',
                      }}
                    />
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    ปราณ {session.player.qi}/{session.player.maxQi}
                  </div>
                </div>

                <div style={{ textAlign: 'center', fontWeight: 800, color: 'var(--accent-cinnabar)' }}>
                  <div style={{ fontSize: '1.08rem' }}>ประลอง</div>
                  {session.lastDamageToOpponent > 0 && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--accent-jade)' }}>
                      -{session.lastDamageToOpponent}
                    </div>
                  )}
                  {session.lastDamageToPlayer > 0 && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--danger-text)' }}>
                      เจ้า -{session.lastDamageToPlayer}
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'center' }}>
                  <ChinesePortrait
                    dna={session.opponent.appearance ?? gameState.appearance}
                    age={32}
                    gender="male"
                    expression={session.opponent.hp < session.opponent.maxHp * 0.35 ? 'injured' : 'angry'}
                    size={86}
                    theme={theme}
                    showFrame
                    showQiAura={session.opponent.qiRealm >= 2}
                    qiRealm={session.opponent.qiRealm}
                    reducedMotion={reducedMotion}
                  />
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: '0.25rem' }}>
                    {session.opponent.name}
                  </div>
                  <div className="tm-stat-track" style={{ marginTop: '0.25rem' }}>
                    <div
                      className="tm-stat-fill"
                      style={{
                        width: `${Math.max(0, (session.opponent.hp / Math.max(1, session.opponent.maxHp)) * 100)}%`,
                        background: 'var(--accent-cinnabar)',
                      }}
                    />
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    กาย {session.opponent.hp}/{session.opponent.maxHp}
                  </div>
                  <div className="tm-stat-track" style={{ marginTop: '0.18rem', height: 5 }}>
                    <div
                      className="tm-stat-fill"
                      style={{
                        width: `${Math.max(0, (session.opponent.qi / Math.max(1, session.opponent.maxQi)) * 100)}%`,
                        background: 'var(--accent-indigo)',
                      }}
                    />
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    ปราณ {session.opponent.qi}/{session.opponent.maxQi}
                  </div>
                </div>
              </div>
            </div>

            <div className="tm-muted" style={{ fontSize: '0.84rem', textAlign: 'center' }}>
              {session.feedbackText}
            </div>

            {!session.finished ? (
              <div className="tm-action-grid">
                <button type="button" className="tm-action-card" onClick={() => handleDuelMove('heavy')}>
                  <span className="tm-action-card-title">
                    <Swords size={15} />
                    จู่โจมหนัก
                  </span>
                  <span className="tm-action-card-meta">ข่มปัดป้อง · แพ้หลบหลีก</span>
                </button>
                <button type="button" className="tm-action-card" onClick={() => handleDuelMove('defend')}>
                  <span className="tm-action-card-title">
                    <Shield size={15} />
                    ตั้งรับปัดป้อง
                  </span>
                  <span className="tm-action-card-meta">ข่มหลบหลีก · ฟื้นปราณ +14</span>
                </button>
                <button type="button" className="tm-action-card" onClick={() => handleDuelMove('dodge')}>
                  <span className="tm-action-card-title">
                    <Wind size={15} />
                    ท่าร่างหลบหลีก
                  </span>
                  <span className="tm-action-card-meta">ข่มจู่โจมหนัก · ฟื้นปราณ +10</span>
                </button>
                <button
                  type="button"
                  className="tm-action-card"
                  disabled={session.player.qi < 25}
                  onClick={() => handleDuelMove('qi')}
                >
                  <span className="tm-action-card-title">
                    <Sparkles size={15} />
                    เดินลมปราณกระแทก
                  </span>
                  <span className="tm-action-card-meta">ใช้ปราณ 25 · แรงทะลวงเกราะ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="tm-btn tm-btn-primary tm-btn-block"
                onClick={() => {
                  playSound(session.victory ? 'seal' : 'gong');
                  onCompleteSession(session);
                }}
              >
                <span>{session.victory ? 'เก็บกระบี่รับชัยชนะ' : 'ถอยกลับไปพักรักษาแผล'}</span>
              </button>
            )}

            <div className="tm-card" style={{ maxHeight: 120, overflowY: 'auto', padding: '0.55rem 0.7rem' }}>
              {session.log.slice(-4).map((line, i) => (
                <div key={i} className="tm-muted" style={{ fontSize: '0.78rem', padding: '0.15rem 0' }}>
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== 3A. SIC BO DICE (ไฮโลเต๋าโบราณ) ==================== */}
        {session.kind === 'dice' && (() => {
          const sum = session.dice ? session.dice[0] + session.dice[1] + session.dice[2] : null;
          const isTriple = session.dice
            ? session.dice[0] === session.dice[1] && session.dice[1] === session.dice[2]
            : false;
          const cheatActive = Boolean(session.qiCheatActive);
          return (
            <div className="tm-stack" style={{ gap: '0.68rem' }}>
              <div className="tm-card" style={{ background: 'var(--bg-surface-muted)', textAlign: 'center' }}>
                <div className="tm-row-between" style={{ marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span className="tm-badge tm-badge-gold">
                    เดิมพันตาละ {formatCurrency(session.betAmount, { compact: true })}
                  </span>
                  <span
                    className={`tm-badge ${session.netProfit >= 0 ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}
                  >
                    สุทธิ {formatCurrency(session.netProfit, { compact: true, signed: true })}
                  </span>
                </div>

                {/* Upgraded 3-Dice Bowl Shaker Stage */}
                <div
                  className="tm-dice-bowl-stage"
                  style={{
                    position: 'relative',
                    margin: '0.35rem auto 0.55rem',
                    padding: '1.15rem 0.9rem 0.95rem',
                    borderRadius: 18,
                    background:
                      'radial-gradient(ellipse at center, rgba(164, 122, 42, 0.16) 0%, rgba(56, 38, 22, 0.22) 72%, rgba(36, 24, 14, 0.34) 100%)',
                    border: cheatActive
                      ? '2px solid var(--accent-jade)'
                      : '2px solid var(--border-gold)',
                    boxShadow: cheatActive && !reducedMotion
                      ? 'inset 0 2px 16px rgba(40, 107, 87, 0.28), 0 0 18px rgba(40, 107, 87, 0.22)'
                      : 'inset 0 4px 18px rgba(24, 16, 10, 0.28)',
                    maxWidth: 320,
                  }}
                >
                  <div
                    className={`tm-dice-bowl-lid ${diceRolling && !reducedMotion ? 'anim-bowl-shake' : ''}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.03em',
                      padding: '0.18rem 0.7rem',
                      borderRadius: 999,
                      marginBottom: '0.65rem',
                      background: cheatActive ? 'var(--accent-jade)' : '#3d2a1b',
                      color: '#f9eed6',
                      border: '1px solid rgba(226, 180, 92, 0.5)',
                    }}
                  >
                    <span style={{ fontWeight: 800 }}>เขย่า</span>
                    <span>
                      {diceRolling
                        ? 'กำลังเขย่าถ้วยเต๋า...'
                        : cheatActive
                          ? 'ไอปราณซึมใต้ถ้วยกระเบื้อง'
                          : session.dice
                            ? isTriple
                              ? `ตอง ${session.dice[0]}! (รวม ${sum})`
                              : `เปิดถ้วย · รวม ${sum} แต้ม (${sum! >= 11 ? 'สูง' : 'ต่ำ'} · ${sum! % 2 === 1 ? 'คี่' : 'คู่'})`
                            : 'ถ้วยกระเบื้องพร้อมเขย่า'}
                    </span>
                  </div>

                  <div className="tm-dice-tray" style={{ padding: '0.2rem 0 0.1rem' }}>
                    {(session.dice ?? [1, 2, 3]).map((val, idx) => (
                      <div
                        key={`${idx}-${session.roundsPlayed}`}
                        className={`tm-die tm-pip-die ${val === 1 || val === 4 ? 'red-pip' : ''} ${
                          diceRolling && !reducedMotion ? 'anim-dice-roll' : ''
                        }`}
                        style={{
                          width: 62,
                          height: 62,
                          borderRadius: 13,
                          background: session.dice
                            ? 'linear-gradient(145deg, #fffaf0 0%, #eadbc0 100%)'
                            : 'linear-gradient(145deg, #513926 0%, #312115 100%)',
                          border: session.dice
                            ? cheatActive
                              ? '2.5px solid var(--accent-jade)'
                              : '2.5px solid #523a24'
                            : '2px dashed rgba(226, 180, 92, 0.55)',
                          boxShadow: session.dice
                            ? '0 5px 10px rgba(24, 16, 10, 0.28), inset 0 2px 3px rgba(255,255,255,0.75)'
                            : '0 3px 8px rgba(0, 0, 0, 0.35)',
                          animationDelay: `${idx * 45}ms`,
                        }}
                      >
                        {session.dice ? (
                          <PipFace value={val} redClassic size={48} />
                        ) : (
                          <span
                            style={{ color: 'var(--accent-gold-bright)', fontSize: '0.9rem', fontWeight: 800 }}
                          >
                            เต๋า
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.5 }}>
                  {session.feedbackText}
                </div>

                {Boolean(session.lastRoundDealerCheated) && !session.finished && (
                  <div className="tm-badge tm-badge-cinnabar" style={{ marginTop: '0.45rem' }}>
                    <AlertTriangle size={12} />
                    ตาที่แล้วเจ้ามือมีพิรุธผิดปกติ! สามารถจับผิดเจ้ามือได้
                  </div>
                )}
              </div>

              <QiCheatControls
                active={cheatActive}
                suspicion={session.playerSuspicion ?? 0}
                usedCount={session.qiCheatUsedCount ?? 0}
                martial={gameState.stats.martial}
                qiRealm={gameState.jianghu.qiRealm}
                caughtCheating={Boolean(session.caughtCheating)}
                fendedOffThugs={Boolean(session.fendedOffThugs)}
                arrestedBySoldiers={Boolean(session.arrestedBySoldiers)}
                finished={session.finished}
                reducedMotion={reducedMotion}
                onToggle={() => {
                  playSound('qi_cheat');
                  onUpdateSession(toggleDiceQiCheat(session));
                }}
                hintText="แผ่ปราณบังคับลูกเต๋าให้เข้าข้างที่แทงในตานี้"
              />

              {!session.finished ? (
                <>
                  <div className="tm-option-pills">
                    {DICE_BET_OPTIONS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`tm-pill-btn ${session.selectedBet === b.id ? 'active' : ''}`}
                        onClick={() => onUpdateSession(setDiceBet(session, b.id))}
                      >
                        {b.label} ({b.desc})
                      </button>
                    ))}
                  </div>

                  <div className="tm-stack" style={{ gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary tm-btn-block"
                      disabled={diceRolling}
                      onClick={handleRollDice}
                    >
                      <Dice5 size={16} />
                      <span>{cheatActive ? 'เขย่าถ้วย (แผ่ปราณโกง!)' : 'เขย่าถ้วยทอยเต๋า'}</span>
                    </button>

                    {(session.dice || session.roundsPlayed >= 1) && (
                      <div className="tm-row tm-wrap" style={{ gap: '0.45rem' }}>
                        {session.dice && (
                          <button
                            type="button"
                            className="tm-btn tm-btn-danger"
                            style={{ flex: 1, minWidth: 140 }}
                            onClick={() => {
                              playSound('seal');
                              onUpdateSession(accuseDiceDealer(session, gameState.stats.intellect));
                            }}
                          >
                            <Eye size={16} />
                            <span>จับผิดเจ้ามือ</span>
                          </button>
                        )}

                        {session.roundsPlayed >= 1 && (
                          <button
                            type="button"
                            className="tm-btn"
                            style={{ flex: 1, minWidth: 140 }}
                            onClick={() => onUpdateSession(cashOutDiceSession(session))}
                          >
                            <span>เก็บเงินลุกจากโต๊ะ</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className={`tm-btn ${session.arrestedBySoldiers ? 'tm-btn-danger' : 'tm-btn-primary'} tm-btn-block`}
                  onClick={() => onCompleteSession(session)}
                >
                  <span>
                    {session.arrestedBySoldiers
                      ? 'ยอมให้ทหารหลวงคุมตัวเข้าคุกหลวง'
                      : 'สรุปยอดออกจากโรงบ่อน'}
                  </span>
                </button>
              )}

              {session.log.length > 0 && (
                <div className="tm-card" style={{ maxHeight: 96, overflowY: 'auto', padding: '0.45rem 0.65rem' }}>
                  {session.log.slice(-3).map((line, i) => (
                    <div key={i} className="tm-muted" style={{ fontSize: '0.75rem', padding: '0.12rem 0' }}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 3B. FAN-TAN (ทายถ้วยซ่อนเม็ด) ==================== */}
        {session.kind === 'fantan' && (() => {
          const beadTotal = session.beadCount ?? 0;
          const remCount = session.remainder ?? 0;
          const showRevealed = bowlLifted && session.beadCount !== null && !bowlShaking;
          return (
            <div className="tm-stack" style={{ gap: '0.68rem' }}>
              <div className="tm-card" style={{ background: 'var(--bg-surface-muted)', textAlign: 'center' }}>
                <div className="tm-row-between" style={{ marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span className="tm-badge tm-badge-gold">
                    เดิมพันตาละ {formatCurrency(session.betAmount, { compact: true })}
                  </span>
                  <span
                    className={`tm-badge ${session.netProfit >= 0 ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}
                  >
                    สุทธิ {formatCurrency(session.netProfit, { compact: true, signed: true })}
                  </span>
                </div>

                {/* Animated Ceramic Bowl + Jade Beads Stage */}
                <div
                  className="tm-fantan-stage"
                  style={{
                    position: 'relative',
                    minHeight: 178,
                    height: 'auto',
                    margin: '0.35rem auto 0.5rem',
                    maxWidth: 330,
                    borderRadius: 16,
                    background:
                      'radial-gradient(ellipse at center 65%, rgba(40, 107, 87, 0.14) 0%, rgba(72, 50, 29, 0.18) 70%, rgba(36, 24, 14, 0.3) 100%)',
                    border: session.qiCheatActive
                      ? '2px solid var(--accent-jade)'
                      : '2px solid var(--border-gold)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    paddingTop: showRevealed ? 62 : 12,
                    paddingBottom: 12,
                  }}
                >
                  {/* Beads Layer */}
                  <div
                    className="tm-fantan-beads"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: 5,
                      maxWidth: 248,
                      minHeight: 62,
                      padding: '0.35rem 0.45rem',
                      opacity: showRevealed ? 1 : 0.18,
                      transition: reducedMotion ? 'none' : 'opacity 0.28s ease',
                    }}
                  >
                    {showRevealed &&
                      Array.from({ length: beadTotal }).map((_, i) => {
                        const isRem = i >= beadTotal - remCount;
                        return (
                          <span
                            key={i}
                            className={`tm-fantan-bead ${isRem ? 'is-rem' : ''}`}
                            style={{
                              width: isRem ? 14 : 11,
                              height: isRem ? 14 : 11,
                              borderRadius: '999px',
                              background: isRem
                                ? 'radial-gradient(circle at 35% 30%, #ffe69a, #b22b22 72%)'
                                : 'radial-gradient(circle at 35% 30%, #98dfca, #236451 75%)',
                              border: isRem
                                ? '1.5px solid #ffd56b'
                                : '1px solid rgba(15, 48, 38, 0.55)',
                              boxShadow: isRem
                                ? '0 0 8px rgba(178, 43, 34, 0.55)'
                                : '0 1px 3px rgba(0,0,0,0.28)',
                            }}
                          />
                        );
                      })}
                  </div>

                  {/* Remainder label underneath when revealed */}
                  {showRevealed && (
                    <div
                      className="tm-badge tm-badge-cinnabar"
                      style={{ marginTop: 4, fontSize: '0.72rem' }}
                    >
                      นับได้ {beadTotal} เม็ด · เหลือ<strong>เศษ {remCount}</strong> ({remCount % 2 === 1 ? 'คี่' : 'คู่'})
                    </div>
                  )}

                  {/* Ceramic Bowl Cover */}
                  <div
                    className={`tm-fantan-bowl ${showRevealed ? 'is-lifted' : ''} ${
                      bowlShaking && !reducedMotion
                        ? 'anim-bowl-shake'
                        : showRevealed && !reducedMotion
                          ? 'anim-bowl-lift'
                          : ''
                    }`}
                    style={{
                      position: 'absolute',
                      top: showRevealed ? 8 : 46,
                      left: '50%',
                      transformOrigin: 'top center',
                      transform: showRevealed
                        ? 'translateX(-50%) scale(0.52)'
                        : 'translateX(-50%) scale(1)',
                      width: 156,
                      height: 86,
                      borderRadius: '82px 82px 18px 18px',
                      background:
                        'radial-gradient(circle at 34% 26%, #f8f2e4 0%, #cfc4ae 48%, #7d6d55 100%)',
                      border: '2.5px solid #3c2f22',
                      boxShadow: showRevealed
                        ? '0 8px 14px rgba(0,0,0,0.18)'
                        : '0 12px 24px rgba(24, 16, 10, 0.42), inset 0 -8px 14px rgba(56, 42, 26, 0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: reducedMotion
                        ? 'none'
                        : 'top 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        width: 42,
                        height: 12,
                        borderRadius: '8px 8px 2px 2px',
                        background: '#4a3b2c',
                        position: 'absolute',
                        top: -8,
                        border: '1.5px solid #2b2118',
                      }}
                    />
                    <span
                      style={{
                        color: '#2d3f5a',
                        fontSize: '0.95rem',
                        fontWeight: 800,
                        textShadow: '0 1px 0 rgba(255,255,255,0.6)',
                      }}
                    >
                      ถ้วยหยก
                    </span>
                    <span style={{ fontSize: '0.64rem', color: '#463729', fontWeight: 700 }}>
                      {bowlShaking ? 'กำลังเขี่ยเม็ดหยก...' : showRevealed ? 'เปิดถ้วยแล้ว' : 'ครอบเม็ดหยกอยู่'}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.5 }}>
                  {session.feedbackText}
                </div>
              </div>

              <QiCheatControls
                active={session.qiCheatActive}
                suspicion={session.playerSuspicion}
                usedCount={session.qiCheatUsedCount}
                martial={gameState.stats.martial}
                qiRealm={gameState.jianghu.qiRealm}
                caughtCheating={session.caughtCheating}
                fendedOffThugs={session.fendedOffThugs}
                arrestedBySoldiers={session.arrestedBySoldiers}
                finished={session.finished}
                reducedMotion={reducedMotion}
                onToggle={() => {
                  playSound('qi_cheat');
                  onUpdateSession(toggleFanTanQiCheat(session));
                }}
                hintText="แผ่ปราณสัมผัสจำนวนเม็ดหยกใต้ถ้วยกระเบื้อง"
              />

              {!session.finished ? (
                <>
                  <div className="tm-option-pills">
                    {FANTAN_BET_OPTIONS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`tm-pill-btn ${session.selectedBet === b.id ? 'active' : ''}`}
                        onClick={() => onUpdateSession(setFanTanBet(session, b.id))}
                      >
                        {b.label} ({b.desc})
                      </button>
                    ))}
                  </div>

                  <div className="tm-row tm-wrap" style={{ gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      style={{ flex: 1 }}
                      disabled={bowlShaking}
                      onClick={handlePlayFanTan}
                    >
                      <Sparkles size={16} />
                      <span>{session.qiCheatActive ? 'เปิดถ้วย (แผ่ปราณโกง!)' : 'เปิดถ้วยทายเม็ด'}</span>
                    </button>

                    {session.roundsPlayed >= 1 && (
                      <button
                        type="button"
                        className="tm-btn"
                        onClick={() => onUpdateSession(cashOutFanTanSession(session))}
                      >
                        <span>เก็บเงินลุกจากโต๊ะ</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className={`tm-btn ${session.arrestedBySoldiers ? 'tm-btn-danger' : 'tm-btn-primary'} tm-btn-block`}
                  onClick={() => onCompleteSession(session)}
                >
                  <span>
                    {session.arrestedBySoldiers
                      ? 'ยอมให้ทหารหลวงคุมตัวเข้าคุกหลวง'
                      : 'สรุปยอดออกจากโรงบ่อน'}
                  </span>
                </button>
              )}

              {session.log.length > 0 && (
                <div className="tm-card" style={{ maxHeight: 96, overflowY: 'auto', padding: '0.45rem 0.65rem' }}>
                  {session.log.slice(-3).map((line, i) => (
                    <div key={i} className="tm-muted" style={{ fontSize: '0.75rem', padding: '0.12rem 0' }}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 3C. PAI GOW (ไพ่แต้มจีนโบราณ) ==================== */}
        {session.kind === 'paigow' && (() => {
          const revealed = session.playerTiles !== null && session.dealerTiles !== null && !tilesFlipping;
          const pPair = session.playerTiles ? session.playerTiles[0] === session.playerTiles[1] : false;
          const dPair = session.dealerTiles ? session.dealerTiles[0] === session.dealerTiles[1] : false;
          const outcomeLabel =
            session.lastOutcome === 'win'
              ? 'ชนะ!'
              : session.lastOutcome === 'lose'
                ? 'แพ้'
                : session.lastOutcome === 'push'
                  ? 'เสมอ'
                  : 'รอเปิดไพ่';
          return (
            <div className="tm-stack" style={{ gap: '0.68rem' }}>
              <div className="tm-card" style={{ background: 'var(--bg-surface-muted)', textAlign: 'center' }}>
                <div className="tm-row-between" style={{ marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span className="tm-badge tm-badge-gold">
                    เดิมพันตาละ {formatCurrency(session.betAmount, { compact: true })}
                  </span>
                  <span
                    className={`tm-badge ${session.netProfit >= 0 ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}
                  >
                    สุทธิ {formatCurrency(session.netProfit, { compact: true, signed: true })}
                  </span>
                </div>

                {/* Bone / Jade 2-Tile Domino Reveal Board */}
                <div
                  className="tm-paigow-board"
                  style={{
                    padding: '0.68rem 0.42rem',
                    margin: '0.25rem 0 0.5rem',
                    borderRadius: 14,
                    background:
                      'linear-gradient(180deg, rgba(40, 107, 87, 0.1) 0%, rgba(74, 53, 34, 0.16) 100%)',
                    border: session.qiCheatActive
                      ? '2px solid var(--accent-jade)'
                      : '1.5px solid var(--border-gold)',
                  }}
                >
                  {/* Player Hand */}
                  <div className="tm-paigow-side">
                    <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.7rem' }}>
                      ไพ่ของเจ้า
                    </span>
                    <div className="tm-paigow-hand">
                      <DominoTile
                        top={session.playerTiles?.[0]}
                        bottom={session.playerTiles?.[0]}
                        revealed={revealed}
                        isPairHighlight={revealed && pPair}
                        animClass={tilesFlipping && !reducedMotion ? 'anim-tile-flip' : ''}
                      />
                      <DominoTile
                        top={session.playerTiles?.[1]}
                        bottom={session.playerTiles?.[1]}
                        revealed={revealed}
                        isPairHighlight={revealed && pPair}
                        animClass={tilesFlipping && !reducedMotion ? 'anim-tile-flip' : ''}
                      />
                    </div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: pPair ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                      {revealed
                        ? pPair
                          ? `คู่ ${session.playerTiles![0]}! (ชนะไพ่เดี่ยว)`
                          : `${session.playerScore} แต้ม (${session.playerTiles![0]}+${session.playerTiles![1]} mod 10)`
                        : '—'}
                    </div>
                  </div>

                  {/* Center VS / Result */}
                  <div className="tm-paigow-vs">
                    <span
                      style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent-cinnabar)' }}
                    >
                      VS
                    </span>
                    {revealed && (
                      <span
                        className={`tm-badge ${
                          session.lastOutcome === 'win'
                            ? 'tm-badge-jade'
                            : session.lastOutcome === 'lose'
                              ? 'tm-badge-cinnabar'
                              : 'tm-badge-gold'
                        }`}
                        style={{ fontSize: '0.72rem' }}
                      >
                        {outcomeLabel}
                      </span>
                    )}
                  </div>

                  {/* Dealer Hand */}
                  <div className="tm-paigow-side">
                    <span className="tm-badge tm-badge-cinnabar" style={{ fontSize: '0.7rem' }}>
                      ไพ่เจ้ามือ
                    </span>
                    <div className="tm-paigow-hand">
                      <DominoTile
                        top={session.dealerTiles?.[0]}
                        bottom={session.dealerTiles?.[0]}
                        revealed={revealed}
                        isDealer
                        isPairHighlight={revealed && dPair}
                        animClass={tilesFlipping && !reducedMotion ? 'anim-tile-flip' : ''}
                      />
                      <DominoTile
                        top={session.dealerTiles?.[1]}
                        bottom={session.dealerTiles?.[1]}
                        revealed={revealed}
                        isDealer
                        isPairHighlight={revealed && dPair}
                        animClass={tilesFlipping && !reducedMotion ? 'anim-tile-flip' : ''}
                      />
                    </div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: dPair ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                      {revealed
                        ? dPair
                          ? `คู่ ${session.dealerTiles![0]}!`
                          : `${session.dealerScore} แต้ม (${session.dealerTiles![0]}+${session.dealerTiles![1]} mod 10)`
                        : '—'}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.5 }}>
                  {session.feedbackText}
                </div>
              </div>

              <QiCheatControls
                active={session.qiCheatActive}
                suspicion={session.playerSuspicion}
                usedCount={session.qiCheatUsedCount}
                martial={gameState.stats.martial}
                qiRealm={gameState.jianghu.qiRealm}
                caughtCheating={session.caughtCheating}
                fendedOffThugs={session.fendedOffThugs}
                arrestedBySoldiers={session.arrestedBySoldiers}
                finished={session.finished}
                reducedMotion={reducedMotion}
                onToggle={() => {
                  playSound('qi_cheat');
                  onUpdateSession(togglePaiGowQiCheat(session));
                }}
                hintText="แผ่ปราณสลับไพ่ในแขนเสื้อให้ได้แต้มสูง (9 แต้ม)"
              />

              {!session.finished ? (
                <>
                  <div className="tm-option-pills">
                    {BET_PRESETS.filter((amt) => amt <= Math.max(500, gameState.silver)).map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        className={`tm-pill-btn ${session.betAmount === amt ? 'active' : ''}`}
                        onClick={() => onUpdateSession(setPaiGowBet(session, amt))}
                      >
                        {formatCurrency(amt, { compact: true })}
                      </button>
                    ))}
                  </div>

                  <div className="tm-row tm-wrap" style={{ gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-primary"
                      style={{ flex: 1 }}
                      disabled={tilesFlipping}
                      onClick={handlePlayPaiGow}
                    >
                      <Coins size={16} />
                      <span>{session.qiCheatActive ? 'เปิดไพ่ (แผ่ปราณโกง!)' : 'เปิดไพ่เทียบแต้ม'}</span>
                    </button>

                    {session.roundsPlayed >= 1 && (
                      <button
                        type="button"
                        className="tm-btn"
                        onClick={() => onUpdateSession(cashOutPaiGowSession(session))}
                      >
                        <span>เก็บเงินลุกจากโต๊ะ</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className={`tm-btn ${session.arrestedBySoldiers ? 'tm-btn-danger' : 'tm-btn-primary'} tm-btn-block`}
                  onClick={() => onCompleteSession(session)}
                >
                  <span>
                    {session.arrestedBySoldiers
                      ? 'ยอมให้ทหารหลวงคุมตัวเข้าคุกหลวง'
                      : 'สรุปยอดออกจากโรงบ่อน'}
                  </span>
                </button>
              )}

              {session.log.length > 0 && (
                <div className="tm-card" style={{ maxHeight: 96, overflowY: 'auto', padding: '0.45rem 0.65rem' }}>
                  {session.log.slice(-3).map((line, i) => (
                    <div key={i} className="tm-muted" style={{ fontSize: '0.75rem', padding: '0.12rem 0' }}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* ==================== 4. MERCHANT HAGGLING ==================== */}
        {session.kind === 'haggle' && (() => {
          const isBuy = session.mode === 'buy';
          const fairBuy = Math.round(session.marketPrice * 0.98);
          const fairSell = Math.round(session.marketPrice * 1.02);
          const offerHint = isBuy
            ? offerPrice >= session.merchantPrice
              ? 'เท่าหรือสูงกว่าราคาที่พ่อค้าเปิด — ตกลงขายให้ทันที!'
              : offerPrice >= fairBuy
                ? 'ใกล้เคียงหรือสูงกว่าราคากลาง — มีโอกาสสูงมากที่พ่อค้าจะยอมรับ'
                : offerPrice >= Math.round(session.marketPrice * 0.85)
                  ? 'ต่ำกว่าราคากลางเล็กน้อย — พ่อค้าอาจขยับราคาลงมาให้'
                  : 'กดราคาต่ำมาก — เสี่ยงทำให้พ่อค้าหมดความอดทน'
            : offerPrice <= session.merchantPrice
              ? 'เท่าหรือต่ำกว่าราคาที่พ่อค้าเสนอ — ตกลงซื้อทันที!'
              : offerPrice <= fairSell
                ? 'ใกล้เคียงหรือต่ำกว่าราคากลาง — มีโอกาสสูงมากที่พ่อค้าจะยอมรับ'
                : offerPrice <= Math.round(session.marketPrice * 1.15)
                  ? 'สูงกว่าราคากลางเล็กน้อย — พ่อค้าอาจยอมเพิ่มราคาให้'
                  : 'ตั้งราคาสูงมาก — เสี่ยงทำให้พ่อค้าหมดความอดทน';
          const offerHintTone = isBuy
            ? offerPrice >= fairBuy
              ? 'var(--accent-jade)'
              : offerPrice < Math.round(session.marketPrice * 0.85)
                ? 'var(--danger-text)'
                : 'var(--text-secondary)'
            : offerPrice <= fairSell
              ? 'var(--accent-jade)'
              : offerPrice > Math.round(session.marketPrice * 1.15)
                ? 'var(--danger-text)'
                : 'var(--text-secondary)';

          return (
            <div className="tm-stack" style={{ gap: '0.7rem' }}>
              <div className="tm-card" style={{ background: 'var(--bg-surface-muted)' }}>
                <div className="tm-row-between" style={{ marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                  <strong>
                    {isBuy ? 'ซื้อ' : 'ขาย'} {session.goodsName} × {session.quantity} หน่วย
                  </strong>
                  <span className="tm-badge tm-badge-indigo">{session.regionName}</span>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.55rem' }}>
                  ข่าวลือตลาด: {session.rumorHint}
                </div>

                <div className="tm-haggle-stat-grid">
                  <div className="tm-haggle-stat-pill">
                    <span className="tm-muted" style={{ fontSize: '0.72rem' }}>ราคากลาง / หน่วย</span>
                    <strong>{formatCurrency(session.marketPrice)}</strong>
                  </div>
                  <div className="tm-haggle-stat-pill is-merchant">
                    <span className="tm-muted" style={{ fontSize: '0.72rem' }}>พ่อค้าเสนอ / หน่วย</span>
                    <strong style={{ color: 'var(--accent-cinnabar)' }}>
                      {formatCurrency(session.merchantPrice)}
                    </strong>
                  </div>
                </div>

                <div className="tm-stat-row" style={{ marginTop: '0.55rem' }}>
                  <div className="tm-stat-label-line">
                    <span>ความอดทนของพ่อค้า</span>
                    <span className="tm-stat-value">{session.merchantPatience}%</span>
                  </div>
                  <div className="tm-stat-track">
                    <div
                      className="tm-stat-fill"
                      style={{
                        width: `${session.merchantPatience}%`,
                        background:
                          session.merchantPatience < 35
                            ? 'var(--accent-cinnabar)'
                            : 'var(--accent-gold-bright)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="tm-muted" style={{ fontSize: '0.84rem', textAlign: 'center' }}>
                {session.feedbackText}
              </div>

              {session.banditEvent && (
                <div
                  className="tm-prison-warn-box"
                  style={{ fontSize: '0.8rem', lineHeight: 1.48 }}
                >
                  <strong>เหตุการณ์ระหว่างทางคาราวาน:</strong> {session.banditEvent}
                </div>
              )}

              {!session.finished ? (
                <>
                  <div className="tm-card">
                    <div className="tm-row-between" style={{ marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                      <span>ราคาที่เจ้าเสนอ (ต่อหน่วย)</span>
                      <strong>{formatCurrency(offerPrice)}</strong>
                    </div>
                    <input
                      type="range"
                      className="tm-range"
                      min={Math.max(100, Math.round(session.marketPrice * 0.55))}
                      max={Math.round(session.marketPrice * 1.6)}
                      step={50}
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(Number(e.target.value))}
                    />
                    <div style={{ fontSize: '0.76rem', color: offerHintTone, marginTop: '0.28rem', fontWeight: 600 }}>
                      {offerHint}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.76rem', marginTop: '0.2rem' }}>
                      มูลค่ารวม ({session.quantity} หน่วย): {formatCurrency(offerPrice * session.quantity)}
                    </div>
                  </div>

                  <div className="tm-action-grid">
                    {HAGGLE_TACTICS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="tm-action-card"
                        onClick={() => {
                          playSound('coin');
                          onUpdateSession(
                            submitHaggleOffer(
                              session,
                              offerPrice,
                              gameState.stats.charisma,
                              gameState.stats.intellect,
                              t.id,
                            ),
                          );
                        }}
                      >
                        <span className="tm-action-card-title">
                          <Handshake size={14} />
                          {t.label}
                        </span>
                        <span className="tm-action-card-meta">{t.desc}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="tm-btn tm-btn-gold tm-btn-block"
                    onClick={() => {
                      playSound('coin');
                      onUpdateSession(acceptMerchantPrice(session));
                    }}
                  >
                    <Coins size={16} />
                    <span>
                      ตกลงตามราคาพ่อค้า ({formatCurrency(session.merchantPrice * session.quantity)})
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => onCompleteSession(session)}
                >
                  <span>{session.dealClosed ? 'ลงบัญชีปิดการค้า' : 'เก็บสินค้ากลับเกวียน'}</span>
                </button>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

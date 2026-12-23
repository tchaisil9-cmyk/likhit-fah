import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Coins,
  Dice5,
  Eye,
  Handshake,
  Shield,
  Sparkles,
  Swords,
  Wind,
} from 'lucide-react';
import { ChinesePortrait, SealBadge } from '../common';
import {
  acceptMerchantPrice,
  accuseDiceDealer,
  cashOutDiceSession,
  resolveDuelTurn,
  rollDiceRound,
  setDiceBet,
  submitExamAnswer,
  submitHaggleOffer,
  useExamHint,
  type HaggleTactic,
} from '../../engine';
import type {
  DiceBetType,
  DuelMove,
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

const BET_OPTIONS: { id: DiceBetType; label: string; desc: string }[] = [
  { id: 'big', label: 'สูง (11–17)', desc: 'จ่าย 1 เท่า' },
  { id: 'small', label: 'ต่ำ (4–10)', desc: 'จ่าย 1 เท่า' },
  { id: 'odd', label: 'คี่', desc: 'จ่าย 1 เท่า' },
  { id: 'even', label: 'คู่', desc: 'จ่าย 1 เท่า' },
  { id: 'triple', label: 'ตอง', desc: 'จ่าย 8 เท่า' },
];

const HAGGLE_TACTICS: { id: HaggleTactic; label: string; desc: string }[] = [
  { id: 'firm', label: 'ยืนกรานหนักแน่น', desc: 'สมดุล' },
  { id: 'flatter', label: 'ชมเชยผูกไมตรี', desc: 'ถนอมความอดทน' },
  { id: 'rumor', label: 'อ้างข่าวลือตลาด', desc: 'ใช้ปัญญา' },
  { id: 'walk_threat', label: 'ขู่เดินหนี', desc: 'ได้ผลแรง แต่เสียความอดทนมาก' },
];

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
  const [offerPrice, setOfferPrice] = useState<number>(
    session.kind === 'haggle' ? session.currentOffer : 1000,
  );

  useEffect(() => {
    if (session.kind === 'haggle') {
      setOfferPrice(session.currentOffer);
    }
  }, [session.kind, session.kind === 'haggle' ? session.currentOffer : 0]);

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
    if (session.kind !== 'dice' || session.finished) return;
    playSound('dice');
    setDiceRolling(true);
    const next = rollDiceRound(session);
    onUpdateSession(next);
    window.setTimeout(() => setDiceRolling(false), 380);
  };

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
              text={
                session.kind === 'exam'
                  ? '科舉'
                  : session.kind === 'duel'
                    ? '比武'
                    : session.kind === 'dice'
                      ? '賭坊'
                      : '商議'
              }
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
          {session.kind === 'dice' && (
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
                      text={session.passed ? '及第' : '落榜'}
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
                  <div className="tm-hanzi" style={{ fontSize: '1.25rem' }}>對決</div>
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

        {/* ==================== 3. SIC BO DICE ==================== */}
        {session.kind === 'dice' && (
          <div className="tm-stack" style={{ gap: '0.7rem' }}>
            <div className="tm-card" style={{ background: 'var(--bg-surface-muted)', textAlign: 'center' }}>
              <div className="tm-row-between" style={{ marginBottom: '0.35rem' }}>
                <span className="tm-badge tm-badge-gold">
                  เดิมพันตาละ {formatCurrency(session.betAmount, { compact: true })}
                </span>
                <span
                  className={`tm-badge ${session.netProfit >= 0 ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}
                >
                  สุทธิ {formatCurrency(session.netProfit, { compact: true, signed: true })}
                </span>
              </div>

              <div className="tm-dice-tray">
                {(session.dice ?? [1, 2, 3]).map((val, idx) => (
                  <div
                    key={idx}
                    className={`tm-die ${val === 1 || val === 4 ? 'red-pip' : ''} ${
                      diceRolling && !reducedMotion ? 'anim-dice-roll' : ''
                    }`}
                  >
                    {session.dice ? val : '?'}
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{session.feedbackText}</div>
              {session.dealerSuspicion >= 35 && !session.finished && (
                <div
                  className="tm-badge tm-badge-cinnabar"
                  style={{ marginTop: '0.45rem' }}
                >
                  <AlertTriangle size={12} />
                  ท่าทีเจ้ามือชวนสงสัย ({session.dealerSuspicion}%)
                </div>
              )}
            </div>

            {!session.finished ? (
              <>
                <div className="tm-option-pills">
                  {BET_OPTIONS.map((b) => (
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

                <div className="tm-row tm-wrap" style={{ gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleRollDice}
                  >
                    <Dice5 size={16} />
                    <span>ทอยเต๋าตาถัดไป</span>
                  </button>

                  {session.dice && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-danger"
                      onClick={() => {
                        playSound('seal');
                        onUpdateSession(accuseDiceDealer(session, gameState.stats.intellect));
                      }}
                    >
                      <Eye size={16} />
                      <span>จับผิดเจ้ามือโกง!</span>
                    </button>
                  )}

                  {session.roundsPlayed >= 1 && (
                    <button
                      type="button"
                      className="tm-btn"
                      onClick={() => onUpdateSession(cashOutDiceSession(session))}
                    >
                      <span>เก็บเงินลุกจากโต๊ะ</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <button
                type="button"
                className="tm-btn tm-btn-primary tm-btn-block"
                onClick={() => {
                  playSound('coin');
                  onCompleteSession(session);
                }}
              >
                <span>สรุปยอดออกจากโรงบ่อน</span>
              </button>
            )}
          </div>
        )}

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
                  onClick={() => {
                    playSound('seal');
                    onCompleteSession(session);
                  }}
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

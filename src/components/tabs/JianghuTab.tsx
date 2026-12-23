import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  Flame,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { StatBar } from '../common';
import {
  DUEL_OPPONENTS,
  MANUAL_MAP,
  MANUALS,
  QI_REALM_MAP,
  SECT_LIST,
  SECTS,
} from '../../data';
import {
  challengeSectRank,
  cultivateQi,
  equipManual,
  getActivityLimit,
  getActivityRemaining,
  getKarmaLabel,
  joinSect,
  learnManual,
  leaveOrBetraySect,
  payGrudge,
  practiceMartial,
  startDuelChallenge,
  type ActionResult,
} from '../../engine';
import type { DuelOpponentTemplate, GameState } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface JianghuTabProps {
  state: GameState;
  reducedMotion: boolean;
  onAction: (result: ActionResult) => void;
}

const ALIGNMENT_LABEL: Record<string, string> = {
  righteous: 'ฝ่ายธรรมะ',
  unorthodox: 'ฝ่ายอธรรม',
  wandering: 'ฝ่ายพเนจร',
};

function formatVendettaThai(key: string): string {
  const cleaned = key.replace(/^vendetta_/, '');
  if (cleaned in SECTS) {
    return SECTS[cleaned as keyof typeof SECTS].name;
  }
  if (key === 'vendetta_inherited') return 'หนี้แค้นสืบทอดจากบรรพชน';
  if (/^[\x00-\x7F]+$/.test(cleaned)) return 'ศัตรูนิรนามในยุทธภพ';
  return cleaned;
}

export const JianghuTab: React.FC<JianghuTabProps> = ({
  state,
  reducedMotion,
  onAction,
}) => {
  const { jianghu, stats } = state;
  const activeSect = jianghu.sectId ? SECTS[jianghu.sectId] : null;
  const qiDef = QI_REALM_MAP[jianghu.qiRealm];
  const equippedManual = jianghu.equippedTechnique ? MANUAL_MAP[jianghu.equippedTechnique] : null;

  const remPractice = getActivityRemaining(state, 'practice_martial');
  const limPractice = getActivityLimit('practice_martial');
  const remQi = getActivityRemaining(state, 'cultivate_qi');
  const limQi = getActivityLimit('cultivate_qi');
  const remSectChallenge = getActivityRemaining(state, 'sect_challenge');
  const remSectJoin = getActivityRemaining(state, 'sect_join');
  const limSectJoin = getActivityLimit('sect_join');
  const remManual = getActivityRemaining(state, 'learn_manual');
  const remDuel = getActivityRemaining(state, 'duel');
  const remGrudge = getActivityRemaining(state, 'pay_grudge');
  const [pendingOpponent, setPendingOpponent] = useState<DuelOpponentTemplate | null>(null);

  useEffect(() => {
    if (!pendingOpponent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingOpponent(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingOpponent]);

  return (
    <div className="tm-stack" style={{ gap: '0.75rem' }}>
      {/* Qi Realm & Karma */}
      <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.55rem' }}>
        <div className="tm-section-header" style={{ marginBottom: 0 }}>
          <h3 className="tm-section-title">
            <Sparkles size={16} />
            <span>ขอบเขตลมปราณและธรรมะ/อธรรม</span>
          </h3>
          <span className="tm-badge tm-badge-jade">
            {qiDef.name} ({qiDef.hanzi})
          </span>
        </div>

        <StatBar
          label="ความคืบหน้าลมปราณ"
          value={jianghu.qiProgress}
          color="var(--accent-jade)"
          reducedMotion={reducedMotion}
          sublabel={qiDef.description}
        />

        <StatBar
          label={`กรรม (${getKarmaLabel(stats.karma)})`}
          value={stats.karma}
          signed
          color="var(--accent-gold-bright)"
          negativeColor="var(--accent-cinnabar)"
          reducedMotion={reducedMotion}
        />

        <div className="tm-action-grid">
          <button
            type="button"
            className="tm-action-card"
            disabled={remPractice <= 0}
            onClick={() => onAction(practiceMartial(state))}
          >
            <span className="tm-action-card-title">
              <Swords size={14} />
              ฝึกเพลงกระบี่และหมัดมวย
            </span>
            <span className="tm-action-card-meta">
              {remPractice > 0 ? `เหลือ ${remPractice}/${limPractice}` : 'ครบปีนี้แล้ว'} · +วรยุทธ์
            </span>
          </button>
          <button
            type="button"
            className="tm-action-card"
            disabled={remQi <= 0 || state.character.age < 8}
            onClick={() => onAction(cultivateQi(state))}
          >
            <span className="tm-action-card-title">
              <Sparkles size={14} />
              เดินลมปราณทะลวงด่าน
            </span>
            <span className="tm-action-card-meta">
              {remQi > 0 ? `เหลือ ${remQi}/${limQi}` : 'ครบปีนี้แล้ว'} · ระวังธาตุไฟเข้าแทรก
            </span>
          </button>
        </div>
      </div>

      {/* Sect Membership */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Shield size={16} />
            <span>สำนักยุทธภพทั้ง 6</span>
          </h3>
          <span className="tm-badge tm-badge-indigo">ชื่อเสียง {jianghu.jianghuFame}</span>
        </div>

        {activeSect ? (
          <div className="tm-stack" style={{ gap: '0.5rem' }}>
            <div className="tm-row-between">
              <div>
                <strong>
                  {activeSect.name}{' '}
                  <span className="tm-hanzi tm-muted">({activeSect.hanzi})</span>
                </strong>
                <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                  ตำแหน่ง: {activeSect.rankTitles[jianghu.sectRank]} · {ALIGNMENT_LABEL[activeSect.alignment]}
                </div>
              </div>
              <span className="tm-badge tm-badge-gold">ขั้น {jianghu.sectRank}/5</span>
            </div>
            <div className="tm-muted" style={{ fontSize: '0.8rem' }}>{activeSect.philosophy}</div>
            <div className="tm-row tm-wrap" style={{ gap: '0.4rem' }}>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-primary"
                disabled={remSectChallenge <= 0 || jianghu.sectRank >= 5}
                onClick={() => onAction(challengeSectRank(state))}
              >
                <Swords size={13} />
                ท้าประลองเลื่อนขั้น
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-sm"
                onClick={() => onAction(leaveOrBetraySect(state, false))}
              >
                อำลาสำนักอย่างสันติ
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-danger"
                onClick={() => onAction(leaveOrBetraySect(state, true))}
              >
                แปรพักตร์ออกจากสำนัก
              </button>
            </div>
          </div>
        ) : (
          <div className="tm-stack" style={{ gap: '0.45rem' }}>
            {SECT_LIST.map((sect) => {
              const betrayed = jianghu.betrayedSects.includes(sect.id);
              return (
                <div
                  key={sect.id}
                  className="tm-card"
                  style={{ padding: '0.58rem 0.7rem', background: 'var(--bg-surface-muted)' }}
                >
                  <div className="tm-row-between">
                    <strong>
                      {sect.name} <span className="tm-hanzi tm-muted">({sect.hanzi})</span>
                    </strong>
                    <span
                      className={`tm-badge ${
                        sect.alignment === 'righteous'
                          ? 'tm-badge-jade'
                          : sect.alignment === 'unorthodox'
                            ? 'tm-badge-cinnabar'
                            : 'tm-badge-gold'
                      }`}
                    >
                      {ALIGNMENT_LABEL[sect.alignment]}
                    </span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.76rem', margin: '0.2rem 0 0.35rem' }}>
                    {sect.philosophy}
                  </div>
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-primary"
                    disabled={betrayed || remSectJoin <= 0}
                    onClick={() => onAction(joinSect(state, sect.id))}
                  >
                    {betrayed
                      ? 'ถูกขึ้นบัญชีศิษย์ทรยศ'
                      : `คำนับฝากตัวเป็นศิษย์ (${remSectJoin > 0 ? `เหลือ ${remSectJoin}/${limSectJoin}` : 'ครบปีนี้แล้ว'})`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manuals Library */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <BookOpen size={16} />
            <span>เคล็ดวิชาและคัมภีร์ ({jianghu.techniques.length}/{MANUALS.length})</span>
          </h3>
          {equippedManual && (
            <span className="tm-badge tm-badge-gold">สวมใส่: {equippedManual.name}</span>
          )}
        </div>
        <div className="tm-stack" style={{ gap: '0.4rem', maxHeight: 300, overflowY: 'auto' }}>
          {MANUALS.map((m) => {
            const learned = jianghu.techniques.includes(m.id);
            const equipped = jianghu.equippedTechnique === m.id;
            return (
              <div
                key={m.id}
                className="tm-row-between"
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: equipped ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
                  gap: '0.5rem',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                    {m.name}{' '}
                    {m.tier === 'forbidden' && (
                      <span className="tm-badge tm-badge-cinnabar" style={{ marginLeft: 4 }}>
                        วิชามาร
                      </span>
                    )}
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.73rem' }}>
                    วรยุทธ์ +{m.martialBonus} · ปราณ +{m.qiGainBonus} · โจมตี +{m.duelAttackBonus}
                  </div>
                </div>
                {learned ? (
                  <button
                    type="button"
                    className={`tm-btn tm-btn-sm ${equipped ? 'tm-btn-gold' : ''}`}
                    disabled={equipped}
                    onClick={() => onAction(equipManual(state, m.id))}
                  >
                    {equipped ? 'ใช้อยู่' : 'สวมใส่'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-primary"
                    disabled={
                      remManual <= 0 ||
                      state.silver < m.price ||
                      jianghu.qiRealm < m.minQiRealm
                    }
                    onClick={() => onAction(learnManual(state, m.id))}
                  >
                    เรียน ({formatCurrency(m.price, { compact: true })})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Duel Arena */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Swords size={16} />
            <span>ลานท้าประลองยุทธ์</span>
          </h3>
          <span className="tm-badge">
            ชนะ {jianghu.duelWins} / แพ้ {jianghu.duelLosses}
          </span>
        </div>
        <div className="tm-action-grid">
          {DUEL_OPPONENTS.slice(0, 6).map((opp) => (
            <button
              key={opp.id}
              type="button"
              className="tm-action-card"
              disabled={remDuel <= 0}
              onClick={() => setPendingOpponent(opp)}
            >
              <span className="tm-action-card-title">{opp.name}</span>
              <span className="tm-action-card-meta">
                {opp.title} · รางวัล {formatCurrency(opp.rewardSilver, { compact: true })}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Vendettas & Grudges */}
      <div className="tm-card" style={jianghu.vendettas.length > 0 ? { borderColor: 'var(--danger-border)' } : undefined}>
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Flame size={16} />
            <span>บัญชีหนี้แค้นยุทธภพ</span>
          </h3>
          <span className="tm-badge tm-badge-cinnabar">
            ชำระแล้ว {jianghu.grudgesPaid}
          </span>
        </div>
        {jianghu.vendettas.length === 0 ? (
          <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
            ยามนี้ยังไม่มีผู้ใดจองเวรข้ามภพกับเจ้า
          </div>
        ) : (
          <div className="tm-stack" style={{ gap: '0.4rem' }}>
            {jianghu.vendettas.map((vKey) => (
              <div key={vKey} className="tm-row-between">
                <strong style={{ color: 'var(--danger-text)', fontSize: '0.86rem' }}>
                  {formatVendettaThai(vKey)}
                </strong>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  disabled={remGrudge <= 0}
                  onClick={() => onAction(payGrudge(state, vKey))}
                >
                  สะสางหนี้แค้น (เงิน/ประลอง)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Duel Dialog (prevent accidental taps!) */}
      {pendingOpponent && createPortal(
        <div
          className="tm-modal-backdrop tm-npc-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="duel-confirm-title"
          onClick={() => setPendingOpponent(null)}
        >
          <div
            className={`tm-npc-sheet-panel ${reducedMotion ? '' : 'anim-sheet-up'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tm-row-between">
              <div className="tm-row" style={{ gap: '0.45rem' }}>
                <span className="tm-oml-icon tone-cinnabar" style={{ width: 38, height: 38 }}>
                  <Swords size={19} />
                </span>
                <div>
                  <h2 id="duel-confirm-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                    ยืนยันท้าประลองยุทธ์?
                  </h2>
                  <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
                    {pendingOpponent.name} · {pendingOpponent.title}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setPendingOpponent(null)}
                aria-label="ปิด"
              >
                <X size={18} />
              </button>
            </div>

            <div className="tm-duel-confirm-stats">
              <div className="tm-duel-confirm-cell">
                <span className="tm-muted">วรยุทธ์คู่ต่อสู้</span>
                <strong>{pendingOpponent.martial} (เจ้า: {stats.martial})</strong>
              </div>
              <div className="tm-duel-confirm-cell">
                <span className="tm-muted">ขอบเขตลมปราณ</span>
                <strong>{QI_REALM_MAP[pendingOpponent.qiRealm]?.name ?? 'สามัญ'}</strong>
              </div>
              <div className="tm-duel-confirm-cell">
                <span className="tm-muted">พลังชีวิต (HP)</span>
                <strong>{pendingOpponent.maxHp}</strong>
              </div>
              <div className="tm-duel-confirm-cell">
                <span className="tm-muted">รางวัลเมื่อชนะ</span>
                <strong style={{ color: 'var(--accent-jade)' }}>
                  {formatCurrency(pendingOpponent.rewardSilver, { compact: true })} · +{pendingOpponent.rewardFame} ชื่อเสียง
                </strong>
              </div>
            </div>

            {pendingOpponent.martial > stats.martial + 12 && (
              <div className="tm-warning-banner">
                <div className="tm-warning-title">
                  <AlertTriangle size={14} />
                  <span>คู่ต่อสู้แข็งแกร่งกว่าเจ้ามาก!</span>
                </div>
                <div className="tm-warning-remedy">
                  ควรฝึกวรยุทธ์หรือทะลวงขั้นปราณเพิ่มก่อน หากพ่ายแพ้อาจบาดเจ็บและเสียโควตาประลองปีนี้
                </div>
              </div>
            )}

            <div className="tm-row" style={{ gap: '0.5rem' }}>
              <button
                type="button"
                className="tm-btn"
                style={{ flex: 1 }}
                onClick={() => setPendingOpponent(null)}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-danger"
                style={{ flex: 1.4 }}
                onClick={() => {
                  const oppId = pendingOpponent.id;
                  setPendingOpponent(null);
                  onAction(startDuelChallenge(state, oppId));
                }}
              >
                <Swords size={15} />
                <span>ยืนยันท้าประลอง</span>
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

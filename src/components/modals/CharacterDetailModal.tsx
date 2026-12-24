import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Coins,
  Crown,
  HeartPulse,
  MapPin,
  Palette,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ChinesePortrait, SealBadge, StatBar } from '../common';
import {
  EXAM_RANK_LABELS,
  ORIGIN_MAP,
  QI_REALM_MAP,
  REGIONS,
  SECTS,
  TRAIT_MAP,
} from '../../data';
import {
  getKarmaLabel,
  getLifeStageThaiLabel,
  getTotalNetWorth,
  resolveExpression,
  resolveWardrobe,
} from '../../engine';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface CharacterDetailModalProps {
  open: boolean;
  state: GameState;
  theme: ThemeMode;
  reducedMotion: boolean;
  onClose: () => void;
  onOpenAppearance: () => void;
}

export const CharacterDetailModal: React.FC<CharacterDetailModalProps> = ({
  open,
  state,
  theme,
  reducedMotion,
  onClose,
  onOpenAppearance,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const { character, stats, court, jianghu } = state;
  const origin = ORIGIN_MAP[character.originId];
  const region = REGIONS[character.regionId];
  const examMeta = EXAM_RANK_LABELS[court.examRank];
  const qiDef = QI_REALM_MAP[jianghu.qiRealm];
  const sect = jianghu.sectId ? SECTS[jianghu.sectId] : null;
  const wardrobe = resolveWardrobe(state);
  const hasSevereCondition = character.conditions.some((c) => c.severity >= 2);
  const expression = resolveExpression(stats, hasSevereCondition);
  const netWorth = getTotalNetWorth(state);
  const stageLabel = getLifeStageThaiLabel(character.age);
  const genderLabel = character.gender === 'male' ? 'ชาย' : 'หญิง';

  const currentRole =
    court.officeRank !== 0
      ? court.officeTitle
      : court.innerPalaceRank > 0
        ? court.innerPalaceTitle
        : sect
          ? `${sect.rankTitles[jianghu.sectRank]} · ${sect.name}`
          : 'ราษฎรสามัญ';

  return createPortal(
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="char-detail-title"
      onClick={onClose}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-row-between" style={{ marginBottom: '0.65rem' }}>
          <div className="tm-row">
            <SealBadge text="ตน" size={32} tone="cinnabar" reducedMotion={reducedMotion} />
            <div>
              <h2 id="char-detail-title" style={{ margin: 0, fontSize: '1.08rem' }}>
                ข้อมูลตัวละคร
              </h2>
              <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                รุ่นที่ {state.generation} · ตระกูล{state.familyName}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="tm-icon-btn"
            onClick={onClose}
            aria-label="ปิดหน้าต่างข้อมูลตัวละคร"
          >
            <X size={18} />
          </button>
        </div>

        {/* Hero Identity Card */}
        <div
          className="tm-card tm-card-gold"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem',
            flexWrap: 'wrap',
            marginBottom: '0.7rem',
          }}
        >
          <ChinesePortrait
            dna={state.appearance}
            age={character.age}
            gender={character.gender}
            expression={expression}
            wardrobe={wardrobe.preset}
            qiRealm={jianghu.qiRealm}
            disguisedAsMale={court.disguisedAsMale}
            size={112}
            theme={theme}
            showFrame
            showQiAura={jianghu.qiRealm >= 1}
            reducedMotion={reducedMotion}
          />
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontWeight: 800, fontSize: '1.22rem' }}>{character.fullName}</div>
            <div className="tm-muted" style={{ fontSize: '0.82rem', marginTop: '0.15rem' }}>
              <User size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              {genderLabel} · อายุ {character.age} ปี ({stageLabel})
            </div>
            <div className="tm-muted" style={{ fontSize: '0.8rem', marginTop: '0.15rem' }}>
              <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              ถิ่นฐาน: {region.name} · ชาติกำเนิด: {origin?.name ?? 'สามัญชน'}
            </div>
            <div className="tm-row tm-wrap" style={{ gap: '0.32rem', marginTop: '0.45rem' }}>
              <span className="tm-badge tm-badge-indigo">
                <Crown size={11} />
                {currentRole}
              </span>
              <span className="tm-badge tm-badge-gold">{examMeta.title}</span>
              <span className="tm-badge tm-badge-jade">
                <Sparkles size={11} />
                {qiDef.name}
              </span>
              {court.disguisedAsMale && (
                <span className="tm-badge tm-badge-cinnabar">ปลอมตัวเป็นชาย</span>
              )}
            </div>
          </div>
        </div>

        {/* Cash vs Total Net Worth */}
        <div
          className="tm-action-grid"
          style={{ marginBottom: '0.7rem' }}
        >
          <div className="tm-card" style={{ padding: '0.6rem 0.75rem', borderColor: 'var(--border-gold)' }}>
            <div className="tm-muted" style={{ fontSize: '0.74rem', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Wallet size={13} />
              เงินสดติดตัว
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--accent-gold)', marginTop: 2 }}>
              {formatCurrency(state.silver)}
            </div>
          </div>
          <div className="tm-card" style={{ padding: '0.6rem 0.75rem' }}>
            <div className="tm-muted" style={{ fontSize: '0.74rem', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Coins size={13} />
              มูลค่าทรัพย์สินรวม
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.96rem', marginTop: 2 }}>
              {formatCurrency(netWorth)}
            </div>
          </div>
        </div>

        {/* All 8 Core Stats */}
        <div className="tm-card tm-stack" style={{ gap: '0.48rem', marginBottom: '0.7rem' }}>
          <div className="tm-section-header" style={{ marginBottom: 0 }}>
            <h3 className="tm-section-title">ค่าสถานะทั้ง 8 ประการ</h3>
          </div>
          <div className="tm-stat-grid">
            <StatBar label="พลานามัย" value={stats.health} color="var(--stat-health)" dangerBelow={30} reducedMotion={reducedMotion} />
            <StatBar label="ขวัญกำลังใจ" value={stats.mind} color="var(--stat-mind)" dangerBelow={20} reducedMotion={reducedMotion} />
            <StatBar label="ปัญญา" value={stats.intellect} color="var(--stat-intellect)" reducedMotion={reducedMotion} />
            <StatBar label="รูปโฉม/บารมี" value={stats.charisma} color="var(--stat-charisma)" reducedMotion={reducedMotion} />
            <StatBar label="วรยุทธ์" value={stats.martial} color="var(--stat-martial)" reducedMotion={reducedMotion} />
            <StatBar label="ความกตัญญู" value={stats.filial} color="var(--stat-filial)" reducedMotion={reducedMotion} />
          </div>
          <StatBar label="เกียรติยศ" value={stats.reputation} signed color="var(--stat-reputation)" reducedMotion={reducedMotion} />
          <StatBar
            label={`ธรรมะ/อธรรม (${getKarmaLabel(stats.karma)})`}
            value={stats.karma}
            signed
            color="var(--accent-gold-bright)"
            negativeColor="var(--accent-cinnabar)"
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Traits */}
        {character.traits.length > 0 && (
          <div className="tm-card tm-stack" style={{ gap: '0.35rem', marginBottom: '0.7rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>พรสวรรค์ประจำกาย</div>
            {character.traits.map((tid) => {
              const trait = TRAIT_MAP[tid];
              if (!trait) return null;
              return (
                <div key={tid} className="tm-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <span
                    className={`tm-badge ${
                      trait.polarity === 'positive'
                        ? 'tm-badge-jade'
                        : trait.polarity === 'negative'
                          ? 'tm-badge-cinnabar'
                          : 'tm-badge-gold'
                    }`}
                  >
                    {trait.name}
                  </span>
                  <span className="tm-muted" style={{ fontSize: '0.78rem' }}>
                    {trait.description}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Active Conditions / Illnesses */}
        {character.conditions.length > 0 && (
          <div
            className="tm-card tm-stack"
            style={{
              gap: '0.35rem',
              marginBottom: '0.7rem',
              borderColor: 'var(--danger-border)',
              background: 'var(--danger-bg)',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--danger-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <HeartPulse size={15} />
              อาการป่วยและพิษร้าย ({character.conditions.length})
            </div>
            {character.conditions.map((c) => (
              <div key={c.id} className="tm-row-between" style={{ flexWrap: 'wrap', fontSize: '0.82rem' }}>
                <strong>{c.name}</strong>
                <span className="tm-badge tm-badge-cinnabar">-{c.yearlyHealthLoss} พลานามัย/ปี</span>
              </div>
            ))}
          </div>
        )}

        <div className="tm-row" style={{ gap: '0.5rem' }}>
          <button
            type="button"
            className="tm-btn tm-btn-gold"
            style={{ flex: 1 }}
            onClick={() => {
              onClose();
              onOpenAppearance();
            }}
          >
            <Palette size={16} />
            <span>แต่งโฉมตัวละคร</span>
          </button>
          <button
            type="button"
            className="tm-btn"
            onClick={onClose}
          >
            ปิด
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

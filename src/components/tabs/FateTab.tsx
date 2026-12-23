import React from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  HeartPulse,
  MapPin,
  Sparkles,
  Swords,
} from 'lucide-react';
import { WarningBanner } from '../common';
import {
  ILLNESSES,
  REGION_LIST,
  REGIONS,
  TRAIT_MAP,
} from '../../data';
import {
  cultivateQi,
  getActivityLimit,
  getActivityRemaining,
  getTravelCost,
  giveCharity,
  practiceMartial,
  studyBooks,
  travelRegion,
  treatCondition,
  type ActionResult,
} from '../../engine';
import type { GameState, LogEntry, WarningItem } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface FateTabProps {
  state: GameState;
  warnings: WarningItem[];
  reducedMotion: boolean;
  hideJournal?: boolean;
  onAction: (result: ActionResult) => void;
  onOpenTab?: (tab: 'fate' | 'court' | 'jianghu' | 'clan' | 'wealth') => void;
}

const LOG_KIND_META: Record<
  LogEntry['kind'],
  { emoji: string; label: string; color: string; bg: string }
> = {
  life: { emoji: '🌱', label: 'ชีวิต', color: '#2b7a5e', bg: 'rgba(43, 122, 94, 0.12)' },
  event: { emoji: '📜', label: 'เหตุการณ์', color: '#9a6e1d', bg: 'rgba(181, 134, 42, 0.14)' },
  court: { emoji: '👑', label: 'ราชสำนัก', color: '#8f2521', bg: 'rgba(143, 37, 33, 0.12)' },
  jianghu: { emoji: '⚔️', label: 'ยุทธภพ', color: '#245d5e', bg: 'rgba(36, 93, 94, 0.13)' },
  commerce: { emoji: '💰', label: 'การค้า', color: '#a87418', bg: 'rgba(199, 154, 56, 0.16)' },
  clan: { emoji: '👨‍👩‍👧', label: 'ครอบครัว', color: '#b84f5c', bg: 'rgba(184, 79, 92, 0.13)' },
  underworld: { emoji: '🗡️', label: 'สายมืด', color: '#524066', bg: 'rgba(82, 64, 102, 0.14)' },
  health: { emoji: '🩺', label: 'สุขภาพ', color: '#b83227', bg: 'rgba(184, 50, 39, 0.13)' },
  warning: { emoji: '⚠️', label: 'คำเตือน', color: '#b83227', bg: 'rgba(184, 50, 39, 0.14)' },
  milestone: { emoji: '🎉', label: 'หมุดหมาย', color: '#9a6e1d', bg: 'rgba(229, 184, 66, 0.2)' },
  travel: { emoji: '🗺️', label: 'เดินทาง', color: '#2e5c8a', bg: 'rgba(46, 92, 138, 0.13)' },
};

function renderRichLogText(text: string): React.ReactNode {
  const tokens = text.split(/([+-]\d+%?)/g);
  return tokens.map((tok, idx) => {
    if (/^\+\d+%?$/.test(tok)) {
      return (
        <span key={idx} className="tm-log-delta-pos">
          {tok}
        </span>
      );
    }
    if (/^-\d+%?$/.test(tok)) {
      return (
        <span key={idx} className="tm-log-delta-neg">
          {tok}
        </span>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

export const JournalTimeline: React.FC<{ logs: LogEntry[] }> = ({ logs }) => {
  const grouped = React.useMemo(() => {
    const map = new Map<number, { year: number; age: number; entries: LogEntry[] }>();
    for (let i = logs.length - 1; i >= 0; i -= 1) {
      const entry = logs[i];
      const existing = map.get(entry.year);
      if (existing) {
        existing.entries.unshift(entry);
      } else {
        map.set(entry.year, { year: entry.year, age: entry.age, entries: [entry] });
      }
    }
    return Array.from(map.values()).slice(0, 24);
  }, [logs]);

  if (grouped.length === 0) {
    return (
      <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
        หน้าแรกของม้วนคัมภีร์ยังว่างเปล่า จงกด “โตขึ้นอีกปี” เพื่อเริ่มบันทึกชะตาชีวิต
      </div>
    );
  }

  return (
    <div className="tm-journal-list">
      {grouped.map((group) => (
        <div key={group.year} className="tm-journal-year-group">
          <div className="tm-journal-year-head">
            <span>📖 ปีที่ {group.year} · อายุ {group.age} ปี</span>
            <span className="tm-badge" style={{ fontSize: '0.68rem' }}>
              {group.entries.length} เหตุการณ์
            </span>
          </div>
          <div className="tm-journal-items">
            {group.entries.map((entry) => {
              const meta = LOG_KIND_META[entry.kind] ?? LOG_KIND_META.life;
              const isDanger = entry.tone === 'danger' || entry.tone === 'bad';
              const isGold = entry.tone === 'gold';
              const barColor = isDanger ? '#b83227' : isGold ? '#b58420' : meta.color;
              const displayEmoji =
                entry.age <= 3 && entry.kind === 'life' ? '👶' : meta.emoji;
              return (
                <div
                  key={entry.id}
                  className={`tm-log-card ${entry.tone ? `tone-${entry.tone}` : ''}`}
                  style={{ borderLeftColor: barColor }}
                >
                  <div className="tm-log-card-head">
                    <span
                      className="tm-log-pill"
                      style={{ color: barColor, background: meta.bg }}
                    >
                      <span>{displayEmoji}</span>
                      <span>{entry.title || meta.label}</span>
                    </span>
                  </div>
                  <div className="tm-log-card-text">{renderRichLogText(entry.text)}</div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export const FateTab: React.FC<FateTabProps> = ({
  state,
  warnings,
  reducedMotion,
  hideJournal = false,
  onAction,
  onOpenTab,
}) => {
  const currentRegion = REGIONS[state.character.regionId];
  const conditions = state.character.conditions;

  return (
    <div className="tm-stack" style={{ gap: '0.75rem' }}>
      {warnings.length > 0 && (
        <WarningBanner
          warnings={warnings}
          reducedMotion={reducedMotion}
          remedyButtonLabel="ดูทางแก้ไข"
          onRemedy={(w) => {
            if (!onOpenTab) return;
            if (w.id.includes('disguise') || w.id.includes('investigation') || w.id.includes('execution')) {
              onOpenTab('court');
            } else if (w.id.includes('vendetta')) {
              onOpenTab('jianghu');
            } else if (w.id.includes('jealousy') || w.id.includes('heir')) {
              onOpenTab('clan');
            }
          }}
        />
      )}

      {/* Active Illnesses & Poisons Treatment Cards */}
      {conditions.length > 0 && (
        <div className="tm-card tm-stack" style={{ borderColor: 'var(--danger-border)' }}>
          <div className="tm-section-header">
            <h3 className="tm-section-title" style={{ color: 'var(--danger-text)' }}>
              <HeartPulse size={16} />
              <span>อาการป่วยและพิษร้ายที่ต้องบำบัด</span>
            </h3>
            <span className="tm-badge tm-badge-cinnabar">{conditions.length} อาการ</span>
          </div>
          {conditions.map((cond) => {
            const def = ILLNESSES[cond.id];
            return (
              <div
                key={cond.id}
                className="tm-card"
                style={{ background: 'var(--danger-bg)', borderColor: 'var(--danger-border)' }}
              >
                <div className="tm-row-between">
                  <strong>
                    {cond.name} <span className="tm-hanzi tm-muted">({cond.hanzi})</span>
                  </strong>
                  <span className="tm-badge tm-badge-cinnabar">
                    บั่นทอน -{cond.yearlyHealthLoss}/ปี
                  </span>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.78rem', margin: '0.2rem 0 0.45rem' }}>
                  ที่มา: {cond.source} · {cond.cureHint}
                </div>
                <div className="tm-row tm-wrap" style={{ gap: '0.38rem' }}>
                  {def.cureMethods.includes('physician') && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      disabled={state.silver < def.physicianCost}
                      onClick={() => onAction(treatCondition(state, cond.id, 'physician'))}
                    >
                      เชิญหมอเทวดา ({formatCurrency(def.physicianCost, { compact: true })})
                    </button>
                  )}
                  {def.cureMethods.includes('herbal') && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-jade"
                      disabled={state.silver < def.herbalCost}
                      onClick={() => onAction(treatCondition(state, cond.id, 'herbal'))}
                    >
                      ดื่มยาสมุนไพร ({formatCurrency(def.herbalCost, { compact: true })})
                    </button>
                  )}
                  {def.cureMethods.includes('qi_detox') && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-gold"
                      disabled={state.jianghu.qiRealm < def.qiMinRealm}
                      onClick={() => onAction(treatCondition(state, cond.id, 'qi_detox'))}
                    >
                      เดินลมปราณขับพิษ (ขั้น {def.qiMinRealm}+)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Age-Appropriate Yearly Actions */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Activity size={16} />
            <span>กิจวัตรประจำปี</span>
          </h3>
          <span className="tm-badge tm-badge-gold">
            จำกัดต่อปี
          </span>
        </div>

        <div className="tm-action-grid">
          {(() => {
            const rem = getActivityRemaining(state, 'study_books');
            const lim = getActivityLimit('study_books');
            return (
              <button
                type="button"
                className="tm-action-card"
                disabled={rem <= 0}
                onClick={() => onAction(studyBooks(state))}
              >
                <span className="tm-action-card-title">
                  <BookOpen size={14} />
                  ร่ำเรียนตำรา
                </span>
                <span className="tm-action-card-meta">
                  {rem > 0 ? `เหลือ ${rem}/${lim}` : 'ครบปีนี้แล้ว'} · เพิ่มปัญญาและจิตใจ
                </span>
              </button>
            );
          })()}

          {(() => {
            const rem = getActivityRemaining(state, 'practice_martial');
            const lim = getActivityLimit('practice_martial');
            return (
              <button
                type="button"
                className="tm-action-card"
                disabled={rem <= 0}
                onClick={() => onAction(practiceMartial(state))}
              >
                <span className="tm-action-card-title">
                  <Swords size={14} />
                  ฝึกหมัดมวยกระบี่
                </span>
                <span className="tm-action-card-meta">
                  {rem > 0 ? `เหลือ ${rem}/${lim}` : 'ครบปีนี้แล้ว'} · เพิ่มวรยุทธ์และปราณ
                </span>
              </button>
            );
          })()}

          {state.character.age >= 8 && (() => {
            const rem = getActivityRemaining(state, 'cultivate_qi');
            const lim = getActivityLimit('cultivate_qi');
            return (
              <button
                type="button"
                className="tm-action-card"
                disabled={rem <= 0}
                onClick={() => onAction(cultivateQi(state))}
              >
                <span className="tm-action-card-title">
                  <Sparkles size={14} />
                  นั่งสมาธิเดินลมปราณ
                </span>
                <span className="tm-action-card-meta">
                  {rem > 0 ? `เหลือ ${rem}/${lim}` : 'ครบปีนี้แล้ว'} · หนุนขั้นพลังปราณ
                </span>
              </button>
            );
          })()}

          {state.character.age >= 12 && (() => {
            const rem = getActivityRemaining(state, 'charity');
            const lim = getActivityLimit('charity');
            return (
              <button
                type="button"
                className="tm-action-card"
                disabled={rem <= 0 || state.silver < 2000}
                onClick={() => onAction(giveCharity(state, 2000))}
              >
                <span className="tm-action-card-title">
                  <HeartPulse size={14} />
                  ตั้งโรงทานทำบุญ
                </span>
                <span className="tm-action-card-meta">
                  {rem > 0 ? `เหลือ ${rem}/${lim}` : 'ครบปีนี้แล้ว'} · {formatCurrency(2000, { compact: true })}
                </span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* Traits Showcase */}
      {state.character.traits.length > 0 && (
        <div className="tm-card">
          <div className="tm-section-header">
            <h3 className="tm-section-title">พรสวรรค์ประจำกาย</h3>
          </div>
          <div className="tm-stack" style={{ gap: '0.35rem' }}>
            {state.character.traits.map((tid) => {
              const trait = TRAIT_MAP[tid];
              if (!trait) return null;
              return (
                <div key={tid} className="tm-row" style={{ alignItems: 'flex-start' }}>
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
        </div>
      )}

      {/* Region Travel */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Compass size={16} />
            <span>เดินทางข้ามแว่นแคว้น</span>
          </h3>
          <span className="tm-badge tm-badge-indigo">
            <MapPin size={11} />
            {currentRegion.shortTitle}
          </span>
        </div>
        <div className="tm-muted" style={{ fontSize: '0.78rem', marginBottom: '0.45rem' }}>
          {currentRegion.description}
        </div>
        <div className="tm-action-grid">
          {REGION_LIST.filter((r) => r.id !== state.character.regionId).map((region) => {
            const cost = getTravelCost(state, region.id);
            const remTravel = getActivityRemaining(state, 'travel_region');
            const limTravel = getActivityLimit('travel_region');
            return (
              <button
                key={region.id}
                type="button"
                className="tm-action-card"
                disabled={remTravel <= 0 || state.silver < cost}
                onClick={() => onAction(travelRegion(state, region.id))}
              >
                <span className="tm-action-card-title">
                  <MapPin size={13} />
                  {region.shortTitle}
                </span>
                <span className="tm-action-card-meta">
                  {remTravel > 0 ? `เหลือ ${remTravel}/${limTravel}` : 'ครบปีนี้แล้ว'} · {formatCurrency(cost, { compact: true })} · ภัย {region.hazardLevel}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline Journal (shown on mobile; desktop shows it in center column) */}
      {!hideJournal && (
        <div className="tm-stack">
          <h3 className="tm-section-title" style={{ margin: '0.15rem 0' }}>
            บันทึกชะตาชีวิต
          </h3>
          <JournalTimeline logs={state.logs} />
        </div>
      )}
    </div>
  );
};

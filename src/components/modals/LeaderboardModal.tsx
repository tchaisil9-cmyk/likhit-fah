import React, { useCallback, useEffect, useState } from 'react';
import { Crown, Medal, RefreshCw, Trophy, Upload, X } from 'lucide-react';
import { SealBadge } from '../common';
import type { AncestorRecord } from '../../types/game';
import {
  fetchLeaderboard,
  type LeaderboardEntry,
  type LeaderboardSort,
  type UserProfile,
} from '../../utils/cloudService';
import { formatCurrency } from '../../utils/currency';
import { isSupabaseConfigured } from '../../utils/supabaseClient';

export interface LeaderboardModalProps {
  open: boolean;
  profile: UserProfile | null;
  ancestors: AncestorRecord[];
  reducedMotion: boolean;
  onClose: () => void;
  onSubmitAncestor: (record: AncestorRecord) => Promise<void>;
}

const SORT_LABELS: Record<LeaderboardSort, string> = {
  score: 'แต้มลิขิตฟ้า',
  wealth: 'ทรัพย์สมบัติ',
  generation: 'ตระกูลยาวนาน',
};

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  profile,
  ancestors,
  reducedMotion,
  onClose,
  onSubmitAncestor,
}) => {
  const [sort, setSort] = useState<LeaderboardSort>('score');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadBoard = useCallback(async (targetSort: LeaderboardSort) => {
    if (!isSupabaseConfigured) {
      setError('ยังไม่ได้ตั้งค่าระบบออนไลน์');
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetchLeaderboard(targetSort, 30);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? 'ไม่สามารถโหลดกระดานผู้นำได้');
      return;
    }
    setEntries(res.entries);
  }, []);

  useEffect(() => {
    if (open) {
      void loadBoard(sort);
    }
  }, [open, sort, loadBoard]);

  if (!open) return null;

  const bestLocalAncestor =
    ancestors.length > 0
      ? [...ancestors].sort((a, b) => (b.score || 0) - (a.score || 0))[0]
      : null;

  const handleSubmitBest = async () => {
    if (!bestLocalAncestor) return;
    setSubmittingId(bestLocalAncestor.id);
    try {
      await onSubmitAncestor(bestLocalAncestor);
      await loadBoard(sort);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="กระดานผู้นำแห่งแผ่นดิน"
      onClick={onClose}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{ maxHeight: '86vh', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
      >
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.5rem' }}>
            <SealBadge text="ทำเนียบ" size={32} tone="gold" reducedMotion={reducedMotion} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>กระดานผู้นำแห่งแผ่นดิน</h2>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                ทำเนียบวีรบุรุษและตระกูลที่โดดเด่นที่สุด
              </div>
            </div>
          </div>
          <div className="tm-row" style={{ gap: '0.3rem' }}>
            <button
              type="button"
              className="tm-icon-btn"
              onClick={() => void loadBoard(sort)}
              aria-label="รีเฟรชกระดาน"
            >
              <RefreshCw size={16} />
            </button>
            <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Sort pills */}
        <div className="tm-option-pills">
          {(['score', 'wealth', 'generation'] as LeaderboardSort[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`tm-pill-btn ${sort === key ? 'active' : ''}`}
              onClick={() => setSort(key)}
            >
              {SORT_LABELS[key]}
            </button>
          ))}
        </div>

        {/* Quick submit own best ancestor */}
        {profile && bestLocalAncestor && (
          <div
            className="tm-card tm-row-between"
            style={{
              padding: '0.55rem 0.7rem',
              borderColor: 'var(--border-gold)',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="tm-muted" style={{ fontSize: '0.7rem' }}>สถิติสูงสุดของคุณ</div>
              <strong style={{ fontSize: '0.82rem' }}>
                {bestLocalAncestor.fullName} · {bestLocalAncestor.score.toLocaleString('en-US')} แต้ม
              </strong>
            </div>
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-gold"
              disabled={submittingId === bestLocalAncestor.id}
              onClick={handleSubmitBest}
            >
              <Upload size={13} />
              <span>
                {submittingId === bestLocalAncestor.id ? 'กำลังส่ง...' : 'ส่งขึ้นทำเนียบ'}
              </span>
            </button>
          </div>
        )}

        {/* List */}
        <div
          className="tm-stack"
          style={{
            gap: '0.45rem',
            overflowY: 'auto',
            paddingRight: '0.15rem',
            flex: 1,
            minHeight: 160,
          }}
        >
          {loading ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
              กำลังเปิดสมุดทำเนียบ...
            </div>
          ) : error ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
              {error}
            </div>
          ) : entries.length === 0 ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
              ยังไม่มีผู้จารึกชื่อบนกระดานผู้นำ มาร่วมสร้างตำนานเป็นคนแรกกันเถอะ!
            </div>
          ) : (
            entries.map((entry, idx) => {
              const rank = idx + 1;
              const isMine = profile?.id === entry.user_id;
              return (
                <div
                  key={entry.id}
                  className="tm-card tm-row"
                  style={{
                    gap: '0.6rem',
                    padding: '0.55rem 0.7rem',
                    alignItems: 'center',
                    borderColor:
                      rank === 1
                        ? 'var(--accent-gold-bright)'
                        : isMine
                          ? 'var(--accent-jade)'
                          : undefined,
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      flexShrink: 0,
                      background:
                        rank === 1
                          ? 'var(--accent-gold-soft)'
                          : rank <= 3
                            ? 'var(--accent-cinnabar-soft)'
                            : 'var(--bg-surface-muted)',
                      color:
                        rank === 1
                          ? 'var(--accent-gold)'
                          : rank <= 3
                            ? 'var(--accent-cinnabar)'
                            : 'var(--text-secondary)',
                    }}
                  >
                    {rank === 1 ? <Crown size={16} /> : rank <= 3 ? <Medal size={15} /> : rank}
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.85rem' }}>{entry.full_name}</strong>
                      {entry.epitaph_title && (
                        <span className="tm-badge tm-badge-cinnabar" style={{ fontSize: '0.65rem' }}>
                          {entry.epitaph_title}
                        </span>
                      )}
                      {isMine && (
                        <span className="tm-badge tm-badge-jade" style={{ fontSize: '0.65rem' }}>
                          คุณ
                        </span>
                      )}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                      โดย {entry.player_display_name} · รุ่น {entry.generation} · อายุ {entry.age_at_death} ปี
                      {entry.qi_realm > 0 ? ` · ลมปราณขั้น ${entry.qi_realm}` : ''}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--accent-gold)' }}>
                      {sort === 'wealth'
                        ? formatCurrency(entry.final_wealth, { compact: true })
                        : sort === 'generation'
                          ? `รุ่นที่ ${entry.generation}`
                          : entry.score.toLocaleString('en-US')}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.68rem' }}>
                      {sort === 'score'
                        ? 'แต้ม'
                        : sort === 'wealth'
                          ? `${entry.score.toLocaleString('en-US')} แต้ม`
                          : formatCurrency(entry.final_wealth, { compact: true })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="tm-muted" style={{ fontSize: '0.72rem', textAlign: 'center' }}>
          <Trophy size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          แสดงชื่อผู้เล่นและสถิติในเกมเท่านั้น ไม่เปิดเผยอีเมลหรือข้อมูลส่วนตัว
        </div>
      </div>
    </div>
  );
};

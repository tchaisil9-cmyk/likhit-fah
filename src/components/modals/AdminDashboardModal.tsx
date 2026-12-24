import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Eye,
  RefreshCw,
  Shield,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { SealBadge } from '../common';
import {
  deleteAdminSave,
  deleteLeaderboardEntry,
  deleteOldAdminLogs,
  fetchAdminLogs,
  fetchAdminOverview,
  fetchAdminPlayers,
  fetchAdminSavePayload,
  fetchAdminSaves,
  fetchLeaderboard,
  type AdminOverviewStats,
  type AdminSaveRow,
  type GameLogEventType,
  type GameLogRow,
  type LeaderboardEntry,
  type UserProfile,
} from '../../utils/cloudService';
import { formatCurrency } from '../../utils/currency';

export interface AdminDashboardModalProps {
  open: boolean;
  profile: UserProfile | null;
  reducedMotion: boolean;
  onClose: () => void;
  onToast: (msg: string, tone?: 'good' | 'bad' | 'gold' | 'neutral') => void;
}

type AdminTab = 'overview' | 'players' | 'saves' | 'logs' | 'leaderboard';

const EVENT_TYPE_LABELS: Record<GameLogEventType | 'all', string> = {
  all: 'ทั้งหมด',
  life_start: 'เริ่มชีวิต',
  death: 'สิ้นอายุขัย',
  age_milestone: 'ช่วงวัยสำคัญ',
  save_sync: 'อัปโหลดเซฟ',
  save_load: 'โหลดเซฟ',
  cloud_conflict: 'เซฟขัดแย้ง',
  auth_login: 'เข้าสู่ระบบ',
  client_error: 'ข้อผิดพลาด',
  leaderboard_submit: 'ส่งกระดาน',
};

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  profile,
  reducedMotion,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [saves, setSaves] = useState<AdminSaveRow[]>([]);
  const [logs, setLogs] = useState<GameLogRow[]>([]);
  const [logFilter, setLogFilter] = useState<GameLogEventType | 'all'>('all');
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [inspectPayload, setInspectPayload] = useState<string | null>(null);

  const loadActiveTab = useCallback(
    async (activeTab: AdminTab, filter: GameLogEventType | 'all') => {
      if (!profile?.is_admin) return;
      setLoading(true);
      try {
        if (activeTab === 'overview') {
          const res = await fetchAdminOverview();
          if (res.ok && res.stats) setOverview(res.stats);
          else onToast(res.error ?? 'โหลดภาพรวมไม่สำเร็จ', 'bad');
        } else if (activeTab === 'players') {
          const res = await fetchAdminPlayers(60);
          if (res.ok) setPlayers(res.players);
          else onToast(res.error ?? 'โหลดรายชื่อผู้เล่นไม่สำเร็จ', 'bad');
        } else if (activeTab === 'saves') {
          const res = await fetchAdminSaves(60);
          if (res.ok) setSaves(res.saves);
          else onToast(res.error ?? 'โหลดรายการเซฟไม่สำเร็จ', 'bad');
        } else if (activeTab === 'logs') {
          const res = await fetchAdminLogs(filter, 100);
          if (res.ok) setLogs(res.logs);
          else onToast(res.error ?? 'โหลด Logs ไม่สำเร็จ', 'bad');
        } else if (activeTab === 'leaderboard') {
          const res = await fetchLeaderboard('score', 60);
          if (res.ok) setBoard(res.entries);
          else onToast(res.error ?? 'โหลดกระดานผู้นำไม่สำเร็จ', 'bad');
        }
      } finally {
        setLoading(false);
      }
    },
    [onToast, profile?.is_admin],
  );

  useEffect(() => {
    if (open && profile?.is_admin) {
      void loadActiveTab(tab, logFilter);
    }
  }, [open, tab, logFilter, profile?.is_admin, loadActiveTab]);

  if (!open || !profile?.is_admin) return null;

  const handleInspectSave = async (saveId: string) => {
    const res = await fetchAdminSavePayload(saveId);
    if (!res.ok) {
      onToast(res.error ?? 'อ่านข้อมูลเซฟไม่สำเร็จ', 'bad');
      return;
    }
    setInspectPayload(JSON.stringify(res.payload, null, 2));
  };

  const handleDeleteSave = async (saveId: string) => {
    const res = await deleteAdminSave(saveId);
    if (!res.ok) {
      onToast(res.error ?? 'ลบเซฟไม่สำเร็จ', 'bad');
      return;
    }
    onToast('ลบเซฟบนคลาวด์แล้ว', 'good');
    void loadActiveTab('saves', logFilter);
  };

  const handleCleanOldLogs = async () => {
    const res = await deleteOldAdminLogs(30);
    if (!res.ok) {
      onToast(res.error ?? 'ล้าง Logs เก่าไม่สำเร็จ', 'bad');
      return;
    }
    onToast('ล้างบันทึกที่เก่ากว่า 30 วันแล้ว', 'gold');
    void loadActiveTab('logs', logFilter);
  };

  const handleDeleteBoardEntry = async (entryId: string) => {
    const res = await deleteLeaderboardEntry(entryId);
    if (!res.ok) {
      onToast(res.error ?? 'ลบรายการไม่สำเร็จ', 'bad');
      return;
    }
    onToast('ลบรายการออกจากกระดานแล้ว', 'good');
    void loadActiveTab('leaderboard', logFilter);
  };

  return (
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="แผงผู้ดูแลระบบ"
      onClick={onClose}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.5rem' }}>
            <SealBadge text="ดูแล" size={32} tone="cinnabar" reducedMotion={reducedMotion} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.06rem' }}>แผงผู้ดูแลระบบ (หลังบ้าน)</h2>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                ควบคุมสิทธิ์ด้วยฐานข้อมูล Supabase RLS
              </div>
            </div>
          </div>
          <div className="tm-row" style={{ gap: '0.3rem' }}>
            <button
              type="button"
              className="tm-icon-btn"
              onClick={() => void loadActiveTab(tab, logFilter)}
              aria-label="รีเฟรชข้อมูล"
            >
              <RefreshCw size={16} />
            </button>
            <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Pills */}
        <div className="tm-option-pills">
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <Shield size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ภาพรวม
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'players' ? 'active' : ''}`}
            onClick={() => setTab('players')}
          >
            <Users size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ผู้เล่น
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'saves' ? 'active' : ''}`}
            onClick={() => setTab('saves')}
          >
            <Database size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            เซฟคลาวด์
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'logs' ? 'active' : ''}`}
            onClick={() => setTab('logs')}
          >
            <Activity size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Logs
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setTab('leaderboard')}
          >
            <Trophy size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            กระดาน
          </button>
        </div>

        {/* Content Body */}
        <div
          className="tm-stack"
          style={{ gap: '0.45rem', overflowY: 'auto', flex: 1, minHeight: 180, paddingRight: '0.15rem' }}
        >
          {loading ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
              กำลังโหลดข้อมูลหลังบ้าน...
            </div>
          ) : tab === 'overview' ? (
            <div className="tm-action-grid" style={{ gap: '0.5rem' }}>
              <div className="tm-card">
                <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ผู้เล่นทั้งหมด</div>
                <strong style={{ fontSize: '1.45rem' }}>
                  {(overview?.totalPlayers ?? 0).toLocaleString('en-US')}
                </strong>
              </div>
              <div className="tm-card">
                <div className="tm-muted" style={{ fontSize: '0.72rem' }}>เซฟบนคลาวด์</div>
                <strong style={{ fontSize: '1.45rem' }}>
                  {(overview?.totalSaves ?? 0).toLocaleString('en-US')}
                </strong>
              </div>
              <div className="tm-card">
                <div className="tm-muted" style={{ fontSize: '0.72rem' }}>บันทึกทั้งหมด (Logs)</div>
                <strong style={{ fontSize: '1.45rem' }}>
                  {(overview?.totalLogs ?? 0).toLocaleString('en-US')}
                </strong>
              </div>
              <div className="tm-card">
                <div className="tm-muted" style={{ fontSize: '0.72rem' }}>Error 24 ชม. ล่าสุด</div>
                <strong
                  style={{
                    fontSize: '1.45rem',
                    color: (overview?.errorsLast24h ?? 0) > 0 ? 'var(--accent-cinnabar)' : 'var(--accent-jade)',
                  }}
                >
                  {(overview?.errorsLast24h ?? 0).toLocaleString('en-US')}
                </strong>
              </div>
              <div className="tm-card" style={{ gridColumn: '1 / -1' }}>
                <div className="tm-row-between">
                  <span className="tm-muted" style={{ fontSize: '0.78rem' }}>รายการบนกระดานผู้นำ</span>
                  <strong>{(overview?.totalLeaderboard ?? 0).toLocaleString('en-US')} รายการ</strong>
                </div>
              </div>
            </div>
          ) : tab === 'players' ? (
            players.length === 0 ? (
              <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>ยังไม่มีข้อมูลผู้เล่น</div>
            ) : (
              players.map((p) => (
                <div key={p.id} className="tm-card tm-row" style={{ gap: '0.55rem', alignItems: 'center' }}>
                  {p.avatar_url ? (
                    <img
                      src={p.avatar_url}
                      alt={p.display_name}
                      width={34}
                      height={34}
                      referrerPolicy="no-referrer"
                      style={{ borderRadius: '999px', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : null}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="tm-row" style={{ gap: '0.3rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem' }}>{p.display_name}</strong>
                      {p.is_admin && <span className="tm-badge tm-badge-cinnabar">Admin</span>}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.7rem' }}>
                      ล่าสุด: {fmtDate(p.last_seen_at)} · สมัคร: {fmtDate(p.created_at)}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.66rem', fontFamily: 'var(--font-mono)' }}>
                      {p.id.slice(0, 18)}…
                    </div>
                  </div>
                </div>
              ))
            )
          ) : tab === 'saves' ? (
            saves.length === 0 ? (
              <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>ยังไม่มีเซฟบนคลาวด์</div>
            ) : (
              saves.map((s) => (
                <div key={s.id} className="tm-card">
                  <div className="tm-row-between">
                    <strong style={{ fontSize: '0.84rem' }}>
                      ช่อง {s.slot} · {s.summary?.fullName ?? 'ไม่ทราบชื่อ'}
                    </strong>
                    <span className="tm-badge">รุ่น {s.summary?.generation ?? 1}</span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem', marginTop: '0.18rem' }}>
                    อายุ {s.summary?.age ?? 0} ปี ·{' '}
                    {formatCurrency(s.summary?.netWorth ?? s.summary?.silver ?? 0, { compact: true })} ·{' '}
                    {fmtDate(s.updated_at)}
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.66rem', fontFamily: 'var(--font-mono)' }}>
                    ผู้ใช้: {s.user_id.slice(0, 16)}…
                  </div>
                  <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.35rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      onClick={() => void handleInspectSave(s.id)}
                    >
                      <Eye size={13} />
                      <span>ดู JSON</span>
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      onClick={() => void handleDeleteSave(s.id)}
                    >
                      <Trash2 size={13} />
                      <span>ลบ</span>
                    </button>
                  </div>
                </div>
              ))
            )
          ) : tab === 'logs' ? (
            <>
              <div className="tm-row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <select
                  className="tm-select"
                  value={logFilter}
                  onChange={(e) => setLogFilter(e.target.value as GameLogEventType | 'all')}
                  style={{ flex: 1, minWidth: 140, padding: '0.35rem 0.5rem', fontSize: '0.78rem' }}
                >
                  {(Object.keys(EVENT_TYPE_LABELS) as Array<GameLogEventType | 'all'>).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  onClick={() => void handleCleanOldLogs()}
                >
                  <Trash2 size={13} />
                  <span>ล้างเกิน 30 วัน</span>
                </button>
              </div>
              {logs.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>ไม่พบบันทึกในหมวดนี้</div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
                    <div className="tm-row-between">
                      <span
                        className={`tm-badge ${log.event_type === 'client_error' ? 'tm-badge-cinnabar' : 'tm-badge-gold'}`}
                      >
                        {EVENT_TYPE_LABELS[log.event_type] ?? log.event_type}
                      </span>
                      <span className="tm-muted" style={{ fontSize: '0.68rem' }}>
                        {fmtDate(log.created_at)}
                      </span>
                    </div>
                    <pre
                      style={{
                        margin: '0.35rem 0 0',
                        fontSize: '0.68rem',
                        fontFamily: 'var(--font-mono)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        maxHeight: 110,
                        overflowY: 'auto',
                        background: 'var(--bg-surface-muted)',
                        padding: '0.35rem 0.45rem',
                        borderRadius: 6,
                      }}
                    >
                      {JSON.stringify(log.meta ?? {}, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </>
          ) : board.length === 0 ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>ยังไม่มีรายการบนกระดานผู้นำ</div>
          ) : (
            board.map((entry, idx) => (
              <div key={entry.id} className="tm-card tm-row-between" style={{ gap: '0.5rem' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ fontSize: '0.83rem' }}>
                    #{idx + 1} · {entry.full_name} ({entry.score.toLocaleString('en-US')})
                  </strong>
                  <div className="tm-muted" style={{ fontSize: '0.7rem' }}>
                    ผู้เล่น: {entry.player_display_name} · รุ่น {entry.generation} ·{' '}
                    {formatCurrency(entry.final_wealth, { compact: true })}
                  </div>
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  onClick={() => void handleDeleteBoardEntry(entry.id)}
                  aria-label="ลบรายการกระดาน"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Payload Inspector Overlay */}
        {inspectPayload !== null && (
          <div className="tm-card tm-stack" style={{ gap: '0.35rem', borderColor: 'var(--border-gold)' }}>
            <div className="tm-row-between">
              <strong style={{ fontSize: '0.82rem' }}>ข้อมูล JSON ของเซฟ</strong>
              <button
                type="button"
                className="tm-btn tm-btn-sm"
                onClick={() => setInspectPayload(null)}
              >
                ปิดตัวอย่าง
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                maxHeight: 170,
                overflow: 'auto',
                fontSize: '0.67rem',
                fontFamily: 'var(--font-mono)',
                background: 'var(--bg-surface-muted)',
                padding: '0.45rem',
                borderRadius: 8,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {inspectPayload.slice(0, 6000)}
              {inspectPayload.length > 6000 ? '\n... (ตัดแสดงเฉพาะ 6,000 ตัวอักษรแรก)' : ''}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  BarChart3,
  Bug,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  History,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { SealBadge } from '../common';
import type { ExportedSaveBundle, GameState } from '../../types/game';
import {
  BUG_CATEGORY_LABELS,
  BUG_SEVERITY_LABELS,
  BUG_STATUS_LABELS,
  adminDeleteCloudBackup,
  deleteAdminBugReport,
  deleteAdminMessage,
  deleteAdminSave,
  deleteLeaderboardEntry,
  deleteOldAdminLogs,
  fetchAdminAnalytics,
  fetchAdminAuditLogs,
  fetchAdminBackups,
  fetchAdminBackupsByUser,
  fetchAdminBugReports,
  fetchAdminLogs,
  fetchAdminMessages,
  fetchAdminOverview,
  fetchAdminPlayers,
  fetchAdminSavePayload,
  fetchAdminSaves,
  fetchAdminSavesByUser,
  fetchLeaderboard,
  formatBackupReasonTh,
  formatBugReportMarkdown,
  logAdminAudit,
  restoreCloudBackup,
  sendAdminMessage,
  toggleLeaderboardHidden,
  updateAdminBugReport,
  updateAdminSavePayload,
  type AdminAnalyticsData,
  type AdminAuditLogRow,
  type AdminMessageRow,
  type AdminOverviewStats,
  type AdminSaveRow,
  type BugReportCategory,
  type BugReportRow,
  type BugReportStatus,
  type CloudSaveBackupRow,
  type GameLogEventType,
  type GameLogRow,
  type LeaderboardEntry,
  type UserProfile,
} from '../../utils/cloudService';
import type { BugDiagnosticsSnapshot } from '../../utils/errorBuffer';
import { breakdownCurrency, formatCurrency, toCash } from '../../utils/currency';
import { triggerJsonDownload } from '../../utils/storage';

export interface AdminDashboardModalProps {
  open: boolean;
  profile: UserProfile | null;
  reducedMotion: boolean;
  onClose: () => void;
  onToast: (msg: string, tone?: 'good' | 'bad' | 'gold' | 'neutral') => void;
  onOpenBugCountChange?: (count: number) => void;
}

type AdminTab =
  | 'overview'
  | 'bugs'
  | 'players'
  | 'saves'
  | 'messages'
  | 'logs'
  | 'audit'
  | 'leaderboard';

const EVENT_TYPE_LABELS: Record<GameLogEventType | 'all', string> = {
  all: 'ทั้งหมด',
  bug_report: 'แจ้งบัค',
  client_error: 'ข้อผิดพลาด (Error)',
  life_start: 'เริ่มชีวิต',
  death: 'เสียชีวิต',
  age_milestone: 'ช่วงวัยสำคัญ',
  save_sync: 'อัปโหลดเซฟ',
  save_load: 'โหลดเซฟ',
  cloud_conflict: 'เซฟขัดแย้ง',
  auth_login: 'เข้าสู่ระบบ',
  leaderboard_submit: 'ส่งกระดาน',
};

const AUDIT_LABELS: Record<string, string> = {
  update_bug_report: 'อัปเดตสถานะบัค',
  delete_bug_report: 'ลบรายงานบัค',
  edit_save_quick: 'แก้ไขเซฟ (Quick Edit)',
  edit_save_json: 'แก้ไขเซฟ (JSON)',
  inject_save_log: 'แทรกข้อความในเซฟ',
  delete_save: 'ลบเซฟคลาวด์',
  restore_backup: 'กู้คืนไฟล์สำรองให้ผู้เล่น',
  delete_backup: 'ลบไฟล์สำรอง',
  send_message: 'ส่งข้อความ/ประกาศ',
  delete_message: 'ลบข้อความ',
  leaderboard_hide: 'ซ่อนรายการกระดาน',
  leaderboard_unhide: 'เลิกซ่อนกระดาน',
  leaderboard_delete: 'ลบรายการกระดาน',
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

function bugStatusBadgeClass(status: BugReportStatus): string {
  if (status === 'resolved') return 'tm-badge-jade';
  if (status === 'in_progress') return 'tm-badge-gold';
  if (status === 'wontfix') return '';
  return 'tm-badge-cinnabar';
}

function bugSeverityBadgeClass(severity: BugReportRow['severity']): string {
  if (severity === 'critical' || severity === 'high') return 'tm-badge-cinnabar';
  if (severity === 'medium') return 'tm-badge-gold';
  return '';
}

function summarizeLogRow(log: GameLogRow): string {
  const m = (log.meta ?? {}) as Record<string, unknown>;
  switch (log.event_type) {
    case 'life_start':
      return `เริ่มชีวิตใหม่: ${String(m.fullName ?? 'ไม่ระบุชื่อ')} (รุ่น ${String(m.generation ?? 1)})`;
    case 'death':
      return `เสียชีวิต: ${String(m.fullName ?? 'ไม่ระบุชื่อ')} อายุ ${String(m.age ?? '-')} ปี · ${String(m.cause ?? 'ไม่ระบุสาเหตุ')}`;
    case 'age_milestone':
      return `ช่วงวัยสำคัญ: ${String(m.fullName ?? 'ไม่ระบุชื่อ')} อายุ ${String(m.age ?? '-')} ปี`;
    case 'save_sync':
      return `อัปโหลดเซฟช่อง ${String(m.slot ?? '-')} · ${String(m.fullName ?? 'ไม่ระบุชื่อ')} (อายุ ${String(m.age ?? '-')} ปี)`;
    case 'save_load':
      return `โหลดเซฟช่อง ${String(m.slot ?? '-')} · ${String(m.fullName ?? 'ไม่ระบุชื่อ')}`;
    case 'cloud_conflict':
      return `เซฟขัดแย้งช่อง ${String(m.slot ?? '-')} (${String(m.reason ?? '-')})`;
    case 'auth_login':
      return `เข้าสู่ระบบผ่าน ${String(m.provider ?? 'Google')}`;
    case 'client_error':
      return `Error: ${String(m.message ?? 'ไม่ทราบสาเหตุ')}${m.appVersion ? ` (${String(m.appVersion)})` : ''}`;
    case 'leaderboard_submit':
      return `ส่งกระดาน: ${String(m.fullName ?? 'ไม่ระบุชื่อ')} (${Number(m.score ?? 0).toLocaleString('en-US')} คะแนน)`;
    case 'bug_report': {
      const sevKey = String(m.severity ?? '') as keyof typeof BUG_SEVERITY_LABELS;
      const sevLabel = BUG_SEVERITY_LABELS[sevKey] ?? sevKey;
      return `แจ้งบัค: ${String(m.title ?? '-')}${sevLabel ? ` [${sevLabel}]` : ''}`;
    }
    default:
      return EVENT_TYPE_LABELS[log.event_type] ?? log.event_type;
  }
}

function extractState(payload: unknown): { isBundle: boolean; state: GameState | null } {
  if (!payload || typeof payload !== 'object') return { isBundle: false, state: null };
  const maybe = payload as Partial<ExportedSaveBundle & GameState>;
  if (maybe.app === 'tianming-chronicle' && maybe.state && maybe.state.character) {
    return { isBundle: true, state: maybe.state };
  }
  if (maybe.character && maybe.dynasty) {
    return { isBundle: false, state: maybe as GameState };
  }
  return { isBundle: false, state: null };
}

function wrapStateBack(originalPayload: unknown, nextState: GameState): ExportedSaveBundle | GameState {
  const maybe = originalPayload as Partial<ExportedSaveBundle>;
  if (maybe && maybe.app === 'tianming-chronicle' && maybe.state) {
    return { ...maybe, state: nextState } as ExportedSaveBundle;
  }
  return nextState;
}

function parseDiagSnapshot(raw: Record<string, unknown> | null | undefined): Partial<BugDiagnosticsSnapshot> | null {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) return null;
  return raw as Partial<BugDiagnosticsSnapshot>;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  profile,
  reducedMotion,
  onClose,
  onToast,
  onOpenBugCountChange,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'all' | 'admin' | 'active24h'>('all');
  const [selectedPlayer, setSelectedPlayer] = useState<UserProfile | null>(null);
  const [saves, setSaves] = useState<AdminSaveRow[]>([]);
  const [backups, setBackups] = useState<CloudSaveBackupRow[]>([]);
  const [restoringBackupId, setRestoringBackupId] = useState<string | null>(null);
  const [pendingRestoreBackup, setPendingRestoreBackup] = useState<CloudSaveBackupRow | null>(null);

  // Bug Reports v3 state
  const [bugReports, setBugReports] = useState<BugReportRow[]>([]);
  const [bugStatusFilter, setBugStatusFilter] = useState<BugReportStatus | 'all'>('all');
  const [bugCategoryFilter, setBugCategoryFilter] = useState<BugReportCategory | 'all'>('all');
  const [bugSearch, setBugSearch] = useState('');
  const [expandedDiagId, setExpandedDiagId] = useState<string | null>(null);
  const [expandedRawDiagId, setExpandedRawDiagId] = useState<string | null>(null);
  const [editingBugId, setEditingBugId] = useState<string | null>(null);
  const [bugDraftStatus, setBugDraftStatus] = useState<BugReportStatus>('open');
  const [bugDraftNote, setBugDraftNote] = useState('');
  const [bugNotifyPlayer, setBugNotifyPlayer] = useState(true);
  const [savingBugId, setSavingBugId] = useState<string | null>(null);
  const [confirmDeleteBugId, setConfirmDeleteBugId] = useState<string | null>(null);

  // Logs v3 state
  const [logs, setLogs] = useState<GameLogRow[]>([]);
  const [logFilter, setLogFilter] = useState<GameLogEventType | 'all'>('all');
  const [logUserFilter, setLogUserFilter] = useState<string>('');
  const [logSearch, setLogSearch] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [pendingCleanDays, setPendingCleanDays] = useState<7 | 30 | null>(null);

  // Audit v3 state
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRow[]>([]);
  const [auditActionFilter, setAuditActionFilter] = useState<string>('all');

  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [messages, setMessages] = useState<AdminMessageRow[]>([]);

  // Save Editor state
  const [editingSave, setEditingSave] = useState<AdminSaveRow | null>(null);
  const [editOriginalPayload, setEditOriginalPayload] = useState<unknown>(null);
  const [editTab, setEditTab] = useState<'quick' | 'log' | 'json'>('quick');
  const [jsonDraft, setJsonDraft] = useState('');
  const [quickForm, setQuickForm] = useState({
    gold: 0,
    silverTael: 0,
    cash: 0,
    health: 100,
    mind: 100,
    intellect: 50,
    charisma: 50,
    martial: 50,
    reputation: 0,
    karma: 0,
    qiRealm: 0,
    releasePrison: false,
  });
  const [injectLogForm, setInjectLogForm] = useState({
    title: 'สารจากสวรรค์',
    text: '',
    tone: 'gold' as 'gold' | 'good' | 'neutral' | 'bad' | 'danger',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Send Message state
  const [msgTargetId, setMsgTargetId] = useState<string>('__ALL__');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgTone, setMsgTone] = useState<AdminMessageRow['tone']>('gold');
  const [msgGiftGold, setMsgGiftGold] = useState(0);
  const [msgGiftSilverTael, setMsgGiftSilverTael] = useState(0);
  const [msgGiftCash, setMsgGiftCash] = useState(0);
  const [msgGiftHealth, setMsgGiftHealth] = useState(0);
  const [msgGiftMind, setMsgGiftMind] = useState(0);
  const [sendingMsg, setSendingMsg] = useState(false);

  const playerById = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const playerNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of players) map.set(p.id, p.display_name);
    return map;
  }, [players]);

  const openBugBadgeCount = useMemo(() => {
    if (bugReports.length > 0 && bugStatusFilter === 'all') {
      return bugReports.filter((r) => r.status === 'open' || r.status === 'in_progress').length;
    }
    return overview?.openBugReports ?? 0;
  }, [bugReports, bugStatusFilter, overview?.openBugReports]);

  const loadActiveTab = useCallback(
    async (
      activeTab: AdminTab,
      filter: GameLogEventType | 'all',
      userFilter?: UserProfile | null,
      logsUserId?: string,
      bugStatus: BugReportStatus | 'all' = 'all',
    ) => {
      if (!profile?.is_admin) return;
      setLoading(true);
      try {
        if (activeTab === 'overview') {
          const [ovRes, anRes] = await Promise.all([fetchAdminOverview(), fetchAdminAnalytics()]);
          if (ovRes.ok && ovRes.stats) {
            setOverview(ovRes.stats);
            onOpenBugCountChange?.(ovRes.stats.openBugReports);
          }
          if (anRes.ok && anRes.data) setAnalytics(anRes.data);
          if (!ovRes.ok) onToast(ovRes.error ?? 'โหลดภาพรวมไม่สำเร็จ', 'bad');
        } else if (activeTab === 'bugs') {
          const [pRes, bRes] = await Promise.all([
            players.length === 0 ? fetchAdminPlayers(100) : Promise.resolve({ ok: true, players }),
            fetchAdminBugReports(bugStatus, 100),
          ]);
          if (pRes.ok && 'players' in pRes) setPlayers(pRes.players);
          if (bRes.ok) {
            setBugReports(bRes.reports);
            if (bugStatus === 'all') {
              const openCnt = bRes.reports.filter(
                (r) => r.status === 'open' || r.status === 'in_progress',
              ).length;
              setOverview((prev) => (prev ? { ...prev, openBugReports: openCnt } : prev));
              onOpenBugCountChange?.(openCnt);
            }
          } else {
            onToast(bRes.error ?? 'โหลดรายงานบัคไม่สำเร็จ', 'bad');
          }
        } else if (activeTab === 'players') {
          const res = await fetchAdminPlayers(100);
          if (res.ok) setPlayers(res.players);
          else onToast(res.error ?? 'โหลดรายชื่อผู้เล่นไม่สำเร็จ', 'bad');
        } else if (activeTab === 'saves') {
          const [pRes, sRes, bRes] = await Promise.all([
            players.length === 0 ? fetchAdminPlayers(100) : Promise.resolve({ ok: true, players }),
            userFilter ? fetchAdminSavesByUser(userFilter.id) : fetchAdminSaves(60),
            userFilter ? fetchAdminBackupsByUser(userFilter.id) : fetchAdminBackups(60),
          ]);
          if (pRes.ok && 'players' in pRes) setPlayers(pRes.players);
          if (sRes.ok) setSaves(sRes.saves);
          else onToast(sRes.error ?? 'โหลดรายการเซฟไม่สำเร็จ', 'bad');
          if (bRes.ok) setBackups(bRes.backups);
        } else if (activeTab === 'messages') {
          const [pRes, mRes] = await Promise.all([
            players.length === 0 ? fetchAdminPlayers(100) : Promise.resolve({ ok: true, players }),
            fetchAdminMessages(60),
          ]);
          if (pRes.ok && 'players' in pRes) setPlayers(pRes.players);
          if (mRes.ok) setMessages(mRes.messages);
          else onToast(mRes.error ?? 'โหลดข้อความไม่สำเร็จ', 'bad');
        } else if (activeTab === 'logs') {
          const [pRes, lRes] = await Promise.all([
            players.length === 0 ? fetchAdminPlayers(100) : Promise.resolve({ ok: true, players }),
            fetchAdminLogs(filter, 100, logsUserId || null),
          ]);
          if (pRes.ok && 'players' in pRes) setPlayers(pRes.players);
          if (lRes.ok) setLogs(lRes.logs);
          else onToast(lRes.error ?? 'โหลด Logs ไม่สำเร็จ', 'bad');
        } else if (activeTab === 'audit') {
          const [pRes, aRes] = await Promise.all([
            players.length === 0 ? fetchAdminPlayers(100) : Promise.resolve({ ok: true, players }),
            fetchAdminAuditLogs(100),
          ]);
          if (pRes.ok && 'players' in pRes) setPlayers(pRes.players);
          if (aRes.ok) setAuditLogs(aRes.logs);
          else onToast(aRes.error ?? 'โหลด Audit Log ไม่สำเร็จ', 'bad');
        } else if (activeTab === 'leaderboard') {
          const res = await fetchLeaderboard('score', 80);
          if (res.ok) setBoard(res.entries);
          else onToast(res.error ?? 'โหลดกระดานผู้นำไม่สำเร็จ', 'bad');
        }
      } finally {
        setLoading(false);
      }
    },
    [onOpenBugCountChange, onToast, players, profile?.is_admin],
  );

  useEffect(() => {
    if (open && profile?.is_admin) {
      void loadActiveTab(tab, logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, logFilter, logUserFilter, bugStatusFilter, selectedPlayer, profile?.is_admin]);

  const filteredBugs = useMemo(() => {
    const q = bugSearch.trim().toLowerCase();
    return bugReports.filter((r) => {
      if (bugCategoryFilter !== 'all' && r.category !== bugCategoryFilter) return false;
      if (!q) return true;
      const reporter = (playerNameById.get(r.user_id ?? '') ?? r.reporter_name ?? '').toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.steps_to_reproduce.toLowerCase().includes(q) ||
        reporter.includes(q) ||
        r.app_version.toLowerCase().includes(q)
      );
    });
  }, [bugCategoryFilter, bugReports, bugSearch, playerNameById]);

  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
    return players.filter((p) => {
      if (playerFilter === 'admin' && !p.is_admin) return false;
      if (playerFilter === 'active24h') {
        const seenMs = Date.parse(p.last_seen_at);
        if (!Number.isFinite(seenMs) || seenMs < cutoff24h) return false;
      }
      if (!q) return true;
      return p.display_name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
    });
  }, [playerFilter, playerSearch, players]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((log) => {
      const pName = (playerNameById.get(log.user_id ?? '') ?? '').toLowerCase();
      const summary = summarizeLogRow(log).toLowerCase();
      const raw = JSON.stringify(log.meta ?? {}).toLowerCase();
      return pName.includes(q) || summary.includes(q) || raw.includes(q) || log.event_type.includes(q);
    });
  }, [logSearch, logs, playerNameById]);

  const filteredAuditLogs = useMemo(() => {
    if (auditActionFilter === 'all') return auditLogs;
    return auditLogs.filter((a) => a.action === auditActionFilter);
  }, [auditActionFilter, auditLogs]);

  if (!open || !profile?.is_admin) return null;

  const openBugTriage = (report: BugReportRow) => {
    if (editingBugId === report.id) {
      setEditingBugId(null);
      return;
    }
    setEditingBugId(report.id);
    setBugDraftStatus(report.status);
    setBugDraftNote(report.admin_note ?? '');
    setBugNotifyPlayer(Boolean(report.user_id));
  };

  const handleSaveBugTriage = async (report: BugReportRow) => {
    if (!profile) return;
    setSavingBugId(report.id);
    try {
      const res = await updateAdminBugReport(profile.id, profile.display_name, report, {
        status: bugDraftStatus,
        adminNote: bugDraftNote,
      });
      if (!res.ok || !res.report) {
        onToast(res.error ?? 'อัปเดตสถานะบัคไม่สำเร็จ', 'bad');
        return;
      }
      const updated = res.report;
      setBugReports((prev) => {
        const next = prev.map((r) => (r.id === updated.id ? updated : r));
        if (bugStatusFilter === 'all') {
          const openCnt = next.filter((r) => r.status === 'open' || r.status === 'in_progress').length;
          setOverview((ov) => (ov ? { ...ov, openBugReports: openCnt } : ov));
          onOpenBugCountChange?.(openCnt);
        }
        return next;
      });

      if (bugNotifyPlayer && report.user_id) {
        const statusLabel = BUG_STATUS_LABELS[bugDraftStatus] ?? bugDraftStatus;
        const noteText = bugDraftNote.trim();
        const body = noteText
          ? `สถานะล่าสุด: ${statusLabel} — ${noteText}`
          : `ผู้ดูแลอัปเดตสถานะรายงานบัคของคุณเป็น「${statusLabel}」แล้ว`;
        await sendAdminMessage(profile.id, profile.display_name, {
          recipientId: report.user_id,
          title: `อัปเดตรายงานบัค: ${report.title.slice(0, 52)}`,
          body: body.slice(0, 600),
          tone: bugDraftStatus === 'resolved' ? 'good' : 'gold',
        });
      }

      setEditingBugId(null);
      onToast(
        bugNotifyPlayer && report.user_id
          ? 'อัปเดตสถานะบัคและส่งแจ้งเตือนเข้าบันทึกผู้แจ้งแล้ว'
          : 'อัปเดตสถานะบัคเรียบร้อยแล้ว',
        'gold',
      );
      if (bugStatusFilter !== 'all') {
        void loadActiveTab('bugs', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
      }
    } finally {
      setSavingBugId(null);
    }
  };

  const handleDeleteBugReport = async (report: BugReportRow) => {
    if (!profile) return;
    const res = await deleteAdminBugReport(profile.id, profile.display_name, report);
    if (!res.ok) {
      onToast(res.error ?? 'ลบรายงานบัคไม่สำเร็จ', 'bad');
      return;
    }
    setConfirmDeleteBugId(null);
    setBugReports((prev) => {
      const next = prev.filter((r) => r.id !== report.id);
      if (bugStatusFilter === 'all') {
        const openCnt = next.filter((r) => r.status === 'open' || r.status === 'in_progress').length;
        setOverview((ov) => (ov ? { ...ov, openBugReports: openCnt } : ov));
        onOpenBugCountChange?.(openCnt);
      }
      return next;
    });
    onToast('ลบรายงานบัคแล้ว', 'good');
  };

  const handleCopyBugMd = async (report: BugReportRow) => {
    const reporter = playerNameById.get(report.user_id ?? '') ?? report.reporter_name;
    const md = formatBugReportMarkdown(report, reporter);
    try {
      await navigator.clipboard.writeText(md);
      onToast('คัดลอกรายงานบัค (.md) เรียบร้อยแล้ว', 'gold');
    } catch {
      onToast('ไม่สามารถคัดลอกลงคลิปบอร์ดได้', 'bad');
    }
  };

  const openSaveEditor = async (saveRow: AdminSaveRow) => {
    const res = await fetchAdminSavePayload(saveRow.id);
    if (!res.ok) {
      onToast(res.error ?? 'อ่านข้อมูลเซฟไม่สำเร็จ', 'bad');
      return;
    }
    const { state } = extractState(res.payload);
    if (!state) {
      onToast('โครงสร้างเซฟไม่รองรับการแก้ไขแบบเร็ว (เปิดแท็บ JSON แทน)', 'bad');
    } else {
      const parts = breakdownCurrency(Math.max(0, Math.round(state.silver ?? 0)));
      setQuickForm({
        gold: parts.gold,
        silverTael: parts.silver,
        cash: parts.cash,
        health: Math.round(state.stats?.health ?? 100),
        mind: Math.round(state.stats?.mind ?? 100),
        intellect: Math.round(state.stats?.intellect ?? 50),
        charisma: Math.round(state.stats?.charisma ?? 50),
        martial: Math.round(state.stats?.martial ?? 50),
        reputation: Math.round(state.stats?.reputation ?? 0),
        karma: Math.round(state.stats?.karma ?? 0),
        qiRealm: Math.round(state.jianghu?.qiRealm ?? 0),
        releasePrison: false,
      });
    }
    setEditingSave(saveRow);
    setEditOriginalPayload(res.payload);
    setJsonDraft(JSON.stringify(res.payload, null, 2));
    setEditTab(state ? 'quick' : 'json');
  };

  const handleSaveQuickEdit = async () => {
    if (!editingSave || !profile) return;
    const { state } = extractState(editOriginalPayload);
    if (!state) return;
    setSavingEdit(true);
    try {
      const totalSilver = Math.max(
        0,
        toCash(
          Number(quickForm.gold) || 0,
          Number(quickForm.silverTael) || 0,
          Number(quickForm.cash) || 0,
        ),
      );
      const nextState: GameState = {
        ...state,
        silver: totalSilver,
        stats: {
          ...state.stats,
          health: Math.min(100, Math.max(0, Math.round(Number(quickForm.health) || 0))),
          mind: Math.min(100, Math.max(0, Math.round(Number(quickForm.mind) || 0))),
          intellect: Math.min(100, Math.max(0, Math.round(Number(quickForm.intellect) || 0))),
          charisma: Math.min(100, Math.max(0, Math.round(Number(quickForm.charisma) || 0))),
          martial: Math.min(100, Math.max(0, Math.round(Number(quickForm.martial) || 0))),
          reputation: Math.min(100, Math.max(-100, Math.round(Number(quickForm.reputation) || 0))),
          karma: Math.min(100, Math.max(-100, Math.round(Number(quickForm.karma) || 0))),
        },
        jianghu: {
          ...state.jianghu,
          qiRealm: Math.min(5, Math.max(0, Math.round(Number(quickForm.qiRealm) || 0))) as GameState['jianghu']['qiRealm'],
        },
        ...(quickForm.releasePrison
          ? {
              prison: null,
              underworld: { ...state.underworld, inPrisonYears: 0 },
            }
          : {}),
      };
      const wrapped = wrapStateBack(editOriginalPayload, nextState);
      const res = await updateAdminSavePayload(
        profile.id,
        profile.display_name,
        editingSave,
        wrapped,
        'edit_save_quick',
        {
          oldSilver: Math.round(state.silver ?? 0),
          newSilver: nextState.silver,
          qiRealm: nextState.jianghu.qiRealm,
          releasedPrison: quickForm.releasePrison,
        },
      );
      if (!res.ok) {
        onToast(res.error ?? 'บันทึกเซฟไม่สำเร็จ', 'bad');
        return;
      }
      setEditOriginalPayload(wrapped);
      setJsonDraft(JSON.stringify(wrapped, null, 2));
      onToast('บันทึกการแก้ไขเซฟเรียบร้อย + จดลง Audit Log แล้ว', 'gold');
      void loadActiveTab('saves', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleInjectLog = async () => {
    if (!editingSave || !profile) return;
    if (!injectLogForm.text.trim()) {
      onToast('กรุณากรอกข้อความที่จะใส่ในบันทึกชะตาชีวิต', 'bad');
      return;
    }
    const { state } = extractState(editOriginalPayload);
    if (!state) return;
    setSavingEdit(true);
    try {
      const entry = {
        id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        year: state.dynasty.yearNumber,
        age: state.character.age,
        kind: 'milestone' as const,
        title: injectLogForm.title.trim() || 'สารจากสวรรค์',
        text: injectLogForm.text.trim(),
        tone: injectLogForm.tone,
      };
      const nextState: GameState = {
        ...state,
        logs: [...(state.logs ?? []), entry].slice(-220),
      };
      const wrapped = wrapStateBack(editOriginalPayload, nextState);
      const res = await updateAdminSavePayload(
        profile.id,
        profile.display_name,
        editingSave,
        wrapped,
        'inject_save_log',
        { title: entry.title, text: entry.text.slice(0, 120) },
      );
      if (!res.ok) {
        onToast(res.error ?? 'แทรกข้อความไม่สำเร็จ', 'bad');
        return;
      }
      setEditOriginalPayload(wrapped);
      setJsonDraft(JSON.stringify(wrapped, null, 2));
      setInjectLogForm((prev) => ({ ...prev, text: '' }));
      onToast('แทรกข้อความลงไฟล์เซฟแล้ว (ผู้เล่นจะเห็นทันทีเมื่อดึงเซฟลงเครื่อง)', 'gold');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveJson = async () => {
    if (!editingSave || !profile) return;
    let parsed: ExportedSaveBundle | GameState;
    try {
      parsed = JSON.parse(jsonDraft) as ExportedSaveBundle | GameState;
    } catch {
      onToast('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจเครื่องหมายปีกกาและคอมม่า', 'bad');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await updateAdminSavePayload(
        profile.id,
        profile.display_name,
        editingSave,
        parsed,
        'edit_save_json',
        { sizeBytes: jsonDraft.length },
      );
      if (!res.ok) {
        onToast(res.error ?? 'บันทึก JSON ไม่สำเร็จ', 'bad');
        return;
      }
      setEditOriginalPayload(parsed);
      onToast('บันทึก JSON สำเร็จ + จดลง Audit Log แล้ว', 'gold');
      void loadActiveTab('saves', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSave = async (s: AdminSaveRow) => {
    const res = await deleteAdminSave(s.id);
    if (!res.ok) {
      onToast(res.error ?? 'ลบเซฟไม่สำเร็จ', 'bad');
      return;
    }
    await logAdminAudit(profile.id, profile.display_name, 'delete_save', s.user_id, {
      saveId: s.id,
      slot: s.slot,
      fullName: s.summary?.fullName ?? '',
    });
    if (editingSave?.id === s.id) setEditingSave(null);
    onToast('ลบเซฟบนคลาวด์แล้ว (ระบบย้ายเข้าถังสำรองให้อัตโนมัติ)', 'good');
    void loadActiveTab('saves', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
  };

  const handleRestoreBackup = async (b: CloudSaveBackupRow) => {
    if (!profile) return;
    setRestoringBackupId(b.id);
    try {
      const res = await restoreCloudBackup(b.id, b.slot);
      if (!res.ok) {
        onToast(res.error ?? 'กู้คืนไฟล์สำรองไม่สำเร็จ', 'bad');
        return;
      }
      await logAdminAudit(profile.id, profile.display_name, 'restore_backup', b.user_id, {
        backupId: b.id,
        slot: res.slot ?? b.slot,
        fullName: b.summary?.fullName ?? '',
        reason: b.reason,
      });
      onToast(
        `กู้คืน「${b.summary?.fullName ?? 'ไม่ระบุชื่อ'}」กลับช่อง ${res.slot ?? b.slot} เรียบร้อยแล้ว`,
        'gold',
      );
      setPendingRestoreBackup(null);
      void loadActiveTab('saves', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
    } finally {
      setRestoringBackupId(null);
    }
  };

  const handleDeleteBackup = async (b: CloudSaveBackupRow) => {
    if (!profile) return;
    const res = await adminDeleteCloudBackup(b.id);
    if (!res.ok) {
      onToast(res.error ?? 'ลบไฟล์สำรองไม่สำเร็จ', 'bad');
      return;
    }
    await logAdminAudit(profile.id, profile.display_name, 'delete_backup', b.user_id, {
      backupId: b.id,
      slot: b.slot,
      fullName: b.summary?.fullName ?? '',
    });
    onToast('ลบไฟล์สำรองแล้ว', 'good');
    void loadActiveTab('saves', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
  };

  const handleSendMessage = async () => {
    if (!profile) return;
    setSendingMsg(true);
    try {
      const giftTotalCash = Math.max(
        0,
        toCash(
          Number(msgGiftGold) || 0,
          Number(msgGiftSilverTael) || 0,
          Number(msgGiftCash) || 0,
        ),
      );
      const res = await sendAdminMessage(profile.id, profile.display_name, {
        recipientId: msgTargetId === '__ALL__' ? null : msgTargetId,
        title: msgTitle,
        body: msgBody,
        tone: msgTone,
        giftSilver: giftTotalCash,
        giftHealth: msgGiftHealth,
        giftMind: msgGiftMind,
      });
      if (!res.ok) {
        onToast(res.error ?? 'ส่งข้อความไม่สำเร็จ', 'bad');
        return;
      }
      setMsgTitle('');
      setMsgBody('');
      setMsgGiftGold(0);
      setMsgGiftSilverTael(0);
      setMsgGiftCash(0);
      setMsgGiftHealth(0);
      setMsgGiftMind(0);
      onToast(
        msgTargetId === '__ALL__'
          ? 'ส่งประกาศถึงผู้เล่นทุกคนแล้ว!'
          : 'ส่งข้อความเข้าบันทึกชะตาชีวิตแล้ว!',
        'gold',
      );
      void loadActiveTab('messages', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleToggleHide = async (entry: LeaderboardEntry) => {
    const nextHidden = !entry.is_hidden;
    const res = await toggleLeaderboardHidden(
      profile.id,
      profile.display_name,
      entry.id,
      entry.user_id,
      nextHidden,
    );
    if (!res.ok) {
      onToast(res.error ?? 'เปลี่ยนสถานะไม่สำเร็จ', 'bad');
      return;
    }
    onToast(nextHidden ? 'ซ่อนรายการจากกระดานสาธารณะแล้ว' : 'แสดงรายการบนกระดานอีกครั้งแล้ว', 'gold');
    void loadActiveTab('leaderboard', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
  };

  const handleDeleteBoardEntry = async (entry: LeaderboardEntry) => {
    const res = await deleteLeaderboardEntry(entry.id);
    if (!res.ok) {
      onToast(res.error ?? 'ลบรายการไม่สำเร็จ', 'bad');
      return;
    }
    await logAdminAudit(profile.id, profile.display_name, 'leaderboard_delete', entry.user_id, {
      entryId: entry.id,
      fullName: entry.full_name,
      score: entry.score,
    });
    onToast('ลบรายการออกจากกระดานแล้ว', 'good');
    void loadActiveTab('leaderboard', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
  };

  const handleCleanOldLogs = async (days: 7 | 30) => {
    const res = await deleteOldAdminLogs(days);
    setPendingCleanDays(null);
    if (!res.ok) {
      onToast(res.error ?? 'ล้าง Logs เก่าไม่สำเร็จ', 'bad');
      return;
    }
    onToast(`ล้างบันทึกที่เก่ากว่า ${days} วันแล้ว`, 'gold');
    void loadActiveTab('logs', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
  };

  const handleExportFilteredLogs = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    triggerJsonDownload(
      `likhit-fah-logs-${logFilter}-${stamp}.json`,
      JSON.stringify(
        filteredLogs.map((l) => ({
          ...l,
          playerName: playerNameById.get(l.user_id ?? '') ?? null,
          summary: summarizeLogRow(l),
        })),
        null,
        2,
      ),
    );
    onToast(`ส่งออก Logs ${filteredLogs.length} รายการเป็น JSON แล้ว`, 'gold');
  };

  const maxQiCount = Math.max(
    1,
    ...(analytics?.qiDistribution.map((d) => d.count) ?? [1]),
  );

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
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.5rem' }}>
            <SealBadge text="ดูแล" size={32} tone="cinnabar" reducedMotion={reducedMotion} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>แผงผู้ดูแลระบบ (หลังบ้าน v3)</h2>
              <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
                ศูนย์รับแจ้งบัค · ดู/แก้เซฟ · Logs รายคน · ส่งข้อความ · สถิติ · Audit
              </div>
            </div>
          </div>
          <div className="tm-row" style={{ gap: '0.3rem' }}>
            <button
              type="button"
              className="tm-icon-btn"
              onClick={() =>
                void loadActiveTab(tab, logFilter, selectedPlayer, logUserFilter, bugStatusFilter)
              }
              aria-label="รีเฟรชข้อมูล"
            >
              <RefreshCw size={16} />
            </button>
            <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Pills (7 main sections; saves accessed directly via ผู้เล่น/แจ้งบัค) */}
        <div className="tm-option-pills" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <BarChart3 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ภาพรวม & สถิติ
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'bugs' ? 'active' : ''}`}
            onClick={() => setTab('bugs')}
          >
            <Bug size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            แจ้งบัค
            {openBugBadgeCount > 0 && (
              <span
                className="tm-badge tm-badge-cinnabar"
                style={{
                  marginLeft: 5,
                  padding: '0.02rem 0.36rem',
                  fontSize: '0.66rem',
                  fontWeight: 800,
                }}
              >
                {openBugBadgeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'players' || tab === 'saves' ? 'active' : ''}`}
            onClick={() => {
              setSelectedPlayer(null);
              setTab('players');
            }}
          >
            <Users size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ผู้เล่น
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'messages' ? 'active' : ''}`}
            onClick={() => setTab('messages')}
          >
            <MessageSquarePlus size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ส่งข้อความ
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
            className={`tm-pill-btn ${tab === 'audit' ? 'active' : ''}`}
            onClick={() => setTab('audit')}
          >
            <History size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Audit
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
          style={{ gap: '0.5rem', overflowY: 'auto', flex: 1, minHeight: 200, paddingRight: '0.15rem' }}
        >
          {loading ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
              กำลังโหลดข้อมูลหลังบ้าน...
            </div>
          ) : tab === 'overview' ? (
            <>
              <div className="tm-action-grid" style={{ gap: '0.5rem' }}>
                <button
                  type="button"
                  className="tm-card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor:
                      (overview?.openBugReports ?? 0) > 0 ? 'var(--danger-border)' : undefined,
                  }}
                  onClick={() => setTab('bugs')}
                >
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                    บัครอตรวจสอบ (คลิกดู)
                  </div>
                  <strong
                    style={{
                      fontSize: '1.4rem',
                      color:
                        (overview?.openBugReports ?? 0) > 0
                          ? 'var(--accent-cinnabar)'
                          : 'var(--accent-jade)',
                    }}
                  >
                    {(overview?.openBugReports ?? 0).toLocaleString('en-US')}
                  </strong>
                </button>
                <button
                  type="button"
                  className="tm-card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor:
                      (overview?.errorsLast24h ?? 0) > 0 ? 'var(--danger-border)' : undefined,
                  }}
                  onClick={() => {
                    setLogFilter('client_error');
                    setLogUserFilter('');
                    setTab('logs');
                  }}
                >
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                    Error 24 ชม. ล่าสุด (คลิกดู)
                  </div>
                  <strong
                    style={{
                      fontSize: '1.4rem',
                      color:
                        (overview?.errorsLast24h ?? 0) > 0
                          ? 'var(--accent-cinnabar)'
                          : 'var(--accent-jade)',
                    }}
                  >
                    {(overview?.errorsLast24h ?? 0).toLocaleString('en-US')}
                  </strong>
                </button>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>ผู้เล่นทั้งหมด</div>
                  <strong style={{ fontSize: '1.4rem' }}>
                    {(overview?.totalPlayers ?? 0).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>ใช้งาน 24 ชม. / 7 วัน</div>
                  <strong style={{ fontSize: '1.4rem' }}>
                    {analytics?.activeLast24h ?? 0} / {analytics?.activeLast7d ?? 0}
                  </strong>
                </div>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>เซฟคลาวด์ / ถังสำรอง</div>
                  <strong style={{ fontSize: '1.25rem' }}>
                    {(overview?.totalSaves ?? 0).toLocaleString('en-US')} /{' '}
                    {(overview?.totalBackups ?? 0).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>Logs รวม / กระดานผู้นำ</div>
                  <strong style={{ fontSize: '1.25rem' }}>
                    {(overview?.totalLogs ?? 0).toLocaleString('en-US')} /{' '}
                    {(overview?.totalLeaderboard ?? 0).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>เริ่มชีวิตใหม่รวม</div>
                  <strong style={{ fontSize: '1.25rem' }}>
                    {(analytics?.totalLifeStarts ?? 0).toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="tm-card">
                  <div className="tm-muted" style={{ fontSize: '0.76rem' }}>อายุเฉลี่ยตอนเสียชีวิต</div>
                  <strong style={{ fontSize: '1.25rem' }}>
                    {analytics?.avgDeathAge ? `${analytics.avgDeathAge} ปี` : '-'}
                  </strong>
                </div>
              </div>

              {analytics && analytics.topDeathCauses.length > 0 && (
                <div className="tm-card tm-stack" style={{ gap: '0.35rem' }}>
                  <strong style={{ fontSize: '0.88rem' }}>สาเหตุการเสียชีวิตยอดฮิต (Top 5)</strong>
                  {analytics.topDeathCauses.map((c) => (
                    <div key={c.cause} className="tm-row-between" style={{ fontSize: '0.82rem' }}>
                      <span>{c.cause}</span>
                      <span className="tm-badge">{c.count} ครั้ง</span>
                    </div>
                  ))}
                </div>
              )}

              {analytics && (
                <div className="tm-card tm-stack" style={{ gap: '0.35rem' }}>
                  <strong style={{ fontSize: '0.88rem' }}>การกระจายขั้นลมปราณในเซฟคลาวด์</strong>
                  {analytics.qiDistribution.map((row) => (
                    <div
                      key={row.realm}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '64px 1fr 38px',
                        gap: '0.5rem',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                      }}
                    >
                      <span>ขั้น {row.realm}</span>
                      <div
                        style={{
                          height: 10,
                          borderRadius: 99,
                          background: 'var(--bg-surface-muted)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${(row.count / maxQiCount) * 100}%`,
                            background: 'linear-gradient(90deg, var(--accent-jade), var(--accent-gold-bright))',
                          }}
                        />
                      </div>
                      <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : tab === 'bugs' ? (
            <>
              <div className="tm-option-pills" style={{ flexWrap: 'wrap' }}>
                {(['all', 'open', 'in_progress', 'resolved', 'wontfix'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`tm-pill-btn ${bugStatusFilter === st ? 'active' : ''}`}
                    onClick={() => setBugStatusFilter(st)}
                  >
                    {st === 'all' ? 'ทั้งหมด' : BUG_STATUS_LABELS[st]}
                  </button>
                ))}
              </div>

              <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1.4, minWidth: 160 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      opacity: 0.6,
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    type="text"
                    className="tm-input"
                    style={{ paddingLeft: 30 }}
                    placeholder="ค้นหาหัวข้อ อาการ ผู้แจ้ง เวอร์ชัน..."
                    value={bugSearch}
                    onChange={(e) => setBugSearch(e.target.value)}
                  />
                </div>
                <select
                  className="tm-select"
                  style={{ flex: 1, minWidth: 135 }}
                  value={bugCategoryFilter}
                  onChange={(e) => setBugCategoryFilter(e.target.value as BugReportCategory | 'all')}
                >
                  <option value="all">ทุกหมวดหมู่</option>
                  {(Object.keys(BUG_CATEGORY_LABELS) as BugReportCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {BUG_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
                แสดง {filteredBugs.length} จาก {bugReports.length} รายการ
              </div>

              {filteredBugs.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center', padding: '1.2rem' }}>
                  ไม่พบรายงานบัคในเงื่อนไขที่เลือก
                </div>
              ) : (
                filteredBugs.map((r) => {
                  const reporterName = playerNameById.get(r.user_id ?? '') ?? r.reporter_name;
                  const diag = parseDiagSnapshot(r.diagnostics);
                  const isDiagOpen = expandedDiagId === r.id;
                  const isRawDiagOpen = expandedRawDiagId === r.id;
                  const isEditing = editingBugId === r.id;

                  return (
                    <div
                      key={r.id}
                      className="tm-card tm-stack"
                      style={{
                        gap: '0.42rem',
                        borderColor:
                          r.status === 'open' && (r.severity === 'critical' || r.severity === 'high')
                            ? 'var(--danger-border)'
                            : undefined,
                      }}
                    >
                      <div className="tm-row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.9rem' }}>{r.title}</strong>
                        <div className="tm-row" style={{ gap: '0.28rem', flexWrap: 'wrap' }}>
                          <span className={`tm-badge ${bugStatusBadgeClass(r.status)}`}>
                            {BUG_STATUS_LABELS[r.status] ?? r.status}
                          </span>
                          <span className={`tm-badge ${bugSeverityBadgeClass(r.severity)}`}>
                            {BUG_SEVERITY_LABELS[r.severity] ?? r.severity}
                          </span>
                          <span className="tm-badge">{BUG_CATEGORY_LABELS[r.category] ?? r.category}</span>
                        </div>
                      </div>

                      <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                        ผู้แจ้ง: <strong>{reporterName}</strong> · เวอร์ชัน {r.app_version} ·{' '}
                        {fmtDate(r.created_at)}
                        {r.resolved_at ? ` · ปิดเคส ${fmtDate(r.resolved_at)}` : ''}
                      </div>

                      <div style={{ fontSize: '0.82rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {r.description}
                      </div>

                      {r.steps_to_reproduce && (
                        <div
                          style={{
                            fontSize: '0.77rem',
                            lineHeight: 1.45,
                            background: 'var(--bg-surface-muted)',
                            padding: '0.42rem 0.55rem',
                            borderRadius: 8,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          <strong style={{ display: 'block', marginBottom: 2 }}>ขั้นตอนที่ทำให้เกิดซ้ำ:</strong>
                          {r.steps_to_reproduce}
                        </div>
                      )}

                      {r.admin_note && !isEditing && (
                        <div
                          className="tm-card"
                          style={{
                            padding: '0.42rem 0.55rem',
                            borderColor: 'var(--border-gold)',
                            background: 'var(--accent-gold-soft)',
                            fontSize: '0.77rem',
                          }}
                        >
                          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={13} color="var(--accent-jade)" />
                            หมายเหตุ/คำตอบแอดมิน:
                          </strong>{' '}
                          {r.admin_note}
                        </div>
                      )}

                      {/* Diagnostics Viewer */}
                      {diag && (
                        <div>
                          <button
                            type="button"
                            className="tm-btn tm-btn-sm tm-btn-ghost"
                            style={{ padding: '0.15rem 0.4rem', fontSize: '0.74rem' }}
                            onClick={() => setExpandedDiagId(isDiagOpen ? null : r.id)}
                          >
                            {isDiagOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            <span>
                              ข้อมูลวินิจฉัย ({diag.deviceType ?? '-'} · {diag.viewport ?? '-'} ·{' '}
                              {diag.recentClientErrors?.length ?? 0} Error ·{' '}
                              {diag.recentLogs?.length ?? 0} บันทึก)
                            </span>
                          </button>

                          {isDiagOpen && (
                            <div
                              className="tm-stack"
                              style={{
                                gap: '0.35rem',
                                marginTop: '0.35rem',
                                background: 'var(--bg-surface-muted)',
                                padding: '0.5rem 0.6rem',
                                borderRadius: 8,
                                fontSize: '0.74rem',
                              }}
                            >
                              <div>
                                <strong>ระบบ:</strong> หน้าจอ {diag.screen ?? '-'} · ธีม {diag.theme ?? '-'} ·{' '}
                                {diag.deviceType ?? '-'} ({diag.viewport ?? '-'}, DPR {diag.dpr ?? 1}) ·{' '}
                                {diag.online ? 'ออนไลน์' : 'ออฟไลน์'}
                              </div>
                              {diag.saveSummary && (
                                <div>
                                  <strong>ตัวละคร:</strong> {diag.saveSummary.fullName} · รุ่น{' '}
                                  {diag.saveSummary.generation} · อายุ {diag.saveSummary.age} ปี · ระยะ{' '}
                                  {diag.saveSummary.phase} · เงิน{' '}
                                  {formatCurrency(diag.saveSummary.silver, { compact: true })} · ขั้นลมปราณ{' '}
                                  {diag.saveSummary.qiRealm}
                                  {diag.saveSummary.imprisoned ? ' · อยู่ในคุก' : ''}
                                </div>
                              )}
                              {diag.recentClientErrors && diag.recentClientErrors.length > 0 && (
                                <div className="tm-stack" style={{ gap: '0.2rem' }}>
                                  <strong style={{ color: 'var(--accent-cinnabar)' }}>
                                    Client Errors ล่าสุด ({diag.recentClientErrors.length}):
                                  </strong>
                                  {diag.recentClientErrors.map((err, i) => (
                                    <div
                                      key={i}
                                      style={{
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: '0.68rem',
                                        padding: '0.25rem 0.35rem',
                                        borderRadius: 6,
                                        background: 'var(--danger-bg)',
                                      }}
                                    >
                                      [{err.kind}] {err.message}
                                      {err.source ? ` (${err.source}:${err.line ?? 0})` : ''}
                                    </div>
                                  ))}
                                </div>
                              )}
                              {diag.recentLogs && diag.recentLogs.length > 0 && (
                                <div className="tm-stack" style={{ gap: '0.16rem' }}>
                                  <strong>บันทึกล่าสุดในเกม ({diag.recentLogs.length}):</strong>
                                  {diag.recentLogs.map((l, i) => (
                                    <div key={i} className="tm-muted" style={{ fontSize: '0.71rem' }}>
                                      • อายุ {l.age} ปี [{l.title}]: {l.text}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <button
                                type="button"
                                className="tm-btn tm-btn-sm tm-btn-ghost"
                                style={{ alignSelf: 'flex-start', padding: '0.1rem 0.35rem', fontSize: '0.7rem' }}
                                onClick={() => setExpandedRawDiagId(isRawDiagOpen ? null : r.id)}
                              >
                                {isRawDiagOpen ? 'ซ่อน JSON ดิบ' : 'ดู JSON ดิบ'}
                              </button>
                              {isRawDiagOpen && (
                                <pre
                                  style={{
                                    margin: 0,
                                    fontSize: '0.66rem',
                                    fontFamily: 'var(--font-mono)',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    maxHeight: 160,
                                    overflowY: 'auto',
                                  }}
                                >
                                  {JSON.stringify(r.diagnostics, null, 2)}
                                </pre>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-primary"
                          onClick={() => openBugTriage(r)}
                        >
                          <Edit3 size={13} />
                          <span>{isEditing ? 'ปิดฟอร์มจัดการ' : 'จัดการ / ตอบกลับ'}</span>
                        </button>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-gold"
                          onClick={() => void handleCopyBugMd(r)}
                        >
                          <Copy size={13} />
                          <span>คัดลอก (.md)</span>
                        </button>
                        {r.user_id && (
                          <>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              onClick={() => {
                                const found = playerById.get(r.user_id!);
                                setSelectedPlayer(
                                  found ?? {
                                    id: r.user_id!,
                                    display_name: reporterName,
                                    avatar_url: null,
                                    is_admin: false,
                                    last_seen_at: r.created_at,
                                    created_at: r.created_at,
                                    updated_at: r.updated_at,
                                  },
                                );
                                setTab('saves');
                              }}
                            >
                              <Database size={13} />
                              <span>ดูเซฟผู้แจ้ง</span>
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              onClick={() => {
                                setLogFilter('all');
                                setLogUserFilter(r.user_id!);
                                setTab('logs');
                              }}
                            >
                              <Activity size={13} />
                              <span>ดู Logs ผู้แจ้ง</span>
                            </button>
                          </>
                        )}
                        {confirmDeleteBugId === r.id ? (
                          <>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm tm-btn-danger"
                              onClick={() => void handleDeleteBugReport(r)}
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              onClick={() => setConfirmDeleteBugId(null)}
                            >
                              ยกเลิก
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="tm-btn tm-btn-sm tm-btn-danger"
                            onClick={() => setConfirmDeleteBugId(r.id)}
                          >
                            <Trash2 size={13} />
                            <span>ลบ</span>
                          </button>
                        )}
                      </div>

                      {/* Inline Triage Form */}
                      {isEditing && (
                        <div
                          className="tm-card tm-stack"
                          style={{
                            gap: '0.45rem',
                            borderColor: 'var(--border-gold)',
                            padding: '0.6rem 0.7rem',
                          }}
                        >
                          <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                            <label style={{ fontSize: '0.76rem', flex: 1, minWidth: 140 }}>
                              เปลี่ยนสถานะ
                              <select
                                className="tm-select"
                                value={bugDraftStatus}
                                onChange={(e) => setBugDraftStatus(e.target.value as BugReportStatus)}
                              >
                                {(Object.keys(BUG_STATUS_LABELS) as BugReportStatus[]).map((st) => (
                                  <option key={st} value={st}>
                                    {BUG_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <label style={{ fontSize: '0.76rem' }}>
                            คำตอบ / หมายเหตุถึงผู้แจ้ง (ผู้เล่นเห็นในหน้าประวัติแจ้งบัค)
                            <textarea
                              className="tm-input"
                              rows={2}
                              maxLength={1000}
                              placeholder="เช่น แก้ไขเรียบร้อยแล้วในเวอร์ชันถัดไป ขอบคุณที่แจ้งครับ!"
                              value={bugDraftNote}
                              onChange={(e) => setBugDraftNote(e.target.value)}
                            />
                          </label>
                          {r.user_id && (
                            <label className="tm-row" style={{ gap: '0.4rem', fontSize: '0.76rem', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={bugNotifyPlayer}
                                onChange={(e) => setBugNotifyPlayer(e.target.checked)}
                              />
                              <span>ส่งแจ้งเตือนผลการตรวจเข้าบันทึกชะตาชีวิตผู้แจ้งด้วย</span>
                            </label>
                          )}
                          <div className="tm-row" style={{ gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              style={{ flex: 1 }}
                              onClick={() => setEditingBugId(null)}
                            >
                              ยกเลิก
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm tm-btn-primary"
                              style={{ flex: 1.4 }}
                              disabled={savingBugId === r.id}
                              onClick={() => void handleSaveBugTriage(r)}
                            >
                              <Save size={13} />
                              <span>{savingBugId === r.id ? 'กำลังบันทึก...' : 'บันทึกสถานะ'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </>
          ) : tab === 'players' ? (
            <>
              <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      opacity: 0.6,
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    type="text"
                    className="tm-input"
                    style={{ paddingLeft: 30 }}
                    placeholder="ค้นหาชื่อผู้เล่น หรือ User ID..."
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                  />
                </div>
                <div className="tm-option-pills">
                  <button
                    type="button"
                    className={`tm-pill-btn ${playerFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setPlayerFilter('all')}
                  >
                    ทั้งหมด ({players.length})
                  </button>
                  <button
                    type="button"
                    className={`tm-pill-btn ${playerFilter === 'active24h' ? 'active' : ''}`}
                    onClick={() => setPlayerFilter('active24h')}
                  >
                    ออนไลน์ 24 ชม.
                  </button>
                  <button
                    type="button"
                    className={`tm-pill-btn ${playerFilter === 'admin' ? 'active' : ''}`}
                    onClick={() => setPlayerFilter('admin')}
                  >
                    Admin
                  </button>
                </div>
              </div>

              {filteredPlayers.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
                  ไม่พบผู้เล่นที่ตรงกับคำค้นหา
                </div>
              ) : (
                filteredPlayers.map((p) => (
                  <div key={p.id} className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
                    <div className="tm-row" style={{ gap: '0.55rem', alignItems: 'center' }}>
                      {p.avatar_url && (
                        <img
                          src={p.avatar_url}
                          alt={p.display_name}
                          width={38}
                          height={38}
                          referrerPolicy="no-referrer"
                          style={{ borderRadius: '999px', objectFit: 'cover', flexShrink: 0 }}
                        />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.9rem' }}>{p.display_name}</strong>
                          {p.is_admin && <span className="tm-badge tm-badge-cinnabar">Admin</span>}
                        </div>
                        <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                          ล่าสุด: {fmtDate(p.last_seen_at)} · สมัคร: {fmtDate(p.created_at)}
                        </div>
                        <div className="tm-muted" style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}>
                          {p.id}
                        </div>
                      </div>
                    </div>
                    <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-primary"
                        onClick={() => {
                          setSelectedPlayer(p);
                          setTab('saves');
                        }}
                      >
                        <Database size={13} />
                        <span>ดู/แก้เซฟ</span>
                      </button>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm"
                        onClick={() => {
                          setLogFilter('all');
                          setLogUserFilter(p.id);
                          setTab('logs');
                        }}
                      >
                        <Activity size={13} />
                        <span>ดู Logs</span>
                      </button>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-gold"
                        onClick={() => {
                          setMsgTargetId(p.id);
                          setTab('messages');
                        }}
                      >
                        <Send size={13} />
                        <span>ส่งข้อความเข้าบันทึก</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          ) : tab === 'saves' ? (
            <>
              {selectedPlayer && (
                <div className="tm-card tm-row-between" style={{ borderColor: 'var(--border-gold)', padding: '0.5rem 0.7rem' }}>
                  <span style={{ fontSize: '0.84rem' }}>
                    กำลังดูเซฟของ: <strong>{selectedPlayer.display_name}</strong>
                  </span>
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm"
                    onClick={() => {
                      setSelectedPlayer(null);
                      setTab('players');
                    }}
                  >
                    ← กลับรายชื่อผู้เล่น
                  </button>
                </div>
              )}
              {saves.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
                  {selectedPlayer ? 'ผู้เล่นนี้ยังไม่ได้อัปโหลดเซฟขึ้นคลาวด์' : 'ยังไม่มีเซฟบนคลาวด์'}
                </div>
              ) : (
                saves.map((s) => (
                  <div key={s.id} className="tm-card">
                    <div className="tm-row-between">
                      <strong style={{ fontSize: '0.88rem' }}>
                        ช่อง {s.slot} · {s.summary?.fullName ?? 'ไม่ทราบชื่อ'}
                      </strong>
                      <span className="tm-badge tm-badge-gold">รุ่น {s.summary?.generation ?? 1}</span>
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.76rem', marginTop: '0.2rem' }}>
                      ผู้เล่น: <strong>{playerNameById.get(s.user_id) ?? s.user_id.slice(0, 12)}</strong> · อายุ{' '}
                      {s.summary?.age ?? 0} ปี ·{' '}
                      {formatCurrency(s.summary?.silver ?? 0, { compact: true })} · ขั้นลมปราณ{' '}
                      {s.summary?.qiRealm ?? 0} · {fmtDate(s.updated_at)}
                    </div>
                    <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.42rem', flexWrap: 'wrap' }}>
                      <button type="button" className="tm-btn tm-btn-sm tm-btn-primary" onClick={() => void openSaveEditor(s)}>
                        <Edit3 size={13} />
                        <span>ดู/แก้ไข & แทรกบันทึก</span>
                      </button>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm"
                        onClick={async () => {
                          const res = await fetchAdminSavePayload(s.id);
                          if (res.ok && res.payload) {
                            triggerJsonDownload(
                              `admin-save-${s.user_id.slice(0, 8)}-slot${s.slot}.json`,
                              JSON.stringify(res.payload, null, 2),
                            );
                            onToast('ดาวน์โหลดไฟล์เซฟ JSON แล้ว', 'good');
                          } else {
                            onToast(res.error ?? 'ดาวน์โหลดไม่สำเร็จ', 'bad');
                          }
                        }}
                      >
                        <Download size={13} />
                        <span>โหลด JSON</span>
                      </button>
                      <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={() => void handleDeleteSave(s)}>
                        <Trash2 size={13} />
                        <span>ลบ</span>
                      </button>
                    </div>
                  </div>
                ))
              )}

              {/* Server-Side Rolling Backups Panel */}
              <div className="tm-card tm-stack" style={{ gap: '0.45rem', marginTop: '0.4rem', borderColor: 'var(--border-gold)' }}>
                <div className="tm-row-between">
                  <strong style={{ fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <History size={15} color="var(--accent-gold)" />
                    <span>ถังสำรองอัตโนมัติ (Server Backups)</span>
                  </strong>
                  <span className="tm-badge tm-badge-gold">{backups.length} รายการ</span>
                </div>
                {backups.length === 0 ? (
                  <div className="tm-muted" style={{ fontSize: '0.78rem', textAlign: 'center', padding: '0.35rem 0' }}>
                    ยังไม่มีไฟล์สำรองอัตโนมัติ
                  </div>
                ) : (
                  backups.map((b) => (
                    <div key={b.id} className="tm-card" style={{ padding: '0.52rem 0.65rem' }}>
                      <div className="tm-row-between">
                        <strong style={{ fontSize: '0.84rem' }}>
                          ช่อง {b.slot} · {b.summary?.fullName ?? 'ไม่ระบุชื่อ'}
                        </strong>
                        <div className="tm-row" style={{ gap: '0.28rem' }}>
                          <span className="tm-badge tm-badge-gold">รุ่น {b.summary?.generation ?? 1}</span>
                          <span className="tm-badge">{formatBackupReasonTh(b.reason)}</span>
                        </div>
                      </div>
                      <div className="tm-muted" style={{ fontSize: '0.73rem', marginTop: '0.18rem' }}>
                        ผู้เล่น: <strong>{playerNameById.get(b.user_id) ?? b.user_id.slice(0, 12)}</strong> · อายุ{' '}
                        {b.summary?.age ?? 0} ปี · {formatCurrency(b.summary?.silver ?? 0, { compact: true })} ·{' '}
                        {fmtDate(b.backed_up_at)}
                      </div>
                      <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.38rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-primary"
                          disabled={restoringBackupId === b.id}
                          onClick={() => setPendingRestoreBackup(b)}
                        >
                          <RotateCcw size={13} />
                          <span>{restoringBackupId === b.id ? 'กำลังกู้...' : 'กู้คืนให้ผู้เล่น'}</span>
                        </button>
                        <button
                          type="button"
                          className="tm-btn tm-btn-sm tm-btn-danger"
                          onClick={() => void handleDeleteBackup(b)}
                        >
                          <Trash2 size={13} />
                          <span>ลบถาวร</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {pendingRestoreBackup &&
                createPortal(
                  <div
                    className="tm-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-label="ยืนยันกู้คืนไฟล์สำรองให้ผู้เล่น"
                    onClick={() => setPendingRestoreBackup(null)}
                    style={{ zIndex: 260 }}
                  >
                    <div
                      className="tm-modal-panel anim-ink-reveal"
                      onClick={(e) => e.stopPropagation()}
                      style={{ maxWidth: 420 }}
                    >
                      <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.02rem' }}>
                        ยืนยันกู้คืนเซฟให้ผู้เล่น?
                      </h3>
                      <p className="tm-muted" style={{ margin: '0 0 0.8rem', fontSize: '0.82rem', lineHeight: 1.55 }}>
                        กู้คืน <strong>{pendingRestoreBackup.summary?.fullName ?? 'ไม่ระบุชื่อ'}</strong> (รุ่น{' '}
                        {pendingRestoreBackup.summary?.generation ?? 1} · อายุ {pendingRestoreBackup.summary?.age ?? 0} ปี) ของผู้เล่น{' '}
                        <strong>
                          {playerNameById.get(pendingRestoreBackup.user_id) ?? pendingRestoreBackup.user_id.slice(0, 12)}
                        </strong>{' '}
                        กลับไปที่ <strong>ช่อง {pendingRestoreBackup.slot}</strong> (เซฟเดิมในช่องนั้นจะถูกย้ายเข้าถังสำรองอัตโนมัติ)
                      </p>
                      <div className="tm-row" style={{ gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="tm-btn"
                          style={{ flex: 1 }}
                          onClick={() => setPendingRestoreBackup(null)}
                        >
                          ยกเลิก
                        </button>
                        <button
                          type="button"
                          className="tm-btn tm-btn-primary"
                          style={{ flex: 1 }}
                          disabled={restoringBackupId === pendingRestoreBackup.id}
                          onClick={() => void handleRestoreBackup(pendingRestoreBackup)}
                        >
                          ยืนยันกู้คืน
                        </button>
                      </div>
                    </div>
                  </div>,
                  document.body,
                )}
            </>
          ) : tab === 'messages' ? (
            <>
              <div className="tm-card tm-stack" style={{ gap: '0.5rem', borderColor: 'var(--border-gold)' }}>
                <strong style={{ fontSize: '0.92rem' }}>ส่งข้อความ / ของขวัญเข้า "บันทึกชะตาชีวิต"</strong>
                <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                  ส่งถึงผู้เล่นได้ทันทีแม้ยังไม่ได้เซฟขึ้นคลาวด์ ข้อความจะเด้งเข้าบันทึกชีวิตพร้อมของขวัญครั้งเดียวอัตโนมัติ
                </div>
                <select className="tm-select" value={msgTargetId} onChange={(e) => setMsgTargetId(e.target.value)}>
                  <option value="__ALL__">ประกาศถึงผู้เล่นทุกคน (Broadcast)</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      เฉพาะ: {p.display_name} {p.is_admin ? '(Admin)' : ''}
                    </option>
                  ))}
                </select>
                <div className="tm-row" style={{ gap: '0.4rem' }}>
                  <input
                    className="tm-input"
                    maxLength={80}
                    placeholder="หัวข้อ (เช่น สารจากสวรรค์)"
                    value={msgTitle}
                    onChange={(e) => setMsgTitle(e.target.value)}
                    style={{ flex: 2 }}
                  />
                  <select
                    className="tm-select"
                    value={msgTone}
                    onChange={(e) => setMsgTone(e.target.value as AdminMessageRow['tone'])}
                    style={{ flex: 1 }}
                  >
                    <option value="gold">สีทอง</option>
                    <option value="good">สีเขียว</option>
                    <option value="neutral">ปกติ</option>
                    <option value="bad">สีส้ม</option>
                    <option value="danger">สีแดง</option>
                  </select>
                </div>
                <textarea
                  className="tm-input"
                  rows={3}
                  maxLength={600}
                  placeholder="พิมพ์ข้อความที่จะปรากฏในบันทึกชะตาชีวิตของผู้เล่น..."
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.74rem' }}>
                    ของขวัญ: ทอง
                    <input
                      type="number"
                      className="tm-input"
                      min={0}
                      value={msgGiftGold}
                      onChange={(e) => setMsgGiftGold(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </label>
                  <label style={{ fontSize: '0.74rem' }}>
                    เงิน (ตำลึงเงิน)
                    <input
                      type="number"
                      className="tm-input"
                      min={0}
                      value={msgGiftSilverTael}
                      onChange={(e) => setMsgGiftSilverTael(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </label>
                  <label style={{ fontSize: '0.74rem' }}>
                    อีแปะ
                    <input
                      type="number"
                      className="tm-input"
                      min={0}
                      value={msgGiftCash}
                      onChange={(e) => setMsgGiftCash(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </label>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                  รวมของขวัญเงิน: <strong>{formatCurrency(toCash(msgGiftGold, msgGiftSilverTael, msgGiftCash))}</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.74rem' }}>
                    +สุขภาพ
                    <input
                      type="number"
                      className="tm-input"
                      min={0}
                      max={100}
                      value={msgGiftHealth}
                      onChange={(e) => setMsgGiftHealth(Number(e.target.value) || 0)}
                    />
                  </label>
                  <label style={{ fontSize: '0.74rem' }}>
                    +ความสุข
                    <input
                      type="number"
                      className="tm-input"
                      min={0}
                      max={100}
                      value={msgGiftMind}
                      onChange={(e) => setMsgGiftMind(Number(e.target.value) || 0)}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  disabled={sendingMsg}
                  onClick={() => void handleSendMessage()}
                >
                  <Send size={15} />
                  <span>{sendingMsg ? 'กำลังส่ง...' : 'ส่งข้อความเข้าบันทึกชะตาชีวิต'}</span>
                </button>
              </div>

              <strong style={{ fontSize: '0.86rem', marginTop: '0.2rem' }}>ประวัติข้อความที่ส่ง ({messages.length})</strong>
              {messages.map((m) => (
                <div key={m.id} className="tm-card tm-stack" style={{ gap: '0.25rem', padding: '0.55rem 0.7rem' }}>
                  <div className="tm-row-between">
                    <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem' }}>{m.title}</strong>
                      <span className="tm-badge tm-badge-gold">
                        {m.recipient_id
                          ? `ถึง: ${playerNameById.get(m.recipient_id) ?? m.recipient_id.slice(0, 8)}`
                          : 'ประกาศทุกคน'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      onClick={async () => {
                        const res = await deleteAdminMessage(profile.id, profile.display_name, m.id);
                        if (res.ok) {
                          onToast('ลบข้อความแล้ว', 'good');
                          void loadActiveTab('messages', logFilter, selectedPlayer, logUserFilter, bugStatusFilter);
                        }
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.8rem' }}>{m.body}</div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    {fmtDate(m.created_at)}
                    {m.gift_silver > 0 ? ` · ${formatCurrency(m.gift_silver)}` : ''}
                    {m.gift_health > 0 ? ` · สุขภาพ +${m.gift_health}` : ''}
                    {m.gift_mind > 0 ? ` · ความสุข +${m.gift_mind}` : ''}
                  </div>
                </div>
              ))}
            </>
          ) : tab === 'logs' ? (
            <>
              <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <select
                  className="tm-select"
                  value={logFilter}
                  onChange={(e) => setLogFilter(e.target.value as GameLogEventType | 'all')}
                  style={{ flex: 1, minWidth: 135 }}
                >
                  {(Object.keys(EVENT_TYPE_LABELS) as Array<GameLogEventType | 'all'>).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
                <select
                  className="tm-select"
                  value={logUserFilter}
                  onChange={(e) => setLogUserFilter(e.target.value)}
                  style={{ flex: 1, minWidth: 145 }}
                >
                  <option value="">ผู้เล่นทุกคน</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 160 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      opacity: 0.6,
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    type="text"
                    className="tm-input"
                    style={{ paddingLeft: 30 }}
                    placeholder="ค้นหาข้อความ Error / ชื่อตัวละคร / รายละเอียด..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-gold"
                  disabled={filteredLogs.length === 0}
                  onClick={handleExportFilteredLogs}
                >
                  <Download size={13} />
                  <span>ส่งออก JSON</span>
                </button>
              </div>

              <div className="tm-row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <span className="tm-muted" style={{ fontSize: '0.75rem' }}>
                  แสดง {filteredLogs.length} จาก {logs.length} รายการล่าสุด
                </span>
                {pendingCleanDays ? (
                  <div className="tm-row" style={{ gap: '0.3rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.74rem', color: 'var(--accent-cinnabar)', fontWeight: 700 }}>
                      ยืนยันล้างเกิน {pendingCleanDays} วัน?
                    </span>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      onClick={() => void handleCleanOldLogs(pendingCleanDays)}
                    >
                      ยืนยันลบ
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      onClick={() => setPendingCleanDays(null)}
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <div className="tm-row" style={{ gap: '0.3rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      onClick={() => setPendingCleanDays(30)}
                    >
                      <Trash2 size={12} />
                      <span>ล้างเกิน 30 วัน</span>
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      onClick={() => setPendingCleanDays(7)}
                    >
                      <span>เกิน 7 วัน</span>
                    </button>
                  </div>
                )}
              </div>

              {filteredLogs.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
                  ไม่พบบันทึกในเงื่อนไขที่เลือก
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const isOpen = expandedLogId === log.id;
                  const pName = log.user_id
                    ? playerNameById.get(log.user_id) ?? log.user_id.slice(0, 10)
                    : 'ไม่ระบุ';
                  return (
                    <div key={log.id} className="tm-card tm-stack" style={{ gap: '0.28rem', padding: '0.52rem 0.65rem' }}>
                      <div className="tm-row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                        <div className="tm-row" style={{ gap: '0.3rem', flexWrap: 'wrap' }}>
                          <span
                            className={`tm-badge ${
                              log.event_type === 'client_error' || log.event_type === 'bug_report'
                                ? 'tm-badge-cinnabar'
                                : 'tm-badge-gold'
                            }`}
                          >
                            {EVENT_TYPE_LABELS[log.event_type] ?? log.event_type}
                          </span>
                          <strong style={{ fontSize: '0.78rem' }}>{pName}</strong>
                        </div>
                        <span className="tm-muted" style={{ fontSize: '0.72rem' }}>{fmtDate(log.created_at)}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', lineHeight: 1.42 }}>{summarizeLogRow(log)}</div>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-ghost"
                        style={{ alignSelf: 'flex-start', padding: '0.08rem 0.35rem', fontSize: '0.7rem' }}
                        onClick={() => setExpandedLogId(isOpen ? null : log.id)}
                      >
                        {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        <span>{isOpen ? 'ซ่อนรายละเอียด JSON' : 'ดูรายละเอียด JSON'}</span>
                      </button>
                      {isOpen && (
                        <pre
                          style={{
                            margin: 0,
                            fontSize: '0.7rem',
                            fontFamily: 'var(--font-mono)',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            maxHeight: 150,
                            overflowY: 'auto',
                            background: 'var(--bg-surface-muted)',
                            padding: '0.35rem 0.45rem',
                            borderRadius: 6,
                          }}
                        >
                          {JSON.stringify(log.meta ?? {}, null, 2)}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </>
          ) : tab === 'audit' ? (
            <>
              <div className="tm-row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                <select
                  className="tm-select"
                  style={{ flex: 1, minWidth: 160 }}
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                >
                  <option value="all">ทุกการกระทำของแอดมิน ({auditLogs.length})</option>
                  {Object.keys(AUDIT_LABELS).map((k) => (
                    <option key={k} value={k}>
                      {AUDIT_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              {filteredAuditLogs.length === 0 ? (
                <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
                  ยังไม่มีประวัติการทำงานของแอดมินในหมวดนี้
                </div>
              ) : (
                filteredAuditLogs.map((a) => (
                  <div key={a.id} className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
                    <div className="tm-row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                      <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                        <span className="tm-badge tm-badge-cinnabar">{AUDIT_LABELS[a.action] ?? a.action}</span>
                        <strong style={{ fontSize: '0.78rem' }}>{a.admin_name}</strong>
                        {a.target_user_id && (
                          <span className="tm-badge">
                            เป้าหมาย: {playerNameById.get(a.target_user_id) ?? a.target_user_id.slice(0, 8)}
                          </span>
                        )}
                      </div>
                      <span className="tm-muted" style={{ fontSize: '0.72rem' }}>{fmtDate(a.created_at)}</span>
                    </div>
                    <pre
                      style={{
                        margin: '0.3rem 0 0',
                        fontSize: '0.7rem',
                        fontFamily: 'var(--font-mono)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        background: 'var(--bg-surface-muted)',
                        padding: '0.32rem 0.45rem',
                        borderRadius: 6,
                      }}
                    >
                      {JSON.stringify(a.details ?? {}, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </>
          ) : board.length === 0 ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>ยังไม่มีรายการบนกระดานผู้นำ</div>
          ) : (
            board.map((entry, idx) => (
              <div
                key={entry.id}
                className="tm-card tm-row-between"
                style={{ gap: '0.5rem', opacity: entry.is_hidden ? 0.68 : 1 }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.84rem' }}>
                      #{idx + 1} · {entry.full_name} ({entry.score.toLocaleString('en-US')})
                    </strong>
                    {entry.is_hidden && <span className="tm-badge tm-badge-cinnabar">ซ่อนอยู่</span>}
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                    ผู้เล่น: {entry.player_display_name} · รุ่น {entry.generation} ·{' '}
                    {formatCurrency(entry.final_wealth, { compact: true })}
                  </div>
                </div>
                <div className="tm-row" style={{ gap: '0.3rem' }}>
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm"
                    onClick={() => void handleToggleHide(entry)}
                    title={entry.is_hidden ? 'เลิกซ่อน' : 'ซ่อนจากกระดาน'}
                  >
                    {entry.is_hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-danger"
                    onClick={() => void handleDeleteBoardEntry(entry)}
                    aria-label="ลบรายการกระดาน"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Save Inspector / Quick Editor / Direct Log Injection Modal (Portal escapes parent transform) */}
        {editingSave &&
          createPortal(
            <div
              className="tm-modal-backdrop"
              role="dialog"
              aria-modal="true"
              onClick={() => setEditingSave(null)}
              style={{ zIndex: 130 }}
            >
              <div
                className="tm-modal-panel tm-modal-panel-wide"
                onClick={(e) => e.stopPropagation()}
                style={{ maxHeight: '90dvh', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
              >
                <div className="tm-row-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.02rem' }}>
                      แก้ไขเซฟช่อง {editingSave.slot} · {editingSave.summary?.fullName}
                    </h3>
                    <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                      ทุกการแก้ไขจะถูกบันทึกลง Audit Log อัตโนมัติ
                    </div>
                  </div>
                  <button type="button" className="tm-icon-btn" onClick={() => setEditingSave(null)}>
                    <X size={17} />
                  </button>
                </div>

                <div className="tm-option-pills">
                  <button
                    type="button"
                    className={`tm-pill-btn ${editTab === 'quick' ? 'active' : ''}`}
                    onClick={() => setEditTab('quick')}
                  >
                    แก้ไขด่วน (Quick Edit)
                  </button>
                  <button
                    type="button"
                    className={`tm-pill-btn ${editTab === 'log' ? 'active' : ''}`}
                    onClick={() => setEditTab('log')}
                  >
                    แทรกข้อความในบันทึก
                  </button>
                  <button
                    type="button"
                    className={`tm-pill-btn ${editTab === 'json' ? 'active' : ''}`}
                    onClick={() => setEditTab('json')}
                  >
                    แก้ไข JSON เต็ม
                  </button>
                </div>

                <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.15rem' }}>
                  {editTab === 'quick' ? (
                    <div className="tm-stack" style={{ gap: '0.55rem' }}>
                      <div
                        className="tm-card tm-stack"
                        style={{ gap: '0.4rem', padding: '0.65rem 0.75rem', borderColor: 'var(--border-gold)' }}
                      >
                        <div className="tm-row-between" style={{ flexWrap: 'wrap', gap: '0.25rem' }}>
                          <strong style={{ fontSize: '0.84rem' }}>เงินในตัว (แยกหน่วย)</strong>
                          <span className="tm-muted" style={{ fontSize: '0.74rem', fontVariantNumeric: 'tabular-nums' }}>
                            รวม: {formatCurrency(toCash(quickForm.gold, quickForm.silverTael, quickForm.cash))}
                          </span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
                          <label style={{ fontSize: '0.76rem' }}>
                            ตำลึงทอง
                            <input
                              type="number"
                              min={0}
                              className="tm-input"
                              value={quickForm.gold}
                              onChange={(e) =>
                                setQuickForm((f) => ({ ...f, gold: Math.max(0, Number(e.target.value) || 0) }))
                              }
                            />
                          </label>
                          <label style={{ fontSize: '0.76rem' }}>
                            ตำลึงเงิน
                            <input
                              type="number"
                              min={0}
                              className="tm-input"
                              value={quickForm.silverTael}
                              onChange={(e) =>
                                setQuickForm((f) => ({ ...f, silverTael: Math.max(0, Number(e.target.value) || 0) }))
                              }
                            />
                          </label>
                          <label style={{ fontSize: '0.76rem' }}>
                            อีแปะ
                            <input
                              type="number"
                              min={0}
                              className="tm-input"
                              value={quickForm.cash}
                              onChange={(e) =>
                                setQuickForm((f) => ({ ...f, cash: Math.max(0, Number(e.target.value) || 0) }))
                              }
                            />
                          </label>
                        </div>
                        <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                          1 ตำลึงทอง = 10 ตำลึงเงิน · 1 ตำลึงเงิน = 1,000 อีแปะ
                        </div>
                      </div>

                      <div className="tm-action-grid" style={{ gap: '0.45rem' }}>
                        <label style={{ fontSize: '0.78rem' }}>
                          ขั้นลมปราณ (0–5)
                          <input
                            type="number"
                            min={0}
                            max={5}
                            className="tm-input"
                            value={quickForm.qiRealm}
                            onChange={(e) => setQuickForm((f) => ({ ...f, qiRealm: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          สุขภาพ (0–100)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="tm-input"
                            value={quickForm.health}
                            onChange={(e) => setQuickForm((f) => ({ ...f, health: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          ความสุข (0–100)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="tm-input"
                            value={quickForm.mind}
                            onChange={(e) => setQuickForm((f) => ({ ...f, mind: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          ปัญญา (0–100)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="tm-input"
                            value={quickForm.intellect}
                            onChange={(e) => setQuickForm((f) => ({ ...f, intellect: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          เสน่ห์ (0–100)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="tm-input"
                            value={quickForm.charisma}
                            onChange={(e) => setQuickForm((f) => ({ ...f, charisma: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          วรยุทธ์ (0–100)
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="tm-input"
                            value={quickForm.martial}
                            onChange={(e) => setQuickForm((f) => ({ ...f, martial: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem' }}>
                          ชื่อเสียง (-100 ถึง 100)
                          <input
                            type="number"
                            min={-100}
                            max={100}
                            className="tm-input"
                            value={quickForm.reputation}
                            onChange={(e) => setQuickForm((f) => ({ ...f, reputation: Number(e.target.value) }))}
                          />
                        </label>
                        <label style={{ fontSize: '0.78rem', gridColumn: '1 / -1' }}>
                          คุณธรรม (-100 ถึง 100)
                          <input
                            type="number"
                            min={-100}
                            max={100}
                            className="tm-input"
                            value={quickForm.karma}
                            onChange={(e) => setQuickForm((f) => ({ ...f, karma: Number(e.target.value) }))}
                          />
                        </label>
                      </div>
                      <label className="tm-row" style={{ gap: '0.45rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={quickForm.releasePrison}
                          onChange={(e) => setQuickForm((f) => ({ ...f, releasePrison: e.target.checked }))}
                        />
                        <span>ปล่อยตัวออกจากคุกหลวง (ถ้าถูกขังอยู่)</span>
                      </label>
                      <button
                        type="button"
                        className="tm-btn tm-btn-primary tm-btn-block"
                        disabled={savingEdit}
                        onClick={() => void handleSaveQuickEdit()}
                      >
                        <Save size={15} />
                        <span>{savingEdit ? 'กำลังบันทึก...' : 'บันทึกการแก้ไขเซฟ'}</span>
                      </button>
                    </div>
                  ) : editTab === 'log' ? (
                    <div className="tm-stack" style={{ gap: '0.5rem' }}>
                      <div className="tm-row" style={{ gap: '0.4rem' }}>
                        <input
                          className="tm-input"
                          placeholder="หัวข้อบันทึก"
                          value={injectLogForm.title}
                          onChange={(e) => setInjectLogForm((f) => ({ ...f, title: e.target.value }))}
                          style={{ flex: 2 }}
                        />
                        <select
                          className="tm-select"
                          value={injectLogForm.tone}
                          onChange={(e) =>
                            setInjectLogForm((f) => ({ ...f, tone: e.target.value as typeof injectLogForm.tone }))
                          }
                          style={{ flex: 1 }}
                        >
                          <option value="gold">สีทอง</option>
                          <option value="good">สีเขียว</option>
                          <option value="neutral">ปกติ</option>
                          <option value="bad">สีส้ม</option>
                          <option value="danger">สีแดง</option>
                        </select>
                      </div>
                      <textarea
                        className="tm-input"
                        rows={4}
                        placeholder="ข้อความที่จะฝังลงบันทึกชะตาชีวิตในไฟล์เซฟนี้..."
                        value={injectLogForm.text}
                        onChange={(e) => setInjectLogForm((f) => ({ ...f, text: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="tm-btn tm-btn-gold tm-btn-block"
                        disabled={savingEdit}
                        onClick={() => void handleInjectLog()}
                      >
                        <MessageSquarePlus size={15} />
                        <span>{savingEdit ? 'กำลังแทรก...' : 'แทรกข้อความลงไฟล์เซฟนี้'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="tm-stack" style={{ gap: '0.5rem' }}>
                      <textarea
                        className="tm-input"
                        rows={16}
                        value={jsonDraft}
                        onChange={(e) => setJsonDraft(e.target.value)}
                        style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', lineHeight: 1.45 }}
                      />
                      <button
                        type="button"
                        className="tm-btn tm-btn-primary tm-btn-block"
                        disabled={savingEdit}
                        onClick={() => void handleSaveJson()}
                      >
                        <Save size={15} />
                        <span>{savingEdit ? 'กำลังบันทึก...' : 'บันทึก JSON ลงคลาวด์'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )}
      </div>
    </div>
  );
};

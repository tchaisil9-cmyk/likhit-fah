import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bug,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Send,
  X,
} from 'lucide-react';
import { SealBadge } from '../common';
import { APP_VERSION } from '../../data/changelog';
import type { GameState, ThemeMode } from '../../types/game';
import {
  BUG_CATEGORY_LABELS,
  BUG_SEVERITY_LABELS,
  BUG_STATUS_LABELS,
  buildBugDiagnostics,
  listOwnBugReports,
  submitBugReport,
  type BugReportCategory,
  type BugReportRow,
  type BugReportSeverity,
  type UserProfile,
} from '../../utils';

export interface BugReportModalProps {
  open: boolean;
  profile: UserProfile | null;
  gameState: GameState | null;
  screen: 'title' | 'create' | 'game';
  theme: ThemeMode;
  reducedMotion: boolean;
  isGhostMode: boolean;
  onClose: () => void;
  onToast: (msg: string, tone?: 'good' | 'bad' | 'gold' | 'neutral') => void;
}

function fmtThaiTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusBadgeClass(status: BugReportRow['status']): string {
  if (status === 'resolved') return 'tm-badge-jade';
  if (status === 'in_progress') return 'tm-badge-gold';
  if (status === 'wontfix') return '';
  return 'tm-badge-cinnabar';
}

export const BugReportModal: React.FC<BugReportModalProps> = ({
  open,
  profile,
  gameState,
  screen,
  theme,
  reducedMotion,
  isGhostMode,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<'form' | 'history'>('form');
  const [category, setCategory] = useState<BugReportCategory>('gameplay_logic');
  const [severity, setSeverity] = useState<BugReportSeverity>('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [attachDiag, setAttachDiag] = useState(true);
  const [showDiagPreview, setShowDiagPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ownReports, setOwnReports] = useState<BugReportRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const diagnostics = useMemo(
    () =>
      open
        ? buildBugDiagnostics({
            appVersion: APP_VERSION,
            screen,
            theme,
            reducedMotion,
            isGhostMode,
            gameState,
          })
        : null,
    [gameState, isGhostMode, open, reducedMotion, screen, theme],
  );

  useEffect(() => {
    if (!open || !profile?.id) return;
    let active = true;
    setLoadingHistory(true);
    void listOwnBugReports(profile.id, 15).then((res) => {
      if (!active) return;
      if (res.ok) setOwnReports(res.reports);
      setLoadingHistory(false);
    });
    return () => {
      active = false;
    };
  }, [open, profile?.id]);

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
  }, [onClose, open]);

  if (!open) return null;

  const handleCopyDiagnostics = async () => {
    const payload = {
      title: title.trim() || '(ยังไม่กรอกหัวข้อ)',
      category: BUG_CATEGORY_LABELS[category],
      severity: BUG_SEVERITY_LABELS[severity],
      description: description.trim(),
      steps: steps.trim(),
      diagnostics,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      onToast('คัดลอกข้อมูลวินิจฉัยเรียบร้อยแล้ว', 'gold');
    } catch {
      onToast('ไม่สามารถคัดลอกลงคลิปบอร์ดได้', 'bad');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนส่งรายงานบัค', 'bad');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitBugReport(profile.id, profile.display_name, {
        category,
        severity,
        title,
        description,
        stepsToReproduce: steps,
        appVersion: APP_VERSION,
        diagnostics: attachDiag && diagnostics ? (diagnostics as unknown as Record<string, unknown>) : {},
      });
      if (!res.ok) {
        onToast(res.error ?? 'ส่งรายงานบัคไม่สำเร็จ', 'bad');
        return;
      }
      setTitle('');
      setDescription('');
      setSteps('');
      if (res.report) {
        setOwnReports((prev) => [res.report!, ...prev]);
      }
      setTab('history');
      onToast('ส่งรายงานบัคถึงผู้ดูแลเรียบร้อยแล้ว ขอบคุณที่ช่วยพัฒนาเกม!', 'gold');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="แจ้งบัคและรายงานปัญหา"
      onClick={onClose}
      style={{ zIndex: 140 }}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 500,
          maxHeight: '88dvh',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.5rem' }}>
            <SealBadge text="แจ้ง" size={32} tone="cinnabar" reducedMotion={reducedMotion} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>แจ้งบัค / รายงานปัญหา</h2>
              <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
                เวอร์ชัน {APP_VERSION} · แนบข้อมูลวินิจฉัยช่วยทีมงานแก้ได้ไวขึ้น
              </div>
            </div>
          </div>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
            <X size={18} />
          </button>
        </div>

        <div className="tm-option-pills">
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'form' ? 'active' : ''}`}
            onClick={() => setTab('form')}
          >
            <Bug size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ส่งรายงานใหม่
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${tab === 'history' ? 'active' : ''}`}
            onClick={() => setTab('history')}
          >
            <History size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ประวัติที่แจ้ง ({ownReports.length})
          </button>
        </div>

        <div className="tm-stack" style={{ gap: '0.55rem', overflowY: 'auto', flex: 1, paddingRight: '0.15rem' }}>
          {tab === 'form' ? (
            <form className="tm-stack" style={{ gap: '0.55rem' }} onSubmit={(e) => void handleSubmit(e)}>
              {!profile && (
                <div
                  className="tm-card"
                  style={{
                    borderColor: 'var(--danger-border)',
                    background: 'var(--danger-bg)',
                    fontSize: '0.78rem',
                    lineHeight: 1.5,
                  }}
                >
                  กรุณาเข้าสู่ระบบด้วย Google เพื่อส่งรายงานตรงเข้าหลังบ้าน (หากเล่นโหมดผีหรือออฟไลน์ สามารถกดปุ่ม{' '}
                  <strong>คัดลอกข้อมูลวินิจฉัย</strong> ด้านล่างได้)
                </div>
              )}

              <label className="tm-stack" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                <strong>หมวดหมู่ปัญหา</strong>
                <select
                  className="tm-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BugReportCategory)}
                >
                  {(Object.keys(BUG_CATEGORY_LABELS) as BugReportCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {BUG_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="tm-stack" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                <strong>ระดับความรุนแรง</strong>
                <div className="tm-option-pills" style={{ flexWrap: 'wrap' }}>
                  {(Object.keys(BUG_SEVERITY_LABELS) as BugReportSeverity[]).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      className={`tm-pill-btn ${severity === sev ? 'active' : ''}`}
                      onClick={() => setSeverity(sev)}
                    >
                      {BUG_SEVERITY_LABELS[sev]}
                    </button>
                  ))}
                </div>
              </div>

              <label className="tm-stack" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                <strong>หัวข้อปัญหา *</strong>
                <input
                  type="text"
                  className="tm-input"
                  maxLength={120}
                  required
                  placeholder="เช่น กดปุ่มแม่สื่อแล้วค้าง, สีหน้าจอเพี้ยนตอนโหมดมืด"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label className="tm-stack" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                <strong>รายละเอียดอาการที่พบ *</strong>
                <textarea
                  className="tm-input"
                  rows={3}
                  maxLength={2000}
                  required
                  placeholder="อธิบายว่าเกิดอะไรขึ้น คาดหวังให้เป็นแบบไหน..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <label className="tm-stack" style={{ gap: '0.25rem', fontSize: '0.8rem' }}>
                <span>ขั้นตอนที่ทำให้เกิดซ้ำ (ถ้าจำได้)</span>
                <textarea
                  className="tm-input"
                  rows={2}
                  maxLength={1000}
                  placeholder="เช่น 1. เข้าหน้าความสัมพันธ์ 2. กดจ้างแม่สื่อ 3. ..."
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                />
              </label>

              {/* Auto-diagnostics transparency box */}
              <div className="tm-card tm-stack" style={{ gap: '0.35rem', padding: '0.55rem 0.68rem' }}>
                <label className="tm-row" style={{ gap: '0.45rem', cursor: 'pointer', fontSize: '0.8rem' }}>
                  <input
                    type="checkbox"
                    checked={attachDiag}
                    onChange={(e) => setAttachDiag(e.target.checked)}
                  />
                  <span>
                    <strong>แนบข้อมูลวินิจฉัยอัตโนมัติ (แนะนำ)</strong>
                  </span>
                </label>
                <div className="tm-muted" style={{ fontSize: '0.73rem', lineHeight: 1.45 }}>
                  แนบเฉพาะข้อมูลปลอดภัย: เวอร์ชันเกม ({APP_VERSION}), ขนาดจอ/ธีม, สรุปตัวละคร, บันทึก{' '}
                  {diagnostics?.recentLogs.length ?? 0} รายการล่าสุด และ Error ล่าสุด{' '}
                  {diagnostics?.recentClientErrors.length ?? 0} รายการ (ไม่มีรหัสผ่านหรือข้อมูลส่วนตัว)
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-ghost"
                  style={{ alignSelf: 'flex-start', padding: '0.15rem 0.4rem', fontSize: '0.74rem' }}
                  onClick={() => setShowDiagPreview((v) => !v)}
                >
                  {showDiagPreview ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  <span>{showDiagPreview ? 'ซ่อนตัวอย่างข้อมูล' : 'ดูข้อมูลที่จะแนบ'}</span>
                </button>
                {showDiagPreview && diagnostics && (
                  <pre
                    style={{
                      margin: 0,
                      fontSize: '0.68rem',
                      fontFamily: 'var(--font-mono)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      maxHeight: 140,
                      overflowY: 'auto',
                      background: 'var(--bg-surface-muted)',
                      padding: '0.4rem 0.5rem',
                      borderRadius: 8,
                    }}
                  >
                    {JSON.stringify(diagnostics, null, 2)}
                  </pre>
                )}
              </div>

              <div className="tm-row" style={{ gap: '0.45rem', paddingTop: '0.1rem' }}>
                <button
                  type="button"
                  className="tm-btn"
                  style={{ flex: profile ? 0.9 : 1 }}
                  onClick={() => void handleCopyDiagnostics()}
                >
                  <Copy size={14} />
                  <span>คัดลอกวินิจฉัย</span>
                </button>
                {profile && (
                  <button
                    type="submit"
                    className="tm-btn tm-btn-primary"
                    style={{ flex: 1.3 }}
                    disabled={submitting}
                  >
                    <Send size={14} />
                    <span>{submitting ? 'กำลังส่ง...' : 'ส่งรายงานบัค'}</span>
                  </button>
                )}
              </div>
            </form>
          ) : !profile ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
              กรุณาเข้าสู่ระบบด้วย Google เพื่อดูประวัติรายงานบัคที่เคยส่ง
            </div>
          ) : loadingHistory ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
              กำลังโหลดประวัติรายงาน...
            </div>
          ) : ownReports.length === 0 ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
              ยังไม่มีรายงานบัคที่เคยส่ง
            </div>
          ) : (
            ownReports.map((r) => (
              <div key={r.id} className="tm-card tm-stack" style={{ gap: '0.3rem', padding: '0.6rem 0.72rem' }}>
                <div className="tm-row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.86rem' }}>{r.title}</strong>
                  <div className="tm-row" style={{ gap: '0.28rem' }}>
                    <span className={`tm-badge ${statusBadgeClass(r.status)}`}>
                      {BUG_STATUS_LABELS[r.status] ?? r.status}
                    </span>
                    <span className="tm-badge">{BUG_SEVERITY_LABELS[r.severity] ?? r.severity}</span>
                  </div>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.73rem' }}>
                  {BUG_CATEGORY_LABELS[r.category] ?? r.category} · {r.app_version} · {fmtThaiTime(r.created_at)}
                </div>
                <div style={{ fontSize: '0.8rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                  {r.description}
                </div>
                {r.admin_note && (
                  <div
                    className="tm-card"
                    style={{
                      padding: '0.45rem 0.58rem',
                      borderColor: 'var(--border-gold)',
                      background: 'var(--accent-gold-soft)',
                      fontSize: '0.78rem',
                      lineHeight: 1.45,
                    }}
                  >
                    <div className="tm-row" style={{ gap: '0.3rem', marginBottom: 2 }}>
                      <CheckCircle2 size={13} color="var(--accent-jade)" />
                      <strong>คำตอบจากผู้ดูแล:</strong>
                    </div>
                    <div>{r.admin_note}</div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

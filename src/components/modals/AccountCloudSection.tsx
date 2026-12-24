import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Cloud,
  CloudDownload,
  CloudUpload,
  LogIn,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type { GameState, SaveSlotMeta } from '../../types/game';
import {
  detectCloudConflict,
  slotIdToNumber,
  type CloudSaveRow,
  type ConflictResolution,
  type UserProfile,
} from '../../utils/cloudService';
import { formatCurrency } from '../../utils/currency';
import { isSupabaseConfigured } from '../../utils/supabaseClient';

export interface AccountCloudSectionProps {
  profile: UserProfile | null;
  authLoading: boolean;
  gameState: GameState | null;
  saveSlots: SaveSlotMeta[];
  cloudSaves: CloudSaveRow[];
  syncBusySlot: string | null;
  metaSyncing: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onRefreshCloud: () => void;
  onSyncMeta: () => void;
  onUploadCloudSlot: (slotId: string) => void;
  onDownloadCloudSlot: (slotId: string) => void;
  onDeleteCloudSlot: (slotId: string) => void;
  onOpenLeaderboard: () => void;
  onOpenAdmin: () => void;
  cloudSyncStatus?: 'idle' | 'syncing' | 'saved' | 'error';
  isGhostMode?: boolean;
}

interface PendingAction {
  mode: 'upload' | 'download' | 'delete';
  slotId: string;
  slotLabel: string;
  reason?: ConflictResolution;
  local?: SaveSlotMeta;
  cloud?: CloudSaveRow;
}

function formatThaiTime(iso: string | undefined): string {
  if (!iso) return 'ไม่ระบุเวลา';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'ไม่ระบุเวลา';
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function conflictLabel(reason: ConflictResolution | undefined): string {
  if (reason === 'diverged') return 'ตัวละครหรือรุ่นตระกูลไม่ตรงกัน';
  if (reason === 'cloud_newer') return 'ข้อมูลบนคลาวด์ใหม่กว่าในเครื่อง';
  if (reason === 'local_newer') return 'ข้อมูลในเครื่องใหม่กว่าบนคลาวด์';
  return 'มีข้อมูลเดิมอยู่แล้ว';
}

export const AccountCloudSection: React.FC<AccountCloudSectionProps> = ({
  profile,
  authLoading,
  gameState,
  saveSlots,
  cloudSaves,
  syncBusySlot,
  metaSyncing,
  onSignInGoogle,
  onSignOut,
  onUpdateDisplayName,
  onRefreshCloud,
  onSyncMeta,
  onUploadCloudSlot,
  onDownloadCloudSlot,
  onDeleteCloudSlot,
  onOpenLeaderboard,
  onOpenAdmin,
  cloudSyncStatus = 'idle',
  isGhostMode = false,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.display_name ?? '');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  React.useEffect(() => {
    setNameDraft(profile?.display_name ?? '');
  }, [profile?.display_name]);

  const cloudBySlot = new Map<number, CloudSaveRow>();
  for (const row of cloudSaves) {
    cloudBySlot.set(row.slot, row);
  }

  const handleSaveName = async () => {
    await onUpdateDisplayName(nameDraft);
    setEditingName(false);
  };

  // Always confirm before overwriting an existing cloud save
  const requestUpload = (local: SaveSlotMeta, cloud?: CloudSaveRow) => {
    if (!cloud) {
      onUploadCloudSlot(local.slotId);
      return;
    }
    const reason = detectCloudConflict(local, cloud);
    setPendingAction({
      mode: 'upload',
      slotId: local.slotId,
      slotLabel: local.label,
      reason,
      local,
      cloud,
    });
  };

  // Always confirm before overwriting an existing local save or active game
  const requestDownload = (local: SaveSlotMeta, cloud: CloudSaveRow) => {
    if (local.empty && !gameState) {
      onDownloadCloudSlot(local.slotId);
      return;
    }
    const reason = detectCloudConflict(local, cloud);
    setPendingAction({
      mode: 'download',
      slotId: local.slotId,
      slotLabel: local.label,
      reason,
      local,
      cloud,
    });
  };

  // Always confirm before deleting a cloud save
  const requestDelete = (local: SaveSlotMeta, cloud: CloudSaveRow) => {
    setPendingAction({
      mode: 'delete',
      slotId: local.slotId,
      slotLabel: local.label,
      local,
      cloud,
    });
  };

  const confirmHeading = (action: PendingAction): string => {
    if (action.mode === 'delete') return `ยืนยันลบ${action.slotLabel}บนคลาวด์?`;
    if (action.mode === 'upload') return `ยืนยันอัปทับ${action.slotLabel}บนคลาวด์?`;
    return `ยืนยันดึง${action.slotLabel}ลงเครื่อง?`;
  };

  const confirmButtonText = (action: PendingAction): string => {
    if (action.mode === 'delete') return 'ยืนยันลบถาวร';
    if (action.mode === 'upload') return 'ยืนยันอัปทับคลาวด์';
    return 'ยืนยันดึงลงเครื่อง';
  };

  return (
    <div className="tm-stack" style={{ gap: '0.6rem' }}>
      {/* Auth Card */}
      <div className="tm-card tm-stack" style={{ gap: '0.5rem' }}>
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <Cloud size={17} color="var(--accent-gold)" />
            <strong>บัญชี & คลาวด์</strong>
          </div>
          {profile ? (
            <span className="tm-badge tm-badge-jade">ออนไลน์</span>
          ) : (
            <span className="tm-badge">ผู้เยี่ยมชม</span>
          )}
        </div>

        {!isSupabaseConfigured ? (
          <div className="tm-muted" style={{ fontSize: '0.78rem', lineHeight: 1.5 }}>
            ยังไม่ได้ตั้งค่าระบบออนไลน์ เกมยังคงเล่นและบันทึกในเครื่องได้ตามปกติ 100%
          </div>
        ) : authLoading ? (
          <div className="tm-muted" style={{ fontSize: '0.8rem' }}>
            กำลังตรวจสอบสถานะบัญชี...
          </div>
        ) : !profile ? (
          <>
            <div className="tm-muted" style={{ fontSize: '0.78rem', lineHeight: 1.5 }}>
              เข้าสู่ระบบด้วย Google เพื่อซิงก์เซฟทั้ง 5 ช่อง, ตราความสำเร็จ, ประวัติตระกูล
              และส่งคะแนนขึ้นกระดานผู้นำ (ยังเล่นแบบผู้เยี่ยมชมออฟไลน์ได้เสมอ)
            </div>
            <button
              type="button"
              className="tm-btn tm-btn-primary tm-btn-block"
              onClick={onSignInGoogle}
            >
              <LogIn size={16} />
              <span>เข้าสู่ระบบด้วย Google</span>
            </button>
          </>
        ) : (
          <div className="tm-stack" style={{ gap: '0.5rem' }}>
            <div className="tm-row" style={{ gap: '0.6rem', alignItems: 'center' }}>
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  width={40}
                  height={40}
                  referrerPolicy="no-referrer"
                  style={{
                    borderRadius: '999px',
                    border: '2px solid var(--border-gold)',
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '999px',
                    background: 'var(--accent-gold-soft)',
                    border: '2px solid var(--border-gold)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <UserCheck size={18} />
                </div>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                {!editingName ? (
                  <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                    <strong
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {profile.display_name}
                    </strong>
                    {profile.is_admin && (
                      <span className="tm-badge tm-badge-cinnabar">ผู้ดูแล</span>
                    )}
                  </div>
                ) : (
                  <div className="tm-row" style={{ gap: '0.3rem' }}>
                    <input
                      type="text"
                      className="tm-input"
                      maxLength={60}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder="ชื่อที่แสดงบนกระดาน"
                      style={{ padding: '0.3rem 0.5rem', fontSize: '0.82rem' }}
                    />
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      onClick={handleSaveName}
                    >
                      บันทึก
                    </button>
                  </div>
                )}
                {!editingName && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-ghost"
                    style={{ padding: '0.1rem 0', fontSize: '0.74rem' }}
                    onClick={() => setEditingName(true)}
                  >
                    เปลี่ยนชื่อที่แสดง
                  </button>
                )}
              </div>
            </div>

            <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-gold"
                style={{ flex: 1 }}
                disabled={metaSyncing}
                onClick={onSyncMeta}
              >
                <RefreshCw size={13} />
                <span>{metaSyncing ? 'กำลังซิงก์...' : 'ซิงก์ตรา & บรรพชน'}</span>
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-danger"
                onClick={onSignOut}
              >
                <LogOut size={13} />
                <span>ออก</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Global Leaderboard & Admin Entry */}
      <div className="tm-row" style={{ gap: '0.45rem' }}>
        <button
          type="button"
          className="tm-btn tm-btn-gold"
          style={{ flex: 1 }}
          onClick={onOpenLeaderboard}
        >
          <Trophy size={15} />
          <span>กระดานผู้นำ</span>
        </button>
        {profile?.is_admin && (
          <button
            type="button"
            className="tm-btn tm-btn-primary"
            style={{ flex: 1 }}
            onClick={onOpenAdmin}
          >
            <Shield size={15} />
            <span>หลังบ้าน Admin</span>
          </button>
        )}
      </div>

      {/* Ghost Mode Notice (logged out temporary session) */}
      {!profile && isGhostMode && (
        <div className="tm-card tm-stack" style={{ gap: '0.35rem', padding: '0.72rem 0.85rem', borderColor: 'var(--border-gold)' }}>
          <div className="tm-row-between" style={{ gap: '0.4rem' }}>
            <strong style={{ fontSize: '0.84rem' }}>กำลังเล่นแบบโหมดผี</strong>
            <span className="tm-badge tm-badge-cinnabar">ไม่บันทึกคลาวด์</span>
          </div>
          <div className="tm-muted" style={{ fontSize: '0.76rem', lineHeight: 1.5 }}>
            โหมดนี้เล่นได้ชั่วคราวในหน้านี้เท่านั้น ข้อมูลจะไม่ถูกบันทึกลงคลาวด์และไม่ขึ้นกระดานผู้นำ
            หากต้องการเก็บเซฟถาวรให้เข้าสู่ระบบด้วย Google ด้านบน
          </div>
        </div>
      )}

      {/* Realtime Online Sync Status & Cloud Saves (3 slots for players, 5 slots for Admin) */}
      {profile && (
        <div className="tm-stack" style={{ gap: '0.45rem' }}>
          <div className="tm-card tm-row-between" style={{ gap: '0.4rem', padding: '0.58rem 0.72rem' }}>
            <strong style={{ fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Cloud size={15} color="var(--accent-jade)" />
              <span>
                {profile.is_admin
                  ? 'ช่องเซฟบนคลาวด์ (5 ช่อง · Admin)'
                  : 'ช่องเซฟออนไลน์ (3 ช่อง · ซิงก์เรียลไทม์)'}
              </span>
            </strong>
            <div className="tm-row" style={{ gap: '0.3rem' }}>
              <span
                className={`tm-badge ${
                  cloudSyncStatus === 'error'
                    ? 'tm-badge-cinnabar'
                    : cloudSyncStatus === 'syncing'
                      ? 'tm-badge-gold'
                      : 'tm-badge-jade'
                }`}
              >
                {cloudSyncStatus === 'syncing'
                  ? 'กำลังซิงก์...'
                  : cloudSyncStatus === 'error'
                    ? 'ซิงก์ไม่สำเร็จ'
                    : 'ซิงก์แล้ว'}
              </span>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-ghost"
                onClick={onRefreshCloud}
                aria-label="รีเฟรชช่องเซฟคลาวด์"
              >
                <RefreshCw size={13} />
              </button>
            </div>
          </div>

          {saveSlots
            .filter((local) => {
              const n = slotIdToNumber(local.slotId);
              return profile.is_admin ? n >= 1 && n <= 5 : n >= 1 && n <= 3;
            })
            .map((local) => {
              const slotNum = slotIdToNumber(local.slotId);
              const cloud = cloudBySlot.get(slotNum);
              const busy = syncBusySlot === local.slotId;
              const isActiveSlot = gameState?.slotId === local.slotId;
              return (
                <div
                  key={local.slotId}
                  className="tm-card"
                  style={{
                    padding: '0.6rem 0.7rem',
                    borderColor: isActiveSlot ? 'var(--accent-jade)' : undefined,
                  }}
                >
                  <div className="tm-row-between">
                    <strong style={{ fontSize: '0.84rem' }}>{local.label}</strong>
                    <div className="tm-row" style={{ gap: '0.28rem' }}>
                      {isActiveSlot && <span className="tm-badge tm-badge-jade">กำลังเล่น</span>}
                      <span className={`tm-badge ${cloud ? 'tm-badge-gold' : ''}`}>
                        {cloud ? `รุ่น ${cloud.summary.generation}` : 'ว่าง'}
                      </span>
                    </div>
                  </div>
                  {cloud ? (
                    <div className="tm-muted" style={{ fontSize: '0.73rem', marginTop: '0.2rem' }}>
                      {cloud.summary.fullName} · อายุ {cloud.summary.age} ปี ·{' '}
                      {formatCurrency(cloud.summary.silver, { compact: true })} ·{' '}
                      {formatThaiTime(cloud.client_updated_at || cloud.updated_at)}
                    </div>
                  ) : (
                    <div className="tm-muted" style={{ fontSize: '0.73rem', marginTop: '0.2rem' }}>
                      ช่องเซฟออนไลน์ว่าง — กดบันทึกหรือสลับมาเล่นได้เลย
                    </div>
                  )}

                  <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                    {gameState && (
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-primary"
                        disabled={busy}
                        onClick={() => requestUpload(local, cloud)}
                      >
                        <CloudUpload size={13} />
                        <span>{busy ? 'กำลังส่ง...' : cloud ? 'บันทึกทับช่องนี้' : 'บันทึกลงช่องนี้'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      disabled={!cloud || busy}
                      onClick={() => cloud && requestDownload(local, cloud)}
                    >
                      <CloudDownload size={13} />
                      <span>{profile.is_admin ? 'ดึงลงเครื่อง' : 'เล่นช่องนี้'}</span>
                    </button>
                    {cloud && (
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-danger"
                        disabled={busy}
                        onClick={() => requestDelete(local, cloud)}
                        aria-label={`ลบเซฟคลาวด์ช่อง ${slotNum}`}
                        title={`ลบเซฟคลาวด์ช่อง ${slotNum}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Full-Screen Confirmation Modal to Prevent Accidental Overwrite/Delete (Portal escapes drawer) */}
      {pendingAction &&
        createPortal(
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="ยืนยันการจัดการเซฟคลาวด์"
            onClick={() => setPendingAction(null)}
            style={{ zIndex: 130 }}
          >
          <div
            className="tm-modal-panel anim-ink-reveal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 420 }}
          >
            <div className="tm-row" style={{ gap: '0.55rem', marginBottom: '0.55rem' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: 'var(--danger-bg)',
                  border: '1.5px solid var(--danger-border)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} color="var(--accent-cinnabar)" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem' }}>{confirmHeading(pendingAction)}</h3>
                <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                  {pendingAction.mode === 'delete'
                    ? 'ลบแล้วจะกู้คืนจากคลาวด์ไม่ได้ (เซฟในเครื่องยังอยู่)'
                    : conflictLabel(pendingAction.reason)}
                </div>
              </div>
            </div>

            <div className="tm-card tm-stack" style={{ gap: '0.35rem', fontSize: '0.82rem', marginBottom: '0.8rem' }}>
              {pendingAction.mode === 'upload' && gameState && (
                <div>
                  <strong>เกมที่กำลังเล่น (จะส่งขึ้น):</strong>{' '}
                  {gameState.character.fullName} · รุ่น {gameState.generation} · อายุ {gameState.character.age} ปี
                </div>
              )}
              {pendingAction.cloud && (
                <div>
                  <strong>
                    {pendingAction.mode === 'delete' ? 'ข้อมูลที่จะถูกลบ:' : 'ข้อมูลบนคลาวด์เดิม:'}
                  </strong>{' '}
                  {pendingAction.cloud.summary.fullName} · รุ่น {pendingAction.cloud.summary.generation} · อายุ{' '}
                  {pendingAction.cloud.summary.age} ปี ·{' '}
                  {formatCurrency(pendingAction.cloud.summary.silver, { compact: true })} (
                  {formatThaiTime(pendingAction.cloud.client_updated_at || pendingAction.cloud.updated_at)})
                </div>
              )}
              {pendingAction.mode === 'download' && pendingAction.local && !pendingAction.local.empty && (
                <div>
                  <strong>เซฟในเครื่องเดิม (จะถูกแทนที่):</strong>{' '}
                  {pendingAction.local.fullName} · รุ่น {pendingAction.local.generation} · อายุ{' '}
                  {pendingAction.local.age} ปี ({formatThaiTime(pendingAction.local.updatedAt)})
                </div>
              )}
            </div>

            <div className="tm-row" style={{ gap: '0.5rem' }}>
              <button
                type="button"
                className="tm-btn"
                style={{ flex: 1 }}
                onClick={() => setPendingAction(null)}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                className="tm-btn tm-btn-danger"
                style={{ flex: 1 }}
                onClick={() => {
                  const target = pendingAction;
                  setPendingAction(null);
                  if (target.mode === 'upload') onUploadCloudSlot(target.slotId);
                  else if (target.mode === 'download') onDownloadCloudSlot(target.slotId);
                  else onDeleteCloudSlot(target.slotId);
                }}
              >
                {confirmButtonText(pendingAction)}
              </button>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
};

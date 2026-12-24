import React, { useState } from 'react';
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
}

interface PendingConflict {
  mode: 'upload' | 'download';
  slotId: string;
  reason: ConflictResolution;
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

function conflictLabel(reason: ConflictResolution): string {
  if (reason === 'diverged') return 'ตัวละครหรือรุ่นตระกูลไม่ตรงกัน';
  if (reason === 'cloud_newer') return 'ข้อมูลบนคลาวด์ใหม่กว่าในเครื่อง';
  if (reason === 'local_newer') return 'ข้อมูลในเครื่องใหม่กว่าบนคลาวด์';
  return 'ข้อมูลอาจทับกัน';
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
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.display_name ?? '');
  const [pendingConflict, setPendingConflict] = useState<PendingConflict | null>(null);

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

  const requestUpload = (slotId: string, local: SaveSlotMeta, cloud?: CloudSaveRow) => {
    if (!cloud) {
      onUploadCloudSlot(slotId);
      return;
    }
    const reason = detectCloudConflict(local, cloud);
    if (reason === 'cloud_newer' || reason === 'diverged') {
      setPendingConflict({ mode: 'upload', slotId, reason, local, cloud });
      return;
    }
    onUploadCloudSlot(slotId);
  };

  const requestDownload = (slotId: string, local: SaveSlotMeta, cloud: CloudSaveRow) => {
    if (local.empty) {
      onDownloadCloudSlot(slotId);
      return;
    }
    const reason = detectCloudConflict(local, cloud);
    if (reason === 'local_newer' || reason === 'diverged') {
      setPendingConflict({ mode: 'download', slotId, reason, local, cloud });
      return;
    }
    onDownloadCloudSlot(slotId);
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

      {/* Cloud Conflict Warning Box */}
      {pendingConflict && (
        <div
          className="tm-card tm-stack"
          style={{
            gap: '0.45rem',
            borderColor: 'var(--danger-border)',
            background: 'var(--danger-bg)',
          }}
        >
          <div className="tm-row" style={{ gap: '0.4rem' }}>
            <AlertTriangle size={16} color="var(--accent-cinnabar)" />
            <strong style={{ fontSize: '0.84rem' }}>
              ยืนยันการเขียนทับ ({conflictLabel(pendingConflict.reason)})
            </strong>
          </div>
          <div style={{ fontSize: '0.75rem', lineHeight: 1.45 }}>
            <div>
              <strong>ในเครื่อง:</strong>{' '}
              {pendingConflict.local && !pendingConflict.local.empty
                ? `${pendingConflict.local.fullName} · รุ่น ${pendingConflict.local.generation} · อายุ ${pendingConflict.local.age} ปี (${formatThaiTime(pendingConflict.local.updatedAt)})`
                : 'ว่าง'}
            </div>
            <div>
              <strong>บนคลาวด์:</strong>{' '}
              {pendingConflict.cloud
                ? `${pendingConflict.cloud.summary.fullName} · รุ่น ${pendingConflict.cloud.summary.generation} · อายุ ${pendingConflict.cloud.summary.age} ปี (${formatThaiTime(pendingConflict.cloud.client_updated_at || pendingConflict.cloud.updated_at)})`
                : 'ว่าง'}
            </div>
          </div>
          <div className="tm-row" style={{ gap: '0.4rem' }}>
            <button
              type="button"
              className="tm-btn tm-btn-sm"
              style={{ flex: 1 }}
              onClick={() => setPendingConflict(null)}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                const target = pendingConflict;
                setPendingConflict(null);
                if (target.mode === 'upload') onUploadCloudSlot(target.slotId);
                else onDownloadCloudSlot(target.slotId);
              }}
            >
              {pendingConflict.mode === 'upload' ? 'เขียนทับคลาวด์' : 'เขียนทับในเครื่อง'}
            </button>
          </div>
        </div>
      )}

      {/* Cloud Saves 5 Slots (only shown when signed in) */}
      {profile && (
        <div className="tm-stack" style={{ gap: '0.45rem' }}>
          <div className="tm-row-between">
            <strong style={{ fontSize: '0.84rem' }}>ช่องเซฟบนคลาวด์ (5 ช่อง)</strong>
            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-ghost"
              onClick={onRefreshCloud}
            >
              <RefreshCw size={13} />
              <span>รีเฟรช</span>
            </button>
          </div>

          {saveSlots.map((local) => {
            const slotNum = slotIdToNumber(local.slotId);
            const cloud = cloudBySlot.get(slotNum);
            const busy = syncBusySlot === local.slotId;
            return (
              <div key={local.slotId} className="tm-card" style={{ padding: '0.6rem 0.7rem' }}>
                <div className="tm-row-between">
                  <strong style={{ fontSize: '0.84rem' }}>{local.label}</strong>
                  <span className={`tm-badge ${cloud ? 'tm-badge-gold' : ''}`}>
                    {cloud ? `คลาวด์ · รุ่น ${cloud.summary.generation}` : 'คลาวด์ว่าง'}
                  </span>
                </div>
                {cloud ? (
                  <div className="tm-muted" style={{ fontSize: '0.73rem', marginTop: '0.2rem' }}>
                    {cloud.summary.fullName} · อายุ {cloud.summary.age} ปี ·{' '}
                    {formatCurrency(cloud.summary.silver, { compact: true })} ·{' '}
                    {formatThaiTime(cloud.client_updated_at || cloud.updated_at)}
                  </div>
                ) : (
                  <div className="tm-muted" style={{ fontSize: '0.73rem', marginTop: '0.2rem' }}>
                    ยังไม่ได้สำรองขึ้นคลาวด์
                  </div>
                )}

                <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                  {gameState && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      disabled={busy}
                      onClick={() => requestUpload(local.slotId, local, cloud)}
                    >
                      <CloudUpload size={13} />
                      <span>{busy ? 'กำลังส่ง...' : 'อัปขึ้นคลาวด์'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm"
                    disabled={!cloud || busy}
                    onClick={() => cloud && requestDownload(local.slotId, local, cloud)}
                  >
                    <CloudDownload size={13} />
                    <span>ดึงลงเครื่อง</span>
                  </button>
                  {cloud && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      disabled={busy}
                      onClick={() => onDeleteCloudSlot(local.slotId)}
                      aria-label={`ลบเซฟคลาวด์ช่อง ${slotNum}`}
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
    </div>
  );
};

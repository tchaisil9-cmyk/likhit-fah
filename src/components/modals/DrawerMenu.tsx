import React, { useRef, useState } from 'react';
import {
  Award,
  Download,
  FolderOpen,
  Keyboard,
  Moon,
  Palette,
  Save,
  ScrollText,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AppearanceEditor, ChinesePortrait, SealBadge } from '../common';
import { AccountCloudSection } from './AccountCloudSection';
import { APP_VERSION } from '../../data/changelog';
import { ACHIEVEMENTS } from '../../data';
import type {
  AncestorRecord,
  AppearanceDNA,
  GameState,
  SaveSlotMeta,
  ThemeMode,
} from '../../types/game';
import type { CloudSaveRow, UserProfile } from '../../utils/cloudService';
import { formatCurrency } from '../../utils/currency';
import { playSound } from '../../utils/audio';

export type DrawerSection =
  | 'menu'
  | 'cloud'
  | 'ancestors'
  | 'achievements'
  | 'slots'
  | 'appearance';

export interface DrawerMenuProps {
  open: boolean;
  initialSection?: DrawerSection;
  gameState: GameState | null;
  saveSlots: SaveSlotMeta[];
  ancestors: AncestorRecord[];
  unlockedAchievements: string[];
  theme: ThemeMode;
  soundEnabled: boolean;
  reducedMotion: boolean;
  onClose: () => void;
  onSaveSlot: (slotId: string) => void;
  onLoadSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onToggleReducedMotion: () => void;
  devMode?: boolean;
  onToggleDevMode?: () => void;
  onOpenDevPanel?: () => void;
  onUpdateAppearance?: (patch: Partial<AppearanceDNA>) => void;
  onReturnToTitle?: () => void;
  profile?: UserProfile | null;
  authLoading?: boolean;
  cloudSaves?: CloudSaveRow[];
  syncBusySlot?: string | null;
  metaSyncing?: boolean;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
  onUpdateDisplayName?: (name: string) => Promise<void>;
  onRefreshCloud?: () => void;
  onSyncMeta?: () => void;
  onUploadCloudSlot?: (slotId: string) => void;
  onDownloadCloudSlot?: (slotId: string) => void;
  onDeleteCloudSlot?: (slotId: string) => void;
  onOpenLeaderboard?: () => void;
  onOpenAdmin?: () => void;
  onOpenChangelog?: () => void;
}

export const DrawerMenu: React.FC<DrawerMenuProps> = ({
  open,
  initialSection = 'menu',
  gameState,
  saveSlots,
  ancestors,
  unlockedAchievements,
  theme,
  soundEnabled,
  reducedMotion,
  onClose,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportJson,
  onImportJson,
  onToggleTheme,
  onToggleSound,
  onToggleReducedMotion,
  devMode = false,
  onToggleDevMode,
  onOpenDevPanel,
  onUpdateAppearance,
  onReturnToTitle,
  profile = null,
  authLoading = false,
  cloudSaves = [],
  syncBusySlot = null,
  metaSyncing = false,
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
  onOpenChangelog,
}) => {
  const [section, setSection] = useState<DrawerSection>(initialSection);
  const fileRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) setSection(initialSection);
  }, [open, initialSection]);

  if (!open) return null;

  const unlockedSet = new Set(unlockedAchievements);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="tm-drawer-backdrop" onClick={onClose}>
      <aside
        className={`tm-drawer-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        aria-label="เมนูหลักและตั้งค่า"
      >
        <div className="tm-row-between">
          <div className="tm-row">
            <SealBadge text="สมุด" size={30} tone="cinnabar" reducedMotion={reducedMotion} />
            <strong>เมนูหลัก</strong>
          </div>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
            <X size={18} />
          </button>
        </div>

        <div className="tm-option-pills">
          <button
            type="button"
            className={`tm-pill-btn ${section === 'menu' ? 'active' : ''}`}
            onClick={() => setSection('menu')}
          >
            ตั้งค่า & คีย์ลัด
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${section === 'cloud' ? 'active' : ''}`}
            onClick={() => setSection('cloud')}
          >
            {profile ? 'บัญชี (ออนไลน์)' : 'บัญชี & คลาวด์'}
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${section === 'slots' ? 'active' : ''}`}
            onClick={() => setSection('slots')}
          >
            ช่องเซฟ (5)
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${section === 'ancestors' ? 'active' : ''}`}
            onClick={() => setSection('ancestors')}
          >
            ประวัติตระกูล
          </button>
          <button
            type="button"
            className={`tm-pill-btn ${section === 'achievements' ? 'active' : ''}`}
            onClick={() => setSection('achievements')}
          >
            ตรา ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </button>
          {gameState && onUpdateAppearance && (
            <button
              type="button"
              className={`tm-pill-btn ${section === 'appearance' ? 'active' : ''}`}
              onClick={() => setSection('appearance')}
            >
              แต่งโฉม
            </button>
          )}
        </div>

        {/* Section: Settings & Shortcuts */}
        {section === 'menu' && (
          <div className="tm-stack" style={{ gap: '0.65rem' }}>
            <div className="tm-card tm-stack" style={{ gap: '0.5rem' }}>
              <button type="button" className="tm-btn tm-btn-block" onClick={onToggleTheme}>
                {theme === 'xuan' ? <Moon size={16} /> : <Sun size={16} />}
                <span>ธีมปัจจุบัน: {theme === 'xuan' ? 'กระดาษซวน (สว่าง)' : 'หมึกยามค่ำ (มืด)'}</span>
              </button>
              <button type="button" className="tm-btn tm-btn-block" onClick={onToggleSound}>
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                <span>เสียงสังเคราะห์จีนโบราณ: {soundEnabled ? 'เปิด' : 'ปิด'}</span>
              </button>
              <button type="button" className="tm-btn tm-btn-block" onClick={onToggleReducedMotion}>
                <Sparkles size={16} />
                <span>ลดแอนิเมชันและอนุภาค: {reducedMotion ? 'เปิดใช้งาน' : 'ปิด'}</span>
              </button>
              {onOpenChangelog && (
                <button
                  type="button"
                  className="tm-btn tm-btn-gold tm-btn-block"
                  onClick={() => {
                    onClose();
                    onOpenChangelog();
                  }}
                >
                  <ScrollText size={16} />
                  <span>บันทึกการอัปเดต ({APP_VERSION})</span>
                </button>
              )}
              {onToggleDevMode && (
                <button
                  type="button"
                  className={`tm-btn tm-btn-block ${devMode ? 'tm-btn-gold' : ''}`}
                  onClick={onToggleDevMode}
                >
                  <Wrench size={16} />
                  <span>โหมดนักพัฒนา (Dev Mode): {devMode ? 'เปิดอยู่' : 'ปิด'}</span>
                </button>
              )}
              {devMode && onOpenDevPanel && gameState && (
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    onClose();
                    onOpenDevPanel();
                  }}
                >
                  <Wrench size={16} />
                  <span>เปิดแผงเครื่องมือทดสอบทันที</span>
                </button>
              )}
            </div>

            <div className="tm-card">
              <div className="tm-section-header">
                <h3 className="tm-section-title">
                  <Keyboard size={15} />
                  <span>คีย์ลัดโต๊ะหนังสือ</span>
                </h3>
              </div>
              <div className="tm-stack" style={{ gap: '0.4rem', fontSize: '0.84rem' }}>
                <div className="tm-row-between">
                  <span>ผ่านไป 1 ปี</span>
                  <span>
                    <kbd className="tm-kbd">Space</kbd> / <kbd className="tm-kbd">Enter</kbd>
                  </span>
                </div>
                <div className="tm-row-between">
                  <span>เปิดหน้ากิจกรรม</span>
                  <kbd className="tm-kbd">1</kbd>
                </div>
                <div className="tm-row-between">
                  <span>เปิดหน้าราชสำนัก</span>
                  <kbd className="tm-kbd">2</kbd>
                </div>
                <div className="tm-row-between">
                  <span>เปิดหน้ายุทธภพ</span>
                  <kbd className="tm-kbd">3</kbd>
                </div>
                <div className="tm-row-between">
                  <span>เปิดหน้าสัมพันธ์</span>
                  <kbd className="tm-kbd">4</kbd>
                </div>
                <div className="tm-row-between">
                  <span>เปิดหน้าทรัพย์สิน</span>
                  <kbd className="tm-kbd">5</kbd>
                </div>
                <div className="tm-row-between">
                  <span>วนสลับหน้าถัดไป / ย้อนกลับ</span>
                  <span>
                    <kbd className="tm-kbd">Tab</kbd> / <kbd className="tm-kbd">Shift+Tab</kbd>
                  </span>
                </div>
                <div className="tm-row-between">
                  <span>ย้อนชะตา 1 ปี</span>
                  <kbd className="tm-kbd">Ctrl+Z</kbd>
                </div>
                <div className="tm-row-between">
                  <span>สลับเปิด/ปิดเสียง</span>
                  <kbd className="tm-kbd">M</kbd>
                </div>
                <div className="tm-row-between">
                  <span>สลับธีมกระดาษซวน/หมึกยามค่ำ</span>
                  <kbd className="tm-kbd">T</kbd>
                </div>
                <div className="tm-muted" style={{ fontSize: '0.76rem', marginTop: '0.2rem' }}>
                  * รองรับทั้งคีย์บอร์ดภาษาไทยและภาษาอังกฤษ
                </div>
              </div>
            </div>

            {onReturnToTitle && (
              <button type="button" className="tm-btn tm-btn-danger tm-btn-block" onClick={onReturnToTitle}>
                <span>กลับหน้าแรก</span>
              </button>
            )}
          </div>
        )}

        {/* Section: Account, Cloud Sync, Leaderboard & Admin */}
        {section === 'cloud' && (
          <AccountCloudSection
            profile={profile}
            authLoading={authLoading}
            gameState={gameState}
            saveSlots={saveSlots}
            cloudSaves={cloudSaves}
            syncBusySlot={syncBusySlot}
            metaSyncing={metaSyncing}
            onSignInGoogle={() => onSignInGoogle?.()}
            onSignOut={() => onSignOut?.()}
            onUpdateDisplayName={async (name) => {
              if (onUpdateDisplayName) await onUpdateDisplayName(name);
            }}
            onRefreshCloud={() => onRefreshCloud?.()}
            onSyncMeta={() => onSyncMeta?.()}
            onUploadCloudSlot={(slotId) => onUploadCloudSlot?.(slotId)}
            onDownloadCloudSlot={(slotId) => onDownloadCloudSlot?.(slotId)}
            onDeleteCloudSlot={(slotId) => onDeleteCloudSlot?.(slotId)}
            onOpenLeaderboard={() => onOpenLeaderboard?.()}
            onOpenAdmin={() => onOpenAdmin?.()}
          />
        )}

        {/* Section: 5 Save Slots + JSON Export/Import */}
        {section === 'slots' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-row" style={{ gap: '0.45rem' }}>
              {gameState && (
                <button type="button" className="tm-btn tm-btn-gold" style={{ flex: 1 }} onClick={onExportJson}>
                  <Download size={15} />
                  <span>ส่งออก JSON</span>
                </button>
              )}
              <button
                type="button"
                className="tm-btn"
                style={{ flex: 1 }}
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={15} />
                <span>นำเข้า JSON</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>

            {saveSlots.map((slot) => (
              <div key={slot.slotId} className="tm-card">
                <div className="tm-row-between">
                  <strong>{slot.label}</strong>
                  <span className="tm-badge">{slot.empty ? 'ว่าง' : `รุ่นที่ ${slot.generation}`}</span>
                </div>
                {slot.empty ? (
                  <div className="tm-muted" style={{ fontSize: '0.78rem', margin: '0.25rem 0' }}>
                    ยังไม่มีบันทึกในช่องนี้
                  </div>
                ) : (
                  <div className="tm-muted" style={{ fontSize: '0.78rem', margin: '0.25rem 0' }}>
                    {slot.fullName} · อายุ {slot.age} ปี · {formatCurrency(slot.silver, { compact: true })}
                  </div>
                )}
                <div className="tm-row" style={{ gap: '0.35rem', marginTop: '0.35rem' }}>
                  {gameState && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      onClick={() => {
                        playSound('seal');
                        onSaveSlot(slot.slotId);
                      }}
                    >
                      <Save size={13} />
                      <span>บันทึก</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm"
                    disabled={slot.empty}
                    onClick={() => {
                      playSound('gong');
                      onLoadSlot(slot.slotId);
                    }}
                  >
                    <FolderOpen size={13} />
                    <span>โหลด</span>
                  </button>
                  {!slot.empty && (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      onClick={() => onDeleteSlot(slot.slotId)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Section: Hall of Ancestors */}
        {section === 'ancestors' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-row">
              <ScrollText size={16} />
              <strong>ประวัติตระกูล ({ancestors.length} นาม)</strong>
            </div>
            {ancestors.length === 0 ? (
              <div className="tm-card tm-muted" style={{ textAlign: 'center' }}>
                ยังไม่มีป้ายจารึกบรรพชน จงใช้ชีวิตจนสิ้นอายุขัยเพื่อจารึกชื่อไว้ ณ ที่นี้
              </div>
            ) : (
              [...ancestors].reverse().map((anc) => (
                <div key={anc.id} className="tm-npc-card">
                  <ChinesePortrait
                    dna={anc.appearance}
                    age={anc.ageAtDeath}
                    gender={anc.gender}
                    size={58}
                    theme={theme}
                    showFrame
                    reducedMotion={reducedMotion}
                  />
                  <div className="tm-npc-body">
                    <div className="tm-npc-name-row">
                      <strong>{anc.fullName}</strong>
                      <span className="tm-badge tm-badge-cinnabar">{anc.epitaphTitle}</span>
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
                      รุ่นที่ {anc.generation} · อายุ {anc.ageAtDeath} ปี · {anc.score.toLocaleString('en-US')} แต้ม
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                      {anc.causeOfDeath} · {formatCurrency(anc.finalWealth, { compact: true })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Section: 28 Achievements */}
        {section === 'achievements' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-row-between">
              <div className="tm-row">
                <Award size={16} />
                <strong>ตราความสำเร็จถาวร</strong>
              </div>
              <span className="tm-badge tm-badge-gold">
                {unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>
            <div className="tm-achievement-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`tm-achievement-card ${unlocked ? 'unlocked' : 'locked'}`}
                  >
                    <SealBadge
                      text={unlocked ? 'ตรา' : 'ล็อก'}
                      size={32}
                      tone={unlocked ? 'cinnabar' : 'ink'}
                      reducedMotion={reducedMotion}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.78rem' }}>{ach.title}</div>
                      <div className="tm-muted" style={{ fontSize: '0.68rem', lineHeight: 1.35 }}>
                        {ach.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section: Customize Appearance */}
        {section === 'appearance' && gameState && onUpdateAppearance && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-row">
              <Palette size={16} />
              <strong>ปรับแต่งทรงผมและเสื้อผ้า</strong>
            </div>
            <AppearanceEditor
              value={gameState.appearance}
              onChange={(next) => onUpdateAppearance(next)}
              gender={gameState.character.gender}
              age={gameState.character.age}
              qiRealm={gameState.jianghu.qiRealm}
              disguisedAsMale={gameState.court.disguisedAsMale}
              theme={theme}
              reducedMotion={reducedMotion}
              allowWardrobeOverride
              compact
            />
          </div>
        )}
      </aside>
    </div>
  );
};

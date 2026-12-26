import React from 'react';
import {
  Award,
  Bug,
  Download,
  FolderOpen,
  Ghost,
  LogIn,
  Moon,
  Music,
  Play,
  ScrollText,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  Dice5,
  AlertTriangle,
} from 'lucide-react';
import { APP_VERSION } from '../../data/changelog';
import type { AncestorRecord, GameState, SaveSlotMeta, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface TitleScreenProps {
  hasAutoSave: boolean;
  autoSaveState: GameState | null;
  saveSlots: SaveSlotMeta[];
  ancestors: AncestorRecord[];
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  theme: ThemeMode;
  soundEnabled: boolean;
  musicEnabled: boolean;
  reducedMotion: boolean;
  onContinue: () => void;
  onNewLife: () => void;
  onQuickStart: () => void;
  onOpenLoadSlots: () => void;
  onOpenAncestors: () => void;
  onOpenAchievements: () => void;
  onInstallApp: () => void;
  canInstallApp?: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  accountDisplayName?: string | null;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  authLoading?: boolean;
  supabaseConfigured?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'saved' | 'error';
  cloudSlotsUsed?: number;
  isGhostMode?: boolean;
  onSignInGoogle?: () => void;
  onEnterGhostMode?: () => void;
  onExitGhostMode?: () => void;
  onOpenAccount?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenChangelog?: () => void;
  onOpenBugReport?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasAutoSave,
  autoSaveState,
  saveSlots,
  ancestors,
  unlockedAchievementsCount,
  totalAchievementsCount,
  theme,
  soundEnabled,
  musicEnabled,
  onContinue,
  onNewLife,
  onQuickStart,
  onOpenLoadSlots,
  onOpenAncestors,
  onOpenAchievements,
  onInstallApp,
  canInstallApp = false,
  onToggleTheme,
  onToggleSound,
  onToggleMusic,
  accountDisplayName = null,
  isSignedIn = false,
  isAdmin = false,
  authLoading = false,
  supabaseConfigured = true,
  cloudSyncStatus = 'idle',
  cloudSlotsUsed = 0,
  isGhostMode = false,
  onSignInGoogle,
  onEnterGhostMode,
  onExitGhostMode,
  onOpenAccount,
  onOpenLeaderboard,
  onOpenChangelog,
  onOpenBugReport,
}) => {
  const filledSlots = saveSlots.filter((s) => !s.empty).length;

  return (
    <main className="tm-hero-title-screen">
      {/* Full-bleed atmospheric backdrop shared across mobile & desktop */}
      <div className="tm-hero-backdrop" aria-hidden="true">
        <img
          src="./images/hero-courtyard.webp"
          alt=""
          className="tm-hero-photo"
          fetchPriority="high"
          decoding="async"
        />
        <div className="tm-hero-vignette" />
      </div>

      {/* Floating Quick Controls */}
      <div className="tm-hero-floating-bar">
        <div className="tm-row" style={{ gap: '0.42rem' }}>
          <button
            type="button"
            className="tm-hero-pill-btn"
            onClick={onToggleMusic}
            title={musicEnabled ? 'ปิดเพลงบรรยากาศ' : 'เปิดเพลงบรรยากาศ'}
          >
            <Music size={15} />
            <span>{musicEnabled ? 'เพลงเปิด' : 'เพลงปิด'}</span>
          </button>
          <button
            type="button"
            className="tm-hero-pill-btn"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
        <button
          type="button"
          className="tm-hero-pill-btn"
          onClick={onToggleTheme}
          title="สลับธีม"
        >
          {theme === 'xuan' ? <Moon size={15} /> : <Sun size={15} />}
          <span>{theme === 'xuan' ? 'โหมดมืด' : 'โหมดสว่าง'}</span>
        </button>
      </div>

      <div className="tm-hero-layout">
        {/* Hero Brand Copy (Top on mobile, Left column on desktop) */}
        <section className="tm-hero-top">
          <div className="tm-hero-copy">
            <div className="tm-hero-eyebrow">เกมจำลองชีวิตจีนโบราณ</div>
            <h1 className="tm-hero-title">
              <span className="tm-hero-title-main">
                ลิขิต<em className="tm-hero-title-accent">ฟ้า</em>
              </span>
              <button
                type="button"
                className="tm-hero-version"
                onClick={onOpenChangelog}
                title="ดูบันทึกการอัปเดต"
              >
                {APP_VERSION}
              </button>
              <span
                className="tm-badge tm-badge-cinnabar"
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.03em',
                  alignSelf: 'center',
                  verticalAlign: 'middle',
                }}
              >
                เบต้าเทส
              </span>
            </h1>
            <p className="tm-hero-tagline">ชะตาเหนือแผ่นดิน</p>
            <p className="tm-hero-desc">
              ชีวิตจริงมีรอบเดียว ที่นี่เกิดใหม่ได้ไม่จำกัด
              จะเป็นจ้วงหยวน เจ้าสำนัก คหบดี หรือราชันกบฏ ก็ลิขิตเองได้
            </p>
          </div>
        </section>

        {/* Action Sheet (Rounded bottom sheet on mobile, Floating luxury card on desktop) */}
        <section className="tm-hero-sheet">
          <div className="tm-hero-sheet-inner">
            {authLoading ? (
              <div className="tm-hero-callout" style={{ textAlign: 'center', padding: '1.1rem 0.9rem' }}>
                <strong style={{ display: 'block', marginBottom: '0.25rem' }}>กำลังตรวจสอบบัญชีออนไลน์...</strong>
                <span className="tm-muted" style={{ fontSize: '0.82rem' }}>
                  กรุณารอสักครู่ ระบบกำลังเชื่อมต่อไปยังเซิร์ฟเวอร์
                </span>
              </div>
            ) : !isSignedIn && !isGhostMode ? (
              <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.55rem', padding: '0.95rem 1rem' }}>
                <div className="tm-row" style={{ gap: '0.45rem', alignItems: 'center' }}>
                  <LogIn size={18} color="#b8841f" />
                  <strong style={{ fontSize: '0.98rem' }}>เข้าสู่ระบบเพื่อบันทึกออนไลน์</strong>
                </div>
                <p className="tm-muted" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.55 }}>
                  บัญชีออนไลน์จะบันทึกชะตาชีวิตขึ้นคลาวด์แบบเรียลไทม์อัตโนมัติ
                  หรือจะทดลองเล่นแบบโหมดผีก็ได้ (ไม่บันทึกขึ้นคลาวด์)
                </p>
                {supabaseConfigured ? (
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary tm-btn-lg tm-btn-block tm-hero-cta"
                    onClick={onSignInGoogle}
                  >
                    <LogIn size={18} />
                    <span>เข้าสู่ระบบด้วย Google</span>
                  </button>
                ) : (
                  <div
                    className="tm-badge tm-badge-cinnabar"
                    style={{
                      justifyContent: 'center',
                      padding: '0.5rem 0.7rem',
                      whiteSpace: 'normal',
                      textAlign: 'center',
                      lineHeight: 1.4,
                      borderRadius: '12px',
                      width: '100%',
                    }}
                  >
                    ยังไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ออนไลน์ได้ กรุณาตรวจสอบการตั้งค่า
                  </div>
                )}
                {onEnterGhostMode && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-block tm-hero-secondary-btn"
                    onClick={onEnterGhostMode}
                  >
                    <Ghost size={17} />
                    <span>เล่นแบบโหมดผี (ไม่บันทึกคลาวด์)</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {isGhostMode && !isSignedIn && (
                  <div
                    className="tm-card tm-row-between"
                    style={{
                      gap: '0.5rem',
                      padding: '0.55rem 0.75rem',
                      borderColor: 'var(--border-gold)',
                      background: 'rgba(128, 128, 128, 0.08)',
                    }}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700 }}>
                      <Ghost size={15} />
                      <span>โหมดผี · ไม่บันทึกคลาวด์</span>
                    </div>
                    {onExitGhostMode && (
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-ghost"
                        onClick={onExitGhostMode}
                      >
                        ออกโหมดผี
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-lg tm-btn-block tm-hero-cta"
                  onClick={onNewLife}
                >
                  <Sparkles size={18} />
                  <span>เริ่มชีวิตใหม่ (แต่งหน้าตา)</span>
                </button>

                {hasAutoSave && autoSaveState && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-lg tm-btn-block tm-hero-continue"
                    onClick={onContinue}
                  >
                    <Play size={17} />
                    <span>
                      เล่นต่อ · {autoSaveState.character.fullName} ({autoSaveState.character.age} ปี)
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="tm-btn tm-btn-block tm-hero-secondary-btn"
                  onClick={onQuickStart}
                >
                  <Dice5 size={17} />
                  <span>สุ่มชะตาเริ่มเล่นทันที</span>
                </button>

                {hasAutoSave && autoSaveState && (
                  <div className="tm-hero-save-hint">
                    {isGhostMode && !isSignedIn ? (
                      <>โหมดผี: {autoSaveState.dynasty.name} รุ่นที่ {autoSaveState.generation} · ปิดหน้านี้ข้อมูลจะหาย (ไม่บันทึกคลาวด์)</>
                    ) : (
                      <>
                        บันทึกล่าสุด: {autoSaveState.dynasty.name} รุ่นที่ {autoSaveState.generation} ·{' '}
                        {formatCurrency(autoSaveState.silver, { compact: true })}
                        {cloudSyncStatus === 'syncing'
                          ? ' · กำลังซิงก์...'
                          : cloudSyncStatus === 'error'
                            ? ' · ซิงก์ไม่สำเร็จ'
                            : ' · ออนไลน์เรียลไทม์'}
                      </>
                    )}
                  </div>
                )}
              </>
            )}

            <div className="tm-title-quick-row">
              <button type="button" className="tm-btn tm-hero-tile-btn" onClick={onOpenAncestors}>
                <ScrollText size={15} />
                <span>ประวัติตระกูล ({ancestors.length})</span>
              </button>
              <button type="button" className="tm-btn tm-hero-tile-btn" onClick={onOpenAchievements}>
                <Award size={15} />
                <span>ตราสำเร็จ ({unlockedAchievementsCount}/{totalAchievementsCount})</span>
              </button>
            </div>

            {isAdmin ? (
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-block tm-hero-tile-btn"
                onClick={onOpenLoadSlots}
              >
                <FolderOpen size={15} />
                <span>โหลดช่องเซฟ (Admin) {filledSlots > 0 ? `(${filledSlots}/5 ช่องที่มีบันทึก)` : '(ยังว่าง)'}</span>
              </button>
            ) : (
              isSignedIn &&
              onOpenAccount && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-block tm-hero-tile-btn"
                  onClick={onOpenAccount}
                >
                  <FolderOpen size={15} />
                  <span>ช่องเซฟออนไลน์ ({cloudSlotsUsed}/3 ช่อง)</span>
                </button>
              )
            )}

            {(onOpenAccount || onOpenLeaderboard) && (
              <div className="tm-title-quick-row">
                {onOpenLeaderboard && (
                  <button
                    type="button"
                    className="tm-btn tm-btn-gold tm-hero-tile-btn"
                    onClick={onOpenLeaderboard}
                  >
                    <Trophy size={15} />
                    <span>กระดานผู้นำ</span>
                  </button>
                )}
                {onOpenAccount && (
                  <button
                    type="button"
                    className="tm-btn tm-hero-tile-btn"
                    onClick={onOpenAccount}
                  >
                    {accountDisplayName ? <UserCheck size={15} /> : <LogIn size={15} />}
                    <span className="tm-ellipsis">
                      {accountDisplayName ? accountDisplayName : 'บัญชี & คลาวด์'}
                    </span>
                  </button>
                )}
              </div>
            )}

            <div className="tm-hero-callout">
              <div className="tm-hero-callout-title">
                <AlertTriangle size={15} color="#b8841f" />
                <span>เกมยังอยู่ในช่วงเบต้าเทส (Beta)</span>
              </div>
              <div>
                ระบบ ความสมดุล และข้อมูลเกมอาจมีการปรับปรุงระหว่างช่วงทดสอบ
                หากพบบั๊กหรือข้อเสนอแนะโปรดแจ้งผู้ดูแลระบบ — เกมจำลองชะตาตั้งแต่ 0 ปีจนแก่เฒ่า
                ทุกบุญคุณความแค้นอาจสืบทอดถึงรุ่นลูกหลาน
              </div>
              {onOpenBugReport && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-block"
                  style={{ marginTop: '0.55rem', borderColor: 'var(--border-gold)' }}
                  onClick={onOpenBugReport}
                >
                  <Bug size={14} color="var(--accent-cinnabar)" />
                  <span>แจ้งบัค / รายงานปัญหา</span>
                </button>
              )}
            </div>

            <div className="tm-hero-footer">
              <button
                type="button"
                className="tm-hero-version-link"
                onClick={onOpenChangelog}
              >
                ลิขิตฟ้า · {APP_VERSION} · บันทึกอัปเดต
              </button>
              <button
                type="button"
                className="tm-hero-install-btn"
                onClick={onInstallApp}
              >
                <Download size={14} />
                <span>{canInstallApp ? 'ติดตั้งเกม' : 'เพิ่มลงหน้าจอหลัก'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

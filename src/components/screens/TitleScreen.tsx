import React from 'react';
import {
  Award,
  Download,
  FolderOpen,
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
  onOpenAccount?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenChangelog?: () => void;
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
  onOpenAccount,
  onOpenLeaderboard,
  onOpenChangelog,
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
                บันทึกล่าสุด: {autoSaveState.dynasty.name} รุ่นที่ {autoSaveState.generation} ·{' '}
                {formatCurrency(autoSaveState.silver, { compact: true })}
              </div>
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

            <button
              type="button"
              className="tm-btn tm-btn-sm tm-btn-block tm-hero-tile-btn"
              onClick={onOpenLoadSlots}
            >
              <FolderOpen size={15} />
              <span>โหลดช่องเซฟ {filledSlots > 0 ? `(${filledSlots}/5 ช่องที่มีบันทึก)` : '(ยังว่าง)'}</span>
            </button>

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
                <span>คำเตือนจากหอลิขิตฟ้า</span>
              </div>
              <div>
                เกมนี้จำลองชะตาชีวิตตั้งแต่แรกเกิดวัยทารก 0 ปีจนถึงแก่เฒ่า
                ทุกบุญคุณความแค้นอาจสืบทอดต่อไปยังรุ่นลูกรุ่นหลาน
              </div>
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

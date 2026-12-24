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
}) => {
  const filledSlots = saveSlots.filter((s) => !s.empty).length;

  return (
    <main className="tm-hero-title-screen">
      {/* Top Full-Bleed Ancient Chinese Ink-Wash Watercolor Hero */}
      <section className="tm-hero-top">
        <img
          src="./images/hero-courtyard.webp"
          alt="ศาลาจีนโบราณใต้แสงจันทร์และโคมแดง"
          className="tm-hero-photo"
          fetchPriority="high"
          decoding="async"
        />
        <div className="tm-hero-vignette" aria-hidden="true" />

        {/* Floating Quick Controls */}
        <div className="tm-hero-floating-bar">
          <div className="tm-row" style={{ gap: '0.38rem' }}>
            <button
              type="button"
              className="tm-hero-pill-btn"
              onClick={onToggleMusic}
              title={musicEnabled ? 'ปิดเพลงบรรยากาศ' : 'เปิดเพลงบรรยากาศ'}
            >
              <Music size={14} />
              <span>{musicEnabled ? 'เพลงเปิด' : 'เพลงปิด'}</span>
            </button>
            <button
              type="button"
              className="tm-hero-pill-btn"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
          </div>
          <button
            type="button"
            className="tm-hero-pill-btn"
            onClick={onToggleTheme}
            title="สลับธีม"
          >
            {theme === 'xuan' ? <Moon size={14} /> : <Sun size={14} />}
            <span>{theme === 'xuan' ? 'โหมดมืด' : 'โหมดสว่าง'}</span>
          </button>
        </div>

        <div className="tm-hero-copy">
          <h1 className="tm-hero-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <span>
              ลิขิต<span>ฟ้า</span>
            </span>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                padding: '0.16rem 0.48rem',
                borderRadius: 999,
                background: 'rgba(224, 184, 90, 0.24)',
                border: '1px solid rgba(255, 224, 132, 0.72)',
                color: '#ffe89a',
                lineHeight: 1.2,
                verticalAlign: 'middle',
                transform: 'translateY(-3px)',
              }}
            >
              v1
            </span>
          </h1>
          <p className="tm-hero-tagline">ชะตาเหนือแผ่นดิน · เกมจำลองชีวิตจีนโบราณ</p>
          <p className="tm-hero-desc">
            ชีวิตจริงมีรอบเดียว ที่นี่เกิดใหม่ได้ไม่จำกัด จะเป็นจ้วงหยวน เจ้าสำนัก คหบดี
            หรือราชันกบฏ ก็ลิขิตเองได้
          </p>
        </div>
      </section>

      {/* Bottom Rounded Action Sheet */}
      <section className="tm-hero-sheet">
        <div className="tm-hero-sheet-inner">
          <button
            type="button"
            className="tm-btn tm-btn-primary tm-btn-lg tm-btn-block"
            style={{ borderRadius: 14, padding: '0.88rem' }}
            onClick={onNewLife}
          >
            <Sparkles size={18} />
            <span>เริ่มชีวิตใหม่ (แต่งหน้าตา)</span>
          </button>

          {hasAutoSave && autoSaveState && (
            <button
              type="button"
              className="tm-btn tm-btn-lg tm-btn-block"
              style={{ borderRadius: 14, borderColor: 'var(--border-gold)' }}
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
            className="tm-btn tm-btn-block"
            style={{ borderRadius: 14, padding: '0.7rem' }}
            onClick={onQuickStart}
          >
            <Dice5 size={17} />
            <span>สุ่มชะตาเริ่มเล่นทันที</span>
          </button>

          {hasAutoSave && autoSaveState && (
            <div className="tm-muted" style={{ textAlign: 'center', fontSize: '0.75rem' }}>
              บันทึกล่าสุด: {autoSaveState.dynasty.name} รุ่นที่ {autoSaveState.generation} ·{' '}
              {formatCurrency(autoSaveState.silver, { compact: true })}
            </div>
          )}

          <div className="tm-title-quick-row">
            <button type="button" className="tm-btn" style={{ borderRadius: 12 }} onClick={onOpenAncestors}>
              <ScrollText size={15} />
              <span>หอจดหมายเหตุ ({ancestors.length})</span>
            </button>
            <button type="button" className="tm-btn" style={{ borderRadius: 12 }} onClick={onOpenAchievements}>
              <Award size={15} />
              <span>ตราสำเร็จ ({unlockedAchievementsCount}/{totalAchievementsCount})</span>
            </button>
          </div>

          <button
            type="button"
            className="tm-btn tm-btn-sm tm-btn-block"
            style={{ borderRadius: 12 }}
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
                  className="tm-btn tm-btn-gold"
                  style={{ borderRadius: 12 }}
                  onClick={onOpenLeaderboard}
                >
                  <Trophy size={15} />
                  <span>กระดานผู้นำ</span>
                </button>
              )}
              {onOpenAccount && (
                <button
                  type="button"
                  className="tm-btn"
                  style={{ borderRadius: 12 }}
                  onClick={onOpenAccount}
                >
                  {accountDisplayName ? <UserCheck size={15} /> : <LogIn size={15} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {accountDisplayName ? accountDisplayName : 'บัญชี & คลาวด์'}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="tm-hero-callout">
            <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <AlertTriangle size={15} color="#b8841f" />
              <span>คำเตือนจากหอลิขิตฟ้า</span>
            </div>
            <div>
              เกมนี้จำลองชะตาชีวิตตั้งแต่แรกเกิดวัยทารก 0 ปีจนถึงแก่เฒ่า
              ทุกบุญคุณความแค้นอาจสืบทอดต่อไปยังรุ่นลูกรุ่นหลาน
            </div>
          </div>

          <div className="tm-hero-footer">
            <span>ลิขิตฟ้า · v1 · เกมจำลองชีวิตจีนโบราณ</span>
            <button
              type="button"
              onClick={onInstallApp}
              style={{
                border: 'none',
                background: 'transparent',
                color: theme === 'xuan' ? '#7d5612' : 'var(--accent-gold-bright)',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 4px',
              }}
            >
              <Download size={14} />
              <span>{canInstallApp ? 'ติดตั้งเกม' : 'เพิ่มลงหน้าจอหลัก'}</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};

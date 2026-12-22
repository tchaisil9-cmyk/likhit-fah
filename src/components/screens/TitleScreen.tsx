import React from 'react';
import {
  Award,
  Download,
  FolderOpen,
  Moon,
  Music,
  Play,
  ScrollText,
  Sparkles,
  Sun,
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
}) => {
  const filledSlots = saveSlots.filter((s) => !s.empty).length;

  return (
    <main className="tm-hero-title-screen">
      {/* Top Full-Bleed Ancient Chinese Illustrated Hero */}
      <section className="tm-hero-top">
        <svg
          className="tm-hero-art"
          viewBox="0 0 420 360"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Warm Moon */}
          <circle cx="315" cy="92" r="46" fill="#f7e2a8" opacity="0.22" />
          <circle cx="315" cy="92" r="30" fill="#fcebc2" opacity="0.48" />
          {/* Distant Ink Mountains */}
          <path d="M0 240 Q88 148 182 212 Q284 128 420 198 L420 360 L0 360 Z" fill="#132620" opacity="0.72" />
          <path d="M0 278 Q112 204 226 248 Q336 184 420 242 L420 360 L0 360 Z" fill="#101c18" opacity="0.88" />
          {/* Ancient Courtyard Pavilion Silhouette */}
          <path d="M180 184 Q248 150 316 184 L302 196 L194 196 Z" fill="#2d2018" />
          <path d="M196 156 Q248 128 300 156 L290 166 L206 166 Z" fill="#3a281e" />
          <rect x="210" y="196" width="76" height="66" fill="#241912" />
          <rect x="234" y="210" width="28" height="36" rx="2" fill="#e0a94c" opacity="0.46" />
          {/* Glowing Hanging Lanterns */}
          <line x1="78" y1="0" x2="78" y2="86" stroke="#c9a14a" strokeWidth="1.5" opacity="0.7" />
          <ellipse cx="78" cy="102" rx="16" ry="19" fill="#b82e24" />
          <ellipse cx="78" cy="102" rx="10" ry="13" fill="#e86f38" opacity="0.65" />
          <line x1="78" y1="121" x2="78" y2="144" stroke="#e0bc5c" strokeWidth="2.5" />
          <line x1="354" y1="0" x2="354" y2="62" stroke="#c9a14a" strokeWidth="1.5" opacity="0.7" />
          <ellipse cx="354" cy="76" rx="12" ry="15" fill="#b82e24" />
          <line x1="354" y1="91" x2="354" y2="108" stroke="#e0bc5c" strokeWidth="2" />
          {/* Bamboo Foreground */}
          <path d="M24 360 Q28 240 16 140" stroke="#1e4234" strokeWidth="5" fill="none" opacity="0.85" />
          <path d="M48 360 Q42 260 58 185" stroke="#244f3e" strokeWidth="4" fill="none" opacity="0.7" />
          <path d="M18 190 Q46 180 62 194" fill="#265442" opacity="0.65" />
          <path d="M24 238 Q56 226 68 244" fill="#265442" opacity="0.6" />
        </svg>

        {/* Floating Quick Controls */}
        <div className="tm-hero-floating-bar">
          <div className="tm-row" style={{ gap: '0.38rem' }}>
            <button
              type="button"
              className="tm-hero-pill-btn"
              onClick={onToggleMusic}
              aria-label={musicEnabled ? 'ปิดเพลงบรรยากาศ' : 'เปิดเพลงบรรยากาศ'}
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
            aria-label="สลับธีม"
          >
            {theme === 'xuan' ? <Moon size={14} /> : <Sun size={14} />}
            <span>{theme === 'xuan' ? 'โหมดมืด' : 'โหมดสว่าง'}</span>
          </button>
        </div>

        <div className="tm-hero-copy">
          <h1 className="tm-hero-title">
            ลิขิต<span>ฟ้า</span>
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
            <span>ลิขิตฟ้า · เกมจำลองชีวิตจีนโบราณ</span>
            <button
              type="button"
              onClick={onInstallApp}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--accent-gold)',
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

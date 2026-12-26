import React, { useEffect, useState } from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Briefcase,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Ghost,
  Heart,
  MapPin,
  Menu,
  Moon,
  Music,
  ScrollText,
  Smile,
  Sparkles,
  Star,
  Sun,
  Swords,
  Target,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Brain,
  BicepsFlexed,
  Compass,
} from 'lucide-react';
import { ChinesePortrait, CurrencyPill, SceneBanner, StatBar, WarningBanner } from '../common';
import { JournalTimeline } from '../tabs/FateTab';
import { LifeTab } from '../tabs/LifeTab';
import { WorkTab } from '../tabs/WorkTab';
import { ActivitiesTab, type ActivitiesPathSubView } from '../tabs/ActivitiesTab';
import { ClanTab } from '../tabs/ClanTab';
import { WealthTab, type WealthSubView } from '../tabs/WealthTab';
import { QuestsModal } from '../modals/QuestsModal';
import { CharacterDetailModal } from '../modals/CharacterDetailModal';
import { PrisonPanel } from '../modals/PrisonPanel';
import { ERA_MOOD_META, QI_REALM_MAP, REGIONS, SEASON_META } from '../../data';
import {
  checkAgeGate,
  computeDangerWarnings,
  getActivityLimit,
  getActivityRemaining,
  getClaimableQuestCount,
  getKarmaLabel,
  getLifeStageThaiLabel,
  isImprisoned,
  resolveExpression,
  resolveWardrobe,
  travelRegion,
  type ActionResult,
} from '../../engine';
import { REGION_LIST } from '../../data';
import type { GameState, ThemeMode } from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { getTravelCost } from '../../engine';

export type GameTab = 'life' | 'work' | 'wealth' | 'relations' | 'activities';

export interface GameShellProps {
  state: GameState;
  theme: ThemeMode;
  soundEnabled: boolean;
  musicEnabled: boolean;
  reducedMotion: boolean;
  modalOpen: boolean;
  onAdvanceYear: () => void;
  onUndoYear: () => void;
  onAction: (result: ActionResult) => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleReducedMotion: () => void;
  onOpenDrawer: (section?: 'menu' | 'ancestors' | 'achievements' | 'slots' | 'appearance') => void;
  onToggleRoutine?: (habitId: string) => void;
  navRequest?: { target: 'caravan' | 'exam'; nonce: number } | null;
  isGhostMode?: boolean;
  onOpenAccount?: () => void;
  onDeleteAncestors?: (ids: string[], label: string) => void;
  isAdmin?: boolean;
  onSilentUpdateState?: (next: GameState) => void;
}

const GAME_TABS: { id: GameTab; label: string; icon: React.ReactNode }[] = [
  { id: 'life', label: 'ชีวิต', icon: <BookOpen size={18} /> },
  { id: 'work', label: 'การงาน', icon: <Briefcase size={18} /> },
  { id: 'wealth', label: 'ทรัพย์สิน', icon: <Backpack size={18} /> },
  { id: 'relations', label: 'ความสัมพันธ์', icon: <Users size={18} /> },
  { id: 'activities', label: 'กิจกรรม', icon: <Target size={18} /> },
];

export const GameShell: React.FC<GameShellProps> = ({
  state,
  theme,
  soundEnabled,
  musicEnabled,
  reducedMotion,
  modalOpen,
  onAdvanceYear,
  onUndoYear,
  onAction,
  onToggleTheme,
  onToggleSound,
  onToggleMusic,
  onToggleReducedMotion,
  onOpenDrawer,
  onToggleRoutine,
  navRequest,
  isGhostMode = false,
  onOpenAccount,
  onDeleteAncestors,
  isAdmin = false,
  onSilentUpdateState,
}) => {
  const [activeTab, setActiveTab] = useState<GameTab>('life');
  const [wealthSubView, setWealthSubView] = useState<WealthSubView>('hub');
  const [activitiesSubView, setActivitiesSubView] = useState<ActivitiesPathSubView>('hub');
  const [statsExpanded, setStatsExpanded] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopLayout(e.matches);
    setIsDesktopLayout(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const handleOpenCaravan = () => {
    setWealthSubView('caravan');
    setActiveTab('wealth');
  };

  useEffect(() => {
    if (!navRequest) return;
    if (navRequest.target === 'caravan') {
      setWealthSubView('caravan');
      setActiveTab('wealth');
    } else if (navRequest.target === 'exam') {
      setActivitiesSubView('exam');
      setActiveTab('activities');
    }
  }, [navRequest]);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [travelSheetOpen, setTravelSheetOpen] = useState(false);
  const [charDetailOpen, setCharDetailOpen] = useState(false);

  useEffect(() => {
    if (!travelSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setTravelSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [travelSheetOpen]);

  const warnings = computeDangerWarnings(state);
  const claimableQuestCount = getClaimableQuestCount(state);
  const region = REGIONS[state.character.regionId];
  const moodMeta = ERA_MOOD_META[state.dynasty.mood];
  const seasonMeta = SEASON_META[state.dynasty.season];
  const qiDef = QI_REALM_MAP[state.jianghu.qiRealm];
  const wardrobe = resolveWardrobe(state);
  const hasSevereCondition = state.character.conditions.some((c) => c.severity >= 2);
  const expression = resolveExpression(state.stats, hasSevereCondition);
  const undoCount = state.undoHistory?.length ?? (state.undoSnapshot ? 1 : 0);
  const canUndo = undoCount > 0;
  const imprisoned = isImprisoned(state);
  const stageLabel = getLifeStageThaiLabel(state.character.age);

  const tickerItems = React.useMemo(() => {
    const items: string[] = [
      `📜 ${state.dynasty.name} รัชศก${state.dynasty.emperorTitle} ปีที่ ${state.dynasty.reignYear} · ${moodMeta.label}`,
      `🌾 ราคาข้าวสาร${state.dynasty.grainPriceMod >= 1.35 ? 'พุ่งสูง' : state.dynasty.grainPriceMod <= 0.85 ? 'ถูกลง' : 'ทรงตัว'} (${Math.round(state.dynasty.grainPriceMod * 100)}%)`,
      `📍 อาศัยอยู่ที่ ${region.name} · ความมั่นคงราชสำนัก ${state.dynasty.stability}%`,
      `⭐ ชื่อเสียง ${state.stats.reputation} · ${getKarmaLabel(state.stats.karma)}`,
    ];
    for (const r of state.marketRumors.slice(0, 2)) {
      items.push(`🏮 ข่าวลือตลาด: ${r.headline}`);
    }
    return items;
  }, [
    moodMeta.label,
    region.name,
    state.dynasty.emperorTitle,
    state.dynasty.grainPriceMod,
    state.dynasty.name,
    state.dynasty.reignYear,
    state.dynasty.stability,
    state.marketRumors,
    state.stats.karma,
    state.stats.reputation,
  ]);
  const genderLabel = state.character.gender === 'male' ? 'ชาย' : 'หญิง';
  const roleShort =
    state.court.officeRank !== 0
      ? state.court.officeTitle
      : state.court.innerPalaceRank > 0
        ? state.court.innerPalaceTitle
        : state.jianghu.sectId
          ? 'ชาวยุทธ์'
          : stageLabel;
  const gTravel = checkAgeGate(state.character.age, 'travel_region');

  // Global keyboard shortcuts using physical e.code so they work on BOTH Thai & English layouts
  useEffect(() => {
    const TAB_ORDER: GameTab[] = ['life', 'work', 'wealth', 'relations', 'activities'];
    const DIGIT_TO_TAB: Record<string, GameTab> = {
      Digit1: 'life',
      Numpad1: 'life',
      Digit2: 'work',
      Numpad2: 'work',
      Digit3: 'wealth',
      Numpad3: 'wealth',
      Digit4: 'relations',
      Numpad4: 'relations',
      Digit5: 'activities',
      Numpad5: 'activities',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      const hasOpenDialog = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

      // Ctrl/Cmd+Z undo (physical KeyZ works on Thai layout too)
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !isInput) {
        if (canUndo && !imprisoned && !modalOpen && !questsOpen && !travelSheetOpen && !charDetailOpen && !hasOpenDialog) {
          e.preventDefault();
          onUndoYear();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isInput || modalOpen || questsOpen || travelSheetOpen || charDetailOpen || hasOpenDialog) return;

      // 1-5 jump directly to tabs (same order on mobile & desktop, works on Thai & English layouts)
      const mappedTab = DIGIT_TO_TAB[e.code];
      if (mappedTab) {
        if (imprisoned) return;
        e.preventDefault();
        setActiveTab(mappedTab);
        return;
      }

      // Tab / Shift+Tab cycles tabs in a loop
      if (e.code === 'Tab') {
        if (imprisoned) return;
        e.preventDefault();
        setActiveTab((prev) => {
          const idx = TAB_ORDER.indexOf(prev);
          const step = e.shiftKey ? -1 : 1;
          return TAB_ORDER[(idx + step + TAB_ORDER.length) % TAB_ORDER.length];
        });
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        onToggleSound();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        onToggleTheme();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (imprisoned) return;
        e.preventDefault();
        onAdvanceYear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUndo, imprisoned, modalOpen, questsOpen, travelSheetOpen, charDetailOpen, onAdvanceYear, onToggleSound, onToggleTheme, onUndoYear]);

  const renderTickerStrip = () => (
    <div
      className={`tm-ticker-strip ${reducedMotion ? 'is-static' : ''}`}
      role="region"
      aria-label="ข่าวสารแผ่นดิน"
    >
      <div className="tm-ticker-track">
        {tickerItems.map((txt, idx) => (
          <span key={`t1-${idx}`} className="tm-ticker-item">{txt}</span>
        ))}
        {!reducedMotion && tickerItems.map((txt, idx) => (
          <span key={`t2-${idx}`} className="tm-ticker-item" aria-hidden="true">{txt}</span>
        ))}
      </div>
    </div>
  );

  const renderActiveTabPanel = (isDesktop: boolean) => {
    switch (activeTab) {
      case 'life':
        return (
          <LifeTab
            state={state}
            warnings={warnings}
            wardrobe={wardrobe.preset}
            expression={expression}
            theme={theme}
            reducedMotion={reducedMotion}
            onAction={onAction}
            onOpenTab={setActiveTab}
            hideCenterDuplicates={isDesktop}
          />
        );
      case 'work':
        return (
          <WorkTab
            state={state}
            reducedMotion={reducedMotion}
            onAction={onAction}
            onOpenTab={setActiveTab}
          />
        );
      case 'wealth':
        return (
          <WealthTab
            state={state}
            onAction={onAction}
            initialSubView={wealthSubView}
            onSubViewChange={setWealthSubView}
          />
        );
      case 'relations':
        return (
          <ClanTab
            state={state}
            theme={theme}
            reducedMotion={reducedMotion}
            onAction={onAction}
            onDeleteAncestors={onDeleteAncestors}
            isAdmin={isAdmin}
            onSilentUpdateState={onSilentUpdateState}
          />
        );
      case 'activities':
        return (
          <ActivitiesTab
            state={state}
            reducedMotion={reducedMotion}
            onAction={onAction}
            onOpenTravel={() => setTravelSheetOpen(true)}
            onOpenCustomize={() => onOpenDrawer('appearance')}
            onToggleRoutine={onToggleRoutine}
            onOpenCaravan={handleOpenCaravan}
            initialPathSubView={activitiesSubView}
            onPathSubViewChange={setActivitiesSubView}
          />
        );
    }
  };

  const miniStats = [
    { label: 'ความสุข', val: state.stats.mind, color: 'var(--stat-mind)', icon: <Smile size={14} color="var(--stat-mind)" /> },
    { label: 'กาย', val: state.stats.health, color: 'var(--stat-health)', icon: <BicepsFlexed size={14} color="var(--stat-health)" /> },
    { label: 'ปัญญา', val: state.stats.intellect, color: 'var(--stat-intellect)', icon: <Brain size={14} color="var(--stat-intellect)" /> },
    { label: 'เสน่ห์', val: state.stats.charisma, color: 'var(--stat-charisma)', icon: <Sparkles size={14} color="var(--stat-charisma)" /> },
    { label: 'วรยุทธ์', val: state.stats.martial, color: 'var(--stat-martial)', icon: <Swords size={14} color="var(--stat-martial)" /> },
  ];

  return (
    <div className="tm-shell">
      {/* ==================== MOBILE LAYOUT (<1024px) — One More Life-Inspired ==================== */}
      {!isDesktopLayout && (
        <>
          <div className="tm-topbar" style={{ padding: 0, border: 'none' }}>
        {/* Jade-Green Top App Bar */}
        <header className="tm-jade-bar">
          <div className="tm-jade-left">
            <button
              type="button"
              className="tm-jade-icon-btn menu-plain"
              onClick={() => onOpenDrawer('menu')}
              aria-label="เปิดเมนูหลัก"
            >
              <Menu size={21} />
            </button>
            <span className="tm-jade-brand">ลิขิตฟ้า</span>
          </div>

          <div className="tm-row" style={{ gap: '0.32rem' }}>
            <button
              type="button"
              className="tm-jade-icon-btn"
              onClick={onToggleMusic}
              aria-label={musicEnabled ? 'ปิดเพลงบรรยากาศ' : 'เปิดเพลงบรรยากาศ'}
              style={{ opacity: musicEnabled ? 1 : 0.6 }}
            >
              <Music size={15} />
            </button>
            <button
              type="button"
              className="tm-jade-icon-btn"
              onClick={() => onOpenDrawer('achievements')}
              aria-label="ตราความสำเร็จ"
            >
              <Star size={16} color="#f7dc6f" fill="#f7dc6f" />
            </button>
            <button
              type="button"
              className="tm-quest-pill"
              onClick={() => setQuestsOpen(true)}
            >
              <Target size={14} color="#b22b22" />
              <span>ภารกิจ</span>
              {claimableQuestCount > 0 && (
                <span
                  style={{
                    background: '#b22b22',
                    color: '#fff8e8',
                    borderRadius: 999,
                    padding: '0 0.4rem',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    lineHeight: 1.4,
                  }}
                >
                  {claimableQuestCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Atmospheric Character Banner (Circular Avatar + Cash Big Right) */}
        <div
          className={`tm-char-banner era-${state.dynasty.mood}`}
          style={isGhostMode ? { flexDirection: 'column', alignItems: 'flex-start', gap: '0.35rem' } : undefined}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.65rem', width: '100%' }}>
            <button
              type="button"
              className="tm-char-banner-btn"
              onClick={() => setCharDetailOpen(true)}
              aria-label="เปิดข้อมูลตัวละคร"
            >
              <div className={`tm-char-avatar-ring ${state.jianghu.qiRealm >= 2 ? `tm-qi-avatar-${state.jianghu.qiRealm}` : ''}`.trim()}>
                <ChinesePortrait
                  dna={state.appearance}
                  age={state.character.age}
                  gender={state.character.gender}
                  expression={expression}
                  wardrobe={wardrobe.preset}
                  qiRealm={state.jianghu.qiRealm}
                  disguisedAsMale={state.court.disguisedAsMale}
                  size={54}
                  theme={theme}
                  showFrame={false}
                  showQiAura={false}
                  reducedMotion={reducedMotion}
                />
              </div>

              <div className="tm-char-info">
                <div className="tm-char-name">
                  {state.character.fullName}
                </div>
                <div className="tm-char-sub">
                  {state.character.age} ปี · {genderLabel} · {roleShort} · {region.shortTitle}
                </div>
              </div>
            </button>

            <CurrencyPill
              amount={state.silver}
              sublabel={`ปีที่ ${state.dynasty.reignYear} · ${seasonMeta.label}`}
            />
          </div>
          {isGhostMode && (
            <button
              type="button"
              className="tm-mobile-ghost-pill"
              onClick={onOpenAccount}
              title="กดเพื่อเข้าสู่ระบบและบันทึกขึ้นคลาวด์"
            >
              <Ghost size={12} />
              <span>โหมดผี · ไม่เซฟคลาวด์</span>
            </button>
          )}
        </div>

        {/* Golden-Amber Live World News Ticker Strip */}
        {renderTickerStrip()}
      </div>

      {/* Main Mobile Content */}
      <main
        key={imprisoned ? 'prison' : activeTab}
        className={`tm-mobile-main ${!imprisoned && activeTab === 'life' ? 'has-floating-cta' : ''} ${reducedMotion ? '' : 'anim-tab-stage'}`}
      >
        {imprisoned && state.phase === 'playing' ? (
          state.prison && state.prison.yearsRemaining > 0 ? (
            <PrisonPanel
              gameState={state}
              theme={theme}
              reducedMotion={reducedMotion}
              onAction={onAction}
            />
          ) : (
            <div className="tm-card tm-stack" style={{ textAlign: 'center', borderColor: 'var(--danger-border)' }}>
              <strong style={{ color: 'var(--danger-text)' }}>กำลังถูกคุมขังในคุกหลวง</strong>
              <span className="tm-muted">เหลือโทษอีก {state.underworld.inPrisonYears} ปี ไม่อาจดำเนินกิจการภายนอกได้</span>
            </div>
          )
        ) : (
          renderActiveTabPanel(false)
        )}
      </main>

      {/* Floating Bottom Dock: (Life tab CTA row) + Collapsible Mini Stat Bar above Bottom Nav */}
      <div className="tm-mobile-bottom-dock">
        {!imprisoned && activeTab === 'life' && (
          <div className="tm-life-age-floating">
            <div className="tm-life-age-row" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="tm-undo-square-btn"
                disabled={!canUndo}
                onClick={onUndoYear}
                title={canUndo ? `ย้อนชะตาได้ ${undoCount} ปี` : 'ยังไม่มีย้อนหลัง'}
                aria-label={canUndo ? `ย้อนชะตาได้ ${undoCount} ปี` : 'ย้อนชะตา 1 ปี'}
              >
                <Undo2 size={20} />
                {canUndo && undoCount > 0 && (
                  <span className="tm-undo-count-pill">{undoCount}</span>
                )}
              </button>
              <button
                type="button"
                className="tm-jade-age-cta"
                onClick={onAdvanceYear}
              >
                <CalendarPlus size={20} />
                <span>โตขึ้นอีกปี {state.character.age} → {state.character.age + 1}</span>
              </button>
            </div>
          </div>
        )}

        <div className="tm-mini-stats-bar">
          {statsExpanded ? (
            <div className="tm-mini-stats-expanded">
              {[
                { label: 'ความสุข', val: state.stats.mind, color: 'var(--stat-mind)', icon: <Smile size={14} color="var(--stat-mind)" /> },
                { label: 'สุขภาพ', val: state.stats.health, color: 'var(--stat-health)', icon: <BicepsFlexed size={14} color="var(--stat-health)" /> },
                { label: 'ปัญญา', val: state.stats.intellect, color: 'var(--stat-intellect)', icon: <Brain size={14} color="var(--stat-intellect)" /> },
                { label: 'เสน่ห์', val: state.stats.charisma, color: 'var(--stat-charisma)', icon: <Sparkles size={14} color="var(--stat-charisma)" /> },
                { label: 'วรยุทธ์', val: state.stats.martial, color: 'var(--stat-martial)', icon: <Swords size={14} color="var(--stat-martial)" /> },
                {
                  label: 'ชื่อเสียง',
                  val: Math.max(0, Math.min(100, Math.round((state.stats.reputation + 100) / 2))),
                  displayVal: String(state.stats.reputation),
                  color: 'var(--stat-reputation)',
                  icon: <Award size={14} color="var(--stat-reputation)" />,
                },
              ].map((bar) => (
                <div key={bar.label} className="tm-mini-exp-row">
                  <span className="tm-mini-exp-label">
                    {bar.icon}
                    <span>{bar.label}</span>
                  </span>
                  <div className="tm-mini-exp-track">
                    <div
                      className="tm-mini-stat-fill"
                      style={{ width: `${Math.max(0, Math.min(100, bar.val))}%`, background: bar.color }}
                    />
                  </div>
                  <strong className="tm-mini-exp-val">{bar.displayVal ?? bar.val}</strong>
                </div>
              ))}
              <div className="tm-row-between" style={{ fontSize: '0.72rem', paddingTop: '0.15rem' }}>
                <span className="tm-muted">
                  กตัญญู {state.stats.filial} · {getKarmaLabel(state.stats.karma)}
                </span>
                <button
                  type="button"
                  className="tm-mini-collapse-btn"
                  onClick={() => setStatsExpanded(false)}
                >
                  <span>แตะเพื่อพับ</span>
                  <ChevronDown size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div className="tm-mini-stats-row">
              <div className="tm-mini-stats-grid">
                {miniStats.map((ms) => (
                  <div key={ms.label} className="tm-mini-stat-item" title={`${ms.label}: ${ms.val}`}>
                    {ms.icon}
                    <div className="tm-mini-stat-track">
                      <div
                        className="tm-mini-stat-fill"
                        style={{ width: `${Math.max(0, Math.min(100, ms.val))}%`, background: ms.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="tm-mini-expand-btn"
                onClick={() => setStatsExpanded(true)}
                aria-label="ขยายแถบค่าสถานะ"
              >
                <ChevronUp size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 5-Tab Navigation Bar */}
      <nav className="tm-bottom-nav" aria-label="แถบนำทางหลัก">
        {GAME_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tm-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
        </>
      )}

      {/* Travel Bottom Sheet / Modal */}
      {travelSheetOpen && (
        <div
          className="tm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="travel-sheet-title"
          onClick={() => setTravelSheetOpen(false)}
        >
          <div className="tm-modal-panel anim-ink-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="tm-section-header">
              <h2 id="travel-sheet-title" className="tm-section-title">
                <Compass size={17} />
                <span>เดินทางข้ามแว่นแคว้น (อยู่: {region.shortTitle})</span>
              </h2>
              <button
                type="button"
                className="tm-btn tm-btn-sm"
                onClick={() => setTravelSheetOpen(false)}
              >
                ปิด
              </button>
            </div>
            <div className="tm-stack" style={{ gap: '0.45rem' }}>
              {REGION_LIST.filter((r) => r.id !== state.character.regionId).map((r) => {
                const cost = getTravelCost(state, r.id);
                const remTravel = getActivityRemaining(state, 'travel_region');
                const limTravel = getActivityLimit('travel_region');
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="tm-action-card"
                    style={{ width: '100%' }}
                    disabled={!gTravel.unlocked || remTravel <= 0 || state.silver < cost}
                    onClick={() => {
                      onAction(travelRegion(state, r.id));
                      setTravelSheetOpen(false);
                    }}
                  >
                    <span className="tm-action-card-title">
                      <MapPin size={14} />
                      {r.name}
                    </span>
                    <span className="tm-action-card-meta">
                      {remTravel > 0 ? `เหลือ ${remTravel}/${limTravel}` : 'ครบปีนี้แล้ว'} · {formatCurrency(cost, { compact: true })} · ภัย {r.hazardLevel}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quests Modal */}
      <QuestsModal open={questsOpen} state={state} onAction={onAction} onClose={() => setQuestsOpen(false)} />

      {/* Character Detail Modal */}
      <CharacterDetailModal
        open={charDetailOpen}
        state={state}
        theme={theme}
        reducedMotion={reducedMotion}
        onClose={() => setCharDetailOpen(false)}
        onOpenAppearance={() => onOpenDrawer('appearance')}
      />

      {/* ==================== DESKTOP 3-COLUMN 'โต๊ะหนังสือขุนนาง' (>=1024px) ==================== */}
      {isDesktopLayout && (
      <div className="tm-desktop-layout">
        {/* LEFT COLUMN */}
        <aside className="tm-desk-col tm-desk-left">
          <div className="tm-card-elevated tm-stack" style={{ alignItems: 'center', textAlign: 'center' }}>
            <button
              type="button"
              className="tm-char-banner-btn"
              style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center', width: '100%' }}
              onClick={() => setCharDetailOpen(true)}
              aria-label="เปิดข้อมูลตัวละคร"
            >
              <ChinesePortrait
                dna={state.appearance}
                age={state.character.age}
                gender={state.character.gender}
                expression={expression}
                wardrobe={wardrobe.preset}
                qiRealm={state.jianghu.qiRealm}
                disguisedAsMale={state.court.disguisedAsMale}
                size={184}
                theme={theme}
                showFrame
                showQiAura={state.jianghu.qiRealm >= 1}
                reducedMotion={reducedMotion}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.18rem' }}>{state.character.fullName}</div>
                <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                  {stageLabel} · อายุ {state.character.age} ปี ·{' '}
                  {state.court.officeRank !== 0
                    ? state.court.officeTitle
                    : state.court.innerPalaceRank > 0
                      ? state.court.innerPalaceTitle
                      : qiDef.name}
                </div>
              </div>
            </button>
            <div className="tm-row tm-wrap" style={{ justifyContent: 'center', gap: '0.32rem' }}>
              <CurrencyPill amount={state.silver} />
              <button
                type="button"
                className="tm-quest-pill"
                onClick={() => setQuestsOpen(true)}
                style={{ padding: '0.18rem 0.58rem', fontSize: '0.72rem' }}
              >
                <Target size={12} color="#b22b22" />
                <span>ภารกิจ</span>
                {claimableQuestCount > 0 && (
                  <span
                    style={{
                      background: '#b22b22',
                      color: '#fff8e8',
                      borderRadius: 999,
                      padding: '0 0.36rem',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      lineHeight: 1.4,
                    }}
                  >
                    {claimableQuestCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="tm-quest-pill"
                onClick={() => onOpenDrawer('achievements')}
                aria-label="ตราความสำเร็จ"
                title="ตราความสำเร็จ"
                style={{ padding: '0.18rem 0.58rem', fontSize: '0.72rem' }}
              >
                <Star size={12} color="#7c4500" fill="#d97706" />
                <span>ตราความสำเร็จ</span>
              </button>
              {isGhostMode && (
                <button
                  type="button"
                  className="tm-badge tm-badge-cinnabar"
                  style={{
                    cursor: 'pointer',
                    border: '1px solid rgba(178,43,34,0.35)',
                    padding: '0.18rem 0.58rem',
                    fontSize: '0.72rem',
                  }}
                  onClick={onOpenAccount}
                  title="กดเพื่อเข้าสู่ระบบและบันทึกขึ้นคลาวด์"
                >
                  <Ghost size={11} />
                  <span>โหมดผี · ไม่เซฟคลาวด์</span>
                </button>
              )}
            </div>
          </div>

          {warnings.length > 0 && (
            <WarningBanner
              warnings={warnings}
              reducedMotion={reducedMotion}
              compact
              onRemedy={(w) => {
                const hasOfficeOrSect =
                  state.court.officeRank !== 0 ||
                  state.court.innerPalaceRank > 0 ||
                  Boolean(state.jianghu.sectId);
                if (w.id.includes('disguise') || w.id.includes('investigation') || w.id.includes('execution')) {
                  setActiveTab(state.court.officeRank !== 0 || state.court.innerPalaceRank > 0 ? 'work' : 'activities');
                } else if (w.id.includes('vendetta') || w.id.includes('bounty')) {
                  setActiveTab(hasOfficeOrSect ? 'work' : 'activities');
                } else if (w.id.includes('jealousy') || w.id.includes('heir')) {
                  setActiveTab('relations');
                } else if (w.id.includes('debt') || w.id.includes('pawn') || w.id.includes('wealth')) {
                  setActiveTab('wealth');
                } else {
                  setActiveTab('activities');
                }
              }}
            />
          )}

          <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
            <div className="tm-stat-grid">
              <StatBar label="สุขภาพ" value={state.stats.health} color="var(--stat-health)" dangerBelow={30} compact reducedMotion={reducedMotion} />
              <StatBar label="ความสุข" value={state.stats.mind} color="var(--stat-mind)" dangerBelow={20} compact reducedMotion={reducedMotion} />
              <StatBar label="ปัญญา" value={state.stats.intellect} color="var(--stat-intellect)" compact reducedMotion={reducedMotion} />
              <StatBar label="เสน่ห์" value={state.stats.charisma} color="var(--stat-charisma)" compact reducedMotion={reducedMotion} />
              <StatBar label="วรยุทธ์" value={state.stats.martial} color="var(--stat-martial)" compact reducedMotion={reducedMotion} />
              <StatBar label="กตัญญู" value={state.stats.filial} color="var(--stat-filial)" compact reducedMotion={reducedMotion} />
            </div>
            <StatBar label="ชื่อเสียง" value={state.stats.reputation} signed color="var(--stat-reputation)" compact reducedMotion={reducedMotion} />
            <StatBar
              label={`คุณธรรม (${getKarmaLabel(state.stats.karma)})`}
              value={state.stats.karma}
              signed
              color="var(--accent-gold-bright)"
              negativeColor="var(--accent-cinnabar)"
              compact
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="tm-card tm-stack" style={{ gap: '0.4rem' }}>
            <div className="tm-row" style={{ gap: '0.3rem' }}>
              <button type="button" className="tm-btn tm-btn-sm" style={{ flex: 1 }} onClick={onToggleMusic} title="เปิด/ปิดเพลง">
                <Music size={14} />
                <span>{musicEnabled ? 'เพลง' : 'เงียบ'}</span>
              </button>
              <button type="button" className="tm-btn tm-btn-sm" style={{ flex: 1 }} onClick={onToggleSound} title="สลับเสียงเอฟเฟกต์ (M)">
                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span>SFX</span>
              </button>
              <button type="button" className="tm-btn tm-btn-sm" style={{ flex: 1 }} onClick={onToggleTheme} title="สลับธีม (T)">
                {theme === 'xuan' ? <Moon size={14} /> : <Sun size={14} />}
              </button>
              <button type="button" className="tm-btn tm-btn-sm" style={{ flex: 1 }} onClick={onToggleReducedMotion} title="ลดแอนิเมชัน">
                <Heart size={14} />
              </button>
            </div>
            <button type="button" className="tm-btn tm-btn-sm tm-btn-block" onClick={() => onOpenDrawer('menu')}>
              <Award size={14} />
              <span>เมนู · เซฟ · บรรพชน · ตราความสำเร็จ</span>
            </button>
          </div>
        </aside>

        {/* CENTER COLUMN */}
        <section className="tm-desk-col">
          <div className="tm-card-elevated tm-card-gold">
            <div className="tm-row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.12rem' }}>
                  ลิขิตฟ้า · {state.dynasty.name} ปีที่ {state.dynasty.reignYear}
                </div>
                <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                  <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {region.name} · {seasonMeta.label} · ความมั่นคง {state.dynasty.stability}%
                </div>
              </div>
              <span className={`tm-badge ${state.dynasty.mood === 'prosperous' ? 'tm-badge-jade' : 'tm-badge-cinnabar'}`}>
                {moodMeta.label}
              </span>
            </div>

            <div style={{ marginTop: '0.7rem' }}>
              <SceneBanner
                state={state}
                wardrobe={wardrobe.preset}
                expression={expression}
                theme={theme}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="tm-life-age-row" style={{ marginTop: '0.7rem' }}>
              <button
                type="button"
                className="tm-undo-square-btn"
                disabled={!canUndo || imprisoned}
                onClick={onUndoYear}
                title={
                  imprisoned
                    ? 'ขณะถูกคุมขังในคุกหลวง ไม่อาจย้อนชะตาได้'
                    : canUndo
                      ? `ย้อนชะตาได้ ${undoCount} ปี (Ctrl+Z)`
                      : 'ยังไม่มีย้อนหลัง'
                }
                aria-label={
                  imprisoned
                    ? 'ล็อกย้อนชะตาขณะถูกคุมขัง'
                    : canUndo
                      ? `ย้อนชะตาได้ ${undoCount} ปี`
                      : 'ยังไม่มีย้อนหลัง'
                }
              >
                <Undo2 size={20} />
                {canUndo && !imprisoned && undoCount > 0 && (
                  <span className="tm-undo-count-pill">{undoCount}</span>
                )}
              </button>
              <button
                type="button"
                className="tm-jade-age-cta"
                disabled={imprisoned}
                onClick={onAdvanceYear}
                title={imprisoned ? 'กรุณาเลือกคำสั่งในหน้าต่างคุกหลวงแทนการข้ามปี' : 'โตขึ้นอีกปี (Space)'}
              >
                <CalendarPlus size={19} />
                <span>
                  {imprisoned
                    ? 'กำลังรับโทษในคุกหลวง'
                    : `โตขึ้นอีกปี ${state.character.age} → ${state.character.age + 1} (Space)`}
                </span>
              </button>
            </div>
          </div>

          <div className="tm-desk-ticker-wrap">
            {renderTickerStrip()}
          </div>

          {imprisoned && state.phase === 'playing' && (
            state.prison && state.prison.yearsRemaining > 0 ? (
              <PrisonPanel
                gameState={state}
                theme={theme}
                reducedMotion={reducedMotion}
                onAction={onAction}
              />
            ) : (
              <div className="tm-card tm-stack" style={{ textAlign: 'center', borderColor: 'var(--danger-border)' }}>
                <strong style={{ color: 'var(--danger-text)' }}>กำลังถูกคุมขังในคุกหลวง</strong>
                <span className="tm-muted">เหลือโทษอีก {state.underworld.inPrisonYears} ปี ไม่อาจดำเนินกิจการภายนอกได้</span>
              </div>
            )
          )}

          <div className="tm-card-elevated tm-desk-journal-card">
            <div className="tm-section-header">
              <h2 className="tm-section-title">
                <ScrollText size={17} />
                <span>บันทึกชะตาชีวิต</span>
              </h2>
              <span className="tm-badge tm-badge-gold">{state.logs.length} บันทึก</span>
            </div>
            <div className="tm-desk-journal-scroll">
              <JournalTimeline logs={state.logs} />
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <aside className="tm-desk-col tm-desk-right">
          {imprisoned && state.phase === 'playing' ? (
            <div className="tm-card tm-muted" style={{ textAlign: 'center', fontSize: '0.84rem' }}>
              ขณะถูกคุมขังในคุกหลวง ไม่อาจดำเนินกิจการหรือราชการภายนอกได้
            </div>
          ) : (
            <>
              <div className="tm-desk-tabs">
                {GAME_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`tm-desk-tab-btn ${activeTab === t.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
              {renderActiveTabPanel(true)}
            </>
          )}
        </aside>
      </div>
      )}
    </div>
  );
};

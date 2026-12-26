import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AmbientParticles, SealBadge } from './components/common';
import { TravelTransitionOverlay } from './components/common/TravelTransitionOverlay';
import { TitleScreen } from './components/screens/TitleScreen';
import { CreateScreen, type CreateCharacterPayload } from './components/screens/CreateScreen';
import { GameShell } from './components/screens/GameShell';
import { EventModal } from './components/modals/EventModal';
import { YearlyActionModal } from './components/modals/YearlyActionModal';
import { MinigameModal } from './components/modals/MinigameModal';
import { CareerMinigameModal } from './components/modals/CareerMinigameModal';
import { DeathSummaryModal } from './components/modals/DeathSummaryModal';
import { BabyNamingModal } from './components/modals/BabyNamingModal';
import { DrawerMenu, type DrawerSection } from './components/modals/DrawerMenu';
import { LeaderboardModal } from './components/modals/LeaderboardModal';
import { BugReportModal } from './components/modals/BugReportModal';
import { ChangelogModal } from './components/modals/ChangelogModal';
import { APP_VERSION } from './data/changelog';
import {
  ActivityOutcomeModal,
  buildOutcomeData,
  type ActivityOutcomeData,
} from './components/modals/ActivityOutcomeModal';
import { BirthSummaryModal } from './components/modals/BirthSummaryModal';

const AdminDashboardModal = lazy(() =>
  import('./components/modals/AdminDashboardModal').then((m) => ({
    default: m.AdminDashboardModal,
  })),
);

const DevPanelModal = lazy(() =>
  import('./components/modals/DevPanelModal').then((m) => ({
    default: m.DevPanelModal,
  })),
);
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from './data';
import { ALL_EVENTS } from './data/events';
import {
  advanceYear,
  applyEventChoice,
  babyComfortParents,
  babyLearnSteps,
  canRewindDeath,
  childPlayVillage,
  continueAsHeir,
  createNewGame,
  cultivateQi,
  dismissAchievementToasts,
  finishCareerMinigame,
  finishDiceMinigame,
  finishDuelMinigame,
  finishExamMinigame,
  finishFanTanMinigame,
  finishHaggleMinigame,
  finishPaiGowMinigame,
  isImprisoned,
  MAX_DEATH_REWINDS,
  practiceMartial,
  rewindFromDeath,
  spendTimeWithAllFamily,
  studyBooks,
  undoLastYear,
  updateAppearanceCustom,
  type ActionResult,
} from './engine';
import type {
  AncestorRecord,
  AppearanceDNA,
  GameSettings,
  GameState,
  MinigameSession,
  SaveSlotMeta,
} from './types/game';
import {
  appendPermanentAncestor,
  removePermanentAncestor,
  removePermanentAncestorsByIds,
  deleteSlot,
  exportSaveJson,
  importSaveJson,
  listSaveSlots,
  loadAchievements,
  loadAutoState,
  loadFromSlot,
  loadPermanentAncestors,
  loadSavedSettings,
  mergeAchievements,
  saveAutoState,
  saveSettings,
  saveToSlot,
  setAudioEnabled,
  setMusicEnabled,
  setMusicMood,
  unlockAudio,
  unlockMusicOnGesture,
  triggerJsonDownload,
  playSound,
  getSupabase,
  isSupabaseConfigured,
  ensureAndTouchProfile,
  listCloudSaves,
  listCloudBackups,
  restoreCloudBackup,
  clearOwnCloudBackups,
  uploadSaveToSlot,
  downloadSaveFromSlot,
  deleteCloudSave,
  fetchCloudSaveMeta,
  getLocalCloudSyncAt,
  setLocalCloudSyncAt,
  syncUserMeta,
  signInWithGoogle,
  signOutAccount,
  updateDisplayName,
  submitAncestorToLeaderboard,
  logGameEvent,
  fetchOpenBugReportCount,
  recordClientError,
  claimPendingAdminMessages,
  claimSingleAdminMessage,
  subscribeToRealtimeUpdates,
  type AdminMessageRow,
  type CloudSaveBackupRow,
  type CloudSaveRow,
  type UserProfile,
} from './utils';
import { setSentryUserId } from './utils/sentry';

interface ToastItem {
  id: string;
  text: string;
  tone: 'good' | 'neutral' | 'bad' | 'danger' | 'gold';
}

export const App: React.FC = () => {
  const [settings, setSettings] = useState<GameSettings>(() => {
    const saved = loadSavedSettings();
    return {
      theme: saved?.theme === 'ink' ? 'ink' : 'xuan',
      soundEnabled: saved?.soundEnabled ?? true,
      musicEnabled: saved?.musicEnabled ?? true,
      reducedMotion: saved?.reducedMotion ?? false,
    };
  });
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<'title' | 'create' | 'game'>('title');
  const [autoSaveState, setAutoSaveState] = useState<GameState | null>(() => loadAutoState());
  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>(() => listSaveSlots());
  const [ancestors, setAncestors] = useState<AncestorRecord[]>(() => loadPermanentAncestors());
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() =>
    loadAchievements(),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSection, setDrawerSection] = useState<DrawerSection>('menu');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const [openBugCount, setOpenBugCount] = useState(0);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [pendingBabyIds, setPendingBabyIds] = useState<string[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => isSupabaseConfigured);
  const [cloudSaves, setCloudSaves] = useState<CloudSaveRow[]>([]);
  const [cloudBackups, setCloudBackups] = useState<CloudSaveBackupRow[]>([]);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'saved' | 'error'>('idle');
  const [ghostMode, setGhostMode] = useState<boolean>(false);
  const ghostModeRef = React.useRef<boolean>(false);
  const [syncBusySlot, setSyncBusySlot] = useState<string | null>(null);
  const [metaSyncing, setMetaSyncing] = useState(false);
  const [pendingGmMessages, setPendingGmMessages] = useState<AdminMessageRow[]>([]);
  const [deferredAdminSave, setDeferredAdminSave] = useState<{ slotId: string; updatedAt: string } | null>(null);
  const gamePhaseRef = React.useRef<GameState['phase'] | null>(null);
  const activeSlotRef = React.useRef<string>('slot1');
  const profileRef = React.useRef<UserProfile | null>(null);
  const cloudUploadTimerRef = React.useRef<number | null>(null);
  const pendingUploadRef = React.useRef<GameState | null>(null);
  const skipNextCloudUploadRef = React.useRef<boolean>(false);
  const cloudUploadingRef = React.useRef<boolean>(false);
  const cloudRetryCountRef = React.useRef<number>(0);
  const lastCloudErrorRef = React.useRef<string | null>(null);
  const [yearlyPromptPending, setYearlyPromptPending] = useState(false);
  const [outcomePopup, setOutcomePopup] = useState<ActivityOutcomeData | null>(null);
  const [birthModalOpen, setBirthModalOpen] = useState(false);
  const [newLifeSlotPicker, setNewLifeSlotPicker] = useState<{
    mode: 'open_create' | 'custom' | 'random';
    payload?: CreateCharacterPayload;
  } | null>(null);
  const selectedNewLifeSlotRef = React.useRef<string | null>(null);
  const pendingBirthRef = React.useRef<{
    mode: 'custom' | 'random';
    slotId: string;
    returnScreen: 'title' | 'create' | 'game';
    prevState: GameState | null;
  } | null>(null);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);
  const [travelAnim, setTravelAnim] = useState<{ from: GameState['character']['regionId']; to: GameState['character']['regionId'] } | null>(null);
  const [devMode, setDevMode] = useState<boolean>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('dev') === '1') return true;
      return localStorage.getItem('tm_dev_mode') === '1';
    } catch {
      return false;
    }
  });
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const [navRequest, setNavRequest] = useState<{ target: 'caravan' | 'exam'; nonce: number } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null
  >(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(
        e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> },
      );
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

    // Only show a slim non-blocking toast for critical/meta notifications
    const pushToast = useCallback(
      (text: string, tone: ToastItem['tone'] = 'neutral') => {
        if (!text) return;
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts([{ id, text, tone }]);
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 2300);
      },
      [],
    );

  // Sync theme, reducedMotion, audio, and ambient music settings to DOM & Web Audio
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute('content', settings.theme === 'ink' ? 'only dark' : 'only light');
    }
    const metaSupportedSchemes = document.querySelector('meta[name="supported-color-schemes"]');
    if (metaSupportedSchemes) {
      metaSupportedSchemes.setAttribute('content', settings.theme === 'ink' ? 'dark' : 'light');
    }
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', settings.theme === 'ink' ? '#132e26' : '#1d4a3b');
    }
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
    setAudioEnabled(settings.soundEnabled);
    setMusicEnabled(settings.musicEnabled !== false);
    saveSettings(settings);
  }, [settings]);

  // Unlock shared Web Audio & ambient music on first user gesture (browser autoplay policy)
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      unlockMusicOnGesture();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Keep profileRef and ghostModeRef synced for realtime auto-upload & unload flush
  useEffect(() => {
    profileRef.current = profile;
    if (profile && ghostModeRef.current) {
      ghostModeRef.current = false;
      setGhostMode(false);
    }
  }, [profile]);

  useEffect(() => {
    ghostModeRef.current = ghostMode;
  }, [ghostMode]);

  const isAllowedCloudSlot = (slotId: string, admin: boolean): boolean => {
    const m = /^slot([1-5])$/.exec(slotId);
    if (!m) return false;
    const n = Number(m[1]);
    return admin ? n >= 1 && n <= 5 : n >= 1 && n <= 3;
  };

  const clampCloudSlot = (slotId: string | undefined, admin: boolean): string => {
    if (slotId && isAllowedCloudSlot(slotId, admin)) return slotId;
    return 'slot1';
  };

  const getSavedActiveSlotKey = (userId: string) => `tm_active_cloud_slot_${userId}`;

  const getSlotDisplayLabel = (slotId: string): string => {
    const match = /(\d+)/.exec(slotId);
    const n = match ? Number(match[1]) : 1;
    return `ช่องเซฟที่ ${n}`;
  };

  const findEmptyCloudSlot = useCallback(
    (admin: boolean): string | null => {
      const maxSlots = admin ? 5 : 3;
      const occupied = new Set<number>();
      for (const row of cloudSaves) {
        if (row.slot >= 1 && row.slot <= maxSlots) occupied.add(row.slot);
      }
      if (admin) {
        for (const s of saveSlots) {
          if (!s.empty) {
            const m = /(\d+)/.exec(s.slotId);
            if (m) occupied.add(Number(m[1]));
          }
        }
      }
      if (autoSaveState?.slotId && !profile) {
        const m = /(\d+)/.exec(autoSaveState.slotId);
        if (m) occupied.add(Number(m[1]));
      }
      for (let n = 1; n <= maxSlots; n += 1) {
        if (!occupied.has(n)) return `slot${n}`;
      }
      return null;
    },
    [autoSaveState?.slotId, cloudSaves, profile, saveSlots],
  );

  const flushCloudUpload = useCallback(async () => {
    if (ghostModeRef.current) return;
    const activeProfile = profileRef.current;
    const targetState = pendingUploadRef.current;
    if (!activeProfile || !targetState || cloudUploadingRef.current) return;
    if (cloudUploadTimerRef.current !== null) {
      window.clearTimeout(cloudUploadTimerRef.current);
      cloudUploadTimerRef.current = null;
    }
    pendingUploadRef.current = null;
    cloudUploadingRef.current = true;
    setCloudSyncStatus('syncing');
    const slotId = clampCloudSlot(targetState.slotId, activeProfile.is_admin);
    let followUpDelayMs: number | null = null;
    try {
      const res = await uploadSaveToSlot(activeProfile.id, slotId, targetState);
      if (res.ok) {
        cloudRetryCountRef.current = 0;
        lastCloudErrorRef.current = null;
        if (res.row) {
          const uploadedRow = res.row;
          setLocalCloudSyncAt(slotId, uploadedRow.updated_at || uploadedRow.client_updated_at);
          setCloudSaves((prev) =>
            [...prev.filter((r) => r.slot !== uploadedRow.slot), uploadedRow].sort(
              (a, b) => a.slot - b.slot,
            ),
          );
        }
        if (activeProfile.is_admin) {
          saveToSlot(slotId, targetState);
          setSaveSlots(listSaveSlots());
        }
        try {
          localStorage.setItem(getSavedActiveSlotKey(activeProfile.id), slotId);
        } catch {
          // ignore storage errors
        }
        setCloudSyncStatus('saved');
        if (pendingUploadRef.current) followUpDelayMs = 600;
      } else {
        setCloudSyncStatus('error');
        const msg = res.error ?? 'อัปโหลดเซฟไม่สำเร็จ';
        const isPermanent =
          res.errorCode === 'payload_too_large' || res.errorCode === 'constraint';
        if (isPermanent) {
          // Stop automatic retry loops for non-transient rejections and inform player once.
          cloudRetryCountRef.current = 0;
          if (lastCloudErrorRef.current !== msg) {
            lastCloudErrorRef.current = msg;
            pushToast(`${msg} (ยังเล่นและเซฟในเครื่องต่อได้ปกติ)`, 'bad');
          }
        } else if (cloudRetryCountRef.current < 2) {
          cloudRetryCountRef.current += 1;
          if (!pendingUploadRef.current) pendingUploadRef.current = targetState;
          followUpDelayMs = cloudRetryCountRef.current === 1 ? 3000 : 6000;
        } else {
          if (lastCloudErrorRef.current !== msg) {
            lastCloudErrorRef.current = msg;
            pushToast(`${msg} (ระบบจะลองใหม่เมื่อมีการเปลี่ยนแปลงถัดไป)`, 'bad');
          }
        }
      }
    } catch {
      setCloudSyncStatus('error');
      if (cloudRetryCountRef.current < 2) {
        cloudRetryCountRef.current += 1;
        if (!pendingUploadRef.current) pendingUploadRef.current = targetState;
        followUpDelayMs = cloudRetryCountRef.current === 1 ? 3000 : 6000;
      }
    } finally {
      cloudUploadingRef.current = false;
      if (followUpDelayMs !== null && pendingUploadRef.current && profileRef.current) {
        cloudUploadTimerRef.current = window.setTimeout(() => {
          void flushCloudUpload();
        }, followUpDelayMs);
      }
    }
  }, [pushToast]);

  const scheduleCloudUpload = useCallback(
    (stateToUpload: GameState, immediate = false) => {
      if (!profileRef.current) return;
      pendingUploadRef.current = stateToUpload;
      setCloudSyncStatus('syncing');
      if (cloudUploadTimerRef.current !== null) {
        window.clearTimeout(cloudUploadTimerRef.current);
        cloudUploadTimerRef.current = null;
      }
      if (immediate) {
        void flushCloudUpload();
      } else {
        cloudUploadTimerRef.current = window.setTimeout(() => {
          void flushCloudUpload();
        }, 1200);
      }
    },
    [flushCloudUpload],
  );

  // Flush pending cloud save when tab hides or network returns online
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushCloudUpload();
      }
    };
    const onOnline = () => {
      cloudRetryCountRef.current = 0;
      if (pendingUploadRef.current) {
        void flushCloudUpload();
      }
    };
    const onBeforeUnload = () => {
      void flushCloudUpload();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [flushCloudUpload]);

  // Check if a specific cloud save slot is newer than local sync (e.g., edited by Admin or another device)
  const isCloudNewerThanLocal = useCallback((slotId: string, cloudRow: CloudSaveRow): boolean => {
    const cloudMs = Date.parse(cloudRow.updated_at || cloudRow.client_updated_at || '');
    if (!Number.isFinite(cloudMs)) return false;
    const lastSyncIso = getLocalCloudSyncAt(slotId);
    if (!lastSyncIso) return true;
    const lastSyncMs = Date.parse(lastSyncIso);
    if (!Number.isFinite(lastSyncMs)) return true;
    return cloudMs > lastSyncMs + 1000;
  }, []);

  // Supabase Auth listener (Google OAuth + offline-first fallback)
  const refreshCloudSavesFor = useCallback(async (userId: string) => {
    const [rows, backups] = await Promise.all([
      listCloudSaves(userId),
      listCloudBackups(userId),
    ]);
    setCloudSaves(rows);
    setCloudBackups(backups);
    return rows;
  }, []);

  const syncMetaFor = useCallback(
    async (userId: string, silent = false) => {
      setMetaSyncing(true);
      try {
        const res = await syncUserMeta(userId, loadAchievements(), loadPermanentAncestors());
        setUnlockedAchievements(res.achievements);
        setAncestors(res.ancestors);
        if (!silent) {
          pushToast(
            res.ok ? 'ซิงก์ตราความสำเร็จและหอจดหมายเหตุแล้ว' : res.error ?? 'ซิงก์ข้อมูลไม่สำเร็จ',
            res.ok ? 'gold' : 'bad',
          );
        }
      } finally {
        setMetaSyncing(false);
      }
    },
    [pushToast],
  );

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;
    setAuthLoading(true);

    const hydrateUser = async (
      user: { id: string; user_metadata?: Record<string, unknown> } | null,
      isSignInEvent: boolean,
    ) => {
      if (!active) return;
      if (!user) {
        if (cloudUploadTimerRef.current !== null) {
          window.clearTimeout(cloudUploadTimerRef.current);
          cloudUploadTimerRef.current = null;
        }
        pendingUploadRef.current = null;
        cloudRetryCountRef.current = 0;
        lastCloudErrorRef.current = null;
        setProfile(null);
        setCloudSaves([]);
        setCloudBackups([]);
        setCloudSyncStatus('idle');
        setAdminOpen(false);
        setOpenBugCount(0);
        if (!ghostModeRef.current) {
          setGameState(null);
          setAutoSaveState(null);
          setScreen('title');
        }
        setSentryUserId(null);
        setAuthLoading(false);
        return;
      }
      const meta = user.user_metadata ?? {};
      const fallbackName =
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        'จอมยุทธ์นิรนาม';
      const fallbackAvatar =
        (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
        (typeof meta.picture === 'string' && meta.picture) ||
        null;

      const loaded = await ensureAndTouchProfile(user.id, fallbackName, fallbackAvatar);
      if (!active) return;
      setProfile(loaded);
      setSentryUserId(loaded?.id ?? null);
      setAuthLoading(false);
      if (loaded) {
        void refreshCloudSavesFor(loaded.id).then(async (rows) => {
          if (!active) return;
          if (!loaded.is_admin) {
            // Regular players use their 3 online real-time cloud slots (slot1-slot3)
            let preferredSlot = 'slot1';
            try {
              const saved = localStorage.getItem(getSavedActiveSlotKey(loaded.id));
              if (saved && /^slot[1-3]$/.test(saved)) preferredSlot = saved;
            } catch {
              // ignore storage errors
            }
            const allowedRows = rows.filter((r) => r.slot >= 1 && r.slot <= 3);
            if (allowedRows.length === 0) {
              setAutoSaveState(null);
              setCloudSyncStatus('saved');
              return;
            }
            const targetRow =
              allowedRows.find((r) => `slot${r.slot}` === preferredSlot) ?? allowedRows[0];
            const targetSlotId = `slot${targetRow.slot}`;
            const pulled = await downloadSaveFromSlot(loaded.id, targetSlotId);
            if (active && pulled.ok && pulled.state) {
              const mergedAch = mergeAchievements(pulled.state.unlockedAchievements);
              const synced: GameState = {
                ...pulled.state,
                slotId: targetSlotId,
                unlockedAchievements: mergedAch,
                settings: loadSavedSettings() ?? pulled.state.settings,
              };
              saveAutoState(synced);
              setAutoSaveState(synced);
              setUnlockedAchievements(mergedAch);
              setAncestors(loadPermanentAncestors());
              setLocalCloudSyncAt(targetSlotId, targetRow.updated_at || targetRow.client_updated_at);
              try {
                localStorage.setItem(getSavedActiveSlotKey(loaded.id), targetSlotId);
              } catch {
                // ignore storage errors
              }
              setCloudSyncStatus('saved');
            }
            return;
          }
          if (rows.length === 0) {
            setCloudSyncStatus('saved');
            return;
          }
          // Admin: auto-sync active autosave slot if cloud is strictly newer
          const localAuto = loadAutoState();
          const targetSlotId = localAuto?.slotId || 'slot1';
          const cloudMatch = rows.find((r) => `slot${r.slot}` === targetSlotId) ?? rows[0];
          if (cloudMatch && isCloudNewerThanLocal(`slot${cloudMatch.slot}`, cloudMatch)) {
            const slotId = `slot${cloudMatch.slot}`;
            const pulled = await downloadSaveFromSlot(loaded.id, slotId);
            if (active && pulled.ok && pulled.state) {
              const mergedAch = mergeAchievements(pulled.state.unlockedAchievements);
              const synced: GameState = {
                ...pulled.state,
                unlockedAchievements: mergedAch,
                settings: loadSavedSettings() ?? pulled.state.settings,
              };
              saveToSlot(slotId, synced);
              saveAutoState(synced);
              setAutoSaveState(synced);
              setSaveSlots(listSaveSlots());
              setUnlockedAchievements(mergedAch);
              setAncestors(loadPermanentAncestors());
              setLocalCloudSyncAt(slotId, cloudMatch.updated_at || cloudMatch.client_updated_at);
              pushToast(`อัปเดตเซฟล่าสุดจากคลาวด์แล้ว (${synced.character.fullName})`, 'gold');
            }
          }
          setCloudSyncStatus('saved');
        });
        void syncMetaFor(loaded.id, true);
        void claimPendingAdminMessages(loaded.id).then((msgs) => {
          if (msgs.length > 0 && active) {
            setPendingGmMessages((prev) => [...prev, ...msgs]);
          }
        });
        if (isSignInEvent) {
          const loginKey = `tm_login_logged_${loaded.id}`;
          let shouldLog = true;
          try {
            const lastAt = Number(sessionStorage.getItem(loginKey) || '0');
            if (Date.now() - lastAt < 60_000) shouldLog = false;
            else sessionStorage.setItem(loginKey, String(Date.now()));
          } catch {
            // ignore sessionStorage restrictions
          }
          if (shouldLog) {
            void logGameEvent(loaded.id, 'auth_login', { provider: 'google' });
          }
        }
      }
    };

    void supabase.auth.getUser().then(({ data }) => {
      void hydrateUser(data.user ?? null, false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        void hydrateUser(session?.user ?? null, true);
      } else if (event === 'SIGNED_OUT') {
        void hydrateUser(null, false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [isCloudNewerThanLocal, pushToast, refreshCloudSavesFor, syncMetaFor]);

  // Keep refs synced for Realtime callbacks (never interrupts active minigame!)
  useEffect(() => {
    gamePhaseRef.current = gameState?.phase ?? null;
    if (gameState?.slotId) activeSlotRef.current = gameState.slotId;
    else if (autoSaveState?.slotId) activeSlotRef.current = autoSaveState.slotId;
  }, [autoSaveState?.slotId, gameState?.phase, gameState?.slotId]);

  const applyLiveAdminSave = useCallback(
    async (userId: string, slotId: string, updatedAt: string) => {
      const pulled = await downloadSaveFromSlot(userId, slotId);
      if (!pulled.ok || !pulled.state) return;
      const mergedAch = mergeAchievements(pulled.state.unlockedAchievements);
      const finalized: GameState = {
        ...pulled.state,
        unlockedAchievements: mergedAch,
        settings: loadSavedSettings() ?? pulled.state.settings,
      };
      saveToSlot(slotId, finalized);
      saveAutoState(finalized);
      setAutoSaveState(finalized);
      setSaveSlots(listSaveSlots());
      setUnlockedAchievements(mergedAch);
      setAncestors(loadPermanentAncestors());
      setLocalCloudSyncAt(slotId, updatedAt);
      skipNextCloudUploadRef.current = true;
      setGameState(finalized);
      setCloudSyncStatus('saved');
      void refreshCloudSavesFor(userId);
      playSound('seal');
      pushToast(`สวรรค์ได้ปรับเปลี่ยนชะตาของคุณแล้ว! (${finalized.character.fullName})`, 'gold');
    },
    [pushToast, refreshCloudSavesFor],
  );

  // Fetch initial open bug report badge count for admins
  useEffect(() => {
    if (!profile?.is_admin) {
      setOpenBugCount(0);
      return;
    }
    let active = true;
    void fetchOpenBugReportCount().then((cnt) => {
      if (active) setOpenBugCount(cnt);
    });
    return () => {
      active = false;
    };
  }, [profile?.id, profile?.is_admin]);

  // Live Supabase Realtime listener (messages, admin save edits, & live bug alerts for admins!)
  useEffect(() => {
    if (!profile?.id) return;
    const userId = profile.id;
    const isAdminUser = Boolean(profile.is_admin);
    const lastAdminEditSeen = new Map<string, string>();
    const unsubscribe = subscribeToRealtimeUpdates(userId, {
      onAdminMessage: (msg) => {
        void claimSingleAdminMessage(userId, msg).then((claimed) => {
          if (claimed) {
            setPendingGmMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
            );
          }
        });
      },
      onAdminSaveEdit: (slot, updatedAt, adminEditedAt) => {
        const slotId = `slot${slot}`;
        if (lastAdminEditSeen.get(slotId) === adminEditedAt) return;
        const editMs = Date.parse(adminEditedAt);
        const syncedMs = Date.parse(getLocalCloudSyncAt(slotId) || '');
        if (Number.isFinite(editMs) && Number.isFinite(syncedMs) && editMs <= syncedMs + 1000) return;
        lastAdminEditSeen.set(slotId, adminEditedAt);

        // Defer live update if player is actively inside a minigame
        if (gamePhaseRef.current === 'minigame') {
          setDeferredAdminSave({ slotId, updatedAt });
          pushToast('มีการอัปเดตชะตาจากผู้ดูแล — จะนำไปใช้หลังจบมินิเกม', 'gold');
          return;
        }
        // Apply immediately for active slot (or update local storage silently for other slots)
        if (activeSlotRef.current === slotId) {
          void applyLiveAdminSave(userId, slotId, updatedAt);
        } else {
          void downloadSaveFromSlot(userId, slotId).then((pulled) => {
            if (pulled.ok && pulled.state) {
              saveToSlot(slotId, pulled.state);
              setSaveSlots(listSaveSlots());
              setLocalCloudSyncAt(slotId, updatedAt);
              void refreshCloudSavesFor(userId);
            }
          });
        }
      },
      onNewBugReport: isAdminUser
        ? (report) => {
            setOpenBugCount((prev) => prev + 1);
            pushToast(`มีรายงานบัคใหม่: ${report.title}`, 'gold');
          }
        : undefined,
    });
    return unsubscribe;
  }, [applyLiveAdminSave, profile?.id, profile?.is_admin, pushToast, refreshCloudSavesFor]);

  // Flush deferred admin save edit as soon as player exits a minigame
  useEffect(() => {
    if (!deferredAdminSave || !profile?.id) return;
    if (gameState?.phase === 'minigame') return;
    const pending = deferredAdminSave;
    setDeferredAdminSave(null);
    void applyLiveAdminSave(profile.id, pending.slotId, pending.updatedAt);
  }, [applyLiveAdminSave, deferredAdminSave, gameState?.phase, profile?.id]);

  // Global client error ring buffer (always active) + cloud telemetry (signed-in users)
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const message = event.message?.slice(0, 300) ?? 'unknown error';
      const source = event.filename?.slice(0, 120) ?? '';
      const line = event.lineno ?? 0;
      const stack =
        event.error instanceof Error && typeof event.error.stack === 'string'
          ? event.error.stack.slice(0, 500)
          : undefined;
      recordClientError({ kind: 'error', message, source, line, stack });
      const activeUserId = profileRef.current?.id;
      if (activeUserId) {
        void logGameEvent(activeUserId, 'client_error', {
          message,
          source,
          line,
          appVersion: APP_VERSION,
          phase: gamePhaseRef.current ?? 'idle',
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          ...(stack ? { stack } : {}),
        });
      }
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason);
      const stack =
        event.reason instanceof Error && typeof event.reason.stack === 'string'
          ? event.reason.stack.slice(0, 500)
          : undefined;
      recordClientError({ kind: 'unhandledrejection', message: reason.slice(0, 300), stack });
      const activeUserId = profileRef.current?.id;
      if (activeUserId) {
        void logGameEvent(activeUserId, 'client_error', {
          message: reason.slice(0, 300),
          kind: 'unhandledrejection',
          appVersion: APP_VERSION,
          phase: gamePhaseRef.current ?? 'idle',
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          ...(stack ? { stack } : {}),
        });
      }
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  // Shift ambient music mood automatically with era mood
  useEffect(() => {
    if (gameState?.dynasty.mood) {
      setMusicMood(gameState.dynasty.mood);
    }
  }, [gameState?.dynasty.mood]);

  // Persist game state + permanent achievements + ancestors whenever gameState updates
  const commitState = useCallback(
    (next: GameState) => {
      const isGhost = ghostModeRef.current && !profileRef.current;
      let mergedAch = unlockedAchievements;
      if (!isGhost && next.unlockedAchievements.length > 0) {
        mergedAch = mergeAchievements(next.unlockedAchievements);
        if (mergedAch.length !== unlockedAchievements.length) {
          setUnlockedAchievements(mergedAch);
        }
      } else if (isGhost && next.unlockedAchievements.length > 0) {
        mergedAch = Array.from(new Set([...unlockedAchievements, ...next.unlockedAchievements]));
      }

      let finalized: GameState = {
        ...next,
        unlockedAchievements: mergedAch,
        settings,
      };

      if (finalized.pendingAchievementToasts.length > 0) {
        for (const achId of finalized.pendingAchievementToasts) {
          const def = ACHIEVEMENT_MAP[achId];
          if (def) {
            pushToast(`ปลดล็อกตราความสำเร็จ「${def.title}」`, 'gold');
            playSound('seal');
          }
        }
        finalized = dismissAchievementToasts(finalized);
      }

      if (finalized.deathSummary && !isGhost) {
        const updatedAncestors = appendPermanentAncestor(finalized.deathSummary);
        setAncestors(updatedAncestors);
        finalized = { ...finalized, ancestors: updatedAncestors };
      }

      setGameState(finalized);
      setAutoSaveState(finalized);
      if (isGhost) {
        // Ghost mode: strictly in-memory only (never writes localStorage or cloud!)
        return;
      }
      saveAutoState(finalized);
      if (skipNextCloudUploadRef.current) {
        skipNextCloudUploadRef.current = false;
      } else if (profileRef.current) {
        const urgent = finalized.phase === 'death' || finalized.logs.length <= 2;
        scheduleCloudUpload(finalized, urgent);
      }
    },
    [pushToast, scheduleCloudUpload, settings, unlockedAchievements],
  );

  // Deliver any claimed admin messages straight into the active life's Journal (with optional gifts!)
  useEffect(() => {
    if (!gameState || pendingGmMessages.length === 0) return;
    const batch = pendingGmMessages;
    setPendingGmMessages([]);
    const bonusSilver = batch.reduce((sum, m) => sum + (m.gift_silver || 0), 0);
    const bonusHealth = batch.reduce((sum, m) => sum + (m.gift_health || 0), 0);
    const bonusMind = batch.reduce((sum, m) => sum + (m.gift_mind || 0), 0);
    const newEntries = batch.map((m) => ({
      id: `gm-${m.id}`,
      year: gameState.dynasty.yearNumber,
      age: gameState.character.age,
      kind: 'milestone' as const,
      title: m.title,
      text: `${m.body}${
        m.gift_silver > 0 || m.gift_health > 0 || m.gift_mind > 0
          ? ` (ได้รับ${[
              m.gift_silver > 0 ? ` เงิน +${m.gift_silver.toLocaleString('en-US')} อีแปะ` : '',
              m.gift_health > 0 ? ` สุขภาพ +${m.gift_health}` : '',
              m.gift_mind > 0 ? ` ความสุข +${m.gift_mind}` : '',
            ]
              .filter(Boolean)
              .join(' ·')})`
          : ''
      }`,
      tone: m.tone,
    }));
    const existingIds = new Set(gameState.logs.map((l) => l.id));
    const freshEntries = newEntries.filter((e) => !existingIds.has(e.id));
    if (freshEntries.length === 0) return;

    const updated: GameState = {
      ...gameState,
      silver: Math.max(0, gameState.silver + bonusSilver),
      stats: {
        ...gameState.stats,
        health: Math.min(100, Math.max(0, gameState.stats.health + bonusHealth)),
        mind: Math.min(100, Math.max(0, gameState.stats.mind + bonusMind)),
      },
      logs: [...gameState.logs, ...freshEntries].slice(-220),
    };
    commitState(updated);
    playSound('seal');
    pushToast(
      freshEntries.length === 1
        ? `ได้รับข้อความ: ${freshEntries[0].title}`
        : `ได้รับข้อความใหม่ ${freshEntries.length} ฉบับในบันทึกชะตาชีวิต`,
      'gold',
    );
  }, [commitState, gameState, pendingGmMessages, pushToast]);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'xuan' ? 'ink' : 'xuan',
    }));
    playSound('brush');
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      setAudioEnabled(next.soundEnabled);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setSettings((prev) => {
      const nextEnabled = prev.musicEnabled === false;
      setMusicEnabled(nextEnabled);
      if (nextEnabled) unlockMusicOnGesture();
      return { ...prev, musicEnabled: nextEnabled };
    });
  }, []);

  const handleToggleReducedMotion = useCallback(() => {
    setSettings((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const [adminTestAsPlayer, setAdminTestAsPlayer] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tm_admin_as_player') === '1';
    } catch {
      return false;
    }
  });
  const isRealAdmin = Boolean(profile?.is_admin);
  const isAdmin = isRealAdmin && !adminTestAsPlayer;
  const effectiveDevMode = isAdmin && devMode;

  useEffect(() => {
    if (!isAdmin) {
      if (devPanelOpen) setDevPanelOpen(false);
      if (adminOpen) setAdminOpen(false);
    }
  }, [isAdmin, devPanelOpen, adminOpen]);

  const handleToggleAdminTestMode = useCallback(() => {
    if (!isRealAdmin) return;
    setAdminTestAsPlayer((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tm_admin_as_player', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (next) {
        setDevPanelOpen(false);
        setAdminOpen(false);
      }
      pushToast(
        next
          ? 'ปิดพลังแอดมินชั่วคราว — กำลังทดสอบแบบผู้เล่นปกติ (เซฟ 3 ช่อง · ย้อนเวลาตาย 3 ครั้ง)'
          : 'เปิดคืนพลังแอดมินแล้ว',
        'gold',
      );
      return next;
    });
  }, [isRealAdmin, pushToast]);

  const handleToggleDevMode = useCallback(() => {
    if (!isAdmin) return;
    setDevMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tm_dev_mode', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (!next) setDevPanelOpen(false);
      pushToast(next ? 'เปิดโหมดนักพัฒนา (Dev Mode) แล้ว' : 'ปิดโหมดนักพัฒนาแล้ว', 'gold');
      return next;
    });
  }, [isAdmin, pushToast]);

  const handleDevApplyState = useCallback(
    (next: GameState, toastMsg?: string) => {
      commitState(next);
      if (toastMsg) pushToast(toastMsg, 'gold');
    },
    [commitState, pushToast],
  );

  // Hotkey Ctrl+Shift+D or Alt+D toggles Dev Panel quickly (admin only, physical KeyD works in Thai & English layouts)
  useEffect(() => {
    if (!isAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.shiftKey && e.code === 'KeyD') || (e.altKey && e.code === 'KeyD')) {
        e.preventDefault();
        if (!devMode) {
          setDevMode(true);
          try {
            localStorage.setItem('tm_dev_mode', '1');
          } catch {
            // ignore
          }
          setDevPanelOpen(true);
          pushToast('เปิดโหมดนักพัฒนา (Dev Mode) แล้ว', 'gold');
        } else {
          setDevPanelOpen((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdmin, devMode, pushToast]);

  const launchNewLifePreview = useCallback(
    (
      mode: 'custom' | 'random',
      slotId: string,
      payload?: CreateCharacterPayload,
      isReroll = false,
    ) => {
      const fresh =
        mode === 'custom' && payload
          ? createNewGame({
              originId: payload.originId,
              gender: payload.gender,
              surname: payload.surname,
              givenName: payload.givenName,
              appearance: payload.appearance,
              slotId,
              settings,
              unlockedAchievements,
              existingAncestors: ancestors,
            })
          : createNewGame({
              originId: 'random',
              slotId,
              settings,
              unlockedAchievements,
              existingAncestors: ancestors,
            });
      if (!isReroll) {
        pendingBirthRef.current = {
          mode,
          slotId,
          returnScreen: screen,
          prevState: gameState,
        };
      } else if (pendingBirthRef.current) {
        pendingBirthRef.current = {
          ...pendingBirthRef.current,
          mode,
          slotId,
        };
      }
      // Keep strictly in memory until the player clicks "เริ่มใช้ชีวิต"
      setGameState(fresh);
      setOutcomePopup(null);
      setYearlyPromptPending(false);
      setNewLifeSlotPicker(null);
      setBirthModalOpen(true);
      setScreen('game');
    },
    [ancestors, gameState, screen, settings, unlockedAchievements],
  );

  const handleOpenCreateScreen = useCallback(() => {
    if (!profile && !ghostMode) {
      pushToast('กรุณาเข้าสู่ระบบด้วย Google หรือเลือกโหมดผีก่อนเริ่มเล่น', 'bad');
      return;
    }
    if (profile && authLoading) {
      pushToast('กำลังตรวจสอบช่องเซฟบนคลาวด์ กรุณารอสักครู่', 'neutral');
      return;
    }
    if (ghostMode && !profile) {
      selectedNewLifeSlotRef.current = 'slot1';
      setScreen('create');
      return;
    }
    const emptySlot = findEmptyCloudSlot(isAdmin);
    if (!emptySlot) {
      setNewLifeSlotPicker({ mode: 'open_create' });
      return;
    }
    selectedNewLifeSlotRef.current = emptySlot;
    setScreen('create');
  }, [authLoading, findEmptyCloudSlot, ghostMode, isAdmin, profile, pushToast]);

  const handleStartNewLife = useCallback(
    (payload: CreateCharacterPayload) => {
      if (!profile && !ghostMode) {
        pushToast('กรุณาเข้าสู่ระบบด้วย Google หรือเลือกโหมดผีก่อนเริ่มเล่น', 'bad');
        setScreen('title');
        return;
      }
      if (profile && authLoading) {
        pushToast('กำลังตรวจสอบช่องเซฟบนคลาวด์ กรุณารอสักครู่', 'neutral');
        return;
      }
      if (ghostMode && !profile) {
        launchNewLifePreview('custom', 'slot1', payload);
        return;
      }
      const chosenSlot =
        selectedNewLifeSlotRef.current &&
        isAllowedCloudSlot(selectedNewLifeSlotRef.current, isAdmin)
          ? selectedNewLifeSlotRef.current
          : findEmptyCloudSlot(isAdmin);
      if (!chosenSlot) {
        setNewLifeSlotPicker({ mode: 'custom', payload });
        return;
      }
      launchNewLifePreview('custom', chosenSlot, payload);
      const isOccupied = cloudSaves.some((r) => `slot${r.slot}` === chosenSlot);
      pushToast(
        isOccupied
          ? `เตรียมบันทึกทับ${getSlotDisplayLabel(chosenSlot)} (ยังไม่ทับจนกว่าจะกดเริ่มใช้ชีวิต)`
          : `เตรียมบันทึกตัวละครใหม่ลง${getSlotDisplayLabel(chosenSlot)} (ไม่ทับเซฟเก่า)`,
        'gold',
      );
    },
    [authLoading, cloudSaves, findEmptyCloudSlot, ghostMode, isAdmin, launchNewLifePreview, profile, pushToast],
  );

  const handleQuickStart = useCallback(() => {
    if (!profile && !ghostMode) {
      pushToast('กรุณาเข้าสู่ระบบด้วย Google หรือเลือกโหมดผีก่อนเริ่มเล่น', 'bad');
      return;
    }
    if (profile && authLoading) {
      pushToast('กำลังตรวจสอบช่องเซฟบนคลาวด์ กรุณารอสักครู่', 'neutral');
      return;
    }
    playSound('gong');
    if (ghostMode && !profile) {
      launchNewLifePreview('random', 'slot1');
      return;
    }
    const emptySlot = findEmptyCloudSlot(isAdmin);
    if (!emptySlot) {
      setNewLifeSlotPicker({ mode: 'random' });
      return;
    }
    launchNewLifePreview('random', emptySlot);
    pushToast(`เตรียมบันทึกตัวละครใหม่ลง${getSlotDisplayLabel(emptySlot)} (ไม่ทับเซฟเก่า)`, 'gold');
  }, [authLoading, findEmptyCloudSlot, ghostMode, isAdmin, launchNewLifePreview, profile, pushToast]);

  const handleRerollBirth = useCallback(() => {
    playSound('gong');
    const targetSlot = pendingBirthRef.current?.slotId ?? gameState?.slotId ?? 'slot1';
    launchNewLifePreview('random', targetSlot, undefined, true);
  }, [gameState?.slotId, launchNewLifePreview]);

  const handleConfirmBirthStart = useCallback(() => {
    if (!gameState) return;
    const pending = pendingBirthRef.current;
    pendingBirthRef.current = null;
    selectedNewLifeSlotRef.current = null;
    setBirthModalOpen(false);
    playSound('brush');
    // Save & sync to the assigned empty (or user-selected) slot only when the player commits
    commitState(gameState);
    if (profile) {
      void logGameEvent(profile.id, 'life_start', {
        mode: pending?.mode ?? 'random',
        slot: Number((gameState.slotId.match(/(\d+)/) ?? [1, 1])[1]),
        originId: gameState.character.originId,
        gender: gameState.character.gender,
        regionId: gameState.character.regionId,
      });
    }
  }, [commitState, gameState, profile]);

  const handleCancelBirth = useCallback(() => {
    const pending = pendingBirthRef.current;
    pendingBirthRef.current = null;
    if (pending?.returnScreen !== 'create') {
      selectedNewLifeSlotRef.current = null;
    }
    setBirthModalOpen(false);
    setGameState(pending?.prevState ?? null);
    setScreen(pending?.returnScreen ?? 'title');
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        pushToast('เพิ่มปุ่มเกมลงบนหน้าจอหลักเรียบร้อยแล้ว', 'gold');
      }
      setDeferredInstallPrompt(null);
      return;
    }
    pushToast('บนมือถือ Chrome ให้แตะเมนู ⋮ มุมขวาบน แล้วเลือก "เพิ่มลงในหน้าจอหลัก"', 'gold');
  }, [deferredInstallPrompt, pushToast]);

  const handleContinueAutoSave = useCallback(async () => {
    if (!profile?.id) {
      if (ghostMode && autoSaveState) {
        setGameState({ ...autoSaveState, settings });
        setOutcomePopup(null);
        setScreen('game');
        playSound('gong');
        return;
      }
      pushToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนเล่นต่อ', 'bad');
      return;
    }
    const slotId = clampCloudSlot(autoSaveState?.slotId, profile.is_admin);
    const localSaved = profile.is_admin ? loadAutoState() : autoSaveState;
    let targetState = localSaved;

    // Always check cloud save first so Admin edits / other devices sync seamlessly
    const cloudRow = await fetchCloudSaveMeta(profile.id, slotId);
    if (cloudRow && (!localSaved || isCloudNewerThanLocal(slotId, cloudRow) || !profile.is_admin)) {
      const pulled = await downloadSaveFromSlot(profile.id, slotId);
      if (pulled.ok && pulled.state) {
        targetState = { ...pulled.state, slotId };
        if (profile.is_admin) saveToSlot(slotId, targetState);
        saveAutoState(targetState);
        setAutoSaveState(targetState);
        if (profile.is_admin) setSaveSlots(listSaveSlots());
        setLocalCloudSyncAt(slotId, cloudRow.updated_at || cloudRow.client_updated_at);
        setCloudSyncStatus('saved');
      }
    }

    if (!targetState) {
      pushToast('ยังไม่พบข้อมูลชีวิตออนไลน์ กรุณากดเริ่มชีวิตใหม่', 'neutral');
      return;
    }
    const mergedAch = mergeAchievements(targetState.unlockedAchievements);
    setUnlockedAchievements(mergedAch);
    setAncestors(loadPermanentAncestors());
    setGameState({
      ...targetState,
      unlockedAchievements: mergedAch,
      settings,
    });
    setOutcomePopup(null);
    setScreen('game');
    playSound('gong');
  }, [autoSaveState, isCloudNewerThanLocal, profile, pushToast, settings]);

  const handleAdvanceYear = useCallback(() => {
    if (!gameState || gameState.phase !== 'playing') return;
    if (isImprisoned(gameState)) {
      pushToast('ขณะถูกคุมขังในคุกหลวง กรุณาเลือกคำสั่งในหน้าต่างคุกหลวงแทนการข้ามปี', 'bad');
      return;
    }
    playSound('guzheng');
    const prevNpcIds = new Set(gameState.npcs.map((n) => n.id));
    let next = advanceYear(gameState, { eventPool: ALL_EVENTS });
    // Auto-run pinned yearly routines cleanly into the Journal timeline (inspired by One More Life's ทำทุกปี)
    const routines = next.yearlyRoutine ?? [];
    if (next.phase !== 'death' && routines.length > 0) {
      for (const habitId of routines) {
        let res: ActionResult | null = null;
        if (habitId === 'baby_comfort' && next.character.age <= 3) res = babyComfortParents(next);
        else if (habitId === 'baby_steps' && next.character.age <= 11) res = babyLearnSteps(next);
        else if (habitId === 'child_play' && next.character.age >= 4 && next.character.age <= 11) res = childPlayVillage(next);
        else if (habitId === 'study_books' && next.character.age >= 6) res = studyBooks(next);
        else if (habitId === 'practice_martial' && next.character.age >= 6) res = practiceMartial(next);
        else if (habitId === 'cultivate_qi' && next.character.age >= 12) res = cultivateQi(next);
        else if (habitId === 'family_time' && next.character.age >= 4) res = spendTimeWithAllFamily(next);
        if (res && res.ok) {
          next = res.state;
        }
      }
    }
    commitState(next);
    if (next.phase !== 'death') {
      const newbornIds = next.npcs
        .filter((n) => n.relation === 'child' && !prevNpcIds.has(n.id))
        .map((n) => n.id);
      if (newbornIds.length > 0) {
        setPendingBabyIds((prev) => [...prev, ...newbornIds]);
      }
    }
    if (next.phase === 'death') {
      setOutcomePopup(null);
      setYearlyPromptPending(false);
      playSound('seal');
      void logGameEvent(profile?.id, 'death', {
        fullName: next.deathSummary?.fullName ?? next.character.fullName,
        age: next.character.age,
        generation: next.generation,
        score: next.deathSummary?.score ?? 0,
        cause: next.deathSummary?.causeOfDeath ?? '',
      });
    } else if (next.character.age > 0 && next.character.age % 20 === 0) {
      void logGameEvent(profile?.id, 'age_milestone', {
        age: next.character.age,
        generation: next.generation,
        qiRealm: next.jianghu.qiRealm,
        silver: Math.round(next.silver),
      });
    }
  }, [commitState, gameState, profile?.id, pushToast]);

  const handleToggleRoutine = useCallback(
    (habitId: string) => {
      if (!gameState) return;
      const cur = gameState.yearlyRoutine ?? [];
      const nextRoutine = cur.includes(habitId)
        ? cur.filter((id) => id !== habitId)
        : cur.length < 2
          ? [...cur, habitId]
          : cur;
      commitState({ ...gameState, yearlyRoutine: nextRoutine });
    },
    [commitState, gameState],
  );

  const handleRequestUndo = useCallback(() => {
    if (!gameState || !gameState.undoSnapshot) return;
    if (isImprisoned(gameState)) {
      pushToast('ขณะถูกคุมขังในคุกหลวง ไม่อาจย้อนชะตาหนีโทษได้', 'bad');
      return;
    }
    setUndoConfirmOpen(true);
  }, [gameState, pushToast]);

  const handleDeleteAncestors = useCallback(
    (ids: string[], label: string) => {
      if (ids.length === 0) return;
      const drop = new Set(ids);
      let nextPermanent = ancestors.filter((a) => !drop.has(a.id));
      if (!ghostModeRef.current) {
        nextPermanent = removePermanentAncestorsByIds(ids);
      }
      setAncestors(nextPermanent);
      if (gameState) {
        const nextGameAnc = gameState.ancestors.filter((a) => !drop.has(a.id));
        if (nextGameAnc.length !== gameState.ancestors.length) {
          commitState({ ...gameState, ancestors: nextGameAnc });
        }
      }
      playSound('brush');
      pushToast(`ลบประวัติ「${label}」เรียบร้อยแล้ว`, 'gold');
    },
    [ancestors, commitState, gameState, pushToast],
  );

  const handleConfirmUndo = useCallback(() => {
    if (!gameState || !gameState.undoSnapshot) {
      setUndoConfirmOpen(false);
      return;
    }
    if (isImprisoned(gameState)) {
      setUndoConfirmOpen(false);
      pushToast('ขณะถูกคุมขังในคุกหลวง ไม่อาจย้อนชะตาหนีโทษได้', 'bad');
      return;
    }
    playSound('undo');
    const restored = undoLastYear(gameState);
    commitState(restored);
    setOutcomePopup(null);
    setYearlyPromptPending(false);
    setUndoConfirmOpen(false);
    setPendingBabyIds([]);
    pushToast('ย้อนชะตากลับไปต้นปีก่อนหน้าแล้ว', 'gold');
  }, [commitState, gameState, pushToast]);

  const handleRewindDeath = useCallback(() => {
    if (!gameState || gameState.phase !== 'death') return;
    if (!canRewindDeath(gameState, isAdmin)) {
      pushToast(`ใช้สิทธิ์ย้อนเวลาครบ ${MAX_DEATH_REWINDS}/${MAX_DEATH_REWINDS} ครั้งแล้ว`, 'bad');
      return;
    }
    const prevDeathId = gameState.deathSummary?.id ?? null;
    const hadSnapshot = Boolean(
      (gameState.undoHistory && gameState.undoHistory.length > 0) || gameState.undoSnapshot,
    );
    let restored = rewindFromDeath(gameState, { isAdmin });
    if (prevDeathId && !ghostModeRef.current) {
      const updatedAncestors = removePermanentAncestor(prevDeathId);
      setAncestors(updatedAncestors);
      restored = { ...restored, ancestors: updatedAncestors };
    }
    playSound('undo');
    commitState(restored);
    setOutcomePopup(null);
    setYearlyPromptPending(false);
    setUndoConfirmOpen(false);
    const used = restored.deathRewindsUsed ?? 1;
    const remaining = Math.max(0, MAX_DEATH_REWINDS - used);
    pushToast(
      isAdmin
        ? `ย้อนเวลากลับสู่วัย ${restored.character.age} ปี (ผู้ดูแล: ไม่จำกัด)`
        : `ย้อนเวลากลับสู่วัย ${restored.character.age} ปี (เหลือ ${remaining}/${MAX_DEATH_REWINDS} ครั้ง)`,
      'gold',
    );
    void logGameEvent(profile?.id, 'age_milestone', {
      kind: 'death_rewind',
      age: restored.character.age,
      generation: restored.generation,
      used,
      isAdmin,
      hadSnapshot,
    });
  }, [commitState, gameState, isAdmin, profile?.id, pushToast]);

  // Escape key cancels the Undo confirmation modal
  useEffect(() => {
    if (!undoConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setUndoConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoConfirmOpen]);

  const handleAction = useCallback(
    (result: ActionResult) => {
      if (result.ok) {
        const prev = gameState;
        const traveled = Boolean(prev && prev.character.regionId !== result.state.character.regionId);
        const enteredPrison = Boolean(prev && !isImprisoned(prev) && isImprisoned(result.state));
        const gainedHeirloom = Boolean(prev && result.state.heirlooms.length > prev.heirlooms.length);
        if (enteredPrison) {
          playSound('prison_clang');
        } else if (traveled) {
          playSound('travel_chime');
        } else if (gainedHeirloom) {
          playSound('heirloom_chime');
        } else {
          playSound(result.tone === 'bad' || result.tone === 'danger' ? 'alert' : 'brush');
        }
        commitState(result.state);
        if (prev) {
          const prevNpcIds = new Set(prev.npcs.map((n) => n.id));
          const newbornIds = result.state.npcs
            .filter((n) => n.relation === 'child' && !prevNpcIds.has(n.id))
            .map((n) => n.id);
          if (newbornIds.length > 0) {
            setPendingBabyIds((ids) => [...ids, ...newbornIds]);
          }
        }
        if (traveled && prev) {
          setTravelAnim({ from: prev.character.regionId, to: result.state.character.regionId });
        }
        // Pop animated One More Life-style outcome modal (skip when entering minigame or death summary)
        if (
          prev &&
          result.message &&
          result.state.phase !== 'minigame' &&
          result.state.phase !== 'death'
        ) {
          const prevLastId = prev.logs[prev.logs.length - 1]?.id;
          const nextLastLog = result.state.logs[result.state.logs.length - 1];
          const latestNewLog =
            nextLastLog && nextLastLog.id !== prevLastId ? nextLastLog : undefined;
          setOutcomePopup(
            buildOutcomeData(prev, result.state, {
              message: result.message,
              tone: result.tone,
              fallbackTitle: latestNewLog?.title,
            }),
          );
        }
      } else {
        playSound('alert');
        if (result.message) {
          pushToast(result.message, 'bad');
        }
      }
    },
    [commitState, gameState, pushToast],
  );

  const handleEventChoice = useCallback(
    (choiceId: string) => {
      if (!gameState || !gameState.activeEvent) return;
      const prev = gameState;
      const eventTitle = gameState.activeEvent.title;
      const speakerNpc = gameState.activeEvent.speakerNpc;
      const choiceLabel = gameState.activeEvent.choices.find((c) => c.id === choiceId)?.label;
      const { state: next, resultText, tone } = applyEventChoice(gameState, choiceId);
      playSound(tone === 'danger' ? 'seal' : tone === 'bad' ? 'alert' : 'brush');
      commitState(next);
      if (resultText && next.phase !== 'minigame' && next.phase !== 'death') {
        setOutcomePopup(
          buildOutcomeData(prev, next, {
            message: resultText,
            tone,
            fallbackTitle: eventTitle,
            fallbackKind: 'event',
            speakerNpc: speakerNpc ?? undefined,
            choiceLabel,
          }),
        );
      }
    },
    [commitState, gameState],
  );

  const handleUpdateMinigame = useCallback(
    (nextSession: MinigameSession) => {
      if (!gameState) return;
      setGameState({ ...gameState, activeMinigame: nextSession });
    },
    [gameState],
  );

  const handleCompleteMinigame = useCallback(
    (finalSession: MinigameSession) => {
      if (!gameState) return;
      let res: ActionResult;
      if (finalSession.kind === 'exam') {
        res = finishExamMinigame(gameState, finalSession);
      } else if (finalSession.kind === 'duel') {
        res = finishDuelMinigame(gameState, finalSession);
      } else if (finalSession.kind === 'dice') {
        res = finishDiceMinigame(gameState, finalSession);
      } else if (finalSession.kind === 'fantan') {
        res = finishFanTanMinigame(gameState, finalSession);
      } else if (finalSession.kind === 'paigow') {
        res = finishPaiGowMinigame(gameState, finalSession);
      } else if (finalSession.kind === 'haggle') {
        res = finishHaggleMinigame(gameState, finalSession);
      } else {
        res = finishCareerMinigame(gameState, finalSession);
      }
      handleAction(res);
    },
    [gameState, handleAction],
  );

  const handleSelectHeir = useCallback(
    (heirNpcId: string) => {
      if (!gameState) return;
      const next = continueAsHeir(gameState, heirNpcId);
      commitState(next);
      setOutcomePopup(null);
      setYearlyPromptPending(false);
      pushToast(`สืบชะตาในรุ่นที่ ${next.generation} เรียบร้อยแล้ว`, 'gold');
    },
    [commitState, gameState, pushToast],
  );

  const handleOpenDrawer = (section: DrawerSection = 'menu') => {
    if (!isAdmin && section === 'slots') {
      pushToast('ช่องเซฟเปิดให้ใช้งานเฉพาะผู้ดูแลระบบเท่านั้น', 'bad');
      return;
    }
    setSaveSlots(listSaveSlots());
    setAncestors(loadPermanentAncestors());
    setUnlockedAchievements(loadAchievements());
    setDrawerSection(section);
    setDrawerOpen(true);
  };

  const handleSaveSlot = (slotId: string) => {
    if (!isAdmin) {
      pushToast('ช่องเซฟเปิดให้ใช้งานเฉพาะผู้ดูแลระบบเท่านั้น', 'bad');
      return;
    }
    if (!gameState) return;
    const ok = saveToSlot(slotId, gameState);
    setSaveSlots(listSaveSlots());
    pushToast(ok ? 'บันทึกลงช่องเซฟสำเร็จ' : 'ไม่สามารถบันทึกข้อมูลได้', ok ? 'good' : 'bad');
  };

  const handleLoadSlot = async (slotId: string) => {
    if (!isAdmin) {
      pushToast('ช่องเซฟเปิดให้ใช้งานเฉพาะผู้ดูแลระบบเท่านั้น', 'bad');
      return;
    }
    let loaded = loadFromSlot(slotId);
    let fromCloud = false;

    // When signed in, pull from cloud automatically if cloud version is newer (e.g. Admin edit)
    if (profile?.id) {
      const cloudRow = await fetchCloudSaveMeta(profile.id, slotId);
      if (cloudRow && (!loaded || isCloudNewerThanLocal(slotId, cloudRow))) {
        const pulled = await downloadSaveFromSlot(profile.id, slotId);
        if (pulled.ok && pulled.state) {
          loaded = pulled.state;
          fromCloud = true;
          saveToSlot(slotId, loaded);
          saveAutoState(loaded);
          setAutoSaveState(loaded);
          setSaveSlots(listSaveSlots());
          setLocalCloudSyncAt(slotId, cloudRow.updated_at || cloudRow.client_updated_at);
        }
      }
    }

    if (!loaded) {
      pushToast('ไม่พบข้อมูลในช่องเซฟนี้', 'bad');
      return;
    }
    const mergedAch = mergeAchievements(loaded.unlockedAchievements);
    setUnlockedAchievements(mergedAch);
    setAncestors(loadPermanentAncestors());
    const finalized: GameState = {
      ...loaded,
      unlockedAchievements: mergedAch,
      settings,
    };
    saveAutoState(finalized);
    setAutoSaveState(finalized);
    setGameState(finalized);
    setOutcomePopup(null);
    setScreen('game');
    setDrawerOpen(false);
    pushToast(
      fromCloud
        ? `โหลดเซฟล่าสุดจากคลาวด์「${loaded.character.fullName}」แล้ว`
        : `โหลดชะตาของ「${loaded.character.fullName}」แล้ว`,
      'gold',
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    if (!isAdmin) return;
    deleteSlot(slotId);
    setSaveSlots(listSaveSlots());
    pushToast('ลบข้อมูลช่องเซฟแล้ว', 'neutral');
  };

  const handleExportJson = () => {
    if (!isAdmin) return;
    if (!gameState) return;
    const json = exportSaveJson(gameState);
    triggerJsonDownload(`tianming-${gameState.familyName}-gen${gameState.generation}.json`, json);
    pushToast('ส่งออกไฟล์บันทึก JSON แล้ว', 'good');
  };

  const handleImportJson = (jsonText: string) => {
    if (!isAdmin) return;
    const result = importSaveJson(jsonText);
    if (!result.ok || !result.state) {
      pushToast(result.error ?? 'ไฟล์บันทึกไม่ถูกต้องหรือเสียหาย', 'bad');
      return;
    }
    const mergedAch = loadAchievements();
    setUnlockedAchievements(mergedAch);
    setAncestors(loadPermanentAncestors());
    commitState({ ...result.state, unlockedAchievements: mergedAch, settings });
    setOutcomePopup(null);
    setScreen('game');
    setDrawerOpen(false);
    pushToast(`นำเข้าชะตาของ「${result.state.character.fullName}」สำเร็จ`, 'gold');
  };

  const handleUpdateAppearance = (patch: Partial<AppearanceDNA>) => {
    if (!gameState) return;
    commitState(updateAppearanceCustom(gameState, patch));
  };

  const handleSignInGoogle = useCallback(async () => {
    const res = await signInWithGoogle();
    if (!res.ok) {
      pushToast(res.error ?? 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ', 'bad');
    }
  }, [pushToast]);

  const handleSignOut = useCallback(async () => {
    if (cloudUploadTimerRef.current !== null) {
      window.clearTimeout(cloudUploadTimerRef.current);
      cloudUploadTimerRef.current = null;
    }
    pendingUploadRef.current = null;
    cloudRetryCountRef.current = 0;
    lastCloudErrorRef.current = null;
    const res = await signOutAccount();
    if (res.ok) {
      setProfile(null);
      setCloudSaves([]);
      setCloudSyncStatus('idle');
      setAdminOpen(false);
      setGameState(null);
      setAutoSaveState(null);
      setPendingGmMessages([]);
      setDeferredAdminSave(null);
      setDrawerOpen(false);
      setOutcomePopup(null);
      setScreen('title');
      pushToast('ออกจากระบบแล้ว — กรุณาเข้าสู่ระบบเพื่อเล่นต่อ', 'neutral');
    } else {
      pushToast(res.error ?? 'ออกจากระบบไม่สำเร็จ', 'bad');
    }
  }, [pushToast]);

  const handleUpdateDisplayName = useCallback(
    async (name: string) => {
      if (!profile) return;
      const res = await updateDisplayName(profile.id, name);
      if (res.ok && res.profile) {
        setProfile(res.profile);
        pushToast('เปลี่ยนชื่อที่แสดงเรียบร้อยแล้ว', 'gold');
      } else {
        pushToast(res.error ?? 'เปลี่ยนชื่อไม่สำเร็จ', 'bad');
      }
    },
    [profile, pushToast],
  );

  const handleUploadCloudSlot = useCallback(
    async (slotId: string) => {
      if (!profile || !gameState) return;
      if (!isAllowedCloudSlot(slotId, profile.is_admin)) {
        pushToast('ผู้เล่นปกติใช้ช่องเซฟออนไลน์ได้ 3 ช่อง (ช่อง 1–3)', 'bad');
        return;
      }
      setSyncBusySlot(slotId);
      try {
        const stamped: GameState = { ...gameState, slotId };
        const res = await uploadSaveToSlot(profile.id, slotId, stamped);
        if (res.ok) {
          cloudRetryCountRef.current = 0;
          lastCloudErrorRef.current = null;
          if (profile.is_admin) {
            saveToSlot(slotId, stamped);
            setSaveSlots(listSaveSlots());
          }
          saveAutoState(stamped);
          setAutoSaveState(stamped);
          setGameState(stamped);
          try {
            localStorage.setItem(getSavedActiveSlotKey(profile.id), slotId);
          } catch {
            // ignore storage errors
          }
          if (res.row) {
            setLocalCloudSyncAt(slotId, res.row.updated_at || res.row.client_updated_at);
          }
          setCloudSyncStatus('saved');
          await refreshCloudSavesFor(profile.id);
          pushToast(`บันทึกออนไลน์ลง${slotId === 'slot1' ? 'ช่อง 1' : slotId === 'slot2' ? 'ช่อง 2' : slotId === 'slot3' ? 'ช่อง 3' : slotId}สำเร็จ`, 'gold');
        } else {
          pushToast(res.error ?? 'อัปโหลดเซฟไม่สำเร็จ', 'bad');
        }
      } finally {
        setSyncBusySlot(null);
      }
    },
    [gameState, profile, pushToast, refreshCloudSavesFor],
  );

  const handleDownloadCloudSlot = useCallback(
    async (slotId: string) => {
      if (!profile) return;
      if (!isAllowedCloudSlot(slotId, profile.is_admin)) {
        pushToast('ผู้เล่นปกติใช้ช่องเซฟออนไลน์ได้ 3 ช่อง (ช่อง 1–3)', 'bad');
        return;
      }
      setSyncBusySlot(slotId);
      try {
        const res = await downloadSaveFromSlot(profile.id, slotId);
        if (res.ok && res.state) {
          const mergedAch = mergeAchievements(res.state.unlockedAchievements);
          const finalized: GameState = { ...res.state, slotId, unlockedAchievements: mergedAch, settings };
          if (profile.is_admin) {
            saveToSlot(slotId, finalized);
            setSaveSlots(listSaveSlots());
          }
          saveAutoState(finalized);
          setAutoSaveState(finalized);
          try {
            localStorage.setItem(getSavedActiveSlotKey(profile.id), slotId);
          } catch {
            // ignore storage errors
          }
          const cloudRow = await fetchCloudSaveMeta(profile.id, slotId);
          if (cloudRow) {
            setLocalCloudSyncAt(slotId, cloudRow.updated_at || cloudRow.client_updated_at);
          }
          setUnlockedAchievements(mergedAch);
          setAncestors(loadPermanentAncestors());
          skipNextCloudUploadRef.current = true;
          setGameState(finalized);
          setCloudSyncStatus('saved');
          setOutcomePopup(null);
          setScreen('game');
          setDrawerOpen(false);
          pushToast(`สลับไปเล่นเซฟ「${res.state.character.fullName}」สำเร็จ`, 'gold');
        } else {
          pushToast(res.error ?? 'ดึงเซฟจากคลาวด์ไม่สำเร็จ', 'bad');
        }
      } finally {
        setSyncBusySlot(null);
      }
    },
    [profile, pushToast, settings],
  );

  const handleDeleteCloudSlot = useCallback(
    async (slotId: string) => {
      if (!profile) return;
      if (!isAllowedCloudSlot(slotId, profile.is_admin)) {
        pushToast('ผู้เล่นปกติใช้ช่องเซฟออนไลน์ได้ 3 ช่อง (ช่อง 1–3)', 'bad');
        return;
      }
      setSyncBusySlot(slotId);
      try {
        const res = await deleteCloudSave(profile.id, slotId);
        if (res.ok) {
          await refreshCloudSavesFor(profile.id);
          if (gameState?.slotId === slotId) {
            setGameState(null);
            setAutoSaveState(null);
            setScreen('title');
          } else if (autoSaveState?.slotId === slotId) {
            setAutoSaveState(null);
          }
          pushToast('ลบเซฟบนคลาวด์แล้ว', 'neutral');
        } else {
          pushToast(res.error ?? 'ลบเซฟบนคลาวด์ไม่สำเร็จ', 'bad');
        }
      } finally {
        setSyncBusySlot(null);
      }
    },
    [autoSaveState?.slotId, gameState?.slotId, profile, pushToast, refreshCloudSavesFor],
  );

  const handleRestoreCloudBackup = useCallback(
    async (backupId: string, targetSlot: number) => {
      if (!profile) return;
      const slotId = `slot${targetSlot}`;
      if (!isAllowedCloudSlot(slotId, profile.is_admin)) {
        pushToast('ผู้เล่นปกติกู้คืนได้เฉพาะช่องเซฟ 1–3', 'bad');
        return;
      }
      setSyncBusySlot(`restore-${backupId}`);
      try {
        const res = await restoreCloudBackup(backupId, targetSlot);
        if (!res.ok) {
          pushToast(res.error ?? 'กู้คืนไฟล์สำรองไม่สำเร็จ', 'bad');
          return;
        }
        const restoredSlot = res.slot ?? targetSlot;
        const restoredSlotId = `slot${restoredSlot}`;
        const pulled = await downloadSaveFromSlot(profile.id, restoredSlotId);
        await refreshCloudSavesFor(profile.id);
        if (pulled.ok && pulled.state) {
          const mergedAch = mergeAchievements(pulled.state.unlockedAchievements);
          const finalized: GameState = {
            ...pulled.state,
            slotId: restoredSlotId,
            unlockedAchievements: mergedAch,
            settings,
          };
          if (profile.is_admin) {
            saveToSlot(restoredSlotId, finalized);
            setSaveSlots(listSaveSlots());
          }
          saveAutoState(finalized);
          setAutoSaveState(finalized);
          try {
            localStorage.setItem(getSavedActiveSlotKey(profile.id), restoredSlotId);
          } catch {
            // ignore storage errors
          }
          const cloudRow = await fetchCloudSaveMeta(profile.id, restoredSlotId);
          if (cloudRow) {
            setLocalCloudSyncAt(restoredSlotId, cloudRow.updated_at || cloudRow.client_updated_at);
          }
          setUnlockedAchievements(mergedAch);
          setAncestors(loadPermanentAncestors());
          skipNextCloudUploadRef.current = true;
          setGameState(finalized);
          setCloudSyncStatus('saved');
          setOutcomePopup(null);
          setScreen('game');
          setDrawerOpen(false);
          playSound('seal');
          pushToast(
            `กู้คืน「${finalized.character.fullName}」ลงช่องเซฟที่ ${restoredSlot} เรียบร้อยแล้ว!`,
            'gold',
          );
        } else {
          pushToast(`กู้คืนลงช่องเซฟที่ ${restoredSlot} สำเร็จ`, 'gold');
        }
      } finally {
        setSyncBusySlot(null);
      }
    },
    [profile, pushToast, refreshCloudSavesFor, settings],
  );

  const handleClearCloudBackups = useCallback(
    async (maxSlot: number) => {
      if (!profile) return;
      setSyncBusySlot('clear-backups');
      try {
        const res = await clearOwnCloudBackups(maxSlot);
        if (!res.ok) {
          pushToast(res.error ?? 'ล้างประวัติสำรองไม่สำเร็จ', 'bad');
          return;
        }
        await refreshCloudSavesFor(profile.id);
        pushToast(
          `ล้างประวัติสำรองเรียบร้อยแล้ว (${res.deletedCount ?? 0} ฉบับ)`,
          'neutral',
        );
      } finally {
        setSyncBusySlot(null);
      }
    },
    [profile, pushToast, refreshCloudSavesFor],
  );

  const handleSubmitLeaderboard = useCallback(
    async (record: AncestorRecord) => {
      if (!profile) {
        pushToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนส่งคะแนนขึ้นกระดาน', 'bad');
        return;
      }
      const res = await submitAncestorToLeaderboard(profile.id, profile.display_name, record);
      if (res.ok) {
        playSound('seal');
        pushToast('จารึกชื่อขึ้นกระดานผู้นำเรียบร้อยแล้ว!', 'gold');
      } else {
        pushToast(res.error ?? 'ส่งคะแนนไม่สำเร็จ', 'bad');
      }
    },
    [profile, pushToast],
  );

  const activeMood = gameState?.dynasty.mood ?? 'prosperous';
  const activeSeason = gameState?.dynasty.season ?? 'spring';
  const handleConfirmBabyName = useCallback(
    (babyId: string, fullName: string, renamed: boolean) => {
      setPendingBabyIds((prev) => prev.filter((id) => id !== babyId));
      if (!gameState) return;
      const target = gameState.npcs.find((n) => n.id === babyId);
      if (!target) return;
      if (renamed) {
        const nextNpcs = gameState.npcs.map((n) =>
          n.id === babyId ? { ...n, name: fullName } : n,
        );
        commitState({
          ...gameState,
          npcs: nextNpcs,
          logs: [
            ...gameState.logs,
            {
              id: `baby_name_${babyId}`,
              year: gameState.dynasty.yearNumber,
              age: gameState.character.age,
              kind: 'clan',
              title: 'ตั้งชื่อทายาท',
              text: `เจ้าตั้งชื่อให้ทายาทคนใหม่เป็น「${fullName}」แทนชื่อเดิม「${target.name}」`,
              tone: 'gold',
            },
          ],
        });
        pushToast(`ตั้งชื่อทายาทเป็น「${fullName}」เรียบร้อยแล้ว`, 'gold');
      } else {
        pushToast(`ต้อนรับ「${fullName}」เข้าสู่ตระกูล${gameState.familyName}!`, 'gold');
      }
    },
    [commitState, gameState, pushToast],
  );

  const showYearlyModal = Boolean(
    screen === 'game' &&
      yearlyPromptPending &&
      gameState?.phase === 'playing' &&
      pendingBabyIds.length === 0 &&
      !drawerOpen &&
      !outcomePopup &&
      !devPanelOpen &&
      !gameState.activeEvent &&
      !gameState.activeMinigame,
  );
  const modalOpen = Boolean(
    drawerOpen ||
      leaderboardOpen ||
      adminOpen ||
      bugReportOpen ||
      changelogOpen ||
      pendingBabyIds.length > 0 ||
      showYearlyModal ||
      outcomePopup ||
      birthModalOpen ||
      Boolean(newLifeSlotPicker) ||
      devPanelOpen ||
      undoConfirmOpen ||
      gameState?.phase === 'event' ||
      gameState?.phase === 'minigame' ||
      gameState?.phase === 'death',
  );

  return (
    <div className={`tm-app ${settings.reducedMotion ? 'reduced-motion' : ''}`}>
      <AmbientParticles
        mood={activeMood}
        season={activeSeason}
        theme={settings.theme}
        reducedMotion={settings.reducedMotion}
      />

      {screen === 'title' && (
        <TitleScreen
          hasAutoSave={Boolean(autoSaveState)}
          autoSaveState={autoSaveState}
          saveSlots={saveSlots}
          ancestors={ancestors}
          unlockedAchievementsCount={unlockedAchievements.length}
          totalAchievementsCount={ACHIEVEMENTS.length}
          theme={settings.theme}
          soundEnabled={settings.soundEnabled}
          musicEnabled={settings.musicEnabled !== false}
          reducedMotion={settings.reducedMotion}
          onContinue={handleContinueAutoSave}
          onNewLife={handleOpenCreateScreen}
          onQuickStart={handleQuickStart}
          onOpenLoadSlots={() => handleOpenDrawer('slots')}
          onOpenAncestors={() => handleOpenDrawer('ancestors')}
          onOpenAchievements={() => handleOpenDrawer('achievements')}
          onInstallApp={handleInstallApp}
          canInstallApp={Boolean(deferredInstallPrompt)}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          accountDisplayName={profile?.display_name ?? null}
          isSignedIn={Boolean(profile)}
          isAdmin={isAdmin}
          isGhostMode={ghostMode && !profile}
          authLoading={authLoading}
          supabaseConfigured={isSupabaseConfigured}
          cloudSyncStatus={cloudSyncStatus}
          cloudSlotsUsed={cloudSaves.filter((r) => r.slot >= 1 && r.slot <= 3).length}
          onSignInGoogle={() => void handleSignInGoogle()}
          onEnterGhostMode={() => {
            setGhostMode(true);
            ghostModeRef.current = true;
            setAutoSaveState(null);
            setGameState(null);
            pushToast('เข้าสู่โหมดผีแล้ว — เล่นได้ชั่วคราว แต่จะไม่บันทึกขึ้นคลาวด์', 'gold');
          }}
          onExitGhostMode={() => {
            setGhostMode(false);
            ghostModeRef.current = false;
            setAutoSaveState(null);
            setGameState(null);
            pushToast('ออกจากโหมดผีแล้ว', 'neutral');
          }}
          onOpenAccount={() => handleOpenDrawer('cloud')}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenChangelog={() => setChangelogOpen(true)}
          onOpenBugReport={() => setBugReportOpen(true)}
        />
      )}

      {screen === 'create' && (
        <CreateScreen
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onBack={() => {
            selectedNewLifeSlotRef.current = null;
            setScreen('title');
          }}
          onStart={handleStartNewLife}
        />
      )}

      {screen === 'game' && gameState && (
        <GameShell
          state={gameState}
          theme={settings.theme}
          soundEnabled={settings.soundEnabled}
          musicEnabled={settings.musicEnabled !== false}
          reducedMotion={settings.reducedMotion}
          modalOpen={modalOpen}
          onAdvanceYear={handleAdvanceYear}
          onUndoYear={handleRequestUndo}
          onAction={handleAction}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleReducedMotion={handleToggleReducedMotion}
          onOpenDrawer={handleOpenDrawer}
          onToggleRoutine={handleToggleRoutine}
          navRequest={navRequest}
          isGhostMode={ghostMode && !profile}
          onOpenAccount={() => handleOpenDrawer('cloud')}
          onDeleteAncestors={handleDeleteAncestors}
          isAdmin={isAdmin}
          onSilentUpdateState={commitState}
        />
      )}

      {/* Event Modal */}
      {screen === 'game' && gameState?.phase === 'event' && gameState.activeEvent && (
        <EventModal
          event={gameState.activeEvent}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onChoose={handleEventChoice}
        />
      )}

      {/* Yearly Action Pop-up (shows every year after any random EventModal) */}
      {showYearlyModal && gameState && (
        <YearlyActionModal
          state={gameState}
          reducedMotion={settings.reducedMotion}
          onSelectAction={(result) => {
            setYearlyPromptPending(false);
            handleAction(result);
          }}
          onSkip={() => setYearlyPromptPending(false)}
        />
      )}

      {/* Minigame Modal (NO skip / NO auto-resolve) */}
      {screen === 'game' &&
        gameState?.phase === 'minigame' &&
        gameState.activeMinigame &&
        (gameState.activeMinigame.kind === 'petition' ||
        gameState.activeMinigame.kind === 'meridian' ||
        gameState.activeMinigame.kind === 'abacus' ||
        gameState.activeMinigame.kind === 'lockpick' ? (
          <CareerMinigameModal
            session={gameState.activeMinigame}
            theme={settings.theme}
            reducedMotion={settings.reducedMotion}
            onUpdateSession={handleUpdateMinigame}
            onCompleteSession={handleCompleteMinigame}
          />
        ) : (
          <MinigameModal
            session={gameState.activeMinigame}
            gameState={gameState}
            theme={settings.theme}
            reducedMotion={settings.reducedMotion}
            onUpdateSession={handleUpdateMinigame}
            onCompleteSession={handleCompleteMinigame}
          />
        ))}

      {/* Newborn Baby Naming Modal (custom or random) */}
      {screen === 'game' && gameState && pendingBabyIds.length > 0 && (() => {
        const baby = gameState.npcs.find((n) => n.id === pendingBabyIds[0]);
        if (!baby) return null;
        return (
          <BabyNamingModal
            baby={baby}
            familyName={gameState.familyName}
            theme={settings.theme}
            reducedMotion={settings.reducedMotion}
            remainingCount={pendingBabyIds.length}
            onConfirmName={handleConfirmBabyName}
          />
        );
      })()}

      {/* Death Summary & Heir Continuation */}
      {screen === 'game' && gameState?.phase === 'death' && gameState.deathSummary && (
        <DeathSummaryModal
          state={gameState}
          record={gameState.deathSummary}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onSelectHeir={handleSelectHeir}
          onStartNewLife={handleOpenCreateScreen}
          onRewindDeath={handleRewindDeath}
          isAdmin={isAdmin}
          signedIn={Boolean(profile)}
          onSubmitLeaderboard={handleSubmitLeaderboard}
        />
      )}

      {/* Undo Confirmation Modal */}
      {undoConfirmOpen && gameState && (gameState.undoSnapshot || (gameState.undoHistory && gameState.undoHistory.length > 0)) && (() => {
        const undoHistoryLen = gameState.undoHistory?.length ?? (gameState.undoSnapshot ? 1 : 0);
        const targetSnap =
          gameState.undoHistory && gameState.undoHistory.length > 0
            ? gameState.undoHistory[gameState.undoHistory.length - 1]
            : gameState.undoSnapshot!;
        return (
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="undo-confirm-title"
            onClick={() => setUndoConfirmOpen(false)}
          >
            <div
              className={`tm-modal-panel ${settings.reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 420 }}
            >
              <div className="tm-row" style={{ gap: '0.6rem', marginBottom: '0.55rem' }}>
                <SealBadge
                  text="ย้อน"
                  size={36}
                  tone="gold"
                  animate={!settings.reducedMotion}
                  reducedMotion={settings.reducedMotion}
                />
                <div style={{ flex: 1 }}>
                  <div className="tm-row-between" style={{ gap: '0.35rem' }}>
                    <h2 id="undo-confirm-title" style={{ margin: 0, fontSize: '1.08rem' }}>
                      ยืนยันย้อนชะตา 1 ปี?
                    </h2>
                    <span className="tm-badge tm-badge-gold">ย้อนได้ {undoHistoryLen} ปี</span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                    กลับไปต้นปีที่ {targetSnap.dynasty.reignYear} · อายุ {targetSnap.character.age} ปี
                  </div>
                </div>
              </div>

              <p style={{ margin: '0 0 0.9rem', fontSize: '0.88rem', lineHeight: 1.6 }}>
                การเปลี่ยนแปลงทั้งหมดที่เกิดขึ้นในปีนี้จะถูกย้อนกลับคืนสู่จุดเริ่มต้นของปีที่{' '}
                {targetSnap.dynasty.reignYear} (อายุ {targetSnap.character.age} ปี) แน่ใจหรือไม่?
              </p>

              <div className="tm-row" style={{ gap: '0.55rem' }}>
                <button
                  type="button"
                  className="tm-btn"
                  style={{ flex: 1 }}
                  onClick={() => setUndoConfirmOpen(false)}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleConfirmUndo}
                >
                  ยืนยันย้อนชะตา
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Birth Summary Card (inspired by One More Life's จุดเริ่มต้นของชีวิต) */}
      {screen === 'game' && gameState && birthModalOpen && (
        <BirthSummaryModal
          state={gameState}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          slotLabel={
            ghostMode && !profile
              ? 'โหมดผี (ไม่บันทึก)'
              : getSlotDisplayLabel(pendingBirthRef.current?.slotId ?? gameState.slotId)
          }
          onReroll={handleRerollBirth}
          onStartLife={handleConfirmBirthStart}
          onCancel={handleCancelBirth}
        />
      )}

      {/* Save Slot Picker when all allowed save slots are occupied */}
      {newLifeSlotPicker && (() => {
        const maxSlots = isAdmin ? 5 : 3;
        const slotNumbers = Array.from({ length: maxSlots }, (_, idx) => idx + 1);
        return (
          <div
            className="tm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="เลือกช่องเซฟสำหรับชีวิตใหม่"
            onClick={() => setNewLifeSlotPicker(null)}
            style={{ zIndex: 160 }}
          >
            <div
              className={`tm-modal-panel ${settings.reducedMotion ? '' : 'anim-ink-reveal'}`}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 440, maxHeight: '85dvh', overflowY: 'auto' }}
            >
              <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.08rem' }}>
                ช่องเซฟเต็มทั้งหมด ({maxSlots}/{maxSlots})
              </h2>
              <p className="tm-muted" style={{ margin: '0 0 0.7rem', fontSize: '0.8rem', lineHeight: 1.5 }}>
                เพื่อป้องกันการทับเซฟเก่าโดยไม่ได้ตั้งใจ กรุณาเลือกช่องที่ต้องการบันทึกทับสำหรับตัวละครใหม่
                (ข้อมูลเดิมในช่องที่เลือกจะถูกแทนที่เมื่อกด "เริ่มใช้ชีวิต")
              </p>
              <div className="tm-stack" style={{ gap: '0.45rem', marginBottom: '0.75rem' }}>
                {slotNumbers.map((n) => {
                  const slotId = `slot${n}`;
                  const cloud = cloudSaves.find((r) => r.slot === n);
                  const local = isAdmin
                    ? saveSlots.find((s) => s.slotId === slotId && !s.empty)
                    : undefined;
                  const titleName = cloud?.summary?.fullName ?? local?.fullName ?? 'ว่าง';
                  const gen = cloud?.summary?.generation ?? local?.generation ?? 1;
                  const age = cloud?.summary?.age ?? local?.age ?? 0;
                  return (
                    <button
                      key={slotId}
                      type="button"
                      className="tm-card"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        textAlign: 'left',
                        cursor: 'pointer',
                        padding: '0.6rem 0.72rem',
                      }}
                      onClick={() => {
                        const pending = newLifeSlotPicker;
                        if (pending.mode === 'open_create') {
                          selectedNewLifeSlotRef.current = slotId;
                          setNewLifeSlotPicker(null);
                          setScreen('create');
                          pushToast(
                            `เลือกบันทึกทับ${getSlotDisplayLabel(slotId)} — สร้างตัวละครได้เลย (ยังไม่ทับจนกว่าจะกดเริ่มใช้ชีวิต)`,
                            'gold',
                          );
                          return;
                        }
                        launchNewLifePreview(pending.mode, slotId, pending.payload);
                        pushToast(
                          `เลือกบันทึกทับ${getSlotDisplayLabel(slotId)} — ยังไม่ทับจนกว่าจะกดเริ่มใช้ชีวิต`,
                          'gold',
                        );
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="tm-row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                          <strong>{getSlotDisplayLabel(slotId)}</strong>
                          <span className="tm-badge tm-badge-gold" style={{ fontSize: '0.66rem' }}>
                            รุ่น {gen}
                          </span>
                        </div>
                        <div className="tm-muted" style={{ fontSize: '0.76rem', marginTop: 2 }}>
                          {titleName} · อายุ {age} ปี
                        </div>
                      </div>
                      <span className="tm-badge tm-badge-cinnabar" style={{ flexShrink: 0 }}>
                        ทับช่องนี้
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="tm-btn tm-btn-block"
                onClick={() => setNewLifeSlotPicker(null)}
              >
                ยกเลิก
              </button>
            </div>
          </div>
        );
      })()}

      {/* Activity / Event Outcome Pop-up Modal (One More Life inspired) */}
      {screen === 'game' && outcomePopup && (
        <ActivityOutcomeModal
          data={outcomePopup}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onClose={() => setOutcomePopup(null)}
        />
      )}

      {/* Drawer Menu */}
      <DrawerMenu
        open={drawerOpen}
        initialSection={drawerSection}
        gameState={gameState}
        saveSlots={saveSlots}
        ancestors={ancestors}
        unlockedAchievements={unlockedAchievements}
        theme={settings.theme}
        soundEnabled={settings.soundEnabled}
        reducedMotion={settings.reducedMotion}
        onClose={() => setDrawerOpen(false)}
        onSaveSlot={handleSaveSlot}
        onLoadSlot={(slotId) => void handleLoadSlot(slotId)}
        onDeleteSlot={handleDeleteSlot}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onToggleTheme={handleToggleTheme}
        onToggleSound={handleToggleSound}
        onToggleReducedMotion={handleToggleReducedMotion}
        devMode={effectiveDevMode}
        onToggleDevMode={isAdmin ? handleToggleDevMode : undefined}
        onOpenDevPanel={isAdmin ? () => setDevPanelOpen(true) : undefined}
        onUpdateAppearance={gameState ? handleUpdateAppearance : undefined}
        onReturnToTitle={
          screen === 'game'
            ? () => {
                setDrawerOpen(false);
                setOutcomePopup(null);
                setScreen('title');
              }
            : undefined
        }
        profile={profile}
        authLoading={authLoading}
        cloudSaves={cloudSaves}
        cloudBackups={cloudBackups}
        syncBusySlot={syncBusySlot}
        metaSyncing={metaSyncing}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOut={() => void handleSignOut()}
        onUpdateDisplayName={handleUpdateDisplayName}
        onRefreshCloud={() => {
          if (profile) void refreshCloudSavesFor(profile.id);
        }}
        onSyncMeta={() => {
          if (profile) void syncMetaFor(profile.id, false);
        }}
        onUploadCloudSlot={(slotId) => void handleUploadCloudSlot(slotId)}
        onDownloadCloudSlot={(slotId) => void handleDownloadCloudSlot(slotId)}
        onDeleteCloudSlot={(slotId) => void handleDeleteCloudSlot(slotId)}
        onRestoreCloudBackup={(backupId, targetSlot) =>
          void handleRestoreCloudBackup(backupId, targetSlot)
        }
        onClearCloudBackups={(maxSlot) => void handleClearCloudBackups(maxSlot)}
        onOpenLeaderboard={() => {
          setDrawerOpen(false);
          setLeaderboardOpen(true);
        }}
        onOpenAdmin={() => {
          setDrawerOpen(false);
          setAdminOpen(true);
        }}
        onOpenChangelog={() => setChangelogOpen(true)}
        onOpenBugReport={() => setBugReportOpen(true)}
        openBugCount={openBugCount}
        isAdmin={isAdmin}
        isGhostMode={ghostMode && !profile}
        cloudSyncStatus={cloudSyncStatus}
        simulatePlayer={adminTestAsPlayer}
        onToggleSimulatePlayer={isRealAdmin ? handleToggleAdminTestMode : undefined}
        onDeleteAncestors={handleDeleteAncestors}
      />

      {/* In-Game Changelog / Release Notes Modal */}
      <ChangelogModal
        open={changelogOpen}
        reducedMotion={settings.reducedMotion}
        onClose={() => setChangelogOpen(false)}
      />

      {/* Global Leaderboard Modal */}
      <LeaderboardModal
        open={leaderboardOpen}
        profile={profile}
        ancestors={ancestors}
        reducedMotion={settings.reducedMotion}
        onClose={() => setLeaderboardOpen(false)}
        onSubmitAncestor={handleSubmitLeaderboard}
      />

      {/* Player Bug Report Modal */}
      <BugReportModal
        open={bugReportOpen}
        profile={profile}
        gameState={gameState}
        screen={screen}
        theme={settings.theme}
        reducedMotion={settings.reducedMotion}
        isGhostMode={ghostMode && !profile}
        onClose={() => setBugReportOpen(false)}
        onToast={(msg, tone) => pushToast(msg, tone)}
      />

      {/* Admin Dashboard Modal (lazy chunk — regular players never download admin code) */}
      {adminOpen && (
        <Suspense fallback={null}>
          <AdminDashboardModal
            open={adminOpen}
            profile={profile}
            reducedMotion={settings.reducedMotion}
            onClose={() => {
              setAdminOpen(false);
              if (profile?.is_admin) {
                void fetchOpenBugReportCount().then(setOpenBugCount);
              }
            }}
            onToast={(msg, tone) => pushToast(msg, tone)}
            onOpenBugCountChange={setOpenBugCount}
          />
        </Suspense>
      )}

      {/* Dev Mode Floating Button & Modal (strictly Admin only) */}
      {screen === 'game' && gameState && effectiveDevMode && !devPanelOpen && (
        <button
          type="button"
          className="tm-dev-fab"
          onClick={() => setDevPanelOpen(true)}
          aria-label="เปิดโหมดนักพัฒนา"
        >
          <span>🛠️</span>
          <span>Dev</span>
        </button>
      )}
      {screen === 'game' && gameState && effectiveDevMode && devPanelOpen && (
        <Suspense fallback={null}>
          <DevPanelModal
            open={devPanelOpen}
            state={gameState}
            reducedMotion={settings.reducedMotion}
            onClose={() => setDevPanelOpen(false)}
            onApplyState={handleDevApplyState}
            onAdvanceYear={handleAdvanceYear}
            onPreviewOutcome={(data) => setOutcomePopup(data)}
            onJumpTo={(target) => setNavRequest({ target, nonce: Date.now() })}
            onDisableDevMode={() => {
              setDevMode(false);
              try {
                localStorage.setItem('tm_dev_mode', '0');
              } catch {
                // ignore
              }
              pushToast('ปิดโหมดนักพัฒนาแล้ว', 'neutral');
            }}
          />
        </Suspense>
      )}

      {/* Travel Transition Overlay (~0.8s) */}
      {travelAnim && (
        <TravelTransitionOverlay
          fromRegion={travelAnim.from}
          toRegion={travelAnim.to}
          reducedMotion={settings.reducedMotion}
          onDone={() => setTravelAnim(null)}
        />
      )}

      {/* Feedback Toasts */}
      {toasts.length > 0 && (
        <div className="tm-toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`tm-toast ${settings.reducedMotion ? '' : 'anim-toast-in'}`}
              style={
                toast.tone === 'danger' || toast.tone === 'bad'
                  ? { borderColor: 'var(--danger-border)' }
                  : toast.tone === 'gold'
                    ? { borderColor: 'var(--accent-gold-bright)' }
                    : undefined
              }
            >
              {toast.tone === 'gold' && (
                <SealBadge
                  text="ตรา"
                  size={24}
                  tone="cinnabar"
                  reducedMotion={settings.reducedMotion}
                />
              )}
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;

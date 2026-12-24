import React, { useCallback, useEffect, useState } from 'react';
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
import { DrawerMenu, type DrawerSection } from './components/modals/DrawerMenu';
import {
  ActivityOutcomeModal,
  buildOutcomeData,
  type ActivityOutcomeData,
} from './components/modals/ActivityOutcomeModal';
import { DevPanelModal } from './components/modals/DevPanelModal';
import { BirthSummaryModal } from './components/modals/BirthSummaryModal';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from './data';
import { ALL_EVENTS } from './data/events';
import {
  advanceYear,
  applyEventChoice,
  babyComfortParents,
  babyLearnSteps,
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
  practiceMartial,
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
} from './utils';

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
  const [yearlyPromptPending, setYearlyPromptPending] = useState(false);
  const [outcomePopup, setOutcomePopup] = useState<ActivityOutcomeData | null>(null);
  const [birthModalOpen, setBirthModalOpen] = useState(false);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);
  const [travelAnim, setTravelAnim] = useState<{ from: GameState['character']['regionId']; to: GameState['character']['regionId'] } | null>(null);
  const [devMode, setDevMode] = useState<boolean>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('dev') === '1') {
        localStorage.setItem('tm_dev_mode', '1');
        return true;
      }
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

  // Shift ambient music mood automatically with era mood
  useEffect(() => {
    if (gameState?.dynasty.mood) {
      setMusicMood(gameState.dynasty.mood);
    }
  }, [gameState?.dynasty.mood]);

  // Persist game state + permanent achievements + ancestors whenever gameState updates
  const commitState = useCallback(
    (next: GameState) => {
      let mergedAch = unlockedAchievements;
      if (next.unlockedAchievements.length > 0) {
        mergedAch = mergeAchievements(next.unlockedAchievements);
        if (mergedAch.length !== unlockedAchievements.length) {
          setUnlockedAchievements(mergedAch);
        }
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

      if (finalized.deathSummary) {
        const updatedAncestors = appendPermanentAncestor(finalized.deathSummary);
        setAncestors(updatedAncestors);
        finalized = { ...finalized, ancestors: updatedAncestors };
      }

      setGameState(finalized);
      setAutoSaveState(finalized);
      saveAutoState(finalized);
    },
    [pushToast, settings, unlockedAchievements],
  );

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

  const handleToggleDevMode = useCallback(() => {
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
  }, [pushToast]);

  const handleDevApplyState = useCallback(
    (next: GameState, toastMsg?: string) => {
      commitState(next);
      if (toastMsg) pushToast(toastMsg, 'gold');
    },
    [commitState, pushToast],
  );

  // Hotkey Ctrl+Shift+D or Alt+D toggles Dev Panel quickly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') || (e.altKey && e.key.toLowerCase() === 'd')) {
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
  }, [devMode, pushToast]);

  const handleStartNewLife = useCallback(
    (payload: CreateCharacterPayload) => {
      const fresh = createNewGame({
        originId: payload.originId,
        gender: payload.gender,
        surname: payload.surname,
        givenName: payload.givenName,
        appearance: payload.appearance,
        settings,
        unlockedAchievements,
        existingAncestors: ancestors,
      });
      commitState(fresh);
      setOutcomePopup(null);
      setYearlyPromptPending(false);
      setBirthModalOpen(true);
      setScreen('game');
    },
    [ancestors, commitState, settings, unlockedAchievements],
  );

  const handleQuickStart = useCallback(() => {
    playSound('gong');
    const fresh = createNewGame({
      originId: 'random',
      settings,
      unlockedAchievements,
      existingAncestors: ancestors,
    });
    commitState(fresh);
    setOutcomePopup(null);
    setYearlyPromptPending(false);
    setBirthModalOpen(true);
    setScreen('game');
  }, [ancestors, commitState, settings, unlockedAchievements]);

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

  const handleContinueAutoSave = useCallback(() => {
    const saved = loadAutoState();
    if (!saved) return;
    setGameState({
      ...saved,
      unlockedAchievements: mergeAchievements(saved.unlockedAchievements),
      settings,
    });
    setOutcomePopup(null);
    setScreen('game');
    playSound('gong');
  }, [settings]);

  const handleAdvanceYear = useCallback(() => {
    if (!gameState || gameState.phase !== 'playing') return;
    if (isImprisoned(gameState)) {
      pushToast('ขณะถูกคุมขังในคุกหลวง กรุณาเลือกคำสั่งในหน้าต่างคุกหลวงแทนการข้ามปี', 'bad');
      return;
    }
    playSound('guzheng');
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
    if (next.phase === 'death') {
      setOutcomePopup(null);
      setYearlyPromptPending(false);
      playSound('seal');
    }
  }, [commitState, gameState, pushToast]);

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
    pushToast('ย้อนชะตากลับไปต้นปีก่อนหน้าแล้ว', 'gold');
  }, [commitState, gameState, pushToast]);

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
          setOutcomePopup(
            buildOutcomeData(prev, result.state, {
              message: result.message,
              tone: result.tone,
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

  // Number hotkeys 1-4 for active EventModal choices
  useEffect(() => {
    if (!gameState?.activeEvent || gameState.phase !== 'event') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const choice = gameState.activeEvent?.choices[num - 1];
        if (choice && !choice.disabled) {
          e.preventDefault();
          handleEventChoice(choice.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleEventChoice]);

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
    setSaveSlots(listSaveSlots());
    setAncestors(loadPermanentAncestors());
    setUnlockedAchievements(loadAchievements());
    setDrawerSection(section);
    setDrawerOpen(true);
  };

  const handleSaveSlot = (slotId: string) => {
    if (!gameState) return;
    const ok = saveToSlot(slotId, gameState);
    setSaveSlots(listSaveSlots());
    pushToast(ok ? 'บันทึกลงช่องเซฟสำเร็จ' : 'ไม่สามารถบันทึกข้อมูลได้', ok ? 'good' : 'bad');
  };

  const handleLoadSlot = (slotId: string) => {
    const loaded = loadFromSlot(slotId);
    if (!loaded) {
      pushToast('ไม่พบข้อมูลในช่องเซฟนี้', 'bad');
      return;
    }
    setGameState({
      ...loaded,
      unlockedAchievements: mergeAchievements(loaded.unlockedAchievements),
      settings,
    });
    setOutcomePopup(null);
    setScreen('game');
    setDrawerOpen(false);
    pushToast(`โหลดชะตาของ「${loaded.character.fullName}」แล้ว`, 'gold');
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSlot(slotId);
    setSaveSlots(listSaveSlots());
    pushToast('ลบข้อมูลช่องเซฟแล้ว', 'neutral');
  };

  const handleExportJson = () => {
    if (!gameState) return;
    const json = exportSaveJson(gameState);
    triggerJsonDownload(`tianming-${gameState.familyName}-gen${gameState.generation}.json`, json);
    pushToast('ส่งออกไฟล์บันทึก JSON แล้ว', 'good');
  };

  const handleImportJson = (jsonText: string) => {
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

  const activeMood = gameState?.dynasty.mood ?? 'prosperous';
  const activeSeason = gameState?.dynasty.season ?? 'spring';
  const showYearlyModal = Boolean(
    screen === 'game' &&
      yearlyPromptPending &&
      gameState?.phase === 'playing' &&
      !drawerOpen &&
      !outcomePopup &&
      !devPanelOpen &&
      !gameState.activeEvent &&
      !gameState.activeMinigame,
  );
  const modalOpen = Boolean(
    drawerOpen ||
      showYearlyModal ||
      outcomePopup ||
      birthModalOpen ||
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
          onNewLife={() => setScreen('create')}
          onQuickStart={handleQuickStart}
          onOpenLoadSlots={() => handleOpenDrawer('slots')}
          onOpenAncestors={() => handleOpenDrawer('ancestors')}
          onOpenAchievements={() => handleOpenDrawer('achievements')}
          onInstallApp={handleInstallApp}
          canInstallApp={Boolean(deferredInstallPrompt)}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {screen === 'create' && (
        <CreateScreen
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onBack={() => setScreen('title')}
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

      {/* Death Summary & Heir Continuation */}
      {screen === 'game' && gameState?.phase === 'death' && gameState.deathSummary && (
        <DeathSummaryModal
          state={gameState}
          record={gameState.deathSummary}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onSelectHeir={handleSelectHeir}
          onStartNewLife={() => setScreen('create')}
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
          onReroll={handleQuickStart}
          onStartLife={() => {
            setBirthModalOpen(false);
            playSound('brush');
          }}
        />
      )}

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
        onLoadSlot={handleLoadSlot}
        onDeleteSlot={handleDeleteSlot}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onToggleTheme={handleToggleTheme}
        onToggleSound={handleToggleSound}
        onToggleReducedMotion={handleToggleReducedMotion}
        devMode={devMode}
        onToggleDevMode={handleToggleDevMode}
        onOpenDevPanel={() => setDevPanelOpen(true)}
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
      />

      {/* Dev Mode Floating Button & Modal */}
      {screen === 'game' && gameState && devMode && !devPanelOpen && (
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
      {screen === 'game' && gameState && devMode && (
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

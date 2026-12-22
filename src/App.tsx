import React, { useCallback, useEffect, useState } from 'react';
import { AmbientParticles, SealBadge } from './components/common';
import { TitleScreen } from './components/screens/TitleScreen';
import { CreateScreen, type CreateCharacterPayload } from './components/screens/CreateScreen';
import { GameShell } from './components/screens/GameShell';
import { EventModal } from './components/modals/EventModal';
import { YearlyActionModal } from './components/modals/YearlyActionModal';
import { MinigameModal } from './components/modals/MinigameModal';
import { DeathSummaryModal } from './components/modals/DeathSummaryModal';
import { DrawerMenu, type DrawerSection } from './components/modals/DrawerMenu';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from './data';
import { ALL_EVENTS } from './data/events';
import {
  advanceYear,
  applyEventChoice,
  continueAsHeir,
  createNewGame,
  dismissAchievementToasts,
  finishDiceMinigame,
  finishDuelMinigame,
  finishExamMinigame,
  finishHaggleMinigame,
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

  const pushToast = useCallback(
    (text: string, tone: ToastItem['tone'] = 'neutral') => {
      if (!text) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  // Sync theme, reducedMotion, audio, and ambient music settings to DOM & Web Audio
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
    setAudioEnabled(settings.soundEnabled);
    setMusicEnabled(settings.musicEnabled !== false);
    saveSettings(settings);
  }, [settings]);

  // Unlock ambient music on first user gesture (browser autoplay policy)
  useEffect(() => {
    const unlock = () => {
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
      setYearlyPromptPending(true);
      setScreen('game');
      pushToast(`ถือกำเนิดในนาม「${fresh.character.fullName}」`, 'gold');
    },
    [ancestors, commitState, pushToast, settings, unlockedAchievements],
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
    setYearlyPromptPending(true);
    setScreen('game');
    pushToast(`ฟ้าลิขิตให้ถือกำเนิดในนาม「${fresh.character.fullName}」`, 'gold');
  }, [ancestors, commitState, pushToast, settings, unlockedAchievements]);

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
    setScreen('game');
    playSound('gong');
  }, [settings]);

  const handleAdvanceYear = useCallback(() => {
    if (!gameState || gameState.phase !== 'playing') return;
    playSound('guzheng');
    const next = advanceYear(gameState, { eventPool: ALL_EVENTS });
    commitState(next);
    if (next.phase === 'death') {
      setYearlyPromptPending(false);
      playSound('seal');
    } else {
      setYearlyPromptPending(true);
    }
  }, [commitState, gameState]);

  const handleUndoYear = useCallback(() => {
    if (!gameState || !gameState.undoSnapshot) return;
    playSound('undo');
    const restored = undoLastYear(gameState);
    commitState(restored);
    setYearlyPromptPending(false);
    pushToast('ย้อนชะตากลับไปต้นปีก่อนหน้าแล้ว', 'gold');
  }, [commitState, gameState, pushToast]);

  const handleAction = useCallback(
    (result: ActionResult) => {
      if (result.ok) {
        playSound(result.tone === 'bad' || result.tone === 'danger' ? 'alert' : 'brush');
        commitState(result.state);
      } else {
        playSound('alert');
      }
      if (result.message) {
        pushToast(result.message, result.tone ?? (result.ok ? 'good' : 'bad'));
      }
    },
    [commitState, pushToast],
  );

  const handleEventChoice = useCallback(
    (choiceId: string) => {
      if (!gameState || !gameState.activeEvent) return;
      const { state: next, resultText, tone } = applyEventChoice(gameState, choiceId);
      playSound(tone === 'danger' ? 'seal' : tone === 'bad' ? 'alert' : 'brush');
      commitState(next);
      if (resultText) pushToast(resultText, tone);
    },
    [commitState, gameState, pushToast],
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
      } else {
        res = finishHaggleMinigame(gameState, finalSession);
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
      setYearlyPromptPending(true);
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
      !gameState.activeEvent &&
      !gameState.activeMinigame,
  );
  const modalOpen = Boolean(
    drawerOpen ||
      showYearlyModal ||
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
          onUndoYear={handleUndoYear}
          onAction={handleAction}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleReducedMotion={handleToggleReducedMotion}
          onOpenDrawer={handleOpenDrawer}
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
      {screen === 'game' && gameState?.phase === 'minigame' && gameState.activeMinigame && (
        <MinigameModal
          session={gameState.activeMinigame}
          gameState={gameState}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onUpdateSession={handleUpdateMinigame}
          onCompleteSession={handleCompleteMinigame}
        />
      )}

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
        onUpdateAppearance={gameState ? handleUpdateAppearance : undefined}
        onReturnToTitle={
          screen === 'game'
            ? () => {
                setDrawerOpen(false);
                setScreen('title');
              }
            : undefined
        }
      />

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
                  text="印"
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

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Beat0TitleCard, Beat1IntroCutscene, Beat8EndingOverlay } from './components/CutsceneOverlay';
import { GameHUD } from './components/GameHUD';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { BhookGameEngine } from './game/engine';
import { BEAT_TITLES } from './game/levelData';
import {
  loadAudioSettings,
  loadProgress,
  loadTuning,
  saveAudioSettings,
  saveProgress,
  saveTuning,
} from './game/tuning';
import {
  AudioSettings,
  CheckpointBeat,
  EndingType,
  HudSnapshot,
  MissionProgressSave,
  MissionTuning,
  PlayBeat,
  ScreenMode,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  beat: 2,
  beatTitle: BEAT_TITLES[2],
  hearts: 3,
  maxHearts: 3,
  nazar: 20,
  showNazar: false,
  grubGap: 110,
  showProgress: false,
  progressFraction: 0,
  isHidden: false,
  inCrowd: false,
  onRoof: false,
  grubWatching: false,
  showGrubEye: true,
  puzzleTimeLeft: null,
  puzzleRopePulled: false,
  hintText: null,
  interactPrompt: null,
  showAttackButton: false,
  arenaEnemiesLeft: 0,
  arenaTotalEnemies: 0,
  speech: null,
  hasRotis: false,
  peakNazar: 0,
  heartsLost: 0,
  checkpointBeat: 2,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BhookGameEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [screen, setScreen] = useState<ScreenMode>('title');
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [audio, setAudio] = useState<AudioSettings>(() => loadAudioSettings());
  const [tuning, setTuning] = useState<MissionTuning>(() => loadTuning());
  const [progress, setProgress] = useState<MissionProgressSave>(() => loadProgress());
  const [checkpointBeat, setCheckpointBeat] = useState<CheckpointBeat>(2);
  const [endingState, setEndingState] = useState<{
    type: EndingType;
    stats: { heartsLost: number; peakNazar: number; finalNazar: number };
  } | null>(null);

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // Apply saved audio settings to sound engine
  useEffect(() => {
    soundEngine.setSettings(audio);
    saveAudioSettings(audio);
  }, [audio]);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new BhookGameEngine(mount, loadTuning(), {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onCheckpointReached: (beat) => {
        setCheckpointBeat(beat);
        setProgress((prev) => {
          const next = {
            ...prev,
            unlockedBeat: Math.max(prev.unlockedBeat, beat) as CheckpointBeat,
          };
          saveProgress(next);
          return next;
        });
      },
      onEndingTriggered: (ending, stats) => {
        setEndingState({ type: ending, stats });
        setScreen('beat8_ending');
        if (ending === 'happy') {
          const stars = 1 + (stats.heartsLost === 0 ? 1 : 0) + (stats.peakNazar <= 50 ? 1 : 0);
          setProgress((prev) => {
            const next: MissionProgressSave = {
              bestStars: Math.max(prev.bestStars, stars),
              completedOnce: true,
              unlockedBeat: 7,
            };
            saveProgress(next);
            return next;
          });
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard bindings & window blur safety
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();
      if (e.code === 'Escape') {
        if (screenRef.current === 'playing') {
          e.preventDefault();
          setPaused((prev) => {
            const next = !prev;
            engineRef.current?.setPaused(next);
            return next;
          });
        } else if (screenRef.current === 'title' && pausedRef.current) {
          setPaused(false);
        }
        return;
      }

      if (screenRef.current !== 'playing' || pausedRef.current) return;
      const eng = engineRef.current;
      if (!eng) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') eng.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') eng.input.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        eng.input.up = true;
        if (!e.repeat) eng.triggerJump();
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) eng.triggerJump();
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ShiftLeft') {
        eng.input.down = true;
        if (!e.repeat) eng.triggerSlideOrDodge();
      }
      if (e.code === 'KeyJ' || e.code === 'KeyF') {
        if (!e.repeat) eng.triggerAttack();
      }
      if (e.code === 'KeyE') {
        eng.input.interact = true;
        if (!e.repeat) eng.triggerInteract();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') eng.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') eng.input.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') eng.input.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ShiftLeft') eng.input.down = false;
      if (e.code === 'KeyE') eng.input.interact = false;
    };

    const onBlur = () => {
      engineRef.current?.clearInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Swipe gestures on playfield
  const handleTouchStart = (e: React.TouchEvent) => {
    if (screen !== 'playing' || paused) return;
    soundEngine.unlock();
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || screen !== 'playing' || paused) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) engineRef.current?.triggerJump();
      else engineRef.current?.triggerSlideOrDodge();
    }
  };

  const handleStartFromTitle = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSfx('sfx_ui_click');
    setPaused(false);
    setEndingState(null);
    setScreen('beat0_card');
  }, []);

  const handleBeat0Done = useCallback(() => {
    setScreen('beat1_intro');
  }, []);

  const handleBeat1Done = useCallback(() => {
    setScreen('playing');
    setPaused(false);
    engineRef.current?.startNewMission();
  }, []);

  const handleUpdateTuning = useCallback((next: MissionTuning) => {
    setTuning(next);
    saveTuning(next);
    engineRef.current?.setTuning(next);
  }, []);

  const handleResume = useCallback(() => {
    soundEngine.playSfx('sfx_ui_click');
    setPaused(false);
    if (screen === 'playing') {
      engineRef.current?.setPaused(false);
    }
  }, [screen]);

  const handleRestartCheckpoint = useCallback((beat?: CheckpointBeat) => {
    soundEngine.unlock();
    soundEngine.playSfx('sfx_ui_click');
    setPaused(false);
    setEndingState(null);
    setScreen('playing');
    engineRef.current?.restartFromCheckpoint(beat);
  }, []);

  const handleJumpToBeat = useCallback((beat: PlayBeat) => {
    soundEngine.unlock();
    soundEngine.playSfx('sfx_ui_click');
    setPaused(false);
    setEndingState(null);
    setScreen('playing');
    engineRef.current?.restartFromCheckpoint(beat);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    soundEngine.playSfx('sfx_ui_click');
    soundEngine.setMusic('none');
    soundEngine.setAmbience('none');
    setPaused(false);
    setEndingState(null);
    setScreen('title');
    engineRef.current?.enterShowcaseMode();
  }, []);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#120d0a]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Isolated WebGL canvas container — never re-mounted by React HUD updates */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleOverlay
          progress={progress}
          onStart={handleStartFromTitle}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playSfx('sfx_ui_click');
            setPaused(true);
          }}
        />
      )}

      {/* Beat 0: Title Card */}
      {screen === 'beat0_card' && <Beat0TitleCard onDone={handleBeat0Done} />}

      {/* Beat 1: Hungry Night Cutscene */}
      {screen === 'beat1_intro' && <Beat1IntroCutscene onFinish={handleBeat1Done} />}

      {/* Beats 2–7: Active Gameplay HUD */}
      {screen === 'playing' && (
        <GameHUD
          hud={hud}
          muted={audio.muted}
          onToggleMute={() => {
            soundEngine.unlock();
            setAudio((prev) => ({ ...prev, muted: !prev.muted }));
          }}
          onPause={() => {
            soundEngine.playSfx('sfx_ui_click');
            setPaused(true);
            engineRef.current?.setPaused(true);
          }}
          onTriggerJump={() => {
            soundEngine.unlock();
            engineRef.current?.triggerJump();
          }}
          onTriggerSlide={() => {
            soundEngine.unlock();
            engineRef.current?.triggerSlideOrDodge();
          }}
          onTriggerAttack={() => {
            soundEngine.unlock();
            engineRef.current?.triggerAttack();
          }}
          onTriggerInteract={() => {
            soundEngine.unlock();
            engineRef.current?.triggerInteract();
          }}
          onHoldInteract={(down) => {
            if (engineRef.current) engineRef.current.input.interact = down;
          }}
          onHoldMove={(dir, down) => {
            if (!engineRef.current) return;
            if (dir === 'left') engineRef.current.input.left = down;
            else engineRef.current.input.right = down;
          }}
        />
      )}

      {/* Beat 8: Ending Cutscene + Stars */}
      {screen === 'beat8_ending' && endingState && (
        <Beat8EndingOverlay
          ending={endingState.type}
          stats={endingState.stats}
          checkpointBeat={checkpointBeat}
          onRetryCheckpoint={handleRestartCheckpoint}
          onPlayAgain={handleStartFromTitle}
          onTitle={handleReturnToTitle}
        />
      )}

      {/* Pause & Settings Modal (reachable from gameplay and Title Screen) */}
      {paused && (screen === 'playing' || screen === 'title') && (
        <PauseSettingsModal
          fromTitle={screen === 'title'}
          checkpointBeat={checkpointBeat}
          audio={audio}
          tuning={tuning}
          onUpdateAudio={setAudio}
          onUpdateTuning={handleUpdateTuning}
          onResume={handleResume}
          onRestartCheckpoint={handleRestartCheckpoint}
          onJumpToBeat={handleJumpToBeat}
          onReturnToTitle={handleReturnToTitle}
        />
      )}
    </div>
  );
}

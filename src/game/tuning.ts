import { AudioSettings, MissionProgressSave, MissionTuning } from './types';

export const DEFAULT_TUNING: MissionTuning = {
  groundSpeed: 5.4,
  roofSpeed: 7.4,
  crowdSpeed: 4.2,
  walkSpeed: 3.1,
  jumpVelocity: 11.4,
  gravity: 34.0,
  slideDuration: 0.62,
  nazarGroundRate: 0.07,
  nazarRoofRate: 0.22,
  nazarCrowdRate: -0.55,
  nazarStealthStart: 20,
  nazarSpottedStart: 60,
  maxHearts: 3,
  grubGapStart: 110,
  grubGapHitPenalty: 28,
  grubGapArenaBonus: 20,
  grubGapRopeBonus: 25,
  puzzleTimerSeconds: 40,
  enemyWindupSeconds: 0.6,
  hitStopSeconds: 0.05,
};

const TUNING_KEY = 'ashpur_m1_tuning_v1';
const AUDIO_KEY = 'ashpur_m1_audio_v1';
const PROGRESS_KEY = 'ashpur_m1_progress_v1';

export function loadTuning(): MissionTuning {
  try {
    const raw = localStorage.getItem(TUNING_KEY);
    if (!raw) return { ...DEFAULT_TUNING };
    const parsed = JSON.parse(raw) as Partial<MissionTuning>;
    return { ...DEFAULT_TUNING, ...parsed };
  } catch {
    return { ...DEFAULT_TUNING };
  }
}

export function saveTuning(tuning: MissionTuning): void {
  try {
    localStorage.setItem(TUNING_KEY, JSON.stringify(tuning));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return { musicVolume: 0.65, sfxVolume: 0.8, muted: false };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : 0.65,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.8,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { musicVolume: 0.65, sfxVolume: 0.8, muted: false };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadProgress(): MissionProgressSave {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { bestStars: 0, completedOnce: false, unlockedBeat: 2 };
    const parsed = JSON.parse(raw) as Partial<MissionProgressSave>;
    return {
      bestStars: typeof parsed.bestStars === 'number' ? parsed.bestStars : 0,
      completedOnce: Boolean(parsed.completedOnce),
      unlockedBeat: (parsed.unlockedBeat as MissionProgressSave['unlockedBeat']) || 2,
    };
  } catch {
    return { bestStars: 0, completedOnce: false, unlockedBeat: 2 };
  }
}

export function saveProgress(progress: MissionProgressSave): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore
  }
}

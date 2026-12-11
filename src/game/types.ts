export type ScreenMode =
  | 'title'
  | 'beat0_card'
  | 'beat1_intro'
  | 'playing'
  | 'beat8_ending';

export type PlayBeat = 2 | 3 | 4 | 5 | 6 | 7;
export type CheckpointBeat = 2 | 3 | 4 | 5 | 6 | 7;
export type EndingType = 'caught' | 'followed' | 'happy';

export type PortraitId =
  | 'kai_normal'
  | 'kai_sad'
  | 'kai_scared'
  | 'kai_angry'
  | 'kai_happy'
  | 'lia_sad'
  | 'lia_happy'
  | 'grub_angry'
  | 'grub_smug'
  | 'shopboy_smug';

export type ComicPanelId =
  | 'cs1_panel_01'
  | 'cs1_panel_02'
  | 'cs1_panel_03'
  | 'cs1_panel_04'
  | 'cs1_panel_05'
  | 'end_caught_01'
  | 'end_caught_02'
  | 'end_followed_01'
  | 'end_followed_02'
  | 'end_happy_01'
  | 'end_happy_02';

export interface CutsceneSlide {
  panel: ComicPanelId;
  speaker?: string;
  portrait?: PortraitId;
  line: string;
  sfx?: string;
  music?: 'sad_piano' | 'happy_end' | 'bazaar_amb' | 'none';
}

export type KaiAnimState =
  | 'idle'
  | 'walk'
  | 'sneak'
  | 'hide_crouch'
  | 'grab'
  | 'sprint'
  | 'look_back_run'
  | 'tired_run'
  | 'stumble'
  | 'hop_jump'
  | 'parkour_jump'
  | 'air_tuck'
  | 'fall'
  | 'land'
  | 'slide'
  | 'climb_ladder'
  | 'climb_up'
  | 'drop_down'
  | 'fight_idle'
  | 'push_1'
  | 'push_2'
  | 'kick'
  | 'dodge_roll'
  | 'hit'
  | 'knockdown'
  | 'push_crate'
  | 'pull_rope'
  | 'caught'
  | 'celebrate_small';

export type GrubAnimState =
  | 'idle_talk'
  | 'turn_look'
  | 'shout'
  | 'run'
  | 'grab'
  | 'tangled';

export type ShopBoyAnimState =
  | 'idle'
  | 'walk'
  | 'windup'
  | 'swing'
  | 'hit'
  | 'knockdown';

export interface MissionTuning {
  groundSpeed: number;
  roofSpeed: number;
  crowdSpeed: number;
  walkSpeed: number;
  jumpVelocity: number;
  gravity: number;
  slideDuration: number;
  nazarGroundRate: number;
  nazarRoofRate: number;
  nazarCrowdRate: number;
  nazarStealthStart: number;
  nazarSpottedStart: number;
  maxHearts: number;
  grubGapStart: number;
  grubGapHitPenalty: number;
  grubGapArenaBonus: number;
  grubGapRopeBonus: number;
  puzzleTimerSeconds: number;
  enemyWindupSeconds: number;
  hitStopSeconds: number;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface MissionProgressSave {
  bestStars: number;
  completedOnce: boolean;
  unlockedBeat: CheckpointBeat;
}

export interface SpeechBanner {
  speaker: string;
  portrait: PortraitId;
  text: string;
}

export interface HudSnapshot {
  beat: PlayBeat;
  beatTitle: string;
  hearts: number;
  maxHearts: number;
  nazar: number;
  showNazar: boolean;
  grubGap: number;
  showProgress: boolean;
  progressFraction: number;
  isHidden: boolean;
  inCrowd: boolean;
  onRoof: boolean;
  grubWatching: boolean;
  showGrubEye: boolean;
  puzzleTimeLeft: number | null;
  puzzleRopePulled: boolean;
  hintText: string | null;
  interactPrompt: { label: string; kind: 'bread' | 'crate' | 'rope' | 'ladder' } | null;
  showAttackButton: boolean;
  arenaEnemiesLeft: number;
  arenaTotalEnemies: number;
  speech: SpeechBanner | null;
  hasRotis: boolean;
  peakNazar: number;
  heartsLost: number;
  checkpointBeat: CheckpointBeat;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onEndingTriggered: (ending: EndingType, stats: { heartsLost: number; peakNazar: number; finalNazar: number }) => void;
  onCheckpointReached: (beat: CheckpointBeat) => void;
}

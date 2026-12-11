import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { BEAT_TITLES } from '../game/levelData';
import { DEFAULT_TUNING } from '../game/tuning';
import { AudioSettings, CheckpointBeat, MissionTuning, PlayBeat } from '../game/types';

interface PauseSettingsModalProps {
  fromTitle: boolean;
  checkpointBeat: CheckpointBeat;
  audio: AudioSettings;
  tuning: MissionTuning;
  onUpdateAudio: (next: AudioSettings) => void;
  onUpdateTuning: (next: MissionTuning) => void;
  onResume: () => void;
  onRestartCheckpoint: (beat?: CheckpointBeat) => void;
  onJumpToBeat: (beat: PlayBeat) => void;
  onReturnToTitle: () => void;
}

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  fromTitle,
  checkpointBeat,
  audio,
  tuning,
  onUpdateAudio,
  onUpdateTuning,
  onResume,
  onRestartCheckpoint,
  onJumpToBeat,
  onReturnToTitle,
}) => {
  const [tab, setTab] = useState<'audio' | 'beats' | 'tuning'>('audio');

  const tuningFields: { key: keyof MissionTuning; label: string; min: number; max: number; step: number }[] = [
    { key: 'groundSpeed', label: 'Ground Speed (u/s)', min: 3.5, max: 9.0, step: 0.2 },
    { key: 'roofSpeed', label: 'Roof Speed (u/s)', min: 5.0, max: 11.0, step: 0.2 },
    { key: 'crowdSpeed', label: 'Crowd Speed (u/s)', min: 2.5, max: 6.5, step: 0.2 },
    { key: 'nazarGroundRate', label: 'Nazar Ground (+/frame)', min: 0.01, max: 0.25, step: 0.01 },
    { key: 'nazarRoofRate', label: 'Nazar Roof (+/frame)', min: 0.05, max: 0.45, step: 0.01 },
    { key: 'nazarCrowdRate', label: 'Nazar Crowd (-/frame)', min: -1.0, max: -0.1, step: 0.05 },
    { key: 'puzzleTimerSeconds', label: 'Gate Puzzle Timer (s)', min: 20, max: 80, step: 5 },
    { key: 'enemyWindupSeconds', label: 'Shop Boy Windup (s)', min: 0.35, max: 1.0, step: 0.05 },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-[#0b0706]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#1b130f] border border-[#f5d5a8]/20 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f5d5a8]/12">
          <h2 className="font-display text-xl font-bold text-[#f7efe4]">
            {fromTitle ? 'Settings' : 'Paused'}
          </h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Close menu"
            className="w-8 h-8 rounded-lg bg-[#2a1f19] hover:bg-[#382921] flex items-center justify-center text-[#f5e7d2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1.5 px-6 pt-4">
          {(['audio', 'beats', 'tuning'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === t
                  ? 'bg-[#e89d33] text-[#1a110b]'
                  : 'bg-[#261c16] text-[#d9c5aa] hover:text-[#f7efe4]'
              }`}
            >
              {t === 'audio' ? 'Audio & Controls' : t === 'beats' ? 'Jump to Beat' : 'Mission Tuning'}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {tab === 'audio' && (
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-xs text-[#e6d4bc] mb-1.5">
                  <span>Music &amp; Ambience Volume</span>
                  <span className="font-mono-num">{Math.round(audio.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.musicVolume}
                  onChange={(e) => onUpdateAudio({ ...audio, musicVolume: Number(e.target.value) })}
                  className="w-full accent-[#e89d33]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#e6d4bc] mb-1.5">
                  <span>SFX Volume</span>
                  <span className="font-mono-num">{Math.round(audio.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.sfxVolume}
                  onChange={(e) => onUpdateAudio({ ...audio, sfxVolume: Number(e.target.value) })}
                  className="w-full accent-[#e89d33]"
                />
              </div>

              <label className="flex items-center justify-between text-sm text-[#f0dfc6] pt-1 cursor-pointer">
                <span>Mute all sound</span>
                <input
                  type="checkbox"
                  checked={audio.muted}
                  onChange={(e) => onUpdateAudio({ ...audio, muted: e.target.checked })}
                  className="w-4 h-4 accent-[#e89d33]"
                />
              </label>

              <div className="pt-3 border-t border-[#f5d5a8]/12 text-xs text-[#cbb89e]/85 space-y-1">
                <div>Move / Steer: A, D or Arrow Keys</div>
                <div>Jump / Climb Ladder: Space, W, ↑ or Swipe Up</div>
                <div>Slide / Crouch / Dodge Roll: S, ↓ or Swipe Down</div>
                <div>Attack Combo (Alley Fight): J or Attack Button</div>
                <div>Interact (Grab Bread / Push Crate / Pull Rope): E</div>
              </div>
            </div>
          )}

          {tab === 'beats' && (
            <div className="space-y-2">
              <p className="text-xs text-[#ccb89d]/80 mb-3">
                Jump directly into any gameplay beat of Mission 1 to test or replay.
              </p>
              {([2, 3, 4, 5, 6, 7] as PlayBeat[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onJumpToBeat(b)}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#261c16] hover:bg-[#33261e] border border-[#f5d5a8]/12 text-left text-sm text-[#f7efe4] transition-colors cursor-pointer"
                >
                  <span>
                    Beat {b}: {BEAT_TITLES[b]}
                  </span>
                  <span className="text-xs text-[#e8a43b]">Play</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'tuning' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[#ccb89d]/85">Live gameplay tuning values</span>
                <button
                  type="button"
                  onClick={() => onUpdateTuning({ ...DEFAULT_TUNING })}
                  className="inline-flex items-center gap-1 text-xs text-[#e8a43b] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
              </div>
              {tuningFields.map((field) => (
                <div key={field.key}>
                  <div className="flex justify-between text-xs text-[#e6d4bc] mb-1">
                    <span>{field.label}</span>
                    <span className="font-mono-num">{tuning[field.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={tuning[field.key]}
                    onChange={(e) =>
                      onUpdateTuning({ ...tuning, [field.key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#e89d33]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 border-t border-[#f5d5a8]/12 bg-[#140e0b]">
          {!fromTitle && (
            <>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="px-4 py-2 rounded-lg bg-[#261c16] hover:bg-[#33261e] text-xs font-medium text-[#f0dfc6] cursor-pointer"
              >
                Title Screen
              </button>
              <button
                type="button"
                onClick={() => onRestartCheckpoint(checkpointBeat)}
                className="px-4 py-2 rounded-lg bg-[#261c16] hover:bg-[#33261e] text-xs font-medium text-[#f0dfc6] cursor-pointer"
              >
                Restart Beat {checkpointBeat}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onResume}
            className="px-5 py-2 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-xs font-semibold text-[#1a110b] cursor-pointer"
          >
            {fromTitle ? 'Done' : 'Resume'}
          </button>
        </div>
      </div>
    </div>
  );
};

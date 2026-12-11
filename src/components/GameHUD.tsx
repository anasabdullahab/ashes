import React from 'react';
import { Eye, EyeOff, Heart, Home, Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { CharacterPortrait } from './ComicArt';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onTriggerJump: () => void;
  onTriggerSlide: () => void;
  onTriggerAttack: () => void;
  onTriggerInteract: () => void;
  onHoldInteract: (down: boolean) => void;
  onHoldMove: (dir: 'left' | 'right', down: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onTriggerJump,
  onTriggerSlide,
  onTriggerAttack,
  onTriggerInteract,
  onHoldInteract,
  onHoldMove,
}) => {
  const nazarHigh = hud.nazar >= 50;
  const freeWalkBeat = hud.beat === 2 || hud.beat === 4 || hud.beat === 6;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Hearts + Nazar Meter (or Grub Eye in Beat 2) */}
        <div className="flex flex-col gap-2 bg-[#16100d]/85 border border-[#f5d5a8]/15 rounded-xl px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            {/* Hearts */}
            <div className="flex items-center gap-1" aria-label={`Hearts ${hud.hearts} of ${hud.maxHearts}`}>
              {Array.from({ length: hud.maxHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < hud.hearts
                      ? 'text-[#e05243] fill-[#e05243]'
                      : 'text-[#f5e7d2]/20'
                  }`}
                />
              ))}
            </div>

            <span className="text-[#f5d5a8]/25">·</span>

            <span className="text-xs font-medium text-[#f2dfc5] whitespace-nowrap">
              {hud.beatTitle}
            </span>
          </div>

          {hud.showGrubEye && (
            <div className="flex items-center gap-2 text-xs">
              {hud.grubWatching ? (
                <>
                  <Eye className="w-4 h-4 text-[#eb5e49]" />
                  <span className="font-semibold text-[#f58a76]">Grub Watching</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-[#8ec98e]" />
                  <span className="text-[#b5dfb5]">Looking Away</span>
                </>
              )}
              {hud.isHidden && (
                <>
                  <span className="text-[#f5d5a8]/25">·</span>
                  <span className="text-[#f0c065] font-medium">Hidden</span>
                </>
              )}
            </div>
          )}

          {hud.showNazar && (
            <div className="flex items-center gap-2.5">
              <Eye className={`w-4 h-4 shrink-0 ${nazarHigh ? 'text-[#eb5e49]' : 'text-[#e8a43b]'}`} />
              <div className="relative w-32 h-2.5 rounded-full bg-[#2e231d] overflow-hidden">
                {/* 50% safe threshold tick */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#f7efe4]/45 z-10" />
                <div
                  className={`h-full transition-transform duration-100 origin-left ${
                    nazarHigh ? 'bg-[#de5243]' : 'bg-[#e8a43b]'
                  }`}
                  style={{ transform: `scaleX(${Math.max(0.02, hud.nazar / 100)})` }}
                />
              </div>
              <span
                className={`font-mono-num text-xs font-semibold w-7 text-right ${
                  nazarHigh ? 'text-[#f58a76]' : 'text-[#f5dfc0]'
                }`}
              >
                {hud.nazar}
              </span>
              {hud.inCrowd && <span className="text-[11px] text-[#98d498]">Crowd</span>}
              {hud.onRoof && <span className="text-[11px] text-[#f0be67]">Roof</span>}
            </div>
          )}
        </div>

        {/* Top-Center: Progress & Grub Gap / Puzzle Timer / Fight Counter */}
        <div className="hidden sm:flex flex-col items-center">
          {hud.showProgress && (
            <div className="bg-[#16100d]/85 border border-[#f5d5a8]/15 rounded-xl px-4 py-2 min-w-[240px]">
              <div className="flex items-center justify-between text-[11px] text-[#e6d4bc]/80 mb-1.5">
                <span className="font-mono-num">Grub Gap {hud.grubGap}m</span>
                <span className="inline-flex items-center gap-1">
                  <Home className="w-3.5 h-3.5 text-[#f0b64d]" />
                  <span>{hud.beat === 7 ? 'Home' : 'Next'}</span>
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-[#2e231d] overflow-hidden">
                <div
                  className="h-full bg-[#e8a43b] origin-left"
                  style={{ transform: `scaleX(${Math.max(0.03, hud.progressFraction)})` }}
                />
              </div>
            </div>
          )}

          {hud.puzzleTimeLeft !== null && (
            <div className="bg-[#16100d]/85 border border-[#f5d5a8]/20 rounded-xl px-5 py-2 text-center">
              <div className="text-[11px] text-[#e6d4bc]/80">
                Locked Gate · Escape before Grub arrives
              </div>
              <div
                className={`font-mono-num text-xl font-bold mt-0.5 ${
                  hud.puzzleTimeLeft <= 10 ? 'text-[#eb5e49]' : 'text-[#f0b64d]'
                }`}
              >
                {hud.puzzleTimeLeft}s
              </div>
            </div>
          )}

          {hud.beat === 4 && (
            <div className="bg-[#16100d]/85 border border-[#f5d5a8]/20 rounded-xl px-5 py-2 text-center">
              <div className="text-[11px] text-[#e6d4bc]/80">Blocked Alley</div>
              <div className="font-mono-num text-sm font-semibold text-[#f7efe4] mt-0.5">
                Shop Boys Remaining: {hud.arenaEnemiesLeft} / {hud.arenaTotalEnemies}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Mute & Pause buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/18 flex items-center justify-center text-[#f5e7d2] hover:bg-[#2a1f19] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#eb6e52]" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="w-10 h-10 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/18 flex items-center justify-center text-[#f5e7d2] hover:bg-[#2a1f19] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Area: Speech Banner + Contextual Prompt + Touch Controls */}
      <div className="flex flex-col items-center gap-2.5">
        {hud.speech && (
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#16100d]/92 border border-[#e8a43b]/40 max-w-md shadow-xl">
            <CharacterPortrait id={hud.speech.portrait} className="w-12 h-12" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#e8a43b]">{hud.speech.speaker}</div>
              <div className="text-sm text-[#f7efe4] font-medium">{hud.speech.text}</div>
            </div>
          </div>
        )}

        {/* Interactive action buttons (touch + mouse friendly) */}
        <div className="w-full flex items-end justify-between gap-3">
          {/* Left-side touch move buttons for free-walk beats */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {freeWalkBeat && (
              <>
                <button
                  type="button"
                  onPointerDown={() => onHoldMove('left', true)}
                  onPointerUp={() => onHoldMove('left', false)}
                  onPointerLeave={() => onHoldMove('left', false)}
                  className="w-12 h-11 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/20 text-sm font-semibold text-[#f5e7d2] active:bg-[#e89d33] active:text-[#16100d] cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  onPointerDown={() => onHoldMove('right', true)}
                  onPointerUp={() => onHoldMove('right', false)}
                  onPointerLeave={() => onHoldMove('right', false)}
                  className="w-12 h-11 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/20 text-sm font-semibold text-[#f5e7d2] active:bg-[#e89d33] active:text-[#16100d] cursor-pointer"
                >
                  →
                </button>
              </>
            )}
          </div>

          {/* Center single-line hint & prompt */}
          <div className="flex flex-col items-center gap-1.5">
            {hud.interactPrompt && (
              <button
                type="button"
                onClick={hud.interactPrompt.kind === 'ladder' ? onTriggerJump : onTriggerInteract}
                onPointerDown={() => {
                  if (hud.interactPrompt?.kind === 'crate') onHoldInteract(true);
                }}
                onPointerUp={() => {
                  if (hud.interactPrompt?.kind === 'crate') onHoldInteract(false);
                }}
                onPointerLeave={() => {
                  if (hud.interactPrompt?.kind === 'crate') onHoldInteract(false);
                }}
                className="pointer-events-auto px-4 py-2 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-[#1a110b] text-xs font-semibold shadow-lg whitespace-nowrap cursor-pointer"
              >
                {hud.interactPrompt.label}
              </button>
            )}
            {hud.hintText && (
              <div className="px-3.5 py-1.5 rounded-lg bg-[#16100d]/82 border border-[#f5d5a8]/12 text-xs text-[#f0dfc6] text-center max-w-xl">
                {hud.hintText}
              </div>
            )}
          </div>

          {/* Right-side action buttons: Attack (Beat 4 only!) + Jump / Slide */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {hud.showAttackButton && (
              <button
                type="button"
                onClick={onTriggerAttack}
                className="px-4 h-11 rounded-lg bg-[#d94d38] hover:bg-[#e85e49] text-white text-xs font-semibold whitespace-nowrap shadow-lg cursor-pointer"
              >
                Attack (J)
              </button>
            )}
            {(hud.beat === 3 || hud.beat === 4 || hud.beat === 5 || hud.beat === 7) && (
              <button
                type="button"
                onClick={onTriggerSlide}
                className="px-3.5 h-11 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/20 text-xs font-medium text-[#f5e7d2] active:bg-[#e89d33] active:text-[#16100d] whitespace-nowrap cursor-pointer"
              >
                {hud.beat === 4 ? 'Dodge' : 'Slide'}
              </button>
            )}
            {(hud.beat === 3 || hud.beat === 5 || hud.beat === 6 || hud.beat === 7) && (
              <button
                type="button"
                onClick={onTriggerJump}
                className="px-3.5 h-11 rounded-lg bg-[#16100d]/85 border border-[#f5d5a8]/20 text-xs font-medium text-[#f5e7d2] active:bg-[#e89d33] active:text-[#16100d] whitespace-nowrap cursor-pointer"
              >
                Jump
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

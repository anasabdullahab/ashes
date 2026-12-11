import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { ENDING_CUTSCENES, INTRO_CUTSCENE } from '../game/levelData';
import { soundEngine } from '../game/audio';
import { CheckpointBeat, CutsceneSlide, EndingType } from '../game/types';
import { CharacterPortrait, ComicPanelArt } from './ComicArt';

interface Beat0TitleCardProps {
  onDone: () => void;
}

export const Beat0TitleCard: React.FC<Beat0TitleCardProps> = ({ onDone }) => {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    soundEngine.setMusic('none');
    soundEngine.setAmbience('wind_night');

    const t1 = window.setTimeout(() => setPhase(1), 650);
    const t2 = window.setTimeout(() => setPhase(2), 2000);
    const t3 = window.setTimeout(() => onDone(), 5000);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onDone();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      className="fixed inset-0 z-30 bg-[#0b0807] flex flex-col items-center justify-center p-8 cursor-pointer"
    >
      <p
        className={`text-sm tracking-[0.28em] text-[#d9b88c] uppercase transition-opacity duration-700 ${
          phase >= 1 ? 'opacity-90' : 'opacity-0'
        }`}
      >
        Chapter 1: Ashpur
      </p>
      <h1
        className={`font-display text-5xl md:text-6xl font-bold text-[#f7ebd9] mt-3 transition-opacity duration-700 ${
          phase >= 2 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        Mission 1: Bhook
      </h1>
      <p className="fixed bottom-8 text-xs text-[#cbb89e]/60">Tap or press Enter to continue</p>
    </div>
  );
};

interface ComicCutsceneProps {
  slides: CutsceneSlide[];
  onFinish: () => void;
  showSkip?: boolean;
}

const ComicCutscenePlayer: React.FC<ComicCutsceneProps> = ({
  slides,
  onFinish,
  showSkip = true,
}) => {
  const [index, setIndex] = useState(0);
  const current = slides[index];

  useEffect(() => {
    if (!current) return;
    if (current.music === 'sad_piano') {
      soundEngine.setMusic('sad_piano');
      soundEngine.setAmbience('wind_night');
    } else if (current.music === 'happy_end') {
      soundEngine.setMusic('happy_end');
      soundEngine.setAmbience('bazaar_day');
    } else if (current.music === 'bazaar_amb') {
      soundEngine.setMusic('none');
      soundEngine.setAmbience('bazaar_day');
    }
    if (current.sfx) {
      soundEngine.playSfx(current.sfx);
    }
  }, [index, current]);

  const advance = () => {
    soundEngine.playSfx('sfx_ui_next_line');
    if (index + 1 < slides.length) {
      setIndex((i) => i + 1);
    } else {
      onFinish();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) return null;

  return (
    <div
      onClick={advance}
      className="fixed inset-0 z-30 bg-[#0d0908] flex flex-col justify-between overflow-hidden cursor-pointer"
    >
      {/* Full-bleed illustrated comic panel */}
      <div className="absolute inset-0 overflow-hidden" key={current.panel}>
        <ComicPanelArt panel={current.panel} />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(12, 8, 6, 0.94) 0%, rgba(12, 8, 6, 0.35) 38%, rgba(12, 8, 6, 0.15) 100%)',
          }}
        />
      </div>

      {/* Top row: panel indicator & Skip button */}
      <div className="relative z-10 flex items-center justify-between p-6">
        <div className="text-xs font-mono-num text-[#e6d5be]/75">
          {index + 1} / {slides.length}
        </div>
        {showSkip && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playSfx('sfx_ui_click');
              onFinish();
            }}
            className="px-4 py-2 rounded-lg bg-[#1a130f]/90 border border-[#f5d5a8]/20 text-xs font-medium text-[#f5e7d2] hover:bg-[#2a1f18] transition-colors cursor-pointer"
          >
            Skip
          </button>
        )}
      </div>

      {/* Bottom Dialogue Box + Portrait */}
      <div className="relative z-10 w-full max-w-3xl mx-auto px-5 pb-7">
        <div className="flex items-center gap-4 p-5 rounded-xl bg-[#16100d]/95 border border-[#f5d5a8]/22 shadow-2xl">
          {current.portrait && <CharacterPortrait id={current.portrait} className="w-20 h-20" />}
          <div className="flex-1 min-w-0">
            {current.speaker && (
              <div className="text-xs font-semibold tracking-wider text-[#e8a43b] mb-1">
                {current.speaker}
              </div>
            )}
            <p className="text-base md:text-lg text-[#f7efe4] leading-relaxed">{current.line}</p>
            <div className="mt-2.5 text-xs text-[#ccb79d]/65">
              Tap or press Enter for next
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Beat1IntroCutscene: React.FC<{ onFinish: () => void }> = ({ onFinish }) => (
  <ComicCutscenePlayer slides={INTRO_CUTSCENE} onFinish={onFinish} showSkip />
);

interface Beat8EndingOverlayProps {
  ending: EndingType;
  stats: { heartsLost: number; peakNazar: number; finalNazar: number };
  checkpointBeat: CheckpointBeat;
  onRetryCheckpoint: (beat: CheckpointBeat) => void;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const Beat8EndingOverlay: React.FC<Beat8EndingOverlayProps> = ({
  ending,
  stats,
  checkpointBeat,
  onRetryCheckpoint,
  onPlayAgain,
  onTitle,
}) => {
  const [slidesDone, setSlidesDone] = useState(false);
  const spec = ENDING_CUTSCENES[ending];

  const stars =
    ending === 'happy'
      ? 1 + (stats.heartsLost === 0 ? 1 : 0) + (stats.peakNazar <= 50 ? 1 : 0)
      : 0;

  useEffect(() => {
    if (slidesDone && ending === 'happy') {
      soundEngine.playSfx('sfx_star');
    }
  }, [slidesDone, ending]);

  if (!slidesDone) {
    return (
      <ComicCutscenePlayer
        slides={spec.slides}
        onFinish={() => setSlidesDone(true)}
        showSkip
      />
    );
  }

  return (
    <div className="fixed inset-0 z-30 bg-[#120c09]/95 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-[#1c1410] border border-[#f5d5a8]/20 p-7 text-center shadow-2xl">
        <p className="text-xs tracking-widest text-[#e8a43b] uppercase mb-2">
          {ending === 'happy' ? 'Mission 1 Complete' : 'Ending Reached'}
        </p>
        <h2 className="font-display text-4xl font-bold text-[#f7efe4]">{spec.title}</h2>
        <p className="text-sm text-[#d9c5aa] mt-1.5">{spec.subtitle}</p>

        {ending === 'happy' ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-center gap-3">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 ${
                    n <= stars
                      ? 'text-[#f0b64d] fill-[#f0b64d]'
                      : 'text-[#f2dec0]/20'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 text-xs text-[#e6d4bc]/85 border-t border-[#f5d5a8]/12">
              <div className="py-2">
                <div className="font-semibold text-[#f7efe4]">Mission Cleared</div>
                <div className="text-[#8fc48f] mt-0.5">Earned</div>
              </div>
              <div className="py-2">
                <div className="font-semibold text-[#f7efe4]">No Heart Lost</div>
                <div className={`mt-0.5 ${stats.heartsLost === 0 ? 'text-[#8fc48f]' : 'text-[#c9a882]/60'}`}>
                  {stats.heartsLost === 0 ? 'Earned' : `${stats.heartsLost} lost`}
                </div>
              </div>
              <div className="py-2">
                <div className="font-semibold text-[#f7efe4]">Nazar &le; 50 Peak</div>
                <div className={`mt-0.5 font-mono-num ${stats.peakNazar <= 50 ? 'text-[#8fc48f]' : 'text-[#c9a882]/60'}`}>
                  Peak {stats.peakNazar}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 p-4 rounded-xl bg-[#140e0b] border border-[#f5d5a8]/12 text-sm text-[#e0ccb2]">
            {ending === 'followed' ? (
              <>
                Final Nazar was <span className="font-mono-num font-semibold text-[#eb6e52]">{stats.finalNazar}</span>.
                Duck into the tea stall crowd in Home Lane to drop Nazar below 50 before reaching your door.
              </>
            ) : (
              <>
                Grub caught up to Kai in the bazaar. Restart from your last checkpoint and keep moving.
              </>
            )}
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {ending === 'caught' && (
            <button
              type="button"
              onClick={() => onRetryCheckpoint(checkpointBeat)}
              className="px-6 py-3 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-[#1a110b] font-semibold text-sm transition-colors cursor-pointer"
            >
              Retry Checkpoint (Beat {checkpointBeat})
            </button>
          )}
          {ending === 'followed' && (
            <button
              type="button"
              onClick={() => onRetryCheckpoint(7)}
              className="px-6 py-3 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-[#1a110b] font-semibold text-sm transition-colors cursor-pointer"
            >
              Retry Home Lane (Beat 7)
            </button>
          )}
          {ending === 'happy' && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-6 py-3 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-[#1a110b] font-semibold text-sm transition-colors cursor-pointer"
            >
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="px-5 py-3 rounded-lg bg-[#291e18] hover:bg-[#36271f] border border-[#f5d5a8]/20 text-[#f5e7d2] font-medium text-sm transition-colors cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};

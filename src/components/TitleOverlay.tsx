import React, { useEffect } from 'react';
import { Settings, Star } from 'lucide-react';
import { MissionProgressSave } from '../game/types';

interface TitleOverlayProps {
  progress: MissionProgressSave;
  onStart: () => void;
  onOpenSettings: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  progress,
  onStart,
  onOpenSettings,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Subtle left-side contrast gradient over live 3D bazaar viewport */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, rgba(18, 12, 9, 0.84) 0%, rgba(18, 12, 9, 0.45) 44%, rgba(18, 12, 9, 0.08) 100%)',
        }}
      />

      {/* Top right Settings action */}
      <div className="relative z-10 flex items-center justify-end">
        <button
          type="button"
          onClick={onOpenSettings}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1c1410]/90 border border-[#f5d5a8]/20 text-sm font-medium text-[#f5e7d2] hover:bg-[#2a1d17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-[#e8a43b]" />
          <span>Settings</span>
        </button>
      </div>

      {/* Main Title Lockup over calm negative space */}
      <div className="relative z-10 max-w-xl my-auto">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 540 165"
          className="w-full max-w-[460px] h-auto mb-5 drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="Chapter 1: Ashpur — Mission 1: Bhook"
        >
          <defs>
            <linearGradient id="bhookGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff1cf" />
              <stop offset="52%" stopColor="#f0b64d" />
              <stop offset="100%" stopColor="#c96b2b" />
            </linearGradient>
          </defs>
          {/* Decorative Ashpur arch filigree */}
          <path
            d="M4 22 H165 M182 22 L192 14 L202 22 L192 30 Z M218 22 H375"
            stroke="#e8a43b"
            strokeWidth="1.6"
            fill="none"
            opacity="0.7"
          />
          <text
            x="4"
            y="58"
            fill="#e6cfa8"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="18"
            fontWeight="600"
            letterSpacing="3.2"
          >
            CHAPTER 1 · ASHPUR
          </text>
          <text
            x="2"
            y="134"
            fill="url(#bhookGold)"
            stroke="#1a110d"
            strokeWidth="3"
            paintOrder="stroke"
            fontFamily="Fraunces, Georgia, serif"
            fontSize="78"
            fontWeight="700"
            letterSpacing="-1"
          >
            Bhook
          </text>
          <text
            x="266"
            y="132"
            fill="#f5e3c6"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="20"
            fontWeight="500"
            opacity="0.88"
          >
            Mission 1
          </text>
        </svg>

        <p className="text-base text-[#e8d9c5]/90 leading-relaxed max-w-md mb-7">
          Three days without bread. Slip past Grub&apos;s stall, outrun the bazaar across streets and
          rooftops, and bring warm rotis home to Lia unseen.
        </p>

        <div className="flex flex-wrap items-center gap-4 pointer-events-auto">
          <button
            type="button"
            onClick={onStart}
            className="px-7 py-3.5 rounded-lg bg-[#e89d33] hover:bg-[#f2ae49] text-[#1a110b] font-semibold text-base tracking-tight transition-colors shadow-[0_8px_24px_rgba(232,157,51,0.32)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Play Mission 1
          </button>

          {progress.completedOnce && (
            <div className="flex items-center gap-1.5 text-sm text-[#f2dec0]">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-4 h-4 ${
                    n <= progress.bestStars
                      ? 'text-[#f0b64d] fill-[#f0b64d]'
                      : 'text-[#f2dec0]/25'
                  }`}
                />
              ))}
              <span className="ml-1 font-mono-num text-xs text-[#e6d1b3]/80">
                Best {progress.bestStars}/3
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 flex items-center justify-between text-xs text-[#e6d4bc]/75">
        <p>
          A / D Move · Space / ↑ Jump · S / ↓ Slide &amp; Dodge · J Attack · E Interact · Esc Pause
        </p>
      </div>
    </div>
  );
};

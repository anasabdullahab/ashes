import React from 'react';
import { ComicPanelId, PortraitId } from '../game/types';

export const CharacterPortrait: React.FC<{ id: PortraitId; className?: string }> = ({
  id,
  className = 'w-20 h-20',
}) => {
  const isKai = id.startsWith('kai');
  const isLia = id.startsWith('lia');
  const isGrub = id.startsWith('grub');
  const mood = id.split('_')[1] || 'normal';

  const bg = isLia
    ? '#2b2438'
    : isGrub
      ? '#3d1c19'
      : isKai
        ? '#1f2d3a'
        : '#36261d';

  const skin = isLia ? '#d89d73' : isGrub ? '#be7e52' : '#c98b60';

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} shrink-0 rounded-lg border border-[#f5d5a8]/20`}
      aria-label={id}
    >
      <rect width="120" height="120" fill={bg} />
      {/* Warm rim glow */}
      <circle cx="96" cy="24" r="44" fill="#f2b866" opacity="0.14" />

      {/* Shoulders / outfit */}
      {isKai && (
        <>
          <path d="M18 120 C24 88, 96 88, 102 120 Z" fill="#3b637c" stroke="#16100d" strokeWidth="3" />
          <path d="M40 94 Q60 108 80 94 L76 105 Q60 116 44 105 Z" fill="#d9873b" stroke="#16100d" strokeWidth="2.5" />
        </>
      )}
      {isLia && (
        <path d="M22 120 C28 92, 92 92, 98 120 Z" fill="#b84a55" stroke="#16100d" strokeWidth="3" />
      )}
      {isGrub && (
        <>
          <path d="M8 120 C16 84, 104 84, 112 120 Z" fill="#7d2926" stroke="#16100d" strokeWidth="3" />
          <path d="M36 92 L84 92 L90 120 L30 120 Z" fill="#efe3ce" stroke="#16100d" strokeWidth="2.5" />
        </>
      )}
      {!isKai && !isLia && !isGrub && (
        <path d="M16 120 C24 88, 96 88, 104 120 Z" fill="#a3432e" stroke="#16100d" strokeWidth="3" />
      )}

      {/* Neck & Face */}
      <rect x="51" y="76" width="18" height="18" rx="6" fill={skin} stroke="#16100d" strokeWidth="2.5" />
      <ellipse
        cx="60"
        cy="58"
        rx={isGrub ? 29 : isLia ? 23 : 25}
        ry={isGrub ? 27 : 27}
        fill={skin}
        stroke="#16100d"
        strokeWidth="3"
      />

      {/* Hair / Turban */}
      {isKai && (
        <path
          d="M32 54 C30 24, 90 22, 88 54 C84 38, 74 34, 65 40 L60 28 L52 40 C44 34, 36 42, 32 54 Z"
          fill="#1e191a"
          stroke="#16100d"
          strokeWidth="2.5"
        />
      )}
      {isLia && (
        <>
          <path
            d="M34 58 C34 22, 86 22, 86 58 L92 86 L78 82 L76 46 C64 38, 46 42, 42 52 L40 82 L28 86 Z"
            fill="#1e1819"
            stroke="#16100d"
            strokeWidth="2.5"
          />
          <circle cx="84" cy="48" r="6" fill="#e8a43b" stroke="#16100d" strokeWidth="2" />
        </>
      )}
      {isGrub && (
        <>
          <path
            d="M26 42 C26 14, 94 14, 94 42 Q60 32 26 42 Z"
            fill="#d98a2b"
            stroke="#16100d"
            strokeWidth="3"
          />
          <path d="M34 32 Q60 22 86 32" fill="none" stroke="#f5d590" strokeWidth="3" />
          {/* Mustache */}
          <path
            d="M36 69 Q48 61 60 68 Q72 61 84 69 Q72 78 60 72 Q48 78 36 69 Z"
            fill="#1e1612"
            stroke="#16100d"
            strokeWidth="2"
          />
        </>
      )}
      {!isKai && !isLia && !isGrub && (
        <>
          <path d="M34 46 C36 22, 84 22, 86 46 Z" fill="#1a1514" stroke="#16100d" strokeWidth="2.5" />
          <rect x="33" y="38" width="54" height="9" rx="3" fill="#c83e2b" stroke="#16100d" strokeWidth="2" />
        </>
      )}

      {/* Eyes & Brows */}
      <g>
        <ellipse cx="49" cy="56" rx="4.5" ry={mood === 'happy' ? 2.5 : 4.5} fill="#fbf7f0" stroke="#16100d" strokeWidth="1.8" />
        <ellipse cx="71" cy="56" rx="4.5" ry={mood === 'happy' ? 2.5 : 4.5} fill="#fbf7f0" stroke="#16100d" strokeWidth="1.8" />
        <circle cx="50" cy="56" r="2.4" fill="#16100d" />
        <circle cx="72" cy="56" r="2.4" fill="#16100d" />

        {mood === 'angry' || mood === 'smug' ? (
          <>
            <line x1="42" y1="47" x2="55" y2="51" stroke="#16100d" strokeWidth="3" strokeLinecap="round" />
            <line x1="78" y1="47" x2="65" y2="51" stroke="#16100d" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : mood === 'sad' ? (
          <>
            <line x1="42" y1="50" x2="54" y2="47" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="78" y1="50" x2="66" y2="47" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <line x1="43" y1="48" x2="54" y2="48" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="66" y1="48" x2="77" y2="48" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* Mouth */}
      {!isGrub && (
        <>
          {mood === 'happy' ? (
            <path d="M51 70 Q60 79 69 70" fill="none" stroke="#16100d" strokeWidth="2.6" strokeLinecap="round" />
          ) : mood === 'sad' ? (
            <path d="M53 74 Q60 69 67 74" fill="none" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
          ) : mood === 'smug' ? (
            <path d="M52 72 Q62 74 70 68" fill="none" stroke="#16100d" strokeWidth="2.6" strokeLinecap="round" />
          ) : (
            <line x1="53" y1="72" x2="67" y2="72" stroke="#16100d" strokeWidth="2.5" strokeLinecap="round" />
          )}
        </>
      )}
    </svg>
  );
};

export const ComicPanelArt: React.FC<{ panel: ComicPanelId }> = ({ panel }) => {
  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full animate-ken-burns"
    >
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d1321" />
          <stop offset="60%" stopColor="#1b263b" />
          <stop offset="100%" stopColor="#2c2938" />
        </linearGradient>
        <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#355175" />
          <stop offset="48%" stopColor="#cc784c" />
          <stop offset="85%" stopColor="#f5c072" />
          <stop offset="100%" stopColor="#fce2a9" />
        </linearGradient>
        <linearGradient id="warmRoom" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b2217" />
          <stop offset="60%" stopColor="#6b3d24" />
          <stop offset="100%" stopColor="#261610" />
        </linearGradient>
        <radialGradient id="moonBeam" cx="0.72" cy="0.22" r="0.65">
          <stop offset="0%" stopColor="#c9def7" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#7094bf" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#0d1321" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="warmLantern" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0%" stopColor="#ffd782" stopOpacity="0.7" />
          <stop offset="55%" stopColor="#e88c38" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#261610" stopOpacity="0" />
        </radialGradient>
      </defs>

      {panel === 'cs1_panel_01' && (
        <g>
          <rect width="1280" height="720" fill="url(#nightSky)" />
          {/* Cracked plaster wall */}
          <rect x="0" y="0" width="1280" height="500" fill="#191e2c" />
          <path d="M180 0 L210 140 L175 260 L230 380" stroke="#0c0f17" strokeWidth="5" fill="none" />
          {/* Window with crescent moon */}
          <rect x="820" y="90" width="210" height="230" rx="8" fill="#14233b" stroke="#0d0f15" strokeWidth="10" />
          <circle cx="950" cy="170" r="34" fill="#eef4fc" />
          <circle cx="964" cy="162" r="30" fill="#14233b" />
          <line x1="925" y1="90" x2="925" y2="320" stroke="#0d0f15" strokeWidth="7" />
          <line x1="820" y1="205" x2="1030" y2="205" stroke="#0d0f15" strokeWidth="7" />
          {/* Moonlight shaft across floor */}
          <polygon points="820,320 1030,320 620,720 260,720" fill="url(#moonBeam)" />
          {/* Floor */}
          <rect x="0" y="500" width="1280" height="220" fill="#16141d" />
          {/* Lia sleeping under thin patched blanket */}
          <ellipse cx="480" cy="560" rx="195" ry="52" fill="#2c354c" stroke="#0c0d12" strokeWidth="5" />
          <path d="M310 560 C350 485, 590 490, 650 565 Z" fill="#5e4b66" stroke="#0c0d12" strokeWidth="5" />
          <circle cx="345" cy="525" r="38" fill="#c99068" stroke="#0c0d12" strokeWidth="4" />
          <path d="M312 518 C322 482, 376 485, 382 522 Z" fill="#171419" />
          <path d="M332 532 Q342 538 352 532" stroke="#171419" strokeWidth="3" fill="none" />
        </g>
      )}

      {panel === 'cs1_panel_02' && (
        <g>
          <rect width="1280" height="720" fill="#171b29" />
          <rect width="1280" height="720" fill="url(#moonBeam)" />
          {/* Close-up of Lia clutching stomach */}
          <path d="M360 720 C390 420, 890 420, 920 720 Z" fill="#6b4454" stroke="#0e0c12" strokeWidth="6" />
          <circle cx="640" cy="295" r="118" fill="#d4986e" stroke="#0e0c12" strokeWidth="6" />
          <path d="M518 295 C522 148, 762 148, 766 295 L790 470 L735 450 L725 265 C675 225, 585 235, 555 275 L540 450 L495 470 Z" fill="#18141a" stroke="#0e0c12" strokeWidth="5" />
          {/* Sad eyes */}
          <ellipse cx="595" cy="300" rx="14" ry="15" fill="#f7f2eb" stroke="#141012" strokeWidth="3" />
          <ellipse cx="685" cy="300" rx="14" ry="15" fill="#f7f2eb" stroke="#141012" strokeWidth="3" />
          <circle cx="597" cy="302" r="7" fill="#141012" />
          <circle cx="687" cy="302" r="7" fill="#141012" />
          <line x1="572" y1="276" x2="612" y2="266" stroke="#141012" strokeWidth="5" strokeLinecap="round" />
          <line x1="708" y1="276" x2="668" y2="266" stroke="#141012" strokeWidth="5" strokeLinecap="round" />
          <path d="M618 358 Q640 346 662 358" stroke="#141012" strokeWidth="5" fill="none" strokeLinecap="round" />
          {/* Hands holding stomach + subtle rumble lines */}
          <ellipse cx="640" cy="545" rx="95" ry="52" fill="#d4986e" stroke="#0e0c12" strokeWidth="5" />
          <path d="M470 530 Q490 505 510 530 M770 530 Q790 505 810 530" stroke="#9ec0e8" strokeWidth="4" fill="none" opacity="0.6" />
        </g>
      )}

      {panel === 'cs1_panel_03' && (
        <g>
          <rect width="1280" height="720" fill="#141824" />
          <rect width="1280" height="720" fill="url(#moonBeam)" />
          {/* Kai's hand shaking an empty dented tin */}
          <path d="M0 440 L480 320 L515 415 L0 560 Z" fill="#3b637c" stroke="#0d0d12" strokeWidth="6" />
          <ellipse cx="525" cy="355" rx="68" ry="54" fill="#c98b60" stroke="#0d0d12" strokeWidth="5" />
          {/* Empty tilted metal tin */}
          <g transform="translate(650 340) rotate(36)">
            <rect x="-110" y="-90" width="220" height="185" rx="14" fill="#7c8794" stroke="#0d0d12" strokeWidth="6" />
            <ellipse cx="0" cy="95" rx="110" ry="34" fill="#2c333d" stroke="#0d0d12" strokeWidth="6" />
            <ellipse cx="0" cy="-90" rx="110" ry="26" fill="#9ea8b3" stroke="#0d0d12" strokeWidth="5" />
          </g>
          {/* Three tiny falling crumbs */}
          <circle cx="595" cy="515" r="7" fill="#d9c6a3" />
          <circle cx="640" cy="565" r="5" fill="#d9c6a3" />
          <circle cx="615" cy="605" r="4" fill="#d9c6a3" />
          {/* Shake motion arcs */}
          <path d="M805 220 Q845 275 815 335" stroke="#a6c4e6" strokeWidth="5" fill="none" opacity="0.6" strokeLinecap="round" />
          <path d="M840 245 Q875 290 850 340" stroke="#a6c4e6" strokeWidth="4" fill="none" opacity="0.4" strokeLinecap="round" />
        </g>
      )}

      {panel === 'cs1_panel_04' && (
        <g>
          <rect width="1280" height="720" fill="#181c2b" />
          <rect width="1280" height="720" fill="url(#moonBeam)" />
          {/* Kai gently tucking Lia's blanket */}
          <path d="M120 720 C190 500, 620 500, 740 720 Z" fill="#5e4b66" stroke="#0c0d12" strokeWidth="6" />
          <circle cx="290" cy="545" r="68" fill="#d4986e" stroke="#0c0d12" strokeWidth="5" />
          <path d="M222 542 C230 470, 355 470, 360 542 Z" fill="#171419" />
          {/* Kai leaning over with resolute gentle expression */}
          <path d="M720 720 C735 430, 1080 410, 1140 720 Z" fill="#3b637c" stroke="#0c0d12" strokeWidth="6" />
          <path d="M845 450 Q925 495 995 455" fill="none" stroke="#d9873b" strokeWidth="26" strokeLinecap="round" />
          <circle cx="885" cy="310" r="88" fill="#c98b60" stroke="#0c0d12" strokeWidth="6" />
          <path d="M795 305 C795 190, 975 190, 975 305 C945 250, 900 245, 868 265 L852 225 L822 268 Z" fill="#1c181a" stroke="#0c0d12" strokeWidth="5" />
          <circle cx="848" cy="316" r="7" fill="#141012" />
          <path d="M828 360 Q850 368 872 362" stroke="#141012" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* Kai's arm tucking blanket */}
          <path d="M780 510 L560 570" stroke="#3b637c" strokeWidth="42" strokeLinecap="round" />
          <circle cx="545" cy="576" r="28" fill="#c98b60" stroke="#0c0d12" strokeWidth="4" />
        </g>
      )}

      {panel === 'cs1_panel_05' && (
        <g>
          <rect width="1280" height="720" fill="url(#dawnSky)" />
          {/* Rising golden Ashpur sun */}
          <circle cx="640" cy="340" r="130" fill="#fff2cc" opacity="0.9" />
          <circle cx="640" cy="340" r="215" fill="#ffd280" opacity="0.28" />
          {/* Distant minarets & bazaar domes */}
          <path
            d="M0 490 L130 490 L130 390 Q200 320 270 390 L270 490 L460 490 L460 350 L495 350 L495 490 L760 490 L760 370 Q840 295 920 370 L920 490 L1110 490 L1110 340 L1150 340 L1150 490 L1280 490 L1280 720 L0 720 Z"
            fill="#5e3d35"
          />
          {/* Foreground bazaar canopies */}
          <polygon points="0,560 310,515 360,720 0,720" fill="#a83b2e" stroke="#1a120f" strokeWidth="5" />
          <polygon points="940,515 1280,555 1280,720 890,720" fill="#2f6e6c" stroke="#1a120f" strokeWidth="5" />
          {/* Kai silhouette looking out toward the waking market */}
          <g transform="translate(610 495)">
            <ellipse cx="30" cy="28" rx="28" ry="30" fill="#1c1512" />
            <path d="M-8 62 L68 62 L80 225 L-22 225 Z" fill="#1c1512" />
          </g>
        </g>
      )}

      {panel === 'end_caught_01' && (
        <g>
          <rect width="1280" height="720" fill="#2b1918" />
          {/* Dramatic crimson vignette */}
          <polygon points="0,0 1280,0 1280,720 0,720" fill="url(#warmLantern)" opacity="0.35" />
          {/* Grub towering over Kai holding the stolen rotis */}
          <g transform="translate(740 160)">
            <ellipse cx="90" cy="110" rx="88" ry="86" fill="#be7e52" stroke="#140c0a" strokeWidth="6" />
            <path d="M0 70 C10 -10, 170 -10, 180 70 Z" fill="#d98a2b" stroke="#140c0a" strokeWidth="6" />
            <path d="M22 145 Q90 118 158 145 Q90 170 22 145 Z" fill="#1c130f" />
            <path d="M-50 205 L230 205 L260 560 L-80 560 Z" fill="#7d2926" stroke="#140c0a" strokeWidth="6" />
            <rect x="20" y="205" width="140" height="355" fill="#efe3ce" stroke="#140c0a" strokeWidth="5" />
          </g>
          {/* Kai shoved down on left */}
          <g transform="translate(270 390)">
            <circle cx="110" cy="80" r="65" fill="#c98b60" stroke="#140c0a" strokeWidth="5" />
            <path d="M45 72 C52 10, 175 10, 175 72 Z" fill="#1e191a" />
            <path d="M20 155 L205 155 L230 330 L-10 330 Z" fill="#3b637c" stroke="#140c0a" strokeWidth="5" />
          </g>
        </g>
      )}

      {panel === 'end_caught_02' && (
        <g>
          <rect width="1280" height="720" fill="url(#nightSky)" />
          <rect x="0" y="520" width="1280" height="200" fill="#141118" />
          {/* Closed wooden door at night */}
          <rect x="460" y="130" width="360" height="390" fill="#3d271c" stroke="#0d0a08" strokeWidth="8" />
          <circle cx="775" cy="330" r="14" fill="#a88044" />
          {/* Kai sitting outside with head bowed */}
          <path d="M555 565 C570 430, 710 430, 725 565 Z" fill="#3b637c" stroke="#0d0a08" strokeWidth="6" />
          <circle cx="640" cy="435" r="56" fill="#c98b60" stroke="#0d0a08" strokeWidth="5" />
          <path d="M585 430 C595 368, 695 368, 698 430 Z" fill="#1e191a" />
        </g>
      )}

      {panel === 'end_followed_01' && (
        <g>
          <rect width="1280" height="720" fill="url(#warmRoom)" />
          <rect width="1280" height="720" fill="url(#warmLantern)" />
          {/* Lia happily holding warm roti */}
          <circle cx="490" cy="310" r="95" fill="#d4986e" stroke="#140d0a" strokeWidth="6" />
          <path d="M392 305 C398 185, 588 185, 592 305 L615 470 L565 445 L555 275 C515 240, 455 245, 425 275 L415 445 L370 470 Z" fill="#18141a" stroke="#140d0a" strokeWidth="5" />
          <path d="M455 348 Q490 385 525 348" stroke="#140d0a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M360 720 C385 435, 595 435, 620 720 Z" fill="#b84a55" stroke="#140d0a" strokeWidth="6" />
          <ellipse cx="535" cy="515" rx="68" ry="38" fill="#e6ac4c" stroke="#140d0a" strokeWidth="5" />
          {/* Sudden pounding impact rings on the door behind! */}
          <rect x="860" y="130" width="260" height="470" fill="#4f301e" stroke="#140d0a" strokeWidth="8" />
          <circle cx="990" cy="340" r="52" fill="none" stroke="#ffcf75" strokeWidth="6" strokeDasharray="16 12" />
          <circle cx="990" cy="340" r="94" fill="none" stroke="#ff7a52" strokeWidth="5" strokeDasharray="22 14" />
        </g>
      )}

      {panel === 'end_followed_02' && (
        <g>
          <rect width="1280" height="720" fill="#211414" />
          {/* Slammed open doorway flooded with harsh amber backlight & Grub's looming frame */}
          <rect x="340" y="60" width="600" height="660" fill="#d98743" />
          <g transform="translate(465 110)">
            <ellipse cx="175" cy="140" rx="110" ry="105" fill="#211412" />
            <path d="M55 95 C75 -15, 275 -15, 295 95 Z" fill="#211412" />
            <path d="M-20 250 L370 250 L420 620 L-70 620 Z" fill="#211412" />
            {/* Glinting angry eyes */}
            <polygon points="118,128 158,138 118,144" fill="#ffdf8a" />
            <polygon points="232,128 192,138 232,144" fill="#ffdf8a" />
          </g>
        </g>
      )}

      {panel === 'end_happy_01' && (
        <g>
          <rect width="1280" height="720" fill="url(#warmRoom)" />
          <rect width="1280" height="720" fill="url(#warmLantern)" />
          {/* Warm wooden table with cloth & 3 golden rotis */}
          <rect x="200" y="540" width="880" height="180" rx="16" fill="#5e3821" stroke="#180f0b" strokeWidth="6" />
          <ellipse cx="640" cy="575" rx="135" ry="38" fill="#efe3ce" stroke="#180f0b" strokeWidth="4" />
          <ellipse cx="640" cy="566" rx="96" ry="26" fill="#e6aa47" stroke="#180f0b" strokeWidth="4" />
          {/* Lia laughing on left */}
          <path d="M265 545 C285 370, 495 370, 515 545 Z" fill="#b84a55" stroke="#180f0b" strokeWidth="6" />
          <circle cx="390" cy="280" r="82" fill="#d4986e" stroke="#180f0b" strokeWidth="6" />
          <path d="M306 276 C312 175, 470 175, 474 276 L492 400 L452 385 L446 250 C412 222, 362 226, 336 252 L328 385 L288 400 Z" fill="#18141a" stroke="#180f0b" strokeWidth="5" />
          <path d="M352 280 Q364 268 376 280 M404 280 Q416 268 428 280" stroke="#180f0b" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M358 318 Q390 352 422 318" stroke="#180f0b" strokeWidth="5" fill="#8f2d2d" strokeLinecap="round" />
          {/* Kai smiling warmly on right */}
          <path d="M755 545 C775 355, 1005 355, 1025 545 Z" fill="#3b637c" stroke="#180f0b" strokeWidth="6" />
          <circle cx="890" cy="268" r="86" fill="#c98b60" stroke="#180f0b" strokeWidth="6" />
          <path d="M802 262 C806 162, 974 162, 978 262 C948 214, 908 212, 875 232 L862 192 L832 232 Z" fill="#1e191a" stroke="#180f0b" strokeWidth="5" />
          <path d="M852 272 Q864 262 876 272 M904 272 Q916 262 928 272" stroke="#180f0b" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M862 312 Q890 336 918 312" stroke="#180f0b" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {panel === 'end_happy_02' && (
        <g>
          <rect width="1280" height="720" fill="url(#dawnSky)" />
          {/* Room wall framing window overlooking Ashpur */}
          <path d="M0 0 H1280 V720 H0 Z M260 110 V540 H1020 V110 Z" fill="#241713" fillRule="evenodd" />
          <rect x="260" y="110" width="760" height="430" fill="none" stroke="#120c09" strokeWidth="12" />
          {/* Ashpur domes silhouetted in warm gold */}
          <path
            d="M260 540 L260 410 L390 410 L390 340 Q450 285 510 340 L510 410 L760 410 L760 325 Q825 270 890 325 L890 410 L1020 410 L1020 540 Z"
            fill="#69433b"
          />
          {/* Kai looking thoughtfully out window */}
          <g transform="translate(555 255)">
            <circle cx="85" cy="95" r="76" fill="#1f1614" />
            <path d="M-25 182 L195 182 L225 465 L-55 465 Z" fill="#1f1614" />
          </g>
        </g>
      )}
    </svg>
  );
};

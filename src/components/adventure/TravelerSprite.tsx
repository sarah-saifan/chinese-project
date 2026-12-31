import React from 'react';
import { ChineseText } from '../ChineseText';

interface TravelerSpriteProps {
  x: number;
  y: number;
  facing: 'left' | 'right';
  isMoving: boolean;
  portraitUrl: string;
  zh: string;
  pinyin: string;
  badgeColor?: 'gold' | 'imperial';
  isPlayer?: boolean;
  showPrompt?: boolean;
  promptText?: string;
}

export const TravelerSprite: React.FC<TravelerSpriteProps> = ({
  x,
  y,
  facing,
  isMoving,
  portraitUrl,
  zh,
  pinyin,
  badgeColor = 'gold',
  isPlayer = false,
  showPrompt = false,
  promptText,
}) => {
  const zIndex = Math.round(y);
  const flipScale = facing === 'left' ? -1 : 1;

  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-full select-none"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        zIndex,
      }}
    >
      <div className="relative flex flex-col items-center">
        {/* Nearby Interaction Prompt (only when player walks close!) */}
        {showPrompt && promptText && (
          <div className="animate-float-lantern mb-1.5 whitespace-nowrap border border-[#E5C17B] bg-[#8F2028] px-2.5 py-0.5 text-[10px] font-semibold text-[#F1E5CC] shadow-xl">
            {promptText}
          </div>
        )}

        {/* Grounded Contact Shadow */}
        <div
          className="absolute bottom-[-5px] h-3.5 w-14 rounded-full bg-black/55 blur-[3px]"
          aria-hidden="true"
        />

        {/* Character Body + Portrait Head (flips cleanly with movement direction) */}
        <div
          className={`relative flex flex-col items-center transition-transform duration-150 ${
            isMoving ? '' : 'animate-char-idle'
          }`}
          style={{
            transform: `scaleX(${flipScale})`,
          }}
        >
          {/* Portrait Head Medallion */}
          <div
            className={`relative z-10 h-12 w-12 overflow-hidden rounded-full border-2 bg-[#182D2B] shadow-lg ${
              badgeColor === 'imperial'
                ? 'border-[#E5C17B] shadow-[0_0_16px_rgba(213,163,74,0.5)]'
                : 'border-[#D5A34A]'
            }`}
            style={{
              transform: isMoving ? 'translateY(-2px)' : 'none',
            }}
          >
            <img
              src={portraitUrl}
              alt={pinyin}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>

          {/* Stylized Coat / Shoulders + Travel Satchel */}
          <div
            className={`relative -mt-2 h-11 w-10 rounded-t-lg border border-[#D5A34A]/65 shadow-md ${
              isPlayer
                ? 'bg-gradient-to-b from-[#1E3B37] to-[#10201E]'
                : badgeColor === 'imperial'
                ? 'bg-gradient-to-b from-[#8F2028] to-[#561318]'
                : 'bg-gradient-to-b from-[#2E3834] to-[#18201E]'
            }`}
          >
            {/* Gold collar trim */}
            <div className="mx-auto h-full w-0.5 bg-[#D5A34A]/45" aria-hidden="true" />
            {isPlayer && (
              <div
                className="absolute -left-1.5 top-2 h-7 w-3.5 rounded-sm border border-[#B9924D] bg-[#8D6E49] shadow-sm"
                title="Travel Bag"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Animated Walking Legs */}
          <div className="-mt-0.5 flex items-start gap-1.5" aria-hidden="true">
            <span
              className={`block h-5 w-2.5 rounded-b-sm bg-[#1A1614] transition-transform duration-150 ${
                isMoving ? 'animate-leg-left' : ''
              }`}
            />
            <span
              className={`block h-5 w-2.5 rounded-b-sm bg-[#1A1614] transition-transform duration-150 ${
                isMoving ? 'animate-leg-right' : ''
              }`}
            />
          </div>
        </div>

        {/* Crisp Stacked Nameplate Underneath (never flipped!) */}
        <div
          className={`mt-1.5 border px-2 py-0.5 shadow-md ${
            isPlayer
              ? 'border-[#E5C17B]/85 bg-[#10201E]/92'
              : 'border-[#D5A34A]/55 bg-[#10201E]/85'
          }`}
        >
          <ChineseText
            zh={zh}
            pinyin={pinyin}
            size="xs"
            tone="light"
            align="center"
            zhClassName="text-[10px] leading-none whitespace-nowrap"
            pinyinClassName="text-[8px] text-[#E5C17B] whitespace-nowrap"
          />
        </div>
      </div>
    </div>
  );
};

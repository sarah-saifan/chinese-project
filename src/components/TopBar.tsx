import React from 'react';
import { Award, Settings, Volume2, VolumeX } from 'lucide-react';
import { MainDestinationId } from '../data/destinations';
import { ChineseText } from './ChineseText';

interface TopBarProps {
  activeDestination: MainDestinationId | null;
  muted: boolean;
  totalStars?: number;
  mistakeCount?: number;
  onGoEntrance: () => void;
  onGoMap: () => void;
  onOpenDestination: (id: MainDestinationId) => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

const NAV_ITEMS: { id: MainDestinationId; label: string }[] = [
  { id: 'academy', label: 'Academy' },
  { id: 'lantern-square', label: 'Lantern Square' },
  { id: 'training-world', label: 'Training World' },
  { id: 'adventure-gate', label: 'Adventure Gate' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeDestination,
  muted,
  totalStars = 0,
  mistakeCount = 0,
  onGoEntrance,
  onGoMap,
  onOpenDestination,
  onOpenProgress,
  onOpenSettings,
  onToggleMute,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#D5A34A]/25 bg-[#10201E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 md:gap-4 md:px-6 lg:gap-8 lg:px-10">
        {/* Zone 1: Brand wordmark with Pinyin stacked cleanly directly underneath */}
        <button
          type="button"
          onClick={onGoEntrance}
          className="group shrink-0 whitespace-nowrap transition-opacity duration-200 hover:opacity-90"
          aria-label="Return to entrance gate"
        >
          <ChineseText
            zh="中国之旅"
            pinyin="Zhōngguó zhī lǚ"
            size="sm"
            tone="light"
            align="left"
            zhClassName="text-base md:text-lg tracking-[0.14em] transition-colors group-hover:text-[#E5C17B]"
            pinyinClassName="text-[10px] tracking-[0.06em] text-[#E5C17B]/85"
          />
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          className="hidden items-center gap-4 text-xs font-medium md:flex lg:gap-6 lg:text-sm"
          aria-label="City destinations"
        >
          <button
            type="button"
            onClick={onGoMap}
            className={`relative shrink-0 whitespace-nowrap py-1 transition-colors duration-200 ${
              activeDestination === null
                ? 'text-[#E5C17B]'
                : 'text-[#F1E5CC]/80 hover:text-[#F1E5CC]'
            }`}
          >
            City Map
            {activeDestination === null && (
              <span className="absolute inset-x-0 -bottom-1 h-px bg-[#D5A34A]" />
            )}
          </button>

          {NAV_ITEMS.map((item) => {
            const active = activeDestination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenDestination(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1 transition-colors duration-200 ${
                  active
                    ? 'text-[#E5C17B]'
                    : 'text-[#F1E5CC]/80 hover:text-[#F1E5CC]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-1 h-px bg-[#D5A34A]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Journey/Rewards shortcut + Audio quick-mute + Sound Settings */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenProgress}
            aria-label="Open Journey Map and Rewards"
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap border border-[#D5A34A]/40 bg-[#182D2B]/75 px-3 text-xs font-medium text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <Award className="h-3.5 w-3.5" />
            <span className="tabular-nums">{totalStars}</span>
            {mistakeCount > 0 && (
              <span
                className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8F2028] px-1 text-[10px] font-semibold text-[#F1E5CC]"
                title={`${mistakeCount} practice mistake(s) to review`}
              >
                {mistakeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#D5A34A]/45 bg-[#182D2B]/80 px-3 text-xs font-medium text-[#F1E5CC] transition-colors duration-200 hover:border-[#E5C17B] hover:text-[#E5C17B]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">{muted ? 'Muted' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open sound and settings"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/45 bg-[#182D2B]/80 text-[#E5C17B] transition-colors duration-200 hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

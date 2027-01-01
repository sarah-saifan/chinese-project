import React from 'react';
import { ArrowLeft, ChevronRight, MapPin } from 'lucide-react';
import { ChineseText } from './ChineseText';

interface LocationBreadcrumbProps {
  currentZh: string;
  currentPinyin: string;
  currentEn: string;
  onCurrentClick?: () => void;
  midLocation?: {
    zh: string;
    pinyin: string;
    en: string;
    onClick?: () => void;
  };
  subLocation?: {
    zh: string;
    pinyin: string;
    en: string;
    onBack?: () => void;
  };
  onReturnToCity: () => void;
}

export const LocationBreadcrumb: React.FC<LocationBreadcrumbProps> = React.memo(({
  currentZh,
  currentPinyin,
  currentEn,
  onCurrentClick,
  midLocation,
  subLocation,
  onReturnToCity,
}) => {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-[#D5A34A]/30 pb-5 sm:flex-row sm:items-center">
      {/* Return to City button */}
      <button
        type="button"
        onClick={onReturnToCity}
        className="group inline-flex self-start items-center gap-2.5 border border-[#D5A34A]/50 bg-[#10201E]/88 px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-[#F1E5CC] transition-colors duration-200 hover:border-[#E5C17B] hover:bg-[#8F2028] whitespace-nowrap shrink-0"
      >
        <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B] transition-transform duration-200 group-hover:-translate-x-0.5" />
        <span className="font-display">RETURN TO CITY</span>
      </button>

      {/* Current location indicator */}
      <nav
        aria-label="Current location"
        className="flex flex-wrap items-center gap-2.5 border border-[#D5A34A]/25 bg-[#10201E]/84 px-4 py-2"
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" aria-hidden="true" />
        <button
          type="button"
          onClick={onReturnToCity}
          className="text-left transition-opacity hover:opacity-100 opacity-80"
        >
          <ChineseText
            zh="城市地图"
            pinyin="Chéngshì dìtú"
            en="City Map"
            size="xs"
            tone="light"
            align="left"
            zhClassName="text-[11px] leading-none"
            pinyinClassName="text-[9px] text-[#E5C17B]/85 leading-none"
            enClassName="text-[9px] text-[#F1E5CC]/65 leading-none"
          />
        </button>

        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#D5A34A]/65" aria-hidden="true" />

        {midLocation || subLocation ? (
          <>
            <button
              type="button"
              onClick={onCurrentClick ?? subLocation?.onBack}
              className="text-left transition-opacity hover:opacity-100 opacity-85"
            >
              <ChineseText
                zh={currentZh}
                pinyin={currentPinyin}
                en={currentEn}
                size="xs"
                tone="light"
                align="left"
                zhClassName="text-[11px] leading-none"
                pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-none"
                enClassName="text-[9px] text-[#F1E5CC]/70 leading-none"
              />
            </button>
            {midLocation && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#D5A34A]/65" aria-hidden="true" />
                {midLocation.onClick ? (
                  <button
                    type="button"
                    onClick={midLocation.onClick}
                    className="text-left transition-opacity hover:opacity-100 opacity-85"
                  >
                    <ChineseText
                      zh={midLocation.zh}
                      pinyin={midLocation.pinyin}
                      en={midLocation.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-[11px] leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-none"
                      enClassName="text-[9px] text-[#F1E5CC]/70 leading-none"
                    />
                  </button>
                ) : (
                  <ChineseText
                    zh={midLocation.zh}
                    pinyin={midLocation.pinyin}
                    en={midLocation.en}
                    size="xs"
                    tone="light"
                    align="left"
                    zhClassName="text-[11px] text-[#E5C17B] leading-none"
                    pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-none"
                    enClassName="text-[9px] text-[#F1E5CC]/85 leading-none"
                  />
                )}
              </>
            )}
            {subLocation && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#D5A34A]/65" aria-hidden="true" />
                <ChineseText
                  zh={subLocation.zh}
                  pinyin={subLocation.pinyin}
                  en={subLocation.en}
                  size="xs"
                  tone="light"
                  align="left"
                  zhClassName="text-[11px] text-[#E5C17B] leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-none"
                  enClassName="text-[9px] text-[#F1E5CC]/85 leading-none"
                />
              </>
            )}
          </>
        ) : (
          <ChineseText
            zh={currentZh}
            pinyin={currentPinyin}
            en={currentEn}
            size="xs"
            tone="light"
            align="left"
            zhClassName="text-[11px] text-[#E5C17B] leading-none"
            pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-none"
            enClassName="text-[9px] text-[#F1E5CC]/85 leading-none"
          />
        )}
      </nav>
    </div>
  );
});
LocationBreadcrumb.displayName = 'LocationBreadcrumb';

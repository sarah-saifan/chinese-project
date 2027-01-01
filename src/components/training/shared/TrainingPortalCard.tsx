import React from 'react';
import { Play } from 'lucide-react';
import { ChineseText } from '../../ChineseText';
import { StarRow } from '../../games/StarRow';

interface TrainingPortalCardProps {
  indexTag: string;
  zh: string;
  pinyin: string;
  en: string;
  tagline: string;
  sealChar: string;
  sealPinyin: string;
  accentClass: string;
  stars: number;
  resumeLabel?: string;
  previewNode: React.ReactNode;
  onLaunch: () => void;
}

export const TrainingPortalCard: React.FC<TrainingPortalCardProps> = ({
  indexTag,
  zh,
  pinyin,
  en,
  tagline,
  sealChar,
  sealPinyin,
  accentClass,
  stars,
  resumeLabel,
  previewNode,
  onLaunch,
}) => {
  return (
    <button
      type="button"
      onClick={onLaunch}
      className="group relative flex flex-col justify-between overflow-hidden border border-[#D5A34A]/40 bg-[#10201E]/86 p-5 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E5C17B] hover:shadow-[0_14px_38px_rgba(0,0,0,0.6),0_0_24px_rgba(213,163,74,0.18)]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <span className="block text-[10px] font-semibold tracking-[0.18em] text-[#E5C17B]/85 uppercase">
              {indexTag}
            </span>
            <div className="flex items-center gap-2">
              <StarRow stars={stars} size="sm" />
              {resumeLabel && (
                <span className="border border-[#E5C17B]/65 bg-[#B96842]/80 px-2 py-0.5 text-[10px] font-semibold text-[#F1E5CC]">
                  In Progress
                </span>
              )}
            </div>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center border border-[#E5C17B]/65 ${accentClass}`}
          >
            <ChineseText
              zh={sealChar}
              pinyin={sealPinyin}
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-lg leading-none"
              pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
            />
          </div>
        </div>

        <ChineseText
          as="h3"
          zh={zh}
          pinyin={pinyin}
          en={en}
          size="md"
          tone="light"
          align="left"
          zhClassName="text-xl md:text-2xl leading-none"
          pinyinClassName="text-xs text-[#E5C17B] mt-1"
          enClassName="font-display text-sm font-semibold tracking-[0.06em] text-[#F1E5CC] mt-1"
        />

        <div className="overflow-hidden border border-[#D5A34A]/25 bg-[#182D2B]/60 p-3">
          {previewNode}
        </div>

        <p className="text-xs leading-relaxed text-[#F1E5CC]/80">{tagline}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#D5A34A]/20 pt-3.5 text-xs font-semibold text-[#E5C17B]">
        <span>{resumeLabel ? `Resume · ${resumeLabel}` : 'Enter Experience'}</span>
        <Play className="h-3.5 w-3.5 fill-current transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
};

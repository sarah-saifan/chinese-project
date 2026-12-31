import React from 'react';
import { Lightbulb } from 'lucide-react';
import { ChineseText } from '../ChineseText';

interface HintPlaqueProps {
  buttonLabel: string;
  hintLevel: number;
  maxHints?: number;
  onRequestHint: () => void;
  children?: React.ReactNode;
}

export const HintPlaque: React.FC<HintPlaqueProps> = ({
  buttonLabel,
  hintLevel,
  maxHints = 2,
  onRequestHint,
  children,
}) => {
  const canRevealMore = hintLevel < maxHints;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRequestHint}
          disabled={!canRevealMore}
          className="inline-flex items-center gap-2 border border-[#D5A34A]/70 bg-[#F3DFC8]/65 px-3.5 py-1.5 text-xs font-semibold text-[#8F5B1F] transition-colors hover:border-[#8F2028] hover:bg-[#F3DFC8] hover:text-[#8F2028] disabled:cursor-default disabled:opacity-65"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{canRevealMore ? buttonLabel : 'All Hints Revealed'}</span>
          <ChineseText
            zh="提示"
            pinyin="tíshì"
            size="xs"
            tone="dark"
            align="left"
            zhClassName="text-[11px] leading-none"
            pinyinClassName="text-[8px] text-[#8F5B1F] leading-none"
          />
        </button>
      </div>

      {hintLevel > 0 && children && (
        <div className="animate-scene-arrive border-l-2 border-[#D5A34A] bg-[#F3DFC8]/45 px-4 py-3 text-xs leading-relaxed text-[#29231F]">
          {children}
        </div>
      )}
    </div>
  );
};

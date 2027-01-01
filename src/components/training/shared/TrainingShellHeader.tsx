import React from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { TrainingDifficulty, TrainingScope } from '../../../data/trainingWorldTypes';
import { ChineseText } from '../../ChineseText';

interface TrainingShellHeaderProps {
  zh: string;
  pinyin: string;
  en: string;
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  progressText?: string;
  onBackToHub: () => void;
  onReset?: () => void;
  resetLabel?: string;
}

const SCOPE_LABELS: Record<TrainingScope, string> = {
  'lesson-5': 'Lesson 5',
  'lesson-6': 'Lesson 6',
  mixed: 'Mixed L5 + L6',
};

const DIFF_LABELS: Record<TrainingDifficulty, string> = {
  easy: 'Easy',
  standard: 'Standard',
  challenge: 'Challenge',
};

export const TrainingShellHeader: React.FC<TrainingShellHeaderProps> = ({
  zh,
  pinyin,
  en,
  scope,
  difficulty,
  progressText,
  onBackToHub,
  onReset,
  resetLabel = 'Fresh Run',
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/35 bg-[#10201E]/88 px-4 py-4 backdrop-blur-md md:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex min-h-[40px] items-center gap-2 border border-[#D5A34A]/50 bg-[#182D2B]/80 px-3.5 py-2 text-xs font-semibold text-[#F1E5CC] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
          <span>Back to Hub</span>
        </button>

        <ChineseText
          zh={zh}
          pinyin={pinyin}
          en={en}
          size="md"
          tone="light"
          align="left"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
        <span className="border border-[#D5A34A]/35 bg-[#182D2B]/70 px-2.5 py-1 text-[#F1E5CC]/90">
          {SCOPE_LABELS[scope]}
        </span>
        <span className="border border-[#E5C17B]/50 bg-[#D5A34A]/15 px-2.5 py-1 text-[#E5C17B]">
          {DIFF_LABELS[difficulty]}
        </span>
        {progressText && (
          <span className="border border-[#D5A34A]/45 bg-[#10201E] px-2.5 py-1 text-[#E5C17B] tabular-nums">
            {progressText}
          </span>
        )}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#D5A34A]/35 bg-transparent px-3 py-1 text-[#F1E5CC]/80 transition-colors hover:border-[#E5C17B] hover:text-[#F1E5CC]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{resetLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};

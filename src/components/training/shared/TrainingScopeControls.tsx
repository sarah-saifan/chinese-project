import React from 'react';
import { Sparkles } from 'lucide-react';
import { TrainingDifficulty, TrainingScope } from '../../../data/trainingWorldTypes';

interface TrainingScopeControlsProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  onScopeChange: (scope: TrainingScope) => void;
  onDifficultyChange: (difficulty: TrainingDifficulty) => void;
  onToggleExtras: (next: boolean) => void;
  compact?: boolean;
}

const SCOPES: { id: TrainingScope; label: string }[] = [
  { id: 'lesson-5', label: 'Lesson 5' },
  { id: 'lesson-6', label: 'Lesson 6' },
  { id: 'mixed', label: 'Mixed (L5 + L6)' },
];

const DIFFICULTIES: { id: TrainingDifficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'standard', label: 'Standard' },
  { id: 'challenge', label: 'Challenge' },
];

export const TrainingScopeControls: React.FC<TrainingScopeControlsProps> = ({
  scope,
  difficulty,
  includeExtras,
  onScopeChange,
  onDifficultyChange,
  onToggleExtras,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/35 bg-[#10201E]/85 backdrop-blur-md ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3.5 md:px-6'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[10px] font-semibold tracking-[0.16em] text-[#E5C17B]/80 uppercase">
          Scope
        </span>
        <div
          className="inline-flex flex-wrap border border-[#D5A34A]/35 bg-[#182D2B]/70 p-0.5"
          role="group"
          aria-label="Curriculum scope"
        >
          {SCOPES.map((item) => {
            const active = scope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onScopeChange(item.id)}
                className={`min-h-[34px] px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#8F2028] text-[#F1E5CC]'
                    : 'text-[#E5C17B]/80 hover:text-[#F1E5CC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[10px] font-semibold tracking-[0.16em] text-[#E5C17B]/80 uppercase">
          Difficulty
        </span>
        <div
          className="inline-flex border border-[#D5A34A]/35 bg-[#182D2B]/70 p-0.5"
          role="group"
          aria-label="Difficulty level"
        >
          {DIFFICULTIES.map((item) => {
            const active = difficulty === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onDifficultyChange(item.id)}
                className={`min-h-[34px] px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D5A34A] text-[#10201E]'
                    : 'text-[#E5C17B]/80 hover:text-[#F1E5CC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onToggleExtras(!includeExtras)}
        aria-pressed={includeExtras}
        className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
          includeExtras
            ? 'border-[#E5C17B] bg-[#B96842]/35 text-[#F1E5CC]'
            : 'border-[#D5A34A]/30 bg-transparent text-[#F1E5CC]/65 hover:border-[#D5A34A]/60 hover:text-[#F1E5CC]'
        }`}
      >
        <Sparkles className="h-3 w-3 text-[#E5C17B]" aria-hidden="true" />
        <span>{includeExtras ? 'Optional Extras: On' : 'Optional Extras: Off'}</span>
      </button>
    </div>
  );
};

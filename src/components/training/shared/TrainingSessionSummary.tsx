import React from 'react';
import { ArrowRight, Check, RotateCcw, Volume2, X } from 'lucide-react';
import { ReviewRecord, TrainingDifficulty } from '../../../data/trainingWorldTypes';
import { speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { StarRow } from '../../games/StarRow';

interface TrainingSessionSummaryProps {
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  score: number;
  maxScore: number;
  stars: number;
  stats: { label: string; value: string }[];
  reviewItems: ReviewRecord[];
  difficulty: TrainingDifficulty;
  muted: boolean;
  onReplay: () => void;
  onBackToHub: () => void;
  onNextDifficulty?: (next: TrainingDifficulty) => void;
}

export const TrainingSessionSummary: React.FC<TrainingSessionSummaryProps> = ({
  titleZh,
  titlePinyin,
  titleEn,
  score,
  maxScore,
  stars,
  stats,
  reviewItems,
  difficulty,
  muted,
  onReplay,
  onBackToHub,
  onNextDifficulty,
}) => {
  const nextDiff: TrainingDifficulty | null =
    difficulty === 'easy' ? 'standard' : difficulty === 'standard' ? 'challenge' : null;

  return (
    <div className="silk-surface imperial-shadow mx-auto max-w-4xl space-y-6 border border-[#D5A34A] p-6 md:p-8">
      <div className="flex flex-col items-center space-y-4 border-b border-[#29231F]/15 pb-6 text-center">
        <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#E5C17B] bg-[#8F2028] shadow-lg">
          <ChineseText
            zh="成"
            pinyin="chéng"
            size="seal"
            tone="light"
            align="center"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-[10px] text-[#E5C17B]"
          />
        </div>
        <StarRow stars={stars} size="lg" />
        <ChineseText
          zh={titleZh}
          pinyin={titlePinyin}
          en={titleEn}
          size="lg"
          tone="dark"
          align="center"
        />

        <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-semibold text-[#29231F]/80 tabular-nums">
          <span>
            Score: <strong className="text-[#8F2028]">{score}</strong> / {maxScore}
          </span>
          {stats.map((st) => (
            <span key={st.label}>
              {st.label}: <strong className="text-[#182D2B]">{st.value}</strong>
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase transition-colors hover:bg-[#A92831]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play Again</span>
          </button>
          {nextDiff && onNextDifficulty && (
            <button
              type="button"
              onClick={() => onNextDifficulty(nextDiff)}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[#182D2B] bg-[#182D2B] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#E5C17B] uppercase transition-colors hover:bg-[#29231F]"
            >
              <span>Try {nextDiff}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex min-h-[42px] items-center gap-2 border border-[#29231F]/30 bg-white/80 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#29231F] uppercase transition-colors hover:border-[#8F2028]"
          >
            <span>Return to Hub</span>
          </button>
        </div>
      </div>

      {reviewItems.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-[0.14em] text-[#8F2028] uppercase">
            Session Review ({reviewItems.length}) · Pinyin Always Shown
          </p>
          <div className="space-y-2.5">
            {reviewItems.map((item) => (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 border p-4 ${
                  item.correct
                    ? 'border-[#182D2B]/30 bg-white/85'
                    : 'border-[#8F2028]/35 bg-[#F9EBE8]/80'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
                        item.correct
                          ? 'bg-[#182D2B] text-[#E5C17B]'
                          : 'bg-[#8F2028] text-[#F1E5CC]'
                      }`}
                    >
                      {item.correct ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    </span>
                    <span className="text-[11px] font-bold tracking-[0.08em] text-[#8F5B1F] uppercase">
                      {item.label}
                    </span>
                    <SourceBadge kind={item.source} tone="dark" />
                  </div>

                  {item.promptZh && (
                    <ChineseText
                      zh={item.promptZh}
                      pinyin={item.promptPinyin ?? ''}
                      en={item.promptEn}
                      size="sm"
                      tone="dark"
                      align="left"
                    />
                  )}
                  {!item.promptZh && (
                    <p className="text-xs font-medium text-[#29231F]/80">{item.promptEn}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 border-t border-[#29231F]/10 pt-2">
                    <div className="space-y-0.5">
                      <span className="block text-[9px] font-bold tracking-[0.1em] text-[#182D2B] uppercase">
                        Model Answer
                      </span>
                      <ChineseText
                        zh={item.correctZh}
                        pinyin={item.correctPinyin}
                        en={item.correctEn}
                        size="sm"
                        tone="dark"
                        align="left"
                      />
                    </div>
                    {!item.correct && item.yourAnswerZh && (
                      <div className="space-y-0.5 border-l border-[#8F2028]/25 pl-4">
                        <span className="block text-[9px] font-bold tracking-[0.1em] text-[#8F2028] uppercase">
                          Your Attempt
                        </span>
                        <ChineseText
                          zh={item.yourAnswerZh}
                          pinyin={item.yourAnswerPinyin ?? ''}
                          en={item.yourAnswerEn}
                          size="sm"
                          tone="dark"
                          align="left"
                        />
                      </div>
                    )}
                  </div>
                  {item.explanation && (
                    <p className="text-[11px] leading-relaxed text-[#29231F]/72">
                      {item.explanation}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => speakMandarin(item.audioZh ?? item.correctZh, muted)}
                  aria-label={`Play ${item.correctZh}`}
                  className="shrink-0 border border-[#8F2028]/35 bg-white p-2 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

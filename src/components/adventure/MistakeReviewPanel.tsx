import React, { useState } from 'react';
import { Check, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import {
  LessonId,
  MistakeActivityType,
  PracticeMistake,
  activityLabel,
} from '../../data/adventureState';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';

interface MistakeReviewPanelProps {
  mistakes: PracticeMistake[];
  muted: boolean;
  onMarkReviewed: (mistakeId: string) => void;
  onClearReviewed: () => void;
  onClearAll: () => void;
}

export const MistakeReviewPanel: React.FC<MistakeReviewPanelProps> = ({
  mistakes,
  muted,
  onMarkReviewed,
  onClearReviewed,
  onClearAll,
}) => {
  const [lessonFilter, setLessonFilter] = useState<'all' | LessonId>('all');
  const [activityFilter, setActivityFilter] = useState<'all' | MistakeActivityType>('all');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = useState<Record<string, 'correct' | 'wrong'>>({});

  const filtered = mistakes.filter((m) => {
    if (lessonFilter !== 'all' && m.lessonId !== lessonFilter) return false;
    if (activityFilter !== 'all' && m.activityType !== activityFilter) return false;
    return true;
  });

  const reviewedCount = mistakes.filter((m) => m.reviewed).length;
  const unresolvedCount = mistakes.length - reviewedCount;

  const handleRetryPick = (mistake: PracticeMistake, optionId: string) => {
    const ok = optionId === mistake.correctOptionId;
    setRetryFeedback((prev) => ({ ...prev, [mistake.id]: ok ? 'correct' : 'wrong' }));
    playChime(ok ? 'correct' : 'wrong', muted);
    if (ok) {
      speakMandarin(mistake.audioZh || mistake.correctAnswerZh, muted);
      onMarkReviewed(mistake.id);
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="lacquer-surface border border-[#D5A34A]/55 p-6 md:p-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-xl">
          <ChineseText
            zh="错题册"
            pinyin="Cuòtí cè"
            en="Practice Mistake Review"
            size="lg"
            tone="light"
            align="left"
          />
          <p className="text-sm text-[#F1E5CC]/82">
            Revisit challenging practice questions organized by lesson and activity type. Practice mistakes are never mixed with official final exam results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {reviewedCount > 0 && (
            <button
              type="button"
              onClick={onClearReviewed}
              className="inline-flex items-center gap-1.5 border border-[#E5C17B]/65 bg-[#182D2B] px-4 py-2 text-xs font-semibold text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Clear Reviewed ({reviewedCount})</span>
            </button>
          )}
          {mistakes.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 border border-[#D5A34A]/35 px-4 py-2 text-xs font-medium text-[#F1E5CC]/75 hover:border-[#8F2028] hover:text-[#F1E5CC]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/25 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'lesson-5', 'lesson-6'] as const).map((lf) => (
            <button
              key={lf}
              type="button"
              onClick={() => setLessonFilter(lf)}
              className={`border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                lessonFilter === lf
                  ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                  : 'border-[#D5A34A]/35 bg-[#10201E]/75 text-[#F1E5CC]/80 hover:border-[#E5C17B]'
              }`}
            >
              {lf === 'all' ? 'All Lessons' : lf === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'explore', 'word-match', 'sentence-builder', 'listening', 'missions', 'roleplay'] as const).map(
            (af) => (
              <button
                key={af}
                type="button"
                onClick={() => setActivityFilter(af)}
                className={`border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  activityFilter === af
                    ? 'border-[#E5C17B] bg-[#182D2B] text-[#E5C17B]'
                    : 'border-[#D5A34A]/25 bg-[#10201E]/60 text-[#F1E5CC]/70 hover:border-[#D5A34A]'
                }`}
              >
                {af === 'all' ? 'All Types' : activityLabel(af).en}
              </button>
            )
          )}
        </div>
      </div>

      {/* Mistake Entries */}
      {filtered.length === 0 ? (
        <div className="silk-surface border border-[#D5A34A]/45 p-10 text-center space-y-3">
          <ChineseText
            zh={mistakes.length === 0 ? '尚无错题' : '此筛选无记录'}
            pinyin={mistakes.length === 0 ? 'Shàng wú cuòtí' : 'Cǐ shāixuǎn wú jìlù'}
            en={
              mistakes.length === 0
                ? 'Your Mistake Scroll is clean! Wrong practice answers will appear here for gentle review.'
                : 'No saved mistakes match this lesson or activity filter.'
            }
            size="md"
            tone="dark"
            align="center"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[#E5C17B] tabular-nums">
            Showing {filtered.length} saved item(s) · {unresolvedCount} awaiting review
          </p>

          {filtered.map((m) => {
            const label = activityLabel(m.activityType);
            const isRetrying = retryingId === m.id;
            const retryResult = retryFeedback[m.id];

            return (
              <article
                key={m.id}
                className={`silk-surface border p-5 md:p-6 space-y-4 transition-all ${
                  m.reviewed ? 'border-[#182D2B]/40 opacity-85' : 'border-[#D5A34A]/65'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#29231F]/12 pb-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="bg-[#182D2B] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E5C17B]">
                      {m.lessonId === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'}
                    </span>
                    <ChineseText
                      zh={label.zh}
                      pinyin={label.pinyin}
                      en={label.en}
                      size="xs"
                      tone="dark"
                      align="left"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    {m.reviewed && (
                      <span className="inline-flex items-center gap-1 bg-[#182D2B]/12 px-2.5 py-1 text-[11px] font-semibold text-[#182D2B]">
                        <Check className="h-3 w-3" /> Reviewed
                      </span>
                    )}
                    {m.audioZh && (
                      <button
                        type="button"
                        onClick={() => speakMandarin(m.audioZh!, muted)}
                        aria-label="Hear correct pronunciation"
                        className="border border-[#8F2028]/35 p-1.5 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Original Question */}
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#29231F]/55">
                    Question
                  </p>
                  <p className="text-sm font-medium text-[#29231F]">
                    <AnnotatedProse text={m.promptEn} tone="dark" />
                  </p>
                  {m.promptZh && m.promptPinyin && (
                    <ChineseText
                      zh={m.promptZh}
                      pinyin={m.promptPinyin}
                      size="md"
                      tone="dark"
                      align="left"
                    />
                  )}
                </div>

                {/* Your Answer vs Correct Answer */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="border border-[#8F2028]/35 bg-[#8F2028]/8 p-3.5 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8F2028]">
                      Your Answer
                    </p>
                    {m.yourAnswerZh && m.yourAnswerPinyin ? (
                      <ChineseText
                        zh={m.yourAnswerZh}
                        pinyin={m.yourAnswerPinyin}
                        en={m.yourAnswerEn}
                        size="sm"
                        tone="dark"
                        align="left"
                      />
                    ) : (
                      <p className="text-sm text-[#29231F]">{m.yourAnswerEn}</p>
                    )}
                  </div>

                  <div className="border border-[#182D2B]/35 bg-[#182D2B]/8 p-3.5 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#182D2B]">
                      Correct Answer
                    </p>
                    <ChineseText
                      zh={m.correctAnswerZh}
                      pinyin={m.correctAnswerPinyin}
                      en={m.correctAnswerEn}
                      size="sm"
                      tone="dark"
                      align="left"
                    />
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#29231F]/78">
                  <AnnotatedProse text={m.explanation} tone="dark" />
                </p>

                {/* Retry Controls */}
                {!m.reviewed && (
                  <div className="pt-1">
                    {!isRetrying ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRetryingId(m.id);
                          setRetryFeedback((prev) => {
                            const copy = { ...prev };
                            delete copy[m.id];
                            return copy;
                          });
                        }}
                        className="inline-flex items-center gap-2 border border-[#8F2028] bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Retry Question</span>
                      </button>
                    ) : (
                      <div className="space-y-3 border-t border-[#29231F]/15 pt-4">
                        <p className="text-xs font-semibold text-[#8F2028]">
                          Pick the correct answer to mark this mistake reviewed:
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {m.retryOptions.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleRetryPick(m, opt.id)}
                              className="border border-[#29231F]/22 bg-white/75 p-3 text-left transition-colors hover:border-[#8F2028]"
                            >
                              <ChineseText
                                zh={opt.zh}
                                pinyin={opt.pinyin}
                                en={opt.en}
                                size="xs"
                                tone="dark"
                                align="left"
                              />
                            </button>
                          ))}
                        </div>
                        {retryResult === 'wrong' && (
                          <p className="text-xs font-medium text-[#8F2028]">
                            Not quite yet — compare with the correct note above and try again.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

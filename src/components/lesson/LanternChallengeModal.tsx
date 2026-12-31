import React, { useMemo, useState } from 'react';
import { RotateCcw, Volume2, X } from 'lucide-react';
import { VocabItem } from '../../data/curriculum';
import { playChime, speakMandarin } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';

interface LanternChallengeModalProps {
  items: VocabItem[];
  lessonTitleZh: string;
  lessonTitlePinyin: string;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onClose: () => void;
}

export const LanternChallengeModal: React.FC<LanternChallengeModalProps> = ({
  items,
  lessonTitleZh,
  lessonTitlePinyin,
  accent = 'jade',
  muted,
  onClose,
}) => {
  const [roundSeed, setRoundSeed] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const { target, choices } = useMemo(() => {
    const safeItems = items.length >= 3 ? items : items;
    const tIndex = (roundSeed * 3 + 1) % safeItems.length;
    const targetItem = safeItems[tIndex];
    const distractors = safeItems
      .filter((i) => i.id !== targetItem.id)
      .slice(roundSeed % Math.max(1, safeItems.length - 2), (roundSeed % Math.max(1, safeItems.length - 2)) + 2);
    const pool = [targetItem, ...distractors];
    // Deterministic reorder based on roundSeed
    const ordered =
      roundSeed % 3 === 0
        ? [pool[1], pool[0], pool[2]].filter(Boolean)
        : roundSeed % 3 === 1
        ? [pool[2], pool[1], pool[0]].filter(Boolean)
        : pool;
    return { target: targetItem, choices: ordered };
  }, [items, roundSeed]);

  const isCorrect = pickedId !== null && pickedId === target.id;

  const handlePick = (id: string) => {
    if (pickedId !== null) return;
    setPickedId(id);
    const ok = id === target.id;
    playChime(ok ? 'correct' : 'wrong', muted);
    speakMandarin(target.hanzi.split('/')[0].trim(), muted);
  };

  const handleAnother = () => {
    playChime('select', muted);
    setPickedId(null);
    setRoundSeed((s) => s + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091312]/80 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Lantern Vocabulary Challenge"
    >
      <div className="silk-surface imperial-shadow animate-scene-arrive relative w-full max-w-xl border-2 border-[#D5A34A] p-6 md:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lantern challenge"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-[#29231F]/25 text-[#29231F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b border-[#29231F]/15 pb-4 pr-10">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8F2028] uppercase">
            Lantern Discovery
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <ChineseText
              zh="灯笼谜语"
              pinyin="Dēnglong míyǔ"
              en="Lantern Vocabulary Challenge"
              size="lg"
              tone="dark"
              align="left"
            />
          </div>
          <div className="mt-2">
            <ChineseText
              zh={lessonTitleZh}
              pinyin={lessonTitlePinyin}
              size="xs"
              tone="dark"
              align="left"
              pinyinClassName="text-[#8F5B1F]"
            />
          </div>
        </div>

        {/* Hanging Lantern Prompt */}
        <div className="mt-6 flex flex-col items-center gap-4 border border-[#D5A34A]/55 bg-[#182D2B] px-6 py-7 text-center text-[#F1E5CC]">
          <div className="animate-float-lantern flex h-20 w-20 items-center justify-center border-2 border-[#E5C17B] bg-[#8F2028] shadow-[0_0_28px_rgba(213,163,74,0.4)]">
            <ChineseText
              zh="灯"
              pinyin="dēng"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-3xl leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B] mt-0.5"
            />
          </div>

          <ChineseText
            zh={target.hanzi}
            pinyin={target.pinyin}
            size="xl"
            tone="light"
            align="center"
            zhClassName="text-3xl md:text-4xl leading-tight"
            pinyinClassName="text-sm md:text-base text-[#E5C17B] mt-1"
          />

          <button
            type="button"
            onClick={() => speakMandarin(target.hanzi.split('/')[0].trim(), muted)}
            className="inline-flex items-center gap-2 border border-[#E5C17B]/65 bg-[#10201E]/60 px-4 py-2 text-xs font-medium text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Listen</span>
          </button>
        </div>

        {/* Meaning Choices */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {choices.map((opt) => {
            const picked = pickedId === opt.id;
            const correct = opt.id === target.id;
            const revealed = pickedId !== null;

            let cls =
              'border-[#29231F]/22 bg-white/75 text-[#29231F] hover:border-[#8F2028]';
            if (revealed && correct) cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
            else if (revealed && picked && !correct)
              cls = 'border-[#8F2028] bg-[#8F2028]/15 text-[#29231F]';
            else if (revealed) cls = 'border-[#29231F]/12 bg-white/35 opacity-60 text-[#29231F]';

            return (
              <button
                key={opt.id}
                type="button"
                disabled={revealed}
                onClick={() => handlePick(opt.id)}
                className={`flex flex-col items-center gap-2 border p-4 text-center transition-all ${cls}`}
              >
                <VocabIllustration id={opt.id} accent={accent} />
                <span className="text-xs font-semibold leading-snug">{opt.english}</span>
                <span className="text-[10px] opacity-70">{opt.partOfSpeech}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback & Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#29231F]/15 pt-4">
          {pickedId !== null ? (
            <div className="space-y-1">
              <p
                className={`text-sm font-semibold ${
                  isCorrect ? 'text-[#182D2B]' : 'text-[#8F2028]'
                }`}
              >
                {isCorrect ? 'Lantern illuminated!' : 'Try lighting another lantern:'}
              </p>
              <ChineseText
                zh={target.exampleZh}
                pinyin={target.examplePinyin}
                en={target.exampleEn}
                size="xs"
                tone="dark"
                align="left"
              />
            </div>
          ) : (
            <p className="text-xs text-[#29231F]/70">
              Choose the meaning that matches this glowing lantern word.
            </p>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAnother}
              className="inline-flex items-center gap-1.5 border border-[#29231F]/28 bg-white/70 px-4 py-2 text-xs font-semibold text-[#29231F] hover:border-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Another Lantern</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
            >
              Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

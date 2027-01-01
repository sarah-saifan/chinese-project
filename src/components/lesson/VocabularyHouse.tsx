import React from 'react';
import { ArrowRight, Check, Volume2 } from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { VocabIllustration } from '../VocabIllustration';
import { TextbookVocabSection } from './TextbookArchiveSection';

interface VocabularyHouseProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  masteredVocab: string[];
  onToggleMastered: (id: string) => void;
  onGoDialogue: () => void;
}

export const VocabularyHouse: React.FC<VocabularyHouseProps> = ({
  lesson,
  muted,
  masteredVocab,
  onToggleMastered,
  onGoDialogue,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const masteredCount = lesson.vocabulary.filter((v) =>
    masteredVocab.includes(v.id)
  ).length;

  return (
    <div className="space-y-8">
      {/* Header Ribbon */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5A34A]/30 pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
              {lesson.numberLabel} · Illustrated Lexicon
            </p>
            <SourceBadge
              kind="additional"
              tone="light"
              label="Story Adaptation · Illustrated Core Lexicon"
            />
          </div>
          <div className="mt-2">
            <ChineseText
              as="h2"
              zh={isLesson6 ? '词汇铺' : '词汇屋'}
              pinyin={isLesson6 ? 'Cíhuì pù' : 'Cíhuì wū'}
              en={isLesson6 ? 'Vocabulary Shop' : 'Vocabulary House'}
              size="xl"
              tone="light"
              align="left"
              zhClassName="text-3xl md:text-4xl leading-none"
              pinyinClassName="text-sm text-[#E5C17B] mt-1"
              enClassName="font-display text-sm tracking-[0.12em] text-[#F1E5CC]/80 mt-0.5"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#E5C17B] tabular-nums">
          <span>
            {masteredCount} / {lesson.vocabulary.length} stamped mastered
          </span>
        </div>
      </div>

      {/* Illustrated Vocabulary Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {lesson.vocabulary.map((item) => {
          const isMastered = masteredVocab.includes(item.id);
          return (
            <article
              key={item.id}
              className="silk-surface group flex flex-col justify-between border border-[#D5A34A]/50 p-5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)] transition-[transform,border-color] duration-200 hover:border-[#E5C17B] hover:-translate-y-0.5 md:p-6"
            >
              <div className="flex items-start gap-4">
                <VocabIllustration
                  id={item.id}
                  accent={isLesson6 ? 'imperial' : 'jade'}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <ChineseText
                      zh={item.hanzi}
                      pinyin={item.pinyin}
                      en={item.english}
                      size="lg"
                      tone="dark"
                      align="left"
                      pinyinClassName="text-[#8F5B1F] font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => speakMandarin(item.hanzi.split('/')[0].trim(), muted)}
                      aria-label={`Play pronunciation for ${item.hanzi}`}
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
                        isLesson6
                          ? 'border-[#8F2028]/35 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                          : 'border-[#182D2B]/35 text-[#182D2B] hover:bg-[#182D2B] hover:text-[#F1E5CC]'
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-[#29231F]/50">
                    {item.partOfSpeech}
                  </p>
                </div>
              </div>

              {/* Example Sentence & Note */}
              <div className="mt-4 border-t border-[#29231F]/12 pt-4">
                <div className="flex items-start justify-between gap-3">
                  <ChineseText
                    zh={item.exampleZh}
                    pinyin={item.examplePinyin}
                    en={item.exampleEn}
                    size="sm"
                    tone="dark"
                    align="left"
                    zhClassName="text-base font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(item.exampleZh, muted)}
                    aria-label={`Play example sentence ${item.exampleZh}`}
                    className="mt-0.5 shrink-0 p-1.5 text-[#8F2028]/75 transition-colors hover:bg-[#8F2028]/10 hover:text-[#8F2028]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {item.note && (
                  <p className="mt-2.5 text-xs leading-relaxed text-[#8F5B1F]">
                    <AnnotatedProse
                      text={item.note}
                      tone="dark"
                      zhClassName="text-[#8F5B1F]"
                      pinyinClassName="text-[#8F2028]"
                    />
                  </p>
                )}

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMastered(item.id);
                      playChime('select', muted);
                    }}
                    className={`inline-flex items-center gap-1.5 border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      isMastered
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#29231F]/25 bg-white/55 text-[#29231F] hover:border-[#8F2028]'
                    }`}
                  >
                    {isMastered && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
                    <span>{isMastered ? 'Mastered' : 'Mark Mastered'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Original Textbook Vocabulary, Objectives & Warm-up */}
      <TextbookVocabSection
        lessonId={lesson.id}
        muted={muted}
        existingHanzi={new Set(lesson.vocabulary.map((v) => v.hanzi))}
        masteredVocab={masteredVocab}
        onToggleMastered={onToggleMastered}
      />

      {/* Continue to Dialogue Pavilion */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onGoDialogue}
          className={`inline-flex items-center gap-3 border border-[#E5C17B]/75 px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors ${
            isLesson6
              ? 'bg-[#8F2028] hover:bg-[#A92831]'
              : 'bg-[#182D2B] hover:bg-[#29231F]'
          }`}
        >
          <span>Continue to Dialogue</span>
          <ChineseText
            zh={isLesson6 ? '茶楼驿站' : '对话亭'}
            pinyin={isLesson6 ? 'Chálóu yìzhàn' : 'Duìhuà tíng'}
            size="xs"
            tone="inherit"
            align="left"
            zhClassName="text-sm leading-none"
            pinyinClassName="text-[9px] text-[#E5C17B]"
          />
          <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
        </button>
      </div>
    </div>
  );
};

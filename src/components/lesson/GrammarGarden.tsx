import React, { useState } from 'react';
import { ArrowRight, Check, Volume2 } from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { TextbookGrammarArchive } from './TextbookArchiveSection';

interface GrammarGardenProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  isCompleted?: boolean;
  onZoneComplete?: () => void;
  onGoPractice: () => void;
}

const PHONE_DIGITS = [
  { digit: '1', zh: '幺', pinyin: 'yāo', note: 'Special phone reading!' },
  { digit: '3', zh: '三', pinyin: 'sān' },
  { digit: '8', zh: '八', pinyin: 'bā' },
  { digit: '0', zh: '零', pinyin: 'líng' },
  { digit: '1', zh: '幺', pinyin: 'yāo', note: 'Special phone reading!' },
  { digit: '0', zh: '零', pinyin: 'líng' },
  { digit: '2', zh: '二', pinyin: 'èr' },
  { digit: '6', zh: '六', pinyin: 'liù' },
  { digit: '6', zh: '六', pinyin: 'liù' },
  { digit: '7', zh: '七', pinyin: 'qī', note: 'Distinguished from 1 (yāo)' },
  { digit: '8', zh: '八', pinyin: 'bā' },
];

export const GrammarGarden: React.FC<GrammarGardenProps> = ({
  lesson,
  muted,
  isCompleted = false,
  onZoneComplete,
  onGoPractice,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const [selectedDigitIdx, setSelectedDigitIdx] = useState<number>(0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D5A34A]/30 pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
            {lesson.numberLabel} · Study Pavilion
          </p>
          <div className="mt-2">
            <ChineseText
              as="h2"
              zh={isLesson6 ? '街心书阁' : '语法园'}
              pinyin={isLesson6 ? 'Jiēxīn shūgé' : 'Yǔfǎ yuán'}
              en={isLesson6 ? 'Grammar Study' : 'Grammar Garden'}
              size="xl"
              tone="light"
              align="left"
              zhClassName="text-3xl md:text-4xl leading-none"
              pinyinClassName="text-sm text-[#E5C17B] mt-1"
              enClassName="font-display text-sm tracking-[0.12em] text-[#F1E5CC]/80 mt-0.5"
            />
          </div>
        </div>

        {onZoneComplete && (
          <button
            type="button"
            onClick={() => {
              playChime('seal', muted);
              onZoneComplete();
            }}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold transition-colors ${
              isCompleted
                ? 'border-[#E5C17B] bg-[#182D2B] text-[#E5C17B]'
                : 'border-[#D5A34A]/55 bg-[#8F2028] text-[#F1E5CC] hover:bg-[#A92831]'
            }`}
          >
            {isCompleted && <Check className="h-3.5 w-3.5" />}
            <span>{isCompleted ? 'Grammar Studied' : 'Mark Grammar Studied'}</span>
          </button>
        )}
      </div>

      {/* Original Textbook Grammar & Reference Tables */}
      <TextbookGrammarArchive lessonId={lesson.id} muted={muted} />

      {/* Additional Learning Support Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D5A34A]/30 pt-6">
        <SourceBadge
          kind="additional"
          tone="light"
          label="Additional Learning Support · Visual Guides & Story Examples"
        />
      </div>

      {/* Lesson-Specific Visual Study Interactive */}
      {!isLesson6 ? (
        /* Lesson 5 Visual Date Order Pavilion */
        <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-6 md:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#182D2B] uppercase">
            Visual Comparison · Time Order Scroll
          </p>
          <p className="mt-1.5 text-sm text-[#29231F]/78">
            Mandarin dates move calmly from largest container to smallest:
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { zh: '年', pinyin: 'nián', en: 'Year', exZh: '2026年', exPinyin: 'èr líng èr liù nián' },
              { zh: '月', pinyin: 'yuè', en: 'Month', exZh: '十月', exPinyin: 'shí yuè' },
              { zh: '号 / 日', pinyin: 'hào / rì', en: 'Date', exZh: '十二号', exPinyin: 'shí’èr hào' },
              { zh: '星期', pinyin: 'xīngqī', en: 'Weekday', exZh: '星期日', exPinyin: 'xīngqīrì' },
            ].map((block, i) => (
              <div
                key={i}
                className="flex flex-col items-center border border-[#D5A34A]/50 bg-white/65 p-4 text-center"
              >
                <ChineseText
                  zh={block.zh}
                  pinyin={block.pinyin}
                  en={block.en}
                  size="lg"
                  tone="dark"
                  align="center"
                  pinyinClassName="text-[#8F5B1F]"
                />
                <ChineseText
                  zh={block.exZh}
                  pinyin={block.exPinyin}
                  size="xs"
                  tone="dark"
                  align="center"
                  className="mt-2.5 border-t border-[#D5A34A]/25 pt-2"
                  zhClassName="text-xs font-semibold text-[#29231F]/80"
                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Lesson 6 Interactive Phone Number Bar */
        <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
                Interactive Pronunciation · Digits Aloud
              </p>
              <p className="mt-1 text-sm text-[#29231F]/78">
                Click any digit below to hear how mobile numbers read “1” as “yāo”.
              </p>
            </div>
            <button
              type="button"
              onClick={() => speakMandarin('幺三八，零幺零二，六六七八', muted)}
              className="inline-flex items-center gap-2 border border-[#8F2028]/40 bg-white/60 px-4 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Play Full Number</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {PHONE_DIGITS.map((item, idx) => {
              const isOne = item.digit === '1';
              const isActive = selectedDigitIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedDigitIdx(idx);
                    playChime('select', muted);
                    speakMandarin(item.zh, muted);
                  }}
                  className={`flex min-w-[56px] flex-col items-center border px-2.5 py-2.5 transition-[transform,border-color,background-color] ${
                    isActive
                      ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] -translate-y-0.5'
                      : isOne
                      ? 'border-[#B96842] bg-[#F3DFC8] text-[#29231F] hover:border-[#8F2028]'
                      : 'border-[#29231F]/20 bg-white/65 text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  <span className="font-display text-lg font-bold tabular-nums leading-none">
                    {item.digit}
                  </span>
                  <ChineseText
                    zh={item.zh}
                    pinyin={item.pinyin}
                    size="xs"
                    tone="inherit"
                    align="center"
                    className="mt-1.5"
                    zhClassName="text-xs leading-none"
                    pinyinClassName={`text-[10px] ${
                      isActive ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {PHONE_DIGITS[selectedDigitIdx]?.note && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[#8F2028]">
              <span>{PHONE_DIGITS[selectedDigitIdx].digit} →</span>
              <ChineseText
                zh={PHONE_DIGITS[selectedDigitIdx].zh}
                pinyin={PHONE_DIGITS[selectedDigitIdx].pinyin}
                size="xs"
                tone="dark"
                align="center"
                zhClassName="text-xs font-bold text-[#8F2028] leading-none"
                pinyinClassName="text-[10px] text-[#8F5B1F]"
              />
              <span>
                · <AnnotatedProse text={PHONE_DIGITS[selectedDigitIdx].note} tone="dark" />
              </span>
            </div>
          )}
        </div>
      )}

      {/* Structured Grammar Scrolls */}
      <div className="grid gap-5 md:grid-cols-2">
        {lesson.grammar.map((point, idx) => (
          <article
            key={idx}
            className="silk-surface flex flex-col justify-between border border-[#D5A34A]/50 p-6 md:p-7"
          >
            <div>
              <ChineseText
                zh={point.pattern}
                pinyin={point.patternPinyin}
                size="md"
                tone="dark"
                align="left"
                zhClassName="text-lg text-[#8F2028]"
                pinyinClassName="text-xs text-[#8F5B1F]"
              />
              <h3 className="font-display mt-3 text-lg font-semibold text-[#29231F]">
                {point.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#29231F]/80">
                <AnnotatedProse text={point.explanation} tone="dark" />
              </p>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#29231F]/12 pt-4">
              {point.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 border border-[#D5A34A]/35 bg-white/60 p-3.5"
                >
                  <ChineseText
                    zh={ex.zh}
                    pinyin={ex.pinyin}
                    en={ex.en}
                    size="sm"
                    tone="dark"
                    align="left"
                    zhClassName="text-base font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(ex.zh, muted)}
                    aria-label={`Play example ${ex.zh}`}
                    className="shrink-0 p-1.5 text-[#8F2028] hover:bg-[#8F2028]/10"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Cultural Highlight */}
      <div className="lacquer-surface border border-[#D5A34A]/45 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <ChineseText
              zh={lesson.culturalHighlight.zh}
              pinyin={lesson.culturalHighlight.pinyin}
              size="xs"
              tone="light"
              align="left"
              zhClassName="text-sm text-[#E5C17B]"
              pinyinClassName="text-[11px] text-[#E5C17B]/85"
            />
            <h3 className="font-display mt-2 text-xl font-semibold text-[#F1E5CC]">
              {lesson.culturalHighlight.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#F1E5CC]/84">
              <AnnotatedProse text={lesson.culturalHighlight.body} tone="light" />
            </p>
          </div>

          <button
            type="button"
            onClick={onGoPractice}
            className="inline-flex items-center gap-3 border border-[#E5C17B]/75 bg-[#8F2028] px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap shrink-0"
          >
            <span>Enter Practice</span>
            <ChineseText
              zh={isLesson6 ? '夜市驿场' : '练习庭'}
              pinyin={isLesson6 ? 'Yèshì yìchǎng' : 'Liànxí tíng'}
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
    </div>
  );
};

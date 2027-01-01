import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  TEXTBOOK_CURRICULUM,
  TextbookDialogueSection,
} from '../../data/textbookCurriculum';
import { PracticeMistake } from '../../data/adventureState';
import { playChime, speakMandarin, speakSequence, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';

// ---------------------------------------------------------------------------
// 1. Original Textbook Vocabulary (used inside VocabularyHouse)
// ---------------------------------------------------------------------------

interface TextbookVocabSectionProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  existingHanzi: Set<string>;
  masteredVocab: string[];
  onToggleMastered: (id: string) => void;
}

export const TextbookVocabSection: React.FC<TextbookVocabSectionProps> = ({
  lessonId,
  muted,
  existingHanzi,
  masteredVocab,
  onToggleMastered,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const isLesson6 = lessonId === 'lesson-6';
  void existingHanzi;

  return (
    <section className="space-y-5 border-t border-[#D5A34A]/35 pt-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge kind="original" tone="light" label="Original Textbook · New HSK Course 1" />
          </div>
          <ChineseText
            as="h3"
            zh="课文生词表"
            pinyin="Kèwén shēngcí biǎo"
            en={`Textbook New Words · ${data.sourceLabel}`}
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>
      </div>

      {/* Objectives & Warm-up Bar */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="border border-[#D5A34A]/40 bg-[#10201E]/75 p-5">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E5C17B] uppercase">
            Lesson Objectives · Original Textbook
          </p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#F1E5CC]/88">
            {data.objectives.map((obj, idx) => (
              <li key={obj.id} className="flex gap-2.5">
                <span className="mt-0.5 font-semibold text-[#E5C17B] tabular-nums">
                  {idx + 1}.
                </span>
                <span>
                  <AnnotatedProse text={obj.en} tone="light" />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[#D5A34A]/40 bg-[#10201E]/75 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E5C17B] uppercase">
              Warm-Up · {data.warmup.instructionEn}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {data.warmup.items.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => speakMandarin(w.zh, muted)}
                className="flex flex-col items-start gap-1 border border-[#D5A34A]/35 bg-[#182D2B]/70 px-3 py-2.5 text-left transition-colors hover:border-[#E5C17B]"
              >
                <span className="text-[10px] font-semibold text-[#E5C17B]">{w.letter}</span>
                <ChineseText
                  zh={w.zh}
                  pinyin={w.pinyin}
                  en={w.en}
                  size="sm"
                  tone="light"
                  align="left"
                  zhClassName="text-sm leading-snug"
                  pinyinClassName="text-[10px] text-[#E5C17B]"
                  enClassName="text-[10px] text-[#F1E5CC]/72"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Textbook New Words Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.newWords.map((entry) => {
          const isMastered = masteredVocab.includes(entry.id);
          return (
            <article
              key={entry.id}
              className="silk-surface flex flex-col justify-between border border-[#D5A34A]/50 p-4 shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-[10px] font-semibold tracking-[0.12em] text-[#182D2B]/75 uppercase">
                    {entry.textRef} · {entry.partOfSpeech}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <ChineseText
                    zh={entry.hanzi}
                    pinyin={entry.pinyin}
                    en={entry.english}
                    size="md"
                    tone="dark"
                    align="left"
                    zhClassName="text-xl font-bold"
                    pinyinClassName="text-xs text-[#8F5B1F]"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(entry.hanzi, muted)}
                    aria-label={`Play pronunciation for ${entry.hanzi}`}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
                      isLesson6
                        ? 'border-[#8F2028]/35 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                        : 'border-[#182D2B]/35 text-[#182D2B] hover:bg-[#182D2B] hover:text-[#F1E5CC]'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {entry.exampleZh && entry.examplePinyin && (
                  <div className="mt-3 flex items-start justify-between gap-2 border-t border-[#29231F]/12 pt-3">
                    <ChineseText
                      zh={entry.exampleZh}
                      pinyin={entry.examplePinyin}
                      en={entry.exampleEn}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-xs font-medium"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-[10px] text-[#29231F]/70"
                    />
                    <button
                      type="button"
                      onClick={() => speakMandarin(entry.exampleZh!, muted)}
                      aria-label={`Play example sentence ${entry.exampleZh}`}
                      className="shrink-0 p-1 text-[#8F2028]/75 hover:bg-[#8F2028]/10"
                    >
                      <Volume2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onToggleMastered(entry.id);
                    playChime('select', muted);
                  }}
                  className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isMastered
                      ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                      : 'border-[#29231F]/25 bg-white/60 text-[#29231F] hover:border-[#8F2028]'
                  }`}
                >
                  {isMastered && <Check className="h-3 w-3 text-[#E5C17B]" />}
                  <span>{isMastered ? 'Mastered' : 'Mark Mastered'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

// ---------------------------------------------------------------------------
// 2. Original Textbook Texts 1–3 Reader (used inside DialoguePavilion)
// ---------------------------------------------------------------------------

interface TextbookTextsReaderProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  onZoneComplete?: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

export const TextbookTextsReader: React.FC<TextbookTextsReaderProps> = ({
  lessonId,
  muted,
  onZoneComplete,
  onMistake,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const [selectedTextIdx, setSelectedTextIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [revealedComp, setRevealedComp] = useState<Record<string, boolean>>({});
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelectedTextIdx(0);
    setActiveLineIdx(null);
    setListeningAnswers({});
    setRevealedComp({});
    return () => {
      if (cancelRef.current) cancelRef.current();
      stopSpeech();
    };
  }, [lessonId]);

  const currentText: TextbookDialogueSection | undefined = data.texts[selectedTextIdx];
  if (!currentText) return null;

  const handleTogglePlayAll = () => {
    if (activeLineIdx !== null) {
      if (cancelRef.current) cancelRef.current();
      stopSpeech();
      setActiveLineIdx(null);
      return;
    }
    const cancel = speakSequence(
      currentText.lines.map((l) => l.zh),
      muted,
      (idx) => {
        setActiveLineIdx(idx);
        if (idx === null) onZoneComplete?.();
      }
    );
    cancelRef.current = cancel || null;
  };

  const handleAnswerListening = (
    q: NonNullable<TextbookDialogueSection['listeningQuestions']>[number],
    chosenId: string
  ) => {
    if (listeningAnswers[q.id] || !q.options || !q.correctOptionId) return;
    setListeningAnswers((prev) => ({ ...prev, [q.id]: chosenId }));
    const isCorrect = chosenId === q.correctOptionId;
    playChime(isCorrect ? 'correct' : 'wrong', muted);
    const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
    const chosenOpt = q.options.find((o) => o.id === chosenId);
    if (!isCorrect && onMistake && correctOpt) {
      onMistake({
        lessonId,
        activityType: 'listening',
        promptZh: q.promptZh,
        promptPinyin: q.promptPinyin,
        promptEn: q.promptEn,
        yourAnswerZh: chosenOpt?.zh,
        yourAnswerPinyin: chosenOpt?.pinyin,
        yourAnswerEn: chosenOpt?.en ?? 'Incorrect choice',
        correctAnswerZh: correctOpt.zh,
        correctAnswerPinyin: correctOpt.pinyin,
        correctAnswerEn: correctOpt.en,
        retryOptions: q.options,
        correctOptionId: q.correctOptionId,
        explanation: `From ${currentText.label} (New HSK Course 1, Audio ${currentText.audioTrack}): the correct answer is ${correctOpt.zh} (${correctOpt.pinyin}, ${correctOpt.en}).`,
      });
    } else if (isCorrect) {
      onZoneComplete?.();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge kind="original" tone="light" label={data.sourceLabel} />
          <span className="border border-[#D5A34A]/35 bg-[#10201E]/75 px-2 py-0.5 text-[10px] font-medium text-[#E5C17B]">
            Audio Track {currentText.audioTrack}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 border border-[#D5A34A]/35 bg-[#10201E]/85 p-1">
            {data.texts.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (cancelRef.current) cancelRef.current();
                  stopSpeech();
                  setActiveLineIdx(null);
                  setSelectedTextIdx(idx);
                  playChime('select', muted);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedTextIdx === idx
                    ? 'bg-[#182D2B] text-[#E5C17B] border border-[#E5C17B]/50'
                    : 'text-[#F1E5CC]/75 hover:text-[#F1E5CC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleTogglePlayAll}
            className="inline-flex items-center gap-2 border border-[#E5C17B]/80 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap"
          >
            {activeLineIdx !== null ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                <span>Play {currentText.label}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Setting Card */}
      <div className="border border-[#D5A34A]/45 bg-[#10201E]/82 p-5 space-y-2.5">
        <ChineseText
          zh={currentText.settingZh}
          pinyin={currentText.settingPinyin}
          en={currentText.settingEn}
          size="md"
          tone="light"
          align="left"
          pinyinClassName="text-xs text-[#E5C17B]"
        />
        <p className="text-xs text-[#F1E5CC]/72">
          <span className="font-semibold text-[#E5C17B]">Instruction:</span>{' '}
          {currentText.instructionEn} · {currentText.roleplayInstructionEn}
        </p>
      </div>

      {/* Dialogue Lines */}
      <div className="space-y-3.5">
        {currentText.lines.map((line, idx) => {
          const isActive = activeLineIdx === idx;
          const isEven = idx % 2 === 0;
          return (
            <div
              key={line.id}
              className={`flex ${isEven ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`flex w-full max-w-2xl items-start gap-4 border p-4 transition-[border-color,background-color,box-shadow] md:p-5 ${
                  isActive
                    ? 'border-[#E5C17B] bg-[#F1E5CC] shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
                    : isEven
                    ? 'border-[#D5A34A]/45 bg-[#F1E5CC]/95'
                    : 'border-[#D5A34A]/45 bg-[#EDE0C6]/95'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ChineseText
                      zh={line.speakerZh}
                      pinyin={line.speakerPinyin}
                      en={line.speakerEn}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-xs font-bold text-[#8F2028]"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-[10px] text-[#29231F]/65"
                    />
                  </div>

                  <ChineseText
                    zh={line.zh}
                    pinyin={line.pinyin}
                    en={line.en}
                    size="lg"
                    tone="dark"
                    align="left"
                    pinyinClassName="text-[#8F5B1F] font-medium"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (cancelRef.current) cancelRef.current();
                    setActiveLineIdx(idx);
                    speakMandarin(line.zh, muted);
                  }}
                  aria-label={`Play line ${idx + 1}: ${line.zh}`}
                  className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
                    isActive
                      ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                      : 'border-[#8F2028]/35 bg-white/60 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                  }`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Listening Questions */}
      {currentText.listeningQuestions && currentText.listeningQuestions.length > 0 && (
        <div className="silk-surface border border-[#D5A34A]/55 p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#29231F]/12 pb-3">
            <div>
              <SourceBadge kind="original" label="Textbook Listening Check" />
              <p className="mt-1.5 text-xs text-[#29231F]/75">
                {currentText.instructionEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setListeningAnswers({})}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#29231F]/70 hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {currentText.listeningQuestions.map((q) => {
              const chosen = listeningAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="border border-[#29231F]/15 bg-white/65 p-4 space-y-3"
                >
                  {q.promptZh && q.promptPinyin ? (
                    <ChineseText
                      zh={q.promptZh}
                      pinyin={q.promptPinyin}
                      en={q.promptEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                  ) : (
                    <p className="text-sm font-semibold text-[#29231F]">{q.promptEn}</p>
                  )}

                  <div className="space-y-2">
                    {q.options?.map((opt) => {
                      const isPicked = chosen === opt.id;
                      const isRight = opt.id === q.correctOptionId;
                      let cls =
                        'border-[#29231F]/20 bg-white hover:border-[#8F2028] text-[#29231F]';
                      if (chosen && isRight) {
                        cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                      } else if (isPicked && !isRight) {
                        cls = 'border-[#8F2028] bg-[#8F2028]/12 text-[#8F2028]';
                      } else if (chosen) {
                        cls = 'border-[#29231F]/10 bg-white/45 opacity-60 text-[#29231F]';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(chosen)}
                          onClick={() => handleAnswerListening(q, opt.id)}
                          className={`flex w-full items-center justify-between gap-2 border px-3 py-2.5 text-left transition-colors ${cls}`}
                        >
                          <ChineseText
                            zh={opt.zh}
                            pinyin={opt.pinyin}
                            en={opt.en}
                            size="xs"
                            tone={chosen && isRight ? 'light' : 'dark'}
                            align="left"
                            zhClassName="text-sm font-semibold"
                          />
                          <span className="text-[11px] font-bold uppercase">
                            {opt.id}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Comprehension Questions */}
      {currentText.comprehensionQuestions && currentText.comprehensionQuestions.length > 0 && (
        <div className="silk-surface border border-[#D5A34A]/45 p-5 md:p-6 space-y-4">
          <SourceBadge kind="original" label="Answer According to the Text" />
          <div className="grid gap-3 md:grid-cols-2">
            {currentText.comprehensionQuestions.map((q) => {
              const open = Boolean(revealedComp[q.id]);
              return (
                <div
                  key={q.id}
                  className="border border-[#29231F]/15 bg-white/65 p-4 space-y-3"
                >
                  {q.promptZh && q.promptPinyin ? (
                    <ChineseText
                      zh={q.promptZh}
                      pinyin={q.promptPinyin}
                      en={q.promptEn}
                      size="sm"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                  ) : (
                    <p className="text-sm font-semibold text-[#29231F]">{q.promptEn}</p>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedComp((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex items-center gap-1.5 border border-[#182D2B]/35 bg-[#182D2B]/8 px-3 py-1.5 text-xs font-medium text-[#182D2B] hover:bg-[#182D2B] hover:text-[#F1E5CC]"
                  >
                    <span>{open ? 'Hide Model Answer' : 'Reveal Model Answer'}</span>
                    {open ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {open && q.answerZh && q.answerPinyin && (
                    <div className="flex items-start justify-between gap-2 border-t border-[#29231F]/12 pt-3">
                      <ChineseText
                        zh={q.answerZh}
                        pinyin={q.answerPinyin}
                        en={q.answerEn}
                        size="sm"
                        tone="dark"
                        align="left"
                        zhClassName="text-base font-semibold text-[#182D2B]"
                      />
                      <button
                        type="button"
                        onClick={() => speakMandarin(q.answerZh!, muted)}
                        aria-label={`Play answer ${q.answerZh}`}
                        className="shrink-0 p-1.5 text-[#8F2028] hover:bg-[#8F2028]/10"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Original Textbook Grammar & Reference Tables (used inside GrammarGarden)
// ---------------------------------------------------------------------------

interface TextbookGrammarArchiveProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
}

export const TextbookGrammarArchive: React.FC<TextbookGrammarArchiveProps> = ({
  lessonId,
  muted,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <SourceBadge kind="original" tone="light" label={`Original Textbook Grammar · ${data.sourceLabel}`} />
          <ChineseText
            as="h3"
            zh="课文语法注释"
            pinyin="Kèwén yǔfǎ zhùshì"
            en="Authoritative Language Points"
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {data.grammar.map((g) => (
          <article
            key={g.id}
            className="silk-surface flex flex-col justify-between border border-[#D5A34A]/55 p-5 md:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="border border-[#182D2B]/35 bg-[#182D2B]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#182D2B] uppercase">
                  Grammar {g.numberLabel}
                </span>
              </div>

              <ChineseText
                zh={g.titleZh}
                pinyin={g.titlePinyin}
                en={g.titleEn}
                size="md"
                tone="dark"
                align="left"
                zhClassName="text-lg font-bold text-[#8F2028]"
                pinyinClassName="text-[11px] text-[#8F5B1F]"
              />

              <div className="border border-[#182D2B]/25 bg-[#182D2B]/6 p-2.5">
                <ChineseText
                  zh={g.patternZh}
                  pinyin={g.patternPinyin}
                  size="xs"
                  tone="dark"
                  align="left"
                  zhClassName="text-xs font-semibold text-[#182D2B]"
                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                />
              </div>

              <p className="text-xs leading-relaxed text-[#29231F]/82">
                <AnnotatedProse text={g.ruleSummaryEn} tone="dark" />
              </p>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#29231F]/12 pt-4">
              {g.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-2 border border-[#D5A34A]/35 bg-white/65 p-3"
                >
                  <div className="space-y-1">
                    <ChineseText
                      zh={ex.zh}
                      pinyin={ex.pinyin}
                      en={ex.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                    />
                    {ex.note && (
                      <p className="text-[10px] font-medium text-[#182D2B]/75">
                        {ex.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(ex.zh, muted)}
                    aria-label={`Play example ${ex.zh}`}
                    className="shrink-0 p-1 text-[#8F2028] hover:bg-[#8F2028]/10"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Lesson 5 Reference Tables: 12 Months & 7 Weekdays */}
      {data.referenceTables && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="silk-surface border border-[#D5A34A]/50 p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#29231F]/12 pb-3">
              <ChineseText
                zh="十二个月"
                pinyin="Shí’èr gè yuè"
                en="12 Months · Click to Listen"
                size="sm"
                tone="dark"
                align="left"
                zhClassName="text-base font-bold text-[#182D2B]"
              />
              <SourceBadge kind="original" label="Reference Table" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {data.referenceTables.months.map((m) => (
                <button
                  key={m.zh}
                  type="button"
                  onClick={() => speakMandarin(m.zh, muted)}
                  className="flex flex-col items-center border border-[#D5A34A]/35 bg-white/70 px-2 py-2.5 text-center transition-colors hover:border-[#8F2028]"
                >
                  <ChineseText
                    zh={m.zh}
                    pinyin={m.pinyin}
                    en={m.en}
                    size="xs"
                    tone="dark"
                    align="center"
                    zhClassName="text-sm font-semibold"
                    pinyinClassName="text-[10px] text-[#8F5B1F]"
                    enClassName="text-[10px] text-[#29231F]/65"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="silk-surface border border-[#D5A34A]/50 p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#29231F]/12 pb-3">
              <ChineseText
                zh="一星期七天"
                pinyin="Yì xīngqī qī tiān"
                en="7 Days of the Week · Click to Listen"
                size="sm"
                tone="dark"
                align="left"
                zhClassName="text-base font-bold text-[#182D2B]"
              />
              <SourceBadge kind="original" label="Reference Table" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {data.referenceTables.weekdays.map((d) => (
                <button
                  key={d.zh}
                  type="button"
                  onClick={() => speakMandarin(d.zh.split('/')[0].trim(), muted)}
                  className="flex flex-col items-center border border-[#D5A34A]/35 bg-white/70 px-2.5 py-2.5 text-center transition-colors hover:border-[#8F2028]"
                >
                  <ChineseText
                    zh={d.zh}
                    pinyin={d.pinyin}
                    en={d.en}
                    size="xs"
                    tone="dark"
                    align="center"
                    zhClassName="text-sm font-semibold"
                    pinyinClassName="text-[10px] text-[#8F5B1F]"
                    enClassName="text-[10px] text-[#29231F]/65"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// 4. Comprehensive Exercises & Classroom Activities (PracticeCourtyard)
// ---------------------------------------------------------------------------

const BREAKFAST_OPTIONS = [
  { id: 'baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed bun' },
  { id: 'jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
  { id: 'miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
  { id: 'mifan', zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
  { id: 'niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
];

const L5_SKILL_CARDS = [
  { id: 'cook', zh: '做饭', pinyin: 'zuò fàn', en: 'cook' },
  { id: 'noodles', zh: '做面条儿', pinyin: 'zuò miàntiáor', en: 'make noodles' },
  { id: 'dumplings', zh: '做饺子', pinyin: 'zuò jiǎozi', en: 'make dumplings' },
  { id: 'dishes', zh: '做中国菜', pinyin: 'zuò Zhōngguó cài', en: 'cook Chinese dishes' },
];

const L6_CE_DIGITS = '213126975002'.split('');
const PHONE_READ: Record<string, { zh: string; py: string }> = {
  '0': { zh: '零', py: 'líng' },
  '1': { zh: '幺', py: 'yāo' },
  '2': { zh: '二', py: 'èr' },
  '3': { zh: '三', py: 'sān' },
  '5': { zh: '五', py: 'wǔ' },
  '6': { zh: '六', py: 'liù' },
  '7': { zh: '七', py: 'qī' },
  '9': { zh: '九', py: 'jiǔ' },
};

interface TextbookActivitiesPanelProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
}

export const TextbookActivitiesPanel: React.FC<TextbookActivitiesPanelProps> = ({
  lessonId,
  muted,
}) => {
  const data = TEXTBOOK_CURRICULUM[lessonId];
  const [skillAnswers, setSkillAnswers] = useState<Record<string, 'can' | 'cannot'>>({});
  const [breakfastPlan, setBreakfastPlan] = useState<{
    mon: string[];
    tue: string[];
    sat: string[];
  }>({
    mon: ['baozi', 'niunai'],
    tue: ['miantiaor'],
    sat: ['jiaozi', 'niunai'],
  });

  const toggleBreakfast = (day: 'mon' | 'tue' | 'sat', itemId: string) => {
    playChime('select', muted);
    setBreakfastPlan((prev) => {
      const list = prev[day];
      const next = list.includes(itemId)
        ? list.filter((i) => i !== itemId)
        : [...list, itemId];
      return { ...prev, [day]: next };
    });
  };

  const renderPlanSentence = (dayZh: string, dayPy: string, ids: string[]) => {
    const selected = BREAKFAST_OPTIONS.filter((o) => ids.includes(o.id));
    if (selected.length === 0) return null;
    const zhList = selected.map((o) => o.zh).join('和');
    const pyList = selected.map((o) => o.pinyin).join(' hé ');
    const fullZh = `${dayZh}早饭我想吃${zhList}。`;
    const fullPy = `${dayPy} zǎofàn wǒ xiǎng chī ${pyList}.`;
    return { fullZh, fullPy };
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <SourceBadge kind="original" tone="light" label="Original Textbook Exercises & Activities" />
          <h3 className="font-display text-lg font-semibold text-[#F1E5CC]">
            Comprehensive Exercises &amp; Classroom Activity
          </h3>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Comprehensive Exercises */}
        <div className="silk-surface border border-[#D5A34A]/50 p-5 space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#182D2B] uppercase">
            Comprehensive Exercises
          </p>
          <p className="text-xs leading-relaxed text-[#29231F]/80">
            {data.comprehensiveExercises.instructionEn}
          </p>

          {data.comprehensiveExercises.items.map((item) => (
            <div
              key={item.id}
              className="border border-[#D5A34A]/35 bg-white/65 p-4 space-y-2.5"
            >
              <p className="text-xs font-medium text-[#29231F]">{item.instructionEn}</p>

              {item.type === 'phone-read' && item.promptZh && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {L6_CE_DIGITS.map((d, idx) => {
                      const info = PHONE_READ[d];
                      const isOne = d === '1';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => speakMandarin(info.zh, muted)}
                          className={`flex min-w-[38px] flex-col items-center border px-1.5 py-1.5 transition-colors ${
                            isOne
                              ? 'border-[#B96842] bg-[#F3DFC8] hover:border-[#8F2028]'
                              : 'border-[#29231F]/20 bg-white hover:border-[#8F2028]'
                          }`}
                        >
                          <span className="font-display text-sm font-bold leading-none tabular-nums">
                            {d}
                          </span>
                          <ChineseText
                            zh={info.zh}
                            pinyin={info.py}
                            size="xs"
                            tone="dark"
                            align="center"
                            zhClassName="text-[10px] leading-none"
                            pinyinClassName="text-[9px] text-[#8F5B1F]"
                            className="mt-1"
                          />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakMandarin('二幺三幺，二六九七，五零零二', muted)
                    }
                    className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-[#8F2028]/8 px-3 py-1.5 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Play Textbook Number (2131-2697-5002)</span>
                  </button>
                </div>
              )}

              {item.type !== 'phone-read' && item.promptZh && item.promptPinyin && (
                <ChineseText
                  zh={item.promptZh}
                  pinyin={item.promptPinyin}
                  en={item.promptEn}
                  size="sm"
                  tone="dark"
                  align="left"
                  zhClassName="text-sm font-semibold"
                />
              )}
            </div>
          ))}
        </div>

        {/* Classroom Activity */}
        <div className="silk-surface border border-[#D5A34A]/50 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
              Classroom Activity · {data.classroomActivity.titleEn}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-[#29231F]/80">
            {data.classroomActivity.instructionEn}
          </p>

          {data.classroomActivity.kind === 'group-game' ? (
            <div className="space-y-2.5">
              {L5_SKILL_CARDS.map((card) => {
                const choice = skillAnswers[card.id];
                const respZh =
                  choice === 'cannot' ? `我不会${card.zh}。` : `我会${card.zh}。`;
                const respPy =
                  choice === 'cannot'
                    ? `Wǒ bú huì ${card.pinyin}.`
                    : `Wǒ huì ${card.pinyin}.`;
                return (
                  <div
                    key={card.id}
                    className="flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/35 bg-white/70 p-3"
                  >
                    <ChineseText
                      zh={`你会${card.zh}吗？`}
                      pinyin={`Nǐ huì ${card.pinyin} ma?`}
                      en={`Can you ${card.en}?`}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-semibold"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSkillAnswers((p) => ({ ...p, [card.id]: 'can' }));
                          speakMandarin(`我会${card.zh}。`, muted);
                        }}
                        className={`border px-2.5 py-1 text-[11px] font-medium ${
                          choice === 'can'
                            ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                            : 'border-[#29231F]/25 bg-white text-[#29231F]'
                        }`}
                      >
                        <ChineseText
                          zh="会"
                          pinyin="huì"
                          size="xs"
                          tone="inherit"
                          align="center"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[9px]"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSkillAnswers((p) => ({ ...p, [card.id]: 'cannot' }));
                          speakMandarin(`我不会${card.zh}。`, muted);
                        }}
                        className={`border px-2.5 py-1 text-[11px] font-medium ${
                          choice === 'cannot'
                            ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                            : 'border-[#29231F]/25 bg-white text-[#29231F]'
                        }`}
                      >
                        <ChineseText
                          zh="不会"
                          pinyin="bú huì"
                          size="xs"
                          tone="inherit"
                          align="center"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[9px]"
                        />
                      </button>
                    </div>
                    {choice && (
                      <div className="w-full border-t border-[#29231F]/10 pt-2">
                        <ChineseText
                          zh={respZh}
                          pinyin={respPy}
                          size="xs"
                          tone="dark"
                          align="left"
                          zhClassName="text-xs font-semibold text-[#182D2B]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Xiaoyu Example */}
              <div className="border border-[#182D2B]/25 bg-[#182D2B]/6 p-3">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#182D2B] uppercase">
                  Model Example · Xiaoyu
                </p>
                <ChineseText
                  zh="星期一我想吃包子和牛奶。"
                  pinyin="Xīngqīyī wǒ xiǎng chī bāozi hé niúnǎi."
                  en="On Monday I would like to have steamed buns and milk."
                  size="xs"
                  tone="dark"
                  align="left"
                  className="mt-1"
                  zhClassName="text-sm font-medium"
                />
              </div>

              {(
                [
                  { key: 'mon', zh: '星期一', py: 'Xīngqīyī', en: 'Monday' },
                  { key: 'tue', zh: '星期二', py: 'Xīngqī’èr', en: 'Tuesday' },
                  { key: 'sat', zh: '星期六', py: 'Xīngqīliù', en: 'Saturday' },
                ] as const
              ).map((day) => {
                const picked = breakfastPlan[day.key];
                const sent = renderPlanSentence(day.zh, day.py, picked);
                return (
                  <div
                    key={day.key}
                    className="border border-[#D5A34A]/35 bg-white/70 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <ChineseText
                        zh={day.zh}
                        pinyin={day.py}
                        en={day.en}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-sm font-bold text-[#8F2028]"
                      />
                      {sent && (
                        <button
                          type="button"
                          onClick={() => speakMandarin(sent.fullZh, muted)}
                          aria-label={`Play sentence for ${day.en}`}
                          className="p-1 text-[#8F2028] hover:bg-[#8F2028]/10"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BREAKFAST_OPTIONS.map((opt) => {
                        const active = picked.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleBreakfast(day.key, opt.id)}
                            className={`border px-2.5 py-1 transition-colors ${
                              active
                                ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                                : 'border-[#29231F]/20 bg-white text-[#29231F] hover:border-[#8F2028]'
                            }`}
                          >
                            <ChineseText
                              zh={opt.zh}
                              pinyin={opt.pinyin}
                              size="xs"
                              tone="inherit"
                              align="center"
                              zhClassName="text-xs leading-none"
                              pinyinClassName={`text-[9px] ${
                                active ? 'text-[#E5C17B]' : 'text-[#8F5B1F]'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    {sent && (
                      <ChineseText
                        zh={sent.fullZh}
                        pinyin={sent.fullPy}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-xs font-medium text-[#182D2B]"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

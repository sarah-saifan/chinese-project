import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Delete,
  Phone,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  DynamicExerciseItem,
  ExerciseDifficulty,
  generateDateExerciseSet,
  generatePhoneExerciseSet,
  generateSentenceExerciseSet,
  generateShoppingSituationSet,
} from '../../data/dynamicExercises';
import { PracticeMistake } from '../../data/adventureState';
import { playChime, speakMandarin } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';

type LabTab = 'dates' | 'phones' | 'sentences' | 'shopping';

interface DynamicPracticeLabProps {
  lessonId: 'lesson-5' | 'lesson-6';
  muted: boolean;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const PHONE_DIGIT_LABELS: Record<string, { zh: string; py: string }> = {
  '0': { zh: '零', py: 'líng' },
  '1': { zh: '幺', py: 'yāo' },
  '2': { zh: '二', py: 'èr' },
  '3': { zh: '三', py: 'sān' },
  '4': { zh: '四', py: 'sì' },
  '5': { zh: '五', py: 'wǔ' },
  '6': { zh: '六', py: 'liù' },
  '7': { zh: '七', py: 'qī' },
  '8': { zh: '八', py: 'bā' },
  '9': { zh: '九', py: 'jiǔ' },
};

export const DynamicPracticeLab: React.FC<DynamicPracticeLabProps> = ({
  lessonId,
  muted,
  onMistake,
}) => {
  const isLesson6 = lessonId === 'lesson-6';
  const defaultTab: LabTab = isLesson6 ? 'phones' : 'dates';
  const [activeTab, setActiveTab] = useState<LabTab>(defaultTab);
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('standard');
  const seenSignaturesRef = useRef<Set<string>>(new Set());
  const [generation, setGeneration] = useState(0);

  // Sync active tab when switching lessons
  React.useEffect(() => {
    setActiveTab(lessonId === 'lesson-6' ? 'phones' : 'dates');
    seenSignaturesRef.current = new Set();
    setGeneration((g) => g + 1);
  }, [lessonId]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [tileOrder, setTileOrder] = useState<string[]>([]);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [dialed, setDialed] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const items: DynamicExerciseItem[] = useMemo(() => {
    // `generation` triggers fresh non-repeating sets
    void generation;
    const seen = seenSignaturesRef.current;
    if (activeTab === 'dates') return generateDateExerciseSet(difficulty, 6, seen);
    if (activeTab === 'phones') return generatePhoneExerciseSet(difficulty, 5, seen);
    if (activeTab === 'shopping') return generateShoppingSituationSet(difficulty, 4, seen);
    return generateSentenceExerciseSet(lessonId, difficulty, 6, seen);
  }, [lessonId, activeTab, difficulty, generation]);

  const resetQuestionState = () => {
    setSelectedOption(null);
    setTileOrder([]);
    setPickedDay(null);
    setDialed('');
    setSubmitted(false);
    setIsCorrect(null);
  };

  const handleFreshSet = () => {
    playChime('select', muted);
    setGeneration((g) => g + 1);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const handleSwitchTab = (tab: LabTab) => {
    if (tab === activeTab) return;
    playChime('select', muted);
    setActiveTab(tab);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const handleSwitchDifficulty = (diff: ExerciseDifficulty) => {
    if (diff === difficulty) return;
    playChime('select', muted);
    setDifficulty(diff);
    setCurrentIdx(0);
    setScore(0);
    setAnsweredCount(0);
    resetQuestionState();
  };

  const current = items[currentIdx];
  const sessionDone = answeredCount >= items.length && submitted && currentIdx === items.length - 1;

  const recordResult = (
    ok: boolean,
    item: DynamicExerciseItem,
    userAnswer?: { zh?: string; pinyin?: string; en: string }
  ) => {
    setSubmitted(true);
    setIsCorrect(ok);
    setAnsweredCount((c) => c + 1);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', muted);
    } else {
      playChime('wrong', muted);
      const activityType = item.kind.startsWith('phone')
        ? 'listening'
        : item.kind === 'sentence-order' || item.kind === 'date-construct'
        ? 'sentence-builder'
        : 'missions';
      const fallbackOptions = [
        {
          id: 'correct',
          zh: item.answerZh,
          pinyin: item.answerPinyin,
          en: item.answerEn,
        },
        ...(userAnswer?.zh
          ? [
              {
                id: 'wrong-picked',
                zh: userAnswer.zh,
                pinyin: userAnswer.pinyin ?? '',
                en: userAnswer.en,
              },
            ]
          : []),
      ];
      onMistake?.({
        lessonId: item.lessonId,
        activityType,
        promptZh: item.promptZh,
        promptPinyin: item.promptPinyin,
        promptEn: item.promptEn,
        yourAnswerZh: userAnswer?.zh,
        yourAnswerPinyin: userAnswer?.pinyin,
        yourAnswerEn: userAnswer?.en ?? 'Incorrect response',
        correctAnswerZh: item.answerZh,
        correctAnswerPinyin: item.answerPinyin,
        correctAnswerEn: item.answerEn,
        retryOptions: item.options && item.options.length > 0 ? item.options : fallbackOptions,
        correctOptionId: item.correctOptionId ?? 'correct',
        explanation: item.explanation,
        audioZh: item.audioZh,
      });
    }
  };

  const handleSelectOption = (optId: string) => {
    if (!current || submitted) return;
    setSelectedOption(optId);
    const chosen = current.options?.find((o) => o.id === optId);
    recordResult(optId === current.correctOptionId, current, chosen);
  };

  const handlePickCalendarDay = (day: number) => {
    if (!current || !current.calendar || submitted) return;
    setPickedDay(day);
    recordResult(day === current.calendar.targetDay, current, {
      en: `${MONTH_NAMES[current.calendar.month]} ${day}, ${current.calendar.year}`,
    });
  };

  const handleTileToggle = (tileId: string) => {
    if (!current || submitted) return;
    playChime('select', muted);
    setTileOrder((prev) =>
      prev.includes(tileId) ? prev.filter((id) => id !== tileId) : [...prev, tileId]
    );
  };

  const handleCheckTiles = () => {
    if (!current || !current.correctTileOrder || submitted) return;
    const ok =
      tileOrder.length === current.correctTileOrder.length &&
      tileOrder.every((id, i) => id === current.correctTileOrder![i]);
    const pickedTiles = tileOrder
      .map((id) => current.tiles?.find((t) => t.id === id))
      .filter(Boolean);
    recordResult(ok, current, {
      zh: pickedTiles.map((t) => t!.zh).join(''),
      pinyin: pickedTiles.map((t) => t!.pinyin).join(' '),
      en: pickedTiles.map((t) => t!.en).join(' '),
    });
  };

  const handleDialDigit = (digit: string) => {
    if (!current || !current.phone || submitted) return;
    if (dialed.length >= current.phone.digits.length) return;
    playChime('select', muted);
    speakMandarin(PHONE_DIGIT_LABELS[digit].zh, muted);
    setDialed((d) => d + digit);
  };

  const handleCheckDial = () => {
    if (!current || !current.phone || submitted) return;
    recordResult(dialed === current.phone.digits, current, {
      zh: dialed,
      en: `Dialed: ${dialed}`,
    });
  };

  const handleNext = () => {
    if (currentIdx < items.length - 1) {
      playChime('select', muted);
      setCurrentIdx((i) => i + 1);
      resetQuestionState();
    }
  };

  const tabs: { id: LabTab; label: string; icon: React.FC<{ className?: string }> }[] =
    isLesson6
      ? [
          { id: 'phones', label: 'Dynamic Phone Lab', icon: Phone },
          { id: 'sentences', label: 'Sentence & Grammar', icon: Sparkles },
          { id: 'shopping', label: 'Shopping & Situations', icon: ShoppingBag },
        ]
      : [
          { id: 'dates', label: 'Dynamic Dates & Calendar', icon: Calendar },
          { id: 'sentences', label: 'Sentence & Grammar', icon: Sparkles },
        ];

  return (
    <section
      aria-label="Dynamic Exercise Studio"
      className="space-y-5 border border-[#D5A34A]/55 bg-[#10201E]/88 p-5 shadow-2xl md:p-7"
    >
      {/* Studio Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5A34A]/30 pb-5 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge
              kind="additional"
              tone="light"
              label="Dynamic Practice · Core Textbook Scope"
            />
            <span className="border border-[#9AD0C2]/40 bg-[#182D2B] px-2 py-0.5 text-[10px] font-medium text-[#E5F2EE] tabular-nums">
              Zero repeats · {seenSignaturesRef.current.size} unique generated
            </span>
          </div>
          <ChineseText
            as="h3"
            zh={isLesson6 ? '动态练习坊' : '动态历法坊'}
            pinyin={isLesson6 ? 'Dòngtài liànxí fāng' : 'Dòngtài lìfǎ fāng'}
            en={
              isLesson6
                ? 'Dynamic Exercise Studio · Phone, Grammar & Situations'
                : 'Dynamic Exercise Studio · Real Calendar Dates & Sentences'
            }
            size="lg"
            tone="light"
            align="left"
            zhClassName="text-2xl leading-none"
            pinyinClassName="text-xs text-[#E5C17B] mt-1"
            enClassName="text-xs text-[#F1E5CC]/80 mt-0.5"
          />
        </div>

        {/* Difficulty & Fresh Set */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-[#D5A34A]/35 bg-[#0C1715] p-1">
            {(['easy', 'standard', 'challenge'] as ExerciseDifficulty[]).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => handleSwitchDifficulty(diff)}
                className={`px-3 py-1 text-[11px] font-medium capitalize transition-colors ${
                  difficulty === diff
                    ? 'bg-[#8F2028] text-[#F1E5CC]'
                    : 'text-[#F1E5CC]/70 hover:text-[#F1E5CC]'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleFreshSet}
            className="inline-flex items-center gap-1.5 border border-[#E5C17B]/70 bg-[#182D2B] px-3.5 py-2 text-xs font-semibold text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Generate Fresh Set</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSwitchTab(tab.id)}
              className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                  : 'border-[#D5A34A]/35 bg-[#182D2B]/65 text-[#F1E5CC]/80 hover:border-[#E5C17B]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Exercise Card */}
      {current && (
        <div className="silk-surface border border-[#D5A34A]/60 p-5 md:p-7 space-y-5">
          {/* Card Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/12 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-[#182D2B]/35 bg-[#182D2B]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#182D2B] uppercase">
                {current.kindLabel}
              </span>
              <span className="text-[11px] text-[#29231F]/65">{current.sourceRef}</span>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#8F2028] tabular-nums">
              <span>
                Question {currentIdx + 1} / {items.length}
              </span>
              <span className="text-[#182D2B]">Score: {score}</span>
            </div>
          </div>

          {/* Prompt */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#29231F] md:text-base">
                <AnnotatedProse text={current.promptEn} tone="dark" />
              </p>
              {current.promptZh && (
                <ChineseText
                  zh={current.promptZh}
                  pinyin={current.promptPinyin ?? ''}
                  size="lg"
                  tone="dark"
                  align="left"
                  zhClassName="text-xl md:text-2xl font-bold text-[#182D2B]"
                  pinyinClassName="text-xs text-[#8F5B1F]"
                />
              )}
            </div>

            {current.audioZh && (
              <button
                type="button"
                onClick={() => speakMandarin(current.audioZh!, muted)}
                className="inline-flex shrink-0 items-center gap-1.5 border border-[#8F2028]/40 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
              >
                <Volume2 className="h-4 w-4" />
                <span>Listen</span>
              </button>
            )}
          </div>

          {/* Interaction 1: Multiple-Choice Options */}
          {current.options && (
            <div className="grid gap-3 md:grid-cols-2">
              {current.options.map((opt) => {
                const picked = selectedOption === opt.id;
                const right = opt.id === current.correctOptionId;
                let cls =
                  'border-[#29231F]/20 bg-white/75 hover:border-[#8F2028] text-[#29231F]';
                if (submitted && right) {
                  cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                } else if (submitted && picked && !right) {
                  cls = 'border-[#8F2028] bg-[#8F2028]/12 text-[#8F2028]';
                } else if (submitted) {
                  cls = 'border-[#29231F]/10 bg-white/40 opacity-60 text-[#29231F]';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitted}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`flex items-start justify-between gap-3 border p-4 text-left transition-colors ${cls}`}
                  >
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={opt.en}
                      size="sm"
                      tone={submitted && right ? 'light' : 'dark'}
                      align="left"
                      zhClassName="text-base font-semibold"
                    />
                    {submitted && right && <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />}
                    {submitted && picked && !right && <X className="h-4 w-4 shrink-0 text-[#8F2028]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Interaction 2: Clickable Month Calendar Picker */}
          {current.calendar && (
            <div className="max-w-md space-y-3 border border-[#D5A34A]/45 bg-white/80 p-4">
              <div className="flex items-center justify-between border-b border-[#29231F]/12 pb-2">
                <span className="font-display text-sm font-bold text-[#182D2B]">
                  {MONTH_NAMES[current.calendar.month]} {current.calendar.year}
                </span>
                <span className="text-[11px] text-[#8F5B1F] tabular-nums">
                  {current.calendar.daysInMonth} days
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[#29231F]/60">
                {WEEKDAY_HEADERS.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: current.calendar.firstWeekdaySun0 }).map((_, i) => (
                  <span key={`pad-${i}`} className="h-9" />
                ))}
                {Array.from({ length: current.calendar.daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const isTarget = day === current.calendar!.targetDay;
                  const isPicked = pickedDay === day;
                  let cls =
                    'border-[#29231F]/15 bg-white text-[#29231F] hover:border-[#8F2028]';
                  if (submitted && isTarget) {
                    cls = 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B] font-bold';
                  } else if (submitted && isPicked && !isTarget) {
                    cls = 'border-[#8F2028] bg-[#8F2028]/20 text-[#8F2028] font-bold';
                  }
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={submitted}
                      onClick={() => handlePickCalendarDay(day)}
                      className={`h-9 border text-xs tabular-nums transition-colors ${cls}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interaction 3: Clickable Tile Ordering (Date or Sentence) */}
          {current.tiles && current.correctTileOrder && (
            <div className="space-y-4">
              <div className="min-h-[68px] border-2 border-dashed border-[#D5A34A]/65 bg-white/75 p-3">
                <p className="mb-2 text-[10px] font-semibold tracking-[0.1em] text-[#29231F]/55 uppercase">
                  Your Sequence (click tiles to add/remove)
                </p>
                <div className="flex flex-wrap gap-2">
                  {tileOrder.length === 0 ? (
                    <span className="text-xs text-[#29231F]/45">
                      Tap the tiles below in the correct order…
                    </span>
                  ) : (
                    tileOrder.map((id) => {
                      const tile = current.tiles!.find((t) => t.id === id);
                      if (!tile) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={submitted}
                          onClick={() => handleTileToggle(id)}
                          className="border border-[#182D2B] bg-[#182D2B] px-3 py-2 text-[#F1E5CC]"
                        >
                          <ChineseText
                            zh={tile.zh}
                            pinyin={tile.pinyin}
                            en={tile.en}
                            size="xs"
                            tone="light"
                            align="center"
                            zhClassName="text-sm font-semibold"
                            pinyinClassName="text-[10px] text-[#E5C17B]"
                          />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {current.tiles.map((tile) => {
                  const used = tileOrder.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={submitted || used}
                      onClick={() => handleTileToggle(tile.id)}
                      className={`border px-3.5 py-2.5 transition-colors ${
                        used
                          ? 'border-[#29231F]/10 bg-white/35 opacity-35'
                          : 'border-[#D5A34A]/60 bg-white hover:border-[#8F2028]'
                      }`}
                    >
                      <ChineseText
                        zh={tile.zh}
                        pinyin={tile.pinyin}
                        en={tile.en}
                        size="xs"
                        tone="dark"
                        align="center"
                        zhClassName="text-base font-semibold"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                      />
                    </button>
                  );
                })}
              </div>

              {!submitted && (
                <button
                  type="button"
                  disabled={tileOrder.length !== current.correctTileOrder.length}
                  onClick={handleCheckTiles}
                  className="inline-flex items-center gap-2 border border-[#182D2B] bg-[#182D2B] px-5 py-2.5 text-xs font-semibold text-[#F1E5CC] disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Check Order</span>
                </button>
              )}
            </div>
          )}

          {/* Interaction 4: Interactive Phone Keypad Dialer */}
          {current.phone && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3 border border-[#D5A34A]/45 bg-white/80 p-4">
                <div className="flex items-center justify-between border border-[#182D2B]/25 bg-[#10201E] px-4 py-3 text-[#E5C17B]">
                  <span className="font-display text-lg font-bold tracking-[0.14em] tabular-nums">
                    {dialed || '— — —'}
                  </span>
                  <span className="text-[10px] text-[#F1E5CC]/70 tabular-nums">
                    {dialed.length} / {current.phone.digits.length}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {KEYPAD_DIGITS.map((d) => {
                    const info = PHONE_DIGIT_LABELS[d];
                    const isOne = d === '1';
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={submitted}
                        onClick={() => handleDialDigit(d)}
                        className={`flex flex-col items-center border py-2 transition-colors ${
                          isOne
                            ? 'border-[#B96842] bg-[#F3DFC8] hover:border-[#8F2028]'
                            : 'border-[#29231F]/20 bg-white hover:border-[#8F2028]'
                        }`}
                      >
                        <span className="font-display text-base font-bold leading-none tabular-nums">
                          {d}
                        </span>
                        <ChineseText
                          zh={info.zh}
                          pinyin={info.py}
                          size="xs"
                          tone="dark"
                          align="center"
                          className="mt-1"
                          zhClassName="text-[11px] leading-none"
                          pinyinClassName="text-[9px] text-[#8F5B1F]"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitted || dialed.length === 0}
                    onClick={() => setDialed((s) => s.slice(0, -1))}
                    className="inline-flex items-center gap-1 border border-[#29231F]/25 bg-white px-3 py-2 text-xs font-medium text-[#29231F] disabled:opacity-40"
                  >
                    <Delete className="h-3.5 w-3.5" />
                    <span>Backspace</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitted || dialed.length !== current.phone.digits.length}
                    onClick={handleCheckDial}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5 text-[#E5C17B]" />
                    <span>Dial &amp; Check</span>
                  </button>
                </div>
              </div>

              {current.phone.ordinaryContrastNote && (
                <div className="flex flex-col justify-center gap-2 border border-[#182D2B]/25 bg-[#182D2B]/6 p-4 text-xs leading-relaxed text-[#29231F]/85">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-[#182D2B] uppercase">
                    Key Rule · Ordinary Counting vs. Phone Number
                  </p>
                  <p>
                    <AnnotatedProse
                      text={current.phone.ordinaryContrastNote}
                      tone="dark"
                    />
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Feedback & Explanation */}
          {submitted && (
            <div
              className={`space-y-3 border-t pt-4 ${
                isCorrect ? 'border-[#182D2B]/25' : 'border-[#8F2028]/30'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p
                    className={`text-sm font-bold ${
                      isCorrect ? 'text-[#182D2B]' : 'text-[#8F2028]'
                    }`}
                  >
                    {isCorrect ? 'Correct!' : 'Review this item (added to Mistake Review):'}
                  </p>
                  <ChineseText
                    zh={current.answerZh}
                    pinyin={current.answerPinyin}
                    en={current.answerEn}
                    size="sm"
                    tone="dark"
                    align="left"
                    zhClassName="text-base font-bold text-[#182D2B]"
                  />
                  <p className="text-xs leading-relaxed text-[#29231F]/80">
                    <AnnotatedProse text={current.explanation} tone="dark" />
                  </p>
                </div>

                {sessionDone ? (
                  <button
                    type="button"
                    onClick={handleFreshSet}
                    className="inline-flex shrink-0 items-center gap-2 bg-[#182D2B] px-5 py-2.5 text-xs font-semibold text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      Set Complete ({score}/{items.length}) · Generate Fresh Set
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex shrink-0 items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                  >
                    <span>Next Exercise</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

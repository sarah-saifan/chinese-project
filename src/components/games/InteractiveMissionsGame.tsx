import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Delete,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  UtensilsCrossed,
  Volume2,
  X,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  MissionStep,
  computeStars,
  formatChineseDate,
  formatChineseDay,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface InteractiveMissionsGameProps {
  missions: MissionStep[];
  lessonId?: LessonId;
  startMissionIndex?: number;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type MissionMode = 'challenge' | 'study';

interface MissionOutcomeRecord {
  missionId: string;
  ok: boolean;
  attemptedZh?: string;
  attemptedPinyin?: string;
  attemptedEn: string;
}

const CAL_MONTHS = [
  { val: 5, zh: '五月', py: 'wǔ yuè', en: 'May' },
  { val: 9, zh: '九月', py: 'jiǔ yuè', en: 'September' },
  { val: 10, zh: '十月', py: 'shí yuè', en: 'October' },
  { val: 11, zh: '十一月', py: 'shíyī yuè', en: 'November' },
  { val: 12, zh: '十二月', py: 'shí’èr yuè', en: 'December' },
];

const CAL_DAYS = [8, 10, 12, 15, 18, 20, 22, 24];

const WEEKDAY_BOARD: {
  id: string;
  zh: string;
  py: string;
  en: string;
  shortEn: string;
  restSentenceZh: string;
  restSentencePy: string;
}[] = [
  {
    id: 'mon',
    zh: '星期一',
    py: 'xīngqīyī',
    en: 'Monday',
    shortEn: 'Mon',
    restSentenceZh: '今天星期一，我休息。',
    restSentencePy: 'Jīntiān xīngqīyī, wǒ xiūxi.',
  },
  {
    id: 'tue',
    zh: '星期二',
    py: 'xīngqī’èr',
    en: 'Tuesday',
    shortEn: 'Tue',
    restSentenceZh: '今天星期二，我休息。',
    restSentencePy: 'Jīntiān xīngqī’èr, wǒ xiūxi.',
  },
  {
    id: 'wed',
    zh: '星期三',
    py: 'xīngqīsān',
    en: 'Wednesday',
    shortEn: 'Wed',
    restSentenceZh: '今天星期三，我休息。',
    restSentencePy: 'Jīntiān xīngqīsān, wǒ xiūxi.',
  },
  {
    id: 'thu',
    zh: '星期四',
    py: 'xīngqīsì',
    en: 'Thursday',
    shortEn: 'Thu',
    restSentenceZh: '今天星期四，我休息。',
    restSentencePy: 'Jīntiān xīngqīsì, wǒ xiūxi.',
  },
  {
    id: 'fri',
    zh: '星期五',
    py: 'xīngqīwǔ',
    en: 'Friday',
    shortEn: 'Fri',
    restSentenceZh: '今天星期五，我休息。',
    restSentencePy: 'Jīntiān xīngqīwǔ, wǒ xiūxi.',
  },
  {
    id: 'sat',
    zh: '星期六',
    py: 'xīngqīliù',
    en: 'Saturday',
    shortEn: 'Sat',
    restSentenceZh: '今天星期六，我休息。',
    restSentencePy: 'Jīntiān xīngqīliù, wǒ xiūxi.',
  },
  {
    id: 'sun',
    zh: '星期日 / 星期天',
    py: 'xīngqīrì / xīngqītiān',
    en: 'Sunday',
    shortEn: 'Sun',
    restSentenceZh: '今天星期日，我休息。',
    restSentencePy: 'Jīntiān xīngqīrì, wǒ xiūxi.',
  },
];

const DIGIT_ZH: Record<string, { zh: string; py: string }> = {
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

function resolveMissionMechanic(mission?: MissionStep) {
  if (!mission) return 'conversation-reply' as const;
  if (mission.mechanic) return mission.mechanic;
  if (mission.id === 'm5-calendar') return 'calendar-pin' as const;
  if (mission.id === 'm5-weekday') return 'weekday-board' as const;
  if (mission.id === 'm6-phone') return 'phone-dial' as const;
  if (mission.mode === 'pick-items') return 'tray-gather' as const;
  return 'conversation-reply' as const;
}

export const InteractiveMissionsGame: React.FC<InteractiveMissionsGameProps> = ({
  missions,
  lessonId = 'lesson-5',
  startMissionIndex = 0,
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const [mode, setMode] = useState<MissionMode>('challenge');
  const [hasStarted, setHasStarted] = useState(false);

  const initialIdx = Math.min(startMissionIndex, Math.max(0, missions.length - 1));
  const [mIdx, setMIdx] = useState(initialIdx);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [selectedWeekdayId, setSelectedWeekdayId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<null | boolean>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [outcomes, setOutcomes] = useState<Record<string, MissionOutcomeRecord>>({});

  // Bespoke interactive props for Calendar & Phone missions
  const [calMonth, setCalMonth] = useState<number | null>(null);
  const [calDay, setCalDay] = useState<number | null>(null);
  const [dialed, setDialed] = useState('');
  const [lastAttempt, setLastAttempt] = useState<{
    zh?: string;
    pinyin?: string;
    en: string;
  } | null>(null);

  const completedRunRef = useRef(false);
  const recordedMistakeIdsRef = useRef<Set<string>>(new Set());
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const missionsSignature = useMemo(
    () => `${lessonId}::${startMissionIndex}::${missions.map((m) => m.id).join('|')}`,
    [lessonId, missions, startMissionIndex]
  );
  const prevSignatureRef = useRef(missionsSignature);

  const resetMissionWorkspace = useCallback(() => {
    setPickedIds([]);
    setSelectedWeekdayId(null);
    setSubmitted(null);
    setLastAttempt(null);
    setHintLevel(0);
    setCalMonth(null);
    setCalDay(null);
    setDialed('');
  }, []);

  const resetSession = useCallback(
    (options?: {
      nextMode?: MissionMode;
      enterGame?: boolean;
      showIntro?: boolean;
    }) => {
      stopSpeech();
      completedRunRef.current = false;
      recordedMistakeIdsRef.current.clear();

      if (options?.nextMode) {
        setMode(options.nextMode);
      }
      if (options?.enterGame) {
        setHasStarted(true);
      } else if (options?.showIntro) {
        setHasStarted(false);
      }

      setMIdx(Math.min(startMissionIndex, Math.max(0, missions.length - 1)));
      resetMissionWorkspace();
      setScore(0);
      setOutcomes({});
      setDone(false);
    },
    [missions.length, resetMissionWorkspace, startMissionIndex]
  );

  useEffect(() => {
    if (prevSignatureRef.current === missionsSignature) return;
    prevSignatureRef.current = missionsSignature;
    resetSession({ showIntro: true });
  }, [missionsSignature, resetSession]);

  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const mission = missions[mIdx];
  const world = LESSON_WORLDS[lessonId];
  const guide =
    mission?.speakerKey === 'a'
      ? world.characters[0]
      : mission?.speakerKey === 'b'
      ? world.characters[1]
      : world.characters[1];

  const mechanic = resolveMissionMechanic(mission);

  const emitMissionMistake = (
    wrongIds: string[],
    customWrong?: { zh?: string; pinyin?: string; en?: string }
  ) => {
    if (mode !== 'challenge' || !onMistake || !mission) return;
    if (recordedMistakeIdsRef.current.has(mission.id)) return;
    recordedMistakeIdsRef.current.add(mission.id);

    const wrongItems = mission.items.filter((i) => wrongIds.includes(i.id));
    const rightItems = mission.items.filter((i) => mission.correctIds.includes(i.id));
    const rightJoinedZh = rightItems.map((i) => i.zh).join(' · ');
    const rightJoinedPy = rightItems.map((i) => i.pinyin).join(' · ');
    const rightJoinedEn = rightItems.map((i) => i.en).join(' & ');

    const retryOptions =
      mission.mode === 'pick-one'
        ? mission.items.map((i) => ({
            id: i.id,
            zh: i.zh,
            pinyin: i.pinyin,
            en: i.en,
          }))
        : [
            {
              id: 'correct-set',
              zh: rightJoinedZh,
              pinyin: rightJoinedPy,
              en: rightJoinedEn,
            },
            {
              id: 'wrong-set',
              zh: wrongItems.map((i) => i.zh).join(' · ') || mission.items[2].zh,
              pinyin:
                wrongItems.map((i) => i.pinyin).join(' · ') || mission.items[2].pinyin,
              en:
                wrongItems.map((i) => i.en).join(' & ') || mission.items[2].en,
            },
            {
              id: 'alt-set',
              zh: `${mission.items[0].zh} · ${mission.items[3]?.zh || mission.items[2].zh}`,
              pinyin: `${mission.items[0].pinyin} · ${mission.items[3]?.pinyin || mission.items[2].pinyin}`,
              en: `${mission.items[0].en} & ${mission.items[3]?.en || mission.items[2].en}`,
            },
          ];

    const feedbackNote =
      mission.feedbackExpressions && mission.feedbackExpressions.length > 0
        ? `${mission.wrongFeedbackEn} (${mission.feedbackExpressions
            .map((e) => `${e.zh} · ${e.pinyin}`)
            .join(', ')})`
        : mission.wrongFeedbackEn;

    onMistake({
      lessonId,
      activityType: 'missions',
      promptZh: mission.promptZh,
      promptPinyin: mission.promptPinyin,
      promptEn: mission.promptEn,
      yourAnswerZh: customWrong?.zh ?? wrongItems.map((i) => i.zh).join(' · '),
      yourAnswerPinyin: customWrong?.pinyin ?? wrongItems.map((i) => i.pinyin).join(' · '),
      yourAnswerEn:
        customWrong?.en ||
        wrongItems.map((i) => i.en).join(' & ') ||
        'Incorrect choice',
      correctAnswerZh: rightJoinedZh,
      correctAnswerPinyin: rightJoinedPy,
      correctAnswerEn: rightJoinedEn,
      retryOptions,
      correctOptionId: mission.mode === 'pick-one' ? mission.correctIds[0] : 'correct-set',
      explanation: feedbackNote,
      audioZh: mission.audioZh,
    });
  };

  const recordOutcome = (
    ok: boolean,
    attempt: { zh?: string; pinyin?: string; en: string }
  ) => {
    if (!mission) return;
    setOutcomes((prev) => ({
      ...prev,
      [mission.id]: {
        missionId: mission.id,
        ok,
        attemptedZh: attempt.zh,
        attemptedPinyin: attempt.pinyin,
        attemptedEn: attempt.en,
      },
    }));
  };

  const handleToggleItem = (id: string, zh: string) => {
    if (submitted !== null || !mission) return;
    playChime('select', mutedRef.current);

    if (mission.mode === 'pick-one') {
      const ok = mission.correctIds.includes(id);
      const item = mission.items.find((i) => i.id === id);
      const reaction = mission.reactionByOptionId?.[id];
      const attempt = item
        ? { zh: item.zh, pinyin: item.pinyin, en: item.en }
        : { en: 'Selected response' };

      setPickedIds([id]);
      setLastAttempt(attempt);
      setSubmitted(ok);
      recordOutcome(ok, attempt);

      if (reaction) {
        speakMandarin(reaction.zh, mutedRef.current);
      } else {
        speakMandarin(zh, mutedRef.current);
      }

      if (ok) {
        setScore((s) => s + 1);
        playChime('correct', mutedRef.current);
      } else {
        playChime('wrong', mutedRef.current);
        emitMissionMistake([id]);
      }
    } else {
      speakMandarin(zh, mutedRef.current);
      setPickedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  };

  const handleConfirmMulti = () => {
    if (!mission || submitted !== null || pickedIds.length === 0) return;
    const ok =
      pickedIds.length === mission.correctIds.length &&
      pickedIds.every((id) => mission.correctIds.includes(id));
    const pickedItems = mission.items.filter((i) => pickedIds.includes(i.id));
    const attempt = {
      zh: pickedItems.map((i) => i.zh).join(' · ') || undefined,
      pinyin: pickedItems.map((i) => i.pinyin).join(' · ') || undefined,
      en: pickedItems.map((i) => i.en).join(' & ') || 'No items selected',
    };
    setLastAttempt(attempt);
    setSubmitted(ok);
    recordOutcome(ok, attempt);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', mutedRef.current);
      speakMandarin(pickedItems.map((i) => i.zh).join('，'), mutedRef.current);
    } else {
      playChime('wrong', mutedRef.current);
      emitMissionMistake(pickedIds);
    }
  };

  const handleConfirmCalendar = () => {
    if (!mission || submitted !== null || calMonth === null || calDay === null) return;
    const ok = calMonth === 10 && calDay === 12;
    const pickedDate = formatChineseDate(calMonth, calDay);
    const attempt = {
      zh: pickedDate.zh,
      pinyin: pickedDate.pinyin,
      en: pickedDate.en,
    };
    setLastAttempt(attempt);
    setSubmitted(ok);
    recordOutcome(ok, attempt);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', mutedRef.current);
      speakMandarin(pickedDate.zh, mutedRef.current);
    } else {
      playChime('wrong', mutedRef.current);
      emitMissionMistake(['o2'], attempt);
    }
  };

  const handleConfirmWeekday = () => {
    if (!mission || submitted !== null || !selectedWeekdayId) return;
    const chosen = WEEKDAY_BOARD.find((d) => d.id === selectedWeekdayId);
    if (!chosen) return;
    const ok = chosen.id === 'sun';
    const attempt = {
      zh: chosen.zh,
      pinyin: chosen.py,
      en: chosen.en,
    };
    setLastAttempt(attempt);
    setSubmitted(ok);
    recordOutcome(ok, attempt);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', mutedRef.current);
      speakMandarin(chosen.restSentenceZh, mutedRef.current);
    } else {
      playChime('wrong', mutedRef.current);
      emitMissionMistake([chosen.id === 'mon' ? 'o3' : 'o2'], attempt);
    }
  };

  const handleConfirmPhone = () => {
    if (!mission || submitted !== null || !dialed) return;
    const ok = dialed === '1380102';
    const dialedZh = dialed
      .split('')
      .map((d) => DIGIT_ZH[d]?.zh ?? d)
      .join('');
    const dialedPy = dialed
      .split('')
      .map((d) => DIGIT_ZH[d]?.py ?? d)
      .join(' ');
    const formattedDigits =
      dialed.length > 3 ? `${dialed.slice(0, 3)}-${dialed.slice(3)}` : dialed;
    const attempt = {
      zh: dialedZh,
      pinyin: dialedPy,
      en: `Dialed ${formattedDigits}`,
    };
    setLastAttempt(attempt);
    setSubmitted(ok);
    recordOutcome(ok, attempt);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', mutedRef.current);
      speakMandarin('幺三八，零幺零二', mutedRef.current);
    } else {
      playChime('wrong', mutedRef.current);
      emitMissionMistake(['p2'], attempt);
    }
  };

  const handleRetryCurrentInStudy = () => {
    if (mode !== 'study' || submitted === null) return;
    playChime('select', mutedRef.current);
    if (submitted && score > 0) {
      setScore((s) => Math.max(0, s - 1));
    }
    resetMissionWorkspace();
  };

  const handleNext = () => {
    stopSpeech();
    if (mIdx < missions.length - 1) {
      setMIdx((i) => i + 1);
      resetMissionWorkspace();
    } else {
      setDone(true);
      if (mode === 'challenge' && !completedRunRef.current) {
        completedRunRef.current = true;
        onComplete(score, missions.length);
      }
      playChime('seal', mutedRef.current);
    }
  };

  const stars = computeStars(score, missions.length);
  const completedCount = Object.keys(outcomes).length;
  const isLesson6 = lessonId === 'lesson-6';

  const calendarPreview =
    calMonth !== null && calDay !== null ? formatChineseDate(calMonth, calDay) : null;
  const selectedWeekday =
    selectedWeekdayId !== null
      ? WEEKDAY_BOARD.find((d) => d.id === selectedWeekdayId) ?? null
      : null;
  const dialedZhPreview = dialed
    .split('')
    .map((d) => DIGIT_ZH[d]?.zh ?? d)
    .join(' ');
  const dialedPyPreview = dialed
    .split('')
    .map((d) => DIGIT_ZH[d]?.py ?? d)
    .join(' ');

  if (!missions || missions.length === 0) {
    return (
      <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-8 text-center text-sm text-[#29231F]/75">
        No interactive missions found for this lesson.
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 shadow-2xl">
      {/* Unified Top Utility Bar: Title + Challenge/Study Mode + Restart */}
      <div className="silk-surface flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/12 px-5 py-4 sm:px-7">
        <div className="space-y-0.5">
          <ChineseText
            zh="实景任务"
            pinyin="Shíjǐng rènwu"
            en="Interactive Missions"
            size="lg"
            tone="dark"
            align="left"
          />
          <p className="text-xs text-[#29231F]/72">
            Use Chinese in everyday scenes across {world.numberLabel}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center border border-[#29231F]/22 bg-[#F1E5CC]/90 p-0.5"
            role="group"
            aria-label="Mission mode"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== 'challenge') {
                  playChime('select', muted);
                  resetSession({
                    nextMode: 'challenge',
                    enterGame: hasStarted,
                    showIntro: !hasStarted,
                  });
                }
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                mode === 'challenge'
                  ? 'bg-[#8F2028] text-[#F1E5CC]'
                  : 'text-[#29231F]/75 hover:text-[#8F2028]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Challenge</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== 'study') {
                  playChime('select', muted);
                  resetSession({
                    nextMode: 'study',
                    enterGame: hasStarted,
                    showIntro: !hasStarted,
                  });
                }
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                mode === 'study'
                  ? 'bg-[#182D2B] text-[#E5C17B]'
                  : 'text-[#29231F]/75 hover:text-[#182D2B]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Study</span>
            </button>
          </div>

          {hasStarted && (
            <button
              type="button"
              onClick={() => {
                playChime('select', muted);
                resetSession({ enterGame: true });
              }}
              aria-label="Restart missions"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#29231F]/25 bg-white/80 px-3 py-1.5 text-xs font-medium text-[#29231F] whitespace-nowrap shrink-0 hover:border-[#8F2028] hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Pre-Game Intro Card */}
      {!hasStarted ? (
        <div className="silk-surface animate-scene-arrive p-5 sm:p-7 md:p-8 space-y-5">
          <div className="grid gap-5 md:grid-cols-[1.35fr_1fr]">
            {/* Situation, Objectives, How to Interact & Small Visual Example */}
            <div className="space-y-4 border border-[#D5A34A]/45 bg-white/75 p-5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
                  Situation & Mission Goal
                </p>
                <p className="text-sm font-medium leading-relaxed text-[#29231F]/90">
                  {isLesson6
                    ? 'Step out along the evening shopping street with Li Min and Auntie Chen. Complete 4 everyday tasks: pack market groceries, dial a phone number, order dinner, and share tomorrow’s plans.'
                    : 'Spend a quiet rest day in the courtyard with Mr. Lin and Master Wang. Complete 4 everyday tasks: pin the wall calendar, mark your Sunday rest board, prep kitchen dishes, and reply to your host.'}
                </p>
                <p className="text-xs leading-relaxed text-[#29231F]/75">
                  Read or listen to each Chinese request, check the Useful Expressions bar, then complete the task using the calendar, kitchen/market tray, phone keypad, or reply cards.
                </p>
              </div>

              {/* Small Visual Example of the Interaction */}
              <div className="space-y-2.5 border border-[#D5A34A]/40 bg-[#F1E5CC]/55 p-3.5">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8F5B1F] uppercase">
                  Example Interaction
                </p>
                {isLesson6 ? (
                  <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                    <div className="border border-[#182D2B]/30 bg-white px-3 py-2">
                      <p className="text-[10px] font-medium text-[#29231F]/65">
                        1. Hear / Read Request
                      </p>
                      <ChineseText
                        zh="幺三八 · 零幺零二"
                        pinyin="yāo sān bā · líng yāo líng èr"
                        en="yāo = digit 1"
                        size="xs"
                        tone="dark"
                        align="left"
                      />
                    </div>
                    <ArrowRight
                      className="mx-auto h-4 w-4 text-[#8F2028] rotate-90 sm:rotate-0"
                      aria-hidden="true"
                    />
                    <div className="border border-[#182D2B]/30 bg-white px-3 py-2">
                      <p className="text-[10px] font-medium text-[#29231F]/65">
                        2. Dial on Keypad
                      </p>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold tracking-wider text-[#182D2B] tabular-nums">
                          138-0102
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#182D2B]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Done</span>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                    <div className="border border-[#182D2B]/30 bg-white px-3 py-2">
                      <p className="text-[10px] font-medium text-[#29231F]/65">
                        1. Hear / Read Request
                      </p>
                      <ChineseText
                        zh="今天十月十二号。"
                        pinyin="Jīntiān shí yuè shí’èr hào."
                        en="Today is October 12th."
                        size="xs"
                        tone="dark"
                        align="left"
                      />
                    </div>
                    <ArrowRight
                      className="mx-auto h-4 w-4 text-[#8F2028] rotate-90 sm:rotate-0"
                      aria-hidden="true"
                    />
                    <div className="border border-[#182D2B]/30 bg-white px-3 py-2">
                      <p className="text-[10px] font-medium text-[#29231F]/65">
                        2. Pin Month & Date
                      </p>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <ChineseText
                          zh="十月十二号"
                          pinyin="shí yuè shí’èr hào"
                          size="xs"
                          tone="dark"
                          align="left"
                        />
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#182D2B]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Done</span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 4 Town Locations Preview */}
              <div className="border-t border-[#29231F]/10 pt-3">
                <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#29231F]/65 uppercase">
                  {missions.length} Stops in This Chapter
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {missions.map((m, idx) => (
                    <div
                      key={m.id}
                      className="border border-[#29231F]/15 bg-[#F1E5CC]/45 px-2.5 py-2"
                    >
                      <p className="text-[10px] font-semibold text-[#8F2028] tabular-nums">
                        Stop {idx + 1}
                      </p>
                      <ChineseText
                        zh={m.locationZh}
                        pinyin={m.locationPinyin}
                        en={m.locationEn}
                        size="xs"
                        tone="dark"
                        align="left"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Mode Summary & Primary CTA */}
            <div className="flex flex-col justify-between space-y-4 border border-[#182D2B]/25 bg-[#F1E5CC]/70 p-5">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#182D2B] uppercase">
                  Selected Mode: {mode === 'challenge' ? 'Challenge' : 'Study'}
                </p>
                {mode === 'challenge' ? (
                  <p className="text-xs leading-relaxed text-[#29231F]/80">
                    Complete all {missions.length} everyday missions to earn up to 3 stars. Pinyin stays visible under every word, and any missed mission is saved to your Mistake Scroll for review.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-[#29231F]/80">
                    Explore every mission at your own pace with full Pinyin, clickable expression audio, and free retries — without saving mistakes or affecting your Challenge score.
                  </p>
                )}

                <div className="border-t border-[#29231F]/10 pt-2.5 text-xs text-[#29231F]/75 tabular-nums">
                  <span>{missions.length} Everyday Tasks</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {mode === 'challenge' ? '0–3 Stars · Mistake Scroll' : 'Guided Practice'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playChime('enter', muted);
                  setHasStarted(true);
                }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase shadow-sm whitespace-nowrap transition-colors hover:bg-[#A92831]"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Start Missions · Mission 1</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 2. Realistic Location Header Backdrop */}
          {!done && mission && (
            <div className="relative h-56 w-full overflow-hidden bg-[#10201E] sm:h-64">
              <img
                src={mission.bgImage}
                alt={mission.locationEn}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center transition-all duration-700"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16, 32, 30, 0.28) 0%, rgba(16, 32, 30, 0.92) 100%)',
                }}
                aria-hidden="true"
              />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 sm:left-6 sm:right-6">
                <div className="flex items-end gap-3.5">
                  <div className="hidden h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#10201E] sm:block">
                    <img
                      src={guide.portraitUrl}
                      alt={guide.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#E5C17B]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          Mission {mIdx + 1} of {missions.length}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <ChineseText
                        zh={guide.zh}
                        pinyin={guide.pinyin}
                        en={guide.en}
                        size="xs"
                        tone="light"
                        align="left"
                        className="inline-flex flex-row flex-wrap items-baseline gap-1.5"
                        zhClassName="text-xs text-[#F1E5CC]"
                        pinyinClassName="text-[11px] text-[#E5C17B]"
                        enClassName="text-[11px] text-[#F1E5CC]/80"
                      />
                    </div>
                    <ChineseText
                      zh={mission.locationZh}
                      pinyin={mission.locationPinyin}
                      en={mission.locationEn}
                      size="lg"
                      tone="light"
                      align="left"
                      zhClassName="text-2xl leading-none"
                      pinyinClassName="text-xs text-[#E5C17B]"
                      enClassName="font-display text-xs tracking-[0.12em] text-[#F1E5CC]/85"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakMandarin(mission.audioZh, muted)}
                  className="inline-flex min-h-[40px] items-center gap-2 border border-[#E5C17B]/75 bg-[#8F2028]/95 px-4 py-2 text-xs font-medium text-[#F1E5CC] whitespace-nowrap shrink-0 hover:bg-[#A92831]"
                >
                  <Volume2 className="h-4 w-4 text-[#E5C17B]" aria-hidden="true" />
                  <span>Hear Request</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. Mission Interactive Surface */}
          <div className="silk-surface p-5 sm:p-6 md:p-8 space-y-6">
            {!done && mission ? (
              <>
                {/* Progress Strip Across All Missions */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5" aria-label="Mission steps">
                      {missions.map((step, i) => {
                        const outcome = outcomes[step.id];
                        const isActive = i === mIdx;
                        return (
                          <span
                            key={step.id}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                              outcome
                                ? outcome.ok
                                  ? 'bg-[#182D2B] text-[#E5C17B]'
                                  : 'bg-[#8F2028]/15 text-[#8F2028]'
                                : isActive
                                ? 'bg-[#8F2028] text-[#F1E5CC]'
                                : 'bg-[#29231F]/8 text-[#29231F]/60'
                            }`}
                          >
                            {outcome?.ok && <Check className="h-3 w-3" aria-hidden="true" />}
                            <span>
                              M{i + 1} · {step.locationEn}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                    <span className="font-medium text-[#29231F]/75 tabular-nums">
                      {completedCount} / {missions.length} completed
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden bg-[#29231F]/10">
                    <div
                      className="h-full bg-[#8F2028] transition-all duration-200"
                      style={{
                        width: `${(completedCount / missions.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Situation, Objective, Spoken Request & Useful Expressions */}
                <div className="space-y-4 border-b border-[#29231F]/15 pb-5">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
                      {mission.objectiveEn}
                    </p>
                    {mission.situationEn && (
                      <p className="text-xs leading-relaxed text-[#29231F]/80">
                        {mission.situationEn}
                      </p>
                    )}
                  </div>

                  {/* Spoken Request Plaque */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border border-[#D5A34A]/45 bg-white/80 p-4">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-[#8F5B1F]">
                        {guide.en} says:
                      </p>
                      <ChineseText
                        zh={mission.promptZh}
                        pinyin={mission.promptPinyin}
                        en={mission.promptEn}
                        size="lg"
                        tone="dark"
                        align="left"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => speakMandarin(mission.audioZh, muted)}
                      aria-label={`Hear ${guide.en}'s request`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F2028]/35 bg-[#F1E5CC]/60 px-3 py-1.5 text-xs font-medium text-[#8F2028] whitespace-nowrap shrink-0 hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                  </div>

                  {/* Useful Expressions You Can Use (Clickable Audio + Always Pinyin) */}
                  {mission.usefulExpressions && mission.usefulExpressions.length > 0 && (
                    <div className="space-y-2 border border-[#182D2B]/20 bg-[#F1E5CC]/65 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#182D2B]">
                          <span>Useful Expressions</span>
                          <span aria-hidden="true">·</span>
                          <ChineseText
                            zh="常用表达"
                            pinyin="Chángyòng biǎodá"
                            size="xs"
                            tone="dark"
                            align="left"
                            className="inline-flex flex-row items-baseline gap-1.5"
                            zhClassName="text-[11px] leading-none text-[#182D2B]"
                            pinyinClassName="text-[10px] leading-none text-[#8F5B1F]"
                          />
                        </div>
                        <span className="text-[11px] text-[#29231F]/65">
                          Tap any expression to hear it
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {mission.usefulExpressions.map((exp) => (
                          <button
                            key={exp.zh}
                            type="button"
                            onClick={() => speakMandarin(exp.zh, muted)}
                            className="flex items-center justify-between gap-2 border border-[#29231F]/18 bg-white/85 px-3 py-2 text-left transition-colors hover:border-[#8F2028]"
                          >
                            <ChineseText
                              zh={exp.zh}
                              pinyin={exp.pinyin}
                              en={exp.en}
                              size="xs"
                              tone="dark"
                              align="left"
                            />
                            <Volume2
                              className="h-3.5 w-3.5 shrink-0 text-[#8F2028]/75"
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {submitted === null && (
                    <HintPlaque
                      buttonLabel="Mission Hint"
                      hintLevel={hintLevel}
                      maxHints={1}
                      onRequestHint={() => {
                        playChime('hint', muted);
                        setHintLevel(1);
                      }}
                    >
                      <div className="space-y-2">
                        <p>
                          <strong>Clue:</strong> {mission.hintEn}
                        </p>
                        {mission.hintExpressions && mission.hintExpressions.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {mission.hintExpressions.map((he) => (
                              <span
                                key={he.zh}
                                className="inline-flex border border-[#D5A34A]/50 bg-white/85 px-2.5 py-1.5"
                              >
                                <ChineseText
                                  zh={he.zh}
                                  pinyin={he.pinyin}
                                  en={he.en}
                                  size="xs"
                                  tone="dark"
                                  align="left"
                                />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </HintPlaque>
                  )}
                </div>

                {/* Task Instruction Banner */}
                {mission.taskInstructionEn && (
                  <p className="text-xs font-medium text-[#29231F]/80">
                    {mission.taskInstructionEn}
                  </p>
                )}

                {/* WORKSPACE 1: Bespoke Interactive Wall Calendar (Lesson 5 Mission 1) */}
                {mechanic === 'calendar-pin' && (
                  <div className="space-y-5 border border-[#8F2028]/30 bg-white/75 p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#8F2028] uppercase">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                        <span>Courtyard Wall Calendar</span>
                      </div>
                      <ChineseText
                        zh="廊下日历"
                        pinyin="Lángxià rìlì"
                        size="xs"
                        tone="dark"
                        align="right"
                        className="inline-flex flex-row items-baseline gap-1.5"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#29231F]/75">
                        <span>1. Select Month</span>
                        <ChineseText
                          zh="月"
                          pinyin="yuè"
                          size="xs"
                          tone="dark"
                          align="left"
                          className="inline-flex flex-row items-baseline gap-1"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[11px] text-[#8F5B1F]"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {CAL_MONTHS.map((m) => {
                          const active = calMonth === m.val;
                          return (
                            <button
                              key={m.val}
                              type="button"
                              disabled={submitted !== null}
                              onClick={() => {
                                playChime('select', muted);
                                speakMandarin(m.zh, muted);
                                setCalMonth(m.val);
                              }}
                              className={`min-h-[48px] border px-4 py-2 transition-colors ${
                                active
                                  ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                                  : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                              }`}
                            >
                              <ChineseText
                                zh={m.zh}
                                pinyin={m.py}
                                en={`${m.val} · ${m.en}`}
                                size="xs"
                                tone={active ? 'light' : 'dark'}
                                align="center"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#29231F]/75">
                        <span>2. Select Date</span>
                        <ChineseText
                          zh="号"
                          pinyin="hào"
                          size="xs"
                          tone="dark"
                          align="left"
                          className="inline-flex flex-row items-baseline gap-1"
                          zhClassName="text-xs leading-none"
                          pinyinClassName="text-[11px] text-[#8F5B1F]"
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                        {CAL_DAYS.map((d) => {
                          const active = calDay === d;
                          const dayInfo = formatChineseDay(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              disabled={submitted !== null}
                              onClick={() => {
                                playChime('select', muted);
                                speakMandarin(dayInfo.zh, muted);
                                setCalDay(d);
                              }}
                              className={`min-h-[48px] border px-1 py-2 text-center transition-colors ${
                                active
                                  ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                                  : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                              }`}
                            >
                              <ChineseText
                                zh={dayInfo.zh}
                                pinyin={dayInfo.py}
                                en={`${d}`}
                                size="xs"
                                tone={active ? 'light' : 'dark'}
                                align="center"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Calendar Date Preview */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/45 bg-[#F1E5CC]/55 px-4 py-3">
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-[#8F5B1F]">
                          Selected Calendar Plaque
                        </p>
                        {calendarPreview ? (
                          <ChineseText
                            zh={calendarPreview.zh}
                            pinyin={calendarPreview.pinyin}
                            en={calendarPreview.en}
                            size="md"
                            tone="dark"
                            align="left"
                          />
                        ) : (
                          <p className="text-xs text-[#29231F]/65">
                            Pick a month and date above to preview it on the calendar.
                          </p>
                        )}
                      </div>

                      {submitted === null && (
                        <button
                          type="button"
                          disabled={calMonth === null || calDay === null}
                          onClick={handleConfirmCalendar}
                          className="min-h-[44px] bg-[#8F2028] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase whitespace-nowrap shrink-0 hover:bg-[#A92831] disabled:opacity-45"
                        >
                          Pin Today’s Date
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* WORKSPACE 2: Interactive 7-Day Courtyard Schedule Board (Lesson 5 Mission 2) */}
                {mechanic === 'weekday-board' && (
                  <div className="space-y-5 border border-[#182D2B]/25 bg-white/75 p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#182D2B] uppercase">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                        <span>7-Day Courtyard Tea Schedule</span>
                      </div>
                      <ChineseText
                        zh="星期牌"
                        pinyin="Xīngqī pái"
                        size="xs"
                        tone="dark"
                        align="right"
                        className="inline-flex flex-row items-baseline gap-1.5"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                      {WEEKDAY_BOARD.map((day) => {
                        const active = selectedWeekdayId === day.id;
                        const isSubmittedRight = submitted !== null && day.id === 'sun';
                        const isSubmittedWrong = submitted === false && active && day.id !== 'sun';
                        return (
                          <button
                            key={day.id}
                            type="button"
                            disabled={submitted !== null}
                            onClick={() => {
                              playChime('select', muted);
                              speakMandarin(day.zh.split('/')[0].trim(), muted);
                              setSelectedWeekdayId(day.id);
                            }}
                            className={`min-h-[76px] border p-2.5 text-center transition-colors ${
                              isSubmittedRight
                                ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                                : isSubmittedWrong
                                ? 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]'
                                : active
                                ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                                : 'border-[#29231F]/20 bg-white hover:border-[#8F2028]'
                            }`}
                          >
                            <ChineseText
                              zh={day.zh}
                              pinyin={day.py}
                              en={day.en}
                              size="xs"
                              tone={active || isSubmittedRight ? 'light' : 'dark'}
                              align="center"
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Tea Table Status Signboard */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/45 bg-[#F1E5CC]/55 px-4 py-3">
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-[#8F5B1F]">
                          Tea Table Rest Sign
                        </p>
                        {selectedWeekday ? (
                          <ChineseText
                            zh={selectedWeekday.restSentenceZh}
                            pinyin={selectedWeekday.restSentencePy}
                            en={`Today is ${selectedWeekday.en}, and I am resting.`}
                            size="md"
                            tone="dark"
                            align="left"
                          />
                        ) : (
                          <p className="text-xs text-[#29231F]/65">
                            Select Sunday on the 7-day board above to preview your tea table sign.
                          </p>
                        )}
                      </div>

                      {submitted === null && (
                        <button
                          type="button"
                          disabled={!selectedWeekdayId}
                          onClick={handleConfirmWeekday}
                          className="min-h-[44px] bg-[#8F2028] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase whitespace-nowrap shrink-0 hover:bg-[#A92831] disabled:opacity-45"
                        >
                          Post Courtyard Sign
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* WORKSPACE 3: Interactive Kitchen Tray / Shopping Basket (M5 Kitchen & M6 Market) */}
                {mechanic === 'tray-gather' && (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {mission.items.map((item) => {
                        const picked = pickedIds.includes(item.id);
                        const isAnswer = mission.correctIds.includes(item.id);
                        const showResult = submitted !== null;

                        let cls =
                          'border-[#29231F]/22 bg-white/80 hover:border-[#8F2028] text-[#29231F]';
                        if (showResult && isAnswer) {
                          cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                        } else if (showResult && picked && !isAnswer) {
                          cls = 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]';
                        } else if (!showResult && picked) {
                          cls = 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] shadow-md';
                        }

                        const darkCard = (showResult && isAnswer) || (!showResult && picked);

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={showResult}
                            onClick={() => handleToggleItem(item.id, item.zh)}
                            className={`flex min-h-[76px] items-center gap-3.5 border p-4 text-left transition-colors ${cls}`}
                          >
                            {item.vocabId && (
                              <VocabIllustration id={item.vocabId} accent={accent} />
                            )}
                            <div className="min-w-0 flex-1">
                              <ChineseText
                                zh={item.zh}
                                pinyin={item.pinyin}
                                en={item.en}
                                size="md"
                                tone={darkCard ? 'light' : 'dark'}
                                align="left"
                              />
                            </div>
                            <span
                              className={`shrink-0 text-[11px] font-semibold ${
                                darkCard ? 'text-[#E5C17B]' : 'text-[#8F2028]'
                              }`}
                            >
                              {picked ? (
                                <span className="inline-flex items-center gap-1">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{isLesson6 ? 'In Basket' : 'On Tray'}</span>
                                </span>
                              ) : (
                                <span>+ Add</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Tray / Basket Staging Area */}
                    <div className="space-y-3 border border-dashed border-[#8F2028]/55 bg-[#F3DFC8]/45 px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#29231F]">
                          {isLesson6 ? (
                            <ShoppingBasket className="h-4 w-4 text-[#8F2028]" aria-hidden="true" />
                          ) : (
                            <UtensilsCrossed className="h-4 w-4 text-[#8F2028]" aria-hidden="true" />
                          )}
                          <span>{isLesson6 ? 'Your Shopping Basket' : 'Kitchen Prep Tray'}</span>
                          <span aria-hidden="true">·</span>
                          <ChineseText
                            zh={isLesson6 ? '购物篮' : '备菜托盘'}
                            pinyin={isLesson6 ? 'Gòuwù lán' : 'Bèicài tuōpán'}
                            size="xs"
                            tone="dark"
                            align="left"
                            className="inline-flex flex-row items-baseline gap-1.5"
                          />
                        </div>
                        <span className="text-xs font-semibold text-[#8F2028] tabular-nums">
                          {pickedIds.length} / {mission.correctIds.length} items selected
                        </span>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {Array.from({
                          length: Math.max(mission.correctIds.length, pickedIds.length),
                        }).map((_, slotIndex) => {
                          const pid = pickedIds[slotIndex];
                          const it = pid
                            ? mission.items.find((x) => x.id === pid)
                            : undefined;
                          if (!it) {
                            return (
                              <div
                                key={`empty-${slotIndex}`}
                                className="flex min-h-[56px] items-center justify-center border border-dashed border-[#29231F]/25 bg-white/45 px-3 py-2 text-xs text-[#29231F]/55"
                              >
                                Slot {slotIndex + 1} — tap an item above
                              </div>
                            );
                          }
                          return (
                            <button
                              key={it.id}
                              type="button"
                              disabled={submitted !== null}
                              onClick={() => handleToggleItem(it.id, it.zh)}
                              className="flex min-h-[56px] items-center justify-between gap-2 border border-[#8F2028]/45 bg-white/90 px-3 py-2 text-left hover:border-[#8F2028] disabled:cursor-default"
                            >
                              <ChineseText
                                zh={it.zh}
                                pinyin={it.pinyin}
                                en={it.en}
                                size="xs"
                                tone="dark"
                                align="left"
                              />
                              {submitted === null && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8F2028] shrink-0">
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Remove</span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* WORKSPACE 4: Bespoke Interactive Phone Keypad (Lesson 6 Mission 2) */}
                {mechanic === 'phone-dial' && (
                  <div className="grid gap-5 md:grid-cols-[1fr_280px]">
                    <div className="flex flex-col justify-between border border-[#D5A34A]/55 bg-[#10201E] p-5 text-[#F1E5CC]">
                      <div>
                        <div className="flex items-center gap-2 text-xs tracking-wider text-[#E5C17B] uppercase">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Spoken Phone Number</span>
                        </div>
                        <div className="mt-3">
                          <ChineseText
                            zh="幺三八 · 零幺零二"
                            pinyin="yāo sān bā · líng yāo líng èr"
                            en="Notice: yāo represents digit 1 in Chinese phone numbers"
                            size="lg"
                            tone="light"
                            align="left"
                          />
                        </div>
                      </div>

                      <div className="mt-6 space-y-2 border-t border-[#D5A34A]/30 pt-4">
                        <p className="text-[11px] tracking-wider text-[#E5C17B]/85 uppercase">
                          Your Dialed Number
                        </p>
                        <p className="font-display text-3xl tracking-[0.2em] tabular-nums">
                          {dialed || '-------'}
                        </p>
                        {dialed ? (
                          <ChineseText
                            zh={dialedZhPreview}
                            pinyin={dialedPyPreview}
                            size="xs"
                            tone="light"
                            align="left"
                            zhClassName="text-sm tracking-wider text-[#F1E5CC]"
                            pinyinClassName="text-xs text-[#E5C17B]"
                          />
                        ) : (
                          <p className="text-xs text-[#F1E5CC]/65">
                            Tap the numbered keys to hear and dial each Chinese digit.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-2">
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                          <button
                            key={d}
                            type="button"
                            disabled={submitted !== null || dialed.length >= 9}
                            onClick={() => {
                              playChime('select', muted);
                              speakMandarin(DIGIT_ZH[d].zh, muted);
                              setDialed((prev) => prev + d);
                            }}
                            className={`min-h-[54px] border border-[#29231F]/22 bg-white py-2 transition-colors hover:border-[#8F2028] hover:bg-[#F3DFC8] disabled:opacity-55 ${
                              d === '0' ? 'col-span-2' : ''
                            }`}
                          >
                            <span className="block font-display text-sm font-bold text-[#29231F] tabular-nums">
                              {d}
                            </span>
                            <ChineseText
                              zh={DIGIT_ZH[d].zh}
                              pinyin={DIGIT_ZH[d].py}
                              size="xs"
                              tone="dark"
                              align="center"
                              zhClassName="text-[11px] leading-none"
                              pinyinClassName="text-[10px] text-[#8F5B1F]"
                            />
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={submitted !== null || !dialed}
                          onClick={() => setDialed((prev) => prev.slice(0, -1))}
                          aria-label="Backspace digit"
                          className="flex min-h-[54px] items-center justify-center border border-[#29231F]/22 bg-[#F3DFC8]/70 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC] disabled:opacity-40"
                        >
                          <Delete className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      {submitted === null && (
                        <button
                          type="button"
                          disabled={!dialed}
                          onClick={handleConfirmPhone}
                          className="min-h-[44px] w-full bg-[#8F2028] py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase hover:bg-[#A92831] disabled:opacity-45"
                        >
                          Dial Number
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* WORKSPACE 5: Interactive Scene Conversation Exchange (M5 Rest, M6 Dinner, M6 Way) */}
                {mechanic === 'conversation-reply' && (
                  <div className="space-y-4">
                    {/* Live Conversation Exchange Log */}
                    {pickedIds[0] && (
                      <div className="space-y-2.5 border border-[#D5A34A]/45 bg-[#F1E5CC]/55 p-4">
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#8F5B1F]">
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Conversation Exchange</span>
                        </div>
                        {(() => {
                          const chosen = mission.items.find((i) => i.id === pickedIds[0]);
                          const reaction = mission.reactionByOptionId?.[pickedIds[0]];
                          return (
                            <div className="space-y-2.5">
                              {chosen && (
                                <div className="ml-auto max-w-lg border border-[#182D2B]/30 bg-white px-4 py-2.5">
                                  <p className="mb-0.5 text-[10px] font-semibold text-[#182D2B]">
                                    You replied:
                                  </p>
                                  <ChineseText
                                    zh={chosen.zh}
                                    pinyin={chosen.pinyin}
                                    en={chosen.en}
                                    size="sm"
                                    tone="dark"
                                    align="left"
                                  />
                                </div>
                              )}
                              {reaction && (
                                <div className="mr-auto max-w-lg border border-[#8F2028]/25 bg-[#10201E] px-4 py-2.5">
                                  <p className="mb-0.5 text-[10px] font-semibold text-[#E5C17B]">
                                    {guide.en} responds:
                                  </p>
                                  <ChineseText
                                    zh={reaction.zh}
                                    pinyin={reaction.pinyin}
                                    en={reaction.en}
                                    size="sm"
                                    tone="light"
                                    align="left"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      {mission.items.map((item) => {
                        const picked = pickedIds.includes(item.id);
                        const isAnswer = mission.correctIds.includes(item.id);
                        const showResult = submitted !== null;

                        let cls =
                          'border-[#29231F]/22 bg-white/80 hover:border-[#8F2028] text-[#29231F]';
                        if (showResult && isAnswer) {
                          cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                        } else if (showResult && picked && !isAnswer) {
                          cls = 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]';
                        }

                        const darkCard = showResult && isAnswer;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={showResult}
                            onClick={() => handleToggleItem(item.id, item.zh)}
                            className={`flex min-h-[76px] items-center gap-3.5 border p-4 text-left transition-colors ${cls}`}
                          >
                            {item.vocabId && (
                              <VocabIllustration id={item.vocabId} accent={accent} />
                            )}
                            <div className="min-w-0 flex-1">
                              <ChineseText
                                zh={item.zh}
                                pinyin={item.pinyin}
                                en={item.en}
                                size="md"
                                tone={darkCard ? 'light' : 'dark'}
                                align="left"
                              />
                            </div>
                            {picked && (
                              <Check
                                className={`h-4 w-4 shrink-0 ${
                                  darkCard ? 'text-[#E5C17B]' : 'text-[#8F2028]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Action / Feedback Bar */}
                <div className="space-y-4 border-t border-[#29231F]/15 pt-5">
                  {submitted !== null && (
                    <div
                      aria-live="polite"
                      className={`grid gap-3 ${
                        !submitted && lastAttempt ? 'md:grid-cols-2' : ''
                      }`}
                    >
                      {!submitted && lastAttempt && (
                        <div className="border border-[#8F2028]/35 bg-[#8F2028]/8 px-4 py-3">
                          <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
                            Your Answer
                          </p>
                          {lastAttempt.zh && lastAttempt.pinyin ? (
                            <ChineseText
                              zh={lastAttempt.zh}
                              pinyin={lastAttempt.pinyin}
                              en={lastAttempt.en}
                              size="md"
                              tone="dark"
                              align="left"
                            />
                          ) : (
                            <p className="text-sm font-medium text-[#29231F]">{lastAttempt.en}</p>
                          )}
                        </div>
                      )}

                      {(() => {
                        const rightItems = mission.items.filter((i) =>
                          mission.correctIds.includes(i.id)
                        );
                        if (rightItems.length === 0) return null;
                        return (
                          <div className="border border-[#D5A34A]/55 bg-white/80 px-4 py-3">
                            <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#8F5B1F] uppercase">
                              Mission Solution
                            </p>
                            <ChineseText
                              zh={rightItems.map((i) => i.zh).join(' · ')}
                              pinyin={rightItems.map((i) => i.pinyin).join(' · ')}
                              en={rightItems.map((i) => i.en).join(' & ')}
                              size="md"
                              tone="dark"
                              align="left"
                            />
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {submitted !== null &&
                    mission.feedbackExpressions &&
                    mission.feedbackExpressions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {mission.feedbackExpressions.map((fe) => (
                          <span
                            key={fe.zh}
                            className="inline-flex border border-[#D5A34A]/45 bg-[#F1E5CC]/55 px-3 py-1.5"
                          >
                            <ChineseText
                              zh={fe.zh}
                              pinyin={fe.pinyin}
                              en={fe.en}
                              size="xs"
                              tone="dark"
                              align="left"
                            />
                          </span>
                        ))}
                      </div>
                    )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {mission.mode === 'pick-items' && submitted === null ? (
                      <>
                        <span className="text-xs text-[#29231F]/70">
                          {isLesson6
                            ? 'Pack the 2 requested groceries into your basket, then check out.'
                            : 'Place the 2 requested dishes on the tray, then serve.'}
                        </span>
                        <button
                          type="button"
                          disabled={pickedIds.length === 0}
                          onClick={handleConfirmMulti}
                          className="min-h-[44px] bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase whitespace-nowrap shrink-0 hover:bg-[#A92831] disabled:opacity-45"
                        >
                          {isLesson6 ? 'Check Out Basket' : 'Serve Kitchen Tray'}
                        </button>
                      </>
                    ) : submitted !== null ? (
                      <>
                        <p className="text-sm text-[#29231F]">
                          <span
                            className={`mr-2 font-semibold ${
                              submitted ? 'text-[#182D2B]' : 'text-[#8F2028]'
                            }`}
                          >
                            {submitted
                              ? 'Mission complete —'
                              : mode === 'challenge'
                              ? 'Saved to Mistake Scroll —'
                              : 'Review & try again —'}
                          </span>
                          {submitted ? mission.successFeedbackEn : mission.wrongFeedbackEn}
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {mode === 'study' && !submitted && (
                            <button
                              type="button"
                              onClick={handleRetryCurrentInStudy}
                              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#8F2028]/45 bg-white px-4 py-2.5 text-xs font-semibold text-[#8F2028] whitespace-nowrap shrink-0 hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Try Again</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleNext}
                            className="inline-flex min-h-[44px] items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase whitespace-nowrap shrink-0 hover:bg-[#29231F]"
                          >
                            <span>
                              {mIdx < missions.length - 1 ? 'Next Mission' : 'Finish Missions'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-[#29231F]/65">
                        {mechanic === 'calendar-pin'
                          ? 'Select both the month and day, then pin today’s date.'
                          : mechanic === 'weekday-board'
                          ? 'Select Sunday on the 7-day board, then post the courtyard sign.'
                          : mechanic === 'phone-dial'
                          ? 'Dial all 7 spoken digits on the keypad, then press Dial Number.'
                          : 'Choose the natural Chinese reply above to continue.'}
                      </span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* 5. Final Missions Review Screen */
              <div className="flex flex-col items-center space-y-5 py-6 text-center">
                <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
                  <ChineseText
                    zh="功"
                    pinyin="gōng"
                    size="seal"
                    tone="light"
                    align="center"
                    zhClassName="text-2xl leading-none"
                    pinyinClassName="text-[10px] text-[#E5C17B]"
                  />
                </div>
                {mode === 'challenge' ? (
                  <StarRow stars={stars} size="lg" />
                ) : (
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#182D2B] uppercase">
                    Study Mode Practice Complete
                  </p>
                )}
                <ChineseText
                  zh="任务完成！"
                  pinyin="Rènwu wánchéng!"
                  en={`Completed ${score} / ${missions.length} everyday missions`}
                  size="lg"
                  tone="dark"
                  align="center"
                />

                <div className="w-full max-w-3xl space-y-3 border-t border-[#29231F]/12 pt-5 text-left">
                  <p className="text-center text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
                    Missions Reviewed ({missions.length})
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {missions.map((m) => {
                      const rightItems = m.items.filter((i) => m.correctIds.includes(i.id));
                      const rec = outcomes[m.id];
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-3 border border-[#D5A34A]/45 bg-white/85 p-3.5"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                              <span className="text-[#8F5B1F] uppercase">{m.locationEn}</span>
                              {rec && (
                                <span
                                  className={rec.ok ? 'text-[#182D2B]' : 'text-[#8F2028]'}
                                >
                                  · {rec.ok ? 'Completed' : 'Needs Review'}
                                </span>
                              )}
                            </div>
                            <ChineseText
                              zh={rightItems.map((i) => i.zh).join(' · ') || m.promptZh}
                              pinyin={
                                rightItems.map((i) => i.pinyin).join(' · ') || m.promptPinyin
                              }
                              en={rightItems.map((i) => i.en).join(' & ') || m.promptEn}
                              size="sm"
                              tone="dark"
                              align="left"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => speakMandarin(m.audioZh, muted)}
                            aria-label={`Hear ${m.locationEn}`}
                            className="shrink-0 border border-[#8F2028]/30 p-2 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {mode === 'study' && (
                    <button
                      type="button"
                      onClick={() => {
                        playChime('enter', muted);
                        resetSession({ nextMode: 'challenge', enterGame: true });
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase whitespace-nowrap hover:bg-[#29231F]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" aria-hidden="true" />
                      <span>Play Challenge Mode</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      resetSession({ enterGame: true });
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase whitespace-nowrap hover:bg-[#A92831]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay Missions</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

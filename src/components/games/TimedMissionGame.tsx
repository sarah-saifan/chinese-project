import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Delete,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  Timer,
  Volume2,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  CHINESE_MONTHS,
  TIMED_HINT_PENALTY,
  TIMED_POINTS_PER_ROUND,
  TimedChallengeRound,
  computeStars,
  computeTimedMissionScore,
  formatChineseDate,
  formatChineseDay,
  shuffleArray,
} from '../../data/games';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface TimedMissionGameProps {
  rounds: TimedChallengeRound[];
  lessonId: LessonId;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type TimedMode = 'challenge' | 'study';
type RoundOutcome = null | 'won' | 'timeout' | 'wrong';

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

function getRoundAnswerMeta(round: TimedChallengeRound): {
  zh: string;
  pinyin: string;
  en: string;
  retryOptions: { id: string; zh: string; pinyin: string; en: string }[];
  correctOptionId: string;
} {
  if (round.mechanic === 'calendar-pick') {
    const formatted = formatChineseDate(round.targetMonth, round.targetDay);
    const altMonth = round.targetMonth === 12 ? 11 : round.targetMonth + 1;
    const altDay = round.targetDay === 20 ? 12 : 20;
    const swapMonth =
      round.targetDay <= 12 && round.targetDay !== round.targetMonth
        ? round.targetDay
        : altMonth;
    const swapDay =
      round.targetMonth === round.targetDay ? altDay : round.targetMonth;
    const swapped = formatChineseDate(swapMonth, swapDay);
    const shifted = formatChineseDate(altMonth, altDay);
    return {
      zh: formatted.zh,
      pinyin: formatted.pinyin,
      en: formatted.en,
      retryOptions: shuffleArray([
        { id: 'cal-correct', zh: formatted.zh, pinyin: formatted.pinyin, en: formatted.en },
        { id: 'cal-swap', zh: swapped.zh, pinyin: swapped.pinyin, en: swapped.en },
        { id: 'cal-shift', zh: shifted.zh, pinyin: shifted.pinyin, en: shifted.en },
      ]),
      correctOptionId: 'cal-correct',
    };
  }

  if (round.mechanic === 'basket-grab') {
    const reqItems = round.items.filter((i) => round.requiredIds.includes(i.id));
    const altItems = round.items.filter((i) => !round.requiredIds.includes(i.id));
    const correctZh = reqItems.map((i) => i.zh).join(' · ');
    const correctPy = reqItems.map((i) => i.pinyin).join(' · ');
    const correctEn = reqItems.map((i) => i.en).join(' & ');

    const mixA = [reqItems[0], altItems[0]].filter(Boolean);
    const mixB = [altItems[1], altItems[2] ?? altItems[0]].filter(Boolean);

    return {
      zh: correctZh,
      pinyin: correctPy,
      en: correctEn,
      retryOptions: shuffleArray([
        { id: 'basket-correct', zh: correctZh, pinyin: correctPy, en: correctEn },
        {
          id: 'basket-mixA',
          zh: mixA.map((i) => i.zh).join(' · '),
          pinyin: mixA.map((i) => i.pinyin).join(' · '),
          en: mixA.map((i) => i.en).join(' & '),
        },
        {
          id: 'basket-mixB',
          zh: mixB.map((i) => i.zh).join(' · '),
          pinyin: mixB.map((i) => i.pinyin).join(' · '),
          en: mixB.map((i) => i.en).join(' & '),
        },
      ]),
      correctOptionId: 'basket-correct',
    };
  }

  // phone-dial
  const sevenConfusion = round.targetDigits.replace(/1/g, '7');
  const tailSwap =
    round.targetDigits.slice(0, -2) +
    round.targetDigits.slice(-1) +
    round.targetDigits.slice(-2, -1);

  const digitsToSpoken = (digits: string) =>
    digits
      .split('')
      .map((d) => DIGIT_ZH[d]?.zh ?? d)
      .join('');
  const digitsToPinyin = (digits: string) =>
    digits
      .split('')
      .map((d) => DIGIT_ZH[d]?.py ?? d)
      .join(' ');

  return {
    zh: round.spokenDisplayZh,
    pinyin: round.spokenDisplayPinyin,
    en: round.targetDigits,
    retryOptions: shuffleArray([
      {
        id: 'phone-correct',
        zh: round.spokenDisplayZh,
        pinyin: round.spokenDisplayPinyin,
        en: round.targetDigits,
      },
      {
        id: 'phone-7',
        zh: digitsToSpoken(sevenConfusion === round.targetDigits ? '7380702' : sevenConfusion),
        pinyin: digitsToPinyin(sevenConfusion === round.targetDigits ? '7380702' : sevenConfusion),
        en: sevenConfusion === round.targetDigits ? '7380702' : sevenConfusion,
      },
      {
        id: 'phone-swap',
        zh: digitsToSpoken(tailSwap === round.targetDigits ? '1380201' : tailSwap),
        pinyin: digitsToPinyin(tailSwap === round.targetDigits ? '1380201' : tailSwap),
        en: tailSwap === round.targetDigits ? '1380201' : tailSwap,
      },
    ]),
    correctOptionId: 'phone-correct',
  };
}

function buildBasketOrderMap(
  rounds: readonly TimedChallengeRound[]
): Record<string, { id: string; vocabId: string; zh: string; pinyin: string; en: string }[]> {
  const map: Record<
    string,
    { id: string; vocabId: string; zh: string; pinyin: string; en: string }[]
  > = {};
  for (const r of rounds) {
    if (r.mechanic === 'basket-grab') {
      map[r.id] = shuffleArray(r.items);
    }
  }
  return map;
}

export const TimedMissionGame: React.FC<TimedMissionGameProps> = ({
  rounds,
  lessonId,
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const roundsSignature = useMemo(
    () => `${lessonId}::${rounds.map((r) => r.id).join('|')}`,
    [lessonId, rounds]
  );

  const [mode, setMode] = useState<TimedMode>('challenge');
  const [rIdx, setRIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(rounds[0]?.timeLimitSec ?? 25);
  const [result, setResult] = useState<RoundOutcome>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [wonCount, setWonCount] = useState(0);
  const [hintsUsedTotal, setHintsUsedTotal] = useState(0);
  const [done, setDone] = useState(false);
  const [basketOrderMap, setBasketOrderMap] = useState(() => buildBasketOrderMap(rounds));

  // Round-specific interactive states
  const [selMonth, setSelMonth] = useState<number | null>(null);
  const [selDay, setSelDay] = useState<number | null>(null);
  const [basketIds, setBasketIds] = useState<string[]>([]);
  const [dialed, setDialed] = useState('');
  const [outcomeFeedback, setOutcomeFeedback] = useState<string | null>(null);
  const [lastAttempt, setLastAttempt] = useState<{
    zh?: string;
    pinyin?: string;
    en: string;
  } | null>(null);

  // Refs for accurate timer & single-resolution guarantees
  const remainingMsRef = useRef((rounds[0]?.timeLimitSec ?? 25) * 1000);
  const deadlineMsRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const roundResolvedRef = useRef(false);
  const completedRunRef = useRef(false);
  const recordedRoundIdsRef = useRef<Set<string>>(new Set());
  const mountedSignatureRef = useRef(roundsSignature);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const round = rounds[rIdx];
  const answerMeta = useMemo(() => (round ? getRoundAnswerMeta(round) : null), [round]);

  const clearCountdown = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    deadlineMsRef.current = null;
  }, []);

  const clearAudioTimer = useCallback(() => {
    if (audioTimerRef.current !== null) {
      window.clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
  }, []);

  const prepareRoundState = useCallback(
    (nextIdx: number, autoStart: boolean) => {
      clearCountdown();
      clearAudioTimer();
      stopSpeech();
      roundResolvedRef.current = false;

      const nextRound = rounds[nextIdx];
      const limitSec = nextRound?.timeLimitSec ?? 25;
      remainingMsRef.current = limitSec * 1000;

      setRIdx(nextIdx);
      setSecondsLeft(limitSec);
      setResult(null);
      setOutcomeFeedback(null);
      setLastAttempt(null);
      setHintLevel(0);
      setPaused(false);
      setStarted(autoStart);
      setSelMonth(null);
      setSelDay(null);
      setBasketIds([]);
      setDialed('');

      if (autoStart && nextRound) {
        audioTimerRef.current = window.setTimeout(() => {
          audioTimerRef.current = null;
          speakMandarin(nextRound.audioZh, mutedRef.current);
        }, 120);
      }
    },
    [clearAudioTimer, clearCountdown, rounds]
  );

  const resetFullRun = useCallback(
    (nextMode?: TimedMode) => {
      clearCountdown();
      clearAudioTimer();
      stopSpeech();
      roundResolvedRef.current = false;
      completedRunRef.current = false;
      recordedRoundIdsRef.current.clear();

      if (nextMode) {
        setMode(nextMode);
      }

      const firstLimit = rounds[0]?.timeLimitSec ?? 25;
      remainingMsRef.current = firstLimit * 1000;

      setBasketOrderMap(buildBasketOrderMap(rounds));
      setRIdx(0);
      setSecondsLeft(firstLimit);
      setResult(null);
      setOutcomeFeedback(null);
      setLastAttempt(null);
      setHintLevel(0);
      setWonCount(0);
      setHintsUsedTotal(0);
      setDone(false);
      setStarted(false);
      setPaused(false);
      setSelMonth(null);
      setSelDay(null);
      setBasketIds([]);
      setDialed('');
    },
    [clearAudioTimer, clearCountdown, rounds]
  );

  // Reset full run whenever lesson or round list changes
  useEffect(() => {
    if (mountedSignatureRef.current === roundsSignature) return;
    mountedSignatureRef.current = roundsSignature;
    resetFullRun();
  }, [roundsSignature, resetFullRun]);

  // Stop active speech immediately if muted turns true
  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  // Cleanup all intervals/timeouts/speech on unmount
  useEffect(() => {
    return () => {
      clearCountdown();
      clearAudioTimer();
      stopSpeech();
    };
  }, [clearAudioTimer, clearCountdown]);

  const recordMistakeOnce = useCallback(
    (
      targetRound: TimedChallengeRound,
      yourZh: string | undefined,
      yourPinyin: string | undefined,
      yourEn: string
    ) => {
      if (mode !== 'challenge' || !onMistake) return;
      if (recordedRoundIdsRef.current.has(targetRound.id)) return;
      recordedRoundIdsRef.current.add(targetRound.id);

      const meta = getRoundAnswerMeta(targetRound);
      onMistake({
        lessonId,
        activityType: 'missions',
        promptZh: targetRound.promptZh,
        promptPinyin: targetRound.promptPinyin,
        promptEn: targetRound.promptEn,
        yourAnswerZh: yourZh,
        yourAnswerPinyin: yourPinyin,
        yourAnswerEn: yourEn,
        correctAnswerZh: meta.zh,
        correctAnswerPinyin: meta.pinyin,
        correctAnswerEn: meta.en,
        retryOptions: meta.retryOptions,
        correctOptionId: meta.correctOptionId,
        explanation: targetRound.hintEn,
        audioZh: targetRound.audioZh,
      });
    },
    [lessonId, mode, onMistake]
  );

  // Accurate timestamp-based countdown interval
  useEffect(() => {
    if (!started || paused || result !== null || done || !round) {
      clearCountdown();
      return;
    }

    if (remainingMsRef.current <= 0) {
      if (!roundResolvedRef.current) {
        roundResolvedRef.current = true;
        setSecondsLeft(0);
        setResult('timeout');
        setLastAttempt({ en: 'Timed out before submitting an answer' });
        setOutcomeFeedback(
          mode === 'challenge'
            ? 'Time ran out before submitting — saved to Mistake Scroll.'
            : 'Time ran out — tap Retry Round to practice again.'
        );
        playChime('wrong', mutedRef.current);
        recordMistakeOnce(
          round,
          undefined,
          undefined,
          'Timed out before submitting an answer'
        );
      }
      return;
    }

    deadlineMsRef.current = Date.now() + remainingMsRef.current;

    const id = window.setInterval(() => {
      if (deadlineMsRef.current === null) return;
      const msLeft = Math.max(0, deadlineMsRef.current - Date.now());
      remainingMsRef.current = msLeft;
      const nextSec = Math.max(0, Math.ceil(msLeft / 1000));
      setSecondsLeft(nextSec);

      if (msLeft <= 0 && !roundResolvedRef.current) {
        roundResolvedRef.current = true;
        clearCountdown();
        setResult('timeout');
        setLastAttempt({ en: 'Timed out before submitting an answer' });
        setOutcomeFeedback(
          mode === 'challenge'
            ? 'Time ran out before submitting — saved to Mistake Scroll.'
            : 'Time ran out — tap Retry Round to practice again.'
        );
        playChime('wrong', mutedRef.current);
        recordMistakeOnce(
          round,
          undefined,
          undefined,
          'Timed out before submitting an answer'
        );
      }
    }, 200);

    timerIntervalRef.current = id;

    return () => {
      if (deadlineMsRef.current !== null && !roundResolvedRef.current) {
        remainingMsRef.current = Math.max(0, deadlineMsRef.current - Date.now());
      }
      window.clearInterval(id);
      if (timerIntervalRef.current === id) {
        timerIntervalRef.current = null;
      }
      deadlineMsRef.current = null;
    };
  }, [started, paused, result, done, round, mode, clearCountdown, recordMistakeOnce]);

  const handleStart = () => {
    if (!round || started) return;
    roundResolvedRef.current = false;
    remainingMsRef.current = round.timeLimitSec * 1000;
    setSecondsLeft(round.timeLimitSec);
    setStarted(true);
    setPaused(false);
    speakMandarin(round.audioZh, muted);
  };

  const resolveSubmission = (
    ok: boolean,
    yourZh: string | undefined,
    yourPinyin: string | undefined,
    yourEn: string
  ) => {
    if (!round || roundResolvedRef.current || result !== null || secondsLeft <= 0) return;
    roundResolvedRef.current = true;
    clearCountdown();

    if (ok) {
      setWonCount((c) => c + 1);
      setResult('won');
      setLastAttempt({ zh: yourZh, pinyin: yourPinyin, en: yourEn });
      setOutcomeFeedback(`Completed with ${secondsLeft}s remaining!`);
      playChime('correct', muted);
    } else {
      setResult('wrong');
      setLastAttempt({ zh: yourZh, pinyin: yourPinyin, en: yourEn });
      setOutcomeFeedback(
        mode === 'challenge'
          ? `Not quite — compare your answer with the solution below (saved to Mistake Scroll).`
          : `Not quite — review your answer and the solution below, then try again.`
      );
      playChime('wrong', muted);
      recordMistakeOnce(round, yourZh, yourPinyin, yourEn);
    }
  };

  const handleSubmitCalendar = () => {
    if (
      !round ||
      round.mechanic !== 'calendar-pick' ||
      selMonth === null ||
      selDay === null ||
      roundResolvedRef.current
    ) {
      return;
    }
    const ok = selMonth === round.targetMonth && selDay === round.targetDay;
    const chosen = formatChineseDate(selMonth, selDay);
    resolveSubmission(ok, chosen.zh, chosen.pinyin, chosen.en);
  };

  const handleSubmitBasket = () => {
    if (!round || round.mechanic !== 'basket-grab' || roundResolvedRef.current) return;
    const ok =
      basketIds.length === round.requiredIds.length &&
      basketIds.every((id) => round.requiredIds.includes(id));
    const pickedItems = round.items.filter((i) => basketIds.includes(i.id));
    resolveSubmission(
      ok,
      pickedItems.map((i) => i.zh).join(' · ') || undefined,
      pickedItems.map((i) => i.pinyin).join(' · ') || undefined,
      pickedItems.length > 0 ? pickedItems.map((i) => i.en).join(' & ') : 'Empty basket'
    );
  };

  const handleSubmitPhone = () => {
    if (!round || round.mechanic !== 'phone-dial' || roundResolvedRef.current) return;
    const ok = dialed === round.targetDigits;
    const dialedZh = dialed
      ? dialed
          .split('')
          .map((d) => DIGIT_ZH[d]?.zh ?? d)
          .join('')
      : undefined;
    const dialedPy = dialed
      ? dialed
          .split('')
          .map((d) => DIGIT_ZH[d]?.py ?? d)
          .join(' ')
      : undefined;
    resolveSubmission(ok, dialedZh, dialedPy, dialed || '(no digits dialed)');
  };

  const handleNext = () => {
    if (rIdx < rounds.length - 1) {
      prepareRoundState(rIdx + 1, true);
    } else if (!done) {
      clearCountdown();
      clearAudioTimer();
      stopSpeech();
      setDone(true);
      const finalScore = computeTimedMissionScore(wonCount, rounds.length, hintsUsedTotal);
      const maxScore = rounds.length * TIMED_POINTS_PER_ROUND;
      if (mode === 'challenge' && !completedRunRef.current) {
        completedRunRef.current = true;
        onComplete(finalScore, maxScore);
      }
      playChime('seal', muted);
    }
  };

  const handleRetryStudyRound = () => {
    if (mode !== 'study') return;
    prepareRoundState(rIdx, true);
  };

  const handleRestartAll = () => {
    playChime('select', muted);
    resetFullRun();
  };

  const handleRequestHint = () => {
    if (hintLevel >= 1 || result !== null) return;
    playChime('hint', muted);
    setHintLevel(1);
    setHintsUsedTotal((h) => h + 1);
  };

  const maxScore = rounds.length * TIMED_POINTS_PER_ROUND;
  const finalScore = computeTimedMissionScore(wonCount, rounds.length, hintsUsedTotal);
  const stars = computeStars(finalScore, maxScore);
  const pct = round ? Math.max(0, (secondsLeft / round.timeLimitSec) * 100) : 0;
  const barColor =
    pct <= 28 ? 'bg-[#8F2028]' : pct <= 55 ? 'bg-[#B96842]' : 'bg-[#D5A34A]';
  const interactionsLocked = result !== null || secondsLeft <= 0 || !started || paused;
  const displayedBasketItems =
    round?.mechanic === 'basket-grab' ? basketOrderMap[round.id] ?? round.items : [];

  return (
    <div className="overflow-hidden border border-[#B96842]/70 bg-[#181512] shadow-2xl">
      {/* Header + Incense Timer */}
      {!done && round && (
        <div className="relative">
          <div className="relative h-44 w-full overflow-hidden bg-[#10201E]">
            <img
              src={round.bgImage}
              alt={round.titleEn}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center opacity-70"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(24, 21, 18, 0.35) 0%, rgba(24, 21, 18, 0.94) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#E5C17B] uppercase">
                  <Flame className="h-3.5 w-3.5 text-[#B96842]" />
                  <span>
                    Timed Mission {rIdx + 1} / {rounds.length}
                  </span>
                </div>
                <ChineseText
                  zh={round.titleZh}
                  pinyin={round.titlePinyin}
                  en={round.titleEn}
                  size="lg"
                  tone="light"
                  align="left"
                  zhClassName="text-2xl leading-none mt-1"
                  pinyinClassName="text-xs text-[#E5C17B]"
                  enClassName="text-xs text-[#F1E5CC]/80"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Mode Toggle */}
                <div
                  className="flex items-center border border-[#D5A34A]/45 bg-[#10201E]/90 p-0.5"
                  role="group"
                  aria-label="Timed mission mode"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (mode !== 'challenge') {
                        playChime('select', muted);
                        resetFullRun('challenge');
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      mode === 'challenge'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/75 hover:text-[#F1E5CC]'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Challenge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (mode !== 'study') {
                        playChime('select', muted);
                        resetFullRun('study');
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      mode === 'study'
                        ? 'bg-[#182D2B] text-[#E5C17B]'
                        : 'text-[#E5C17B]/75 hover:text-[#F1E5CC]'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Study</span>
                  </button>
                </div>

                {started && result === null && (
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Resume timer' : 'Pause timer'}
                    className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/55 bg-[#10201E]/80 text-[#E5C17B] hover:border-[#E5C17B]"
                  >
                    {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </button>
                )}

                <div
                  className={`flex items-center gap-2 border px-3.5 py-2 tabular-nums ${
                    pct <= 28 && started
                      ? 'border-[#A92831] bg-[#8F2028] text-[#F1E5CC]'
                      : 'border-[#D5A34A]/65 bg-[#10201E]/85 text-[#E5C17B]'
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  <span className="font-display text-lg font-bold leading-none">
                    {secondsLeft}s
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Incense Stick Progress Bar */}
          <div className="h-2 w-full bg-[#29231F]">
            <div
              className={`h-full transition-all duration-300 ease-linear ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Body */}
      <div className="silk-surface p-6 md:p-8 space-y-6">
        {!done && round ? (
          !started ? (
            <div className="flex flex-col items-center space-y-4 py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center border border-[#8F2028]/55 bg-[#8F2028] text-[#E5C17B]">
                <Timer className="h-6 w-6" />
              </span>
              <ChineseText
                zh={round.promptZh}
                pinyin={round.promptPinyin}
                size="lg"
                tone="dark"
                align="center"
              />
              <p className="max-w-lg text-xs leading-relaxed text-[#29231F]/78 md:text-sm">
                <AnnotatedProse text={round.promptEn} tone="dark" />
              </p>
              <p className="max-w-md text-xs text-[#29231F]/72">
                {mode === 'challenge'
                  ? `Challenge Mode · ${rounds.length} timed rounds (${round.timeLimitSec}s for round 1). Answers are hidden until you submit.`
                  : `Study Mode · Practice with character & Pinyin guides enabled (scores are not saved).`}
              </p>
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-2 bg-[#8F2028] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#F1E5CC] transition-transform hover:scale-[1.02] hover:bg-[#A92831]"
              >
                <Play className="h-4 w-4 fill-current text-[#E5C17B]" />
                <span>Start Timed Challenge</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {mode === 'study' && (
                <div className="border-l-2 border-[#D5A34A] bg-[#F3DFC8]/65 px-4 py-2.5 text-xs text-[#29231F]/85">
                  <strong className="text-[#8F2028]">Study Mode:</strong> Pinyin &amp; character
                  guides are visible on controls, and round retries are enabled (scores are not saved).
                </div>
              )}

              {paused && result === null && (
                <div className="flex items-center justify-between gap-3 border border-[#D5A34A] bg-[#F3DFC8]/75 px-4 py-3 text-xs font-medium text-[#29231F]">
                  <span>Incense timer paused — resume when ready to continue.</span>
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="inline-flex items-center gap-1.5 bg-[#182D2B] px-3 py-1.5 text-[11px] font-semibold text-[#E5C17B]"
                  >
                    <Play className="h-3 w-3" />
                    <span>Resume</span>
                  </button>
                </div>
              )}

              {/* Prompt Row */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#29231F]/15 pb-4">
                <div className="space-y-2">
                  <ChineseText
                    zh={round.promptZh}
                    pinyin={round.promptPinyin}
                    size="md"
                    tone="dark"
                    align="left"
                  />
                  <p className="text-xs leading-relaxed text-[#29231F]/78 md:text-sm">
                    <AnnotatedProse text={round.promptEn} tone="dark" />
                  </p>
                  {result === null && (
                    <HintPlaque
                      buttonLabel={
                        mode === 'challenge'
                          ? `Quick Hint (−${TIMED_HINT_PENALTY} pts)`
                          : 'Quick Hint'
                      }
                      hintLevel={hintLevel}
                      maxHints={1}
                      onRequestHint={handleRequestHint}
                    >
                      <p>
                        <AnnotatedProse text={round.hintEn} tone="dark" />
                      </p>
                    </HintPlaque>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakMandarin(round.audioZh, muted)}
                    className="inline-flex items-center gap-2 border border-[#8F2028]/40 bg-white/75 px-4 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Replay Audio</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestartAll}
                    className="inline-flex items-center gap-1.5 border border-[#29231F]/25 bg-white/60 px-3 py-2 text-xs text-[#29231F]/80 hover:border-[#8F2028]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>

              {/* Mechanic 1: Interactive 12-Month Chinese Wall Calendar */}
              {round.mechanic === 'calendar-pick' && (
                <div className="space-y-5 border border-[#8F2028]/30 bg-white/65 p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#8F2028] uppercase tracking-wider">
                    <CalendarDays className="h-4 w-4" />
                    <span>Step 1: Choose Month (1–12) → Step 2: Choose Day</span>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#29231F]/70">
                      <span>Month</span>
                      <ChineseText
                        zh="月"
                        pinyin="yuè"
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-[11px] leading-none"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {round.months.map((m) => {
                        const active = selMonth === m;
                        const mInfo = CHINESE_MONTHS[m];
                        const showZhGuide = mode === 'study' || result !== null;
                        const isTargetMonth = result !== null && m === round.targetMonth;
                        return (
                          <button
                            key={m}
                            type="button"
                            disabled={interactionsLocked}
                            onClick={() => {
                              playChime('select', muted);
                              if (showZhGuide && mInfo) {
                                speakMandarin(mInfo.zh, muted);
                              }
                              setSelMonth(m);
                            }}
                            className={`border px-3 py-2.5 text-center transition-colors disabled:cursor-default ${
                              isTargetMonth
                                ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                                : active
                                ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                                : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                            }`}
                          >
                            {showZhGuide && mInfo ? (
                              <ChineseText
                                zh={mInfo.zh}
                                pinyin={mInfo.py}
                                en={`${m} · ${mInfo.shortEn}`}
                                size="xs"
                                tone={active || isTargetMonth ? 'light' : 'dark'}
                                align="center"
                              />
                            ) : (
                              <div className="flex flex-col items-center leading-tight">
                                <span className="font-display text-sm font-bold">{m}</span>
                                <span className="text-[10px] opacity-75">
                                  {mInfo?.shortEn ?? `M${m}`}
                                </span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#29231F]/70">
                      <span>Date</span>
                      <ChineseText
                        zh="号"
                        pinyin="hào"
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-[11px] leading-none"
                        pinyinClassName="text-[10px] text-[#8F5B1F]"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                      {round.days.map((d) => {
                        const active = selDay === d;
                        const showZhGuide = mode === 'study' || result !== null;
                        const isTargetDay = result !== null && d === round.targetDay;
                        const dayInfo = formatChineseDay(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={interactionsLocked}
                            onClick={() => {
                              playChime('select', muted);
                              if (showZhGuide) {
                                speakMandarin(dayInfo.zh, muted);
                              }
                              setSelDay(d);
                            }}
                            className={`border py-2.5 px-1 text-center transition-colors disabled:cursor-default ${
                              isTargetDay
                                ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                                : active
                                ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                                : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                            }`}
                          >
                            {showZhGuide ? (
                              <ChineseText
                                zh={dayInfo.zh}
                                pinyin={dayInfo.py}
                                en={`${d}`}
                                size="xs"
                                tone={active || isTargetDay ? 'light' : 'dark'}
                                align="center"
                              />
                            ) : (
                              <span className="font-display text-sm font-bold">{d}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {result === null && (
                    <button
                      type="button"
                      disabled={selMonth === null || selDay === null || interactionsLocked}
                      onClick={handleSubmitCalendar}
                      className="bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                    >
                      Stamp Date
                    </button>
                  )}
                </div>
              )}

              {/* Mechanic 2: Shelf-to-Basket Sprint */}
              {round.mechanic === 'basket-grab' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {displayedBasketItems.map((item) => {
                      const inBasket = basketIds.includes(item.id);
                      const isRequired = round.requiredIds.includes(item.id);
                      const showFullVocab = mode === 'study' || result !== null;

                      let cardCls = 'border-[#29231F]/20 bg-white/80 hover:border-[#8F2028]';
                      if (result !== null && isRequired) {
                        cardCls = 'border-2 border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                      } else if (result !== null && inBasket && !isRequired) {
                        cardCls = 'border-2 border-[#8F2028] bg-[#8F2028]/20 text-[#29231F]';
                      } else if (inBasket) {
                        cardCls =
                          'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] -translate-y-0.5 shadow-md';
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={interactionsLocked}
                          onClick={() => {
                            playChime('select', muted);
                            if (showFullVocab) {
                              speakMandarin(item.zh, muted);
                            }
                            setBasketIds((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((x) => x !== item.id)
                                : [...prev, item.id]
                            );
                          }}
                          className={`flex flex-col items-center gap-2 border p-4 text-center transition-all disabled:cursor-default ${cardCls}`}
                        >
                          <VocabIllustration id={item.vocabId} accent={accent} />
                          {showFullVocab ? (
                            <ChineseText
                              zh={item.zh}
                              pinyin={item.pinyin}
                              en={item.en}
                              size="xs"
                              tone={
                                (result !== null && isRequired) || (result === null && inBasket)
                                  ? 'light'
                                  : 'dark'
                              }
                              align="center"
                            />
                          ) : (
                            <span
                              className={`text-xs font-semibold ${
                                inBasket ? 'text-[#F1E5CC]' : 'text-[#29231F]'
                              }`}
                            >
                              {item.en}
                            </span>
                          )}
                          {inBasket && result === null && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-[#E5C17B]">
                              <Check className="h-3 w-3" /> In Basket
                            </span>
                          )}
                          {result !== null && isRequired && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#E5C17B]">
                              <Check className="h-3 w-3" /> Required
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-[#8F2028]/55 bg-[#F3DFC8]/45 px-4 py-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#29231F]">
                      <ShoppingBasket className="h-4 w-4 text-[#8F2028]" />
                      <span className="tabular-nums">
                        Basket: {basketIds.length} / {round.requiredIds.length} items packed
                      </span>
                    </div>
                    {result === null && (
                      <button
                        type="button"
                        disabled={basketIds.length === 0 || interactionsLocked}
                        onClick={handleSubmitBasket}
                        className="bg-[#8F2028] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                      >
                        Checkout Now
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Mechanic 3: Spoken yāo Phone Dialpad */}
              {round.mechanic === 'phone-dial' && (
                <div className="grid gap-5 md:grid-cols-[1fr_260px]">
                  <div className="flex flex-col justify-between space-y-4 border border-[#D5A34A]/55 bg-[#10201E] p-5 text-[#F1E5CC]">
                    <div>
                      <p className="text-[11px] font-medium tracking-[0.14em] text-[#E5C17B] uppercase">
                        Spoken Number Clue
                      </p>
                      <div className="mt-2 space-y-1.5">
                        <ChineseText
                          zh={round.spokenDisplayZh}
                          pinyin={round.spokenDisplayPinyin}
                          en={result !== null ? `Number: ${round.targetDigits}` : undefined}
                          size="lg"
                          tone="light"
                          align="left"
                        />
                        {mode === 'challenge' && result === null && (
                          <p className="text-xs text-[#E5C17B]/80">
                            Read the Chinese digits or replay audio, then dial below.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[#D5A34A]/30 pt-4">
                      <p className="text-[10px] uppercase tracking-wider text-[#E5C17B]/80">
                        Dialed Digits
                      </p>
                      <p className="mt-1 font-display text-3xl tracking-[0.22em] text-[#F1E5CC] tabular-nums min-h-[38px]">
                        {dialed || '-------'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => {
                        const showDigitGuide = mode === 'study' || result !== null;
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={
                              interactionsLocked ||
                              dialed.length >= round.targetDigits.length + 2
                            }
                            onClick={() => {
                              playChime('select', muted);
                              if (showDigitGuide) {
                                speakMandarin(DIGIT_ZH[d].zh, muted);
                              }
                              setDialed((prev) => prev + d);
                            }}
                            className={`border border-[#29231F]/22 bg-white py-2.5 transition-colors hover:border-[#8F2028] hover:bg-[#F3DFC8] disabled:cursor-default ${
                              d === '0' ? 'col-span-2' : ''
                            }`}
                          >
                            <div className="flex flex-col items-center leading-none">
                              <span className="font-display text-base font-bold text-[#29231F]">
                                {d}
                              </span>
                              {showDigitGuide && (
                                <ChineseText
                                  zh={DIGIT_ZH[d].zh}
                                  pinyin={DIGIT_ZH[d].py}
                                  size="xs"
                                  tone="dark"
                                  align="center"
                                  zhClassName="text-[10px] leading-none mt-0.5"
                                  pinyinClassName="text-[10px] text-[#8F5B1F]"
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={interactionsLocked || dialed.length === 0}
                        onClick={() => setDialed((prev) => prev.slice(0, -1))}
                        aria-label="Delete last digit"
                        className="flex items-center justify-center border border-[#29231F]/22 bg-[#F3DFC8]/65 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC] disabled:opacity-40"
                      >
                        <Delete className="h-4 w-4" />
                      </button>
                    </div>

                    {result === null && (
                      <button
                        type="button"
                        disabled={dialed.length === 0 || interactionsLocked}
                        onClick={handleSubmitPhone}
                        className="w-full bg-[#8F2028] py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                      >
                        Place Call
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Post-Submission / Timeout Reveal & Outcome Bar */}
              {result !== null && (
                <div className="space-y-4 border-t border-[#29231F]/15 pt-5">
                  {answerMeta && (
                    <div
                      className={`grid gap-3 ${
                        result !== 'won' && lastAttempt ? 'md:grid-cols-2' : ''
                      }`}
                    >
                      {result !== 'won' && lastAttempt && (
                        <div className="border-l-2 border-[#8F2028] bg-[#8F2028]/8 px-4 py-3">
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

                      <div className="border-l-2 border-[#D5A34A] bg-white/75 px-4 py-3">
                        <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#8F5B1F] uppercase">
                          Mission Solution
                        </p>
                        <ChineseText
                          zh={answerMeta.zh}
                          pinyin={answerMeta.pinyin}
                          en={answerMeta.en}
                          size="md"
                          tone="dark"
                          align="left"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p
                      className={`text-sm font-semibold ${
                        result === 'won' ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {outcomeFeedback}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {result !== 'won' && mode === 'study' && (
                        <button
                          type="button"
                          onClick={handleRetryStudyRound}
                          className="inline-flex items-center gap-1.5 border border-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Retry Round</span>
                        </button>
                      )}
                      {result !== 'won' && mode === 'challenge' && (
                        <button
                          type="button"
                          onClick={handleRestartAll}
                          className="inline-flex items-center gap-1.5 border border-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restart Run</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F]"
                      >
                        <span>
                          {rIdx < rounds.length - 1 ? 'Next Sprint' : 'Finish Missions'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="flex flex-col items-center space-y-5 py-8 text-center">
            {mode === 'challenge' && <StarRow stars={stars} size="lg" />}
            <ChineseText
              zh="挑战完成！"
              pinyin="Tiǎozhàn wánchéng!"
              en={
                mode === 'challenge'
                  ? `Won ${wonCount} / ${rounds.length} missions (${hintsUsedTotal} hints) · Score ${finalScore}/${maxScore}`
                  : `Completed ${rounds.length} timed missions in Study Mode (unscored)`
              }
              size="lg"
              tone="dark"
              align="center"
            />

            {/* Mission Solutions Review */}
            <div className="w-full max-w-3xl space-y-3 border-t border-[#29231F]/12 pt-5 text-left">
              <p className="text-center text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
                Missions Reviewed ({rounds.length})
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {rounds.map((r) => {
                  const meta = getRoundAnswerMeta(r);
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 border border-[#D5A34A]/45 bg-white/80 p-3.5"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[10px] font-semibold tracking-wider text-[#8F5B1F] uppercase">
                          {r.titleEn}
                        </p>
                        <ChineseText
                          zh={meta.zh}
                          pinyin={meta.pinyin}
                          en={meta.en}
                          size="sm"
                          tone="dark"
                          align="left"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => speakMandarin(r.audioZh, muted)}
                        aria-label={`Hear ${r.titleEn}`}
                        className="shrink-0 border border-[#8F2028]/30 p-2 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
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
                  onClick={() => resetFullRun('challenge')}
                  className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Switch to Challenge Mode</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartAll}
                className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Check, Clock, HelpCircle, Lock, Play, X } from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generateTimeTravelerTasks } from '../../../data/trainingWorldContent';
import {
  ReviewRecord,
  SavedActivitySession,
  TimeEraId,
  TimeEraTask,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';

interface TimeTravelerPayload {
  tasks: TimeEraTask[];
  idx: number;
  started: boolean;
  score: number;
  hintsUsed: number;
  unlockedEras: TimeEraId[];
  review: ReviewRecord[];
}

interface TimeTravelerProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<TimeTravelerPayload>;
  onSaveSession: (progressLabel: string, payload: TimeTravelerPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const ERA_META: Record<
  TimeEraId,
  { zh: string; pinyin: string; en: string; bgClass: string; desc: string }
> = {
  past: {
    zh: '过去 · 往昔',
    pinyin: 'Guòqù · Wǎngxī',
    en: 'Past Era',
    bgClass: 'from-[#3A2B20]/90 via-[#1E2421]/92 to-[#10201E]',
    desc: 'Unlock historical & leap-year calendar records.',
  },
  present: {
    zh: '现在 · 当下',
    pinyin: 'Xiànzài · Dāngxià',
    en: 'Present Era',
    bgClass: 'from-[#182D2B]/95 via-[#1C3632]/90 to-[#10201E]',
    desc: 'Navigate today, yesterday, and tomorrow shifts.',
  },
  future: {
    zh: '未来 · 将来',
    pinyin: 'Wèilái · Jiānglái',
    en: 'Future Era',
    bgClass: 'from-[#4B1D24]/88 via-[#1A2628]/94 to-[#10201E]',
    desc: 'Assemble future dates and confirm schedules.',
  },
};

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TimeTraveler: React.FC<TimeTravelerProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    savedSession.difficulty === difficulty &&
    savedSession.payload.tasks.length > 0;

  const [tasks, setTasks] = useState<TimeEraTask[]>(() =>
    canRestore ? savedSession.payload.tasks : generateTimeTravelerTasks(scope, difficulty)
  );
  const [idx, setIdx] = useState<number>(() => (canRestore ? savedSession.payload.idx : 0));
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession.payload.started : false
  );
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [unlockedEras, setUnlockedEras] = useState<TimeEraId[]>(() =>
    canRestore ? savedSession.payload.unlockedEras : []
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );

  // Per-task interactive state
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [dialYear, setDialYear] = useState<string>('');
  const [dialMonth, setDialMonth] = useState<string>('');
  const [dialDay, setDialDay] = useState<string>('');
  const [dialWeek, setDialWeek] = useState<string>('');
  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState(false);

  const task = tasks[idx];
  const maxScore = tasks.length * 10;

  useEffect(() => {
    if (done) return;
    onSaveSession(`Era ${idx + 1}/${tasks.length}`, {
      tasks,
      idx,
      started,
      score,
      hintsUsed,
      unlockedEras,
      review,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, idx, started, score, hintsUsed, unlockedEras, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const resetInputs = () => {
    setPickedOption(null);
    setPickedDay(null);
    setDialYear('');
    setDialMonth('');
    setDialDay('');
    setDialWeek('');
    setChecked(null);
    setShowHint(false);
  };

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    const nextTasks = generateTimeTravelerTasks(scope, difficulty);
    setTasks(nextTasks);
    setIdx(0);
    setScore(0);
    setHintsUsed(0);
    setUnlockedEras([]);
    setReview([]);
    setDone(false);
    resetInputs();
    setStarted(true);
  };

  const recordOutcome = (isCorrect: boolean, userZh: string, userPy: string, userEn: string) => {
    if (!task) return;
    setChecked(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      playChime('correct', muted);
      speakMandarin(task.answerZh, muted);
      setScore((s) => s + (showHint ? 7 : 10));
      setUnlockedEras((prev) => (prev.includes(task.era) ? prev : [...prev, task.era]));
    } else {
      playChime('wrong', muted);
    }

    setReview((prev) => [
      ...prev.filter((r) => r.id !== task.id),
      {
        id: task.id,
        label: `${ERA_META[task.era].en} · ${task.kindLabel}`,
        promptZh: task.promptZh,
        promptPinyin: task.promptPinyin,
        promptEn: task.promptEn,
        yourAnswerZh: userZh,
        yourAnswerPinyin: userPy,
        yourAnswerEn: userEn,
        correctZh: task.answerZh,
        correctPinyin: task.answerPinyin,
        correctEn: task.answerEn,
        correct: isCorrect,
        explanation: task.explanation,
        audioZh: task.answerZh,
        source: task.source,
      },
    ]);
  };

  const handleOptionCheck = (optId: string) => {
    if (!task || checked !== null || !task.options) return;
    setPickedOption(optId);
    const opt = task.options.find((o) => o.id === optId);
    recordOutcome(
      optId === task.correctOptionId,
      opt?.zh ?? '',
      opt?.pinyin ?? '',
      opt?.en ?? ''
    );
  };

  const handleCalendarCheck = (dayNum: number) => {
    if (!task || !task.calendar || checked !== null) return;
    setPickedDay(dayNum);
    const isCorrect = dayNum === task.calendar.targetDay;
    recordOutcome(isCorrect, `${dayNum}日`, `day ${dayNum}`, `Day ${dayNum}`);
  };

  const handleDialSubmit = () => {
    if (!task || !task.buildTiles || checked !== null) return;
    const bt = task.buildTiles;
    const isCorrect =
      dialYear === bt.correctYearId &&
      dialMonth === bt.correctMonthId &&
      dialDay === bt.correctDayId &&
      dialWeek === bt.correctWeekdayId;
    const pickLabel = (arr: typeof bt.yearOptions, id: string) => arr.find((x) => x.id === id);
    const y = pickLabel(bt.yearOptions, dialYear);
    const m = pickLabel(bt.monthOptions, dialMonth);
    const d = pickLabel(bt.dayOptions, dialDay);
    const w = pickLabel(bt.weekdayOptions, dialWeek);
    recordOutcome(
      isCorrect,
      `${y?.zh ?? ''}${m?.zh ?? ''}${d?.zh ?? ''}，${w?.zh ?? ''}`,
      `${y?.pinyin ?? ''} ${m?.pinyin ?? ''} ${d?.pinyin ?? ''}, ${w?.pinyin ?? ''}`,
      `${m?.en ?? ''} ${d?.en ?? ''}, ${y?.en ?? ''}`
    );
  };

  const handleNext = () => {
    stopSpeech();
    if (idx < tasks.length - 1) {
      setIdx((i) => i + 1);
      resetInputs();
    } else {
      playChime('seal', muted);
      setDone(true);
      onComplete(score, maxScore);
    }
  };

  const stars = score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;
  const activeEra = task ? ERA_META[task.era] : ERA_META.present;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="时光旅人"
        pinyin="Shíguāng lǚrén"
        en="Time Traveler"
        scope={scope}
        difficulty={difficulty}
        progressText={`Checkpoint ${Math.min(idx + 1, tasks.length)}/${tasks.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative overflow-hidden">
        {/* Full-bleed Celestial Observatory & Time Portal Backdrop */}
        <img
          src={TRAINING_WORLD_ASSETS.timePortal}
          alt="Ancient Chinese celestial observatory terrace with bronze and jade armillary sphere time portal"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-52 transition-transform duration-700"
          style={{
            transform:
              started && task
                ? task.era === 'past'
                  ? 'scale(1.06) translateX(2%)'
                  : task.era === 'future'
                  ? 'scale(1.06) translateX(-2%)'
                  : 'scale(1.02)'
                : 'scale(1)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              started && task
                ? task.era === 'past'
                  ? 'linear-gradient(180deg, rgba(64,46,28,0.68) 0%, rgba(16,32,30,0.48) 55%, rgba(16,32,30,0.92) 100%)'
                  : task.era === 'future'
                  ? 'linear-gradient(180deg, rgba(22,26,48,0.72) 0%, rgba(16,32,30,0.52) 55%, rgba(16,32,30,0.92) 100%)'
                  : 'linear-gradient(180deg, rgba(16,32,30,0.58) 0%, rgba(16,32,30,0.42) 55%, rgba(16,32,30,0.92) 100%)'
                : 'linear-gradient(180deg, rgba(16,32,30,0.55) 0%, rgba(16,32,30,0.42) 55%, rgba(16,32,30,0.92) 100%)',
          }}
        />

        {/* Rotating Armillary Portal Rings */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 260"
          className="pointer-events-none absolute left-1/2 top-8 h-64 w-64 -translate-x-1/2 opacity-22 md:h-80 md:w-80"
        >
          <circle cx="130" cy="130" r="118" fill="none" stroke="#E5C17B" strokeWidth="1" strokeDasharray="6 8" className="origin-center animate-portal-spin" />
          <circle cx="130" cy="130" r="96" fill="none" stroke="#9AD0C2" strokeWidth="1.2" strokeDasharray="18 10" className="origin-center animate-portal-spin-reverse" />
          <circle cx="130" cy="130" r="70" fill="none" stroke="#D5A34A" strokeWidth="0.9" />
        </svg>

        <div className="relative z-10">
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="三世历法，皆已贯通！"
                titlePinyin="Sān shì lìfǎ, jiē yǐ guàntōng!"
                titleEn="Past, Present & Future Checkpoints Unlocked"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Eras Unlocked', value: `${unlockedEras.length} / 3` },
                  { label: 'Hints Used', value: `${hintsUsed}` },
                ]}
                reviewItems={review}
                difficulty={difficulty}
                muted={muted}
                onReplay={handleFreshRun}
                onBackToHub={onBackToHub}
                onNextDifficulty={onNextDifficulty}
              />
            </div>
          ) : !started ? (
            <div className="mx-auto max-w-3xl space-y-6 px-6 py-12">
              <div className="grid gap-3 sm:grid-cols-3">
                {(['past', 'present', 'future'] as TimeEraId[]).map((eraId) => (
                  <div
                    key={eraId}
                    className={`border border-[#D5A34A]/55 bg-gradient-to-b p-4 backdrop-blur-sm ${ERA_META[eraId].bgClass}`}
                  >
                    <Clock className="mb-2 h-4 w-4 text-[#E5C17B]" />
                    <ChineseText
                      zh={ERA_META[eraId].zh}
                      pinyin={ERA_META[eraId].pinyin}
                      en={ERA_META[eraId].en}
                      size="sm"
                      tone="light"
                      align="left"
                    />
                    <p className="mt-2 text-xs text-[#F1E5CC]/82">{ERA_META[eraId].desc}</p>
                  </div>
                ))}
              </div>

              <div className="silk-surface imperial-shadow space-y-4 border border-[#D5A34A]/70 p-7">
                <p className="text-xs font-semibold text-[#8F2028]">
                  Celestial Observatory · Dynamic Calendar Gates
                </p>
                <p className="text-sm leading-relaxed text-[#29231F]/88">
                  Journey across Past, Present, and Future using dynamically generated Gregorian dates and mathematically exact weekdays (including leap-year February 29 dates). Solving each Chinese calendar gate turns the armillary ring and unlocks the next era.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playChime('enter', muted);
                    setStarted(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Activate Time Portal</span>
                </button>
              </div>
            </div>
          ) : (
            task && (
              <div className="p-5 md:p-8">
                {/* Three-Era Timeline Portal Bar */}
                <div className="mb-6 grid grid-cols-3 gap-2 md:gap-4">
                  {(['past', 'present', 'future'] as TimeEraId[]).map((eraId) => {
                    const isActive = task.era === eraId;
                    const isUnlocked = unlockedEras.includes(eraId);
                    return (
                      <div
                        key={eraId}
                        className={`flex items-center justify-between gap-2 border px-3 py-2.5 backdrop-blur-md transition-all ${
                          isActive
                            ? 'border-[#E5C17B] bg-[#10201E]/92 shadow-[0_0_24px_rgba(229,193,123,0.3)]'
                            : 'border-[#D5A34A]/30 bg-[#10201E]/60 opacity-80'
                        }`}
                      >
                        <ChineseText
                          zh={ERA_META[eraId].zh.split(' · ')[0]}
                          pinyin={ERA_META[eraId].pinyin.split(' · ')[0]}
                          en={ERA_META[eraId].en}
                          size="xs"
                          tone="light"
                          align="left"
                        />
                        {isUnlocked ? (
                          <Check className="h-4 w-4 shrink-0 text-[#9AD0C2]" />
                        ) : isActive ? (
                          <Calendar className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#F1E5CC]/45" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Active Challenge Observatory Desk */}
                <div className="animate-stage-in silk-surface imperial-shadow mx-auto max-w-4xl space-y-5 border border-[#D5A34A]/75 p-5 md:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#29231F]/15 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#8F2028]">
                        {activeEra.en} · {task.kindLabel}
                      </span>
                      <SourceBadge kind={task.source} tone="dark" />
                    </div>
                    <span className="text-xs font-semibold text-[#8F5B1F] tabular-nums">
                      Score: {score} / {maxScore}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-sm font-semibold text-[#29231F]">{task.promptEn}</p>
                    <div className="inline-block border border-[#D5A34A]/45 bg-white/88 px-5 py-3.5 shadow-sm">
                      <ChineseText
                    zh={task.promptZh}
                    pinyin={task.promptPinyin}
                    size="lg"
                    tone="dark"
                    align="left"
                  />
                </div>
              </div>

              {/* Interaction A: Multiple-choice weekday / phone */}
              {task.options && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {task.options.map((opt) => {
                    const isCorrect = opt.id === task.correctOptionId;
                    const isChosen = pickedOption === opt.id;
                    let cls = 'border-[#29231F]/20 bg-white/85 hover:border-[#8F2028]';
                    if (checked !== null) {
                      if (isCorrect) cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                      else if (isChosen) cls = 'border-[#8F2028] bg-[#8F2028]/15';
                      else cls = 'border-[#29231F]/10 opacity-55';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={checked !== null}
                        onClick={() => handleOptionCheck(opt.id)}
                        className={`flex min-h-[60px] items-center justify-between gap-2 border-2 p-3.5 text-left transition-colors ${cls}`}
                      >
                        <ChineseText
                          zh={opt.zh}
                          pinyin={opt.pinyin}
                          en={difficulty === 'easy' || checked !== null ? opt.en : undefined}
                          size="sm"
                          tone={checked !== null && isCorrect ? 'light' : 'dark'}
                          align="left"
                        />
                        {checked !== null && isCorrect && <Check className="h-4 w-4 text-[#E5C17B]" />}
                        {checked !== null && isChosen && !isCorrect && <X className="h-4 w-4 text-[#8F2028]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Interaction B: Real Gregorian Calendar Pin */}
              {task.calendar && (
                <div className="space-y-3 border border-[#D5A34A]/50 bg-white/90 p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[#182D2B]">
                    <span>
                      {task.calendar.year} · Month {task.calendar.month}
                    </span>
                    <span className="text-[#8F5B1F]">Tap the exact day</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#8F5B1F]">
                    {WEEKDAY_HEADERS.map((h) => (
                      <div key={h} className="py-1">{h}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: task.calendar.firstWeekdaySun0 }).map((_, i) => (
                      <div key={`pad-${i}`} />
                    ))}
                    {Array.from({ length: task.calendar.daysInMonth }).map((_, i) => {
                      const dNum = i + 1;
                      const isTarget = dNum === task.calendar!.targetDay;
                      const isPicked = pickedDay === dNum;
                      let cls = 'border-[#29231F]/15 bg-[#FBF6EC] text-[#29231F] hover:border-[#8F2028] hover:bg-white';
                      if (checked !== null) {
                        if (isTarget) cls = 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B] font-bold';
                        else if (isPicked) cls = 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]';
                        else cls = 'border-[#29231F]/10 bg-white/50 opacity-50';
                      }
                      return (
                        <button
                          key={dNum}
                          type="button"
                          disabled={checked !== null}
                          onClick={() => handleCalendarCheck(dNum)}
                          className={`flex h-10 items-center justify-center border text-xs tabular-nums transition-colors ${cls}`}
                        >
                          {dNum}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Interaction C: Four-Dial Chinese Date Assembly */}
              {task.buildTiles && (
                <div className="space-y-4 border border-[#D5A34A]/50 bg-white/85 p-4">
                  {[
                    { label: '1. Year (年)', opts: task.buildTiles.yearOptions, val: dialYear, set: setDialYear },
                    { label: '2. Month (月)', opts: task.buildTiles.monthOptions, val: dialMonth, set: setDialMonth },
                    { label: '3. Day (日)', opts: task.buildTiles.dayOptions, val: dialDay, set: setDialDay },
                    { label: '4. Weekday (星期)', opts: task.buildTiles.weekdayOptions, val: dialWeek, set: setDialWeek },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <span className="text-[11px] font-bold tracking-[0.08em] text-[#8F5B1F] uppercase">
                        {row.label}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {row.opts.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={checked !== null}
                            onClick={() => {
                              playChime('select', muted);
                              row.set(opt.id);
                            }}
                            className={`min-h-[46px] border-2 px-3.5 py-2 transition-colors ${
                              row.val === opt.id
                                ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                                : 'border-[#29231F]/18 bg-[#FBF6EC] text-[#29231F] hover:border-[#8F2028]'
                            }`}
                          >
                            <ChineseText
                              zh={opt.zh}
                              pinyin={opt.pinyin}
                              size="xs"
                              tone={row.val === opt.id ? 'light' : 'dark'}
                              align="center"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {checked === null && (
                    <button
                      type="button"
                      disabled={!dialYear || !dialMonth || !dialDay || !dialWeek}
                      onClick={handleDialSubmit}
                      className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase hover:bg-[#A92831] disabled:opacity-40"
                    >
                      <span>Lock Temporal Dials</span>
                    </button>
                  )}
                </div>
              )}

              {/* Hint or Feedback */}
              {checked === null ? (
                showHint ? (
                  <p className="border-l-2 border-[#D5A34A] bg-white/75 px-3 py-2 text-xs text-[#29231F]/85">
                    <strong>Hint:</strong> {task.hint}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playChime('hint', muted);
                      setShowHint(true);
                      setHintsUsed((h) => h + 1);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#8F5B1F]/40 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#8F5B1F] hover:border-[#8F2028]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Show Hint</span>
                  </button>
                )
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#29231F]/15 pt-4">
                  <div className="space-y-1.5">
                    <p
                      className={`text-sm font-bold ${
                        checked === 'correct' ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {checked === 'correct'
                        ? 'Gate seal unlocked!'
                        : 'Checkpoint missed — review exact calendar date:'}
                    </p>
                    <ChineseText
                      zh={task.answerZh}
                      pinyin={task.answerPinyin}
                      en={task.answerEn}
                      size="md"
                      tone="dark"
                      align="left"
                    />
                    <p className="text-xs text-[#29231F]/80">{task.explanation}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase hover:bg-[#A92831]"
                  >
                    <span>{idx < tasks.length - 1 ? 'Next Checkpoint' : 'Complete Journey'}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      )}
        </div>
      </div>
    </div>
  );
};

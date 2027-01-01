import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  HelpCircle,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generateBalloonSet } from '../../../data/trainingWorldContent';
import {
  BalloonItem,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { getChineseSpeechStatus, playChime, playGameSfx, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

interface BalloonSessionPayload {
  items: BalloonItem[];
  poppedIds: string[];
  missedIds: string[];
  activeId: string | null;
  started: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  hintsUsed: number;
  review: ReviewRecord[];
}

interface BalloonChallengeProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<BalloonSessionPayload>;
  onSaveSession: (progressLabel: string, payload: BalloonSessionPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

export const BalloonChallenge: React.FC<BalloonChallengeProps> = ({
  scope,
  difficulty,
  includeExtras,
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
    savedSession.includeOptionalExtras === includeExtras &&
    savedSession.payload.items.length > 0;

  const [items, setItems] = useState<BalloonItem[]>(() =>
    canRestore
      ? savedSession.payload.items
      : generateBalloonSet(scope, difficulty, includeExtras)
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession.payload.started : false
  );
  const [poppedIds, setPoppedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.poppedIds : []
  );
  const [missedIds, setMissedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.missedIds : []
  );
  const [activeId, setActiveId] = useState<string | null>(() =>
    canRestore ? savedSession.payload.activeId : null
  );
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [answered, setAnswered] = useState<boolean>(false);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [streak, setStreak] = useState<number>(() => (canRestore ? savedSession.payload.streak : 0));
  const [bestStreak, setBestStreak] = useState<number>(() =>
    canRestore ? savedSession.payload.bestStreak : 0
  );
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );
  const [done, setDone] = useState(false);

  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const activeItem = items.find((b) => b.id === activeId) ?? null;
  const maxScore = items.length * 10;

  useEffect(() => {
    if (done) return;
    onSaveSession(`${poppedIds.length}/${items.length} popped`, {
      items,
      poppedIds,
      missedIds,
      activeId,
      started,
      score,
      streak,
      bestStreak,
      hintsUsed,
      review,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, poppedIds, missedIds, activeId, started, score, streak, bestStreak, hintsUsed, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    const nextItems = generateBalloonSet(scope, difficulty, includeExtras);
    setItems(nextItems);
    setPoppedIds([]);
    setMissedIds([]);
    setActiveId(null);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const handleSelectBalloon = (item: BalloonItem) => {
    if (poppedIds.includes(item.id) || answered) return;
    playGameSfx('pickup', muted);
    setActiveId(item.id);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);
    if (item.audioZh && (item.kind === 'listening' || !muted)) {
      speakMandarin(item.audioZh, muted);
    }
  };

  const handleAnswer = (optId: string) => {
    if (!activeItem || answered) return;
    const isCorrect = optId === activeItem.correctOptionId;
    const pickedOpt = activeItem.options.find((o) => o.id === optId);
    const correctOpt = activeItem.options.find((o) => o.id === activeItem.correctOptionId);

    setSelectedOptId(optId);
    setAnswered(true);

    if (isCorrect) {
      playChime('correct', muted);
      const pts = showHint ? 7 : 10;
      setScore((s) => s + pts);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      playChime('wrong', muted);
      setStreak(0);
      setMissedIds((prev) => (prev.includes(activeItem.id) ? prev : [...prev, activeItem.id]));
    }

    setPoppedIds((prev) => (prev.includes(activeItem.id) ? prev : [...prev, activeItem.id]));
    setReview((prev) => [
      ...prev.filter((r) => r.id !== activeItem.id),
      {
        id: activeItem.id,
        label: activeItem.kindLabel,
        promptZh: activeItem.promptZh,
        promptPinyin: activeItem.promptPinyin,
        promptEn: activeItem.promptEn,
        yourAnswerZh: pickedOpt?.zh,
        yourAnswerPinyin: pickedOpt?.pinyin,
        yourAnswerEn: pickedOpt?.en,
        correctZh: correctOpt?.zh ?? '',
        correctPinyin: correctOpt?.pinyin ?? '',
        correctEn: correctOpt?.en ?? '',
        correct: isCorrect,
        explanation: activeItem.explanation,
        audioZh: activeItem.audioZh ?? correctOpt?.zh,
        source: activeItem.source,
      },
    ]);
  };

  const handleContinueSky = () => {
    stopSpeech();
    setActiveId(null);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);

    if (poppedIds.length >= items.length) {
      playChime('seal', muted);
      setDone(true);
      onComplete(score, maxScore);
    }
  };

  const handleRedeemMissed = () => {
    const missedItems = items.filter((b) => missedIds.includes(b.id));
    if (missedItems.length === 0) return;
    playChime('select', muted);
    setPoppedIds((prev) => prev.filter((id) => !missedIds.includes(id)));
    setMissedIds([]);
    setActiveId(missedItems[0].id);
    setAnswered(false);
    setSelectedOptId(null);
    setShowHint(false);
  };

  const stars = score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="气球挑战"
        pinyin="Qìqiú tiǎozhàn"
        en="Chinese Balloon Challenge"
        scope={scope}
        difficulty={difficulty}
        progressText={`Popped ${poppedIds.length}/${items.length} · Streak ${streak}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative overflow-hidden">
        {/* Full-bleed Illustrated Festival Sky Backdrop */}
        <img
          src={TRAINING_WORLD_ASSETS.balloonFestival}
          alt="Traditional Chinese silk lantern and hot-air balloon festival above terraced dusk mountains"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-58"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,32,30,0.62) 0%, rgba(16,32,30,0.28) 42%, rgba(16,32,30,0.88) 100%)',
          }}
        />

        <div className="relative z-10">
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="满天彩球，尽数揭晓！"
                titlePinyin="Mǎntiān cǎiqiú, jìnshù jiēxiǎo!"
                titleEn="Every Festival Balloon Popped & Reviewed"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Balloons', value: `${items.length}` },
                  { label: 'Best Streak', value: `${bestStreak}` },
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
            <div className="mx-auto max-w-3xl space-y-8 px-6 py-12 text-center">
              <div className="flex flex-wrap items-end justify-center gap-6 py-2">
                {items.slice(0, 5).map((b, i) => (
                  <div
                    key={b.id}
                    className="animate-balloon-bob flex flex-col items-center"
                    style={{
                      animationDelay: `${i * 0.45}s`,
                      marginBottom: `${[10, 28, 4, 24, 14][i % 5]}px`,
                    }}
                  >
                    <div
                      className="relative flex h-24 w-20 items-center justify-center rounded-[52%_52%_44%_44%] border border-[#E5C17B]/85 shadow-[0_14px_30px_rgba(0,0,0,0.5),0_0_24px_rgba(229,193,123,0.28)]"
                      style={{
                        background: `radial-gradient(circle at 32% 28%, rgba(255,244,214,0.45), transparent 46%), linear-gradient(180deg, ${b.colorHex} 0%, #10201E 135%)`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-2 left-1/2 w-[58%] -translate-x-1/2 rounded-[50%] border-x border-[#E5C17B]/25"
                      />
                      <ChineseText
                        zh={b.sealChar}
                        pinyin={b.sealPinyin}
                        size="seal"
                        tone="light"
                        align="center"
                        zhClassName="text-xl leading-none drop-shadow"
                        pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
                      />
                    </div>
                    <span className="h-3 w-4 rounded-b-sm border border-[#D5A34A]/60 bg-[#2C1F17]" />
                    <span className="h-4 w-px bg-[#D5A34A]/70" />
                    <span className="h-2.5 w-1.5 rounded-full bg-[#D5A34A]/80" />
                  </div>
                ))}
              </div>

              <div className="silk-surface imperial-shadow space-y-4 border border-[#D5A34A]/70 p-7 text-left">
                <p className="text-xs font-semibold text-[#8F2028]">
                  Sunset Sky Terrace · {items.length} Floating Silk Balloons
                </p>
                <p className="text-sm leading-relaxed text-[#29231F]/88">
                  Choose any illuminated silk balloon drifting across the valley sky to pop its lantern seal and uncover a hidden Chinese challenge — vocabulary recall, meanings, Pinyin checks, sentence completions, grammar, listening, or comprehension. Pinyin always stays directly beneath every visible Chinese phrase.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <span className="text-xs font-medium text-[#8F5B1F]">
                    Difficulty: {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} · {items.length} Balloons
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('enter', muted);
                      setStarted(true);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                    <span>Launch Festival</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 p-5 md:p-8">
              {!speechStatus.hasChineseVoice && <VoiceCapabilityNotice kind="tts-unavailable" />}

              {/* Organic Drifting Balloon Sky Stage */}
              <div className="relative overflow-hidden border border-[#D5A34A]/35 bg-[#10201E]/45 px-4 py-7 backdrop-blur-[2px] md:px-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E5C17B]">
                  <span className="font-semibold">
                    {activeItem ? 'Seal broken — answer the revealed scroll below' : 'Tap any drifting balloon to pop and reveal its challenge'}
                  </span>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span>Score: {score}</span>
                    <span>Streak: {streak}</span>
                    {missedIds.length > 0 && !activeItem && (
                      <button
                        type="button"
                        onClick={handleRedeemMissed}
                        className="border border-[#E5C17B]/70 bg-[#8F2028]/85 px-3 py-1.5 text-[11px] font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        Redeem Missed ({missedIds.length})
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 items-end gap-x-4 gap-y-5 sm:grid-cols-3 md:grid-cols-5">
                  {items.map((balloon, idx) => {
                    const isPopped = poppedIds.includes(balloon.id);
                    const isMissed = missedIds.includes(balloon.id);
                    const isSelected = activeId === balloon.id;
                    const offsetPx = [0, 18, 8, 22, 4][idx % 5];

                    return (
                      <button
                        key={balloon.id}
                        type="button"
                        disabled={isPopped && !isSelected}
                        onClick={() => handleSelectBalloon(balloon)}
                        style={{ paddingBottom: isPopped ? 0 : `${offsetPx}px` }}
                        className={`group flex flex-col items-center justify-center transition-transform duration-300 ${
                          isPopped
                            ? 'cursor-default opacity-45'
                            : isSelected
                            ? 'scale-105'
                            : 'hover:-translate-y-2 hover:scale-105'
                        }`}
                      >
                        <div
                          className={`relative flex h-24 w-[76px] items-center justify-center rounded-[52%_52%_44%_44%] border transition-all ${
                            !isPopped && !isSelected ? 'animate-balloon-bob' : ''
                          } ${
                            isSelected
                              ? 'border-[#E5C17B] shadow-[0_0_28px_rgba(229,193,123,0.65)] ring-2 ring-[#E5C17B]/60'
                              : isPopped
                              ? isMissed
                                ? 'border-[#B96842]/75'
                                : 'border-[#9AD0C2]/55'
                              : 'border-[#E5C17B]/75 shadow-[0_14px_26px_rgba(0,0,0,0.48)]'
                          }`}
                          style={{
                            background: isPopped
                              ? 'rgba(24,45,43,0.75)'
                              : `radial-gradient(circle at 30% 24%, rgba(255,244,214,0.42), transparent 44%), linear-gradient(180deg, ${balloon.colorHex} 0%, rgba(16,32,30,0.92) 135%)`,
                            animationDelay: `${idx * 0.35}s`,
                          }}
                        >
                          {!isPopped && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-2 left-1/2 w-[56%] -translate-x-1/2 rounded-[50%] border-x border-[#E5C17B]/25"
                            />
                          )}

                          {isPopped ? (
                            isMissed ? (
                              <X className="h-5 w-5 text-[#E5C17B]" />
                            ) : (
                              <Check className="h-5 w-5 text-[#9AD0C2]" />
                            )
                          ) : (
                            <ChineseText
                              zh={balloon.sealChar}
                              pinyin={balloon.sealPinyin}
                              size="seal"
                              tone="light"
                              align="center"
                              zhClassName="text-xl leading-none drop-shadow"
                              pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
                            />
                          )}

                          {!isPopped && (
                            <span
                              className="absolute -bottom-2 h-2.5 w-3.5 rounded-b-sm border border-[#D5A34A]/60"
                              style={{ backgroundColor: balloon.accentHex }}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <span className="mt-2 h-4 w-px bg-[#D5A34A]/55" aria-hidden="true" />
                        <span className="text-[11px] font-medium text-[#F1E5CC]/85">
                          {isPopped ? (isMissed ? 'Missed' : 'Cleared') : `Balloon ${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Revealed Challenge Scroll */}
              {activeItem ? (
                <div className="animate-stage-in silk-surface imperial-shadow space-y-5 border border-[#D5A34A]/75 p-5 md:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/15 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 bg-[#8F2028] px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-[#F1E5CC] uppercase">
                        <Sparkles className="h-3 w-3 text-[#E5C17B]" />
                        {activeItem.kindLabel}
                      </span>
                      <SourceBadge kind={activeItem.source} tone="dark" />
                    </div>
                {activeItem.audioZh && (
                  <button
                    type="button"
                    onClick={() => speakMandarin(activeItem.audioZh!, muted)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F2028]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Listen</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-[#29231F]">{activeItem.promptEn}</p>
                {activeItem.promptZh && (
                  <div className="inline-block border-l-4 border-[#8F2028] bg-white/80 px-4 py-3">
                    <ChineseText
                      zh={activeItem.promptZh}
                      pinyin={activeItem.promptPinyin ?? ''}
                      size="lg"
                      tone="dark"
                      align="left"
                    />
                  </div>
                )}
                {activeItem.kind === 'listening' && !speechStatus.hasChineseVoice && (
                  <p className="text-xs italic text-[#8F5B1F]">
                    Clue: Meaning is “{activeItem.options.find((o) => o.id === activeItem.correctOptionId)?.en}”.
                  </p>
                )}
              </div>

              {/* Answer Options — Pinyin always visible */}
              <div className="grid gap-3 sm:grid-cols-2">
                {activeItem.options.map((opt) => {
                  const isCorrect = opt.id === activeItem.correctOptionId;
                  const isChosen = selectedOptId === opt.id;
                  let cls =
                    'border-[#29231F]/20 bg-white/85 text-[#29231F] hover:border-[#8F2028]';
                  if (answered) {
                    if (isCorrect) {
                      cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                    } else if (isChosen) {
                      cls = 'border-[#8F2028] bg-[#8F2028]/15 text-[#29231F]';
                    } else {
                      cls = 'border-[#29231F]/12 bg-white/45 opacity-60';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswer(opt.id)}
                      className={`flex min-h-[60px] items-center justify-between gap-3 border-2 p-3.5 text-left transition-colors ${cls}`}
                    >
                      {activeItem.kind === 'meaning-match' ? (
                        <span className="text-sm font-semibold leading-snug md:text-base">
                          {opt.zh}
                        </span>
                      ) : (
                        <ChineseText
                          zh={opt.zh}
                          pinyin={opt.pinyin}
                          en={
                            answered ||
                            (difficulty === 'easy' &&
                              activeItem.kind !== 'vocab-recall' &&
                              activeItem.kind !== 'listening' &&
                              activeItem.kind !== 'pinyin-match')
                              ? opt.en
                              : undefined
                          }
                          size="md"
                          tone={answered && isCorrect ? 'light' : 'dark'}
                          align="left"
                        />
                      )}
                      {answered && isCorrect && (
                        <Check className="h-5 w-5 shrink-0 text-[#E5C17B]" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <X className="h-5 w-5 shrink-0 text-[#8F2028]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Hint / Feedback Bar */}
              {!answered ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {showHint ? (
                    <p className="border-l-2 border-[#D5A34A] bg-white/75 px-3 py-2 text-xs text-[#29231F]/85">
                      <strong>Hint:</strong> {activeItem.hint}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playChime('hint', muted);
                        setShowHint(true);
                        setHintsUsed((h) => h + 1);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F5B1F]/40 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#8F5B1F] hover:border-[#8F2028]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Reveal Hint</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#29231F]/15 pt-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={`text-sm font-bold ${
                        selectedOptId === activeItem.correctOptionId
                          ? 'text-[#182D2B]'
                          : 'text-[#8F2028]'
                      }`}
                    >
                      {selectedOptId === activeItem.correctOptionId
                        ? 'Crisp pop! Seal earned.'
                        : 'Not quite — review the answer above.'}
                    </p>
                    <p className="text-xs leading-relaxed text-[#29231F]/82">
                      {activeItem.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleContinueSky}
                    className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase hover:bg-[#A92831]"
                  >
                    <span>
                      {poppedIds.length >= items.length ? 'Finish & Review' : 'Next Balloon'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-[#D5A34A]/30 bg-[#182D2B]/60 p-5 text-center text-xs text-[#F1E5CC]/80">
              Select any glowing balloon above to burst it open and uncover your next challenge.
            </div>
          )}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};

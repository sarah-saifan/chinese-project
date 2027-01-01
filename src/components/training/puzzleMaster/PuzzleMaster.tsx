import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { shuffle } from '../../../data/dynamicExercises';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generatePuzzleMasterSet } from '../../../data/trainingWorldContent';
import {
  PuzzleChunk,
  PuzzleMasterItem,
  ReviewRecord,
  SavedActivitySession,
  SyntaxRole,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';

interface PuzzleMasterPayload {
  puzzles: PuzzleMasterItem[];
  idx: number;
  orderIds: string[];
  started: boolean;
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
}

interface PuzzleMasterProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<PuzzleMasterPayload>;
  onSaveSession: (progressLabel: string, payload: PuzzleMasterPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const ROLE_COLORS: Record<SyntaxRole, string> = {
  time: 'border-b-[#B96842]',
  subject: 'border-b-[#182D2B]',
  modal: 'border-b-[#D5A34A]',
  verb: 'border-b-[#8F2028]',
  place: 'border-b-[#2B5A52]',
  object: 'border-b-[#5E2F35]',
  adj: 'border-b-[#9E6E24]',
  particle: 'border-b-[#6C6A61]',
};

function makeInitialOrder(puzzle: PuzzleMasterItem): string[] {
  const locked = new Map<number, string>();
  const movable: string[] = [];
  puzzle.correctOrder.forEach((id, idx) => {
    const chunk = puzzle.chunks.find((c) => c.id === id);
    if (chunk?.isLocked) locked.set(idx, id);
    else movable.push(id);
  });

  let shuffled = shuffle(movable);
  // Guarantee non-trivial starting order whenever 2+ movable chunks exist
  if (movable.length >= 2 && shuffled.every((v, i) => v === movable[i])) {
    shuffled = [...movable.slice(1), movable[0]];
  }

  let mPtr = 0;
  return puzzle.correctOrder.map((_, idx) => {
    if (locked.has(idx)) return locked.get(idx)!;
    return shuffled[mPtr++];
  });
}

export const PuzzleMaster: React.FC<PuzzleMasterProps> = ({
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
    savedSession.payload.puzzles.length > 0;

  const [puzzles, setPuzzles] = useState<PuzzleMasterItem[]>(() =>
    canRestore ? savedSession.payload.puzzles : generatePuzzleMasterSet(scope, difficulty)
  );
  const [idx, setIdx] = useState<number>(() => (canRestore ? savedSession.payload.idx : 0));
  const [orderIds, setOrderIds] = useState<string[]>(() =>
    canRestore
      ? savedSession.payload.orderIds
      : puzzles[0]
      ? makeInitialOrder(puzzles[0])
      : []
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession.payload.started : false
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );
  const [done, setDone] = useState(false);

  const puzzle = puzzles[idx];
  const maxScore = puzzles.length * 10;

  useEffect(() => {
    if (done) return;
    onSaveSession(`Rail ${Math.min(idx + 1, puzzles.length)}/${puzzles.length}`, {
      puzzles,
      idx,
      orderIds,
      started,
      score,
      hintsUsed,
      review,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzles, idx, orderIds, started, score, hintsUsed, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const chunkById = (id: string): PuzzleChunk | undefined =>
    puzzle?.chunks.find((c) => c.id === id);

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    const next = generatePuzzleMasterSet(scope, difficulty);
    setPuzzles(next);
    setIdx(0);
    setOrderIds(next[0] ? makeInitialOrder(next[0]) : []);
    setSelectedIdx(null);
    setChecked(null);
    setShowHint(false);
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const swapPositions = (a: number, b: number) => {
    if (checked !== null || a === b || a < 0 || b < 0 || a >= orderIds.length || b >= orderIds.length) {
      return;
    }
    const ca = chunkById(orderIds[a]);
    const cb = chunkById(orderIds[b]);
    if (ca?.isLocked || cb?.isLocked) return;

    playChime('select', muted);
    setOrderIds((prev) => {
      const next = [...prev];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
    setSelectedIdx(null);
  };

  const handleBlockClick = (pos: number) => {
    if (checked !== null) return;
    const chunk = chunkById(orderIds[pos]);
    if (chunk?.isLocked) return;
    if (chunk) speakMandarin(chunk.zh, muted);

    if (selectedIdx === null) {
      setSelectedIdx(pos);
    } else if (selectedIdx === pos) {
      setSelectedIdx(null);
    } else {
      swapPositions(selectedIdx, pos);
    }
  };

  const moveRelative = (pos: number, dir: -1 | 1) => {
    let target = pos + dir;
    while (target >= 0 && target < orderIds.length && chunkById(orderIds[target])?.isLocked) {
      target += dir;
    }
    if (target >= 0 && target < orderIds.length) {
      swapPositions(pos, target);
    }
  };

  const handleShuffleMovable = () => {
    if (!puzzle || checked !== null) return;
    playChime('select', muted);
    setOrderIds(makeInitialOrder(puzzle));
    setSelectedIdx(null);
  };

  const handleCheck = () => {
    if (!puzzle || checked !== null) return;
    const isCorrect = orderIds.every((id, i) => id === puzzle.correctOrder[i]);
    const userZh = `${orderIds.map((id) => chunkById(id)?.zh ?? '').join('')}${puzzle.endingPunctuation}`;
    const userPy = orderIds.map((id) => chunkById(id)?.pinyin ?? '').join(' ');

    setChecked(isCorrect ? 'correct' : 'wrong');
    setSelectedIdx(null);
    if (isCorrect) {
      playChime('correct', muted);
      speakMandarin(puzzle.answerZh, muted);
      setScore((s) => s + (showHint ? 7 : 10));
    } else {
      playChime('wrong', muted);
    }

    setReview((prev) => [
      ...prev.filter((r) => r.id !== puzzle.id),
      {
        id: puzzle.id,
        label: puzzle.isCompoundFusion ? 'Compound Fusion Rail' : 'Syntax Woodblock Rail',
        promptEn: puzzle.english,
        yourAnswerZh: userZh,
        yourAnswerPinyin: userPy,
        correctZh: puzzle.answerZh,
        correctPinyin: puzzle.answerPinyin,
        correctEn: puzzle.english,
        correct: isCorrect,
        explanation: puzzle.orderExplanation,
        audioZh: puzzle.answerZh,
        source: puzzle.source,
      },
    ]);
  };

  const handleNext = () => {
    stopSpeech();
    if (idx < puzzles.length - 1) {
      const nextIdx = idx + 1;
      setIdx(nextIdx);
      setOrderIds(makeInitialOrder(puzzles[nextIdx]));
      setSelectedIdx(null);
      setChecked(null);
      setShowHint(false);
    } else {
      playChime('seal', muted);
      setDone(true);
      onComplete(score, maxScore);
    }
  };

  const stars = score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="拼词大师"
        pinyin="Pīncí dàshī"
        en="Chinese Puzzle Master"
        scope={scope}
        difficulty={difficulty}
        progressText={`Woodblock ${Math.min(idx + 1, puzzles.length)}/${puzzles.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative overflow-hidden">
        <img
          src={TRAINING_WORLD_ASSETS.puzzleWorkshop}
          alt="Warm amber-lit traditional Chinese woodcarver and calligraphy workshop"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-48"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(28,19,12,0.72) 0%, rgba(16,32,30,0.52) 55%, rgba(16,32,30,0.92) 100%)',
          }}
        />

        <div className="relative z-10">
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="语序精妙，大师风范！"
                titlePinyin="Yǔxù jīngmiào, dàshī fēngfàn!"
                titleEn="All Woodblock Rails Reconstructed"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Rails Solved', value: `${review.filter((r) => r.correct).length}/${puzzles.length}` },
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
              <div className="silk-surface imperial-shadow space-y-4 border border-[#D5A34A]/75 p-7">
                <p className="text-xs font-semibold text-[#8F2028]">
                  Timber Workshop · Swap-in-Place Carved Rail
                </p>
                <p className="text-sm leading-relaxed text-[#29231F]/88">
                  All carved Chinese woodblocks begin mounted directly on the rosewood rail. Tap two blocks to swap them in place, or nudge any piece left and right around brass-pinned anchor blocks. On Challenge tier, split compound words test both character pairing and sentence structure. Switch to Classic Builder anytime in the toolbar above.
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
                  <span>Open the Workbench</span>
                </button>
              </div>
            </div>
          ) : (
            puzzle && (
              <div className="space-y-6 p-5 md:p-8">
                {/* Target Meaning Plaque */}
                <div className="silk-surface imperial-shadow flex flex-wrap items-center justify-between gap-4 border border-[#D5A34A]/70 p-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#8F2028]">
                        {puzzle.isCompoundFusion ? 'Compound Fusion + Order' : 'Carved Woodblock Rail'}
                      </span>
                      <SourceBadge kind={puzzle.source} tone="dark" />
                    </div>
                    <p className="font-display text-lg font-semibold text-[#29231F] md:text-2xl">
                      “{puzzle.english}”
                    </p>
                    {difficulty === 'easy' && (
                      <p className="text-xs font-medium text-[#8F5B1F]">
                        Pattern Guide: {puzzle.structureLabel}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleShuffleMovable}
                    disabled={checked !== null}
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#29231F]/25 bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#29231F] hover:border-[#8F2028] disabled:opacity-40"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Reshuffle</span>
                  </button>
                </div>

                {/* Carved Rosewood Workbench Rail */}
                <div className="space-y-4 border border-[#D5A34A]/60 bg-[#231710]/92 p-5 shadow-[inset_0_8px_24px_rgba(0,0,0,0.65),0_16px_36px_rgba(0,0,0,0.5)] backdrop-blur-sm md:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E5C17B]/90">
                    <span>
                      {selectedIdx !== null
                        ? 'Now tap another unlocked woodblock to swap positions'
                        : 'Tap two woodblocks to swap in place, or nudge left and right'}
                    </span>
                    <span className="tabular-nums">Score: {score} / {maxScore}</span>
                  </div>

                  <div className="relative flex flex-wrap items-stretch justify-center gap-3 py-4">
                    {/* Horizontal Brass Alignment Rod behind blocks */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-1/2 h-1 -translate-y-1/2 bg-gradient-to-r from-transparent via-[#D5A34A]/45 to-transparent"
                    />

                    {orderIds.map((id, pos) => {
                      const chunk = chunkById(id);
                      if (!chunk) return null;
                      const isLocked = Boolean(chunk.isLocked);
                      const isSelected = selectedIdx === pos;
                      const roleBar =
                        difficulty !== 'challenge' ? ROLE_COLORS[chunk.role] : 'border-b-[#D5A34A]/70';
                      const rightSpot = checked !== null && puzzle.correctOrder[pos] === id;

                      return (
                        <div
                          key={`${id}-${pos}`}
                          className={`relative z-10 flex min-w-[104px] flex-col items-center justify-between border border-b-[5px] transition-all duration-200 ${
                            isLocked
                              ? 'woodblock-tile-locked border-[#D5A34A] text-[#F1E5CC]'
                              : checked !== null
                              ? rightSpot
                                ? 'border-[#9AD0C2] bg-[#182D2B] text-[#F1E5CC]'
                                : 'border-[#A92831] bg-[#8F2028]/92 text-[#F1E5CC]'
                              : isSelected
                              ? `-translate-y-2 border-[#E5C17B] bg-[#FFF4DC] text-[#29231F] ring-2 ring-[#E5C17B]/80 ${roleBar}`
                              : `woodblock-tile border-[#B9924D]/80 text-[#29231F] hover:-translate-y-1 ${roleBar}`
                          }`}
                        >
                      <button
                        type="button"
                        disabled={isLocked || checked !== null}
                        onClick={() => handleBlockClick(pos)}
                        className="flex w-full flex-1 flex-col items-center justify-center px-4 py-3 text-center"
                      >
                        <div className="mb-1 flex items-center gap-1 text-[9px] font-bold tracking-[0.1em] uppercase opacity-75">
                          {isLocked && <Lock className="h-2.5 w-2.5 text-[#E5C17B]" />}
                          <span>
                            {isLocked
                              ? 'Pinned'
                              : difficulty === 'easy'
                              ? chunk.roleLabel
                              : `Block ${pos + 1}`}
                          </span>
                        </div>
                        <ChineseText
                          zh={chunk.zh}
                          pinyin={chunk.pinyin}
                          en={difficulty === 'easy' || checked !== null ? chunk.en : undefined}
                          size="md"
                          tone={isLocked || checked !== null ? 'light' : 'dark'}
                          align="center"
                        />
                      </button>

                      {!isLocked && checked === null && (
                        <div className="flex w-full items-center justify-between border-t border-[#29231F]/12 bg-black/5 px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => moveRelative(pos, -1)}
                            aria-label={`Move ${chunk.zh} left`}
                            className="p-1 text-[#29231F]/70 hover:text-[#8F2028]"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRelative(pos, 1)}
                            aria-label={`Move ${chunk.zh} right`}
                            className="p-1 text-[#29231F]/70 hover:text-[#8F2028]"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex min-w-[44px] items-center justify-center border border-[#D5A34A]/40 bg-[#10201E] px-2 font-chinese text-2xl font-bold text-[#E5C17B]">
                  {puzzle.endingPunctuation}
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {checked === null ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {showHint ? (
                      <p className="border-l-2 border-[#D5A34A] bg-[#182D2B]/80 px-3 py-2 text-xs text-[#F1E5CC]/90">
                        <strong className="text-[#E5C17B]">Hint:</strong> {puzzle.hint}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playChime('hint', muted);
                          setShowHint(true);
                          setHintsUsed((h) => h + 1);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B] px-3.5 py-2 text-xs font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>Syntax Hint</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setOrderIds(makeInitialOrder(puzzle));
                        setSelectedIdx(null);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D5A34A]/30 px-3 py-2 text-xs text-[#F1E5CC]/75 hover:border-[#E5C17B]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Rail</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheck}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#8F2028] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] uppercase hover:bg-[#A92831]"
                  >
                    <span>Lock &amp; Check Order</span>
                  </button>
                </>
              ) : (
                <div className="silk-surface flex w-full flex-col justify-between gap-4 border border-[#D5A34A] p-5 md:flex-row md:items-center">
                  <div className="space-y-3">
                    <p
                      className={`text-sm font-bold ${
                        checked === 'correct' ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {checked === 'correct'
                        ? 'Perfect alignment — natural Mandarin order!'
                        : 'Compare your rail with the canonical grammar order:'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {puzzle.correctOrder.map((cid) => {
                        const c = chunkById(cid);
                        if (!c) return null;
                        return (
                          <div
                            key={cid}
                            className={`border-b-4 bg-white px-2.5 py-1.5 ${ROLE_COLORS[c.role]}`}
                          >
                            <span className="block text-[9px] font-bold tracking-[0.08em] text-[#8F5B1F] uppercase">
                              {c.roleLabel}
                            </span>
                            <ChineseText zh={c.zh} pinyin={c.pinyin} size="xs" tone="dark" align="center" />
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-xs leading-relaxed text-[#29231F]/80">
                      {puzzle.orderExplanation}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
                    <button
                      type="button"
                      onClick={() => speakMandarin(puzzle.answerZh, muted)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[#8F2028]/40 bg-white px-4 py-2 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Sentence</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase hover:bg-[#A92831]"
                    >
                      <span>{idx < puzzles.length - 1 ? 'Next Rail' : 'Finish Workshop'}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                    </button>
                  </div>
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

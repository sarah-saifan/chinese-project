import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GripVertical,
  RotateCcw,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  SENTENCE_HINT_PENALTY,
  SENTENCE_POINTS_PER_PUZZLE,
  SentencePuzzle,
  SentenceWord,
  buildSentenceTileDeck,
  computeSentenceScore,
  computeStars,
  getSentenceWordMap,
  normalizeSentenceSurface,
  shuffleArray,
  validateConstructedSentence,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface SentenceBuilderGameProps {
  puzzles: SentencePuzzle[];
  lessonId?: LessonId;
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type BuilderMode = 'challenge' | 'study';

interface DragSession {
  wordId: string;
  fromSlotIdx: number | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  active: boolean;
}

function buildDistinctMistakeRetryOptions(
  puzzle: SentencePuzzle,
  wordMap: Map<string, SentenceWord>,
  wrongZh: string,
  wrongPinyin: string
) {
  const seenZh = new Set<string>([normalizeSentenceSurface(puzzle.explanationZh)]);
  const options: { id: string; zh: string; pinyin: string; en: string }[] = [
    {
      id: 'correct',
      zh: puzzle.explanationZh,
      pinyin: puzzle.explanationPinyin,
      en: puzzle.english,
    },
  ];

  const wrongNorm = normalizeSentenceSurface(wrongZh);
  if (wrongNorm && !seenZh.has(wrongNorm)) {
    seenZh.add(wrongNorm);
    options.push({
      id: 'wrong-1',
      zh: wrongZh,
      pinyin: wrongPinyin,
      en: 'Your word order',
    });
  }

  // Generate an alternate wrong ordering distinct from both target and player's wrong answer
  const baseWords = puzzle.correctOrder
    .map((id) => wordMap.get(id))
    .filter((w): w is SentenceWord => Boolean(w));

  const candidates: SentenceWord[][] = [
    [...baseWords].reverse(),
    baseWords.length >= 2 ? [...baseWords.slice(1), baseWords[0]] : baseWords,
    shuffleArray(baseWords),
    shuffleArray(baseWords),
  ];

  for (const candidate of candidates) {
    if (options.length >= 3) break;
    const altZh = candidate.map((w) => w.zh).join('');
    const altNorm = normalizeSentenceSurface(altZh);
    if (altNorm && !seenZh.has(altNorm)) {
      seenZh.add(altNorm);
      options.push({
        id: `wrong-${options.length}`,
        zh: altZh,
        pinyin: candidate.map((w) => w.pinyin).join(' '),
        en: 'Alternative word order',
      });
    }
  }

  return options;
}

export const SentenceBuilderGame: React.FC<SentenceBuilderGameProps> = ({
  puzzles,
  lessonId = 'lesson-5',
  muted,
  onComplete,
  onMistake,
}) => {
  const [mode, setMode] = useState<BuilderMode>('challenge');
  const [studyShowPinyin, setStudyShowPinyin] = useState(true);
  const [studyShowMeanings, setStudyShowMeanings] = useState(true);

  const [pIdx, setPIdx] = useState(0);
  const [deckByPuzzle, setDeckByPuzzle] = useState<SentenceWord[][]>(() =>
    puzzles.map((p) => buildSentenceTileDeck(p))
  );
  const [slots, setSlots] = useState<(string | null)[]>(() =>
    Array(puzzles[0]?.correctOrder.length ?? 0).fill(null)
  );
  const [focusedSlotIdx, setFocusedSlotIdx] = useState<number | null>(null);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

  const [checked, setChecked] = useState<null | 'correct' | 'wrong'>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [hintsUsedTotal, setHintsUsedTotal] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [done, setDone] = useState(false);

  const [dragVisual, setDragVisual] = useState<{
    word: SentenceWord;
    x: number;
    y: number;
  } | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const completedRunRef = useRef(false);
  const recordedMistakeIdsRef = useRef<Set<string>>(new Set());
  const dragSessionRef = useRef<DragSession | null>(null);
  const justDraggedRef = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const puzzlesSignature = useMemo(
    () => `${lessonId}::${puzzles.map((p) => p.id).join('|')}`,
    [lessonId, puzzles]
  );
  const prevSignatureRef = useRef(puzzlesSignature);

  const puzzle = puzzles[pIdx];
  const wordMap = useMemo(
    () => (puzzle ? getSentenceWordMap(puzzle) : new Map<string, SentenceWord>()),
    [puzzle]
  );
  const trayWords = deckByPuzzle[pIdx] ?? [];

  const activeLesson =
    puzzle && puzzle.id.startsWith('l6-')
      ? LESSON_WORLDS['lesson-6']
      : LESSON_WORLDS[lessonId];
  const host = activeLesson.characters[0];

  const firstWord = puzzle
    ? wordMap.get(puzzle.correctOrder[0]) ?? null
    : null;

  const targetSlotCount = puzzle?.correctOrder.length ?? 0;
  const placedIds = slots.filter((id): id is string => id !== null);
  const allFilled = targetSlotCount > 0 && placedIds.length === targetSlotCount;

  const clearDragListenersRef = useRef<(() => void) | null>(null);

  const cancelActiveDrag = useCallback(() => {
    clearDragListenersRef.current?.();
    clearDragListenersRef.current = null;
    dragSessionRef.current = null;
    setDragVisual(null);
    setDragOverSlot(null);
  }, []);

  const resetSession = useCallback(
    (nextMode?: BuilderMode) => {
      cancelActiveDrag();
      stopSpeech();
      completedRunRef.current = false;
      recordedMistakeIdsRef.current.clear();

      if (nextMode) {
        setMode(nextMode);
      }

      setDeckByPuzzle(puzzles.map((p) => buildSentenceTileDeck(p)));
      setPIdx(0);
      setSlots(Array(puzzles[0]?.correctOrder.length ?? 0).fill(null));
      setFocusedSlotIdx(null);
      setSelectedWordId(null);
      setChecked(null);
      setHintLevel(0);
      setHintsUsedTotal(0);
      setSolvedCount(0);
      setDone(false);
    },
    [cancelActiveDrag, puzzles]
  );

  // Reset cleanly whenever lessonId or puzzles list changes
  useEffect(() => {
    if (prevSignatureRef.current === puzzlesSignature) return;
    prevSignatureRef.current = puzzlesSignature;
    resetSession();
  }, [puzzlesSignature, resetSession]);

  // Stop speech immediately if muted turns true
  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      cancelActiveDrag();
      stopSpeech();
    };
  }, [cancelActiveDrag]);

  const placeAtSlot = useCallback(
    (slotIdx: number, wordId: string) => {
      if (checked !== null || !puzzle) return;
      if (slotIdx < 0 || slotIdx >= puzzle.correctOrder.length) return;
      const word = wordMap.get(wordId);
      if (!word) return;

      playChime('select', mutedRef.current);
      speakMandarin(word.zh, mutedRef.current);

      setSlots((prev) => {
        const next = [...prev];
        const existingOriginIdx = next.findIndex((v) => v === wordId);
        const displacedWordId = next[slotIdx];

        if (existingOriginIdx !== -1 && existingOriginIdx !== slotIdx) {
          // Moving from one slot to another swaps cleanly
          next[existingOriginIdx] = displacedWordId ?? null;
        }
        next[slotIdx] = wordId;
        return next;
      });
      setFocusedSlotIdx(null);
      setSelectedWordId(null);
    },
    [checked, puzzle, wordMap]
  );

  const handleTrayTileClick = (word: SentenceWord) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    if (checked !== null || !puzzle) return;
    if (placedIds.includes(word.id)) return;

    // If user pre-focused an empty/target slot, place right there
    if (
      focusedSlotIdx !== null &&
      focusedSlotIdx >= 0 &&
      focusedSlotIdx < puzzle.correctOrder.length
    ) {
      placeAtSlot(focusedSlotIdx, word.id);
      return;
    }

    // Otherwise fill next empty slot automatically
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      placeAtSlot(emptyIdx, word.id);
      return;
    }

    // If all slots are already filled, select/deselect tile so user can tap any slot to swap
    playChime('select', muted);
    speakMandarin(word.zh, muted);
    setSelectedWordId((prev) => (prev === word.id ? null : word.id));
  };

  const handleSlotClick = (slotIdx: number) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    if (checked !== null || !puzzle) return;

    // If a tray word is armed for replacement, place/swap it here
    if (selectedWordId) {
      placeAtSlot(slotIdx, selectedWordId);
      return;
    }

    const currentWordId = slots[slotIdx];
    if (currentWordId) {
      // Return tile from slot to tray
      playChime('select', muted);
      setSlots((prev) => prev.map((v, i) => (i === slotIdx ? null : v)));
      setFocusedSlotIdx(null);
    } else {
      // Focus this empty slot so the next tapped tray tile drops into it
      playChime('select', muted);
      setFocusedSlotIdx((prev) => (prev === slotIdx ? null : slotIdx));
    }
  };

  const findSlotIndexAtPoint = (clientX: number, clientY: number): number | null => {
    if (typeof document === 'undefined') return null;
    const hitEls = document.elementsFromPoint(clientX, clientY);
    for (const el of hitEls) {
      const slotEl = (el as HTMLElement).closest?.('[data-sentence-slot]');
      if (slotEl) {
        const rawIdx = slotEl.getAttribute('data-sentence-slot');
        if (rawIdx !== null) {
          const parsed = Number(rawIdx);
          if (Number.isInteger(parsed)) return parsed;
        }
      }
    }
    return null;
  };

  const startPointerDrag = (
    e: React.PointerEvent<HTMLElement>,
    word: SentenceWord,
    fromSlotIdx: number | null
  ) => {
    if (checked !== null || e.button !== 0) return;
    if (fromSlotIdx === null && placedIds.includes(word.id)) return;

    cancelActiveDrag();

    const session: DragSession = {
      wordId: word.id,
      fromSlotIdx,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      active: false,
    };
    dragSessionRef.current = session;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const current = dragSessionRef.current;
      if (!current) return;
      current.currentX = moveEvent.clientX;
      current.currentY = moveEvent.clientY;

      const dx = moveEvent.clientX - current.startX;
      const dy = moveEvent.clientY - current.startY;
      if (!current.active && Math.hypot(dx, dy) > 7) {
        current.active = true;
      }

      if (current.active) {
        setDragVisual({
          word,
          x: moveEvent.clientX,
          y: moveEvent.clientY,
        });
        setDragOverSlot(findSlotIndexAtPoint(moveEvent.clientX, moveEvent.clientY));
      }
    };

    const finishDrag = (endEvent: PointerEvent, cancelled: boolean) => {
      const current = dragSessionRef.current;
      cancelActiveDrag();
      if (!current || !current.active || cancelled) return;

      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 60);

      const dropIdx = findSlotIndexAtPoint(endEvent.clientX, endEvent.clientY);
      if (dropIdx !== null) {
        placeAtSlot(dropIdx, current.wordId);
      } else if (current.fromSlotIdx !== null) {
        // Dragged an already-placed tile off the signboard to return it to tray
        playChime('select', mutedRef.current);
        setSlots((prev) =>
          prev.map((v, i) => (i === current.fromSlotIdx ? null : v))
        );
      }
    };

    const onMove = (ev: PointerEvent) => handlePointerMove(ev);
    const onUp = (ev: PointerEvent) => finishDrag(ev, false);
    const onCancel = (ev: PointerEvent) => finishDrag(ev, true);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);

    clearDragListenersRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  };

  const handleHint = () => {
    if (checked !== null || hintLevel >= 2) return;
    playChime('hint', muted);
    setHintLevel((lvl) => lvl + 1);
    setHintsUsedTotal((count) => count + 1);
  };

  const handleClearPlaque = () => {
    if (checked !== null || !puzzle) return;
    cancelActiveDrag();
    playChime('select', muted);
    setSlots(Array(puzzle.correctOrder.length).fill(null));
    setFocusedSlotIdx(null);
    setSelectedWordId(null);
  };

  const handleCheck = () => {
    if (!puzzle || !allFilled || checked !== null) return;
    cancelActiveDrag();
    setFocusedSlotIdx(null);
    setSelectedWordId(null);

    const validation = validateConstructedSentence(puzzle, slots);
    if (!validation.complete) return;

    setChecked(validation.correct ? 'correct' : 'wrong');

    if (validation.correct) {
      setSolvedCount((s) => s + 1);
      playChime('correct', muted);
      speakMandarin(puzzle.explanationZh, muted);
      return;
    }

    playChime('wrong', muted);
    if (
      mode === 'challenge' &&
      onMistake &&
      !recordedMistakeIdsRef.current.has(puzzle.id)
    ) {
      recordedMistakeIdsRef.current.add(puzzle.id);
      const retryOptions = buildDistinctMistakeRetryOptions(
        puzzle,
        wordMap,
        validation.builtZh,
        validation.builtPinyin
      );
      onMistake({
        lessonId: puzzle.id.startsWith('l6-') ? 'lesson-6' : lessonId,
        activityType: 'sentence-builder',
        promptEn: `Build the Mandarin sentence: “${puzzle.english}”`,
        yourAnswerZh: validation.builtZh,
        yourAnswerPinyin: validation.builtPinyin,
        yourAnswerEn: 'Your word order',
        correctAnswerZh: puzzle.explanationZh,
        correctAnswerPinyin: puzzle.explanationPinyin,
        correctAnswerEn: puzzle.english,
        retryOptions,
        correctOptionId: 'correct',
        explanation: puzzle.explanation,
        audioZh: puzzle.explanationZh,
      });
    }
  };

  const handleNext = () => {
    cancelActiveDrag();
    stopSpeech();
    if (pIdx < puzzles.length - 1) {
      const nextIdx = pIdx + 1;
      setPIdx(nextIdx);
      setSlots(Array(puzzles[nextIdx]?.correctOrder.length ?? 0).fill(null));
      setFocusedSlotIdx(null);
      setSelectedWordId(null);
      setChecked(null);
      setHintLevel(0);
    } else if (!done) {
      setDone(true);
      if (mode === 'challenge' && !completedRunRef.current) {
        completedRunRef.current = true;
        const maxScore = puzzles.length * SENTENCE_POINTS_PER_PUZZLE;
        const finalScore = computeSentenceScore(
          solvedCount,
          puzzles.length,
          hintsUsedTotal
        );
        onComplete(finalScore, maxScore);
      }
      playChime('seal', muted);
    }
  };

  const maxScore = puzzles.length * SENTENCE_POINTS_PER_PUZZLE;
  const finalScore = computeSentenceScore(
    solvedCount,
    puzzles.length,
    hintsUsedTotal
  );
  const stars = computeStars(finalScore, maxScore);

  const showPinyinOnWorkArea =
    checked !== null || (mode === 'study' && studyShowPinyin);
  const showMeaningsOnTray =
    checked !== null || (mode === 'study' && studyShowMeanings);
  const hasDistractors = Boolean(puzzle?.distractors && puzzle.distractors.length > 0);
  const liveScorePreview = computeSentenceScore(
    solvedCount,
    puzzles.length,
    hintsUsedTotal
  );

  if (puzzles.length === 0) {
    return (
      <div className="border-2 border-[#D5A34A]/65 bg-[#10201E] p-8 text-center text-sm text-[#F1E5CC]/80">
        No sentence signboards are available for this lesson yet.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden border-2 border-[#D5A34A]/65 bg-[#10201E] shadow-2xl">
      {/* Antique gold corner brackets */}
      <span className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-[#E5C17B]/75" aria-hidden="true" />
      <span className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-[#E5C17B]/75" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-[#E5C17B]/75" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-[#E5C17B]/75" aria-hidden="true" />

      {/* Calligraphy Table Header & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/30 bg-[#182D2B]/90 px-6 py-5 md:px-8">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#E5C17B] uppercase">
            Carved Signboard Workshop · Drag or Tap Tiles
          </p>
          <div className="mt-1">
            <ChineseText
              zh="拼句长廊"
              pinyin="Pīn jù cháng láng"
              en="Sentence Calligraphy Table"
              size="lg"
              tone="light"
              align="left"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center border border-[#D5A34A]/40 bg-[#10201E]/90 p-0.5"
            role="group"
            aria-label="Sentence builder mode"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== 'challenge') {
                  playChime('select', muted);
                  resetSession('challenge');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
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
                  resetSession('study');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                mode === 'study'
                  ? 'bg-[#182D2B] text-[#E5C17B]'
                  : 'text-[#E5C17B]/75 hover:text-[#F1E5CC]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Study</span>
            </button>
          </div>

          <span className="border border-[#D5A34A]/45 bg-[#10201E]/80 px-3.5 py-1.5 text-xs font-semibold text-[#E5C17B] tabular-nums">
            Plaque {Math.min(pIdx + 1, puzzles.length)} / {puzzles.length} ·{' '}
            {mode === 'challenge' ? `Score ${liveScorePreview}/${maxScore}` : 'Practice'}
          </span>
        </div>
      </div>

      {!done && puzzle ? (
        <div className="space-y-6 px-6 py-7 md:px-9 md:py-8">
          {mode === 'study' && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#D5A34A] bg-[#182D2B]/70 px-4 py-2.5 text-xs text-[#F1E5CC]/85">
              <span>
                <strong className="text-[#E5C17B]">Study Mode:</strong> Pinyin and word
                meanings are available for guided practice (scores are not saved in Study Mode).
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStudyShowPinyin((v) => !v)}
                  className="inline-flex items-center gap-1.5 border border-[#D5A34A]/50 bg-[#10201E] px-2.5 py-1 text-[11px] font-medium text-[#E5C17B] hover:border-[#E5C17B]"
                >
                  {studyShowPinyin ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                  <span>{studyShowPinyin ? 'Hide Pinyin' : 'Show Pinyin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyShowMeanings((v) => !v)}
                  className="inline-flex items-center gap-1.5 border border-[#D5A34A]/50 bg-[#10201E] px-2.5 py-1 text-[11px] font-medium text-[#E5C17B] hover:border-[#E5C17B]"
                >
                  <span>{studyShowMeanings ? 'Hide Glosses' : 'Show Glosses'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Host Request Across the Wooden Table */}
          <div className="flex flex-col gap-4 border border-[#D5A34A]/35 bg-[#182D2B]/65 p-5 sm:flex-row sm:items-center">
            <div className="animate-char-idle h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#10201E]">
              <img
                src={host.portraitUrl}
                alt={host.en}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#E5C17B]">
                <ChineseText
                  zh={host.zh}
                  pinyin={host.pinyin}
                  size="xs"
                  tone="light"
                  align="left"
                  zhClassName="text-xs font-semibold leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]/85"
                />
                <span className="text-[#F1E5CC]/55">asks you to engrave:</span>
              </div>
              <p className="font-display text-lg font-semibold text-[#F1E5CC] md:text-2xl">
                “{puzzle.english}”
              </p>
              {mode === 'challenge' && checked === null && (
                <p className="text-[11px] text-[#E5C17B]/75">
                  Challenge Mode · Read the Chinese characters directly (Pinyin &amp; translation
                  reveal after checking).
                </p>
              )}
            </div>
          </div>

          {checked === null && (
            <HintPlaque
              buttonLabel={
                hintLevel === 0
                  ? `Structure Hint${mode === 'challenge' ? ` (-${SENTENCE_HINT_PENALTY} pts)` : ''}`
                  : `Slot 1 Clue${mode === 'challenge' ? ` (-${SENTENCE_HINT_PENALTY} pts)` : ''}`
              }
              hintLevel={hintLevel}
              maxHints={2}
              onRequestHint={handleHint}
            >
              <div className="space-y-2">
                <p>
                  <strong>Word Order:</strong> {puzzle.structureHint}
                </p>
                {hintLevel >= 2 && firstWord && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <span className="font-semibold text-[#8F2028]">
                      Opening Slot 1 word:
                    </span>
                    <span className="inline-flex items-center gap-2 border border-[#D5A34A] bg-white px-2.5 py-1 text-[#29231F]">
                      {mode === 'study' && studyShowPinyin ? (
                        <ChineseText
                          zh={firstWord.zh}
                          pinyin={firstWord.pinyin}
                          en={firstWord.en}
                          size="xs"
                          tone="dark"
                          align="center"
                        />
                      ) : (
                        <>
                          <span
                            lang="zh-Hans"
                            className="font-chinese text-sm font-bold text-[#29231F]"
                          >
                            {firstWord.zh}
                          </span>
                          {firstWord.en && (
                            <span className="text-[11px] text-[#8F5B1F]">
                              ({firstWord.en})
                            </span>
                          )}
                        </>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </HintPlaque>
          )}

          {/* Numbered Carved Plaque Slots */}
          <div className="relative rounded-sm border border-[#D5A34A]/50 bg-[#29231F]/80 p-5 shadow-inner">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#E5C17B]/80">
              <span>
                {selectedWordId
                  ? 'Tap any slot to place or swap the selected tile'
                  : focusedSlotIdx !== null
                  ? `Slot ${focusedSlotIdx + 1} targeted — tap a word tile below to place it here`
                  : 'Drag tiles into slots, or tap tiles to place & tap placed slots to return'}
              </span>
              {checked === 'correct' && (
                <span className="animate-seal-stamp inline-flex items-center justify-center border-2 border-[#E5C17B] bg-[#8F2028] px-2.5 py-1 shadow-lg">
                  <ChineseText
                    zh="成"
                    pinyin="chéng"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-base leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]"
                  />
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {slots.map((wordId, idx) => {
                const word = wordId ? wordMap.get(wordId) ?? null : null;
                const isDropTarget = dragOverSlot === idx;
                const isFocused = focusedSlotIdx === idx && checked === null;
                const isSwapTarget = Boolean(selectedWordId) && checked === null;
                return (
                  <div
                    key={idx}
                    data-sentence-slot={idx}
                    onClick={() => handleSlotClick(idx)}
                    className={`select-none relative flex min-h-[84px] min-w-[92px] flex-1 basis-[104px] max-w-[152px] cursor-pointer flex-col items-center justify-center border-2 p-2.5 transition-all ${
                      word
                        ? checked === 'correct'
                          ? 'border-[#E5C17B] bg-[#182D2B] shadow-[0_0_16px_rgba(213,163,74,0.3)]'
                          : checked === 'wrong'
                          ? 'border-[#A92831] bg-[#8F2028]/85'
                          : isDropTarget || isSwapTarget
                          ? 'border-[#E5C17B] bg-[#F3DFC8] text-[#29231F] ring-2 ring-[#E5C17B]/60'
                          : 'border-[#D5A34A] bg-[#F1E5CC] text-[#29231F] shadow-md hover:bg-white'
                        : isDropTarget
                        ? 'border-solid border-[#E5C17B] bg-[#D5A34A]/25 scale-[1.02]'
                        : isFocused
                        ? 'border-solid border-[#E5C17B] bg-[#D5A34A]/15 ring-2 ring-[#E5C17B]/50'
                        : 'border-dashed border-[#D5A34A]/35 bg-[#10201E]/55 hover:border-[#D5A34A]/65'
                    }`}
                  >
                    <span className="pointer-events-none absolute left-2 top-1 text-[9px] font-semibold text-[#D5A34A]/70 tabular-nums">
                      {idx + 1}
                    </span>
                    {word ? (
                      <div
                        onPointerDown={(e) => startPointerDrag(e, word, idx)}
                        className="touch-none select-none flex w-full flex-col items-center py-1 text-center"
                      >
                        {showPinyinOnWorkArea ? (
                          <ChineseText
                            zh={word.zh}
                            pinyin={word.pinyin}
                            size="md"
                            tone={checked !== null ? 'light' : 'dark'}
                            align="center"
                          />
                        ) : (
                          <span
                            lang="zh-Hans"
                            className={`font-chinese text-lg font-bold leading-snug ${
                              checked !== null ? 'text-[#F1E5CC]' : 'text-[#29231F]'
                            }`}
                          >
                            {word.zh}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="pointer-events-none text-[10px] text-[#F1E5CC]/40">
                        {isFocused ? 'Target' : `Slot ${idx + 1}`}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Fixed signboard ending punctuation mark (no tile clue) */}
              <div
                aria-label="Sentence ending punctuation"
                className="select-none flex min-h-[84px] w-10 shrink-0 items-center justify-center border border-[#D5A34A]/35 bg-[#10201E]/75 font-chinese text-2xl font-bold text-[#E5C17B]"
              >
                {puzzle.endingPunctuation ?? '。'}
              </div>
            </div>
          </div>

          {/* Bamboo / Ivory Word Tile Tray */}
          <div className="space-y-2.5 border border-[#D5A34A]/25 bg-[#10201E]/85 p-5">
            {hasDistractors && (
              <p className="text-center text-[11px] text-[#E5C17B]/75">
                {trayWords.length} tiles on tray · choose only the {targetSlotCount} words needed
                (distractor tile included)
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              {trayWords.map((word) => {
                const used = placedIds.includes(word.id);
                const isSelected = selectedWordId === word.id;
                const isFirstHinted =
                  hintLevel >= 2 &&
                  checked === null &&
                  !used &&
                  firstWord?.id === word.id;
                return (
                  <button
                    key={word.id}
                    type="button"
                    disabled={used || checked !== null}
                    onPointerDown={(e) => startPointerDrag(e, word, null)}
                    onClick={() => handleTrayTileClick(word)}
                    className={`touch-none select-none inline-flex items-center gap-1.5 border-b-4 px-4 py-3 transition-all ${
                      used
                        ? 'cursor-default border-[#29231F] bg-[#182D2B]/30 opacity-30'
                        : isSelected
                        ? '-translate-y-1 border-[#8F2028] bg-[#FFF4DC] text-[#29231F] ring-2 ring-[#E5C17B] shadow-[0_0_20px_rgba(229,193,123,0.45)]'
                        : isFirstHinted
                        ? 'border-[#B96842] bg-[#F3DFC8] text-[#29231F] shadow-[0_0_20px_rgba(213,163,74,0.45)] hover:-translate-y-1'
                        : 'border-[#B9924D] bg-[#F1E5CC] text-[#29231F] hover:-translate-y-1 hover:bg-white'
                    }`}
                  >
                    {!used && (
                      <GripVertical
                        className="h-3.5 w-3.5 shrink-0 text-[#8F5B1F]/65"
                        aria-hidden="true"
                      />
                    )}
                    <span className="flex flex-col items-center text-center">
                      {showPinyinOnWorkArea ? (
                        <ChineseText
                          zh={word.zh}
                          pinyin={word.pinyin}
                          en={showMeaningsOnTray ? word.en : undefined}
                          size="sm"
                          tone="dark"
                          align="center"
                        />
                      ) : (
                        <span
                          lang="zh-Hans"
                          className="font-chinese text-base font-bold leading-snug text-[#29231F]"
                        >
                          {word.zh}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D5A34A]/25 pt-5">
            <button
              type="button"
              onClick={handleClearPlaque}
              disabled={checked !== null || placedIds.length === 0}
              className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 px-4 py-2.5 text-xs font-medium text-[#F1E5CC]/85 hover:border-[#E5C17B] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Plaque</span>
            </button>

            {checked === null ? (
              <button
                type="button"
                disabled={!allFilled}
                onClick={handleCheck}
                className="bg-[#8F2028] px-7 py-3 text-xs font-semibold tracking-[0.16em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] disabled:opacity-45"
              >
                Stamp &amp; Check
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 border border-[#E5C17B] bg-[#D5A34A] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#10201E] hover:bg-[#E5C17B]"
              >
                <span>{pIdx < puzzles.length - 1 ? 'Next Plaque' : 'Finish Workshop'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {checked !== null && (
            <div className="silk-surface flex flex-col justify-between gap-4 border border-[#D5A34A] p-5 md:flex-row md:items-center">
              <div className="space-y-1.5">
                <p
                  className={`text-sm font-semibold ${
                    checked === 'correct' ? 'text-[#182D2B]' : 'text-[#8F2028]'
                  }`}
                >
                  {checked === 'correct'
                    ? 'Crisp engraving — natural Mandarin order!'
                    : mode === 'challenge'
                    ? 'Saved to Mistake Scroll — natural Mandarin order:'
                    : 'Not quite — natural Mandarin order:'}
                </p>
                <ChineseText
                  zh={puzzle.explanationZh}
                  pinyin={puzzle.explanationPinyin}
                  en={`${puzzle.english} — ${puzzle.explanation}`}
                  size="md"
                  tone="dark"
                  align="left"
                />
              </div>
              <button
                type="button"
                onClick={() => speakMandarin(puzzle.explanationZh, muted)}
                className="inline-flex shrink-0 items-center gap-2 self-start border border-[#8F2028]/40 px-4 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
              >
                <Volume2 className="h-4 w-4" />
                <span>Hear Answer</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="silk-surface flex flex-col items-center space-y-5 px-6 py-10 text-center">
          <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
            <ChineseText
              zh="成"
              pinyin="chéng"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-2xl leading-none"
              pinyinClassName="text-[9px] text-[#E5C17B]"
            />
          </div>
          {mode === 'challenge' ? (
            <>
              <StarRow stars={stars} size="lg" />
              <ChineseText
                zh="造句完成！"
                pinyin="Zàojù wánchéng!"
                en={`Score ${finalScore} / ${maxScore} · ${solvedCount} / ${puzzles.length} signboards carved cleanly`}
                size="lg"
                tone="dark"
                align="center"
              />
            </>
          ) : (
            <ChineseText
              zh="练习完成！"
              pinyin="Liànxí wánchéng!"
              en={`Study practice finished (${solvedCount} / ${puzzles.length} carved). Switch to Challenge Mode to earn stars!`}
              size="lg"
              tone="dark"
              align="center"
            />
          )}
          <button
            type="button"
            onClick={() => resetSession()}
            className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      )}

      {/* Floating pointer drag preview (mouse & touch) */}
      {dragVisual && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 border-2 border-[#E5C17B] bg-[#FFF4DC] px-4 py-2.5 text-[#29231F] shadow-2xl"
          style={{ left: dragVisual.x, top: dragVisual.y }}
          aria-hidden="true"
        >
          {showPinyinOnWorkArea ? (
            <ChineseText
              zh={dragVisual.word.zh}
              pinyin={dragVisual.word.pinyin}
              size="sm"
              tone="dark"
              align="center"
            />
          ) : (
            <span lang="zh-Hans" className="font-chinese text-base font-bold">
              {dragVisual.word.zh}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

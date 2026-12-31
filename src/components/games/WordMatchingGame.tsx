import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Volume2,
  X,
} from 'lucide-react';
import { VocabItem } from '../../data/curriculum';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  WORD_MATCH_MAX_SCORE,
  WordMatchRoundPlan,
  buildWordMatchColumns,
  computeStars,
  computeWordMatchScore,
  getEligibleWordMatchVocab,
  planWordMatchRounds,
  shuffleArray,
} from '../../data/games';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface WordMatchingGameProps {
  items: VocabItem[];
  lessonId?: LessonId;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type MatchMode = 'challenge' | 'study';

interface DragSession {
  side: 'left' | 'right';
  item: VocabItem;
  startX: number;
  startY: number;
  active: boolean;
}

const MAX_HINTS_PER_SESSION = 4;
const MISMATCH_PULSE_MS = 420;

function buildNonSpoilingContextClue(item: VocabItem): string {
  const answerTokens = item.english
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with'].includes(w));

  let masked = item.exampleEn || '';
  for (const token of answerTokens) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi'), '___');
  }

  if (masked && masked !== item.exampleEn) {
    return `Context: “${masked}”`;
  }
  const charCount = item.hanzi.split('/')[0].trim().length;
  return `${charCount}-character ${item.partOfSpeech.toLowerCase()} from ${item.lesson}.`;
}

function buildDistinctRetryOptions(
  target: VocabItem,
  wrongPick: VocabItem,
  pool: readonly VocabItem[]
) {
  const seenZh = new Set<string>();
  const options: { id: string; zh: string; pinyin: string; en: string }[] = [];

  const pushUnique = (item: VocabItem) => {
    const primary = item.hanzi.split('/')[0].trim();
    if (seenZh.has(primary)) return false;
    seenZh.add(primary);
    options.push({
      id: item.id,
      zh: item.hanzi,
      pinyin: item.pinyin,
      en: item.english,
    });
    return true;
  };

  pushUnique(target);
  pushUnique(wrongPick);

  for (const candidate of shuffleArray(pool)) {
    if (options.length >= 3) break;
    pushUnique(candidate);
  }

  return shuffleArray(options);
}

export const WordMatchingGame: React.FC<WordMatchingGameProps> = ({
  items,
  lessonId = 'lesson-5',
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const eligibleItems = useMemo(() => getEligibleWordMatchVocab(items), [items]);
  const itemsSignature = useMemo(
    () => `${lessonId}::${eligibleItems.map((i) => i.id).join('|')}`,
    [lessonId, eligibleItems]
  );
  const isCombinedPool = useMemo(() => {
    const lessons = new Set(eligibleItems.map((i) => i.lesson));
    return lessons.has('Lesson 5') && lessons.has('Lesson 6');
  }, [eligibleItems]);

  const [mode, setMode] = useState<MatchMode>('challenge');

  const remainingPoolRef = useRef<VocabItem[]>([]);
  const mountedSignatureRef = useRef(itemsSignature);

  const [sessionState, setSessionState] = useState<{
    rounds: WordMatchRoundPlan[];
    hasRemainingUnseen: boolean;
  }>(() => {
    const plan = planWordMatchRounds(eligibleItems, []);
    remainingPoolRef.current = plan.nextPool;
    return {
      rounds: plan.rounds,
      hasRemainingUnseen: plan.nextPool.length > 0,
    };
  });

  const [roundIdx, setRoundIdx] = useState(0);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [mismatchPair, setMismatchPair] = useState<{
    leftId: string;
    rightId: string;
  } | null>(null);
  const [resolving, setResolving] = useState(false);

  const [totalMistakes, setTotalMistakes] = useState(0);
  const [roundMistakes, setRoundMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintDisplay, setHintDisplay] = useState<{
    item: VocabItem;
    tier: 1 | 2;
  } | null>(null);
  const [hintHistoryByWord, setHintHistoryByWord] = useState<Record<string, 1 | 2>>({});
  const [sessionComplete, setSessionComplete] = useState(false);

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    item?: VocabItem;
    msg: string;
  } | null>(null);

  const [dragVisual, setDragVisual] = useState<{
    side: 'left' | 'right';
    item: VocabItem;
    x: number;
    y: number;
  } | null>(null);
  const [dragHoverTargetId, setDragHoverTargetId] = useState<string | null>(null);

  const resolvingRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);
  const completedRunRef = useRef(false);
  const recordedMistakeIdsRef = useRef<Set<string>>(new Set());
  const dragSessionRef = useRef<DragSession | null>(null);
  const clearDragListenersRef = useRef<(() => void) | null>(null);
  const justDraggedRef = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const clearTimersAndDrag = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    clearDragListenersRef.current?.();
    clearDragListenersRef.current = null;
    dragSessionRef.current = null;
    setDragVisual(null);
    setDragHoverTargetId(null);
  }, []);

  const resetInteractionState = useCallback(() => {
    clearTimersAndDrag();
    stopSpeech();
    resolvingRef.current = false;
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMismatchPair(null);
    setResolving(false);
    setHintDisplay(null);
    setFeedback(null);
  }, [clearTimersAndDrag]);

  const startFreshSession = useCallback(
    (options?: { useRemainingPool?: boolean; nextMode?: MatchMode }) => {
      resetInteractionState();
      completedRunRef.current = false;
      recordedMistakeIdsRef.current.clear();

      if (options?.nextMode) {
        setMode(options.nextMode);
      }

      const poolInput = options?.useRemainingPool ? remainingPoolRef.current : [];
      const plan = planWordMatchRounds(eligibleItems, poolInput);
      remainingPoolRef.current = plan.nextPool;

      setSessionState({
        rounds: plan.rounds,
        hasRemainingUnseen: plan.nextPool.length > 0,
      });
      setRoundIdx(0);
      setMatchedIds([]);
      setTotalMistakes(0);
      setRoundMistakes(0);
      setHintsUsed(0);
      setHintHistoryByWord({});
      setSessionComplete(false);
    },
    [eligibleItems, resetInteractionState]
  );

  // Reset full session when lessonId or eligible vocab pool changes
  useEffect(() => {
    if (mountedSignatureRef.current === itemsSignature) return;
    mountedSignatureRef.current = itemsSignature;
    startFreshSession();
  }, [itemsSignature, startFreshSession]);

  // Stop active speech immediately if muted turns on
  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  // Keyboard Escape clears active tile selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (selectedLeftId || selectedRightId)) {
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLeftId, selectedRightId]);

  // Full cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimersAndDrag();
      stopSpeech();
    };
  }, [clearTimersAndDrag]);

  const { rounds, hasRemainingUnseen } = sessionState;
  const currentRound = rounds[roundIdx];
  const totalSessionPairs = useMemo(
    () => rounds.reduce((sum, r) => sum + r.batch.length, 0),
    [rounds]
  );
  const completedSessionPairs = useMemo(() => {
    const priorPairs = rounds
      .slice(0, roundIdx)
      .reduce((sum, r) => sum + r.batch.length, 0);
    return priorPairs + matchedIds.length;
  }, [matchedIds.length, roundIdx, rounds]);

  const allSessionWords = useMemo(
    () => rounds.flatMap((r) => r.batch),
    [rounds]
  );

  const isRoundComplete =
    Boolean(currentRound) && matchedIds.length === currentRound.batch.length;
  const isFinalRound = roundIdx >= rounds.length - 1;
  const maxHintsThisSession = Math.min(MAX_HINTS_PER_SESSION, totalSessionPairs);

  const attemptMatch = useCallback(
    (leftId: string, rightId: string) => {
      if (!currentRound || resolvingRef.current || isRoundComplete || sessionComplete) {
        return;
      }
      if (matchedIds.includes(leftId) || matchedIds.includes(rightId)) return;

      const leftItem = currentRound.batch.find((i) => i.id === leftId);
      const rightItem = currentRound.batch.find((i) => i.id === rightId);
      if (!leftItem || !rightItem) return;

      if (leftItem.id === rightItem.id) {
        const nextMatched = [...matchedIds, leftItem.id];
        setMatchedIds(nextMatched);
        setSelectedLeftId(null);
        setSelectedRightId(null);
        setHintDisplay((prev) => (prev?.item.id === leftItem.id ? null : prev));

        playChime('correct', mutedRef.current);
        speakMandarin(leftItem.hanzi.split('/')[0].trim(), mutedRef.current);

        setFeedback({
          ok: true,
          item: leftItem,
          msg: `Matched — ${leftItem.english}`,
        });

        // If this completes the final round of the session, submit completion once in Challenge Mode
        if (nextMatched.length === currentRound.batch.length && isFinalRound) {
          setSessionComplete(true);
          if (mode === 'challenge' && !completedRunRef.current) {
            completedRunRef.current = true;
            const finalScore = computeWordMatchScore(
              totalSessionPairs,
              totalSessionPairs,
              totalMistakes,
              hintsUsed
            );
            onComplete(finalScore, WORD_MATCH_MAX_SCORE);
          }
          playChime('seal', mutedRef.current);
        } else if (nextMatched.length === currentRound.batch.length) {
          playChime('correct', mutedRef.current);
        }
        return;
      }

      // Mismatch path: concise visual feedback + brief lock against accidental double-taps
      resolvingRef.current = true;
      setResolving(true);
      setMismatchPair({ leftId: leftItem.id, rightId: rightItem.id });
      setTotalMistakes((m) => m + 1);
      setRoundMistakes((m) => m + 1);
      playChime('wrong', mutedRef.current);

      setFeedback({
        ok: false,
        msg:
          mode === 'challenge'
            ? `Not a match — “${leftItem.hanzi}” does not mean “${rightItem.english}”.`
            : `Not a match — “${leftItem.hanzi}” (${leftItem.pinyin}) means “${leftItem.english}”.`,
      });

      if (
        mode === 'challenge' &&
        onMistake &&
        !recordedMistakeIdsRef.current.has(leftItem.id)
      ) {
        recordedMistakeIdsRef.current.add(leftItem.id);
        const mistakeLesson: LessonId =
          leftItem.id.startsWith('l6-')
            ? 'lesson-6'
            : leftItem.id.startsWith('l5-')
            ? 'lesson-5'
            : lessonId;

        onMistake({
          lessonId: mistakeLesson,
          activityType: 'word-match',
          promptZh: leftItem.hanzi,
          promptPinyin: leftItem.pinyin,
          promptEn: 'Match this Chinese word with its English meaning:',
          yourAnswerZh: rightItem.hanzi,
          yourAnswerPinyin: rightItem.pinyin,
          yourAnswerEn: rightItem.english,
          correctAnswerZh: leftItem.hanzi,
          correctAnswerPinyin: leftItem.pinyin,
          correctAnswerEn: leftItem.english,
          retryOptions: buildDistinctRetryOptions(leftItem, rightItem, eligibleItems),
          correctOptionId: leftItem.id,
          explanation: leftItem.note
            ? `${leftItem.english} — ${leftItem.note}`
            : `${leftItem.english} (${leftItem.partOfSpeech}): “${leftItem.exampleEn}”`,
          audioZh: leftItem.hanzi.split('/')[0].trim(),
        });
      }

      mismatchTimerRef.current = window.setTimeout(() => {
        mismatchTimerRef.current = null;
        resolvingRef.current = false;
        setResolving(false);
        setMismatchPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, MISMATCH_PULSE_MS);
    },
    [
      currentRound,
      eligibleItems,
      hintsUsed,
      isFinalRound,
      isRoundComplete,
      lessonId,
      matchedIds,
      mode,
      onComplete,
      onMistake,
      sessionComplete,
      totalMistakes,
      totalSessionPairs,
    ]
  );

  const handleLeftClick = (item: VocabItem) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    if (
      resolvingRef.current ||
      isRoundComplete ||
      sessionComplete ||
      matchedIds.includes(item.id)
    ) {
      return;
    }

    if (selectedRightId) {
      attemptMatch(item.id, selectedRightId);
      return;
    }

    playChime('select', muted);
    if (mode === 'study') {
      speakMandarin(item.hanzi.split('/')[0].trim(), muted);
    }
    setSelectedLeftId((prev) => (prev === item.id ? null : item.id));
  };

  const handleRightClick = (item: VocabItem) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    if (
      resolvingRef.current ||
      isRoundComplete ||
      sessionComplete ||
      matchedIds.includes(item.id)
    ) {
      return;
    }

    if (selectedLeftId) {
      attemptMatch(selectedLeftId, item.id);
      return;
    }

    playChime('select', muted);
    setSelectedRightId((prev) => (prev === item.id ? null : item.id));
  };

  const findDropTargetAtPoint = (
    clientX: number,
    clientY: number,
    targetSide: 'left' | 'right'
  ): string | null => {
    if (typeof document === 'undefined') return null;
    const attr = targetSide === 'right' ? 'data-match-right-id' : 'data-match-left-id';
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const target = (el as HTMLElement).closest?.(`[${attr}]`);
      if (target) {
        const val = target.getAttribute(attr);
        if (val && !matchedIds.includes(val)) return val;
      }
    }
    return null;
  };

  const startPointerDrag = (
    e: React.PointerEvent<HTMLElement>,
    side: 'left' | 'right',
    item: VocabItem
  ) => {
    if (
      resolvingRef.current ||
      isRoundComplete ||
      sessionComplete ||
      matchedIds.includes(item.id) ||
      e.button !== 0
    ) {
      return;
    }
    clearDragListenersRef.current?.();

    const session: DragSession = {
      side,
      item,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
    };
    dragSessionRef.current = session;
    const targetSide = side === 'left' ? 'right' : 'left';

    const onMove = (moveEvent: PointerEvent) => {
      const cur = dragSessionRef.current;
      if (!cur) return;
      if (
        !cur.active &&
        Math.hypot(moveEvent.clientX - cur.startX, moveEvent.clientY - cur.startY) > 7
      ) {
        cur.active = true;
        if (side === 'left') {
          setSelectedLeftId(item.id);
          setSelectedRightId(null);
        } else {
          setSelectedRightId(item.id);
          setSelectedLeftId(null);
        }
      }
      if (cur.active) {
        setDragVisual({
          side,
          item,
          x: moveEvent.clientX,
          y: moveEvent.clientY,
        });
        setDragHoverTargetId(
          findDropTargetAtPoint(moveEvent.clientX, moveEvent.clientY, targetSide)
        );
      }
    };

    const finishDrag = (endEvent: PointerEvent, cancelled: boolean) => {
      const cur = dragSessionRef.current;
      clearDragListenersRef.current?.();
      clearDragListenersRef.current = null;
      dragSessionRef.current = null;
      setDragVisual(null);
      setDragHoverTargetId(null);

      if (!cur || !cur.active || cancelled) return;

      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 60);

      const dropId = findDropTargetAtPoint(endEvent.clientX, endEvent.clientY, targetSide);
      if (dropId) {
        if (side === 'left') {
          attemptMatch(cur.item.id, dropId);
        } else {
          attemptMatch(dropId, cur.item.id);
        }
      }
    };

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

  // Pick next non-repeated hint without duplicating identical clues
  const nextHintCandidate = useMemo(() => {
    if (!currentRound) return null;
    const unmatched = currentRound.leftOrder.filter((i) => !matchedIds.includes(i.id));
    if (unmatched.length === 0) return null;

    if (selectedLeftId) {
      const chosen = unmatched.find((i) => i.id === selectedLeftId);
      if (chosen) {
        const prevTier = hintHistoryByWord[chosen.id];
        if (prevTier !== 2) {
          const nextTier: 1 | 2 = prevTier === 1 ? 2 : 1;
          return { item: chosen, tier: nextTier };
        }
      }
    }

    const tier1Candidate = unmatched.find((i) => !hintHistoryByWord[i.id]);
    if (tier1Candidate) return { item: tier1Candidate, tier: 1 as const };

    const tier2Candidate = unmatched.find((i) => hintHistoryByWord[i.id] === 1);
    if (tier2Candidate) return { item: tier2Candidate, tier: 2 as const };

    return null;
  }, [currentRound, hintHistoryByWord, matchedIds, selectedLeftId]);

  const handleHint = () => {
    if (
      isRoundComplete ||
      sessionComplete ||
      hintsUsed >= maxHintsThisSession ||
      !nextHintCandidate
    ) {
      return;
    }
    playChime('hint', muted);
    const { item, tier } = nextHintCandidate;
    setHintsUsed((h) => h + 1);
    setHintHistoryByWord((prev) => ({ ...prev, [item.id]: tier }));
    setHintDisplay({ item, tier });
  };

  const handleAdvanceRound = () => {
    if (!currentRound || isFinalRound) return;
    resetInteractionState();
    playChime('enter', muted);
    setRoundIdx((i) => i + 1);
    setMatchedIds([]);
    setRoundMistakes(0);
  };

  const handleReplayStudyRound = () => {
    if (mode !== 'study' || !currentRound) return;
    resetInteractionState();
    const cols = buildWordMatchColumns(currentRound.batch);
    setSessionState((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r, idx) =>
        idx === roundIdx ? { ...r, ...cols } : r
      ),
    }));
    setMatchedIds([]);
    setRoundMistakes(0);
    setSessionComplete(false);
  };

  const finalScore = computeWordMatchScore(
    totalSessionPairs,
    totalSessionPairs,
    totalMistakes,
    hintsUsed
  );
  const stars = computeStars(finalScore, WORD_MATCH_MAX_SCORE);
  const totalAttempts = totalSessionPairs + totalMistakes;

  const selectedLeftItem =
    selectedLeftId && currentRound
      ? currentRound.batch.find((i) => i.id === selectedLeftId) ?? null
      : null;
  const selectedRightItem =
    selectedRightId && currentRound
      ? currentRound.batch.find((i) => i.id === selectedRightId) ?? null
      : null;

  if (eligibleItems.length === 0 || !currentRound) {
    return (
      <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-8 text-center text-sm text-[#29231F]/75">
        No eligible vocabulary items found for Word Matching.
      </div>
    );
  }

  return (
    <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-5 sm:p-7 md:p-8 space-y-5">
      {/* 1. Clean Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/12 pb-4">
        <div className="space-y-1">
          <ChineseText
            zh="词义配对"
            pinyin="Cíyì pèiduì"
            en="Word Matching"
            size="lg"
            tone="dark"
            align="left"
          />
          <p className="text-xs sm:text-sm text-[#29231F]/72">
            Tap a Chinese word on the left, then tap its matching meaning on the right.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode Switcher */}
          <div
            className="flex items-center border border-[#29231F]/22 bg-[#F1E5CC]/90 p-0.5"
            role="group"
            aria-label="Practice mode"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== 'challenge') {
                  playChime('select', muted);
                  startFreshSession({ nextMode: 'challenge' });
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'challenge'
                  ? 'bg-[#8F2028] text-[#F1E5CC]'
                  : 'text-[#29231F]/75 hover:text-[#8F2028]'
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
                  startFreshSession({ nextMode: 'study' });
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'study'
                  ? 'bg-[#182D2B] text-[#E5C17B]'
                  : 'text-[#29231F]/75 hover:text-[#182D2B]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Study</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => startFreshSession()}
            aria-label="Restart matching session"
            className="inline-flex items-center gap-1.5 border border-[#29231F]/25 bg-white/75 px-3 py-1.5 text-xs font-medium text-[#29231F] hover:border-[#8F2028] hover:text-[#8F2028]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* 2. Unified Round Progress & Smart Hint Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Round step indicator */}
            <div className="flex items-center gap-1.5" aria-label="Round progression">
              {rounds.map((r, i) => {
                const isDoneRound = i < roundIdx || (i === roundIdx && isRoundComplete);
                const isCurrentRound = i === roundIdx && !sessionComplete;
                return (
                  <span
                    key={r.roundNumber}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      isDoneRound
                        ? 'bg-[#182D2B] text-[#E5C17B]'
                        : isCurrentRound
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'bg-[#29231F]/8 text-[#29231F]/55'
                    }`}
                  >
                    {isDoneRound && <Check className="h-3 w-3" aria-hidden="true" />}
                    <span>
                      R{r.roundNumber} · {r.label}
                    </span>
                  </span>
                );
              })}
            </div>

            <span className="font-medium text-[#29231F]/75 tabular-nums">
              {matchedIds.length} / {currentRound.batch.length} pairs this round
              {rounds.length > 1 && (
                <span className="ml-1.5 text-[#29231F]/50">
                  ({completedSessionPairs}/{totalSessionPairs} total)
                </span>
              )}
            </span>
          </div>

          {!isRoundComplete && !sessionComplete && (
            <HintPlaque
              buttonLabel={
                hintsUsed >= maxHintsThisSession || !nextHintCandidate
                  ? 'All Hints Used'
                  : nextHintCandidate.tier === 1
                  ? `Clue · ${nextHintCandidate.item.hanzi.split('/')[0]}`
                  : `Picture · ${nextHintCandidate.item.hanzi.split('/')[0]}`
              }
              hintLevel={hintsUsed}
              maxHints={maxHintsThisSession}
              onRequestHint={handleHint}
            />
          )}
        </div>

        {/* Continuous session progress bar */}
        <div className="h-1.5 w-full overflow-hidden bg-[#29231F]/10">
          <div
            className="h-full bg-[#8F2028] transition-all duration-300"
            style={{
              width: `${
                totalSessionPairs > 0
                  ? (completedSessionPairs / totalSessionPairs) * 100
                  : 0
              }%`,
            }}
          />
        </div>

        {/* Active Smart Hint card (only rendered when triggered) */}
        {hintDisplay && !isRoundComplete && !sessionComplete && (
          <div className="animate-scene-arrive flex flex-wrap items-center gap-4 border-l-2 border-[#D5A34A] bg-[#F3DFC8]/65 px-4 py-3 text-xs text-[#29231F]">
            {hintDisplay.tier >= 2 && (
              <VocabIllustration id={hintDisplay.item.id} accent={accent} />
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#8F2028]">Clue:</span>
                <ChineseText
                  zh={hintDisplay.item.hanzi}
                  pinyin={hintDisplay.item.pinyin}
                  size="xs"
                  tone="dark"
                  align="left"
                />
              </div>
              <p className="text-[#29231F]/80">
                {hintDisplay.item.partOfSpeech} ·{' '}
                {buildNonSpoilingContextClue(hintDisplay.item)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Main Matching Board OR Round Transition OR Final Session Complete */}
      {!isRoundComplete && !sessionComplete ? (
        <>
          {/* Compact Integrated Status & Learning Feedback Strip (fixed minimum height avoids jumps) */}
          <div
            aria-live="polite"
            className={`flex min-h-[56px] flex-wrap items-center justify-between gap-3 border px-4 py-2.5 text-sm transition-colors ${
              feedback?.ok
                ? 'border-[#182D2B]/35 bg-[#182D2B]/8 text-[#182D2B]'
                : feedback && !feedback.ok
                ? 'border-[#A92831]/45 bg-[#8F2028]/10 text-[#8F2028]'
                : 'border-[#29231F]/12 bg-white/55 text-[#29231F]/78'
            }`}
          >
            {feedback?.ok && feedback.item ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex h-6 w-6 items-center justify-center bg-[#182D2B] text-[#E5C17B]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <ChineseText
                    zh={feedback.item.hanzi}
                    pinyin={feedback.item.pinyin}
                    en={feedback.item.english}
                    size="sm"
                    tone="dark"
                    align="left"
                  />
                  {feedback.item.exampleZh && (
                    <span className="hidden text-xs text-[#29231F]/65 lg:inline">
                      · e.g. “{feedback.item.exampleZh}”
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakMandarin(feedback.item!.hanzi.split('/')[0].trim(), muted)
                  }
                  className="inline-flex items-center gap-1.5 border border-[#182D2B]/30 bg-white/80 px-2.5 py-1 text-xs font-medium text-[#182D2B] hover:bg-[#182D2B] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Hear</span>
                </button>
              </>
            ) : feedback && !feedback.ok ? (
              <div className="flex items-center gap-2.5 font-medium">
                <X className="h-4 w-4 shrink-0 text-[#8F2028]" aria-hidden="true" />
                <span>{feedback.msg}</span>
              </div>
            ) : selectedLeftItem ? (
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
                <span className="font-semibold text-[#8F2028]">Selected:</span>
                {mode === 'study' ? (
                  <ChineseText
                    zh={selectedLeftItem.hanzi}
                    pinyin={selectedLeftItem.pinyin}
                    en={selectedLeftItem.english}
                    size="xs"
                    tone="dark"
                    align="left"
                  />
                ) : (
                  <span lang="zh-Hans" className="font-chinese text-base font-bold text-[#29231F]">
                    {selectedLeftItem.hanzi}
                  </span>
                )}
                <span className="text-[#29231F]/65">
                  — now choose its meaning on the right.
                </span>
              </div>
            ) : selectedRightItem ? (
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-[#182D2B]">Selected meaning:</span>
                <span className="font-medium text-[#29231F]">
                  “{selectedRightItem.english}”
                </span>
                <span className="text-[#29231F]/65">
                  — now choose the matching Chinese word on the left.
                </span>
              </div>
            ) : (
              <p className="text-xs sm:text-sm">
                {mode === 'study'
                  ? 'Study Mode: Pinyin and audio are active — tap any Chinese word to hear it.'
                  : 'Challenge Mode: Match characters to meanings; Pinyin & audio unlock on match.'}
              </p>
            )}
          </div>

          {/* Spacious Two-Column Matching Board */}
          <div className="grid gap-6 md:grid-cols-2 md:gap-8">
            {/* Left Column: Chinese Words */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#8F2028]/25 pb-1.5">
                <span className="text-xs font-semibold tracking-[0.12em] text-[#8F2028] uppercase">
                  汉语 · Chinese Word
                </span>
                <span className="text-[11px] text-[#29231F]/55">
                  {mode === 'challenge' ? 'Recall Hanzi' : 'Hanzi + Pinyin'}
                </span>
              </div>

              <div className="space-y-2.5">
                {currentRound.leftOrder.map((item) => {
                  const matched = matchedIds.includes(item.id);
                  const selected = selectedLeftId === item.id;
                  const isWrong = mismatchPair?.leftId === item.id;
                  const isDropHover =
                    dragVisual?.side === 'right' && dragHoverTargetId === item.id;
                  const showPinyin = mode === 'study' || matched;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-match-left-id={item.id}
                      disabled={matched || resolving}
                      onPointerDown={(e) => startPointerDrag(e, 'left', item)}
                      onClick={() => handleLeftClick(item)}
                      aria-pressed={selected}
                      className={`touch-none select-none flex min-h-[76px] w-full items-center justify-between gap-3 border px-4 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5A34A] ${
                        matched
                          ? 'border-[#182D2B]/30 bg-[#182D2B]/8 text-[#182D2B]'
                          : isWrong
                          ? 'border-[#A92831] bg-[#8F2028]/14 text-[#8F2028] ring-2 ring-[#A92831]/55'
                          : isDropHover
                          ? 'border-[#8F2028] bg-[#F3DFC8] text-[#29231F] ring-2 ring-[#8F2028]/50'
                          : selected
                          ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] shadow-sm'
                          : 'border-[#29231F]/18 bg-white/80 text-[#29231F] hover:border-[#8F2028] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {showPinyin ? (
                          <ChineseText
                            zh={item.hanzi}
                            pinyin={item.pinyin}
                            en={matched ? item.english : undefined}
                            size={matched ? 'sm' : 'md'}
                            tone={selected ? 'light' : 'dark'}
                            align="left"
                            zhClassName={
                              matched
                                ? 'text-lg font-bold'
                                : 'text-xl sm:text-2xl font-bold tracking-wide'
                            }
                          />
                        ) : (
                          <span
                            lang="zh-Hans"
                            className={`font-chinese text-xl sm:text-2xl font-bold tracking-wide ${
                              selected ? 'text-[#F1E5CC]' : 'text-[#29231F]'
                            }`}
                          >
                            {item.hanzi}
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isCombinedPool && !matched && (
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-semibold ${
                              selected
                                ? 'bg-[#10201E]/35 text-[#E5C17B]'
                                : 'bg-[#29231F]/8 text-[#29231F]/55'
                            }`}
                          >
                            {item.lesson === 'Lesson 5' ? 'L5' : 'L6'}
                          </span>
                        )}

                        {matched ? (
                          <span className="inline-flex items-center gap-1 bg-[#182D2B]/12 px-2 py-1 text-[11px] font-semibold text-[#182D2B]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Matched</span>
                          </span>
                        ) : isWrong ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F2028]">
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span>Mismatch</span>
                          </span>
                        ) : selected ? (
                          <span className="border border-[#E5C17B]/65 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#E5C17B] uppercase">
                            Selected
                          </span>
                        ) : mode === 'study' ? (
                          <Volume2
                            className="h-4 w-4 text-[#8F2028]/65"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: English Meanings */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#182D2B]/25 pb-1.5">
                <span className="text-xs font-semibold tracking-[0.12em] text-[#182D2B] uppercase">
                  词义 · Meaning
                </span>
                <span className="text-[11px] text-[#29231F]/55">
                  English &amp; Visual Cue
                </span>
              </div>

              <div className="space-y-2.5">
                {currentRound.rightOrder.map((item) => {
                  const matched = matchedIds.includes(item.id);
                  const selected = selectedRightId === item.id;
                  const isWrong = mismatchPair?.rightId === item.id;
                  const isDropHover =
                    dragVisual?.side === 'left' && dragHoverTargetId === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-match-right-id={item.id}
                      disabled={matched || resolving}
                      onPointerDown={(e) => startPointerDrag(e, 'right', item)}
                      onClick={() => handleRightClick(item)}
                      aria-pressed={selected}
                      className={`touch-none select-none flex min-h-[76px] w-full items-center gap-3.5 border px-4 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5A34A] ${
                        matched
                          ? 'border-[#182D2B]/30 bg-[#182D2B]/8'
                          : isWrong
                          ? 'border-[#A92831] bg-[#8F2028]/14 ring-2 ring-[#A92831]/55'
                          : isDropHover
                          ? 'border-[#8F2028] bg-[#F3DFC8] ring-2 ring-[#8F2028]/50'
                          : selected
                          ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC] shadow-sm'
                          : selectedLeftId || dragVisual?.side === 'left'
                          ? 'border-dashed border-[#8F2028]/55 bg-[#F3DFC8]/45 hover:bg-[#F3DFC8]/80'
                          : 'border-[#29231F]/18 bg-white/80 hover:border-[#182D2B] hover:bg-white'
                      }`}
                    >
                      <div className="shrink-0">
                        <VocabIllustration id={item.id} accent={accent} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm sm:text-base font-semibold leading-snug ${
                            selected ? 'text-[#F1E5CC]' : 'text-[#29231F]'
                          }`}
                        >
                          {item.english}
                        </p>
                        <p
                          className={`mt-0.5 text-xs ${
                            selected ? 'text-[#E5C17B]/85' : 'text-[#29231F]/58'
                          }`}
                        >
                          {matched
                            ? `${item.hanzi} · ${item.pinyin}`
                            : item.partOfSpeech}
                        </p>
                      </div>

                      {matched ? (
                        <Check
                          className="h-4 w-4 shrink-0 text-[#182D2B]"
                          aria-hidden="true"
                        />
                      ) : isWrong ? (
                        <X
                          className="h-4 w-4 shrink-0 text-[#8F2028]"
                          aria-hidden="true"
                        />
                      ) : selected ? (
                        <span className="shrink-0 border border-[#E5C17B]/65 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#E5C17B] uppercase">
                          Selected
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      ) : isRoundComplete && !sessionComplete ? (
        /* Intermediate Round Complete Screen (Round 1 -> Round 2 -> Round 3) */
        <div className="animate-scene-arrive space-y-6 py-4">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#182D2B] uppercase">
              Round {currentRound.roundNumber} of {rounds.length} Complete
            </p>
            <ChineseText
              zh="这一轮完成！"
              pinyin="Zhè yì lún wánchéng!"
              en={`${currentRound.batch.length} pairs matched · ${
                roundMistakes === 0
                  ? 'Clean round!'
                  : `${roundMistakes} mismatch${roundMistakes > 1 ? 'es' : ''}`
              }`}
              size="lg"
              tone="dark"
              align="center"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {currentRound.batch.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 border border-[#D5A34A]/45 bg-white/80 p-3"
              >
                <VocabIllustration id={item.id} accent={accent} />
                <div className="min-w-0 flex-1">
                  <ChineseText
                    zh={item.hanzi}
                    pinyin={item.pinyin}
                    en={item.english}
                    size="xs"
                    tone="dark"
                    align="left"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => speakMandarin(item.hanzi.split('/')[0].trim(), muted)}
                  aria-label={`Hear ${item.hanzi}`}
                  className="shrink-0 border border-[#182D2B]/25 p-2 text-[#182D2B] hover:bg-[#182D2B] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleAdvanceRound}
              className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              <span>
                Continue to Round {rounds[roundIdx + 1]?.roundNumber} (
                {rounds[roundIdx + 1]?.label} · {rounds[roundIdx + 1]?.batch.length}{' '}
                pairs)
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {mode === 'study' && (
              <button
                type="button"
                onClick={handleReplayStudyRound}
                className="inline-flex items-center gap-2 border border-[#29231F]/30 bg-white/80 px-5 py-3 text-xs font-semibold text-[#29231F] hover:border-[#182D2B]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay This Round</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Final Session Complete Screen */
        <div className="animate-scene-arrive space-y-6 py-4">
          <div className="flex flex-col items-center text-center space-y-4">
            {mode === 'challenge' ? (
              <>
                <StarRow stars={stars} size="lg" />
                <ChineseText
                  zh="配对完成！"
                  pinyin="Pèiduì wánchéng!"
                  en={`${totalSessionPairs} words matched in ${totalAttempts} attempts · Score ${finalScore} / ${WORD_MATCH_MAX_SCORE}`}
                  size="lg"
                  tone="dark"
                  align="center"
                />
              </>
            ) : (
              <ChineseText
                zh="练习完成！"
                pinyin="Liànxí wánchéng!"
                en={`Study session finished (${totalSessionPairs} words practiced). Switch to Challenge Mode to earn stars!`}
                size="lg"
                tone="dark"
                align="center"
              />
            )}
          </div>

          {/* Vocabulary Encountered Review */}
          <div className="space-y-3 border-t border-[#29231F]/12 pt-5">
            <p className="text-center text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
              Vocabulary Reviewed ({allSessionWords.length} Words)
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {allSessionWords.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 border border-[#D5A34A]/45 bg-white/80 p-3"
                >
                  <VocabIllustration id={item.id} accent={accent} />
                  <div className="min-w-0 flex-1">
                    <ChineseText
                      zh={item.hanzi}
                      pinyin={item.pinyin}
                      en={item.english}
                      size="xs"
                      tone="dark"
                      align="left"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(item.hanzi.split('/')[0].trim(), muted)}
                    aria-label={`Hear ${item.hanzi}`}
                    className="shrink-0 border border-[#8F2028]/30 p-1.5 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {hasRemainingUnseen && (
              <button
                type="button"
                onClick={() => startFreshSession({ useRemainingPool: true })}
                className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Play Next Word Set</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => startFreshSession()}
              className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold tracking-[0.14em] ${
                hasRemainingUnseen
                  ? 'border border-[#29231F]/30 bg-white/80 text-[#29231F] hover:border-[#8F2028]'
                  : 'bg-[#8F2028] text-[#F1E5CC] hover:bg-[#A92831]'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      )}

      {/* Optional subtle floating drag badge (mouse & touch) */}
      {dragVisual && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 border-2 border-[#8F2028] bg-[#FFF4DC] px-4 py-2 text-[#29231F] shadow-xl"
          style={{ left: dragVisual.x, top: dragVisual.y }}
          aria-hidden="true"
        >
          {dragVisual.side === 'left' ? (
            mode === 'study' ? (
              <ChineseText
                zh={dragVisual.item.hanzi}
                pinyin={dragVisual.item.pinyin}
                size="sm"
                tone="dark"
                align="center"
              />
            ) : (
              <span lang="zh-Hans" className="font-chinese text-lg font-bold">
                {dragVisual.item.hanzi}
              </span>
            )
          ) : (
            <span className="text-xs font-semibold">{dragVisual.item.english}</span>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { VocabItem } from '../../data/curriculum';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  MEMORY_HINT_PENALTY,
  MEMORY_MAX_SCORE,
  MemoryTile,
  buildMemoryTiles,
  computeMemoryScore,
  computeStars,
  getEligibleMemoryVocab,
  selectMemoryBatch,
  shuffleArray,
} from '../../data/games';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface MemoryChallengeGameProps {
  items: VocabItem[];
  lessonId?: LessonId;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type MemoryMode = 'challenge' | 'study';

const MAX_HINTS_PER_ROUND = 3;

function buildNonSpoilingClue(item: VocabItem): string {
  const tokens = item.english
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with'].includes(w));

  let masked = item.exampleEn || '';
  for (const token of tokens) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi'), '___');
  }

  return masked
    ? `Context: “${masked}”`
    : `${item.hanzi.replace(/\s*\/\s*.*/, '').length}-character ${item.partOfSpeech.toLowerCase()}.`;
}

export const MemoryChallengeGame: React.FC<MemoryChallengeGameProps> = ({
  items,
  lessonId = 'lesson-5',
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const eligibleItems = useMemo(() => getEligibleMemoryVocab(items), [items]);
  const itemsSignature = useMemo(
    () => `${lessonId}::${eligibleItems.map((i) => i.id).join('|')}`,
    [lessonId, eligibleItems]
  );

  const [mode, setMode] = useState<MemoryMode>('challenge');
  const [studyShowGuide, setStudyShowGuide] = useState(true);

  const remainingPoolRef = useRef<VocabItem[]>([]);
  const seenWordIdsRef = useRef<Set<string>>(new Set());
  const roundSeqRef = useRef(1);
  const mountedSignatureRef = useRef(itemsSignature);

  const [roundData, setRoundData] = useState<{
    batch: VocabItem[];
    tiles: MemoryTile[];
  }>(() => {
    const { batch, nextPool } = selectMemoryBatch(eligibleItems, []);
    remainingPoolRef.current = nextPool;
    seenWordIdsRef.current = new Set(batch.map((v) => v.id));
    return {
      batch,
      tiles: buildMemoryTiles(batch, 'r1'),
    };
  });

  const [seenWordCount, setSeenWordCount] = useState<number>(
    () => seenWordIdsRef.current.size
  );
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [hintTileUid, setHintTileUid] = useState<string | null>(null);
  const [hintClueItem, setHintClueItem] = useState<VocabItem | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lastMatchedItem, setLastMatchedItem] = useState<VocabItem | null>(null);
  const [mismatchFeedback, setMismatchFeedback] = useState<{
    first: MemoryTile;
    second: MemoryTile;
  } | null>(null);

  // Synchronous guards & timer refs to survive rapid clicks, restarts, and unmounts
  const busyRef = useRef(false);
  const flippedUidsRef = useRef<string[]>([]);
  const mismatchTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const completedRunRef = useRef(false);
  const recordedVocabIdsRef = useRef<Set<string>>(new Set());

  const clearAllTimers = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  }, []);

  const dealRound = useCallback(
    (options?: { resetDeck?: boolean; nextMode?: MemoryMode }) => {
      clearAllTimers();
      stopSpeech();

      busyRef.current = false;
      flippedUidsRef.current = [];
      completedRunRef.current = false;
      recordedVocabIdsRef.current.clear();

      if (options?.resetDeck) {
        remainingPoolRef.current = [];
        seenWordIdsRef.current = new Set();
      }
      if (options?.nextMode) {
        setMode(options.nextMode);
      }

      const { batch, nextPool } = selectMemoryBatch(
        eligibleItems,
        remainingPoolRef.current
      );
      remainingPoolRef.current = nextPool;
      for (const item of batch) {
        seenWordIdsRef.current.add(item.id);
      }

      roundSeqRef.current += 1;
      setRoundData({
        batch,
        tiles: buildMemoryTiles(batch, `r${roundSeqRef.current}`),
      });
      setSeenWordCount(seenWordIdsRef.current.size);
      setFlippedUids([]);
      setMatchedPairIds([]);
      setHintTileUid(null);
      setHintClueItem(null);
      setHintsUsed(0);
      setMoves(0);
      setBusy(false);
      setLastMatchedItem(null);
      setMismatchFeedback(null);
      setStudyShowGuide(true);
    },
    [clearAllTimers, eligibleItems]
  );

  // Reset full deck and board when lesson or vocabulary pool changes
  useEffect(() => {
    if (mountedSignatureRef.current === itemsSignature) return;
    mountedSignatureRef.current = itemsSignature;
    dealRound({ resetDeck: true });
  }, [itemsSignature, dealRound]);

  // Stop speech cleanly if muted turns on
  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  // Cleanup timers and speech on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      stopSpeech();
    };
  }, [clearAllTimers]);

  const pairs = roundData.batch;
  const tiles = roundData.tiles;
  const finished = pairs.length > 0 && matchedPairIds.length === pairs.length;
  const finalScore = computeMemoryScore(
    matchedPairIds.length,
    pairs.length,
    moves,
    hintsUsed
  );
  const stars = computeStars(finalScore, MEMORY_MAX_SCORE);

  const recordMismatchMistake = (firstTile: MemoryTile, secondTile: MemoryTile) => {
    if (mode !== 'challenge' || !onMistake) return;

    const zhTile =
      firstTile.kind === 'zh'
        ? firstTile
        : secondTile.kind === 'zh'
        ? secondTile
        : firstTile;
    const otherTile = zhTile.uid === firstTile.uid ? secondTile : firstTile;
    const targetItem = zhTile.item;
    const pickedWrongItem = otherTile.item;

    if (recordedVocabIdsRef.current.has(targetItem.id)) return;
    recordedVocabIdsRef.current.add(targetItem.id);

    const distractorPool = [
      ...pairs.filter((v) => v.id !== targetItem.id),
      ...eligibleItems.filter(
        (v) => v.id !== targetItem.id && !pairs.some((p) => p.id === v.id)
      ),
    ];
    const distractors: VocabItem[] = [];
    if (pickedWrongItem.id !== targetItem.id) {
      distractors.push(pickedWrongItem);
    }
    for (const candidate of distractorPool) {
      if (distractors.length >= 2) break;
      if (!distractors.some((d) => d.id === candidate.id)) {
        distractors.push(candidate);
      }
    }

    const retryOptions = shuffleArray([
      {
        id: targetItem.id,
        zh: targetItem.hanzi,
        pinyin: targetItem.pinyin,
        en: targetItem.english,
      },
      ...distractors.map((d) => ({
        id: d.id,
        zh: d.hanzi,
        pinyin: d.pinyin,
        en: d.english,
      })),
    ]);

    onMistake({
      lessonId: targetItem.id.startsWith('l6-') ? 'lesson-6' : lessonId,
      activityType: 'word-match',
      promptZh: targetItem.hanzi,
      promptPinyin: targetItem.pinyin,
      promptEn: 'Memory match: identify the meaning of this Chinese word:',
      yourAnswerZh: pickedWrongItem.hanzi,
      yourAnswerPinyin: pickedWrongItem.pinyin,
      yourAnswerEn: pickedWrongItem.english,
      correctAnswerZh: targetItem.hanzi,
      correctAnswerPinyin: targetItem.pinyin,
      correctAnswerEn: targetItem.english,
      retryOptions,
      correctOptionId: targetItem.id,
      explanation:
        targetItem.note ||
        `${targetItem.hanzi} (${targetItem.pinyin}) means "${targetItem.english}". Example: ${targetItem.exampleZh} (${targetItem.examplePinyin}) — ${targetItem.exampleEn}`,
      audioZh: targetItem.hanzi.split('/')[0].trim(),
    });
  };

  const handleFlip = (tile: MemoryTile) => {
    if (
      finished ||
      busyRef.current ||
      flippedUidsRef.current.length >= 2 ||
      flippedUidsRef.current.includes(tile.uid) ||
      matchedPairIds.includes(tile.pairId)
    ) {
      return;
    }

    playChime('select', muted);
    if (tile.kind === 'zh' || mode === 'study') {
      speakMandarin(tile.item.hanzi.split('/')[0].trim(), muted);
    }

    if (hintTileUid) {
      setHintTileUid(null);
    }

    if (flippedUidsRef.current.length === 0) {
      setMismatchFeedback(null);
    }

    const nextFlipped = [...flippedUidsRef.current, tile.uid];
    flippedUidsRef.current = nextFlipped;
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      const first = tiles.find((t) => t.uid === nextFlipped[0]);
      if (first && first.pairId === tile.pairId && first.uid !== tile.uid) {
        const nextMatched = [...matchedPairIds, tile.pairId];
        flippedUidsRef.current = [];
        setFlippedUids([]);
        setMatchedPairIds(nextMatched);
        setMismatchFeedback(null);
        setLastMatchedItem(tile.item);
        setHintClueItem((prev) => (prev?.id === tile.pairId ? null : prev));
        playChime('correct', muted);
        speakMandarin(tile.item.hanzi.split('/')[0].trim(), muted);

        if (nextMatched.length === pairs.length) {
          const score = computeMemoryScore(
            nextMatched.length,
            pairs.length,
            nextMoves,
            hintsUsed
          );
          if (mode === 'challenge' && !completedRunRef.current) {
            completedRunRef.current = true;
            onComplete(score, MEMORY_MAX_SCORE);
          }
          playChime('seal', muted);
        }
      } else {
        busyRef.current = true;
        setBusy(true);
        playChime('wrong', muted);
        if (first) {
          setMismatchFeedback({ first, second: tile });
          recordMismatchMistake(first, tile);
        }
        if (mismatchTimerRef.current !== null) {
          window.clearTimeout(mismatchTimerRef.current);
        }
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          flippedUidsRef.current = [];
          busyRef.current = false;
          setFlippedUids([]);
          setBusy(false);
        }, 760);
      }
    }
  };

  const handleHint = () => {
    if (finished || hintsUsed >= MAX_HINTS_PER_ROUND) return;

    const activeFirstUid =
      flippedUidsRef.current.length === 1 ? flippedUidsRef.current[0] : null;
    const activeFirstTile = activeFirstUid
      ? tiles.find((t) => t.uid === activeFirstUid) ?? null
      : null;

    const targetItem =
      activeFirstTile?.item ||
      pairs.find((p) => !matchedPairIds.includes(p.id)) ||
      null;
    if (!targetItem) return;

    playChime('hint', muted);
    setHintsUsed((h) => Math.min(MAX_HINTS_PER_ROUND, h + 1));
    setHintClueItem(targetItem);

    // Never reveal/highlight both matching cards; only pulse one card when nothing is flipped
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }

    if (!activeFirstTile) {
      const singleTile = tiles.find(
        (t) =>
          t.pairId === targetItem.id &&
          t.kind === 'zh' &&
          !matchedPairIds.includes(t.pairId)
      );
      if (singleTile) {
        setHintTileUid(singleTile.uid);
        hintTimerRef.current = window.setTimeout(() => {
          hintTimerRef.current = null;
          setHintTileUid(null);
        }, 2000);
      }
    } else {
      setHintTileUid(null);
    }
  };

  const handleRestart = () => {
    playChime('select', muted);
    dealRound();
  };

  const activeSingleTile =
    flippedUids.length === 1
      ? tiles.find((t) => t.uid === flippedUids[0]) ?? null
      : null;
  const unseenRemaining = Math.max(0, eligibleItems.length - seenWordCount);

  return (
    <div className="border-2 border-[#D5A34A]/60 bg-[#142523] p-6 shadow-2xl md:p-9 space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D5A34A]/25 pb-4">
        <div>
          <ChineseText
            zh="记忆翻牌"
            pinyin="Jìyì fānpái"
            en="Imperial Tile Memory Table"
            size="lg"
            tone="light"
            align="left"
          />
          <p className="mt-1.5 text-xs text-[#F1E5CC]/72">
            Flip the carved lacquer tiles to pair Chinese words with their illustrated meanings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
          <div
            className="flex items-center border border-[#D5A34A]/40 bg-[#10201E]/90 p-0.5"
            role="group"
            aria-label="Memory mode"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== 'challenge') {
                  playChime('select', muted);
                  dealRound({ nextMode: 'challenge' });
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
                  dealRound({ nextMode: 'study' });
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

          <span className="border border-[#D5A34A]/40 bg-[#10201E]/85 px-3 py-1.5 font-semibold text-[#E5C17B]">
            {matchedPairIds.length}/{pairs.length} pairs · {moves} flips
          </span>

          <span className="border border-[#D5A34A]/30 bg-[#10201E]/65 px-3 py-1.5 text-[#F1E5CC]/80">
            Words {seenWordCount}/{eligibleItems.length}
          </span>

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 px-3 py-1.5 text-[#F1E5CC]/85 hover:border-[#E5C17B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{unseenRemaining > 0 ? 'Next Batch' : 'Shuffle'}</span>
          </button>
        </div>
      </div>

      {!finished ? (
        <>
          {/* Study Mode Support Bar */}
          {mode === 'study' && (
            <div className="space-y-3 border-l-2 border-[#D5A34A] bg-[#10201E]/80 px-4 py-3 text-xs text-[#F1E5CC]/88">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <strong className="text-[#E5C17B]">Study Mode:</strong> Grammar labels, live
                  context cues, and round vocabulary guide enabled (scores are not saved).
                </p>
                <button
                  type="button"
                  onClick={() => setStudyShowGuide((v) => !v)}
                  className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 px-2.5 py-1 text-[11px] font-medium text-[#E5C17B] hover:border-[#E5C17B]"
                >
                  {studyShowGuide ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide Word Guide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Round Word Guide ({pairs.length})</span>
                    </>
                  )}
                </button>
              </div>

              {studyShowGuide && (
                <div className="grid gap-2 border-t border-[#D5A34A]/25 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pairs.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 border border-[#D5A34A]/25 bg-[#142523] px-3 py-2"
                    >
                      <ChineseText
                        zh={item.hanzi}
                        pinyin={item.pinyin}
                        en={item.english}
                        size="xs"
                        tone="light"
                        align="left"
                      />
                      <button
                        type="button"
                        onClick={() => speakMandarin(item.hanzi.split('/')[0].trim(), muted)}
                        aria-label={`Pronounce ${item.english}`}
                        className="shrink-0 border border-[#D5A34A]/35 p-1.5 text-[#E5C17B] hover:bg-[#8F2028]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Smart Hint Integration */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex-1 min-w-[240px]">
              <HintPlaque
                buttonLabel={
                  flippedUids.length === 1
                    ? 'Recall Clue (-6 pts)'
                    : 'Spot One Tile (-6 pts)'
                }
                hintLevel={hintsUsed}
                maxHints={MAX_HINTS_PER_ROUND}
                onRequestHint={handleHint}
              >
                {hintClueItem && (
                  <div className="space-y-1">
                    <p>
                      <strong>Category:</strong> {hintClueItem.partOfSpeech} ·{' '}
                      {hintClueItem.lesson}
                    </p>
                    <p>{buildNonSpoilingClue(hintClueItem)}</p>
                    {mode === 'challenge' && (
                      <p className="text-[11px] text-[#8F5B1F]">
                        Hints used: {hintsUsed}/{MAX_HINTS_PER_ROUND} (−{hintsUsed * MEMORY_HINT_PENALTY} pts)
                      </p>
                    )}
                  </div>
                )}
              </HintPlaque>
            </div>
          </div>

          {/* 12-Tile 3D Flip Board */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
            {tiles.map((tile) => {
              const isMatched = matchedPairIds.includes(tile.pairId);
              const isOpen = isMatched || flippedUids.includes(tile.uid);
              const isHinted = hintTileUid === tile.uid && !isOpen;
              const tileAriaLabel = !isOpen
                ? 'Hidden lacquer memory tile'
                : tile.kind === 'zh'
                ? `${tile.item.hanzi} (${tile.item.pinyin})`
                : tile.item.english;

              return (
                <button
                  key={tile.uid}
                  type="button"
                  onClick={() => handleFlip(tile)}
                  disabled={isMatched || busy || isOpen}
                  aria-label={tileAriaLabel}
                  className="flip-card group h-[154px] w-full text-center focus-visible:outline-[#E5C17B] disabled:cursor-default"
                >
                  <div className={`flip-card-inner ${isOpen ? 'flip-card-flipped' : ''}`}>
                    {/* Front (Face-Down Carved Lacquer Back) */}
                    <div
                      className={`flip-face absolute inset-0 flex flex-col items-center justify-center border-2 p-3 transition-shadow ${
                        isHinted
                          ? 'border-[#F1E5CC] bg-[#8F2028] shadow-[0_0_24px_rgba(213,163,74,0.65)]'
                          : 'border-[#D5A34A]/65 bg-gradient-to-br from-[#1B3330] to-[#0E1B19] shadow-lg group-hover:border-[#E5C17B] group-hover:shadow-[0_0_18px_rgba(213,163,74,0.28)]'
                      }`}
                    >
                      <span
                        className="pointer-events-none absolute inset-1.5 border border-[#D5A34A]/28"
                        aria-hidden="true"
                      />
                      <ChineseText
                        zh="韵"
                        pinyin="yùn"
                        size="seal"
                        tone="light"
                        align="center"
                        zhClassName="text-3xl text-[#E5C17B]/90 leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B] mt-1"
                      />
                    </div>

                    {/* Back (Face-Up Revealed Silk Tile) */}
                    <div
                      className={`flip-face flip-back absolute inset-0 flex flex-col items-center justify-center border-2 p-2.5 ${
                        isMatched
                          ? 'border-[#E5C17B] bg-[#182D2B] shadow-[0_0_16px_rgba(213,163,74,0.3)]'
                          : 'border-[#D5A34A] bg-[#F1E5CC] shadow-xl'
                      }`}
                    >
                      {isMatched && (
                        <span className="absolute right-2 top-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#D5A34A] text-[#10201E]">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      )}

                      {tile.kind === 'zh' ? (
                        <div className="flex flex-col items-center gap-1">
                          <ChineseText
                            zh={tile.item.hanzi}
                            pinyin={tile.item.pinyin}
                            en={isMatched ? tile.item.english : undefined}
                            size={isMatched ? 'sm' : 'md'}
                            tone={isMatched ? 'light' : 'dark'}
                            align="center"
                          />
                          {mode === 'study' && !isMatched && (
                            <span className="border border-[#8F2028]/25 bg-white/60 px-2 py-0.5 text-[10px] font-medium text-[#8F2028]">
                              {tile.item.partOfSpeech}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <VocabIllustration id={tile.item.id} accent={accent} />
                          {isMatched ? (
                            <ChineseText
                              zh={tile.item.hanzi}
                              pinyin={tile.item.pinyin}
                              en={tile.item.english}
                              size="xs"
                              tone="light"
                              align="center"
                            />
                          ) : (
                            <>
                              <span className="text-xs font-semibold leading-tight text-[#29231F]">
                                {tile.item.english}
                              </span>
                              {mode === 'study' && (
                                <span className="text-[10px] text-[#29231F]/60">
                                  {tile.item.partOfSpeech}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Study Mode Live Tile Context OR Mismatch / Post-Match Reinforcement */}
          {mode === 'study' && activeSingleTile && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/35 bg-[#10201E]/85 px-4 py-3 text-xs text-[#F1E5CC]/90">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[#E5C17B] uppercase">
                  Study Context · {activeSingleTile.item.partOfSpeech}
                </p>
                {activeSingleTile.kind === 'zh' ? (
                  <ChineseText
                    zh={activeSingleTile.item.exampleZh}
                    pinyin={activeSingleTile.item.examplePinyin}
                    en={activeSingleTile.item.exampleEn}
                    size="xs"
                    tone="light"
                    align="left"
                  />
                ) : (
                  <p>{buildNonSpoilingClue(activeSingleTile.item)}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakMandarin(activeSingleTile.item.hanzi.split('/')[0].trim(), muted)
                }
                className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 px-3 py-1.5 text-[11px] text-[#E5C17B] hover:border-[#E5C17B]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
              </button>
            </div>
          )}

          {mismatchFeedback && (
            <div
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 border border-[#E14B4B]/55 bg-[#561419]/75 px-4 py-3 text-xs text-[#FDE8E8]"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 border border-[#FCA5A5]/45 bg-[#8F2028] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#F1E5CC] uppercase">
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Not a Match</span>
                </span>
                {[mismatchFeedback.first, mismatchFeedback.second].map((tile) =>
                  tile.kind === 'zh' ? (
                    <ChineseText
                      key={tile.uid}
                      zh={tile.item.hanzi}
                      pinyin={tile.item.pinyin}
                      en={mode === 'study' ? tile.item.english : undefined}
                      size="xs"
                      tone="light"
                      align="left"
                    />
                  ) : (
                    <span
                      key={tile.uid}
                      className="border border-[#D5A34A]/35 bg-[#10201E]/65 px-2.5 py-1 text-xs font-medium text-[#F1E5CC]"
                    >
                      “{tile.item.english}”
                    </span>
                  )
                )}
              </div>
              {mode === 'challenge' && (
                <span className="text-[11px] text-[#E5C17B]">
                  Saved to Mistake Scroll
                </span>
              )}
            </div>
          )}

          {lastMatchedItem && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5A34A]/25 pt-4 text-xs text-[#F1E5CC]/88">
              <div className="flex flex-wrap items-center gap-3.5">
                <span className="border border-[#D5A34A]/45 bg-[#182D2B] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#E5C17B] uppercase">
                  Pair Matched
                </span>
                <ChineseText
                  zh={lastMatchedItem.hanzi}
                  pinyin={lastMatchedItem.pinyin}
                  en={lastMatchedItem.english}
                  size="sm"
                  tone="light"
                  align="left"
                />
                {lastMatchedItem.exampleZh && (
                  <div className="border-l border-[#D5A34A]/30 pl-3">
                    <ChineseText
                      zh={lastMatchedItem.exampleZh}
                      pinyin={lastMatchedItem.examplePinyin}
                      en={lastMatchedItem.exampleEn}
                      size="xs"
                      tone="light"
                      align="left"
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakMandarin(lastMatchedItem.hanzi.split('/')[0].trim(), muted)
                }
                className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 px-3 py-1.5 text-[11px] text-[#E5C17B] hover:border-[#E5C17B]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear Word</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="silk-surface flex flex-col items-center space-y-5 px-6 py-10 text-center">
          <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
            <ChineseText
              zh="妙"
              pinyin="miào"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-2xl leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B]"
            />
          </div>
          {mode === 'challenge' && <StarRow stars={stars} size="lg" />}
          <ChineseText
            zh="记忆通关！"
            pinyin="Jìyì tōngguān!"
            en={
              mode === 'challenge'
                ? `Matched ${pairs.length} pairs in ${moves} flips (${hintsUsed} hints) · Score ${finalScore}/${MEMORY_MAX_SCORE}`
                : `Completed ${pairs.length}-pair practice round in Study Mode (unscored)`
            }
            size="lg"
            tone="dark"
            align="center"
          />
          <p className="text-xs text-[#29231F]/72">
            Lesson vocabulary explored: {seenWordCount} of {eligibleItems.length} words
            {unseenRemaining > 0
              ? ` · ${unseenRemaining} new word${unseenRemaining === 1 ? '' : 's'} queued next`
              : ' · Full lesson deck covered!'}
          </p>

          {/* Final Round Vocabulary Review */}
          <div className="w-full max-w-3xl space-y-3 border-t border-[#29231F]/12 pt-5 text-left">
            <p className="text-center text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
              Vocabulary Reviewed ({pairs.length} Pairs)
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pairs.map((item) => (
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

          <div className="flex flex-wrap items-center justify-center gap-3">
            {mode === 'study' && (
              <button
                type="button"
                onClick={() => dealRound({ nextMode: 'challenge' })}
                className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Switch to Challenge Mode</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>
                {unseenRemaining > 0 ? 'Play Next Word Batch' : 'Shuffle & Play Again'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

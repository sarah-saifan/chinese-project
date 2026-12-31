import type { VocabItem } from './curriculum';

export type GameKind =
  | 'explore'
  | 'sentence-builder'
  | 'listening'
  | 'memory'
  | 'roleplay'
  | 'timed'
  | 'missions'
  | 'word-match';

export interface LessonGameRegistryEntry {
  id: GameKind;
  scored: boolean;
  practiceOnly: boolean;
  availablePerLesson: boolean;
  availableInSquare: boolean;
  maxStars: number;
}

/**
 * Shared canonical registry for all 8 mini-games across Lesson 5 and Lesson 6.
 * Roleplay is self-practice only (unscored); the other 7 mini-games are scored (max 3 stars each).
 */
export const LESSON_GAME_REGISTRY: readonly LessonGameRegistryEntry[] = [
  {
    id: 'explore',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'sentence-builder',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'listening',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'memory',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
  {
    id: 'roleplay',
    scored: false,
    practiceOnly: true,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 0,
  },
  {
    id: 'timed',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'missions',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
  },
  {
    id: 'word-match',
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: true,
    maxStars: 3,
  },
] as const;

export const SCORED_LESSON_GAME_KINDS: readonly GameKind[] = LESSON_GAME_REGISTRY.filter(
  (g) => g.scored && g.availablePerLesson
).map((g) => g.id);

export const PRACTICE_ONLY_LESSON_GAME_KINDS: readonly GameKind[] =
  LESSON_GAME_REGISTRY.filter((g) => g.practiceOnly && g.availablePerLesson).map(
    (g) => g.id
  );

export const TOTAL_LESSON_GAMES_COUNT = LESSON_GAME_REGISTRY.filter(
  (g) => g.availablePerLesson
).length;

export const SCORED_LESSON_GAMES_COUNT = SCORED_LESSON_GAME_KINDS.length;

export const MAX_LESSON_PRACTICE_STARS = LESSON_GAME_REGISTRY.reduce(
  (sum, g) => sum + (g.scored && g.availablePerLesson ? g.maxStars : 0),
  0
);

export const LANTERN_SQUARE_SCORE_KEYS = {
  lanternListening: 'square:lantern-listening',
  sentenceCourtyard: 'square:sentence-courtyard',
  marketMatch: 'square:market-match:match',
  marketMemory: 'square:market-match:memory',
} as const;

export const LANTERN_SQUARE_PAVILION_COUNT = 3;
export const MAX_LANTERN_SQUARE_STARS = LANTERN_SQUARE_PAVILION_COUNT * 3;
export const MAX_TOTAL_PRACTICE_STARS =
  MAX_LESSON_PRACTICE_STARS * 2 + MAX_LANTERN_SQUARE_STARS;

export function isLessonGameScored(kind: GameKind): boolean {
  return Boolean(LESSON_GAME_REGISTRY.find((g) => g.id === kind)?.scored);
}

export function isValidScoredGameKey(gameKey: string): boolean {
  if (
    gameKey === LANTERN_SQUARE_SCORE_KEYS.lanternListening ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.marketMatch ||
    gameKey === LANTERN_SQUARE_SCORE_KEYS.marketMemory
  ) {
    return true;
  }
  const [lessonPart, kindPart] = gameKey.split(':');
  return (
    (lessonPart === 'lesson-5' || lessonPart === 'lesson-6') &&
    SCORED_LESSON_GAME_KINDS.includes(kindPart as GameKind)
  );
}

export interface GameScoreEntry {
  bestScore: number;
  maxScore: number;
  stars: number; // 0..3
  completedAt: string;
}

export type GameScoresMap = Record<string, GameScoreEntry>;

export const GAME_SCORES_KEY = 'zhongguo_zhilv_game_scores_v1';

export function computeStars(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  const ratio = score / maxScore;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.65) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildShuffledListeningOptions(
  prompts: readonly ListeningPrompt[]
): ListeningPrompt['options'][] {
  const result = prompts.map((p) => shuffleArray(p.options));
  if (
    prompts.length >= 2 &&
    result.every((opts, idx) => opts[0]?.id === prompts[idx].correctOptionId)
  ) {
    const flipIdx = Math.floor(Math.random() * prompts.length);
    const target = prompts[flipIdx];
    let candidate = shuffleArray(target.options);
    while (candidate.length > 1 && candidate[0]?.id === target.correctOptionId) {
      candidate = shuffleArray(target.options);
    }
    result[flipIdx] = candidate;
  }
  return result;
}

export const MEMORY_MAX_SCORE = 100;
export const MEMORY_BATCH_SIZE = 6;
export const MEMORY_HINT_PENALTY = 6;
export const MEMORY_EXCESS_MISMATCH_PENALTY = 5;

export interface MemoryTile {
  uid: string;
  pairId: string;
  kind: 'zh' | 'meaning';
  item: VocabItem;
}

export function getEligibleMemoryVocab(items: readonly VocabItem[]): VocabItem[] {
  const seenIds = new Set<string>();
  const eligible: VocabItem[] = [];
  for (const item of items) {
    if (
      !item ||
      !item.id ||
      !item.hanzi?.trim() ||
      !item.pinyin?.trim() ||
      !item.english?.trim() ||
      seenIds.has(item.id)
    ) {
      continue;
    }
    seenIds.add(item.id);
    eligible.push(item);
  }
  return eligible;
}

export function selectMemoryBatch(
  items: readonly VocabItem[],
  remainingPool: readonly VocabItem[],
  batchSize = MEMORY_BATCH_SIZE
): {
  batch: VocabItem[];
  nextPool: VocabItem[];
  eligibleCount: number;
} {
  const eligible = getEligibleMemoryVocab(items);
  const eligibleMap = new Map(eligible.map((v) => [v.id, v]));
  const targetCount = Math.min(batchSize, eligible.length);
  if (targetCount === 0) {
    return { batch: [], nextPool: [], eligibleCount: 0 };
  }

  // Keep only valid unique items currently left in remainingPool
  const seenPool = new Set<string>();
  const validPool: VocabItem[] = [];
  for (const candidate of remainingPool) {
    const fresh = eligibleMap.get(candidate.id);
    if (fresh && !seenPool.has(fresh.id)) {
      seenPool.add(fresh.id);
      validPool.push(fresh);
    }
  }

  if (validPool.length >= targetCount) {
    return {
      batch: validPool.slice(0, targetCount),
      nextPool: validPool.slice(targetCount),
      eligibleCount: eligible.length,
    };
  }

  // Consume all remaining unseen items first, then refill from a fresh shuffled deck excluding carried IDs
  const carryIds = new Set(validPool.map((v) => v.id));
  const needed = targetCount - validPool.length;
  const refillPool = shuffleArray(eligible.filter((v) => !carryIds.has(v.id)));
  const batch = [...validPool, ...refillPool.slice(0, needed)];
  const nextPool = refillPool.slice(needed);

  return {
    batch,
    nextPool,
    eligibleCount: eligible.length,
  };
}

export function buildMemoryTiles(
  batch: readonly VocabItem[],
  roundTag: string
): MemoryTile[] {
  const pairs: MemoryTile[] = batch.flatMap((item) => [
    { uid: '', pairId: item.id, kind: 'zh' as const, item },
    { uid: '', pairId: item.id, kind: 'meaning' as const, item },
  ]);
  return shuffleArray(pairs).map((tile, index) => ({
    ...tile,
    // Opaque board-position ID so card IDs never reveal matching pairs
    uid: `${roundTag}-tile-${index}`,
  }));
}

export function computeMemoryScore(
  matchedPairs: number,
  totalPairs: number,
  attempts: number,
  hintsUsed: number
): number {
  if (totalPairs <= 0) return 0;
  const safeMatched = Math.max(0, Math.min(totalPairs, matchedPairs));
  const mismatches = Math.max(0, attempts - safeMatched);
  // Allow modest blind-board discovery mismatches before deducting points
  const freeDiscoveryMismatches = Math.max(1, Math.floor(totalPairs / 3));
  const excessMismatches = Math.max(0, mismatches - freeDiscoveryMismatches);

  const base = Math.round((safeMatched / totalPairs) * MEMORY_MAX_SCORE);
  const penalty =
    excessMismatches * MEMORY_EXCESS_MISMATCH_PENALTY +
    Math.max(0, hintsUsed) * MEMORY_HINT_PENALTY;
  const raw = base - penalty;

  if (safeMatched >= totalPairs) {
    return Math.max(20, Math.min(MEMORY_MAX_SCORE, raw));
  }
  return Math.max(0, Math.min(MEMORY_MAX_SCORE, raw));
}

export const WORD_MATCH_MAX_SCORE = 100;
export const WORD_MATCH_BATCH_SIZE = 6;
export const WORD_MATCH_MISTAKE_PENALTY = 8;
export const WORD_MATCH_HINT_PENALTY = 6;

export interface WordMatchRoundPlan {
  roundNumber: number;
  label: string;
  batch: VocabItem[];
  leftOrder: VocabItem[];
  rightOrder: VocabItem[];
}

function primaryHanziKey(item: VocabItem): string {
  return item.hanzi.split('/')[0].trim();
}

export function getEligibleWordMatchVocab(items: readonly VocabItem[]): VocabItem[] {
  const seenIds = new Set<string>();
  const eligible: VocabItem[] = [];
  for (const item of items) {
    if (
      !item ||
      !item.id ||
      !item.hanzi?.trim() ||
      !item.pinyin?.trim() ||
      !item.english?.trim() ||
      seenIds.has(item.id)
    ) {
      continue;
    }
    seenIds.add(item.id);
    eligible.push(item);
  }
  return eligible;
}

export function selectWordMatchBatch(
  items: readonly VocabItem[],
  remainingPool: readonly VocabItem[],
  batchSize = WORD_MATCH_BATCH_SIZE
): {
  batch: VocabItem[];
  nextPool: VocabItem[];
  eligibleCount: number;
} {
  const eligible = getEligibleWordMatchVocab(items);
  const eligibleMap = new Map(eligible.map((v) => [v.id, v]));
  const targetCount = Math.min(batchSize, eligible.length);
  if (targetCount === 0) {
    return { batch: [], nextPool: [], eligibleCount: 0 };
  }

  // Retain valid unseen items left in remainingPool
  const seenPool = new Set<string>();
  const validPool: VocabItem[] = [];
  for (const candidate of remainingPool) {
    const fresh = eligibleMap.get(candidate.id);
    if (fresh && !seenPool.has(fresh.id)) {
      seenPool.add(fresh.id);
      validPool.push(fresh);
    }
  }

  // Refill candidates queue: unseen carry-over items first, then a fresh shuffled full cycle
  const carryIds = new Set(validPool.map((v) => v.id));
  const refillPool = shuffleArray(eligible.filter((v) => !carryIds.has(v.id)));
  const combinedQueue = [...validPool, ...refillPool];

  // Pick up to targetCount unique items, avoiding identical primary Hanzi within the same round
  // and balancing Lesson 5 / Lesson 6 when playing Combined mode.
  const hasL5 = combinedQueue.some((v) => v.lesson === 'Lesson 5');
  const hasL6 = combinedQueue.some((v) => v.lesson === 'Lesson 6');
  const isMixedPool = hasL5 && hasL6;

  const batch: VocabItem[] = [];
  const deferred: VocabItem[] = [];
  const usedHanzi = new Set<string>();
  const usedIds = new Set<string>();

  if (isMixedPool) {
    const l5Quota = Math.ceil(targetCount / 2);
    const l6Quota = targetCount - l5Quota;
    let l5Count = 0;
    let l6Count = 0;

    for (const candidate of combinedQueue) {
      if (batch.length >= targetCount) {
        deferred.push(candidate);
        continue;
      }
      const key = primaryHanziKey(candidate);
      const needsL5 = candidate.lesson === 'Lesson 5' && l5Count < l5Quota;
      const needsL6 = candidate.lesson === 'Lesson 6' && l6Count < l6Quota;

      if ((needsL5 || needsL6) && !usedIds.has(candidate.id) && !usedHanzi.has(key)) {
        batch.push(candidate);
        usedIds.add(candidate.id);
        usedHanzi.add(key);
        if (candidate.lesson === 'Lesson 5') l5Count += 1;
        else l6Count += 1;
      } else {
        deferred.push(candidate);
      }
    }

    // Top up remaining slots if one lesson finished its remaining items first
    if (batch.length < targetCount) {
      const stillDeferred: VocabItem[] = [];
      for (const candidate of deferred) {
        const key = primaryHanziKey(candidate);
        if (
          batch.length < targetCount &&
          !usedIds.has(candidate.id) &&
          !usedHanzi.has(key)
        ) {
          batch.push(candidate);
          usedIds.add(candidate.id);
          usedHanzi.add(key);
        } else {
          stillDeferred.push(candidate);
        }
      }
      return {
        batch,
        nextPool: stillDeferred.filter((v) => !usedIds.has(v.id)),
        eligibleCount: eligible.length,
      };
    }

    return {
      batch,
      nextPool: deferred.filter((v) => !usedIds.has(v.id)),
      eligibleCount: eligible.length,
    };
  }

  for (const candidate of combinedQueue) {
    const key = primaryHanziKey(candidate);
    if (batch.length < targetCount && !usedIds.has(candidate.id) && !usedHanzi.has(key)) {
      batch.push(candidate);
      usedIds.add(candidate.id);
      usedHanzi.add(key);
    } else {
      deferred.push(candidate);
    }
  }

  return {
    batch,
    nextPool: deferred.filter((v) => !usedIds.has(v.id)),
    eligibleCount: eligible.length,
  };
}

export function buildWordMatchColumns(batch: readonly VocabItem[]): {
  leftOrder: VocabItem[];
  rightOrder: VocabItem[];
} {
  const leftOrder = shuffleArray(batch);
  if (batch.length < 2) {
    return { leftOrder, rightOrder: [...leftOrder] };
  }

  let rightOrder = shuffleArray(batch);
  let attempts = 0;

  // Ensure no row shares the exact same item straight across when >= 2 pairs exist
  while (
    attempts < 16 &&
    rightOrder.some((item, idx) => item.id === leftOrder[idx]?.id)
  ) {
    rightOrder = shuffleArray(batch);
    attempts += 1;
  }

  if (rightOrder.some((item, idx) => item.id === leftOrder[idx]?.id)) {
    rightOrder = [...leftOrder.slice(1), leftOrder[0]];
  }

  return { leftOrder, rightOrder };
}

export function planWordMatchRounds(
  items: readonly VocabItem[],
  remainingPool: readonly VocabItem[]
): {
  rounds: WordMatchRoundPlan[];
  nextPool: VocabItem[];
  eligibleCount: number;
} {
  const eligible = getEligibleWordMatchVocab(items);
  const count = eligible.length;
  if (count === 0) {
    return { rounds: [], nextPool: [], eligibleCount: 0 };
  }

  // Escalating round sizes: manageable warm-up (4 pairs) scaling to 5-6 pairs,
  // covering 100% of Lesson 5 (4+5+5 = 14) or Lesson 6 (4+6+6 = 16) in 3 rounds,
  // and 15 balanced pairs per 3-round session in Combined mode (4+5+6 = 15).
  let roundSizes: number[];
  if (count <= 6) {
    roundSizes = [count];
  } else if (count <= 10) {
    const first = Math.floor(count / 2);
    roundSizes = [first, count - first];
  } else if (count <= 16) {
    const first = 4;
    const rem = count - first;
    const second = Math.floor(rem / 2);
    const third = rem - second;
    roundSizes = [first, second, third];
  } else {
    roundSizes = [4, 5, 6];
  }

  const eligibleMap = new Map(eligible.map((v) => [v.id, v]));
  const seenQueue = new Set<string>();
  let unseenQueue: VocabItem[] = [];
  for (const candidate of remainingPool) {
    const fresh = eligibleMap.get(candidate.id);
    if (fresh && !seenQueue.has(fresh.id)) {
      seenQueue.add(fresh.id);
      unseenQueue.push(fresh);
    }
  }
  if (unseenQueue.length === 0) {
    unseenQueue = shuffleArray(eligible);
  }

  const rounds: WordMatchRoundPlan[] = [];
  const usedInSession = new Set<string>();
  const labels = ['Warm-Up', 'Building', 'Mastery'];

  const pickFromPool = (
    pool: VocabItem[],
    targetSize: number,
    usedIds: Set<string>,
    usedHanzi: Set<string>,
    picked: VocabItem[]
  ) => {
    const hasL5 = pool.some((v) => v.lesson === 'Lesson 5');
    const hasL6 = pool.some((v) => v.lesson === 'Lesson 6');
    const isMixed = hasL5 && hasL6;

    // Prioritise any homograph item (same primary Hanzi appearing >=2 times in pool)
    // early in multi-round sessions so two identical-Hanzi cards never get trapped together in the final round.
    const hanziFreq = new Map<string, number>();
    for (const v of pool) {
      const k = primaryHanziKey(v);
      hanziFreq.set(k, (hanziFreq.get(k) ?? 0) + 1);
    }
    const orderedPool =
      pool.length > targetSize
        ? [
            ...pool.filter((v) => (hanziFreq.get(primaryHanziKey(v)) ?? 0) > 1),
            ...pool.filter((v) => (hanziFreq.get(primaryHanziKey(v)) ?? 0) === 1),
          ]
        : pool;

    if (isMixed) {
      const l5Quota = Math.ceil((targetSize - picked.length) / 2);
      const l6Quota = targetSize - picked.length - l5Quota;
      let l5Count = 0;
      let l6Count = 0;
      const deferred: VocabItem[] = [];

      for (const cand of orderedPool) {
        if (picked.length >= targetSize) break;
        const key = primaryHanziKey(cand);
        const need5 = cand.lesson === 'Lesson 5' && l5Count < l5Quota;
        const need6 = cand.lesson === 'Lesson 6' && l6Count < l6Quota;
        if ((need5 || need6) && !usedIds.has(cand.id) && !usedHanzi.has(key)) {
          picked.push(cand);
          usedIds.add(cand.id);
          usedHanzi.add(key);
          if (cand.lesson === 'Lesson 5') l5Count += 1;
          else l6Count += 1;
        } else {
          deferred.push(cand);
        }
      }

      if (picked.length < targetSize) {
        for (const cand of deferred) {
          if (picked.length >= targetSize) break;
          const key = primaryHanziKey(cand);
          if (!usedIds.has(cand.id) && !usedHanzi.has(key)) {
            picked.push(cand);
            usedIds.add(cand.id);
            usedHanzi.add(key);
          }
        }
      }
      return;
    }

    for (const cand of orderedPool) {
      if (picked.length >= targetSize) break;
      const key = primaryHanziKey(cand);
      if (!usedIds.has(cand.id) && !usedHanzi.has(key)) {
        picked.push(cand);
        usedIds.add(cand.id);
        usedHanzi.add(key);
      }
    }
  };

  for (let rIdx = 0; rIdx < roundSizes.length; rIdx++) {
    const targetSize = roundSizes[rIdx];
    const picked: VocabItem[] = [];
    const pickedIds = new Set<string>();
    const usedHanzi = new Set<string>();

    // Drain unseenQueue first so consecutive sessions cover 100% of eligible words
    const primaryPool = unseenQueue.filter((v) => !usedInSession.has(v.id));
    pickFromPool(primaryPool, targetSize, pickedIds, usedHanzi, picked);

    // Top up from remaining unseen eligible pool only if unseenQueue ran short
    if (picked.length < targetSize) {
      const refillCandidates = shuffleArray(
        eligible.filter((v) => !usedInSession.has(v.id) && !pickedIds.has(v.id))
      );
      pickFromPool(refillCandidates, targetSize, pickedIds, usedHanzi, picked);
    }

    // Final fallback only if session length exceeds eligible pool size
    if (picked.length < targetSize) {
      const anyCandidates = shuffleArray(
        eligible.filter((v) => !pickedIds.has(v.id))
      );
      pickFromPool(anyCandidates, targetSize, pickedIds, usedHanzi, picked);
    }

    for (const p of picked) {
      usedInSession.add(p.id);
    }
    unseenQueue = unseenQueue.filter((v) => !pickedIds.has(v.id));

    const cols = buildWordMatchColumns(picked);
    rounds.push({
      roundNumber: rIdx + 1,
      label: roundSizes.length === 1 ? 'Single Round' : labels[rIdx] || `Round ${rIdx + 1}`,
      batch: picked,
      ...cols,
    });
  }

  return {
    rounds,
    nextPool: unseenQueue,
    eligibleCount: count,
  };
}

export function computeWordMatchScore(
  matchedCount: number,
  totalPairs: number,
  mistakes: number,
  hintsUsed: number
): number {
  if (totalPairs <= 0 || matchedCount <= 0) return 0;
  const safeMatched = Math.max(0, Math.min(totalPairs, matchedCount));
  const base = Math.round((safeMatched / totalPairs) * WORD_MATCH_MAX_SCORE);
  const penalty =
    Math.max(0, mistakes) * WORD_MATCH_MISTAKE_PENALTY +
    Math.max(0, hintsUsed) * WORD_MATCH_HINT_PENALTY;
  const raw = base - penalty;

  if (safeMatched >= totalPairs) {
    return Math.max(15, Math.min(WORD_MATCH_MAX_SCORE, raw));
  }
  return Math.max(0, Math.min(WORD_MATCH_MAX_SCORE, raw));
}

export function loadGameScores(): GameScoresMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GAME_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<GameScoreEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: GameScoresMap = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (
        isValidScoredGameKey(key) &&
        entry &&
        typeof entry.bestScore === 'number' &&
        typeof entry.maxScore === 'number' &&
        entry.maxScore > 0
      ) {
        const clamped = Math.max(0, Math.min(entry.maxScore, entry.bestScore));
        clean[key] = {
          bestScore: clamped,
          maxScore: entry.maxScore,
          stars:
            typeof entry.stars === 'number'
              ? Math.max(0, Math.min(3, entry.stars))
              : computeStars(clamped, entry.maxScore),
          completedAt:
            typeof entry.completedAt === 'string'
              ? entry.completedAt
              : new Date().toISOString(),
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveGameScore(
  scores: GameScoresMap,
  gameKey: string,
  score: number,
  maxScore: number
): GameScoresMap {
  if (
    !isValidScoredGameKey(gameKey) ||
    !Number.isFinite(score) ||
    !Number.isFinite(maxScore) ||
    maxScore <= 0
  ) {
    return scores;
  }

  const clampedScore = Math.max(0, Math.min(maxScore, score));
  const stars = computeStars(clampedScore, maxScore);
  const existing = scores[gameKey];
  const existingRatio =
    existing && existing.maxScore > 0 ? existing.bestScore / existing.maxScore : -1;
  const nextRatio = clampedScore / maxScore;

  const keepExisting =
    Boolean(existing) &&
    (existing!.stars > stars ||
      (existing!.stars === stars && existingRatio >= nextRatio));

  const nextEntry: GameScoreEntry = keepExisting
    ? existing!
    : {
        bestScore: clampedScore,
        maxScore,
        stars,
        completedAt: new Date().toISOString(),
      };
  const next = { ...scores, [gameKey]: nextEntry };
  try {
    window.localStorage.setItem(GAME_SCORES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export const REALISTIC_ASSETS = {
  kitchenInterior: '/src/assets/images/realistic_kitchen_interior_1798735478228.jpg',
  supermarketInterior: '/src/assets/images/realistic_supermarket_interior_1798735480091.jpg',
  lanternSquareDusk: '/src/assets/images/realistic_lantern_square_dusk_1798735480467.jpg',
  calendarVeranda: '/src/assets/images/realistic_courtyard_calendar_detail_1798735480820.jpg',
} as const;

export interface SentenceWord {
  id: string;
  zh: string;
  pinyin: string;
  en?: string;
}

export interface SentencePuzzle {
  id: string;
  english: string;
  structureHint: string;
  endingPunctuation?: '。' | '？';
  words: SentenceWord[];
  distractors?: SentenceWord[];
  correctOrder: string[]; // array of word ids
  validSentences?: string[]; // optional alternative valid Hanzi strings (without punctuation)
  explanation: string;
  explanationZh: string;
  explanationPinyin: string;
}

export const SENTENCE_POINTS_PER_PUZZLE = 20;
export const SENTENCE_HINT_PENALTY = 4;

export function normalizeSentenceSurface(text: string): string {
  return text.replace(/[\s。？！，、,.?!'"“”‘’]+/g, '').trim();
}

export function getSentenceWordMap(puzzle: SentencePuzzle): Map<string, SentenceWord> {
  const map = new Map<string, SentenceWord>();
  for (const word of puzzle.words) {
    if (word.id && !map.has(word.id)) {
      map.set(word.id, word);
    }
  }
  for (const distractor of puzzle.distractors ?? []) {
    if (distractor.id && !map.has(distractor.id)) {
      map.set(distractor.id, distractor);
    }
  }
  return map;
}

export function buildSentenceTileDeck(puzzle: SentencePuzzle): SentenceWord[] {
  const seenIds = new Set<string>();
  const seenZh = new Set<string>();
  const deck: SentenceWord[] = [];

  for (const word of [...puzzle.words, ...(puzzle.distractors ?? [])]) {
    const cleanZh = word.zh.trim();
    if (!word.id || !cleanZh || seenIds.has(word.id) || seenZh.has(cleanZh)) {
      continue;
    }
    seenIds.add(word.id);
    seenZh.add(cleanZh);
    deck.push(word);
  }

  if (deck.length < 2) {
    return deck;
  }

  const targetSig = puzzle.correctOrder.join('|');
  let shuffled = shuffleArray(deck);
  let attempts = 0;

  while (
    attempts < 10 &&
    shuffled
      .slice(0, puzzle.correctOrder.length)
      .map((w) => w.id)
      .join('|') === targetSig
  ) {
    shuffled = shuffleArray(deck);
    attempts += 1;
  }

  if (
    shuffled
      .slice(0, puzzle.correctOrder.length)
      .map((w) => w.id)
      .join('|') === targetSig
  ) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }

  return shuffled;
}

export function validateConstructedSentence(
  puzzle: SentencePuzzle,
  slots: readonly (string | null)[]
): {
  complete: boolean;
  correct: boolean;
  builtZh: string;
  builtPinyin: string;
} {
  if (slots.length !== puzzle.correctOrder.length) {
    return { complete: false, correct: false, builtZh: '', builtPinyin: '' };
  }

  const wordMap = getSentenceWordMap(puzzle);
  const usedIds = new Set<string>();
  const picked: SentenceWord[] = [];

  for (const slotId of slots) {
    if (!slotId || usedIds.has(slotId)) {
      return { complete: false, correct: false, builtZh: '', builtPinyin: '' };
    }
    const word = wordMap.get(slotId);
    if (!word) {
      return { complete: false, correct: false, builtZh: '', builtPinyin: '' };
    }
    usedIds.add(slotId);
    picked.push(word);
  }

  const builtZh = picked.map((w) => w.zh).join('');
  const builtPinyin = picked.map((w) => w.pinyin).join(' ');
  const normalizedBuilt = normalizeSentenceSurface(builtZh);

  const canonicalFromOrder = puzzle.correctOrder
    .map((id) => wordMap.get(id)?.zh ?? '')
    .join('');

  const acceptedSurfaces = new Set<string>([
    normalizeSentenceSurface(canonicalFromOrder),
    normalizeSentenceSurface(puzzle.explanationZh),
    ...(puzzle.validSentences ?? []).map((s) => normalizeSentenceSurface(s)),
  ]);

  return {
    complete: true,
    correct: normalizedBuilt.length > 0 && acceptedSurfaces.has(normalizedBuilt),
    builtZh,
    builtPinyin,
  };
}

export function computeSentenceScore(
  solvedCount: number,
  totalPuzzles: number,
  hintsUsed: number
): number {
  const safeTotal = Math.max(0, totalPuzzles);
  if (safeTotal === 0) return 0;
  const safeSolved = Math.max(0, Math.min(safeTotal, solvedCount));
  if (safeSolved === 0) return 0;
  const maxScore = safeTotal * SENTENCE_POINTS_PER_PUZZLE;
  const raw =
    safeSolved * SENTENCE_POINTS_PER_PUZZLE -
    Math.max(0, hintsUsed) * SENTENCE_HINT_PENALTY;
  return Math.max(5, Math.min(maxScore, raw));
}

export interface ListeningPrompt {
  id: string;
  audioZh: string;
  transcriptZh: string;
  transcriptPinyin: string;
  english: string;
  contextHint: string;
  keywordHint: string;
  options: {
    id: string;
    vocabId?: string;
    zh: string;
    pinyin: string;
    en: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export interface MissionStep {
  id: string;
  locationZh: string;
  locationPinyin: string;
  locationEn: string;
  bgImage: string;
  objectiveEn: string;
  hintEn: string;
  promptZh: string;
  promptPinyin: string;
  promptEn: string;
  audioZh: string;
  mode: 'pick-one' | 'pick-items';
  items: {
    id: string;
    vocabId?: string;
    zh: string;
    pinyin: string;
    en: string;
  }[];
  correctIds: string[];
  successFeedbackEn: string;
  wrongFeedbackEn: string;
}

export const SENTENCE_PUZZLES: Record<'lesson-5' | 'lesson-6', SentencePuzzle[]> = {
  'lesson-5': [
    {
      id: 'l5-sb1',
      english: 'Today is Sunday, and I am resting.',
      structureHint: 'Start with Time + Weekday, then Subject + Action.',
      endingPunctuation: '。',
      words: [
        { id: 'w1', zh: '今天', pinyin: 'jīntiān', en: 'today' },
        { id: 'w2', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
        { id: 'w3', zh: '我', pinyin: 'wǒ', en: 'I' },
        { id: 'w4', zh: '休息', pinyin: 'xiūxi', en: 'to rest' },
      ],
      distractors: [
        { id: 'd1', zh: '做饭', pinyin: 'zuò fàn', en: 'to cook' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4'],
      validSentences: ['今天星期日我休息'],
      explanation: 'Time and weekday appear first, followed by subject and resting verb.',
      explanationZh: '今天星期日，我休息。',
      explanationPinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
    },
    {
      id: 'l5-sb2',
      english: 'I know how to make dumplings.',
      structureHint: 'Subject + learned-skill verb (can) + verb + food.',
      endingPunctuation: '。',
      words: [
        { id: 'w1', zh: '我', pinyin: 'wǒ', en: 'I' },
        { id: 'w2', zh: '会', pinyin: 'huì', en: 'know how to' },
        { id: 'w3', zh: '做', pinyin: 'zuò', en: 'to make' },
        { id: 'w4', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      ],
      distractors: [
        { id: 'd1', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4'],
      validSentences: ['我会做饺子'],
      explanation: 'The modal verb for learned skills comes directly before the action verb.',
      explanationZh: '我会做饺子。',
      explanationPinyin: 'Wǒ huì zuò jiǎozi.',
    },
    {
      id: 'l5-sb3',
      english: 'Today is October 12th.',
      structureHint: 'In Chinese dates, go from largest unit to smallest: Day label → Number + Month → Number + Date.',
      endingPunctuation: '。',
      words: [
        { id: 'w1', zh: '今天', pinyin: 'jīntiān', en: 'today' },
        { id: 'w2', zh: '十', pinyin: 'shí', en: 'ten (10)' },
        { id: 'w3', zh: '月', pinyin: 'yuè', en: 'month' },
        { id: 'w4', zh: '十二', pinyin: 'shí’èr', en: 'twelve (12)' },
        { id: 'w5', zh: '号', pinyin: 'hào', en: 'date' },
      ],
      distractors: [
        { id: 'd1', zh: '星期', pinyin: 'xīngqī', en: 'week' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4', 'w5'],
      validSentences: ['今天十月十二号'],
      explanation: 'Chinese dates always go from larger unit (month, 月) to smaller unit (day, 号).',
      explanationZh: '今天十月十二号。',
      explanationPinyin: 'Jīntiān shí yuè shí’èr hào.',
    },
  ],
  'lesson-6': [
    {
      id: 'l6-sb1',
      english: 'What is your mobile phone number?',
      structureHint: 'Possessive + mobile phone + number + linking verb + question word for long numbers.',
      endingPunctuation: '？',
      words: [
        { id: 'w1', zh: '你的', pinyin: 'nǐ de', en: 'your' },
        { id: 'w2', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        { id: 'w3', zh: '号', pinyin: 'hào', en: 'number' },
        { id: 'w4', zh: '是', pinyin: 'shì', en: 'is' },
        { id: 'w5', zh: '多少', pinyin: 'duōshao', en: 'what / how many' },
      ],
      distractors: [
        { id: 'd1', zh: '几', pinyin: 'jǐ', en: 'how many (small numbers)' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4', 'w5'],
      validSentences: ['你的手机号是多少'],
      explanation: 'Long numbers like phone numbers always ask with 多少 (duōshao) at the end, never 几 (jǐ).',
      explanationZh: '你的手机号是多少？',
      explanationPinyin: 'Nǐ de shǒujī hào shì duōshao?',
    },
    {
      id: 'l6-sb2',
      english: 'Tomorrow I want to go to the supermarket to buy things.',
      structureHint: 'Time + Subject + wish + go + Place + buy + things.',
      endingPunctuation: '。',
      words: [
        { id: 'w1', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
        { id: 'w2', zh: '我', pinyin: 'wǒ', en: 'I' },
        { id: 'w3', zh: '想', pinyin: 'xiǎng', en: 'would like to' },
        { id: 'w4', zh: '去', pinyin: 'qù', en: 'to go' },
        { id: 'w5', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { id: 'w6', zh: '买', pinyin: 'mǎi', en: 'to buy' },
        { id: 'w7', zh: '东西', pinyin: 'dōngxi', en: 'things' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
      validSentences: [
        '明天我想去超市买东西',
        '我明天想去超市买东西',
      ],
      explanation: 'Time (明天) precedes or follows the subject, then wish (想), destination (去超市), and purpose (买东西).',
      explanationZh: '明天我想去超市买东西。',
      explanationPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
    },
    {
      id: 'l6-sb3',
      english: 'For dinner I would like to eat steamed buns.',
      structureHint: 'Meal topic comes first, followed by Subject + wish + eat + food.',
      endingPunctuation: '。',
      words: [
        { id: 'w1', zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
        { id: 'w2', zh: '我', pinyin: 'wǒ', en: 'I' },
        { id: 'w3', zh: '想', pinyin: 'xiǎng', en: 'would like to' },
        { id: 'w4', zh: '吃', pinyin: 'chī', en: 'to eat' },
        { id: 'w5', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      ],
      distractors: [
        { id: 'd1', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
      ],
      correctOrder: ['w1', 'w2', 'w3', 'w4', 'w5'],
      validSentences: [
        '晚饭我想吃包子',
        '我晚饭想吃包子',
      ],
      explanation: 'Topic-time (晚饭) leads naturally into subject + wish (想) + action (吃) + food (包子).',
      explanationZh: '晚饭我想吃包子。',
      explanationPinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
    },
  ],
};

export const LISTENING_PROMPTS: Record<'lesson-5' | 'lesson-6', ListeningPrompt[]> = {
  'lesson-5': [
    {
      id: 'l5-ld1',
      audioZh: '今天几月几号？',
      transcriptZh: '今天几月几号？',
      transcriptPinyin: 'Jīntiān jǐ yuè jǐ hào?',
      english: 'What is the date today?',
      contextHint: 'The speaker is looking at a courtyard calendar and asking a question.',
      keywordHint: 'Listen for the rising question tone with the same number word repeated twice.',
      options: [
        { id: 'a', vocabId: 'l5-hao', zh: '今天几月几号？', pinyin: 'Jīntiān jǐ yuè jǐ hào?', en: 'Asking the date' },
        { id: 'b', vocabId: 'l5-jiaozi', zh: '你会做饺子吗？', pinyin: 'Nǐ huì zuò jiǎozi ma?', en: 'Asking about dumplings' },
        { id: 'c', vocabId: 'l5-xiuxi', zh: '今天我休息。', pinyin: 'Jīntiān wǒ xiūxi.', en: 'Saying you are off' },
      ],
      correctOptionId: 'a',
      explanation: 'You heard month (yuè) and date (hào) asking for today’s date.',
    },
    {
      id: 'l5-ld2',
      audioZh: '我会做面条儿和一些菜。',
      transcriptZh: '我会做面条儿和一些菜。',
      transcriptPinyin: 'Wǒ huì zuò miàntiáor hé yìxiē cài.',
      english: 'I know how to make noodles and some dishes.',
      contextHint: 'Someone is describing two things they know how to cook in the kitchen.',
      keywordHint: 'Notice the smooth retroflex “r” sound in the middle of the sentence.',
      options: [
        { id: 'a', vocabId: 'l5-miantiaor', zh: '面条儿 · 一些菜', pinyin: 'miàntiáor · yìxiē cài', en: 'Noodles & some dishes' },
        { id: 'b', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'Dumplings' },
        { id: 'c', vocabId: 'l5-xingqiri', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
      ],
      correctOptionId: 'a',
      explanation: 'Listen for the smooth “tiáor” ending for noodles and “cài” for dishes.',
    },
    {
      id: 'l5-ld3',
      audioZh: '星期天我不工作，我休息。',
      transcriptZh: '星期天我不工作，我休息。',
      transcriptPinyin: 'Xīngqītiān wǒ bù gōngzuò, wǒ xiūxi.',
      english: 'On Sunday I do not work; I rest.',
      contextHint: 'This sentence describes someone’s relaxed weekend schedule.',
      keywordHint: 'The very last two syllables mean “to rest” (two soft flat/neutral tones).',
      options: [
        { id: 'a', vocabId: 'l5-xiuxi', zh: '星期天休息', pinyin: 'xīngqītiān xiūxi', en: 'Resting on Sunday' },
        { id: 'b', vocabId: 'l5-zuofan', zh: '做饭', pinyin: 'zuò fàn', en: 'Cooking a meal' },
        { id: 'c', vocabId: 'l5-yue', zh: '十月', pinyin: 'shí yuè', en: 'October' },
      ],
      correctOptionId: 'a',
      explanation: 'You heard xīngqītiān (Sunday) paired with xiūxi (to rest).',
    },
  ],
  'lesson-6': [
    {
      id: 'l6-ld1',
      audioZh: '你的手机号是多少？',
      transcriptZh: '你的手机号是多少？',
      transcriptPinyin: 'Nǐ de shǒujī hào shì duōshao?',
      english: 'What is your mobile phone number?',
      contextHint: 'Two friends want to stay in touch after visiting the evening market.',
      keywordHint: 'Listen for the question phrase at the end used for long numbers.',
      options: [
        { id: 'a', vocabId: 'l6-shouji', zh: '手机号', pinyin: 'shǒujī hào', en: 'Mobile phone number' },
        { id: 'b', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
        { id: 'c', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'Steamed buns' },
      ],
      correctOptionId: 'a',
      explanation: 'shǒujī hào (mobile number) paired with duōshao asks for a phone number.',
    },
    {
      id: 'l6-ld2',
      audioZh: '明天我想去超市买一些牛奶和包子。',
      transcriptZh: '明天我想去超市买一些牛奶和包子。',
      transcriptPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi yìxiē niúnǎi hé bāozi.',
      english: 'Tomorrow I want to go to the supermarket to buy some milk and steamed buns.',
      contextHint: 'The speaker is planning an errand to a shop to pick up breakfast items.',
      keywordHint: 'The sentence mentions a shop followed by two things joined by “hé” (and).',
      options: [
        { id: 'a', vocabId: 'l6-chaoshi', zh: '超市 · 牛奶 · 包子', pinyin: 'chāoshì · niúnǎi · bāozi', en: 'Supermarket: milk & buns' },
        { id: 'b', vocabId: 'l6-dianhua', zh: '电话', pinyin: 'diànhuà', en: 'Telephone call' },
        { id: 'c', vocabId: 'l6-nabian', zh: '那边', pinyin: 'nàbiān', en: 'Over there' },
      ],
      correctOptionId: 'a',
      explanation: 'Listen for chāoshì (supermarket), niúnǎi (milk), and bāozi (steamed buns).',
    },
    {
      id: 'l6-ld3',
      audioZh: '晚饭我去那边买东西。',
      transcriptZh: '晚饭我去那边买东西。',
      transcriptPinyin: 'Wǎnfàn wǒ qù nàbiān mǎi dōngxi.',
      english: 'For dinner I am going over there to buy things.',
      contextHint: 'The speaker mentions an evening meal and points toward a place nearby.',
      keywordHint: 'Listen for the first word (a mealtime) and the direction word near the middle.',
      options: [
        { id: 'a', vocabId: 'l6-wanfan', zh: '晚饭 · 那边', pinyin: 'wǎnfàn · nàbiān', en: 'Dinner over there' },
        { id: 'b', vocabId: 'l6-shouji', zh: '手机', pinyin: 'shǒujī', en: 'Mobile phone' },
        { id: 'c', vocabId: 'l6-mingtian', zh: '明天', pinyin: 'míngtiān', en: 'Tomorrow' },
      ],
      correctOptionId: 'a',
      explanation: 'wǎnfàn (dinner) + qù nàbiān (go over there) + mǎi dōngxi (buy things).',
    },
  ],
};

export const LESSON_MISSIONS: Record<'lesson-5' | 'lesson-6', MissionStep[]> = {
  'lesson-5': [
    {
      id: 'm5-calendar',
      locationZh: '廊下日历',
      locationPinyin: 'Lángxià rìlì',
      locationEn: 'Veranda Calendar',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      objectiveEn: 'Mission 1 · Identify today’s date on the courtyard scroll.',
      hintEn: 'Chinese puts the month number first (10 = ten), followed by the day number (12 = twelve).',
      promptZh: '今天十月十二号。哪一个是正确的？',
      promptPinyin: 'Jīntiān shí yuè shí’èr hào. Nǎ yí gè shì zhèngquè de?',
      promptEn: 'Today is October 12th. Choose the matching Chinese calendar expression.',
      audioZh: '今天十月十二号。',
      mode: 'pick-one',
      items: [
        { id: 'o1', vocabId: 'l5-hao', zh: '十月十二号', pinyin: 'shí yuè shí’èr hào', en: 'October 12th' },
        { id: 'o2', vocabId: 'l5-yue', zh: '十二月十号', pinyin: 'shí’èr yuè shí hào', en: 'December 10th' },
        { id: 'o3', vocabId: 'l5-ri', zh: '五月十二号', pinyin: 'wǔ yuè shí’èr hào', en: 'May 12th' },
      ],
      correctIds: ['o1'],
      successFeedbackEn: 'Exact match! Month comes first, then date.',
      wrongFeedbackEn: 'Check the order: month (十月 October) comes before date (十二号 12th).',
    },
    {
      id: 'm5-weekday',
      locationZh: '静园茶桌',
      locationPinyin: 'Jìng Yuán cházhuō',
      locationEn: 'Garden Tea Table',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      objectiveEn: 'Mission 2 · Choose the right weekday expression for a day off.',
      hintEn: 'Look for the weekday that uses sun/sky characters instead of a digit 1–6.',
      promptZh: '今天我休息，是哪一天？',
      promptPinyin: 'Jīntiān wǒ xiūxi, shì nǎ yì tiān?',
      promptEn: 'Today is Sunday and you are resting. Pick the natural Chinese word for Sunday.',
      audioZh: '今天星期日，我休息。',
      mode: 'pick-one',
      items: [
        { id: 'o1', vocabId: 'l5-xingqiri', zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday' },
        { id: 'o2', vocabId: 'l5-xingqi', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
        { id: 'o3', vocabId: 'l5-jintian', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
      ],
      correctIds: ['o1'],
      successFeedbackEn: 'Correct! Both xīngqīrì and xīngqītiān mean Sunday.',
      wrongFeedbackEn: 'Sunday uses 日 (rì) or 天 (tiān), never a number.',
    },
    {
      id: 'm5-kitchen',
      locationZh: '家中厨房',
      locationPinyin: 'Jiāzhōng chúfáng',
      locationEn: 'Home Kitchen',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      objectiveEn: 'Mission 3 · Help Master Wang gather BOTH requested dishes.',
      hintEn: 'Skip the drink and general vegetables; pick the two grain-based staples from Lesson 5.',
      promptZh: '我想做面条儿和饺子。',
      promptPinyin: 'Wǒ xiǎng zuò miàntiáor hé jiǎozi.',
      promptEn: 'Select the TWO dishes Master Wang wants to make (tap both, then confirm).',
      audioZh: '我想做面条儿和饺子。',
      mode: 'pick-items',
      items: [
        { id: 'k1', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'Noodles' },
        { id: 'k2', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'Dumplings' },
        { id: 'k3', vocabId: 'l5-cai', zh: '一些菜', pinyin: 'yìxiē cài', en: 'Some vegetables/dishes' },
        { id: 'k4', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
      ],
      correctIds: ['k1', 'k2'],
      successFeedbackEn: 'Steaming perfection! You selected both noodles and dumplings.',
      wrongFeedbackEn: 'Listen closely: Master Wang asked for 面条儿 (noodles) and 饺子 (dumplings).',
    },
    {
      id: 'm5-rest',
      locationZh: '竹窗小院',
      locationPinyin: 'Zhúchuāng xiǎoyuàn',
      locationEn: 'Bamboo Courtyard',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      objectiveEn: 'Mission 4 · Finish a short day-off conversation.',
      hintEn: 'When a question asks with a skill verb, mirror that same skill verb in your answer.',
      promptZh: '你会做饭吗？',
      promptPinyin: 'Nǐ huì zuò fàn ma?',
      promptEn: 'A neighbor asks if you know how to cook. Choose the natural reply.',
      audioZh: '你会做饭吗？',
      mode: 'pick-one',
      items: [
        { id: 'r1', vocabId: 'l5-hui', zh: '我会做一些菜。', pinyin: 'Wǒ huì zuò yìxiē cài.', en: 'I can cook a few dishes.' },
        { id: 'r2', vocabId: 'l5-xingqi', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Today is Sunday.' },
        { id: 'r3', vocabId: 'l6-shouji', zh: '我的手机号是多少？', pinyin: 'Wǒ de shǒujī hào shì duōshao?', en: 'What is my phone number?' },
      ],
      correctIds: ['r1'],
      successFeedbackEn: 'Warm and natural! You used 会 (huì) smoothly.',
      wrongFeedbackEn: 'Answer the skill question using 会 (huì, can/know how to).',
    },
  ],
  'lesson-6': [
    {
      id: 'm6-market',
      locationZh: '街角超市',
      locationPinyin: 'Jiējiǎo chāoshì',
      locationEn: 'Corner Supermarket',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      objectiveEn: 'Mission 1 · Pick the TWO items requested inside the supermarket.',
      hintEn: 'Look for the cold beverage and the fluffy steamed item — not noodles or dumplings.',
      promptZh: '我想买一些牛奶和包子。',
      promptPinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi hé bāozi.',
      promptEn: 'Select BOTH requested products from the wooden shelves.',
      audioZh: '我想买一些牛奶和包子。',
      mode: 'pick-items',
      items: [
        { id: 's1', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
        { id: 's2', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'Steamed buns' },
        { id: 's3', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'Dumplings' },
        { id: 's4', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'Noodles' },
      ],
      correctIds: ['s1', 's2'],
      successFeedbackEn: 'Shopping basket ready! Milk and warm steamed buns selected.',
      wrongFeedbackEn: 'Look for 牛奶 (niúnǎi, milk) and 包子 (bāozi, steamed buns).',
    },
    {
      id: 'm6-phone',
      locationZh: '茶楼窗口',
      locationPinyin: 'Chálóu chuāngkǒu',
      locationEn: 'Teahouse Window',
      bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      objectiveEn: 'Mission 2 · Identify the mobile phone number spoken aloud.',
      hintEn: 'Remember the special rule: phone numbers read digit “1” aloud as yāo, never qī (7).',
      promptZh: '我的手机号是：幺三八，零幺零二。',
      promptPinyin: 'Wǒ de shǒujī hào shì: yāo sān bā, líng yāo líng èr.',
      promptEn: 'Which digit sequence matches the spoken reading with yāo (幺)?',
      audioZh: '幺三八，零幺零二',
      mode: 'pick-one',
      items: [
        { id: 'p1', vocabId: 'l6-shouji', zh: '138-0102', pinyin: 'yāo sān bā, líng yāo líng èr', en: 'Exact match' },
        { id: 'p2', vocabId: 'l6-dianhua', zh: '738-0702', pinyin: 'qī sān bā, líng qī líng èr', en: 'Confuses 1 and 7' },
        { id: 'p3', vocabId: 'l6-haonum', zh: '136-0201', pinyin: 'yāo sān liù, líng èr líng yāo', en: 'Different digits' },
      ],
      correctIds: ['p1'],
      successFeedbackEn: 'Sharp ear! Remember: yāo (幺) means 1 in phone numbers.',
      wrongFeedbackEn: 'yāo (幺) is always 1, whereas qī (七) is 7.',
    },
    {
      id: 'm6-dinner',
      locationZh: '夜市食摊',
      locationPinyin: 'Yèshì shítān',
      locationEn: 'Evening Food Stall',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      objectiveEn: 'Mission 3 · Complete the dinner ordering conversation.',
      hintEn: 'Look for the polite wish pattern (“I would like to eat...”) to answer what you want.',
      promptZh: '晚饭你想吃什么？',
      promptPinyin: 'Wǎnfàn nǐ xiǎng chī shénme?',
      promptEn: 'Auntie Chen asks what you want for dinner. Pick the polite answer.',
      audioZh: '晚饭你想吃什么？',
      mode: 'pick-one',
      items: [
        { id: 'd1', vocabId: 'l6-baozi', zh: '我想吃包子。', pinyin: 'Wǒ xiǎng chī bāozi.', en: 'I would like steamed buns.' },
        { id: 'd2', vocabId: 'l6-nabian', zh: '包子在那边。', pinyin: 'Bāozi zài nàbiān.', en: 'Buns are over there.' },
        { id: 'd3', vocabId: 'l6-mingtian', zh: '明天星期一。', pinyin: 'Míngtiān xīngqīyī.', en: 'Tomorrow is Monday.' },
      ],
      correctIds: ['d1'],
      successFeedbackEn: 'Delicious reply! Polite 想吃 (xiǎng chī) works great when ordering.',
      wrongFeedbackEn: 'Use 我想吃 (wǒ xiǎng chī) to tell someone what you would like to eat.',
    },
    {
      id: 'm6-way',
      locationZh: '街边路口',
      locationPinyin: 'Jiēbiān lùkǒu',
      locationEn: 'Street Corner & Taxi Stop',
      bgImage: '/src/assets/images/lesson6_shopping_street_1798734760832.jpg',
      objectiveEn: 'Mission 4 · Tell where you are heading tomorrow.',
      hintEn: 'A “where” question asks for a sentence that includes the verb “go” + a place.',
      promptZh: '明天你想去哪儿？',
      promptPinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
      promptEn: 'Choose the sentence that clearly tells a destination and plan.',
      audioZh: '明天你想去哪儿？',
      mode: 'pick-one',
      items: [
        { id: 't1', vocabId: 'l6-qu', zh: '明天我想去超市。', pinyin: 'Míngtiān wǒ xiǎng qù chāoshì.', en: 'Tomorrow I want to go to the supermarket.' },
        { id: 't2', vocabId: 'l6-chi', zh: '我吃晚饭。', pinyin: 'Wǒ chī wǎnfàn.', en: 'I eat dinner.' },
        { id: 't3', vocabId: 'l6-dongxi', zh: '一些东西。', pinyin: 'Yìxiē dōngxi.', en: 'Some things.' },
      ],
      correctIds: ['t1'],
      successFeedbackEn: 'Clear directions! Go + place answers 去哪儿 (qù nǎr).',
      wrongFeedbackEn: 'Answer 去哪儿 (where are you going) using 去 (go) + a destination.',
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Story Narratives, Explore & Collect Scenes, and Timed Missions             */
/* -------------------------------------------------------------------------- */

export interface LessonNarrative {
  chapterZh: string;
  chapterPinyin: string;
  chapterEn: string;
  hookEn: string;
  goalEn: string;
  guideLineZh: string;
  guideLinePinyin: string;
  guideLineEn: string;
}

export const LESSON_NARRATIVES: Record<'lesson-5' | 'lesson-6', LessonNarrative> = {
  'lesson-5': {
    chapterZh: '静院探秘',
    chapterPinyin: 'Jìngyuàn tànmì',
    chapterEn: 'The Hidden Courtyard',
    hookEn:
      'You have arrived in a quiet Chinese neighborhood. The residents need your help preparing for the day off.',
    goalEn: 'Check the courtyard calendar, gather ingredients in the kitchen, and join your hosts for tea.',
    guideLineZh: '今天我休息，我们一起准备吧！',
    guideLinePinyin: 'Jīntiān wǒ xiūxi, wǒmen yìqǐ zhǔnbèi ba!',
    guideLineEn: "I'm off today — let's get ready together!",
  },
  'lesson-6': {
    chapterZh: '夜市寻单',
    chapterPinyin: 'Yèshì xúndān',
    chapterEn: 'The Lost Shopping List',
    hookEn:
      'You are exploring a busy Chinese shopping street. Complete your errands before meeting friends for dinner.',
    goalEn: 'Find items inside the supermarket, confirm a phone number with 幺 (yāo), and order dinner.',
    guideLineZh: '晚饭前我们要去超市买东西。',
    guideLinePinyin: 'Wǎnfàn qián wǒmen yào qù chāoshì mǎi dōngxi.',
    guideLineEn: 'Before dinner, we need to go to the supermarket to shop.',
  },
};

export interface ExploreHotspot {
  id: string;
  vocabId: string;
  zh: string;
  pinyin: string;
  en: string;
  x: number; // % across scene
  y: number; // % down scene
  isTarget: boolean;
  landmarkEn: string;
  clueEn: string;
  storyNoteEn: string;
  exampleZh: string;
  examplePinyin: string;
  exampleEn: string;
}

export interface ExploreScene {
  id: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  bgImage: string;
  missionZh: string;
  missionPinyin: string;
  missionEn: string;
  hotspots: ExploreHotspot[];
}

export const EXPLORE_SCENES: Record<'lesson-5' | 'lesson-6', ExploreScene[]> = {
  'lesson-5': [
    {
      id: 'l5-courtyard-explore',
      titleZh: '午后静院',
      titlePinyin: 'Wǔhòu jìngyuàn',
      titleEn: 'Afternoon Courtyard',
      bgImage: '/src/assets/images/lesson5_courtyard_day_1798734761288.jpg',
      missionZh: '找找日历和休息的线索',
      missionPinyin: 'Zhǎozhao rìlì hé xiūxi de xiànsuǒ',
      missionEn: 'Inspect the sunlit courtyard to discover date, weekday, and rest-day clues.',
      hotspots: [
        {
          id: 'ex-l5-jintian',
          vocabId: 'l5-jintian',
          zh: '今天',
          pinyin: 'jīntiān',
          en: 'today',
          x: 21,
          y: 34,
          isTarget: true,
          landmarkEn: 'Sunlit Veranda',
          clueEn: 'Tap where fresh morning light begins this very day.',
          storyNoteEn: 'Sunlight falls across the veranda — a fresh day off begins here.',
          exampleZh: '今天我休息。',
          examplePinyin: 'Jīntiān wǒ xiūxi.',
          exampleEn: 'Today I am resting.',
        },
        {
          id: 'ex-l5-yue',
          vocabId: 'l5-yue',
          zh: '月 / 号',
          pinyin: 'yuè / hào',
          en: 'month / date',
          x: 80,
          y: 30,
          isTarget: true,
          landmarkEn: 'Red Wall Scroll',
          clueEn: 'Inspect the red hanging pages marked with numbers and seasons.',
          storyNoteEn: 'The red wall calendar orders dates from large unit to small: month, then day.',
          exampleZh: '今天十月十二号。',
          examplePinyin: 'Jīntiān shí yuè shí’èr hào.',
          exampleEn: 'Today is October 12th.',
        },
        {
          id: 'ex-l5-xingqiri',
          vocabId: 'l5-xingqiri',
          zh: '星期日 / 星期天',
          pinyin: 'xīngqīrì / xīngqītiān',
          en: 'Sunday',
          x: 68,
          y: 52,
          isTarget: true,
          landmarkEn: 'Weekend Lantern',
          clueEn: 'Find the seventh day of the week at the courtyard alcove.',
          storyNoteEn: 'Notice Sunday uses 日 (rì) or 天 (tiān), never a number.',
          exampleZh: '今天星期日。',
          examplePinyin: 'Jīntiān xīngqīrì.',
          exampleEn: 'Today is Sunday.',
        },
        {
          id: 'ex-l5-xiuxi',
          vocabId: 'l5-xiuxi',
          zh: '休息',
          pinyin: 'xiūxi',
          en: 'to rest / day off',
          x: 50,
          y: 72,
          isTarget: true,
          landmarkEn: 'Stone Tea Table',
          clueEn: 'Look where neighbors pause with warm tea when not working.',
          storyNoteEn: 'The stone tea table waits quietly for neighbors to sit and rest.',
          exampleZh: '星期天我休息。',
          examplePinyin: 'Xīngqītiān wǒ xiūxi.',
          exampleEn: 'On Sunday I rest.',
        },
      ],
    },
    {
      id: 'l5-kitchen-explore',
      titleZh: '家中厨房',
      titlePinyin: 'Jiāzhōng chúfáng',
      titleEn: 'Neighborhood Kitchen',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      missionZh: '帮王师傅找齐做饭的东西',
      missionPinyin: 'Bāng Wáng shīfu zhǎoqí zuò fàn de dōngxi',
      missionEn: 'Search the warm kitchen to collect the dishes Master Wang wants to prepare.',
      hotspots: [
        {
          id: 'ex-l5-miantiaor',
          vocabId: 'l5-miantiaor',
          zh: '面条儿',
          pinyin: 'miàntiáor',
          en: 'noodles',
          x: 28,
          y: 62,
          isTarget: true,
          landmarkEn: 'Simmering Broth Station',
          clueEn: 'Spot the long hand-pulled strands beside the warm bowl.',
          storyNoteEn: 'Hand-pulled noodles ready for the simmering broth — listen for the soft “r” ending.',
          exampleZh: '我会做面条儿。',
          examplePinyin: 'Wǒ huì zuò miàntiáor.',
          exampleEn: 'I know how to make noodles.',
        },
        {
          id: 'ex-l5-jiaozi',
          vocabId: 'l5-jiaozi',
          zh: '饺子',
          pinyin: 'jiǎozi',
          en: 'dumplings',
          x: 56,
          y: 68,
          isTarget: true,
          landmarkEn: 'Wooden Prep Board',
          clueEn: 'Find the crescent-shaped folded parcels ready for the pan.',
          storyNoteEn: 'Freshly folded dumplings arranged neatly on the wooden board.',
          exampleZh: '今天想做饺子。',
          examplePinyin: 'Jīntiān xiǎng zuò jiǎozi.',
          exampleEn: 'Today I want to make dumplings.',
        },
        {
          id: 'ex-l5-cai',
          vocabId: 'l5-cai',
          zh: '一些菜',
          pinyin: 'yìxiē cài',
          en: 'some dishes / vegetables',
          x: 78,
          y: 54,
          isTarget: true,
          landmarkEn: 'Market Chopping Counter',
          clueEn: 'Check the fresh green ingredients arranged by the wok.',
          storyNoteEn: 'Remember tone sandhi: 一 shifts to fourth tone (yìxiē) before first-tone 些.',
          exampleZh: '我会做一些菜。',
          examplePinyin: 'Wǒ huì zuò yìxiē cài.',
          exampleEn: 'I can cook a few dishes.',
        },
        {
          id: 'ex-l5-zuofan',
          vocabId: 'l5-zuofan',
          zh: '做饭',
          pinyin: 'zuò fàn',
          en: 'to cook a meal',
          x: 48,
          y: 34,
          isTarget: true,
          landmarkEn: 'Steaming Wok Stove',
          clueEn: 'Inspect the glowing stove where Master Wang prepares supper.',
          storyNoteEn: 'Steam drifts upward from the stove — “huì” marks a learned cooking skill.',
          exampleZh: '你会做饭吗？',
          examplePinyin: 'Nǐ huì zuò fàn ma?',
          exampleEn: 'Do you know how to cook?',
        },
      ],
    },
  ],
  'lesson-6': [
    {
      id: 'l6-market-explore',
      titleZh: '街角超市',
      titlePinyin: 'Jiējiǎo chāoshì',
      titleEn: 'Corner Supermarket',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      missionZh: '找齐清单上的牛奶和包子',
      missionPinyin: 'Zhǎoqí qīngdān shàng de niúnǎi hé bāozi',
      missionEn: 'Scan the wooden shelves inside the supermarket for items on your list.',
      hotspots: [
        {
          id: 'ex-l6-niunai',
          vocabId: 'l6-niunai',
          zh: '牛奶',
          pinyin: 'niúnǎi',
          en: 'milk',
          x: 24,
          y: 44,
          isTarget: true,
          landmarkEn: 'Chilled Top Shelf',
          clueEn: 'Check the glass bottles on the upper dairy shelf.',
          storyNoteEn: 'Cold glass bottles tucked neatly on the upper shelf.',
          exampleZh: '我想买牛奶。',
          examplePinyin: 'Wǒ xiǎng mǎi niúnǎi.',
          exampleEn: 'I would like to buy milk.',
        },
        {
          id: 'ex-l6-baozi',
          vocabId: 'l6-baozi',
          zh: '包子',
          pinyin: 'bāozi',
          en: 'steamed buns',
          x: 68,
          y: 58,
          isTarget: true,
          landmarkEn: 'Bamboo Counter Basket',
          clueEn: 'Look inside the warm woven basket of fluffy filled dough.',
          storyNoteEn: 'Warm bamboo steamers holding fluffy buns for dinner.',
          exampleZh: '包子在那边。',
          examplePinyin: 'Bāozi zài nàbiān.',
          exampleEn: 'The steamed buns are over there.',
        },
        {
          id: 'ex-l6-dongxi',
          vocabId: 'l6-dongxi',
          zh: '东西',
          pinyin: 'dōngxi',
          en: 'things / goods',
          x: 46,
          y: 68,
          isTarget: true,
          landmarkEn: 'Wicker Carry Basket',
          clueEn: 'Inspect the front basket packed with everyday errands.',
          storyNoteEn: 'From the ancient East and West Markets — notice the neutral tone on xi.',
          exampleZh: '我想去超市买东西。',
          examplePinyin: 'Wǒ xiǎng qù chāoshì mǎi dōngxi.',
          exampleEn: 'I want to go to the supermarket to buy things.',
        },
        {
          id: 'ex-l6-mai',
          vocabId: 'l6-mai',
          zh: '买',
          pinyin: 'mǎi',
          en: 'to buy',
          x: 80,
          y: 34,
          isTarget: true,
          landmarkEn: 'Price Tag & Coin Plaque',
          clueEn: 'Find the checkout counter tag where shoppers pay for items.',
          storyNoteEn: 'Pair a destination with 去 + place + 买 to state your shopping errand.',
          exampleZh: '明天去超市买东西。',
          examplePinyin: 'Míngtiān qù chāoshì mǎi dōngxi.',
          exampleEn: 'Tomorrow go to the supermarket to buy things.',
        },
      ],
    },
    {
      id: 'l6-street-explore',
      titleZh: '华灯夜市',
      titlePinyin: 'Huádēng yèshì',
      titleEn: 'Lantern Shopping Street',
      bgImage: '/src/assets/images/lesson6_shopping_street_1798734760832.jpg',
      missionZh: '发现街上的手机、晚饭和方向词',
      missionPinyin: 'Fāxiàn jiēshàng de shǒujī, wǎnfàn hé fāngxiàng cí',
      missionEn: 'Explore the glowing evening street to spot key communication and dining clues.',
      hotspots: [
        {
          id: 'ex-l6-chaoshi',
          vocabId: 'l6-chaoshi',
          zh: '超市',
          pinyin: 'chāoshì',
          en: 'supermarket',
          x: 24,
          y: 42,
          isTarget: true,
          landmarkEn: 'Lit Storefront Awning',
          clueEn: 'Spot the bright corner shop doorway where groceries are sold.',
          storyNoteEn: 'Warm light spills out of the corner shop doorway.',
          exampleZh: '明天我想去超市。',
          examplePinyin: 'Míngtiān wǒ xiǎng qù chāoshì.',
          exampleEn: 'Tomorrow I want to go to the supermarket.',
        },
        {
          id: 'ex-l6-shouji',
          vocabId: 'l6-shouji',
          zh: '手机 / 号',
          pinyin: 'shǒujī / hào',
          en: 'mobile phone / number',
          x: 49,
          y: 34,
          isTarget: true,
          landmarkEn: 'Call Booth Kiosk',
          clueEn: 'Look near the lantern stall where travelers send calls and digits.',
          storyNoteEn: 'Read digit “1” aloud as 幺 (yāo) when exchanging phone numbers.',
          exampleZh: '你的手机号是多少？',
          examplePinyin: 'Nǐ de shǒujī hào shì duōshao?',
          exampleEn: 'What is your mobile phone number?',
        },
        {
          id: 'ex-l6-wanfan',
          vocabId: 'l6-wanfan',
          zh: '晚饭',
          pinyin: 'wǎnfàn',
          en: 'dinner',
          x: 68,
          y: 72,
          isTarget: true,
          landmarkEn: 'Evening Dining Table',
          clueEn: 'Inspect the warm evening table set under the street lanterns.',
          storyNoteEn: 'Evening stalls glow softly as dinner begins.',
          exampleZh: '晚饭你想吃什么？',
          examplePinyin: 'Wǎnfàn nǐ xiǎng chī shénme?',
          exampleEn: 'What would you like to eat for dinner?',
        },
        {
          id: 'ex-l6-nabian',
          vocabId: 'l6-nabian',
          zh: '那边',
          pinyin: 'nàbiān',
          en: 'over there',
          x: 84,
          y: 48,
          isTarget: true,
          landmarkEn: 'Lantern Lane Signpost',
          clueEn: 'Check the far lane marker pointing down the illuminated alley.',
          storyNoteEn: 'Point clearly down the lantern lane when telling friends where to head next.',
          exampleZh: '晚饭我去那边吃。',
          examplePinyin: 'Wǎnfàn wǒ qù nàbiān chī.',
          exampleEn: 'I am going over there to eat dinner.',
        },
      ],
    },
  ],
};

export const EXPLORE_MAX_SCORE = 100;
export const EXPLORE_MISTAKE_PENALTY = 10;
export const EXPLORE_HINT_PENALTY = 6;
export const EXPLORE_MAX_HINTS = 4;

export function getEligibleExploreHotspots(
  scenes: readonly ExploreScene[]
): ExploreHotspot[] {
  const seenIds = new Set<string>();
  const seenVocab = new Set<string>();
  const eligible: ExploreHotspot[] = [];

  for (const scene of scenes) {
    for (const spot of scene.hotspots) {
      if (
        !spot.id ||
        !spot.vocabId ||
        !spot.zh.trim() ||
        !spot.pinyin.trim() ||
        !spot.en.trim() ||
        spot.x <= 0 ||
        spot.x >= 100 ||
        spot.y <= 0 ||
        spot.y >= 100 ||
        seenIds.has(spot.id) ||
        seenVocab.has(spot.vocabId)
      ) {
        continue;
      }
      seenIds.add(spot.id);
      seenVocab.add(spot.vocabId);
      eligible.push(spot);
    }
  }
  return eligible;
}

export function buildExploreTargetQueue(scene: ExploreScene): ExploreHotspot[] {
  return shuffleArray(scene.hotspots);
}

export function computeExploreScore(
  collectedCount: number,
  totalTargets: number,
  mistakes: number,
  hintsUsed: number
): number {
  if (totalTargets <= 0 || collectedCount <= 0) return 0;
  const completionRatio = Math.min(1, collectedCount / totalTargets);
  const base = Math.round(completionRatio * EXPLORE_MAX_SCORE);
  const raw =
    base -
    Math.max(0, mistakes) * EXPLORE_MISTAKE_PENALTY -
    Math.max(0, hintsUsed) * EXPLORE_HINT_PENALTY;
  return Math.max(15, Math.min(EXPLORE_MAX_SCORE, raw));
}

export interface TimedRoundBase {
  id: string;
  timeLimitSec: number;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  promptZh: string;
  promptPinyin: string;
  promptEn: string;
  audioZh: string;
  bgImage: string;
  hintEn: string;
}

export const CHINESE_MONTHS: Record<number, { zh: string; py: string; en: string; shortEn: string }> = {
  1: { zh: '一月', py: 'yī yuè', en: 'January', shortEn: 'Jan' },
  2: { zh: '二月', py: 'èr yuè', en: 'February', shortEn: 'Feb' },
  3: { zh: '三月', py: 'sān yuè', en: 'March', shortEn: 'Mar' },
  4: { zh: '四月', py: 'sì yuè', en: 'April', shortEn: 'Apr' },
  5: { zh: '五月', py: 'wǔ yuè', en: 'May', shortEn: 'May' },
  6: { zh: '六月', py: 'liù yuè', en: 'June', shortEn: 'Jun' },
  7: { zh: '七月', py: 'qī yuè', en: 'July', shortEn: 'Jul' },
  8: { zh: '八月', py: 'bā yuè', en: 'August', shortEn: 'Aug' },
  9: { zh: '九月', py: 'jiǔ yuè', en: 'September', shortEn: 'Sep' },
  10: { zh: '十月', py: 'shí yuè', en: 'October', shortEn: 'Oct' },
  11: { zh: '十一月', py: 'shíyī yuè', en: 'November', shortEn: 'Nov' },
  12: { zh: '十二月', py: 'shí’èr yuè', en: 'December', shortEn: 'Dec' },
};

const CHINESE_ONES_ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const CHINESE_ONES_PY = ['', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];

export function formatChineseDay(day: number): { zh: string; py: string } {
  const safeDay = Math.max(1, Math.min(31, Math.floor(day)));
  if (safeDay < 10) {
    return { zh: `${CHINESE_ONES_ZH[safeDay]}号`, py: `${CHINESE_ONES_PY[safeDay]} hào` };
  }
  if (safeDay === 10) {
    return { zh: '十号', py: 'shí hào' };
  }
  if (safeDay < 20) {
    const rem = safeDay - 10;
    const joined = rem === 2 ? `shí’${CHINESE_ONES_PY[rem]}` : `shí${CHINESE_ONES_PY[rem]}`;
    return { zh: `十${CHINESE_ONES_ZH[rem]}号`, py: `${joined} hào` };
  }
  const tens = Math.floor(safeDay / 10);
  const rem = safeDay % 10;
  return {
    zh: `${CHINESE_ONES_ZH[tens]}十${CHINESE_ONES_ZH[rem]}号`,
    py: `${CHINESE_ONES_PY[tens]}shí${CHINESE_ONES_PY[rem]} hào`,
  };
}

export const TIMED_POINTS_PER_ROUND = 25;
export const TIMED_HINT_PENALTY = 4;

export function computeTimedMissionScore(
  wonRounds: number,
  totalRounds: number,
  hintsUsed: number
): number {
  if (totalRounds <= 0 || wonRounds <= 0) return 0;
  const maxScore = totalRounds * TIMED_POINTS_PER_ROUND;
  const raw =
    wonRounds * TIMED_POINTS_PER_ROUND - Math.max(0, hintsUsed) * TIMED_HINT_PENALTY;
  return Math.max(1, Math.min(maxScore, raw));
}

export function formatEnglishOrdinal(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function formatChineseDate(
  month: number,
  day: number
): { zh: string; pinyin: string; en: string } {
  const mInfo = CHINESE_MONTHS[month] ?? {
    zh: `${month}月`,
    py: `${month} yuè`,
    en: `Month ${month}`,
    shortEn: `M${month}`,
  };
  const dInfo = formatChineseDay(day);
  return {
    zh: `${mInfo.zh}${dInfo.zh}`,
    pinyin: `${mInfo.py} ${dInfo.py}`,
    en: `${mInfo.en} ${formatEnglishOrdinal(day)}`,
  };
}

export type TimedChallengeRound =
  | (TimedRoundBase & {
      mechanic: 'calendar-pick';
      targetMonth: number;
      targetDay: number;
      months: number[];
      days: number[];
    })
  | (TimedRoundBase & {
      mechanic: 'basket-grab';
      items: {
        id: string;
        vocabId: string;
        zh: string;
        pinyin: string;
        en: string;
      }[];
      requiredIds: string[];
    })
  | (TimedRoundBase & {
      mechanic: 'phone-dial';
      targetDigits: string; // e.g. '1380102'
      spokenDisplayZh: string;
      spokenDisplayPinyin: string;
    });

const ALL_MONTH_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const TIMED_CHALLENGES: Record<'lesson-5' | 'lesson-6', TimedChallengeRound[]> = {
  'lesson-5': [
    {
      id: 'tm-l5-cal1',
      mechanic: 'calendar-pick',
      timeLimitSec: 26,
      titleZh: '日历急寻',
      titlePinyin: 'Rìlì jíxún',
      titleEn: 'Courtyard Calendar Rush',
      promptZh: '今天十月十二号。',
      promptPinyin: 'Jīntiān shí yuè shí’èr hào.',
      promptEn: 'Listen and read the Chinese date, then stamp the matching month and day on the calendar!',
      audioZh: '今天十月十二号。',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      hintEn: 'Chinese dates always place the month (yuè) before the day (hào). Ten is 十 (shí).',
      targetMonth: 10,
      targetDay: 12,
      months: ALL_MONTH_NUMBERS,
      days: [6, 8, 10, 12, 15, 18, 20, 25],
    },
    {
      id: 'tm-l5-kitchen1',
      mechanic: 'basket-grab',
      timeLimitSec: 24,
      titleZh: '厨房备菜',
      titlePinyin: 'Chúfáng bèicài',
      titleEn: 'Kitchen Prep Sprint',
      promptZh: '快！我要做面条儿和饺子。',
      promptPinyin: 'Kuài! Wǒ yào zuò miàntiáor hé jiǎozi.',
      promptEn: 'Pack BOTH requested dishes from the counter before the water boils!',
      audioZh: '我要做面条儿和饺子。',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      hintEn: 'Look for two handmade wheat-based staples from Master Wang’s kitchen.',
      items: [
        { id: 'miantiaor', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'niunai', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'jiaozi', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'baozi', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'cai', vocabId: 'l5-cai', zh: '一些菜', pinyin: 'yìxiē cài', en: 'some dishes' },
        { id: 'shouji', vocabId: 'l6-shouji', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
      ],
      requiredIds: ['miantiaor', 'jiaozi'],
    },
    {
      id: 'tm-l5-cal2',
      mechanic: 'calendar-pick',
      timeLimitSec: 26,
      titleZh: '春庭定日',
      titlePinyin: 'Chūntíng dìngrì',
      titleEn: 'Spring Date Stamp',
      promptZh: '今天五月二十号。',
      promptPinyin: 'Jīntiān wǔ yuè èrshí hào.',
      promptEn: 'Read and hear the spring date aloud, then stamp the right month and day!',
      audioZh: '今天五月二十号。',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      hintEn: 'Locate the 5th month (wǔ yuè) first, then find twenty (èrshí) on the date grid.',
      targetMonth: 5,
      targetDay: 20,
      months: ALL_MONTH_NUMBERS,
      days: [5, 8, 10, 12, 15, 18, 20, 25],
    },
    {
      id: 'tm-l5-kitchen2',
      mechanic: 'basket-grab',
      timeLimitSec: 24,
      titleZh: '休假备膳',
      titlePinyin: 'Xiūjià bèishàn',
      titleEn: 'Rest Day Meal Sprint',
      promptZh: '今天我休息，想做一些菜！',
      promptPinyin: 'Jīntiān wǒ xiūxi, xiǎng zuò yìxiē cài!',
      promptEn: 'Select BOTH Lesson 5 concepts mentioned: taking a rest and preparing dishes!',
      audioZh: '今天我休息，想做一些菜。',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      hintEn: 'Pair the quiet tea break (xiūxi) with plated dishes (yìxiē cài).',
      items: [
        { id: 'xiuxi', vocabId: 'l5-xiuxi', zh: '休息', pinyin: 'xiūxi', en: 'to rest / take a break' },
        { id: 'cai', vocabId: 'l5-cai', zh: '一些菜', pinyin: 'yìxiē cài', en: 'some dishes' },
        { id: 'miantiaor', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'jiaozi', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'niunai', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'baozi', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      ],
      requiredIds: ['xiuxi', 'cai'],
    },
  ],
  'lesson-6': [
    {
      id: 'tm-l6-basket1',
      mechanic: 'basket-grab',
      timeLimitSec: 24,
      titleZh: '超市急购',
      titlePinyin: 'Chāoshì jígòu',
      titleEn: 'Shopping Basket Sprint',
      promptZh: '我想买牛奶和包子！',
      promptPinyin: 'Wǒ xiǎng mǎi niúnǎi hé bāozi!',
      promptEn: 'Pack BOTH requested breakfast items into your basket before dinner starts!',
      audioZh: '我想买牛奶和包子。',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      hintEn: 'Pick one nourishing dairy beverage and one warm steamed bun.',
      items: [
        { id: 'jiaozi', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'niunai', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'miantiaor', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'baozi', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'cai', vocabId: 'l5-cai', zh: '一些菜', pinyin: 'yìxiē cài', en: 'some dishes' },
        { id: 'wanfan', vocabId: 'l6-wanfan', zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
      ],
      requiredIds: ['niunai', 'baozi'],
    },
    {
      id: 'tm-l6-phone1',
      mechanic: 'phone-dial',
      timeLimitSec: 28,
      titleZh: '速拨电话',
      titlePinyin: 'Sùbō diànhuà',
      titleEn: 'Auntie Chen’s Number',
      promptZh: '快拨陈阿姨的手机号！',
      promptPinyin: 'Kuài bō Chén āyí de shǒujī hào!',
      promptEn: 'Listen and read the digits spoken with 幺 (yāo), then dial the number!',
      audioZh: '幺三八，零幺零二',
      bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      hintEn: 'In Chinese phone numbers, 幺 (yāo) replaces 一 so it is never confused with 七 (7); 零 (líng) is 0.',
      targetDigits: '1380102',
      spokenDisplayZh: '幺三八 · 零幺零二',
      spokenDisplayPinyin: 'yāo sān bā · líng yāo líng èr',
    },
    {
      id: 'tm-l6-basket2',
      mechanic: 'basket-grab',
      timeLimitSec: 24,
      titleZh: '明日采购',
      titlePinyin: 'Míngtiān cǎigòu',
      titleEn: 'Market Errand Sprint',
      promptZh: '明天我想去超市买东西。',
      promptPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
      promptEn: 'Pick BOTH cards representing where you are going and what you will buy!',
      audioZh: '明天我想去超市买东西。',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      hintEn: 'Look for the store awning (chāoshì) and the general market basket for items (dōngxi).',
      items: [
        { id: 'chaoshi', vocabId: 'l6-chaoshi', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { id: 'dongxi', vocabId: 'l6-dongxi', zh: '东西', pinyin: 'dōngxi', en: 'things / items' },
        { id: 'niunai', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'baozi', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'shouji', vocabId: 'l6-shouji', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        { id: 'wanfan', vocabId: 'l6-wanfan', zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
      ],
      requiredIds: ['chaoshi', 'dongxi'],
    },
    {
      id: 'tm-l6-phone2',
      mechanic: 'phone-dial',
      timeLimitSec: 28,
      titleZh: '茶楼回电',
      titlePinyin: 'Chálóu huídiàn',
      titleEn: 'Teahouse Callback',
      promptZh: '李敏在茶楼等你，快回电话！',
      promptPinyin: 'Lǐ Mǐn zài chálóu děng nǐ, kuài huí diànhuà!',
      promptEn: 'Dial Li Min’s campus callback number as read aloud!',
      audioZh: '幺三九，幺零幺二',
      bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      hintEn: 'Watch the middle digits: 九 is 9, 零 is 0, and every 幺 (yāo) is 1.',
      targetDigits: '1391012',
      spokenDisplayZh: '幺三九 · 幺零幺二',
      spokenDisplayPinyin: 'yāo sān jiǔ · yāo líng yāo èr',
    },
  ],
};

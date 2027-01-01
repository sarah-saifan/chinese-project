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
 * All 8 mini-games are scored (max 3 stars each; Roleplay also offers Study and Voice Self-Practice modes).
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
    scored: true,
    practiceOnly: false,
    availablePerLesson: true,
    availableInSquare: false,
    maxStars: 3,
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

function primaryEnglishKey(item: VocabItem): string {
  return item.english
    .split('/')[0]
    .split('(')[0]
    .trim()
    .toLowerCase();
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

  // Pick up to targetCount unique items, avoiding identical primary Hanzi or overlapping English within the same round
  // and balancing Lesson 5 / Lesson 6 when playing Combined mode.
  const hasL5 = combinedQueue.some((v) => v.lesson === 'Lesson 5');
  const hasL6 = combinedQueue.some((v) => v.lesson === 'Lesson 6');
  const isMixedPool = hasL5 && hasL6;

  const batch: VocabItem[] = [];
  const deferred: VocabItem[] = [];
  const usedHanzi = new Set<string>();
  const usedEnglish = new Set<string>();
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
      const enKey = primaryEnglishKey(candidate);
      const needsL5 = candidate.lesson === 'Lesson 5' && l5Count < l5Quota;
      const needsL6 = candidate.lesson === 'Lesson 6' && l6Count < l6Quota;

      if (
        (needsL5 || needsL6) &&
        !usedIds.has(candidate.id) &&
        !usedHanzi.has(key) &&
        !usedEnglish.has(enKey)
      ) {
        batch.push(candidate);
        usedIds.add(candidate.id);
        usedHanzi.add(key);
        usedEnglish.add(enKey);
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
        const enKey = primaryEnglishKey(candidate);
        if (
          batch.length < targetCount &&
          !usedIds.has(candidate.id) &&
          !usedHanzi.has(key) &&
          !usedEnglish.has(enKey)
        ) {
          batch.push(candidate);
          usedIds.add(candidate.id);
          usedHanzi.add(key);
          usedEnglish.add(enKey);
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
    const enKey = primaryEnglishKey(candidate);
    if (
      batch.length < targetCount &&
      !usedIds.has(candidate.id) &&
      !usedHanzi.has(key) &&
      !usedEnglish.has(enKey)
    ) {
      batch.push(candidate);
      usedIds.add(candidate.id);
      usedHanzi.add(key);
      usedEnglish.add(enKey);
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
    usedEnglish: Set<string>,
    picked: VocabItem[]
  ) => {
    const hasL5 = pool.some((v) => v.lesson === 'Lesson 5');
    const hasL6 = pool.some((v) => v.lesson === 'Lesson 6');
    const isMixed = hasL5 && hasL6;

    // Prioritise any homograph or overlapping-English item early in multi-round sessions
    // so two confusable cards never get trapped together in the final round.
    const hanziFreq = new Map<string, number>();
    const enFreq = new Map<string, number>();
    for (const v of pool) {
      const k = primaryHanziKey(v);
      const ek = primaryEnglishKey(v);
      hanziFreq.set(k, (hanziFreq.get(k) ?? 0) + 1);
      enFreq.set(ek, (enFreq.get(ek) ?? 0) + 1);
    }
    const isConfusable = (v: VocabItem) =>
      (hanziFreq.get(primaryHanziKey(v)) ?? 0) > 1 ||
      (enFreq.get(primaryEnglishKey(v)) ?? 0) > 1;
    const orderedPool =
      pool.length > targetSize
        ? [...pool.filter(isConfusable), ...pool.filter((v) => !isConfusable(v))]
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
        const enKey = primaryEnglishKey(cand);
        const need5 = cand.lesson === 'Lesson 5' && l5Count < l5Quota;
        const need6 = cand.lesson === 'Lesson 6' && l6Count < l6Quota;
        if (
          (need5 || need6) &&
          !usedIds.has(cand.id) &&
          !usedHanzi.has(key) &&
          !usedEnglish.has(enKey)
        ) {
          picked.push(cand);
          usedIds.add(cand.id);
          usedHanzi.add(key);
          usedEnglish.add(enKey);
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
          const enKey = primaryEnglishKey(cand);
          if (
            !usedIds.has(cand.id) &&
            !usedHanzi.has(key) &&
            !usedEnglish.has(enKey)
          ) {
            picked.push(cand);
            usedIds.add(cand.id);
            usedHanzi.add(key);
            usedEnglish.add(enKey);
          }
        }
      }
      return;
    }

    for (const cand of orderedPool) {
      if (picked.length >= targetSize) break;
      const key = primaryHanziKey(cand);
      const enKey = primaryEnglishKey(cand);
      if (!usedIds.has(cand.id) && !usedHanzi.has(key) && !usedEnglish.has(enKey)) {
        picked.push(cand);
        usedIds.add(cand.id);
        usedHanzi.add(key);
        usedEnglish.add(enKey);
      }
    }
  };

  for (let rIdx = 0; rIdx < roundSizes.length; rIdx++) {
    const targetSize = roundSizes[rIdx];
    const picked: VocabItem[] = [];
    const pickedIds = new Set<string>();
    const usedHanzi = new Set<string>();
    const usedEnglish = new Set<string>();

    // Drain unseenQueue first so consecutive sessions cover 100% of eligible words
    const primaryPool = unseenQueue.filter((v) => !usedInSession.has(v.id));
    pickFromPool(primaryPool, targetSize, pickedIds, usedHanzi, usedEnglish, picked);

    // Top up from remaining unseen eligible pool only if unseenQueue ran short
    if (picked.length < targetSize) {
      const refillCandidates = shuffleArray(
        eligible.filter((v) => !usedInSession.has(v.id) && !pickedIds.has(v.id))
      );
      pickFromPool(
        refillCandidates,
        targetSize,
        pickedIds,
        usedHanzi,
        usedEnglish,
        picked
      );
    }

    // Final fallback only if session length exceeds eligible pool size
    if (picked.length < targetSize) {
      const anyCandidates = shuffleArray(
        eligible.filter((v) => !pickedIds.has(v.id))
      );
      pickFromPool(anyCandidates, targetSize, pickedIds, usedHanzi, usedEnglish, picked);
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

export type MissionMechanic =
  | 'calendar-pin'
  | 'weekday-board'
  | 'tray-gather'
  | 'phone-dial'
  | 'conversation-reply';

export interface MissionExpression {
  zh: string;
  pinyin: string;
  en: string;
}

export interface MissionStep {
  id: string;
  locationZh: string;
  locationPinyin: string;
  locationEn: string;
  bgImage: string;
  mechanic?: MissionMechanic;
  speakerKey?: 'a' | 'b';
  situationEn?: string;
  taskInstructionEn?: string;
  objectiveEn: string;
  hintEn: string;
  hintExpressions?: MissionExpression[];
  usefulExpressions?: MissionExpression[];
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
  reactionByOptionId?: Record<string, MissionExpression>;
  successFeedbackEn: string;
  wrongFeedbackEn: string;
  feedbackExpressions?: MissionExpression[];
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
      explanation: 'Chinese dates always go from larger unit — month, 月 (yuè) to smaller unit — day, 号 (hào).',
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
      explanation: 'Time — 明天 (míngtiān) precedes or follows the subject, then wish — 想 (xiǎng), destination — 去超市 (qù chāoshì), and purpose — 买东西 (mǎi dōngxi).',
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
      explanation: 'Topic-time — 晚饭 (wǎnfàn) leads naturally into subject + wish — 想 (xiǎng) + action — 吃 (chī) + food — 包子 (bāozi).',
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
      explanation: 'You heard 月 (yuè, month) and 号 (hào, date) asking for today’s date.',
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
      explanation: 'Listen for 面条儿 (miàntiáor, noodles) with the smooth “tiáor” ending and 一些菜 (yìxiē cài, some dishes).',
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
      explanation: 'You heard 星期天 (xīngqītiān, Sunday) paired with 休息 (xiūxi, to rest).',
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
      explanation: '手机号 (shǒujī hào, mobile number) paired with 多少 (duōshao, what) asks for a phone number.',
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
      explanation: 'Listen for 超市 (chāoshì, supermarket), 牛奶 (niúnǎi, milk), and 包子 (bāozi, steamed buns).',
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
      explanation: '晚饭 (wǎnfàn, dinner) + 去那边 (qù nàbiān, go over there) + 买东西 (mǎi dōngxi, buy things).',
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
      mechanic: 'calendar-pin',
      speakerKey: 'a',
      situationEn: 'You are on the sunlit veranda with Mr. Lin, hanging today’s courtyard wall calendar.',
      taskInstructionEn: 'Select the month and date on the wall calendar, then pin today’s date.',
      objectiveEn: 'Mission 1 · Set the veranda calendar to October 12th.',
      hintEn: 'Chinese dates always place the month first, followed by the day of the month.',
      hintExpressions: [
        { zh: '十月', pinyin: 'shí yuè', en: 'October (month 10)' },
        { zh: '十二号', pinyin: 'shí’èr hào', en: '12th (day 12)' },
      ],
      usefulExpressions: [
        { zh: '今天', pinyin: 'jīntiān', en: 'today' },
        { zh: '月', pinyin: 'yuè', en: 'month' },
        { zh: '号', pinyin: 'hào', en: 'date of the month' },
      ],
      promptZh: '今天十月十二号。',
      promptPinyin: 'Jīntiān shí yuè shí’èr hào.',
      promptEn: 'Today is October 12th.',
      audioZh: '今天十月十二号。',
      mode: 'pick-one',
      items: [
        { id: 'o1', vocabId: 'l5-hao', zh: '十月十二号', pinyin: 'shí yuè shí’èr hào', en: 'October 12th' },
        { id: 'o2', vocabId: 'l5-yue', zh: '十二月十号', pinyin: 'shí’èr yuè shí hào', en: 'December 10th' },
        { id: 'o3', vocabId: 'l5-ri', zh: '五月十二号', pinyin: 'wǔ yuè shí’èr hào', en: 'May 12th' },
      ],
      correctIds: ['o1'],
      successFeedbackEn: 'Calendar pinned! In Chinese dates, the month always comes before the day.',
      wrongFeedbackEn: 'Set the month first (October), then the day (12th).',
      feedbackExpressions: [
        { zh: '十月十二号', pinyin: 'shí yuè shí’èr hào', en: 'October 12th' },
      ],
    },
    {
      id: 'm5-weekday',
      locationZh: '静园茶桌',
      locationPinyin: 'Jìng Yuán cházhuō',
      locationEn: 'Garden Tea Table',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      mechanic: 'weekday-board',
      speakerKey: 'a',
      situationEn: 'At the garden tea table, Mr. Lin is updating the weekly courtyard schedule for your day off.',
      taskInstructionEn: 'Select Sunday on the 7-day wooden schedule board, then post your day-off sign.',
      objectiveEn: 'Mission 2 · Mark Sunday as your rest day on the tea table board.',
      hintEn: 'Monday through Saturday add numbers 1–6. Sunday uses sun or sky characters instead of a number.',
      hintExpressions: [
        { zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday (no number)' },
        { zh: '休息', pinyin: 'xiūxi', en: 'to rest' },
      ],
      usefulExpressions: [
        { zh: '星期', pinyin: 'xīngqī', en: 'week' },
        { zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday' },
        { zh: '休息', pinyin: 'xiūxi', en: 'to rest' },
      ],
      promptZh: '今天我休息，是哪一天？',
      promptPinyin: 'Jīntiān wǒ xiūxi, shì nǎ yì tiān?',
      promptEn: 'I am resting today — which day of the week is Sunday?',
      audioZh: '今天星期日，我休息。',
      mode: 'pick-one',
      items: [
        { id: 'o1', vocabId: 'l5-xingqiri', zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday' },
        { id: 'o2', vocabId: 'l5-xingqi', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
        { id: 'o3', vocabId: 'l5-jintian', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
      ],
      correctIds: ['o1'],
      successFeedbackEn: 'Sign posted! Both formal and spoken Chinese avoid a number for Sunday.',
      wrongFeedbackEn: 'Sunday never uses a number — choose the Sunday sun/sky card instead.',
      feedbackExpressions: [
        { zh: '今天星期日，我休息。', pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.', en: 'Today is Sunday, and I am resting.' },
      ],
    },
    {
      id: 'm5-kitchen',
      locationZh: '家中厨房',
      locationPinyin: 'Jiāzhōng chúfáng',
      locationEn: 'Home Kitchen',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      mechanic: 'tray-gather',
      speakerKey: 'b',
      situationEn: 'Inside the warm kitchen, Master Wang is ready to cook today’s meal with you.',
      taskInstructionEn: 'Tap the two requested dishes on the shelf to place them onto the kitchen prep tray, then serve.',
      objectiveEn: 'Mission 3 · Place both requested dishes onto Master Wang’s kitchen tray.',
      hintEn: 'Skip the milk and general side vegetables; place only noodles and dumplings onto the tray.',
      hintExpressions: [
        { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      ],
      usefulExpressions: [
        { zh: '做饭', pinyin: 'zuò fàn', en: 'to cook a meal' },
        { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      ],
      promptZh: '我想做面条儿和饺子。',
      promptPinyin: 'Wǒ xiǎng zuò miàntiáor hé jiǎozi.',
      promptEn: 'I want to make noodles and dumplings.',
      audioZh: '我想做面条儿和饺子。',
      mode: 'pick-items',
      items: [
        { id: 'k1', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'Noodles' },
        { id: 'k2', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'Dumplings' },
        { id: 'k3', vocabId: 'l5-cai', zh: '一些菜', pinyin: 'yìxiē cài', en: 'Some dishes / vegetables' },
        { id: 'k4', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
      ],
      correctIds: ['k1', 'k2'],
      successFeedbackEn: 'Steaming perfection! Both noodles and dumplings are ready on the counter.',
      wrongFeedbackEn: 'Master Wang specifically asked for noodles and dumplings.',
      feedbackExpressions: [
        { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
      ],
    },
    {
      id: 'm5-rest',
      locationZh: '竹窗小院',
      locationPinyin: 'Zhúchuāng xiǎoyuàn',
      locationEn: 'Bamboo Courtyard',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      mechanic: 'conversation-reply',
      speakerKey: 'b',
      situationEn: 'By the bamboo window, Master Wang asks about your cooking skills before dinner.',
      taskInstructionEn: 'Choose the natural spoken Chinese reply to continue the conversation.',
      objectiveEn: 'Mission 4 · Answer Master Wang’s question about cooking.',
      hintEn: 'When someone asks whether you have a learned skill, reply using the same skill verb.',
      hintExpressions: [
        { zh: '会', pinyin: 'huì', en: 'can / know how to' },
        { zh: '做一些菜', pinyin: 'zuò yìxiē cài', en: 'cook a few dishes' },
      ],
      usefulExpressions: [
        { zh: '会', pinyin: 'huì', en: 'can / know how to' },
        { zh: '做', pinyin: 'zuò', en: 'to make / cook' },
        { zh: '一些菜', pinyin: 'yìxiē cài', en: 'some dishes' },
      ],
      promptZh: '你会做饭吗？',
      promptPinyin: 'Nǐ huì zuò fàn ma?',
      promptEn: 'Do you know how to cook?',
      audioZh: '你会做饭吗？',
      mode: 'pick-one',
      items: [
        { id: 'r1', vocabId: 'l5-hui', zh: '我会做一些菜。', pinyin: 'Wǒ huì zuò yìxiē cài.', en: 'I can cook a few dishes.' },
        { id: 'r2', vocabId: 'l5-xingqi', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Today is Sunday.' },
        { id: 'r3', vocabId: 'l6-shouji', zh: '我的手机号是多少？', pinyin: 'Wǒ de shǒujī hào shì duōshao?', en: 'What is my mobile phone number?' },
      ],
      correctIds: ['r1'],
      reactionByOptionId: {
        r1: {
          zh: '真不错！我们一起做吧！',
          pinyin: 'Zhēn búcuò! Wǒmen yìqǐ zuò ba!',
          en: 'How great! Let us cook together!',
        },
        r2: {
          zh: '我在问你会不会做饭呢。',
          pinyin: 'Wǒ zài wèn nǐ huì bú huì zuò fàn ne.',
          en: 'I was asking whether you know how to cook.',
        },
        r3: {
          zh: '我在问做饭的事，不是问手机号哦。',
          pinyin: 'Wǒ zài wèn zuò fàn de shì, bú shì wèn shǒujī hào o.',
          en: 'I was asking about cooking, not asking for a phone number.',
        },
      },
      successFeedbackEn: 'Warm and natural! Answering with the skill verb keeps the conversation flowing.',
      wrongFeedbackEn: 'Reply to a cooking question by stating what you can cook.',
      feedbackExpressions: [
        { zh: '我会做一些菜。', pinyin: 'Wǒ huì zuò yìxiē cài.', en: 'I can cook a few dishes.' },
      ],
    },
  ],
  'lesson-6': [
    {
      id: 'm6-market',
      locationZh: '街角超市',
      locationPinyin: 'Jiējiǎo chāoshì',
      locationEn: 'Corner Supermarket',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      mechanic: 'tray-gather',
      speakerKey: 'a',
      situationEn: 'At the corner supermarket, your friend Li Min shares tonight’s shopping request.',
      taskInstructionEn: 'Tap the two requested groceries on the shelf to pack your basket, then check out.',
      objectiveEn: 'Mission 1 · Pack the two requested groceries into your shopping basket.',
      hintEn: 'Select the cold beverage and steamed buns; leave dumplings and noodles on the shelf.',
      hintExpressions: [
        { zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      ],
      usefulExpressions: [
        { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { zh: '买', pinyin: 'mǎi', en: 'to buy' },
        { zh: '东西', pinyin: 'dōngxi', en: 'things / items' },
      ],
      promptZh: '我想买一些牛奶和包子。',
      promptPinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi hé bāozi.',
      promptEn: 'I would like to buy some milk and steamed buns.',
      audioZh: '我想买一些牛奶和包子。',
      mode: 'pick-items',
      items: [
        { id: 's1', vocabId: 'l6-niunai', zh: '牛奶', pinyin: 'niúnǎi', en: 'Milk' },
        { id: 's2', vocabId: 'l6-baozi', zh: '包子', pinyin: 'bāozi', en: 'Steamed buns' },
        { id: 's3', vocabId: 'l5-jiaozi', zh: '饺子', pinyin: 'jiǎozi', en: 'Dumplings' },
        { id: 's4', vocabId: 'l5-miantiaor', zh: '面条儿', pinyin: 'miàntiáor', en: 'Noodles' },
      ],
      correctIds: ['s1', 's2'],
      successFeedbackEn: 'Basket checked out! Milk and warm steamed buns are packed.',
      wrongFeedbackEn: 'Pack only the two requested items: milk and steamed buns.',
      feedbackExpressions: [
        { zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      ],
    },
    {
      id: 'm6-phone',
      locationZh: '茶楼窗口',
      locationPinyin: 'Chálóu chuāngkǒu',
      locationEn: 'Teahouse Window',
      bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      mechanic: 'phone-dial',
      speakerKey: 'a',
      situationEn: 'Outside the teahouse window, Li Min reads aloud her contact number so you can save and dial it.',
      taskInstructionEn: 'Use the keypad to dial all 7 spoken digits in order, then press Dial Number.',
      objectiveEn: 'Mission 2 · Dial Li Min’s 7-digit mobile phone number accurately.',
      hintEn: 'In Chinese phone numbers, the spoken syllable yāo always means 1 — never confuse it with 7.',
      hintExpressions: [
        { zh: '幺', pinyin: 'yāo', en: 'digit 1 (spoken in phone numbers)' },
        { zh: '零', pinyin: 'líng', en: 'digit 0' },
        { zh: '七', pinyin: 'qī', en: 'digit 7' },
      ],
      usefulExpressions: [
        { zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        { zh: '号', pinyin: 'hào', en: 'number' },
        { zh: '多少', pinyin: 'duōshao', en: 'what / how many' },
      ],
      promptZh: '我的手机号是：幺三八，零幺零二。',
      promptPinyin: 'Wǒ de shǒujī hào shì: yāo sān bā, líng yāo líng èr.',
      promptEn: 'My mobile number is: 1-3-8, 0-1-0-2.',
      audioZh: '幺三八，零幺零二',
      mode: 'pick-one',
      items: [
        { id: 'p1', vocabId: 'l6-shouji', zh: '幺三八 · 零幺零二', pinyin: 'yāo sān bā · líng yāo líng èr', en: '138-0102 (Exact match)' },
        { id: 'p2', vocabId: 'l6-dianhua', zh: '七三八 · 零七零二', pinyin: 'qī sān bā · líng qī líng èr', en: '738-0702 (Confuses 1 and 7)' },
        { id: 'p3', vocabId: 'l6-haonum', zh: '幺三六 · 零二零幺', pinyin: 'yāo sān liù · líng èr líng yāo', en: '136-0201 (Different digits)' },
      ],
      correctIds: ['p1'],
      successFeedbackEn: 'Connected! You recognized 1 spoken aloud in phone numbers and dialed every digit cleanly.',
      wrongFeedbackEn: 'Listen for the opening syllable meaning 1, not 7, and dial all 7 digits in order.',
      feedbackExpressions: [
        { zh: '幺三八，零幺零二', pinyin: 'yāo sān bā, líng yāo líng èr', en: '138-0102' },
      ],
    },
    {
      id: 'm6-dinner',
      locationZh: '夜市食摊',
      locationPinyin: 'Yèshì shítān',
      locationEn: 'Evening Food Stall',
      bgImage: REALISTIC_ASSETS.supermarketInterior,
      mechanic: 'conversation-reply',
      speakerKey: 'b',
      situationEn: 'Lanterns glow above Auntie Chen’s evening food stall as she welcomes you for dinner.',
      taskInstructionEn: 'Choose the polite Chinese response to place your dinner order.',
      objectiveEn: 'Mission 3 · Order steamed buns politely at the evening food stall.',
      hintEn: 'Use the polite wish pattern “I would like to eat...” to answer what you want for dinner.',
      hintExpressions: [
        { zh: '我想吃……', pinyin: 'wǒ xiǎng chī...', en: 'I would like to eat...' },
        { zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
      ],
      usefulExpressions: [
        { zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
        { zh: '想', pinyin: 'xiǎng', en: 'would like to' },
        { zh: '吃', pinyin: 'chī', en: 'to eat' },
      ],
      promptZh: '晚饭你想吃什么？',
      promptPinyin: 'Wǎnfàn nǐ xiǎng chī shénme?',
      promptEn: 'What would you like to eat for dinner?',
      audioZh: '晚饭你想吃什么？',
      mode: 'pick-one',
      items: [
        { id: 'd1', vocabId: 'l6-baozi', zh: '我想吃包子。', pinyin: 'Wǒ xiǎng chī bāozi.', en: 'I would like steamed buns.' },
        { id: 'd2', vocabId: 'l6-nabian', zh: '包子在那边。', pinyin: 'Bāozi zài nàbiān.', en: 'Steamed buns are over there.' },
        { id: 'd3', vocabId: 'l6-mingtian', zh: '明天星期一。', pinyin: 'Míngtiān xīngqīyī.', en: 'Tomorrow is Monday.' },
      ],
      correctIds: ['d1'],
      reactionByOptionId: {
        d1: {
          zh: '好的！热包子在这边。',
          pinyin: 'Hǎo de! Rè bāozi zài zhèbiān.',
          en: 'Certainly! Hot steamed buns are right here.',
        },
        d2: {
          zh: '我知道包子在那边，你想吃包子吗？',
          pinyin: 'Wǒ zhīdào bāozi zài nàbiān, nǐ xiǎng chī bāozi ma?',
          en: 'I know the buns are over there — would you like to eat them?',
        },
        d3: {
          zh: '我们现在点晚饭呢，你想吃什么？',
          pinyin: 'Wǒmen xiànzài diǎn wǎnfàn ne, nǐ xiǎng chī shénme?',
          en: 'We are ordering dinner now — what would you like to eat?',
        },
      },
      successFeedbackEn: 'Order placed! Using polite desire + eat sounds natural at any food stall.',
      wrongFeedbackEn: 'Tell Auntie Chen what you would like to eat rather than a location or weekday.',
      feedbackExpressions: [
        { zh: '我想吃包子。', pinyin: 'Wǒ xiǎng chī bāozi.', en: 'I would like to eat steamed buns.' },
      ],
    },
    {
      id: 'm6-way',
      locationZh: '街边路口',
      locationPinyin: 'Jiēbiān lùkǒu',
      locationEn: 'Street Corner & Taxi Stop',
      bgImage: '/src/assets/images/lesson6_shopping_street_1798734760832.jpg',
      mechanic: 'conversation-reply',
      speakerKey: 'a',
      situationEn: 'At the lantern-lit street corner, Li Min asks about your destination for tomorrow.',
      taskInstructionEn: 'Choose the reply that clearly tells where you are going tomorrow.',
      objectiveEn: 'Mission 4 · Share tomorrow’s destination with Li Min.',
      hintEn: 'A “where” question is answered with “go” + a specific destination.',
      hintExpressions: [
        { zh: '去 + 地方', pinyin: 'qù + dìfang', en: 'go + place' },
        { zh: '去超市', pinyin: 'qù chāoshì', en: 'go to the supermarket' },
      ],
      usefulExpressions: [
        { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
        { zh: '去', pinyin: 'qù', en: 'to go' },
        { zh: '哪儿', pinyin: 'nǎr', en: 'where' },
      ],
      promptZh: '明天你想去哪儿？',
      promptPinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
      promptEn: 'Where would you like to go tomorrow?',
      audioZh: '明天你想去哪儿？',
      mode: 'pick-one',
      items: [
        { id: 't1', vocabId: 'l6-qu', zh: '明天我想去超市。', pinyin: 'Míngtiān wǒ xiǎng qù chāoshì.', en: 'Tomorrow I want to go to the supermarket.' },
        { id: 't2', vocabId: 'l6-chi', zh: '我吃晚饭。', pinyin: 'Wǒ chī wǎnfàn.', en: 'I eat dinner.' },
        { id: 't3', vocabId: 'l6-dongxi', zh: '一些东西。', pinyin: 'Yìxiē dōngxi.', en: 'Some things.' },
      ],
      correctIds: ['t1'],
      reactionByOptionId: {
        t1: {
          zh: '太好了！明天见！',
          pinyin: 'Tài hǎo le! Míngtiān jiàn!',
          en: 'Wonderful! See you tomorrow!',
        },
        t2: {
          zh: '我问的是明天你想去哪儿哦。',
          pinyin: 'Wǒ wèn de shì míngtiān nǐ xiǎng qù nǎr o.',
          en: 'I was asking where you want to go tomorrow.',
        },
        t3: {
          zh: '你要去哪儿买东西呢？',
          pinyin: 'Nǐ yào qù nǎr mǎi dōngxi ne?',
          en: 'Where are you going to buy things?',
        },
      },
      successFeedbackEn: 'Clear plans! Stating time + wish + go + destination answers “where” naturally.',
      wrongFeedbackEn: 'Answer a “where” question by naming a destination after “go”.',
      feedbackExpressions: [
        { zh: '明天我想去超市。', pinyin: 'Míngtiān wǒ xiǎng qù chāoshì.', en: 'Tomorrow I want to go to the supermarket.' },
      ],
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
  briefingTitleZh: string;
  briefingTitlePinyin: string;
  briefingTitleEn: string;
  briefingStoryEn: string;
  checklistTitleEn: string;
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
      missionZh: '在阳光静院里找出今天、星期和休息的线索',
      missionPinyin: 'Zài yángguāng jìngyuàn lǐ zhǎochū jīntiān, xīngqī hé xiūxi de xiànsuǒ',
      missionEn: 'Explore the sunlit courtyard to discover words for today, weekdays, rest, and learned skills.',
      briefingTitleZh: '茶院今日清单',
      briefingTitlePinyin: 'Cháyuàn jīnrì qīngdān',
      briefingTitleEn: 'Prepare Mr. Lin’s Courtyard Tea Notes',
      briefingStoryEn:
        'Mr. Lin has invited you into the sunlit courtyard on his day off. Before tea is served, inspect the courtyard landmarks to gather all 5 vocabulary items on his afternoon checklist.',
      checklistTitleEn: 'Courtyard Checklist',
      hotspots: [
        {
          id: 'ex-l5-jintian',
          vocabId: 'l5-jintian',
          zh: '今天',
          pinyin: 'jīntiān',
          en: 'today',
          x: 18,
          y: 34,
          isTarget: true,
          landmarkEn: 'Morning Sun Veranda',
          clueEn: 'Tap where fresh daylight illuminates the present day.',
          storyNoteEn: 'Morning sunlight warms the courtyard eaves — a peaceful day begins right now.',
          exampleZh: '今天几月几号？',
          examplePinyin: 'Jīntiān jǐ yuè jǐ hào?',
          exampleEn: 'What is the date today?',
        },
        {
          id: 'ex-l5-xingqi',
          vocabId: 'l5-xingqi',
          zh: '星期',
          pinyin: 'xīngqī',
          en: 'week',
          x: 38,
          y: 62,
          isTarget: true,
          landmarkEn: 'Seven-Day Lattice Wheel',
          clueEn: 'Find the seven-cycle wooden wheel tracking Monday through Saturday.',
          storyNoteEn: 'Add numbers 一 (yī) through 六 (liù) after 星期 (xīngqī) to name weekdays.',
          exampleZh: '今天星期几？',
          examplePinyin: 'Jīntiān xīngqī jǐ?',
          exampleEn: 'What day of the week is today?',
        },
        {
          id: 'ex-l5-xingqiri',
          vocabId: 'l5-xingqiri',
          zh: '星期日 / 星期天',
          pinyin: 'xīngqīrì / xīngqītiān',
          en: 'Sunday',
          x: 76,
          y: 30,
          isTarget: true,
          landmarkEn: 'Sunday Red Lantern',
          clueEn: 'Locate the crimson weekend lantern marking the final rest day of the week.',
          storyNoteEn: 'Sunday never uses a number like *星期七 (*xīngqī qī) — always say 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
          exampleZh: '星期天我不工作，我休息。',
          examplePinyin: 'Xīngqītiān wǒ bù gōngzuò, wǒ xiūxi.',
          exampleEn: 'On Sunday I do not work; I rest.',
        },
        {
          id: 'ex-l5-xiuxi',
          vocabId: 'l5-xiuxi',
          zh: '休息',
          pinyin: 'xiūxi',
          en: 'to rest, to take a break',
          x: 58,
          y: 72,
          isTarget: true,
          landmarkEn: 'Stone Tea Table',
          clueEn: 'Look where neighbors pause with warm tea when taking a break from work.',
          storyNoteEn: 'The quiet stone tea table welcomes friends to sit down and rest.',
          exampleZh: '今天我休息，想在家喝茶。',
          examplePinyin: 'Jīntiān wǒ xiūxi, xiǎng zài jiā hē chá.',
          exampleEn: 'I am off today and want to drink tea at home.',
        },
        {
          id: 'ex-l5-hui',
          vocabId: 'l5-hui',
          zh: '会',
          pinyin: 'huì',
          en: 'can / know how to (learned skill)',
          x: 82,
          y: 58,
          isTarget: true,
          landmarkEn: 'Calligraphy Practice Desk',
          clueEn: 'Spot the brush and scroll symbolizing a skill mastered through study.',
          storyNoteEn: 'Use 会 (huì) for abilities learned by practice; negate with 不会 (bú huì).',
          exampleZh: '你会做中国菜吗？',
          examplePinyin: 'Nǐ huì zuò Zhōngguó cài ma?',
          exampleEn: 'Do you know how to cook Chinese food?',
        },
      ],
    },
    {
      id: 'l5-veranda-explore',
      titleZh: '长廊日历',
      titlePinyin: 'Chángláng rìlì',
      titleEn: 'Calendar Veranda',
      bgImage: REALISTIC_ASSETS.calendarVeranda,
      missionZh: '察看长廊挂历，认识月、号、日和一些',
      missionPinyin: 'Chákàn chángláng guàlì, rènshi yuè, hào, rì hé yìxiē',
      missionEn: 'Inspect the veranda calendar to collect month, date formats, and quantity terms.',
      briefingTitleZh: '长廊挂历核对单',
      briefingTitlePinyin: 'Chángláng guàlì héduìdān',
      briefingTitleEn: 'Verify the Veranda Wall Calendar',
      briefingStoryEn:
        'Mr. Lin wants to confirm this week’s dates and set out snacks for visitors. Inspect the hanging veranda calendar and porcelain tray to collect all 4 items.',
      checklistTitleEn: 'Calendar Notes',
      hotspots: [
        {
          id: 'ex-l5-yue',
          vocabId: 'l5-yue',
          zh: '月',
          pinyin: 'yuè',
          en: 'month',
          x: 22,
          y: 34,
          isTarget: true,
          landmarkEn: 'Lunar Almanac Scroll',
          clueEn: 'Spot the crescent-marked scroll organizing the twelve months of the year.',
          storyNoteEn: 'Months combine number + 月 (yuè), from 一月 (yīyuè, January) to 十二月 (shí’èryuè, December).',
          exampleZh: '今天十月八号。',
          examplePinyin: 'Jīntiān shí yuè bā hào.',
          exampleEn: 'Today is October 8th.',
        },
        {
          id: 'ex-l5-hao',
          vocabId: 'l5-hao',
          zh: '号',
          pinyin: 'hào',
          en: 'date of the month / number',
          x: 50,
          y: 32,
          isTarget: true,
          landmarkEn: 'Spoken Date Flip-Card',
          clueEn: 'Check the everyday tear-off calendar number neighbors read aloud.',
          storyNoteEn: 'Spoken Mandarin favors 号 (hào) for calendar dates after the month.',
          exampleZh: '今天五月十二号。',
          examplePinyin: 'Jīntiān wǔ yuè shí’èr hào.',
          exampleEn: 'Today is May 12th.',
        },
        {
          id: 'ex-l5-ri',
          vocabId: 'l5-ri',
          zh: '日',
          pinyin: 'rì',
          en: 'day / date (formal)',
          x: 78,
          y: 38,
          isTarget: true,
          landmarkEn: 'Formal Carved Date Plaque',
          clueEn: 'Inspect the formal written plaque matching printed notices and invitations.',
          storyNoteEn: '日 (rì) is the formal written counterpart to spoken 号 (hào) on calendars.',
          exampleZh: '今天是十月二十日。',
          examplePinyin: 'Jīntiān shì shí yuè èrshí rì.',
          exampleEn: 'Today is October 20th.',
        },
        {
          id: 'ex-l5-yixie',
          vocabId: 'l5-yixie',
          zh: '一些',
          pinyin: 'yìxiē',
          en: 'some / a few',
          x: 44,
          y: 68,
          isTarget: true,
          landmarkEn: 'Porcelain Tea-Snack Tray',
          clueEn: 'Look at the veranda tray holding an open, uncounted handful of small treats.',
          storyNoteEn: 'Watch the tone sandhi: 一 (yī) shifts to 4th tone (yìxiē) before 1st-tone 些 (xiē).',
          exampleZh: '我做了饺子，也做了一些菜。',
          examplePinyin: 'Wǒ zuò le jiǎozi, yě zuò le yìxiē cài.',
          exampleEn: 'I made dumplings and also made a few dishes.',
        },
      ],
    },
    {
      id: 'l5-kitchen-explore',
      titleZh: '家中厨房',
      titlePinyin: 'Jiāzhōng chúfáng',
      titleEn: 'Neighborhood Kitchen',
      bgImage: REALISTIC_ASSETS.kitchenInterior,
      missionZh: '帮王师傅找齐做饭、面条儿、饺子和菜',
      missionPinyin: 'Bāng Wáng shīfu zhǎoqí zuò fàn, miàntiáor, jiǎozi hé cài',
      missionEn: 'Search the warm kitchen to gather cooking actions and favorite home-style foods.',
      briefingTitleZh: '帮王师傅备齐厨房清单',
      briefingTitlePinyin: 'Bāng Wáng shīfu bèiqí chúfáng qīngdān',
      briefingTitleEn: 'Help Master Wang Prep the Kitchen',
      briefingStoryEn:
        'Master Wang is preparing dinner for the courtyard! Search his prep bench, hearth, and serving platters to gather all 5 cooking and food items before supper begins.',
      checklistTitleEn: 'Kitchen Prep List',
      hotspots: [
        {
          id: 'ex-l5-zuo',
          vocabId: 'l5-zuo',
          zh: '做',
          pinyin: 'zuò',
          en: 'to make / to do',
          x: 20,
          y: 44,
          isTarget: true,
          landmarkEn: 'Chef’s Prep Bench',
          clueEn: 'Find the hands-on prep station used to make or prepare any dish.',
          storyNoteEn: '做 (zuò) pairs directly with nouns like 做饺子 (zuò jiǎozi, make dumplings) or 做面条儿 (zuò miàntiáor, make noodles).',
          exampleZh: '今天我想做面条儿。',
          examplePinyin: 'Jīntiān wǒ xiǎng zuò miàntiáor.',
          exampleEn: 'Today I want to make noodles.',
        },
        {
          id: 'ex-l5-zuofan',
          vocabId: 'l5-zuofan',
          zh: '做饭',
          pinyin: 'zuò fàn',
          en: 'to cook (a meal)',
          x: 46,
          y: 32,
          isTarget: true,
          landmarkEn: 'Steaming Wok Stove',
          clueEn: 'Inspect the glowing hearth where Master Wang cooks the full family meal.',
          storyNoteEn: 'Steam rises from the wok — 做饭 (zuò fàn) is a general verb-object phrase for cooking a meal.',
          exampleZh: '我妈妈很会做饭。',
          examplePinyin: 'Wǒ māma hěn huì zuò fàn.',
          exampleEn: 'My mother is very good at cooking.',
        },
        {
          id: 'ex-l5-miantiaor',
          vocabId: 'l5-miantiaor',
          zh: '面条儿',
          pinyin: 'miàntiáor',
          en: 'noodles',
          x: 26,
          y: 70,
          isTarget: true,
          landmarkEn: 'Simmering Broth Bowl',
          clueEn: 'Spot the steaming ceramic bowl with long hand-pulled wheat strands.',
          storyNoteEn: 'Notice the Beijing retroflex suffix 儿 (ér), lightly rolled at the end as “tiáor”.',
          exampleZh: '你喜欢吃面条儿吗？',
          examplePinyin: 'Nǐ xǐhuan chī miàntiáor ma?',
          exampleEn: 'Do you like eating noodles?',
        },
        {
          id: 'ex-l5-jiaozi',
          vocabId: 'l5-jiaozi',
          zh: '饺子',
          pinyin: 'jiǎozi',
          en: 'Chinese dumplings',
          x: 56,
          y: 68,
          isTarget: true,
          landmarkEn: 'Wooden Folding Board',
          clueEn: 'Find the crescent-shaped folded dough parcels lined up on the board.',
          storyNoteEn: 'Crescent-shaped dumplings symbolize warmth and gathering on rest days.',
          exampleZh: '星期日我们一起做饺子。',
          examplePinyin: 'Xīngqīrì wǒmen yìqǐ zuò jiǎozi.',
          exampleEn: 'Let us make dumplings together on Sunday.',
        },
        {
          id: 'ex-l5-cai',
          vocabId: 'l5-cai',
          zh: '菜',
          pinyin: 'cài',
          en: 'dish / cuisine / vegetable',
          x: 80,
          y: 52,
          isTarget: true,
          landmarkEn: 'Crisp Greens Platter',
          clueEn: 'Check the fresh green vegetables and plated Chinese dishes by the counter.',
          storyNoteEn: '菜 (cài) covers both fresh vegetables and cooked side dishes such as 中国菜 (Zhōngguó cài, Chinese food).',
          exampleZh: '这些中国菜很好吃！',
          examplePinyin: 'Zhèxiē Zhōngguó cài hěn hǎochī!',
          exampleEn: 'These Chinese dishes are delicious!',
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
      missionZh: '在超市里找齐牛奶、包子和要买的东西',
      missionPinyin: 'Zài chāoshì lǐ zhǎoqí niúnǎi, bāozi hé yào mǎi de dōngxi',
      missionEn: 'Search the wooden supermarket aisles to collect grocery items and shopping terms.',
      briefingTitleZh: '帮李敏买齐超市清单',
      briefingTitlePinyin: 'Bāng Lǐ Mǐn mǎiqí chāoshì qīngdān',
      briefingTitleEn: 'Help Li Min Complete the Shopping List',
      briefingStoryEn:
        'Li Min needs your help checking off every item on tonight’s grocery list inside Auntie Chen’s corner supermarket. Find all 6 requested items along the aisles and checkout counter.',
      checklistTitleEn: 'Shopping List',
      hotspots: [
        {
          id: 'ex-l6-chaoshi',
          vocabId: 'l6-chaoshi',
          zh: '超市',
          pinyin: 'chāoshì',
          en: 'supermarket / market',
          x: 18,
          y: 30,
          isTarget: true,
          landmarkEn: 'Timber Storefront Arch',
          clueEn: 'Spot the glowing corner shop doorway where everyday groceries are sold.',
          storyNoteEn: 'Pair a destination with 去超市 (qù chāoshì) to say you are going to the supermarket.',
          exampleZh: '明天我想去超市。',
          examplePinyin: 'Míngtiān wǒ xiǎng qù chāoshì.',
          exampleEn: 'Tomorrow I want to go to the supermarket.',
        },
        {
          id: 'ex-l6-niunai',
          vocabId: 'l6-niunai',
          zh: '牛奶',
          pinyin: 'niúnǎi',
          en: 'milk',
          x: 46,
          y: 28,
          isTarget: true,
          landmarkEn: 'Chilled Dairy Shelf',
          clueEn: 'Check the cool glass bottles and porcelain pitcher on the upper shelf.',
          storyNoteEn: '牛 (niú, cow) + 奶 (nǎi, milk) forms 牛奶 (niúnǎi).',
          exampleZh: '超市那边有牛奶。',
          examplePinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
          exampleEn: 'Over there at the supermarket there is milk.',
        },
        {
          id: 'ex-l6-mai',
          vocabId: 'l6-mai',
          zh: '买',
          pinyin: 'mǎi',
          en: 'to buy',
          x: 78,
          y: 30,
          isTarget: true,
          landmarkEn: 'Price Tag & Coin Counter',
          clueEn: 'Find the checkout counter with tags and coins where items are purchased.',
          storyNoteEn: 'Combine motion + purpose smoothly: 去超市买东西 (qù chāoshì mǎi dōngxi, go to the supermarket to buy things).',
          exampleZh: '你想买什么东西？',
          examplePinyin: 'Nǐ xiǎng mǎi shénme dōngxi?',
          exampleEn: 'What things would you like to buy?',
        },
        {
          id: 'ex-l6-dongxi',
          vocabId: 'l6-dongxi',
          zh: '东西',
          pinyin: 'dōngxi',
          en: 'things / items',
          x: 24,
          y: 66,
          isTarget: true,
          landmarkEn: 'Wicker Carry Basket',
          clueEn: 'Inspect the front market basket packed with everyday goods.',
          storyNoteEn: 'Born from Tang-dynasty East & West Markets — speak the second syllable lightly: dōngxi.',
          exampleZh: '我去那边买点儿东西。',
          examplePinyin: 'Wǒ qù nàbiān mǎi diǎnr dōngxi.',
          exampleEn: 'I am going over there to buy a few things.',
        },
        {
          id: 'ex-l6-xie',
          vocabId: 'l6-xie',
          zh: '些',
          pinyin: 'xiē',
          en: 'some (plural measure word)',
          x: 52,
          y: 62,
          isTarget: true,
          landmarkEn: 'Assorted Sample Shelf',
          clueEn: 'Look at the plural counter display showing several assorted items together.',
          storyNoteEn: '些 (xiē) attaches after 一 (yī), 这 (zhè), or 那 (nà) to mark an open plural amount.',
          exampleZh: '我买了一些牛奶和包子。',
          examplePinyin: 'Wǒ mǎi le yìxiē niúnǎi hé bāozi.',
          exampleEn: 'I bought some milk and steamed buns.',
        },
        {
          id: 'ex-l6-baozi',
          vocabId: 'l6-baozi',
          zh: '包子',
          pinyin: 'bāozi',
          en: 'steamed stuffed buns',
          x: 78,
          y: 64,
          isTarget: true,
          landmarkEn: 'Bamboo Steamer Basket',
          clueEn: 'Peek inside the warm woven basket holding fluffy filled buns.',
          storyNoteEn: 'Warm steamed buns sold fresh by the basket for dinner.',
          exampleZh: '晚饭我想吃包子。',
          examplePinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
          exampleEn: 'For dinner I would like to eat steamed buns.',
        },
      ],
    },
    {
      id: 'l6-street-explore',
      titleZh: '华灯夜市',
      titlePinyin: 'Huádēng yèshì',
      titleEn: 'Lantern Shopping Street',
      bgImage: '/src/assets/images/lesson6_shopping_street_1798734760832.jpg',
      missionZh: '漫步华灯夜市，找出晚饭、方向和明天的计划',
      missionPinyin: 'Mànbù huádēng yèshì, zhǎochū wǎnfàn, fāngxiàng hé míngtiān de jìhuà',
      missionEn: 'Walk the glowing evening street to uncover dinner, movement, direction, and tomorrow’s plans.',
      briefingTitleZh: '华灯夜市行程单',
      briefingTitlePinyin: 'Huádēng yèshì xíngchéngdān',
      briefingTitleEn: 'Follow the Evening Street Errands',
      briefingStoryEn:
        'Stepping back out onto the lantern-lit market street, Li Min is coordinating dinner and tomorrow’s route. Locate all 5 street landmarks along the evening lane.',
      checklistTitleEn: 'Evening Errands',
      hotspots: [
        {
          id: 'ex-l6-mingtian',
          vocabId: 'l6-mingtian',
          zh: '明天',
          pinyin: 'míngtiān',
          en: 'tomorrow',
          x: 20,
          y: 34,
          isTarget: true,
          landmarkEn: 'Next-Day Notice Board',
          clueEn: 'Check the evening bulletin announcing plans for the day after today.',
          storyNoteEn: 'Time words like 明天 (míngtiān) sit naturally at the start of the sentence or right after the subject.',
          exampleZh: '明天是星期一。',
          examplePinyin: 'Míngtiān shì xīngqīyī.',
          exampleEn: 'Tomorrow is Monday.',
        },
        {
          id: 'ex-l6-chi',
          vocabId: 'l6-chi',
          zh: '吃',
          pinyin: 'chī',
          en: 'to eat',
          x: 48,
          y: 36,
          isTarget: true,
          landmarkEn: 'Street Noodle Stall',
          clueEn: 'Spot the lively food stall where travelers sit down with chopsticks to dine.',
          storyNoteEn: 'Use 吃 (chī) for solid foods like 包子 (bāozi) and 面条儿 (miàntiáor).',
          exampleZh: '我们去那边吃晚饭吧。',
          examplePinyin: 'Wǒmen qù nàbiān chī wǎnfàn ba.',
          exampleEn: 'Let us go over there to eat dinner.',
        },
        {
          id: 'ex-l6-nabian',
          vocabId: 'l6-nabian',
          zh: '那边',
          pinyin: 'nàbiān',
          en: 'over there / that side',
          x: 80,
          y: 38,
          isTarget: true,
          landmarkEn: 'Far Alley Signpost',
          clueEn: 'Check the wooden marker pointing down the distant illuminated lane.',
          storyNoteEn: 'Point clearly with 那边 (nàbiān) when directing a friend toward a nearby stall.',
          exampleZh: '包子在那边！',
          examplePinyin: 'Bāozi zài nàbiān!',
          exampleEn: 'The steamed buns are over there!',
        },
        {
          id: 'ex-l6-qu',
          vocabId: 'l6-qu',
          zh: '去',
          pinyin: 'qù',
          en: 'to go',
          x: 28,
          y: 68,
          isTarget: true,
          landmarkEn: 'Lantern Street Crosswalk',
          clueEn: 'Tap the stone path where shoppers head out toward a destination.',
          storyNoteEn: 'In Mandarin serial verbs, 去 (qù) + place always precedes the purpose action.',
          exampleZh: '明天你去不去超市？',
          examplePinyin: 'Míngtiān nǐ qù bú qù chāoshì?',
          exampleEn: 'Are you going to the supermarket tomorrow?',
        },
        {
          id: 'ex-l6-wanfan',
          vocabId: 'l6-wanfan',
          zh: '晚饭',
          pinyin: 'wǎnfàn',
          en: 'dinner / supper',
          x: 66,
          y: 70,
          isTarget: true,
          landmarkEn: 'Evening Lantern Table',
          clueEn: 'Inspect the warm street-side dining table set for the evening meal.',
          storyNoteEn: 'Evening lanterns cast a warm glow as neighbors gather for 晚饭 (wǎnfàn).',
          exampleZh: '你晚饭想吃什么？',
          examplePinyin: 'Nǐ wǎnfàn xiǎng chī shénme?',
          exampleEn: 'What do you want to eat for dinner?',
        },
      ],
    },
    {
      id: 'l6-teahouse-explore',
      titleZh: '茶楼灯市',
      titlePinyin: 'Chálóu dēngshì',
      titleEn: 'Dusk Lantern Square',
      bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      missionZh: '在茶楼灯市找出手机、电话、号、哪儿和想',
      missionPinyin: 'Zài chálóu dēngshì zhǎochū shǒujī, diànhuà, hào, nǎr hé xiǎng',
      missionEn: 'Explore the dusk square to gather phone numbers, directions, and polite plans.',
      briefingTitleZh: '茶楼灯市联络清单',
      briefingTitlePinyin: 'Chálóu dēngshì liánluò qīngdān',
      briefingTitleEn: 'Gather Phone & Direction Clues at Dusk Square',
      briefingStoryEn:
        'Before parting ways by the teahouse bridge, friends exchange mobile numbers and ask where to meet next. Collect all 5 communication and direction terms in the square.',
      checklistTitleEn: 'Square Checklist',
      hotspots: [
        {
          id: 'ex-l6-xiang',
          vocabId: 'l6-xiang',
          zh: '想',
          pinyin: 'xiǎng',
          en: 'to want to / would like to / to miss',
          x: 20,
          y: 32,
          isTarget: true,
          landmarkEn: 'Upper Window Wish Lantern',
          clueEn: 'Inspect the glowing upper window where guests reflect on what they would like to do.',
          storyNoteEn: '想 (xiǎng) expresses polite wishes or plans smoothly before any action verb.',
          exampleZh: '我想去朋友家吃晚饭。',
          examplePinyin: 'Wǒ xiǎng qù péngyou jiā chī wǎnfàn.',
          exampleEn: 'I would like to go to my friend’s home for dinner.',
        },
        {
          id: 'ex-l6-shouji',
          vocabId: 'l6-shouji',
          zh: '手机',
          pinyin: 'shǒujī',
          en: 'mobile phone',
          x: 48,
          y: 30,
          isTarget: true,
          landmarkEn: 'Messenger Lantern Post',
          clueEn: 'Look by the central lantern where friends check handheld phones to share numbers.',
          storyNoteEn: 'Ask with 多少 (duōshao): 你的手机号是多少？ (Nǐ de shǒujī hào shì duōshao?, What is your mobile number?)',
          exampleZh: '你的手机号是多少？',
          examplePinyin: 'Nǐ de shǒujī hào shì duōshao?',
          exampleEn: 'What is your mobile phone number?',
        },
        {
          id: 'ex-l6-dianhua',
          vocabId: 'l6-dianhua',
          zh: '电话',
          pinyin: 'diànhuà',
          en: 'telephone / phone call',
          x: 78,
          y: 34,
          isTarget: true,
          landmarkEn: 'Teahouse Call Kiosk',
          clueEn: 'Spot the quiet wooden kiosk beside the teahouse used for voice calls.',
          storyNoteEn: '电 (diàn, electric) + 话 (huà, speech) forms 电话 (diànhuà, telephone).',
          exampleZh: '这是我的电话号码。',
          examplePinyin: 'Zhè shì wǒ de diànhuà hàomǎ.',
          exampleEn: 'This is my telephone number.',
        },
        {
          id: 'ex-l6-nar',
          vocabId: 'l6-nar',
          zh: '哪儿',
          pinyin: 'nǎr',
          en: 'where',
          x: 30,
          y: 66,
          isTarget: true,
          landmarkEn: 'Crossroads Compass Pillar',
          clueEn: 'Find the 3rd-tone question signpost travelers consult to ask which destination.',
          storyNoteEn: 'Listen closely for tone: 哪儿 (nǎr, 3rd tone) = where; 那儿 (nàr, 4th tone) = there.',
          exampleZh: '明天你想去哪儿？',
          examplePinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
          exampleEn: 'Where would you like to go tomorrow?',
        },
        {
          id: 'ex-l6-haonum',
          vocabId: 'l6-haonum',
          zh: '号',
          pinyin: 'hào',
          en: 'number (phone, room, date)',
          x: 68,
          y: 68,
          isTarget: true,
          landmarkEn: 'Carved Digit Plaque',
          clueEn: 'Check the numbered plaque reminding callers to read “1” aloud as 幺 (yāo).',
          storyNoteEn: 'In phone and room numbers, digit 1 is spoken 幺 (yāo) so it is never confused with 7, 七 (qī).',
          exampleZh: '他的手机号是一三八……',
          examplePinyin: 'Tā de shǒujī hào shì yāo sān bā...',
          exampleEn: 'His mobile number is 1-3-8...',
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
      hintEn: 'Chinese dates always place the month — 月 (yuè) before the day — 号 (hào). Ten is 十 (shí).',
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
      hintEn: 'Locate the 5th month — 五月 (wǔ yuè) first, then find twenty — 二十 (èrshí) on the date grid.',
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
      hintEn: 'In Chinese phone numbers, 幺 (yāo) replaces 一 (yī) so it is never confused with 七 (qī, 7); 零 (líng) is 0.',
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
      hintEn: 'Watch the middle digits: 九 (jiǔ) is 9, 零 (líng) is 0, and every 幺 (yāo) is 1.',
      targetDigits: '1391012',
      spokenDisplayZh: '幺三九 · 幺零幺二',
      spokenDisplayPinyin: 'yāo sān jiǔ · yāo líng yāo èr',
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Branching Dialogue Roleplay Scenarios & Scoring                            */
/* -------------------------------------------------------------------------- */

export interface RoleplayChoice {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  appropriate: boolean;
  intentLabel: string;
  feedback: string;
  grammarHighlight: string;
  npcReplyZh: string;
  npcReplyPinyin: string;
  npcReplyEn: string;
  nextNodeId: string | null;
}

export interface RoleplayNode {
  id: string;
  speakerKey: 'a' | 'b';
  speakerZh: string;
  speakerPinyin: string;
  speakerEn: string;
  speakerRole: string;
  situationEn: string;
  zh: string;
  pinyin: string;
  en: string;
  hintGoalEn: string;
  hintPatternZh: string;
  hintPatternPinyin: string;
  choices: RoleplayChoice[];
}

export interface RoleplayScenario {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  settingEn: string;
  playerRoleEn: string;
  partnerKey: 'a' | 'b';
  contextSummaryEn: string;
  startNodeId: string;
  turnsPerPath: number;
  nodes: RoleplayNode[];
}

export const ROLEPLAY_MAX_SCORE = 100;
export const ROLEPLAY_MISTAKE_PENALTY = 10;
export const ROLEPLAY_HINT_PENALTY = 6;
export const ROLEPLAY_MAX_HINTS = 4;

export function computeRoleplayScore(
  completedTurns: number,
  totalTurns: number,
  mistakes: number,
  hintsUsed: number
): number {
  if (totalTurns <= 0 || completedTurns <= 0) return 0;
  const ratio = Math.min(1, completedTurns / totalTurns);
  const base = Math.round(ratio * ROLEPLAY_MAX_SCORE);
  const raw =
    base -
    Math.max(0, mistakes) * ROLEPLAY_MISTAKE_PENALTY -
    Math.max(0, hintsUsed) * ROLEPLAY_HINT_PENALTY;
  return Math.max(15, Math.min(ROLEPLAY_MAX_SCORE, raw));
}

export const ROLEPLAY_SCENARIOS: Record<'lesson-5' | 'lesson-6', RoleplayScenario[]> = {
  'lesson-5': [
    {
      id: 'l5-rp-calendar',
      lessonId: 'lesson-5',
      titleZh: '静院问日',
      titlePinyin: 'Jìngyuàn wèn rì',
      titleEn: 'Courtyard Calendar & Day Off',
      settingEn: 'Afternoon Tea Table · Courtyard of Rest',
      playerRoleEn: 'Visiting Neighbor',
      partnerKey: 'a',
      contextSummaryEn:
        'Chat with courtyard scholar Mr. Lin about today’s date, the day of the week, and how you plan to enjoy your rest day.',
      startNodeId: 'l5-c1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l5-c1-n1',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Mr. Lin looks up at the red wall calendar and greets you warmly.',
          zh: '你好！请问，今天几月几号？',
          pinyin: 'Nǐ hǎo! Qǐngwèn, jīntiān jǐ yuè jǐ hào?',
          en: 'Hello! May I ask, what is the date today?',
          hintGoalEn: 'State today’s date moving from largest unit — month, 月 (yuè) to smallest unit — day, 号 (hào) or 日 (rì).',
          hintPatternZh: '今天 + [Month] 月 + [Day] 号 / 日。',
          hintPatternPinyin: 'Jīntiān + [Month] yuè + [Day] hào / rì.',
          choices: [
            {
              id: 'l5-c1-n1-a',
              zh: '今天十月十二号。',
              pinyin: 'Jīntiān shí yuè shí’èr hào.',
              en: 'Today is October 12th.',
              appropriate: true,
              intentLabel: 'Natural spoken date — 号 (hào)',
              feedback:
                'Exact spoken date order! Mandarin always moves from larger unit — 月 (yuè) to smaller unit — 号 (hào).',
              grammarHighlight: 'Month 月 (yuè) → Date 号 (hào) in everyday conversation.',
              npcReplyZh: '啊，十月十二号！时间过得真快。',
              npcReplyPinyin: 'A, shí yuè shí’èr hào! Shíjiān guò de zhēn kuài.',
              npcReplyEn: 'Ah, October 12th! Time passes so quickly.',
              nextNodeId: 'l5-c1-n2-spoken',
            },
            {
              id: 'l5-c1-n1-b',
              zh: '今天是十月十二日。',
              pinyin: 'Jīntiān shì shí yuè shí’èr rì.',
              en: 'Today is October 12th (formal register).',
              appropriate: true,
              intentLabel: 'Formal date register — 日 (rì)',
              feedback:
                'Very accurate! 日 (rì) is the formal or written counterpart to spoken 号 (hào) and fits polite speech well.',
              grammarHighlight: 'Formal 日 (rì) vs. conversational 号 (hào), both after 月 (yuè).',
              npcReplyZh: '谢谢！十月十二日也是个好日子。',
              npcReplyPinyin: 'Xièxie! Shí yuè shí’èr rì yě shì gè hǎo rìzi.',
              npcReplyEn: 'Thank you! October 12th is also a lovely date.',
              nextNodeId: 'l5-c1-n2-formal',
            },
            {
              id: 'l5-c1-n1-c',
              zh: '今天十二号十月。',
              pinyin: 'Jīntiān shí’èr hào shí yuè.',
              en: 'Today is 12th October (reversed unit order).',
              appropriate: false,
              intentLabel: 'Reversed English order',
              feedback:
                'In Chinese, dates never put day before month — always say month 月 (yuè) first, then day 号 (hào): 今天十月十二号 (Jīntiān shí yuè shí’èr hào).',
              grammarHighlight: 'Large → Small: 十月 (shí yuè, month) must come before 十二号 (shí’èr hào, day).',
              npcReplyZh: '别忘了，我们先说“月”，再说“号”哦。',
              npcReplyPinyin: 'Bié wàng le, wǒmen xiān shuō “yuè”, zài shuō “hào” o.',
              npcReplyEn: 'Don’t forget, we say the month first and then the day.',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-c1-n2-spoken',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Mr. Lin pours two cups of tea and asks about your schedule today.',
          zh: '今天星期几？你工作吗？',
          pinyin: 'Jīntiān xīngqī jǐ? Nǐ gōngzuò ma?',
          en: 'What day of the week is today? Are you working?',
          hintGoalEn: 'Tell Mr. Lin that today is Sunday — using 日 (rì) or 天 (tiān) and that you are resting — 休息 (xiūxi).',
          hintPatternZh: '今天星期日 / 星期天，我休息。',
          hintPatternPinyin: 'Jīntiān xīngqīrì / xīngqītiān, wǒ xiūxi.',
          choices: [
            {
              id: 'l5-c1-n2s-a',
              zh: '今天星期天，我不工作，我休息。',
              pinyin: 'Jīntiān xīngqītiān, wǒ bù gōngzuò, wǒ xiūxi.',
              en: 'Today is Sunday; I am not working, I am resting.',
              appropriate: true,
              intentLabel: 'Conversational Sunday — 星期天 (xīngqītiān)',
              feedback:
                'Natural and complete! 星期天 (xīngqītiān) is warm and idiomatic in everyday conversation.',
              grammarHighlight: 'Sunday uses 星期天 (xīngqītiān) or 星期日 (xīngqīrì), never *星期七 (*xīngqī qī).',
              npcReplyZh: '太好了！星期天应该好好休息。',
              npcReplyPinyin: 'Tài hǎo le! Xīngqītiān yīnggāi hǎohāo xiūxi.',
              npcReplyEn: 'Wonderful! On Sunday you should rest well.',
              nextNodeId: 'l5-c1-n3',
            },
            {
              id: 'l5-c1-n2s-b',
              zh: '今天星期日，我休息。',
              pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
              en: 'Today is Sunday, I am taking the day off.',
              appropriate: true,
              intentLabel: 'Concise Sunday — 星期日 (xīngqīrì)',
              feedback:
                'Spot on! Both 星期日 (xīngqīrì) and 星期天 (xīngqītiān) are accurate ways to say Sunday.',
              grammarHighlight: '休息 (xiūxi) acts directly as the predicate verb “to take a break / rest.”',
              npcReplyZh: '我也休息，请坐下来喝茶吧！',
              npcReplyPinyin: 'Wǒ yě xiūxi, qǐng zuò xiàlái hē chá ba!',
              npcReplyEn: 'I am resting too — please sit down and drink tea!',
              nextNodeId: 'l5-c1-n3',
            },
            {
              id: 'l5-c1-n2s-c',
              zh: '今天星期七，我休息。',
              pinyin: 'Jīntiān xīngqī qī, wǒ xiūxi.',
              en: 'Today is week-seven, I rest.',
              appropriate: false,
              intentLabel: 'Incorrect number for Sunday',
              feedback:
                'Sunday is the one exception in Mandarin weekdays: never say *星期七 (*xīngqī qī). Always use 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
              grammarHighlight: '星期一 (xīngqīyī) to 星期六 (xīngqīliù) use numbers 1–6; Sunday uses 日 (rì) or 天 (tiān).',
              npcReplyZh: '哈哈，不说“星期七”，我们说“星期日”或者“星期天”。',
              npcReplyPinyin: 'Hāhā, bù shuō “xīngqī qī”, wǒmen shuō “xīngqīrì” huòzhě “xīngqītiān”.',
              npcReplyEn: 'Haha, we don’t say “week-seven” — we say xīngqīrì or xīngqītiān.',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-c1-n2-formal',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Following your polite tone, Mr. Lin asks which day of the week it is.',
          zh: '那今天是星期几？您今天休息吗？',
          pinyin: 'Nà jīntiān shì xīngqī jǐ? Nín jīntiān xiūxi ma?',
          en: 'Then what day of the week is today? Are you resting today?',
          hintGoalEn: 'Confirm Sunday using 星期日 (xīngqīrì) or 星期天 (xīngqītiān) and say you are resting.',
          hintPatternZh: '今天是星期日，我休息。',
          hintPatternPinyin: 'Jīntiān shì xīngqīrì, wǒ xiūxi.',
          choices: [
            {
              id: 'l5-c1-n2f-a',
              zh: '今天是星期日，我不工作，我休息。',
              pinyin: 'Jīntiān shì xīngqīrì, wǒ bù gōngzuò, wǒ xiūxi.',
              en: 'Today is Sunday; I am not working and I am resting.',
              appropriate: true,
              intentLabel: 'Matches polite register',
              feedback:
                'Graceful reply! Using 星期日 (xīngqīrì) keeps your tone consistent and respectful.',
              grammarHighlight: 'Negate 工作 (gōngzuò) with 不 (bù): 我不工作 (wǒ bù gōngzuò).',
              npcReplyZh: '星期日不工作真好，我们慢慢聊！',
              npcReplyPinyin: 'Xīngqīrì bù gōngzuò zhēn hǎo, wǒmen mànman liáo!',
              npcReplyEn: 'Not working on Sunday is wonderful — let us chat leisurely!',
              nextNodeId: 'l5-c1-n3',
            },
            {
              id: 'l5-c1-n2f-b',
              zh: '今天星期天，我休息。',
              pinyin: 'Jīntiān xīngqītiān, wǒ xiūxi.',
              en: 'Today is Sunday, I am resting.',
              appropriate: true,
              intentLabel: 'Warm conversational reply',
              feedback:
                'Friendly and completely grammatical! Switching to 星期天 (xīngqītiān) softens the conversation.',
              grammarHighlight: '星期天 (xīngqītiān) = Sunday in everyday speech.',
              npcReplyZh: '星期天在院子里喝茶最舒服了！',
              npcReplyPinyin: 'Xīngqītiān zài yuànzi lǐ hē chá zuì shūfu le!',
              npcReplyEn: 'Drinking tea in the courtyard on Sunday is the most relaxing!',
              nextNodeId: 'l5-c1-n3',
            },
            {
              id: 'l5-c1-n2f-c',
              zh: '今天是星期七。',
              pinyin: 'Jīntiān shì xīngqī qī.',
              en: 'Today is week-seven.',
              appropriate: false,
              intentLabel: 'Incorrect Sunday form',
              feedback:
                'Remember: *星期七 (*xīngqī qī) does not exist in Mandarin. Say 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
              grammarHighlight: 'Sunday = 星期日 (xīngqīrì) / 星期天 (xīngqītiān).',
              npcReplyZh: '应该是“星期日”或者“星期天”哦！',
              npcReplyPinyin: 'Yīnggāi shì “xīngqīrì” huòzhě “xīngqītiān” o!',
              npcReplyEn: 'It should be xīngqīrì or xīngqītiān!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-c1-n3',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'With the whole day free, Mr. Lin asks how you want to spend your afternoon.',
          zh: '今天休息，你想做什么？',
          pinyin: 'Jīntiān xiūxi, nǐ xiǎng zuò shénme?',
          en: 'Since you are off today, what would you like to do?',
          hintGoalEn: 'Share a realistic rest-day plan using 想 (xiǎng, would like to) + 休息 (xiūxi) / 喝茶 (hē chá) / 做菜 (zuò cài).',
          hintPatternZh: '我想……休息 / 做一些菜。',
          hintPatternPinyin: 'Wǒ xiǎng ... xiūxi / zuò yìxiē cài.',
          choices: [
            {
              id: 'l5-c1-n3-a',
              zh: '我想在家休息，喝茶。',
              pinyin: 'Wǒ xiǎng zài jiā xiūxi, hē chá.',
              en: 'I want to rest at home and drink tea.',
              appropriate: true,
              intentLabel: 'Quiet relaxation plan',
              feedback:
                'Calm and natural! Location 在家 (zài jiā, at home) sits neatly before the actions 休息 (xiūxi), 喝茶 (hē chá).',
              grammarHighlight: '在 (zài) + Place + Action: 在家休息 (zài jiā xiūxi, rest at home).',
              npcReplyZh: '好主意！那我给你倒一杯热茶吧。',
              npcReplyPinyin: 'Hǎo zhǔyi! Nà wǒ gěi nǐ dào yì bēi rè chá ba.',
              npcReplyEn: 'Great idea! Let me pour you a cup of hot tea.',
              nextNodeId: null,
            },
            {
              id: 'l5-c1-n3-b',
              zh: '我想做饭，也做一些菜。',
              pinyin: 'Wǒ xiǎng zuò fàn, yě zuò yìxiē cài.',
              en: 'I want to cook a meal and also make some dishes.',
              appropriate: true,
              intentLabel: 'Cooking plan',
              feedback:
                'Great transition to cooking! Using 也 (yě, also) links two Lesson 5 activities smoothly.',
              grammarHighlight: '也 (yě) always comes right before the verb phrase: 也做一些菜 (yě zuò yìxiē cài).',
              npcReplyZh: '太棒了！王师傅就在厨房里，你可以去看看！',
              npcReplyPinyin: 'Tài bàng le! Wáng shīfu jiù zài chúfáng lǐ, nǐ kěyǐ qù kànkan!',
              npcReplyEn: 'Awesome! Master Wang is right in the kitchen — you can go take a look!',
              nextNodeId: null,
            },
            {
              id: 'l5-c1-n3-c',
              zh: '我想星期休息。',
              pinyin: 'Wǒ xiǎng xīngqī xiūxi.',
              en: 'I want week rest (missing day / grammar error).',
              appropriate: false,
              intentLabel: 'Incomplete weekday noun',
              feedback:
                '星期 (xīngqī) alone means “week.” Pair it with a specific day like 星期天 (xīngqītiān, Sunday) or say 在家休息 (zài jiā xiūxi, rest at home).',
              grammarHighlight: 'Use 星期天 (xīngqītiān)/星期日 (xīngqīrì) for Sunday, or 在家休息 (zài jiā xiūxi) for “rest at home.”',
              npcReplyZh: '可以说“我想在家休息”或者“我想做饭”！',
              npcReplyPinyin: 'Kěyǐ shuō “wǒ xiǎng zài jiā xiūxi” huòzhě “wǒ xiǎng zuò fàn”!',
              npcReplyEn: 'You can say “I want to rest at home” or “I want to cook”!',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'l5-rp-kitchen',
      lessonId: 'lesson-5',
      titleZh: '食坊学厨',
      titlePinyin: 'Shífāng xuéchú',
      titleEn: 'Cooking in the Kitchen',
      settingEn: 'Golden Lantern Kitchen · Prep Counter',
      playerRoleEn: 'Kitchen Guest',
      partnerKey: 'b',
      contextSummaryEn:
        'Talk with Master Wang about your cooking abilities using 会 (huì) / 不会 (bú huì) and decide whether to prepare dumplings, noodles, or Chinese dishes.',
      startNodeId: 'l5-k1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l5-k1-n1',
          speakerKey: 'b',
          speakerZh: '王师傅',
          speakerPinyin: 'Wáng shīfu',
          speakerEn: 'Master Wang',
          speakerRole: 'Kitchen Master',
          situationEn: 'Master Wang is rolling dough at the kitchen counter and smiles as you step inside.',
          zh: '欢迎！你会做饭吗？',
          pinyin: 'Huānyíng! Nǐ huì zuò fàn ma?',
          en: 'Welcome! Do you know how to cook?',
          hintGoalEn: 'Answer honestly using 会 (huì, know how to) or 不会 (bú huì, do not know how to yet) right before 做饭 (zuò fàn).',
          hintPatternZh: '我会做…… / 我不会做饭，我想学……。',
          hintPatternPinyin: 'Wǒ huì zuò ... / Wǒ bú huì zuò fàn, wǒ xiǎng xué ...',
          choices: [
            {
              id: 'l5-k1-n1-a',
              zh: '我会做饭，也会做面条儿。',
              pinyin: 'Wǒ huì zuò fàn, yě huì zuò miàntiáor.',
              en: 'I know how to cook, and I can also make noodles.',
              appropriate: true,
              intentLabel: 'Confident cook branch',
              feedback:
                'Smooth and idiomatic! Placing 会 (huì) before 做饭 (zuò fàn) and 面条儿 (miàntiáor) expresses learned culinary skills.',
              grammarHighlight: 'Subject + 会 (huì) + Verb + Object; 也 (yě) links a second ability.',
              npcReplyZh: '真不错！会做面条儿很厉害！',
              npcReplyPinyin: 'Zhēn búcuò! Huì zuò miàntiáor hěn lìhai!',
              npcReplyEn: 'Very nice! Knowing how to make noodles is impressive!',
              nextNodeId: 'l5-k1-n2-skilled',
            },
            {
              id: 'l5-k1-n1-b',
              zh: '我不会做饭，我想学做饺子。',
              pinyin: 'Wǒ bú huì zuò fàn, wǒ xiǎng xué zuò jiǎozi.',
              en: 'I cannot cook yet; I want to learn to make dumplings.',
              appropriate: true,
              intentLabel: 'Learner branch',
              feedback:
                'Clear and polite! Remember 不 (bù) shifts to 2nd tone bú before 4th-tone 会 (huì): 不会 (bú huì).',
              grammarHighlight: 'Negate 会 (huì) with 不 (bù) → 不会 (bú huì) right before the verb.',
              npcReplyZh: '没关系！今天我休息，我可以教你！',
              npcReplyPinyin: 'Méi guānxi! Jīntiān wǒ xiūxi, wǒ kěyǐ jiāo nǐ!',
              npcReplyEn: 'No problem! I am off today, so I can teach you!',
              nextNodeId: 'l5-k1-n2-beginner',
            },
            {
              id: 'l5-k1-n1-c',
              zh: '我不做饭会。',
              pinyin: 'Wǒ bù zuò fàn huì.',
              en: 'I not cook can (misplaced modal verb).',
              appropriate: false,
              intentLabel: 'Modal verb order error',
              feedback:
                'In Mandarin, modal verbs like 会 (huì) / 不会 (bú huì) always precede the main verb: say 我不会做饭 (Wǒ bú huì zuò fàn) or 我会做饭 (Wǒ huì zuò fàn).',
              grammarHighlight: 'Word order: Subject + 会 (huì) / 不会 (bú huì) + 做饭 (zuò fàn).',
              npcReplyZh: '“会”要放在动词前面：我会做饭，或者我不会做饭。',
              npcReplyPinyin: '“Huì” yào fàng zài dòngcí qiánmiàn: wǒ huì zuò fàn, huòzhě wǒ bú huì zuò fàn.',
              npcReplyEn: 'Huì goes before the verb: “I can cook” or “I cannot cook.”',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-k1-n2-skilled',
          speakerKey: 'b',
          speakerZh: '王师傅',
          speakerPinyin: 'Wáng shīfu',
          speakerEn: 'Master Wang',
          speakerRole: 'Kitchen Master',
          situationEn: 'Impressed by your cooking experience, Master Wang gestures toward the prep board.',
          zh: '今天我也做一些中国菜。你想做什么？',
          pinyin: 'Jīntiān wǒ yě zuò yìxiē Zhōngguó cài. Nǐ xiǎng zuò shénme?',
          en: 'Today I am also cooking some Chinese dishes. What would you like to make?',
          hintGoalEn: 'Suggest making dumplings — 饺子 (jiǎozi) or some dishes — 一些菜 (yìxiē cài) together.',
          hintPatternZh: '我想做饺子 / 我做一些菜。',
          hintPatternPinyin: 'Wǒ xiǎng zuò jiǎozi / Wǒ zuò yìxiē cài.',
          choices: [
            {
              id: 'l5-k1-n2s-a',
              zh: '今天我想做饺子，也做一些菜。',
              pinyin: 'Jīntiān wǒ xiǎng zuò jiǎozi, yě zuò yìxiē cài.',
              en: 'Today I want to make dumplings and also cook some dishes.',
              appropriate: true,
              intentLabel: 'Dumplings & dishes',
              feedback:
                'Great combination of 做饺子 (zuò jiǎozi) and 一些菜 (yìxiē cài) — note 一 (yī) → 一些 (yìxiē) tone sandhi!',
              grammarHighlight: '一些 (yìxiē) directly precedes nouns for an open quantity.',
              npcReplyZh: '太好了，我们一起包饺子、炒菜！',
              npcReplyPinyin: 'Tài hǎo le, wǒmen yìqǐ bāo jiǎozi, chǎo cài!',
              npcReplyEn: 'Wonderful — let us wrap dumplings and stir-fry dishes together!',
              nextNodeId: 'l5-k1-n3',
            },
            {
              id: 'l5-k1-n2s-b',
              zh: '我做面条儿，你做一些中国菜吧！',
              pinyin: 'Wǒ zuò miàntiáor, nǐ zuò yìxiē Zhōngguó cài ba!',
              en: 'I will make noodles, and you make some Chinese dishes!',
              appropriate: true,
              intentLabel: 'Team cooking plan',
              feedback:
                'Warm teamwork! Dividing dishes naturally uses 吧 (ba) for friendly suggestions.',
              grammarHighlight: 'Sentence-final 吧 (ba) softens a suggestion (“let’s / how about”).',
              npcReplyZh: '没问题！面条儿配中国菜最棒了！',
              npcReplyPinyin: 'Méi wèntí! Miàntiáor pèi Zhōngguó cài zuì bàng le!',
              npcReplyEn: 'No problem! Noodles paired with Chinese dishes are the best!',
              nextNodeId: 'l5-k1-n3',
            },
            {
              id: 'l5-k1-n2s-c',
              zh: '今天我想做星期日。',
              pinyin: 'Jīntiān wǒ xiǎng zuò xīngqīrì.',
              en: 'Today I want to make Sunday (category mismatch).',
              appropriate: false,
              intentLabel: 'Noun mismatch',
              feedback:
                '做 (zuò) pairs with foods or activities like 做饺子 (zuò jiǎozi, make dumplings) or 做菜 (zuò cài, cook dishes), not a calendar day.',
              grammarHighlight: 'Use 做 (zuò) + food/meal: 做饭 (zuò fàn) / 做饺子 (zuò jiǎozi) / 做面条儿 (zuò miàntiáor) / 做菜 (zuò cài).',
              npcReplyZh: '哈哈，做“饺子”或者做“菜”，不说做“星期日”哦！',
              npcReplyPinyin: 'Hāhā, zuò “jiǎozi” huòzhě zuò “cài”, bù shuō zuò “xīngqīrì” o!',
              npcReplyEn: 'Haha, we make dumplings or dishes, not “Sunday”!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-k1-n2-beginner',
          speakerKey: 'b',
          speakerZh: '王师傅',
          speakerPinyin: 'Wáng shīfu',
          speakerEn: 'Master Wang',
          speakerRole: 'Kitchen Master',
          situationEn: 'Master Wang kindly sets out fresh bowls and asks what you enjoy eating.',
          zh: '别担心，学做菜很有意思！你喜欢吃饺子还是面条儿？',
          pinyin: 'Bié dānxīn, xué zuò cài hěn yǒuyìsi! Nǐ xǐhuan chī jiǎozi háishi miàntiáor?',
          en: 'Don’t worry, learning to cook is fun! Do you prefer eating dumplings or noodles?',
          hintGoalEn: 'Tell Master Wang whether you like eating dumplings or noodles using 吃 (chī, to eat).',
          hintPatternZh: '我喜欢吃饺子 / 面条儿。',
          hintPatternPinyin: 'Wǒ xǐhuan chī jiǎozi / miàntiáor.',
          choices: [
            {
              id: 'l5-k1-n2b-a',
              zh: '我喜欢吃饺子，也喜欢吃一些中国菜。',
              pinyin: 'Wǒ xǐhuan chī jiǎozi, yě xǐhuan chī yìxiē Zhōngguó cài.',
              en: 'I like eating dumplings, and I also like eating some Chinese dishes.',
              appropriate: true,
              intentLabel: 'Prefers dumplings',
              feedback:
                'Perfect verb choice! Solid foods like 饺子 (jiǎozi) and 菜 (cài) always take 吃 (chī).',
              grammarHighlight: '吃 (chī) for food; 喝 (hē) only for beverages like tea or milk.',
              npcReplyZh: '好！那我们先学做饺子，再做一些菜！',
              npcReplyPinyin: 'Hǎo! Nà wǒmen xiān xué zuò jiǎozi, zài zuò yìxiē cài!',
              npcReplyEn: 'Great! Then let us learn dumplings first, then make some dishes!',
              nextNodeId: 'l5-k1-n3',
            },
            {
              id: 'l5-k1-n2b-b',
              zh: '我喜欢吃面条儿。',
              pinyin: 'Wǒ xǐhuan chī miàntiáor.',
              en: 'I like eating noodles.',
              appropriate: true,
              intentLabel: 'Prefers noodles',
              feedback:
                'Natural and crisp! Notice the 儿 (ér) retroflex ending on 面条儿 (miàntiáor).',
              grammarHighlight: '面条儿 (miàntiáor) takes 吃 (chī), just like dumplings.',
              npcReplyZh: '好啊！我教你做手擀面条儿！',
              npcReplyPinyin: 'Hǎo a! Wǒ jiāo nǐ zuò shǒugǎn miàntiáor!',
              npcReplyEn: 'Sounds good! I will teach you how to make hand-rolled noodles!',
              nextNodeId: 'l5-k1-n3',
            },
            {
              id: 'l5-k1-n2b-c',
              zh: '我喜欢喝饺子。',
              pinyin: 'Wǒ xǐhuan hē jiǎozi.',
              en: 'I like drinking dumplings.',
              appropriate: false,
              intentLabel: 'Wrong verb (drink vs eat)',
              feedback:
                'Use 吃 (chī, to eat) for dumplings and noodles, not 喝 (hē, to drink): say 我喜欢吃饺子 (Wǒ xǐhuan chī jiǎozi).',
              grammarHighlight: '吃 (chī) = eat solid food; 喝 (hē) = drink liquids.',
              npcReplyZh: '饺子要用“吃”，不用“喝”哦！',
              npcReplyPinyin: 'Jiǎozi yào yòng “chī”, bú yòng “hē” o!',
              npcReplyEn: 'For dumplings we say chī (eat), not hē (drink)!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-k1-n3',
          speakerKey: 'b',
          speakerZh: '王师傅',
          speakerPinyin: 'Wáng shīfu',
          speakerEn: 'Master Wang',
          speakerRole: 'Kitchen Master',
          situationEn: 'Steaming bowls and plates arrive at the table.',
          zh: '好啦！这些中国菜都做好了，请尝尝吧！',
          pinyin: 'Hǎo la! Zhèxiē Zhōngguó cài dōu zuò hǎo le, qǐng chángchang ba!',
          en: 'All set! These Chinese dishes are all ready — please have a taste!',
          hintGoalEn: 'Thank Master Wang and praise his cooking using 很会做饭 (hěn huì zuò fàn) or 很好吃 (hěn hǎochī).',
          hintPatternZh: '谢谢！这些菜很好吃，你很会做饭！',
          hintPatternPinyin: 'Xièxie! Zhèxiē cài hěn hǎochī, nǐ hěn huì zuò fàn!',
          choices: [
            {
              id: 'l5-k1-n3-a',
              zh: '谢谢王师傅！这些菜很好吃，你很会做饭！',
              pinyin: 'Xièxie Wáng shīfu! Zhèxiē cài hěn hǎochī, nǐ hěn huì zuò fàn!',
              en: 'Thank you, Master Wang! These dishes are delicious — you are great at cooking!',
              appropriate: true,
              intentLabel: 'Warm compliment',
              feedback:
                'Heartfelt and natural! 很会做饭 (hěn huì zuò fàn) uses 很 (hěn) before 会 (huì) to praise high skill.',
              grammarHighlight: '很 (hěn) + 会 (huì) + Verb praises skillfulness (“very good at doing...”).',
              npcReplyZh: '谢谢夸奖！星期天常来做饭休息吧！',
              npcReplyPinyin: 'Xièxie kuājiǎng! Xīngqītiān cháng lái zuò fàn xiūxi ba!',
              npcReplyEn: 'Thank you for the compliment! Come cook and relax often on Sundays!',
              nextNodeId: null,
            },
            {
              id: 'l5-k1-n3-b',
              zh: '真好吃！我现在也会做一些菜了！',
              pinyin: 'Zhēn hǎochī! Wǒ xiànzài yě huì zuò yìxiē cài le!',
              en: 'So delicious! Now I can make a few dishes too!',
              appropriate: true,
              intentLabel: 'Shares newfound skill',
              feedback:
                'Wonderful! Combining 会 (huì) with 一些菜 (yìxiē cài) shows true mastery of Lesson 5.',
              grammarHighlight: '一些菜 (yìxiē cài) = a few dishes; 了 (le) marks a new learned ability.',
              npcReplyZh: '哈哈，你学得真快！',
              npcReplyPinyin: 'Hāhā, nǐ xué de zhēn kuài!',
              npcReplyEn: 'Haha, you learn so fast!',
              nextNodeId: null,
            },
            {
              id: 'l5-k1-n3-c',
              zh: '谢谢！这些菜很会。',
              pinyin: 'Xièxie! Zhèxiē cài hěn huì.',
              en: 'Thank you! These dishes are very able-to.',
              appropriate: false,
              intentLabel: 'Incomplete predicate after 会 (huì)',
              feedback:
                '会 (huì) is a modal verb meaning “know how to” and requires a verb after it — to praise food, say 很好吃 (hěn hǎochī, very delicious).',
              grammarHighlight: 'Praise food with 很好吃 (hěn hǎochī); praise a cook with 很会做饭 (hěn huì zuò fàn).',
              npcReplyZh: '夸菜要说“很好吃”，夸厨师才说“很会做饭”！',
              npcReplyPinyin: 'Kuā cài yào shuō “hěn hǎochī”, kuā chúshī cái shuō “hěn huì zuò fàn”!',
              npcReplyEn: 'Praise dishes with “delicious,” and praise the chef with “very good at cooking”!',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'l5-rp-plans',
      lessonId: 'lesson-5',
      titleZh: '周末邀约',
      titlePinyin: 'Zhōumò yāoyuē',
      titleEn: 'Planning the Weekend Rest Day',
      settingEn: 'Moon Gate Veranda · Dusk Breeze',
      playerRoleEn: 'Neighbor & Friend',
      partnerKey: 'a',
      contextSummaryEn:
        'Coordinate next weekend’s rest day with Mr. Lin — confirm dates, decide between staying in or visiting the kitchen, and agree on when to meet.',
      startNodeId: 'l5-p1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l5-p1-n1',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Before parting ways, Mr. Lin checks the date for the upcoming weekend.',
          zh: '十月十八号是星期几？你休息吗？',
          pinyin: 'Shí yuè shíbā hào shì xīngqī jǐ? Nǐ xiūxi ma?',
          en: 'What day of the week is October 18th? Are you resting?',
          hintGoalEn: 'Answer with a weekend day — 星期六 (xīngqīliù) or 星期日 (xīngqīrì) / 星期天 (xīngqītiān) and confirm whether you are resting.',
          hintPatternZh: '十月十八号是星期六 / 星期日，我休息。',
          hintPatternPinyin: 'Shí yuè shíbā hào shì xīngqīliù / xīngqīrì, wǒ xiūxi.',
          choices: [
            {
              id: 'l5-p1-n1-a',
              zh: '十月十八号是星期六，我休息。',
              pinyin: 'Shí yuè shíbā hào shì xīngqīliù, wǒ xiūxi.',
              en: 'October 18th is Saturday, and I am resting.',
              appropriate: true,
              intentLabel: 'Saturday rest branch',
              feedback:
                'Exact weekday + rest statement! Notice Saturday is 星期六 (xīngqīliù).',
              grammarHighlight: 'Month + Day + 是 (shì) + Weekday: 十月十八号是星期六 (Shí yuè shíbā hào shì xīngqīliù).',
              npcReplyZh: '星期六我也休息！',
              npcReplyPinyin: 'Xīngqīliù wǒ yě xiūxi!',
              npcReplyEn: 'I am off on Saturday too!',
              nextNodeId: 'l5-p1-n2-sat',
            },
            {
              id: 'l5-p1-n1-b',
              zh: '是星期日，那天我不工作，我休息。',
              pinyin: 'Shì xīngqīrì, nàtiān wǒ bù gōngzuò, wǒ xiūxi.',
              en: 'It is Sunday; I am not working that day, I am resting.',
              appropriate: true,
              intentLabel: 'Sunday rest branch',
              feedback:
                'Clear and complete! Combining 不工作 (bù gōngzuò) and 休息 (xiūxi) reinforces your free schedule.',
              grammarHighlight: '星期日 (xīngqīrì) = Sunday.',
              npcReplyZh: '星期日大家都休息，真好！',
              npcReplyPinyin: 'Xīngqīrì dàjiā dōu xiūxi, zhēn hǎo!',
              npcReplyEn: 'Everyone is off on Sunday — how nice!',
              nextNodeId: 'l5-p1-n2-sun',
            },
            {
              id: 'l5-p1-n1-c',
              zh: '十八号十月是星期七。',
              pinyin: 'Shíbā hào shí yuè shì xīngqī qī.',
              en: '18th October is week-seven (double error).',
              appropriate: false,
              intentLabel: 'Date order + *星期七 (xīngqī qī) error',
              feedback:
                'Two key Lesson 5 rules: put month before day — 十月十八号 (shí yuè shíbā hào), and say 星期六 (xīngqīliù, Saturday) or 星期日 (xīngqīrì)/星期天 (xīngqītiān, Sunday) — never *星期七 (*xīngqī qī).',
              grammarHighlight: 'Month first — 十月 (shí yuè) + Day — 十八号 (shíbā hào); Sunday = 星期日 (xīngqīrì) / 星期天 (xīngqītiān).',
              npcReplyZh: '要先说“十月十八号”，星期天也不说“星期七”哦。',
              npcReplyPinyin: 'Yào xiān shuō “shí yuè shíbā hào”, xīngqītiān yě bù shuō “xīngqī qī” o.',
              npcReplyEn: 'Say “October 18th” first, and Sunday is never “week-seven.”',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-p1-n2-sat',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Happy that you are both free on Saturday, Mr. Lin suggests making dinner.',
          zh: '星期六我们一起做饭，好吗？你会做什么？',
          pinyin: 'Xīngqīliù wǒmen yìqǐ zuò fàn, hǎo ma? Nǐ huì zuò shénme?',
          en: 'Let us cook together on Saturday, okay? What do you know how to make?',
          hintGoalEn: 'Accept the invitation and mention dumplings, noodles, or some dishes you can make.',
          hintPatternZh: '好啊！我会做饺子 / 面条儿 / 一些菜。',
          hintPatternPinyin: 'Hǎo a! Wǒ huì zuò jiǎozi / miàntiáor / yìxiē cài.',
          choices: [
            {
              id: 'l5-p1-n2s-a',
              zh: '好！我会做饺子，也会做一些中国菜。',
              pinyin: 'Hǎo! Wǒ huì zuò jiǎozi, yě huì zuò yìxiē Zhōngguó cài.',
              en: 'Sounds good! I can make dumplings and also some Chinese dishes.',
              appropriate: true,
              intentLabel: 'Brings dumplings & dishes',
              feedback:
                'Great natural phrasing combining 饺子 (jiǎozi), 一些 (yìxiē), and 中国菜 (Zhōngguó cài)!',
              grammarHighlight: '也 (yě) sits before the second 会 (huì).',
              npcReplyZh: '太棒了，那我准备面条儿和茶！',
              npcReplyPinyin: 'Tài bàng le, nà wǒ zhǔnbèi miàntiáor hé chá!',
              npcReplyEn: 'Awesome — then I will prepare noodles and tea!',
              nextNodeId: 'l5-p1-n3',
            },
            {
              id: 'l5-p1-n2s-b',
              zh: '好啊！我不会做饺子，但是我会做面条儿。',
              pinyin: 'Hǎo a! Wǒ bú huì zuò jiǎozi, dànshì wǒ huì zuò miàntiáor.',
              en: 'Sure! I cannot make dumplings, but I know how to make noodles.',
              appropriate: true,
              intentLabel: 'Offers noodles instead',
              feedback:
                'Very expressive and accurate contrast between 不会 (bú huì) and 会 (huì)!',
              grammarHighlight: 'Contrast skills smoothly with 不会 (bú huì)……，但是 (dànshì)……会 (huì)……',
              npcReplyZh: '没关系，我教你做饺子，你做面条儿！',
              npcReplyPinyin: 'Méi guānxi, wǒ jiāo nǐ zuò jiǎozi, nǐ zuò miàntiáor!',
              npcReplyEn: 'No problem — I will teach you dumplings and you make noodles!',
              nextNodeId: 'l5-p1-n3',
            },
            {
              id: 'l5-p1-n2s-c',
              zh: '我不会做星期六。',
              pinyin: 'Wǒ bú huì zuò xīngqīliù.',
              en: 'I cannot make Saturday.',
              appropriate: false,
              intentLabel: 'Wrong object after 做 (zuò)',
              feedback:
                '做 (zuò) means “to make/do” and pairs with meals or dishes like 做饭 (zuò fàn) or 做饺子 (zuò jiǎozi), not a weekday.',
              grammarHighlight: 'Pair 做 (zuò) with food/dishes: 做饭 (zuò fàn), 做菜 (zuò cài), 做饺子 (zuò jiǎozi), 做面条儿 (zuò miàntiáor).',
              npcReplyZh: '应该说“我会做饭”或者“我会做面条儿”哦。',
              npcReplyPinyin: 'Yīnggāi shuō “wǒ huì zuò fàn” huòzhě “wǒ huì zuò miàntiáor” o.',
              npcReplyEn: 'You should say “I can cook” or “I can make noodles.”',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-p1-n2-sun',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'With everyone free on Sunday, Mr. Lin asks about your meal plans.',
          zh: '星期天你想在家休息，还是去食坊吃面条儿？',
          pinyin: 'Xīngqītiān nǐ xiǎng zài jiā xiūxi, háishi qù Shífāng chī miàntiáor?',
          en: 'On Sunday would you like to rest at home, or go to the Kitchen to eat noodles?',
          hintGoalEn: 'Pick an option using 休息 (xiūxi), 吃面条儿 (chī miàntiáor), or 做饺子 (zuò jiǎozi).',
          hintPatternZh: '我想……休息 / 吃面条儿 / 做饺子。',
          hintPatternPinyin: 'Wǒ xiǎng ... xiūxi / chī miàntiáor / zuò jiǎozi.',
          choices: [
            {
              id: 'l5-p1-n2u-a',
              zh: '我想先在家休息，晚上去吃面条儿和饺子。',
              pinyin: 'Wǒ xiǎng xiān zài jiā xiūxi, wǎnshang qù chī miàntiáor hé jiǎozi.',
              en: 'I want to rest at home first, then go eat noodles and dumplings in the evening.',
              appropriate: true,
              intentLabel: 'Rest then dine',
              feedback:
                'Wonderful sequencing! Using 先 (xiān)…… (first) gives a natural rhythm to your day off.',
              grammarHighlight: '在家休息 (zài jiā xiūxi, rest at home) + 吃面条儿 (chī miàntiáor, eat noodles).',
              npcReplyZh: '好主意！我晚上也在食坊等你。',
              npcReplyPinyin: 'Hǎo zhǔyi! Wǒ wǎnshang yě zài Shífāng děng nǐ.',
              npcReplyEn: 'Great idea! I will also wait for you at the Kitchen in the evening.',
              nextNodeId: 'l5-p1-n3',
            },
            {
              id: 'l5-p1-n2u-b',
              zh: '我想去食坊做饭，也吃一些中国菜。',
              pinyin: 'Wǒ xiǎng qù Shífāng zuò fàn, yě chī yìxiē Zhōngguó cài.',
              en: 'I want to go to the Kitchen to cook and also eat some Chinese dishes.',
              appropriate: true,
              intentLabel: 'Cook at Kitchen',
              feedback:
                'Natural serial construction: 去 (qù) + place + 做饭 (zuò fàn) (go somewhere to cook)!',
              grammarHighlight: '去 (qù) + Place + Action: 去食坊做饭 (qù shífáng zuò fàn).',
              npcReplyZh: '王师傅一定很高兴！',
              npcReplyPinyin: 'Wáng shīfu yídìng hěn gāoxìng!',
              npcReplyEn: 'Master Wang will definitely be delighted!',
              nextNodeId: 'l5-p1-n3',
            },
            {
              id: 'l5-p1-n2u-c',
              zh: '我想去喝面条儿。',
              pinyin: 'Wǒ xiǎng qù hē miàntiáor.',
              en: 'I want to go drink noodles.',
              appropriate: false,
              intentLabel: 'Wrong verb (drink vs eat)',
              feedback:
                'Noodles use 吃 (chī, to eat), not 喝 (hē, to drink): say 我想吃面条儿 (Wǒ xiǎng chī miàntiáor).',
              grammarHighlight: '吃面条儿 (chī miàntiáor, eat noodles), not *喝面条儿 (*hē miàntiáor).',
              npcReplyZh: '面条儿要用“吃”，不说“喝”哦！',
              npcReplyPinyin: 'Miàntiáor yào yòng “chī”, bù shuō “hē” o!',
              npcReplyEn: 'For noodles we say chī (eat), not hē (drink)!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l5-p1-n3',
          speakerKey: 'a',
          speakerZh: '林先生',
          speakerPinyin: 'Lín xiānsheng',
          speakerEn: 'Mr. Lin',
          speakerRole: 'Courtyard Scholar',
          situationEn: 'Everything is arranged for the weekend.',
          zh: '一言为定！那我们周末见！',
          pinyin: 'Yì yán wéi dìng! Nà wǒmen zhōumò jiàn!',
          en: 'It is settled! See you on the weekend then!',
          hintGoalEn: 'Wrap up politely by confirming when you will see each other and wishing him a good rest.',
          hintPatternZh: '好！周末见，祝你休息愉快！',
          hintPatternPinyin: 'Hǎo! Zhōumò jiàn, zhù nǐ xiūxi yúkuài!',
          choices: [
            {
              id: 'l5-p1-n3-a',
              zh: '好的！星期日见，我们一起做饺子！',
              pinyin: 'Hǎo de! Xīngqīrì jiàn, wǒmen yìqǐ zuò jiǎozi!',
              en: 'Okay! See you on Sunday — we will make dumplings together!',
              appropriate: true,
              intentLabel: 'Warm farewell',
              feedback:
                'Friendly, clear, and confirms the shared plan using Lesson 5 vocabulary!',
              grammarHighlight: 'Time + 见 (jiàn): 星期日见 (xīngqīrì jiàn, See you on Sunday).',
              npcReplyZh: '星期日见！慢走！',
              npcReplyPinyin: 'Xīngqīrì jiàn! Mànzǒu!',
              npcReplyEn: 'See you Sunday! Take care!',
              nextNodeId: null,
            },
            {
              id: 'l5-p1-n3-b',
              zh: '没问题！祝你休息开心，周末见！',
              pinyin: 'Méi wèntí! Zhù nǐ xiūxi kāixīn, zhōumò jiàn!',
              en: 'No problem! Enjoy your rest, see you this weekend!',
              appropriate: true,
              intentLabel: 'Polite closing',
              feedback:
                'Courteous and smooth closing! 休息 (xiūxi) fits the rest-day theme naturally.',
              grammarHighlight: 'Time word + 见 (jiàn): 周末见 (zhōumò jiàn, See you this weekend).',
              npcReplyZh: '谢谢你，也祝你天天开心！',
              npcReplyPinyin: 'Xièxie nǐ, yě zhù nǐ tiāntiān kāixīn!',
              npcReplyEn: 'Thank you — wishing you happiness every day too!',
              nextNodeId: null,
            },
            {
              id: 'l5-p1-n3-c',
              zh: '好的，几月几号见吗？',
              pinyin: 'Hǎo de, jǐ yuè jǐ hào jiàn ma?',
              en: 'Okay, what date see yes/no? (double question error).',
              appropriate: false,
              intentLabel: 'Double question marker error',
              feedback:
                'When a sentence already uses a question word like 几 (jǐ), never add 吗 (ma) at the end! Better here: 好的！星期日见 (Hǎo de! Xīngqīrì jiàn).',
              grammarHighlight: 'Never combine 几 (jǐ) / 多少 (duōshao) with yes/no particle 吗 (ma).',
              npcReplyZh: '有“几”的时候不再加“吗”哦！可以说“周末见”。',
              npcReplyPinyin: 'Yǒu “jǐ” de shíhou bú zài jiā “ma” o! Kěyǐ shuō “zhōumò jiàn”.',
              npcReplyEn: 'Don’t add ma when you already use jǐ! You can say “See you this weekend.”',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
  ],
  'lesson-6': [
    {
      id: 'l6-rp-market',
      lessonId: 'lesson-6',
      titleZh: '超市采买',
      titlePinyin: 'Chāoshì cǎimǎi',
      titleEn: 'Shopping at the Corner Market',
      settingEn: 'Corner Supermarket · Lantern Market',
      playerRoleEn: 'Evening Shopper',
      partnerKey: 'b',
      contextSummaryEn:
        'Greet Auntie Chen inside the corner supermarket, tell her what items you want to buy, ask where things are located, and share your dinner plan.',
      startNodeId: 'l6-m1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l6-m1-n1',
          speakerKey: 'b',
          speakerZh: '陈阿姨',
          speakerPinyin: 'Chén āyí',
          speakerEn: 'Auntie Chen',
          speakerRole: 'Market Shopkeeper',
          situationEn: 'Warm red lanterns sway over Auntie Chen’s wooden counter as you step inside.',
          zh: '晚上好！欢迎来超市，你想买些什么东西？',
          pinyin: 'Wǎnshang hǎo! Huānyíng lái chāoshì, nǐ xiǎng mǎi xiē shénme dōngxi?',
          en: 'Good evening! Welcome to the supermarket — what things would you like to buy?',
          hintGoalEn: 'Tell Auntie Chen politely what you want to buy using 想买 (xiǎng mǎi) + 一些 (yìxiē) + 牛奶 (niúnǎi) / 包子 (bāozi).',
          hintPatternZh: '我想买一些牛奶 / 我想买包子。',
          hintPatternPinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi / Wǒ xiǎng mǎi bāozi.',
          choices: [
            {
              id: 'l6-m1-n1-a',
              zh: '我想买一些牛奶。',
              pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.',
              en: 'I would like to buy some milk.',
              appropriate: true,
              intentLabel: 'Buys milk branch',
              feedback:
                'Polite and clear! 想买 (xiǎng mǎi) + 一些 (yìxiē) + 牛奶 (niúnǎi) is natural shopping Mandarin.',
              grammarHighlight: '想 (xiǎng) = politely “would like to.”',
              npcReplyZh: '好的！新鲜牛奶在这边货架上。',
              npcReplyPinyin: 'Hǎo de! Xīnxiān niúnǎi zài zhèbiān huòjià shàng.',
              npcReplyEn: 'Certainly! Fresh milk is on the shelf over on this side.',
              nextNodeId: 'l6-m1-n2-milk',
            },
            {
              id: 'l6-m1-n1-b',
              zh: '我想买热包子，也买一些牛奶。',
              pinyin: 'Wǒ xiǎng mǎi rè bāozi, yě mǎi yìxiē niúnǎi.',
              en: 'I would like to buy hot steamed buns and also some milk.',
              appropriate: true,
              intentLabel: 'Buys buns & milk branch',
              feedback:
                'Awesome! Using 也买 (yě mǎi, also buy) links two Lesson 6 items smoothly.',
              grammarHighlight: '想买 (xiǎng mǎi) A，也买 (yě mǎi) B = would like to buy A and also B.',
              npcReplyZh: '没问题！热包子在那边，牛奶在这边！',
              npcReplyPinyin: 'Méi wèntí! Rè bāozi zài nàbiān, niúnǎi zài zhèbiān!',
              npcReplyEn: 'No problem! Hot steamed buns are over there, and milk is right here!',
              nextNodeId: 'l6-m1-n2-buns',
            },
            {
              id: 'l6-m1-n1-c',
              zh: '我想买晚饭牛奶。',
              pinyin: 'Wǒ xiǎng mǎi wǎnfàn niúnǎi.',
              en: 'I want to buy dinner milk (awkward unlinked nouns).',
              appropriate: false,
              intentLabel: 'Missing conjunction / verb',
              feedback:
                'Join items you buy with 和 (hé) or say 买一些牛奶 (mǎi yìxiē niúnǎi, buy some milk) and 吃晚饭 (chī wǎnfàn, eat dinner) separately.',
              grammarHighlight: 'Use 买一些牛奶 (mǎi yìxiē niúnǎi, buy some milk) or 买牛奶和包子 (mǎi niúnǎi hé bāozi) — with 和 (hé).',
              npcReplyZh: '买东西可以用“和”连起来，比如“买牛奶和包子”！',
              npcReplyPinyin: 'Mǎi dōngxi kěyǐ yòng “hé” lián qǐlái, bǐrú “mǎi niúnǎi hé bāozi”!',
              npcReplyEn: 'Join items with hé, like “buy milk and steamed buns”!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-m1-n2-milk',
          speakerKey: 'b',
          speakerZh: '陈阿姨',
          speakerPinyin: 'Chén āyí',
          speakerEn: 'Auntie Chen',
          speakerRole: 'Market Shopkeeper',
          situationEn: 'Auntie Chen hands you the milk and points toward the steaming bamboo baskets.',
          zh: '你还需要买什么东西吗？热包子刚刚做好！',
          pinyin: 'Nǐ hái xūyào mǎi shénme dōngxi ma? Rè bāozi gānggāng zuò hǎo!',
          en: 'Do you still need to buy anything else? Hot steamed buns were just made!',
          hintGoalEn: 'Ask which side the steamed buns are on — 哪边 (nǎbiān) or say you would like to buy some.',
          hintPatternZh: '请问，包子在哪边？/ 我也买一些包子。',
          hintPatternPinyin: 'Qǐngwèn, bāozi zài nǎbiān? / Wǒ yě mǎi yìxiē bāozi.',
          choices: [
            {
              id: 'l6-m1-n2m-a',
              zh: '请问，包子在哪边？我想买一些。',
              pinyin: 'Qǐngwèn, bāozi zài nǎbiān? Wǒ xiǎng mǎi yìxiē.',
              en: 'Excuse me, which side are the steamed buns on? I would like to buy some.',
              appropriate: true,
              intentLabel: 'Asks location politely',
              feedback:
                'Super polite and idiomatic! 请问 (qǐngwèn)……在哪边 (zài nǎbiān)？ is ideal for asking where an item sits in a shop.',
              grammarHighlight: '哪边 (nǎbiān, 3rd tone) asks “which side”; 那边 (nàbiān, 4th tone) answers “over there.”',
              npcReplyZh: '包子就在那边篮子里，很热乎！',
              npcReplyPinyin: 'Bāozi jiù zài nàbiān lánzi lǐ, hěn rèhu!',
              npcReplyEn: 'The steamed buns are right over there in the basket, nice and warm!',
              nextNodeId: 'l6-m1-n3',
            },
            {
              id: 'l6-m1-n2m-b',
              zh: '好啊，我也去那边买一些包子！',
              pinyin: 'Hǎo a, wǒ yě qù nàbiān mǎi yìxiē bāozi!',
              en: 'Sure, I will go over there to buy some steamed buns too!',
              appropriate: true,
              intentLabel: 'Goes to bun counter',
              feedback:
                'Great serial verb construction: 去那边买 (qù nàbiān mǎi)…… (go over there to buy...)!',
              grammarHighlight: '去 (qù) + Place + Action: 去那边买包子 (qù nàbiān mǎi bāozi).',
              npcReplyZh: '好，我给你装一袋！',
              npcReplyPinyin: 'Hǎo, wǒ gěi nǐ zhuāng yí dài!',
              npcReplyEn: 'Great, I will pack a bag for you!',
              nextNodeId: 'l6-m1-n3',
            },
            {
              id: 'l6-m1-n2m-c',
              zh: '包子在几号？',
              pinyin: 'Bāozi zài jǐ hào?',
              en: 'Buns are at what date/number?',
              appropriate: false,
              intentLabel: 'Date/number word confusion',
              feedback:
                '号 (hào) asks for dates or numbers, not physical directions. To ask where something is, use 在哪儿 (zài nǎr) or 在哪边 (zài nǎbiān).',
              grammarHighlight: 'Ask locations with 在哪儿 (zài nǎr, where) or 在哪边 (zài nǎbiān, which side).',
              npcReplyZh: '问东西在哪里，要说“在哪边”或者“在哪儿”哦！',
              npcReplyPinyin: 'Wèn dōngxi zài nǎlǐ, yào shuō “zài nǎbiān” huòzhě “zài nǎr” o!',
              npcReplyEn: 'To ask where things are, say “which side” or “where”!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-m1-n2-buns',
          speakerKey: 'b',
          speakerZh: '陈阿姨',
          speakerPinyin: 'Chén āyí',
          speakerEn: 'Auntie Chen',
          speakerRole: 'Market Shopkeeper',
          situationEn: 'Auntie Chen packs your buns and milk, then asks about your evening meal.',
          zh: '包子在那边，牛奶在这边！你晚饭想吃什么？',
          pinyin: 'Bāozi zài nàbiān, niúnǎi zài zhèbiān! Nǐ wǎnfàn xiǎng chī shénme?',
          en: 'The buns are over there, and milk is over here! What would you like to eat for dinner?',
          hintGoalEn: 'Answer using 晚饭 (wǎnfàn, dinner), 想吃 (xiǎng chī, would like to eat), and buns or going to a friend’s home.',
          hintPatternZh: '晚饭我想吃包子 / 我想去那边吃晚饭。',
          hintPatternPinyin: 'Wǎnfàn wǒ xiǎng chī bāozi / Wǒ xiǎng qù nàbiān chī wǎnfàn.',
          choices: [
            {
              id: 'l6-m1-n2b-a',
              zh: '晚饭我想吃包子，也喝牛奶。',
              pinyin: 'Wǎnfàn wǒ xiǎng chī bāozi, yě hē niúnǎi.',
              en: 'For dinner I would like to eat steamed buns and also drink milk.',
              appropriate: true,
              intentLabel: 'Dinner at home',
              feedback:
                'Spot on! You paired 吃 (chī) with 包子 (bāozi) and 喝 (hē) with 牛奶 (niúnǎi) cleanly.',
              grammarHighlight: '吃包子 (chī bāozi, eat buns) vs. 喝牛奶 (hē niúnǎi, drink milk).',
              npcReplyZh: '热包子配牛奶，晚饭吃得真舒服！',
              npcReplyPinyin: 'Rè bāozi pèi niúnǎi, wǎnfàn chī de zhēn shūfu!',
              npcReplyEn: 'Hot steamed buns with milk — such a comforting dinner!',
              nextNodeId: 'l6-m1-n3',
            },
            {
              id: 'l6-m1-n2b-b',
              zh: '今天晚饭我想去朋友家吃。',
              pinyin: 'Jīntiān wǎnfàn wǒ xiǎng qù péngyou jiā chī.',
              en: 'For dinner today I would like to go to my friend’s home to eat.',
              appropriate: true,
              intentLabel: 'Dinner with friend',
              feedback:
                'Natural and smooth! 去 (qù) + 朋友家 (péngyou jiā) + 吃 (chī) follows Mandarin motion-then-purpose order.',
              grammarHighlight: '去 (qù) + Place + Action: 去朋友家吃 (qù péngyou jiā chī, go to friend’s place to eat).',
              npcReplyZh: '带些热包子去朋友家真不错！',
              npcReplyPinyin: 'Dài xiē rè bāozi qù péngyou jiā zhēn búcuò!',
              npcReplyEn: 'Bringing some hot steamed buns to your friend’s place is lovely!',
              nextNodeId: 'l6-m1-n3',
            },
            {
              id: 'l6-m1-n2b-c',
              zh: '我晚饭吃牛奶。',
              pinyin: 'Wǒ wǎnfàn chī niúnǎi.',
              en: 'I eat milk for dinner (wrong verb).',
              appropriate: false,
              intentLabel: 'Wrong verb for milk',
              feedback:
                'Milk is a drink, so always use 喝 (hē, to drink): say 我喝牛奶 (Wǒ hē niúnǎi), and save 吃 (chī) for 包子 (bāozi) or dinner.',
              grammarHighlight: '喝牛奶 (hē niúnǎi, drink milk); 吃包子 (chī bāozi) / 吃晚饭 (chī wǎnfàn, eat buns / dinner).',
              npcReplyZh: '牛奶要说“喝牛奶”，包子才说“吃包子”哦！',
              npcReplyPinyin: 'Niúnǎi yào shuō “hē niúnǎi”, bāozi cái shuō “chī bāozi” o!',
              npcReplyEn: 'For milk we say hē niúnǎi (drink milk); for buns we say chī bāozi!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-m1-n3',
          speakerKey: 'b',
          speakerZh: '陈阿姨',
          speakerPinyin: 'Chén āyí',
          speakerEn: 'Auntie Chen',
          speakerRole: 'Market Shopkeeper',
          situationEn: 'Auntie Chen hands you your market basket at the checkout counter.',
          zh: '好，一共这些东西！明天你还要去超市买什么吗？',
          pinyin: 'Hǎo, yígòng zhèxiē dōngxi! Míngtiān nǐ hái yào qù chāoshì mǎi shénme ma?',
          en: 'All right, here are all these items! Are you going to the supermarket to buy anything tomorrow too?',
          hintGoalEn: 'Respond warmly using 明天 (míngtiān, tomorrow) and 去超市 (qù chāoshì, go to the supermarket) or 再见 (zàijiàn).',
          hintPatternZh: '谢谢！明天我还去超市买……',
          hintPatternPinyin: 'Xièxie! Míngtiān wǒ hái qù chāoshì mǎi ...',
          choices: [
            {
              id: 'l6-m1-n3-a',
              zh: '谢谢陈阿姨！明天我还想去超市买一些东西。',
              pinyin: 'Xièxie Chén āyí! Míngtiān wǒ hái xiǎng qù chāoshì mǎi yìxiē dōngxi.',
              en: 'Thank you, Auntie Chen! Tomorrow I also want to go to the supermarket to buy some things.',
              appropriate: true,
              intentLabel: 'Plans tomorrow errand',
              feedback:
                'Complete Lesson 6 sentence: 明天 (míngtiān) + 想 (xiǎng) + 去超市 (qù chāoshì) + 买一些东西 (mǎi yìxiē dōngxi)!',
              grammarHighlight: 'Time — 明天 (míngtiān) → Modal — 想 (xiǎng) → 去 (qù) + Place → Action — 买东西 (mǎi dōngxi).',
              npcReplyZh: '随时欢迎你来！慢走，明天见！',
              npcReplyPinyin: 'Suíshí huānyíng nǐ lái! Mànzǒu, míngtiān jiàn!',
              npcReplyEn: 'Welcome back anytime! Take care, see you tomorrow!',
              nextNodeId: null,
            },
            {
              id: 'l6-m1-n3-b',
              zh: '谢谢！明天我不去了，明天见！',
              pinyin: 'Xièxie! Míngtiān wǒ bú qù le, míngtiān jiàn!',
              en: 'Thank you! I am not going tomorrow — see you tomorrow!',
              appropriate: true,
              intentLabel: 'Done shopping for tomorrow',
              feedback:
                'Natural and polite! Notice 不 (bù) shifts to rising bú before 4th-tone 去 (qù): 不去 (bú qù).',
              grammarHighlight: 'Negate 去 (qù) with 不 (bù): 不去 (bú qù).',
              npcReplyZh: '好，祝你晚饭愉快！',
              npcReplyPinyin: 'Hǎo, zhù nǐ wǎnfàn yúkuài!',
              npcReplyEn: 'Okay, enjoy your dinner!',
              nextNodeId: null,
            },
            {
              id: 'l6-m1-n3-c',
              zh: '谢谢！明天我买东西去超市。',
              pinyin: 'Xièxie! Míngtiān wǒ mǎi dōngxi qù chāoshì.',
              en: 'Thank you! Tomorrow I buy things go supermarket (reversed order).',
              appropriate: false,
              intentLabel: 'Reversed serial verb order',
              feedback:
                'Always put motion + destination first — 去超市 (qù chāoshì) — before the purpose verb 买东西 (mǎi dōngxi).',
              grammarHighlight: '去超市买东西 (qù chāoshì mǎi dōngxi, go to supermarket to buy things), not *买东西去超市 (*mǎi dōngxi qù chāoshì).',
              npcReplyZh: '先说“去超市”，再说“买东西”：明天去超市买东西！',
              npcReplyPinyin: 'Xiān shuō “qù chāoshì”, zài shuō “mǎi dōngxi”: míngtiān qù chāoshì mǎi dōngxi!',
              npcReplyEn: 'Say “go to the supermarket” first, then “to buy things”!',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'l6-rp-phone',
      lessonId: 'lesson-6',
      titleZh: '茶楼留号',
      titlePinyin: 'Chálóu liú hào',
      titleEn: 'Tomorrow’s Plans & Phone Numbers',
      settingEn: 'Dusk Bridge & Courier Teahouse',
      playerRoleEn: 'Classmate & Friend',
      partnerKey: 'a',
      contextSummaryEn:
        'Meet university fellow Li Min on the bridge, share where you are heading tomorrow, and exchange mobile phone numbers pronouncing “1” as 幺 (yāo).',
      startNodeId: 'l6-p1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l6-p1-n1',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Li Min pauses beside the dusk lanterns to ask about your plans for tomorrow.',
          zh: '你好！明天你想去哪儿？',
          pinyin: 'Nǐ hǎo! Míngtiān nǐ xiǎng qù nǎr?',
          en: 'Hello! Where would you like to go tomorrow?',
          hintGoalEn: 'Answer the “where” question — 哪儿 (nǎr) with a specific place using 明天我想去 (míngtiān wǒ xiǎng qù)……',
          hintPatternZh: '明天我想去超市 / 去朋友家。',
          hintPatternPinyin: 'Míngtiān wǒ xiǎng qù chāoshì / qù péngyou jiā.',
          choices: [
            {
              id: 'l6-p1-n1-a',
              zh: '明天我想去超市买一些东西。',
              pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi yìxiē dōngxi.',
              en: 'Tomorrow I would like to go to the supermarket to buy some things.',
              appropriate: true,
              intentLabel: 'Supermarket plan branch',
              feedback:
                'Crystal clear! Time word 明天 (míngtiān) sits cleanly at the start, followed by 去超市买一些东西 (qù chāoshì mǎi yìxiē dōngxi).',
              grammarHighlight: 'Time — 明天 (míngtiān) + 想去 (xiǎng qù) + Place + Action.',
              npcReplyZh: '我明天也想去超市！我们可以一起去！',
              npcReplyPinyin: 'Wǒ míngtiān yě xiǎng qù chāoshì! Wǒmen kěyǐ yìqǐ qù!',
              npcReplyEn: 'I want to go to the supermarket tomorrow too! We can go together!',
              nextNodeId: 'l6-p1-n2-shop',
            },
            {
              id: 'l6-p1-n1-b',
              zh: '明天我想去朋友家吃晚饭。',
              pinyin: 'Míngtiān wǒ xiǎng qù péngyou jiā chī wǎnfàn.',
              en: 'Tomorrow I would like to go to my friend’s home for dinner.',
              appropriate: true,
              intentLabel: 'Friend’s dinner branch',
              feedback:
                'Natural and warm! Naming a specific place answers 哪儿 (nǎr) cleanly.',
              grammarHighlight: '去朋友家吃晚饭 (qù péngyou jiā chī wǎnfàn) = go to a friend’s home to eat dinner.',
              npcReplyZh: '真好！明天出发前我给你打个电话吧！',
              npcReplyPinyin: 'Zhēn hǎo! Míngtiān chūfā qián wǒ gěi nǐ dǎ gè diànhuà ba!',
              npcReplyEn: 'How nice! Let me give you a call before heading out tomorrow!',
              nextNodeId: 'l6-p1-n2-dinner',
            },
            {
              id: 'l6-p1-n1-c',
              zh: '明天我想去哪儿？',
              pinyin: 'Míngtiān wǒ xiǎng qù nǎr?',
              en: 'Tomorrow where do I want to go? (asking instead of answering).',
              appropriate: false,
              intentLabel: 'Echoed question word',
              feedback:
                '哪儿 (nǎr) asks “where” — replace 哪儿 (nǎr) with a real destination like 超市 (chāoshì, supermarket) or 朋友家 (péngyou jiā, friend’s home).',
              grammarHighlight: 'Question words stay in place: answer 哪儿 (nǎr) with a place noun.',
              npcReplyZh: '回答“去哪儿”要说一个地方，比如“明天我想去超市”。',
              npcReplyPinyin: 'Huídá “qù nǎr” yào shuō yí gè dìfang, bǐrú “míngtiān wǒ xiǎng qù chāoshì”.',
              npcReplyEn: 'To answer “where,” name a place like “Tomorrow I want to go to the supermarket.”',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-p1-n2-shop',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Li Min pulls out her mobile phone so you can coordinate tomorrow’s trip.',
          zh: '对了，你的手机号是多少？',
          pinyin: 'Duì le, nǐ de shǒujī hào shì duōshao?',
          en: 'By the way, what is your mobile phone number?',
          hintGoalEn: 'Give a phone number reading “1” as 幺 (yāo), never 七 (qī).',
          hintPatternZh: '我的手机号是 138-0102-6678（1读作 yāo）。',
          hintPatternPinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
          choices: [
            {
              id: 'l6-p1-n2s-a',
              zh: '我的手机号是 138-0102-6678（yāo sān bā, líng yāo líng èr, liù liù qī bā）。',
              pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
              en: 'My mobile number is 138-0102-6678 (reading 1 as yāo).',
              appropriate: true,
              intentLabel: 'Mobile number with yāo',
              feedback:
                'Native mastery! Reading 1 as 幺 (yāo) keeps phone digits crisp and distinct from 7 (qī).',
              grammarHighlight: 'In phone numbers, 1 = 幺 (yāo) and 0 = 零 (líng).',
              npcReplyZh: '好，yāo sān bā, líng yāo líng èr, liù liù qī bā，我记下了！',
              npcReplyPinyin: 'Hǎo, yāo sān bā, líng yāo líng èr, liù liù qī bā, wǒ jìxià le!',
              npcReplyEn: 'Got it — 138-0102-6678, I saved it!',
              nextNodeId: 'l6-p1-n3',
            },
            {
              id: 'l6-p1-n2s-b',
              zh: '这是我的电话号：139-1012（yāo sān jiǔ, yāo líng yāo èr）。',
              pinyin: 'Zhè shì wǒ de diànhuà hào: yāo sān jiǔ, yāo líng yāo èr.',
              en: 'This is my telephone number: 139-1012.',
              appropriate: true,
              intentLabel: 'Telephone number with yāo',
              feedback:
                'Accurate and polite! Using 电话号 (diànhuà hào) and yāo for 1 is completely idiomatic.',
              grammarHighlight: '电话 (diànhuà, telephone) / 手机 (shǒujī, mobile) + 号 (hào, number).',
              npcReplyZh: '收到！谢谢你的电话号！',
              npcReplyPinyin: 'Shōudào! Xièxie nǐ de diànhuà hào!',
              npcReplyEn: 'Received! Thanks for your phone number!',
              nextNodeId: 'l6-p1-n3',
            },
            {
              id: 'l6-p1-n2s-c',
              zh: '我的手机号是几？',
              pinyin: 'Wǒ de shǒujī hào shì jǐ?',
              en: 'My mobile number is how many? (incorrect pronoun).',
              appropriate: false,
              intentLabel: 'Question word error',
              feedback:
                'Do not answer with a question word! Also, phone numbers use 多少 (duōshao) to ask, and digits reading 1 as 幺 (yāo) to answer.',
              grammarHighlight: 'Ask phone numbers with 多少 (duōshao), answer with digits using 幺 (yāo).',
              npcReplyZh: '问电话要用“多少”，回答要说出具体数字哦！',
              npcReplyPinyin: 'Wèn diànhuà yào yòng “duōshao”, huídá yào shuō chū jùtǐ shùzì o!',
              npcReplyEn: 'Ask phone numbers with duōshao, and answer with your actual digits!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-p1-n2-dinner',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Li Min wants to call you before tomorrow’s dinner plans.',
          zh: '你的电话号码是多少？我明天给你打电话！',
          pinyin: 'Nǐ de diànhuà hàomǎ shì duōshao? Wǒ míngtiān gěi nǐ dǎ diànhuà!',
          en: 'What is your telephone number? I will call you tomorrow!',
          hintGoalEn: 'Share your phone digits clearly, pronouncing 1 as 幺 (yāo) instead of 7, 七 (qī).',
          hintPatternZh: '我的手机号是 138-0102-6678（1读作 yāo）。',
          hintPatternPinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
          choices: [
            {
              id: 'l6-p1-n2d-a',
              zh: '我的手机号是 138-0102-6678（yāo sān bā, líng yāo líng èr, liù liù qī bā）。',
              pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
              en: 'My mobile number is 138-0102-6678.',
              appropriate: true,
              intentLabel: 'Full 11-digit reply',
              feedback:
                'Perfect! Reading every 1 as yāo ensures Li Min dials the right number.',
              grammarHighlight: 'Digit 1 → 幺 (yāo) so it never sounds like 7 (qī).',
              npcReplyZh: '记住了！明天有电话联系！',
              npcReplyPinyin: 'Jìzhù le! Míngtiān yǒu diànhuà liánxì!',
              npcReplyEn: 'Got it memorized! We will connect by phone tomorrow!',
              nextNodeId: 'l6-p1-n3',
            },
            {
              id: 'l6-p1-n2d-b',
              zh: '我的电话号是 139-1012（yāo sān jiǔ, yāo líng yāo èr）。',
              pinyin: 'Wǒ de diànhuà hào shì yāo sān jiǔ, yāo líng yāo èr.',
              en: 'My telephone number is 139-1012.',
              appropriate: true,
              intentLabel: 'Concise digit reply',
              feedback:
                'Crisp and accurate! 电话号 (diànhuà hào) + yāo reading is textbook perfect.',
              grammarHighlight: '1 = 幺 (yāo), 0 = 零 (líng), 9 = 九 (jiǔ).',
              npcReplyZh: '好，明天见面前我打这个电话！',
              npcReplyPinyin: 'Hǎo, míngtiān jiànmiàn qián wǒ dǎ zhège diànhuà!',
              npcReplyEn: 'Okay, I will call this number before we meet tomorrow!',
              nextNodeId: 'l6-p1-n3',
            },
            {
              id: 'l6-p1-n2d-c',
              zh: '我的手机号是 qī sān bā（把 1 读成 qī）。',
              pinyin: 'Wǒ de shǒujī hào shì qī sān bā (reading 1 as qī).',
              en: 'My mobile number is 7-3-8 (confusing 1 and 7).',
              appropriate: false,
              intentLabel: 'Confused yāo (1) and qī (7)',
              feedback:
                'Careful! 七 (qī) is 7 — for digit 1 in phone numbers, always say 幺 (yāo) so 138 reads yāo sān bā.',
              grammarHighlight: '1 = 幺 (yāo) in phone numbers; 7 = 七 (qī).',
              npcReplyZh: '等等，“qī”是7，“1”要读作“yāo”才对！',
              npcReplyPinyin: 'Děngdeng, “qī” shì 7, “1” yào dú zuò “yāo” cái duì!',
              npcReplyEn: 'Wait — qī is 7; digit 1 is read yāo!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-p1-n3',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'With numbers saved on her mobile phone, Li Min waves goodbye on the bridge.',
          zh: '太好了！明天见，我用手机联系你！',
          pinyin: 'Tài hǎo le! Míngtiān jiàn, wǒ yòng shǒujī liánxì nǐ!',
          en: 'Wonderful! See you tomorrow — I will reach you on my mobile phone!',
          hintGoalEn: 'Wrap up politely by asking for her number or saying see you tomorrow.',
          hintPatternZh: '好的，明天见！/ 你的手机号是多少？',
          hintPatternPinyin: 'Hǎo de, míngtiān jiàn! / Nǐ de shǒujī hào shì duōshao?',
          choices: [
            {
              id: 'l6-p1-n3-a',
              zh: '好的，明天见！你的手机号是多少？',
              pinyin: 'Hǎo de, míngtiān jiàn! Nǐ de shǒujī hào shì duōshao?',
              en: 'Okay, see you tomorrow! What is your mobile number?',
              appropriate: true,
              intentLabel: 'Asks her number in return',
              feedback:
                'Thoughtful and natural! Using 多少 (duōshao) to ask her number keeps the exchange reciprocal.',
              grammarHighlight: '你的手机号是多少？ (Nǐ de shǒujī hào shì duōshao?) = What is your mobile phone number?',
              npcReplyZh: '我的手机号是 yāo sān wǔ, èr líng yāo bā！明天见！',
              npcReplyPinyin: 'Wǒ de shǒujī hào shì yāo sān wǔ, èr líng yāo bā! Míngtiān jiàn!',
              npcReplyEn: 'My number is 135-2018! See you tomorrow!',
              nextNodeId: null,
            },
            {
              id: 'l6-p1-n3-b',
              zh: '好的，明天打电话见！',
              pinyin: 'Hǎo de, míngtiān dǎ diànhuà jiàn!',
              en: 'Okay, talk by phone tomorrow — see you!',
              appropriate: true,
              intentLabel: 'Short phone farewell',
              feedback:
                'Friendly closing combining 明天 (míngtiān, tomorrow) and 电话 (diànhuà, phone)!',
              grammarHighlight: '明天 (míngtiān) + action: 明天打电话 (míngtiān dǎ diànhuà).',
              npcReplyZh: '明天见！路上小心！',
              npcReplyPinyin: 'Míngtiān jiàn! Lùshang xiǎoxīn!',
              npcReplyEn: 'See you tomorrow! Safe travels!',
              nextNodeId: null,
            },
            {
              id: 'l6-p1-n3-c',
              zh: '好的，明天去吃手机！',
              pinyin: 'Hǎo de, míngtiān qù chī shǒujī!',
              en: 'Okay, tomorrow go eat mobile phone (nonsense verb pairing).',
              appropriate: false,
              intentLabel: 'Verb-object mismatch',
              feedback:
                '吃 (chī, to eat) only pairs with food like 吃包子 (chī bāozi) or 吃晚饭 (chī wǎnfàn) — say 明天打电话 (míngtiān dǎ diànhuà, call tomorrow) or 明天见 (míngtiān jiàn, see you tomorrow).',
              grammarHighlight: 'Use 吃 (chī) for food — 吃晚饭 (chī wǎnfàn), not 手机 (shǒujī).',
              npcReplyZh: '哈哈，手机不能吃哦，可以说“明天见”！',
              npcReplyPinyin: 'Hāhā, shǒujī bù néng chī o, kěyǐ shuō “míngtiān jiàn”!',
              npcReplyEn: 'Haha, you can’t eat a phone — say “See you tomorrow”!',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
    {
      id: 'l6-rp-street',
      lessonId: 'lesson-6',
      titleZh: '夜市寻路',
      titlePinyin: 'Yèshì xúnlù',
      titleEn: 'Lantern Street Directions & Dinner',
      settingEn: 'Glowing Evening Street · Market Crossroads',
      playerRoleEn: 'Neighborhood Traveler',
      partnerKey: 'a',
      contextSummaryEn:
        'Give directions along the lantern street using 那边 (nàbiān) vs. 哪儿 (nǎr), explain where you are going to buy items and eat dinner, and wrap up for tomorrow.',
      startNodeId: 'l6-s1-n1',
      turnsPerPath: 3,
      nodes: [
        {
          id: 'l6-s1-n1',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Standing beneath the street lanterns, Li Min looks down the crossroads for the supermarket.',
          zh: '晚上好！请问，超市在哪儿？',
          pinyin: 'Wǎnshang hǎo! Qǐngwèn, chāoshì zài nǎr?',
          en: 'Good evening! Excuse me, where is the supermarket?',
          hintGoalEn: 'Point Li Min toward “over there” using 那边 (nàbiān, 4th tone).',
          hintPatternZh: '超市在那边！我想去……',
          hintPatternPinyin: 'Chāoshì zài nàbiān! Wǒ xiǎng qù ...',
          choices: [
            {
              id: 'l6-s1-n1-a',
              zh: '超市在那边！我也正想去买东西。',
              pinyin: 'Chāoshì zài nàbiān! Wǒ yě zhèng xiǎng qù mǎi dōngxi.',
              en: 'The supermarket is over there! I was just wanting to go buy things too.',
              appropriate: true,
              intentLabel: 'Points & joins shopping',
              feedback:
                'Clear and helpful! 在那边 (zài nàbiān, over there) answers 在哪儿 (zài nǎr, where) directly.',
              grammarHighlight: '哪儿 (nǎr, 3rd tone = where) vs. 那边 (nàbiān, 4th tone = over there).',
              npcReplyZh: '太好了！你去超市买什么东西？',
              npcReplyPinyin: 'Tài hǎo le! Nǐ qù chāoshì mǎi shénme dōngxi?',
              npcReplyEn: 'Great! What things are you going to the supermarket to buy?',
              nextNodeId: 'l6-s1-n2-shop',
            },
            {
              id: 'l6-s1-n1-b',
              zh: '在那边！吃晚饭前我们一起去吧。',
              pinyin: 'Zài nàbiān! Chī wǎnfàn qián wǒmen yìqǐ qù ba.',
              en: 'Over there! Let us go together before eating dinner.',
              appropriate: true,
              intentLabel: 'Points & plans pre-dinner stop',
              feedback:
                'Great natural flow combining 在那边 (zài nàbiān) with 吃晚饭 (chī wǎnfàn, eat dinner)!',
              grammarHighlight: 'Time phrase 吃晚饭前 (chī wǎnfàn qián, “before dinner”) precedes the action.',
              npcReplyZh: '好主意！那买完东西，我们去哪儿吃晚饭？',
              npcReplyPinyin: 'Hǎo zhǔyi! Nà mǎi wán dōngxi, wǒmen qù nǎr chī wǎnfàn?',
              npcReplyEn: 'Good idea! Then after buying things, where shall we go eat dinner?',
              nextNodeId: 'l6-s1-n2-dine',
            },
            {
              id: 'l6-s1-n1-c',
              zh: '超市在哪儿！',
              pinyin: 'Chāoshì zài nǎr!',
              en: 'Where is the supermarket! — confused 哪儿 (nǎr) vs 那边 (nàbiān).',
              appropriate: false,
              intentLabel: 'Tone/pronoun mix-up',
              feedback:
                'Watch the 3rd vs 4th tone: 哪儿 (nǎr) means “where” (a question). To point and answer “over there,” use 那边 (nàbiān) or 那儿 (nàr).',
              grammarHighlight: '哪儿 (nǎr, 3rd) = where; 那边 (nàbiān) / 那儿 (nàr, 4th) = over there.',
              npcReplyZh: '“哪儿”是问哪里，指地方要说“那边”或者“那儿”！',
              npcReplyPinyin: '“Nǎr” shì wèn nǎlǐ, zhǐ dìfang yào shuō “nàbiān” huòzhě “nàr”!',
              npcReplyEn: 'Nǎr asks “where”; to point to a place say nàbiān or nàr!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-s1-n2-shop',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Walking toward the supermarket lantern sign, Li Min asks what is on your shopping list.',
          zh: '你去那边买什么？明天还去吗？',
          pinyin: 'Nǐ qù nàbiān mǎi shénme? Míngtiān hái qù ma?',
          en: 'What are you going over there to buy? Are you going tomorrow too?',
          hintGoalEn: 'State what you are buying using 去 (qù) + 超市 (chāoshì)/那边 (nàbiān) + 买 (mǎi) + items, and mention tomorrow — 明天 (míngtiān).',
          hintPatternZh: '我去买一些牛奶和包子，明天也去。',
          hintPatternPinyin: 'Wǒ qù mǎi yìxiē niúnǎi hé bāozi, míngtiān yě qù.',
          choices: [
            {
              id: 'l6-s1-n2s-a',
              zh: '我去超市买一些牛奶和包子，明天还去。',
              pinyin: 'Wǒ qù chāoshì mǎi yìxiē niúnǎi hé bāozi, míngtiān hái qù.',
              en: 'I am going to the supermarket to buy some milk and steamed buns, and going tomorrow too.',
              appropriate: true,
              intentLabel: 'Buys milk & buns',
              feedback:
                'Complete serial verb order: 去超市 (qù chāoshì, destination) → 买一些牛奶和包子 (mǎi yìxiē niúnǎi hé bāozi, purpose)!',
              grammarHighlight: '去 (qù) + Place + 买 (mǎi) + Items.',
              npcReplyZh: '好，那明天超市见！',
              npcReplyPinyin: 'Hǎo, nà míngtiān chāoshì jiàn!',
              npcReplyEn: 'Great, see you at the supermarket tomorrow then!',
              nextNodeId: 'l6-s1-n3',
            },
            {
              id: 'l6-s1-n2s-b',
              zh: '今天我想买一些东西，明天不去了。',
              pinyin: 'Jīntiān wǒ xiǎng mǎi yìxiē dōngxi, míngtiān bú qù le.',
              en: 'Today I want to buy some things; tomorrow I am not going.',
              appropriate: true,
              intentLabel: 'Buys things today only',
              feedback:
                'Smooth contrast between 今天 (jīntiān, today) and 明天 (míngtiān, tomorrow)!',
              grammarHighlight: '今天 (jīntiān)……，明天不去 (míngtiān bú qù) compares today and tomorrow cleanly.',
              npcReplyZh: '好，那今天多买一些！',
              npcReplyPinyin: 'Hǎo, nà jīntiān duō mǎi yìxiē!',
              npcReplyEn: 'Okay, then buy a bit extra today!',
              nextNodeId: 'l6-s1-n3',
            },
            {
              id: 'l6-s1-n2s-c',
              zh: '我买牛奶去超市。',
              pinyin: 'Wǒ mǎi niúnǎi qù chāoshì.',
              en: 'I buy milk go supermarket (reversed serial verbs).',
              appropriate: false,
              intentLabel: 'Serial verb order error',
              feedback:
                'In Chinese, where you go ALWAYS comes before what you do there: say 我去超市买牛奶 (Wǒ qù chāoshì mǎi niúnǎi).',
              grammarHighlight: 'Movement first: 去超市 (qù chāoshì) + 买牛奶 (mǎi niúnǎi).',
              npcReplyZh: '记得先说“去超市”，再说“买牛奶”哦！',
              npcReplyPinyin: 'Jìde xiān shuō “qù chāoshì”, zài shuō “mǎi niúnǎi” o!',
              npcReplyEn: 'Remember: say “go to the supermarket” first, then “buy milk”!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-s1-n2-dine',
          speakerKey: 'a',
          speakerZh: '李敏',
          speakerPinyin: 'Lǐ Mǐn',
          speakerEn: 'Li Min',
          speakerRole: 'University Fellow',
          situationEn: 'Glowing food stalls line the far side of the market lane.',
          zh: '买完东西，你想去哪儿吃晚饭？',
          pinyin: 'Mǎi wán dōngxi, nǐ xiǎng qù nǎr chī wǎnfàn?',
          en: 'After buying things, where would you like to go eat dinner?',
          hintGoalEn: 'Tell Li Min you want to go over there — 去那边 (qù nàbiān) or home to eat dinner.',
          hintPatternZh: '我想去那边吃包子和面条儿 / 我想去朋友家吃晚饭。',
          hintPatternPinyin: 'Wǒ xiǎng qù nàbiān chī bāozi hé miàntiáor.',
          choices: [
            {
              id: 'l6-s1-n2d-a',
              zh: '我想去那边吃热包子，很方便！',
              pinyin: 'Wǒ xiǎng qù nàbiān chī rè bāozi, hěn fāngbiàn!',
              en: 'I want to go over there to eat hot steamed buns — very convenient!',
              appropriate: true,
              intentLabel: 'Dines over there',
              feedback:
                'Spot on! 去那边吃 (qù nàbiān chī, go over there to eat) puts direction before purpose.',
              grammarHighlight: '想去 (xiǎng qù) + Place — 那边 (nàbiān) + Action — 吃热包子 (chī rè bāozi).',
              npcReplyZh: '走吧！那边的包子很有名！',
              npcReplyPinyin: 'Zǒu ba! Nàbiān de bāozi hěn yǒumíng!',
              npcReplyEn: 'Let’s go! The steamed buns over there are famous!',
              nextNodeId: 'l6-s1-n3',
            },
            {
              id: 'l6-s1-n2d-b',
              zh: '我想回家吃晚饭，谢谢！',
              pinyin: 'Wǒ xiǎng huí jiā chī wǎnfàn, xièxie!',
              en: 'I would like to go home to eat dinner, thank you!',
              appropriate: true,
              intentLabel: 'Dines at home',
              feedback:
                'Polite and natural! 回家吃晚饭 (huí jiā chī wǎnfàn) is everyday conversational Mandarin.',
              grammarHighlight: '想 (xiǎng) + 回家 (huí jiā) + 吃晚饭 (chī wǎnfàn) (would like to go home for dinner).',
              npcReplyZh: '好的，晚饭愉快！',
              npcReplyPinyin: 'Hǎo de, wǎnfàn yúkuài!',
              npcReplyEn: 'Okay, enjoy your dinner!',
              nextNodeId: 'l6-s1-n3',
            },
            {
              id: 'l6-s1-n2d-c',
              zh: '我想吃晚饭去那边。',
              pinyin: 'Wǒ xiǎng chī wǎnfàn qù nàbiān.',
              en: 'I want eat dinner go over there (reversed order).',
              appropriate: false,
              intentLabel: 'Reversed serial verb order',
              feedback:
                'Always put 去那边 (qù nàbiān, go over there) before 吃晚饭 (chī wǎnfàn, eat dinner): 我想去那边吃晚饭 (wǒ xiǎng qù nàbiān chī wǎnfàn).',
              grammarHighlight: '去 (qù) + Place + Action: 去那边吃晚饭 (qù nàbiān chī wǎnfàn).',
              npcReplyZh: '我们先说“去那边”，再说“吃晚饭”！',
              npcReplyPinyin: 'Wǒmen xiān shuō “qù nàbiān”, zài shuō “chī wǎnfàn”!',
              npcReplyEn: 'We say “go over there” first, then “eat dinner”!',
              nextNodeId: null,
            },
          ],
        },
        {
          id: 'l6-s1-n3',
          speakerKey: 'b',
          speakerZh: '陈阿姨',
          speakerPinyin: 'Chén āyí',
          speakerEn: 'Auntie Chen',
          speakerRole: 'Market Shopkeeper',
          situationEn: 'As you step back onto the lantern street, Auntie Chen waves from her stall.',
          zh: '明天我这里还有新鲜牛奶和热包子，明天见！',
          pinyin: 'Míngtiān wǒ zhèlǐ hái yǒu xīnxiān niúnǎi hé rè bāozi, míngtiān jiàn!',
          en: 'Tomorrow I will have fresh milk and hot buns here too — see you tomorrow!',
          hintGoalEn: 'Say goodbye politely and confirm tomorrow’s plan or phone call.',
          hintPatternZh: '好，明天我去买！/ 明天我给你打电话，再见！',
          hintPatternPinyin: 'Hǎo, míngtiān wǒ qù mǎi! / Míngtiān wǒ gěi nǐ dǎ diànhuà, zàijiàn!',
          choices: [
            {
              id: 'l6-s1-n3-a',
              zh: '太好了！明天我去超市买牛奶和包子，明天见！',
              pinyin: 'Tài hǎo le! Míngtiān wǒ qù chāoshì mǎi niúnǎi hé bāozi, míngtiān jiàn!',
              en: 'Wonderful! Tomorrow I will go to the supermarket to buy milk and buns — see you tomorrow!',
              appropriate: true,
              intentLabel: 'Confirms tomorrow return',
              feedback:
                'Complete, natural wrap-up combining 明天 (míngtiān), 去超市 (qù chāoshì), 买 (mǎi), 牛奶 (niúnǎi), and 包子 (bāozi)!',
              grammarHighlight: '明天 (míngtiān) + 去超市 (qù chāoshì) + 买 (mǎi) + 牛奶和包子 (niúnǎi hé bāozi).',
              npcReplyZh: '明天见，一路平安！',
              npcReplyPinyin: 'Míngtiān jiàn, yílù píng’ān!',
              npcReplyEn: 'See you tomorrow — have a safe trip home!',
              nextNodeId: null,
            },
            {
              id: 'l6-s1-n3-b',
              zh: '谢谢陈阿姨！明天有事我给你打电话！',
              pinyin: 'Xièxie Chén āyí! Míngtiān yǒushì wǒ gěi nǐ dǎ diànhuà!',
              en: 'Thank you, Auntie Chen! If anything comes up tomorrow I will call you!',
              appropriate: true,
              intentLabel: 'Uses phone expression',
              feedback:
                'Warm and practical! Uses 电话 (diànhuà) naturally in a real market farewell.',
              grammarHighlight: '给 (gěi) + Person + 打电话 (dǎ diànhuà) = to call someone.',
              npcReplyZh: '好嘞，随时打电话，明天见！',
              npcReplyPinyin: 'Hǎo lei, suíshí dǎ diànhuà, míngtiān jiàn!',
              npcReplyEn: 'Sure thing, call anytime — see you tomorrow!',
              nextNodeId: null,
            },
            {
              id: 'l6-s1-n3-c',
              zh: '我吃晚饭去超市买。',
              pinyin: 'Wǒ chī wǎnfàn qù chāoshì mǎi.',
              en: 'I eat dinner go supermarket buy (jumbled word order).',
              appropriate: false,
              intentLabel: 'Word order error',
              feedback:
                'Keep destination before purchase — 去超市买东西 (qù chāoshì mǎi dōngxi) and time word 明天 (míngtiān) in front: say 明天我去超市买牛奶 (Míngtiān wǒ qù chāoshì mǎi niúnǎi).',
              grammarHighlight: 'Tomorrow + Subject + 去超市 (qù chāoshì) + 买 (mǎi)……',
              npcReplyZh: '可以说“明天我去超市买牛奶和包子”！',
              npcReplyPinyin: 'Kěyǐ shuō “míngtiān wǒ qù chāoshì mǎi niúnǎi hé bāozi”!',
              npcReplyEn: 'You can say “Tomorrow I am going to the supermarket to buy milk and buns”!',
              nextNodeId: null,
            },
          ],
        },
      ],
    },
  ],
};


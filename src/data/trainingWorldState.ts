import {
  SavedActivitySession,
  TrainingActivityId,
  TrainingBestResult,
  TrainingDifficulty,
  TrainingScope,
  TrainingWorldSaveState,
} from './trainingWorldTypes';

export const TRAINING_WORLD_STORAGE_KEY = 'zhongguo_zhilv_training_world_v1';

const VALID_SCOPES: TrainingScope[] = ['lesson-5', 'lesson-6', 'mixed'];
const VALID_DIFFICULTIES: TrainingDifficulty[] = ['easy', 'standard', 'challenge'];

export const DEFAULT_TRAINING_WORLD_STATE: TrainingWorldSaveState = {
  version: 1,
  lastScope: 'mixed',
  lastDifficulty: 'standard',
  includeOptionalExtras: false,
  bestResults: {},
  sessions: {},
};

export function loadTrainingWorldState(): TrainingWorldSaveState {
  if (typeof window === 'undefined') return DEFAULT_TRAINING_WORLD_STATE;
  try {
    const raw = window.localStorage.getItem(TRAINING_WORLD_STORAGE_KEY);
    if (!raw) return DEFAULT_TRAINING_WORLD_STATE;
    const parsed = JSON.parse(raw) as Partial<TrainingWorldSaveState>;
    const lastScope = VALID_SCOPES.includes(parsed.lastScope as TrainingScope)
      ? (parsed.lastScope as TrainingScope)
      : 'mixed';
    const lastDifficulty = VALID_DIFFICULTIES.includes(
      parsed.lastDifficulty as TrainingDifficulty
    )
      ? (parsed.lastDifficulty as TrainingDifficulty)
      : 'standard';

    return {
      version: 1,
      lastScope,
      lastDifficulty,
      includeOptionalExtras: Boolean(parsed.includeOptionalExtras),
      bestResults:
        parsed.bestResults && typeof parsed.bestResults === 'object'
          ? parsed.bestResults
          : {},
      sessions:
        parsed.sessions && typeof parsed.sessions === 'object'
          ? parsed.sessions
          : {},
    };
  } catch {
    return DEFAULT_TRAINING_WORLD_STATE;
  }
}

export function saveTrainingWorldState(state: TrainingWorldSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRAINING_WORLD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function makeBestResultKey(
  activityId: TrainingActivityId,
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): string {
  return `${activityId}:${scope}:${difficulty}`;
}

export function recordTrainingResult(
  state: TrainingWorldSaveState,
  activityId: TrainingActivityId,
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  score: number,
  maxScore: number
): TrainingWorldSaveState {
  const safeMax = Math.max(1, maxScore);
  const ratio = score / safeMax;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
  const key = makeBestResultKey(activityId, scope, difficulty);
  const prev = state.bestResults[key];
  const shouldReplace =
    !prev || score > prev.score || (score === prev.score && stars >= prev.stars);

  const next: TrainingWorldSaveState = {
    ...state,
    bestResults: shouldReplace
      ? {
          ...state.bestResults,
          [key]: {
            score,
            maxScore: safeMax,
            stars,
            completedAt: new Date().toISOString(),
            scope,
            difficulty,
          },
        }
      : state.bestResults,
  };
  saveTrainingWorldState(next);
  return next;
}

export function upsertTrainingSession<T = unknown>(
  state: TrainingWorldSaveState,
  session: SavedActivitySession<T>
): TrainingWorldSaveState {
  const next: TrainingWorldSaveState = {
    ...state,
    sessions: {
      ...state.sessions,
      [session.activityId]: session,
    },
  };
  saveTrainingWorldState(next);
  return next;
}

export function clearTrainingSession(
  state: TrainingWorldSaveState,
  activityId: TrainingActivityId
): TrainingWorldSaveState {
  const nextSessions = { ...state.sessions };
  delete nextSessions[activityId];
  const next: TrainingWorldSaveState = {
    ...state,
    sessions: nextSessions,
  };
  saveTrainingWorldState(next);
  return next;
}

export function getActivityBestStars(
  bestResults: Partial<Record<string, TrainingBestResult>>,
  activityId: TrainingActivityId
): number {
  let maxStars = 0;
  for (const [key, value] of Object.entries(bestResults)) {
    if (key.startsWith(`${activityId}:`) && value && value.stars > maxStars) {
      maxStars = value.stars;
    }
  }
  return maxStars;
}

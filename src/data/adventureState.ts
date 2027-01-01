import {
  GameScoresMap,
  LANTERN_SQUARE_PAVILION_COUNT,
  LANTERN_SQUARE_SCORE_KEYS,
  MAX_LANTERN_SQUARE_STARS,
  MAX_LESSON_PRACTICE_STARS,
  SCORED_LESSON_GAMES_COUNT,
  SCORED_LESSON_GAME_KINDS,
  TOTAL_LESSON_GAMES_COUNT,
  computeStars,
  loadGameScores,
} from './games';

export type LessonId = 'lesson-5' | 'lesson-6';

export type MistakeActivityType =
  | 'explore'
  | 'word-match'
  | 'sentence-builder'
  | 'listening'
  | 'missions'
  | 'roleplay';

export interface PracticeMistake {
  id: string;
  lessonId: LessonId;
  activityType: MistakeActivityType;
  promptZh?: string;
  promptPinyin?: string;
  promptEn: string;
  yourAnswerZh?: string;
  yourAnswerPinyin?: string;
  yourAnswerEn: string;
  correctAnswerZh: string;
  correctAnswerPinyin: string;
  correctAnswerEn: string;
  retryOptions: {
    id: string;
    zh: string;
    pinyin: string;
    en: string;
  }[];
  correctOptionId: string;
  explanation: string;
  audioZh?: string;
  createdAt: string;
  reviewed: boolean;
}

export interface AudioSettings {
  muteAll: boolean;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

export interface AdventureState {
  completedZones: string[]; // e.g. 'lesson-5:vocab', 'lesson-5:dialogue', 'lesson-5:grammar'
  mistakes: PracticeMistake[];
  audioSettings: AudioSettings;
  unlockedAchievements: string[];
}

export const ADVENTURE_STORAGE_KEY = 'zhongguo_zhilv_adventure_practice_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muteAll: false,
  bgmEnabled: false,
  sfxEnabled: true,
  bgmVolume: 0.28,
  sfxVolume: 0.65,
};

export const DEFAULT_ADVENTURE_STATE: AdventureState = {
  completedZones: [],
  mistakes: [],
  audioSettings: DEFAULT_AUDIO_SETTINGS,
  unlockedAchievements: [],
};

export function loadAdventureState(): AdventureState {
  if (typeof window === 'undefined') return DEFAULT_ADVENTURE_STATE;
  try {
    const raw = window.localStorage.getItem(ADVENTURE_STORAGE_KEY);
    if (!raw) return DEFAULT_ADVENTURE_STATE;
    const parsed = JSON.parse(raw) as Partial<AdventureState>;
    return {
      completedZones: Array.isArray(parsed.completedZones) ? parsed.completedZones : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      audioSettings: {
        ...DEFAULT_AUDIO_SETTINGS,
        ...(parsed.audioSettings || {}),
      },
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
    };
  } catch {
    return DEFAULT_ADVENTURE_STATE;
  }
}

export function saveAdventureState(state: AdventureState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADVENTURE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AchievementDef {
  id: string;
  sealChar: string;
  sealPinyin: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  desc: string;
  category: 'lesson-5' | 'lesson-6' | 'stars' | 'journey';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-step',
    sealChar: '启',
    sealPinyin: 'qǐ',
    titleZh: '初涉学堂',
    titlePinyin: 'Chū shè xuétáng',
    titleEn: 'First Footstep',
    desc: 'Complete your first pavilion in Lesson 5 or Lesson 6.',
    category: 'journey',
  },
  {
    id: 'l5-vocab',
    sealChar: '字',
    sealPinyin: 'zì',
    titleZh: '静院识字',
    titlePinyin: 'Jìngyuàn shízì',
    titleEn: 'Courtyard Lexicon',
    desc: 'Master at least 7 words in Lesson 5.',
    category: 'lesson-5',
  },
  {
    id: 'l5-dialogue',
    sealChar: '茶',
    sealPinyin: 'chá',
    titleZh: '茶桌听谈',
    titlePinyin: 'Cházhuō tīngtán',
    titleEn: 'Tea Table Listener',
    desc: 'Complete the Lesson 5 Dialogue Pavilion.',
    category: 'lesson-5',
  },
  {
    id: 'l5-complete',
    sealChar: '五',
    sealPinyin: 'wǔ',
    titleZh: '第五课成',
    titlePinyin: 'Dì wǔ kè chéng',
    titleEn: 'Lesson 5 Traveler',
    desc: 'Complete all Lesson 5 pavilions and earn stars in at least 2 Lesson 5 games.',
    category: 'lesson-5',
  },
  {
    id: 'l6-vocab',
    sealChar: '货',
    sealPinyin: 'huò',
    titleZh: '夜市辨货',
    titlePinyin: 'Yèshì biànhuò',
    titleEn: 'Night Market Reader',
    desc: 'Master at least 8 words in Lesson 6.',
    category: 'lesson-6',
  },
  {
    id: 'l6-dialogue',
    sealChar: '灯',
    sealPinyin: 'dēng',
    titleZh: '街灯问路',
    titlePinyin: 'Jiēdēng wènlù',
    titleEn: 'Lantern Conversationalist',
    desc: 'Complete the Lesson 6 Dialogue Teahouse.',
    category: 'lesson-6',
  },
  {
    id: 'l6-complete',
    sealChar: '六',
    sealPinyin: 'liù',
    titleZh: '第六课成',
    titlePinyin: 'Dì liù kè chéng',
    titleEn: 'Lesson 6 Traveler',
    desc: 'Complete all Lesson 6 pavilions and earn stars in at least 2 Lesson 6 games.',
    category: 'lesson-6',
  },
  {
    id: 'star-collector',
    sealChar: '星',
    sealPinyin: 'xīng',
    titleZh: '星光雅集',
    titlePinyin: 'Xīngguāng yǎjí',
    titleEn: 'Starlight Scholar',
    desc: 'Collect 10 or more practice stars across lessons and Lantern Square.',
    category: 'stars',
  },
];

export const LESSON_5_VOCAB_IDS = [
  'l5-jintian',
  'l5-yue',
  'l5-hao',
  'l5-ri',
  'l5-xingqi',
  'l5-xingqiri',
  'l5-xiuxi',
  'l5-hui',
  'l5-zuofan',
  'l5-zuo',
  'l5-miantiaor',
  'l5-jiaozi',
  'l5-yixie',
  'l5-cai',
];

export const LESSON_6_VOCAB_IDS = [
  'l6-shouji',
  'l6-dianhua',
  'l6-haonum',
  'l6-mingtian',
  'l6-qu',
  'l6-nar',
  'l6-xiang',
  'l6-chaoshi',
  'l6-mai',
  'l6-dongxi',
  'l6-xie',
  'l6-niunai',
  'l6-chi',
  'l6-wanfan',
  'l6-nabian',
  'l6-baozi',
];

export interface LessonGameStats {
  stars: number;
  gamesPlayed: number;
  gamesWithStars: number;
  totalScoredGames: number;
  totalAvailableGames: number;
  maxStars: number;
}

export interface LanternSquareStats {
  stars: number;
  pavilionsCompleted: number;
  totalPavilions: number;
  maxStars: number;
}

export interface LessonCompletionSummary {
  vocabMastered: number;
  vocabTotal: number;
  vocabRequired: number;
  vocabDone: boolean;
  dialogueDone: boolean;
  grammarDone: boolean;
  practiceDone: boolean;
  completedCount: number;
  totalCorePavilions: number;
  isComplete: boolean;
  gameStats: LessonGameStats;
}

export function countLessonGameStars(
  lessonId: LessonId,
  scores?: GameScoresMap
): LessonGameStats {
  const map = scores ?? loadGameScores();
  let stars = 0;
  let gamesPlayed = 0;
  let gamesWithStars = 0;
  for (const k of SCORED_LESSON_GAME_KINDS) {
    const entry = map[`${lessonId}:${k}`];
    if (entry && entry.maxScore > 0) {
      const entryStars = Math.max(
        0,
        Math.min(
          3,
          typeof entry.stars === 'number'
            ? entry.stars
            : computeStars(entry.bestScore, entry.maxScore)
        )
      );
      stars += entryStars;
      gamesPlayed += 1;
      if (entryStars > 0) {
        gamesWithStars += 1;
      }
    }
  }
  return {
    stars,
    gamesPlayed,
    gamesWithStars,
    totalScoredGames: SCORED_LESSON_GAMES_COUNT,
    totalAvailableGames: TOTAL_LESSON_GAMES_COUNT,
    maxStars: MAX_LESSON_PRACTICE_STARS,
  };
}

export function computeLanternSquareStars(scores?: GameScoresMap): LanternSquareStats {
  const map = scores ?? loadGameScores();
  const listeningEntry = map[LANTERN_SQUARE_SCORE_KEYS.lanternListening];
  const sentenceEntry = map[LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard];
  const matchEntry = map[LANTERN_SQUARE_SCORE_KEYS.marketMatch];
  const memoryEntry = map[LANTERN_SQUARE_SCORE_KEYS.marketMemory];

  const entryStars = (entry?: GameScoresMap[string]) =>
    entry && entry.maxScore > 0 ? Math.max(0, Math.min(3, entry.stars ?? 0)) : 0;

  const stars =
    entryStars(listeningEntry) +
    entryStars(sentenceEntry) +
    Math.max(entryStars(matchEntry), entryStars(memoryEntry));

  const pavilionsCompleted = [
    Boolean(listeningEntry && listeningEntry.maxScore > 0),
    Boolean(sentenceEntry && sentenceEntry.maxScore > 0),
    Boolean(
      (matchEntry && matchEntry.maxScore > 0) ||
        (memoryEntry && memoryEntry.maxScore > 0)
    ),
  ].filter(Boolean).length;

  return {
    stars,
    pavilionsCompleted,
    totalPavilions: LANTERN_SQUARE_PAVILION_COUNT,
    maxStars: MAX_LANTERN_SQUARE_STARS,
  };
}

export function computeTotalPracticeStars(scores?: GameScoresMap): number {
  const map = scores ?? loadGameScores();
  return (
    countLessonGameStars('lesson-5', map).stars +
    countLessonGameStars('lesson-6', map).stars +
    computeLanternSquareStars(map).stars
  );
}

export function getLessonCompletionSummary(
  lessonId: LessonId,
  completedZones: readonly string[],
  masteredVocab: readonly string[],
  scores?: GameScoresMap
): LessonCompletionSummary {
  const map = scores ?? loadGameScores();
  const vocabIds = lessonId === 'lesson-5' ? LESSON_5_VOCAB_IDS : LESSON_6_VOCAB_IDS;
  const vocabTotal = vocabIds.length;
  const vocabRequired = lessonId === 'lesson-5' ? 7 : 8;
  const prefix = lessonId === 'lesson-5' ? 'l5-' : 'l6-';
  const vocabMastered = vocabIds.filter((id) => masteredVocab.includes(id)).length ||
    masteredVocab.filter((id) => id.startsWith(prefix)).length;

  const vocabDone =
    completedZones.includes(`${lessonId}:vocab`) || vocabMastered >= vocabRequired;
  const dialogueDone = completedZones.includes(`${lessonId}:dialogue`);
  const grammarDone = completedZones.includes(`${lessonId}:grammar`);
  const gameStats = countLessonGameStars(lessonId, map);
  const practiceDone = gameStats.gamesWithStars >= 2;

  const completedCount = [vocabDone, dialogueDone, grammarDone, practiceDone].filter(
    Boolean
  ).length;

  return {
    vocabMastered,
    vocabTotal,
    vocabRequired,
    vocabDone,
    dialogueDone,
    grammarDone,
    practiceDone,
    completedCount,
    totalCorePavilions: 4,
    isComplete: completedCount === 4,
    gameStats,
  };
}

export function evaluateAchievements(
  completedZones: string[],
  masteredVocab: string[],
  scores?: GameScoresMap
): string[] {
  const map = scores ?? loadGameScores();
  const unlocked: string[] = [];

  const l5 = getLessonCompletionSummary('lesson-5', completedZones, masteredVocab, map);
  const l6 = getLessonCompletionSummary('lesson-6', completedZones, masteredVocab, map);
  const square = computeLanternSquareStars(map);
  const totalStars = computeTotalPracticeStars(map);

  if (
    completedZones.length > 0 ||
    l5.gameStats.gamesPlayed > 0 ||
    l6.gameStats.gamesPlayed > 0 ||
    square.pavilionsCompleted > 0
  ) {
    unlocked.push('first-step');
  }
  if (l5.vocabDone) {
    unlocked.push('l5-vocab');
  }
  if (l5.dialogueDone) {
    unlocked.push('l5-dialogue');
  }
  if (l5.isComplete) {
    unlocked.push('l5-complete');
  }
  if (l6.vocabDone) {
    unlocked.push('l6-vocab');
  }
  if (l6.dialogueDone) {
    unlocked.push('l6-dialogue');
  }
  if (l6.isComplete) {
    unlocked.push('l6-complete');
  }
  if (totalStars >= 10) {
    unlocked.push('star-collector');
  }

  return unlocked;
}

export function activityLabel(type: MistakeActivityType): {
  zh: string;
  pinyin: string;
  en: string;
} {
  switch (type) {
    case 'explore':
      return { zh: '探景寻词', pinyin: 'Tàn jǐng xún cí', en: 'Explore & Collect' };
    case 'word-match':
      return { zh: '词义配对', pinyin: 'Cíyì pèiduì', en: 'Word Matching' };
    case 'sentence-builder':
      return { zh: '拼句长廊', pinyin: 'Pīn jù cháng láng', en: 'Sentence Builder' };
    case 'listening':
      return { zh: '听音寻灯', pinyin: 'Tīng yīn xún dēng', en: 'Listening Detective' };
    case 'missions':
      return { zh: '实景任务', pinyin: 'Shíjǐng rènwu', en: 'Interactive Missions' };
    case 'roleplay':
      return { zh: '角色扮演', pinyin: 'Juésè bànyǎn', en: 'Dialogue Roleplay' };
  }
}

export function loadMasteredVocab(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('zhongguo_zhilv_mastered_vocab_v1');
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function recordPracticeMistake(
  state: AdventureState,
  mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>
): AdventureState {
  // Avoid exact duplicate unresolved mistakes for same lesson/activity/prompt
  const key = `${mistake.lessonId}:${mistake.activityType}:${mistake.promptEn}:${mistake.correctAnswerZh}`;
  const exists = state.mistakes.some(
    (m) =>
      !m.reviewed &&
      `${m.lessonId}:${m.activityType}:${m.promptEn}:${m.correctAnswerZh}` === key
  );
  if (exists) return state;

  const entry: PracticeMistake = {
    ...mistake,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    reviewed: false,
  };
  const next: AdventureState = {
    ...state,
    mistakes: [entry, ...state.mistakes].slice(0, 60),
  };
  saveAdventureState(next);
  return next;
}

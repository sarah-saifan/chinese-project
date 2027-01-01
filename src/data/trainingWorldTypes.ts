import { ContentSourceKind } from '../components/SourceBadge';

export type TrainingScope = 'lesson-5' | 'lesson-6' | 'mixed';
export type TrainingDifficulty = 'easy' | 'standard' | 'challenge';

export type SignatureActivityId =
  | 'balloon'
  | 'time-traveler'
  | 'puzzle-master'
  | 'mystery-box'
  | 'acting-studio'
  | 'phone-chat';

export type SupportingModeId =
  | 'vocab'
  | 'reading'
  | 'listening'
  | 'cloze'
  | 'grammar'
  | 'hanzi';

export type TrainingActivityId = SignatureActivityId | SupportingModeId;

export interface TrainingOption {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
}

export interface ReviewRecord {
  id: string;
  label: string;
  promptZh?: string;
  promptPinyin?: string;
  promptEn: string;
  yourAnswerZh?: string;
  yourAnswerPinyin?: string;
  yourAnswerEn?: string;
  correctZh: string;
  correctPinyin: string;
  correctEn: string;
  correct: boolean;
  explanation?: string;
  audioZh?: string;
  source: ContentSourceKind;
}

export interface TrainingBestResult {
  score: number;
  maxScore: number;
  stars: number;
  completedAt: string;
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
}

export interface SavedActivitySession<T = unknown> {
  activityId: TrainingActivityId;
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeOptionalExtras: boolean;
  progressLabel: string;
  updatedAt: string;
  payload: T;
}

export interface TrainingWorldSaveState {
  version: 1;
  lastScope: TrainingScope;
  lastDifficulty: TrainingDifficulty;
  includeOptionalExtras: boolean;
  bestResults: Partial<Record<string, TrainingBestResult>>;
  sessions: Partial<Record<TrainingActivityId, SavedActivitySession>>;
}

export type BalloonChallengeKind =
  | 'vocab-recall'
  | 'meaning-match'
  | 'pinyin-match'
  | 'sentence-complete'
  | 'grammar-check'
  | 'listening'
  | 'comprehension';

export interface BalloonItem {
  id: string;
  kind: BalloonChallengeKind;
  kindLabel: string;
  colorHex: string;
  accentHex: string;
  sealChar: string;
  sealPinyin: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: ContentSourceKind;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  options: TrainingOption[];
  correctOptionId: string;
  explanation: string;
  hint: string;
}

export type TimeEraId = 'past' | 'present' | 'future';

export interface TimeEraTask {
  id: string;
  era: TimeEraId;
  taskKind: 'weekday' | 'calendar-pick' | 'date-build' | 'relative-date' | 'mixed-schedule';
  kindLabel: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: ContentSourceKind;
  year: number;
  month: number;
  day: number;
  targetYear: number;
  targetMonth: number;
  targetDay: number;
  weekdaySun0: number;
  anchorLabelZh?: string;
  anchorLabelPinyin?: string;
  anchorLabelEn?: string;
  promptEn: string;
  promptZh: string;
  promptPinyin: string;
  hint: string;
  explanation: string;
  options?: TrainingOption[];
  correctOptionId?: string;
  buildTiles?: {
    yearOptions: TrainingOption[];
    monthOptions: TrainingOption[];
    dayOptions: TrainingOption[];
    weekdayOptions: TrainingOption[];
    correctYearId: string;
    correctMonthId: string;
    correctDayId: string;
    correctWeekdayId: string;
  };
  calendar?: {
    year: number;
    month: number;
    targetDay: number;
    firstWeekdaySun0: number;
    daysInMonth: number;
  };
  answerZh: string;
  answerPinyin: string;
  answerEn: string;
}

export type SyntaxRole =
  | 'time'
  | 'subject'
  | 'modal'
  | 'verb'
  | 'place'
  | 'object'
  | 'adj'
  | 'particle';

export interface PuzzleChunk {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  role: SyntaxRole;
  roleLabel: string;
  isLocked?: boolean;
  isDistractor?: boolean;
}

export interface PuzzleMasterItem {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: ContentSourceKind;
  difficulty: TrainingDifficulty;
  english: string;
  structureLabel: string;
  chunks: PuzzleChunk[];
  correctOrder: string[];
  endingPunctuation: string;
  orderExplanation: string;
  hint: string;
  answerZh: string;
  answerPinyin: string;
  isCompoundFusion?: boolean;
}

export type MysteryBoxKind =
  | 'vocabulary'
  | 'grammar'
  | 'listening'
  | 'sentence-completion'
  | 'reading'
  | 'dialogue-response'
  | 'imperial-synthesis';

export type MysteryBoxVisual =
  | 'brocade-pouch'
  | 'jade-box'
  | 'crimson-chest'
  | 'bamboo-tube'
  | 'porcelain-jar'
  | 'brass-coffer'
  | 'imperial-seal';

export interface MysteryBoxItem {
  id: string;
  boxNumber: number;
  visual: MysteryBoxVisual;
  rarity: 'Common' | 'Scholar' | 'Imperial';
  boxTitleZh: string;
  boxTitlePinyin: string;
  boxTitleEn: string;
  curioZh: string;
  curioPinyin: string;
  curioEn: string;
  kind: MysteryBoxKind;
  kindLabel: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: ContentSourceKind;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  passageZh?: string;
  passagePinyin?: string;
  passageEn?: string;
  options: TrainingOption[];
  correctOptionId: string;
  hint: string;
  explanation: string;
}

export interface CanonicalDialogueLine {
  id: string;
  speakerZh: string;
  speakerPinyin: string;
  speakerEn: string;
  zh: string;
  pinyin: string;
  en: string;
}

export interface CanonicalDialogueScript {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  label: string;
  audioTrack: string;
  settingZh: string;
  settingPinyin: string;
  settingEn: string;
  speakers: {
    zh: string;
    pinyin: string;
    en: string;
    portraitUrl?: string;
  }[];
  lines: CanonicalDialogueLine[];
  source: ContentSourceKind;
}

export interface ChatTurnTarget {
  lineId: string;
  acceptableAnswers: string[];
  fillBlankPromptZh?: string;
  fillBlankPromptPinyin?: string;
  fillBlankOptions?: TrainingOption[];
  correctFillOptionId?: string;
  intentCueEn: string;
  hintKeywords: string;
  pinyinGuide: string;
}

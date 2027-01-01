import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Headphones,
  Layers,
  PenTool,
  Play,
  Sparkles,
  Star,
  Type,
} from 'lucide-react';
import {
  PracticeMistake,
  computeLanternSquareStars,
} from '../../data/adventureState';
import {
  GameScoresMap,
  LANTERN_SQUARE_SCORE_KEYS,
  LISTENING_PROMPTS,
  SENTENCE_PUZZLES,
  loadGameScores,
  saveGameScore,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { TRAINING_WORLD_ASSETS } from '../../data/trainingWorldAssets';
import {
  clearTrainingSession,
  getActivityBestStars,
  loadTrainingWorldState,
  recordTrainingResult,
  saveTrainingWorldState,
  upsertTrainingSession,
} from '../../data/trainingWorldState';
import {
  SignatureActivityId,
  TrainingActivityId,
  TrainingDifficulty,
  TrainingScope,
  TrainingWorldSaveState,
} from '../../data/trainingWorldTypes';
import { playChime, stopSpeech } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { ListeningDetectiveGame } from '../games/ListeningDetectiveGame';
import { MemoryChallengeGame } from '../games/MemoryChallengeGame';
import { SentenceBuilderGame } from '../games/SentenceBuilderGame';
import { StarRow } from '../games/StarRow';
import { WordMatchingGame } from '../games/WordMatchingGame';
import { DialogueActingStudio } from '../training/actingStudio/DialogueActingStudio';
import { BalloonChallenge } from '../training/balloon/BalloonChallenge';
import { MysteryBox } from '../training/mysteryBox/MysteryBox';
import { PhoneChatSimulation } from '../training/phoneChat/PhoneChatSimulation';
import { PuzzleMaster } from '../training/puzzleMaster/PuzzleMaster';
import { TrainingScopeControls } from '../training/shared/TrainingScopeControls';
import { HanziWritingPad } from '../training/supporting/HanziWritingPad';
import { QuickPracticeBench } from '../training/supporting/QuickPracticeBench';
import { TimeTraveler } from '../training/timeTraveler/TimeTraveler';

interface TrainingWorldProps {
  muted: boolean;
  onReturnToCity: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onScoreSaved?: () => void;
}

interface LandmarkConfig {
  id: SignatureActivityId;
  zh: string;
  pinyin: string;
  en: string;
  subtitle: string;
  description: string;
  sealChar: string;
  sealPinyin: string;
  mapX: number;
  mapY: number;
  previewImage: string;
  zoneLabel: string;
  availableText: string;
}

const WORLD_LANDMARKS: LandmarkConfig[] = [
  {
    id: 'balloon',
    zh: '气球挑战',
    pinyin: 'Qìqiú tiǎozhàn',
    en: 'Balloon Challenge',
    subtitle: 'Sky Terrace · Pop & Discover',
    description:
      'Step onto the sunset sky terrace and pop painted silk balloons drifting over misty valleys to reveal mixed vocabulary, Pinyin, grammar, listening, and comprehension challenges.',
    sealChar: '球',
    sealPinyin: 'qiú',
    mapX: 18,
    mapY: 25,
    previewImage: TRAINING_WORLD_ASSETS.balloonFestival,
    zoneLabel: '01 · Sky Terrace',
    availableText: '6–10 floating balloons · Redemption wave',
  },
  {
    id: 'time-traveler',
    zh: '时光旅人',
    pinyin: 'Shíguāng lǚrén',
    en: 'Time Traveler',
    subtitle: 'Celestial Observatory · 3 Eras',
    description:
      'Enter the bronze armillary sphere observatory to travel across Past, Present, and Future using dynamically generated dates, exact Gregorian weekdays, and leap-year gates.',
    sealChar: '时',
    sealPinyin: 'shí',
    mapX: 56,
    mapY: 24,
    previewImage: TRAINING_WORLD_ASSETS.timePortal,
    zoneLabel: '02 · Observatory Peak',
    availableText: 'Past, Present & Future calendar gates',
  },
  {
    id: 'puzzle-master',
    zh: '拼词大师',
    pinyin: 'Pīncí dàshī',
    en: 'Puzzle Master',
    subtitle: 'Woodcarver Workshop · Syntax Rail',
    description:
      'Reorder beveled Chinese woodblocks directly on a carved rosewood rail around brass-locked anchor pins — or switch to Classic Sentence Builder mode inside the workshop.',
    sealChar: '拼',
    sealPinyin: 'pīn',
    mapX: 17,
    mapY: 53,
    previewImage: TRAINING_WORLD_ASSETS.puzzleWorkshop,
    zoneLabel: '03 · Timber Workshop',
    availableText: 'Workshop rail + Classic Builder mode',
  },
  {
    id: 'mystery-box',
    zh: '锦囊百宝',
    pinyin: 'Jǐnnáng bǎibǎo',
    en: 'Mystery Box',
    subtitle: 'Imperial Treasure Hall · Sealed Coffers',
    description:
      'Walk the lantern-lit colonnade and break the wax seal on antique brocade pouches, jade chests, and porcelain jars concealing surprise Mandarin challenges.',
    sealChar: '宝',
    sealPinyin: 'bǎo',
    mapX: 84,
    mapY: 44,
    previewImage: TRAINING_WORLD_ASSETS.treasureHall,
    zoneLabel: '04 · Treasure Hall',
    availableText: '6 sealed coffers + Imperial Vault',
  },
  {
    id: 'acting-studio',
    zh: '对白剧场',
    pinyin: 'Duìbái jùchǎng',
    en: 'Dialogue Acting Studio',
    subtitle: 'Courtyard Theatre · Live Stage',
    description:
      'Cast yourself in verbatim Lesson 5 & 6 textbook scenes on an illuminated courtyard stage, listen to your scene partner, record your voice, and self-review honestly.',
    sealChar: '演',
    sealPinyin: 'yǎn',
    mapX: 86,
    mapY: 74,
    previewImage: TRAINING_WORLD_ASSETS.actingStage,
    zoneLabel: '05 · Courtyard Stage',
    availableText: 'Voice recording & self-comparison',
  },
  {
    id: 'phone-chat',
    zh: '手机对话',
    pinyin: 'Shǒujī duìhuà',
    en: 'Phone Chat Simulation',
    subtitle: 'Teahouse Bridge · Pinyin IME',
    description:
      'Converse with textbook characters on a dusk-lit teahouse bridge using a realistic smartphone interface with an active curriculum-scoped Pinyin-to-Hanzi IME.',
    sealChar: '信',
    sealPinyin: 'xìn',
    mapX: 59,
    mapY: 80,
    previewImage: TRAINING_WORLD_ASSETS.phoneBackdrop,
    zoneLabel: '06 · Teahouse Bridge',
    availableText: 'Active Pinyin → Hanzi messaging',
  },
];

type AtelierId = 'listening' | 'vocab' | 'reading' | 'cloze' | 'grammar' | 'hanzi';
type ActiveViewId = TrainingActivityId;

const ATELIER_ITEMS: {
  id: AtelierId;
  zh: string;
  pinyin: string;
  en: string;
  desc: string;
  kindLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'listening',
    zh: '听音寻灯',
    pinyin: 'Tīng yīn xún dēng',
    en: 'Listening Detective',
    desc: 'Listen to spoken L5 & L6 words and pick the match',
    kindLabel: 'Classic Audio Game',
    icon: Headphones,
  },
  {
    id: 'vocab',
    zh: '夜市寻宝',
    pinyin: 'Yèshì xúnbǎo',
    en: 'Word Matching & Memory',
    desc: 'Match words to meanings or flip memory pairs',
    kindLabel: 'Classic Vocab Games',
    icon: Layers,
  },
  {
    id: 'reading',
    zh: '阅读理解',
    pinyin: 'Yuèdú lǐjiě',
    en: 'Reading',
    desc: 'Short textbook passages & comprehension',
    kindLabel: 'Focused Bench',
    icon: BookOpen,
  },
  {
    id: 'cloze',
    zh: '组句补全',
    pinyin: 'Zǔjù bǔquán',
    en: 'Completion',
    desc: 'Fill missing key verbs & quantifiers',
    kindLabel: 'Focused Bench',
    icon: Type,
  },
  {
    id: 'grammar',
    zh: '语法运用',
    pinyin: 'Yǔfǎ yùnyòng',
    en: 'Grammar',
    desc: 'Pattern checks & negative transformations',
    kindLabel: 'Focused Bench',
    icon: Sparkles,
  },
  {
    id: 'hanzi',
    zh: '汉字书写',
    pinyin: 'Hànzì shūxiě',
    en: 'Hanzi Writing',
    desc: 'High-DPI rice-grid tracing canvas',
    kindLabel: 'Calligraphy Pad',
    icon: PenTool,
  },
];

const ACTIVITY_TITLES: Record<ActiveViewId, { zh: string; pinyin: string; en: string }> = {
  balloon: { zh: '气球挑战', pinyin: 'Qìqiú tiǎozhàn', en: 'Balloon Challenge' },
  'time-traveler': { zh: '时光旅人', pinyin: 'Shíguāng lǚrén', en: 'Time Traveler' },
  'puzzle-master': { zh: '拼词大师', pinyin: 'Pīncí dàshī', en: 'Puzzle Master' },
  'mystery-box': { zh: '锦囊百宝', pinyin: 'Jǐnnáng bǎibǎo', en: 'Mystery Box' },
  'acting-studio': { zh: '对白剧场', pinyin: 'Duìbái jùchǎng', en: 'Dialogue Acting Studio' },
  'phone-chat': { zh: '手机对话', pinyin: 'Shǒujī duìhuà', en: 'Phone Chat Simulation' },
  vocab: { zh: '夜市寻宝', pinyin: 'Yèshì xúnbǎo', en: 'Word Matching & Memory' },
  reading: { zh: '阅读理解', pinyin: 'Yuèdú lǐjiě', en: 'Reading Bench' },
  listening: { zh: '听音寻灯', pinyin: 'Tīng yīn xún dēng', en: 'Listening Detective' },
  cloze: { zh: '组句补全', pinyin: 'Zǔjù bǔquán', en: 'Completion Bench' },
  grammar: { zh: '语法运用', pinyin: 'Yǔfǎ yùnyòng', en: 'Grammar Bench' },
  hanzi: { zh: '汉字书写', pinyin: 'Hànzì shūxiě', en: 'Hanzi Writing Pad' },
};

export const TrainingWorld: React.FC<TrainingWorldProps> = ({
  muted,
  onReturnToCity,
  onMistake,
  onScoreSaved,
}) => {
  const [twState, setTwState] = useState<TrainingWorldSaveState>(() => loadTrainingWorldState());
  const [classicScores, setClassicScores] = useState<GameScoresMap>(() => loadGameScores());
  const [activeId, setActiveId] = useState<ActiveViewId | null>(null);
  const [hoveredLandmark, setHoveredLandmark] = useState<SignatureActivityId | null>(null);
  const [focusedLandmark, setFocusedLandmark] = useState<SignatureActivityId>('balloon');
  const [marketMode, setMarketMode] = useState<'match' | 'memory'>('match');
  const [puzzleMode, setPuzzleMode] = useState<'workshop' | 'classic'>('workshop');

  const scope = twState.lastScope;
  const difficulty = twState.lastDifficulty;
  const includeExtras = twState.includeOptionalExtras;

  const scopedLessons = useMemo(
    () => (scope === 'mixed' ? (['lesson-5', 'lesson-6'] as const) : ([scope] as const)),
    [scope]
  );

  const combinedListening = useMemo(
    () => scopedLessons.flatMap((id) => LISTENING_PROMPTS[id]),
    [scopedLessons]
  );
  const combinedSentences = useMemo(
    () => scopedLessons.flatMap((id) => SENTENCE_PUZZLES[id]),
    [scopedLessons]
  );
  const combinedVocab = useMemo(
    () => scopedLessons.flatMap((id) => LESSON_WORLDS[id].vocabulary),
    [scopedLessons]
  );

  const updateSettings = (
    patch: Partial<
      Pick<TrainingWorldSaveState, 'lastScope' | 'lastDifficulty' | 'includeOptionalExtras'>
    >
  ) => {
    setTwState((prev) => {
      const next: TrainingWorldSaveState = { ...prev, ...patch };
      saveTrainingWorldState(next);
      return next;
    });
  };

  const handleSaveSession = (
    activityId: TrainingActivityId,
    progressLabel: string,
    payload: unknown
  ) => {
    setTwState((prev) =>
      upsertTrainingSession(prev, {
        activityId,
        scope,
        difficulty,
        includeOptionalExtras: includeExtras,
        progressLabel,
        updatedAt: new Date().toISOString(),
        payload,
      })
    );
  };

  const handleComplete = (activityId: TrainingActivityId, score: number, maxScore: number) => {
    setTwState((prev) => {
      const cleared = clearTrainingSession(prev, activityId);
      return recordTrainingResult(cleared, activityId, scope, difficulty, score, maxScore);
    });
    onScoreSaved?.();
  };

  const handleSaveClassic = (key: string, score: number, maxScore: number) => {
    setClassicScores((prev) => saveGameScore(prev, key, score, maxScore));
    onScoreSaved?.();
  };

  const handleLaunch = (id: ActiveViewId) => {
    stopSpeech();
    playChime('enter', muted);
    setActiveId(id);
    if (WORLD_LANDMARKS.some((l) => l.id === id)) {
      setFocusedLandmark(id as SignatureActivityId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    stopSpeech();
    playChime('select', muted);
    setActiveId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextDifficulty = (next: TrainingDifficulty) => {
    updateSettings({ lastDifficulty: next });
  };

  const activeLandmarkId = hoveredLandmark ?? focusedLandmark;
  const activeLandmark =
    WORLD_LANDMARKS.find((l) => l.id === activeLandmarkId) ?? WORLD_LANDMARKS[0];
  const classicStats = computeLanternSquareStars(classicScores);
  const signatureStars = WORLD_LANDMARKS.reduce(
    (sum, l) => sum + getActivityBestStars(twState.bestResults, l.id),
    0
  );
  const pausedSessions = Object.values(twState.sessions).filter(Boolean);
  const activeMeta = activeId ? ACTIVITY_TITLES[activeId] : null;

  const getAtelierStars = (id: AtelierId): number => {
    if (id === 'listening') {
      return classicScores[LANTERN_SQUARE_SCORE_KEYS.lanternListening]?.stars ?? 0;
    }
    if (id === 'vocab') {
      return Math.max(
        classicScores[LANTERN_SQUARE_SCORE_KEYS.marketMatch]?.stars ?? 0,
        classicScores[LANTERN_SQUARE_SCORE_KEYS.marketMemory]?.stars ?? 0
      );
    }
    return getActivityBestStars(twState.bestResults, id);
  };

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-x-hidden bg-[#10201E]"
      aria-label="Training World — Unified Practice & Game Sanctuary"
    >
      {activeId ? (
        /* Active Experience Stage */
        <div className="relative min-h-[calc(100vh-4rem)] bg-[#10201E]">
          <div className="mx-auto max-w-[1280px] space-y-5 px-4 pb-16 pt-6 md:px-8 md:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <LocationBreadcrumb
                currentZh="演练天地"
                currentPinyin="Yǎnliàn Tiāndì"
                currentEn="Training World"
                onCurrentClick={handleBackToHub}
                subLocation={
                  activeMeta
                    ? {
                        zh: activeMeta.zh,
                        pinyin: activeMeta.pinyin,
                        en: activeMeta.en,
                        onBack: handleBackToHub,
                      }
                    : undefined
                }
                onReturnToCity={onReturnToCity}
              />

              <button
                type="button"
                onClick={handleBackToHub}
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#D5A34A]/50 bg-[#182D2B]/90 px-4 py-2 text-xs font-medium text-[#F1E5CC] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>World Map</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <TrainingScopeControls
                compact
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
                onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
                onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
              />

              {activeId === 'puzzle-master' && (
                <div
                  className="inline-flex items-center gap-1 border border-[#D5A34A]/45 bg-[#10201E]/90 p-1"
                  role="tablist"
                  aria-label="Sentence activity mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={puzzleMode === 'workshop'}
                    onClick={() => setPuzzleMode('workshop')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      puzzleMode === 'workshop'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Workshop Rail
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={puzzleMode === 'classic'}
                    onClick={() => setPuzzleMode('classic')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      puzzleMode === 'classic'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Classic Builder
                  </button>
                </div>
              )}

              {activeId === 'vocab' && (
                <div
                  className="inline-flex items-center gap-1 border border-[#D5A34A]/45 bg-[#10201E]/90 p-1"
                  role="tablist"
                  aria-label="Vocabulary game mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={marketMode === 'match'}
                    onClick={() => setMarketMode('match')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      marketMode === 'match'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Word Matching
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={marketMode === 'memory'}
                    onClick={() => setMarketMode('memory')}
                    className={`min-h-[34px] px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      marketMode === 'memory'
                        ? 'bg-[#8F2028] text-[#F1E5CC]'
                        : 'text-[#E5C17B]/85 hover:text-[#F1E5CC]'
                    }`}
                  >
                    Memory Flip
                  </button>
                </div>
              )}
            </div>

            {activeId === 'balloon' && (
              <BalloonChallenge
                key={`balloon-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions.balloon as never}
                onSaveSession={(label, payload) => handleSaveSession('balloon', label, payload)}
                onComplete={(s, m) => handleComplete('balloon', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'time-traveler' && (
              <TimeTraveler
                key={`time-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['time-traveler'] as never}
                onSaveSession={(label, payload) =>
                  handleSaveSession('time-traveler', label, payload)
                }
                onComplete={(s, m) => handleComplete('time-traveler', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'puzzle-master' &&
              (puzzleMode === 'workshop' ? (
                <PuzzleMaster
                  key={`puzzle-${scope}-${difficulty}`}
                  scope={scope}
                  difficulty={difficulty}
                  muted={muted}
                  savedSession={twState.sessions['puzzle-master'] as never}
                  onSaveSession={(label, payload) =>
                    handleSaveSession('puzzle-master', label, payload)
                  }
                  onComplete={(s, m) => handleComplete('puzzle-master', s, m)}
                  onBackToHub={handleBackToHub}
                  onNextDifficulty={handleNextDifficulty}
                />
              ) : (
                <SentenceBuilderGame
                  puzzles={combinedSentences}
                  muted={muted}
                  onComplete={(s, m) =>
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard, s, m)
                  }
                  onMistake={onMistake}
                />
              ))}

            {activeId === 'mystery-box' && (
              <MysteryBox
                key={`mystery-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions['mystery-box'] as never}
                onSaveSession={(label, payload) => handleSaveSession('mystery-box', label, payload)}
                onComplete={(s, m) => handleComplete('mystery-box', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'acting-studio' && (
              <DialogueActingStudio
                key={`acting-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['acting-studio'] as never}
                onSaveSession={(label, payload) =>
                  handleSaveSession('acting-studio', label, payload)
                }
                onComplete={(s, m) => handleComplete('acting-studio', s, m)}
                onBackToHub={handleBackToHub}
              />
            )}

            {activeId === 'phone-chat' && (
              <PhoneChatSimulation
                key={`chat-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['phone-chat'] as never}
                onSaveSession={(label, payload) => handleSaveSession('phone-chat', label, payload)}
                onComplete={(s, m) => handleComplete('phone-chat', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'listening' && (
              <ListeningDetectiveGame
                key={`classic-listen-${scope}`}
                prompts={combinedListening}
                accent="imperial"
                muted={muted}
                onComplete={(s, m) =>
                  handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.lanternListening, s, m)
                }
                onMistake={onMistake}
              />
            )}

            {activeId === 'vocab' &&
              (marketMode === 'match' ? (
                <WordMatchingGame
                  key={`classic-match-${scope}`}
                  items={combinedVocab}
                  accent="imperial"
                  muted={muted}
                  onComplete={(s, m) =>
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.marketMatch, s, m)
                  }
                  onMistake={onMistake}
                />
              ) : (
                <MemoryChallengeGame
                  key={`classic-mem-${scope}`}
                  items={combinedVocab}
                  accent="imperial"
                  muted={muted}
                  onComplete={(s, m) =>
                    handleSaveClassic(LANTERN_SQUARE_SCORE_KEYS.marketMemory, s, m)
                  }
                  onMistake={onMistake}
                />
              ))}

            {activeId === 'hanzi' && (
              <HanziWritingPad
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                onBackToHub={handleBackToHub}
              />
            )}

            {(activeId === 'reading' || activeId === 'cloze' || activeId === 'grammar') && (
              <QuickPracticeBench
                mode={activeId}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                onBackToHub={handleBackToHub}
              />
            )}
          </div>
        </div>
      ) : (
        /* Unified Illustrated World Map Hub */
        <>
          {/* Hero Panoramic Interactive Map (Desktop Full-Stage) */}
          <div className="relative w-full overflow-hidden bg-[#10201E]">
            {/* Desktop Interactive Landmark Map */}
            <div className="relative hidden w-full lg:block lg:min-h-[680px] xl:min-h-[760px]">
              <img
                src={TRAINING_WORLD_ASSETS.worldPanorama}
                alt="Hand-painted panoramic Chinese training sanctuary featuring six interactive destinations connected by stone pathways and an arched bridge"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700"
                style={{
                  transform: hoveredLandmark ? 'scale(1.018)' : 'scale(1)',
                }}
              />

              {/* Subtle twilight vignette so overlaid UI remains effortlessly readable */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,32,30,0.68) 0%, rgba(16,32,30,0.12) 26%, rgba(16,32,30,0.10) 64%, rgba(16,32,30,0.92) 100%)',
                }}
              />

              <AtmosphereOverlay intensity="subtle" />

              {/* Top Bar Overlay: Breadcrumb + Title + Total Stars */}
              <div className="relative z-20 mx-auto flex max-w-[1400px] items-start justify-between gap-6 px-8 pt-6">
                <div className="space-y-2.5">
                  <LocationBreadcrumb
                    currentZh="演练天地"
                    currentPinyin="Yǎnliàn Tiāndì"
                    currentEn="Training World"
                    onReturnToCity={onReturnToCity}
                  />
                  <div className="flex items-end gap-4">
                    <ChineseText
                      as="h1"
                      zh="演练天地"
                      pinyin="Yǎnliàn Tiāndì"
                      size="xl"
                      tone="light"
                      align="left"
                      zhClassName="text-4xl leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
                      pinyinClassName="text-sm text-[#E5C17B] mt-1"
                    />
                    <span className="pb-1 font-display text-lg tracking-[0.14em] text-[#F1E5CC]/92 drop-shadow">
                      Training World
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 border border-[#D5A34A]/45 bg-[#10201E]/78 px-4 py-2.5 backdrop-blur-md">
                  <Star className="h-4 w-4 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
                  <div className="text-right tabular-nums">
                    <p className="text-xs font-semibold text-[#F1E5CC]">
                      {signatureStars + classicStats.stars} Training Stars
                    </p>
                    <p className="text-[11px] text-[#E5C17B]/85">
                      6 realms · 6 skill benches
                    </p>
                  </div>
                </div>
              </div>

              {/* Painted Landmark Radial Emphasis Glows */}
              {WORLD_LANDMARKS.map((landmark) => {
                const isLit = activeLandmarkId === landmark.id;
                return (
                  <div
                    key={`halo-${landmark.id}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
                    style={{
                      left: `${landmark.mapX}%`,
                      top: `${landmark.mapY}%`,
                      width: '20%',
                      height: '28%',
                      background:
                        'radial-gradient(ellipse at center, rgba(229,193,123,0.42) 0%, rgba(213,163,74,0.16) 46%, transparent 74%)',
                      opacity: isLit ? 1 : 0,
                      mixBlendMode: 'screen',
                    }}
                  />
                );
              })}

              {/* 6 Interactive Architectural Landmark Pins */}
              {WORLD_LANDMARKS.map((landmark, idx) => {
                const isActive = activeLandmarkId === landmark.id;
                const stars = getActivityBestStars(twState.bestResults, landmark.id);
                const resume = twState.sessions[landmark.id]?.progressLabel;

                return (
                  <button
                    key={landmark.id}
                    type="button"
                    onMouseEnter={() => {
                      setHoveredLandmark(landmark.id);
                      setFocusedLandmark(landmark.id);
                    }}
                    onMouseLeave={() => setHoveredLandmark(null)}
                    onFocus={() => setFocusedLandmark(landmark.id)}
                    onClick={() => handleLaunch(landmark.id)}
                    style={{
                      left: `${landmark.mapX}%`,
                      top: `${landmark.mapY}%`,
                    }}
                    aria-label={`Enter ${landmark.en} (${landmark.zh}, ${landmark.pinyin})`}
                    className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 focus:outline-none ${
                      isActive ? 'z-30 scale-105' : 'hover:scale-105'
                    }`}
                  >
                    <div
                      className="animate-float-lantern flex flex-col items-center"
                      style={{ animationDelay: `${idx * 0.55}s` }}
                    >
                      <div
                        className={`flex items-center gap-2.5 border px-3 py-2 backdrop-blur-md transition-all duration-200 ${
                          isActive
                            ? 'border-[#E5C17B] bg-[#10201E]/95 shadow-[0_12px_28px_rgba(0,0,0,0.72),0_0_24px_rgba(229,193,123,0.4)]'
                            : 'border-[#D5A34A]/60 bg-[#10201E]/82 group-hover:border-[#E5C17B] group-hover:bg-[#10201E]/94'
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
                            isActive
                              ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                              : 'border-[#D5A34A]/60 bg-[#182D2B] text-[#E5C17B]'
                          }`}
                        >
                          <ChineseText
                            zh={landmark.sealChar}
                            pinyin={landmark.sealPinyin}
                            size="seal"
                            tone="inherit"
                            align="center"
                            zhClassName="text-sm leading-none"
                            pinyinClassName="text-[8px] text-[#E5C17B] mt-0.5"
                          />
                        </span>
                        <div className="text-left">
                          <span className="block font-display text-[11px] font-semibold tracking-[0.06em] text-[#F1E5CC] whitespace-nowrap">
                            {landmark.en}
                          </span>
                          <ChineseText
                            zh={landmark.zh}
                            pinyin={landmark.pinyin}
                            size="xs"
                            tone="light"
                            align="left"
                            className="mt-0.5"
                            zhClassName="text-xs leading-none whitespace-nowrap"
                            pinyinClassName="text-[9px] text-[#E5C17B]/90 leading-tight whitespace-nowrap"
                          />
                          {(stars > 0 || resume) && (
                            <span className="mt-0.5 block text-[9px] font-medium text-[#E5C17B] whitespace-nowrap">
                              {resume ? 'In progress' : `${stars}/3 stars`}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`h-3.5 w-px ${isActive ? 'bg-[#E5C17B]' : 'bg-[#D5A34A]/70'}`}
                      />
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rotate-45 border ${
                          isActive
                            ? 'border-[#F1E5CC] bg-[#E5C17B] shadow-[0_0_12px_rgba(229,193,123,0.9)]'
                            : 'border-[#D5A34A] bg-[#8F2028]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Anchored Bottom Lacquer Destination Plaque */}
              <div className="absolute inset-x-0 bottom-0 z-20 mx-auto max-w-[1400px] px-8 pb-7">
                <div className="lacquer-surface imperial-shadow grid items-center gap-6 border border-[#D5A34A]/45 p-5 backdrop-blur-md grid-cols-[200px_1fr_auto]">
                  <div className="relative h-28 overflow-hidden border border-[#D5A34A]/40 bg-[#10201E]">
                    <img
                      src={activeLandmark.previewImage}
                      alt={activeLandmark.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-semibold text-[#E5C17B]">
                      {activeLandmark.zoneLabel}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#E5C17B]/90">
                      <span>{activeLandmark.subtitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F1E5CC]/75">{activeLandmark.availableText}</span>
                      {twState.sessions[activeLandmark.id] && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#E5C17B]">
                            Saved: {twState.sessions[activeLandmark.id]?.progressLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-4">
                      <ChineseText
                        as="h2"
                        zh={activeLandmark.zh}
                        pinyin={activeLandmark.pinyin}
                        size="lg"
                        tone="light"
                        align="left"
                        zhClassName="text-2xl leading-none"
                        pinyinClassName="text-xs text-[#E5C17B] mt-1"
                      />
                      <span className="font-display text-lg font-semibold tracking-[0.06em] text-[#F1E5CC]">
                        {activeLandmark.en}
                      </span>
                      <StarRow
                        stars={getActivityBestStars(twState.bestResults, activeLandmark.id)}
                        size="sm"
                      />
                    </div>

                    <p className="max-w-2xl text-xs leading-relaxed text-[#F1E5CC]/84 md:text-sm">
                      {activeLandmark.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLaunch(activeLandmark.id)}
                    className="group inline-flex min-h-[48px] shrink-0 items-center gap-2.5 border border-[#E5C17B]/85 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                    <span>
                      {twState.sessions[activeLandmark.id] ? 'Resume' : 'Enter'} {activeLandmark.en}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B] transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile & Tablet Illustrated World Experience (Dedicated Touch Layout) */}
            <div className="relative lg:hidden">
              <div className="relative h-64 overflow-hidden sm:h-72">
                <img
                  src={TRAINING_WORLD_ASSETS.worldPanorama}
                  alt="Panoramic Chinese training sanctuary"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-[#10201E]/70 via-[#10201E]/25 to-[#10201E]"
                />
                <div className="absolute inset-x-0 top-0 px-4 pt-5 sm:px-6">
                  <LocationBreadcrumb
                    currentZh="演练天地"
                    currentPinyin="Yǎnliàn Tiāndì"
                    currentEn="Training World"
                    onReturnToCity={onReturnToCity}
                  />
                </div>
                <div className="absolute inset-x-0 bottom-4 px-4 sm:px-6">
                  <ChineseText
                    as="h1"
                    zh="演练天地"
                    pinyin="Yǎnliàn Tiāndì"
                    en="Training World · One Unified Sanctuary"
                    size="lg"
                    tone="light"
                    align="left"
                    zhClassName="text-3xl leading-none"
                    pinyinClassName="text-sm text-[#E5C17B] mt-1"
                    enClassName="text-xs text-[#F1E5CC]/85 mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-4 px-4 pb-6 pt-2 sm:grid-cols-2 sm:px-6">
                {WORLD_LANDMARKS.map((landmark) => {
                  const stars = getActivityBestStars(twState.bestResults, landmark.id);
                  const resume = twState.sessions[landmark.id]?.progressLabel;
                  return (
                    <button
                      key={landmark.id}
                      type="button"
                      onClick={() => handleLaunch(landmark.id)}
                      className="group overflow-hidden border border-[#D5A34A]/45 bg-[#10201E] text-left transition-colors hover:border-[#E5C17B]"
                    >
                      <div className="relative h-36 overflow-hidden bg-[#182D2B]">
                        <img
                          src={landmark.previewImage}
                          alt={landmark.en}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#10201E] via-black/25 to-transparent"
                        />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                          <ChineseText
                            zh={landmark.zh}
                            pinyin={landmark.pinyin}
                            size="sm"
                            tone="light"
                            align="left"
                          />
                          <StarRow stars={stars} size="sm" />
                        </div>
                      </div>
                      <div className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#F1E5CC]">
                            {landmark.en}
                          </span>
                          <span className="text-[11px] font-medium text-[#E5C17B]">
                            {resume ? 'Resume' : 'Enter →'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#F1E5CC]/78">
                          {landmark.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Below the Map: Global Curriculum Controls + Saved Session + Supporting Practice Atelier */}
          <div className="mx-auto max-w-[1320px] space-y-8 px-4 pb-16 pt-8 md:px-8">
            <TrainingScopeControls
              scope={scope}
              difficulty={difficulty}
              includeExtras={includeExtras}
              onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
              onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
              onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
            />

            {pausedSessions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[#D5A34A]/55 bg-[#182D2B]/75 px-5 py-3.5">
                <p className="text-xs text-[#F1E5CC] md:text-sm">
                  <strong className="text-[#E5C17B]">Continue where you left off:</strong>{' '}
                  {ACTIVITY_TITLES[pausedSessions[0]!.activityId].en} —{' '}
                  <span className="text-[#F1E5CC]/80">{pausedSessions[0]!.progressLabel}</span>
                </p>
                <button
                  type="button"
                  onClick={() => handleLaunch(pausedSessions[0]!.activityId)}
                  className="inline-flex min-h-[40px] items-center gap-2 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Resume Session</span>
                </button>
              </div>
            )}

            {/* Supporting Practice Atelier — Consolidated Classic Games & Focused Benches (No Duplicates) */}
            <div className="space-y-5 border-t border-[#D5A34A]/25 pt-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-semibold text-[#F1E5CC] md:text-2xl">
                    Supporting Practice Atelier
                  </h2>
                  <p className="max-w-2xl text-xs leading-relaxed text-[#F1E5CC]/76 md:text-sm">
                    Classic festival listening, matching, and memory games unified right alongside reading, sentence completion, grammar, and Hanzi writing — with zero duplicate activities.
                  </p>
                </div>
                <span className="text-xs text-[#E5C17B] tabular-nums">
                  {classicStats.stars} / {classicStats.maxStars} Classic Stars · L5 &amp; L6
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ATELIER_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const stars = getAtelierStars(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLaunch(item.id)}
                      className="group flex flex-col justify-between gap-3 border border-[#D5A34A]/32 bg-[#182D2B]/55 p-4 text-left transition-all duration-200 hover:border-[#E5C17B] hover:bg-[#182D2B]/90"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/45 bg-[#10201E] text-[#E5C17B] transition-colors group-hover:bg-[#8F2028] group-hover:text-[#F1E5CC]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <ChineseText
                            zh={item.zh}
                            pinyin={item.pinyin}
                            en={item.en}
                            size="xs"
                            tone="light"
                            align="left"
                          />
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#E5C17B]/75 transition-transform group-hover:translate-x-0.5" />
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[#D5A34A]/18 pt-2.5 text-[11px]">
                        <span className="text-[#F1E5CC]/72">{item.desc}</span>
                        {stars > 0 ? (
                          <StarRow stars={stars} size="sm" />
                        ) : (
                          <span className="shrink-0 text-[#E5C17B]/80">{item.kindLabel}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

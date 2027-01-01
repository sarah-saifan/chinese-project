import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Ear,
  Grid2x2,
  Layers,
  Map,
  Mic,
  Puzzle,
  Star,
  Timer,
} from 'lucide-react';
import {
  EXPLORE_SCENES,
  GameKind,
  GameScoresMap,
  LESSON_MISSIONS,
  LESSON_NARRATIVES,
  LISTENING_PROMPTS,
  REALISTIC_ASSETS,
  SENTENCE_PUZZLES,
  TIMED_CHALLENGES,
  TOTAL_LESSON_GAMES_COUNT,
  isLessonGameScored,
  loadGameScores,
  saveGameScore,
} from '../../data/games';
import {
  PracticeMistake,
  countLessonGameStars,
} from '../../data/adventureState';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { DialogueRoleplayGame } from '../games/DialogueRoleplayGame';
import { ExploreCollectGame } from '../games/ExploreCollectGame';
import { GameActivityPreview } from '../games/GameActivityPreview';
import { InteractiveMissionsGame } from '../games/InteractiveMissionsGame';
import { ListeningDetectiveGame } from '../games/ListeningDetectiveGame';
import { MemoryChallengeGame } from '../games/MemoryChallengeGame';
import { SentenceBuilderGame } from '../games/SentenceBuilderGame';
import { StarRow } from '../games/StarRow';
import { TimedMissionGame } from '../games/TimedMissionGame';
import { WordMatchingGame } from '../games/WordMatchingGame';
import { DynamicPracticeLab } from './DynamicPracticeLab';
import { TextbookActivitiesPanel } from './TextbookArchiveSection';

interface PracticeCourtyardProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  initialGame?: GameKind | null;
  initialMissionIndex?: number;
  mistakeCount?: number;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onOpenMistakes?: () => void;
  onScoreSaved?: () => void;
  onReturnIntro: () => void;
  onLaunch3DStory?: () => void;
}

interface GameCatalogItem {
  id: GameKind;
  zh: string;
  pinyin: string;
  en: string;
  mechanicTag: string;
  desc: string;
  scored: boolean;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
  previewImage: (isL6: boolean) => string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'explore',
    zh: '探景寻词',
    pinyin: 'Tàn jǐng xún cí',
    en: 'Explore & Collect',
    mechanicTag: 'Vocabulary Discovery',
    desc: 'Explore the scene and find the Chinese words.',
    scored: isLessonGameScored('explore'),
    icon: Map,
    accentClass: 'from-[#8F2028]/85 via-[#8F2028]/45 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6
        ? REALISTIC_ASSETS.supermarketInterior
        : '/src/assets/images/lesson5_courtyard_day_1798734761288.jpg',
  },
  {
    id: 'sentence-builder',
    zh: '拼句长廊',
    pinyin: 'Pīn jù cháng láng',
    en: 'Sentence Builder',
    mechanicTag: 'Sentence Building',
    desc: 'Put the Chinese words in the right order.',
    scored: isLessonGameScored('sentence-builder'),
    icon: Layers,
    accentClass: 'from-[#182D2B]/90 via-[#182D2B]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6
        ? '/src/assets/images/lesson6_shopping_street_1798734760832.jpg'
        : REALISTIC_ASSETS.calendarVeranda,
  },
  {
    id: 'listening',
    zh: '听音寻灯',
    pinyin: 'Tīng yīn xún dēng',
    en: 'Listening Detective',
    mechanicTag: 'Listening',
    desc: 'Listen and choose the correct word.',
    scored: isLessonGameScored('listening'),
    icon: Ear,
    accentClass: 'from-[#10201E]/85 via-[#182D2B]/65 to-[#0E1A18]/98',
    previewImage: () => REALISTIC_ASSETS.lanternSquareDusk,
  },
  {
    id: 'memory',
    zh: '记忆翻牌',
    pinyin: 'Jìyì fānpái',
    en: 'Memory Challenge',
    mechanicTag: 'Memory',
    desc: 'Remember the words and find their pairs.',
    scored: isLessonGameScored('memory'),
    icon: Grid2x2,
    accentClass: 'from-[#142523]/88 via-[#182D2B]/60 to-[#10201E]/96',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.lanternSquareDusk : REALISTIC_ASSETS.kitchenInterior,
  },
  {
    id: 'roleplay',
    zh: '角色扮演',
    pinyin: 'Juésè bànyǎn',
    en: 'Dialogue Roleplay',
    mechanicTag: 'Conversation',
    desc: 'Talk with others in real-life situations.',
    scored: isLessonGameScored('roleplay'),
    icon: Mic,
    accentClass: 'from-[#29231F]/80 via-[#8F2028]/35 to-[#10201E]/96',
    previewImage: (isL6) =>
      isL6
        ? '/src/assets/images/lesson6_shopping_street_1798734760832.jpg'
        : '/src/assets/images/lesson5_courtyard_day_1798734761288.jpg',
  },
  {
    id: 'timed',
    zh: '限时急务',
    pinyin: 'Xiànshí jíwù',
    en: 'Timed Mission',
    mechanicTag: 'Speed & Recall',
    desc: 'Complete the tasks before time runs out.',
    scored: isLessonGameScored('timed'),
    icon: Timer,
    accentClass: 'from-[#B96842]/75 via-[#8F2028]/50 to-[#181512]/96',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.supermarketInterior : REALISTIC_ASSETS.calendarVeranda,
  },
  {
    id: 'missions',
    zh: '实景任务',
    pinyin: 'Shíjǐng rènwu',
    en: 'Interactive Missions',
    mechanicTag: 'Real-Life Tasks',
    desc: 'Complete daily tasks with dates, shopping, and calls.',
    scored: isLessonGameScored('missions'),
    icon: Compass,
    accentClass: 'from-[#182D2B]/85 via-[#29231F]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.supermarketInterior : REALISTIC_ASSETS.kitchenInterior,
  },
  {
    id: 'word-match',
    zh: '词义配对',
    pinyin: 'Cíyì pèiduì',
    en: 'Word Matching',
    mechanicTag: 'Vocabulary',
    desc: 'Match Chinese words with their meanings.',
    scored: isLessonGameScored('word-match'),
    icon: Puzzle,
    accentClass: 'from-[#29231F]/85 via-[#182D2B]/55 to-[#10201E]/95',
    previewImage: (isL6) =>
      isL6 ? REALISTIC_ASSETS.lanternSquareDusk : REALISTIC_ASSETS.kitchenInterior,
  },
];

export const PracticeCourtyard: React.FC<PracticeCourtyardProps> = ({
  lesson,
  muted,
  initialGame = null,
  initialMissionIndex = 0,
  mistakeCount = 0,
  onMistake,
  onOpenMistakes,
  onScoreSaved,
  onReturnIntro,
  onLaunch3DStory,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const accent: 'jade' | 'imperial' = isLesson6 ? 'imperial' : 'jade';
  const narrative = LESSON_NARRATIVES[lesson.id];

  const [activeGame, setActiveGame] = useState<GameKind | null>(initialGame);
  const [missionStartIdx, setMissionStartIdx] = useState(initialMissionIndex);
  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());

  useEffect(() => {
    setActiveGame(initialGame ?? null);
    setMissionStartIdx(initialMissionIndex ?? 0);
    setScores(loadGameScores());
    stopSpeech();
  }, [lesson.id, initialGame, initialMissionIndex]);

  const gameKey = (kind: GameKind) => `${lesson.id}:${kind}`;

  const handleComplete = (kind: GameKind, score: number, maxScore: number) => {
    if (!isLessonGameScored(kind)) return;
    setScores((prev) => saveGameScore(prev, gameKey(kind), score, maxScore));
    onScoreSaved?.();
  };

  const handleOpenGame = (kind: GameKind, mIdx = 0) => {
    stopSpeech();
    playChime('select', muted);
    setMissionStartIdx(mIdx);
    setActiveGame(kind);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    stopSpeech();
    playChime('select', muted);
    setActiveGame(null);
  };

  const lessonGameStats = countLessonGameStars(lesson.id, scores);
  const totalStars = lessonGameStats.stars;
  const maxStars = lessonGameStats.maxStars;
  const featuredGame = GAME_CATALOG[0];
  const gridGames = GAME_CATALOG.slice(1);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D5A34A]/30 pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
            {lesson.numberLabel} · {narrative.chapterEn}
          </p>
          <div className="mt-2">
            <ChineseText
              as="h2"
              zh={isLesson6 ? '夜市驿场' : '练习庭'}
              pinyin={isLesson6 ? 'Yèshì yìchǎng' : 'Liànxí tíng'}
              en="Adventure Game Quarter"
              size="xl"
              tone="light"
              align="left"
              zhClassName="text-3xl md:text-4xl leading-none"
              pinyinClassName="text-sm text-[#E5C17B] mt-1"
              enClassName="font-display text-sm tracking-[0.12em] text-[#F1E5CC]/80 mt-0.5"
            />
          </div>
        </div>

        {/* Saved Stars Summary & Mistake Scroll Shortcut */}
        <div className="flex flex-wrap items-center gap-3">
          {!activeGame && onLaunch3DStory && (
            <button
              type="button"
              onClick={onLaunch3DStory}
              className="inline-flex items-center gap-2 border border-[#E5C17B] bg-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
            >
              <Compass className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>3D Street Mission</span>
            </button>
          )}

          {onOpenMistakes && (
            <button
              type="button"
              onClick={onOpenMistakes}
              className="inline-flex items-center gap-2 border border-[#D5A34A]/45 bg-[#10201E]/75 px-4 py-2.5 text-xs font-medium text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <ChineseText
                zh="错题册"
                pinyin="Cuòtí cè"
                size="xs"
                tone="inherit"
                align="left"
                zhClassName="text-xs leading-none"
                pinyinClassName="text-[9px] opacity-85"
              />
              <span className="tabular-nums">({mistakeCount})</span>
            </button>
          )}

          <div className="flex items-center gap-3 border border-[#D5A34A]/45 bg-[#10201E]/88 px-4 py-2.5">
            <Star className="h-4 w-4 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
            <div className="tabular-nums">
              <p className="text-xs font-semibold text-[#F1E5CC]">
                {totalStars} / {maxStars} Practice Stars
              </p>
              <p className="text-[10px] text-[#E5C17B]/80">
                {lessonGameStats.gamesPlayed} / {lessonGameStats.totalScoredGames} scored · {TOTAL_LESSON_GAMES_COUNT} games · Separate from exam
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Game or Visual Game Quarter Hub */}
      {activeGame ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToHub}
              className="inline-flex items-center gap-2 border border-[#D5A34A]/50 bg-[#10201E]/88 px-4 py-2 text-xs font-medium text-[#F1E5CC] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>Back to Game Quarter</span>
            </button>

            <div className="flex items-center gap-2 text-xs text-[#E5C17B]">
              <span>Best:</span>
              <StarRow stars={scores[gameKey(activeGame)]?.stars ?? 0} size="sm" />
            </div>
          </div>

          {activeGame === 'explore' && (
            <ExploreCollectGame
              scenes={EXPLORE_SCENES[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('explore', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'sentence-builder' && (
            <SentenceBuilderGame
              puzzles={SENTENCE_PUZZLES[lesson.id]}
              lessonId={lesson.id}
              muted={muted}
              onComplete={(s, m) => handleComplete('sentence-builder', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'listening' && (
            <ListeningDetectiveGame
              prompts={LISTENING_PROMPTS[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('listening', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'memory' && (
            <MemoryChallengeGame
              items={lesson.vocabulary}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('memory', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'roleplay' && (
            <DialogueRoleplayGame
              lesson={lesson}
              muted={muted}
              onComplete={(s, m) => handleComplete('roleplay', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'timed' && (
            <TimedMissionGame
              rounds={TIMED_CHALLENGES[lesson.id]}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('timed', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'missions' && (
            <InteractiveMissionsGame
              missions={LESSON_MISSIONS[lesson.id]}
              lessonId={lesson.id}
              startMissionIndex={missionStartIdx}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('missions', s, m)}
              onMistake={onMistake}
            />
          )}

          {activeGame === 'word-match' && (
            <WordMatchingGame
              items={lesson.vocabulary}
              lessonId={lesson.id}
              accent={accent}
              muted={muted}
              onComplete={(s, m) => handleComplete('word-match', s, m)}
              onMistake={onMistake}
            />
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Featured Full-Width Story Exploration Banner */}
          {(() => {
            const FeatIcon = featuredGame.icon;
            const entry = scores[gameKey(featuredGame.id)];
            return (
              <button
                type="button"
                onClick={() => handleOpenGame(featuredGame.id)}
                className="group relative flex w-full flex-col justify-end overflow-hidden border-2 border-[#D5A34A]/65 bg-[#10201E] text-left shadow-2xl transition-colors duration-200 hover:border-[#E5C17B] md:min-h-[240px]"
              >
                <img
                  src={featuredGame.previewImage(isLesson6)}
                  alt={featuredGame.en}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-r ${featuredGame.accentClass}`}
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col justify-between gap-6 p-7 md:flex-row md:items-end md:p-9">
                  <div className="max-w-xl space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 border border-[#E5C17B]/70 bg-[#10201E]/75 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-[#E5C17B] uppercase">
                        <FeatIcon className="h-3.5 w-3.5" />
                        Featured · {featuredGame.mechanicTag}
                      </span>
                      <StarRow stars={entry?.stars ?? 0} size="sm" />
                    </div>

                    <ChineseText
                      zh={featuredGame.zh}
                      pinyin={featuredGame.pinyin}
                      en={`${featuredGame.en} · ${narrative.chapterEn}`}
                      size="xl"
                      tone="light"
                      align="left"
                      zhClassName="text-3xl md:text-4xl leading-none"
                      pinyinClassName="text-sm text-[#E5C17B] mt-1"
                      enClassName="font-display text-sm tracking-[0.08em] text-[#F1E5CC]/92 mt-1"
                    />

                    <p className="text-xs font-medium leading-relaxed text-[#F1E5CC]/92 md:text-sm">
                      {featuredGame.desc}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[240px] md:items-end">
                    <div className="w-full">
                      <GameActivityPreview kind={featuredGame.id} compact />
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-2 self-start border border-[#E5C17B] bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#F1E5CC] transition-colors group-hover:bg-[#A92831] md:self-end">
                      <span>{entry ? 'Explore Again' : 'Explore Scene'}</span>
                      <ArrowRight className="h-4 w-4 text-[#E5C17B] transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })()}

          {/* Distinct Scene-Backed Activity Stations */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gridGames.map((game) => {
              const Icon = game.icon;
              const entry = scores[gameKey(game.id)];
              const earnedStars = entry?.stars ?? 0;

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => handleOpenGame(game.id)}
                  className="group relative flex min-h-[264px] flex-col justify-between overflow-hidden border border-[#D5A34A]/45 bg-[#10201E] p-5 text-left shadow-lg transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#E5C17B] hover:shadow-[0_14px_30px_rgba(0,0,0,0.6),0_0_18px_rgba(213,163,74,0.22)]"
                >
                  <img
                    src={game.previewImage(isLesson6)}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-28 transition-[transform,opacity] duration-300 group-hover:scale-105 group-hover:opacity-40"
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-b ${game.accentClass}`}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#D5A34A]/60 bg-[#10201E]/85 text-[#E5C17B] transition-colors group-hover:bg-[#8F2028] group-hover:text-[#F1E5CC]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="text-[10px] font-semibold tracking-[0.14em] text-[#E5C17B] uppercase">
                          {game.mechanicTag}
                        </span>
                      </div>

                      {game.scored ? (
                        <StarRow stars={earnedStars} size="sm" />
                      ) : (
                        <span className="border border-[#D5A34A]/45 bg-[#10201E]/75 px-2 py-0.5 text-[10px] font-medium tracking-wider text-[#E5C17B] uppercase">
                          Self-Practice
                        </span>
                      )}
                    </div>

                    <ChineseText
                      zh={game.zh}
                      pinyin={game.pinyin}
                      en={game.en}
                      size="md"
                      tone="light"
                      align="left"
                      zhClassName="text-xl leading-none"
                      pinyinClassName="text-xs text-[#E5C17B] mt-1"
                      enClassName="font-display text-sm font-semibold tracking-[0.04em] text-[#F1E5CC] mt-0.5"
                    />

                    <GameActivityPreview kind={game.id} compact />

                    <p className="text-xs leading-relaxed text-[#F1E5CC]/90">
                      {game.desc}
                    </p>
                  </div>

                  <div className="relative z-10 mt-4 flex items-center justify-between border-t border-[#D5A34A]/25 pt-3 text-xs font-medium text-[#E5C17B]">
                    <span>
                      {entry
                        ? `Best ${entry.bestScore}/${entry.maxScore} · Play Again`
                        : 'Play Game'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curriculum-Aware Dynamic Exercise Studio */}
          <div className="border-t border-[#D5A34A]/35 pt-8">
            <DynamicPracticeLab
              lessonId={lesson.id}
              muted={muted}
              onMistake={onMistake}
            />
          </div>

          {/* Original Textbook Comprehensive Exercises & Classroom Activity */}
          <div className="border-t border-[#D5A34A]/35 pt-8">
            <TextbookActivitiesPanel lessonId={lesson.id} muted={muted} />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onReturnIntro}
              className="inline-flex items-center gap-2 border border-[#D5A34A]/45 bg-[#10201E]/75 px-5 py-2.5 text-xs font-medium text-[#F1E5CC] hover:border-[#E5C17B] hover:bg-[#182D2B]"
            >
              <span>Return to Lesson Entrance</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

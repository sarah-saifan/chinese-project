import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, Play, Star } from 'lucide-react';
import {
  MainDestinationId,
  UPCOMING_GAMES,
  UpcomingGamePavilion,
} from '../../data/destinations';
import {
  GameScoresMap,
  LANTERN_SQUARE_SCORE_KEYS,
  LISTENING_PROMPTS,
  REALISTIC_ASSETS,
  SENTENCE_PUZZLES,
  loadGameScores,
  saveGameScore,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { playChime, stopSpeech } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import {
  PracticeMistake,
  computeLanternSquareStars,
} from '../../data/adventureState';
import { GameActivityPreview } from '../games/GameActivityPreview';
import { ListeningDetectiveGame } from '../games/ListeningDetectiveGame';
import { MemoryChallengeGame } from '../games/MemoryChallengeGame';
import { SentenceBuilderGame } from '../games/SentenceBuilderGame';
import { StarRow } from '../games/StarRow';
import { WordMatchingGame } from '../games/WordMatchingGame';

interface LanternSquareProps {
  muted: boolean;
  onReturnToCity: () => void;
  onNavigateDestination: (id: MainDestinationId) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onScoreSaved?: () => void;
}

export const LanternSquare: React.FC<LanternSquareProps> = ({
  muted,
  onReturnToCity,
  onNavigateDestination,
  onMistake,
  onScoreSaved,
}) => {
  const [selectedGameId, setSelectedGameId] =
    useState<UpcomingGamePavilion['id']>('lantern-listening');
  const [playingGameId, setPlayingGameId] =
    useState<UpcomingGamePavilion['id'] | null>(null);
  const [marketMode, setMarketMode] = useState<'match' | 'memory'>('match');
  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());

  const combinedListening = useMemo(
    () => [...LISTENING_PROMPTS['lesson-5'], ...LISTENING_PROMPTS['lesson-6']],
    []
  );
  const combinedSentences = useMemo(
    () => [...SENTENCE_PUZZLES['lesson-5'], ...SENTENCE_PUZZLES['lesson-6']],
    []
  );
  const combinedVocab = useMemo(
    () => [
      ...LESSON_WORLDS['lesson-5'].vocabulary,
      ...LESSON_WORLDS['lesson-6'].vocabulary,
    ],
    []
  );
  const combinedMemoryVocab = useMemo(
    () => [
      ...LESSON_WORLDS['lesson-5'].vocabulary,
      ...LESSON_WORLDS['lesson-6'].vocabulary,
    ],
    []
  );

  const selectedGame =
    UPCOMING_GAMES.find((g) => g.id === selectedGameId) || UPCOMING_GAMES[0];
  const playingGame = playingGameId
    ? UPCOMING_GAMES.find((g) => g.id === playingGameId) || null
    : null;

  const scoreKey = (id: UpcomingGamePavilion['id']) =>
    id === 'market-match'
      ? marketMode === 'memory'
        ? LANTERN_SQUARE_SCORE_KEYS.marketMemory
        : LANTERN_SQUARE_SCORE_KEYS.marketMatch
      : id === 'lantern-listening'
      ? LANTERN_SQUARE_SCORE_KEYS.lanternListening
      : LANTERN_SQUARE_SCORE_KEYS.sentenceCourtyard;

  const handleSave = (key: string, score: number, maxScore: number) => {
    setScores((prev) => saveGameScore(prev, key, score, maxScore));
    onScoreSaved?.();
  };

  const handleLaunch = (id: UpcomingGamePavilion['id']) => {
    stopSpeech();
    playChime('select', muted);
    setSelectedGameId(id);
    setPlayingGameId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseGame = () => {
    stopSpeech();
    playChime('select', muted);
    setPlayingGameId(null);
  };

  const squareStats = computeLanternSquareStars(scores);

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label="Lantern Square — Game World"
    >
      {/* Full-bleed realistic dusk festival square backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={REALISTIC_ASSETS.lanternSquareDusk}
          alt="A glowing traditional Chinese lantern festival square at dusk"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-64"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 50% 42%, rgba(143, 32, 40, 0.14) 0%, rgba(16, 32, 30, 0.68) 70%, rgba(16, 32, 30, 0.92) 100%), linear-gradient(180deg, rgba(16, 32, 30, 0.72) 0%, rgba(16, 32, 30, 0.42) 45%, rgba(16, 32, 30, 0.94) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="rich" />

      <div className="relative z-10 mx-auto max-w-[1180px] px-5 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="灯市广场"
          currentPinyin="Dēngshì Guǎngchǎng"
          currentEn="Lantern Square"
          subLocation={
            playingGame
              ? {
                  zh: playingGame.titleZh,
                  pinyin: playingGame.titlePinyin,
                  en: playingGame.titleEn,
                  onBack: handleCloseGame,
                }
              : undefined
          }
          onReturnToCity={onReturnToCity}
        />

        {playingGame ? (
          /* Active Festival Pavilion Mini-Game */
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleCloseGame}
                className="inline-flex items-center gap-2 border border-[#D5A34A]/55 bg-[#10201E]/80 px-4 py-2 text-xs font-medium text-[#F1E5CC] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Back to Lantern Square</span>
              </button>

              {playingGame.id === 'market-match' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMarketMode('match')}
                    className={`border px-4 py-2 text-xs font-semibold transition-colors ${
                      marketMode === 'match'
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#D5A34A]/45 bg-[#10201E]/75 text-[#E5C17B]'
                    }`}
                  >
                    Word Matching
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarketMode('memory')}
                    className={`border px-4 py-2 text-xs font-semibold transition-colors ${
                      marketMode === 'memory'
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#D5A34A]/45 bg-[#10201E]/75 text-[#E5C17B]'
                    }`}
                  >
                    Memory Flip
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-[#E5C17B]">
                <span>Best:</span>
                <StarRow
                  stars={scores[scoreKey(playingGame.id)]?.stars ?? 0}
                  size="sm"
                />
              </div>
            </div>

            {playingGame.id === 'lantern-listening' && (
              <ListeningDetectiveGame
                prompts={combinedListening}
                accent="imperial"
                muted={muted}
                onComplete={(s, m) => handleSave('square:lantern-listening', s, m)}
                onMistake={onMistake}
              />
            )}

            {playingGame.id === 'sentence-courtyard' && (
              <SentenceBuilderGame
                puzzles={combinedSentences}
                muted={muted}
                onComplete={(s, m) => handleSave('square:sentence-courtyard', s, m)}
                onMistake={onMistake}
              />
            )}

            {playingGame.id === 'market-match' && marketMode === 'match' && (
              <WordMatchingGame
                items={combinedVocab}
                accent="imperial"
                muted={muted}
                onComplete={(s, m) => handleSave('square:market-match:match', s, m)}
                onMistake={onMistake}
              />
            )}

            {playingGame.id === 'market-match' && marketMode === 'memory' && (
              <MemoryChallengeGame
                items={combinedMemoryVocab}
                accent="imperial"
                muted={muted}
                onComplete={(s, m) => handleSave('square:market-match:memory', s, m)}
                onMistake={onMistake}
              />
            )}
          </div>
        ) : (
          /* Festival Square Landing View */
          <>
            <header className="mt-10 flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-[0.22em] text-[#E5C17B] uppercase">
                  Game World · Festival Square
                </p>

                <div className="mt-3">
                  <ChineseText
                    as="h1"
                    zh="灯市广场"
                    pinyin="Dēngshì Guǎngchǎng"
                    en="Lantern Square"
                    size="xl"
                    tone="light"
                    align="left"
                    zhClassName="text-4xl md:text-6xl leading-none"
                    pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-1.5"
                    enClassName="font-display text-lg md:text-2xl tracking-[0.12em] text-[#F1E5CC]/90 mt-1"
                  />
                </div>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F1E5CC]/86 md:text-base">
                  Beneath canopies of warm crimson lanterns, three festival pavilions invite you to practice Lessons 5 and 6 through sound, sentence building, and illustrated memory games.
                </p>
              </div>

              <div className="flex items-center gap-3 border border-[#D5A34A]/45 bg-[#10201E]/78 px-4 py-2.5 backdrop-blur-sm">
                <Star className="h-4 w-4 fill-[#E5C17B] text-[#E5C17B]" aria-hidden="true" />
                <div className="tabular-nums">
                  <p className="text-xs font-semibold text-[#F1E5CC]">
                    {squareStats.stars} / {squareStats.maxStars} Festival Stars
                  </p>
                  <p className="text-[10px] text-[#E5C17B]/80">
                    {squareStats.pavilionsCompleted} / {squareStats.totalPavilions} pavilions · L5 &amp; L6
                  </p>
                </div>
              </div>
            </header>

            {/* Three Playable Game Pavilions */}
            <div className="mt-10 grid items-stretch gap-5 md:grid-cols-3">
              {UPCOMING_GAMES.map((game, idx) => {
                const isActive = game.id === selectedGameId;
                const earnedStars =
                  game.id === 'market-match'
                    ? Math.max(
                        scores['square:market-match:match']?.stars ?? 0,
                        scores['square:market-match:memory']?.stars ?? 0
                      )
                    : scores[`square:${game.id}`]?.stars ?? 0;

                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      setSelectedGameId(game.id);
                      playChime('select', muted);
                    }}
                    onDoubleClick={() => handleLaunch(game.id)}
                    className={`group flex flex-col items-start justify-between border p-6 text-left backdrop-blur-md transition-all duration-300 ${
                      isActive
                        ? 'border-[#E5C17B] bg-[#10201E]/92 shadow-[0_14px_36px_rgba(0,0,0,0.6),0_0_24px_rgba(213,163,74,0.22)] -translate-y-0.5'
                        : 'border-[#D5A34A]/38 bg-[#10201E]/74 hover:border-[#E5C17B]/80 hover:bg-[#10201E]/88'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                          <span className="block text-[11px] font-medium tracking-[0.16em] text-[#E5C17B]/85 uppercase">
                            {game.indexLabel}
                          </span>
                          <StarRow stars={earnedStars} size="sm" />
                        </div>

                        <div
                          className={`animate-float-lantern flex h-12 w-12 items-center justify-center border transition-colors ${
                            isActive
                              ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                              : 'border-[#D5A34A]/45 bg-[#182D2B] text-[#E5C17B]'
                          }`}
                          style={{ animationDelay: `${idx * 0.6}s` }}
                        >
                          <ChineseText
                            zh={game.lanternChar}
                            pinyin={game.lanternPinyin}
                            size="seal"
                            tone="inherit"
                            align="center"
                            zhClassName="text-lg leading-none"
                            pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <ChineseText
                          as="h2"
                          zh={game.titleZh}
                          pinyin={game.titlePinyin}
                          en={game.titleEn}
                          size="lg"
                          tone="light"
                          align="left"
                          zhClassName="text-2xl"
                          pinyinClassName="text-xs text-[#E5C17B]/92 mt-1"
                          enClassName="font-display text-sm font-semibold tracking-[0.04em] text-[#F1E5CC] mt-1"
                        />
                      </div>

                      <div className="mt-4 w-full">
                        <GameActivityPreview
                          kind={
                            game.id === 'lantern-listening'
                              ? 'listening'
                              : game.id === 'sentence-courtyard'
                              ? 'sentence-builder'
                              : 'word-match'
                          }
                          compact
                        />
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#F1E5CC]/85">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-5 flex w-full items-center justify-between border-t border-[#D5A34A]/20 pt-3.5 text-xs font-medium text-[#E5C17B]/95">
                      <span>{game.focusLabel}</span>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Pavilion Launch Plaque */}
            <div className="silk-surface imperial-shadow mt-8 flex flex-col justify-between gap-6 border border-[#D5A34A]/55 p-7 md:flex-row md:items-center md:p-8">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#8F2028] uppercase">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Festival Challenge · {selectedGame.indexLabel}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <ChineseText
                    zh={selectedGame.titleZh}
                    pinyin={selectedGame.titlePinyin}
                    en={selectedGame.titleEn}
                    size="lg"
                    tone="dark"
                    align="left"
                  />
                  <span aria-hidden="true" className="hidden text-[#29231F]/25 md:inline">
                    |
                  </span>
                  <ChineseText
                    zh={selectedGame.taglineZh}
                    pinyin={selectedGame.taglinePinyin}
                    size="sm"
                    tone="dark"
                    align="left"
                    pinyinClassName="text-[#8F5B1F]"
                  />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#29231F]/80">
                  {selectedGame.description}
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
                <button
                  type="button"
                  onClick={() => handleLaunch(selectedGame.id)}
                  className="inline-flex items-center justify-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Enter {selectedGame.titleEn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateDestination('academy')}
                  className="inline-flex items-center justify-center gap-2 border border-[#29231F]/25 bg-white/60 px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#29231F] transition-colors hover:border-[#8F2028] whitespace-nowrap"
                >
                  <span>Visit Chinese Academy</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, Compass, RotateCcw, Volume2 } from 'lucide-react';
import {
  AdventureState,
  LessonId,
  PracticeMistake,
} from '../../data/adventureState';
import { ASSETS } from '../../data/curriculum';
import { MainDestinationId } from '../../data/destinations';
import { GameScoresMap, loadGameScores } from '../../data/games';
import { LESSON_WORLDS, LessonWorldConfig, LessonZoneId } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { JourneyMapPanel } from '../adventure/JourneyMapPanel';
import { MistakeReviewPanel } from '../adventure/MistakeReviewPanel';
import { RewardsPavilion } from '../adventure/RewardsPavilion';
import { LessonWorld } from '../lesson/LessonWorld';

export type AcademyTab = 'lessons' | 'journey' | 'rewards' | 'mistakes';

interface ChineseAcademyProps {
  muted: boolean;
  adventure: AdventureState;
  initialTab?: AcademyTab;
  navigationNonce?: number;
  onReturnToCity: () => void;
  onNavigateDestination: (id: MainDestinationId) => void;
  onZoneComplete: (zoneKey: string) => void;
  onRecordMistake: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onMarkMistakeReviewed: (mistakeId: string) => void;
  onClearReviewedMistakes: () => void;
  onClearAllMistakes: () => void;
  onOpenSettings: () => void;
  onScoreSaved: () => void;
}

const VOCAB_STORAGE_KEY = 'zhongguo_zhilv_mastered_vocab_v1';

export const ChineseAcademy: React.FC<ChineseAcademyProps> = ({
  muted,
  adventure,
  initialTab = 'lessons',
  navigationNonce = 0,
  onReturnToCity,
  onNavigateDestination,
  onZoneComplete,
  onRecordMistake,
  onMarkMistakeReviewed,
  onClearReviewedMistakes,
  onClearAllMistakes,
  onOpenSettings,
  onScoreSaved,
}) => {
  const [activeTab, setActiveTab] = useState<AcademyTab>(initialTab);
  const [activeLessonId, setActiveLessonId] = useState<LessonId | null>(null);
  const [activeLessonZone, setActiveLessonZone] = useState<LessonZoneId>('intro');
  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());

  const [masteredVocab, setMasteredVocab] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(VOCAB_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (navigationNonce > 0) {
      setActiveLessonId(null);
      setActiveTab(initialTab);
      setScores(loadGameScores());
    }
  }, [navigationNonce, initialTab]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(masteredVocab));
    } catch {
      // Ignore storage errors
    }
  }, [masteredVocab]);

  const handleToggleMastered = (vocabId: string) => {
    setMasteredVocab((prev) => {
      const next = prev.includes(vocabId)
        ? prev.filter((id) => id !== vocabId)
        : [...prev, vocabId];
      // Auto-complete vocab zone once half of the lesson's words are mastered
      if (vocabId.startsWith('l5-')) {
        const l5Count = next.filter((id) => id.startsWith('l5-')).length;
        if (l5Count >= 7) onZoneComplete('lesson-5:vocab');
      } else if (vocabId.startsWith('l6-')) {
        const l6Count = next.filter((id) => id.startsWith('l6-')).length;
        if (l6Count >= 8) onZoneComplete('lesson-6:vocab');
      }
      return next;
    });
  };

  const refreshScores = () => {
    setScores(loadGameScores());
    onScoreSaved();
  };

  const handleJumpLesson = (lessonId: LessonId, zone: LessonZoneId = 'intro') => {
    playChime('enter', muted);
    setActiveLessonId(lessonId);
    setActiveLessonZone(zone);
  };

  const unresolvedMistakes = adventure.mistakes.filter((m) => !m.reviewed).length;

  if (activeLessonId) {
    const lesson: LessonWorldConfig = LESSON_WORLDS[activeLessonId];
    return (
      <LessonWorld
        lesson={lesson}
        muted={muted}
        masteredVocab={masteredVocab}
        initialZone={activeLessonZone}
        completedZones={adventure.completedZones}
        mistakeCount={unresolvedMistakes}
        onToggleMastered={handleToggleMastered}
        onZoneComplete={onZoneComplete}
        onMistake={onRecordMistake}
        onOpenMistakes={() => {
          setActiveLessonId(null);
          setActiveTab('mistakes');
        }}
        onOpenSettings={onOpenSettings}
        onScoreSaved={refreshScores}
        onBackToAcademy={() => {
          playChime('select', muted);
          setActiveLessonId(null);
          setScores(loadGameScores());
        }}
        onReturnToCity={onReturnToCity}
        onSwitchLesson={(id) => {
          playChime('select', muted);
          setActiveLessonId(id);
          setActiveLessonZone('intro');
        }}
      />
    );
  }

  const lessons: LessonWorldConfig[] = [
    LESSON_WORLDS['lesson-5'],
    LESSON_WORLDS['lesson-6'],
  ];

  const tabs: {
    id: AcademyTab;
    zh: string;
    pinyin: string;
    en: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'lessons', zh: '书院课程', pinyin: 'Shūyuàn kèchéng', en: 'Lessons', icon: BookOpen },
    { id: 'journey', zh: '学游图', pinyin: 'Xuéyóu tú', en: 'Journey Map', icon: Compass },
    { id: 'rewards', zh: '博古阁', pinyin: 'Bógǔ gé', en: 'Rewards', icon: Award },
    {
      id: 'mistakes',
      zh: '错题册',
      pinyin: 'Cuòtí cè',
      en: 'Mistakes',
      icon: RotateCcw,
      badge: unresolvedMistakes > 0 ? unresolvedMistakes : undefined,
    },
  ];

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label="Chinese Academy — Learning Journey"
    >
      {/* Full-bleed scholar's courtyard backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={ASSETS.courtyard}
          alt="A serene traditional Chinese scholar courtyard with a moon gate and lotus pond"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-56"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.72) 0%, rgba(16, 32, 30, 0.48) 44%, rgba(16, 32, 30, 0.92) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="subtle" />

      <div className="relative z-10 mx-auto max-w-[1220px] px-5 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="书院"
          currentPinyin="Shūyuàn"
          currentEn="Chinese Academy"
          onReturnToCity={onReturnToCity}
        />

        <div className="mt-8 space-y-8">
          <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.22em] text-[#E5C17B] uppercase">
                Learning Journey · New HSK Course 1
              </p>

              <div className="mt-3">
                <ChineseText
                  as="h1"
                  zh="书院"
                  pinyin="Shūyuàn"
                  en="Chinese Academy"
                  size="xl"
                  tone="light"
                  align="left"
                  zhClassName="text-4xl md:text-6xl leading-none"
                  pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-1.5"
                  enClassName="font-display text-lg md:text-2xl tracking-[0.12em] text-[#F1E5CC]/90 mt-1"
                />
              </div>
            </div>

            {/* In-world Academy Hall Navigation Tabs */}
            <nav
              aria-label="Academy halls"
              className="flex flex-wrap items-center gap-2"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      setActiveTab(tab.id);
                      if (tab.id === 'journey' || tab.id === 'rewards') {
                        setScores(loadGameScores());
                      }
                    }}
                    className={`inline-flex items-center gap-2.5 border px-4 py-2.5 text-left transition-[border-color,background-color,box-shadow] ${
                      active
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC] shadow-lg'
                        : 'border-[#D5A34A]/38 bg-[#10201E]/88 text-[#F1E5CC]/82 hover:border-[#E5C17B]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <ChineseText
                      zh={tab.zh}
                      pinyin={tab.pinyin}
                      en={tab.en}
                      size="xs"
                      tone="inherit"
                      align="left"
                      zhClassName="text-xs leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B] leading-tight"
                      enClassName="text-[10px] text-[#F1E5CC]/82 leading-tight"
                    />
                    {tab.badge !== undefined && (
                      <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E5C17B] px-1 text-[10px] font-bold text-[#10201E]">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </header>

          {/* TAB 1: Lessons */}
          {activeTab === 'lessons' && (
            <div className="space-y-8">
              <p className="max-w-xl text-sm leading-relaxed text-[#F1E5CC]/84 md:text-base">
                Two living environments await beyond the moon gate — a peaceful sunlit courtyard and a vibrant evening shopping street. Step into either lesson to explore.
              </p>

              <div className="grid items-stretch gap-7 md:grid-cols-2">
                {lessons.map((lesson) => {
                  const isL6 = lesson.id === 'lesson-6';
                  const mastered = lesson.vocabulary.filter((v) =>
                    masteredVocab.includes(v.id)
                  ).length;

                  return (
                    <article
                      key={lesson.id}
                      className="group flex flex-col overflow-hidden border border-[#D5A34A]/50 bg-[#10201E]/94 shadow-[0_18px_46px_-14px_rgba(0,0,0,0.75)] transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#E5C17B]"
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpLesson(lesson.id, 'intro')}
                        className="relative h-64 w-full overflow-hidden bg-[#182D2B] text-left"
                        aria-label={`Enter ${lesson.numberLabel}: ${lesson.titleEn}`}
                      >
                        <img
                          src={lesson.heroImage}
                          alt={lesson.heroAlt}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: isL6
                              ? 'linear-gradient(180deg, rgba(16,32,30,0.12) 0%, rgba(143,32,40,0.22) 55%, rgba(16,32,30,0.92) 100%)'
                              : 'linear-gradient(180deg, rgba(24,45,43,0.08) 0%, rgba(24,45,43,0.24) 55%, rgba(16,32,30,0.90) 100%)',
                          }}
                          aria-hidden="true"
                        />

                        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                          <ChineseText
                            zh={lesson.numberZh}
                            pinyin={lesson.numberPinyin}
                            en={lesson.numberLabel}
                            size="xs"
                            tone="light"
                            align="left"
                            zhClassName="text-base font-bold text-[#E5C17B]"
                            pinyinClassName="text-[11px] text-[#E5C17B]/90"
                            enClassName="font-display text-xs tracking-[0.16em] text-[#F1E5CC]/92 mt-0.5"
                          />
                          <ChineseText
                            zh={lesson.palette.timeMoodZh}
                            pinyin={lesson.palette.timeMoodPinyin}
                            size="xs"
                            tone="light"
                            align="right"
                            zhClassName="text-xs text-[#F1E5CC]/90"
                            pinyinClassName="text-[10px] text-[#E5C17B]/85"
                          />
                        </div>
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-6 md:p-7">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <ChineseText
                              as="h2"
                              zh={lesson.titleZh}
                              pinyin={lesson.titlePinyin}
                              en={lesson.titleEn}
                              size="lg"
                              tone="light"
                              align="left"
                              zhClassName="text-2xl md:text-[28px]"
                              pinyinClassName="text-sm text-[#E5C17B] mt-1"
                              enClassName="text-sm text-[#F1E5CC]/80 mt-1"
                            />
                            <button
                              type="button"
                              onClick={() => speakMandarin(lesson.titleZh, muted)}
                              aria-label={`Listen to ${lesson.titleZh}`}
                              className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/45 text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>

                          <p className="mt-4 text-sm leading-relaxed text-[#F1E5CC]/80">
                            {lesson.themeSubtitle}
                          </p>

                          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#E5C17B]/82">
                            {lesson.zones.map((z, idx) => (
                              <React.Fragment key={z.id}>
                                <span>{z.english}</span>
                                {idx < lesson.zones.length - 1 && (
                                  <span aria-hidden="true" className="text-[#D5A34A]/40">
                                    ·
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>

                        <div className="mt-7 flex items-center justify-between border-t border-[#D5A34A]/20 pt-5">
                          <span className="tabular-nums text-xs text-[#F1E5CC]/70">
                            {mastered} / {lesson.vocabulary.length} words mastered
                          </span>
                          <button
                            type="button"
                            onClick={() => handleJumpLesson(lesson.id, 'intro')}
                            className={`inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap border border-[#E5C17B]/80 px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors ${
                              isL6
                                ? 'bg-[#8F2028] hover:bg-[#A92831]'
                                : 'bg-[#182D2B] hover:bg-[#29231F]'
                            }`}
                          >
                            <span className="font-display">
                              ENTER {lesson.numberLabel.toUpperCase()}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Learning Journey Map */}
          {activeTab === 'journey' && (
            <JourneyMapPanel
              adventure={adventure}
              masteredVocab={masteredVocab}
              scores={scores}
              onJumpLesson={handleJumpLesson}
              onOpenLanternSquare={() => onNavigateDestination('training-world')}
              onOpenAdventureGate={() => onNavigateDestination('adventure-gate')}
            />
          )}

          {/* TAB 3: Rewards & Achievements Pavilion */}
          {activeTab === 'rewards' && (
            <RewardsPavilion
              completedZones={adventure.completedZones}
              masteredVocab={masteredVocab}
              scores={scores}
            />
          )}

          {/* TAB 4: Mistake Review Scroll */}
          {activeTab === 'mistakes' && (
            <MistakeReviewPanel
              mistakes={adventure.mistakes}
              muted={muted}
              onMarkReviewed={onMarkMistakeReviewed}
              onClearReviewed={onClearReviewedMistakes}
              onClearAll={onClearAllMistakes}
            />
          )}
        </div>
      </div>
    </section>
  );
};

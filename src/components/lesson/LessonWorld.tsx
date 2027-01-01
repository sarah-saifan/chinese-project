import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Compass,
  Flame,
  Map,
  Settings,
  ShoppingBag,
  Utensils,
  Volume2,
} from 'lucide-react';
import { PracticeMistake } from '../../data/adventureState';
import { GameKind, LESSON_NARRATIVES } from '../../data/games';
import { LessonWorldConfig, LessonZoneId } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { Lesson6World3D } from '../adventure3d/Lesson6World3D';
import { DialoguePavilion } from './DialoguePavilion';
import { GrammarGarden } from './GrammarGarden';
import { LanternChallengeModal } from './LanternChallengeModal';
import { PracticeCourtyard } from './PracticeCourtyard';
import { VocabularyHouse } from './VocabularyHouse';

interface LessonWorldProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  masteredVocab: string[];
  initialZone?: LessonZoneId;
  completedZones?: string[];
  mistakeCount?: number;
  onToggleMastered: (vocabId: string) => void;
  onZoneComplete?: (zoneKey: string) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onOpenMistakes?: () => void;
  onOpenSettings?: () => void;
  onScoreSaved?: () => void;
  onBackToAcademy: () => void;
  onReturnToCity: () => void;
  onSwitchLesson: (id: 'lesson-5' | 'lesson-6') => void;
}

interface InteractiveProp {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  hint: string;
  x: number;
  y: number;
  icon: React.FC<{ className?: string }>;
  action: 'lantern' | 'mission';
  missionIndex?: number;
}

const LESSON_PROPS: Record<'lesson-5' | 'lesson-6', InteractiveProp[]> = {
  'lesson-5': [
    {
      id: 'l5-calendar',
      zh: '日历卷轴',
      pinyin: 'Rìlì juànzhóu',
      en: 'Calendar Scroll',
      hint: 'Click to open the Date Challenge',
      x: 84,
      y: 28,
      icon: CalendarDays,
      action: 'mission',
      missionIndex: 0,
    },
    {
      id: 'l5-kitchen-table',
      zh: '厨房餐桌',
      pinyin: 'Chúfáng cānzhuō',
      en: 'Kitchen Table',
      hint: 'Start the Noodles & Dumplings Activity',
      x: 42,
      y: 78,
      icon: Utensils,
      action: 'mission',
      missionIndex: 2,
    },
    {
      id: 'l5-lantern',
      zh: '庭院红灯',
      pinyin: 'Tíngyuàn hóngdēng',
      en: 'Courtyard Lantern',
      hint: 'Reveal a Vocabulary Challenge',
      x: 68,
      y: 30,
      icon: Flame,
      action: 'lantern',
    },
  ],
  'lesson-6': [
    {
      id: 'l6-supermarket',
      zh: '超市入口',
      pinyin: 'Chāoshì rùkǒu',
      en: 'Supermarket Doorway',
      hint: 'Enter the Shopping Mission',
      x: 24,
      y: 34,
      icon: ShoppingBag,
      action: 'mission',
      missionIndex: 0,
    },
    {
      id: 'l6-food-stall',
      zh: '夜市食摊',
      pinyin: 'Yèshì shítān',
      en: 'Food Stall Table',
      hint: 'Start the Dinner Ordering Activity',
      x: 67,
      y: 74,
      icon: Utensils,
      action: 'mission',
      missionIndex: 2,
    },
    {
      id: 'l6-lantern',
      zh: '街灯谜语',
      pinyin: 'Jiēdēng míyǔ',
      en: 'Glowing Lantern',
      hint: 'Reveal a Vocabulary Challenge',
      x: 46,
      y: 26,
      icon: Flame,
      action: 'lantern',
    },
  ],
};

export const LessonWorld: React.FC<LessonWorldProps> = ({
  lesson,
  muted,
  masteredVocab,
  initialZone = 'intro',
  completedZones = [],
  mistakeCount = 0,
  onToggleMastered,
  onZoneComplete,
  onMistake,
  onOpenMistakes,
  onOpenSettings,
  onScoreSaved,
  onBackToAcademy,
  onReturnToCity,
  onSwitchLesson,
}) => {
  const [zone, setZone] = useState<LessonZoneId>(initialZone);
  const [hoveredZoneId, setHoveredZoneId] = useState<LessonZoneId | null>(null);
  const [practiceLaunch, setPracticeLaunch] = useState<{
    game: GameKind | null;
    missionIndex: number;
  }>({ game: null, missionIndex: 0 });
  const [showLanternModal, setShowLanternModal] = useState(false);
  const [l6StoryActive, setL6StoryActive] = useState(false);

  useEffect(() => {
    setZone(initialZone ?? 'intro');
    setHoveredZoneId(null);
    setPracticeLaunch({ game: null, missionIndex: 0 });
    setShowLanternModal(false);
    setL6StoryActive(false);
    stopSpeech();
  }, [lesson.id, initialZone]);

  const enterZone = (
    nextZone: LessonZoneId,
    options?: { game?: GameKind | null; missionIndex?: number }
  ) => {
    stopSpeech();
    playChime('select', muted);
    if (nextZone === 'practice') {
      setPracticeLaunch({
        game: options?.game ?? null,
        missionIndex: options?.missionIndex ?? 0,
      });
    }
    setZone(nextZone);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePropClick = (prop: InteractiveProp) => {
    if (prop.action === 'lantern') {
      playChime('select', muted);
      setShowLanternModal(true);
    } else {
      enterZone('practice', {
        game: 'missions',
        missionIndex: prop.missionIndex ?? 0,
      });
    }
  };

  const isLesson6 = lesson.id === 'lesson-6';
  const activeZoneMeta =
    zone !== 'intro' ? lesson.zones.find((z) => z.id === zone) || null : null;

  const backdropUrl = activeZoneMeta ? activeZoneMeta.bgImage : lesson.heroImage;
  const hoveredMeta =
    hoveredZoneId && hoveredZoneId !== 'intro'
      ? lesson.zones.find((z) => z.id === hoveredZoneId) || null
      : null;

  const interactiveProps = LESSON_PROPS[lesson.id];
  const narrative = LESSON_NARRATIVES[lesson.id];
  const guideChar = lesson.characters[1];

  if (isLesson6 && l6StoryActive) {
    return (
      <Lesson6World3D
        muted={muted}
        onOpenClassicZone={(nextZone) => {
          setL6StoryActive(false);
          enterZone(nextZone);
        }}
        onZoneComplete={onZoneComplete}
        onBackToAcademy={onBackToAcademy}
        onOpenSettings={onOpenSettings}
      />
    );
  }

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label={`${lesson.numberLabel}: ${lesson.titleEn}`}
    >
      {/* Environmental Background Scene */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={backdropUrl}
          alt={lesson.heroAlt}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover object-center transition-all duration-700 ${
            zone === 'intro' ? 'opacity-92 scale-100' : 'opacity-44 scale-[1.03]'
          }`}
        />

        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              zone === 'intro'
                ? lesson.palette.overlayGradient
                : 'linear-gradient(180deg, rgba(16, 32, 30, 0.80) 0%, rgba(16, 32, 30, 0.62) 48%, rgba(16, 32, 30, 0.92) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity={isLesson6 ? 'rich' : 'subtle'} />

      {/* Top Navigation & Breadcrumb */}
      <div className="relative z-20 mx-auto max-w-[1280px] px-5 pt-6 md:px-10 md:pt-8">
        <LocationBreadcrumb
          currentZh="书院"
          currentPinyin="Shūyuàn"
          currentEn="Chinese Academy"
          onCurrentClick={onBackToAcademy}
          midLocation={
            activeZoneMeta
              ? {
                  zh: lesson.numberZh,
                  pinyin: lesson.numberPinyin,
                  en: lesson.numberLabel,
                  onClick: () => enterZone('intro'),
                }
              : undefined
          }
          subLocation={
            activeZoneMeta
              ? {
                  zh: activeZoneMeta.hanzi,
                  pinyin: activeZoneMeta.pinyin,
                  en: activeZoneMeta.english,
                }
              : {
                  zh: lesson.numberZh,
                  pinyin: lesson.numberPinyin,
                  en: lesson.numberLabel,
                  onBack: onBackToAcademy,
                }
          }
          onReturnToCity={onReturnToCity}
        />

        {/* Quick Lesson Return Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {zone !== 'intro' ? (
              <button
                type="button"
                onClick={() => enterZone('intro')}
                className="inline-flex items-center gap-2 border border-[#D5A34A]/50 bg-[#10201E]/78 px-4 py-2 text-xs font-medium text-[#F1E5CC] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Return to Lesson Entrance</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToAcademy}
                className="inline-flex items-center gap-2 border border-[#D5A34A]/45 bg-[#10201E]/70 px-4 py-2 text-xs font-medium text-[#F1E5CC] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:bg-[#182D2B]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>All Academy Lessons</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLesson6 && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  playChime('enter', muted);
                  setL6StoryActive(true);
                }}
                className="inline-flex items-center gap-1.5 border border-[#E5C17B] bg-[#8F2028] px-3.5 py-2 text-xs font-semibold text-[#F1E5CC] backdrop-blur-sm transition-colors hover:bg-[#A92831]"
              >
                <Map className="h-3.5 w-3.5 text-[#E5C17B]" />
                <span>Play 3D Story Street</span>
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open sound settings"
                className="inline-flex items-center gap-1.5 border border-[#D5A34A]/35 bg-[#10201E]/65 px-3 py-2 text-xs text-[#E5C17B] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:text-[#F1E5CC]"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sound</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchLesson(isLesson6 ? 'lesson-5' : 'lesson-6')}
              className="inline-flex items-center gap-2 border border-[#D5A34A]/35 bg-[#10201E]/65 px-3.5 py-2 text-xs text-[#E5C17B] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:text-[#F1E5CC]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Switch to {isLesson6 ? 'Lesson 5' : 'Lesson 6'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* A. LESSON INTRODUCTION — Full Illustrated Scene + Interactive Objects & Hotspots */}
      {zone === 'intro' ? (
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-12rem)] max-w-[1280px] flex-col justify-between px-5 pb-10 pt-8 md:px-10">
          {/* Scene Title Lockup */}
          <header className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#E5C17B]">
              <ChineseText
                zh={lesson.palette.timeMoodZh}
                pinyin={lesson.palette.timeMoodPinyin}
                size="xs"
                tone="light"
                align="left"
                zhClassName="text-xs text-[#E5C17B]"
                pinyinClassName="text-[10px] text-[#E5C17B]/85"
              />
              <span aria-hidden="true">·</span>
              <span className="tracking-[0.14em] uppercase">
                {lesson.numberLabel}
              </span>
            </div>

            <div className="mt-4 flex items-start gap-4">
              <ChineseText
                as="h1"
                zh={lesson.titleZh}
                pinyin={lesson.titlePinyin}
                en={lesson.titleEn}
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-4xl md:text-6xl leading-[1.08] drop-shadow-[0_6px_26px_rgba(0,0,0,0.9)]"
                pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
                enClassName="font-display text-lg md:text-2xl tracking-[0.1em] text-[#F1E5CC]/92 mt-1.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
              />
              <button
                type="button"
                onClick={() => speakMandarin(lesson.titleZh, muted)}
                aria-label={`Play pronunciation for ${lesson.titleZh}`}
                className="mt-2 flex h-11 w-11 shrink-0 items-center justify-center border border-[#D5A34A]/60 bg-[#10201E]/75 text-[#E5C17B] backdrop-blur-sm transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F1E5CC]/88 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] md:text-base">
              {lesson.themeSubtitle}
            </p>

            {/* Story Mission Greeting Plaque */}
            <div className="mt-5 flex max-w-xl flex-col gap-4 border border-[#D5A34A]/55 bg-[#10201E]/82 p-4 backdrop-blur-md sm:flex-row sm:items-center">
              <div className="animate-char-idle h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#182D2B]">
                <img
                  src={guideChar.portraitUrl}
                  alt={guideChar.en}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-[#E5C17B] uppercase">
                  <span>{narrative.chapterEn}</span>
                  <span aria-hidden="true">·</span>
                  <ChineseText
                    zh={narrative.chapterZh}
                    pinyin={narrative.chapterPinyin}
                    size="xs"
                    tone="light"
                    align="left"
                    zhClassName="text-[11px] leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]/85"
                  />
                </div>
                <p className="text-xs leading-relaxed text-[#F1E5CC]/85">
                  {narrative.hookEn}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => enterZone('practice', { game: 'explore' })}
                    className="inline-flex items-center gap-1.5 border border-[#E5C17B] bg-[#8F2028] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.1em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                  >
                    <Map className="h-3.5 w-3.5 text-[#E5C17B]" />
                    <span>Explore Scene</span>
                  </button>
                  {isLesson6 && (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        playChime('enter', muted);
                        setL6StoryActive(true);
                      }}
                      className="inline-flex items-center gap-1.5 border border-[#E5C17B]/85 bg-[#182D2B] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.1em] text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>3D Street Mission</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => speakMandarin(narrative.guideLineZh, muted)}
                    className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B]/80 px-3 py-1.5 text-[11px] text-[#E5C17B] hover:border-[#E5C17B]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Hear Host</span>
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Interactive Environmental Hotspot Markers (Desktop Overlay) */}
          <div className="pointer-events-none absolute inset-0 z-10 hidden lg:block" aria-hidden="false">
            {/* Pavilion Zone Hotspots */}
            {lesson.zones.map((z, idx) => {
              const isHot = hoveredZoneId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onMouseEnter={() => setHoveredZoneId(z.id)}
                  onMouseLeave={() => setHoveredZoneId(null)}
                  onFocus={() => setHoveredZoneId(z.id)}
                  onClick={() => enterZone(z.id)}
                  style={{
                    left: `${z.hotspotX}%`,
                    top: `${z.hotspotY}%`,
                  }}
                  aria-label={`Enter ${z.english} (${z.hanzi}, ${z.pinyin})`}
                  className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-105"
                >
                  <span
                    className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-opacity duration-300"
                    style={{
                      background: lesson.palette.glowColor,
                      opacity: isHot ? 1 : 0.45,
                    }}
                    aria-hidden="true"
                  />
                  <div
                    className="animate-float-lantern relative flex flex-col items-center"
                    style={{ animationDelay: `${idx * 0.5}s` }}
                  >
                    <div
                      className={`flex items-center gap-2.5 border px-3 py-1.5 backdrop-blur-md transition-all duration-300 ${
                        isHot
                          ? 'border-[#E5C17B] bg-[#10201E]/95 shadow-[0_10px_28px_rgba(0,0,0,0.72),0_0_20px_rgba(213,163,74,0.35)]'
                          : 'border-[#D5A34A]/60 bg-[#10201E]/82'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                          isHot
                            ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                            : `border-[#D5A34A]/55 ${lesson.palette.badgeBg} text-[#E5C17B]`
                        }`}
                      >
                        <ChineseText
                          zh={z.sealChar}
                          pinyin={z.sealPinyin}
                          size="seal"
                          tone="inherit"
                          align="center"
                          zhClassName="text-sm leading-none"
                          pinyinClassName="text-[8px] text-[#E5C17B]"
                        />
                      </span>
                      <ChineseText
                        zh={z.hanzi}
                        pinyin={z.pinyin}
                        en={z.english}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-sm whitespace-nowrap leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B] whitespace-nowrap"
                        enClassName="text-[9px] text-[#F1E5CC]/72 whitespace-nowrap"
                      />
                    </div>
                    <span className="h-3 w-px bg-[#D5A34A]/70" aria-hidden="true" />
                    <span
                      className={`h-2.5 w-2.5 rotate-45 border transition-colors ${
                        isHot ? 'border-[#F1E5CC] bg-[#E5C17B]' : 'border-[#D5A34A] bg-[#8F2028]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}

            {/* Interactive Environmental Objects (Calendar, Kitchen Table, Shop, Lantern) */}
            {interactiveProps.map((prop, idx) => {
              const Icon = prop.icon;
              return (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => handlePropClick(prop)}
                  style={{
                    left: `${prop.x}%`,
                    top: `${prop.y}%`,
                  }}
                  title={prop.hint}
                  aria-label={`${prop.en}: ${prop.hint}`}
                  className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-105"
                >
                  <span
                    className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D5A34A]/25 blur-xl transition-opacity duration-300 group-hover:bg-[#D5A34A]/45"
                    aria-hidden="true"
                  />
                  <div
                    className="animate-float-lantern relative flex items-center gap-2 border border-[#E5C17B]/75 bg-[#8F2028]/90 px-3 py-1.5 text-[#F1E5CC] shadow-[0_8px_22px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-colors group-hover:bg-[#A92831]"
                    style={{ animationDelay: `${idx * 0.75 + 0.2}s` }}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    <ChineseText
                      zh={prop.zh}
                      pinyin={prop.pinyin}
                      en={prop.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-xs whitespace-nowrap leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B] whitespace-nowrap"
                      enClassName="text-[9px] text-[#F1E5CC]/80 whitespace-nowrap"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mobile/Compact Interactive Objects Strip + Bottom Pavilion Strip */}
          <div className="relative z-20 mt-10 space-y-4">
            {/* Quick Environmental Activities (always accessible on touch/mobile screens) */}
            <div className="flex flex-wrap items-center gap-2.5 lg:hidden">
              {interactiveProps.map((prop) => {
                const Icon = prop.icon;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => handlePropClick(prop)}
                    className="inline-flex items-center gap-2.5 border border-[#E5C17B]/65 bg-[#8F2028]/90 px-3.5 py-2 text-left text-[#F1E5CC] backdrop-blur-sm transition-colors hover:bg-[#A92831]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                    <ChineseText
                      zh={prop.zh}
                      pinyin={prop.pinyin}
                      en={prop.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-xs leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B]"
                      enClassName="text-[9px] text-[#F1E5CC]/80"
                    />
                  </button>
                );
              })}
            </div>

            {hoveredMeta && (
              <p className="hidden text-right text-xs tracking-wide text-[#E5C17B] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] lg:block">
                <AnnotatedProse text={hoveredMeta.tagline} tone="light" />
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {lesson.zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onMouseEnter={() => setHoveredZoneId(z.id)}
                  onMouseLeave={() => setHoveredZoneId(null)}
                  onClick={() => enterZone(z.id)}
                  className="group lacquer-surface flex items-center justify-between gap-3 border border-[#D5A34A]/45 px-5 py-4 text-left backdrop-blur-md transition-all duration-200 hover:border-[#E5C17B] hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/60 ${lesson.palette.badgeBg} text-[#E5C17B] transition-colors group-hover:bg-[#8F2028] group-hover:text-[#F1E5CC]`}
                    >
                      <ChineseText
                        zh={z.sealChar}
                        pinyin={z.sealPinyin}
                        size="seal"
                        tone="inherit"
                        align="center"
                        zhClassName="text-base leading-none"
                        pinyinClassName="text-[8px] text-[#E5C17B]"
                      />
                    </span>
                    <ChineseText
                      zh={z.hanzi}
                      pinyin={z.pinyin}
                      en={z.english}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-sm font-bold leading-none"
                      pinyinClassName="text-[10px] text-[#E5C17B]"
                      enClassName="text-[11px] text-[#F1E5CC]/78 mt-0.5"
                    />
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#E5C17B] transition-transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* B–E. Active Learning Destination inside the Lesson */
        <div className="relative z-10 mx-auto max-w-[1180px] px-5 pb-16 pt-8 md:px-10">
          {zone === 'vocab' && (
            <VocabularyHouse
              lesson={lesson}
              muted={muted}
              masteredVocab={masteredVocab}
              onToggleMastered={onToggleMastered}
              onGoDialogue={() => enterZone('dialogue')}
            />
          )}

          {zone === 'dialogue' && (
            <DialoguePavilion
              lesson={lesson}
              muted={muted}
              onZoneComplete={() => onZoneComplete?.(`${lesson.id}:dialogue`)}
              onMistake={onMistake}
              onGoGrammar={() => enterZone('grammar')}
            />
          )}

          {zone === 'grammar' && (
            <GrammarGarden
              lesson={lesson}
              muted={muted}
              isCompleted={completedZones.includes(`${lesson.id}:grammar`)}
              onZoneComplete={() => onZoneComplete?.(`${lesson.id}:grammar`)}
              onGoPractice={() => enterZone('practice')}
            />
          )}

          {zone === 'practice' && (
            <PracticeCourtyard
              lesson={lesson}
              muted={muted}
              initialGame={practiceLaunch.game}
              initialMissionIndex={practiceLaunch.missionIndex}
              mistakeCount={mistakeCount}
              onMistake={onMistake}
              onOpenMistakes={onOpenMistakes}
              onScoreSaved={onScoreSaved}
              onReturnIntro={() => enterZone('intro')}
              onLaunch3DStory={
                isLesson6
                  ? () => {
                      stopSpeech();
                      playChime('enter', muted);
                      setL6StoryActive(true);
                    }
                  : undefined
              }
            />
          )}

          {/* Environmental Compass Footer letting travelers step between any of the 4 pavilions */}
          <div className="mt-12 border-t border-[#D5A34A]/25 pt-7">
            <p className="mb-3 text-[11px] font-medium tracking-[0.2em] text-[#E5C17B]/80 uppercase">
              Continue Exploring {lesson.numberLabel}
            </p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {lesson.zones.map((z) => {
                const isCurrent = zone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => enterZone(z.id)}
                    className={`flex items-center gap-3 border px-4 py-3 text-left transition-all ${
                      isCurrent
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#D5A34A]/35 bg-[#10201E]/75 text-[#F1E5CC]/85 hover:border-[#E5C17B]'
                    }`}
                  >
                    <ChineseText
                      zh={z.hanzi}
                      pinyin={z.pinyin}
                      en={z.english}
                      size="xs"
                      tone="inherit"
                      align="left"
                      zhClassName="text-sm leading-none"
                      pinyinClassName="text-[10px] text-[#E5C17B]"
                      enClassName="text-[10px] opacity-80"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Lantern Vocabulary Challenge Modal */}
      {showLanternModal && (
        <LanternChallengeModal
          items={lesson.vocabulary}
          lessonTitleZh={lesson.titleZh}
          lessonTitlePinyin={lesson.titlePinyin}
          accent={isLesson6 ? 'imperial' : 'jade'}
          muted={muted}
          onClose={() => setShowLanternModal(false)}
        />
      )}
    </section>
  );
};

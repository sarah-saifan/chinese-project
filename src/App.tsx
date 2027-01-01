import React, { useEffect, useRef, useState } from 'react';
import { ChineseText } from './components/ChineseText';
import { CityMap } from './components/CityMap';
import { EntranceGate } from './components/EntranceGate';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { AdventureGate } from './components/destinations/AdventureGate';
import { AcademyTab, ChineseAcademy } from './components/destinations/ChineseAcademy';
import { LanternSquare } from './components/destinations/LanternSquare';
import { TrainingWorld } from './components/destinations/TrainingWorld';
import {
  AdventureState,
  AudioSettings,
  PracticeMistake,
  computeTotalPracticeStars,
  loadAdventureState,
  recordPracticeMistake,
  saveAdventureState,
} from './data/adventureState';
import {
  CITY_DESTINATIONS,
  CityDestination,
  MainDestinationId,
} from './data/destinations';
import { playChime, syncAudioSettings } from './utils/audio';

type AppRoute = 'entrance' | 'map' | MainDestinationId;
type DoorPhase = 'idle' | 'closed' | 'opening';

interface SavedCityState {
  visitedDestinations: MainDestinationId[];
  muted: boolean;
}

const STORAGE_KEY = 'zhongguo_zhilv_city_v2';

const DEFAULT_STATE: SavedCityState = {
  visitedDestinations: [],
  muted: false,
};

function loadCityState(): SavedCityState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SavedCityState>;
    const validIds: MainDestinationId[] = ['academy', 'lantern-square', 'training-world', 'adventure-gate'];
    const visited = Array.isArray(parsed.visitedDestinations)
      ? parsed.visitedDestinations.filter((id): id is MainDestinationId =>
          validIds.includes(id as MainDestinationId)
        )
      : [];
    return {
      visitedDestinations: visited,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('entrance');
  const [state, setState] = useState<SavedCityState>(loadCityState);
  const [adventure, setAdventure] = useState<AdventureState>(loadAdventureState);
  const [academyTab, setAcademyTab] = useState<AcademyTab>('lessons');
  const [academyNavNonce, setAcademyNavNonce] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [totalStars, setTotalStars] = useState<number>(() => computeTotalPracticeStars());
  const [transitionTarget, setTransitionTarget] = useState<CityDestination | null>(null);
  const [doorPhase, setDoorPhase] = useState<DoorPhase>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    saveAdventureState(adventure);
    syncAudioSettings(adventure.audioSettings);
  }, [adventure]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const effectiveMuted = state.muted || adventure.audioSettings.muteAll;

  const navigateWithTransition = (next: AppRoute) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (next === route && doorPhase === 'idle') return;

    const dest =
      next === 'entrance' || next === 'map'
        ? null
        : CITY_DESTINATIONS.find((d) => d.id === next) || null;

    setTransitionTarget(dest);
    setDoorPhase('closed');

    if (next === 'map') {
      playChime('enter', effectiveMuted);
    } else {
      playChime('select', effectiveMuted);
    }

    timerRef.current = window.setTimeout(() => {
      setRoute(next);
      if (dest) {
        setState((prev) => ({
          ...prev,
          visitedDestinations: prev.visitedDestinations.includes(dest.id)
            ? prev.visitedDestinations
            : [...prev.visitedDestinations, dest.id],
        }));
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      setDoorPhase('opening');

      timerRef.current = window.setTimeout(() => {
        setDoorPhase('idle');
        setTransitionTarget(null);
        timerRef.current = null;
      }, 560);
    }, 280);
  };

  const handleToggleMute = () => {
    setState((prev) => {
      const nextMuted = !prev.muted;
      setAdventure((adv) => ({
        ...adv,
        audioSettings: { ...adv.audioSettings, muteAll: nextMuted },
      }));
      return { ...prev, muted: nextMuted };
    });
  };

  const handleAudioSettingsChange = (nextSettings: AudioSettings) => {
    setState((prev) => ({ ...prev, muted: nextSettings.muteAll }));
    setAdventure((prev) => ({ ...prev, audioSettings: nextSettings }));
  };

  const handleZoneComplete = (zoneKey: string) => {
    setAdventure((prev) => {
      if (prev.completedZones.includes(zoneKey)) return prev;
      return {
        ...prev,
        completedZones: [...prev.completedZones, zoneKey],
      };
    });
  };

  const handleRecordMistake = (
    mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>
  ) => {
    setAdventure((prev) => recordPracticeMistake(prev, mistake));
  };

  const handleMarkMistakeReviewed = (mistakeId: string) => {
    setAdventure((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, reviewed: true } : m
      ),
    }));
  };

  const handleClearReviewedMistakes = () => {
    setAdventure((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => !m.reviewed),
    }));
  };

  const handleClearAllMistakes = () => {
    setAdventure((prev) => ({ ...prev, mistakes: [] }));
  };

  const handleOpenProgress = () => {
    setAcademyTab('journey');
    setAcademyNavNonce((n) => n + 1);
    if (route !== 'academy') {
      navigateWithTransition('academy');
    }
  };

  const activeDestination: MainDestinationId | null =
    route === 'academy' ||
    route === 'lantern-square' ||
    route === 'training-world' ||
    route === 'adventure-gate'
      ? route
      : null;

  const hasProgress = state.visitedDestinations.length > 0;
  const unresolvedMistakes = adventure.mistakes.filter((m) => !m.reviewed).length;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#10201E] text-[#F1E5CC]">
      {/* Main Entrance Screen */}
      {route === 'entrance' ? (
        <EntranceGate
          onEnter={() => navigateWithTransition('map')}
          muted={effectiveMuted}
          onToggleMute={handleToggleMute}
          hasProgress={hasProgress}
        />
      ) : (
        <>
          <TopBar
            activeDestination={activeDestination}
            muted={effectiveMuted}
            totalStars={totalStars}
            mistakeCount={unresolvedMistakes}
            onGoEntrance={() => navigateWithTransition('entrance')}
            onGoMap={() => navigateWithTransition('map')}
            onOpenDestination={(id) => {
              if (id === 'academy') {
                setAcademyTab('lessons');
                setAcademyNavNonce((n) => n + 1);
              }
              navigateWithTransition(id);
            }}
            onOpenProgress={handleOpenProgress}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleMute={handleToggleMute}
          />

          {route === 'map' && (
            <CityMap
              onSelectDestination={(id) => {
                if (id === 'academy') {
                  setAcademyTab('lessons');
                  setAcademyNavNonce((n) => n + 1);
                }
                navigateWithTransition(id);
              }}
              visitedDestinations={state.visitedDestinations}
            />
          )}

          {route === 'academy' && (
            <ChineseAcademy
              muted={effectiveMuted}
              adventure={adventure}
              initialTab={academyTab}
              navigationNonce={academyNavNonce}
              onReturnToCity={() => navigateWithTransition('map')}
              onNavigateDestination={(id) => navigateWithTransition(id)}
              onZoneComplete={handleZoneComplete}
              onRecordMistake={handleRecordMistake}
              onMarkMistakeReviewed={handleMarkMistakeReviewed}
              onClearReviewedMistakes={handleClearReviewedMistakes}
              onClearAllMistakes={handleClearAllMistakes}
              onOpenSettings={() => setSettingsOpen(true)}
              onScoreSaved={() => setTotalStars(computeTotalPracticeStars())}
            />
          )}

          {route === 'lantern-square' && (
            <LanternSquare
              muted={effectiveMuted}
              onReturnToCity={() => navigateWithTransition('map')}
              onNavigateDestination={(id) => navigateWithTransition(id)}
              onMistake={handleRecordMistake}
              onScoreSaved={() => setTotalStars(computeTotalPracticeStars())}
            />
          )}

          {route === 'training-world' && (
            <TrainingWorld
              muted={effectiveMuted}
              onReturnToCity={() => navigateWithTransition('map')}
            />
          )}

          {route === 'adventure-gate' && (
            <AdventureGate
              muted={effectiveMuted}
              onReturnToCity={() => navigateWithTransition('map')}
              onNavigateDestination={(id) => navigateWithTransition(id)}
            />
          )}
        </>
      )}

      {/* Accessible Sound & Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={adventure.audioSettings}
          onChange={handleAudioSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Traditional Lacquer Sliding Double-Door Transition */}
      {doorPhase !== 'idle' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          <div
            className={`absolute inset-y-0 left-0 w-1/2 border-r-2 border-[#D5A34A]/60 bg-[#182D2B] shadow-[inset_-18px_0_40px_rgba(0,0,0,0.45)] ${
              doorPhase === 'opening' ? 'animate-door-left' : ''
            }`}
          >
            <div className="absolute inset-6 border border-[#D5A34A]/25" />
            <div className="absolute right-6 top-1/2 h-16 w-4 -translate-y-1/2 border border-[#D5A34A]/70 bg-[#8F2028]" />
          </div>

          <div
            className={`absolute inset-y-0 right-0 w-1/2 border-l-2 border-[#D5A34A]/60 bg-[#182D2B] shadow-[inset_18px_0_40px_rgba(0,0,0,0.45)] ${
              doorPhase === 'opening' ? 'animate-door-right' : ''
            }`}
          >
            <div className="absolute inset-6 border border-[#D5A34A]/25" />
            <div className="absolute left-6 top-1/2 h-16 w-4 -translate-y-1/2 border border-[#D5A34A]/70 bg-[#8F2028]" />
          </div>

          {doorPhase === 'closed' && transitionTarget && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 border border-[#D5A34A]/65 bg-[#10201E]/92 px-10 py-6 text-center shadow-2xl">
                <ChineseText
                  zh={transitionTarget.hanziName}
                  pinyin={transitionTarget.pinyinName}
                  en={transitionTarget.englishName}
                  size="xl"
                  tone="light"
                  align="center"
                  zhClassName="text-4xl md:text-5xl text-[#F1E5CC]"
                  pinyinClassName="text-sm md:text-base text-[#E5C17B]"
                  enClassName="font-display text-sm tracking-[0.18em] text-[#F1E5CC]/80 mt-1"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

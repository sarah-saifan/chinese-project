import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  Compass,
  Lightbulb,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  EXPLORE_MAX_HINTS,
  EXPLORE_MAX_SCORE,
  ExploreHotspot,
  ExploreScene,
  buildExploreTargetQueue,
  computeExploreScore,
  computeStars,
  getEligibleExploreHotspots,
  shuffleArray,
} from '../../data/games';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface ExploreCollectGameProps {
  scenes: ExploreScene[];
  lessonId?: LessonId;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type ExploreMode = 'challenge' | 'study';

const MISMATCH_LOCK_MS = 420;
const MISMATCH_BADGE_MS = 950;

function primaryHanzi(zh: string): string {
  return zh.split('/')[0].trim();
}

function buildMaskedStoryHint(spot: ExploreHotspot): string {
  const answerTokens = spot.en
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'day', 'off'].includes(w));

  let masked = spot.storyNoteEn;
  for (const token of answerTokens) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi'), '___');
  }
  return masked;
}

function buildExploreRetryOptions(
  target: ExploreHotspot,
  wrongPick: ExploreHotspot,
  pool: readonly ExploreHotspot[]
) {
  const seenZh = new Set<string>();
  const options: { id: string; zh: string; pinyin: string; en: string }[] = [];

  const pushUnique = (spot: ExploreHotspot) => {
    const key = primaryHanzi(spot.zh);
    if (seenZh.has(key)) return false;
    seenZh.add(key);
    options.push({
      id: spot.vocabId,
      zh: spot.zh,
      pinyin: spot.pinyin,
      en: spot.en,
    });
    return true;
  };

  pushUnique(target);
  pushUnique(wrongPick);

  for (const candidate of shuffleArray(pool)) {
    if (options.length >= 3) break;
    pushUnique(candidate);
  }

  return shuffleArray(options);
}

function buildQueuesForScenes(scenes: readonly ExploreScene[]): Record<string, ExploreHotspot[]> {
  const map: Record<string, ExploreHotspot[]> = {};
  for (const scene of scenes) {
    map[scene.id] = buildExploreTargetQueue(scene);
  }
  return map;
}

export const ExploreCollectGame: React.FC<ExploreCollectGameProps> = ({
  scenes,
  lessonId = 'lesson-5',
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const scenesSignature = useMemo(
    () => `${lessonId}::${scenes.map((s) => s.id).join('|')}`,
    [lessonId, scenes]
  );
  const eligiblePool = useMemo(() => getEligibleExploreHotspots(scenes), [scenes]);

  const [mode, setMode] = useState<ExploreMode>('challenge');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneQueues, setSceneQueues] = useState<Record<string, ExploreHotspot[]>>(() =>
    buildQueuesForScenes(scenes)
  );
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<ExploreHotspot | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [targetHintTier, setTargetHintTier] = useState<0 | 1 | 2>(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongSpotId, setWrongSpotId] = useState<string | null>(null);
  const [isMismatchLocked, setIsMismatchLocked] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'error' | 'good' | 'info';
    text: string;
  } | null>(null);
  const [done, setDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const completedRunRef = useRef(false);
  const recordedMistakeIdsRef = useRef<Set<string>>(new Set());
  const mismatchLockTimerRef = useRef<number | null>(null);
  const wrongBadgeTimerRef = useRef<number | null>(null);
  const mountedSignatureRef = useRef(scenesSignature);

  const clearTimers = useCallback(() => {
    if (mismatchLockTimerRef.current !== null) {
      window.clearTimeout(mismatchLockTimerRef.current);
      mismatchLockTimerRef.current = null;
    }
    if (wrongBadgeTimerRef.current !== null) {
      window.clearTimeout(wrongBadgeTimerRef.current);
      wrongBadgeTimerRef.current = null;
    }
  }, []);

  const resetExpedition = useCallback(
    (nextMode?: ExploreMode) => {
      clearTimers();
      stopSpeech();
      if (nextMode) {
        setMode(nextMode);
      }
      setSceneIdx(0);
      setSceneQueues(buildQueuesForScenes(scenes));
      setFoundIds([]);
      setActiveHotspot(null);
      setHintId(null);
      setTargetHintTier(0);
      setHintsUsed(0);
      setMistakes(0);
      setWrongSpotId(null);
      setIsMismatchLocked(false);
      setFeedbackBanner(null);
      setDone(false);
      setFinalScore(null);
      completedRunRef.current = false;
      recordedMistakeIdsRef.current = new Set();
    },
    [clearTimers, scenes]
  );

  // Clean reset when lesson or scene list changes
  useEffect(() => {
    if (mountedSignatureRef.current === scenesSignature) return;
    mountedSignatureRef.current = scenesSignature;
    resetExpedition();
  }, [scenesSignature, resetExpedition]);

  // Stop speech & clear timers on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, [clearTimers]);

  // Stop speech when muted toggles on
  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  const safeSceneIdx = scenes[sceneIdx] ? sceneIdx : 0;
  const scene = scenes[safeSceneIdx];
  const totalTargets = eligiblePool.length || scenes.reduce((sum, s) => sum + s.hotspots.length, 0);

  const sceneFoundCount = scene
    ? scene.hotspots.filter((h) => foundIds.includes(h.id)).length
    : 0;
  const allSceneDone = scene ? scene.hotspots.every((h) => foundIds.includes(h.id)) : false;

  const activeQueue = scene ? sceneQueues[scene.id] ?? scene.hotspots : [];
  const currentTarget =
    mode === 'challenge'
      ? activeQueue.find((spot) => !foundIds.includes(spot.id)) ?? null
      : null;

  const nextIncompleteSceneIdx = useMemo(() => {
    return scenes.findIndex(
      (s, idx) => idx !== safeSceneIdx && s.hotspots.some((h) => !foundIds.includes(h.id))
    );
  }, [scenes, safeSceneIdx, foundIds]);

  const liveChallengeScore = useMemo(() => {
    return computeExploreScore(totalTargets, totalTargets, mistakes, hintsUsed);
  }, [totalTargets, mistakes, hintsUsed]);

  const handleCloseScroll = useCallback(() => {
    setActiveHotspot(null);
    if (mode === 'challenge' && foundIds.length >= totalTargets && totalTargets > 0) {
      setDone(true);
    }
  }, [mode, foundIds.length, totalTargets]);

  useEffect(() => {
    if (!activeHotspot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseScroll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHotspot, handleCloseScroll]);

  const handleSwitchScene = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= scenes.length) return;
    playChime('select', muted);
    clearTimers();
    setDone(false);
    setActiveHotspot(null);
    setHintId(null);
    setTargetHintTier(0);
    setWrongSpotId(null);
    setIsMismatchLocked(false);
    setFeedbackBanner(null);
    setSceneIdx(nextIdx);
  };

  const handlePinClick = (spot: ExploreHotspot) => {
    if (done || isMismatchLocked) return;

    const alreadyFound = foundIds.includes(spot.id);

    // Re-inspecting an already-collected item works cleanly in both modes
    if (alreadyFound) {
      playChime('select', muted);
      speakMandarin(primaryHanzi(spot.zh), muted);
      setActiveHotspot(spot);
      setFeedbackBanner(null);
      return;
    }

    // Study Mode: free scenic exploration without scores, penalties, or completion triggers
    if (mode === 'study') {
      playChime('correct', muted);
      speakMandarin(primaryHanzi(spot.zh), muted);
      setFoundIds((prev) => (prev.includes(spot.id) ? prev : [...prev, spot.id]));
      setActiveHotspot(spot);
      setHintId(null);
      setFeedbackBanner({
        tone: 'info',
        text: `Discovered ${spot.zh} (${spot.pinyin}) — explore any landmark freely in Study Mode.`,
      });
      return;
    }

    // Challenge Mode: verify the clicked hotspot matches the active target quest
    if (!currentTarget) {
      return;
    }

    if (spot.id !== currentTarget.id) {
      playChime('wrong', muted);
      setWrongSpotId(spot.id);
      setIsMismatchLocked(true);
      setMistakes((m) => m + 1);
      setFeedbackBanner({
        tone: 'error',
        text: `That landmark is ${spot.landmarkEn} (${spot.zh}), not「${currentTarget.zh}」. Follow the clue to locate the target!`,
      });

      if (onMistake && !recordedMistakeIdsRef.current.has(currentTarget.vocabId)) {
        recordedMistakeIdsRef.current.add(currentTarget.vocabId);
        onMistake({
          lessonId,
          activityType: 'explore',
          promptZh: currentTarget.zh,
          promptEn: `Locate「${currentTarget.zh}」in ${scene.titleEn} — ${currentTarget.clueEn}`,
          yourAnswerZh: spot.zh,
          yourAnswerPinyin: spot.pinyin,
          yourAnswerEn: `${spot.landmarkEn} (${spot.en})`,
          correctAnswerZh: currentTarget.zh,
          correctAnswerPinyin: currentTarget.pinyin,
          correctAnswerEn: `${currentTarget.en} — ${currentTarget.landmarkEn}`,
          retryOptions: buildExploreRetryOptions(currentTarget, spot, eligiblePool),
          correctOptionId: currentTarget.vocabId,
          explanation: `${currentTarget.zh} (${currentTarget.pinyin}) means “${currentTarget.en}”. ${currentTarget.storyNoteEn}`,
          audioZh: primaryHanzi(currentTarget.zh),
        });
      }

      clearTimers();
      mismatchLockTimerRef.current = window.setTimeout(() => {
        setIsMismatchLocked(false);
      }, MISMATCH_LOCK_MS);
      wrongBadgeTimerRef.current = window.setTimeout(() => {
        setWrongSpotId((prev) => (prev === spot.id ? null : prev));
      }, MISMATCH_BADGE_MS);
      return;
    }

    // Correct target collected!
    clearTimers();
    const nextFound = [...foundIds, spot.id];
    setFoundIds(nextFound);
    setActiveHotspot(spot);
    setHintId(null);
    setTargetHintTier(0);
    setWrongSpotId(null);
    setFeedbackBanner({
      tone: 'good',
      text: `Collected「${spot.zh}」(${spot.en})!`,
    });

    speakMandarin(primaryHanzi(spot.zh), muted);

    if (nextFound.length >= totalTargets && totalTargets > 0 && !completedRunRef.current) {
      completedRunRef.current = true;
      const computed = computeExploreScore(nextFound.length, totalTargets, mistakes, hintsUsed);
      setFinalScore(computed);
      playChime('seal', muted);
      onComplete(computed, EXPLORE_MAX_SCORE);
    } else {
      playChime('correct', muted);
    }
  };

  const handleRequestChallengeHint = () => {
    if (mode !== 'challenge' || !currentTarget || done) return;
    if (targetHintTier >= 2 || hintsUsed >= EXPLORE_MAX_HINTS) return;

    playChime('hint', muted);
    const nextTier = (targetHintTier + 1) as 1 | 2;
    setTargetHintTier(nextTier);
    setHintsUsed((h) => h + 1);

    if (nextTier === 2) {
      setHintId(currentTarget.id);
    }
  };

  const handleStudyPulse = () => {
    if (!scene) return;
    const missingInScene = scene.hotspots.find((h) => !foundIds.includes(h.id));
    if (missingInScene) {
      playChime('hint', muted);
      setHintId(missingInScene.id);
      return;
    }
    if (nextIncompleteSceneIdx !== -1) {
      handleSwitchScene(nextIncompleteSceneIdx);
    }
  };

  if (!scene) {
    return null;
  }

  const displayScore = finalScore ?? (done ? liveChallengeScore : 0);
  const stars = computeStars(displayScore, EXPLORE_MAX_SCORE);

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 bg-[#10201E] shadow-2xl">
      {/* Top Bar: Title, Mode Switcher, Scene Tabs, Restart */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/30 bg-[#10201E] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/60 bg-[#8F2028] text-[#E5C17B]">
            <Compass className="h-5 w-5" />
          </span>
          <ChineseText
            zh="探景寻词"
            pinyin="Tàn jǐng xún cí"
            en="Explore & Collect"
            size="md"
            tone="light"
            align="left"
            zhClassName="text-xl leading-none"
            pinyinClassName="text-[11px] text-[#E5C17B]"
            enClassName="text-[11px] text-[#F1E5CC]/78"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Challenge vs Study Mode Switcher */}
          <div
            className="inline-flex border border-[#D5A34A]/45 bg-[#182D2B]/90 p-0.5"
            role="group"
            aria-label="Explore mode"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== 'challenge') {
                  playChime('select', muted);
                  resetExpedition('challenge');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                mode === 'challenge'
                  ? 'bg-[#8F2028] text-[#F1E5CC]'
                  : 'text-[#F1E5CC]/75 hover:text-[#E5C17B]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
              <span>Challenge</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== 'study') {
                  playChime('select', muted);
                  resetExpedition('study');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                mode === 'study'
                  ? 'bg-[#D5A34A] text-[#10201E]'
                  : 'text-[#F1E5CC]/75 hover:text-[#E5C17B]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Study</span>
            </button>
          </div>

          {scenes.map((s, i) => {
            const count = s.hotspots.filter((h) => foundIds.includes(h.id)).length;
            const active = i === safeSceneIdx && !done;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSwitchScene(i)}
                className={`inline-flex items-center gap-2 border px-3 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/35 bg-[#182D2B]/80 text-[#F1E5CC]/80 hover:border-[#E5C17B]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                <ChineseText
                  zh={s.titleZh}
                  pinyin={s.titlePinyin}
                  size="xs"
                  tone="inherit"
                  align="left"
                  zhClassName="text-xs leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]"
                />
                <span className="ml-1 text-[10px] font-semibold tabular-nums text-[#E5C17B]">
                  {count}/{s.hotspots.length}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              playChime('select', muted);
              resetExpedition();
            }}
            aria-label="Restart expedition"
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 bg-[#182D2B]/80 px-3 py-1.5 text-[11px] font-medium text-[#F1E5CC]/85 transition-colors hover:border-[#E5C17B] hover:text-[#E5C17B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {!done ? (
        <>
          {/* Quest / Mission Status Bar */}
          <div className="border-b border-[#D5A34A]/30 bg-[#162926] px-5 py-3.5">
            {mode === 'challenge' ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                {currentTarget ? (
                  <div className="flex flex-wrap items-center gap-3.5">
                    <div className="border border-[#D5A34A]/65 bg-[#8F2028] px-3.5 py-2 text-center shadow-sm">
                      <span className="block text-[9px] font-semibold tracking-[0.16em] text-[#E5C17B] uppercase">
                        Target {foundIds.length + 1} / {totalTargets}
                      </span>
                      <span className="mt-0.5 block font-serif text-xl leading-tight font-bold text-[#F1E5CC]">
                        {currentTarget.zh}
                      </span>
                    </div>
                    <div className="max-w-xl space-y-1">
                      <p className="text-xs font-semibold text-[#E5C17B]">
                        Find the landmark matching「{currentTarget.zh}」
                      </p>
                      <p className="text-xs leading-relaxed text-[#F1E5CC]/85">
                        Clue: {currentTarget.clueEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakMandarin(primaryHanzi(currentTarget.zh), muted)}
                      className="inline-flex items-center gap-1.5 border border-[#D5A34A]/55 bg-[#10201E]/80 px-3 py-1.5 text-[11px] font-medium text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Target</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 border border-[#E5C17B]/60 bg-[#182D2B] px-3 py-1.5 text-xs font-semibold text-[#E5C17B]">
                      <Check className="h-3.5 w-3.5" />
                      <span>All clues in {scene.titleEn} collected!</span>
                    </span>
                    {nextIncompleteSceneIdx !== -1 && (
                      <button
                        type="button"
                        onClick={() => handleSwitchScene(nextIncompleteSceneIdx)}
                        className="inline-flex items-center gap-1.5 bg-[#8F2028] px-4 py-1.5 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        <span>Continue to {scenes[nextIncompleteSceneIdx].titleEn}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-4 text-[11px] font-semibold tabular-nums">
                  <span className="text-[#F1E5CC]/75">
                    Mistakes: <span className="text-[#E5C17B]">{mistakes}</span>
                  </span>
                  <span className="text-[#F1E5CC]/75">
                    Hints: <span className="text-[#E5C17B]">{hintsUsed}/{EXPLORE_MAX_HINTS}</span>
                  </span>
                  <span className="border border-[#D5A34A]/45 bg-[#10201E] px-2.5 py-1 text-[#E5C17B]">
                    Score: {liveChallengeScore}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <ChineseText
                    zh={scene.missionZh}
                    pinyin={scene.missionPinyin}
                    en={`Study Mode: ${scene.missionEn} (Free exploration — no score or penalty)`}
                    size="xs"
                    tone="light"
                    align="left"
                    zhClassName="text-sm leading-none"
                    pinyinClassName="text-[10px] text-[#E5C17B] mt-1"
                    enClassName="text-[11px] text-[#F1E5CC]/82 mt-1"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleStudyPulse}
                  className="inline-flex items-center gap-2 border border-[#E5C17B]/75 bg-[#10201E]/85 px-3.5 py-2 text-xs font-medium text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>Spot Unvisited Landmark</span>
                </button>
              </div>
            )}
          </div>

          {/* Interactive Scene Canvas */}
          <div className="relative aspect-[16/10] min-h-[360px] w-full overflow-hidden bg-[#10201E] sm:aspect-[16/9]">
            <img
              src={scene.bgImage}
              alt={scene.titleEn}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-transform duration-700"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16, 32, 30, 0.42) 0%, rgba(16, 32, 30, 0.10) 40%, rgba(16, 32, 30, 0.65) 100%)',
              }}
              aria-hidden="true"
            />

            {/* Floating Feedback Pill */}
            {feedbackBanner && !activeHotspot && (
              <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex justify-center">
                <div
                  className={`max-w-xl border px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-md ${
                    feedbackBanner.tone === 'error'
                      ? 'border-[#E14B4B]/80 bg-[#561419]/92 text-[#FDE8E8]'
                      : feedbackBanner.tone === 'good'
                      ? 'border-[#E5C17B]/85 bg-[#182D2B]/92 text-[#E5C17B]'
                      : 'border-[#D5A34A]/65 bg-[#10201E]/90 text-[#F1E5CC]'
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              </div>
            )}

            {/* Embedded Scene Object Hotspots */}
            {scene.hotspots.map((spot) => {
              const found = foundIds.includes(spot.id);
              const isHinted = hintId === spot.id && !found;
              const isWrong = wrongSpotId === spot.id && !found;

              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handlePinClick(spot)}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-label={
                    found
                      ? `Inspect collected ${spot.zh} (${spot.en}) at ${spot.landmarkEn}`
                      : `Inspect ${spot.landmarkEn} in ${scene.titleEn}`
                  }
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 hover:scale-110 focus:scale-110 focus:outline-none ${
                    isWrong ? 'scale-105' : ''
                  }`}
                >
                  {!found && (
                    <span
                      className={`pointer-events-none absolute -inset-2.5 rounded-full border-2 ${
                        isWrong
                          ? 'border-[#E14B4B] opacity-90'
                          : isHinted
                          ? 'animate-hotspot-pulse border-[#E5C17B]'
                          : 'animate-hotspot-pulse border-[#D5A34A]/55'
                      }`}
                      aria-hidden="true"
                    />
                  )}

                  <span
                    className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-[0_6px_18px_rgba(0,0,0,0.68)] transition-colors sm:h-12 sm:w-12 ${
                      found
                        ? 'border-[#E5C17B] bg-[#182D2B]/95'
                        : isWrong
                        ? 'border-[#FCA5A5] bg-[#8F2028]'
                        : isHinted
                        ? 'border-[#F1E5CC] bg-[#D5A34A]'
                        : 'border-[#E5C17B]/85 bg-[#10201E]/88 group-hover:border-[#F1E5CC] group-hover:bg-[#8F2028]/92'
                    }`}
                  >
                    <VocabIllustration id={spot.vocabId} size="sm" accent={accent} />

                    {found && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#10201E] bg-[#E5C17B] text-[#10201E]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}

                    {isWrong && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#10201E] bg-[#FCA5A5] text-[#7F1D1D]">
                        <X className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </span>

                  {/* Discovered tag or subtle landmark label on hover/hint */}
                  {found ? (
                    <span className="mt-1.5 block whitespace-nowrap border border-[#D5A34A]/65 bg-[#10201E]/94 px-2 py-0.5 shadow-lg">
                      <ChineseText
                        zh={spot.zh}
                        pinyin={spot.pinyin}
                        size="xs"
                        tone="light"
                        align="center"
                        zhClassName="text-[11px] leading-none"
                        pinyinClassName="text-[8px] text-[#E5C17B]"
                      />
                    </span>
                  ) : (
                    <span
                      className={`mt-1.5 whitespace-nowrap border px-2 py-0.5 text-[10px] font-medium shadow-md transition-opacity ${
                        isHinted
                          ? 'block border-[#E5C17B] bg-[#10201E]/95 text-[#E5C17B] opacity-100'
                          : 'hidden border-[#D5A34A]/50 bg-[#10201E]/90 text-[#F1E5CC] group-hover:block group-focus-visible:block'
                      }`}
                    >
                      {spot.landmarkEn}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Discovery Scroll Overlay */}
            {activeHotspot && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#10201E]/70 p-4 backdrop-blur-[2px]">
                <div className="animate-pop-discover silk-surface imperial-shadow relative w-full max-w-md border-2 border-[#D5A34A] p-6">
                  <button
                    type="button"
                    onClick={handleCloseScroll}
                    aria-label="Close discovery note"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center border border-[#29231F]/20 text-[#29231F]/70 hover:border-[#8F2028] hover:text-[#8F2028]"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="flex items-start gap-4 pr-7">
                    <VocabIllustration id={activeHotspot.vocabId} accent={accent} />
                    <div className="space-y-1">
                      <span className="inline-block text-[10px] font-semibold tracking-[0.18em] text-[#8F2028] uppercase">
                        {activeHotspot.landmarkEn} · Satchel Entry
                      </span>
                      <ChineseText
                        zh={activeHotspot.zh}
                        pinyin={activeHotspot.pinyin}
                        en={activeHotspot.en}
                        size="lg"
                        tone="dark"
                        align="left"
                      />
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#29231F]/82">
                    {activeHotspot.storyNoteEn}
                  </p>

                  <div className="mt-4 border-t border-[#29231F]/15 pt-4">
                    <ChineseText
                      zh={activeHotspot.exampleZh}
                      pinyin={activeHotspot.examplePinyin}
                      en={activeHotspot.exampleEn}
                      size="sm"
                      tone="dark"
                      align="left"
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => speakMandarin(activeHotspot.exampleZh, muted)}
                      className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white/75 px-3.5 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Sentence</span>
                    </button>

                    {mode === 'challenge' &&
                    foundIds.length < totalTargets &&
                    allSceneDone &&
                    nextIncompleteSceneIdx !== -1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveHotspot(null);
                          handleSwitchScene(nextIncompleteSceneIdx);
                        }}
                        className="inline-flex items-center gap-1.5 bg-[#8F2028] px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        <span>Enter {scenes[nextIncompleteSceneIdx].titleEn}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCloseScroll}
                        className="inline-flex items-center gap-1.5 bg-[#182D2B] px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#8F2028]"
                      >
                        <span>
                          {mode === 'challenge' && foundIds.length >= totalTargets
                            ? 'Finish Expedition'
                            : 'Keep Exploring'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Challenge Smart Hint Plaque */}
          {mode === 'challenge' && currentTarget && (
            <div className="border-t border-[#D5A34A]/30 bg-[#F7F1E5] px-5 py-3.5">
              <HintPlaque
                buttonLabel={
                  hintsUsed >= EXPLORE_MAX_HINTS
                    ? 'Hint Budget Used'
                    : targetHintTier === 0
                    ? 'Reveal Pinyin & Context Hint (-6)'
                    : 'Highlight Landmark Beacon (-6)'
                }
                hintLevel={targetHintTier}
                maxHints={hintsUsed >= EXPLORE_MAX_HINTS ? targetHintTier : 2}
                onRequestHint={handleRequestChallengeHint}
              >
                <div className="space-y-1">
                  <p className="font-semibold text-[#8F2028]">
                    Pinyin: {currentTarget.pinyin}
                  </p>
                  <p className="text-[#29231F]/85">
                    {buildMaskedStoryHint(currentTarget)}
                  </p>
                  {targetHintTier >= 2 && (
                    <p className="font-medium text-[#8F5B1F]">
                      Beacon active on scene: look for the pulsing “{currentTarget.landmarkEn}” pin.
                    </p>
                  )}
                </div>
              </HintPlaque>
            </div>
          )}

          {/* Bottom Traveler's Satchel */}
          <div className="border-t border-[#D5A34A]/35 bg-[#10201E] px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C17B]">
                <Backpack className="h-4 w-4" />
                <span>
                  Traveler’s Satchel ({foundIds.length} / {totalTargets} clues collected)
                </span>
              </div>

              {allSceneDone && nextIncompleteSceneIdx !== -1 ? (
                <button
                  type="button"
                  onClick={() => handleSwitchScene(nextIncompleteSceneIdx)}
                  className="inline-flex items-center gap-2 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                >
                  <span>Enter {scenes[nextIncompleteSceneIdx].titleEn}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              ) : (
                <span className="text-[11px] text-[#F1E5CC]/65 tabular-nums">
                  {sceneFoundCount} / {scene.hotspots.length} found in {scene.titleEn}
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {scene.hotspots.map((spot) => {
                const found = foundIds.includes(spot.id);
                return (
                  <button
                    key={spot.id}
                    type="button"
                    disabled={!found}
                    onClick={() => found && handlePinClick(spot)}
                    className={`flex items-center gap-2.5 border px-3 py-2 text-left transition-colors ${
                      found
                        ? 'border-[#D5A34A]/65 bg-[#182D2B]/90 text-[#F1E5CC] hover:border-[#E5C17B]'
                        : 'cursor-default border-dashed border-[#D5A34A]/25 bg-[#182D2B]/35 text-[#F1E5CC]/50'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        found ? 'bg-[#E5C17B]' : 'border border-[#D5A34A]/45'
                      }`}
                    />
                    {found ? (
                      <ChineseText
                        zh={spot.zh}
                        pinyin={spot.pinyin}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-xs leading-none"
                        pinyinClassName="text-[9px] text-[#E5C17B]"
                      />
                    ) : (
                      <span className="truncate text-[11px] italic">{spot.landmarkEn}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="silk-surface flex flex-col items-center space-y-5 px-6 py-12 text-center">
          <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
            <ChineseText
              zh="寻"
              pinyin="xún"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-2xl leading-none"
              pinyinClassName="text-[9px] text-[#E5C17B]"
            />
          </div>
          <StarRow stars={stars} size="lg" />
          <ChineseText
            zh="探索完成！"
            pinyin="Tànsuǒ wánchéng!"
            en={`Score ${displayScore} / ${EXPLORE_MAX_SCORE} · ${mistakes} mistake${
              mistakes === 1 ? '' : 's'
            } · ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'}`}
            size="lg"
            tone="dark"
            align="center"
          />
          <button
            type="button"
            onClick={() => resetExpedition('challenge')}
            className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Explore Again</span>
          </button>
        </div>
      )}
    </div>
  );
};

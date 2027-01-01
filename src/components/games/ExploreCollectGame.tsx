import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  Lightbulb,
  MapPin,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Sparkles,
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
import { AnnotatedProse } from '../AnnotatedProse';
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
type SatchelScope = 'scene' | 'all';

const MISMATCH_LOCK_MS = 420;
const MISMATCH_BADGE_MS = 950;

function primaryHanzi(zh: string): string {
  return zh.split('/')[0].trim();
}

function formatEnglishObjective(en: string): string {
  const trimmed = en.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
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
    () => `${lessonId}::${scenes.map((s) => `${s.id}:${s.hotspots.length}`).join('|')}`,
    [lessonId, scenes]
  );
  const eligiblePool = useMemo(() => getEligibleExploreHotspots(scenes), [scenes]);

  const [mode, setMode] = useState<ExploreMode>('challenge');
  const [satchelScope, setSatchelScope] = useState<SatchelScope>('scene');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneQueues, setSceneQueues] = useState<Record<string, ExploreHotspot[]>>(() =>
    buildQueuesForScenes(scenes)
  );
  const [briefingStartedByScene, setBriefingStartedByScene] = useState<Record<string, boolean>>({});
  const [showBriefingModal, setShowBriefingModal] = useState(false);
  const [mobileObjectivesOpen, setMobileObjectivesOpen] = useState(true);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<ExploreHotspot | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [targetHintTier, setTargetHintTier] = useState<0 | 1 | 2>(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongSpotId, setWrongSpotId] = useState<string | null>(null);
  const [isMismatchLocked, setIsMismatchLocked] = useState(false);
  const [brokenBgUrls, setBrokenBgUrls] = useState<Record<string, boolean>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'error' | 'good' | 'info';
    spot: ExploreHotspot;
    target?: ExploreHotspot;
    inCurrentChapter?: boolean;
  } | null>(null);
  const [done, setDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const collectedIdsRef = useRef<Set<string>>(new Set());
  const mistakesRef = useRef(0);
  const hintsUsedRef = useRef(0);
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
      setSatchelScope('scene');
      setSceneIdx(0);
      setSceneQueues(buildQueuesForScenes(scenes));
      setBriefingStartedByScene({});
      setShowBriefingModal(false);
      setMobileObjectivesOpen(true);
      collectedIdsRef.current = new Set();
      setFoundIds([]);
      setActiveHotspot(null);
      setHintId(null);
      setTargetHintTier(0);
      hintsUsedRef.current = 0;
      setHintsUsed(0);
      mistakesRef.current = 0;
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
  const collectedCount = foundIds.length;
  const remainingCount = Math.max(0, totalTargets - collectedCount);
  const progressPercent =
    totalTargets > 0 ? Math.min(100, Math.round((collectedCount / totalTargets) * 100)) : 0;

  const sceneFoundCount = scene
    ? scene.hotspots.filter((h) => foundIds.includes(h.id)).length
    : 0;
  const allSceneDone = scene ? scene.hotspots.every((h) => foundIds.includes(h.id)) : false;

  const activeQueue = scene ? sceneQueues[scene.id] ?? scene.hotspots : [];
  const checklistItems = mode === 'challenge' ? activeQueue : scene?.hotspots ?? [];

  const currentTarget =
    mode === 'challenge'
      ? activeQueue.find((spot) => !foundIds.includes(spot.id)) ?? null
      : null;

  const isBriefingVisible = Boolean(
    scene && !done && (showBriefingModal || (!briefingStartedByScene[scene.id] && !allSceneDone))
  );

  const nextIncompleteSceneIdx = useMemo(() => {
    return scenes.findIndex(
      (s, idx) => idx !== safeSceneIdx && s.hotspots.some((h) => !foundIds.includes(h.id))
    );
  }, [scenes, safeSceneIdx, foundIds]);

  const liveChallengeScore = useMemo(() => {
    return computeExploreScore(collectedCount, totalTargets, mistakes, hintsUsed);
  }, [collectedCount, totalTargets, mistakes, hintsUsed]);

  const collectedSatchelItems = useMemo(() => {
    return eligiblePool.filter((spot) => foundIds.includes(spot.id));
  }, [eligiblePool, foundIds]);

  const handleCloseScroll = useCallback(() => {
    setActiveHotspot(null);
    if (mode === 'challenge' && collectedIdsRef.current.size >= totalTargets && totalTargets > 0) {
      setDone(true);
    }
  }, [mode, totalTargets]);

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
    setShowBriefingModal(false);
    setHintId(null);
    setTargetHintTier(0);
    setWrongSpotId(null);
    setIsMismatchLocked(false);
    setFeedbackBanner(null);
    setSceneIdx(nextIdx);
  };

  const handleStartChapterFromBriefing = () => {
    if (!scene) return;
    playChime('select', muted);
    setBriefingStartedByScene((prev) => ({
      ...prev,
      [scene.id]: true,
    }));
    setShowBriefingModal(false);
  };

  const handlePinClick = (spot: ExploreHotspot) => {
    if (done || isMismatchLocked || isBriefingVisible) return;

    const alreadyFound = collectedIdsRef.current.has(spot.id) || foundIds.includes(spot.id);

    // Re-inspecting an already-collected item works cleanly without duplicate scoring or duplicate counts
    if (alreadyFound) {
      playChime('select', muted);
      speakMandarin(primaryHanzi(spot.zh), muted);
      setActiveHotspot(spot);
      setFeedbackBanner(null);
      return;
    }

    // Prevent clicking another uncollected pin underneath an open Discovery Scroll
    if (activeHotspot !== null) return;

    // Study Mode: free scenic exploration without scores, penalties, or completion triggers
    if (mode === 'study') {
      collectedIdsRef.current.add(spot.id);
      playChime('correct', muted);
      speakMandarin(primaryHanzi(spot.zh), muted);
      setFoundIds(Array.from(collectedIdsRef.current));
      setActiveHotspot(spot);
      setHintId(null);
      setFeedbackBanner({
        tone: 'info',
        spot,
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
      mistakesRef.current += 1;
      setMistakes(mistakesRef.current);

      const belongsToChapter = scene.hotspots.some((h) => h.id === spot.id);
      setFeedbackBanner({
        tone: 'error',
        spot,
        target: currentTarget,
        inCurrentChapter: belongsToChapter,
      });

      if (onMistake && !recordedMistakeIdsRef.current.has(currentTarget.vocabId)) {
        recordedMistakeIdsRef.current.add(currentTarget.vocabId);
        onMistake({
          lessonId,
          activityType: 'explore',
          promptZh: currentTarget.zh,
          promptPinyin: currentTarget.pinyin,
          promptEn: `Locate「${currentTarget.zh} (${currentTarget.pinyin}) — ${currentTarget.en}」in ${scene.titleEn} — ${currentTarget.clueEn}`,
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

    // Correct target collected (guarded by collectedIdsRef against double-tap races)
    clearTimers();
    collectedIdsRef.current.add(spot.id);
    const nextFound = Array.from(collectedIdsRef.current);
    setFoundIds(nextFound);
    setActiveHotspot(spot);
    setHintId(null);
    setTargetHintTier(0);
    setWrongSpotId(null);
    setFeedbackBanner({
      tone: 'good',
      spot,
    });

    speakMandarin(primaryHanzi(spot.zh), muted);

    if (nextFound.length >= totalTargets && totalTargets > 0 && !completedRunRef.current) {
      completedRunRef.current = true;
      const computed = computeExploreScore(
        nextFound.length,
        totalTargets,
        mistakesRef.current,
        hintsUsedRef.current
      );
      setFinalScore(computed);
      playChime('seal', muted);
      onComplete(computed, EXPLORE_MAX_SCORE);
    } else {
      playChime('correct', muted);
    }
  };

  const handleRequestChallengeHint = () => {
    if (mode !== 'challenge' || !currentTarget || done || isBriefingVisible) return;
    if (targetHintTier >= 2 || hintsUsedRef.current >= EXPLORE_MAX_HINTS) return;

    playChime('hint', muted);
    const nextTier = (targetHintTier + 1) as 1 | 2;
    setTargetHintTier(nextTier);
    hintsUsedRef.current += 1;
    setHintsUsed(hintsUsedRef.current);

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

  if (!scene || eligiblePool.length === 0) {
    return (
      <div className="border border-[#D5A34A]/55 bg-[#10201E] p-8 text-center text-sm text-[#F1E5CC]/80">
        No exploration scenes are available for this lesson yet.
      </div>
    );
  }

  const displayScore = finalScore ?? (done ? liveChallengeScore : 0);
  const stars = computeStars(displayScore, EXPLORE_MAX_SCORE);
  const satchelDisplayItems =
    satchelScope === 'all'
      ? mode === 'study'
        ? eligiblePool
        : collectedSatchelItems
      : scene.hotspots;

  const renderObjectiveChecklistRows = () => (
    <ul className="space-y-2">
      {checklistItems.map((spot) => {
        const isCollected = foundIds.includes(spot.id);
        const isCurrentTarget = mode === 'challenge' && currentTarget?.id === spot.id;
        const canInspectRow = isCollected || mode === 'study';

        return (
          <li
            key={spot.id}
            className={`border p-2.5 transition-colors ${
              isCollected
                ? 'border-[#182D2B]/35 bg-[#E6E9E1]/75'
                : isCurrentTarget
                ? 'border-[#8F2028] bg-[#8F2028]/10 shadow-xs'
                : 'border-[#29231F]/15 bg-white/75'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {/* Completion Checkbox / Active Status Icon */}
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-bold ${
                  isCollected
                    ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                    : isCurrentTarget
                    ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#29231F]/30 bg-white text-[#29231F]/40'
                }`}
                aria-hidden="true"
              >
                {isCollected ? (
                  <Check className="h-3 w-3 stroke-[3]" />
                ) : isCurrentTarget ? (
                  <Compass className="h-3 w-3" />
                ) : (
                  <span className="h-1.5 w-1.5 border border-[#29231F]/35" />
                )}
              </span>

              <div className="shrink-0">
                <VocabIllustration id={spot.vocabId} size="sm" accent={accent} />
              </div>

              <button
                type="button"
                disabled={!canInspectRow}
                onClick={() => canInspectRow && handlePinClick(spot)}
                className="min-w-0 flex-1 text-left disabled:cursor-default"
              >
                {isCollected || mode === 'study' ? (
                  <div className="space-y-0.5">
                    <ChineseText
                      zh={spot.zh}
                      pinyin={spot.pinyin}
                      en={spot.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm font-bold leading-tight"
                      pinyinClassName="text-[11px] text-[#8F5B1F]"
                      enClassName="text-[11px] text-[#29231F]/80"
                    />
                    <span className="block text-[10px] font-medium text-[#182D2B]">
                      {isCollected ? 'Collected' : 'Tap to inspect'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold leading-snug text-[#29231F]">
                        {formatEnglishObjective(spot.en)}
                      </span>
                      {isCurrentTarget && (
                        <span className="bg-[#8F2028] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#F1E5CC] uppercase">
                          Find Now
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-snug text-[#29231F]/70">
                      {isCurrentTarget ? (
                        <AnnotatedProse text={spot.clueEn} tone="dark" />
                      ) : (
                        'Remaining in this chapter'
                      )}
                    </p>
                  </div>
                )}
              </button>

              {(isCollected || mode === 'study') && (
                <button
                  type="button"
                  onClick={() => speakMandarin(primaryHanzi(spot.zh), muted)}
                  aria-label={`Pronounce ${spot.zh}`}
                  className="shrink-0 border border-[#8F2028]/25 bg-white p-1.5 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 bg-[#10201E] shadow-2xl">
      {/* Top Bar: Title, Mode Switcher, Chapter Tabs, Restart */}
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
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
            const sceneCleared = count === s.hotspots.length && s.hotspots.length > 0;
            const active = i === safeSceneIdx && !done;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSwitchScene(i)}
                className={`inline-flex items-center gap-2 border px-3 py-1.5 text-left whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : sceneCleared
                    ? 'border-[#E5C17B]/55 bg-[#182D2B] text-[#E5C17B] hover:border-[#E5C17B]'
                    : 'border-[#D5A34A]/35 bg-[#182D2B]/80 text-[#F1E5CC]/80 hover:border-[#E5C17B]'
                }`}
              >
                {sceneCleared ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                )}
                <ChineseText
                  zh={s.titleZh}
                  pinyin={s.titlePinyin}
                  size="xs"
                  tone="inherit"
                  align="left"
                  zhClassName="text-xs leading-none"
                  pinyinClassName="text-[10px] text-[#E5C17B]"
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
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 bg-[#182D2B]/80 px-3 py-1.5 text-[11px] font-medium text-[#F1E5CC]/85 whitespace-nowrap transition-colors hover:border-[#E5C17B] hover:text-[#E5C17B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {!done ? (
        <>
          {/* Expedition Progress & Active Mission Header Strip */}
          <div className="border-b border-[#D5A34A]/30 bg-[#162926] px-5 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/20 pb-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#F1E5CC]/85">
                <span className="font-semibold text-[#E5C17B]">
                  Chapter {safeSceneIdx + 1} of {scenes.length}
                </span>
                <span aria-hidden="true" className="text-[#D5A34A]/60">
                  ·
                </span>
                <span>{scene.titleEn}</span>
                <span aria-hidden="true" className="text-[#D5A34A]/60">
                  ·
                </span>
                <span className="text-[#F1E5CC]/80">{scene.briefingTitleEn}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold tabular-nums">
                {!isBriefingVisible && (
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      setShowBriefingModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 bg-[#10201E]/85 px-2.5 py-1 text-[11px] font-medium text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <ScrollText className="h-3.5 w-3.5" />
                    <span>Mission Briefing</span>
                  </button>
                )}
                <span className="text-[#E5C17B]">
                  Total Collected: {collectedCount}/{totalTargets}
                </span>
                <span className="text-[#F1E5CC]/70">Remaining: {remainingCount}</span>
                <div
                  className="h-2 w-24 overflow-hidden bg-[#10201E] ring-1 ring-[#D5A34A]/40"
                  role="progressbar"
                  aria-label="Expedition collection progress"
                  aria-valuenow={collectedCount}
                  aria-valuemin={0}
                  aria-valuemax={totalTargets}
                >
                  <div
                    className="h-full origin-left bg-[#D5A34A] transition-transform duration-300"
                    style={{
                      transform: `scaleX(${totalTargets > 0 ? collectedCount / totalTargets : 0})`,
                    }}
                  />
                </div>
                <span className="text-[#F1E5CC]/65">{progressPercent}%</span>
              </div>
            </div>

            {!isBriefingVisible && (
              <div className="pt-3">
                {mode === 'challenge' ? (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {currentTarget ? (
                      <div className="flex flex-wrap items-center gap-3.5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#D5A34A]/65 bg-[#10201E] shadow-sm">
                          <VocabIllustration
                            id={currentTarget.vocabId}
                            size="md"
                            accent={accent}
                          />
                        </div>
                        <div className="max-w-xl space-y-1">
                          <span className="block text-[10px] font-bold tracking-[0.14em] text-[#E5C17B] uppercase tabular-nums">
                            Active Objective ({sceneFoundCount + 1} of {scene.hotspots.length} in{' '}
                            {scene.titleEn})
                          </span>
                          <p className="text-sm font-bold text-[#F1E5CC]">
                            Find: {formatEnglishObjective(currentTarget.en)}
                          </p>
                          <p className="text-xs leading-relaxed text-[#F1E5CC]/82">
                            <AnnotatedProse text={currentTarget.clueEn} tone="light" />
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakMandarin(primaryHanzi(currentTarget.zh), muted)}
                          className="inline-flex items-center gap-1.5 border border-[#D5A34A]/55 bg-[#10201E]/85 px-3 py-2 text-[11px] font-medium text-[#E5C17B] whitespace-nowrap transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Hear Spoken Clue</span>
                        </button>
                      </div>
                    ) : collectedCount >= totalTargets && totalTargets > 0 ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 border border-[#E5C17B]/60 bg-[#182D2B] px-3 py-1.5 text-xs font-semibold text-[#E5C17B]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>All {totalTargets} lesson vocabulary items collected!</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDone(true)}
                          className="inline-flex items-center gap-1.5 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                        >
                          <span>View Final Seal &amp; Summary</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 border border-[#E5C17B]/60 bg-[#182D2B] px-3 py-1.5 text-xs font-semibold text-[#E5C17B]">
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            Chapter cleared! All {scene.hotspots.length} objectives in{' '}
                            {scene.titleEn} collected.
                          </span>
                        </span>
                        {nextIncompleteSceneIdx !== -1 && (
                          <button
                            type="button"
                            onClick={() => handleSwitchScene(nextIncompleteSceneIdx)}
                            className="inline-flex items-center gap-1.5 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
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
                        Hints:{' '}
                        <span className="text-[#E5C17B]">
                          {hintsUsed}/{EXPLORE_MAX_HINTS}
                        </span>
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
                        en={
                          collectedCount >= totalTargets
                            ? `All ${totalTargets} items explored! Switch to Challenge Mode to earn stars or click any item to review.`
                            : `Study Mode: Full Hanzi, Pinyin, and English are visible — tap any landmark or checklist row to inspect and hear.`
                        }
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-sm leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B] mt-1"
                        enClassName="text-[11px] text-[#F1E5CC]/82 mt-1"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {collectedCount >= totalTargets ? (
                        <button
                          type="button"
                          onClick={() => {
                            playChime('select', muted);
                            resetExpedition('challenge');
                          }}
                          className="inline-flex items-center gap-2 bg-[#8F2028] px-3.5 py-2 text-xs font-semibold text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
                          <span>Try Challenge Mode</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStudyPulse}
                          className="inline-flex items-center gap-2 border border-[#E5C17B]/75 bg-[#10201E]/85 px-3.5 py-2 text-xs font-medium text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Lightbulb className="h-3.5 w-3.5" />
                          <span>
                            {allSceneDone && nextIncompleteSceneIdx !== -1
                              ? `Next: ${scenes[nextIncompleteSceneIdx].titleEn}`
                              : 'Spot Unvisited Landmark'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {isBriefingVisible ? (
            /* Pre-Exploration Chapter Mission Briefing (Traveler's Journal) */
            <div className="relative overflow-hidden bg-[#10201E] p-5 md:p-8">
              {!brokenBgUrls[scene.bgImage] && (
                <img
                  src={scene.bgImage}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenBgUrls((prev) => ({ ...prev, [scene.bgImage]: true }))
                  }
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-22"
                />
              )}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16, 32, 30, 0.85) 0%, rgba(16, 32, 30, 0.96) 100%)',
                }}
                aria-hidden="true"
              />

              <div className="animate-scene-arrive silk-surface imperial-shadow relative z-10 mx-auto max-w-3xl border-2 border-[#D5A34A] p-6 md:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#29231F]/15 pb-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-[#8F2028] uppercase">
                      <ScrollText className="h-3.5 w-3.5" />
                      <span>
                        Chapter {safeSceneIdx + 1} Mission Briefing · {scene.titleEn}
                      </span>
                    </span>
                    {mode === 'study' ? (
                      <ChineseText
                        zh={scene.briefingTitleZh}
                        pinyin={scene.briefingTitlePinyin}
                        en={scene.briefingTitleEn}
                        size="lg"
                        tone="dark"
                        align="left"
                      />
                    ) : (
                      <h3 className="font-display text-2xl font-bold leading-snug text-[#29231F]">
                        {scene.briefingTitleEn}
                      </h3>
                    )}
                  </div>

                  <div className="border border-[#8F2028]/35 bg-[#8F2028]/8 px-3.5 py-2 text-right tabular-nums">
                    <span className="block text-[10px] font-bold tracking-[0.12em] text-[#8F2028] uppercase">
                      Chapter Goal
                    </span>
                    <span className="text-sm font-bold text-[#29231F]">
                      {scene.hotspots.length} Items to Find
                    </span>
                    {sceneFoundCount > 0 && (
                      <span className="block text-[11px] text-[#8F5B1F]">
                        {sceneFoundCount} / {scene.hotspots.length} collected
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#29231F]/85">
                  {scene.briefingStoryEn}
                </p>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold tracking-[0.12em] text-[#8F5B1F] uppercase">
                      {scene.checklistTitleEn} ({scene.hotspots.length} Objectives)
                    </h4>
                    <span className="text-[11px] text-[#29231F]/70">
                      {mode === 'challenge'
                        ? 'Find each item in the scene to unlock its Hanzi & Pinyin'
                        : 'Study Mode: Full Hanzi, Pinyin & English shown before entry'}
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {checklistItems.map((spot, idx) => {
                      const isCollected = foundIds.includes(spot.id);
                      const showMandarinInBriefing = mode === 'study' || isCollected;

                      return (
                        <div
                          key={spot.id}
                          className={`flex items-start gap-3 border p-3 ${
                            isCollected
                              ? 'border-[#182D2B]/35 bg-[#E6E9E1]/70'
                              : 'border-[#D5A34A]/45 bg-white/85'
                          }`}
                        >
                          <div className="shrink-0">
                            <VocabIllustration id={spot.vocabId} size="sm" accent={accent} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold tracking-[0.1em] text-[#8F5B1F] uppercase tabular-nums">
                                Objective {idx + 1}
                              </span>
                              {isCollected && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#182D2B]">
                                  <Check className="h-3 w-3" />
                                  Collected
                                </span>
                              )}
                            </div>

                            {showMandarinInBriefing ? (
                              <ChineseText
                                zh={spot.zh}
                                pinyin={spot.pinyin}
                                en={spot.en}
                                size="sm"
                                tone="dark"
                                align="left"
                              />
                            ) : (
                              <p className="text-sm font-bold text-[#29231F]">
                                Find: {formatEnglishObjective(spot.en)}
                              </p>
                            )}
                            <p className="text-[11px] leading-snug text-[#29231F]/72">
                              <AnnotatedProse text={spot.clueEn} tone="dark" />
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29231F]/12 pt-4">
                  <span className="text-xs text-[#29231F]/70">
                    {mode === 'challenge'
                      ? 'Your persistent checklist will stay open beside the scene while you explore.'
                      : 'Explore freely at your own pace — nothing in Study Mode is timed or penalized.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleStartChapterFromBriefing}
                    className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                  >
                    <span>
                      {briefingStartedByScene[scene.id]
                        ? `Return to ${scene.titleEn}`
                        : `Enter ${scene.titleEn}`}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Main Exploration Stage: Interactive Scene Canvas + Persistent Objective Panel */
            <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch">
              {/* Mobile Collapsible Objective Drawer (Never obscures scene pins) */}
              <div className="silk-surface border-b border-[#D5A34A]/35 px-4 py-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileObjectivesOpen((o) => !o)}
                  aria-expanded={mobileObjectivesOpen}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-[#8F2028]" />
                    <span className="text-xs font-bold tracking-[0.1em] text-[#29231F] uppercase">
                      {scene.checklistTitleEn}
                    </span>
                    <span className="text-xs font-semibold text-[#8F5B1F] tabular-nums">
                      ({sceneFoundCount} / {scene.hotspots.length} collected)
                    </span>
                  </div>
                  {mobileObjectivesOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#8F2028]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#8F2028]" />
                  )}
                </button>

                {mobileObjectivesOpen && (
                  <div className="mt-3 max-h-64 overflow-y-auto pr-1">
                    {renderObjectiveChecklistRows()}
                  </div>
                )}
              </div>

              {/* Left Column: Interactive Scene Canvas */}
              <div className="relative aspect-[16/10] min-h-[380px] w-full overflow-hidden bg-[#10201E] sm:aspect-[16/9]">
                {!brokenBgUrls[scene.bgImage] ? (
                  <img
                    src={scene.bgImage}
                    alt={scene.titleEn}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenBgUrls((prev) => ({ ...prev, [scene.bgImage]: true }))
                    }
                    className="h-full w-full object-cover object-center transition-transform duration-700"
                  />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 35%, rgba(213, 163, 74, 0.22), transparent 55%), linear-gradient(135deg, #182D2B 0%, #10201E 60%, #241618 100%)',
                    }}
                    aria-hidden="true"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16, 32, 30, 0.45) 0%, rgba(16, 32, 30, 0.14) 40%, rgba(16, 32, 30, 0.72) 100%)',
                  }}
                  aria-hidden="true"
                />

                {/* Floating Feedback Banner */}
                {feedbackBanner && !activeHotspot && (
                  <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex justify-center">
                    <div
                      className={`flex max-w-2xl flex-wrap items-center gap-2 border px-4 py-2.5 text-xs font-medium shadow-lg backdrop-blur-md ${
                        feedbackBanner.tone === 'error'
                          ? 'border-[#E14B4B]/80 bg-[#561419]/95 text-[#FDE8E8]'
                          : feedbackBanner.tone === 'good'
                          ? 'border-[#E5C17B]/85 bg-[#182D2B]/95 text-[#E5C17B]'
                          : 'border-[#D5A34A]/65 bg-[#10201E]/92 text-[#F1E5CC]'
                      }`}
                    >
                      {feedbackBanner.tone === 'error' ? (
                        <>
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#FCA5A5]" />
                          <span>
                            <strong>{feedbackBanner.spot.landmarkEn}</strong> holds “
                            {formatEnglishObjective(feedbackBanner.spot.en)}”
                            {feedbackBanner.inCurrentChapter
                              ? ' — save that for its turn on your list.'
                              : ' — not your active objective.'}{' '}
                            {feedbackBanner.target && (
                              <>
                                Keep searching for:{' '}
                                <strong className="text-[#FDE68A]">
                                  {formatEnglishObjective(feedbackBanner.target.en)}
                                </strong>
                                .
                              </>
                            )}
                          </span>
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                          <span>
                            {feedbackBanner.tone === 'good'
                              ? 'Objective Completed!'
                              : 'Discovered (Study Mode):'}
                          </span>
                          <ChineseText
                            zh={feedbackBanner.spot.zh}
                            pinyin={feedbackBanner.spot.pinyin}
                            en={feedbackBanner.spot.en}
                            size="xs"
                            tone="light"
                            align="left"
                          />
                        </>
                      )}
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
                          ? `Inspect collected ${spot.zh} (${spot.pinyin}, ${spot.en}) at ${spot.landmarkEn}`
                          : `Inspect ${spot.landmarkEn} in ${scene.titleEn}`
                      }
                      className={`group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform duration-200 hover:scale-105 focus:scale-105 focus:outline-none ${
                        isWrong ? 'scale-105' : ''
                      }`}
                    >
                      <span className="relative flex items-center justify-center">
                        {!found && (
                          <span
                            className={`pointer-events-none absolute -inset-2 rounded-full border-2 ${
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
                          className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-colors ${
                            found
                              ? 'border-[#E5C17B] bg-[#182D2B]/95'
                              : isWrong
                              ? 'border-[#FCA5A5] bg-[#8F2028]'
                              : isHinted
                              ? 'border-[#F1E5CC] bg-[#D5A34A]'
                              : 'border-[#E5C17B]/85 bg-[#10201E]/90 group-hover:border-[#F1E5CC] group-hover:bg-[#8F2028]/92'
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

                          {isHinted && !found && !isWrong && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#10201E] bg-[#F1E5CC] text-[#8F2028]">
                              <Lightbulb className="h-2.5 w-2.5 stroke-[2.5]" />
                            </span>
                          )}
                        </span>
                      </span>

                      {/* Discovered or Study Mode label shows Hanzi+Pinyin; uncollected Challenge shows Landmark nameplate */}
                      {found || mode === 'study' ? (
                        <span className="mt-1.5 block whitespace-nowrap border border-[#D5A34A]/70 bg-[#10201E]/95 px-2 py-0.5 shadow-lg">
                          <ChineseText
                            zh={spot.zh}
                            pinyin={spot.pinyin}
                            size="xs"
                            tone="light"
                            align="center"
                            zhClassName="text-[11px] leading-none"
                            pinyinClassName="text-[10px] text-[#E5C17B]"
                          />
                        </span>
                      ) : (
                        <span
                          className={`mt-1.5 inline-flex items-center gap-1 whitespace-nowrap border px-2 py-0.5 text-[10px] font-medium shadow-md ${
                            isHinted
                              ? 'border-[#E5C17B] bg-[#8F2028]/95 text-[#F1E5CC]'
                              : 'border-[#D5A34A]/55 bg-[#10201E]/90 text-[#F1E5CC]/95 group-hover:border-[#E5C17B] group-hover:bg-[#182D2B]'
                          }`}
                        >
                          <MapPin
                            className="h-2.5 w-2.5 shrink-0 text-[#E5C17B]"
                            aria-hidden="true"
                          />
                          <span>
                            {isHinted ? `Beacon · ${spot.landmarkEn}` : spot.landmarkEn}
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Discovery Scroll Overlay */}
                {activeHotspot && (
                  <div
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[#10201E]/75 p-4 backdrop-blur-[2px]"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Discovery note for ${activeHotspot.zh}`}
                  >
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
                            {activeHotspot.landmarkEn} · Objective Complete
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

                      <p className="mt-4 text-xs leading-relaxed text-[#29231F]/85">
                        <AnnotatedProse text={activeHotspot.storyNoteEn} tone="dark" />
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

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => speakMandarin(primaryHanzi(activeHotspot.zh), muted)}
                            className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white/80 px-3 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Hear Word</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => speakMandarin(activeHotspot.exampleZh, muted)}
                            className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white/80 px-3 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Hear Sentence</span>
                          </button>
                        </div>

                        {collectedCount < totalTargets &&
                        allSceneDone &&
                        nextIncompleteSceneIdx !== -1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveHotspot(null);
                              handleSwitchScene(nextIncompleteSceneIdx);
                            }}
                            className="inline-flex items-center gap-1.5 bg-[#8F2028] px-4 py-2 text-xs font-semibold tracking-[0.08em] text-[#F1E5CC] hover:bg-[#A92831]"
                          >
                            <span>Enter {scenes[nextIncompleteSceneIdx].titleEn}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleCloseScroll}
                            className="inline-flex items-center gap-1.5 bg-[#182D2B] px-4 py-2 text-xs font-semibold tracking-[0.08em] text-[#F1E5CC] hover:bg-[#8F2028]"
                          >
                            <span>
                              {mode === 'challenge' && collectedCount >= totalTargets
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

              {/* Right Column (Desktop): Persistent Objective Panel / Traveler's Checklist */}
              <aside
                aria-label={`${scene.checklistTitleEn} objectives`}
                className="silk-surface hidden border-l border-[#D5A34A]/35 p-4 lg:flex lg:flex-col lg:justify-between"
              >
                <div className="space-y-3">
                  <div className="border-b border-[#29231F]/12 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#8F2028] uppercase">
                        <ClipboardList className="h-4 w-4" />
                        <span>{scene.checklistTitleEn}</span>
                      </span>
                      <span className="text-xs font-bold text-[#8F5B1F] tabular-nums">
                        {sceneFoundCount} / {scene.hotspots.length} collected
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#29231F]/72">
                      {mode === 'challenge'
                        ? 'Find the active objective in the scene to reveal its Chinese Hanzi & Pinyin.'
                        : 'Study Mode: Click any item to open its Discovery Scroll and hear audio.'}
                    </p>
                  </div>

                  <div className="max-h-[360px] overflow-y-auto pr-1">
                    {renderObjectiveChecklistRows()}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#29231F]/12 pt-2.5 text-[11px]">
                  <span className="text-[#29231F]/70 tabular-nums">
                    {allSceneDone
                      ? 'Chapter complete!'
                      : `${scene.hotspots.length - sceneFoundCount} left in chapter`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      setShowBriefingModal(true);
                    }}
                    className="font-semibold text-[#8F2028] hover:underline"
                  >
                    Read Briefing
                  </button>
                </div>
              </aside>
            </div>
          )}

          {/* Challenge Smart Hint Plaque (Recall-Safe: Context clue & Landmark Beacon without spoiling Hanzi/Pinyin) */}
          {!isBriefingVisible && mode === 'challenge' && currentTarget && (
            <div className="border-t border-[#D5A34A]/30 bg-[#F7F1E5] px-5 py-3.5">
              <HintPlaque
                buttonLabel={
                  hintsUsed >= EXPLORE_MAX_HINTS
                    ? 'Hint Budget Used'
                    : targetHintTier === 0
                    ? 'Reveal Story Clue (-6)'
                    : 'Highlight Landmark Beacon (-6)'
                }
                hintLevel={targetHintTier}
                maxHints={hintsUsed >= EXPLORE_MAX_HINTS ? targetHintTier : 2}
                onRequestHint={handleRequestChallengeHint}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-[#8F2028]">
                      Objective Clue — {formatEnglishObjective(currentTarget.en)}:
                    </p>
                    <p className="text-[#29231F]/85">
                      <AnnotatedProse text={buildMaskedStoryHint(currentTarget)} tone="dark" />
                    </p>
                    {targetHintTier >= 2 && (
                      <p className="font-medium text-[#8F5B1F]">
                        Beacon active on scene: look for the pulsing “{currentTarget.landmarkEn}”
                        pin.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(primaryHanzi(currentTarget.zh), muted)}
                    className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Hear Target Audio</span>
                  </button>
                </div>
              </HintPlaque>
            </div>
          )}

          {/* Bottom Traveler's Satchel */}
          <div className="border-t border-[#D5A34A]/35 bg-[#10201E] px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C17B]">
                  <Backpack className="h-4 w-4" />
                  <span>
                    Traveler’s Satchel ({collectedCount} / {totalTargets} clues collected)
                  </span>
                </div>

                <div
                  className="inline-flex border border-[#D5A34A]/35 bg-[#182D2B]/70 p-0.5"
                  role="group"
                  aria-label="Satchel view filter"
                >
                  <button
                    type="button"
                    onClick={() => setSatchelScope('scene')}
                    className={`px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                      satchelScope === 'scene'
                        ? 'bg-[#D5A34A] text-[#10201E]'
                        : 'text-[#F1E5CC]/75 hover:text-[#E5C17B]'
                    }`}
                  >
                    This Scene ({sceneFoundCount}/{scene.hotspots.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSatchelScope('all')}
                    className={`px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                      satchelScope === 'all'
                        ? 'bg-[#D5A34A] text-[#10201E]'
                        : 'text-[#F1E5CC]/75 hover:text-[#E5C17B]'
                    }`}
                  >
                    {mode === 'study'
                      ? `All Lesson Words (${eligiblePool.length})`
                      : `Collected Log (${collectedSatchelItems.length})`}
                  </button>
                </div>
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

            {satchelDisplayItems.length === 0 ? (
              <p className="mt-3 border border-dashed border-[#D5A34A]/25 bg-[#182D2B]/30 px-4 py-3 text-xs text-[#F1E5CC]/65">
                Collect landmarks in the scene above to unlock entries in your Collected Log.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {satchelDisplayItems.map((spot) => {
                  const found = foundIds.includes(spot.id);
                  const canOpenFromSatchel = found || mode === 'study';
                  return (
                    <div
                      key={spot.id}
                      className={`flex items-center justify-between gap-2 border px-3 py-2 transition-colors ${
                        found
                          ? 'border-[#D5A34A]/65 bg-[#182D2B]/90 text-[#F1E5CC] hover:border-[#E5C17B]'
                          : mode === 'study'
                          ? 'border-[#D5A34A]/40 bg-[#182D2B]/55 text-[#F1E5CC] hover:border-[#E5C17B]'
                          : 'border-dashed border-[#D5A34A]/25 bg-[#182D2B]/35 text-[#F1E5CC]/70'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!canOpenFromSatchel}
                        onClick={() => canOpenFromSatchel && handlePinClick(spot)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:cursor-default"
                      >
                        {found || mode === 'study' ? (
                          <>
                            <VocabIllustration id={spot.vocabId} size="sm" accent={accent} />
                            <div className="min-w-0 flex-1">
                              <ChineseText
                                zh={spot.zh}
                                pinyin={spot.pinyin}
                                en={spot.en}
                                size="xs"
                                tone="light"
                                align="left"
                                zhClassName="text-xs leading-none"
                                pinyinClassName="text-[10px] text-[#E5C17B]"
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <VocabIllustration id={spot.vocabId} size="sm" accent={accent} />
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-semibold text-[#F1E5CC]/85">
                                {formatEnglishObjective(spot.en)}
                              </span>
                              <span className="block text-[10px] text-[#E5C17B]/65">
                                Uncollected objective
                              </span>
                            </div>
                          </>
                        )}
                      </button>

                      {(found || mode === 'study') && (
                        <button
                          type="button"
                          onClick={() => speakMandarin(primaryHanzi(spot.zh), muted)}
                          aria-label={`Pronounce ${spot.zh}`}
                          className="shrink-0 border border-[#D5A34A]/35 p-1.5 text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="silk-surface flex flex-col items-center space-y-6 px-6 py-10 text-center">
          <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
            <ChineseText
              zh="寻"
              pinyin="xún"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-2xl leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B]"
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

          {/* Collected Vocabulary Review */}
          <div className="w-full max-w-3xl space-y-3 border-t border-[#29231F]/12 pt-5 text-left">
            <p className="text-center text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
              Vocabulary Collected ({eligiblePool.length} Words)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {eligiblePool.map((spot) => (
                <div
                  key={spot.id}
                  className="flex items-center gap-3 border border-[#D5A34A]/45 bg-white/80 p-3"
                >
                  <VocabIllustration id={spot.vocabId} accent={accent} />
                  <div className="min-w-0 flex-1">
                    <ChineseText
                      zh={spot.zh}
                      pinyin={spot.pinyin}
                      en={spot.en}
                      size="sm"
                      tone="dark"
                      align="left"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMandarin(primaryHanzi(spot.zh), muted)}
                    aria-label={`Hear ${spot.zh}`}
                    className="shrink-0 border border-[#8F2028]/30 p-2 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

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

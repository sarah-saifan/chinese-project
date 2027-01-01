import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  MapPin,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { PracticeMistake } from '../../data/adventureState';
import {
  ROLEPLAY_MAX_HINTS,
  ROLEPLAY_MAX_SCORE,
  ROLEPLAY_SCENARIOS,
  RoleplayChoice,
  RoleplayNode,
  RoleplayScenario,
  computeRoleplayScore,
  computeStars,
  shuffleArray,
} from '../../data/games';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface DialogueRoleplayGameProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  onComplete?: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type StageMode = 'challenge' | 'study' | 'voice';

interface ConversationEntry {
  id: string;
  speaker: 'npc' | 'player';
  speakerKey: 'a' | 'b' | 'player';
  speakerZh: string;
  speakerPinyin: string;
  speakerEn: string;
  zh: string;
  pinyin: string;
  en: string;
  intentLabel?: string;
}

function buildChoiceOrderMap(scenarios: readonly RoleplayScenario[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const scenario of scenarios) {
    for (const node of scenario.nodes) {
      map[node.id] = shuffleArray(node.choices.map((c) => c.id));
    }
  }
  return map;
}

function buildInitialNodeMap(scenarios: readonly RoleplayScenario[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const scenario of scenarios) {
    map[scenario.id] = scenario.startNodeId;
  }
  return map;
}

export const DialogueRoleplayGame: React.FC<DialogueRoleplayGameProps> = ({
  lesson,
  muted,
  onComplete,
  onMistake,
}) => {
  const scenarios = useMemo(
    () => ROLEPLAY_SCENARIOS[lesson.id] ?? ROLEPLAY_SCENARIOS['lesson-5'],
    [lesson.id]
  );

  const [mode, setMode] = useState<StageMode>('challenge');

  // Conversation simulation state (Challenge + Study modes)
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [nodeByScenario, setNodeByScenario] = useState<Record<string, string>>(() =>
    buildInitialNodeMap(scenarios)
  );
  const [choiceOrderByNode, setChoiceOrderByNode] = useState<Record<string, string[]>>(() =>
    buildChoiceOrderMap(scenarios)
  );
  const [resolvedChoiceByNode, setResolvedChoiceByNode] = useState<Record<string, string>>({});
  const [triedWrongByNode, setTriedWrongByNode] = useState<Record<string, string[]>>({});
  const [lastWrongChoiceId, setLastWrongChoiceId] = useState<string | null>(null);
  const [transcriptsByScenario, setTranscriptsByScenario] = useState<
    Record<string, ConversationEntry[]>
  >({});
  const [completedScenarios, setCompletedScenarios] = useState<Record<string, boolean>>({});
  const [reaction, setReaction] = useState<'idle' | 'happy' | 'thinking'>('idle');

  // Challenge scoring & hint state
  const [hintTier, setHintTier] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [challengeDone, setChallengeDone] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  // Voice Self-Practice State (preserved MediaRecorder flow)
  const [role, setRole] = useState<'a' | 'b'>('a');
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<Record<string, string>>({});
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingsRef = useRef<Record<string, string>>({});

  // Guards & scroll ref
  const isProcessingRef = useRef(false);
  const completedRunRef = useRef(false);
  const missedNodeIdsRef = useRef<Set<string>>(new Set());
  const recordedMistakeNodeIdsRef = useRef<Set<string>>(new Set());
  const threadRef = useRef<HTMLDivElement | null>(null);

  const resetSimulation = (keepMode?: StageMode) => {
    stopSpeech();
    isProcessingRef.current = false;
    completedRunRef.current = false;
    missedNodeIdsRef.current = new Set();
    recordedMistakeNodeIdsRef.current = new Set();
    if (keepMode) setMode(keepMode);
    setScenarioIdx(0);
    setNodeByScenario(buildInitialNodeMap(scenarios));
    setChoiceOrderByNode(buildChoiceOrderMap(scenarios));
    setResolvedChoiceByNode({});
    setTriedWrongByNode({});
    setLastWrongChoiceId(null);
    setTranscriptsByScenario({});
    setCompletedScenarios({});
    setReaction('idle');
    setHintTier(0);
    setHintsUsed(0);
    setMistakes(0);
    setChallengeDone(false);
    setFinalScore(0);
  };

  useEffect(() => {
    resetSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  useEffect(() => {
    if (muted) {
      stopSpeech();
    }
  }, [muted]);

  useEffect(() => {
    recordingsRef.current = recordings;
  }, [recordings]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      Object.values(recordingsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const [charA, charB] = lesson.characters;
  const activeScenario = scenarios[scenarioIdx] ?? scenarios[0];
  const activeNodeId = activeScenario ? nodeByScenario[activeScenario.id] : '';
  const currentNode: RoleplayNode | undefined = activeScenario?.nodes.find(
    (n) => n.id === activeNodeId
  );

  const scenarioTranscript = activeScenario ? transcriptsByScenario[activeScenario.id] ?? [] : [];
  const isScenarioComplete = activeScenario ? Boolean(completedScenarios[activeScenario.id]) : false;

  const totalLessonTurns = useMemo(
    () => scenarios.reduce((sum, s) => sum + s.turnsPerPath, 0),
    [scenarios]
  );

  const completedTurnsCount = useMemo(
    () =>
      Object.values(resolvedChoiceByNode).filter((choiceId) => Boolean(choiceId)).length,
    [resolvedChoiceByNode]
  );

  const activeScenarioTurnCount = useMemo(() => {
    if (!activeScenario) return 1;
    const resolvedInScenario = activeScenario.nodes.filter((n) =>
      Boolean(resolvedChoiceByNode[n.id])
    ).length;
    if (isScenarioComplete) return activeScenario.turnsPerPath;
    return Math.min(activeScenario.turnsPerPath, resolvedInScenario + 1);
  }, [activeScenario, resolvedChoiceByNode, isScenarioComplete]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [scenarioTranscript.length, scenarioIdx, isScenarioComplete]);

  const orderedChoices = useMemo(() => {
    if (!currentNode) return [];
    const order = choiceOrderByNode[currentNode.id];
    if (!order || order.length === 0) return currentNode.choices;
    const byId = new Map(currentNode.choices.map((c) => [c.id, c]));
    const sorted: RoleplayChoice[] = [];
    for (const id of order) {
      const c = byId.get(id);
      if (c) sorted.push(c);
    }
    for (const c of currentNode.choices) {
      if (!sorted.some((item) => item.id === c.id)) sorted.push(c);
    }
    return sorted;
  }, [currentNode, choiceOrderByNode]);

  const resolvedChoiceId = currentNode ? resolvedChoiceByNode[currentNode.id] ?? null : null;
  const resolvedChoice =
    resolvedChoiceId && currentNode
      ? currentNode.choices.find((c) => c.id === resolvedChoiceId) ?? null
      : null;

  const triedWrongIds = currentNode ? triedWrongByNode[currentNode.id] ?? [] : [];
  const lastWrongChoice =
    lastWrongChoiceId && currentNode
      ? currentNode.choices.find((c) => c.id === lastWrongChoiceId) ?? null
      : null;

  const bestModelChoice = currentNode
    ? currentNode.choices.find((c) => c.appropriate) ?? currentNode.choices[0]
    : undefined;

  const isStudyMode = mode === 'study';
  const showChoiceEnglish =
    isStudyMode || resolvedChoice !== null || lastWrongChoice !== null;
  const showNpcEnglish =
    isStudyMode || hintTier >= 1 || resolvedChoice !== null || lastWrongChoice !== null;

  const handleModeSwitch = (nextMode: StageMode) => {
    if (nextMode === mode) return;
    playChime('select', muted);
    if (nextMode === 'voice') {
      stopSpeech();
      setMode('voice');
      return;
    }
    if (mode === 'voice') {
      // Entering Challenge or Study cleanly
      resetSimulation(nextMode);
      return;
    }
    // Switching between Challenge and Study resets to avoid mixing practice/scored runs
    resetSimulation(nextMode);
  };

  const handleSelectScenario = (idx: number) => {
    if (idx < 0 || idx >= scenarios.length || idx === scenarioIdx) return;
    playChime('select', muted);
    stopSpeech();
    setScenarioIdx(idx);
    setLastWrongChoiceId(null);
    setReaction('idle');
    setHintTier(0);
  };

  const handleReplayScenario = (scenario: RoleplayScenario) => {
    playChime('select', muted);
    stopSpeech();
    setLastWrongChoiceId(null);
    setReaction('idle');
    setHintTier(0);
    setCompletedScenarios((prev) => {
      const next = { ...prev };
      delete next[scenario.id];
      return next;
    });
    setNodeByScenario((prev) => ({
      ...prev,
      [scenario.id]: scenario.startNodeId,
    }));
    setTranscriptsByScenario((prev) => ({
      ...prev,
      [scenario.id]: [],
    }));
    setResolvedChoiceByNode((prev) => {
      const next = { ...prev };
      for (const n of scenario.nodes) {
        delete next[n.id];
      }
      return next;
    });
    setTriedWrongByNode((prev) => {
      const next = { ...prev };
      for (const n of scenario.nodes) {
        delete next[n.id];
      }
      return next;
    });
    setChoiceOrderByNode((prev) => ({
      ...prev,
      ...Object.fromEntries(
        scenario.nodes.map((n) => [n.id, shuffleArray(n.choices.map((c) => c.id))])
      ),
    }));
  };

  const handlePickChoice = (choice: RoleplayChoice) => {
    if (!activeScenario || !currentNode || isScenarioComplete) return;
    if (isProcessingRef.current || resolvedChoiceId !== null) return;
    if (triedWrongIds.includes(choice.id)) return;

    isProcessingRef.current = true;

    try {
      if (choice.appropriate) {
        setResolvedChoiceByNode((prev) => ({
          ...prev,
          [currentNode.id]: choice.id,
        }));
        setLastWrongChoiceId(null);
        setReaction('happy');
        playChime('correct', muted);
        speakMandarin(choice.npcReplyZh, muted);

        setTranscriptsByScenario((prev) => {
          const existing = prev[activeScenario.id] ?? [];
          const nextEntries: ConversationEntry[] = [
            ...existing,
            {
              id: `${currentNode.id}-npc-prompt`,
              speaker: 'npc',
              speakerKey: currentNode.speakerKey,
              speakerZh: currentNode.speakerZh,
              speakerPinyin: currentNode.speakerPinyin,
              speakerEn: currentNode.speakerEn,
              zh: currentNode.zh,
              pinyin: currentNode.pinyin,
              en: currentNode.en,
            },
            {
              id: `${currentNode.id}-player-${choice.id}`,
              speaker: 'player',
              speakerKey: 'player',
              speakerZh: '你',
              speakerPinyin: 'Nǐ',
              speakerEn: activeScenario.playerRoleEn,
              zh: choice.zh,
              pinyin: choice.pinyin,
              en: choice.en,
              intentLabel: choice.intentLabel,
            },
            {
              id: `${currentNode.id}-npc-reply`,
              speaker: 'npc',
              speakerKey: currentNode.speakerKey,
              speakerZh: currentNode.speakerZh,
              speakerPinyin: currentNode.speakerPinyin,
              speakerEn: currentNode.speakerEn,
              zh: choice.npcReplyZh,
              pinyin: choice.npcReplyPinyin,
              en: choice.npcReplyEn,
            },
          ];
          return {
            ...prev,
            [activeScenario.id]: nextEntries,
          };
        });
      } else {
        setLastWrongChoiceId(choice.id);
        setTriedWrongByNode((prev) => ({
          ...prev,
          [currentNode.id]: [...(prev[currentNode.id] ?? []), choice.id],
        }));
        setReaction('thinking');
        playChime('wrong', muted);
        speakMandarin(choice.npcReplyZh, muted);

        if (!isStudyMode) {
          if (!missedNodeIdsRef.current.has(currentNode.id)) {
            missedNodeIdsRef.current.add(currentNode.id);
            setMistakes((m) => m + 1);
          }

          if (!recordedMistakeNodeIdsRef.current.has(currentNode.id) && onMistake) {
            recordedMistakeNodeIdsRef.current.add(currentNode.id);
            const fallbackBest = bestModelChoice ?? choice;
            onMistake({
              lessonId: lesson.id,
              activityType: 'roleplay',
              promptZh: currentNode.zh,
              promptPinyin: currentNode.pinyin,
              promptEn: `${activeScenario.titleEn} · ${currentNode.en}`,
              yourAnswerZh: choice.zh,
              yourAnswerPinyin: choice.pinyin,
              yourAnswerEn: choice.en,
              correctAnswerZh: fallbackBest.zh,
              correctAnswerPinyin: fallbackBest.pinyin,
              correctAnswerEn: fallbackBest.en,
              retryOptions: currentNode.choices.map((c) => ({
                id: c.id,
                zh: c.zh,
                pinyin: c.pinyin,
                en: c.en,
              })),
              correctOptionId: fallbackBest.id,
              explanation: `${choice.feedback} ${choice.grammarHighlight} Best model reply: ${fallbackBest.zh} (${fallbackBest.pinyin}) — ${fallbackBest.en}`,
              audioZh: fallbackBest.zh,
            });
          }
        }
      }
    } finally {
      isProcessingRef.current = false;
    }
  };

  const handleAdvanceConversation = () => {
    if (!activeScenario || !currentNode || !resolvedChoice) return;
    stopSpeech();
    setReaction('idle');
    setLastWrongChoiceId(null);
    setHintTier(0);

    if (resolvedChoice.nextNodeId) {
      playChime('select', muted);
      setNodeByScenario((prev) => ({
        ...prev,
        [activeScenario.id]: resolvedChoice.nextNodeId!,
      }));
      return;
    }

    // Reached end of this scenario branch
    const nextCompleted = {
      ...completedScenarios,
      [activeScenario.id]: true,
    };
    setCompletedScenarios(nextCompleted);

    const allDone = scenarios.every((s) => Boolean(nextCompleted[s.id]));
    if (allDone && !isStudyMode) {
      const score = computeRoleplayScore(
        totalLessonTurns,
        totalLessonTurns,
        mistakes,
        hintsUsed
      );
      setFinalScore(score);
      setChallengeDone(true);
      playChime('seal', muted);
      if (!completedRunRef.current) {
        completedRunRef.current = true;
        onComplete?.(score, ROLEPLAY_MAX_SCORE);
      }
    } else {
      playChime('seal', muted);
    }
  };

  const handleEnterNextScenario = () => {
    const nextIdx = scenarios.findIndex(
      (s, i) => i !== scenarioIdx && !completedScenarios[s.id]
    );
    if (nextIdx >= 0) {
      handleSelectScenario(nextIdx);
      return;
    }
    if (scenarioIdx < scenarios.length - 1) {
      handleSelectScenario(scenarioIdx + 1);
    } else {
      handleSelectScenario(0);
    }
  };

  const handleRequestHint = () => {
    if (isStudyMode || !currentNode || resolvedChoice !== null) return;
    if (hintTier >= 2 || hintsUsed >= ROLEPLAY_MAX_HINTS) return;
    playChime('select', muted);
    setHintTier((t) => Math.min(2, t + 1));
    setHintsUsed((h) => h + 1);
  };

  const handleReplayTranscript = (entries: readonly ConversationEntry[]) => {
    if (entries.length === 0) return;
    speakMandarin(entries.map((entry) => entry.zh).join(' '), muted);
  };

  const handleReplayAllScenarios = () => {
    const allLines = scenarios.flatMap((s) => transcriptsByScenario[s.id] ?? []);
    if (allLines.length === 0) return;
    speakMandarin(allLines.map((l) => l.zh).join(' '), muted);
  };

  // Voice Self-Practice handlers
  const toggleReveal = (id: string) => {
    playChime('select', muted);
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleStartRecord = async (lineId: string) => {
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordings((prev) => {
          if (prev[lineId]) URL.revokeObjectURL(prev[lineId]);
          return { ...prev, [lineId]: url };
        });
        stream.getTracks().forEach((t) => t.stop());
        setRecordingId(null);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecordingId(lineId);
    } catch {
      setMicError(
        'Could not access microphone. Please allow microphone permission to record your voice.'
      );
    }
  };

  const handleStopRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handlePlayMyVoice = (url: string) => {
    const audio = new Audio(url);
    audio.play().catch(() => {});
  };

  const completedScenarioCount = scenarios.filter((s) => completedScenarios[s.id]).length;
  const activeSpeakerKey = currentNode?.speakerKey ?? activeScenario?.partnerKey ?? 'a';

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 bg-[#10201E] shadow-2xl">
      {/* Theatrical Two-Character Stage Backdrop */}
      <div className="relative min-h-[220px] overflow-hidden">
        <img
          src={lesson.heroImage}
          alt={lesson.heroAlt}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.62) 0%, rgba(16, 32, 30, 0.94) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-5 p-6 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <ChineseText
              zh="角色扮演"
              pinyin="Juésè bànyǎn"
              en="Living Roleplay Stage"
              size="lg"
              tone="light"
              align="left"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleModeSwitch('challenge')}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  mode === 'challenge'
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/40 bg-[#10201E]/80 text-[#E5C17B] hover:border-[#E5C17B]'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Challenge Roleplay</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('study')}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  mode === 'study'
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/40 bg-[#10201E]/80 text-[#E5C17B] hover:border-[#E5C17B]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Study Mode</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('voice')}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  mode === 'voice'
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/40 bg-[#10201E]/80 text-[#E5C17B] hover:border-[#E5C17B]'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Voice Practice</span>
              </button>
            </div>
          </div>

          {/* Two Living Character Portraits */}
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
            {[charA, charB].map((ch, idx) => {
              const isSpeakingPartner = mode !== 'voice' && ch.key === activeSpeakerKey;
              const ringCls =
                mode !== 'voice' && isSpeakingPartner && reaction === 'happy'
                  ? 'border-[#E5C17B] shadow-[0_0_24px_rgba(213,163,74,0.7)]'
                  : mode !== 'voice' && isSpeakingPartner && reaction === 'thinking'
                  ? 'border-[#D57A57] shadow-[0_0_20px_rgba(213,122,87,0.55)]'
                  : isSpeakingPartner
                  ? 'border-[#E5C17B] shadow-[0_0_16px_rgba(213,163,74,0.35)]'
                  : 'border-[#D5A34A]/50 opacity-80';
              return (
                <div
                  key={ch.key}
                  className={`flex items-center gap-3.5 border p-3 backdrop-blur-sm transition-all ${
                    isSpeakingPartner
                      ? 'border-[#E5C17B]/65 bg-[#10201E]/85'
                      : 'border-[#D5A34A]/25 bg-[#10201E]/65'
                  }`}
                >
                  <div
                    className={`animate-char-idle relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 bg-[#182D2B] sm:h-16 sm:w-16 ${ringCls}`}
                    style={{ animationDelay: `${idx * 0.8}s` }}
                  >
                    <img
                      src={ch.portraitUrl}
                      alt={ch.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ChineseText
                        zh={ch.zh}
                        pinyin={ch.pinyin}
                        en={ch.en}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-sm font-bold leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B]"
                        enClassName="text-[10px] text-[#F1E5CC]/75 truncate"
                      />
                    </div>
                    {mode !== 'voice' && isSpeakingPartner && (
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {reaction === 'happy' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#E5C17B]">
                            <Check className="h-3 w-3" />
                            <span>Pleased!</span>
                          </span>
                        ) : reaction === 'thinking' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#F3DFC8]">
                            <AlertCircle className="h-3 w-3 text-[#E5C17B]" />
                            <span>Try adjusting that reply</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#E5C17B]/85">
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>Active Conversation Partner</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage Floor Content */}
      <div className="silk-surface space-y-6 p-6 md:p-8">
        {mode !== 'voice' ? (
          challengeDone && !isStudyMode ? (
            /* Final Completion Seal */
            <div className="space-y-6">
              <div className="border border-[#D5A34A]/65 bg-white/85 p-6 shadow-sm md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/15 pb-5">
                  <div className="space-y-2">
                    <ChineseText
                      zh="三幕对话圆满完成！"
                      pinyin="Sān mù duìhuà yuánmǎn wánchéng!"
                      en="All 3 Real-Life Conversations Completed"
                      size="lg"
                      tone="dark"
                      align="left"
                    />
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-[#29231F]/80 tabular-nums">
                      <StarRow stars={computeStars(finalScore, ROLEPLAY_MAX_SCORE)} size="md" />
                      <span>
                        Score: <strong className="text-[#8F2028]">{finalScore}</strong> /{' '}
                        {ROLEPLAY_MAX_SCORE}
                      </span>
                      <span>
                        Scenarios: {scenarios.length} / {scenarios.length}
                      </span>
                      <span>
                        Exchanges: {totalLessonTurns} / {totalLessonTurns}
                      </span>
                      <span>Mistakes: {mistakes}</span>
                      <span>Hints: {hintsUsed}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleReplayAllScenarios}
                      className="inline-flex items-center gap-1.5 bg-[#182D2B] px-4 py-2.5 text-xs font-semibold text-[#F1E5CC] hover:bg-[#29231F]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#E5C17B]" />
                      <span>Replay Full Talk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => resetSimulation('challenge')}
                      className="inline-flex items-center gap-1.5 border border-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Play Again</span>
                    </button>
                  </div>
                </div>

                {/* Multi-Scenario Conversation Archive */}
                <div className="mt-6 space-y-6">
                  {scenarios.map((sc, sIdx) => {
                    const entries = transcriptsByScenario[sc.id] ?? [];
                    return (
                      <div
                        key={sc.id}
                        className="space-y-3 border border-[#D5A34A]/40 bg-[#FBF6EC]/75 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/10 pb-3">
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-bold tracking-[0.14em] text-[#8F5B1F] uppercase">
                              Scenario {sIdx + 1} · {sc.settingEn}
                            </span>
                            <ChineseText
                              zh={sc.titleZh}
                              pinyin={sc.titlePinyin}
                              en={sc.titleEn}
                              size="sm"
                              tone="dark"
                              align="left"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleReplayTranscript(entries)}
                            className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Replay Scene</span>
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {entries.map((entry) => (
                            <div
                              key={entry.id}
                              className={`flex items-start justify-between gap-3 border p-3.5 ${
                                entry.speaker === 'player'
                                  ? 'border-[#8F2028]/30 bg-[#F3DFC8]/45'
                                  : 'border-[#29231F]/12 bg-white/85'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <ChineseText
                                    zh={entry.speakerZh}
                                    pinyin={entry.speakerPinyin}
                                    size="xs"
                                    tone="dark"
                                    align="left"
                                    zhClassName={`text-[11px] font-bold ${
                                      entry.speaker === 'player'
                                        ? 'text-[#8F2028]'
                                        : 'text-[#182D2B]'
                                    }`}
                                    pinyinClassName="text-[9px] text-[#8F5B1F]"
                                  />
                                  <span className="text-[10px] font-bold tracking-[0.1em] uppercase text-[#29231F]/65">
                                    · {entry.speakerEn}
                                  </span>
                                </div>
                                <ChineseText
                                  zh={entry.zh}
                                  pinyin={entry.pinyin}
                                  en={entry.en}
                                  size="sm"
                                  tone="dark"
                                  align="left"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => speakMandarin(entry.zh, muted)}
                                aria-label={`Hear ${entry.zh}`}
                                className="shrink-0 border border-[#29231F]/15 bg-white p-1.5 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top HUD: Progress, Mode Note & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/15 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#8F5B1F] tabular-nums">
                    <span className="uppercase tracking-[0.1em]">
                      {isStudyMode ? 'Guided Study · Unscored' : 'Live Conversation Challenge'}
                    </span>
                    <span>·</span>
                    <span>
                      Scenarios: {completedScenarioCount} / {scenarios.length}
                    </span>
                    <span>·</span>
                    <span>
                      Exchanges: {completedTurnsCount} / {totalLessonTurns}
                    </span>
                    {!isStudyMode && (
                      <>
                        <span>·</span>
                        <span className="text-[#8F2028]">Mistakes: {mistakes}</span>
                        <span>·</span>
                        <span>
                          Hints: {hintsUsed} / {ROLEPLAY_MAX_HINTS}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="h-1.5 w-full max-w-md overflow-hidden bg-[#29231F]/10">
                    <div
                      className="h-full bg-[#8F2028] transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          (completedTurnsCount / Math.max(1, totalLessonTurns)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => resetSimulation(mode)}
                  className="inline-flex items-center gap-1.5 border border-[#29231F]/25 bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#29231F] hover:border-[#8F2028] hover:text-[#8F2028]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart All</span>
                </button>
              </div>

              {/* Scenario Selector Strip */}
              <div className="grid gap-3 md:grid-cols-3">
                {scenarios.map((sc, idx) => {
                  const isActive = idx === scenarioIdx;
                  const done = Boolean(completedScenarios[sc.id]);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleSelectScenario(idx)}
                      className={`flex flex-col justify-between gap-2 border p-3.5 text-left transition-all ${
                        isActive
                          ? 'border-[#8F2028] bg-white shadow-sm ring-1 ring-[#8F2028]/30'
                          : done
                          ? 'border-[#182D2B]/35 bg-[#182D2B]/8 hover:border-[#182D2B]'
                          : 'border-[#29231F]/18 bg-white/65 hover:border-[#8F2028]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold tracking-[0.12em] text-[#8F5B1F] uppercase tabular-nums">
                          Scene {idx + 1} / {scenarios.length}
                        </span>
                        {done ? (
                          <span className="inline-flex items-center gap-1 bg-[#182D2B] px-2 py-0.5 text-[10px] font-semibold text-[#E5C17B]">
                            <Check className="h-2.5 w-2.5" />
                            <span>Done</span>
                          </span>
                        ) : isActive ? (
                          <span className="bg-[#8F2028] px-2 py-0.5 text-[10px] font-semibold text-[#F1E5CC]">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-[#29231F]/55">
                            Open
                          </span>
                        )}
                      </div>
                      <ChineseText
                        zh={sc.titleZh}
                        pinyin={sc.titlePinyin}
                        en={sc.titleEn}
                        size="sm"
                        tone="dark"
                        align="left"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active Scenario Context Brief */}
              {activeScenario && (
                <div className="border border-[#D5A34A]/45 bg-white/80 p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#8F5B1F]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#8F2028]" />
                          {activeScenario.settingEn}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Compass className="h-3.5 w-3.5 text-[#182D2B]" />
                          Your Role: {activeScenario.playerRoleEn}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">
                          Exchange {activeScenarioTurnCount} / {activeScenario.turnsPerPath}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#29231F]/80">
                        <AnnotatedProse text={activeScenario.contextSummaryEn} tone="dark" />
                      </p>
                    </div>
                    {isStudyMode && (
                      <span className="border border-[#182D2B]/30 bg-[#182D2B]/8 px-2.5 py-1 text-[11px] font-semibold text-[#182D2B]">
                        Full Pinyin &amp; Intent Guide Shown
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Ongoing Conversation Thread (Prior Exchanges in Current Scenario) */}
              {scenarioTranscript.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-[0.12em] text-[#8F5B1F] uppercase">
                      Conversation So Far
                    </span>
                    <button
                      type="button"
                      onClick={() => handleReplayTranscript(scenarioTranscript)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F2028] hover:underline"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Replay Thread</span>
                    </button>
                  </div>

                  <div
                    ref={threadRef}
                    className="max-h-72 space-y-2.5 overflow-y-auto border border-[#29231F]/12 bg-[#FBF6EC]/75 p-3.5"
                  >
                    {scenarioTranscript.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex items-start justify-between gap-3 border p-3 ${
                          entry.speaker === 'player'
                            ? 'ml-4 border-[#8F2028]/30 bg-[#F3DFC8]/50 sm:ml-8'
                            : 'mr-4 border-[#29231F]/15 bg-white sm:mr-8'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <ChineseText
                                zh={entry.speakerZh}
                                pinyin={entry.speakerPinyin}
                                size="xs"
                                tone="dark"
                                align="left"
                                zhClassName={`text-[11px] font-bold ${
                                  entry.speaker === 'player' ? 'text-[#8F2028]' : 'text-[#182D2B]'
                                }`}
                                pinyinClassName="text-[9px] text-[#8F5B1F]"
                              />
                              <span className="text-[10px] font-bold tracking-[0.1em] uppercase text-[#29231F]/65">
                                · {entry.speakerEn}
                              </span>
                            </div>
                            {entry.intentLabel && (
                              <span className="bg-[#29231F]/8 px-1.5 py-0.5 text-[10px] font-medium text-[#29231F]/70">
                                <AnnotatedProse text={entry.intentLabel} tone="dark" />
                              </span>
                            )}
                          </div>
                          <ChineseText
                            zh={entry.zh}
                            pinyin={entry.pinyin}
                            en={entry.en}
                            size="sm"
                            tone="dark"
                            align="left"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => speakMandarin(entry.zh, muted)}
                          aria-label={`Play line ${entry.zh}`}
                          className="shrink-0 border border-[#29231F]/15 bg-white p-1.5 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Either Scenario Complete Summary OR Current Interactive Exchange */}
              {activeScenario && isScenarioComplete ? (
                <div className="space-y-4 border border-[#182D2B]/35 bg-white/90 p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <ChineseText
                      zh="本幕对话完成！"
                      pinyin="Běn mù duìhuà wánchéng!"
                      en={`${activeScenario.titleEn} complete — ready for the next encounter.`}
                      size="md"
                      tone="dark"
                      align="left"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleReplayScenario(activeScenario)}
                        className="inline-flex items-center gap-1.5 border border-[#8F2028]/40 px-4 py-2 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Replay Scene</span>
                      </button>
                      {completedScenarioCount < scenarios.length && (
                        <button
                          type="button"
                          onClick={handleEnterNextScenario}
                          className="inline-flex items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#F1E5CC] hover:bg-[#A92831]"
                        >
                          <span>Enter Next Scenario</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                currentNode && (
                  <div className="space-y-5">
                    {/* Active Partner Turn */}
                    <div className="border-l-4 border-[#8F2028] bg-white/90 p-5 shadow-sm space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <ChineseText
                            zh={currentNode.speakerZh}
                            pinyin={currentNode.speakerPinyin}
                            size="xs"
                            tone="dark"
                            align="left"
                            zhClassName="text-xs font-bold text-[#8F2028]"
                            pinyinClassName="text-[10px] text-[#8F5B1F]"
                          />
                          <span className="text-xs text-[#29231F]/65">
                            · {currentNode.speakerEn} ({currentNode.speakerRole})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakMandarin(currentNode.zh, muted)}
                          className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Hear Line</span>
                        </button>
                      </div>

                      <p className="text-xs italic text-[#29231F]/70">
                        {currentNode.situationEn}
                      </p>

                      <ChineseText
                        zh={currentNode.zh}
                        pinyin={currentNode.pinyin}
                        en={showNpcEnglish ? currentNode.en : undefined}
                        size="lg"
                        tone="dark"
                        align="left"
                      />
                    </div>

                    {/* Smart Hint System (Challenge Mode only, before resolved) */}
                    {!isStudyMode && resolvedChoice === null && (
                      <HintPlaque
                        buttonLabel={
                          hintsUsed >= ROLEPLAY_MAX_HINTS && hintTier === 0
                            ? 'Hint Budget Used'
                            : hintTier === 0
                            ? 'Hint 1: Context & Goal'
                            : hintTier === 1
                            ? 'Hint 2: Useful Pattern'
                            : 'All Hints Revealed'
                        }
                        hintLevel={hintTier}
                        maxHints={hintsUsed >= ROLEPLAY_MAX_HINTS ? hintTier : 2}
                        onRequestHint={handleRequestHint}
                      >
                        <div className="space-y-2">
                          <p>
                            <strong className="text-[#8F5B1F]">Conversation Goal:</strong>{' '}
                            <AnnotatedProse text={currentNode.hintGoalEn} tone="dark" />
                          </p>
                          {hintTier >= 2 && (
                            <div className="border-t border-[#D5A34A]/40 pt-2">
                              <span className="block text-[10px] font-bold tracking-[0.1em] text-[#8F5B1F] uppercase mb-1">
                                Useful Pattern
                              </span>
                              <ChineseText
                                zh={currentNode.hintPatternZh}
                                pinyin={currentNode.hintPatternPinyin}
                                size="sm"
                                tone="dark"
                                align="left"
                              />
                            </div>
                          )}
                        </div>
                      </HintPlaque>
                    )}

                    {/* Response Choices */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#29231F]/75">
                          {isStudyMode
                            ? `Compare possible replies as ${activeScenario.playerRoleEn} (multiple natural branches available):`
                            : `Choose how you naturally respond as ${activeScenario.playerRoleEn}:`}
                        </p>
                        {!isStudyMode && resolvedChoice === null && (
                          <span className="text-[11px] text-[#8F5B1F]">
                            Choose the natural reply — English translation reveals after answering
                          </span>
                        )}
                      </div>

                      <div className="grid gap-3">
                        {orderedChoices.map((choice) => {
                          const isResolvedPick = resolvedChoice?.id === choice.id;
                          const isLatestWrong = lastWrongChoice?.id === choice.id;
                          const alreadyTriedWrong = triedWrongIds.includes(choice.id);
                          const isDisabled =
                            resolvedChoice !== null || alreadyTriedWrong;
                          const showEnglish =
                            showChoiceEnglish || alreadyTriedWrong;

                          return (
                            <div
                              key={choice.id}
                              className={`flex items-stretch justify-between gap-3 border transition-all ${
                                isResolvedPick
                                  ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                                  : isLatestWrong || alreadyTriedWrong
                                  ? 'border-[#8F2028]/70 bg-[#8F2028]/10 text-[#29231F]'
                                  : resolvedChoice !== null
                                  ? 'border-[#29231F]/12 bg-white/45 opacity-70'
                                  : 'border-[#29231F]/22 bg-white/85 hover:border-[#8F2028]'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={isDisabled}
                                onClick={() => handlePickChoice(choice)}
                                className="flex flex-1 items-center justify-between gap-4 p-4 text-left disabled:cursor-default"
                              >
                                <div className="space-y-1">
                                  {(isStudyMode || resolvedChoice !== null || alreadyTriedWrong) && (
                                    <span
                                      className={`inline-block text-[10px] font-bold tracking-[0.08em] uppercase ${
                                        isResolvedPick
                                          ? 'text-[#E5C17B]'
                                          : choice.appropriate
                                          ? 'text-[#182D2B]'
                                          : 'text-[#8F2028]'
                                      }`}
                                    >
                                      <AnnotatedProse
                                        text={choice.intentLabel}
                                        tone={isResolvedPick ? 'light' : 'dark'}
                                        zhClassName={
                                          isResolvedPick
                                            ? 'text-[#E5C17B]'
                                            : choice.appropriate
                                            ? 'text-[#182D2B]'
                                            : 'text-[#8F2028]'
                                        }
                                        pinyinClassName={
                                          isResolvedPick ? 'text-[#F1E5CC]/85' : 'text-[#8F5B1F]'
                                        }
                                      />
                                    </span>
                                  )}

                                  <ChineseText
                                    zh={choice.zh}
                                    pinyin={choice.pinyin}
                                    en={
                                      showEnglish && !/[\u4e00-\u9fff]/.test(choice.en)
                                        ? choice.en
                                        : undefined
                                    }
                                    size="sm"
                                    tone={isResolvedPick ? 'light' : 'dark'}
                                    align="left"
                                  />
                                  {showEnglish && /[\u4e00-\u9fff]/.test(choice.en) && (
                                    <p
                                      className={`text-xs leading-snug ${
                                        isResolvedPick ? 'text-[#F1E5CC]/80' : 'text-[#29231F]/74'
                                      }`}
                                    >
                                      <AnnotatedProse
                                        text={choice.en}
                                        tone={isResolvedPick ? 'light' : 'dark'}
                                      />
                                    </p>
                                  )}
                                </div>

                                {isResolvedPick && (
                                  <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />
                                )}
                                {(isLatestWrong || alreadyTriedWrong) && (
                                  <AlertCircle className="h-4 w-4 shrink-0 text-[#8F2028]" />
                                )}
                              </button>

                              {(isStudyMode || resolvedChoice !== null || alreadyTriedWrong) && (
                                <button
                                  type="button"
                                  onClick={() => speakMandarin(choice.zh, muted)}
                                  aria-label={`Hear option ${choice.zh}`}
                                  className={`shrink-0 border-l px-3 transition-colors ${
                                    isResolvedPick
                                      ? 'border-[#E5C17B]/25 text-[#E5C17B] hover:bg-[#10201E]'
                                      : 'border-[#29231F]/10 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                                  }`}
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Feedback & Branching Partner Reaction */}
                    {(resolvedChoice || lastWrongChoice) && (
                      <div className="animate-scene-arrive space-y-4 border-t border-[#29231F]/15 pt-5">
                        {resolvedChoice ? (
                          <>
                            <div className="border-l-4 border-[#182D2B] bg-[#182D2B]/8 p-4 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#182D2B] uppercase">
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{currentNode.speakerEn} Replies</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => speakMandarin(resolvedChoice.npcReplyZh, muted)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#182D2B] hover:underline"
                                >
                                  <Volume2 className="h-3 w-3" />
                                  <span>Hear Reply</span>
                                </button>
                              </div>
                              <ChineseText
                                zh={resolvedChoice.npcReplyZh}
                                pinyin={resolvedChoice.npcReplyPinyin}
                                en={resolvedChoice.npcReplyEn}
                                size="md"
                                tone="dark"
                                align="left"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#182D2B]/20 bg-white/80 p-4">
                              <div className="max-w-xl space-y-1 text-sm text-[#29231F]">
                                <p>
                                  <span className="mr-2 font-bold text-[#182D2B]">
                                    Natural response!
                                  </span>
                                  <AnnotatedProse text={resolvedChoice.feedback} tone="dark" />
                                </p>
                                <p className="text-xs font-medium text-[#8F5B1F]">
                                  Pattern:{' '}
                                  <AnnotatedProse
                                    text={resolvedChoice.grammarHighlight}
                                    tone="dark"
                                    zhClassName="text-[#8F5B1F]"
                                    pinyinClassName="text-[#8F2028]"
                                  />
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={handleAdvanceConversation}
                                className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
                              >
                                <span>
                                  {resolvedChoice.nextNodeId
                                    ? 'Continue Conversation'
                                    : 'Complete Scene'}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                              </button>
                            </div>
                          </>
                        ) : (
                          lastWrongChoice && (
                            <div className="space-y-3 border border-[#8F2028]/35 bg-white/90 p-4">
                              <div className="border-l-4 border-[#8F2028] bg-[#8F2028]/8 p-3.5 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#8F2028] uppercase">
                                    <AlertCircle className="h-3.5 w-3.5" />
                                    <span>{currentNode.speakerEn} Gently Corrects You</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => speakMandarin(lastWrongChoice.npcReplyZh, muted)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F2028] hover:underline"
                                  >
                                    <Volume2 className="h-3 w-3" />
                                    <span>Hear Correction</span>
                                  </button>
                                </div>
                                <ChineseText
                                  zh={lastWrongChoice.npcReplyZh}
                                  pinyin={lastWrongChoice.npcReplyPinyin}
                                  en={lastWrongChoice.npcReplyEn}
                                  size="sm"
                                  tone="dark"
                                  align="left"
                                />
                              </div>

                              <div className="space-y-1.5 text-sm text-[#29231F]">
                                <p>
                                  <strong className="text-[#8F2028]">Why this sounds awkward:</strong>{' '}
                                  <AnnotatedProse text={lastWrongChoice.feedback} tone="dark" />
                                </p>
                                <p className="text-xs font-medium text-[#8F5B1F]">
                                  Rule:{' '}
                                  <AnnotatedProse
                                    text={lastWrongChoice.grammarHighlight}
                                    tone="dark"
                                    zhClassName="text-[#8F5B1F]"
                                    pinyinClassName="text-[#8F2028]"
                                  />
                                </p>
                              </div>

                              {bestModelChoice && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D5A34A]/45 bg-[#FBF6EC] p-3">
                                  <div className="space-y-1">
                                    <span className="block text-[10px] font-bold tracking-[0.1em] text-[#8F5B1F] uppercase">
                                      Natural Option You Can Try
                                    </span>
                                    <ChineseText
                                      zh={bestModelChoice.zh}
                                      pinyin={bestModelChoice.pinyin}
                                      en={bestModelChoice.en}
                                      size="sm"
                                      tone="dark"
                                      align="left"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakMandarin(bestModelChoice.zh, muted)}
                                    className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                    <span>Hear Best Reply</span>
                                  </button>
                                </div>
                              )}

                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLastWrongChoiceId(null);
                                    setReaction('idle');
                                  }}
                                  className="inline-flex items-center gap-1.5 border border-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Try Another Reply</span>
                                </button>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          )
        ) : (
          /* Voice Self-Practice Mode (Preserved MediaRecorder Flow) */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/15 pb-4">
              <p className="max-w-xl text-xs leading-relaxed text-[#29231F]/78">
                Pick a role, record your own voice, and compare it against reference speech.
                (Self-practice only — pronunciation is not automatically graded.)
              </p>
              <button
                type="button"
                onClick={() => setRevealedIds([])}
                className="inline-flex items-center gap-1.5 border border-[#29231F]/25 px-3 py-1.5 text-xs hover:border-[#8F2028]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Hide My Lines</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[charA, charB].map((ch) => {
                const active = role === ch.key;
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() => {
                      playChime('select', muted);
                      setRole(ch.key);
                      setRevealedIds([]);
                    }}
                    className={`flex items-center gap-3.5 border p-3.5 text-left transition-all ${
                      active
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#29231F]/20 bg-white/75 text-[#29231F] hover:border-[#8F2028]'
                    }`}
                  >
                    <ChineseText
                      zh={ch.zh}
                      pinyin={ch.pinyin}
                      en={`${active ? 'Your Role · ' : ''}${ch.en}`}
                      size="sm"
                      tone={active ? 'light' : 'dark'}
                      align="left"
                    />
                  </button>
                );
              })}
            </div>

            {micError && (
              <p className="border border-[#8F2028]/45 bg-[#8F2028]/10 px-4 py-2.5 text-xs font-medium text-[#8F2028]">
                {micError}
              </p>
            )}

            <div className="space-y-3.5">
              {lesson.fullDialogue.map((line) => {
                const isMine = line.speakerKey === role;
                const speaker = line.speakerKey === 'a' ? charA : charB;
                const isRevealed = !isMine || revealedIds.includes(line.id);
                const isRecording = recordingId === line.id;
                const myAudioUrl = recordings[line.id];

                return (
                  <div
                    key={line.id}
                    className={`border p-4 ${
                      isMine
                        ? 'border-[#8F2028]/50 bg-[#F3DFC8]/40'
                        : 'border-[#29231F]/16 bg-white/75'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <ChineseText
                          zh={speaker.zh}
                          pinyin={speaker.pinyin}
                          size="xs"
                          tone="dark"
                          align="left"
                          zhClassName="text-xs font-semibold text-[#8F2028]"
                          pinyinClassName="text-[10px] text-[#8F5B1F]"
                        />
                        {isRevealed ? (
                          <ChineseText
                            zh={line.zh}
                            pinyin={line.pinyin}
                            en={line.en}
                            size="md"
                            tone="dark"
                            align="left"
                          />
                        ) : (
                          <div className="py-1">
                            <p className="text-sm font-medium text-[#29231F]/75">
                              Prompt: “{line.en}”
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleReveal(line.id)}
                              className="mt-1 text-xs font-semibold text-[#8F2028] underline underline-offset-4"
                            >
                              Reveal Chinese &amp; Pinyin
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakMandarin(line.zh, muted)}
                          className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white/75 px-3 py-2 text-xs font-medium text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Reference</span>
                        </button>

                        {isMine && (
                          <>
                            {!isRecording ? (
                              <button
                                type="button"
                                onClick={() => handleStartRecord(line.id)}
                                className="inline-flex items-center gap-1.5 bg-[#182D2B] px-3 py-2 text-xs font-medium text-[#F1E5CC] hover:bg-[#29231F]"
                              >
                                <Mic className="h-3.5 w-3.5 text-[#E5C17B]" />
                                <span>Record</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleStopRecord}
                                className="inline-flex items-center gap-1.5 bg-[#8F2028] px-3 py-2 text-xs font-medium text-[#F1E5CC]"
                              >
                                <Square className="h-3 w-3 fill-current" />
                                <span>Stop</span>
                              </button>
                            )}
                            {myAudioUrl && (
                              <button
                                type="button"
                                onClick={() => handlePlayMyVoice(myAudioUrl)}
                                className="inline-flex items-center gap-1.5 border border-[#D5A34A] bg-[#F1E5CC] px-3 py-2 text-xs font-medium text-[#29231F]"
                              >
                                <Play className="h-3.5 w-3.5" />
                                <span>Replay Mine</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

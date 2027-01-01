import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { LESSON_ASSETS } from '../../../data/lessonWorlds';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { getCanonicalDialogueScripts } from '../../../data/trainingWorldContent';
import {
  CanonicalDialogueScript,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { useSpeechCheck } from '../../../hooks/useSpeechCheck';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import {
  getChineseSpeechStatus,
  playChime,
  speakMandarin,
  speakSequence,
  stopSpeech,
} from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

interface ActingSessionPayload {
  scriptId: string;
  roleSpeakerZh: string;
  activeLineIdx: number;
  practicedLineIds: string[];
  stagePhase: 'select' | 'cast' | 'stage' | 'done';
}

interface DialogueActingStudioProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<ActingSessionPayload>;
  onSaveSession: (progressLabel: string, payload: ActingSessionPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
}

export const DialogueActingStudio: React.FC<DialogueActingStudioProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
}) => {
  const scripts = useMemo(() => getCanonicalDialogueScripts(scope), [scope]);
  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const recorder = useVoiceRecorder();
  const speechCheck = useSpeechCheck();

  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    scripts.some((s) => s.id === savedSession.payload.scriptId);

  const [scriptId, setScriptId] = useState<string>(() =>
    canRestore ? savedSession.payload.scriptId : scripts[0]?.id ?? ''
  );
  const [roleSpeakerZh, setRoleSpeakerZh] = useState<string>(() =>
    canRestore ? savedSession.payload.roleSpeakerZh : scripts[0]?.speakers[0]?.zh ?? ''
  );
  const [stagePhase, setStagePhase] = useState<'select' | 'cast' | 'stage' | 'done'>(() =>
    canRestore ? savedSession.payload.stagePhase : 'select'
  );
  const [activeLineIdx, setActiveLineIdx] = useState<number>(() =>
    canRestore ? savedSession.payload.activeLineIdx : 0
  );
  const [practicedLineIds, setPracticedLineIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.practicedLineIds : []
  );
  const [showEnglishHint, setShowEnglishHint] = useState(difficulty === 'easy');
  const [speakingSeqIdx, setSpeakingSeqIdx] = useState<number | null>(null);
  const [selfChecks, setSelfChecks] = useState<Record<string, { words: boolean; rhythm: boolean }>>({});

  const activeScript: CanonicalDialogueScript | undefined =
    scripts.find((s) => s.id === scriptId) ?? scripts[0];

  useEffect(() => {
    setShowEnglishHint(difficulty === 'easy');
  }, [difficulty]);

  useEffect(() => {
    if (!activeScript) return;
    if (stagePhase === 'done') return;
    onSaveSession(`${activeScript.label} · Line ${Math.min(activeLineIdx + 1, activeScript.lines.length)}`, {
      scriptId: activeScript.id,
      roleSpeakerZh,
      activeLineIdx,
      practicedLineIds,
      stagePhase,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScript?.id, roleSpeakerZh, activeLineIdx, practicedLineIds, stagePhase]);

  useEffect(() => {
    return () => {
      stopSpeech();
      recorder.stopRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentLine = activeScript?.lines[activeLineIdx];
  const isMyTurn = currentLine?.speakerZh === roleSpeakerZh;
  const roleSpeaker = activeScript?.speakers.find((sp) => sp.zh === roleSpeakerZh);
  const myLines = activeScript?.lines.filter((l) => l.speakerZh === roleSpeakerZh) ?? [];
  const sceneBg =
    activeScript?.lessonId === 'lesson-5'
      ? LESSON_ASSETS.lesson5Courtyard
      : LESSON_ASSETS.lesson6Street;

  const handleChooseScript = (s: CanonicalDialogueScript) => {
    stopSpeech();
    playChime('select', muted);
    setScriptId(s.id);
    setRoleSpeakerZh(s.speakers[0]?.zh ?? '');
    setActiveLineIdx(0);
    setPracticedLineIds([]);
    setStagePhase('cast');
  };

  const handleStartStage = (speakerZh: string) => {
    playChime('enter', muted);
    setRoleSpeakerZh(speakerZh);
    setActiveLineIdx(0);
    setPracticedLineIds([]);
    setStagePhase('stage');
  };

  const handlePlayFullScene = () => {
    if (!activeScript) return;
    if (speakingSeqIdx !== null) {
      stopSpeech();
      setSpeakingSeqIdx(null);
      return;
    }
    speakSequence(
      activeScript.lines.map((l) => l.zh),
      muted,
      (step) => setSpeakingSeqIdx(step),
      0.86
    );
  };

  const handleMarkPracticedAndAdvance = () => {
    if (!activeScript || !currentLine) return;
    stopSpeech();
    recorder.stopRecording();
    playChime('correct', muted);
    const nextPracticed = practicedLineIds.includes(currentLine.id)
      ? practicedLineIds
      : [...practicedLineIds, currentLine.id];
    setPracticedLineIds(nextPracticed);

    if (activeLineIdx < activeScript.lines.length - 1) {
      const nextIdx = activeLineIdx + 1;
      setActiveLineIdx(nextIdx);
      const nextLine = activeScript.lines[nextIdx];
      if (nextLine && nextLine.speakerZh !== roleSpeakerZh) {
        speakMandarin(nextLine.zh, muted);
      }
    } else {
      playChime('seal', muted);
      setStagePhase('done');
      const totalMyLines = Math.max(1, myLines.length);
      const practicedMy = myLines.filter((l) => nextPracticed.includes(l.id)).length;
      const recordedBonus = myLines.filter((l) => Boolean(recorder.recordings[l.id])).length;
      const score = Math.min(100, Math.round(((practicedMy + recordedBonus * 0.2) / (totalMyLines * 1.2)) * 100));
      onComplete(score, 100);
    }
  };

  const handleReset = () => {
    stopSpeech();
    recorder.stopRecording();
    setStagePhase('select');
    setActiveLineIdx(0);
    setPracticedLineIds([]);
    setSpeakingSeqIdx(null);
  };

  const toggleSelfCheck = (lineId: string, key: 'words' | 'rhythm') => {
    setSelfChecks((prev) => ({
      ...prev,
      [lineId]: {
        words: prev[lineId]?.words ?? false,
        rhythm: prev[lineId]?.rhythm ?? false,
        [key]: !(prev[lineId]?.[key] ?? false),
      },
    }));
  };

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="对白剧场"
        pinyin="Duìbái jùchǎng"
        en="Dialogue Acting Studio"
        scope={scope}
        difficulty={difficulty}
        progressText={
          stagePhase === 'stage' && activeScript
            ? `Line ${activeLineIdx + 1}/${activeScript.lines.length}`
            : stagePhase === 'done'
            ? 'Scene Complete'
            : `${scripts.length} Original Scripts`
        }
        onBackToHub={() => {
          stopSpeech();
          recorder.stopRecording();
          onBackToHub();
        }}
        onReset={handleReset}
        resetLabel="All Scripts"
      />

      <div className="relative overflow-hidden">
        {/* Full-bleed illustrated courtyard theatre backdrop */}
        <img
          src={TRAINING_WORLD_ASSETS.actingStage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(143,32,40,0.28),rgba(16,32,30,0.78)_62%,rgba(11,22,20,0.94)_100%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 space-y-5 p-5 md:p-7">
          {/* Mandatory Honest Capability Notice */}
          <VoiceCapabilityNotice kind="pronunciation-transparency" />
          {!speechStatus.hasChineseVoice && <VoiceCapabilityNotice kind="tts-unavailable" />}
          {recorder.error && <VoiceCapabilityNotice kind="mic-error" message={recorder.error} />}

        {stagePhase === 'select' && (
          <div className="animate-stage-in space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-[0.16em] text-[#E5C17B] uppercase drop-shadow">
                Step 1 · Choose an Original Textbook Dialogue
              </p>
              <SourceBadge kind="original" tone="light" />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scripts.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleChooseScript(sc)}
                  className="group flex flex-col justify-between gap-4 border border-[#D5A34A]/50 bg-[#10201E]/82 p-5 text-left shadow-xl backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#E5C17B] hover:bg-[#182D2B]/90"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-[#8F2028] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.1em] text-[#F1E5CC] uppercase">
                        {sc.label}
                      </span>
                      <span className="text-[10px] text-[#E5C17B]/85 tabular-nums">
                        Track {sc.audioTrack}
                      </span>
                    </div>
                    <ChineseText
                      zh={sc.settingZh}
                      pinyin={sc.settingPinyin}
                      en={sc.settingEn}
                      size="sm"
                      tone="light"
                      align="left"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#D5A34A]/25 pt-3">
                    {sc.speakers.map((sp) => (
                      <div
                        key={sp.zh}
                        className="border border-[#D5A34A]/35 bg-[#10201E]/90 px-2.5 py-1 transition-colors group-hover:border-[#E5C17B]/60"
                      >
                        <ChineseText
                          zh={sp.zh}
                          pinyin={sp.pinyin}
                          size="xs"
                          tone="light"
                          align="left"
                        />
                      </div>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {stagePhase === 'cast' && activeScript && (
          <div className="animate-stage-in mx-auto max-w-3xl space-y-5">
            <div className="relative overflow-hidden border border-[#E5C17B]/60 p-6 shadow-2xl">
              <img
                src={sceneBg}
                alt={activeScript.settingEn}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-40"
              />
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#10201E]/90 via-[#10201E]/75 to-[#10201E]/65"
                aria-hidden="true"
              />
              <div className="relative z-10 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#8F2028] px-2.5 py-0.5 text-[10px] font-bold text-[#F1E5CC] uppercase">
                    Step 2 · Cast Your Role · {activeScript.label}
                  </span>
                  <SourceBadge kind="original" tone="light" />
                </div>
                <ChineseText
                  zh={activeScript.settingZh}
                  pinyin={activeScript.settingPinyin}
                  en={activeScript.settingEn}
                  size="md"
                  tone="light"
                  align="left"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {activeScript.speakers.map((sp) => {
                const count = activeScript.lines.filter((l) => l.speakerZh === sp.zh).length;
                return (
                  <button
                    key={sp.zh}
                    type="button"
                    onClick={() => handleStartStage(sp.zh)}
                    className="group relative flex items-center gap-4 overflow-hidden border border-[#D5A34A]/55 bg-[#10201E]/88 p-5 text-left shadow-xl backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#E5C17B] hover:bg-[#182D2B]/92"
                  >
                    <div
                      className="pointer-events-none absolute -left-6 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(229,193,123,0.28),transparent_70%)] opacity-60 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                    <div className="relative shrink-0">
                      <div
                        className="animate-glow-breathe pointer-events-none absolute -inset-1.5 rounded-full border border-[#E5C17B]/45"
                        aria-hidden="true"
                      />
                      <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-[#E5C17B] bg-[#10201E] shadow-lg">
                        {sp.portraitUrl ? (
                          <img
                            src={sp.portraitUrl}
                            alt={sp.en}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#8F2028]/50 to-[#182D2B]">
                            <Sparkles className="h-6 w-6 text-[#E5C17B]" />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="relative min-w-0 flex-1 space-y-1">
                      <ChineseText
                        zh={sp.zh}
                        pinyin={sp.pinyin}
                        en={sp.en}
                        size="md"
                        tone="light"
                        align="left"
                      />
                      <p className="text-[11px] font-semibold text-[#E5C17B]">
                        Take the stage · {count} line{count === 1 ? '' : 's'} →
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {stagePhase === 'stage' && activeScript && currentLine && (
          <div className="animate-stage-in grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            {/* Left: Realistic Stage Scene & Active Turn Recorder */}
            <div className="space-y-4">
              <div className="relative overflow-hidden border border-[#E5C17B]/65 p-5 shadow-2xl md:p-6">
                <img
                  src={sceneBg}
                  alt={activeScript.settingEn}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-45"
                />
                <div
                  className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(229,193,123,0.18),rgba(16,32,30,0.72)_55%,rgba(16,32,30,0.95)_100%)]"
                  aria-hidden="true"
                />

                <div className="relative z-10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-3 py-1 text-[10px] font-bold tracking-[0.12em] uppercase shadow ${
                        isMyTurn
                          ? 'bg-[#8F2028] text-[#F1E5CC] ring-1 ring-[#E5C17B]/65'
                          : 'bg-[#182D2B]/90 text-[#E5C17B] ring-1 ring-[#D5A34A]/40'
                      }`}
                    >
                      {isMyTurn ? 'Your Turn · Step Into Spotlight' : 'Partner Line — Listen'}
                    </span>
                    <button
                      type="button"
                      onClick={handlePlayFullScene}
                      className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#E5C17B]/60 bg-[#10201E]/85 px-3 py-1 text-[11px] font-semibold text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                    >
                      {speakingSeqIdx !== null ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>Stop Scene</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          <span>Play Full Scene</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Active Line Spotlight */}
                  <div className="relative overflow-hidden border border-[#E5C17B]/55 bg-[#10201E]/90 p-4 shadow-[0_0_28px_rgba(229,193,123,0.12)] backdrop-blur-sm">
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E5C17B] to-transparent"
                      aria-hidden="true"
                    />
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <ChineseText
                        zh={currentLine.speakerZh}
                        pinyin={currentLine.speakerPinyin}
                        size="xs"
                        tone="light"
                        align="left"
                        zhClassName="text-xs font-bold text-[#E5C17B]"
                      />
                      {!isMyTurn && (
                        <span className="text-[10px] font-medium text-[#F1E5CC]/70">
                          Stage Partner
                        </span>
                      )}
                    </div>

                    <ChineseText
                      zh={currentLine.zh}
                      pinyin={currentLine.pinyin}
                      en={showEnglishHint || !isMyTurn ? currentLine.en : undefined}
                      size="lg"
                      tone="light"
                      align="left"
                    />

                    {isMyTurn && !showEnglishHint && (
                      <button
                        type="button"
                        onClick={() => setShowEnglishHint(true)}
                        className="mt-2.5 text-[11px] font-semibold text-[#E5C17B] underline"
                      >
                        Peek English meaning
                      </button>
                    )}
                  </div>

                  {/* Reference Playback Controls */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => speakMandarin(currentLine.zh, muted, 0.88)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5C17B]/65 bg-[#182D2B] px-3.5 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#8F2028]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#E5C17B]" />
                      <span>Play Reference</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakMandarin(currentLine.zh, muted, 0.65)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D5A34A]/45 bg-[#10201E]/85 px-3.5 py-2 text-xs font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
                    >
                      <span>Slow (0.65×)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Voice Recording Panel for Student's Own Turn */}
              {isMyTurn && (
                <div className="silk-surface space-y-4 border-2 border-[#D5A34A] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-[0.12em] text-[#8F2028] uppercase">
                      Voice Rehearsal · Self-Comparison (No Fake Scoring)
                    </span>
                    {recorder.recordingLineId === currentLine.id && (
                      <span className="animate-pulse text-xs font-bold text-[#8F2028] tabular-nums">
                        Recording · {recorder.elapsedSec}s
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {recorder.recordingLineId === currentLine.id ? (
                      <button
                        type="button"
                        onClick={recorder.stopRecording}
                        className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC]"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>Stop Recording</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => recorder.startRecording(currentLine.id)}
                        className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-4 py-2 text-xs font-semibold text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>
                          {recorder.recordings[currentLine.id] ? 'Re-Record My Line' : 'Record My Line'}
                        </span>
                      </button>
                    )}

                    {recorder.recordings[currentLine.id] && (
                      <>
                        <button
                          type="button"
                          onClick={() => recorder.playRecording(currentLine.id)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 border border-[#182D2B] bg-[#182D2B] px-4 py-2 text-xs font-semibold text-[#E5C17B]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Play My Recording</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => recorder.clearRecording(currentLine.id)}
                          aria-label="Delete recording"
                          className="inline-flex min-h-[42px] items-center justify-center border border-[#29231F]/25 bg-white px-3 text-[#29231F]/70 hover:text-[#8F2028]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    {speechCheck.supported && (
                      <button
                        type="button"
                        onClick={() =>
                          speechCheck.listeningLineId === currentLine.id
                            ? speechCheck.stopListening()
                            : speechCheck.startListening(currentLine.id)
                        }
                        className="inline-flex min-h-[42px] items-center gap-1.5 border border-[#8F5B1F]/45 bg-white px-3 py-2 text-xs font-semibold text-[#8F5B1F]"
                      >
                        <span>
                          {speechCheck.listeningLineId === currentLine.id
                            ? 'Stop Preview'
                            : 'Optional Transcript Preview'}
                        </span>
                      </button>
                    )}
                  </div>

                  {speechCheck.transcripts[currentLine.id] && (
                    <div className="border-l-2 border-[#8F5B1F] bg-white/80 px-3 py-2 text-xs text-[#29231F]/85">
                      <span className="font-bold">Best-effort browser transcript (not a tone score): </span>
                      <span className="font-chinese">{speechCheck.transcripts[currentLine.id]}</span>
                    </div>
                  )}

                  {/* Honest Manual Self-Check Checklist */}
                  <div className="flex flex-wrap gap-3 border-t border-[#29231F]/12 pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleSelfCheck(currentLine.id, 'words')}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-medium ${
                        selfChecks[currentLine.id]?.words
                          ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                          : 'border-[#29231F]/20 bg-white text-[#29231F]/80'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>I said every word</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSelfCheck(currentLine.id, 'rhythm')}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-medium ${
                        selfChecks[currentLine.id]?.rhythm
                          ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                          : 'border-[#29231F]/20 bg-white text-[#29231F]/80'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>I compared rhythm &amp; tones</span>
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleMarkPracticedAndAdvance}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#D5A34A] px-6 py-3 text-xs font-bold tracking-[0.14em] text-[#10201E] uppercase hover:bg-[#E5C17B]"
              >
                <span>
                  {activeLineIdx < activeScript.lines.length - 1
                    ? isMyTurn
                      ? 'Mark Turn Practiced & Continue'
                      : 'Continue to Next Line'
                    : 'Finish Rehearsal'}
                </span>
              </button>
            </div>

            {/* Right: Synchronized Original Textbook Script */}
            <div className="space-y-3 border border-[#D5A34A]/45 bg-[#10201E]/84 p-4 shadow-xl backdrop-blur-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5A34A]/25 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold tracking-[0.12em] text-[#E5C17B] uppercase">
                    {activeScript.label} · Your Role:
                  </span>
                  {roleSpeaker ? (
                    <ChineseText
                      zh={roleSpeaker.zh}
                      pinyin={roleSpeaker.pinyin}
                      size="xs"
                      tone="light"
                      align="left"
                    />
                  ) : null}
                </div>
                <SourceBadge kind="original" tone="light" />
              </div>

              <div className="adventure-scroll max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                {activeScript.lines.map((line, i) => {
                  const isMine = line.speakerZh === roleSpeakerZh;
                  const isActive = i === activeLineIdx;
                  const isSeqPlaying = i === speakingSeqIdx;
                  const isDone = practicedLineIds.includes(line.id);
                  return (
                    <button
                      key={line.id}
                      type="button"
                      onClick={() => {
                        setActiveLineIdx(i);
                        if (!isMine) speakMandarin(line.zh, muted);
                      }}
                      className={`w-full border p-3 text-left transition-colors ${
                        isActive || isSeqPlaying
                          ? 'border-[#E5C17B] bg-[#182D2B]/95 shadow-[0_0_16px_rgba(229,193,123,0.14)]'
                          : isMine
                          ? 'border-[#8F2028]/60 bg-[#8F2028]/25'
                          : 'border-[#D5A34A]/20 bg-[#10201E]/65'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
                        <div className="flex items-center gap-2">
                          <ChineseText
                            zh={line.speakerZh}
                            pinyin={line.speakerPinyin}
                            size="xs"
                            tone="light"
                            align="left"
                            zhClassName="text-xs font-bold text-[#E5C17B]"
                          />
                          {isMine && (
                            <span className="bg-[#8F2028] px-1.5 py-0.5 text-[9px] font-bold tracking-[0.08em] text-[#F1E5CC] uppercase">
                              You
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {recorder.recordings[line.id] && (
                            <span className="bg-[#182D2B] px-1.5 py-0.5 text-[9px] text-[#9AD0C2]">
                              Recorded
                            </span>
                          )}
                          {isDone && <Check className="h-3.5 w-3.5 text-[#9AD0C2]" />}
                        </div>
                      </div>
                      <ChineseText
                        zh={line.zh}
                        pinyin={line.pinyin}
                        en={showEnglishHint || !isMine || isDone ? line.en : undefined}
                        size="sm"
                        tone="light"
                        align="left"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {stagePhase === 'done' && activeScript && (
          <div className="animate-stage-in silk-surface mx-auto max-w-3xl space-y-5 border-2 border-[#D5A34A] p-6 text-center shadow-2xl md:p-8">
            <ChineseText
              zh="排练圆满完成！"
              pinyin="Páiliàn yuánmǎn wánchéng!"
              en={`Participation Complete · ${activeScript.label} (${myLines.filter((l) => recorder.recordings[l.id]).length}/${myLines.length} lines recorded)`}
              size="lg"
              tone="dark"
              align="center"
            />
            <p className="mx-auto max-w-xl text-xs leading-relaxed text-[#29231F]/80">
              Note: Completion reflects rehearsal participation and self-comparison — not an automated pronunciation or tone grade. Replay your recordings anytime to check clarity against the model audio.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveLineIdx(0);
                  setStagePhase('stage');
                }}
                className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#F1E5CC] uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Rehearse Again</span>
              </button>
              <button
                type="button"
                onClick={() => setStagePhase('select')}
                className="inline-flex min-h-[42px] items-center gap-2 border border-[#29231F]/30 bg-white px-5 py-2.5 text-xs font-semibold text-[#29231F] uppercase"
              >
                <span>Choose Another Script</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

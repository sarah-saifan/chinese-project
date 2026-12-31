import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Ear,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import {
  ListeningPrompt,
  REALISTIC_ASSETS,
  buildShuffledListeningOptions,
  computeStars,
} from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import {
  SpeechVoiceStatus,
  getChineseSpeechStatus,
  playChime,
  speakMandarinWithEvents,
  stopSpeech,
} from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface ListeningDetectiveGameProps {
  prompts: ListeningPrompt[];
  lessonId?: LessonId;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

type DetectiveMode = 'challenge' | 'study';

export const ListeningDetectiveGame: React.FC<ListeningDetectiveGameProps> = ({
  prompts,
  lessonId = 'lesson-5',
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const [mode, setMode] = useState<DetectiveMode>('challenge');
  const [idx, setIdx] = useState(0);
  const [shuffledOptionsList, setShuffledOptionsList] = useState<
    ListeningPrompt['options'][]
  >(() => buildShuffledListeningOptions(prompts));
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [isPlayingWave, setIsPlayingWave] = useState(false);
  const [activePlaybackRate, setActivePlaybackRate] = useState<number | null>(null);
  const [studyShowTranscript, setStudyShowTranscript] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [speechStatus, setSpeechStatus] = useState<SpeechVoiceStatus>(() =>
    getChineseSpeechStatus()
  );

  const stopActiveSpeechRef = useRef<(() => void) | null>(null);
  const recordedMistakeIdsRef = useRef<Set<string>>(new Set());
  const completedRunRef = useRef(false);

  const stopAudioPlayback = useCallback(() => {
    stopActiveSpeechRef.current?.();
    stopActiveSpeechRef.current = null;
    stopSpeech();
    setIsPlayingWave(false);
    setActivePlaybackRate(null);
  }, []);

  const resetSession = useCallback(
    (nextMode?: DetectiveMode) => {
      stopAudioPlayback();
      if (nextMode) {
        setMode(nextMode);
      }
      setIdx(0);
      setPendingId(null);
      setSubmittedId(null);
      setHintLevel(0);
      setScore(0);
      setDone(false);
      setStudyShowTranscript(false);
      setAudioNotice(null);
      recordedMistakeIdsRef.current.clear();
      completedRunRef.current = false;
      setShuffledOptionsList(buildShuffledListeningOptions(prompts));
    },
    [prompts, stopAudioPlayback]
  );

  // Reset full session state when lesson or prompt list changes
  useEffect(() => {
    resetSession();
  }, [lessonId, prompts, resetSession]);

  // Keep speech synthesis voice availability updated cleanly
  useEffect(() => {
    setSpeechStatus(getChineseSpeechStatus());
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const handleVoicesChanged = () => {
      setSpeechStatus(getChineseSpeechStatus());
    };
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
      return () => {
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }
    return undefined;
  }, []);

  // Stop active playback immediately if muted changes to true
  useEffect(() => {
    if (muted) {
      stopAudioPlayback();
    }
  }, [muted, stopAudioPlayback]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      stopActiveSpeechRef.current?.();
      stopActiveSpeechRef.current = null;
      stopSpeech();
    };
  }, []);

  const current = prompts[idx];
  const displayedOptions = shuffledOptionsList[idx] ?? current?.options ?? [];
  const isSubmitted = submittedId !== null;
  const isRight =
    isSubmitted && current !== undefined && submittedId === current.correctOptionId;
  const correctOption = current
    ? current.options.find((o) => o.id === current.correctOptionId) ?? null
    : null;

  const isL6 = current?.id.startsWith('l6-') || lessonId === 'lesson-6';
  const sceneBg = isL6
    ? REALISTIC_ASSETS.lanternSquareDusk
    : REALISTIC_ASSETS.calendarVeranda;
  const witness = LESSON_WORLDS[isL6 ? 'lesson-6' : 'lesson-5'].characters[1];

  const handlePlay = (rate = 1) => {
    if (!current) return;
    stopAudioPlayback();
    setAudioNotice(null);

    const cancel = speakMandarinWithEvents(current.audioZh, muted, {
      rate,
      onStart: () => {
        setIsPlayingWave(true);
        setActivePlaybackRate(rate);
        setAudioNotice(null);
      },
      onEnd: () => {
        setIsPlayingWave(false);
        setActivePlaybackRate(null);
        stopActiveSpeechRef.current = null;
      },
      onError: (_reason, message) => {
        setIsPlayingWave(false);
        setActivePlaybackRate(null);
        stopActiveSpeechRef.current = null;
        setAudioNotice(message);
      },
    });
    stopActiveSpeechRef.current = cancel;
  };

  const handleHint = () => {
    playChime('hint', muted);
    setHintLevel((lvl) => Math.min(2, lvl + 1));
  };

  const handleChooseCard = (optId: string) => {
    if (isSubmitted || !current) return;
    playChime('select', muted);
    setPendingId(optId);
  };

  const handleSubmitAnswer = () => {
    if (!current || !pendingId || submittedId !== null) return;
    setSubmittedId(pendingId);
    const ok = pendingId === current.correctOptionId;
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', muted);
      return;
    }

    playChime('wrong', muted);
    if (
      mode === 'challenge' &&
      onMistake &&
      !recordedMistakeIdsRef.current.has(current.id)
    ) {
      const pickedOpt = displayedOptions.find((o) => o.id === pendingId);
      const rightOpt = displayedOptions.find((o) => o.id === current.correctOptionId);
      if (pickedOpt && rightOpt) {
        recordedMistakeIdsRef.current.add(current.id);
        onMistake({
          lessonId: current.id.startsWith('l6-') ? 'lesson-6' : lessonId,
          activityType: 'listening',
          promptZh: current.transcriptZh,
          promptPinyin: current.transcriptPinyin,
          promptEn: 'Listen to the Mandarin phrase and identify its meaning:',
          yourAnswerZh: pickedOpt.zh,
          yourAnswerPinyin: pickedOpt.pinyin,
          yourAnswerEn: pickedOpt.en,
          correctAnswerZh: rightOpt.zh,
          correctAnswerPinyin: rightOpt.pinyin,
          correctAnswerEn: rightOpt.en,
          retryOptions: displayedOptions.map((o) => ({
            id: o.id,
            zh: o.zh,
            pinyin: o.pinyin,
            en: o.en,
          })),
          correctOptionId: current.correctOptionId,
          explanation: current.explanation,
          audioZh: current.audioZh,
        });
      }
    }
  };

  const handleNext = () => {
    stopAudioPlayback();
    if (idx < prompts.length - 1) {
      setIdx((i) => i + 1);
      setPendingId(null);
      setSubmittedId(null);
      setHintLevel(0);
      setStudyShowTranscript(false);
      setAudioNotice(null);
    } else if (!done) {
      setDone(true);
      if (mode === 'challenge' && !completedRunRef.current) {
        completedRunRef.current = true;
        onComplete(score, prompts.length);
      }
      playChime('seal', muted);
    }
  };

  const handleRestart = () => {
    resetSession();
  };

  const stars = computeStars(score, prompts.length);
  const voiceUnavailableNotice =
    !speechStatus.supported
      ? 'Spoken audio is unavailable in this browser. You can use the scene clues or switch to Study Mode to continue.'
      : speechStatus.voicesLoaded && !speechStatus.hasChineseVoice
      ? 'No Chinese (zh-CN) speech voice was detected in this browser. You can still use the scene clues or switch to Study Mode to continue.'
      : null;
  const activeFallbackBanner = audioNotice || voiceUnavailableNotice;

  const transcriptVisible =
    isSubmitted || (mode === 'study' && studyShowTranscript);

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 bg-[#0E1A18] shadow-2xl">
      {/* Darkened Investigation Backdrop */}
      <div className="relative">
        <img
          src={sceneBg}
          alt="Atmospheric listening investigation scene"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-28"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(14, 26, 24, 0.86) 0%, rgba(14, 26, 24, 0.94) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 md:p-9 space-y-6">
          {/* Header & Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5A34A]/25 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/60 bg-[#8F2028] text-[#E5C17B]">
                <Ear className="h-5 w-5" />
              </span>
              <ChineseText
                zh="听音寻灯"
                pinyin="Tīng yīn xún dēng"
                en="Listening Investigation"
                size="lg"
                tone="light"
                align="left"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className="flex items-center border border-[#D5A34A]/40 bg-[#10201E]/90 p-0.5"
                role="group"
                aria-label="Listening mode"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (mode !== 'challenge') {
                      playChime('select', muted);
                      resetSession('challenge');
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    mode === 'challenge'
                      ? 'bg-[#8F2028] text-[#F1E5CC]'
                      : 'text-[#E5C17B]/75 hover:text-[#F1E5CC]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Challenge</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mode !== 'study') {
                      playChime('select', muted);
                      resetSession('study');
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    mode === 'study'
                      ? 'bg-[#182D2B] text-[#E5C17B]'
                      : 'text-[#E5C17B]/75 hover:text-[#F1E5CC]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Study</span>
                </button>
              </div>

              <span className="border border-[#D5A34A]/40 bg-[#182D2B]/80 px-3.5 py-1.5 text-xs font-semibold text-[#E5C17B] tabular-nums">
                Case {Math.min(idx + 1, Math.max(1, prompts.length))} / {prompts.length} ·{' '}
                {mode === 'challenge' ? `Solved ${score}` : 'Practice'}
              </span>
            </div>
          </div>

          {!done && current ? (
            <div className="space-y-6">
              {mode === 'study' && (
                <div className="border-l-2 border-[#D5A34A] bg-[#182D2B]/70 px-4 py-2.5 text-xs text-[#F1E5CC]/85">
                  <strong className="text-[#E5C17B]">Study Mode:</strong> Character clues and
                  transcript previews are enabled for practice (scores are not saved in Study Mode).
                </div>
              )}

              {/* Witness & Sound-Wave Lantern */}
              <div className="grid gap-5 border border-[#D5A34A]/40 bg-[#10201E]/85 p-5 backdrop-blur-sm md:grid-cols-[auto_1fr_auto] md:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="animate-char-idle h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A]/80 bg-[#182D2B]">
                    <img
                      src={witness.portraitUrl}
                      alt={witness.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="md:hidden">
                    <ChineseText
                      zh={witness.zh}
                      pinyin={witness.pinyin}
                      en="Spoken Clue"
                      size="xs"
                      tone="light"
                      align="left"
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center gap-3 text-center">
                  {/* Oscillating Sound Wave Bars tied strictly to utterance lifecycle */}
                  <div
                    className="flex h-8 items-center justify-center gap-1.5"
                    aria-hidden="true"
                  >
                    {[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45].map((h, i) => (
                      <span
                        key={i}
                        className={`w-1.5 rounded-full bg-[#E5C17B] transition-all ${
                          isPlayingWave ? 'animate-wave' : 'opacity-35'
                        }`}
                        style={{
                          height: `${Math.round(h * 28)}px`,
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => handlePlay(1)}
                      className={`inline-flex items-center gap-2.5 border px-6 py-3 text-xs font-semibold tracking-[0.14em] transition-transform hover:scale-105 ${
                        isPlayingWave && activePlaybackRate === 1
                          ? 'border-[#F1E5CC] bg-[#A92831] text-[#F1E5CC]'
                          : 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                      }`}
                    >
                      <Volume2 className="h-4 w-4 text-[#E5C17B]" />
                      <span>
                        {isPlayingWave && activePlaybackRate === 1
                          ? 'Playing Clue…'
                          : 'Play Spoken Clue'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePlay(0.72)}
                      className={`border px-4 py-3 text-xs transition-colors ${
                        isPlayingWave && activePlaybackRate === 0.72
                          ? 'border-[#E5C17B] bg-[#8F2028]/80 text-[#F1E5CC]'
                          : 'border-[#D5A34A]/45 bg-[#182D2B]/90 text-[#E5C17B] hover:border-[#E5C17B]'
                      }`}
                    >
                      {isPlayingWave && activePlaybackRate === 0.72
                        ? 'Playing Slow…'
                        : 'Slow (0.7×)'}
                    </button>

                    {isPlayingWave && (
                      <button
                        type="button"
                        onClick={stopAudioPlayback}
                        aria-label="Stop spoken audio"
                        className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 bg-[#10201E] px-3.5 py-3 text-xs text-[#F1E5CC]/85 hover:border-[#E5C17B]"
                      >
                        <Square className="h-3 w-3 fill-current text-[#E5C17B]" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>

                  {activeFallbackBanner && (
                    <div
                      role="status"
                      className="flex max-w-md items-start gap-2 border border-[#D5A34A]/45 bg-[#182D2B]/85 px-3.5 py-2 text-left text-[11px] leading-relaxed text-[#F1E5CC]/90"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                      <span>{activeFallbackBanner}</span>
                    </div>
                  )}

                  {/* Transcript Section: locked in Challenge Mode until submission */}
                  {!isSubmitted ? (
                    mode === 'challenge' ? (
                      <div className="inline-flex items-center gap-1.5 text-[11px] text-[#E5C17B]/70">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Transcript unlocks after you submit your answer</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setStudyShowTranscript((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-[11px] text-[#E5C17B]/85 underline-offset-4 hover:underline"
                        >
                          {studyShowTranscript ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide Transcript</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Preview Transcript (Study Mode)</span>
                            </>
                          )}
                        </button>
                        {transcriptVisible && (
                          <div className="mt-1 w-full border-t border-[#D5A34A]/25 pt-3">
                            <ChineseText
                              zh={current.transcriptZh}
                              pinyin={current.transcriptPinyin}
                              en={current.english}
                              size="md"
                              tone="light"
                              align="center"
                            />
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="mt-1 w-full border-t border-[#D5A34A]/25 pt-3">
                      <p className="mb-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#E5C17B]/80 uppercase">
                        Full Audio Transcript
                      </p>
                      <ChineseText
                        zh={current.transcriptZh}
                        pinyin={current.transcriptPinyin}
                        en={current.english}
                        size="md"
                        tone="light"
                        align="center"
                      />
                    </div>
                  )}
                </div>

                <div className="hidden md:block text-right">
                  <ChineseText
                    zh={witness.zh}
                    pinyin={witness.pinyin}
                    en="Voice Clue"
                    size="xs"
                    tone="light"
                    align="right"
                    pinyinClassName="text-[10px] text-[#E5C17B]"
                  />
                  <p className="mt-1 text-[9px] text-[#F1E5CC]/55">
                    {speechStatus.voiceLang
                      ? `Voice: ${speechStatus.voiceLang}`
                      : 'Browser zh-CN voice'}
                  </p>
                </div>
              </div>

              {!isSubmitted && (
                <HintPlaque
                  buttonLabel={hintLevel === 0 ? 'Scene Clue' : 'Sound Clue'}
                  hintLevel={hintLevel}
                  maxHints={2}
                  onRequestHint={handleHint}
                >
                  <div className="space-y-1.5">
                    <p>
                      <strong>Context:</strong> {current.contextHint}
                    </p>
                    {hintLevel >= 2 && (
                      <p>
                        <strong>Listen for:</strong> {current.keywordHint}
                      </p>
                    )}
                  </div>
                </HintPlaque>
              )}

              {/* Evidence Board Cards */}
              <div className="grid gap-4 md:grid-cols-3">
                {displayedOptions.map((opt, optIdx) => {
                  const isSelected = pendingId === opt.id && !isSubmitted;
                  const wasPicked = submittedId === opt.id;
                  const isCorrectOpt = opt.id === current.correctOptionId;
                  const isRevealMatch = isSubmitted && isCorrectOpt;
                  const isRevealWrongPick = isSubmitted && wasPicked && !isCorrectOpt;

                  let cls =
                    'border-[#D5A34A]/45 bg-[#F1E5CC] text-[#29231F] hover:-translate-y-1 hover:border-[#E5C17B] hover:shadow-[0_12px_26px_rgba(0,0,0,0.5)]';
                  if (isSelected) {
                    cls =
                      'border-2 border-[#E5C17B] bg-[#FFF8E8] text-[#29231F] -translate-y-1 shadow-[0_0_24px_rgba(213,163,74,0.4)]';
                  } else if (isRevealMatch) {
                    cls =
                      'border-2 border-[#E5C17B] bg-[#182D2B] text-[#F1E5CC] shadow-[0_0_24px_rgba(213,163,74,0.35)]';
                  } else if (isRevealWrongPick) {
                    cls = 'border-2 border-[#A92831] bg-[#8F2028]/35 text-[#F1E5CC]';
                  } else if (isSubmitted) {
                    cls = 'border-[#D5A34A]/20 bg-[#F1E5CC]/45 opacity-60 text-[#29231F]';
                  }

                  const cardLabel = `Evidence ${String.fromCharCode(65 + optIdx)}`;
                  const lightTextTone = isRevealMatch || isRevealWrongPick;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isSubmitted}
                      aria-pressed={isSelected || wasPicked}
                      onClick={() => handleChooseCard(opt.id)}
                      className={`relative flex flex-col items-start gap-3 border p-5 text-left transition-all ${cls}`}
                    >
                      {/* Evidence pin dot */}
                      <span
                        className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border border-[#E5C17B] bg-[#8F2028] shadow"
                        aria-hidden="true"
                      />

                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold tracking-[0.16em] opacity-70 uppercase">
                          {cardLabel}
                        </span>

                        {isSelected && (
                          <span className="inline-flex items-center gap-1 bg-[#8F2028] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#F1E5CC] uppercase">
                            <Check className="h-3 w-3 text-[#E5C17B]" />
                            <span>Selected</span>
                          </span>
                        )}
                        {isRevealMatch && (
                          <span className="inline-flex items-center gap-1 bg-[#D5A34A] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#10201E] uppercase">
                            <Check className="h-3 w-3" />
                            <span>Correct</span>
                          </span>
                        )}
                        {isRevealWrongPick && (
                          <span className="inline-flex items-center gap-1 bg-[#8F2028] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#F1E5CC] uppercase">
                            <X className="h-3 w-3" />
                            <span>Your Pick</span>
                          </span>
                        )}
                      </div>

                      {opt.vocabId && (
                        <VocabIllustration id={opt.vocabId} accent={accent} />
                      )}

                      {isSubmitted ? (
                        <ChineseText
                          zh={opt.zh}
                          pinyin={opt.pinyin}
                          en={opt.en}
                          size="sm"
                          tone={lightTextTone ? 'light' : 'dark'}
                          align="left"
                        />
                      ) : mode === 'study' ? (
                        <ChineseText
                          zh={opt.zh}
                          pinyin={opt.pinyin}
                          en={opt.en}
                          size="sm"
                          tone="dark"
                          align="left"
                        />
                      ) : (
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[#29231F]">{opt.en}</p>
                          <p className="text-[11px] text-[#29231F]/60">
                            Listen &amp; match the spoken clue
                          </p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Submit Action Bar (Step 4) OR Post-Submission Feedback (Steps 5 & 6) */}
              {!isSubmitted ? (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D5A34A]/25 pt-5">
                  <p className="text-xs text-[#F1E5CC]/78">
                    {pendingId
                      ? 'Evidence selected — submit your answer to verify what you heard.'
                      : 'Listen to the spoken clue, then select one of the three evidence cards.'}
                  </p>
                  <button
                    type="button"
                    disabled={!pendingId}
                    onClick={handleSubmitAnswer}
                    className="inline-flex shrink-0 items-center gap-2 border border-[#E5C17B]/80 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                  >
                    <span>Submit Evidence</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </div>
              ) : (
                <div className="silk-surface flex flex-col justify-between gap-5 border border-[#D5A34A] p-5 md:flex-row md:items-center">
                  <div className="space-y-2.5">
                    <p
                      className={`text-sm font-semibold ${
                        isRight ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {isRight
                        ? 'Case solved — exact match!'
                        : mode === 'challenge'
                        ? 'Not a match — saved to Mistake Scroll.'
                        : 'Not a match — review the vocabulary below.'}
                    </p>

                    {correctOption && (
                      <div className="border-l-2 border-[#D5A34A] bg-white/70 px-3.5 py-2.5">
                        <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#8F5B1F] uppercase">
                          Correct Vocabulary
                        </p>
                        <ChineseText
                          zh={correctOption.zh}
                          pinyin={correctOption.pinyin}
                          en={correctOption.en}
                          size="md"
                          tone="dark"
                          align="left"
                        />
                      </div>
                    )}

                    <p className="text-xs leading-relaxed text-[#29231F]/85">
                      {current.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex shrink-0 items-center gap-2 self-start bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap md:self-center"
                  >
                    <span>{idx < prompts.length - 1 ? 'Next Case' : 'Close Casebook'}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="silk-surface flex flex-col items-center space-y-4 py-10 text-center">
              <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#182D2B] bg-[#182D2B] text-[#E5C17B]">
                <ChineseText
                  zh="听"
                  pinyin="tīng"
                  size="seal"
                  tone="light"
                  align="center"
                  zhClassName="text-2xl leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]"
                />
              </div>
              {mode === 'challenge' && <StarRow stars={stars} size="lg" />}
              <ChineseText
                zh="寻灯完成！"
                pinyin="Xún dēng wánchéng!"
                en={
                  mode === 'challenge'
                    ? `Solved ${score} / ${prompts.length} audio investigations`
                    : `Practiced ${prompts.length} cases in Study Mode (unscored)`
                }
                size="lg"
                tone="dark"
                align="center"
              />
              <div className="flex flex-wrap items-center justify-center gap-3">
                {mode === 'study' && (
                  <button
                    type="button"
                    onClick={() => resetSession('challenge')}
                    className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#E5C17B]" />
                    <span>Switch to Challenge Mode</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Investigate Again</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

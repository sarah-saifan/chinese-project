import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';

interface DialogueRoleplayGameProps {
  lesson: LessonWorldConfig;
  muted: boolean;
}

type StageMode = 'story' | 'voice';

export const DialogueRoleplayGame: React.FC<DialogueRoleplayGameProps> = ({
  lesson,
  muted,
}) => {
  const [mode, setMode] = useState<StageMode>('story');

  // Interactive Story Roleplay State
  const [turnIdx, setTurnIdx] = useState(0);
  const [pickedChoiceIdx, setPickedChoiceIdx] = useState<number | null>(null);
  const [storyDone, setStoryDone] = useState(false);
  const [reaction, setReaction] = useState<'idle' | 'happy' | 'thinking'>('idle');
  const [transcript, setTranscript] = useState<
    { speakerKey: 'a' | 'b'; zh: string; pinyin: string; en: string }[]
  >([]);

  // Voice Self-Practice State
  const [role, setRole] = useState<'a' | 'b'>('a');
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<Record<string, string>>({});
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setTurnIdx(0);
    setPickedChoiceIdx(null);
    setStoryDone(false);
    setReaction('idle');
    setTranscript([]);
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      Object.values(recordings).forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [charA, charB] = lesson.characters;
  const turns = lesson.interactiveTurns;
  const currentTurn = turns[turnIdx];
  const pickedChoice =
    pickedChoiceIdx !== null && currentTurn
      ? currentTurn.choices[pickedChoiceIdx] ?? null
      : null;
  const isPickedCorrect = Boolean(pickedChoice?.correct);

  const handlePickStoryOption = (choiceIdx: number) => {
    if (pickedChoiceIdx !== null || !currentTurn) return;
    const choice = currentTurn.choices[choiceIdx];
    if (!choice) return;
    setPickedChoiceIdx(choiceIdx);
    const ok = choice.correct;
    setReaction(ok ? 'happy' : 'thinking');
    playChime(ok ? 'correct' : 'wrong', muted);
    speakMandarin(ok ? choice.npcReplyZh : choice.zh, muted);

    if (ok) {
      setTranscript((prev) => [
        ...prev,
        {
          speakerKey: 'b',
          zh: currentTurn.zh,
          pinyin: currentTurn.pinyin,
          en: currentTurn.en,
        },
        {
          speakerKey: 'a',
          zh: choice.zh,
          pinyin: choice.pinyin,
          en: choice.en,
        },
        {
          speakerKey: 'b',
          zh: choice.npcReplyZh,
          pinyin: choice.npcReplyPinyin,
          en: choice.npcReplyEn,
        },
      ]);
    }
  };

  const handleAdvanceStory = () => {
    if (turnIdx < turns.length - 1) {
      setTurnIdx((i) => i + 1);
      setPickedChoiceIdx(null);
      setReaction('idle');
    } else {
      setStoryDone(true);
      playChime('seal', muted);
    }
  };

  const handleRestartStory = () => {
    setTurnIdx(0);
    setPickedChoiceIdx(null);
    setStoryDone(false);
    setReaction('idle');
    setTranscript([]);
  };

  const handleReplayConversation = () => {
    if (transcript.length === 0) return;
    speakMandarin(transcript.map((l) => l.zh).join(' '), muted);
  };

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
      setMicError('Could not access microphone. Please allow microphone permission to record your voice.');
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

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 bg-[#10201E] shadow-2xl">
      {/* Theatrical Two-Character Stage Backdrop */}
      <div className="relative min-h-[210px] overflow-hidden">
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
              'linear-gradient(180deg, rgba(16, 32, 30, 0.58) 0%, rgba(16, 32, 30, 0.92) 100%)',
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setMode('story');
                }}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  mode === 'story'
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/40 bg-[#10201E]/80 text-[#E5C17B]'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Story Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setMode('voice');
                }}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  mode === 'voice'
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/40 bg-[#10201E]/80 text-[#E5C17B]'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Voice Practice</span>
              </button>
            </div>
          </div>

          {/* Two Living Character Portraits */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            {[charA, charB].map((ch, idx) => {
              const isHost = idx === 1;
              const ringCls =
                mode === 'story' && isHost && reaction === 'happy'
                  ? 'border-[#E5C17B] shadow-[0_0_24px_rgba(213,163,74,0.65)]'
                  : mode === 'story' && isHost && reaction === 'thinking'
                  ? 'border-[#B96842] shadow-[0_0_20px_rgba(185,104,66,0.5)]'
                  : 'border-[#D5A34A]/65';
              return (
                <div
                  key={ch.key}
                  className="flex items-center gap-3.5 border border-[#D5A34A]/30 bg-[#10201E]/75 p-3 backdrop-blur-sm"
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
                  <div className="min-w-0">
                    <ChineseText
                      zh={ch.zh}
                      pinyin={ch.pinyin}
                      en={ch.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-sm font-bold leading-none"
                      pinyinClassName="text-[10px] text-[#E5C17B]"
                      enClassName="text-[10px] text-[#F1E5CC]/72 truncate"
                    />
                    {mode === 'story' && isHost && reaction !== 'idle' && (
                      <span
                        className={`mt-1 inline-block text-[10px] font-semibold ${
                          reaction === 'happy' ? 'text-[#E5C17B]' : 'text-[#F3DFC8]'
                        }`}
                      >
                        {reaction === 'happy' ? 'Pleased!' : 'Wait — try again'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage Floor Content */}
      <div className="silk-surface p-6 md:p-8 space-y-6">
        {mode === 'story' ? (
          !storyDone && currentTurn ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8F5B1F] font-semibold uppercase tracking-wider">
                <span>
                  Scene Exchange {turnIdx + 1} / {turns.length}
                </span>
                <button
                  type="button"
                  onClick={() => speakMandarin(currentTurn.zh, muted)}
                  className="inline-flex items-center gap-1.5 border border-[#8F2028]/35 bg-white/75 px-3 py-1.5 text-[11px] text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Hear Line</span>
                </button>
              </div>

              {/* Character Speech Bubble */}
              <div className="relative border-l-4 border-[#8F2028] bg-white/80 p-5 shadow-sm">
                <ChineseText
                  zh={currentTurn.zh}
                  pinyin={currentTurn.pinyin}
                  en={currentTurn.en}
                  size="lg"
                  tone="dark"
                  align="left"
                />
              </div>

              {/* Player Response Choices */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#29231F]/65">
                  Choose your natural reply as {charA.en}:
                </p>
                <div className="grid gap-3">
                  {currentTurn.choices.map((choice, cIdx) => {
                    const picked = pickedChoiceIdx === cIdx;
                    const correct = choice.correct;
                    const revealed = pickedChoiceIdx !== null;
                    const isDark = revealed && picked && correct;
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        disabled={revealed}
                        onClick={() => handlePickStoryOption(cIdx)}
                        className={`flex items-center justify-between gap-4 border p-4 text-left transition-all ${
                          isDark
                            ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                            : revealed && picked && !correct
                            ? 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]'
                            : revealed
                            ? 'border-[#29231F]/12 bg-white/40 opacity-60'
                            : 'border-[#29231F]/22 bg-white/75 hover:border-[#8F2028]'
                        }`}
                      >
                        <ChineseText
                          zh={choice.zh}
                          pinyin={choice.pinyin}
                          en={choice.en}
                          size="sm"
                          tone={isDark ? 'light' : 'dark'}
                          align="left"
                        />
                        {isDark && <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {pickedChoice && (
                <div className="space-y-4 border-t border-[#29231F]/15 pt-5">
                  {isPickedCorrect && (
                    <div className="border-l-4 border-[#182D2B] bg-[#182D2B]/8 p-4">
                      <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#182D2B] uppercase">
                        {currentTurn.speakerEn} Replies
                      </p>
                      <ChineseText
                        zh={pickedChoice.npcReplyZh}
                        pinyin={pickedChoice.npcReplyPinyin}
                        en={pickedChoice.npcReplyEn}
                        size="md"
                        tone="dark"
                        align="left"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="max-w-xl text-sm text-[#29231F]">
                      <span
                        className={`mr-2 font-semibold ${
                          isPickedCorrect ? 'text-[#182D2B]' : 'text-[#8F2028]'
                        }`}
                      >
                        {isPickedCorrect ? 'Natural response!' : 'Note:'}
                      </span>
                      {pickedChoice.feedback}
                    </p>
                    {isPickedCorrect ? (
                      <button
                        type="button"
                        onClick={handleAdvanceStory}
                        className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
                      >
                        <span>
                          {turnIdx < turns.length - 1 ? 'Next Exchange' : 'Review Dialogue'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPickedChoiceIdx(null);
                          setReaction('idle');
                        }}
                        className="inline-flex items-center gap-1.5 border border-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Try Another Reply</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/15 pb-4">
                <ChineseText
                  zh="对话完成！"
                  pinyin="Duìhuà wánchéng!"
                  en="Replay your completed conversation"
                  size="lg"
                  tone="dark"
                  align="left"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleReplayConversation}
                    className="inline-flex items-center gap-1.5 bg-[#182D2B] px-4 py-2.5 text-xs font-semibold text-[#F1E5CC] hover:bg-[#29231F]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#E5C17B]" />
                    <span>Replay Full Talk</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartStory}
                    className="inline-flex items-center gap-1.5 border border-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {transcript.map((line, i) => {
                  const sp = line.speakerKey === 'a' ? charA : charB;
                  return (
                    <div
                      key={i}
                      className={`flex items-start gap-3 border p-4 ${
                        line.speakerKey === 'a'
                          ? 'border-[#8F2028]/35 bg-[#F3DFC8]/45'
                          : 'border-[#29231F]/15 bg-white/75'
                      }`}
                    >
                      <ChineseText
                        zh={sp.zh}
                        pinyin={sp.pinyin}
                        size="xs"
                        tone="dark"
                        align="left"
                        zhClassName="text-xs font-bold text-[#8F2028] whitespace-nowrap"
                        pinyinClassName="text-[9px] text-[#8F5B1F] whitespace-nowrap"
                      />
                      <div className="min-w-0 flex-1">
                        <ChineseText
                          zh={line.zh}
                          pinyin={line.pinyin}
                          en={line.en}
                          size="sm"
                          tone="dark"
                          align="left"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* Voice Self-Practice Mode (Preserved MediaRecorder Flow) */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#29231F]/15 pb-4">
              <p className="max-w-xl text-xs leading-relaxed text-[#29231F]/78">
                Pick a role, record your own voice, and compare it against reference speech. (Self-practice only — pronunciation is not automatically graded.)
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

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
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

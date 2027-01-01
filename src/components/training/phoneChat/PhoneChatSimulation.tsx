import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCheck,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  Volume2,
  Wifi,
} from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import {
  buildChatTurnTarget,
  getCanonicalDialogueScripts,
} from '../../../data/trainingWorldContent';
import { validateChatReply } from '../../../data/trainingPinyinIme';
import {
  CanonicalDialogueScript,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { PinyinImeBar } from './PinyinImeBar';

interface ChatMessage {
  id: string;
  sender: 'partner' | 'me';
  speakerZh: string;
  speakerPinyin: string;
  zh: string;
  pinyin: string;
  en: string;
  timeLabel: string;
}

interface PhoneChatPayload {
  scriptId: string;
  lineIdx: number;
  messages: ChatMessage[];
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
  phase: 'select' | 'chat' | 'done';
}

interface PhoneChatSimulationProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  savedSession?: SavedActivitySession<PhoneChatPayload>;
  onSaveSession: (progressLabel: string, payload: PhoneChatPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

function makeChipsFromLine(zh: string, pinyin: string) {
  const cleanZh = zh.replace(/[。？！]/g, '').trim();
  const cleanPy = pinyin.replace(/[.?!]/g, '').trim();
  if (!cleanZh) return [];
  return [
    {
      zh: cleanZh,
      pinyin: cleanPy,
      en: 'Full Phrase',
    },
  ];
}

export const PhoneChatSimulation: React.FC<PhoneChatSimulationProps> = ({
  scope,
  difficulty,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const scripts = useMemo(() => getCanonicalDialogueScripts(scope), [scope]);

  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    savedSession.difficulty === difficulty &&
    scripts.some((s) => s.id === savedSession.payload.scriptId);

  const [scriptId, setScriptId] = useState<string>(() =>
    canRestore ? savedSession.payload.scriptId : scripts[0]?.id ?? ''
  );
  const [phase, setPhase] = useState<'select' | 'chat' | 'done'>(() =>
    canRestore ? savedSession.payload.phase : 'select'
  );
  const [lineIdx, setLineIdx] = useState<number>(() =>
    canRestore ? savedSession.payload.lineIdx : 0
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    canRestore ? savedSession.payload.messages : []
  );
  const [composedZh, setComposedZh] = useState('');
  const [feedback, setFeedback] = useState<{
    tone: 'error' | 'close' | 'ok';
    text: string;
  } | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [typing, setTyping] = useState(false);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const activeScript: CanonicalDialogueScript | undefined =
    scripts.find((s) => s.id === scriptId) ?? scripts[0];

  // Player plays speaker[1] (responds naturally after partner opens!)
  const mySpeaker = activeScript?.speakers[1] ?? activeScript?.speakers[0];
  const mySpeakerZh = mySpeaker?.zh ?? '';
  const partnerSpeaker = activeScript?.speakers[0];
  const currentLine = activeScript?.lines[lineIdx];
  const isMyTurn = Boolean(currentLine && currentLine.speakerZh === mySpeakerZh);
  const target = useMemo(
    () =>
      currentLine && activeScript
        ? buildChatTurnTarget(currentLine, activeScript.lines)
        : null,
    [currentLine, activeScript]
  );

  const myTurnsCount = activeScript
    ? activeScript.lines.filter((l) => l.speakerZh === mySpeakerZh).length
    : 1;
  const maxScore = myTurnsCount * 10;

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, typing]);

  useEffect(() => {
    if (!activeScript || phase === 'done') return;
    onSaveSession(`${activeScript.label} · ${messages.length} msgs`, {
      scriptId: activeScript.id,
      lineIdx,
      messages,
      score,
      hintsUsed,
      review,
      phase,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScript?.id, lineIdx, messages, score, hintsUsed, review, phase]);

  useEffect(() => () => stopSpeech(), []);

  const pushPartnerLinesUntilPlayer = (
    script: CanonicalDialogueScript,
    startIdx: number,
    existingMsgs: ChatMessage[]
  ) => {
    let cursor = startIdx;
    const myZh = script.speakers[1]?.zh ?? script.speakers[0]?.zh ?? '';
    const incoming: ChatMessage[] = [];

    while (cursor < script.lines.length && script.lines[cursor].speakerZh !== myZh) {
      const l = script.lines[cursor];
      incoming.push({
        id: l.id,
        sender: 'partner',
        speakerZh: l.speakerZh,
        speakerPinyin: l.speakerPinyin,
        zh: l.zh,
        pinyin: l.pinyin,
        en: l.en,
        timeLabel: `09:${String(10 + existingMsgs.length + incoming.length).padStart(2, '0')}`,
      });
      cursor += 1;
    }

    if (incoming.length > 0) {
      setTyping(true);
      window.setTimeout(() => {
        setTyping(false);
        setMessages([...existingMsgs, ...incoming]);
        speakMandarin(incoming[incoming.length - 1].zh, muted);
        setLineIdx(cursor);
        if (cursor >= script.lines.length) {
          playChime('seal', muted);
          setPhase('done');
        }
      }, 420);
    } else {
      setMessages(existingMsgs);
      setLineIdx(cursor);
      if (cursor >= script.lines.length) {
        playChime('seal', muted);
        setPhase('done');
      }
    }
  };

  const handleOpenChat = (script: CanonicalDialogueScript) => {
    stopSpeech();
    playChime('enter', muted);
    setScriptId(script.id);
    setComposedZh('');
    setFeedback(null);
    setHintTier(0);
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setMessages([]);
    setPhase('chat');
    pushPartnerLinesUntilPlayer(script, 0, []);
  };

  const handleSubmitText = (textToSubmit: string) => {
    if (!activeScript || !currentLine || !target || typing) return;
    const res = validateChatReply(textToSubmit, target.acceptableAnswers);

    if (res.status === 'empty' || res.status === 'raw-pinyin') {
      playChime('wrong', muted);
      setFeedback({ tone: 'error', text: res.feedback });
      return;
    }

    if (res.status !== 'correct') {
      playChime('wrong', muted);
      setFeedback({ tone: res.status === 'close' ? 'close' : 'error', text: res.feedback });
      setReview((prev) =>
        prev.some((r) => r.id === currentLine.id)
          ? prev
          : [
              ...prev,
              {
                id: currentLine.id,
                label: `${activeScript.label} · Chat Reply`,
                promptEn: target.intentCueEn,
                yourAnswerZh: textToSubmit,
                yourAnswerPinyin: '(composed reply)',
                correctZh: currentLine.zh,
                correctPinyin: currentLine.pinyin,
                correctEn: currentLine.en,
                correct: false,
                explanation: 'Compare your reply with the canonical textbook message above.',
                audioZh: currentLine.zh,
                source: 'original',
              },
            ]
      );
      return;
    }

    playChime('correct', muted);
    const pts = hintTier === 0 ? 10 : hintTier === 1 ? 8 : 6;
    const nextScore = score + pts;
    setScore(nextScore);
    setComposedZh('');
    setFeedback(null);
    setHintTier(0);

    const nextMsg: ChatMessage = {
      id: `${currentLine.id}-me`,
      sender: 'me',
      speakerZh: currentLine.speakerZh,
      speakerPinyin: currentLine.speakerPinyin,
      zh: textToSubmit,
      pinyin: currentLine.pinyin,
      en: currentLine.en,
      timeLabel: `09:${String(10 + messages.length).padStart(2, '0')}`,
    };

    const nextMessages = [...messages, nextMsg];
    const nextReview: ReviewRecord[] = [
      ...review.filter((r) => r.id !== currentLine.id),
      {
        id: currentLine.id,
        label: `${activeScript.label} · Chat Reply`,
        promptEn: target.intentCueEn,
        yourAnswerZh: textToSubmit,
        yourAnswerPinyin: currentLine.pinyin,
        correctZh: currentLine.zh,
        correctPinyin: currentLine.pinyin,
        correctEn: currentLine.en,
        correct: true,
        audioZh: currentLine.zh,
        source: 'original',
      },
    ];
    setReview(nextReview);

    const nextIdx = lineIdx + 1;
    if (nextIdx >= activeScript.lines.length) {
      setMessages(nextMessages);
      playChime('seal', muted);
      setPhase('done');
      onComplete(nextScore, maxScore);
    } else {
      pushPartnerLinesUntilPlayer(activeScript, nextIdx, nextMessages);
    }
  };

  const handleRevealHint = () => {
    playChime('hint', muted);
    setHintsUsed((h) => h + 1);
    setHintTier((t) => (t < 2 ? ((t + 1) as 1 | 2) : 2));
  };

  const stars = score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="手机对话"
        pinyin="Shǒujī duìhuà"
        en="Phone Chat Simulation"
        scope={scope}
        difficulty={difficulty}
        progressText={
          phase === 'chat' && activeScript
            ? `${activeScript.label} · ${score}/${maxScore}`
            : `${scripts.length} Threads`
        }
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={() => setPhase('select')}
        resetLabel="All Chats"
      />

      <div className="relative overflow-hidden">
        {/* Ambient dusk teahouse street backdrop */}
        <img
          src={TRAINING_WORLD_ASSETS.phoneBackdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_68%_45%,rgba(24,45,43,0.45),rgba(11,22,20,0.88)_65%,rgba(8,16,15,0.96)_100%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 p-5 md:p-7">
          {phase === 'select' && (
            <div className="animate-stage-in space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-[0.16em] text-[#E5C17B] uppercase drop-shadow">
                  Choose a Textbook Conversation Thread
                </p>
                <SourceBadge kind="original" tone="light" />
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {scripts.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleOpenChat(sc)}
                    className="group flex flex-col justify-between gap-3 border border-[#D5A34A]/50 bg-[#10201E]/82 p-5 text-left shadow-xl backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#E5C17B] hover:bg-[#182D2B]/90"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-[#8F2028] px-2.5 py-0.5 text-[10px] font-bold text-[#F1E5CC] uppercase">
                        {sc.label}
                      </span>
                      <MessageSquare className="h-4 w-4 text-[#E5C17B] transition-transform group-hover:scale-110" />
                    </div>
                    <ChineseText
                      zh={sc.speakers[0]?.zh ?? ''}
                      pinyin={sc.speakers[0]?.pinyin ?? ''}
                      en={`Chat with ${sc.speakers[0]?.en ?? ''}`}
                      size="md"
                      tone="light"
                      align="left"
                    />
                    <p className="text-xs text-[#F1E5CC]/75">{sc.settingEn}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

        {phase === 'chat' && activeScript && (
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_420px]">
            {/* Left Context & Coaching Panel */}
            <div className="space-y-4">
              <div className="silk-surface space-y-3 border border-[#D5A34A] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#182D2B] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.1em] text-[#E5C17B] uppercase">
                    {activeScript.label}
                  </span>
                  <SourceBadge kind="original" tone="dark" />
                </div>
                <ChineseText
                  zh={activeScript.settingZh}
                  pinyin={activeScript.settingPinyin}
                  en={activeScript.settingEn}
                  size="sm"
                  tone="dark"
                  align="left"
                />
                <p className="text-xs leading-relaxed text-[#29231F]/78">
                  <strong>Composition Rule:</strong> Type Pinyin inside the phone’s IME box and tap the matching Hanzi candidate (every candidate displays its Pinyin directly underneath). Unconverted Latin Pinyin cannot be sent.
                </p>
              </div>

              {isMyTurn && target && (
                <div className="border border-[#D5A34A]/45 bg-[#182D2B]/80 p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold tracking-[0.14em] text-[#E5C17B] uppercase">
                      Your Reply Goal
                    </span>
                    {mySpeaker && (
                      <ChineseText
                        zh={mySpeaker.zh}
                        pinyin={mySpeaker.pinyin}
                        size="xs"
                        tone="light"
                        align="left"
                      />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#F1E5CC]">
                    “{target.intentCueEn}”
                  </p>

                  {hintTier >= 1 && (
                    <div className="space-y-1.5 border-l-2 border-[#E5C17B] bg-[#10201E]/85 px-3 py-2 text-xs text-[#F1E5CC]/90">
                      <strong className="block text-[#E5C17B]">Hint 1 (Opening):</strong>
                      <ChineseText
                        zh={target.hintKeywords}
                        pinyin={target.pinyinGuide}
                        size="xs"
                        tone="light"
                        align="left"
                      />
                    </div>
                  )}
                  {hintTier >= 2 && (
                    <div className="border-l-2 border-[#9AD0C2] bg-[#10201E]/85 px-3 py-2 text-xs text-[#F1E5CC]/90">
                      <strong className="text-[#9AD0C2]">Hint 2 (Pinyin to type into IME):</strong>{' '}
                      {target.pinyinGuide}
                    </div>
                  )}

                  {hintTier < 2 && (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D5A34A]/50 bg-[#10201E] px-3 py-1.5 text-xs font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{hintTier === 0 ? 'Need a Hint?' : 'Show Pinyin Outline'}</span>
                    </button>
                  )}

                  {feedback && (
                    <div
                      className={`border px-3 py-2 text-xs ${
                        feedback.tone === 'close'
                          ? 'border-[#E5C17B] bg-[#D5A34A]/20 text-[#F1E5CC]'
                          : 'border-[#A92831] bg-[#8F2028]/35 text-[#F1E5CC]'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => handleOpenChat(activeScript)}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D5A34A]/35 px-3 py-1.5 text-xs text-[#F1E5CC]/75 hover:border-[#E5C17B]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart Thread</span>
              </button>
            </div>

            {/* Right: Realistic Smartphone Handset Frame */}
            <div className="animate-stage-in mx-auto flex w-full max-w-[420px] flex-col overflow-hidden rounded-[30px] border-[6px] border-[#3A3128] bg-[#0F1817] shadow-[0_28px_70px_rgba(0,0,0,0.68),0_0_0_1px_rgba(229,193,123,0.35)]">
              {/* Status Bar */}
              <div className="flex items-center justify-between bg-[#0B1211] px-5 py-2 text-[10px] font-semibold text-[#F1E5CC]/75">
                <span className="tabular-nums">09:12</span>
                <div className="h-3.5 w-16 rounded-full bg-black/80 ring-1 ring-white/10" aria-hidden="true" />
                <Wifi className="h-3 w-3 text-[#E5C17B]" />
              </div>

              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-[#D5A34A]/25 bg-[#182D2B] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 overflow-hidden rounded-full border border-[#E5C17B]">
                    {partnerSpeaker?.portraitUrl && (
                      <img
                        src={partnerSpeaker.portraitUrl}
                        alt={partnerSpeaker.en}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                  </div>
                  <ChineseText
                    zh={partnerSpeaker?.zh ?? ''}
                    pinyin={partnerSpeaker?.pinyin ?? ''}
                    en="Online"
                    size="xs"
                    tone="light"
                    align="left"
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#E5C17B] uppercase">
                  {difficulty}
                </span>
              </div>

              {/* Scrollable Message Thread */}
              <div className="adventure-scroll flex h-[320px] flex-col gap-3 overflow-y-auto bg-[radial-gradient(circle_at_top,_rgba(24,45,43,0.45),_rgba(11,18,17,0.98))] p-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`animate-stage-in flex flex-col ${
                      msg.sender === 'me' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-md ${
                        msg.sender === 'me'
                          ? 'rounded-tr-sm bg-[#8F2028] text-[#F1E5CC] ring-1 ring-[#E5C17B]/25'
                          : 'rounded-tl-sm border border-[#D5A34A]/35 bg-[#1F3532]/95 text-[#F1E5CC]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <ChineseText
                          zh={msg.zh}
                          pinyin={msg.pinyin}
                          en={difficulty === 'easy' || msg.sender === 'me' ? msg.en : undefined}
                          size="sm"
                          tone="light"
                          align="left"
                        />
                        <button
                          type="button"
                          onClick={() => speakMandarin(msg.zh, muted)}
                          aria-label={`Play ${msg.zh}`}
                          className="mt-0.5 shrink-0 text-[#E5C17B] hover:opacity-80"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 px-1 text-[9px] text-[#F1E5CC]/50 tabular-nums">
                      <span>{msg.timeLabel}</span>
                      {msg.sender === 'me' && <CheckCheck className="h-3 w-3 text-[#9AD0C2]" />}
                    </div>
                  </div>
                ))}

                {typing && (
                  <div
                    className="animate-stage-in flex items-center gap-1.5 self-start rounded-2xl rounded-tl-sm border border-[#D5A34A]/30 bg-[#1F3532] px-4 py-3"
                    aria-label="Partner is typing"
                  >
                    <span
                      className="animate-typing-dot h-2 w-2 rounded-full bg-[#E5C17B]"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="animate-typing-dot h-2 w-2 rounded-full bg-[#E5C17B]"
                      style={{ animationDelay: '160ms' }}
                    />
                    <span
                      className="animate-typing-dot h-2 w-2 rounded-full bg-[#E5C17B]"
                      style={{ animationDelay: '320ms' }}
                    />
                  </div>
                )}

                {isMyTurn && currentLine && target && difficulty === 'easy' && (
                  <div className="mt-auto space-y-1.5 border border-[#E5C17B]/40 bg-[#10201E]/95 p-2.5">
                    <span className="block text-[10px] font-bold text-[#E5C17B] uppercase">
                      Easy Mode · Tap a Hanzi Reply or Type Below
                    </span>
                    <div className="space-y-1.5">
                      {target.fillBlankOptions?.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSubmitText(opt.zh)}
                          className="w-full border border-[#D5A34A]/35 bg-[#182D2B] px-3 py-2 text-left hover:border-[#E5C17B]"
                        >
                          <ChineseText
                            zh={opt.zh}
                            pinyin={opt.pinyin}
                            size="xs"
                            tone="light"
                            align="left"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Active Pinyin→Hanzi IME Composer */}
              <PinyinImeBar
                composedZh={composedZh}
                onChangeComposed={(next) => {
                  setComposedZh(next);
                  setFeedback(null);
                }}
                onSubmit={() => handleSubmitText(composedZh)}
                disabled={!isMyTurn || typing}
                showQuickChips={difficulty === 'standard' && Boolean(currentLine)}
                quickChips={
                  currentLine && difficulty === 'standard'
                    ? makeChipsFromLine(currentLine.zh, currentLine.pinyin)
                    : []
                }
              />
            </div>
          </div>
        )}

        {phase === 'done' && activeScript && (
          <TrainingSessionSummary
            titleZh="消息已达，对话流畅！"
            titlePinyin="Xiāoxi yǐ dá, duìhuà liúchàng!"
            titleEn={`Phone Chat Complete · ${activeScript.label}`}
            score={score}
            maxScore={maxScore}
            stars={stars}
            stats={[
              { label: 'Replies Sent', value: `${myTurnsCount}` },
              { label: 'Hints Used', value: `${hintsUsed}` },
            ]}
            reviewItems={review}
            difficulty={difficulty}
            muted={muted}
            onReplay={() => handleOpenChat(activeScript)}
            onBackToHub={onBackToHub}
            onNextDifficulty={onNextDifficulty}
          />
        )}
        </div>
      </div>
    </div>
  );
};

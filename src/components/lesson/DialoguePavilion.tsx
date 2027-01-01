import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { LessonWorldConfig } from '../../data/lessonWorlds';
import { playChime, speakMandarin, speakSequence, stopSpeech } from '../../utils/audio';
import { AnnotatedProse } from '../AnnotatedProse';
import { ChineseText } from '../ChineseText';
import { SourceBadge } from '../SourceBadge';
import { PracticeMistake } from '../../data/adventureState';
import { TextbookTextsReader } from './TextbookArchiveSection';

interface DialoguePavilionProps {
  lesson: LessonWorldConfig;
  muted: boolean;
  onZoneComplete?: () => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
  onGoGrammar: () => void;
}

export const DialoguePavilion: React.FC<DialoguePavilionProps> = ({
  lesson,
  muted,
  onZoneComplete,
  onMistake,
  onGoGrammar,
}) => {
  const isLesson6 = lesson.id === 'lesson-6';
  const [mode, setMode] = useState<'textbook' | 'listen' | 'practice'>('textbook');
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const cancelSeqRef = useRef<(() => void) | null>(null);

  // Interactive practice turn state
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveLineIdx(null);
    setTurnIndex(0);
    setSelectedChoiceIdx(null);
    return () => {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
    };
  }, [lesson.id]);

  const [charA, charB] = lesson.characters;

  const activeSpeakerKey =
    activeLineIdx !== null && lesson.fullDialogue[activeLineIdx]
      ? lesson.fullDialogue[activeLineIdx].speakerKey
      : null;

  const handleTogglePlayAll = () => {
    if (activeLineIdx !== null) {
      if (cancelSeqRef.current) cancelSeqRef.current();
      stopSpeech();
      setActiveLineIdx(null);
      return;
    }
    const cancel = speakSequence(
      lesson.fullDialogue.map((l) => l.zh),
      muted,
      (idx) => {
        setActiveLineIdx(idx);
        if (idx === null) {
          onZoneComplete?.();
        }
      }
    );
    cancelSeqRef.current = cancel || null;
  };

  const handlePlayLine = (idx: number, zh: string) => {
    if (cancelSeqRef.current) cancelSeqRef.current();
    setActiveLineIdx(idx);
    speakMandarin(zh, muted);
    if (idx === lesson.fullDialogue.length - 1) {
      onZoneComplete?.();
    }
  };

  const currentTurn = lesson.interactiveTurns[turnIndex];
  const chosenReply =
    selectedChoiceIdx !== null && currentTurn
      ? currentTurn.choices[selectedChoiceIdx]
      : null;

  const handleSelectChoice = (idx: number) => {
    if (!currentTurn || selectedChoiceIdx !== null) return;
    setSelectedChoiceIdx(idx);
    const choice = currentTurn.choices[idx];
    playChime(choice.correct ? 'correct' : 'wrong', muted);
    speakMandarin(choice.npcReplyZh, muted);
    if (turnIndex === lesson.interactiveTurns.length - 1) {
      onZoneComplete?.();
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Mode Switch + Play All Control */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#D5A34A]/30 pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
            {lesson.numberLabel} · Two-Character Scene
          </p>
          <div className="mt-2">
            <ChineseText
              as="h2"
              zh={isLesson6 ? '茶楼驿站' : '对话亭'}
              pinyin={isLesson6 ? 'Chálóu yìzhàn' : 'Duìhuà tíng'}
              en={isLesson6 ? 'Dialogue Teahouse' : 'Dialogue Pavilion'}
              size="xl"
              tone="light"
              align="left"
              zhClassName="text-3xl md:text-4xl leading-none"
              pinyinClassName="text-sm text-[#E5C17B] mt-1"
              enClassName="font-display text-sm tracking-[0.12em] text-[#F1E5CC]/80 mt-0.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 border border-[#D5A34A]/35 bg-[#10201E]/80 p-1">
            <button
              type="button"
              onClick={() => {
                if (cancelSeqRef.current) cancelSeqRef.current();
                stopSpeech();
                setActiveLineIdx(null);
                setMode('textbook');
                playChime('select', muted);
              }}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'textbook'
                  ? 'bg-[#182D2B] text-[#E5C17B] border border-[#E5C17B]/50'
                  : 'text-[#F1E5CC]/75 hover:text-[#F1E5CC]'
              }`}
            >
              Original Textbook (Texts 1–3)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('listen');
                playChime('select', muted);
              }}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'listen'
                  ? 'bg-[#8F2028] text-[#F1E5CC]'
                  : 'text-[#F1E5CC]/75 hover:text-[#F1E5CC]'
              }`}
            >
              Story Adaptation · Listen
            </button>
            <button
              type="button"
              onClick={() => {
                if (cancelSeqRef.current) cancelSeqRef.current();
                setActiveLineIdx(null);
                setMode('practice');
                playChime('select', muted);
              }}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'practice'
                  ? 'bg-[#8F2028] text-[#F1E5CC]'
                  : 'text-[#F1E5CC]/75 hover:text-[#F1E5CC]'
              }`}
            >
              Respond in Scene
            </button>
          </div>

          {mode === 'listen' && (
            <button
              type="button"
              onClick={handleTogglePlayAll}
              className="inline-flex items-center gap-2 border border-[#E5C17B]/80 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap"
            >
              {activeLineIdx !== null ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Stop Playback</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Play All Dialogue</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ORIGINAL TEXTBOOK DIALOGUES (Texts 1–3) */}
      {mode === 'textbook' && (
        <TextbookTextsReader
          lessonId={lesson.id}
          muted={muted}
          onZoneComplete={onZoneComplete}
          onMistake={onMistake}
        />
      )}

      {/* Story Adaptation Badge & Two Illustrated Characters Stage */}
      {mode !== 'textbook' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SourceBadge
            kind="additional"
            tone="light"
            label="Additional Learning Support · Story Adaptation Scene"
          />
        </div>
      )}

      {mode !== 'textbook' && (
      <div className="grid grid-cols-2 gap-4 sm:gap-6">
        {[charA, charB].map((ch) => {
          const isSpeaking = activeSpeakerKey === ch.key;
          return (
            <div
              key={ch.key}
              className={`flex items-center gap-4 border p-4 transition-[border-color,background-color,box-shadow] duration-200 ${
                isSpeaking
                  ? 'border-[#E5C17B] bg-[#10201E]/94 shadow-[0_0_24px_rgba(213,163,74,0.28)]'
                  : 'border-[#D5A34A]/30 bg-[#10201E]/86'
              }`}
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-[#D5A34A]/65 bg-[#182D2B] sm:h-20 sm:w-20">
                <img
                  src={ch.portraitUrl}
                  alt={`${ch.en} (${ch.zh}, ${ch.pinyin})`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <ChineseText
                  zh={ch.zh}
                  pinyin={ch.pinyin}
                  en={ch.en}
                  size="sm"
                  tone="light"
                  align="left"
                  zhClassName="text-base sm:text-lg leading-none"
                  pinyinClassName="text-[11px] text-[#E5C17B]"
                  enClassName="text-xs text-[#F1E5CC]/78"
                />
                <p className="mt-0.5 hidden text-[11px] text-[#F1E5CC]/55 sm:block">
                  {ch.role}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* LISTEN & READ SCRIPT BUBBLES */}
      {mode === 'listen' && (
        <div className="space-y-4">
          {lesson.fullDialogue.map((line, idx) => {
            const isA = line.speakerKey === 'a';
            const speaker = isA ? charA : charB;
            const isActive = activeLineIdx === idx;

            return (
              <div
                key={line.id}
                className={`flex ${isA ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`flex w-full max-w-2xl items-start gap-4 border p-5 transition-[border-color,background-color,box-shadow] duration-200 md:p-6 ${
                    isActive
                      ? 'border-[#E5C17B] bg-[#F1E5CC] shadow-[0_14px_34px_rgba(0,0,0,0.55),0_0_22px_rgba(213,163,74,0.28)]'
                      : isA
                      ? 'border-[#D5A34A]/45 bg-[#F1E5CC]/94'
                      : 'border-[#D5A34A]/45 bg-[#EDE0C6]/94'
                  }`}
                >
                  <div className="hidden h-12 w-12 shrink-0 overflow-hidden border border-[#D5A34A]/70 bg-[#182D2B] sm:block">
                    <img
                      src={speaker.portraitUrl}
                      alt={speaker.en}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <ChineseText
                      zh={speaker.zh}
                      pinyin={speaker.pinyin}
                      en={speaker.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-xs font-semibold text-[#8F2028]"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-[10px] text-[#29231F]/60"
                      className="mb-2"
                    />
                    <ChineseText
                      zh={line.zh}
                      pinyin={line.pinyin}
                      en={line.en}
                      size="lg"
                      tone="dark"
                      align="left"
                      pinyinClassName="text-[#8F5B1F] font-medium"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayLine(idx, line.zh)}
                    aria-label={`Play line ${idx + 1}: ${line.zh}`}
                    className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
                      isActive
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#8F2028]/35 bg-white/60 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INTERACTIVE RESPOND MODE */}
      {mode === 'practice' && currentTurn && (
        <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-6 md:p-9 space-y-7">
          <div className="flex items-center justify-between border-b border-[#29231F]/15 pb-4">
            <span className="text-xs font-semibold text-[#8F2028] tabular-nums">
              Interactive Turn {turnIndex + 1} of {lesson.interactiveTurns.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setTurnIndex(0);
                setSelectedChoiceIdx(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#29231F]/70 hover:text-[#8F2028]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
          </div>

          <div className="flex items-start gap-4">
            <div className="hidden h-14 w-14 shrink-0 overflow-hidden border border-[#D5A34A]/70 sm:block">
              <img
                src={turnIndex % 2 === 0 ? charA.portraitUrl : charB.portraitUrl}
                alt={currentTurn.speakerEn}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="flex-1 space-y-2">
              <ChineseText
                zh={currentTurn.speakerZh}
                pinyin={currentTurn.speakerPinyin}
                en={currentTurn.speakerEn}
                size="xs"
                tone="dark"
                align="left"
                zhClassName="text-sm text-[#8F2028]"
              />
              <ChineseText
                zh={currentTurn.zh}
                pinyin={currentTurn.pinyin}
                en={currentTurn.en}
                size="xl"
                tone="dark"
                align="left"
                pinyinClassName="text-[#8F5B1F]"
              />
            </div>
            <button
              type="button"
              onClick={() => speakMandarin(currentTurn.zh, muted)}
              aria-label="Listen to line"
              className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#8F2028]/35 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {currentTurn.choices.map((choice, idx) => {
              const selected = selectedChoiceIdx === idx;
              const disabled = selectedChoiceIdx !== null;
              const isDarkBg = selected && choice.correct;

              let cls =
                'border-[#29231F]/20 bg-white/60 hover:border-[#8F2028] hover:bg-white/90 text-[#29231F]';
              if (isDarkBg) cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
              else if (selected && !choice.correct)
                cls = 'border-[#8F2028] bg-[#8F2028]/12 text-[#29231F]';
              else if (disabled && choice.correct)
                cls = 'border-[#182D2B]/45 bg-[#182D2B]/10 text-[#29231F]';
              else if (disabled)
                cls = 'border-[#29231F]/10 bg-white/35 opacity-60 text-[#29231F]';

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChoice(idx)}
                  className={`flex items-start justify-between gap-3 border p-5 text-left transition-colors ${cls}`}
                >
                  <ChineseText
                    zh={choice.zh}
                    pinyin={choice.pinyin}
                    en={choice.en}
                    size="md"
                    tone={isDarkBg ? 'light' : 'dark'}
                    align="left"
                  />
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      speakMandarin(choice.zh, muted);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        speakMandarin(choice.zh, muted);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Listen to ${choice.zh}`}
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border ${
                      isDarkBg
                        ? 'border-[#D5A34A]/50 text-[#E5C17B]'
                        : 'border-[#29231F]/20 text-[#8F2028]'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          {chosenReply && (
            <div className="space-y-4 border-t border-[#29231F]/15 pt-5">
              <p className="text-sm text-[#29231F]">
                <span
                  className={`mr-2 font-semibold ${
                    chosenReply.correct ? 'text-[#182D2B]' : 'text-[#8F2028]'
                  }`}
                >
                  {chosenReply.correct ? 'Well spoken —' : 'Language note —'}
                </span>
                <AnnotatedProse text={chosenReply.feedback} tone="dark" />
              </p>

              <div className="flex flex-col justify-between gap-4 border border-[#D5A34A]/45 bg-[#29231F]/5 p-5 md:flex-row md:items-center">
                <ChineseText
                  zh={chosenReply.npcReplyZh}
                  pinyin={chosenReply.npcReplyPinyin}
                  en={chosenReply.npcReplyEn}
                  size="md"
                  tone="dark"
                  align="left"
                />

                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    if (turnIndex < lesson.interactiveTurns.length - 1) {
                      setTurnIndex((t) => t + 1);
                      setSelectedChoiceIdx(null);
                    } else {
                      onGoGrammar();
                    }
                  }}
                  className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] whitespace-nowrap shrink-0"
                >
                  <span>
                    {turnIndex < lesson.interactiveTurns.length - 1
                      ? 'Next Exchange'
                      : 'Enter Grammar Garden'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Next destination CTA */}
      {(mode === 'listen' || mode === 'textbook') && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onGoGrammar}
            className={`inline-flex items-center gap-3 border border-[#E5C17B]/75 px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors ${
              isLesson6
                ? 'bg-[#8F2028] hover:bg-[#A92831]'
                : 'bg-[#182D2B] hover:bg-[#29231F]'
            }`}
          >
            <span>Continue to Grammar</span>
            <ChineseText
              zh={isLesson6 ? '街心书阁' : '语法园'}
              pinyin={isLesson6 ? 'Jiēxīn shūgé' : 'Yǔfǎ yuán'}
              size="xs"
              tone="inherit"
              align="left"
              zhClassName="text-sm leading-none"
              pinyinClassName="text-[9px] text-[#E5C17B]"
            />
            <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
          </button>
        </div>
      )}
    </div>
  );
};

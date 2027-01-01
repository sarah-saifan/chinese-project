import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Volume2, X } from 'lucide-react';
import { shuffle } from '../../../data/dynamicExercises';
import {
  QuickPracticeQuestion,
  generateQuickPracticeSet,
  getCanonicalVocabPool,
} from '../../../data/trainingWorldContent';
import {
  SupportingModeId,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { getChineseSpeechStatus, playChime, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

interface QuickPracticeBenchProps {
  mode: Exclude<SupportingModeId, 'hanzi'>;
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  onBackToHub: () => void;
}

const MODE_META: Record<
  Exclude<SupportingModeId, 'hanzi'>,
  { zh: string; pinyin: string; en: string }
> = {
  vocab: { zh: '词义辨识', pinyin: 'Cíyì biànshí', en: 'Vocabulary Recognition Bench' },
  reading: { zh: '阅读理解', pinyin: 'Yuèdú lǐjiě', en: 'Reading Comprehension Bench' },
  listening: { zh: '听力理解', pinyin: 'Tīnglì lǐjiě', en: 'Listening Comprehension Bench' },
  cloze: { zh: '组句补全', pinyin: 'Zǔjù bǔquán', en: 'Sentence Completion Bench' },
  grammar: { zh: '语法运用', pinyin: 'Yǔfǎ yùnyòng', en: 'Grammar Application Bench' },
};

export const QuickPracticeBench: React.FC<QuickPracticeBenchProps> = ({
  mode,
  scope,
  difficulty,
  includeExtras,
  muted,
  onBackToHub,
}) => {
  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const vocabDeck = useMemo(
    () => shuffle(getCanonicalVocabPool(scope, includeExtras)),
    [scope, includeExtras]
  );

  const [questions, setQuestions] = useState<QuickPracticeQuestion[]>(() =>
    mode === 'vocab' ? [] : generateQuickPracticeSet(mode, scope, includeExtras)
  );
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setIdx(0);
    setFlipped(false);
    setPickedOpt(null);
    setCorrectCount(0);
    setDone(false);
    if (mode !== 'vocab') {
      setQuestions(generateQuickPracticeSet(mode, scope, includeExtras));
    }
  }, [mode, scope, includeExtras, difficulty]);

  useEffect(() => () => stopSpeech(), []);

  const meta = MODE_META[mode];
  const currentCard = vocabDeck[idx];
  const currentQ = questions[idx];

  const handleRestart = () => {
    stopSpeech();
    setIdx(0);
    setFlipped(false);
    setPickedOpt(null);
    setCorrectCount(0);
    setDone(false);
    if (mode !== 'vocab') {
      setQuestions(generateQuickPracticeSet(mode, scope, includeExtras));
    }
  };

  if (mode === 'vocab') {
    const cap = Math.min(vocabDeck.length, difficulty === 'easy' ? 6 : difficulty === 'standard' ? 10 : 14);
    return (
      <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
        <TrainingShellHeader
          zh={meta.zh}
          pinyin={meta.pinyin}
          en={meta.en}
          scope={scope}
          difficulty={difficulty}
          progressText={`Card ${Math.min(idx + 1, cap)}/${cap}`}
          onBackToHub={onBackToHub}
          onReset={handleRestart}
        />

        <div className="mx-auto max-w-2xl p-6 md:p-10">
          {done || !currentCard ? (
            <div className="silk-surface space-y-4 border border-[#D5A34A] p-8 text-center">
              <ChineseText
                zh="词汇温习完成！"
                pinyin="Cíhuì wēnxí wánchéng!"
                en={`Reviewed ${cap} canonical words (${correctCount} marked confident).`}
                size="lg"
                tone="dark"
                align="center"
              />
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#F1E5CC] uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Review Again</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setFlipped((f) => !f);
                }}
                className="silk-surface flex min-h-[240px] w-full flex-col items-center justify-center gap-4 border-2 border-[#D5A34A] p-8 text-center shadow-xl transition-transform hover:scale-[1.01]"
              >
                <SourceBadge kind={currentCard.source} tone="dark" />
                <ChineseText
                  zh={currentCard.zh}
                  pinyin={currentCard.pinyin}
                  en={flipped ? currentCard.en : undefined}
                  size="xl"
                  tone="dark"
                  align="center"
                />
                {flipped && currentCard.exampleZh && (
                  <div className="mt-2 border-t border-[#29231F]/12 pt-3">
                    <ChineseText
                      zh={currentCard.exampleZh}
                      pinyin={currentCard.examplePinyin ?? ''}
                      en={currentCard.exampleEn}
                      size="sm"
                      tone="dark"
                      align="center"
                    />
                  </div>
                )}
                {!flipped && (
                  <span className="text-xs font-semibold text-[#8F5B1F]">
                    Tap card to reveal English meaning &amp; example
                  </span>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => speakMandarin(currentCard.zh, muted)}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-[#D5A34A]/50 bg-[#182D2B] px-4 py-2 text-xs font-semibold text-[#E5C17B]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Listen</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime('select', muted);
                    if (idx + 1 >= cap) setDone(true);
                    else {
                      setIdx((i) => i + 1);
                      setFlipped(false);
                    }
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-[#B96842] bg-[#B96842]/25 px-4 py-2 text-xs font-semibold text-[#F1E5CC]"
                >
                  <span>Needs Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime('correct', muted);
                    setCorrectCount((c) => c + 1);
                    if (idx + 1 >= cap) setDone(true);
                    else {
                      setIdx((i) => i + 1);
                      setFlipped(false);
                    }
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2 text-xs font-semibold text-[#F1E5CC]"
                >
                  <Check className="h-4 w-4" />
                  <span>Knew It</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh={meta.zh}
        pinyin={meta.pinyin}
        en={meta.en}
        scope={scope}
        difficulty={difficulty}
        progressText={`Item ${Math.min(idx + 1, questions.length)}/${questions.length}`}
        onBackToHub={onBackToHub}
        onReset={handleRestart}
      />

      <div className="mx-auto max-w-3xl space-y-5 p-6 md:p-8">
        {mode === 'listening' && !speechStatus.hasChineseVoice && (
          <VoiceCapabilityNotice kind="tts-unavailable" />
        )}

        {done || !currentQ ? (
          <div className="silk-surface space-y-4 border border-[#D5A34A] p-8 text-center">
            <ChineseText
              zh="专项练习完成！"
              pinyin="Zhuānxiàng liànxí wánchéng!"
              en={`Scored ${correctCount} / ${questions.length} correctly.`}
              size="lg"
              tone="dark"
              align="center"
            />
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold text-[#F1E5CC] uppercase"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Practice Fresh Set</span>
            </button>
          </div>
        ) : (
          <div className="silk-surface space-y-5 border-2 border-[#D5A34A] p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SourceBadge kind={currentQ.source} tone="dark" />
              {currentQ.audioZh && (
                <button
                  type="button"
                  onClick={() => speakMandarin(currentQ.audioZh!, muted)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F2028]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Play Audio</span>
                </button>
              )}
            </div>

            {currentQ.passageZh && (
              <div className="border-l-4 border-[#182D2B] bg-white/85 px-4 py-3">
                <ChineseText
                  zh={currentQ.passageZh}
                  pinyin={currentQ.passagePinyin ?? ''}
                  en={difficulty === 'easy' || pickedOpt !== null ? currentQ.passageEn : undefined}
                  size="md"
                  tone="dark"
                  align="left"
                />
              </div>
            )}

            <p className="text-sm font-semibold text-[#29231F]">{currentQ.promptEn}</p>
            {currentQ.promptZh && (
              <div className="inline-block border-l-4 border-[#8F2028] bg-white/85 px-4 py-2.5">
                <ChineseText
                  zh={currentQ.promptZh}
                  pinyin={currentQ.promptPinyin ?? ''}
                  size="lg"
                  tone="dark"
                  align="left"
                />
              </div>
            )}
            {mode === 'listening' && !speechStatus.hasChineseVoice && (
              <p className="text-xs italic text-[#8F5B1F]">
                Meaning clue: “{currentQ.options.find((o) => o.id === currentQ.correctOptionId)?.en}”
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt) => {
                const isCorrect = opt.id === currentQ.correctOptionId;
                const isChosen = pickedOpt === opt.id;
                let cls = 'border-[#29231F]/20 bg-white/85 hover:border-[#8F2028]';
                if (pickedOpt !== null) {
                  if (isCorrect) cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                  else if (isChosen) cls = 'border-[#8F2028] bg-[#8F2028]/15';
                  else cls = 'border-[#29231F]/10 opacity-55';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={pickedOpt !== null}
                    onClick={() => {
                      setPickedOpt(opt.id);
                      if (opt.id === currentQ.correctOptionId) {
                        playChime('correct', muted);
                        setCorrectCount((c) => c + 1);
                      } else {
                        playChime('wrong', muted);
                      }
                    }}
                    className={`flex min-h-[60px] items-center justify-between gap-2 border-2 p-3.5 text-left transition-colors ${cls}`}
                  >
                    <ChineseText
                      zh={opt.zh}
                      pinyin={opt.pinyin}
                      en={difficulty === 'easy' || pickedOpt !== null ? opt.en : undefined}
                      size="sm"
                      tone={pickedOpt !== null && isCorrect ? 'light' : 'dark'}
                      align="left"
                    />
                    {pickedOpt !== null && isCorrect && <Check className="h-4 w-4 text-[#E5C17B]" />}
                    {pickedOpt !== null && isChosen && !isCorrect && <X className="h-4 w-4 text-[#8F2028]" />}
                  </button>
                );
              })}
            </div>

            {pickedOpt !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#29231F]/15 pt-4">
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#29231F]/82">
                  {currentQ.explanation}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    if (idx + 1 >= questions.length) {
                      playChime('seal', muted);
                      setDone(true);
                    } else {
                      setIdx((i) => i + 1);
                      setPickedOpt(null);
                    }
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 bg-[#8F2028] px-5 py-2 text-xs font-semibold text-[#F1E5CC] uppercase"
                >
                  <span>{idx + 1 < questions.length ? 'Next' : 'Finish'}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

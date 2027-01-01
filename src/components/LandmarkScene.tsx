import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { DISTRICTS, District, DistrictId } from '../data/curriculum';
import { playChime, speakMandarin } from '../utils/audio';
import { AnnotatedProse } from './AnnotatedProse';
import { ChineseText } from './ChineseText';

type SceneTab = 'dialogue' | 'vocab' | 'grammar' | 'trial';

interface LandmarkSceneProps {
  district: District;
  muted: boolean;
  masteredVocab: string[];
  hasSeal: boolean;
  onToggleMastered: (vocabId: string) => void;
  onEarnSeal: (districtId: DistrictId) => void;
  onBackToMap: () => void;
  onNavigateDistrict: (id: DistrictId) => void;
}

export const LandmarkScene: React.FC<LandmarkSceneProps> = ({
  district,
  muted,
  masteredVocab,
  hasSeal,
  onToggleMastered,
  onEarnSeal,
  onBackToMap,
  onNavigateDistrict,
}) => {
  const isPagoda = district.id === 'pagoda';
  const [tab, setTab] = useState<SceneTab>(isPagoda ? 'trial' : 'dialogue');
  const [showEnglish, setShowEnglish] = useState(true);

  // Dialogue state
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);

  // Trial state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [trialDone, setTrialDone] = useState(false);

  // Reset local interaction state when switching landmarks
  useEffect(() => {
    setTab(district.id === 'pagoda' ? 'trial' : 'dialogue');
    setTurnIndex(0);
    setSelectedChoiceIdx(null);
    setQIndex(0);
    setSelectedOptionId(null);
    setScore(0);
    setTrialDone(false);
  }, [district.id]);

  const currentIndex = DISTRICTS.findIndex((d) => d.id === district.id);
  const nextDistrict = DISTRICTS[(currentIndex + 1) % DISTRICTS.length];

  const currentTurn = district.dialogue[turnIndex];
  const chosenReply =
    selectedChoiceIdx !== null && currentTurn
      ? currentTurn.choices[selectedChoiceIdx]
      : null;

  const currentQuestion = district.trial[qIndex];
  const isQuestionCorrect =
    selectedOptionId !== null &&
    currentQuestion &&
    selectedOptionId === currentQuestion.correctOptionId;

  const handleSelectChoice = (idx: number) => {
    if (!currentTurn || selectedChoiceIdx !== null) return;
    setSelectedChoiceIdx(idx);
    const choice = currentTurn.choices[idx];
    playChime(choice.correct ? 'correct' : 'wrong', muted);
    speakMandarin(choice.npcReplyZh, muted);
  };

  const handleNextTurn = () => {
    playChime('select', muted);
    if (turnIndex < district.dialogue.length - 1) {
      setTurnIndex((i) => i + 1);
      setSelectedChoiceIdx(null);
    } else {
      setTab('vocab');
    }
  };

  const handleResetDialogue = () => {
    setTurnIndex(0);
    setSelectedChoiceIdx(null);
  };

  const handleAnswerTrial = (optionId: string) => {
    if (selectedOptionId !== null || !currentQuestion) return;
    setSelectedOptionId(optionId);
    const ok = optionId === currentQuestion.correctOptionId;
    if (ok) setScore((s) => s + 1);
    playChime(ok ? 'correct' : 'wrong', muted);
  };

  const handleNextQuestion = () => {
    playChime('select', muted);
    if (qIndex < district.trial.length - 1) {
      setQIndex((q) => q + 1);
      setSelectedOptionId(null);
    } else {
      setTrialDone(true);
      const passed = score >= Math.ceil(district.trial.length * 0.67);
      if (passed) {
        onEarnSeal(district.id);
        playChime('seal', muted);
      }
    }
  };

  const handleRestartTrial = () => {
    setQIndex(0);
    setSelectedOptionId(null);
    setScore(0);
    setTrialDone(false);
  };

  const tabs: { id: SceneTab; label: string }[] = isPagoda
    ? [{ id: 'trial', label: 'Grand Trial' }, { id: 'grammar', label: 'Cultural Note' }]
    : [
        { id: 'dialogue', label: 'Dialogue' },
        { id: 'vocab', label: `Vocabulary (${district.vocabulary.length})` },
        { id: 'grammar', label: 'Grammar & Culture' },
        { id: 'trial', label: 'Seal Trial' },
      ];

  const passThreshold = Math.ceil(district.trial.length * 0.67);
  const trialPassed = score >= passThreshold;

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label={`${district.englishName} learning scene`}
    >
      {/* Full-bleed atmospheric district backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={district.imageUrl}
          alt={`${district.englishName} — ${district.lessonTitleEn}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.72) 0%, rgba(16, 32, 30, 0.56) 45%, rgba(16, 32, 30, 0.90) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      {/* Main Content Stage */}
      <div className="relative z-10 mx-auto max-w-[1160px] px-5 pb-16 pt-7 md:px-10 md:pt-10">
        {/* Return Breadcrumb & District Title */}
        <div className="flex flex-col justify-between gap-5 border-b border-[#D5A34A]/30 pb-6 md:flex-row md:items-end">
          <div>
            <button
              type="button"
              onClick={onBackToMap}
              className="mb-3 inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#E5C17B] uppercase transition-colors hover:text-[#F1E5CC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to City Map</span>
            </button>

            <div className="flex flex-wrap items-start gap-3 text-xs text-[#F1E5CC]/80">
              <span className="mt-0.5">{district.lesson}</span>
              <span aria-hidden="true" className="mt-0.5">·</span>
              <ChineseText
                zh={district.lessonTitleZh}
                pinyin={district.lessonTitlePinyin}
                en={district.lessonTitleEn}
                size="xs"
                tone="light"
                align="left"
                zhClassName="text-sm font-medium text-[#F1E5CC]"
                pinyinClassName="text-[11px] text-[#E5C17B]/90"
                enClassName="text-[11px] text-[#F1E5CC]/70"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-5">
              <ChineseText
                as="h1"
                zh={district.hanziName}
                pinyin={district.pinyinName}
                en={district.englishName}
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-3xl md:text-5xl leading-none"
                pinyinClassName="text-sm md:text-base text-[#E5C17B]/90 mt-1"
                enClassName="font-display text-sm md:text-base tracking-[0.1em] text-[#F1E5CC]/85 mt-0.5"
              />
              {hasSeal && (
                <div
                  className="ml-auto flex h-14 w-14 items-center justify-center border border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC] shadow-[0_6px_18px_rgba(143,32,40,0.6)] md:ml-2"
                  title="District seal earned"
                  aria-label={`Seal earned: ${district.sealChar} (${district.sealPinyin})`}
                >
                  <ChineseText
                    zh={district.sealChar}
                    pinyin={district.sealPinyin}
                    size="seal"
                    tone="inherit"
                    align="center"
                    zhClassName="text-xl"
                    pinyinClassName="text-[10px] text-[#E5C17B]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Ambient quote with audio button */}
          <button
            type="button"
            onClick={() => speakMandarin(district.arrivalQuoteZh, muted)}
            className="group flex items-start gap-3 border border-[#D5A34A]/35 bg-[#10201E]/65 px-4 py-3 text-left backdrop-blur-sm transition-colors hover:border-[#E5C17B] md:max-w-sm"
            title="Listen to phrase"
          >
            <Volume2 className="mt-1 h-4 w-4 shrink-0 text-[#E5C17B] transition-transform group-hover:scale-110" />
            <ChineseText
              zh={district.arrivalQuoteZh}
              pinyin={district.arrivalQuotePinyin}
              en={district.arrivalQuoteEn}
              size="sm"
              tone="light"
              align="left"
            />
          </button>
        </div>

        {/* Navigation Tabs + English Translation Toggle (Pinyin is always visible) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-1 border border-[#D5A34A]/30 bg-[#10201E]/75 p-1 backdrop-blur-sm"
            role="tablist"
            aria-label="District study modes"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  playChime('select', muted);
                }}
                className={`px-4 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-[#8F2028] text-[#F1E5CC]'
                    : 'text-[#F1E5CC]/75 hover:bg-[#182D2B] hover:text-[#F1E5CC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setShowEnglish((v) => !v)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 transition-colors whitespace-nowrap ${
                showEnglish
                  ? 'border-[#D5A34A]/65 bg-[#182D2B]/90 text-[#E5C17B]'
                  : 'border-[#F1E5CC]/20 bg-[#10201E]/60 text-[#F1E5CC]/65'
              }`}
            >
              {showEnglish ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{showEnglish ? 'English Shown' : 'English Hidden'}</span>
            </button>
          </div>
        </div>

        {/* Active Study Panel — Silk Cream parchment contrast on deep Jade atmosphere */}
        <div className="silk-surface imperial-shadow mt-6 border border-[#D5A34A]/55 p-6 md:p-10">
          {/* DIALOGUE TAB */}
          {tab === 'dialogue' && currentTurn && (
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-[#29231F]/15 pb-4">
                <div className="flex items-center gap-2 text-xs text-[#29231F]/70">
                  <span className="font-semibold text-[#8F2028]">
                    Scene {turnIndex + 1} of {district.dialogue.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentTurn.speakerRole}</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetDialogue}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#29231F]/70 transition-colors hover:text-[#8F2028]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay Scene</span>
                </button>
              </div>

              {/* NPC Prompt with speaker name in ChineseText */}
              <div className="space-y-3">
                <ChineseText
                  zh={currentTurn.speakerZh}
                  pinyin={currentTurn.speakerPinyin}
                  en={currentTurn.speakerEn}
                  size="xs"
                  tone="dark"
                  align="left"
                  zhClassName="text-sm font-semibold text-[#B96842]"
                  pinyinClassName="text-[11px] text-[#8F5B1F]"
                  enClassName="text-[11px] text-[#29231F]/65"
                />

                <div className="flex items-start gap-4">
                  <ChineseText
                    zh={currentTurn.zh}
                    pinyin={currentTurn.pinyin}
                    en={showEnglish ? currentTurn.en : undefined}
                    size="xl"
                    tone="dark"
                    align="left"
                    className="flex-1"
                    pinyinClassName="text-[#8F5B1F] font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(currentTurn.zh, muted)}
                    aria-label="Play Mandarin pronunciation"
                    className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center border border-[#8F2028]/35 bg-[#8F2028]/8 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Traveler Response Choices */}
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wider text-[#29231F]/65 uppercase">
                  Choose your reply
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {currentTurn.choices.map((choice, idx) => {
                    const selected = selectedChoiceIdx === idx;
                    const disabled = selectedChoiceIdx !== null;
                    let stateClass =
                      'border-[#29231F]/20 bg-white/55 hover:border-[#8F2028] hover:bg-white/85 text-[#29231F]';
                    if (selected && choice.correct) {
                      stateClass =
                        'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                    } else if (selected && !choice.correct) {
                      stateClass =
                        'border-[#8F2028] bg-[#8F2028]/12 text-[#29231F]';
                    } else if (disabled && choice.correct) {
                      stateClass =
                        'border-[#182D2B]/45 bg-[#182D2B]/8 text-[#29231F]';
                    } else if (disabled) {
                      stateClass =
                        'border-[#29231F]/10 bg-white/30 opacity-65 text-[#29231F]';
                    }

                    const isDarkBg = selected && choice.correct;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectChoice(idx)}
                        className={`flex w-full items-start justify-between gap-3 border p-5 text-left transition-all duration-200 ${stateClass}`}
                      >
                        <ChineseText
                          zh={choice.zh}
                          pinyin={choice.pinyin}
                          en={showEnglish ? choice.en : undefined}
                          size="md"
                          tone={isDarkBg ? 'light' : 'dark'}
                          align="left"
                          zhClassName="text-lg md:text-xl"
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
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border transition-colors ${
                            isDarkBg
                              ? 'border-[#D5A34A]/50 text-[#E5C17B] hover:bg-[#D5A34A]/20'
                              : 'border-[#29231F]/20 text-[#8F2028] hover:bg-[#8F2028]/10'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback & NPC Reaction */}
              {chosenReply && (
                <div className="space-y-4 border-t border-[#29231F]/15 pt-6">
                  <div className="text-sm font-medium text-[#29231F]">
                    <span
                      className={`mr-2 font-semibold ${
                        chosenReply.correct ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {chosenReply.correct ? 'Well spoken —' : 'Language note —'}
                    </span>
                    <AnnotatedProse text={chosenReply.feedback} tone="dark" />
                  </div>

                  <div className="flex flex-col justify-between gap-4 border border-[#D5A34A]/45 bg-[#29231F]/5 p-5 md:flex-row md:items-center">
                    <ChineseText
                      zh={chosenReply.npcReplyZh}
                      pinyin={chosenReply.npcReplyPinyin}
                      en={showEnglish ? chosenReply.npcReplyEn : undefined}
                      size="lg"
                      tone="dark"
                      align="left"
                    />

                    <button
                      type="button"
                      onClick={handleNextTurn}
                      className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap shrink-0"
                    >
                      <span>
                        {turnIndex < district.dialogue.length - 1
                          ? 'Continue Conversation'
                          : 'Study Vocabulary'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VOCABULARY TAB */}
          {tab === 'vocab' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#29231F]/15 pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#29231F]">
                    Core Lexicon · {district.lesson}
                  </h2>
                  <p className="mt-1 text-sm text-[#29231F]/70">
                    Click any speaker to hear Mandarin pronunciation, and stamp words you know.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#8F2028] tabular-nums">
                  {district.vocabulary.filter((v) => masteredVocab.includes(v.id)).length} /{' '}
                  {district.vocabulary.length} mastered
                </span>
              </div>

              <div className="divide-y divide-[#29231F]/12">
                {district.vocabulary.map((item) => {
                  const isMastered = masteredVocab.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 py-5 md:flex-row md:items-start"
                    >
                      <div className="flex items-start gap-4 md:w-2/5">
                        <button
                          type="button"
                          onClick={() => speakMandarin(item.hanzi.split('/')[0].trim(), muted)}
                          aria-label={`Hear ${item.hanzi}`}
                          className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center border border-[#8F2028]/30 bg-white/60 text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <div>
                          <ChineseText
                            zh={item.hanzi}
                            pinyin={item.pinyin}
                            en={showEnglish ? item.english : undefined}
                            size="lg"
                            tone="dark"
                            align="left"
                            pinyinClassName="font-medium text-[#8F5B1F]"
                          />
                          <span className="mt-1 block text-[11px] text-[#29231F]/55">
                            {item.partOfSpeech}
                          </span>
                        </div>
                      </div>

                      <div className="md:w-2/5">
                        <div className="flex items-start gap-2">
                          <ChineseText
                            zh={item.exampleZh}
                            pinyin={item.examplePinyin}
                            en={showEnglish ? item.exampleEn : undefined}
                            size="sm"
                            tone="dark"
                            align="left"
                            zhClassName="text-base font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => speakMandarin(item.exampleZh, muted)}
                            aria-label={`Listen to example ${item.exampleZh}`}
                            className="mt-0.5 shrink-0 text-[#8F2028]/70 transition-colors hover:text-[#8F2028]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {item.note && (
                          <p className="mt-2 text-xs leading-relaxed text-[#B96842]">
                            <AnnotatedProse
                              text={item.note}
                              tone="dark"
                              zhClassName="text-[#B96842]"
                              pinyinClassName="text-[#8F2028]"
                            />
                          </p>
                        )}
                      </div>

                      <div className="md:flex md:w-1/5 md:justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleMastered(item.id);
                            playChime('select', muted);
                          }}
                          className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            isMastered
                              ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                              : 'border-[#29231F]/25 bg-white/50 text-[#29231F] hover:border-[#8F2028]'
                          }`}
                        >
                          {isMastered && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
                          <span>{isMastered ? 'Mastered' : 'Mark Known'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end border-t border-[#29231F]/15 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setTab('grammar');
                    playChime('select', muted);
                  }}
                  className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#29231F]"
                >
                  <span>Read Grammar &amp; Culture</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            </div>
          )}

          {/* GRAMMAR & CULTURE TAB */}
          {tab === 'grammar' && (
            <div className="space-y-8">
              {district.grammar.map((point, idx) => (
                <div
                  key={idx}
                  className="border-b border-[#29231F]/15 pb-7 last:border-b-0 last:pb-0"
                >
                  <ChineseText
                    zh={point.pattern}
                    pinyin={point.patternPinyin}
                    size="md"
                    tone="dark"
                    align="left"
                    zhClassName="text-lg md:text-xl text-[#8F2028]"
                    pinyinClassName="text-xs md:text-sm text-[#8F5B1F]"
                  />
                  <h3 className="font-display mt-2 text-lg font-semibold text-[#29231F]">
                    {point.title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#29231F]/80">
                    <AnnotatedProse text={point.explanation} tone="dark" />
                  </p>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {point.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-3 border border-[#D5A34A]/40 bg-white/55 p-4"
                      >
                        <ChineseText
                          zh={ex.zh}
                          pinyin={ex.pinyin}
                          en={showEnglish ? ex.en : undefined}
                          size="sm"
                          tone="dark"
                          align="left"
                          zhClassName="text-lg font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => speakMandarin(ex.zh, muted)}
                          aria-label={`Listen to ${ex.zh}`}
                          className="shrink-0 p-1.5 text-[#8F2028] hover:bg-[#8F2028]/10"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Cultural Insight Section */}
              <div className="lacquer-surface border border-[#D5A34A]/45 p-6 md:p-7">
                <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
                  Cultural Context
                </p>
                <h3 className="font-display mt-1.5 text-xl font-semibold text-[#F1E5CC]">
                  {district.culturalInsight.title}
                </h3>
                <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#F1E5CC]/85">
                  <AnnotatedProse text={district.culturalInsight.body} tone="light" />
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setTab('trial');
                    playChime('select', muted);
                  }}
                  className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                >
                  <span>Take the Seal Trial</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                </button>
              </div>
            </div>
          )}

          {/* SEAL TRIAL TAB */}
          {tab === 'trial' && (
            <div className="space-y-6">
              {!trialDone && currentQuestion ? (
                <>
                  <div className="flex items-center justify-between border-b border-[#29231F]/15 pb-4 text-xs text-[#29231F]/70 tabular-nums">
                    <span className="font-semibold text-[#8F2028]">
                      Question {qIndex + 1} of {district.trial.length}
                    </span>
                    <span>
                      Correct: {score} / {district.trial.length}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-3">
                      <h2 className="font-display text-lg font-semibold leading-snug text-[#29231F] md:text-2xl">
                        {currentQuestion.promptEn}
                      </h2>
                      {currentQuestion.promptZh && currentQuestion.promptPinyin && (
                        <ChineseText
                          zh={currentQuestion.promptZh}
                          pinyin={currentQuestion.promptPinyin}
                          size="lg"
                          tone="dark"
                          align="left"
                          zhClassName="text-[#8F2028]"
                          pinyinClassName="text-[#8F5B1F]"
                        />
                      )}
                    </div>

                    {currentQuestion.audioZh && (
                      <button
                        type="button"
                        onClick={() => speakMandarin(currentQuestion.audioZh!, muted)}
                        className="inline-flex shrink-0 items-center gap-2 self-start border border-[#8F2028]/35 bg-white/60 px-4 py-2.5 text-xs font-medium text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>Listen</span>
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    {currentQuestion.options.map((opt) => {
                      const picked = selectedOptionId === opt.id;
                      const isCorrect = opt.id === currentQuestion.correctOptionId;
                      const revealed = selectedOptionId !== null;
                      const isDarkBg = revealed && isCorrect;

                      let cls =
                        'border-[#29231F]/22 bg-white/60 hover:border-[#8F2028] hover:bg-white/90 text-[#29231F]';
                      if (isDarkBg) {
                        cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                      } else if (revealed && picked && !isCorrect) {
                        cls = 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]';
                      } else if (revealed) {
                        cls = 'border-[#29231F]/10 bg-white/35 text-[#29231F]/60';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={revealed}
                          onClick={() => handleAnswerTrial(opt.id)}
                          className={`flex flex-col items-start border p-5 text-left transition-all duration-200 ${cls}`}
                        >
                          {opt.labelZh && opt.labelPinyin ? (
                            <ChineseText
                              zh={opt.labelZh}
                              pinyin={opt.labelPinyin}
                              en={showEnglish ? opt.labelEn : undefined}
                              size="md"
                              tone={isDarkBg ? 'light' : 'dark'}
                              align="left"
                            />
                          ) : (
                            <span className="text-sm font-semibold">
                              {opt.labelEn}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOptionId !== null && (
                    <div className="flex flex-col justify-between gap-4 border-t border-[#29231F]/15 pt-5 md:flex-row md:items-center">
                      <p className="text-sm text-[#29231F]">
                        <span
                          className={`mr-2 font-semibold ${
                            isQuestionCorrect ? 'text-[#182D2B]' : 'text-[#8F2028]'
                          }`}
                        >
                          {isQuestionCorrect ? 'Correct —' : 'Not quite —'}
                        </span>
                        <AnnotatedProse text={currentQuestion.explanation} tone="dark" />
                      </p>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831] whitespace-nowrap shrink-0"
                      >
                        <span>
                          {qIndex < district.trial.length - 1
                            ? 'Next Question'
                            : 'Complete Trial'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                /* Trial Summary with Cinnabar Seal Stamp */
                <div className="flex flex-col items-center py-6 text-center">
                  <div
                    className={`flex h-24 w-24 items-center justify-center border-2 shadow-lg ${
                      trialPassed
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#29231F]/30 bg-white/60 text-[#29231F]/55'
                    }`}
                  >
                    <ChineseText
                      zh={district.sealChar}
                      pinyin={district.sealPinyin}
                      size="seal"
                      tone="inherit"
                      align="center"
                      zhClassName="text-4xl leading-none"
                      pinyinClassName={`text-xs mt-1 ${trialPassed ? 'text-[#E5C17B]' : 'text-[#29231F]/60'}`}
                    />
                  </div>

                  <div className="mt-5 flex flex-col items-center gap-1">
                    <ChineseText
                      zh={district.hanziName}
                      pinyin={district.pinyinName}
                      size="lg"
                      tone="dark"
                      align="center"
                    />
                    <h2 className="font-display text-xl font-semibold text-[#29231F] md:text-2xl">
                      {trialPassed ? 'Seal Earned' : 'Keep Practicing'}
                    </h2>
                  </div>

                  <p className="mt-2 max-w-md text-sm text-[#29231F]/75 tabular-nums">
                    You answered {score} out of {district.trial.length} correctly.{' '}
                    {trialPassed
                      ? 'This landmark’s imperial seal is now stamped in your Traveler Journal.'
                      : `Reach at least ${passThreshold} correct to earn this landmark seal.`}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={handleRestartTrial}
                      className="inline-flex items-center gap-2 border border-[#29231F]/30 bg-white/60 px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#29231F] transition-colors hover:border-[#8F2028]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry Trial</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigateDistrict(nextDistrict.id)}
                      className="inline-flex items-center gap-3 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                    >
                      <span>Visit</span>
                      <ChineseText
                        zh={nextDistrict.hanziName}
                        pinyin={nextDistrict.pinyinName}
                        size="xs"
                        tone="inherit"
                        align="left"
                        zhClassName="text-sm leading-none"
                        pinyinClassName="text-[10px] text-[#E5C17B]"
                      />
                      <span className="hidden sm:inline">· {nextDistrict.englishName}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

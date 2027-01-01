import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Gift,
  HelpCircle,
  Lock,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { TRAINING_WORLD_ASSETS } from '../../../data/trainingWorldAssets';
import { generateMysteryBoxSet } from '../../../data/trainingWorldContent';
import {
  MysteryBoxItem,
  ReviewRecord,
  SavedActivitySession,
  TrainingDifficulty,
  TrainingScope,
} from '../../../data/trainingWorldTypes';
import { getChineseSpeechStatus, playChime, playGameSfx, speakMandarin, stopSpeech } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { SourceBadge } from '../../SourceBadge';
import { TrainingSessionSummary } from '../shared/TrainingSessionSummary';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';
import { VoiceCapabilityNotice } from '../shared/VoiceCapabilityNotice';

interface MysteryBoxPayload {
  boxes: MysteryBoxItem[];
  openedIds: string[];
  solvedIds: string[];
  activeId: string | null;
  started: boolean;
  score: number;
  hintsUsed: number;
  review: ReviewRecord[];
}

interface MysteryBoxProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  includeExtras: boolean;
  muted: boolean;
  savedSession?: SavedActivitySession<MysteryBoxPayload>;
  onSaveSession: (progressLabel: string, payload: MysteryBoxPayload) => void;
  onComplete: (score: number, maxScore: number) => void;
  onBackToHub: () => void;
  onNextDifficulty: (next: TrainingDifficulty) => void;
}

const VISUAL_STYLE: Record<MysteryBoxItem['visual'], string> = {
  'brocade-pouch': 'from-[#8F2028] to-[#58141B]',
  'jade-box': 'from-[#1D403B] to-[#10201E]',
  'crimson-chest': 'from-[#A92831] to-[#65171E]',
  'bamboo-tube': 'from-[#5D532B] to-[#2F2B17]',
  'porcelain-jar': 'from-[#23394A] to-[#10201E]',
  'brass-coffer': 'from-[#8F6521] to-[#4A3210]',
  'imperial-seal': 'from-[#B9892D] via-[#8F2028] to-[#4F1319]',
};

export const MysteryBox: React.FC<MysteryBoxProps> = ({
  scope,
  difficulty,
  includeExtras,
  muted,
  savedSession,
  onSaveSession,
  onComplete,
  onBackToHub,
  onNextDifficulty,
}) => {
  const canRestore =
    savedSession &&
    savedSession.scope === scope &&
    savedSession.difficulty === difficulty &&
    savedSession.includeOptionalExtras === includeExtras &&
    savedSession.payload.boxes.length > 0;

  const [boxes, setBoxes] = useState<MysteryBoxItem[]>(() =>
    canRestore
      ? savedSession.payload.boxes
      : generateMysteryBoxSet(scope, difficulty, includeExtras)
  );
  const [openedIds, setOpenedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.openedIds : []
  );
  const [solvedIds, setSolvedIds] = useState<string[]>(() =>
    canRestore ? savedSession.payload.solvedIds : []
  );
  const [activeId, setActiveId] = useState<string | null>(() =>
    canRestore ? savedSession.payload.activeId : null
  );
  const [started, setStarted] = useState<boolean>(() =>
    canRestore ? savedSession.payload.started : false
  );
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState<number>(() => (canRestore ? savedSession.payload.score : 0));
  const [hintsUsed, setHintsUsed] = useState<number>(() =>
    canRestore ? savedSession.payload.hintsUsed : 0
  );
  const [review, setReview] = useState<ReviewRecord[]>(() =>
    canRestore ? savedSession.payload.review : []
  );
  const [done, setDone] = useState(false);

  const speechStatus = useMemo(() => getChineseSpeechStatus(), []);
  const activeBox = boxes.find((b) => b.id === activeId) ?? null;
  const maxScore = boxes.length * 10;
  const standardBoxesDone = boxes
    .filter((b) => b.rarity !== 'Imperial')
    .every((b) => openedIds.includes(b.id));

  useEffect(() => {
    if (done) return;
    onSaveSession(`${openedIds.length}/${boxes.length} unsealed`, {
      boxes,
      openedIds,
      solvedIds,
      activeId,
      started,
      score,
      hintsUsed,
      review,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxes, openedIds, solvedIds, activeId, started, score, hintsUsed, review, done]);

  useEffect(() => () => stopSpeech(), []);

  const handleFreshRun = () => {
    stopSpeech();
    playChime('select', muted);
    const next = generateMysteryBoxSet(scope, difficulty, includeExtras);
    setBoxes(next);
    setOpenedIds([]);
    setSolvedIds([]);
    setActiveId(null);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);
    setScore(0);
    setHintsUsed(0);
    setReview([]);
    setDone(false);
    setStarted(true);
  };

  const handleOpenBox = (box: MysteryBoxItem) => {
    if (box.rarity === 'Imperial' && !standardBoxesDone) return;
    if (openedIds.includes(box.id)) return;
    playGameSfx('quest', muted);
    setActiveId(box.id);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);
    if (box.audioZh) {
      speakMandarin(box.audioZh, muted);
    }
  };

  const handleAnswer = (optId: string) => {
    if (!activeBox || answered) return;
    const isCorrect = optId === activeBox.correctOptionId;
    const picked = activeBox.options.find((o) => o.id === optId);
    const correct = activeBox.options.find((o) => o.id === activeBox.correctOptionId);

    setSelectedOptId(optId);
    setAnswered(true);
    setOpenedIds((prev) => (prev.includes(activeBox.id) ? prev : [...prev, activeBox.id]));
    if (isCorrect) {
      playChime('correct', muted);
      setSolvedIds((prev) => (prev.includes(activeBox.id) ? prev : [...prev, activeBox.id]));
      setScore((s) => s + (showHint ? 7 : 10));
    } else {
      playChime('wrong', muted);
    }

    setReview((prev) => [
      ...prev.filter((r) => r.id !== activeBox.id),
      {
        id: activeBox.id,
        label: `${activeBox.boxTitleEn} · ${activeBox.kindLabel}`,
        promptZh: activeBox.promptZh,
        promptPinyin: activeBox.promptPinyin,
        promptEn: activeBox.promptEn,
        yourAnswerZh: picked?.zh,
        yourAnswerPinyin: picked?.pinyin,
        yourAnswerEn: picked?.en,
        correctZh: correct?.zh ?? '',
        correctPinyin: correct?.pinyin ?? '',
        correctEn: correct?.en ?? '',
        correct: isCorrect,
        explanation: activeBox.explanation,
        audioZh: activeBox.audioZh ?? correct?.zh,
        source: activeBox.source,
      },
    ]);
  };

  const handleCloseReveal = () => {
    stopSpeech();
    setActiveId(null);
    setSelectedOptId(null);
    setAnswered(false);
    setShowHint(false);
    if (openedIds.length >= boxes.length) {
      playChime('seal', muted);
      setDone(true);
      onComplete(score, maxScore);
    }
  };

  const stars = score / Math.max(1, maxScore) >= 0.85 ? 3 : score / Math.max(1, maxScore) >= 0.6 ? 2 : 1;

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="锦囊百宝"
        pinyin="Jǐnnáng bǎibǎo"
        en="Mystery Box Cabinet"
        scope={scope}
        difficulty={difficulty}
        progressText={`Opened ${openedIds.length}/${boxes.length} · Curios ${solvedIds.length}`}
        onBackToHub={() => {
          stopSpeech();
          onBackToHub();
        }}
        onReset={handleFreshRun}
      />

      <div className="relative overflow-hidden">
        <img
          src={TRAINING_WORLD_ASSETS.treasureHall}
          alt="Grand traditional Chinese imperial treasure hall illuminated by palace lanterns"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-54"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,32,30,0.62) 0%, rgba(16,32,30,0.42) 50%, rgba(16,32,30,0.94) 100%)',
          }}
        />

        <div className="relative z-10">
          {done ? (
            <div className="p-5 md:p-8">
              <TrainingSessionSummary
                titleZh="百宝尽启，雅藏满柜！"
                titlePinyin="Bǎibǎo jìn qǐ, yǎcáng mǎn guì!"
                titleEn="Every Treasure Coffer Unsealed"
                score={score}
                maxScore={maxScore}
                stars={stars}
                stats={[
                  { label: 'Curios Won', value: `${solvedIds.length}/${boxes.length}` },
                  { label: 'Hints Used', value: `${hintsUsed}` },
                ]}
                reviewItems={review}
                difficulty={difficulty}
                muted={muted}
                onReplay={handleFreshRun}
                onBackToHub={onBackToHub}
                onNextDifficulty={onNextDifficulty}
              />
            </div>
          ) : !started ? (
            <div className="mx-auto max-w-3xl space-y-6 px-6 py-12">
              <div className="silk-surface imperial-shadow space-y-4 border border-[#D5A34A]/75 p-7">
                <p className="text-xs font-semibold text-[#8F2028]">
                  Imperial Treasure Hall · Unknown Challenges Inside
                </p>
                <p className="text-sm leading-relaxed text-[#29231F]/88">
                  Each antique vessel resting on its stone pedestal — brocade pouch, jade box, porcelain jar, lacquer chest, scroll tube, and brass coffer — hides a surprise Mandarin challenge type. Break the wax seal to discover what waits inside!
                  {difficulty === 'challenge' &&
                    ' On Challenge tier, unsealing all 6 coffers unlocks the Grand Imperial Vault.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playChime('enter', muted);
                    setStarted(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#E5C17B]" />
                  <span>Enter the Treasure Hall</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 p-5 md:p-8">
              {!speechStatus.hasChineseVoice && <VoiceCapabilityNotice kind="tts-unavailable" />}

              {/* Illuminated Pedestal Gallery */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {boxes.map((box) => {
                  const isOpened = openedIds.includes(box.id);
                  const isSolved = solvedIds.includes(box.id);
                  const isLockedImperial = box.rarity === 'Imperial' && !standardBoxesDone;
                  const isActive = activeId === box.id;

                  return (
                    <button
                      key={box.id}
                      type="button"
                      disabled={isOpened || isLockedImperial}
                      onClick={() => handleOpenBox(box)}
                      className={`group relative flex min-h-[172px] flex-col justify-between overflow-hidden border bg-gradient-to-br p-5 text-left shadow-[0_18px_36px_rgba(0,0,0,0.58)] backdrop-blur-sm transition-all duration-300 ${
                        VISUAL_STYLE[box.visual]
                      } ${
                        isActive
                          ? 'border-[#E5C17B] ring-2 ring-[#E5C17B]/65'
                          : isOpened
                          ? 'cursor-default border-[#D5A34A]/30 opacity-78'
                          : isLockedImperial
                          ? 'cursor-not-allowed border-[#D5A34A]/28 opacity-58'
                          : 'border-[#E5C17B]/65 hover:-translate-y-1.5 hover:border-[#E5C17B]'
                      } ${box.rarity === 'Imperial' ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                    >
                      {!isOpened && !isLockedImperial && (
                        <span
                          aria-hidden="true"
                          className="animate-glow-breathe pointer-events-none absolute -top-10 left-1/2 h-36 w-44 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(229,193,123,0.34),transparent_70%)]"
                        />
                      )}

                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#E5C17B]/95">
                          {isOpened ? box.kindLabel : `Coffer ${box.boxNumber} · ${box.rarity}`}
                        </span>
                        {isLockedImperial ? (
                          <Lock className="h-4 w-4 text-[#E5C17B]" />
                        ) : isOpened ? (
                          isSolved ? (
                            <Check className="h-4 w-4 text-[#9AD0C2]" />
                          ) : (
                            <X className="h-4 w-4 text-[#E5C17B]" />
                          )
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5C17B]/80 bg-[#8F2028] shadow">
                            <ChineseText
                              zh="封"
                              pinyin="fēng"
                              size="seal"
                              tone="light"
                              align="center"
                              zhClassName="text-xs leading-none"
                              pinyinClassName="text-[7px] text-[#E5C17B]"
                            />
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 my-3 flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#E5C17B]/55 bg-black/28 shadow-inner"
                        >
                          <Gift className="h-5 w-5 text-[#E5C17B]" />
                        </span>
                        <div className="h-px flex-1 bg-gradient-to-r from-[#E5C17B]/55 to-transparent" />
                      </div>

                      <div className="relative z-10 flex items-end justify-between gap-3">
                        <ChineseText
                          zh={box.boxTitleZh}
                          pinyin={box.boxTitlePinyin}
                          en={
                            isLockedImperial
                              ? 'Unseal all 6 coffers to unlock'
                              : isOpened
                              ? isSolved
                                ? `Curio won: ${box.curioEn}`
                                : 'Unsealed'
                              : 'Tap to break seal'
                          }
                          size="md"
                          tone="light"
                          align="left"
                        />
                        {isOpened && isSolved && (
                          <div className="border border-[#E5C17B]/70 bg-[#10201E]/88 px-2.5 py-1.5">
                            <ChineseText
                              zh={box.curioZh}
                              pinyin={box.curioPinyin}
                              size="xs"
                              tone="light"
                              align="center"
                            />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Unsealed Surprise Reveal Stage */}
              {activeBox && (
                <div className="animate-stage-in silk-surface imperial-shadow space-y-5 border border-[#E5C17B]/85 p-5 md:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29231F]/15 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 bg-[#8F2028] px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[#F1E5CC] uppercase">
                    <Sparkles className="h-3 w-3 text-[#E5C17B]" />
                    {activeBox.kindLabel}
                  </span>
                  <SourceBadge kind={activeBox.source} tone="dark" />
                </div>
                {activeBox.audioZh && (
                  <button
                    type="button"
                    onClick={() => speakMandarin(activeBox.audioZh!, muted)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F2028]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Play Audio</span>
                  </button>
                )}
              </div>

              {activeBox.passageZh && (
                <div className="border-l-4 border-[#182D2B] bg-white/85 px-4 py-3">
                  <ChineseText
                    zh={activeBox.passageZh}
                    pinyin={activeBox.passagePinyin ?? ''}
                    en={difficulty === 'easy' || answered ? activeBox.passageEn : undefined}
                    size="md"
                    tone="dark"
                    align="left"
                  />
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#29231F]">{activeBox.promptEn}</p>
                {activeBox.promptZh && (
                  <div className="inline-block border-l-4 border-[#8F2028] bg-white/80 px-4 py-2.5">
                    <ChineseText
                      zh={activeBox.promptZh}
                      pinyin={activeBox.promptPinyin ?? ''}
                      size="lg"
                      tone="dark"
                      align="left"
                    />
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {activeBox.options.map((opt) => {
                  const isCorrect = opt.id === activeBox.correctOptionId;
                  const isChosen = selectedOptId === opt.id;
                  let cls = 'border-[#29231F]/20 bg-white/85 hover:border-[#8F2028]';
                  if (answered) {
                    if (isCorrect) cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                    else if (isChosen) cls = 'border-[#8F2028] bg-[#8F2028]/15';
                    else cls = 'border-[#29231F]/10 opacity-55';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswer(opt.id)}
                      className={`flex min-h-[60px] items-center justify-between gap-2 border-2 p-3.5 text-left transition-colors ${cls}`}
                    >
                      <ChineseText
                        zh={opt.zh}
                        pinyin={opt.pinyin}
                        en={difficulty === 'easy' || answered ? opt.en : undefined}
                        size="sm"
                        tone={answered && isCorrect ? 'light' : 'dark'}
                        align="left"
                      />
                      {answered && isCorrect && <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />}
                      {answered && isChosen && !isCorrect && <X className="h-4 w-4 shrink-0 text-[#8F2028]" />}
                    </button>
                  );
                })}
              </div>

              {!answered ? (
                showHint ? (
                  <p className="border-l-2 border-[#D5A34A] bg-white/75 px-3 py-2 text-xs text-[#29231F]/85">
                    <strong>Hint:</strong> {activeBox.hint}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playChime('hint', muted);
                      setShowHint(true);
                      setHintsUsed((h) => h + 1);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#8F5B1F]/40 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#8F5B1F] hover:border-[#8F2028]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Reveal Hint</span>
                  </button>
                )
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#29231F]/15 pt-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={`text-sm font-bold ${
                        selectedOptId === activeBox.correctOptionId
                          ? 'text-[#182D2B]'
                          : 'text-[#8F2028]'
                      }`}
                    >
                      {selectedOptId === activeBox.correctOptionId
                        ? `Curio collected: ${activeBox.curioEn}!`
                        : 'Box unsealed — review the explanation:'}
                    </p>
                    <p className="text-xs leading-relaxed text-[#29231F]/82">
                      {activeBox.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseReveal}
                    className="inline-flex min-h-[42px] items-center gap-2 bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase hover:bg-[#A92831]"
                  >
                    <span>
                      {openedIds.length >= boxes.length ? 'Open Final Summary' : 'Return to Cabinet'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};

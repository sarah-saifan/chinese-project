import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Gift,
  Headphones,
  Layers,
  MessageSquare,
  Mic,
  PenTool,
  Play,
  Sparkles,
  Type,
} from 'lucide-react';
import { ASSETS } from '../../data/curriculum';
import {
  clearTrainingSession,
  getActivityBestStars,
  loadTrainingWorldState,
  recordTrainingResult,
  saveTrainingWorldState,
  upsertTrainingSession,
} from '../../data/trainingWorldState';
import {
  SignatureActivityId,
  SupportingModeId,
  TrainingActivityId,
  TrainingDifficulty,
  TrainingScope,
  TrainingWorldSaveState,
} from '../../data/trainingWorldTypes';
import { playChime, stopSpeech } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';
import { DialogueActingStudio } from '../training/actingStudio/DialogueActingStudio';
import { BalloonChallenge } from '../training/balloon/BalloonChallenge';
import { MysteryBox } from '../training/mysteryBox/MysteryBox';
import { PhoneChatSimulation } from '../training/phoneChat/PhoneChatSimulation';
import { PuzzleMaster } from '../training/puzzleMaster/PuzzleMaster';
import { TrainingPortalCard } from '../training/shared/TrainingPortalCard';
import { TrainingScopeControls } from '../training/shared/TrainingScopeControls';
import { HanziWritingPad } from '../training/supporting/HanziWritingPad';
import { QuickPracticeBench } from '../training/supporting/QuickPracticeBench';
import { TimeTraveler } from '../training/timeTraveler/TimeTraveler';

interface TrainingWorldProps {
  muted: boolean;
  onReturnToCity: () => void;
}

const SUPPORTING_ITEMS: {
  id: SupportingModeId;
  zh: string;
  pinyin: string;
  en: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'vocab', zh: '词义辨识', pinyin: 'Cíyì biànshí', en: 'Vocabulary', desc: 'Flip & self-rate core words', icon: Layers },
  { id: 'reading', zh: '阅读理解', pinyin: 'Yuèdú lǐjiě', en: 'Reading', desc: 'Short textbook passages', icon: BookOpen },
  { id: 'listening', zh: '听力理解', pinyin: 'Tīnglì lǐjiě', en: 'Listening', desc: 'Audio recognition drills', icon: Headphones },
  { id: 'cloze', zh: '组句补全', pinyin: 'Zǔjù bǔquán', en: 'Completion', desc: 'Fill missing key verbs/words', icon: Type },
  { id: 'grammar', zh: '语法运用', pinyin: 'Yǔfǎ yùnyòng', en: 'Grammar', desc: 'Pattern transformations', icon: Sparkles },
  { id: 'hanzi', zh: '汉字书写', pinyin: 'Hànzì shūxiě', en: 'Hanzi Writing', desc: 'Canvas rice-grid tracing pad', icon: PenTool },
];

const ACTIVITY_TITLES: Record<TrainingActivityId, { zh: string; pinyin: string; en: string }> = {
  balloon: { zh: '气球挑战', pinyin: 'Qìqiú tiǎozhàn', en: 'Balloon Challenge' },
  'time-traveler': { zh: '时光旅人', pinyin: 'Shíguāng lǚrén', en: 'Time Traveler' },
  'puzzle-master': { zh: '拼词大师', pinyin: 'Pīncí dàshī', en: 'Puzzle Master' },
  'mystery-box': { zh: '锦囊百宝', pinyin: 'Jǐnnáng bǎibǎo', en: 'Mystery Box' },
  'acting-studio': { zh: '对白剧场', pinyin: 'Duìbái jùchǎng', en: 'Dialogue Acting Studio' },
  'phone-chat': { zh: '手机对话', pinyin: 'Shǒujī duìhuà', en: 'Phone Chat Simulation' },
  vocab: { zh: '词义辨识', pinyin: 'Cíyì biànshí', en: 'Vocabulary Bench' },
  reading: { zh: '阅读理解', pinyin: 'Yuèdú lǐjiě', en: 'Reading Bench' },
  listening: { zh: '听力理解', pinyin: 'Tīnglì lǐjiě', en: 'Listening Bench' },
  cloze: { zh: '组句补全', pinyin: 'Zǔjù bǔquán', en: 'Completion Bench' },
  grammar: { zh: '语法运用', pinyin: 'Yǔfǎ yùnyòng', en: 'Grammar Bench' },
  hanzi: { zh: '汉字书写', pinyin: 'Hànzì shūxiě', en: 'Hanzi Writing Pad' },
};

export const TrainingWorld: React.FC<TrainingWorldProps> = ({
  muted,
  onReturnToCity,
}) => {
  const [twState, setTwState] = useState<TrainingWorldSaveState>(() => loadTrainingWorldState());
  const [activeId, setActiveId] = useState<TrainingActivityId | null>(null);

  const scope = twState.lastScope;
  const difficulty = twState.lastDifficulty;
  const includeExtras = twState.includeOptionalExtras;

  const updateSettings = (patch: Partial<Pick<TrainingWorldSaveState, 'lastScope' | 'lastDifficulty' | 'includeOptionalExtras'>>) => {
    setTwState((prev) => {
      const next: TrainingWorldSaveState = { ...prev, ...patch };
      saveTrainingWorldState(next);
      return next;
    });
  };

  const handleSaveSession = (
    activityId: TrainingActivityId,
    progressLabel: string,
    payload: unknown
  ) => {
    setTwState((prev) =>
      upsertTrainingSession(prev, {
        activityId,
        scope,
        difficulty,
        includeOptionalExtras: includeExtras,
        progressLabel,
        updatedAt: new Date().toISOString(),
        payload,
      })
    );
  };

  const handleComplete = (activityId: TrainingActivityId, score: number, maxScore: number) => {
    setTwState((prev) => {
      const cleared = clearTrainingSession(prev, activityId);
      return recordTrainingResult(cleared, activityId, scope, difficulty, score, maxScore);
    });
  };

  const handleLaunch = (id: TrainingActivityId) => {
    stopSpeech();
    playChime('select', muted);
    setActiveId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    stopSpeech();
    playChime('select', muted);
    setActiveId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextDifficulty = (next: TrainingDifficulty) => {
    updateSettings({ lastDifficulty: next });
  };

  const pausedSessions = Object.values(twState.sessions).filter(Boolean);
  const activeMeta = activeId ? ACTIVITY_TITLES[activeId] : null;

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-x-hidden bg-[#10201E]"
      aria-label="Training World — Interactive Practice Realm"
    >
      {/* Full-bleed atmospheric backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={ASSETS.courtyard}
          alt="Traditional Chinese training courtyard at dusk"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-32"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 15%, rgba(213, 163, 74, 0.14) 0%, rgba(16, 32, 30, 0.78) 65%, rgba(16, 32, 30, 0.96) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="subtle" />

      <div className="relative z-10 mx-auto max-w-[1220px] space-y-8 px-4 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="演练天地"
          currentPinyin="Yǎnliàn Tiāndì"
          currentEn="Training World"
          onCurrentClick={activeId ? handleBackToHub : undefined}
          subLocation={
            activeMeta
              ? {
                  zh: activeMeta.zh,
                  pinyin: activeMeta.pinyin,
                  en: activeMeta.en,
                  onBack: handleBackToHub,
                }
              : undefined
          }
          onReturnToCity={onReturnToCity}
        />

        {activeId ? (
          <div className="space-y-4">
            <TrainingScopeControls
              compact
              scope={scope}
              difficulty={difficulty}
              includeExtras={includeExtras}
              onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
              onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
              onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
            />

            {activeId === 'balloon' && (
              <BalloonChallenge
                key={`balloon-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions.balloon as never}
                onSaveSession={(label, payload) => handleSaveSession('balloon', label, payload)}
                onComplete={(s, m) => handleComplete('balloon', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'time-traveler' && (
              <TimeTraveler
                key={`time-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['time-traveler'] as never}
                onSaveSession={(label, payload) => handleSaveSession('time-traveler', label, payload)}
                onComplete={(s, m) => handleComplete('time-traveler', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'puzzle-master' && (
              <PuzzleMaster
                key={`puzzle-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['puzzle-master'] as never}
                onSaveSession={(label, payload) => handleSaveSession('puzzle-master', label, payload)}
                onComplete={(s, m) => handleComplete('puzzle-master', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'mystery-box' && (
              <MysteryBox
                key={`mystery-${scope}-${difficulty}-${includeExtras}`}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                savedSession={twState.sessions['mystery-box'] as never}
                onSaveSession={(label, payload) => handleSaveSession('mystery-box', label, payload)}
                onComplete={(s, m) => handleComplete('mystery-box', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'acting-studio' && (
              <DialogueActingStudio
                key={`acting-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['acting-studio'] as never}
                onSaveSession={(label, payload) => handleSaveSession('acting-studio', label, payload)}
                onComplete={(s, m) => handleComplete('acting-studio', s, m)}
                onBackToHub={handleBackToHub}
              />
            )}

            {activeId === 'phone-chat' && (
              <PhoneChatSimulation
                key={`chat-${scope}-${difficulty}`}
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                savedSession={twState.sessions['phone-chat'] as never}
                onSaveSession={(label, payload) => handleSaveSession('phone-chat', label, payload)}
                onComplete={(s, m) => handleComplete('phone-chat', s, m)}
                onBackToHub={handleBackToHub}
                onNextDifficulty={handleNextDifficulty}
              />
            )}

            {activeId === 'hanzi' && (
              <HanziWritingPad
                scope={scope}
                difficulty={difficulty}
                muted={muted}
                onBackToHub={handleBackToHub}
              />
            )}

            {(activeId === 'vocab' ||
              activeId === 'reading' ||
              activeId === 'listening' ||
              activeId === 'cloze' ||
              activeId === 'grammar') && (
              <QuickPracticeBench
                mode={activeId}
                scope={scope}
                difficulty={difficulty}
                includeExtras={includeExtras}
                muted={muted}
                onBackToHub={handleBackToHub}
              />
            )}
          </div>
        ) : (
          /* Training World Hub */
          <>
            <header className="space-y-4">
              <p className="text-xs font-semibold tracking-[0.22em] text-[#E5C17B] uppercase">
                Independent Practice Realm · New HSK Course 1 (L5 &amp; L6)
              </p>
              <ChineseText
                as="h1"
                zh="演练天地"
                pinyin="Yǎnliàn Tiāndì"
                en="Training World"
                size="xl"
                tone="light"
                align="left"
                zhClassName="text-4xl md:text-6xl leading-none"
                pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-1.5"
                enClassName="font-display text-lg md:text-2xl tracking-[0.12em] text-[#F1E5CC]/90 mt-1"
              />
              <p className="max-w-2xl text-sm leading-relaxed text-[#F1E5CC]/84 md:text-base">
                Retrieve and live out everything from Lessons 5 and 6 through six immersive experiences — floating balloons, time travel, syntax woodblocks, mystery coffers, theatrical acting, and active smartphone messaging — plus a focused atelier strip for quick skills and Hanzi writing.
              </p>
            </header>

            <TrainingScopeControls
              scope={scope}
              difficulty={difficulty}
              includeExtras={includeExtras}
              onScopeChange={(s: TrainingScope) => updateSettings({ lastScope: s })}
              onDifficultyChange={(d: TrainingDifficulty) => updateSettings({ lastDifficulty: d })}
              onToggleExtras={(v: boolean) => updateSettings({ includeOptionalExtras: v })}
            />

            {pausedSessions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5C17B]/55 bg-[#B96842]/20 px-4 py-3">
                <div className="text-xs text-[#F1E5CC]">
                  <strong className="text-[#E5C17B]">Saved In-Progress Session:</strong>{' '}
                  {ACTIVITY_TITLES[pausedSessions[0]!.activityId].en} ({pausedSessions[0]!.progressLabel})
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunch(pausedSessions[0]!.activityId)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#8F2028] px-4 py-1.5 text-xs font-semibold text-[#F1E5CC]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Resume Now</span>
                </button>
              </div>
            )}

            {/* 6 Signature Interactive Experiences */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold tracking-[0.18em] text-[#E5C17B] uppercase">
                  Six Signature Experiences
                </h2>
                <span className="text-xs text-[#F1E5CC]/65">
                  Pinyin always visible · Progress preserved
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                <TrainingPortalCard
                  indexTag="01 · Pop & Discover"
                  zh="气球挑战"
                  pinyin="Qìqiú tiǎozhàn"
                  en="Chinese Balloon Challenge"
                  tagline="Pop drifting silk balloons to uncover hidden vocabulary, Pinyin, listening, grammar, and comprehension challenges."
                  sealChar="球"
                  sealPinyin="qiú"
                  accentClass="bg-[#8F2028]"
                  stars={getActivityBestStars(twState.bestResults, 'balloon')}
                  resumeLabel={twState.sessions.balloon?.progressLabel}
                  onLaunch={() => handleLaunch('balloon' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-around py-1.5">
                      {['#8F2028', '#182D2B', '#B96842', '#9E6E24'].map((c, idx) => (
                        <div key={idx} className="flex flex-col items-center">
                          <span
                            className="h-8 w-7 rounded-full border border-[#E5C17B]/70 shadow"
                            style={{ backgroundColor: c }}
                          />
                          <span className="h-3 w-px bg-[#D5A34A]/60" />
                        </div>
                      ))}
                    </div>
                  }
                />

                <TrainingPortalCard
                  indexTag="02 · Past · Present · Future"
                  zh="时光旅人"
                  pinyin="Shíguāng lǚrén"
                  en="Time Traveler"
                  tagline="Unlock real Gregorian calendar gates across three eras with exact weekdays, leap years, and temporal dials."
                  sealChar="时"
                  sealPinyin="shí"
                  accentClass="bg-[#182D2B]"
                  stars={getActivityBestStars(twState.bestResults, 'time-traveler')}
                  resumeLabel={twState.sessions['time-traveler']?.progressLabel}
                  onLaunch={() => handleLaunch('time-traveler' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#E5C17B]">
                      <Calendar className="h-4 w-4 shrink-0" />
                      <span>Past → Present → Future</span>
                      <span className="border border-[#E5C17B]/40 px-1.5 py-0.5 tabular-nums">Feb 29</span>
                    </div>
                  }
                />

                <TrainingPortalCard
                  indexTag="03 · Syntax Workshop"
                  zh="拼词大师"
                  pinyin="Pīncí dàshī"
                  en="Chinese Puzzle Master"
                  tagline="Reorder mounted woodblocks on a carved rail with role cues, brass anchor pins, and compound word fusion."
                  sealChar="拼"
                  sealPinyin="pīn"
                  accentClass="bg-[#B96842]"
                  stars={getActivityBestStars(twState.bestResults, 'puzzle-master')}
                  resumeLabel={twState.sessions['puzzle-master']?.progressLabel}
                  onLaunch={() => handleLaunch('puzzle-master' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-center gap-1.5">
                      {[
                        { zh: '今天', py: 'jīntiān', bar: 'border-b-[#B96842]' },
                        { zh: '我', py: 'wǒ', bar: 'border-b-[#182D2B]' },
                        { zh: '休息', py: 'xiūxi', bar: 'border-b-[#8F2028]' },
                      ].map((b) => (
                        <span key={b.zh} className={`border-b-4 bg-[#F1E5CC] px-2 py-1 ${b.bar}`}>
                          <ChineseText zh={b.zh} pinyin={b.py} size="xs" tone="dark" align="center" />
                        </span>
                      ))}
                    </div>
                  }
                />

                <TrainingPortalCard
                  indexTag="04 · Surprise Cabinet"
                  zh="锦囊百宝"
                  pinyin="Jǐnnáng bǎibǎo"
                  en="Mystery Box"
                  tagline="Break the seal on brocade pouches, jade boxes, and brass coffers concealing unknown challenge types."
                  sealChar="宝"
                  sealPinyin="bǎo"
                  accentClass="bg-[#6B2A35]"
                  stars={getActivityBestStars(twState.bestResults, 'mystery-box')}
                  resumeLabel={twState.sessions['mystery-box']?.progressLabel}
                  onLaunch={() => handleLaunch('mystery-box' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-around py-1 text-[#E5C17B]">
                      <Gift className="h-6 w-6" />
                      <span className="text-[11px] font-medium">6 Sealed Coffers · +1 Imperial</span>
                    </div>
                  }
                />

                <TrainingPortalCard
                  indexTag="05 · Original Textbook Stage"
                  zh="对白剧场"
                  pinyin="Duìbái jùchǎng"
                  en="Dialogue Acting Studio"
                  tagline="Cast yourself in original textbook Texts 1–3, hear partner lines, record your voice, and compare honestly."
                  sealChar="演"
                  sealPinyin="yǎn"
                  accentClass="bg-[#8F2028]"
                  stars={getActivityBestStars(twState.bestResults, 'acting-studio')}
                  resumeLabel={twState.sessions['acting-studio']?.progressLabel}
                  onLaunch={() => handleLaunch('acting-studio' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-around py-1 text-[#E5C17B]">
                      <Mic className="h-5 w-5" />
                      <span className="text-[11px] font-medium">Voice Record &amp; Model Compare</span>
                    </div>
                  }
                />

                <TrainingPortalCard
                  indexTag="06 · Active Messaging IME"
                  zh="手机对话"
                  pinyin="Shǒujī duìhuà"
                  en="Phone Chat Simulation"
                  tagline="Message textbook characters directly on a smartphone screen using the built-in Pinyin→Hanzi IME."
                  sealChar="信"
                  sealPinyin="xìn"
                  accentClass="bg-[#182D2B]"
                  stars={getActivityBestStars(twState.bestResults, 'phone-chat')}
                  resumeLabel={twState.sessions['phone-chat']?.progressLabel}
                  onLaunch={() => handleLaunch('phone-chat' as SignatureActivityId)}
                  previewNode={
                    <div className="flex items-center justify-around py-1 text-[#E5C17B]">
                      <MessageSquare className="h-5 w-5" />
                      <span className="text-[11px] font-medium">Pinyin → Hanzi Candidates</span>
                    </div>
                  }
                />
              </div>
            </div>

            {/* Supporting Practice Atelier Strip (6 Focused Modes) */}
            <div className="space-y-4 border-t border-[#D5A34A]/25 pt-7">
              <div className="space-y-1">
                <h2 className="font-display text-sm font-semibold tracking-[0.18em] text-[#E5C17B] uppercase">
                  Supporting Practice Atelier
                </h2>
                <p className="text-xs text-[#F1E5CC]/72">
                  Six compact skill benches — including a high-DPI Hanzi writing pad with rice-grid guides — to reinforce every lesson detail.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SUPPORTING_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLaunch(item.id)}
                      className="flex items-center justify-between gap-3 border border-[#D5A34A]/35 bg-[#10201E]/78 p-4 text-left transition-colors hover:border-[#E5C17B] hover:bg-[#182D2B]/90"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D5A34A]/45 bg-[#182D2B] text-[#E5C17B]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <ChineseText
                            zh={item.zh}
                            pinyin={item.pinyin}
                            en={item.en}
                            size="xs"
                            tone="light"
                            align="left"
                          />
                          <p className="mt-0.5 text-[11px] text-[#F1E5CC]/65">{item.desc}</p>
                        </div>
                      </div>
                      <Play className="h-3.5 w-3.5 shrink-0 fill-current text-[#E5C17B]" />
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

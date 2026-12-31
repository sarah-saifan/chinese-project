import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Delete,
  MapPin,
  Phone,
  RotateCcw,
  ShoppingBasket,
  Volume2,
} from 'lucide-react';
import { LessonId, PracticeMistake } from '../../data/adventureState';
import { MissionStep, computeStars } from '../../data/games';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { playChime, speakMandarin } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { HintPlaque } from './HintPlaque';
import { StarRow } from './StarRow';

interface InteractiveMissionsGameProps {
  missions: MissionStep[];
  lessonId?: LessonId;
  startMissionIndex?: number;
  accent?: 'jade' | 'imperial';
  muted: boolean;
  onComplete: (score: number, maxScore: number) => void;
  onMistake?: (mistake: Omit<PracticeMistake, 'id' | 'createdAt' | 'reviewed'>) => void;
}

const CAL_MONTHS = [
  { val: 5, zh: '五月', py: 'wǔ yuè' },
  { val: 9, zh: '九月', py: 'jiǔ yuè' },
  { val: 10, zh: '十月', py: 'shí yuè' },
  { val: 11, zh: '十一月', py: 'shíyī yuè' },
  { val: 12, zh: '十二月', py: 'shí’èr yuè' },
];

const CAL_DAYS = [8, 10, 12, 15, 18, 20, 22, 24];

const DIGIT_ZH: Record<string, { zh: string; py: string }> = {
  '0': { zh: '零', py: 'líng' },
  '1': { zh: '幺', py: 'yāo' },
  '2': { zh: '二', py: 'èr' },
  '3': { zh: '三', py: 'sān' },
  '4': { zh: '四', py: 'sì' },
  '5': { zh: '五', py: 'wǔ' },
  '6': { zh: '六', py: 'liù' },
  '7': { zh: '七', py: 'qī' },
  '8': { zh: '八', py: 'bā' },
  '9': { zh: '九', py: 'jiǔ' },
};

export const InteractiveMissionsGame: React.FC<InteractiveMissionsGameProps> = ({
  missions,
  lessonId = 'lesson-5',
  startMissionIndex = 0,
  accent = 'jade',
  muted,
  onComplete,
  onMistake,
}) => {
  const [mIdx, setMIdx] = useState(
    Math.min(startMissionIndex, Math.max(0, missions.length - 1))
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<null | boolean>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  // Bespoke interactive props for Calendar & Phone missions
  const [calMonth, setCalMonth] = useState<number | null>(null);
  const [calDay, setCalDay] = useState<number | null>(null);
  const [dialed, setDialed] = useState('');

  const mission = missions[mIdx];
  const guide = LESSON_WORLDS[lessonId].characters[1];

  const isCalendarMission = mission?.id === 'm5-calendar';
  const isPhoneMission = mission?.id === 'm6-phone';

  const emitMissionMistake = (wrongIds: string[], customWrongEn?: string) => {
    if (!onMistake || !mission) return;
    const wrongItems = mission.items.filter((i) => wrongIds.includes(i.id));
    const rightItems = mission.items.filter((i) => mission.correctIds.includes(i.id));
    const rightJoinedZh = rightItems.map((i) => i.zh).join(' · ');
    const rightJoinedPy = rightItems.map((i) => i.pinyin).join(' · ');
    const rightJoinedEn = rightItems.map((i) => i.en).join(' & ');

    const retryOptions =
      mission.mode === 'pick-one'
        ? mission.items.map((i) => ({
            id: i.id,
            zh: i.zh,
            pinyin: i.pinyin,
            en: i.en,
          }))
        : [
            {
              id: 'correct-set',
              zh: rightJoinedZh,
              pinyin: rightJoinedPy,
              en: rightJoinedEn,
            },
            {
              id: 'wrong-set',
              zh: wrongItems.map((i) => i.zh).join(' · ') || mission.items[2].zh,
              pinyin:
                wrongItems.map((i) => i.pinyin).join(' · ') || mission.items[2].pinyin,
              en:
                wrongItems.map((i) => i.en).join(' & ') || mission.items[2].en,
            },
            {
              id: 'alt-set',
              zh: `${mission.items[0].zh} · ${mission.items[3]?.zh || mission.items[2].zh}`,
              pinyin: `${mission.items[0].pinyin} · ${mission.items[3]?.pinyin || mission.items[2].pinyin}`,
              en: `${mission.items[0].en} & ${mission.items[3]?.en || mission.items[2].en}`,
            },
          ];

    onMistake({
      lessonId,
      activityType: 'missions',
      promptZh: mission.promptZh,
      promptPinyin: mission.promptPinyin,
      promptEn: mission.promptEn,
      yourAnswerZh: wrongItems.map((i) => i.zh).join(' · '),
      yourAnswerPinyin: wrongItems.map((i) => i.pinyin).join(' · '),
      yourAnswerEn:
        customWrongEn ||
        wrongItems.map((i) => i.en).join(' & ') ||
        'Incorrect choice',
      correctAnswerZh: rightJoinedZh,
      correctAnswerPinyin: rightJoinedPy,
      correctAnswerEn: rightJoinedEn,
      retryOptions,
      correctOptionId: mission.mode === 'pick-one' ? mission.correctIds[0] : 'correct-set',
      explanation: mission.wrongFeedbackEn,
      audioZh: mission.audioZh,
    });
  };

  const handleToggleItem = (id: string, zh: string) => {
    if (submitted !== null || !mission) return;
    playChime('select', muted);
    speakMandarin(zh, muted);
    if (mission.mode === 'pick-one') {
      const ok = mission.correctIds.includes(id);
      setPickedIds([id]);
      setSubmitted(ok);
      if (ok) {
        setScore((s) => s + 1);
        playChime('correct', muted);
      } else {
        playChime('wrong', muted);
        emitMissionMistake([id]);
      }
    } else {
      setPickedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  };

  const handleConfirmMulti = () => {
    if (!mission || submitted !== null) return;
    const ok =
      pickedIds.length === mission.correctIds.length &&
      pickedIds.every((id) => mission.correctIds.includes(id));
    setSubmitted(ok);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', muted);
    } else {
      playChime('wrong', muted);
      emitMissionMistake(pickedIds);
    }
  };

  const handleConfirmCalendar = () => {
    if (!mission || submitted !== null || calMonth === null || calDay === null) return;
    const ok = calMonth === 10 && calDay === 12;
    setSubmitted(ok);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', muted);
    } else {
      playChime('wrong', muted);
      emitMissionMistake(['o2'], `Picked month ${calMonth}, day ${calDay}`);
    }
  };

  const handleConfirmPhone = () => {
    if (!mission || submitted !== null || !dialed) return;
    const ok = dialed === '1380102';
    setSubmitted(ok);
    if (ok) {
      setScore((s) => s + 1);
      playChime('correct', muted);
    } else {
      playChime('wrong', muted);
      emitMissionMistake(['p2'], `Dialed ${dialed}`);
    }
  };

  const handleNext = () => {
    if (mIdx < missions.length - 1) {
      setMIdx((i) => i + 1);
      setPickedIds([]);
      setSubmitted(null);
      setHintLevel(0);
      setCalMonth(null);
      setCalDay(null);
      setDialed('');
    } else {
      setDone(true);
      onComplete(score, missions.length);
      playChime('seal', muted);
    }
  };

  const handleRestart = () => {
    setMIdx(0);
    setPickedIds([]);
    setSubmitted(null);
    setHintLevel(0);
    setCalMonth(null);
    setCalDay(null);
    setDialed('');
    setScore(0);
    setDone(false);
  };

  const stars = computeStars(score, missions.length);

  return (
    <div className="overflow-hidden border border-[#D5A34A]/60 shadow-2xl">
      {/* Realistic Location Header Backdrop */}
      {!done && mission && (
        <div className="relative h-56 w-full overflow-hidden bg-[#10201E] sm:h-64">
          <img
            src={mission.bgImage}
            alt={mission.locationEn}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center transition-all duration-700"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 32, 30, 0.25) 0%, rgba(16, 32, 30, 0.90) 100%)',
            }}
            aria-hidden="true"
          />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-3.5">
              <div className="animate-char-idle hidden h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#10201E] sm:block">
                <img
                  src={guide.portraitUrl}
                  alt={guide.en}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs text-[#E5C17B]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    Mission {mIdx + 1} of {missions.length}
                  </span>
                </div>
                <div className="mt-1">
                  <ChineseText
                    zh={mission.locationZh}
                    pinyin={mission.locationPinyin}
                    en={mission.locationEn}
                    size="lg"
                    tone="light"
                    align="left"
                    zhClassName="text-2xl leading-none"
                    pinyinClassName="text-xs text-[#E5C17B]"
                    enClassName="font-display text-xs tracking-[0.12em] text-[#F1E5CC]/85"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => speakMandarin(mission.audioZh, muted)}
              className="inline-flex items-center gap-2 border border-[#E5C17B]/75 bg-[#8F2028]/90 px-4 py-2 text-xs font-medium text-[#F1E5CC] hover:bg-[#A92831]"
            >
              <Volume2 className="h-4 w-4 text-[#E5C17B]" />
              <span>Hear Request</span>
            </button>
          </div>
        </div>
      )}

      {/* Mission Interactive Surface */}
      <div className="silk-surface p-6 md:p-9 space-y-6">
        {!done && mission ? (
          <>
            <div className="space-y-3 border-b border-[#29231F]/15 pb-5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8F2028] uppercase">
                {mission.objectiveEn}
              </p>
              <ChineseText
                zh={mission.promptZh}
                pinyin={mission.promptPinyin}
                en={mission.promptEn}
                size="lg"
                tone="dark"
                align="left"
              />
              {submitted === null && (
                <HintPlaque
                  buttonLabel="Mission Hint"
                  hintLevel={hintLevel}
                  maxHints={1}
                  onRequestHint={() => {
                    playChime('hint', muted);
                    setHintLevel(1);
                  }}
                >
                  <p>
                    <strong>Clue:</strong> {mission.hintEn}
                  </p>
                </HintPlaque>
              )}
            </div>

            {/* Bespoke Interactive Wall Calendar for Lesson 5 Mission 1 */}
            {isCalendarMission ? (
              <div className="space-y-5 border border-[#8F2028]/30 bg-white/75 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8F2028] uppercase tracking-wider">
                  <CalendarDays className="h-4 w-4" />
                  <span>Interactive Courtyard Wall Calendar</span>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#29231F]/70">
                    <span>1. Select Month</span>
                    <ChineseText
                      zh="月"
                      pinyin="yuè"
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-[11px] leading-none"
                      pinyinClassName="text-[8px] text-[#8F5B1F]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {CAL_MONTHS.map((m) => {
                      const active = calMonth === m.val;
                      return (
                        <button
                          key={m.val}
                          type="button"
                          disabled={submitted !== null}
                          onClick={() => {
                            playChime('select', muted);
                            speakMandarin(m.zh, muted);
                            setCalMonth(m.val);
                          }}
                          className={`border px-4 py-2.5 transition-colors ${
                            active
                              ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                              : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                          }`}
                        >
                          <ChineseText
                            zh={m.zh}
                            pinyin={m.py}
                            en={`${m.val}`}
                            size="xs"
                            tone={active ? 'light' : 'dark'}
                            align="center"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#29231F]/70">
                    <span>2. Select Date</span>
                    <ChineseText
                      zh="号"
                      pinyin="hào"
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-[11px] leading-none"
                      pinyinClassName="text-[8px] text-[#8F5B1F]"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {CAL_DAYS.map((d) => {
                      const active = calDay === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          disabled={submitted !== null}
                          onClick={() => {
                            playChime('select', muted);
                            setCalDay(d);
                          }}
                          className={`border py-3 text-center transition-colors ${
                            active
                              ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                              : 'border-[#29231F]/22 bg-white hover:border-[#8F2028]'
                          }`}
                        >
                          <ChineseText
                            zh={`${d}号`}
                            pinyin={`${d} hào`}
                            size="xs"
                            tone={active ? 'light' : 'dark'}
                            align="center"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {submitted === null && (
                  <button
                    type="button"
                    disabled={calMonth === null || calDay === null}
                    onClick={handleConfirmCalendar}
                    className="bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                  >
                    Pin Calendar Date
                  </button>
                )}
              </div>
            ) : isPhoneMission ? (
              /* Bespoke Interactive Phone Keypad for Lesson 6 Mission 2 */
              <div className="grid gap-5 md:grid-cols-[1fr_260px]">
                <div className="flex flex-col justify-between border border-[#D5A34A]/55 bg-[#10201E] p-5 text-[#F1E5CC]">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#E5C17B] uppercase tracking-wider">
                      <Phone className="h-3.5 w-3.5" />
                      <span>Read Aloud Phone Digits</span>
                    </div>
                    <div className="mt-3">
                      <ChineseText
                        zh="幺三八 · 零幺零二"
                        pinyin="yāo sān bā · líng yāo líng èr"
                        en="Listen carefully: yāo represents digit 1"
                        size="lg"
                        tone="light"
                        align="left"
                      />
                    </div>
                  </div>
                  <div className="mt-6 border-t border-[#D5A34A]/30 pt-4">
                    <p className="text-[10px] uppercase tracking-wider text-[#E5C17B]/80">
                      Your Dialed Number
                    </p>
                    <p className="mt-1 font-display text-3xl tracking-[0.2em] tabular-nums">
                      {dialed || '-------'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={submitted !== null || dialed.length >= 9}
                        onClick={() => {
                          playChime('select', muted);
                          speakMandarin(DIGIT_ZH[d].zh, muted);
                          setDialed((prev) => prev + d);
                        }}
                        className={`border border-[#29231F]/22 bg-white py-2 transition-colors hover:border-[#8F2028] hover:bg-[#F3DFC8] ${
                          d === '0' ? 'col-span-2' : ''
                        }`}
                      >
                        <span className="block font-display text-sm font-bold text-[#29231F]">
                          {d}
                        </span>
                        <ChineseText
                          zh={DIGIT_ZH[d].zh}
                          pinyin={DIGIT_ZH[d].py}
                          size="xs"
                          tone="dark"
                          align="center"
                          zhClassName="text-[10px] leading-none"
                          pinyinClassName="text-[8px] text-[#8F5B1F]"
                        />
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={submitted !== null || !dialed}
                      onClick={() => setDialed((prev) => prev.slice(0, -1))}
                      aria-label="Backspace digit"
                      className="flex items-center justify-center border border-[#29231F]/22 bg-[#F3DFC8]/70 text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC] disabled:opacity-40"
                    >
                      <Delete className="h-4 w-4" />
                    </button>
                  </div>
                  {submitted === null && (
                    <button
                      type="button"
                      disabled={!dialed}
                      onClick={handleConfirmPhone}
                      className="w-full bg-[#8F2028] py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                    >
                      Confirm Number
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Shelf-to-Basket (pick-items) or Scene Dialogue Response (pick-one) */
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {mission.items.map((item) => {
                    const picked = pickedIds.includes(item.id);
                    const isAnswer = mission.correctIds.includes(item.id);
                    const showResult = submitted !== null;

                    let cls =
                      'border-[#29231F]/22 bg-white/75 hover:border-[#8F2028] text-[#29231F]';
                    if (showResult && isAnswer) {
                      cls = 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]';
                    } else if (showResult && picked && !isAnswer) {
                      cls = 'border-[#8F2028] bg-[#8F2028]/14 text-[#29231F]';
                    } else if (!showResult && picked) {
                      cls = 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC] -translate-y-0.5 shadow-md';
                    }

                    const darkCard = (showResult && isAnswer) || (!showResult && picked);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={showResult}
                        onClick={() => handleToggleItem(item.id, item.zh)}
                        className={`flex items-center gap-3.5 border p-4 text-left transition-all ${cls}`}
                      >
                        {item.vocabId && (
                          <VocabIllustration id={item.vocabId} accent={accent} />
                        )}
                        <div className="min-w-0 flex-1">
                          <ChineseText
                            zh={item.zh}
                            pinyin={item.pinyin}
                            en={item.en}
                            size="md"
                            tone={darkCard ? 'light' : 'dark'}
                            align="left"
                          />
                        </div>
                        {picked && <Check className="h-4 w-4 shrink-0 text-[#E5C17B]" />}
                      </button>
                    );
                  })}
                </div>

                {mission.mode === 'pick-items' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-[#8F2028]/55 bg-[#F3DFC8]/45 px-4 py-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#29231F]">
                      <ShoppingBasket className="h-4 w-4 text-[#8F2028]" />
                      <span className="tabular-nums">
                        In Basket: {pickedIds.length} / {mission.correctIds.length} items
                      </span>
                    </div>
                    {pickedIds.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {pickedIds.map((pid) => {
                          const it = mission.items.find((x) => x.id === pid);
                          if (!it) return null;
                          return (
                            <span
                              key={pid}
                              className="border border-[#8F2028]/40 bg-white/85 px-2 py-0.5"
                            >
                              <ChineseText
                                zh={it.zh}
                                pinyin={it.pinyin}
                                size="xs"
                                tone="dark"
                                align="center"
                                zhClassName="text-[11px] leading-none"
                                pinyinClassName="text-[8px] text-[#8F5B1F]"
                              />
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action / Feedback Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#29231F]/15 pt-5">
              {mission.mode === 'pick-items' && submitted === null ? (
                <>
                  <span className="text-xs text-[#29231F]/70">
                    Pack the requested items, then confirm your basket.
                  </span>
                  <button
                    type="button"
                    disabled={pickedIds.length === 0}
                    onClick={handleConfirmMulti}
                    className="bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831] disabled:opacity-45"
                  >
                    Confirm Basket
                  </button>
                </>
              ) : submitted !== null ? (
                <>
                  <p className="text-sm text-[#29231F]">
                    <span
                      className={`mr-2 font-semibold ${
                        submitted ? 'text-[#182D2B]' : 'text-[#8F2028]'
                      }`}
                    >
                      {submitted ? 'Mission complete —' : 'Saved to Mistake Scroll —'}
                    </span>
                    {submitted ? mission.successFeedbackEn : mission.wrongFeedbackEn}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 bg-[#182D2B] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F] whitespace-nowrap shrink-0"
                  >
                    <span>
                      {mIdx < missions.length - 1 ? 'Next Mission' : 'Finish Missions'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                </>
              ) : (
                <span className="text-xs text-[#29231F]/60">
                  {isCalendarMission
                    ? 'Pin month and day on the wall calendar.'
                    : isPhoneMission
                    ? 'Dial the spoken digits (yāo = 1).'
                    : 'Choose the matching option to advance.'}
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center space-y-4 py-8 text-center">
            <div className="animate-seal-stamp flex h-16 w-16 items-center justify-center border-2 border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]">
              <ChineseText
                zh="功"
                pinyin="gōng"
                size="seal"
                tone="light"
                align="center"
                zhClassName="text-2xl leading-none"
                pinyinClassName="text-[9px] text-[#E5C17B]"
              />
            </div>
            <StarRow stars={stars} size="lg" />
            <ChineseText
              zh="任务完成！"
              pinyin="Rènwu wánchéng!"
              en={`Completed ${score} / ${missions.length} town missions`}
              size="lg"
              tone="dark"
              align="center"
            />
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 bg-[#8F2028] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Missions</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

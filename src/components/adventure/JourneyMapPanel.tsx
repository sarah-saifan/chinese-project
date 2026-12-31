import React from 'react';
import { ArrowRight, Check, Lock, Sparkles } from 'lucide-react';
import {
  AdventureState,
  LessonId,
  computeTotalPracticeStars,
  getLessonCompletionSummary,
} from '../../data/adventureState';
import {
  GameScoresMap,
  MAX_TOTAL_PRACTICE_STARS,
  computeStars,
} from '../../data/games';
import { LESSON_WORLDS, LessonZoneId } from '../../data/lessonWorlds';
import { ChineseText } from '../ChineseText';
import { StarRow } from '../games/StarRow';

type NodeStatus = 'completed' | 'available' | 'locked';

interface JourneyNode {
  key: string;
  zh: string;
  pinyin: string;
  en: string;
  sealChar: string;
  sealPinyin: string;
  status: NodeStatus;
  subLabel?: string;
  stars?: number;
  onEnter?: () => void;
}

interface JourneyMapPanelProps {
  adventure: AdventureState;
  masteredVocab: string[];
  scores: GameScoresMap;
  onJumpLesson: (lessonId: LessonId, zone?: LessonZoneId) => void;
  onOpenLanternSquare?: () => void;
  onOpenAdventureGate?: () => void;
}

export const JourneyMapPanel: React.FC<JourneyMapPanelProps> = ({
  adventure,
  masteredVocab,
  scores,
  onJumpLesson,
  onOpenLanternSquare,
  onOpenAdventureGate,
}) => {
  const l5 = LESSON_WORLDS['lesson-5'];
  const l6 = LESSON_WORLDS['lesson-6'];

  const l5Summary = getLessonCompletionSummary(
    'lesson-5',
    adventure.completedZones,
    masteredVocab,
    scores
  );
  const l6Summary = getLessonCompletionSummary(
    'lesson-6',
    adventure.completedZones,
    masteredVocab,
    scores
  );

  const l5CompletedCount = l5Summary.completedCount;
  const l6CompletedCount = l6Summary.completedCount;
  const l5Complete = l5Summary.isComplete;
  const l6Complete = l6Summary.isComplete;

  const l5Nodes: JourneyNode[] = [
    {
      key: 'l5-vocab',
      zh: '词汇屋',
      pinyin: 'Cíhuì wū',
      en: 'Vocabulary',
      sealChar: '词',
      sealPinyin: 'cí',
      status: l5Summary.vocabDone ? 'completed' : 'available',
      subLabel: `${l5Summary.vocabMastered}/${l5.vocabulary.length} words`,
      onEnter: () => onJumpLesson('lesson-5', 'vocab'),
    },
    {
      key: 'l5-dialogue',
      zh: '对话亭',
      pinyin: 'Duìhuà tíng',
      en: 'Dialogue',
      sealChar: '话',
      sealPinyin: 'huà',
      status: l5Summary.dialogueDone ? 'completed' : 'available',
      onEnter: () => onJumpLesson('lesson-5', 'dialogue'),
    },
    {
      key: 'l5-grammar',
      zh: '语法园',
      pinyin: 'Yǔfǎ yuán',
      en: 'Grammar',
      sealChar: '法',
      sealPinyin: 'fǎ',
      status: l5Summary.grammarDone ? 'completed' : 'available',
      onEnter: () => onJumpLesson('lesson-5', 'grammar'),
    },
    {
      key: 'l5-practice',
      zh: '练习庭',
      pinyin: 'Liànxí tíng',
      en: 'Practice Games',
      sealChar: '练',
      sealPinyin: 'liàn',
      status: l5Summary.practiceDone ? 'completed' : 'available',
      subLabel: `${l5Summary.gameStats.gamesPlayed}/${l5Summary.gameStats.totalScoredGames} scored · ${l5Summary.gameStats.stars}/${l5Summary.gameStats.maxStars} stars`,
      stars: computeStars(l5Summary.gameStats.stars, l5Summary.gameStats.maxStars),
      onEnter: () => onJumpLesson('lesson-5', 'practice'),
    },
    {
      key: 'l5-seal',
      zh: '静院印章',
      pinyin: 'Jìngyuàn yìnzhāng',
      en: 'Courtyard Seal',
      sealChar: '五',
      sealPinyin: 'wǔ',
      status: l5Complete ? 'completed' : 'locked',
      subLabel: l5Complete ? 'Milestone reached' : 'Finish all 4 pavilions',
      onEnter: l5Complete ? () => onJumpLesson('lesson-5', 'intro') : undefined,
    },
  ];

  const l6Nodes: JourneyNode[] = [
    {
      key: 'l6-vocab',
      zh: '词汇铺',
      pinyin: 'Cíhuì pù',
      en: 'Vocabulary',
      sealChar: '货',
      sealPinyin: 'huò',
      status: l6Summary.vocabDone ? 'completed' : 'available',
      subLabel: `${l6Summary.vocabMastered}/${l6.vocabulary.length} words`,
      onEnter: () => onJumpLesson('lesson-6', 'vocab'),
    },
    {
      key: 'l6-dialogue',
      zh: '茶楼驿站',
      pinyin: 'Chálóu yìzhàn',
      en: 'Dialogue',
      sealChar: '谈',
      sealPinyin: 'tán',
      status: l6Summary.dialogueDone ? 'completed' : 'available',
      onEnter: () => onJumpLesson('lesson-6', 'dialogue'),
    },
    {
      key: 'l6-grammar',
      zh: '街心书阁',
      pinyin: 'Jiēxīn shūgé',
      en: 'Grammar',
      sealChar: '诀',
      sealPinyin: 'jué',
      status: l6Summary.grammarDone ? 'completed' : 'available',
      onEnter: () => onJumpLesson('lesson-6', 'grammar'),
    },
    {
      key: 'l6-practice',
      zh: '夜市驿场',
      pinyin: 'Yèshì yìchǎng',
      en: 'Practice Games',
      sealChar: '试',
      sealPinyin: 'shì',
      status: l6Summary.practiceDone ? 'completed' : 'available',
      subLabel: `${l6Summary.gameStats.gamesPlayed}/${l6Summary.gameStats.totalScoredGames} scored · ${l6Summary.gameStats.stars}/${l6Summary.gameStats.maxStars} stars`,
      stars: computeStars(l6Summary.gameStats.stars, l6Summary.gameStats.maxStars),
      onEnter: () => onJumpLesson('lesson-6', 'practice'),
    },
    {
      key: 'l6-seal',
      zh: '夜市印章',
      pinyin: 'Yèshì yìnzhāng',
      en: 'Lantern Seal',
      sealChar: '六',
      sealPinyin: 'liù',
      status: l6Complete ? 'completed' : 'locked',
      subLabel: l6Complete ? 'Milestone reached' : 'Finish all 4 pavilions',
      onEnter: l6Complete ? () => onJumpLesson('lesson-6', 'intro') : undefined,
    },
  ];

  const totalSteps = l5Summary.totalCorePavilions + l6Summary.totalCorePavilions;
  const doneSteps = l5CompletedCount + l6CompletedCount;
  const overallPct = Math.round((doneSteps / totalSteps) * 100);
  const totalPracticeStars = computeTotalPracticeStars(scores);
  const examUnlocked = l5Complete && l6Complete;

  const renderTrail = (
    titleZh: string,
    titlePinyin: string,
    titleEn: string,
    pct: number,
    nodes: JourneyNode[],
    accent: 'jade' | 'imperial'
  ) => (
    <div className="silk-surface imperial-shadow border border-[#D5A34A]/55 p-6 md:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#29231F]/15 pb-4">
        <ChineseText
          zh={titleZh}
          pinyin={titlePinyin}
          en={titleEn}
          size="lg"
          tone="dark"
          align="left"
          pinyinClassName="text-[#8F5B1F]"
        />
        <div className="text-right tabular-nums">
          <p className="text-sm font-bold text-[#8F2028]">{pct}% Complete</p>
          <div className="mt-1.5 h-1.5 w-36 overflow-hidden bg-[#29231F]/12">
            <div
              className={`h-full transition-all duration-500 ${
                accent === 'imperial' ? 'bg-[#8F2028]' : 'bg-[#182D2B]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Horizontal winding town path */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {nodes.map((node) => {
          const isDone = node.status === 'completed';
          const isLocked = node.status === 'locked';

          return (
            <button
              key={node.key}
              type="button"
              disabled={isLocked || !node.onEnter}
              onClick={node.onEnter}
              className={`group relative flex flex-col items-start justify-between gap-3 border p-4 text-left transition-all ${
                isDone
                  ? 'border-[#D5A34A] bg-[#182D2B] text-[#F1E5CC] shadow-md hover:-translate-y-0.5'
                  : isLocked
                  ? 'cursor-not-allowed border-[#29231F]/18 bg-[#29231F]/8 text-[#29231F]/55 opacity-75'
                  : 'border-[#8F2028]/45 bg-white/75 text-[#29231F] hover:border-[#8F2028] hover:-translate-y-0.5'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border ${
                    isDone
                      ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                      : isLocked
                      ? 'border-[#29231F]/25 bg-white/40 text-[#29231F]/50'
                      : 'border-[#8F2028]/40 bg-[#F3DFC8]/75 text-[#8F2028]'
                  }`}
                >
                  {isLocked ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChineseText
                      zh={node.sealChar}
                      pinyin={node.sealPinyin}
                      size="seal"
                      tone="inherit"
                      align="center"
                      zhClassName="text-sm leading-none"
                      pinyinClassName="text-[7px] opacity-85"
                    />
                  )}
                </span>

                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${
                    isDone
                      ? 'text-[#E5C17B]'
                      : isLocked
                      ? 'text-[#29231F]/50'
                      : 'text-[#8F2028]'
                  }`}
                >
                  {isDone ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3 w-3" /> Done
                    </span>
                  ) : isLocked ? (
                    'Locked'
                  ) : (
                    'Available'
                  )}
                </span>
              </div>

              <div>
                <ChineseText
                  zh={node.zh}
                  pinyin={node.pinyin}
                  en={node.en}
                  size="sm"
                  tone={isDone ? 'light' : 'dark'}
                  align="left"
                />
                {node.subLabel && (
                  <p
                    className={`mt-1 text-[11px] tabular-nums ${
                      isDone ? 'text-[#E5C17B]/85' : 'text-[#29231F]/65'
                    }`}
                  >
                    {node.subLabel}
                  </p>
                )}
              </div>

              {typeof node.stars === 'number' && node.stars > 0 && (
                <StarRow stars={node.stars} size="sm" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Overall Town Journey Banner */}
      <div className="lacquer-surface border border-[#D5A34A]/55 p-6 md:p-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-xl">
          <ChineseText
            zh="学游图"
            pinyin="Xuéyóu tú"
            en="Learning Journey Map"
            size="lg"
            tone="light"
            align="left"
          />
          <p className="text-sm text-[#F1E5CC]/82">
            Trace your steps from the sunlit Courtyard of Lesson 5 through the lantern-lit Street of Lesson 6. Select any available or completed stop to revisit it.
          </p>
        </div>

        <div className="shrink-0 space-y-2 md:text-right tabular-nums">
          <p className="font-display text-3xl font-bold text-[#E5C17B]">
            {overallPct}%
          </p>
          <p className="text-xs text-[#F1E5CC]/75">
            {doneSteps} of {totalSteps} core pavilions completed · {totalPracticeStars} / {MAX_TOTAL_PRACTICE_STARS} stars
          </p>
          <div className="h-2 w-48 overflow-hidden bg-[#F1E5CC]/15 md:ml-auto">
            <div
              className="h-full bg-[#D5A34A] transition-all duration-700"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-[#F1E5CC]/80">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 bg-[#D5A34A]" /> Completed
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 bg-[#8F2028]" /> Available
        </span>
        <span className="inline-flex items-center gap-2">
          <Lock className="h-3 w-3 text-[#F1E5CC]/55" /> Locked Milestone
        </span>
      </div>

      {renderTrail(
        '第五课 · 今天我休息',
        'Dì wǔ kè · Jīntiān wǒ xiūxi',
        'Lesson 5 · Sunlit Courtyard Path',
        Math.round((l5CompletedCount / 4) * 100),
        l5Nodes,
        'jade'
      )}

      {renderTrail(
        '第六课 · 你的手机号是多少？',
        'Dì liù kè · Nǐ de shǒujī hào shì duōshao?',
        'Lesson 6 · Evening Lantern Street Path',
        Math.round((l6CompletedCount / 4) * 100),
        l6Nodes,
        'imperial'
      )}

      {/* Beyond the Academy — Festival Square & Adventure Gate */}
      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={onOpenLanternSquare}
          disabled={!onOpenLanternSquare}
          className="group lacquer-surface flex items-center justify-between gap-4 border border-[#D5A34A]/45 p-5 text-left transition-all hover:border-[#E5C17B]"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#E5C17B]">
              <Sparkles className="h-3 w-3" /> Available
            </span>
            <ChineseText
              zh="灯市广场"
              pinyin="Dēngshì Guǎngchǎng"
              en="Lantern Square · Festival Games"
              size="md"
              tone="light"
              align="left"
            />
          </div>
          <ArrowRight className="h-4 w-4 text-[#E5C17B] transition-transform group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={onOpenAdventureGate}
          disabled={!onOpenAdventureGate}
          className="group lacquer-surface flex items-center justify-between gap-4 border border-[#D5A34A]/35 p-5 text-left transition-all hover:border-[#E5C17B]"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#E5C17B]/85">
              {examUnlocked ? (
                <>
                  <Check className="h-3 w-3" /> Ready for Final Exam Preview
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" /> Complete Lessons 5 &amp; 6 to prepare
                </>
              )}
            </span>
            <ChineseText
              zh="冒险之门"
              pinyin="Màoxiǎn zhī Mén"
              en="Adventure Gate · Official Final Exam"
              size="md"
              tone="light"
              align="left"
            />
          </div>
          <ArrowRight className="h-4 w-4 text-[#E5C17B] transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};

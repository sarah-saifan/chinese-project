import React from 'react';
import { Award, Lock, Star } from 'lucide-react';
import {
  ACHIEVEMENTS,
  computeLanternSquareStars,
  computeTotalPracticeStars,
  countLessonGameStars,
  evaluateAchievements,
} from '../../data/adventureState';
import { GameScoresMap, MAX_TOTAL_PRACTICE_STARS } from '../../data/games';
import { ChineseText } from '../ChineseText';

interface RewardsPavilionProps {
  completedZones: string[];
  masteredVocab: string[];
  scores: GameScoresMap;
}

export const RewardsPavilion: React.FC<RewardsPavilionProps> = ({
  completedZones,
  masteredVocab,
  scores,
}) => {
  const unlockedIds = evaluateAchievements(completedZones, masteredVocab, scores);
  const totalStars = computeTotalPracticeStars(scores);
  const l5Stats = countLessonGameStars('lesson-5', scores);
  const l6Stats = countLessonGameStars('lesson-6', scores);
  const squareStats = computeLanternSquareStars(scores);

  return (
    <div className="space-y-6">
      {/* Header Pavilion Banner */}
      <div className="lacquer-surface border border-[#D5A34A]/55 p-6 md:p-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-xl">
          <ChineseText
            zh="博古阁"
            pinyin="Bógǔ gé"
            en="Rewards & Achievement Pavilion"
            size="lg"
            tone="light"
            align="left"
          />
          <p className="text-sm text-[#F1E5CC]/82">
            Collect carved crimson seals and glowing practice stars as you explore Lessons 5 and 6.
          </p>
        </div>

        <div className="flex items-center gap-4 border border-[#E5C17B]/55 bg-[#10201E]/80 px-5 py-3.5 shrink-0">
          <Star className="h-7 w-7 animate-float-lantern fill-[#E5C17B] text-[#E5C17B]" />
          <div className="tabular-nums">
            <p className="font-display text-2xl font-bold text-[#F1E5CC]">
              {totalStars} / {MAX_TOTAL_PRACTICE_STARS} Stars
            </p>
            <p className="text-xs text-[#E5C17B]">
              {unlockedIds.length} / {ACHIEVEMENTS.length} Seals Collected
            </p>
            <p className="mt-0.5 text-[10px] text-[#F1E5CC]/70">
              L5: {l5Stats.stars}/{l5Stats.maxStars} · L6: {l6Stats.stars}/{l6Stats.maxStars} · Square: {squareStats.stars}/{squareStats.maxStars}
            </p>
          </div>
        </div>
      </div>

      {/* Explicit Separation Notice */}
      <div className="border-l-2 border-[#D5A34A] bg-[#10201E]/70 px-5 py-3 text-xs leading-relaxed text-[#F1E5CC]/82">
        <strong className="text-[#E5C17B]">Note:</strong> Practice stars and achievement seals celebrate your learning journey and are kept completely separate from official final exam scores and leaderboard rankings. They never affect your exam result.
      </div>

      {/* Carved Seal Collection Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = unlockedIds.includes(ach.id);
          return (
            <div
              key={ach.id}
              className={`flex flex-col justify-between gap-4 border p-5 transition-all duration-300 ${
                unlocked
                  ? 'silk-surface imperial-shadow border-[#D5A34A] hover:-translate-y-0.5'
                  : 'border-[#D5A34A]/22 bg-[#10201E]/60 text-[#F1E5CC]/55'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-14 w-14 items-center justify-center border-2 ${
                    unlocked
                      ? 'animate-scene-arrive border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC] shadow-[0_6px_18px_rgba(143,32,40,0.45)]'
                      : 'border-[#D5A34A]/25 bg-[#182D2B]/70 text-[#F1E5CC]/35'
                  }`}
                >
                  {unlocked ? (
                    <ChineseText
                      zh={ach.sealChar}
                      pinyin={ach.sealPinyin}
                      size="seal"
                      tone="light"
                      align="center"
                      zhClassName="text-2xl leading-none"
                      pinyinClassName="text-[9px] text-[#E5C17B] mt-0.5"
                    />
                  ) : (
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>

                {unlocked && (
                  <Award className="h-4 w-4 text-[#8F2028]" aria-hidden="true" />
                )}
              </div>

              <div className="space-y-1.5">
                <ChineseText
                  zh={ach.titleZh}
                  pinyin={ach.titlePinyin}
                  en={ach.titleEn}
                  size="sm"
                  tone={unlocked ? 'dark' : 'light'}
                  align="left"
                />
                <p
                  className={`text-xs leading-relaxed ${
                    unlocked ? 'text-[#29231F]/78' : 'text-[#F1E5CC]/52'
                  }`}
                >
                  {ach.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

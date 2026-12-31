import React from 'react';
import { Backpack, BookOpen, Check, Compass, Lock, MapPin, ScrollText, Users, X } from 'lucide-react';
import { L6StoryState, deriveL6QuestSteps } from '../../data/storyState';
import { LESSON_WORLDS } from '../../data/lessonWorlds';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';

interface AdventureJournalDrawerProps {
  story: L6StoryState;
  onClose: () => void;
  onResetStory: () => void;
}

const LOCATION_META: Record<
  'street' | 'supermarket' | 'food-stall',
  { zh: string; pinyin: string; en: string }
> = {
  street: { zh: '华灯夜市', pinyin: 'Huádēng yèshì', en: 'Evening Shopping Street' },
  supermarket: { zh: '街角超市', pinyin: 'Jiējiǎo chāoshì', en: 'Corner Supermarket' },
  'food-stall': { zh: '晚饭食摊', pinyin: 'Wǎnfàn shítān', en: 'Lantern Food Stall' },
};

export const AdventureJournalDrawer: React.FC<AdventureJournalDrawerProps> = ({
  story,
  onClose,
  onResetStory,
}) => {
  const questSteps = deriveL6QuestSteps(story.flags);
  const [charLiMin, charChenAyi] = LESSON_WORLDS['lesson-6'].characters;
  const [charMrLin] = LESSON_WORLDS['lesson-5'].characters;
  const chars = [
    {
      id: 'li-min' as const,
      char: charLiMin,
      relationship: story.flags.exchangedPhone
        ? 'Close friend · Saved phone number'
        : story.flags.hasShoppingList
        ? 'Friend waiting for groceries'
        : 'University fellow nearby',
    },
    {
      id: 'chen-ayi' as const,
      char: charChenAyi,
      relationship: story.flags.completedDinner
        ? 'Warm host · Shared evening dinner'
        : story.flags.talkedToAuntie
        ? 'Helpful shopkeeper · Gave shelf directions'
        : 'Corner market keeper',
    },
    {
      id: 'lin-xiansheng' as const,
      char: charMrLin,
      relationship: story.flags.talkedToMrLin
        ? 'Familiar face from Lesson 5 · Resting this evening'
        : 'Scholar from the sunlit courtyard (Lesson 5)',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1615]/76"
      role="dialog"
      aria-modal="true"
      aria-label="Travel Journal"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="animate-scene-arrive silk-surface adventure-scroll relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto border-l-2 border-[#D5A34A] shadow-2xl">
        {/* Bound Journal Header */}
        <div className="flex items-start justify-between border-b border-[#29231F]/15 bg-[#10201E] px-6 py-5 text-[#F1E5CC]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#8F2028] text-[#E5C17B]">
              <ScrollText className="h-5 w-5" />
            </span>
            <ChineseText
              zh="旅人游记"
              pinyin="Lǚrén yóujì"
              en="The Lost Shopping List · Journal"
              size="md"
              tone="light"
              align="left"
              zhClassName="text-xl leading-none"
              pinyinClassName="text-[11px] text-[#E5C17B]"
              enClassName="text-[11px] text-[#F1E5CC]/78"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal"
            className="flex h-8 w-8 items-center justify-center border border-[#D5A34A]/45 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-7 p-6">
          {/* Quest Progression */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
              <Compass className="h-4 w-4" />
              <span>Story Objectives</span>
            </div>

            <div className="space-y-2.5">
              {questSteps.map((step) => (
                <div
                  key={step.id}
                  className={`flex items-start gap-3 border p-3.5 transition-colors ${
                    step.status === 'active'
                      ? 'border-[#8F2028] bg-[#F3DFC8]/75 shadow-sm'
                      : step.status === 'completed'
                      ? 'border-[#182D2B]/30 bg-[#182D2B]/8'
                      : 'border-[#29231F]/12 bg-white/45 opacity-60'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                      step.status === 'completed'
                        ? 'border-[#182D2B] bg-[#182D2B] text-[#E5C17B]'
                        : step.status === 'active'
                        ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                        : 'border-[#29231F]/30 text-[#29231F]/40'
                    }`}
                  >
                    {step.status === 'completed' ? (
                      <Check className="h-3 w-3" />
                    ) : step.status === 'locked' ? (
                      <Lock className="h-2.5 w-2.5" />
                    ) : (
                      '•'
                    )}
                  </span>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <ChineseText
                      zh={step.zh}
                      pinyin={step.pinyin}
                      en={step.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm leading-none"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-xs font-semibold text-[#29231F]"
                    />
                    <p className="pt-0.5 text-[11px] leading-relaxed text-[#29231F]/75">
                      {step.detailEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Collected Inventory */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
              <Backpack className="h-4 w-4" />
              <span>Travel Bag ({story.inventory.length})</span>
            </div>

            {story.inventory.length === 0 ? (
              <p className="border border-dashed border-[#29231F]/22 bg-white/45 p-3.5 text-xs italic text-[#29231F]/60">
                Your travel bag is empty. Talk with Li Min to begin your errand.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {story.inventory.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 border border-[#D5A34A]/60 bg-white/80 p-3"
                  >
                    {item.vocabId && (
                      <VocabIllustration id={item.vocabId} accent="imperial" />
                    )}
                    <ChineseText
                      zh={item.zh}
                      pinyin={item.pinyin}
                      en={item.en}
                      size="xs"
                      tone="dark"
                      align="left"
                    />
                    <p className="text-[10px] text-[#29231F]/65 leading-snug">
                      {item.noteEn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Discovered Words */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
              <BookOpen className="h-4 w-4" />
              <span>Collected Words ({story.discoveredVocab.length})</span>
            </div>

            {story.discoveredVocab.length === 0 ? (
              <p className="border border-dashed border-[#29231F]/22 bg-white/45 p-3.5 text-xs italic text-[#29231F]/60">
                Inspect signs, market goods, and talk with neighbors to record new words here.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {story.discoveredVocab.map((word) => (
                  <div
                    key={word.zh}
                    className="border border-[#D5A34A]/55 bg-white/80 px-3 py-2 shadow-sm"
                  >
                    <ChineseText
                      zh={word.zh}
                      pinyin={word.pinyin}
                      en={word.en}
                      size="xs"
                      tone="dark"
                      align="left"
                      zhClassName="text-sm leading-none"
                      pinyinClassName="text-[10px] text-[#8F5B1F]"
                      enClassName="text-[10px] text-[#29231F]/70"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Characters Met */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
              <Users className="h-4 w-4" />
              <span>People You Know</span>
            </div>
            <div className="space-y-2.5">
              {chars.map(({ id, char, relationship }) => {
                const met = story.metCharacters.includes(id);
                return (
                  <div
                    key={id}
                    className={`flex items-center gap-3 border p-3 ${
                      met
                        ? 'border-[#D5A34A]/55 bg-white/80'
                        : 'border-[#29231F]/12 bg-white/40 opacity-60'
                    }`}
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#D5A34A]/70 bg-[#182D2B]">
                      <img
                        src={char.portraitUrl}
                        alt={char.en}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <ChineseText
                        zh={char.zh}
                        pinyin={char.pinyin}
                        en={char.en}
                        size="xs"
                        tone="dark"
                        align="left"
                      />
                      <p className="mt-0.5 text-[10px] text-[#29231F]/70">{relationship}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Discovered Places */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
              <MapPin className="h-4 w-4" />
              <span>Discovered Places</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {story.discoveredLocations.map((locId) => {
                const meta = LOCATION_META[locId];
                return (
                  <div
                    key={locId}
                    className="border border-[#182D2B]/35 bg-[#182D2B]/8 px-3 py-2"
                  >
                    <ChineseText
                      zh={meta.zh}
                      pinyin={meta.pinyin}
                      en={meta.en}
                      size="xs"
                      tone="dark"
                      align="left"
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Story Log */}
          {story.storyLog.length > 0 && (
            <section className="space-y-2 border-t border-[#29231F]/15 pt-4">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#8F5B1F] uppercase">
                Recent Notes
              </p>
              <ul className="space-y-1.5 text-[11px] leading-relaxed text-[#29231F]/78">
                {story.storyLog.slice(0, 5).map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-[#8F2028]">·</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="border-t border-[#29231F]/15 bg-[#E8D8B8]/70 px-6 py-4">
          <button
            type="button"
            onClick={onResetStory}
            className="text-xs font-medium text-[#8F2028] underline-offset-4 hover:underline"
          >
            Restart This Story Chapter
          </button>
        </div>
      </aside>
    </div>
  );
};

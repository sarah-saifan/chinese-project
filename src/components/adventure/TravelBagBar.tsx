import React from 'react';
import { Backpack, Check, ScrollText } from 'lucide-react';
import { InventoryItem, L6StoryFlags } from '../../data/storyState';
import { ChineseText } from '../ChineseText';

interface TravelBagBarProps {
  inventory: InventoryItem[];
  flags: L6StoryFlags;
  onInspectList: () => void;
  onOpenJournal: () => void;
}

export const TravelBagBar: React.FC<TravelBagBarProps> = ({
  inventory,
  flags,
  onInspectList,
  onOpenJournal,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5A34A]/35 bg-[#10201E]/95 px-4 py-3 backdrop-blur-md md:px-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 pr-2 text-[#E5C17B] border-r border-[#D5A34A]/25">
          <Backpack className="h-4 w-4 shrink-0" />
          <ChineseText
            zh="行囊"
            pinyin="Xíngnáng"
            size="xs"
            tone="light"
            align="left"
            zhClassName="text-xs leading-none"
            pinyinClassName="text-[8px] text-[#E5C17B]"
          />
        </div>

        {inventory.length === 0 ? (
          <span className="text-[11px] italic text-[#F1E5CC]/50">
            Empty bag — explore &amp; speak with neighbors
          </span>
        ) : (
          inventory.map((item) => {
            const isList = item.id === 'shopping-list';
            const content = (
              <>
                <ChineseText
                  zh={item.zh}
                  pinyin={item.pinyin}
                  size="xs"
                  tone="light"
                  align="left"
                  zhClassName="text-xs leading-none"
                  pinyinClassName="text-[8px] text-[#E5C17B]"
                />
                {isList && flags.collectedMilk && flags.collectedBaozi && (
                  <Check className="h-3 w-3 shrink-0 text-[#E5C17B]" />
                )}
              </>
            );
            return isList ? (
              <button
                key={item.id}
                type="button"
                onClick={onInspectList}
                className="inline-flex items-center gap-2 border border-[#E5C17B]/75 bg-[#8F2028]/85 px-3 py-1.5 transition-colors hover:bg-[#A92831]"
                title="Inspect shopping list"
              >
                {content}
              </button>
            ) : (
              <div
                key={item.id}
                className="inline-flex items-center gap-2 border border-[#D5A34A]/45 bg-[#182D2B]/90 px-3 py-1.5"
              >
                {content}
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        onClick={onOpenJournal}
        className="inline-flex items-center gap-2 border border-[#D5A34A]/55 bg-[#182D2B] px-3.5 py-2 text-xs font-medium text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
      >
        <ScrollText className="h-3.5 w-3.5" />
        <ChineseText
          zh="游记"
          pinyin="Yóujì"
          size="xs"
          tone="inherit"
          align="left"
          zhClassName="text-xs leading-none"
          pinyinClassName="text-[8px] opacity-85"
        />
      </button>
    </div>
  );
};

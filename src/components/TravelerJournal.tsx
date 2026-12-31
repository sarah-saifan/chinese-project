import React from 'react';
import { ArrowRight, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { ALL_VOCAB, DISTRICTS, DistrictId } from '../data/curriculum';
import { ChineseText } from './ChineseText';

interface TravelerJournalProps {
  open: boolean;
  onClose: () => void;
  earnedSeals: DistrictId[];
  masteredVocab: string[];
  muted: boolean;
  onToggleMute: () => void;
  onSelectDistrict: (id: DistrictId) => void;
  onResetProgress: () => void;
}

export const TravelerJournal: React.FC<TravelerJournalProps> = ({
  open,
  onClose,
  earnedSeals,
  masteredVocab,
  muted,
  onToggleMute,
  onSelectDistrict,
  onResetProgress,
}) => {
  if (!open) return null;

  const l5Total = ALL_VOCAB.filter((v) => v.lesson === 'Lesson 5').length;
  const l5Done = ALL_VOCAB.filter(
    (v) => v.lesson === 'Lesson 5' && masteredVocab.includes(v.id)
  ).length;

  const l6Total = ALL_VOCAB.filter((v) => v.lesson === 'Lesson 6').length;
  const l6Done = ALL_VOCAB.filter(
    (v) => v.lesson === 'Lesson 6' && masteredVocab.includes(v.id)
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#10201E]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Traveler Journal"
      onClick={onClose}
    >
      <aside
        className="adventure-scroll flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[#D5A34A]/45 bg-[#10201E] p-7 text-[#F1E5CC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-8">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[#D5A34A]/25 pb-5">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#E5C17B] uppercase">
                Traveler’s Scroll
              </p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#F1E5CC]">
                Journey Journal
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close journal"
              className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/35 text-[#F1E5CC]/80 transition-colors hover:border-[#E5C17B] hover:text-[#E5C17B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Vocabulary Mastery Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-[#D5A34A]/30 bg-[#182D2B]/70 p-4">
              <p className="text-xs text-[#E5C17B]">Lesson 5</p>
              <p className="mt-1 font-display text-2xl font-semibold text-[#F1E5CC] tabular-nums">
                {l5Done}/{l5Total}
              </p>
              <p className="mt-0.5 text-xs text-[#F1E5CC]/65">Words mastered</p>
            </div>
            <div className="border border-[#D5A34A]/30 bg-[#182D2B]/70 p-4">
              <p className="text-xs text-[#E5C17B]">Lesson 6</p>
              <p className="mt-1 font-display text-2xl font-semibold text-[#F1E5CC] tabular-nums">
                {l6Done}/{l6Total}
              </p>
              <p className="mt-0.5 text-xs text-[#F1E5CC]/65">Words mastered</p>
            </div>
          </div>

          {/* Imperial District Seals */}
          <div>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium tracking-[0.16em] text-[#E5C17B] uppercase">
                District Seals
              </span>
              <span className="text-[#F1E5CC]/70 tabular-nums">
                {earnedSeals.length} / {DISTRICTS.length} collected
              </span>
            </div>

            <div className="divide-y divide-[#D5A34A]/20 border-y border-[#D5A34A]/20">
              {DISTRICTS.map((d) => {
                const sealed = earnedSeals.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onSelectDistrict(d.id);
                      onClose();
                    }}
                    className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-[#182D2B]/55"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center border transition-colors ${
                          sealed
                            ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                            : 'border-[#D5A34A]/30 bg-[#182D2B]/50 text-[#F1E5CC]/45'
                        }`}
                      >
                        <ChineseText
                          zh={d.sealChar}
                          pinyin={d.sealPinyin}
                          size="seal"
                          tone="inherit"
                          align="center"
                          zhClassName="text-lg leading-none"
                          pinyinClassName={`text-[9px] mt-0.5 ${sealed ? 'text-[#E5C17B]' : 'text-[#E5C17B]/45'}`}
                        />
                      </span>
                      <div>
                        <ChineseText
                          zh={d.hanziName}
                          pinyin={d.pinyinName}
                          en={`${d.englishName} · ${d.lesson}`}
                          size="sm"
                          tone="light"
                          align="left"
                          zhClassName="text-base leading-none"
                          pinyinClassName="text-[11px] text-[#E5C17B]/88"
                          enClassName="text-xs text-[#F1E5CC]/68"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#E5C17B]/80 shrink-0">
                      <span>{sealed ? 'Sealed' : 'Visit'}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="mt-10 flex items-center justify-between border-t border-[#D5A34A]/25 pt-5 text-xs">
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-2 text-[#F1E5CC]/80 transition-colors hover:text-[#E5C17B]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{muted ? 'Audio Muted' : 'Audio On'}</span>
          </button>

          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 text-[#F1E5CC]/60 transition-colors hover:text-[#E5C17B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Progress</span>
          </button>
        </div>
      </aside>
    </div>
  );
};

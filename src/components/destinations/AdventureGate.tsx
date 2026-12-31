import React, { useState } from 'react';
import { ArrowRight, Lock, ScrollText } from 'lucide-react';
import { ASSETS } from '../../data/curriculum';
import { MainDestinationId } from '../../data/destinations';
import { playChime } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { LocationBreadcrumb } from '../LocationBreadcrumb';

interface AdventureGateProps {
  muted: boolean;
  onReturnToCity: () => void;
  onNavigateDestination: (id: MainDestinationId) => void;
}

export const AdventureGate: React.FC<AdventureGateProps> = ({
  muted,
  onReturnToCity,
  onNavigateDestination,
}) => {
  const [sealRevealed, setSealRevealed] = useState(false);

  const handleToggleSeal = () => {
    playChime('select', muted);
    setSealRevealed((prev) => !prev);
  };

  return (
    <section
      className="animate-scene-arrive relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#10201E]"
      aria-label="Adventure Gate — Final Exam"
    >
      {/* Mysterious twilight imperial gate backdrop */}
      <div className="absolute inset-0 bg-[#10201E]">
        <img
          src={ASSETS.heroGate}
          alt="A mysterious ancient Chinese city gate shrouded in evening mist and glowing red lanterns"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-50"
          style={{ filter: 'brightness(0.76) contrast(1.08) saturate(0.88)' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 56% at 50% 45%, rgba(24, 45, 43, 0.25) 0%, rgba(16, 32, 30, 0.78) 68%, rgba(10, 20, 19, 0.96) 100%)',
          }}
          aria-hidden="true"
        />
      </div>

      <AtmosphereOverlay intensity="rich" />

      <div className="relative z-10 mx-auto max-w-[1180px] px-5 pb-16 pt-7 md:px-10 md:pt-10">
        <LocationBreadcrumb
          currentZh="冒险之门"
          currentPinyin="Màoxiǎn zhī Mén"
          currentEn="Adventure Gate"
          onReturnToCity={onReturnToCity}
        />

        {/* Ceremonial Centerpiece Threshold */}
        <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center border border-[#D5A34A]/70 bg-[#10201E]/80 shadow-[0_0_40px_rgba(213,163,74,0.22)]">
            <ChineseText
              zh="门"
              pinyin="mén"
              size="seal"
              tone="light"
              align="center"
              zhClassName="text-4xl text-[#E5C17B] leading-none"
              pinyinClassName="text-xs text-[#E5C17B]/85 mt-1"
            />
          </div>

          <p className="text-xs font-medium tracking-[0.26em] text-[#E5C17B] uppercase">
            Final Exam Sanctuary · Sealed Threshold
          </p>

          <div className="mt-4">
            <ChineseText
              as="h1"
              zh="冒险之门"
              pinyin="Màoxiǎn zhī Mén"
              en="Adventure Gate"
              size="xl"
              tone="light"
              align="center"
              zhClassName="text-4xl md:text-6xl leading-none"
              pinyinClassName="text-base md:text-lg text-[#E5C17B] mt-2"
              enClassName="font-display text-lg md:text-2xl tracking-[0.14em] text-[#F1E5CC]/90 mt-1"
            />
          </div>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#F1E5CC]/82 md:text-base">
            Beyond this quiet gate waits the final examination uniting New HSK Course 1, Lessons 5 and 6. For now, the doors remain calmly sealed while your journey through the city unfolds.
          </p>

          {/* Two Required Chapter Seals Display */}
          <div className="mt-10 grid w-full max-w-xl gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigateDestination('academy')}
              className="group flex flex-col items-center border border-[#D5A34A]/40 bg-[#10201E]/78 p-5 backdrop-blur-sm transition-all duration-200 hover:border-[#E5C17B] hover:bg-[#182D2B]/85"
            >
              <span className="text-[11px] tracking-[0.16em] text-[#E5C17B]/80 uppercase">
                Chapter I · Lesson 5
              </span>
              <ChineseText
                zh="今天我休息"
                pinyin="Jīntiān wǒ xiūxi"
                en="Today I Am Off"
                size="md"
                tone="light"
                align="center"
                className="mt-2.5"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigateDestination('academy')}
              className="group flex flex-col items-center border border-[#D5A34A]/40 bg-[#10201E]/78 p-5 backdrop-blur-sm transition-all duration-200 hover:border-[#E5C17B] hover:bg-[#182D2B]/85"
            >
              <span className="text-[11px] tracking-[0.16em] text-[#E5C17B]/80 uppercase">
                Chapter II · Lesson 6
              </span>
              <ChineseText
                zh="你的手机号是多少？"
                pinyin="Nǐ de shǒujī hào shì duōshao?"
                en="What Is Your Mobile Number?"
                size="md"
                tone="light"
                align="center"
                className="mt-2.5"
              />
            </button>
          </div>

          {/* Interactive Gate Seal Inspection Control */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleToggleSeal}
              className="inline-flex items-center gap-2.5 border border-[#E5C17B]/80 bg-[#8F2028] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#F1E5CC] transition-all duration-200 hover:bg-[#A92831] whitespace-nowrap"
            >
              <ScrollText className="h-4 w-4 text-[#E5C17B]" />
              <span className="font-display">
                {sealRevealed ? 'HIDE INSCRIPTION' : 'INSPECT GATE SEAL'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateDestination('academy')}
              className="inline-flex items-center gap-2.5 border border-[#D5A34A]/45 bg-[#10201E]/75 px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] transition-colors hover:border-[#E5C17B] whitespace-nowrap"
            >
              <span>Go to Academy</span>
              <ArrowRight className="h-4 w-4 text-[#E5C17B]" />
            </button>
          </div>

          {/* Revealed Ceremonial Inscription Panel */}
          {sealRevealed && (
            <div className="silk-surface imperial-shadow mt-8 w-full max-w-xl border border-[#D5A34A]/65 p-7 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#8F2028] uppercase">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gatekeeper’s Inscription</span>
              </div>

              <div className="mt-3">
                <ChineseText
                  zh="结业大考，静候佳音"
                  pinyin="Jiéyè dàkǎo, jìng hòu jiāyīn"
                  en="The final examination awaits quietly ahead."
                  size="lg"
                  tone="dark"
                  align="left"
                />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#29231F]/80">
                This chamber is reserved for the comprehensive assessment covering listening, dates, daily abilities, phone numbers, and market conversations. No exam questions are active yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

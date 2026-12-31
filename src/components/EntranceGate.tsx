import React, { useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '../data/curriculum';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { ChineseText } from './ChineseText';

interface EntranceGateProps {
  onEnter: () => void;
  muted: boolean;
  onToggleMute: () => void;
  hasProgress: boolean;
}

export const EntranceGate: React.FC<EntranceGateProps> = ({
  onEnter,
  muted,
  onToggleMute,
  hasProgress,
}) => {
  const [exiting, setExiting] = useState(false);

  const handleEnterClick = () => {
    if (exiting) return;
    setExiting(true);
    onEnter();
  };

  return (
    <main
      className={`relative min-h-screen w-full overflow-hidden bg-[#10201E] transition-all duration-700 ${
        exiting ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Full-bleed painted imperial city gate artwork with gentle slow camera breath */}
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#29231F] via-[#182D2B] to-[#10201E]">
        <img
          src={ASSETS.heroGate}
          alt="A magnificent traditional Chinese city gate glowing with red lanterns at warm sunset"
          referrerPolicy="no-referrer"
          className="animate-slow-pan h-full w-full object-cover object-center"
        />
      </div>

      {/* Measured atmospheric scrim for crisp contrast without obscuring the archway & city beyond */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(16, 32, 30, 0.24) 0%, rgba(16, 32, 30, 0.56) 62%, rgba(16, 32, 30, 0.86) 100%), linear-gradient(180deg, rgba(16, 32, 30, 0.45) 0%, rgba(16, 32, 30, 0.14) 38%, rgba(16, 32, 30, 0.62) 78%, rgba(16, 32, 30, 0.90) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Ambient warm glow behind the central archway */}
      <div
        className="pointer-events-none absolute left-1/2 top-[48%] h-[46vh] w-[42vw] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{ background: 'rgba(213, 163, 74, 0.14)' }}
        aria-hidden="true"
      />

      <AtmosphereOverlay intensity="rich" />

      {/* Quiet corner audio toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="absolute right-6 top-6 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#D5A34A]/35 bg-[#10201E]/60 text-[#F1E5CC]/90 backdrop-blur-sm transition-colors duration-200 hover:border-[#D5A34A] hover:bg-[#182D2B]/85 hover:text-[#D5A34A]"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {/* Main centered entrance lockup — unboxed editorial presence framing the gate */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-between px-6 py-12 text-center md:py-16">
        {/* Top quiet editorial mark */}
        <p className="text-xs font-medium tracking-[0.26em] text-[#E5C17B]/90 uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
          New HSK Course 1 · Lessons 5 &amp; 6
        </p>

        {/* Centerpiece Title & Subtitle */}
        <div className="my-auto flex max-w-3xl flex-col items-center pt-10 md:pt-14">
          {/* Traditional subtle ornament divider */}
          <div className="mb-5 flex items-center gap-4 opacity-90" aria-hidden="true">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#D5A34A]" />
            <span className="h-2 w-2 rotate-45 border border-[#D5A34A] bg-[#8F2028]" />
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#D5A34A]" />
          </div>

          <ChineseText
            as="h1"
            zh="中国之旅"
            pinyin="Zhōngguó zhī lǚ"
            size="hero"
            tone="light"
            align="center"
            zhStyle={{
              fontSize: 'clamp(3.25rem, 8.5vw, 6.2rem)',
              letterSpacing: '0.16em',
            }}
            zhClassName="drop-shadow-[0_6px_28px_rgba(16,32,30,0.95)]"
            pinyinClassName="text-[#E5C17B]/90 drop-shadow-[0_2px_12px_rgba(16,32,30,0.95)]"
          />

          <h2
            className="font-display mt-3 font-semibold text-[#E5C17B] drop-shadow-[0_4px_20px_rgba(16,32,30,0.95)]"
            style={{
              fontSize: 'clamp(1.35rem, 3.2vw, 2.5rem)',
              letterSpacing: '0.14em',
              textWrap: 'balance',
            }}
          >
            Your Chinese Adventure
          </h2>

          <p className="mt-5 max-w-md text-base leading-relaxed text-[#F1E5CC]/92 drop-shadow-[0_2px_12px_rgba(16,32,30,0.95)] md:text-lg">
            Every journey begins with a single step.
          </p>

          {/* Prominent Imperial Red & Antique Gold Action Button */}
          <div className="mt-10 md:mt-12">
            <button
              type="button"
              onClick={handleEnterClick}
              className="group relative inline-flex items-center gap-3 overflow-hidden border border-[#D5A34A]/80 bg-[#8F2028] px-10 py-4 text-sm font-semibold tracking-[0.2em] text-[#F1E5CC] shadow-[0_14px_40px_rgba(16,32,30,0.75),0_0_28px_rgba(143,32,40,0.38)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E5C17B] hover:bg-[#A92831] hover:shadow-[0_18px_46px_rgba(16,32,30,0.85),0_0_38px_rgba(213,163,74,0.32)] active:translate-y-0 whitespace-nowrap shrink-0"
            >
              {/* Subtle silk light sheen sweep on hover */}
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#F1E5CC]/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                aria-hidden="true"
              />
              <span className="font-display relative z-10 text-sm tracking-[0.22em] md:text-[15px]">
                ENTER THE CITY
              </span>
              <ArrowRight className="relative z-10 h-4 w-4 text-[#E5C17B] transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </div>
          {hasProgress && (
            <p className="mt-4 text-xs tracking-[0.14em] text-[#E5C17B]/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              Welcome back — your journey seals are preserved.
            </p>
          )}
        </div>

        {/* Bottom calm proverb with Pinyin directly underneath */}
        <ChineseText
          as="p"
          zh="千里之行 · 始于足下"
          pinyin="Qiān lǐ zhī xíng · Shǐ yú zú xià"
          size="xs"
          tone="light"
          align="center"
          zhClassName="text-xs tracking-[0.22em] text-[#F1E5CC]/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
          pinyinClassName="text-[11px] tracking-[0.06em] text-[#E5C17B]/78 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
        />
      </div>
    </main>
  );
};

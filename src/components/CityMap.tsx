import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ASSETS } from '../data/curriculum';
import {
  CITY_DESTINATIONS,
  CityDestination,
  MainDestinationId,
} from '../data/destinations';
import { AtmosphereOverlay } from './AtmosphereOverlay';
import { ChineseText } from './ChineseText';

interface CityMapProps {
  onSelectDestination: (id: MainDestinationId) => void;
  visitedDestinations: MainDestinationId[];
}

export const CityMap: React.FC<CityMapProps> = ({
  onSelectDestination,
  visitedDestinations,
}) => {
  const [hoveredId, setHoveredId] = useState<MainDestinationId | null>(null);
  const [focusedId, setFocusedId] = useState<MainDestinationId>('academy');

  const activeId = hoveredId ?? focusedId;
  const activeDest: CityDestination =
    CITY_DESTINATIONS.find((d) => d.id === activeId) || CITY_DESTINATIONS[0];

  const handleActivate = (id: MainDestinationId) => {
    setFocusedId(id);
    onSelectDestination(id);
  };

  return (
    <section
      className="animate-scene-arrive relative flex min-h-[calc(100vh-4rem)] w-full flex-col justify-between overflow-hidden bg-[#10201E]"
      aria-label="Interactive traditional Chinese city map"
    >
      {/* Full-bleed panoramic painted town artwork */}
      <div className="relative h-[58vh] w-full overflow-hidden bg-gradient-to-b from-[#182D2B] to-[#10201E] sm:h-[68vh] lg:absolute lg:inset-0 lg:h-full">
        <img
          src={ASSETS.cityPanorama}
          alt="Panoramic view of a traditional Chinese lantern-lit town along a winding canal at dusk"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-700"
          style={{
            transform: hoveredId ? 'scale(1.018)' : 'scale(1)',
          }}
        />

        {/* Subtle golden building emphasis spotlights behind the hovered/active landmark */}
        {CITY_DESTINATIONS.map((dest) => {
          const isLit = activeId === dest.id;
          return (
            <div
              key={`glow-${dest.id}`}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
              style={{
                left: `${dest.mapX}%`,
                top: `${dest.mapY}%`,
                width: `${dest.glowWidth}%`,
                height: `${dest.glowHeight}%`,
                background:
                  'radial-gradient(ellipse at center, rgba(229, 193, 123, 0.34) 0%, rgba(213, 163, 74, 0.14) 48%, transparent 74%)',
                opacity: isLit ? 1 : 0,
                transform: `translate(-50%, -50%) scale(${isLit ? 1.08 : 0.92})`,
                mixBlendMode: 'screen',
              }}
            />
          );
        })}

        {/* Soft edge vignette framing the town */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 32, 30, 0.45) 0%, rgba(16, 32, 30, 0.04) 24%, rgba(16, 32, 30, 0.08) 60%, rgba(16, 32, 30, 0.90) 100%)',
          }}
          aria-hidden="true"
        />

        <AtmosphereOverlay intensity="subtle" />

        {/* Three Interactive Main City Destination Hotspots */}
        {CITY_DESTINATIONS.map((dest, index) => {
          const isActive = activeId === dest.id;
          const isVisited = visitedDestinations.includes(dest.id);

          return (
            <button
              key={dest.id}
              type="button"
              onMouseEnter={() => {
                setHoveredId(dest.id);
                setFocusedId(dest.id);
              }}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setFocusedId(dest.id)}
              onClick={() => handleActivate(dest.id)}
              style={{
                left: `${dest.mapX}%`,
                top: `${dest.mapY}%`,
              }}
              aria-label={`Enter ${dest.englishName} (${dest.hanziName}, ${dest.pinyinName}) — ${dest.roleTitle}`}
              className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 focus:outline-none ${
                isActive ? 'z-30 scale-105' : 'hover:scale-105'
              }`}
            >
              {/* Soft outer lantern halo */}
              <span
                className={`pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-all duration-300 ${
                  isActive
                    ? 'bg-[#E5C17B]/55 opacity-100 scale-110'
                    : 'bg-[#8F2028]/40 opacity-65 group-hover:opacity-100'
                }`}
                aria-hidden="true"
              />

              {/* Floating glowing architectural signboard */}
              <div
                className="animate-float-lantern relative flex flex-col items-center"
                style={{ animationDelay: `${index * 0.65}s` }}
              >
                <div
                  className={`flex items-center gap-3 border px-3.5 py-2 backdrop-blur-md transition-all duration-300 ${
                    isActive
                      ? 'border-[#E5C17B] bg-[#10201E]/95 shadow-[0_10px_30px_rgba(0,0,0,0.72),0_0_24px_rgba(213,163,74,0.4)]'
                      : 'border-[#D5A34A]/55 bg-[#10201E]/82 group-hover:border-[#E5C17B] group-hover:bg-[#10201E]/95'
                  }`}
                >
                  {/* Vertical Seal Stamp */}
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center border transition-colors duration-300 ${
                      isActive
                        ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                        : isVisited
                        ? 'border-[#D5A34A]/70 bg-[#B96842]/90 text-[#F1E5CC]'
                        : 'border-[#D5A34A]/60 bg-[#182D2B] text-[#E5C17B]'
                    }`}
                  >
                    <ChineseText
                      zh={dest.sealChar}
                      pinyin={dest.sealPinyin}
                      size="seal"
                      tone="inherit"
                      align="center"
                      zhClassName="text-base leading-none"
                      pinyinClassName="text-[8px] text-[#E5C17B]/95 mt-0.5"
                    />
                  </span>

                  {/* Chinese + Pinyin + English Destination Title */}
                  <div className="hidden text-left sm:flex sm:flex-col sm:items-start">
                    <span className="font-display text-xs font-semibold tracking-[0.08em] text-[#F1E5CC] whitespace-nowrap">
                      {dest.englishName}
                    </span>
                    <ChineseText
                      zh={dest.hanziName}
                      pinyin={dest.pinyinName}
                      size="xs"
                      tone="light"
                      align="left"
                      className="mt-1"
                      zhClassName="text-sm font-bold leading-none whitespace-nowrap"
                      pinyinClassName="text-[10px] text-[#E5C17B]/90 leading-tight whitespace-nowrap"
                    />
                    <span className="mt-0.5 text-[10px] tracking-wide text-[#F1E5CC]/65 whitespace-nowrap">
                      {dest.roleTitle}
                    </span>
                  </div>
                </div>

                {/* Vertical silk cord & glowing ember diamond */}
                <span
                  className={`h-4 w-px transition-colors duration-300 ${
                    isActive ? 'bg-[#E5C17B]' : 'bg-[#D5A34A]/70'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`h-3 w-3 rotate-45 border transition-all duration-300 ${
                    isActive
                      ? 'border-[#F1E5CC] bg-[#E5C17B] shadow-[0_0_14px_rgba(229,193,123,0.95)] scale-110'
                      : 'border-[#D5A34A] bg-[#8F2028]'
                  }`}
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quiet current location indicator at top-left on desktop */}
      <div className="pointer-events-none relative z-10 hidden items-center justify-between px-10 pt-7 lg:flex">
        <div className="inline-flex items-center gap-4 border border-[#D5A34A]/30 bg-[#10201E]/65 px-4 py-2 backdrop-blur-sm">
          <ChineseText
            zh="城市地图"
            pinyin="Chéngshì dìtú"
            en="Main City · Select a Destination"
            size="xs"
            tone="light"
            align="left"
            zhClassName="text-xs text-[#E5C17B]"
            pinyinClassName="text-[10px] text-[#E5C17B]/85"
            enClassName="text-[10px] text-[#F1E5CC]/75"
          />
        </div>
      </div>

      {/* Bottom anchored destination preview plaque + mobile selector tabs */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-5 pb-6 pt-4 md:px-10 md:pb-8">
        {/* Compact destination tabs for effortless mobile / narrow-screen selection */}
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:hidden">
          {CITY_DESTINATIONS.map((dest) => {
            const active = dest.id === activeId;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setFocusedId(dest.id)}
                className={`flex flex-col items-start border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/35 bg-[#10201E]/85 text-[#F1E5CC]/80'
                }`}
              >
                <span className="truncate w-full font-display text-[11px] font-semibold">
                  {dest.englishName}
                </span>
                <ChineseText
                  zh={dest.hanziName}
                  pinyin={dest.pinyinName}
                  size="xs"
                  tone="inherit"
                  align="left"
                  className="mt-0.5"
                  zhClassName="text-xs leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]"
                />
              </button>
            );
          })}
        </div>

        {/* Refined focused destination plaque */}
        <div className="lacquer-surface imperial-shadow flex flex-col justify-between gap-5 border border-[#D5A34A]/40 px-6 py-5 backdrop-blur-md md:flex-row md:items-center md:px-8">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#E5C17B]/90">
              <span>{activeDest.roleTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F1E5CC]/75">
                {visitedDestinations.includes(activeDest.id) ? 'Explored' : 'Awaiting Visit'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4">
              <ChineseText
                as="h2"
                zh={activeDest.hanziName}
                pinyin={activeDest.pinyinName}
                size="lg"
                tone="light"
                align="left"
                zhClassName="text-2xl md:text-3xl leading-none"
                pinyinClassName="text-xs text-[#E5C17B]/90 mt-1"
              />
              <span className="font-display text-base tracking-[0.08em] text-[#E5C17B] md:text-xl">
                {activeDest.englishName}
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#F1E5CC]/84">
              {activeDest.shortDesc}
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div className="hidden xl:block">
              <ChineseText
                zh={activeDest.atmosphereQuoteZh}
                pinyin={activeDest.atmosphereQuotePinyin}
                en={activeDest.atmosphereQuoteEn}
                size="sm"
                tone="light"
                align="right"
              />
            </div>

            <button
              type="button"
              onClick={() => handleActivate(activeDest.id)}
              className="group inline-flex items-center gap-3 border border-[#E5C17B]/80 bg-[#8F2028] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#F1E5CC] transition-all duration-200 hover:bg-[#A92831] hover:shadow-[0_0_24px_rgba(213,163,74,0.3)] whitespace-nowrap shrink-0"
            >
              <span className="font-display">ENTER</span>
              <ChineseText
                zh={activeDest.hanziName}
                pinyin={activeDest.pinyinName}
                size="xs"
                tone="inherit"
                align="left"
                zhClassName="text-sm leading-none"
                pinyinClassName="text-[9px] text-[#E5C17B]"
              />
              <ArrowRight className="h-4 w-4 text-[#E5C17B] transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

import React from 'react';

const EMBERS = [
  { left: '16%', bottom: '18%', delay: '0s', duration: '10.5s', size: 2.5 },
  { left: '36%', bottom: '22%', delay: '3.2s', duration: '11.5s', size: 3 },
  { left: '58%', bottom: '16%', delay: '1.4s', duration: '12s', size: 2.5 },
  { left: '76%', bottom: '24%', delay: '4.8s', duration: '10.8s', size: 2 },
  { left: '88%', bottom: '20%', delay: '2.4s', duration: '11s', size: 2.5 },
];

interface AtmosphereOverlayProps {
  intensity?: 'subtle' | 'rich';
}

export const AtmosphereOverlay: React.FC<AtmosphereOverlayProps> = React.memo(
  ({ intensity = 'subtle' }) => {
    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ contain: 'strict' }}
        aria-hidden="true"
      >
        {/* Static low dusk mist (avoids continuous full-viewport scaling layer) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[36%]"
          style={{
            background:
              intensity === 'rich'
                ? 'radial-gradient(ellipse 65% 80% at 50% 100%, rgba(241, 229, 204, 0.18) 0%, rgba(213, 163, 74, 0.08) 45%, transparent 78%)'
                : 'radial-gradient(ellipse 60% 70% at 50% 100%, rgba(241, 229, 204, 0.11) 0%, transparent 72%)',
          }}
        />

        {/* Subtle floating lantern dust / embers (soft radial gradient avoids blur-shadow repaints) */}
        {EMBERS.map((ember, idx) => (
          <span
            key={idx}
            className="animate-ember absolute rounded-full"
            style={{
              left: ember.left,
              bottom: ember.bottom,
              width: `${ember.size * 3.5}px`,
              height: `${ember.size * 3.5}px`,
              background:
                idx % 2 === 0
                  ? 'radial-gradient(circle, rgba(229,193,123,0.9) 0%, rgba(213,163,74,0.4) 38%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(241,229,204,0.88) 0%, rgba(213,163,74,0.34) 38%, transparent 72%)',
              animationDelay: ember.delay,
              animationDuration: ember.duration,
            }}
          />
        ))}
      </div>
    );
  }
);
AtmosphereOverlay.displayName = 'AtmosphereOverlay';

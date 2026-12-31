import React from 'react';

const EMBERS = [
  { left: '12%', bottom: '18%', delay: '0s', duration: '9.5s', size: 3 },
  { left: '24%', bottom: '12%', delay: '2.1s', duration: '11s', size: 2.5 },
  { left: '38%', bottom: '22%', delay: '4.4s', duration: '8.8s', size: 3 },
  { left: '52%', bottom: '14%', delay: '1.2s', duration: '10.2s', size: 2.5 },
  { left: '66%', bottom: '20%', delay: '3.6s', duration: '9.8s', size: 3 },
  { left: '78%', bottom: '15%', delay: '5.5s', duration: '11.5s', size: 2 },
  { left: '88%', bottom: '24%', delay: '2.8s', duration: '9s', size: 3 },
  { left: '31%', bottom: '28%', delay: '6.2s', duration: '10.5s', size: 2 },
  { left: '61%', bottom: '26%', delay: '0.7s', duration: '12s', size: 2.5 },
];

interface AtmosphereOverlayProps {
  intensity?: 'subtle' | 'rich';
}

export const AtmosphereOverlay: React.FC<AtmosphereOverlayProps> = ({ intensity = 'subtle' }) => {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Drifting low dusk mist */}
      <div
        className="animate-drift-fog absolute inset-x-[-10%] bottom-0 h-[38%]"
        style={{
          background:
            intensity === 'rich'
              ? 'radial-gradient(ellipse 65% 80% at 50% 100%, rgba(241, 229, 204, 0.20) 0%, rgba(213, 163, 74, 0.08) 45%, transparent 78%)'
              : 'radial-gradient(ellipse 60% 70% at 50% 100%, rgba(241, 229, 204, 0.12) 0%, transparent 72%)',
        }}
      />

      {/* Warm floating lantern dust / embers */}
      {EMBERS.map((ember, idx) => (
        <span
          key={idx}
          className="animate-ember absolute rounded-full"
          style={{
            left: ember.left,
            bottom: ember.bottom,
            width: `${ember.size}px`,
            height: `${ember.size}px`,
            backgroundColor: idx % 2 === 0 ? '#E5C17B' : '#F1E5CC',
            boxShadow: '0 0 8px rgba(213, 163, 74, 0.85)',
            animationDelay: ember.delay,
            animationDuration: ember.duration,
          }}
        />
      ))}
    </div>
  );
};

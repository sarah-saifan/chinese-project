import React from 'react';

interface VocabIllustrationProps {
  id: string;
  accent?: 'jade' | 'imperial';
  size?: 'sm' | 'md';
}

/**
 * Hand-crafted woodblock-inspired SVG emblems matching the existing Chinese palette
 * so every vocabulary item features an authentic, resilient cultural illustration.
 */
export const VocabIllustration: React.FC<VocabIllustrationProps> = React.memo(({
  id,
  accent = 'jade',
  size = 'md',
}) => {
  const strokeMain = accent === 'imperial' ? '#8F2028' : '#182D2B';
  const fillSoft = accent === 'imperial' ? '#F3DFC8' : '#E6E9E1';
  const gold = '#D5A34A';
  const terra = '#B96842';
  const red = '#8F2028';

  const renderGlyph = () => {
    switch (id) {
      case 'l5-jintian':
      case 'l6-mingtian':
        // Sun horizon above rooftop eaves
        return (
          <>
            <circle cx="32" cy="24" r="9" fill={gold} opacity="0.9" />
            <path d="M12 36 Q32 28 52 36" stroke={strokeMain} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M10 42 H54" stroke={terra} strokeWidth="2" strokeLinecap="round" />
            <path d="M22 42 V49 M42 42 V49" stroke={strokeMain} strokeWidth="2.5" strokeLinecap="round" />
            {id === 'l6-mingtian' && (
              <path d="M44 16 L47 21 L52 21 L48 24 L49 29 L44 26 L39 29 L40 24 L36 21 L41 21 Z" fill={red} opacity="0.85" />
            )}
          </>
        );
      case 'l5-yue':
        // Crescent moon & clouds
        return (
          <>
            <path
              d="M36 14 A16 16 0 1 0 46 39 A13 13 0 1 1 36 14 Z"
              fill={gold}
              stroke={strokeMain}
              strokeWidth="1.5"
            />
            <path d="M14 45 H30 C32 45 34 43 32 41 C30 39 27 40 26 42" stroke={strokeMain} strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="44" cy="18" r="2" fill={red} />
          </>
        );
      case 'l5-hao':
      case 'l5-ri':
      case 'l6-haonum':
        // Traditional hanging calendar page
        return (
          <>
            <rect x="16" y="14" width="32" height="36" rx="2" fill="#F1E5CC" stroke={strokeMain} strokeWidth="2" />
            <rect x="16" y="14" width="32" height="10" fill={red} />
            <circle cx="24" cy="12" r="2" fill={gold} />
            <circle cx="40" cy="12" r="2" fill={gold} />
            <path d="M23 32 H41 M23 39 H35 M23 45 H41" stroke={strokeMain} strokeWidth="2" strokeLinecap="round" />
            <circle cx="40" cy="39" r="3" fill={gold} />
          </>
        );
      case 'l5-xingqi':
      case 'l5-xingqiri':
        // Seven-dot week scroll / lattice wheel
        return (
          <>
            <circle cx="32" cy="32" r="17" fill="#F1E5CC" stroke={strokeMain} strokeWidth="2" />
            <circle cx="32" cy="32" r="11" fill="none" stroke={gold} strokeWidth="1.5" strokeDasharray="3 3" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
              const cx = 32 + Math.cos(a) * 11;
              const cy = 32 + Math.sin(a) * 11;
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={i === 6 ? 3.5 : 2}
                  fill={i === 6 ? red : strokeMain}
                />
              );
            })}
            <circle cx="32" cy="32" r="3" fill={gold} />
          </>
        );
      case 'l5-xiuxi':
        // Jade teapot & teacup
        return (
          <>
            <ellipse cx="28" cy="37" rx="12" ry="9" fill="#182D2B" />
            <path d="M20 28 H36 L34 25 H22 Z" fill={gold} />
            <circle cx="28" cy="23" r="2" fill={red} />
            <path d="M40 33 C46 32 46 41 40 40" stroke={strokeMain} strokeWidth="2.5" fill="none" />
            <path d="M16 34 C12 31 11 26 14 24" stroke={strokeMain} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <rect x="44" y="39" width="10" height="8" rx="1.5" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
          </>
        );
      case 'l5-hui':
        // Calligraphy brush & seal scroll (learned skill)
        return (
          <>
            <rect x="14" y="34" width="36" height="14" rx="2" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M20 41 H40" stroke={gold} strokeWidth="2" strokeLinecap="round" />
            <path d="M19 14 L39 34" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M39 34 C43 36 44 40 40 41 C37 40 36 37 39 34 Z" fill={red} />
          </>
        );
      case 'l5-zuofan':
      case 'l5-zuo':
        // Terracotta wok & gentle steam
        return (
          <>
            <path d="M14 34 H50 C50 45 42 49 32 49 C22 49 14 45 14 34 Z" fill={terra} stroke={strokeMain} strokeWidth="1.8" />
            <path d="M9 34 H15 M49 34 H55" stroke={strokeMain} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M24 27 C22 23 26 20 24 16" stroke={gold} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M32 25 C30 21 34 18 32 14" stroke={gold} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M40 27 C38 23 42 20 40 16" stroke={gold} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );
      case 'l5-miantiaor':
        // Ceramic noodle bowl with chopsticks
        return (
          <>
            <path d="M14 30 H50 C50 43 42 49 32 49 C22 49 14 43 14 30 Z" fill="#182D2B" />
            <path d="M20 30 Q32 22 44 30" fill={gold} opacity="0.85" />
            <path d="M22 30 Q28 25 34 30 M30 30 Q36 25 42 30" stroke="#F1E5CC" strokeWidth="1.6" fill="none" />
            <path d="M28 14 L48 24 M35 12 L52 22" stroke={red} strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'l5-jiaozi':
        // Hand-folded crescent dumplings on bamboo board
        return (
          <>
            <ellipse cx="32" cy="43" rx="20" ry="6" fill="#D5A34A" opacity="0.55" />
            <path d="M14 37 C16 25 34 25 36 37 Z" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M19 29 Q25 32 31 29" stroke={terra} strokeWidth="1.4" fill="none" />
            <path d="M28 40 C30 28 48 28 50 40 Z" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M33 32 Q39 35 45 32" stroke={terra} strokeWidth="1.4" fill="none" />
          </>
        );
      case 'l5-yixie':
      case 'l6-xie':
        // Trio of glazed small porcelain dishes
        return (
          <>
            <circle cx="22" cy="36" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="22" cy="36" r="4" fill={terra} />
            <circle cx="42" cy="36" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="42" cy="36" r="4" fill={gold} />
            <circle cx="32" cy="22" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="32" cy="22" r="4" fill="#182D2B" />
          </>
        );
      case 'l5-cai':
        // Fresh plated greens & warm dish
        return (
          <>
            <ellipse cx="32" cy="41" rx="20" ry="7" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M20 38 C18 26 28 20 32 30 C36 20 46 26 44 38 Z" fill="#182D2B" opacity="0.88" />
            <circle cx="32" cy="24" r="4" fill={red} />
          </>
        );
      case 'l6-chaoshi':
        // Traditional market storefront awning
        return (
          <>
            <rect x="14" y="27" width="36" height="22" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M10 27 L16 17 H48 L54 27 Z" fill={red} stroke={strokeMain} strokeWidth="1.5" />
            <path d="M20 17 L18 27 M32 17 V27 M44 17 L46 27" stroke={gold} strokeWidth="1.6" />
            <rect x="26" y="34" width="12" height="15" fill={gold} stroke={strokeMain} strokeWidth="1.4" />
          </>
        );
      case 'l6-mai':
        // Traditional square-hole copper coin & market tag (to buy)
        return (
          <>
            <circle cx="28" cy="34" r="14" fill={gold} stroke={strokeMain} strokeWidth="1.8" />
            <rect x="24" y="30" width="8" height="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.4" />
            <path d="M40 16 H52 V28 L44 36 L34 26 Z" fill={red} stroke={strokeMain} strokeWidth="1.5" />
            <circle cx="46" cy="22" r="2" fill="#F1E5CC" />
          </>
        );
      case 'l6-dongxi':
        // Woven market basket & goods
        return (
          <>
            <path d="M16 30 H48 L43 47 H21 Z" fill={terra} stroke={strokeMain} strokeWidth="1.8" />
            <path d="M20 30 C22 17 42 17 44 30" stroke={strokeMain} strokeWidth="2.2" fill="none" />
            <path d="M19 36 H45 M21 42 H43" stroke={gold} strokeWidth="1.4" />
            <circle cx="27" cy="26" r="4" fill={red} />
            <circle cx="37" cy="26" r="4" fill={gold} />
          </>
        );
      case 'l6-niunai':
        // Porcelain milk pitcher
        return (
          <>
            <path d="M26 16 H38 L36 22 L42 36 C43 43 38 48 32 48 C26 48 21 43 22 36 L28 22 Z" fill="#F1E5CC" stroke={strokeMain} strokeWidth="2" />
            <path d="M40 31 C47 30 47 40 41 40" stroke={strokeMain} strokeWidth="2" fill="none" />
            <path d="M24 38 H40" stroke="#182D2B" strokeWidth="1.5" opacity="0.55" />
            <circle cx="32" cy="34" r="3" fill={gold} />
          </>
        );
      case 'l6-baozi':
        // Steamed buns in bamboo basket
        return (
          <>
            <rect x="14" y="34" width="36" height="13" rx="2" fill={gold} stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="25" cy="31" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.6" />
            <circle cx="39" cy="31" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.6" />
            <circle cx="32" cy="24" r="8" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.6" />
            <circle cx="32" cy="21" r="1.5" fill={terra} />
          </>
        );
      case 'l6-wanfan':
      case 'l6-chi':
        // Glowing red dinner lantern & bowl
        return (
          <>
            <ellipse cx="32" cy="25" rx="12" ry="9" fill={red} />
            <path d="M24 17 H40 M24 33 H40" stroke={gold} strokeWidth="2" />
            <path d="M18 40 H46 C45 47 39 50 32 50 C25 50 19 47 18 40 Z" fill="#182D2B" />
            <circle cx="32" cy="25" r="3" fill="#E5C17B" opacity="0.85" />
          </>
        );
      case 'l6-nabian':
      case 'l6-qu':
      case 'l6-nar':
        // Arched stone signpost / directional compass
        return (
          <>
            <line x1="32" y1="14" x2="32" y2="50" stroke={strokeMain} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M14 22 H44 L50 27 L44 32 H14 Z" fill={red} stroke={strokeMain} strokeWidth="1.5" />
            <path d="M50 36 H20 L14 41 L20 46 H50 Z" fill={gold} stroke={strokeMain} strokeWidth="1.5" />
          </>
        );
      case 'l6-shouji':
      case 'l6-dianhua':
        // Sleek mobile phone framed by gold wave signal
        return (
          <>
            <rect x="21" y="12" width="22" height="40" rx="3.5" fill="#182D2B" stroke={gold} strokeWidth="2" />
            <rect x="24" y="16" width="16" height="27" fill="#F1E5CC" />
            <circle cx="32" cy="47" r="2" fill={gold} />
            <path d="M27 25 H37 M27 31 H34" stroke={red} strokeWidth="2" strokeLinecap="round" />
            <path d="M47 18 C51 22 51 28 47 32" stroke={red} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );
      case 'l6-xiang':
        // Warm golden lantern thought cloud
        return (
          <>
            <path d="M20 35 C14 35 12 27 19 25 C20 17 31 15 36 21 C44 19 51 26 47 34 C46 37 42 38 39 38 H23 Z" fill="#F1E5CC" stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="24" cy="44" r="3" fill={gold} />
            <circle cx="18" cy="49" r="2" fill={red} />
            <circle cx="32" cy="28" r="5" fill={red} opacity="0.88" />
          </>
        );
      default:
        return (
          <>
            <circle cx="32" cy="32" r="14" fill={gold} opacity="0.8" />
            <circle cx="32" cy="32" r="8" fill={red} />
          </>
        );
    }
  };

  if (size === 'sm') {
    return (
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
        {renderGlyph()}
      </svg>
    );
  }

  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#D5A34A]/50 shadow-inner"
      style={{ backgroundColor: fillSoft }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-12 w-12">
        {renderGlyph()}
      </svg>
    </div>
  );
});
VocabIllustration.displayName = 'VocabIllustration';

import React from 'react';
import { Star } from 'lucide-react';

interface StarRowProps {
  stars: number;
  maxStars?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const StarRow: React.FC<StarRowProps> = ({
  stars,
  maxStars = 3,
  size = 'md',
}) => {
  const iconCls =
    size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';

  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`${stars} out of ${maxStars} stars`}
    >
      {Array.from({ length: maxStars }).map((_, idx) => {
        const filled = idx < stars;
        return (
          <Star
            key={idx}
            className={`${iconCls} transition-colors ${
              filled
                ? 'fill-[#D5A34A] text-[#D5A34A]'
                : 'fill-transparent text-[#D5A34A]/35'
            }`}
          />
        );
      })}
    </div>
  );
};

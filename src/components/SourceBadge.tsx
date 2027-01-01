import React from 'react';
import { BookOpen, Sparkles } from 'lucide-react';

export type ContentSourceKind = 'original' | 'additional' | 'optional-extra';

interface SourceBadgeProps {
  kind: ContentSourceKind;
  label?: string;
  tone?: 'dark' | 'light';
  className?: string;
}

const DEFAULT_LABELS: Record<ContentSourceKind, string> = {
  original: 'Original Textbook · New HSK Course 1',
  additional: 'Additional Learning Support',
  'optional-extra': 'Optional Extra Practice',
};

export const SourceBadge: React.FC<SourceBadgeProps> = ({
  kind,
  label,
  tone = 'dark',
  className = '',
}) => {
  const text = label ?? DEFAULT_LABELS[kind];

  const styles: Record<ContentSourceKind, { dark: string; light: string }> = {
    original: {
      dark: 'border-[#182D2B]/40 bg-[#182D2B]/10 text-[#182D2B]',
      light: 'border-[#9AD0C2]/50 bg-[#182D2B]/80 text-[#E5F2EE]',
    },
    additional: {
      dark: 'border-[#8F5B1F]/40 bg-[#F3DFC8]/75 text-[#8F5B1F]',
      light: 'border-[#E5C17B]/50 bg-[#8F5B1F]/30 text-[#F1E5CC]',
    },
    'optional-extra': {
      dark: 'border-[#29231F]/25 bg-white/70 text-[#29231F]/75',
      light: 'border-[#F1E5CC]/35 bg-white/10 text-[#F1E5CC]/85',
    },
  };

  const Icon = kind === 'original' ? BookOpen : Sparkles;

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase ${styles[kind][tone]} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{text}</span>
    </span>
  );
};

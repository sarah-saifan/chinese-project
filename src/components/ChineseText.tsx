import React from 'react';

export type ChineseTextSize = 'seal' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';
export type ChineseTextTone = 'light' | 'dark' | 'inherit';
export type ChineseTextAlign = 'left' | 'center' | 'right';

export interface ChineseTextProps {
  zh: string;
  pinyin: string;
  en?: string;
  size?: ChineseTextSize;
  tone?: ChineseTextTone;
  align?: ChineseTextAlign;
  as?: 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  zhClassName?: string;
  pinyinClassName?: string;
  enClassName?: string;
  zhStyle?: React.CSSProperties;
}

const SIZE_CLASSES: Record<
  ChineseTextSize,
  {
    gap: string;
    zh: string;
    pinyin: string;
    en: string;
  }
> = {
  seal: {
    gap: 'gap-0',
    zh: 'text-base font-bold leading-none',
    pinyin: 'text-[9px] font-medium leading-tight tracking-normal',
    en: 'text-[9px] leading-tight',
  },
  xs: {
    gap: 'gap-0.5',
    zh: 'text-xs font-semibold leading-tight',
    pinyin: 'text-[11px] font-normal leading-tight tracking-[0.02em]',
    en: 'text-[10px] leading-tight',
  },
  sm: {
    gap: 'gap-0.5',
    zh: 'text-sm font-bold leading-snug',
    pinyin: 'text-[11px] font-normal leading-tight tracking-[0.02em]',
    en: 'text-xs leading-snug',
  },
  md: {
    gap: 'gap-1',
    zh: 'text-base md:text-lg font-bold leading-snug',
    pinyin: 'text-xs md:text-[13px] font-normal leading-snug tracking-[0.02em]',
    en: 'text-xs md:text-sm leading-relaxed',
  },
  lg: {
    gap: 'gap-1',
    zh: 'text-xl md:text-2xl font-bold leading-snug',
    pinyin: 'text-xs md:text-sm font-normal leading-snug tracking-[0.03em]',
    en: 'text-xs md:text-sm leading-relaxed',
  },
  xl: {
    gap: 'gap-1.5',
    zh: 'text-2xl md:text-4xl font-bold leading-tight',
    pinyin: 'text-sm md:text-base font-normal leading-snug tracking-[0.04em]',
    en: 'text-sm leading-relaxed',
  },
  hero: {
    gap: 'gap-2.5',
    zh: 'font-bold leading-[1.06]',
    pinyin: 'text-base md:text-xl font-normal tracking-[0.16em] leading-snug',
    en: 'text-sm md:text-base leading-relaxed',
  },
};

const TONE_CLASSES: Record<
  ChineseTextTone,
  { zh: string; pinyin: string; en: string }
> = {
  light: {
    zh: 'text-[#F1E5CC]',
    pinyin: 'text-[#E5C17B]',
    en: 'text-[#F1E5CC]/78',
  },
  dark: {
    zh: 'text-[#29231F]',
    pinyin: 'text-[#8F5B1F]',
    en: 'text-[#29231F]/74',
  },
  inherit: {
    zh: 'text-current',
    pinyin: 'text-[#E5C17B] opacity-90',
    en: 'opacity-80',
  },
};

const ALIGN_CLASSES: Record<ChineseTextAlign, string> = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-end text-right',
};

export const ChineseText: React.FC<ChineseTextProps> = React.memo(({
  zh,
  pinyin,
  en,
  size = 'md',
  tone = 'light',
  align = 'left',
  as = 'span',
  className = '',
  zhClassName = '',
  pinyinClassName = '',
  enClassName = '',
  zhStyle,
}) => {
  const s = SIZE_CLASSES[size];
  const t = TONE_CLASSES[tone];
  const a = ALIGN_CLASSES[align];
  const Component = as;

  return (
    <Component className={`inline-flex flex-col ${s.gap} ${a} ${className}`}>
      <span
        lang="zh-Hans"
        className={`font-chinese ${s.zh} ${t.zh} ${zhClassName}`}
        style={zhStyle}
      >
        {zh}
      </span>
      <span
        className={`font-sans ${s.pinyin} ${t.pinyin} ${pinyinClassName}`}
      >
        {pinyin}
      </span>
      {en && (
        <span className={`font-sans ${s.en} ${t.en} ${enClassName}`}>
          {en}
        </span>
      )}
    </Component>
  );
});
ChineseText.displayName = 'ChineseText';

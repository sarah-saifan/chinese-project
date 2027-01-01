import React from 'react';

export type AnnotatedProseTone = 'light' | 'dark' | 'inherit';

export interface AnnotatedProseProps {
  text: string;
  tone?: AnnotatedProseTone;
  className?: string;
  zhClassName?: string;
  pinyinClassName?: string;
}

const TONE_STYLES: Record<AnnotatedProseTone, { zh: string; pinyin: string }> = {
  light: {
    zh: 'text-[#F1E5CC]',
    pinyin: 'text-[#E5C17B]',
  },
  dark: {
    zh: 'text-[#29231F]',
    pinyin: 'text-[#8F5B1F]',
  },
  inherit: {
    zh: 'text-current',
    pinyin: 'opacity-85',
  },
};

/**
 * Regex matching inline `Hanzi (pinyin)` or `Hanzi (pinyin, english gloss)` tokens
 * within English educational prose.
 *
 * Groups:
 *  1: optional leading `*` ungrammatical marker before Hanzi
 *  2: Hanzi run (may include Chinese question mark/period/comma inside phrase)
 *  3: content inside the immediately following parentheses
 *
 * Only treated as a Pinyin annotation when group 3 begins with a valid Pinyin
 * segment (Latin letters/tone marks, optional leading `*`), ensuring we never
 * swallow pure English parenthetical glosses without Pinyin.
 */
const PINYIN_TOKEN_RE =
  /(\*?)([\u4e00-\u9fff]+(?:[？。！\u4e00-\u9fff]*))\s*\(\s*([^()]+?)\s*\)/g;

const PINYIN_HEAD_RE =
  /^(\*?[a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛÜ][a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛÜ’'\s\/?!.,-]*)$/;

const TONE_MARK_RE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛÜ]/;

/**
 * Splits a parenthetical body like `niú, cow` into `{ pinyin: 'niú', gloss: 'cow' }`
 * or `yìxiē cài, some dishes` into `{ pinyin: 'yìxiē cài', gloss: 'some dishes' }`,
 * or `bú huì` into `{ pinyin: 'bú huì' }`.
 */
function splitPinyinAndGloss(inner: string): { pinyin: string; gloss?: string } | null {
  const commaIdx = inner.indexOf(',');
  const candidatePinyin = (commaIdx >= 0 ? inner.slice(0, commaIdx) : inner).trim();
  const gloss = commaIdx >= 0 ? inner.slice(commaIdx + 1).trim() : undefined;

  if (!PINYIN_HEAD_RE.test(candidatePinyin)) return null;

  // Guard against treating a bare English word/phrase in parens (no tone marks,
  // multiple plain ASCII words or known gloss words) as Pinyin.
  if (!TONE_MARK_RE.test(candidatePinyin)) {
    const words = candidatePinyin.replace(/^\*/, '').trim().split(/\s+/);
    if (words.length > 2) return null;
    const englishOnly = new Set([
      'eat', 'drink', 'go', 'buy', 'have', 'make', 'rest', 'work', 'call', 'phone',
      'ask', 'tell', 'say', 'see', 'meet', 'want', 'like', 'know', 'day', 'month',
      'date', 'time', 'week', 'today', 'tomorrow', 'yesterday', 'sunday', 'saturday',
      'where', 'there', 'here', 'which', 'what', 'when', 'how', 'some', 'more',
      'milk', 'bun', 'buns', 'noodles', 'dumplings', 'dinner', 'food', 'dishes',
      'supermarket', 'home', 'store', 'shop', 'items', 'things', 'formal', 'spoken',
      'first', 'with', 'without', 'verb', 'noun', 'place', 'person', 'action', 'subject',
    ]);
    if (words.some((w) => englishOnly.has(w.toLowerCase()))) return null;
  }

  return { pinyin: candidatePinyin, gloss: gloss || undefined };
}

/**
 * Renders English educational prose while displaying every inline
 * `Hanzi (pinyin)` or `Hanzi (pinyin, gloss)` pair as a compact stacked
 * Ruby-style inline block with Hanyu Pinyin directly underneath the Hanzi.
 */
export const AnnotatedProse: React.FC<AnnotatedProseProps> = ({
  text,
  tone = 'dark',
  className = '',
  zhClassName = '',
  pinyinClassName = '',
}) => {
  const styles = TONE_STYLES[tone];
  const nodes: React.ReactNode[] = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;
  PINYIN_TOKEN_RE.lastIndex = 0;

  while ((match = PINYIN_TOKEN_RE.exec(text)) !== null) {
    const fullMatch = match[0];
    const star = match[1] || '';
    const zh = match[2];
    const inner = match[3];
    const parsed = splitPinyinAndGloss(inner);

    if (!parsed) {
      // Leave unrecognized parenthetical untouched and continue scanning
      continue;
    }

    if (match.index > lastIndex) {
      nodes.push(
        <React.Fragment key={`t-${keyIdx++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }

    nodes.push(
      <span
        key={`zh-${keyIdx++}`}
        data-annotated-zh={zh}
        data-annotated-pinyin={parsed.pinyin}
        className="mx-[0.12em] inline-flex flex-col items-center align-middle leading-none"
      >
        <span
          lang="zh-Hans"
          className={`font-chinese text-[1.08em] font-semibold leading-tight ${styles.zh} ${zhClassName}`}
        >
          {star}
          {zh}
        </span>
        <span
          className={`mt-[1px] font-sans text-[0.76em] font-normal leading-tight tracking-[0.01em] whitespace-nowrap ${styles.pinyin} ${pinyinClassName}`}
        >
          {parsed.pinyin}
        </span>
      </span>
    );

    if (parsed.gloss) {
      nodes.push(
        <React.Fragment key={`g-${keyIdx++}`}>
          {` (${parsed.gloss})`}
        </React.Fragment>
      );
    }

    lastIndex = match.index + fullMatch.length;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <React.Fragment key={`t-${keyIdx++}`}>{text.slice(lastIndex)}</React.Fragment>
    );
  }

  return <span className={`leading-[1.85] ${className}`}>{nodes}</span>;
};

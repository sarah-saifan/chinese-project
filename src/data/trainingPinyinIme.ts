import { LESSON_WORLDS } from './lessonWorlds';
import { TEXTBOOK_CURRICULUM, TEXTBOOK_MONTHS, TEXTBOOK_WEEKDAYS } from './textbookCurriculum';

export interface ImeCandidate {
  zh: string;
  pinyin: string;
  en: string;
  normKey: string;
  isPhrase: boolean;
  priority: number;
}

const TONE_MAP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v', ü: 'v',
};

export function normalizePinyinInput(raw: string): string {
  const lowered = raw.toLowerCase();
  let out = '';
  for (const ch of lowered) {
    if (TONE_MAP[ch]) {
      out += TONE_MAP[ch];
    } else if (/[a-z]/.test(ch)) {
      out += ch;
    }
  }
  return out;
}

export function normalizeHanziForMatch(raw: string): string {
  return raw
    .replace(/[\s。，？！、.,?!;:'"“”‘’()（）—\-+]/g, '')
    .trim();
}

export function hasUnconvertedLatinLetters(raw: string): boolean {
  return /[a-zA-Z]/.test(raw);
}

const BASE_ENTRIES: { zh: string; pinyin: string; en: string; priority?: number }[] = [
  // Core pronouns, greetings & discourse particles
  { zh: '我', pinyin: 'wǒ', en: 'I / me', priority: 10 },
  { zh: '你', pinyin: 'nǐ', en: 'you', priority: 10 },
  { zh: '他', pinyin: 'tā', en: 'he', priority: 9 },
  { zh: '她', pinyin: 'tā', en: 'she', priority: 9 },
  { zh: '它', pinyin: 'tā', en: 'it', priority: 9 },
  { zh: '我们', pinyin: 'wǒmen', en: 'we / us', priority: 10 },
  { zh: '我的', pinyin: 'wǒ de', en: 'my', priority: 10 },
  { zh: '你的', pinyin: 'nǐ de', en: 'your', priority: 10 },
  { zh: '是', pinyin: 'shì', en: 'to be / is', priority: 10 },
  { zh: '是的', pinyin: 'shì de', en: 'yes, that is right', priority: 10 },
  { zh: '不', pinyin: 'bù', en: 'not / no', priority: 10 },
  { zh: '不想', pinyin: 'bù xiǎng', en: 'do not want', priority: 9 },
  { zh: '不会', pinyin: 'bú huì', en: 'cannot (skill)', priority: 9 },
  { zh: '也', pinyin: 'yě', en: 'also', priority: 10 },
  { zh: '很', pinyin: 'hěn', en: 'very', priority: 10 },
  { zh: '非常', pinyin: 'fēicháng', en: 'extremely / very', priority: 9 },
  { zh: '真', pinyin: 'zhēn', en: 'really / truly', priority: 9 },
  { zh: '再', pinyin: 'zài', en: 'again', priority: 8 },
  { zh: '的', pinyin: 'de', en: 'possessive / modifier', priority: 10 },
  { zh: '了', pinyin: 'le', en: 'completion particle', priority: 10 },
  { zh: '吗', pinyin: 'ma', en: 'question particle', priority: 10 },
  { zh: '呢', pinyin: 'ne', en: 'and you? particle', priority: 8 },
  { zh: '这', pinyin: 'zhè', en: 'this', priority: 9 },
  { zh: '这是', pinyin: 'zhè shì', en: 'this is', priority: 9 },
  { zh: '好', pinyin: 'hǎo', en: 'good / okay', priority: 10 },
  { zh: '好的', pinyin: 'hǎo de', en: 'okay / got it', priority: 10 },
  { zh: '你好', pinyin: 'nǐ hǎo', en: 'hello', priority: 10 },
  { zh: '几', pinyin: 'jǐ', en: 'how many / which', priority: 10 },
  { zh: '几号', pinyin: 'jǐ hào', en: 'what date', priority: 10 },
  { zh: '什么', pinyin: 'shénme', en: 'what', priority: 10 },
  { zh: '多少', pinyin: 'duōshao', en: 'how many / what number', priority: 10 },
  { zh: '哪儿', pinyin: 'nǎr', en: 'where', priority: 10 },
  { zh: '怎么', pinyin: 'zěnme', en: 'how', priority: 10 },
  { zh: '和', pinyin: 'hé', en: 'and', priority: 9 },
  { zh: '妈妈', pinyin: 'māma', en: 'Mom', priority: 9 },
  { zh: '同乐', pinyin: 'Tónglè', en: 'Tongle (name)', priority: 8 },
  { zh: '佳月', pinyin: 'Jiāyuè', en: 'Jiayue (name)', priority: 8 },
  { zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant', priority: 9 },
  // Digits, yāo, numbers
  { zh: '零', pinyin: 'líng', en: '0 (zero)', priority: 8 },
  { zh: '一', pinyin: 'yī', en: '1 (counting)', priority: 9 },
  { zh: '幺', pinyin: 'yāo', en: '1 (phone digits)', priority: 9 },
  { zh: '二', pinyin: 'èr', en: '2', priority: 9 },
  { zh: '三', pinyin: 'sān', en: '3', priority: 9 },
  { zh: '四', pinyin: 'sì', en: '4', priority: 9 },
  { zh: '五', pinyin: 'wǔ', en: '5', priority: 9 },
  { zh: '六', pinyin: 'liù', en: '6', priority: 9 },
  { zh: '七', pinyin: 'qī', en: '7', priority: 9 },
  { zh: '八', pinyin: 'bā', en: '8', priority: 9 },
  { zh: '九', pinyin: 'jiǔ', en: '9', priority: 9 },
  { zh: '十', pinyin: 'shí', en: '10', priority: 9 },
  { zh: '8号', pinyin: 'bā hào', en: 'the 8th', priority: 10 },
  { zh: '八号', pinyin: 'bā hào', en: 'the 8th', priority: 10 },
  { zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday', priority: 10 },
  { zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday', priority: 10 },
  { zh: '星期几', pinyin: 'xīngqī jǐ', en: 'which day of week', priority: 10 },
  // Frequent Lesson 5 & 6 verbs/phrases
  { zh: '做饭', pinyin: 'zuò fàn', en: 'to cook', priority: 10 },
  { zh: '做', pinyin: 'zuò', en: 'to make / do', priority: 10 },
  { zh: '坐', pinyin: 'zuò', en: 'to take / sit', priority: 10 },
  { zh: '会', pinyin: 'huì', en: 'can / know how to', priority: 10 },
  { zh: '我会', pinyin: 'wǒ huì', en: 'I can', priority: 10 },
  { zh: '我会做', pinyin: 'wǒ huì zuò', en: 'I can cook/make', priority: 10 },
  { zh: '想', pinyin: 'xiǎng', en: 'want to / would like', priority: 10 },
  { zh: '我想', pinyin: 'wǒ xiǎng', en: 'I would like to', priority: 10 },
  { zh: '去', pinyin: 'qù', en: 'to go', priority: 10 },
  { zh: '买', pinyin: 'mǎi', en: 'to buy', priority: 10 },
  { zh: '买东西', pinyin: 'mǎi dōngxi', en: 'buy things / shop', priority: 10 },
  { zh: '吃', pinyin: 'chī', en: 'to eat', priority: 10 },
  { zh: '吃晚饭', pinyin: 'chī wǎnfàn', en: 'eat dinner', priority: 10 },
  { zh: '休息', pinyin: 'xiūxi', en: 'to rest / off work', priority: 10 },
  { zh: '下班', pinyin: 'xiàbān', en: 'get off work', priority: 10 },
  { zh: '下班了', pinyin: 'xiàbān le', en: 'got off work', priority: 10 },
  { zh: '喜欢', pinyin: 'xǐhuan', en: 'to like', priority: 10 },
  { zh: '好看', pinyin: 'hǎokàn', en: 'good-looking / nice', priority: 10 },
  { zh: '好吃', pinyin: 'hǎochī', en: 'delicious', priority: 10 },
  { zh: '新', pinyin: 'xīn', en: 'new', priority: 10 },
  { zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'new computer', priority: 10 },
  { zh: '电脑', pinyin: 'diànnǎo', en: 'computer', priority: 10 },
  { zh: '手机', pinyin: 'shǒujī', en: 'mobile phone', priority: 10 },
  { zh: '手机号', pinyin: 'shǒujī hào', en: 'mobile phone number', priority: 10 },
  { zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles', priority: 10 },
  { zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings', priority: 10 },
  { zh: '一些', pinyin: 'yìxiē', en: 'some / a few', priority: 10 },
  { zh: '菜', pinyin: 'cài', en: 'dishes / vegetables', priority: 10 },
  { zh: '今天', pinyin: 'jīntiān', en: 'today', priority: 10 },
  { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow', priority: 10 },
  { zh: '超市', pinyin: 'chāoshì', en: 'supermarket', priority: 10 },
  { zh: '牛奶', pinyin: 'niúnǎi', en: 'milk', priority: 10 },
  { zh: '包子', pinyin: 'bāozi', en: 'steamed bun', priority: 10 },
  { zh: '米饭', pinyin: 'mǐfàn', en: 'cooked rice', priority: 10 },
  { zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner', priority: 10 },
  { zh: '那边', pinyin: 'nàbiān', en: 'over there', priority: 10 },
  { zh: '出租车', pinyin: 'chūzūchē', en: 'taxi', priority: 10 },
  { zh: '东西', pinyin: 'dōngxi', en: 'things / items', priority: 10 },
  { zh: '月', pinyin: 'yuè', en: 'month', priority: 9 },
  { zh: '号', pinyin: 'hào', en: 'date (spoken) / number', priority: 9 },
  { zh: '日', pinyin: 'rì', en: 'day / date (written)', priority: 9 },
  { zh: '星期', pinyin: 'xīngqī', en: 'week', priority: 9 },
  { zh: '年', pinyin: 'nián', en: 'year', priority: 9 },
  { zh: '电话', pinyin: 'diànhuà', en: 'telephone', priority: 9 },
];

let cachedLexicon: ImeCandidate[] | null = null;

export function getCurriculumImeLexicon(): ImeCandidate[] {
  if (cachedLexicon) return cachedLexicon;

  const map = new Map<string, ImeCandidate>();
  const add = (zh: string, pinyin: string, en: string, priority = 7) => {
    const cleanZh = zh.trim();
    const cleanPy = pinyin.trim();
    if (!cleanZh || !cleanPy) return;
    const normKey = normalizePinyinInput(cleanPy);
    if (!normKey) return;
    const dedupeKey = `${cleanZh}::${normKey}`;
    const existing = map.get(dedupeKey);
    if (!existing || priority > existing.priority) {
      map.set(dedupeKey, {
        zh: cleanZh,
        pinyin: cleanPy,
        en: en.trim(),
        normKey,
        isPhrase: cleanZh.length > 1,
        priority,
      });
    }
  };

  BASE_ENTRIES.forEach((e) => add(e.zh, e.pinyin, e.en, e.priority ?? 8));

  for (const m of TEXTBOOK_MONTHS) {
    add(m.zh, m.pinyin, m.en, 8);
  }
  for (const w of TEXTBOOK_WEEKDAYS) {
    if (!w.zh.includes('/')) {
      add(w.zh, w.pinyin, w.en, 8);
    }
  }

  for (const lessonId of ['lesson-5', 'lesson-6'] as const) {
    const tb = TEXTBOOK_CURRICULUM[lessonId];
    for (const nw of tb.newWords) {
      add(nw.hanzi, nw.pinyin, nw.english, 9);
    }
    const world = LESSON_WORLDS[lessonId];
    for (const v of world.vocabulary) {
      add(v.hanzi, v.pinyin, v.english, 9);
    }
  }

  cachedLexicon = Array.from(map.values()).sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.normKey.length !== b.normKey.length) return a.normKey.length - b.normKey.length;
    return a.zh.length - b.zh.length;
  });
  return cachedLexicon;
}

export function lookupImeCandidates(query: string, limit = 10): ImeCandidate[] {
  const norm = normalizePinyinInput(query);
  if (!norm) return [];
  const lexicon = getCurriculumImeLexicon();

  const exact: ImeCandidate[] = [];
  const prefix: ImeCandidate[] = [];

  for (const item of lexicon) {
    if (item.normKey === norm) {
      exact.push(item);
    } else if (item.normKey.startsWith(norm)) {
      prefix.push(item);
    }
  }

  // Also add numeric shortcuts for phone-number typing (e.g. "b" / "8")
  const combined = [...exact, ...prefix];
  const seenZh = new Set<string>();
  const unique: ImeCandidate[] = [];
  for (const c of combined) {
    if (seenZh.has(c.zh)) continue;
    seenZh.add(c.zh);
    unique.push(c);
    if (unique.length >= limit) break;
  }
  return unique;
}

/**
 * Generates curriculum-grounded acceptable Chinese answer variants for a canonical textbook line.
 * Never accepts unconverted Latin Pinyin.
 */
export function buildAcceptableChatVariants(canonicalZh: string): string[] {
  const variants = new Set<string>();
  const add = (s: string) => variants.add(normalizeHanziForMatch(s));
  add(canonicalZh);

  // Swap common spoken/formal date & Sunday variants
  const swapPairs: [string, string][] = [
    ['8号', '八号'],
    ['8号', '8日'],
    ['8号', '八日'],
    ['星期日', '星期天'],
    ['星期天', '星期日'],
    ['是的，', '是，'],
    ['是的', '是'],
    ['非常', '很'],
    ['面条儿', '面条'],
    ['哪儿', '哪里'],
    ['+86', '86'],
    ['我也会做', '我会做'],
    ['下班了', '我下班了'],
    ['我会做', '会做'],
    ['我想吃米饭，不想吃包子', '我想吃米饭'],
    ['好的', '好'],
    ['坐出租车去', '我们坐出租车去'],
    ['我想买一些牛奶', '我想买牛奶'],
    ['我想去超市买东西', '我去超市买东西'],
    ['今天星期日，我休息', '今天星期天，我休息'],
    ['今天星期日，我休息', '星期日，我休息'],
    ['今天星期日，我休息', '星期天，我休息'],
    ['我的手机号是 433601493190', '433601493190'],
    ['我的手机号是 +86 13552721160', '13552721160'],
    ['我的手机号是 +86 13552721160', '+86 13552721160'],
  ];

  const snapshot = Array.from(variants);
  for (const base of snapshot) {
    for (const [a, b] of swapPairs) {
      const na = normalizeHanziForMatch(a);
      const nb = normalizeHanziForMatch(b);
      if (base.includes(na)) {
        add(base.replace(na, nb));
      }
      if (base.includes(nb)) {
        add(base.replace(nb, na));
      }
    }
  }

  return Array.from(variants);
}

export function validateChatReply(
  submitted: string,
  acceptableNormalized: string[]
): {
  status: 'empty' | 'raw-pinyin' | 'correct' | 'close' | 'incorrect';
  feedback: string;
} {
  const trimmed = submitted.trim();
  if (!trimmed) {
    return {
      status: 'empty',
      feedback: 'Compose a Chinese reply using the Pinyin→Hanzi bar or helper chips.',
    };
  }
  if (hasUnconvertedLatinLetters(trimmed)) {
    return {
      status: 'raw-pinyin',
      feedback:
        'Unconverted Pinyin detected. Tap a Hanzi candidate in the bar above to convert Pinyin into Chinese characters before sending.',
    };
  }

  const normUser = normalizeHanziForMatch(trimmed);
  if (acceptableNormalized.includes(normUser)) {
    return {
      status: 'correct',
      feedback: 'Natural textbook reply sent!',
    };
  }

  // Check substantial overlap for helpful "close" coaching (never passes as correct!)
  for (const target of acceptableNormalized) {
    if (target.length >= 2) {
      let overlap = 0;
      const targetSet = new Set(target.split(''));
      for (const ch of normUser) {
        if (targetSet.has(ch)) overlap += 1;
      }
      const ratio = overlap / Math.max(target.length, normUser.length);
      if (ratio >= 0.55) {
        return {
          status: 'close',
          feedback:
            'Very close! Check the exact wording or character order against the lesson pattern and try sending again.',
        };
      }
    }
  }

  return {
    status: 'incorrect',
    feedback:
      'That reply does not match the conversation turn yet. Check the intent cue or reveal a hint below.',
  };
}

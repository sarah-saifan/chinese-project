import {
  formatChineseDate,
  generatePhoneNumber,
  generateValidDate,
  getDaysInMonth,
  getWeekdaySun0,
  intToZh,
  shuffle,
  yearToZh,
} from './dynamicExercises';
import { LESSON_WORLDS } from './lessonWorlds';
import { TEXTBOOK_CURRICULUM, TEXTBOOK_WEEKDAYS } from './textbookCurriculum';
import { buildAcceptableChatVariants } from './trainingPinyinIme';
import {
  BalloonChallengeKind,
  BalloonItem,
  CanonicalDialogueScript,
  ChatTurnTarget,
  MysteryBoxItem,
  MysteryBoxKind,
  MysteryBoxVisual,
  PuzzleChunk,
  PuzzleMasterItem,
  TimeEraId,
  TimeEraTask,
  TrainingDifficulty,
  TrainingOption,
  TrainingScope,
} from './trainingWorldTypes';

const MONTH_EN = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAY_EN = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

const WEEKDAY_ZH = [
  '星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六',
] as const;

const WEEKDAY_PY = [
  'xīngqīrì', 'xīngqīyī', 'xīngqī’èr', 'xīngqīsān', 'xīngqīsì', 'xīngqīwǔ', 'xīngqīliù',
] as const;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function lessonsForScope(scope: TrainingScope): ('lesson-5' | 'lesson-6')[] {
  if (scope === 'lesson-5') return ['lesson-5'];
  if (scope === 'lesson-6') return ['lesson-6'];
  return ['lesson-5', 'lesson-6'];
}

export interface UnifiedVocabEntry {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  lessonId: 'lesson-5' | 'lesson-6';
  exampleZh?: string;
  examplePinyin?: string;
  exampleEn?: string;
  source: 'original' | 'additional' | 'optional-extra';
}

const OPTIONAL_EXTRAS_VOCAB: UnifiedVocabEntry[] = [
  {
    id: 'extra-shijian',
    zh: '时间',
    pinyin: 'shíjiān',
    en: 'time (optional extra)',
    lessonId: 'lesson-5',
    exampleZh: '星期天我有时间休息。',
    examplePinyin: 'Xīngqītiān wǒ yǒu shíjiān xiūxi.',
    exampleEn: 'On Sunday I have time to rest.',
    source: 'optional-extra',
  },
  {
    id: 'extra-kafei',
    zh: '咖啡',
    pinyin: 'kāfēi',
    en: 'coffee (optional extra)',
    lessonId: 'lesson-6',
    exampleZh: '我想去超市买咖啡。',
    examplePinyin: 'Wǒ xiǎng qù chāoshì mǎi kāfēi.',
    exampleEn: 'I want to go to the supermarket to buy coffee.',
    source: 'optional-extra',
  },
];

export function getCanonicalVocabPool(
  scope: TrainingScope,
  includeExtras = false
): UnifiedVocabEntry[] {
  const allowed = new Set(lessonsForScope(scope));
  const seen = new Set<string>();
  const out: UnifiedVocabEntry[] = [];

  for (const lessonId of ['lesson-5', 'lesson-6'] as const) {
    if (!allowed.has(lessonId)) continue;
    const tb = TEXTBOOK_CURRICULUM[lessonId];
    for (const nw of tb.newWords) {
      if (seen.has(nw.hanzi)) continue;
      seen.add(nw.hanzi);
      out.push({
        id: nw.id,
        zh: nw.hanzi,
        pinyin: nw.pinyin,
        en: nw.english,
        lessonId,
        exampleZh: nw.exampleZh,
        examplePinyin: nw.examplePinyin,
        exampleEn: nw.exampleEn,
        source: 'original',
      });
    }
    for (const v of LESSON_WORLDS[lessonId].vocabulary) {
      if (seen.has(v.hanzi)) continue;
      seen.add(v.hanzi);
      out.push({
        id: v.id,
        zh: v.hanzi,
        pinyin: v.pinyin,
        en: v.english,
        lessonId,
        exampleZh: v.exampleZh,
        examplePinyin: v.examplePinyin,
        exampleEn: v.exampleEn,
        source: 'original',
      });
    }
  }

  if (includeExtras) {
    for (const ex of OPTIONAL_EXTRAS_VOCAB) {
      if (allowed.has(ex.lessonId) && !seen.has(ex.zh)) {
        out.push(ex);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// A. Chinese Balloon Challenge Generator
// ---------------------------------------------------------------------------

const BALLOON_PALETTES = [
  { colorHex: '#8F2028', accentHex: '#E5C17B', sealChar: '词', sealPinyin: 'cí' },
  { colorHex: '#182D2B', accentHex: '#D5A34A', sealChar: '音', sealPinyin: 'yīn' },
  { colorHex: '#B96842', accentHex: '#F1E5CC', sealChar: '意', sealPinyin: 'yì' },
  { colorHex: '#6B2A35', accentHex: '#E5C17B', sealChar: '句', sealPinyin: 'jù' },
  { colorHex: '#23423E', accentHex: '#E5C17B', sealChar: '法', sealPinyin: 'fǎ' },
  { colorHex: '#9E6E24', accentHex: '#10201E', sealChar: '听', sealPinyin: 'tīng' },
] as const;

const BALLOON_KIND_LABELS: Record<BalloonChallengeKind, string> = {
  'vocab-recall': 'Vocabulary Recall',
  'meaning-match': 'Meaning Match',
  'pinyin-match': 'Pinyin Check',
  'sentence-complete': 'Sentence Completion',
  'grammar-check': 'Grammar Check',
  listening: 'Listening Pop',
  comprehension: 'Quick Comprehension',
};

function makeVocabOptions(
  target: UnifiedVocabEntry,
  pool: UnifiedVocabEntry[],
  optCount: number
): TrainingOption[] {
  const distractors = shuffle(pool.filter((v) => v.zh !== target.zh)).slice(0, optCount - 1);
  return shuffle([
    { id: target.id, zh: target.zh, pinyin: target.pinyin, en: target.en },
    ...distractors.map((d) => ({ id: d.id, zh: d.zh, pinyin: d.pinyin, en: d.en })),
  ]);
}

export function generateBalloonSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  includeExtras = false
): BalloonItem[] {
  const count = difficulty === 'easy' ? 6 : difficulty === 'standard' ? 8 : 10;
  const optCount = difficulty === 'easy' ? 3 : 4;
  const pool = getCanonicalVocabPool(scope, includeExtras);
  const shuffledPool = shuffle(pool);
  const allowedLessons = lessonsForScope(scope);

  const kindCycle: BalloonChallengeKind[] =
    difficulty === 'easy'
      ? ['meaning-match', 'listening', 'vocab-recall', 'meaning-match', 'listening', 'sentence-complete']
      : difficulty === 'standard'
      ? ['meaning-match', 'pinyin-match', 'listening', 'sentence-complete', 'grammar-check', 'vocab-recall', 'comprehension', 'meaning-match']
      : ['meaning-match', 'pinyin-match', 'listening', 'sentence-complete', 'grammar-check', 'comprehension', 'vocab-recall', 'grammar-check', 'listening', 'comprehension'];

  const grammarTemplatesAll: {
    lessonId: 'lesson-5' | 'lesson-6';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    options: TrainingOption[];
    correctId: string;
    hint: string;
    explanation: string;
  }[] = [
    {
      lessonId: 'lesson-5',
      promptEn: 'Choose the correct modal verb for a learned skill:',
      promptZh: '杨同乐 _____ 做饺子和面条儿。',
      promptPinyin: 'Yáng Tónglè _____ zuò jiǎozi hé miàntiáor.',
      options: [
        { id: 'c', zh: '会', pinyin: 'huì', en: 'knows how to / can' },
        { id: 'w1', zh: '吗', pinyin: 'ma', en: 'question particle' },
        { id: 'w2', zh: '的', pinyin: 'de', en: 'possessive particle' },
        { id: 'w3', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
      ],
      correctId: 'c',
      hint: 'Use the modal verb taught in Lesson 5 Grammar 3.',
      explanation: '会 (huì) expresses a skill learned through practice, placed right before 做 (zuò).',
    },
    {
      lessonId: 'lesson-5',
      promptEn: 'Pick the natural Sunday word in Chinese (never *星期七):',
      promptZh: '今天 _____ ，我休息。',
      promptPinyin: 'Jīntiān _____, wǒ xiūxi.',
      options: [
        { id: 'c', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
        { id: 'w1', zh: '星期七', pinyin: 'xīngqī qī', en: 'invalid form' },
        { id: 'w2', zh: '七月', pinyin: 'qīyuè', en: 'July' },
        { id: 'w3', zh: '八号', pinyin: 'bā hào', en: 'the 8th' },
      ],
      correctId: 'c',
      hint: 'Sunday uses 日 (rì) or 天 (tiān).',
      explanation: 'Chinese never says *星期七 — Sunday is always 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
    },
    {
      lessonId: 'lesson-5',
      promptEn: 'Complete the nominal-predicate date sentence (no 是 needed):',
      promptZh: '今天几号？ — 今天 _____ 。',
      promptPinyin: 'Jīntiān jǐ hào? — Jīntiān _____.',
      options: [
        { id: 'c', zh: '八号', pinyin: 'bā hào', en: 'the 8th' },
        { id: 'w1', zh: '会做', pinyin: 'huì zuò', en: 'can make' },
        { id: 'w2', zh: '真好看', pinyin: 'zhēn hǎokàn', en: 'really nice' },
        { id: 'w3', zh: '下班了', pinyin: 'xiàbān le', en: 'off work' },
      ],
      correctId: 'c',
      hint: 'Dates act as nominal predicates directly after 今天.',
      explanation: 'Today + date needs no 是 (shì): 今天八号 (Jīntiān bā hào).',
    },
    {
      lessonId: 'lesson-6',
      promptEn: 'Choose the right question word for a long mobile phone number:',
      promptZh: '你的手机号是 _____ ？',
      promptPinyin: 'Nǐ de shǒujī hào shì _____?',
      options: [
        { id: 'c', zh: '多少', pinyin: 'duōshao', en: 'what (number) / how many' },
        { id: 'w1', zh: '怎么', pinyin: 'zěnme', en: 'how (manner)' },
        { id: 'w2', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
        { id: 'w3', zh: '什么', pinyin: 'shénme', en: 'what (thing)' },
      ],
      correctId: 'c',
      hint: 'Multi-digit numbers do not use 几.',
      explanation: 'Use 多少 (duōshao) to ask for phone numbers and long numbers.',
    },
    {
      lessonId: 'lesson-6',
      promptEn: 'Complete the serial verb sentence expressing desire to eat:',
      promptZh: '我 _____ 去西安饭店吃晚饭。',
      promptPinyin: 'Wǒ _____ qù Xī’ān Fàndiàn chī wǎnfàn.',
      options: [
        { id: 'c', zh: '想', pinyin: 'xiǎng', en: 'would like to / want to' },
        { id: 'w1', zh: '多少', pinyin: 'duōshao', en: 'how many' },
        { id: 'w2', zh: '好看', pinyin: 'hǎokàn', en: 'good-looking' },
        { id: 'w3', zh: '星期', pinyin: 'xīngqī', en: 'week' },
      ],
      correctId: 'c',
      hint: 'Modal verb expressing personal desire or plan.',
      explanation: '想 (xiǎng) comes before 去 (qù) + place + action verb.',
    },
    {
      lessonId: 'lesson-6',
      promptEn: 'Ask HOW the family will travel to the restaurant:',
      promptZh: '我们 _____ 去？ — 坐出租车去。',
      promptPinyin: 'Wǒmen _____ qù? — Zuò chūzūchē qù.',
      options: [
        { id: 'c', zh: '怎么', pinyin: 'zěnme', en: 'how' },
        { id: 'w1', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
        { id: 'w2', zh: '几号', pinyin: 'jǐ hào', en: 'what date' },
        { id: 'w3', zh: '什么', pinyin: 'shénme', en: 'what' },
      ],
      correctId: 'c',
      hint: 'Look at the answer: taking a taxi.',
      explanation: '怎么 (zěnme) asks about manner or means of transportation.',
    },
  ];
  const grammarTemplates = grammarTemplatesAll.filter((t) => allowedLessons.includes(t.lessonId));

  const compTemplatesAll: {
    lessonId: 'lesson-5' | 'lesson-6';
    promptEn: string;
    promptZh: string;
    promptPinyin: string;
    options: TrainingOption[];
    correctId: string;
    hint: string;
    explanation: string;
  }[] = [
    {
      lessonId: 'lesson-5',
      promptEn: 'Read Wang Yixue’s remark. What is she complimenting?',
      promptZh: '同乐，这是你的新电脑吗？真好看！',
      promptPinyin: 'Tónglè, zhè shì nǐ de xīn diànnǎo ma? Zhēn hǎokàn!',
      options: [
        { id: 'c', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'a new computer' },
        { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w2', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        { id: 'w3', zh: '出租车', pinyin: 'chūzūchē', en: 'a taxi' },
      ],
      correctId: 'c',
      hint: 'Notice the words 新 (xīn) and 电脑 (diànnǎo).',
      explanation: 'In Lesson 5 Text 3, Wang Yixue praises Yang Tongle’s 新电脑 (xīn diànnǎo, new computer).',
    },
    {
      lessonId: 'lesson-6',
      promptEn: 'Read the family chat. Who wants cooked rice instead of steamed buns?',
      promptZh: '刘小明：妈妈，我想吃米饭，不想吃包子。',
      promptPinyin: 'Liú Xiǎomíng: Māma, wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi.',
      options: [
        { id: 'c', zh: '刘小明', pinyin: 'Liú Xiǎomíng', en: 'Liu Xiaoming' },
        { id: 'w1', zh: '刘小雪', pinyin: 'Liú Xiǎoxuě', en: 'Liu Xiaoxue' },
        { id: 'w2', zh: '白佳月', pinyin: 'Bái Jiāyuè', en: 'Bai Jiayue' },
        { id: 'w3', zh: '陈天中', pinyin: 'Chén Tiānzhōng', en: 'Chen Tianzhong' },
      ],
      correctId: 'c',
      hint: 'Look at the speaker name before 想吃米饭.',
      explanation: 'In Lesson 6 Text 3, 刘小明 (Liú Xiǎomíng) prefers 米饭 (mǐfàn, cooked rice).',
    },
    {
      lessonId: 'lesson-6',
      promptEn: 'Read Chen Tianzhong’s question. What is Bai Jiayue buying tomorrow?',
      promptZh: '白佳月：明天我想去超市买一些牛奶。',
      promptPinyin: 'Bái Jiāyuè: Míngtiān wǒ xiǎng qù chāoshì mǎi yìxiē niúnǎi.',
      options: [
        { id: 'c', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'w1', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
        { id: 'w2', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'w3', zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
      ],
      correctId: 'c',
      hint: 'Look right after 买一些 (mǎi yìxiē).',
      explanation: 'In Lesson 6 Text 2, she plans to buy 牛奶 (niúnǎi, milk) at the supermarket.',
    },
  ];
  const compTemplates = compTemplatesAll.filter((t) => allowedLessons.includes(t.lessonId));

  const items: BalloonItem[] = [];
  const shuffledGrammar = shuffle(grammarTemplates);
  const shuffledComp = shuffle(compTemplates);

  for (let i = 0; i < count; i++) {
    const kind = kindCycle[i % kindCycle.length];
    const palette = BALLOON_PALETTES[i % BALLOON_PALETTES.length];
    const word = shuffledPool[i % shuffledPool.length];

    if (kind === 'grammar-check' || kind === 'sentence-complete') {
      const tpl = shuffledGrammar[i % shuffledGrammar.length];
      const trimmedOpts = shuffle(tpl.options.slice(0, optCount));
      if (!trimmedOpts.some((o) => o.id === tpl.correctId)) {
        const correctObj = tpl.options.find((o) => o.id === tpl.correctId)!;
        trimmedOpts[0] = correctObj;
      }
      items.push({
        id: `bal-${i}-${tpl.lessonId}-${kind}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: kind === 'grammar-check' ? '法' : '句',
        sealPinyin: kind === 'grammar-check' ? 'fǎ' : 'jù',
        lessonId: tpl.lessonId,
        source: 'additional',
        promptEn: tpl.promptEn,
        promptZh: tpl.promptZh,
        promptPinyin: tpl.promptPinyin,
        audioZh: tpl.promptZh.replace(/_____/g, tpl.options.find((o) => o.id === tpl.correctId)?.zh ?? ''),
        options: shuffle(trimmedOpts),
        correctOptionId: tpl.correctId,
        explanation: tpl.explanation,
        hint: tpl.hint,
      });
    } else if (kind === 'comprehension') {
      const tpl = shuffledComp[i % shuffledComp.length];
      items.push({
        id: `bal-${i}-${tpl.lessonId}-comp-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '读',
        sealPinyin: 'dú',
        lessonId: tpl.lessonId,
        source: 'original',
        promptEn: tpl.promptEn,
        promptZh: tpl.promptZh,
        promptPinyin: tpl.promptPinyin,
        audioZh: tpl.promptZh,
        options: shuffle(tpl.options.slice(0, optCount)),
        correctOptionId: tpl.correctId,
        explanation: tpl.explanation,
        hint: tpl.hint,
      });
    } else if (kind === 'listening') {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-listen`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '听',
        sealPinyin: 'tīng',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: 'Listen to the spoken word and pick the matching Chinese expression:',
        audioZh: word.zh,
        options,
        correctOptionId: word.id,
        explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
        hint: `This word means “${word.en}”.`,
      });
    } else if (kind === 'pinyin-match') {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-py`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '音',
        sealPinyin: 'yīn',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: `Which Hanzi matches the Pinyin reading “${word.pinyin}”?`,
        audioZh: word.zh,
        options,
        correctOptionId: word.id,
        explanation: `${word.zh} is read ${word.pinyin} — “${word.en}”.`,
        hint: `Meaning: “${word.en}”.`,
      });
    } else if (kind === 'vocab-recall') {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-recall`,
        kind,
        kindLabel: BALLOON_KIND_LABELS[kind],
        ...palette,
        sealChar: '词',
        sealPinyin: 'cí',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: `Choose the Chinese word for “${word.en}”:`,
        audioZh: word.zh,
        options,
        correctOptionId: word.id,
        explanation: `“${word.en}” is ${word.zh} (${word.pinyin}).`,
        hint: `Starts with the sound “${word.pinyin.slice(0, 2)}”.`,
      });
    } else {
      const options = makeVocabOptions(word, pool, optCount);
      items.push({
        id: `bal-${i}-${word.id}-mean`,
        kind: 'meaning-match',
        kindLabel: BALLOON_KIND_LABELS['meaning-match'],
        ...palette,
        sealChar: '意',
        sealPinyin: 'yì',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: 'What does this Chinese word mean?',
        promptZh: word.zh,
        promptPinyin: word.pinyin,
        audioZh: word.zh,
        options: options.map((o) => ({
          id: o.id,
          zh: o.en,
          pinyin: '',
          en: '',
        })),
        correctOptionId: word.id,
        explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
        hint: word.exampleZh
          ? `Example clue: ${word.exampleEn ?? word.exampleZh}`
          : `Focus on the core ${word.lessonId === 'lesson-5' ? 'Lesson 5' : 'Lesson 6'} topic.`,
      });
    }
  }

  return items;
}

// ---------------------------------------------------------------------------
// B. Time Traveler Generator (Past, Present, Future — mathematically exact)
// ---------------------------------------------------------------------------

function makeWeekdayOptions(targetSun0: number, optCount: number): TrainingOption[] {
  const indices = new Set<number>([targetSun0]);
  const pool = shuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== targetSun0));
  for (const idx of pool) {
    if (indices.size >= optCount) break;
    indices.add(idx);
  }
  return shuffle(
    Array.from(indices).map((i) => ({
      id: `wd-${i}`,
      zh: i === 0 ? '星期日 / 星期天' : WEEKDAY_ZH[i],
      pinyin: i === 0 ? 'xīngqīrì / xīngqītiān' : WEEKDAY_PY[i],
      en: WEEKDAY_EN[i],
    }))
  );
}

function addDaysUtc(year: number, month: number, day: number, delta: number) {
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
    weekdaySun0: dt.getUTCDay(),
  };
}

export function generateTimeTravelerTasks(
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): TimeEraTask[] {
  const avoidKeys = new Set<string>();
  const eras: TimeEraId[] = ['past', 'present', 'future'];
  const tasksPerEra = difficulty === 'easy' ? 1 : difficulty === 'standard' ? 2 : 2;
  const optCount = difficulty === 'easy' ? 3 : 4;
  const tasks: TimeEraTask[] = [];

  for (const era of eras) {
    for (let t = 0; t < tasksPerEra; t++) {
      // Pick era-appropriate mathematically valid year (including leap years in Challenge!)
      const eraYears =
        era === 'past'
          ? difficulty === 'challenge'
            ? [2016, 2020, 2024]
            : [2020, 2022, 2023, 2024]
          : era === 'present'
          ? [2026, 2027]
          : difficulty === 'challenge'
          ? [2028, 2032]
          : [2028, 2029, 2030];

      const forceLeap = difficulty === 'challenge' && era === 'past' && t === 0;
      let year = pick(eraYears);
      let month = forceLeap ? 2 : Math.floor(Math.random() * 12) + 1;
      let day = forceLeap ? 29 : Math.floor(Math.random() * getDaysInMonth(year, month)) + 1;
      let key = `${year}-${month}-${day}`;
      let tries = 0;
      while ((avoidKeys.has(key) || (month === 10 && day === 12)) && tries < 25) {
        year = pick(eraYears);
        month = Math.floor(Math.random() * 12) + 1;
        day = Math.floor(Math.random() * getDaysInMonth(year, month)) + 1;
        key = `${year}-${month}-${day}`;
        tries += 1;
      }
      avoidKeys.add(key);

      const dt = formatChineseDate(year, month, day, t % 2 === 1, era === 'future');

      // Rotate distinct task types
      const shouldMixedPhone = scope !== 'lesson-5' && era === 'future' && t === tasksPerEra - 1;

      if (shouldMixedPhone) {
        const ph = generatePhoneNumber(difficulty, new Set());
        const wrongPhone = generatePhoneNumber(difficulty, new Set([ph.digits]));
        const wrongPhone2 = generatePhoneNumber(difficulty, new Set([ph.digits, wrongPhone.digits]));
        const phoneOpts = shuffle([
          { id: 'c', zh: ph.spokenZh, pinyin: ph.spokenPinyin, en: `Call ${ph.displayGrouped}` },
          { id: 'w1', zh: wrongPhone.spokenZh, pinyin: wrongPhone.spokenPinyin, en: `Call ${wrongPhone.displayGrouped}` },
          { id: 'w2', zh: wrongPhone2.spokenZh, pinyin: wrongPhone2.spokenPinyin, en: `Call ${wrongPhone2.displayGrouped}` },
          ...(optCount === 4
            ? [
                {
                  id: 'w3',
                  zh: `${dt.zhShort}，星期七`,
                  pinyin: `${dt.pinyinShort}, xīngqī qī`,
                  en: 'Invalid date/weekday phrase',
                },
              ]
            : []),
        ]);
        tasks.push({
          id: `tt-${era}-${t}-mix-${ph.digits.slice(-4)}`,
          era,
          taskKind: 'mixed-schedule',
          kindLabel: 'Future Schedule & Phone',
          lessonId: 'lesson-6',
          source: 'additional',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          anchorLabelZh: dt.zhFull,
          anchorLabelPinyin: dt.pinyinFull,
          anchorLabelEn: dt.enFull,
          promptEn: `Before confirming dinner on ${dt.enFull}, read this phone number correctly (remember 1 is 幺 yāo):`,
          promptZh: `${dt.zhShort}去吃饭！手机号：${ph.displayGrouped}`,
          promptPinyin: `${dt.pinyinShort} qù chīfàn! Shǒujī hào: digit-by-digit`,
          hint: 'Every digit 1 in a phone number is read 幺 (yāo), not 一 (yī).',
          explanation: `${ph.displayGrouped} is read ${ph.spokenZh} (${ph.spokenPinyin}).`,
          options: phoneOpts,
          correctOptionId: 'c',
          answerZh: ph.spokenZh,
          answerPinyin: ph.spokenPinyin,
          answerEn: ph.displayGrouped,
        });
      } else if (t === 0 && era === 'past') {
        const yObj = yearToZh(year);
        const mObj = intToZh(month);
        const dObj = intToZh(day);
        tasks.push({
          id: `tt-${era}-${t}-wk-${key}`,
          era,
          taskKind: 'weekday',
          kindLabel: forceLeap ? 'Leap-Year Weekday' : 'Exact Weekday',
          lessonId: 'lesson-5',
          source: 'additional',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          anchorLabelZh: dt.zhFull.split('，')[0],
          anchorLabelPinyin: dt.pinyinFull.split(',')[0],
          anchorLabelEn: `${MONTH_EN[month]} ${day}, ${year}`,
          promptEn: forceLeap
            ? `Leap-year checkpoint! Which exact day of the week is February 29, ${year}?`
            : `Travel back to ${MONTH_EN[month]} ${day}, ${year}. Which exact day of the week is it?`,
          promptZh: `${yObj.zh}${mObj.zh}月${dObj.zh}${dt.useFormalRi ? '日' : '号'}是星期几？`,
          promptPinyin: `${yObj.pinyin} ${mObj.pinyin} yuè ${dObj.pinyin} ${dt.useFormalRi ? 'rì' : 'hào'} shì xīngqī jǐ?`,
          hint: 'Sunday uses 日 (rì) or 天 (tiān). Monday–Saturday use 一 (yī) through 六 (liù).',
          explanation: `${MONTH_EN[month]} ${day}, ${year} is mathematically verified as ${dt.weekdayEn} (${dt.weekdayZh} · ${dt.weekdayPinyin}).`,
          options: makeWeekdayOptions(dt.weekdaySun0, optCount),
          correctOptionId: `wd-${dt.weekdaySun0}`,
          answerZh: dt.weekdayZh,
          answerPinyin: dt.weekdayPinyin,
          answerEn: dt.weekdayEn,
        });
      } else if (t === 1 && era === 'present') {
        const relDelta = Math.random() < 0.5 ? 1 : -1;
        const shifted = addDaysUtc(year, month, day, relDelta);
        const targetFmt = formatChineseDate(shifted.year, shifted.month, shifted.day, false, false);
        const anchorWord = relDelta === 1 ? { zh: '明天', py: 'Míngtiān', en: 'tomorrow' } : { zh: '昨天', py: 'Zuótiān', en: 'yesterday' };
        tasks.push({
          id: `tt-${era}-${t}-rel-${key}`,
          era,
          taskKind: 'relative-date',
          kindLabel: 'Relative Date Shift',
          lessonId: 'lesson-5',
          source: 'additional',
          year,
          month,
          day,
          targetYear: shifted.year,
          targetMonth: shifted.month,
          targetDay: shifted.day,
          weekdaySun0: shifted.weekdaySun0,
          anchorLabelZh: `今天是${dt.zhShort}`,
          anchorLabelPinyin: `Jīntiān shì ${dt.pinyinShort}`,
          anchorLabelEn: `Today is ${dt.enFull}`,
          promptEn: `If today is ${dt.enFull}, what exact weekday is ${anchorWord.en}?`,
          promptZh: `今天${dt.zhShort}（${dt.weekdayZh}），${anchorWord.zh}星期几？`,
          promptPinyin: `Jīntiān ${dt.pinyinShort} (${dt.weekdayPinyin}), ${anchorWord.py} xīngqī jǐ?`,
          hint: relDelta === 1 ? 'Shift forward by +1 calendar day.' : 'Shift backward by -1 calendar day.',
          explanation: `${anchorWord.en} is ${targetFmt.enFull}, which is ${targetFmt.weekdayZh} (${targetFmt.weekdayPinyin}).`,
          options: makeWeekdayOptions(shifted.weekdaySun0, optCount),
          correctOptionId: `wd-${shifted.weekdaySun0}`,
          answerZh: targetFmt.weekdayZh,
          answerPinyin: targetFmt.weekdayPinyin,
          answerEn: targetFmt.weekdayEn,
        });
      } else if (era === 'future' && t === 0) {
        const yOpts = shuffle([year, year - 1, year + 1]).map((yVal) => {
          const yz = yearToZh(yVal);
          return { id: `y-${yVal}`, zh: yz.zh, pinyin: yz.pinyin, en: String(yVal) };
        });
        const mPool = shuffle([month, ((month + 2) % 12) + 1, ((month + 5) % 12) + 1]);
        const mOpts = mPool.map((mVal) => {
          const mz = intToZh(mVal);
          return { id: `m-${mVal}`, zh: `${mz.zh}月`, pinyin: `${mz.pinyin} yuè`, en: MONTH_EN[mVal] };
        });
        const maxD = getDaysInMonth(year, month);
        const d1 = ((day + 3) % maxD) + 1;
        const d2 = ((day + 8) % maxD) + 1;
        const dSet = Array.from(new Set([day, d1, d2]));
        const dOpts = shuffle(dSet).map((dVal) => {
          const dz = intToZh(dVal);
          return { id: `d-${dVal}`, zh: `${dz.zh}日`, pinyin: `${dz.pinyin} rì`, en: `Day ${dVal}` };
        });
        const wOpts = makeWeekdayOptions(dt.weekdaySun0, 3);

        tasks.push({
          id: `tt-${era}-${t}-build-${key}`,
          era,
          taskKind: 'date-build',
          kindLabel: 'Temporal Dial Assembly',
          lessonId: 'lesson-5',
          source: 'additional',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          promptEn: `Set the four Chinese time dials to match: ${dt.enFull}`,
          promptZh: '请调好年、月、日、星期。',
          promptPinyin: 'Qǐng tiáo hǎo nián, yuè, rì, xīngqī.',
          hint: 'Chinese dates always lock in order: Year → Month → Day → Weekday.',
          explanation: `Exact locked date: ${dt.zhFull} (${dt.pinyinFull}).`,
          buildTiles: {
            yearOptions: yOpts,
            monthOptions: mOpts,
            dayOptions: dOpts,
            weekdayOptions: wOpts,
            correctYearId: `y-${year}`,
            correctMonthId: `m-${month}`,
            correctDayId: `d-${day}`,
            correctWeekdayId: `wd-${dt.weekdaySun0}`,
          },
          answerZh: dt.zhFull,
          answerPinyin: dt.pinyinFull,
          answerEn: dt.enFull,
        });
      } else {
        const calDays = getDaysInMonth(year, month);
        const firstW = getWeekdaySun0(year, month, 1);
        tasks.push({
          id: `tt-${era}-${t}-cal-${key}`,
          era,
          taskKind: 'calendar-pick',
          kindLabel: 'Calendar Relic Pin',
          lessonId: 'lesson-5',
          source: 'additional',
          year,
          month,
          day,
          targetYear: year,
          targetMonth: month,
          targetDay: day,
          weekdaySun0: dt.weekdaySun0,
          promptEn: `Pin the requested day on the ${MONTH_EN[month]} ${year} relic calendar:`,
          promptZh: `请找：${dt.zhShort}`,
          promptPinyin: `Qǐng zhǎo: ${dt.pinyinShort}`,
          hint: `Look for ${MONTH_EN[month]} ${day} (${dt.weekdayEn}).`,
          explanation: `${dt.zhShort} (${dt.pinyinShort}) is ${dt.enFull}.`,
          calendar: {
            year,
            month,
            targetDay: day,
            firstWeekdaySun0: firstW,
            daysInMonth: calDays,
          },
          answerZh: dt.zhFull,
          answerPinyin: dt.pinyinFull,
          answerEn: dt.enFull,
        });
      }
    }
  }

  return tasks;
}

// ---------------------------------------------------------------------------
// C. Chinese Puzzle Master Generator (Role-coded woodblock rail + anchors)
// ---------------------------------------------------------------------------

interface RawPuzzleSpec {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  minDiff: TrainingDifficulty;
  english: string;
  structureLabel: string;
  endingPunctuation: string;
  orderExplanation: string;
  hint: string;
  isCompoundFusion?: boolean;
  chunks: Omit<PuzzleChunk, 'roleLabel'>[];
  distractors?: Omit<PuzzleChunk, 'roleLabel'>[];
  anchorIndex?: number;
}

const ROLE_LABELS = {
  time: 'Time',
  subject: 'Subject',
  modal: 'Modal',
  verb: 'Verb',
  place: 'Place',
  object: 'Object',
  adj: 'Adjective',
  particle: 'Particle',
} as const;

const PUZZLE_SPECS: RawPuzzleSpec[] = [
  {
    id: 'pm-l5-1',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    english: 'Today is Sunday, I am off.',
    structureLabel: 'Time → Weekday → Subject → Verb',
    endingPunctuation: '。',
    orderExplanation: 'Chinese sets the time frame first (今天星期日), then states the action (我休息).',
    hint: 'Start with 今天 (jīntiān) and close with 休息 (xiūxi).',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '今天', pinyin: 'jīntiān', en: 'today', role: 'time' },
      { id: 'c2', zh: '星期日，', pinyin: 'xīngqīrì,', en: 'Sunday,', role: 'time' },
      { id: 'c3', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c4', zh: '休息', pinyin: 'xiūxi', en: 'rest / am off', role: 'verb' },
    ],
  },
  {
    id: 'pm-l5-2',
    lessonId: 'lesson-5',
    minDiff: 'easy',
    english: 'Do you know how to cook?',
    structureLabel: 'Subject → Modal → Verb-Object → 吗',
    endingPunctuation: '？',
    orderExplanation: 'Yes/no questions keep statement word order and lock 吗 (ma) at the very end.',
    hint: 'Place the question particle 吗 (ma) at the end.',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '你', pinyin: 'nǐ', en: 'you', role: 'subject' },
      { id: 'c2', zh: '会', pinyin: 'huì', en: 'can', role: 'modal' },
      { id: 'c3', zh: '做饭', pinyin: 'zuò fàn', en: 'cook', role: 'verb' },
      { id: 'c4', zh: '吗', pinyin: 'ma', en: '(question)', role: 'particle' },
    ],
  },
  {
    id: 'pm-l5-3',
    lessonId: 'lesson-5',
    minDiff: 'standard',
    english: 'On Sunday I also make dumplings.',
    structureLabel: 'Time → Subject → Adverb/Verb → Object',
    endingPunctuation: '。',
    orderExplanation: 'Time opens the sentence, and 也 (yě, also) stays tightly before the verb 做 (zuò).',
    hint: 'Put 星期天 first and 饺子 last.',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '也', pinyin: 'yě', en: 'also', role: 'modal' },
      { id: 'c4', zh: '做', pinyin: 'zuò', en: 'make', role: 'verb' },
      { id: 'c5', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings', role: 'object' },
    ],
  },
  {
    id: 'pm-l5-4',
    lessonId: 'lesson-5',
    minDiff: 'challenge',
    english: 'Is this your new computer?',
    structureLabel: 'Subject → Verb → Modifier + Compound Noun → 吗',
    endingPunctuation: '？',
    orderExplanation: 'Notice the split compound 电脑 (diàn + nǎo, computer) sitting after 新 (xīn, new).',
    hint: 'Fuse 电 (diàn) + 脑 (nǎo) in that order before 吗.',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '这是', pinyin: 'zhè shì', en: 'this is', role: 'subject' },
      { id: 'c2', zh: '你的', pinyin: 'nǐ de', en: 'your', role: 'subject' },
      { id: 'c3', zh: '新', pinyin: 'xīn', en: 'new', role: 'adj' },
      { id: 'c4', zh: '电', pinyin: 'diàn', en: 'electric', role: 'object' },
      { id: 'c5', zh: '脑', pinyin: 'nǎo', en: 'brain', role: 'object' },
      { id: 'c6', zh: '吗', pinyin: 'ma', en: '(question)', role: 'particle' },
    ],
  },
  {
    id: 'pm-l6-1',
    lessonId: 'lesson-6',
    minDiff: 'easy',
    english: 'What is your mobile phone number?',
    structureLabel: 'Subject (phone number) → 是 → 多少',
    endingPunctuation: '？',
    orderExplanation: 'Long multi-digit sequences always ask with 多少 (duōshao) at the end.',
    hint: 'Start with 你的 (nǐ de) and end with 多少 (duōshao).',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '你的', pinyin: 'nǐ de', en: 'your', role: 'subject' },
      { id: 'c2', zh: '手机号', pinyin: 'shǒujī hào', en: 'mobile number', role: 'object' },
      { id: 'c3', zh: '是', pinyin: 'shì', en: 'is', role: 'verb' },
      { id: 'c4', zh: '多少', pinyin: 'duōshao', en: 'what number', role: 'particle' },
    ],
  },
  {
    id: 'pm-l6-2',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    english: 'Tomorrow I want to go to the supermarket to buy milk.',
    structureLabel: 'Time → Subject → 想 → 去 + Place → 买 + Object',
    endingPunctuation: '。',
    orderExplanation: 'In serial verb sentences, destination (去超市) always precedes the purpose action (买牛奶).',
    hint: 'Put 明天 before 我想, and 去超市 before 买牛奶.',
    anchorIndex: 2,
    chunks: [
      { id: 'c1', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow', role: 'time' },
      { id: 'c2', zh: '我', pinyin: 'wǒ', en: 'I', role: 'subject' },
      { id: 'c3', zh: '想', pinyin: 'xiǎng', en: 'want to', role: 'modal' },
      { id: 'c4', zh: '去超市', pinyin: 'qù chāoshì', en: 'go to supermarket', role: 'place' },
      { id: 'c5', zh: '买牛奶', pinyin: 'mǎi niúnǎi', en: 'buy milk', role: 'verb' },
    ],
  },
  {
    id: 'pm-l6-3',
    lessonId: 'lesson-6',
    minDiff: 'standard',
    english: 'We take a taxi to go to Xi’an Restaurant.',
    structureLabel: 'Subject → 坐 + Transport → 去 + Place',
    endingPunctuation: '。',
    orderExplanation: 'Means of travel (坐出租车) comes before the destination verb phrase (去西安饭店).',
    hint: 'Transport first, destination second.',
    anchorIndex: 1,
    chunks: [
      { id: 'c1', zh: '我们', pinyin: 'wǒmen', en: 'we', role: 'subject' },
      { id: 'c2', zh: '坐出租车', pinyin: 'zuò chūzūchē', en: 'take a taxi', role: 'verb' },
      { id: 'c3', zh: '去', pinyin: 'qù', en: 'go to', role: 'verb' },
      { id: 'c4', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant', role: 'place' },
    ],
  },
  {
    id: 'pm-l6-4',
    lessonId: 'lesson-6',
    minDiff: 'challenge',
    english: 'The steamed buns over there are extremely delicious.',
    structureLabel: 'Location + 的 + Food → 非常 + Adjective',
    endingPunctuation: '。',
    orderExplanation: 'Fuse 包 + 子 (bāozi) after 那边的, then lock 非常 (extremely) right before 好吃.',
    hint: '那边的 modifies 包子; 非常 intensifies 好吃.',
    isCompoundFusion: true,
    chunks: [
      { id: 'c1', zh: '那边的', pinyin: 'nàbiān de', en: 'over there’s', role: 'place' },
      { id: 'c2', zh: '包', pinyin: 'bāo', en: 'wrap/bun', role: 'object' },
      { id: 'c3', zh: '子', pinyin: 'zi', en: '(noun suffix)', role: 'object' },
      { id: 'c4', zh: '非常', pinyin: 'fēicháng', en: 'extremely', role: 'modal' },
      { id: 'c5', zh: '好吃', pinyin: 'hǎochī', en: 'delicious', role: 'adj' },
    ],
  },
];

export function generatePuzzleMasterSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty
): PuzzleMasterItem[] {
  const allowed = new Set(lessonsForScope(scope));
  let candidates = PUZZLE_SPECS.filter((p) => allowed.has(p.lessonId));

  if (difficulty === 'easy') {
    candidates = candidates.filter((p) => p.minDiff !== 'challenge');
  } else if (difficulty === 'challenge') {
    // Prioritize longer & compound-fusion puzzles while keeping variety
    candidates = [
      ...candidates.filter((p) => p.minDiff === 'challenge'),
      ...candidates.filter((p) => p.minDiff === 'standard'),
      ...candidates.filter((p) => p.minDiff === 'easy'),
    ];
  }

  return shuffle(candidates).slice(0, difficulty === 'easy' ? 4 : 5).map((spec) => {
    const withRoles: PuzzleChunk[] = spec.chunks.map((c, idx) => ({
      ...c,
      roleLabel: ROLE_LABELS[c.role],
      isLocked:
        difficulty !== 'challenge' && spec.anchorIndex === idx,
    }));

    return {
      id: spec.id,
      lessonId: spec.lessonId,
      source: 'original',
      difficulty,
      english: spec.english,
      structureLabel: spec.structureLabel,
      chunks: withRoles,
      correctOrder: withRoles.map((c) => c.id),
      endingPunctuation: spec.endingPunctuation,
      orderExplanation: spec.orderExplanation,
      hint: spec.hint,
      answerZh: `${withRoles.map((c) => c.zh).join('')}${spec.endingPunctuation}`,
      answerPinyin: withRoles.map((c) => c.pinyin).join(' '),
      isCompoundFusion: spec.isCompoundFusion,
    };
  });
}

// ---------------------------------------------------------------------------
// D. Mystery Box Cabinet Generator
// ---------------------------------------------------------------------------

const BOX_STYLES: {
  visual: MysteryBoxVisual;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  curioZh: string;
  curioPinyin: string;
  curioEn: string;
}[] = [
  { visual: 'brocade-pouch', titleZh: '锦囊', titlePinyin: 'Jǐnnáng', titleEn: 'Brocade Pouch', curioZh: '福印', curioPinyin: 'Fú yìn', curioEn: 'Fortune Seal' },
  { visual: 'jade-box', titleZh: '玉匣', titlePinyin: 'Yù xiá', titleEn: 'Carved Jade Box', curioZh: '玉佩', curioPinyin: 'Yùpèi', curioEn: 'Jade Pendant' },
  { visual: 'crimson-chest', titleZh: '朱漆箱', titlePinyin: 'Zhūqī xiāng', titleEn: 'Crimson Lacquer Chest', curioZh: '灯符', curioPinyin: 'Dēng fú', curioEn: 'Lantern Charm' },
  { visual: 'bamboo-tube', titleZh: '竹筒', titlePinyin: 'Zhútǒng', titleEn: 'Bamboo Scroll Tube', curioZh: '书卷', curioPinyin: 'Shūjuàn', curioEn: 'Mini Scroll' },
  { visual: 'porcelain-jar', titleZh: '青花罐', titlePinyin: 'Qīnghuā guàn', titleEn: 'Porcelain Jar', curioZh: '茶盏', curioPinyin: 'Cházhǎn', curioEn: 'Porcelain Cup' },
  { visual: 'brass-coffer', titleZh: '铜盒', titlePinyin: 'Tóng hé', titleEn: 'Brass Seal Coffer', curioZh: '古币', curioPinyin: 'Gǔbì', curioEn: 'Antique Coin' },
];

export function generateMysteryBoxSet(
  scope: TrainingScope,
  difficulty: TrainingDifficulty,
  includeExtras = false
): MysteryBoxItem[] {
  const pool = getCanonicalVocabPool(scope, includeExtras);
  const allowed = lessonsForScope(scope);
  const boxCount = difficulty === 'easy' ? 4 : 6;
  const kindOrder = shuffle<MysteryBoxKind>([
    'vocabulary',
    'grammar',
    'listening',
    'sentence-completion',
    'reading',
    'dialogue-response',
  ]).slice(0, boxCount);

  const items: MysteryBoxItem[] = kindOrder.map((kind, idx) => {
    const style = BOX_STYLES[idx % BOX_STYLES.length];
    const word = shuffle(pool)[0];
    const lessonId = allowed[idx % allowed.length];

    if (kind === 'vocabulary') {
      const opts = makeVocabOptions(word, pool, 4);
      return {
        id: `mb-${idx}-vocab-${word.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: idx < 2 ? 'Common' : 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Vocabulary Surprise',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: `Match the meaning “${word.en}” to the correct Chinese word:`,
        audioZh: word.zh,
        options: opts,
        correctOptionId: word.id,
        hint: `Pinyin begins with “${word.pinyin.slice(0, 2)}”.`,
        explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
      };
    }

    if (kind === 'listening') {
      const opts = makeVocabOptions(word, pool, 4);
      return {
        id: `mb-${idx}-listen-${word.id}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Listening Riddle',
        lessonId: word.lessonId,
        source: word.source,
        promptEn: 'Listen closely to the mystery voice and identify the spoken word:',
        audioZh: word.zh,
        options: opts,
        correctOptionId: word.id,
        hint: `Clue: ${word.en}.`,
        explanation: `The audio played ${word.zh} (${word.pinyin}) — “${word.en}”.`,
      };
    }

    if (kind === 'reading') {
      const isL5 = lessonId === 'lesson-5';
      return {
        id: `mb-${idx}-read-${lessonId}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Hidden Reading Slip',
        lessonId,
        source: 'original',
        passageZh: isL5
          ? '我会做面条儿、饺子，也会做一些菜。星期天我也做饭。'
          : '星期日我们去西安饭店吃晚饭。那边的包子非常好吃，我们坐出租车去。',
        passagePinyin: isL5
          ? 'Wǒ huì zuò miàntiáor, jiǎozi, yě huì zuò yìxiē cài. Xīngqītiān wǒ yě zuò fàn.'
          : 'Xīngqīrì wǒmen qù Xī’ān Fàndiàn chī wǎnfàn. Nàbiān de bāozi fēicháng hǎochī, wǒmen zuò chūzūchē qù.',
        passageEn: isL5
          ? 'I can make noodles and dumplings, and also some dishes. On Sundays I also cook.'
          : 'On Sunday we go to Xi’an Restaurant for dinner. The buns there are delicious; we go by taxi.',
        promptEn: isL5
          ? 'When does the speaker say they also cook?'
          : 'How does the family plan to get to Xi’an Restaurant?',
        options: shuffle(
          isL5
            ? [
                { id: 'c', zh: '星期天', pinyin: 'xīngqītiān', en: 'Sunday' },
                { id: 'w1', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
                { id: 'w2', zh: '星期三', pinyin: 'xīngqīsān', en: 'Wednesday' },
                { id: 'w3', zh: '星期五', pinyin: 'xīngqīwǔ', en: 'Friday' },
              ]
            : [
                { id: 'c', zh: '坐出租车去', pinyin: 'zuò chūzūchē qù', en: 'Take a taxi' },
                { id: 'w1', zh: '去超市', pinyin: 'qù chāoshì', en: 'Go to supermarket' },
                { id: 'w2', zh: '吃米饭', pinyin: 'chī mǐfàn', en: 'Eat rice' },
                { id: 'w3', zh: '买牛奶', pinyin: 'mǎi niúnǎi', en: 'Buy milk' },
              ]
        ),
        correctOptionId: 'c',
        hint: isL5 ? 'Check the final sentence.' : 'Look at the phrase starting with 坐 (zuò).',
        explanation: isL5
          ? 'The slip states 星期天我也做饭 (I also cook on Sundays).'
          : 'The family travels by taxi: 坐出租车去 (zuò chūzūchē qù).',
      };
    }

    if (kind === 'dialogue-response') {
      const isL5 = lessonId === 'lesson-5';
      return {
        id: `mb-${idx}-dlg-${lessonId}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Scholar',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Dialogue Response',
        lessonId,
        source: 'original',
        promptEn: 'Pick the most natural reply to this textbook line:',
        promptZh: isL5 ? '今天星期几？' : '你去超市买什么？',
        promptPinyin: isL5 ? 'Jīntiān xīngqī jǐ?' : 'Nǐ qù chāoshì mǎi shénme?',
        audioZh: isL5 ? '今天星期几？' : '你去超市买什么？',
        options: shuffle(
          isL5
            ? [
                { id: 'c', zh: '今天星期日，我休息。', pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.', en: 'Today is Sunday; I am off.' },
                { id: 'w1', zh: '是的，这是我的新电脑。', pinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.', en: 'Yes, this is my new computer.' },
                { id: 'w2', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Let’s take a taxi.' },
                { id: 'w3', zh: '我的手机号是13552721160。', pinyin: 'Wǒ de shǒujī hào shì ...', en: 'My phone number is ...' },
              ]
            : [
                { id: 'c', zh: '我想买一些牛奶。', pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.', en: 'I want to buy some milk.' },
                { id: 'w1', zh: '今天8号。', pinyin: 'Jīntiān bā hào.', en: 'Today is the 8th.' },
                { id: 'w2', zh: '下班了。', pinyin: 'Xiàbān le.', en: 'I am off work.' },
                { id: 'w3', zh: '真好看！', pinyin: 'Zhēn hǎokàn!', en: 'It looks really nice!' },
              ]
        ),
        correctOptionId: 'c',
        hint: isL5 ? 'Answer with a weekday.' : 'Answer with what you want to buy.',
        explanation: isL5
          ? '星期几 asks for the day of the week — answer 今天星期日.'
          : '买什么 asks what you are buying — answer 我想买一些牛奶.',
      };
    }

    if (kind === 'grammar') {
      const isL5 = lessonId === 'lesson-5';
      return {
        id: `mb-${idx}-gram-${lessonId}`,
        boxNumber: idx + 1,
        visual: style.visual,
        rarity: 'Common',
        boxTitleZh: style.titleZh,
        boxTitlePinyin: style.titlePinyin,
        boxTitleEn: style.titleEn,
        curioZh: style.curioZh,
        curioPinyin: style.curioPinyin,
        curioEn: style.curioEn,
        kind,
        kindLabel: 'Grammar Scroll',
        lessonId,
        source: 'additional',
        promptEn: isL5
          ? 'Which sentence correctly expresses “I do not know how to cook”?'
          : 'Which sentence correctly says “How are we going to the supermarket?”',
        options: shuffle(
          isL5
            ? [
                { id: 'c', zh: '我不会做饭。', pinyin: 'Wǒ bú huì zuò fàn.', en: 'Correct: 不会 before verb' },
                { id: 'w1', zh: '我会不做饭。', pinyin: 'Wǒ huì bú zuò fàn.', en: 'Negation misplaced' },
                { id: 'w2', zh: '我做饭不会。', pinyin: 'Wǒ zuò fàn bú huì.', en: 'Modal verb misplaced' },
                { id: 'w3', zh: '我没会做饭。', pinyin: 'Wǒ méi huì zuò fàn.', en: 'Wrong negative word' },
              ]
            : [
                { id: 'c', zh: '我们怎么去超市？', pinyin: 'Wǒmen zěnme qù chāoshì?', en: 'Correct: 怎么 before verb' },
                { id: 'w1', zh: '我们去超市怎么？', pinyin: 'Wǒmen qù chāoshì zěnme?', en: '怎么 misplaced at end' },
                { id: 'w2', zh: '我们多少去超市？', pinyin: 'Wǒmen duōshao qù chāoshì?', en: 'Wrong question word' },
                { id: 'w3', zh: '我们几号去超市？', pinyin: 'Wǒmen jǐ hào qù chāoshì?', en: 'Asks date instead of manner' },
              ]
        ),
        correctOptionId: 'c',
        hint: isL5 ? 'Negate 会 with 不 right before it.' : '怎么 sits directly before the verb 去.',
        explanation: isL5
          ? 'Always negate 会 (huì) directly with 不 (bù): 我不会做饭 (Wǒ bú huì zuò fàn).'
          : '怎么 (zěnme) precedes the action verb: 我们怎么去超市？',
      };
    }

    // sentence-completion
    const dt = generateValidDate(difficulty, new Set());
    return {
      id: `mb-${idx}-comp-${dt.month}-${dt.day}`,
      boxNumber: idx + 1,
      visual: style.visual,
      rarity: 'Common',
      boxTitleZh: style.titleZh,
      boxTitlePinyin: style.titlePinyin,
      boxTitleEn: style.titleEn,
      curioZh: style.curioZh,
      curioPinyin: style.curioPinyin,
      curioEn: style.curioEn,
      kind: 'sentence-completion',
      kindLabel: 'Sentence Completion',
      lessonId: 'lesson-5',
      source: 'additional',
      promptEn: `Complete the date sentence for ${dt.enShort}:`,
      promptZh: `今天 _____ ，${dt.weekdayZh}。`,
      promptPinyin: `Jīntiān _____, ${dt.weekdayPinyin}.`,
      options: shuffle([
        { id: 'c', zh: dt.zhShort, pinyin: dt.pinyinShort, en: dt.enShort },
        { id: 'w1', zh: `${intToZh(dt.day).zh}号${intToZh(dt.month).zh}月`, pinyin: 'Reversed order', en: 'Wrong day/month order' },
        { id: 'w2', zh: '星期七', pinyin: 'xīngqī qī', en: 'Invalid weekday' },
        { id: 'w3', zh: '怎么去', pinyin: 'zěnme qù', en: 'How to go' },
      ]),
      correctOptionId: 'c',
      hint: 'Month (月) always comes before day (号 / 日).',
      explanation: `Standard Chinese order puts 月 before 号/日: ${dt.zhShort} (${dt.pinyinShort}).`,
    };
  });

  if (difficulty === 'challenge') {
    const dt = generateValidDate('challenge', new Set());
    const ph = generatePhoneNumber('challenge', new Set());
    items.push({
      id: `mb-imperial-${dt.month}-${dt.day}`,
      boxNumber: items.length + 1,
      visual: 'imperial-seal',
      rarity: 'Imperial',
      boxTitleZh: '御玺宝盒',
      boxTitlePinyin: 'Yùxǐ bǎohé',
      boxTitleEn: 'Grand Imperial Box',
      curioZh: '金印',
      curioPinyin: 'Jīn yìn',
      curioEn: 'Golden Seal',
      kind: 'imperial-synthesis',
      kindLabel: 'Grand L5 + L6 Synthesis',
      lessonId: 'lesson-6',
      source: 'additional',
      passageZh: `${dt.zhFull}。我休息，想坐出租车去西安饭店吃晚饭。我的手机号是 ${ph.displayGrouped}。`,
      passagePinyin: `${dt.pinyinFull}. Wǒ xiūxi, xiǎng zuò chūzūchē qù Xī’ān Fàndiàn chī wǎnfàn. Wǒ de shǒujī hào shì ${ph.spokenPinyin}.`,
      passageEn: `${dt.enFull}. I am off and want to take a taxi to Xi’an Restaurant for dinner. My number is ${ph.displayGrouped}.`,
      promptEn: 'Synthesize both lessons: how should you say “1” inside the phone number above?',
      options: shuffle([
        { id: 'c', zh: '幺', pinyin: 'yāo', en: 'Used for digit 1 in phone numbers' },
        { id: 'w1', zh: '一', pinyin: 'yī', en: 'Ordinary counting reading' },
        { id: 'w2', zh: '七', pinyin: 'qī', en: 'Digit 7' },
        { id: 'w3', zh: '日', pinyin: 'rì', en: 'Formal date unit' },
      ]),
      correctOptionId: 'c',
      hint: 'Remember the phone clarity rule from Lesson 6 Text 1.',
      explanation: `In phone numbers, digit 1 is pronounced 幺 (yāo) to avoid confusion with 七 (qī). The full reading is ${ph.spokenPinyin}.`,
    } as MysteryBoxItem);
  }

  return items;
}

// ---------------------------------------------------------------------------
// E & F. Canonical Textbook Dialogues Adapter (ZERO ocrNote exposed!)
// ---------------------------------------------------------------------------

export function getCanonicalDialogueScripts(scope: TrainingScope): CanonicalDialogueScript[] {
  const allowed = lessonsForScope(scope);
  const portraitLookup = new Map<string, string>();
  // Map lesson avatars gently for visual richness when available
  const fallbackPortraits = {
    'lesson-5': [
      LESSON_WORLDS['lesson-5'].characters[0].portraitUrl,
      LESSON_WORLDS['lesson-5'].characters[1].portraitUrl,
    ],
    'lesson-6': [
      LESSON_WORLDS['lesson-6'].characters[0].portraitUrl,
      LESSON_WORLDS['lesson-6'].characters[1].portraitUrl,
    ],
  };

  const scripts: CanonicalDialogueScript[] = [];
  for (const lessonId of allowed) {
    const tb = TEXTBOOK_CURRICULUM[lessonId];
    for (const text of tb.texts) {
      const seenSpeakers = new Map<string, { zh: string; pinyin: string; en: string; portraitUrl?: string }>();
      text.lines.forEach((l) => {
        if (!seenSpeakers.has(l.speakerZh)) {
          const idx = seenSpeakers.size % 2;
          seenSpeakers.set(l.speakerZh, {
            zh: l.speakerZh,
            pinyin: l.speakerPinyin,
            en: l.speakerEn,
            portraitUrl: portraitLookup.get(l.speakerZh) ?? fallbackPortraits[lessonId][idx],
          });
        }
      });

      scripts.push({
        id: text.id,
        lessonId,
        label: `Lesson ${tb.lessonNumber} · ${text.label}`,
        audioTrack: text.audioTrack,
        settingZh: text.settingZh,
        settingPinyin: text.settingPinyin,
        settingEn: text.settingEn,
        speakers: Array.from(seenSpeakers.values()),
        lines: text.lines.map((l) => ({
          id: l.id,
          speakerZh: l.speakerZh,
          speakerPinyin: l.speakerPinyin,
          speakerEn: l.speakerEn,
          zh: l.zh,
          pinyin: l.pinyin,
          en: l.en,
        })),
        source: 'original',
      });
    }
  }
  return scripts;
}

export function buildChatTurnTarget(
  line: CanonicalDialogueScript['lines'][number],
  allLines: CanonicalDialogueScript['lines']
): ChatTurnTarget {
  const distractors = shuffle(
    allLines.filter((other) => other.id !== line.id && other.zh !== line.zh)
  ).slice(0, 2);

  const fillOpts: TrainingOption[] = shuffle([
    { id: line.id, zh: line.zh, pinyin: line.pinyin, en: line.en },
    ...distractors.map((d) => ({ id: d.id, zh: d.zh, pinyin: d.pinyin, en: d.en })),
  ]);

  return {
    lineId: line.id,
    acceptableAnswers: buildAcceptableChatVariants(line.zh),
    fillBlankOptions: fillOpts,
    correctFillOptionId: line.id,
    intentCueEn: line.en,
    hintKeywords: line.zh.replace(/[。？！]/g, '').slice(0, Math.max(2, Math.floor(line.zh.length / 2))) + '…',
    pinyinGuide: line.pinyin,
  };
}

// ---------------------------------------------------------------------------
// Supporting Practice Generators (Vocab, Reading, Listening, Cloze, Grammar)
// ---------------------------------------------------------------------------

export interface QuickPracticeQuestion {
  id: string;
  lessonId: 'lesson-5' | 'lesson-6';
  source: 'original' | 'additional' | 'optional-extra';
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  passageZh?: string;
  passagePinyin?: string;
  passageEn?: string;
  audioZh?: string;
  options: TrainingOption[];
  correctOptionId: string;
  explanation: string;
}

export function generateQuickPracticeSet(
  mode: 'reading' | 'listening' | 'cloze' | 'grammar',
  scope: TrainingScope,
  includeExtras = false
): QuickPracticeQuestion[] {
  const allowed = new Set(lessonsForScope(scope));
  const pool = getCanonicalVocabPool(scope, includeExtras);

  if (mode === 'listening') {
    return shuffle(pool).slice(0, 6).map((word) => ({
      id: `qp-lis-${word.id}`,
      lessonId: word.lessonId,
      source: word.source,
      promptEn: 'Listen to the spoken Chinese word and select the matching item:',
      audioZh: word.zh,
      options: makeVocabOptions(word, pool, 4),
      correctOptionId: word.id,
      explanation: `${word.zh} (${word.pinyin}) means “${word.en}”.`,
    }));
  }

  if (mode === 'reading') {
    const readingBank: QuickPracticeQuestion[] = [
      {
        id: 'qp-rd-l5-1',
        lessonId: 'lesson-5',
        source: 'original',
        passageZh: '今天8号，星期日。王一雪休息，杨同乐下班了。',
        passagePinyin: 'Jīntiān bā hào, xīngqīrì. Wáng Yīxuě xiūxi, Yáng Tónglè xiàbān le.',
        passageEn: 'Today is the 8th, Sunday. Wang Yixue is off, and Yang Tongle is off work.',
        promptEn: 'What day of the week is it in the note?',
        options: shuffle([
          { id: 'c', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
          { id: 'w1', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
          { id: 'w2', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        ]),
        correctOptionId: 'c',
        explanation: 'The note opens with 今天8号，星期日 (Sunday, the 8th).',
      },
      {
        id: 'qp-rd-l5-2',
        lessonId: 'lesson-5',
        source: 'original',
        passageZh: '这是杨同乐的新电脑。王一雪说：“真好看！” 杨同乐说：“我也很喜欢它。”',
        passagePinyin: 'Zhè shì Yáng Tónglè de xīn diànnǎo. Wáng Yīxuě shuō: “Zhēn hǎokàn!” Yáng Tónglè shuō: “Wǒ yě hěn xǐhuan tā.”',
        passageEn: 'This is Yang Tongle’s new computer. Wang Yixue says: “Really nice!” Yang Tongle says: “I like it very much too.”',
        promptEn: 'What does 它 (tā) refer to here?',
        options: shuffle([
          { id: 'c', zh: '新电脑', pinyin: 'xīn diànnǎo', en: 'the new computer' },
          { id: 'w1', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
          { id: 'w2', zh: '手机', pinyin: 'shǒujī', en: 'mobile phone' },
        ]),
        correctOptionId: 'c',
        explanation: '它 (tā) refers to inanimate objects — here, 杨同乐的新电脑.',
      },
      {
        id: 'qp-rd-l6-1',
        lessonId: 'lesson-6',
        source: 'original',
        passageZh: '明天白佳月想去超市买东西。她想买一些牛奶。',
        passagePinyin: 'Míngtiān Bái Jiāyuè xiǎng qù chāoshì mǎi dōngxi. Tā xiǎng mǎi yìxiē niúnǎi.',
        passageEn: 'Tomorrow Bai Jiayue wants to go to the supermarket to buy things. She wants to buy some milk.',
        promptEn: 'Where is Bai Jiayue planning to go tomorrow?',
        options: shuffle([
          { id: 'c', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
          { id: 'w1', zh: '西安饭店', pinyin: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
          { id: 'w2', zh: '公司', pinyin: 'gōngsī', en: 'company / office' },
        ]),
        correctOptionId: 'c',
        explanation: 'She says 明天我想去超市买东西 (go to the supermarket).',
      },
      {
        id: 'qp-rd-l6-2',
        lessonId: 'lesson-6',
        source: 'original',
        passageZh: '王一雪一家星期日去西安饭店吃晚饭。刘小雪想吃包子，刘小明想吃米饭。',
        passagePinyin: 'Wáng Yīxuě yì jiā xīngqīrì qù Xī’ān Fàndiàn chī wǎnfàn. Liú Xiǎoxuě xiǎng chī bāozi, Liú Xiǎomíng xiǎng chī mǐfàn.',
        passageEn: 'Wang Yixue’s family goes to Xi’an Restaurant on Sunday. Xiaoxue wants steamed buns; Xiaoming wants rice.',
        promptEn: 'What does Liu Xiaoxue want to eat?',
        options: shuffle([
          { id: 'c', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
          { id: 'w1', zh: '米饭', pinyin: 'mǐfàn', en: 'cooked rice' },
          { id: 'w2', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
        ]),
        correctOptionId: 'c',
        explanation: '刘小雪想吃包子 — Xiaoxue wants steamed stuffed buns.',
      },
    ];
    return shuffle(readingBank.filter((q) => allowed.has(q.lessonId)));
  }

  if (mode === 'cloze') {
    const clozeBank: QuickPracticeQuestion[] = [
      {
        id: 'qp-cl-l5-1',
        lessonId: 'lesson-5',
        source: 'original',
        promptEn: 'Fill in the missing verb to mean “I can cook.”',
        promptZh: '我会 _____ 饭。',
        promptPinyin: 'Wǒ huì _____ fàn.',
        options: shuffle([
          { id: 'c', zh: '做', pinyin: 'zuò', en: 'make / cook' },
          { id: 'w1', zh: '坐', pinyin: 'zuò', en: 'sit / take transport' },
          { id: 'w2', zh: '吃', pinyin: 'chī', en: 'eat' },
        ]),
        correctOptionId: 'c',
        explanation: '做 (zuò) means make/cook; 坐 (zuò) is only for sitting or taking transport.',
      },
      {
        id: 'qp-cl-l5-2',
        lessonId: 'lesson-5',
        source: 'original',
        promptEn: 'Fill in the missing measure/quantifier for “some dishes”:',
        promptZh: '我也会做 _____ 菜。',
        promptPinyin: 'Wǒ yě huì zuò _____ cài.',
        options: shuffle([
          { id: 'c', zh: '一些', pinyin: 'yìxiē', en: 'some / a few' },
          { id: 'w1', zh: '多少', pinyin: 'duōshao', en: 'how many' },
          { id: 'w2', zh: '几号', pinyin: 'jǐ hào', en: 'what date' },
        ]),
        correctOptionId: 'c',
        explanation: '一些 (yìxiē) precedes nouns to mean “some / a few.”',
      },
      {
        id: 'qp-cl-l6-1',
        lessonId: 'lesson-6',
        source: 'original',
        promptEn: 'Fill in the missing verb to say “take a taxi”:',
        promptZh: '我们 _____ 出租车去。',
        promptPinyin: 'Wǒmen _____ chūzūchē qù.',
        options: shuffle([
          { id: 'c', zh: '坐', pinyin: 'zuò', en: 'take (transport)' },
          { id: 'w1', zh: '做', pinyin: 'zuò', en: 'make / cook' },
          { id: 'w2', zh: '买', pinyin: 'mǎi', en: 'buy' },
        ]),
        correctOptionId: 'c',
        explanation: 'Use 坐 (zuò) before 出租车 (taxi) to express taking transport.',
      },
      {
        id: 'qp-cl-l6-2',
        lessonId: 'lesson-6',
        source: 'original',
        promptEn: 'Complete the supermarket invitation:',
        promptZh: '我想去超市 _____ 一些牛奶。',
        promptPinyin: 'Wǒ xiǎng qù chāoshì _____ yìxiē niúnǎi.',
        options: shuffle([
          { id: 'c', zh: '买', pinyin: 'mǎi', en: 'buy' },
          { id: 'w1', zh: '喜欢', pinyin: 'xǐhuan', en: 'like' },
          { id: 'w2', zh: '休息', pinyin: 'xiūxi', en: 'rest' },
        ]),
        correctOptionId: 'c',
        explanation: 'Serial verb pattern: 去超市 (go to supermarket) + 买牛奶 (to buy milk).',
      },
    ];
    return shuffle(clozeBank.filter((q) => allowed.has(q.lessonId)));
  }

  // grammar mode
  const grammarBank: QuickPracticeQuestion[] = [
    {
      id: 'qp-gr-l5-1',
      lessonId: 'lesson-5',
      source: 'additional',
      promptEn: 'Transform “我会做饺子。” into its negative form:',
      promptZh: '我会做饺子。→ _____',
      promptPinyin: 'Wǒ huì zuò jiǎozi. → _____',
      options: shuffle([
        { id: 'c', zh: '我不会做饺子。', pinyin: 'Wǒ bú huì zuò jiǎozi.', en: 'I cannot make dumplings.' },
        { id: 'w1', zh: '我会不做饺子。', pinyin: 'Wǒ huì bú zuò jiǎozi.', en: 'Misplaced 不' },
        { id: 'w2', zh: '我没会做饺子。', pinyin: 'Wǒ méi huì zuò jiǎozi.', en: 'Incorrect negation word' },
      ]),
      correctOptionId: 'c',
      explanation: 'Negate modal verb 会 (huì) directly with 不 (bù → bú): 不会 (bú huì).',
    },
    {
      id: 'qp-gr-l5-2',
      lessonId: 'lesson-5',
      source: 'additional',
      promptEn: 'Pick the valid nominal-predicate date sentence:',
      promptZh: 'Question: 明天几月几号？',
      promptPinyin: 'Míngtiān jǐ yuè jǐ hào?',
      options: shuffle([
        { id: 'c', zh: '明天5月1号。', pinyin: 'Míngtiān wǔ yuè yī hào.', en: 'Tomorrow is May 1st.' },
        { id: 'w1', zh: '明天1号5月。', pinyin: 'Míngtiān yī hào wǔ yuè.', en: 'Wrong day-before-month order' },
        { id: 'w2', zh: '明天星期七。', pinyin: 'Míngtiān xīngqī qī.', en: 'Invalid weekday' },
      ]),
      correctOptionId: 'c',
      explanation: 'Date expressions always order Month → Day without needing 是 (shì).',
    },
    {
      id: 'qp-gr-l6-1',
      lessonId: 'lesson-6',
      source: 'additional',
      promptEn: 'Turn “我想吃包子。” into a contrast saying you want rice, NOT buns:',
      promptZh: '我想吃米饭，_____ 。',
      promptPinyin: 'Wǒ xiǎng chī mǐfàn, _____.',
      options: shuffle([
        { id: 'c', zh: '不想吃包子。', pinyin: 'bù xiǎng chī bāozi.', en: 'do not want steamed buns.' },
        { id: 'w1', zh: '想不吃包子。', pinyin: 'xiǎng bù chī bāozi.', en: '不 misplaced after 想' },
        { id: 'w2', zh: '怎么吃包子。', pinyin: 'zěnme chī bāozi.', en: 'asks how to eat instead' },
      ]),
      correctOptionId: 'c',
      explanation: 'Put 不 (bù) directly before 想 (xiǎng): 不想吃包子.',
    },
    {
      id: 'qp-gr-l6-2',
      lessonId: 'lesson-6',
      source: 'additional',
      promptEn: 'Identify the proper serial-verb sentence asking about transport:',
      promptZh: 'Target: “How are you going to Xi’an Restaurant?”',
      promptPinyin: 'Target: Manner / transport question',
      options: shuffle([
        { id: 'c', zh: '你怎么去西安饭店？', pinyin: 'Nǐ zěnme qù Xī’ān Fàndiàn?', en: '怎么 before 去' },
        { id: 'w1', zh: '你去西安饭店怎么？', pinyin: 'Nǐ qù Xī’ān Fàndiàn zěnme?', en: '怎么 misplaced at end' },
        { id: 'w2', zh: '你多少去西安饭店？', pinyin: 'Nǐ duōshao qù Xī’ān Fàndiàn?', en: 'Wrong question word' },
      ]),
      correctOptionId: 'c',
      explanation: 'Interrogative 怎么 (zěnme) sits right before the verb 去 (qù).',
    },
  ];
  return shuffle(grammarBank.filter((q) => allowed.has(q.lessonId)));
}

export { TEXTBOOK_WEEKDAYS };

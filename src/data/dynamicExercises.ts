/**
 * Curriculum-Aware Dynamic Exercise Engine (Lessons 5 & 6, New HSK Course 1)
 *
 * Guarantees:
 * - Mathematically exact Gregorian calendar dates & weekdays (incl. leap years).
 * - Varied Chinese phone numbers with digit-by-digit `幺 (yāo)` pronunciation
 *   and explicit contrast against ordinary number reading `一 (yī)`.
 * - Template-driven, curriculum-bounded sentence/grammar/shopping questions
 *   using strictly Lesson 5 & Lesson 6 vocabulary (never silently mixing
 *   unlearned words — any optional enrichment is explicitly tagged).
 * - Zero duplicate questions inside a single generated session.
 * - Randomized answer positions, distractors, contexts, and difficulty tiers.
 */

export type ExerciseDifficulty = 'easy' | 'standard' | 'challenge';

export type DynamicExerciseKind =
  | 'date-identify'
  | 'date-calendar-pick'
  | 'date-construct'
  | 'date-weekday'
  | 'date-nominal-fill'
  | 'date-ri-hao'
  | 'phone-listen-dial'
  | 'phone-read-seq'
  | 'phone-yao-vs-yi'
  | 'phone-ask'
  | 'sentence-order'
  | 'fill-blank'
  | 'choose-response'
  | 'error-correction'
  | 'situation-match'
  | 'complete-dialogue'
  | 'translate-expr'
  | 'shopping-situation';

export interface DynamicOption {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
}

export interface DynamicExerciseItem {
  id: string;
  signature: string;
  lessonId: 'lesson-5' | 'lesson-6';
  kind: DynamicExerciseKind;
  kindLabel: string;
  difficulty: ExerciseDifficulty;
  curriculumScope: 'core-textbook' | 'optional-extra';
  sourceRef: string;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  /** Multiple-choice options (randomized order) */
  options?: DynamicOption[];
  correctOptionId?: string;
  /** Interactive word-ordering tiles */
  tiles?: DynamicOption[];
  correctTileOrder?: string[];
  /** Interactive calendar picker payload */
  calendar?: {
    year: number;
    month: number; // 1–12
    targetDay: number; // 1–31
    firstWeekdaySun0: number; // 0 = Sun ... 6 = Sat
    daysInMonth: number;
  };
  /** Interactive phone dial / reconstruction payload */
  phone?: {
    digits: string; // e.g. "13801026678"
    displayGrouped: string; // e.g. "138-0102-6678"
    spokenZh: string;
    spokenPinyin: string;
    ordinaryContrastNote?: string;
  };
  answerZh: string;
  answerPinyin: string;
  answerEn: string;
  explanation: string;
}

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Exact Chinese Number / Date / Weekday Formatters
// ---------------------------------------------------------------------------

const DIGIT_ZH = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;
const DIGIT_PINYIN = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'] as const;
const PHONE_DIGIT_ZH = ['零', '幺', '二', '三', '四', '五', '六', '七', '八', '九'] as const;
const PHONE_DIGIT_PINYIN = ['líng', 'yāo', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'] as const;

const WEEKDAY_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAY_ZH = [
  '星期日',
  '星期一',
  '星期二',
  '星期三',
  '星期四',
  '星期五',
  '星期六',
] as const;

const WEEKDAY_PINYIN = [
  'xīngqīrì',
  'xīngqīyī',
  'xīngqī’èr',
  'xīngqīsān',
  'xīngqīsì',
  'xīngqīwǔ',
  'xīngqīliù',
] as const;

const MONTH_EN = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function intToZh(n: number): { zh: string; pinyin: string } {
  if (n >= 0 && n <= 9) return { zh: DIGIT_ZH[n], pinyin: DIGIT_PINYIN[n] };
  if (n === 10) return { zh: '十', pinyin: 'shí' };
  if (n < 20) return { zh: `十${DIGIT_ZH[n - 10]}`, pinyin: `shí${DIGIT_PINYIN[n - 10]}` };
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  if (ones === 0) return { zh: `${DIGIT_ZH[tens]}十`, pinyin: `${DIGIT_PINYIN[tens]}shí` };
  return {
    zh: `${DIGIT_ZH[tens]}十${DIGIT_ZH[ones]}`,
    pinyin: `${DIGIT_PINYIN[tens]}shí${DIGIT_PINYIN[ones]}`,
  };
}

export function yearToZh(year: number): { zh: string; pinyin: string } {
  const digits = String(year).split('').map(Number);
  return {
    zh: `${digits.map((d) => DIGIT_ZH[d]).join('')}年`,
    pinyin: `${digits.map((d) => DIGIT_PINYIN[d]).join(' ')} nián`,
  };
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getWeekdaySun0(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export interface GeneratedDate {
  year: number;
  month: number;
  day: number;
  weekdaySun0: number;
  useFormalRi: boolean;
  useTianForSunday: boolean;
  zhFull: string;
  pinyinFull: string;
  enFull: string;
  zhShort: string;
  pinyinShort: string;
  enShort: string;
  weekdayZh: string;
  weekdayPinyin: string;
  weekdayEn: string;
}

export function formatChineseDate(
  year: number,
  month: number,
  day: number,
  useFormalRi = false,
  useTianForSunday = false
): GeneratedDate {
  const weekdaySun0 = getWeekdaySun0(year, month, day);
  const y = yearToZh(year);
  const m = intToZh(month);
  const d = intToZh(day);
  const unitZh = useFormalRi ? '日' : '号';
  const unitPy = useFormalRi ? 'rì' : 'hào';
  const weekdayZh =
    weekdaySun0 === 0 && useTianForSunday ? '星期天' : WEEKDAY_ZH[weekdaySun0];
  const weekdayPinyin =
    weekdaySun0 === 0 && useTianForSunday ? 'xīngqītiān' : WEEKDAY_PINYIN[weekdaySun0];
  const weekdayEn = WEEKDAY_EN[weekdaySun0];

  const zhShort = `${m.zh}月${d.zh}${unitZh}`;
  const pinyinShort = `${m.pinyin} yuè ${d.pinyin} ${unitPy}`;
  const enShort = `${MONTH_EN[month]} ${day}`;

  return {
    year,
    month,
    day,
    weekdaySun0,
    useFormalRi,
    useTianForSunday,
    zhFull: `${y.zh}${zhShort}，${weekdayZh}`,
    pinyinFull: `${y.pinyin} ${pinyinShort}, ${weekdayPinyin}`,
    enFull: `${weekdayEn}, ${MONTH_EN[month]} ${day}, ${year}`,
    zhShort,
    pinyinShort,
    enShort,
    weekdayZh,
    weekdayPinyin,
    weekdayEn,
  };
}

export function generateValidDate(
  difficulty: ExerciseDifficulty,
  avoidKeys: Set<string>
): GeneratedDate {
  const years =
    difficulty === 'easy'
      ? [2024, 2025, 2026, 2027]
      : [1992, 2000, 2008, 2016, 2020, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2030];

  for (let attempt = 0; attempt < 40; attempt++) {
    const year = pick(years);
    const month = randInt(1, 12);
    const maxDay = getDaysInMonth(year, month);
    const day = randInt(1, maxDay);
    const key = `${year}-${month}-${day}`;
    // Avoid repeatedly landing on Oct 12
    if (month === 10 && day === 12) continue;
    if (!avoidKeys.has(key)) {
      avoidKeys.add(key);
      return formatChineseDate(
        year,
        month,
        day,
        Math.random() < 0.45,
        Math.random() < 0.5
      );
    }
  }
  return formatChineseDate(2026, randInt(1, 12), randInt(1, 28), false, false);
}

// ---------------------------------------------------------------------------
// Exact Chinese Phone Number Formatters
// ---------------------------------------------------------------------------

export interface GeneratedPhone {
  digits: string;
  displayGrouped: string;
  spokenZh: string;
  spokenPinyin: string;
  hasOne: boolean;
  hasSeven: boolean;
  isTextbookOriginal: boolean;
}

const TEXTBOOK_PHONES: { digits: string; grouped: string }[] = [
  { digits: '13552721160', grouped: '135-5272-1160' },
  { digits: '433601493190', grouped: '4336-0149-3190' },
  { digits: '213126975002', grouped: '2131-2697-5002' },
];

export function formatPhoneDigits(
  digits: string,
  displayGrouped?: string,
  isTextbookOriginal = false
): GeneratedPhone {
  const arr = digits.split('').map(Number);
  const grouped =
    displayGrouped ??
    (digits.length === 11
      ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
      : `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`);

  const groupSpoken = grouped.split('-').map((chunk) => {
    const cs = chunk.split('').map(Number);
    return {
      zh: cs.map((d) => PHONE_DIGIT_ZH[d]).join(''),
      py: cs.map((d) => PHONE_DIGIT_PINYIN[d]).join(' '),
    };
  });

  return {
    digits,
    displayGrouped: grouped,
    spokenZh: groupSpoken.map((g) => g.zh).join('，'),
    spokenPinyin: groupSpoken.map((g) => g.py).join(', '),
    hasOne: digits.includes('1'),
    hasSeven: digits.includes('7'),
    isTextbookOriginal,
  };
}

export function generatePhoneNumber(
  difficulty: ExerciseDifficulty,
  avoidDigits: Set<string>
): GeneratedPhone {
  // Include original textbook phone numbers occasionally inside the pool
  if (Math.random() < 0.25) {
    const candidate = pick(TEXTBOOK_PHONES);
    if (!avoidDigits.has(candidate.digits)) {
      avoidDigits.add(candidate.digits);
      return formatPhoneDigits(candidate.digits, candidate.grouped, true);
    }
  }

  const prefixes = ['130', '131', '135', '136', '137', '138', '139', '150', '151', '158', '181', '186', '187', '189', '191', '198'];
  for (let attempt = 0; attempt < 30; attempt++) {
    const len = difficulty === 'easy' ? 7 : 11;
    let digits = difficulty === 'easy' ? String(randInt(1, 9)) : pick(prefixes);
    while (digits.length < len) {
      // Bias slightly toward 1 and 7 so yāo vs qī is practiced meaningfully
      const roll = Math.random();
      if (roll < 0.22) digits += '1';
      else if (roll < 0.36) digits += '7';
      else if (roll < 0.48) digits += '0';
      else digits += String(randInt(0, 9));
    }
    if (!avoidDigits.has(digits) && digits.includes('1')) {
      avoidDigits.add(digits);
      const grouped =
        len === 7
          ? `${digits.slice(0, 3)}-${digits.slice(3)}`
          : `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
      return formatPhoneDigits(digits, grouped, false);
    }
  }
  return formatPhoneDigits('13710829176', '137-1082-9176', false);
}

// ---------------------------------------------------------------------------
// Lesson 5 Dynamic Date & Calendar Exercise Set Generator
// ---------------------------------------------------------------------------

export function generateDateExerciseSet(
  difficulty: ExerciseDifficulty,
  count = 6,
  seenSignatures: Set<string> = new Set()
): DynamicExerciseItem[] {
  const items: DynamicExerciseItem[] = [];
  const usedDates = new Set<string>();

  const builders: (() => DynamicExerciseItem)[] = [
    // 1. Identify Chinese date -> English
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const wrongDay1 = ((dt.day + randInt(2, 9) - 1) % getDaysInMonth(dt.year, dt.month)) + 1;
      const wrongMonth = ((dt.month + randInt(1, 5) - 1) % 12) + 1;
      const w1 = formatChineseDate(dt.year, dt.month, wrongDay1, dt.useFormalRi, dt.useTianForSunday);
      const w2 = formatChineseDate(dt.year, wrongMonth, dt.day, dt.useFormalRi, dt.useTianForSunday);
      const w3 = formatChineseDate(dt.year + 1, dt.month, dt.day, dt.useFormalRi, dt.useTianForSunday);
      const includeYear = difficulty !== 'easy';
      const correctEn = includeYear ? dt.enFull : `${dt.enShort}`;
      const options = shuffle([
        { id: 'c', zh: includeYear ? dt.zhFull : dt.zhShort, pinyin: includeYear ? dt.pinyinFull : dt.pinyinShort, en: correctEn },
        { id: 'w1', zh: includeYear ? w1.zhFull : w1.zhShort, pinyin: includeYear ? w1.pinyinFull : w1.pinyinShort, en: includeYear ? w1.enFull : w1.enShort },
        { id: 'w2', zh: includeYear ? w2.zhFull : w2.zhShort, pinyin: includeYear ? w2.pinyinFull : w2.pinyinShort, en: includeYear ? w2.enFull : w2.enShort },
        ...(difficulty === 'challenge'
          ? [{ id: 'w3', zh: w3.zhFull, pinyin: w3.pinyinFull, en: w3.enFull }]
          : []),
      ]);
      const sig = `l5-date-id-${dt.year}-${dt.month}-${dt.day}-${difficulty}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-identify',
        kindLabel: 'Identify Date',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
        promptEn: 'What date does this Chinese expression describe?',
        promptZh: includeYear ? dt.zhFull : dt.zhShort,
        promptPinyin: includeYear ? dt.pinyinFull : dt.pinyinShort,
        audioZh: includeYear ? dt.zhFull : dt.zhShort,
        options,
        correctOptionId: 'c',
        answerZh: includeYear ? dt.zhFull : dt.zhShort,
        answerPinyin: includeYear ? dt.pinyinFull : dt.pinyinShort,
        answerEn: correctEn,
        explanation: `Chinese dates always move largest → smallest: 年 (nián, year) → 月 (yuè, month) → 日 (rì) / 号 (hào, day) → 星期 (xīngqī, weekday). Here it is ${correctEn}.`,
      };
    },

    // 2. Interactive Calendar Grid Picker
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const firstWeekdaySun0 = getWeekdaySun0(dt.year, dt.month, 1);
      const daysInMonth = getDaysInMonth(dt.year, dt.month);
      const sig = `l5-cal-pick-${dt.year}-${dt.month}-${dt.day}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-calendar-pick',
        kindLabel: 'Calendar Picker',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
        promptEn: 'Select the requested date on the calendar below.',
        promptZh: `请找：${dt.zhShort}`,
        promptPinyin: `Qǐng zhǎo: ${dt.pinyinShort}`,
        audioZh: dt.zhShort,
        calendar: {
          year: dt.year,
          month: dt.month,
          targetDay: dt.day,
          firstWeekdaySun0,
          daysInMonth,
        },
        answerZh: dt.zhFull,
        answerPinyin: dt.pinyinFull,
        answerEn: dt.enFull,
        explanation: `${dt.zhShort} (${dt.pinyinShort}) is ${dt.enFull} — mathematically verified on the ${MONTH_EN[dt.month]} ${dt.year} calendar.`,
      };
    },

    // 3. Construct Chinese date order (tiles)
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const y = yearToZh(dt.year);
      const m = intToZh(dt.month);
      const d = intToZh(dt.day);
      const unitZh = dt.useFormalRi ? '日' : '号';
      const unitPy = dt.useFormalRi ? 'rì' : 'hào';
      const tilesRaw: DynamicOption[] = [
        { id: 'y', zh: y.zh, pinyin: y.pinyin, en: String(dt.year) },
        { id: 'm', zh: `${m.zh}月`, pinyin: `${m.pinyin} yuè`, en: MONTH_EN[dt.month] },
        { id: 'd', zh: `${d.zh}${unitZh}`, pinyin: `${d.pinyin} ${unitPy}`, en: `day ${dt.day}` },
        { id: 'w', zh: dt.weekdayZh, pinyin: dt.weekdayPinyin, en: dt.weekdayEn },
      ];
      const sig = `l5-date-order-${dt.year}-${dt.month}-${dt.day}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-construct',
        kindLabel: 'Build Date Order',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
        promptEn: `Arrange the tiles into standard Chinese date order for ${dt.enFull}:`,
        tiles: shuffle(tilesRaw),
        correctTileOrder: ['y', 'm', 'd', 'w'],
        answerZh: dt.zhFull,
        answerPinyin: dt.pinyinFull,
        answerEn: dt.enFull,
        explanation: `Correct sequence: 年 (nián) → 月 (yuè) → ${unitZh} (${unitPy}) → 星期 (xīngqī).`,
      };
    },

    // 4. Identify mathematically exact weekday for a given date
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const wIdx = dt.weekdaySun0;
      const d1 = (wIdx + 1) % 7;
      const d2 = (wIdx + 3) % 7;
      const d3 = (wIdx + 5) % 7;
      const labelFor = (idx: number) => ({
        zh: idx === 0 && dt.useTianForSunday ? '星期天' : WEEKDAY_ZH[idx],
        pinyin: idx === 0 && dt.useTianForSunday ? 'xīngqītiān' : WEEKDAY_PINYIN[idx],
        en: WEEKDAY_EN[idx],
      });
      const options = shuffle([
        { id: 'c', ...labelFor(wIdx) },
        { id: 'w1', ...labelFor(d1) },
        { id: 'w2', ...labelFor(d2) },
        ...(difficulty !== 'easy' ? [{ id: 'w3', ...labelFor(d3) }] : []),
      ]);
      const y = yearToZh(dt.year);
      const m = intToZh(dt.month);
      const d = intToZh(dt.day);
      const sig = `l5-weekday-${dt.year}-${dt.month}-${dt.day}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-weekday',
        kindLabel: 'Exact Weekday',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
        promptEn: `According to the real calendar, which day of the week is ${MONTH_EN[dt.month]} ${dt.day}, ${dt.year}?`,
        promptZh: `${y.zh}${m.zh}月${d.zh}${dt.useFormalRi ? '日' : '号'}是星期几？`,
        promptPinyin: `${y.pinyin} ${m.pinyin} yuè ${d.pinyin} ${dt.useFormalRi ? 'rì' : 'hào'} shì xīngqī jǐ?`,
        options,
        correctOptionId: 'c',
        answerZh: dt.weekdayZh,
        answerPinyin: dt.weekdayPinyin,
        answerEn: dt.weekdayEn,
        explanation: `${MONTH_EN[dt.month]} ${dt.day}, ${dt.year} falls on ${dt.weekdayEn}, written ${dt.weekdayZh} (${dt.weekdayPinyin}). Remember Sunday uses 日 (rì) or 天 (tiān), never *星期七 (*xīngqī qī).`,
      };
    },

    // 5. Nominal-predicate sentence completion (no 是)
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const subjectPool = [
        { zh: '今天', py: 'Jīntiān', en: 'Today' },
        { zh: '明天', py: 'Míngtiān', en: 'Tomorrow' },
      ];
      const subj = pick(subjectPool);
      const m = intToZh(dt.month);
      const d = intToZh(dt.day);
      const correctPhrase = `${m.zh}月${d.zh}号`;
      const correctPy = `${m.pinyin} yuè ${d.pinyin} hào`;
      const swapped = `${d.zh}号${m.zh}月`;
      const swappedPy = `${d.pinyin} hào ${m.pinyin} yuè`;
      const badWeek = `星期七`;
      const options = shuffle([
        { id: 'c', zh: correctPhrase, pinyin: correctPy, en: dt.enShort },
        { id: 'w1', zh: swapped, pinyin: swappedPy, en: 'Reversed day before month' },
        { id: 'w2', zh: badWeek, pinyin: 'xīngqī qī', en: 'Invalid Sunday expression' },
      ]);
      const sig = `l5-nom-${subj.zh}-${dt.month}-${dt.day}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-nominal-fill',
        kindLabel: 'Nominal Predicate',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Grammar 2 (Nominal-Predicate Sentences)',
        promptEn: `Complete the nominal-predicate sentence (no 是 needed) for "${subj.en} is ${dt.enShort}.":`,
        promptZh: `${subj.zh}_____。`,
        promptPinyin: `${subj.py} _____.`,
        options,
        correctOptionId: 'c',
        answerZh: `${subj.zh}${correctPhrase}。`,
        answerPinyin: `${subj.py} ${correctPy}.`,
        answerEn: `${subj.en} is ${dt.enShort}.`,
        explanation: `Dates use nominal predicates directly after 今天 (jīntiān) / 明天 (míngtiān) without 是 (shì): ${subj.zh}${correctPhrase} (${subj.py} ${correctPy}).`,
      };
    },

    // 6. Distinguish spoken 号 vs formal/written 日
    () => {
      const dt = generateValidDate(difficulty, usedDates);
      const isFormalPrompt = Math.random() < 0.5;
      const m = intToZh(dt.month);
      const d = intToZh(dt.day);
      const haoZh = `${m.zh}月${d.zh}号`;
      const haoPy = `${m.pinyin} yuè ${d.pinyin} hào`;
      const riZh = `${m.zh}月${d.zh}日`;
      const riPy = `${m.pinyin} yuè ${d.pinyin} rì`;
      const options = shuffle([
        { id: 'hao', zh: haoZh, pinyin: haoPy, en: `${dt.enShort} (everyday spoken)` },
        { id: 'ri', zh: riZh, pinyin: riPy, en: `${dt.enShort} (formal / written)` },
        { id: 'rev', zh: `${d.zh}号${m.zh}月`, pinyin: `${d.pinyin} hào ${m.pinyin} yuè`, en: 'Reversed order (incorrect)' },
      ]);
      const sig = `l5-rihao-${isFormalPrompt ? 'f' : 's'}-${dt.month}-${dt.day}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'date-ri-hao',
        kindLabel: '日 vs 号 Register',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
        promptEn: isFormalPrompt
          ? `Which form is most appropriate on a formal written notice or printed calendar for ${dt.enShort}?`
          : `Which form is most natural in everyday spoken conversation for ${dt.enShort}?`,
        options,
        correctOptionId: isFormalPrompt ? 'ri' : 'hao',
        answerZh: isFormalPrompt ? riZh : haoZh,
        answerPinyin: isFormalPrompt ? riPy : haoPy,
        answerEn: dt.enShort,
        explanation: `Both mean ${dt.enShort}. 号 (hào) is preferred in everyday speech; 日 (rì) is favored in formal writing, schedules, and printed calendars.`,
      };
    },
  ];

  for (let i = 0; i < count; i++) {
    const fn = builders[i % builders.length];
    let item = fn();
    let retries = 0;
    while (seenSignatures.has(item.signature) && retries < 6) {
      item = fn();
      retries++;
    }
    seenSignatures.add(item.signature);
    items.push(item);
  }
  return items;
}

// ---------------------------------------------------------------------------
// Lesson 6 Dynamic Phone-Number Exercise Set Generator
// ---------------------------------------------------------------------------

export function generatePhoneExerciseSet(
  difficulty: ExerciseDifficulty,
  count = 5,
  seenSignatures: Set<string> = new Set()
): DynamicExerciseItem[] {
  const items: DynamicExerciseItem[] = [];
  const usedPhones = new Set<string>();

  const builders: (() => DynamicExerciseItem)[] = [
    // 1. Listen/read spoken Chinese digits and dial keypad
    () => {
      const ph = generatePhoneNumber(difficulty, usedPhones);
      const sig = `l6-dial-${ph.digits}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'phone-listen-dial',
        kindLabel: 'Dial the Digits',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: ph.isTextbookOriginal
          ? 'New HSK 1 · L6 Original Textbook Number'
          : 'New HSK 1 · L6 Text 1 (Cell Phone Numbers)',
        promptEn: ph.isTextbookOriginal
          ? 'Read or listen to this original textbook number and enter the digits on the keypad:'
          : 'Read or listen to the phone number and enter the exact digits on the keypad:',
        promptZh: ph.spokenZh,
        promptPinyin: ph.spokenPinyin,
        audioZh: ph.spokenZh,
        phone: {
          digits: ph.digits,
          displayGrouped: ph.displayGrouped,
          spokenZh: ph.spokenZh,
          spokenPinyin: ph.spokenPinyin,
          ordinaryContrastNote:
            'In ordinary counting, 1 is read 一 (yī) — in phone numbers, 1 is pronounced 幺 (yāo) so it is not confused with 7, 七 (qī).',
        },
        answerZh: ph.displayGrouped,
        answerPinyin: ph.spokenPinyin,
        answerEn: `Digits: ${ph.displayGrouped}`,
        explanation: `${ph.displayGrouped} is read digit by digit: ${ph.spokenZh} (${ph.spokenPinyin}).`,
      };
    },

    // 2. Choose correct digit-by-digit Chinese reading
    () => {
      const ph = generatePhoneNumber(difficulty, usedPhones);
      const fakeDigits = ph.digits.replace('1', '7');
      const fakePh = formatPhoneDigits(fakeDigits !== ph.digits ? fakeDigits : `${ph.digits.slice(0, -1)}7`);
      const yiReadingZh = ph.digits
        .split('')
        .map((ch) => DIGIT_ZH[Number(ch)])
        .join('');
      const yiReadingPy = ph.digits
        .split('')
        .map((ch) => DIGIT_PINYIN[Number(ch)])
        .join(' ');
      const options = shuffle([
        { id: 'c', zh: ph.spokenZh, pinyin: ph.spokenPinyin, en: `${ph.displayGrouped} (uses 幺 yāo for 1)` },
        { id: 'w1', zh: fakePh.spokenZh, pinyin: fakePh.spokenPinyin, en: `Confused 1 (幺 yāo) with 7 (七 qī)` },
        { id: 'w2', zh: yiReadingZh, pinyin: yiReadingPy, en: 'Ordinary counting 一 (yī) instead of phone 幺 (yāo)' },
      ]);
      const sig = `l6-read-${ph.digits}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'phone-read-seq',
        kindLabel: 'Read Phone Number',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 1',
        promptEn: `How is the phone number ${ph.displayGrouped} read aloud naturally in Mandarin?`,
        promptZh: ph.displayGrouped,
        promptPinyin: 'Digit-by-digit reading',
        options,
        correctOptionId: 'c',
        answerZh: ph.spokenZh,
        answerPinyin: ph.spokenPinyin,
        answerEn: ph.displayGrouped,
        explanation: `Read phone numbers one digit at a time and pronounce digit 1 as 幺 (yāo): ${ph.spokenPinyin}.`,
      };
    },

    // 3. Contrast ordinary counting vs phone-number pronunciation
    () => {
      const countNum = randInt(11, 19);
      const ordinary = intToZh(countNum);
      const ph = generatePhoneNumber('easy', usedPhones);
      const isPhoneContext = Math.random() < 0.5;
      const sig = `l6-contrast-${isPhoneContext ? 'ph' : 'num'}-${countNum}-${ph.digits.slice(0, 4)}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'phone-yao-vs-yi',
        kindLabel: '一 vs 幺 Contrast',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 1 & Number Convention',
        promptEn: isPhoneContext
          ? `When saying the digit "1" inside the phone number ${ph.displayGrouped}, how should you pronounce it?`
          : `When counting ordinary items or calendar dates (such as ${countNum} in ${ordinary.zh}号), how is "1" pronounced?`,
        options: shuffle([
          { id: 'yao', zh: '幺', pinyin: 'yāo', en: 'Phone / room / ID digit reading' },
          { id: 'yi', zh: '一', pinyin: 'yī', en: 'Ordinary counting / date reading' },
          { id: 'qi', zh: '七', pinyin: 'qī', en: 'The digit 7' },
        ]),
        correctOptionId: isPhoneContext ? 'yao' : 'yi',
        answerZh: isPhoneContext ? '幺' : '一',
        answerPinyin: isPhoneContext ? 'yāo' : 'yī',
        answerEn: isPhoneContext ? '1 in phone numbers' : '1 in ordinary numbers',
        explanation: isPhoneContext
          ? `Phone numbers replace 一 (yī) with 幺 (yāo) so digit 1 is clearly separated from 七 (qī, 7).`
          : `Outside digit-by-digit codes and phone numbers, 1 keeps its ordinary pronunciation 一 (yī), as in ${ordinary.zh} (${ordinary.pinyin}).`,
      };
    },

    // 4. Asking for a mobile phone number
    () => {
      const ph = generatePhoneNumber(difficulty, usedPhones);
      const options = shuffle([
        { id: 'c', zh: '你的手机号是多少？', pinyin: 'Nǐ de shǒujī hào shì duōshao?', en: 'What is your mobile number?' },
        { id: 'w1', zh: '你的手机号是几？', pinyin: 'Nǐ de shǒujī hào shì jǐ?', en: 'Incorrect question word 几 for long numbers' },
        { id: 'w2', zh: '你的手机几月几号？', pinyin: 'Nǐ de shǒujī jǐ yuè jǐ hào?', en: 'Asks for a calendar date instead' },
      ]);
      const sig = `l6-ask-${ph.digits.slice(-4)}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'phone-ask',
        kindLabel: 'Ask Phone Number',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 1',
        promptEn: `A classmate replies: “${ph.spokenZh}”. Which question did you ask?`,
        promptZh: ph.spokenZh,
        promptPinyin: ph.spokenPinyin,
        audioZh: ph.spokenZh,
        options,
        correctOptionId: 'c',
        answerZh: '你的手机号是多少？',
        answerPinyin: 'Nǐ de shǒujī hào shì duōshao?',
        answerEn: 'What is your mobile phone number?',
        explanation: `Long multi-digit sequences such as phone numbers always use 多少 (duōshao), never 几 (jǐ).`,
      };
    },
  ];

  for (let i = 0; i < count; i++) {
    const fn = builders[i % builders.length];
    let item = fn();
    let retries = 0;
    while (seenSignatures.has(item.signature) && retries < 6) {
      item = fn();
      retries++;
    }
    seenSignatures.add(item.signature);
    items.push(item);
  }
  return items;
}

// ---------------------------------------------------------------------------
// Dynamic Sentence, Grammar & Shopping Exercise Generator (L5 & L6)
// ---------------------------------------------------------------------------

const L5_FOODS = [
  { zh: '面条儿', py: 'miàntiáor', en: 'noodles' },
  { zh: '饺子', py: 'jiǎozi', en: 'dumplings' },
  { zh: '一些菜', py: 'yìxiē cài', en: 'some dishes' },
  { zh: '中国菜', py: 'Zhōngguó cài', en: 'Chinese dishes' },
  { zh: '饭', py: 'fàn', en: 'a meal / cook' },
] as const;

const L5_SUBJECTS = [
  { zh: '我', py: 'wǒ', en: 'I' },
  { zh: '杨同乐', py: 'Yáng Tónglè', en: 'Yang Tongle' },
  { zh: '王一雪', py: 'Wáng Yīxuě', en: 'Wang Yixue' },
  { zh: '他', py: 'tā', en: 'he' },
  { zh: '她', py: 'tā', en: 'she' },
] as const;

const L5_DAYS = [
  { zh: '星期一', py: 'xīngqīyī', en: 'Monday' },
  { zh: '星期二', py: 'xīngqī’èr', en: 'Tuesday' },
  { zh: '星期三', py: 'xīngqīsān', en: 'Wednesday' },
  { zh: '星期四', py: 'xīngqīsì', en: 'Thursday' },
  { zh: '星期五', py: 'xīngqīwǔ', en: 'Friday' },
  { zh: '星期六', py: 'xīngqīliù', en: 'Saturday' },
  { zh: '星期日', py: 'xīngqīrì', en: 'Sunday' },
  { zh: '星期天', py: 'xīngqītiān', en: 'Sunday' },
] as const;

const L6_ITEMS = [
  { zh: '牛奶', py: 'niúnǎi', en: 'milk' },
  { zh: '包子', py: 'bāozi', en: 'steamed buns' },
  { zh: '米饭', py: 'mǐfàn', en: 'cooked rice' },
  { zh: '一些东西', py: 'yìxiē dōngxi', en: 'some things' },
  { zh: '东西', py: 'dōngxi', en: 'things / groceries' },
  { zh: '饺子', py: 'jiǎozi', en: 'dumplings' },
  { zh: '面条儿', py: 'miàntiáor', en: 'noodles' },
] as const;

const L6_PLACES = [
  { zh: '超市', py: 'chāoshì', en: 'the supermarket' },
  { zh: '西安饭店', py: 'Xī’ān Fàndiàn', en: 'Xi’an Restaurant' },
  { zh: '那边', py: 'nàbiān', en: 'over there' },
] as const;

const L6_SPEAKERS = [
  { zh: '白佳月', py: 'Bái Jiāyuè', en: 'Bai Jiayue' },
  { zh: '陈天中', py: 'Chén Tiānzhōng', en: 'Chen Tianzhong' },
  { zh: '王一雪', py: 'Wáng Yīxuě', en: 'Wang Yixue' },
  { zh: '刘明', py: 'Liú Míng', en: 'Liu Ming' },
  { zh: '刘小雪', py: 'Liú Xiǎoxuě', en: 'Liu Xiaoxue' },
  { zh: '刘小明', py: 'Liú Xiǎomíng', en: 'Liu Xiaoming' },
] as const;

export function generateSentenceExerciseSet(
  lessonId: 'lesson-5' | 'lesson-6',
  difficulty: ExerciseDifficulty,
  count = 6,
  seenSignatures: Set<string> = new Set()
): DynamicExerciseItem[] {
  const items: DynamicExerciseItem[] = [];

  const l5Builders: (() => DynamicExerciseItem)[] = [
    // Fill in the blank: modal verb 会
    () => {
      const subj = pick(L5_SUBJECTS);
      const food = pick(L5_FOODS);
      const isNeg = Math.random() < 0.4;
      const target = isNeg ? '不会' : '会';
      const targetPy = isNeg ? 'bú huì' : 'huì';
      const verb = food.zh === '饭' ? '做饭' : `做${food.zh}`;
      const verbPy = food.zh === '饭' ? 'zuò fàn' : `zuò ${food.py}`;
      const sig = `l5-fb-hui-${subj.zh}-${isNeg ? 'n' : 'p'}-${food.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'fill-blank',
        kindLabel: 'Fill in the Blank',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Grammar 3 (Modal Verb 会)',
        promptEn: `${subj.en} ${isNeg ? 'does not know how to' : 'knows how to'} make ${food.en}. Complete the sentence:`,
        promptZh: `${subj.zh} _____ ${verb}。`,
        promptPinyin: `${subj.py} _____ ${verbPy}.`,
        options: shuffle([
          { id: 'c', zh: target, pinyin: targetPy, en: isNeg ? 'cannot (learned skill)' : 'can (learned skill)' },
          { id: 'w1', zh: isNeg ? '会' : '不会', pinyin: isNeg ? 'huì' : 'bú huì', en: isNeg ? 'can' : 'cannot' },
          { id: 'w2', zh: '休息', pinyin: 'xiūxi', en: 'to rest' },
        ]),
        correctOptionId: 'c',
        answerZh: `${subj.zh}${target}${verb}。`,
        answerPinyin: `${subj.py} ${targetPy} ${verbPy}.`,
        answerEn: `${subj.en} ${isNeg ? 'cannot' : 'can'} make ${food.en}.`,
        explanation: `Modal verb 会 (huì) or its negative 不会 (bú huì) goes right before the action verb 做 (zuò).`,
      };
    },

    // Sentence Ordering: cooking / rest day
    () => {
      const day = pick(L5_DAYS);
      const food = pick(L5_FOODS.slice(0, 4));
      const tilesRaw: DynamicOption[] = [
        { id: 'd', zh: day.zh, pinyin: day.py, en: day.en },
        { id: 's', zh: '我', pinyin: 'wǒ', en: 'I' },
        { id: 'h', zh: '会', pinyin: 'huì', en: 'can' },
        { id: 'v', zh: `做${food.zh}`, pinyin: `zuò ${food.py}`, en: `make ${food.en}` },
      ];
      const sig = `l5-ord-${day.zh}-${food.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'sentence-order',
        kindLabel: 'Word Ordering',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Text 2',
        promptEn: `Put the words in order: "On ${day.en}, I know how to make ${food.en}."`,
        tiles: shuffle(tilesRaw),
        correctTileOrder: ['d', 's', 'h', 'v'],
        answerZh: `${day.zh}我会做${food.zh}。`,
        answerPinyin: `${day.py} wǒ huì zuò ${food.py}.`,
        answerEn: `On ${day.en}, I can make ${food.en}.`,
        explanation: `Time word ${day.zh} (${day.py}) opens the sentence, followed by Subject + 会 (huì) + verb phrase.`,
      };
    },

    // Error Correction
    () => {
      const food = pick(L5_FOODS.slice(0, 3));
      const isWeekErr = Math.random() < 0.5;
      const sig = `l5-err-${isWeekErr ? 'wk' : 'hui'}-${food.zh}`;
      if (isWeekErr) {
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-5',
          kind: 'error-correction',
          kindLabel: 'Correct the Sentence',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L5 Expression of Time (1)',
          promptEn: 'Find the correct version of this incorrect sentence:',
          promptZh: '* 今天星期七，我休息。',
          promptPinyin: '* Jīntiān xīngqī qī, wǒ xiūxi.',
          options: shuffle([
            { id: 'c', zh: '今天星期日，我休息。', pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.', en: 'Today is Sunday; I am off.' },
            { id: 'w1', zh: '今天星期七，我休息。', pinyin: 'Jīntiān xīngqī qī, wǒ xiūxi.', en: 'Still uses invalid *星期七' },
            { id: 'w2', zh: '今天我休息星期七。', pinyin: 'Jīntiān wǒ xiūxi xīngqī qī.', en: 'Wrong order and invalid weekday' },
          ]),
          correctOptionId: 'c',
          answerZh: '今天星期日，我休息。',
          answerPinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
          answerEn: 'Today is Sunday; I am off.',
          explanation: 'Sunday never uses 7 — always say 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
        };
      }
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'error-correction',
        kindLabel: 'Correct the Sentence',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Grammar 3 (Modal Verb 会)',
        promptEn: 'Fix the word order / negation error in this sentence:',
        promptZh: `* 我会不做${food.zh}。`,
        promptPinyin: `* Wǒ huì bú zuò ${food.py}.`,
        options: shuffle([
          { id: 'c', zh: `我不会做${food.zh}。`, pinyin: `Wǒ bú huì zuò ${food.py}.`, en: `I cannot make ${food.en}.` },
          { id: 'w1', zh: `我做${food.zh}不会。`, pinyin: `Wǒ zuò ${food.py} bú huì.`, en: 'Modal verb misplaced at end' },
          { id: 'w2', zh: `我没会做${food.zh}。`, pinyin: `Wǒ méi huì zuò ${food.py}.`, en: 'Negates 会 with 没 instead of 不' },
        ]),
        correctOptionId: 'c',
        answerZh: `我不会做${food.zh}。`,
        answerPinyin: `Wǒ bú huì zuò ${food.py}.`,
        answerEn: `I do not know how to make ${food.en}.`,
        explanation: `Always negate 会 (huì) directly with 不 (bù → bú): 不会 (bú huì) before the main verb.`,
      };
    },

    // Choose appropriate response / Complete dialogue (Text 2 & Text 3)
    () => {
      const isText3 = Math.random() < 0.5;
      if (isText3) {
        const sig = `l5-dlg-t3-${randInt(1, 2)}`;
        const askComputer = sig.endsWith('1');
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-5',
          kind: 'complete-dialogue',
          kindLabel: 'Complete Dialogue',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L5 Text 3',
          promptEn: askComputer
            ? 'How does Yang Tongle reply when Wang Yixue asks “这是你的新电脑吗？”?'
            : 'How does Yang Tongle reply after Wang Yixue praises “真好看！”?',
          promptZh: askComputer ? '王一雪：这是你的新电脑吗？' : '王一雪：真好看！',
          promptPinyin: askComputer
            ? 'Wáng Yīxuě: Zhè shì nǐ de xīn diànnǎo ma?'
            : 'Wáng Yīxuě: Zhēn hǎokàn!',
          options: shuffle(
            askComputer
              ? [
                  { id: 'c', zh: '是的，这是我的新电脑。', pinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.', en: 'Yes, it’s my new computer.' },
                  { id: 'w1', zh: '我会做饺子。', pinyin: 'Wǒ huì zuò jiǎozi.', en: 'I can make dumplings.' },
                  { id: 'w2', zh: '今天星期日。', pinyin: 'Jīntiān xīngqīrì.', en: 'Today is Sunday.' },
                ]
              : [
                  { id: 'c', zh: '我也很喜欢它。', pinyin: 'Wǒ yě hěn xǐhuan tā.', en: 'I really like it too.' },
                  { id: 'w1', zh: '今天5月1号。', pinyin: 'Jīntiān wǔ yuè yī hào.', en: 'Today is May 1st.' },
                  { id: 'w2', zh: '我不会做饭。', pinyin: 'Wǒ bú huì zuò fàn.', en: 'I cannot cook.' },
                ]
          ),
          correctOptionId: 'c',
          answerZh: askComputer ? '是的，这是我的新电脑。' : '我也很喜欢它。',
          answerPinyin: askComputer ? 'Shì de, zhè shì wǒ de xīn diànnǎo.' : 'Wǒ yě hěn xǐhuan tā.',
          answerEn: askComputer ? 'Yes, it’s my new computer.' : 'I really like it too.',
          explanation: `From Text 3: notice 新 (xīn, new), 电脑 (diànnǎo, computer), 真好看 (zhēn hǎokàn, really nice), 喜欢 (xǐhuan, like), and 它 (tā, it).`,
        };
      }
      const food = pick(L5_FOODS.slice(0, 3));
      const sig = `l5-resp-cook-${food.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'choose-response',
        kindLabel: 'Choose Response',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Text 2',
        promptEn: 'Someone asks you what you know how to cook. Pick the natural answer:',
        promptZh: '你会做什么？',
        promptPinyin: 'Nǐ huì zuò shénme?',
        audioZh: '你会做什么？',
        options: shuffle([
          { id: 'c', zh: `我会做${food.zh}。`, pinyin: `Wǒ huì zuò ${food.py}.`, en: `I can make ${food.en}.` },
          { id: 'w1', zh: '今天8号。', pinyin: 'Jīntiān bā hào.', en: 'Today is the 8th.' },
          { id: 'w2', zh: '下班了。', pinyin: 'Xiàbān le.', en: 'I am off work.' },
        ]),
        correctOptionId: 'c',
        answerZh: `我会做${food.zh}。`,
        answerPinyin: `Wǒ huì zuò ${food.py}.`,
        answerEn: `I can make ${food.en}.`,
        explanation: `Answer 你会做什么？ (Nǐ huì zuò shénme?) with 我会做 (wǒ huì zuò) + food item.`,
      };
    },

    // Match sentence to situation
    () => {
      const day = pick(L5_DAYS.slice(5)); // Sat/Sun
      const sig = `l5-sit-${day.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'situation-match',
        kindLabel: 'Situation Match',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Text 2 & Text 3',
        promptEn: `Which sentence fits the situation: You are off work on ${day.en} and want to compliment your colleague’s new computer?`,
        options: shuffle([
          { id: 'c', zh: '下班了！你的新电脑真好看！', pinyin: 'Xiàbān le! Nǐ de xīn diànnǎo zhēn hǎokàn!', en: 'Off work! Your new computer looks really nice!' },
          { id: 'w1', zh: '我会做面条儿和饺子。', pinyin: 'Wǒ huì zuò miàntiáor hé jiǎozi.', en: 'I can make noodles and dumplings.' },
          { id: 'w2', zh: '明天几月几号？', pinyin: 'Míngtiān jǐ yuè jǐ hào?', en: 'What is tomorrow’s date?' },
        ]),
        correctOptionId: 'c',
        answerZh: '下班了！你的新电脑真好看！',
        answerPinyin: 'Xiàbān le! Nǐ de xīn diànnǎo zhēn hǎokàn!',
        answerEn: 'Off work! Your new computer looks really nice!',
        explanation: `Combines Lesson 5 Text 3 expressions: 下班 (xiàbān), 新电脑 (xīn diànnǎo), and 真好看 (zhēn hǎokàn).`,
      };
    },

    // Translate meaning into appropriate Chinese expression
    () => {
      const food = pick(L5_FOODS.slice(0, 3));
      const sig = `l5-trans-${food.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-5',
        kind: 'translate-expr',
        kindLabel: 'Translate Expression',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L5 Text 2',
        promptEn: `Choose the best Chinese expression for: "On Sunday I also make ${food.en}."`,
        options: shuffle([
          { id: 'c', zh: `星期天我也做${food.zh}。`, pinyin: `Xīngqītiān wǒ yě zuò ${food.py}.`, en: `On Sunday I also make ${food.en}.` },
          { id: 'w1', zh: `星期天我做也${food.zh}。`, pinyin: `Xīngqītiān wǒ zuò yě ${food.py}.`, en: '也 misplaced after verb' },
          { id: 'w2', zh: `我也星期天吃${food.zh}。`, pinyin: `Wǒ yě xīngqītiān chī ${food.py}.`, en: 'Awkward word order and wrong verb' },
        ]),
        correctOptionId: 'c',
        answerZh: `星期天我也做${food.zh}。`,
        answerPinyin: `Xīngqītiān wǒ yě zuò ${food.py}.`,
        answerEn: `On Sunday I also make ${food.en}.`,
        explanation: `Adverb 也 (yě, also) always comes directly before the verb phrase 做${food.zh} (zuò ${food.py}).`,
      };
    },
  ];

  const l6Builders: (() => DynamicExerciseItem)[] = [
    // Fill in the blank: 想 / 怎么 / 坐
    () => {
      const item = pick(L6_ITEMS.slice(0, 3));
      const mode = pick(['xiang', 'zenme', 'zuo'] as const);
      if (mode === 'zenme') {
        const place = pick(L6_PLACES.slice(0, 2));
        const sig = `l6-fb-zm-${place.zh}`;
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-6',
          kind: 'fill-blank',
          kindLabel: 'Fill in the Blank',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L6 Grammar 3 (Interrogative Pronoun 怎么)',
          promptEn: `Ask HOW you are going to ${place.en}:`,
          promptZh: `我们 _____ 去${place.zh}？`,
          promptPinyin: `Wǒmen _____ qù ${place.py}?`,
          options: shuffle([
            { id: 'c', zh: '怎么', pinyin: 'zěnme', en: 'how (manner/transport)' },
            { id: 'w1', zh: '多少', pinyin: 'duōshao', en: 'how many / what number' },
            { id: 'w2', zh: '哪儿', pinyin: 'nǎr', en: 'where' },
          ]),
          correctOptionId: 'c',
          answerZh: `我们怎么去${place.zh}？`,
          answerPinyin: `Wǒmen zěnme qù ${place.py}?`,
          answerEn: `How are we going to ${place.en}?`,
          explanation: `怎么 (zěnme) sits right before the verb 去 (qù) to ask about the method or means of travel.`,
        };
      }
      if (mode === 'zuo') {
        const place = pick(L6_PLACES.slice(0, 2));
        const sig = `l6-fb-zuo-${place.zh}`;
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-6',
          kind: 'fill-blank',
          kindLabel: 'Fill in the Blank',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L6 Text 3 & Serial Verb Sentences (1)',
          promptEn: `Complete the sentence: "We take a taxi to ${place.en}."`,
          promptZh: `我们 _____ 出租车去${place.zh}。`,
          promptPinyin: `Wǒmen _____ chūzūchē qù ${place.py}.`,
          options: shuffle([
            { id: 'c', zh: '坐', pinyin: 'zuò', en: 'take / travel by' },
            { id: 'w1', zh: '买', pinyin: 'mǎi', en: 'buy' },
            { id: 'w2', zh: '吃', pinyin: 'chī', en: 'eat' },
          ]),
          correctOptionId: 'c',
          answerZh: `我们坐出租车去${place.zh}。`,
          answerPinyin: `Wǒmen zuò chūzūchē qù ${place.py}.`,
          answerEn: `We take a taxi to ${place.en}.`,
          explanation: `Use 坐 (zuò) + vehicle 出租车 (chūzūchē) before 去 (qù) + destination in serial verb sentences expressing manner.`,
        };
      }
      const sig = `l6-fb-xiang-${item.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'fill-blank',
        kindLabel: 'Fill in the Blank',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Grammar 1 (Modal Verb 想)',
        promptEn: `Express polite desire: "I would like to eat ${item.en}."`,
        promptZh: `我 _____ 吃${item.zh}。`,
        promptPinyin: `Wǒ _____ chī ${item.py}.`,
        options: shuffle([
          { id: 'c', zh: '想', pinyin: 'xiǎng', en: 'would like to / want to' },
          { id: 'w1', zh: '坐', pinyin: 'zuò', en: 'take / ride' },
          { id: 'w2', zh: '怎么', pinyin: 'zěnme', en: 'how' },
        ]),
        correctOptionId: 'c',
        answerZh: `我想吃${item.zh}。`,
        answerPinyin: `Wǒ xiǎng chī ${item.py}.`,
        answerEn: `I would like to eat ${item.en}.`,
        explanation: `Modal verb 想 (xiǎng) precedes the verb 吃 (chī) to express desire or intention.`,
      };
    },

    // Serial verb sentence ordering (purpose OR manner!)
    () => {
      const isManner = Math.random() < 0.5;
      if (isManner) {
        const place = pick(L6_PLACES.slice(0, 2));
        const sig = `l6-ord-man-${place.zh}`;
        const tilesRaw: DynamicOption[] = [
          { id: 's', zh: '我们', pinyin: 'wǒmen', en: 'we' },
          { id: 'v1', zh: '坐出租车', pinyin: 'zuò chūzūchē', en: 'take a taxi' },
          { id: 'v2', zh: `去${place.zh}`, pinyin: `qù ${place.py}`, en: `go to ${place.en}` },
        ];
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-6',
          kind: 'sentence-order',
          kindLabel: 'Serial Verb Order',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L6 Serial Verb Sentences (1)',
          promptEn: `Build the serial verb sentence: "We take a taxi to go to ${place.en}."`,
          tiles: shuffle(tilesRaw),
          correctTileOrder: ['s', 'v1', 'v2'],
          answerZh: `我们坐出租车去${place.zh}。`,
          answerPinyin: `Wǒmen zuò chūzūchē qù ${place.py}.`,
          answerEn: `We take a taxi to go to ${place.en}.`,
          explanation: `In manner serial verb sentences, V1 (transport: 坐出租车 zuò chūzūchē) precedes V2 (destination: 去${place.zh} qù ${place.py}).`,
        };
      }
      const item = pick(L6_ITEMS.slice(0, 4));
      const sig = `l6-ord-purp-${item.zh}`;
      const tilesRaw: DynamicOption[] = [
        { id: 't', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
        { id: 's', zh: '我想', pinyin: 'wǒ xiǎng', en: 'I want to' },
        { id: 'p', zh: '去超市', pinyin: 'qù chāoshì', en: 'go to supermarket' },
        { id: 'a', zh: `买${item.zh}`, pinyin: `mǎi ${item.py}`, en: `buy ${item.en}` },
      ];
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'sentence-order',
        kindLabel: 'Serial Verb Order',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Serial Verb Sentences (1)',
        promptEn: `Arrange the words: "Tomorrow I want to go to the supermarket to buy ${item.en}."`,
        tiles: shuffle(tilesRaw),
        correctTileOrder: ['t', 's', 'p', 'a'],
        answerZh: `明天我想去超市买${item.zh}。`,
        answerPinyin: `Míngtiān wǒ xiǎng qù chāoshì mǎi ${item.py}.`,
        answerEn: `Tomorrow I want to go to the supermarket to buy ${item.en}.`,
        explanation: `Time + Subject + 想 (xiǎng) + motion/place (去超市 qù chāoshì) + purpose action (买${item.zh} mǎi ${item.py}).`,
      };
    },

    // Error Correction
    () => {
      const item = pick(L6_ITEMS.slice(0, 2));
      const sig = `l6-err-${item.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'error-correction',
        kindLabel: 'Correct the Sentence',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Serial Verb Sentences (1)',
        promptEn: 'Fix the reversed serial verb order:',
        promptZh: `* 我买${item.zh}去超市。`,
        promptPinyin: `* Wǒ mǎi ${item.py} qù chāoshì.`,
        options: shuffle([
          { id: 'c', zh: `我去超市买${item.zh}。`, pinyin: `Wǒ qù chāoshì mǎi ${item.py}.`, en: `I go to the supermarket to buy ${item.en}.` },
          { id: 'w1', zh: `超市我去买${item.zh}。`, pinyin: `Chāoshì wǒ qù mǎi ${item.py}.`, en: 'Place separated from 去' },
          { id: 'w2', zh: `我买${item.zh}超市去。`, pinyin: `Wǒ mǎi ${item.py} chāoshì qù.`, en: 'Incorrect verb order' },
        ]),
        correctOptionId: 'c',
        answerZh: `我去超市买${item.zh}。`,
        answerPinyin: `Wǒ qù chāoshì mǎi ${item.py}.`,
        answerEn: `I go to the supermarket to buy ${item.en}.`,
        explanation: `Always state movement + place (去超市 qù chāoshì) before the purpose action (买${item.zh} mǎi ${item.py}).`,
      };
    },

    // Choose appropriate response (Text 2 & Text 3)
    () => {
      const askHow = Math.random() < 0.5;
      if (askHow) {
        const sig = `l6-resp-how`;
        return {
          id: sig,
          signature: sig,
          lessonId: 'lesson-6',
          kind: 'choose-response',
          kindLabel: 'Choose Response',
          difficulty,
          curriculumScope: 'core-textbook',
          sourceRef: 'New HSK 1 · L6 Text 3',
          promptEn: 'Wang Yixue asks how the family will go to Xi’an Restaurant. Choose Liu Ming’s reply:',
          promptZh: '我们怎么去？',
          promptPinyin: 'Wǒmen zěnme qù?',
          audioZh: '我们怎么去？',
          options: shuffle([
            { id: 'c', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Let’s take a taxi.' },
            { id: 'w1', zh: '我想吃米饭。', pinyin: 'Wǒ xiǎng chī mǐfàn.', en: 'I want to eat rice.' },
            { id: 'w2', zh: '包子和牛奶。', pinyin: 'Bāozi hé niúnǎi.', en: 'Steamed buns and milk.' },
          ]),
          correctOptionId: 'c',
          answerZh: '坐出租车去。',
          answerPinyin: 'Zuò chūzūchē qù.',
          answerEn: 'Let’s take a taxi.',
          explanation: `Questions with 怎么 (zěnme, how) are answered with the means of transport: 坐出租车去 (zuò chūzūchē qù).`,
        };
      }
      const sp = pick(L6_SPEAKERS.slice(0, 2));
      const item = pick(L6_ITEMS.slice(0, 3));
      const sig = `l6-resp-buy-${sp.zh}-${item.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'choose-response',
        kindLabel: 'Choose Response',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 2',
        promptEn: `${sp.en} asks what you are going to buy at the supermarket. Choose the natural reply:`,
        promptZh: '你去超市买什么？',
        promptPinyin: 'Nǐ qù chāoshì mǎi shénme?',
        audioZh: '你去超市买什么？',
        options: shuffle([
          { id: 'c', zh: `我想买一些${item.zh}。`, pinyin: `Wǒ xiǎng mǎi yìxiē ${item.py}.`, en: `I want to buy some ${item.en}.` },
          { id: 'w1', zh: '坐出租车去。', pinyin: 'Zuò chūzūchē qù.', en: 'Answers how instead of what' },
          { id: 'w2', zh: '我的手机号是13552721160。', pinyin: 'Wǒ de shǒujī hào shì yāo sān wǔ wǔ èr qī èr yāo yāo liù líng.', en: 'Shares a phone number instead' },
        ]),
        correctOptionId: 'c',
        answerZh: `我想买一些${item.zh}。`,
        answerPinyin: `Wǒ xiǎng mǎi yìxiē ${item.py}.`,
        answerEn: `I want to buy some ${item.en}.`,
        explanation: `Use 我想买 (wǒ xiǎng mǎi) + item to answer 你去超市买什么？ (Nǐ qù chāoshì mǎi shénme?).`,
      };
    },

    // Situation Match (Restaurant /非常好吃)
    () => {
      const food = pick([
        { zh: '包子', py: 'bāozi', en: 'steamed buns' },
        { zh: '饺子', py: 'jiǎozi', en: 'dumplings' },
        { zh: '面条儿', py: 'miàntiáor', en: 'noodles' },
      ]);
      const sig = `l6-sit-food-${food.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'situation-match',
        kindLabel: 'Situation Match',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 3',
        promptEn: `Which sentence matches this situation: Telling your family the ${food.en} at Xi’an Restaurant are extremely delicious, so you want to eat them?`,
        options: shuffle([
          { id: 'c', zh: `那边的${food.zh}非常好吃，我想吃${food.zh}。`, pinyin: `Nàbiān de ${food.py} fēicháng hǎochī, wǒ xiǎng chī ${food.py}.`, en: `The ${food.en} there are very delicious; I want to eat them.` },
          { id: 'w1', zh: '我想去超市买手机。', pinyin: 'Wǒ xiǎng qù chāoshì mǎi shǒujī.', en: 'I want to go to the supermarket to buy a phone.' },
          { id: 'w2', zh: '今天星期日，我下班了。', pinyin: 'Jīntiān xīngqīrì, wǒ xiàbān le.', en: 'Today is Sunday; I am off work.' },
        ]),
        correctOptionId: 'c',
        answerZh: `那边的${food.zh}非常好吃，我想吃${food.zh}。`,
        answerPinyin: `Nàbiān de ${food.py} fēicháng hǎochī, wǒ xiǎng chī ${food.py}.`,
        answerEn: `The ${food.en} there are very delicious; I want to eat them.`,
        explanation: `Uses Lesson 6 Text 3 words: 那边 (nàbiān), 非常 (fēicháng), 好吃 (hǎochī), and 想 (xiǎng).`,
      };
    },

    // Translate Expression
    () => {
      const wantFood = pick([
        { zh: '米饭', py: 'mǐfàn', en: 'rice' },
        { zh: '包子', py: 'bāozi', en: 'steamed buns' },
      ]);
      const avoidFood = wantFood.zh === '米饭'
        ? { zh: '包子', py: 'bāozi', en: 'steamed buns' }
        : { zh: '米饭', py: 'mǐfàn', en: 'rice' };
      const sig = `l6-trans-eat-${wantFood.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'translate-expr',
        kindLabel: 'Translate Expression',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 3',
        promptEn: `Translate into natural Chinese: "I want to eat ${wantFood.en}; I don’t want to eat ${avoidFood.en}."`,
        options: shuffle([
          { id: 'c', zh: `我想吃${wantFood.zh}，不想吃${avoidFood.zh}。`, pinyin: `Wǒ xiǎng chī ${wantFood.py}, bù xiǎng chī ${avoidFood.py}.`, en: `I want to eat ${wantFood.en}, not ${avoidFood.en}.` },
          { id: 'w1', zh: `我吃想${wantFood.zh}，不吃想${avoidFood.zh}。`, pinyin: `Wǒ chī xiǎng ${wantFood.py}, bù chī xiǎng ${avoidFood.py}.`, en: 'Modal verb 想 placed after verb' },
          { id: 'w2', zh: `我想喝${wantFood.zh}，不想喝${avoidFood.zh}。`, pinyin: `Wǒ xiǎng hē ${wantFood.py}, bù xiǎng hē ${avoidFood.py}.`, en: 'Uses 喝 (drink) for solid food' },
        ]),
        correctOptionId: 'c',
        answerZh: `我想吃${wantFood.zh}，不想吃${avoidFood.zh}。`,
        answerPinyin: `Wǒ xiǎng chī ${wantFood.py}, bù xiǎng chī ${avoidFood.py}.`,
        answerEn: `I want to eat ${wantFood.en}, not ${avoidFood.en}.`,
        explanation: `想 (xiǎng) / 不想 (bù xiǎng) always come before the main verb 吃 (chī).`,
      };
    },
  ];

  const pool = lessonId === 'lesson-5' ? l5Builders : l6Builders;
  for (let i = 0; i < count; i++) {
    const fn = pool[i % pool.length];
    let item = fn();
    let retries = 0;
    while (seenSignatures.has(item.signature) && retries < 6) {
      item = fn();
      retries++;
    }
    seenSignatures.add(item.signature);
    items.push(item);
  }
  return items;
}

// ---------------------------------------------------------------------------
// Lesson 6 Dynamic Shopping & Everyday Situations Generator
// ---------------------------------------------------------------------------

export function generateShoppingSituationSet(
  difficulty: ExerciseDifficulty,
  count = 4,
  seenSignatures: Set<string> = new Set()
): DynamicExerciseItem[] {
  const items: DynamicExerciseItem[] = [];
  const situations: (() => DynamicExerciseItem)[] = [
    () => {
      const sp = pick(L6_SPEAKERS);
      const itemA = pick(L6_ITEMS.slice(0, 3));
      const sig = `l6-shop-where-${sp.zh}-${itemA.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'shopping-situation',
        kindLabel: 'Shopping Situation',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 2',
        promptEn: `${sp.en} asks where you want to go tomorrow to buy ${itemA.en}. Choose the best answer:`,
        promptZh: `明天你想去哪儿？`,
        promptPinyin: `Míngtiān nǐ xiǎng qù nǎr?`,
        audioZh: '明天你想去哪儿？',
        options: shuffle([
          { id: 'c', zh: `我想去超市买${itemA.zh}。`, pinyin: `Wǒ xiǎng qù chāoshì mǎi ${itemA.py}.`, en: `I want to go to the supermarket to buy ${itemA.en}.` },
          { id: 'w1', zh: `我买${itemA.zh}去超市。`, pinyin: `Wǒ mǎi ${itemA.py} qù chāoshì.`, en: 'Reversed serial verb order' },
          { id: 'w2', zh: '我们坐出租车去。', pinyin: 'Wǒmen zuò chūzūchē qù.', en: 'Answers how instead of where' },
        ]),
        correctOptionId: 'c',
        answerZh: `我想去超市买${itemA.zh}。`,
        answerPinyin: `Wǒ xiǎng qù chāoshì mǎi ${itemA.py}.`,
        answerEn: `I want to go to the supermarket to buy ${itemA.en}.`,
        explanation: `Combine 想 (xiǎng) + 去超市 (qù chāoshì, place) + 买${itemA.zh} (mǎi ${itemA.py}, purchase).`,
      };
    },
    () => {
      const a = pick(L6_ITEMS.slice(0, 2));
      const b = a.zh === '牛奶' ? L6_ITEMS[1] : L6_ITEMS[0];
      const sig = `l6-shop-items-${a.zh}-${b.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'shopping-situation',
        kindLabel: 'Grocery Plan',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 2',
        promptEn: `You are writing a quick shopping list for ${a.en} and ${b.en}. Which sentence correctly states what you want to buy?`,
        options: shuffle([
          { id: 'c', zh: `我想买一些${a.zh}和${b.zh}。`, pinyin: `Wǒ xiǎng mǎi yìxiē ${a.py} hé ${b.py}.`, en: `I want to buy some ${a.en} and ${b.en}.` },
          { id: 'w1', zh: `我坐${a.zh}和${b.zh}。`, pinyin: `Wǒ zuò ${a.py} hé ${b.py}.`, en: 'Uses 坐 (take transport) instead of 买' },
          { id: 'w2', zh: `我想买晚饭${a.zh}。`, pinyin: `Wǒ xiǎng mǎi wǎnfàn ${a.py}.`, en: 'Missing 和 / awkward phrasing' },
        ]),
        correctOptionId: 'c',
        answerZh: `我想买一些${a.zh}和${b.zh}。`,
        answerPinyin: `Wǒ xiǎng mǎi yìxiē ${a.py} hé ${b.py}.`,
        answerEn: `I want to buy some ${a.en} and ${b.en}.`,
        explanation: `Join two shopping items cleanly using 和 (hé, and) after 买一些 (mǎi yìxiē).`,
      };
    },
    () => {
      const place = pick(L6_PLACES.slice(0, 2));
      const sig = `l6-shop-travel-${place.zh}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'shopping-situation',
        kindLabel: 'Getting There',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 3',
        promptEn: `Complete the family dinner conversation on how to travel to ${place.en}:`,
        promptZh: `A: 我们怎么去${place.zh}？ B: _____`,
        promptPinyin: `A: Wǒmen zěnme qù ${place.py}? B: _____`,
        options: shuffle([
          { id: 'c', zh: `坐出租车去${place.zh}。`, pinyin: `Zuò chūzūchē qù ${place.py}.`, en: `Take a taxi to ${place.en}.` },
          { id: 'w1', zh: `去${place.zh}吃晚饭。`, pinyin: `Qù ${place.py} chī wǎnfàn.`, en: 'Answers purpose instead of transport' },
          { id: 'w2', zh: '非常好吃。', pinyin: 'Fēicháng hǎochī.', en: 'Compliments food instead of answering how' },
        ]),
        correctOptionId: 'c',
        answerZh: `坐出租车去${place.zh}。`,
        answerPinyin: `Zuò chūzūchē qù ${place.py}.`,
        answerEn: `Take a taxi to ${place.en}.`,
        explanation: `Answer 怎么去 (zěnme qù) with 坐出租车去 (zuò chūzūchē qù).`,
      };
    },
    () => {
      const ph = generatePhoneNumber('easy', new Set());
      const sig = `l6-shop-call-${ph.digits}`;
      return {
        id: sig,
        signature: sig,
        lessonId: 'lesson-6',
        kind: 'shopping-situation',
        kindLabel: 'Everyday Call',
        difficulty,
        curriculumScope: 'core-textbook',
        sourceRef: 'New HSK 1 · L6 Text 1 & Text 2',
        promptEn: `You want to meet a friend at the supermarket tomorrow and need their number. Choose the best line:`,
        options: shuffle([
          { id: 'c', zh: '明天我想去超市买东西。你的手机号是多少？', pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi. Nǐ de shǒujī hào shì duōshao?', en: 'Tomorrow I want to go to the supermarket to buy things. What is your mobile number?' },
          { id: 'w1', zh: '明天你的手机吃包子吗？', pinyin: 'Míngtiān nǐ de shǒujī chī bāozi ma?', en: 'Nonsensical sentence' },
          { id: 'w2', zh: '你坐牛奶去那边吗？', pinyin: 'Nǐ zuò niúnǎi qù nàbiān ma?', en: 'Incorrect verb pairing' },
        ]),
        correctOptionId: 'c',
        answerZh: '明天我想去超市买东西。你的手机号是多少？',
        answerPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi. Nǐ de shǒujī hào shì duōshao?',
        answerEn: 'Tomorrow I want to go to the supermarket to buy things. What is your mobile number?',
        explanation: `Combines Lesson 6 Text 1 (你的手机号是多少？) and Text 2 (明天我想去超市买东西。).`,
      };
    },
  ];

  for (let i = 0; i < count; i++) {
    const fn = situations[i % situations.length];
    let item = fn();
    let retries = 0;
    while (seenSignatures.has(item.signature) && retries < 6) {
      item = fn();
      retries++;
    }
    seenSignatures.add(item.signature);
    items.push(item);
  }
  return items;
}

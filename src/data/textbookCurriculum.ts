/**
 * Authoritative textbook curriculum data mapped faithfully from the provided
 * Markdown source: `/public/assets/aistudio/hsk-course-1_79a08b60.md`
 * (New HSK Course 1, Lessons 5 & 6, printed pages 27–42).
 *
 * Fidelity principles:
 * - Preserve original speakers, settings, dialogue order, audio track numbers,
 *   vocabulary tables, grammar headings, examples, and exercise instructions.
 * - Clearly label content provenance (`original` textbook vs `additional` story
 *   adaptation / learning support).
 * - Whenever the OCR-extracted `.md` source contains garbled or missing text,
 *   record an honest `ocrNote` so the learner and reviewer know which lines are
 *   verbatim from clear OCR vs carefully restored from textbook Pinyin/English.
 */

export interface TextbookObjective {
  id: string;
  en: string;
}

export interface TextbookLine {
  id: string;
  speakerZh: string;
  speakerPinyin: string;
  speakerEn: string;
  zh: string;
  pinyin: string;
  en: string;
  ocrStatus: 'verbatim-md' | 'restored-from-md-pinyin-en';
}

export interface TextbookQuestion {
  id: string;
  promptZh?: string;
  promptPinyin?: string;
  promptEn: string;
  options?: { id: string; zh: string; pinyin: string; en: string }[];
  correctOptionId?: string;
  answerZh?: string;
  answerPinyin?: string;
  answerEn?: string;
  ocrNote?: string;
}

export interface TextbookDialogueSection {
  id: string;
  label: string;
  audioTrack: string;
  settingZh: string;
  settingPinyin: string;
  settingEn: string;
  instructionEn: string;
  roleplayInstructionEn: string;
  lines: TextbookLine[];
  listeningQuestions?: TextbookQuestion[];
  comprehensionQuestions?: TextbookQuestion[];
  ocrNote?: string;
}

export interface TextbookVocabEntry {
  id: string;
  hanzi: string;
  pinyin: string;
  partOfSpeech: string;
  english: string;
  textRef: 'Text 1' | 'Text 2' | 'Text 3' | 'Warm-up';
  exampleZh?: string;
  examplePinyin?: string;
  exampleEn?: string;
}

export interface TextbookGrammarSection {
  id: string;
  numberLabel: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  ruleSummaryEn: string;
  patternZh: string;
  patternPinyin: string;
  examples: {
    zh: string;
    pinyin: string;
    en: string;
    note?: string;
  }[];
  ocrNote?: string;
}

export interface TextbookWarmupItem {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  letter: string;
}

export interface TextbookComprehensiveItem {
  id: string;
  type: 'fill-blank' | 'describe-picture' | 'phone-read';
  instructionEn: string;
  promptZh?: string;
  promptPinyin?: string;
  promptEn?: string;
  answerNoteEn?: string;
  ocrNote?: string;
}

export interface LessonTextbookData {
  lessonId: 'lesson-5' | 'lesson-6';
  lessonNumber: number;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  sourcePath: string;
  sourceLabel: string;
  objectives: TextbookObjective[];
  warmup: {
    instructionEn: string;
    items: TextbookWarmupItem[];
    ocrNote?: string;
  };
  texts: TextbookDialogueSection[];
  newWords: TextbookVocabEntry[];
  grammar: TextbookGrammarSection[];
  comprehensiveExercises: {
    instructionEn: string;
    items: TextbookComprehensiveItem[];
    ocrNote?: string;
  };
  classroomActivity: {
    titleEn: string;
    instructionEn: string;
    kind: 'group-game' | 'breakfast-table';
    ocrNote?: string;
  };
  referenceTables?: {
    months: { zh: string; pinyin: string; en: string }[];
    weekdays: { zh: string; pinyin: string; en: string }[];
  };
  bonusNoteEn?: string;
}

export const TEXTBOOK_MONTHS = [
  { zh: '一月', pinyin: 'yīyuè', en: 'January' },
  { zh: '二月', pinyin: 'èryuè', en: 'February' },
  { zh: '三月', pinyin: 'sānyuè', en: 'March' },
  { zh: '四月', pinyin: 'sìyuè', en: 'April' },
  { zh: '五月', pinyin: 'wǔyuè', en: 'May' },
  { zh: '六月', pinyin: 'liùyuè', en: 'June' },
  { zh: '七月', pinyin: 'qīyuè', en: 'July' },
  { zh: '八月', pinyin: 'bāyuè', en: 'August' },
  { zh: '九月', pinyin: 'jiǔyuè', en: 'September' },
  { zh: '十月', pinyin: 'shíyuè', en: 'October' },
  { zh: '十一月', pinyin: 'shíyīyuè', en: 'November' },
  { zh: '十二月', pinyin: 'shí’èryuè', en: 'December' },
];

export const TEXTBOOK_WEEKDAYS = [
  { zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
  { zh: '星期二', pinyin: 'xīngqī’èr', en: 'Tuesday' },
  { zh: '星期三', pinyin: 'xīngqīsān', en: 'Wednesday' },
  { zh: '星期四', pinyin: 'xīngqīsì', en: 'Thursday' },
  { zh: '星期五', pinyin: 'xīngqīwǔ', en: 'Friday' },
  { zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
  { zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday' },
];

export const TEXTBOOK_CURRICULUM: Record<'lesson-5' | 'lesson-6', LessonTextbookData> = {
  'lesson-5': {
    lessonId: 'lesson-5',
    lessonNumber: 5,
    titleZh: '今天我休息',
    titlePinyin: 'Jīntiān wǒ xiūxi',
    titleEn: 'I’m off today',
    sourcePath: '/assets/aistudio/hsk-course-1_79a08b60.md',
    sourceLabel: 'New HSK Course 1 · Lesson 5 (pp. 27–34)',
    objectives: [
      {
        id: 'l5-obj1',
        en: 'Be able to understand, read and describe the dates of events or actions according to Chinese conventions.',
      },
      {
        id: 'l5-obj2',
        en: 'Be able to understand and use the modal verb “会” to express the knowledge or ability to perform an action.',
      },
      {
        id: 'l5-obj3',
        en: 'Master the use of nominal-predicate sentences.',
      },
    ],
    warmup: {
      instructionEn: 'Match the words/phrases with the pictures.',
      items: [
        { id: 'l5-w1', letter: 'A', zh: '饺子', pinyin: 'jiǎozi', en: 'dumplings' },
        { id: 'l5-w2', letter: 'B', zh: '2025年5月', pinyin: 'èr líng èr wǔ nián wǔ yuè', en: 'May 2025 (calendar date)' },
        { id: 'l5-w3', letter: 'C', zh: '星期一', pinyin: 'xīngqīyī', en: 'Monday' },
        { id: 'l5-w4', letter: 'D', zh: '做饭', pinyin: 'zuò fàn', en: 'to cook' },
      ],
      ocrNote:
        'The uploaded Markdown shows partial OCR text from the warm-up page (“jitozi”, “&r ling &r wii nién wii”, “fon”, “BZEH—”); pictures are not embedded in the Markdown.',
    },
    texts: [
      {
        id: 'l5-text-1',
        label: 'Text 1',
        audioTrack: '5-1',
        settingZh: '在家里，刘明和王一雪在聊天儿。',
        settingPinyin: 'Zài jiā li, Liú Míng hé Wáng Yīxuě zài liáotiānr.',
        settingEn: 'At home, Liu Ming and Wang Yixue were chatting.',
        instructionEn: 'Read the dialogue aloud.',
        roleplayInstructionEn: 'Role-play the dialogue. Work in pairs and have a dialogue based on real-life situations.',
        lines: [
          {
            id: 'l5-t1-1',
            speakerZh: '刘明',
            speakerPinyin: 'Liú Míng',
            speakerEn: 'Liu Ming',
            zh: '今天几号？',
            pinyin: 'Jīntiān jǐ hào?',
            en: 'What is the date today?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t1-2',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '今天8号。',
            pinyin: 'Jīntiān bā hào.',
            en: 'Today is the 8th.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t1-3',
            speakerZh: '刘明',
            speakerPinyin: 'Liú Míng',
            speakerEn: 'Liu Ming',
            zh: '今天星期几？',
            pinyin: 'Jīntiān xīngqī jǐ?',
            en: 'What day of the week is today?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t1-4',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '今天星期日，我休息。',
            pinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
            en: 'Today is Sunday; I am off.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
        ],
        ocrNote:
          'Text 1 Hanzi in the Markdown file was heavily OCR-fragmented (“ji hao? Jintian ... ba hao ... ji? ... wd idx.”). Key speaker turns match the preserved Pinyin fragments and lesson title.',
      },
      {
        id: 'l5-text-2',
        label: 'Text 2',
        audioTrack: '5-3',
        settingZh: '在公司里，王一雪和杨同乐休息时聊天儿。',
        settingPinyin: 'Zài gōngsī li, Wáng Yīxuě hé Yáng Tónglè xiūxi shí liáotiānr.',
        settingEn: 'At the company, Wang Yixue and Yang Tongle were chatting during a break.',
        instructionEn: 'Listen to the dialogue twice and choose the correct answer.',
        roleplayInstructionEn: 'Role-play the dialogue. Work in pairs and have a dialogue based on real-life situations.',
        lines: [
          {
            id: 'l5-t2-1',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '你会做饭吗？',
            pinyin: 'Nǐ huì zuò fàn ma?',
            en: 'Do you know how to cook?',
            ocrStatus: 'verbatim-md',
          },
          {
            id: 'l5-t2-2',
            speakerZh: '杨同乐',
            speakerPinyin: 'Yáng Tónglè',
            speakerEn: 'Yang Tongle',
            zh: '我会做。',
            pinyin: 'Wǒ huì zuò.',
            en: 'Yes, I can cook.',
            ocrStatus: 'verbatim-md',
          },
          {
            id: 'l5-t2-3',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '你会做什么？',
            pinyin: 'Nǐ huì zuò shénme?',
            en: 'What can you cook?',
            ocrStatus: 'verbatim-md',
          },
          {
            id: 'l5-t2-4',
            speakerZh: '杨同乐',
            speakerPinyin: 'Yáng Tónglè',
            speakerEn: 'Yang Tongle',
            zh: '我会做面条儿、饺子，也会做一些菜。星期天我也做饭。',
            pinyin: 'Wǒ huì zuò miàntiáor, jiǎozi, yě huì zuò yìxiē cài. Xīngqītiān wǒ yě zuò fàn.',
            en: 'I can make noodles and dumplings, and also some dishes. On Sundays I also cook.',
            ocrStatus: 'verbatim-md',
          },
        ],
        listeningQuestions: [
          {
            id: 'l5-t2-q1',
            promptZh: '(1) 杨同乐 (     ) 做饭。',
            promptPinyin: 'Yáng Tónglè (     ) zuò fàn.',
            promptEn: 'Yang Tongle (     ) cook.',
            options: [
              { id: 'a', zh: '会', pinyin: 'huì', en: 'can / knows how to' },
              { id: 'b', zh: '不会', pinyin: 'bú huì', en: 'cannot / does not know how to' },
            ],
            correctOptionId: 'a',
          },
          {
            id: 'l5-t2-q2',
            promptZh: '(2) 杨同乐 (     ) 也做饭。',
            promptPinyin: 'Yáng Tónglè (     ) yě zuò fàn.',
            promptEn: 'Yang Tongle also cooks on (     ).',
            options: [
              { id: 'a', zh: '星期三', pinyin: 'xīngqīsān', en: 'Wednesday' },
              { id: 'b', zh: '星期六', pinyin: 'xīngqīliù', en: 'Saturday' },
              { id: 'c', zh: '星期日', pinyin: 'xīngqīrì', en: 'Sunday' },
            ],
            correctOptionId: 'c',
          },
        ],
      },
      {
        id: 'l5-text-3',
        label: 'Text 3',
        audioTrack: '5-5',
        settingZh: '在公司里，王一雪和杨同乐下班后聊天儿。',
        settingPinyin: 'Zài gōngsī li, Wáng Yīxuě hé Yáng Tónglè xiàbān hòu liáotiānr.',
        settingEn: 'At the company, Wang Yixue and Yang Tongle were chatting after work.',
        instructionEn: 'Listen to the dialogue twice and choose the correct answer.',
        roleplayInstructionEn: 'Role-play the dialogue. Answer the questions according to the text.',
        lines: [
          {
            id: 'l5-t3-1',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '同乐，下班了吗？',
            pinyin: 'Tónglè, xiàbān le ma?',
            en: 'Tongle, are you off work?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t3-2',
            speakerZh: '杨同乐',
            speakerPinyin: 'Yáng Tónglè',
            speakerEn: 'Yang Tongle',
            zh: '下班了。',
            pinyin: 'Xiàbān le.',
            en: 'Yes, I am.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t3-3',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '这是你的新电脑吗？',
            pinyin: 'Zhè shì nǐ de xīn diànnǎo ma?',
            en: 'Is this your new computer?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t3-4',
            speakerZh: '杨同乐',
            speakerPinyin: 'Yáng Tónglè',
            speakerEn: 'Yang Tongle',
            zh: '是的，这是我的新电脑。',
            pinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.',
            en: 'Yes, it’s my new computer.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t3-5',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '真好看！',
            pinyin: 'Zhēn hǎokàn!',
            en: 'It looks really nice!',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l5-t3-6',
            speakerZh: '杨同乐',
            speakerPinyin: 'Yáng Tónglè',
            speakerEn: 'Yang Tongle',
            zh: '我也很喜欢它。',
            pinyin: 'Wǒ yě hěn xǐhuan tā.',
            en: 'I really like it too.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
        ],
        listeningQuestions: [
          {
            id: 'l5-t3-lq1',
            promptEn: 'Yang Tongle has already (     ).',
            options: [
              { id: 'a', zh: '上班', pinyin: 'shàngbān', en: 'gone to work' },
              { id: 'b', zh: '工作', pinyin: 'gōngzuò', en: 'worked' },
              { id: 'c', zh: '下班', pinyin: 'xiàbān', en: 'gotten off work' },
            ],
            correctOptionId: 'c',
            ocrNote: 'Original listening option B was garbled in the Markdown OCR.',
          },
          {
            id: 'l5-t3-lq2',
            promptEn: 'Yang Tongle has a new (     ).',
            options: [
              { id: 'a', zh: '名字', pinyin: 'míngzi', en: 'name' },
              { id: 'b', zh: '电脑', pinyin: 'diànnǎo', en: 'computer' },
              { id: 'c', zh: '工作', pinyin: 'gōngzuò', en: 'job' },
            ],
            correctOptionId: 'b',
            ocrNote: 'Original options B/C characters were partially garbled in the Markdown OCR.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'l5-t3-q1',
            promptZh: '(1) 杨同乐的新电脑怎么样？',
            promptPinyin: 'Yáng Tónglè de xīn diànnǎo zěnmeyàng?',
            promptEn: 'How is Yang Tongle’s new computer?',
            answerZh: '真好看！',
            answerPinyin: 'Zhēn hǎokàn!',
            answerEn: 'It looks really nice!',
          },
          {
            id: 'l5-t3-q2',
            promptZh: '(2) 杨同乐喜欢他的新电脑吗？',
            promptPinyin: 'Yáng Tónglè xǐhuan tā de xīn diànnǎo ma?',
            promptEn: 'Does Yang Tongle like his new computer?',
            answerZh: '是的，他也很喜欢它。',
            answerPinyin: 'Shì de, tā yě hěn xǐhuan tā.',
            answerEn: 'Yes, he really likes it too.',
          },
        ],
      },
    ],
    newWords: [
      { id: 'tb-l5-xiaban', hanzi: '下班', pinyin: 'xiàbān', partOfSpeech: 'v.', english: 'get off work', textRef: 'Text 3', exampleZh: '同乐，下班了吗？', examplePinyin: 'Tónglè, xiàbān le ma?', exampleEn: 'Tongle, are you off work?' },
      { id: 'tb-l5-xin', hanzi: '新', pinyin: 'xīn', partOfSpeech: 'adj.', english: 'new', textRef: 'Text 3', exampleZh: '这是你的新电脑吗？', examplePinyin: 'Zhè shì nǐ de xīn diànnǎo ma?', exampleEn: 'Is this your new computer?' },
      { id: 'tb-l5-diannao', hanzi: '电脑', pinyin: 'diànnǎo', partOfSpeech: 'n.', english: 'computer', textRef: 'Text 3', exampleZh: '是的，这是我的新电脑。', examplePinyin: 'Shì de, zhè shì wǒ de xīn diànnǎo.', exampleEn: 'Yes, it’s my new computer.' },
      { id: 'tb-l5-zhen', hanzi: '真', pinyin: 'zhēn', partOfSpeech: 'adv.', english: 'really; truly', textRef: 'Text 3', exampleZh: '真好看！', examplePinyin: 'Zhēn hǎokàn!', exampleEn: 'It looks really nice!' },
      { id: 'tb-l5-haokan', hanzi: '好看', pinyin: 'hǎokàn', partOfSpeech: 'adj.', english: 'good-looking; nice', textRef: 'Text 3', exampleZh: '这个新电脑真好看。', examplePinyin: 'Zhège xīn diànnǎo zhēn hǎokàn.', exampleEn: 'This new computer looks really nice.' },
      { id: 'tb-l5-xihuan', hanzi: '喜欢', pinyin: 'xǐhuan', partOfSpeech: 'v.', english: 'like', textRef: 'Text 3', exampleZh: '我也很喜欢它。', examplePinyin: 'Wǒ yě hěn xǐhuan tā.', exampleEn: 'I really like it too.' },
      { id: 'tb-l5-ta', hanzi: '它', pinyin: 'tā', partOfSpeech: 'pron.', english: 'it', textRef: 'Text 3', exampleZh: '我也很喜欢它。', examplePinyin: 'Wǒ yě hěn xǐhuan tā.', exampleEn: 'I really like it too.' },
    ],
    grammar: [
      {
        id: 'tb-l5-g1',
        numberLabel: '1',
        titleZh: '时间的表达法（1）',
        titlePinyin: 'Shíjiān de biǎodáfǎ (1)',
        titleEn: 'Expression of Time (1)',
        ruleSummaryEn:
          'This lesson focuses on how to express dates and days of the week in Chinese. The sequence for stating dates and days of the week is: Year → Month → Day/Date → Weekday.',
        patternZh: '年 → 月 → 日 / 号 → 星期',
        patternPinyin: 'nián → yuè → rì / hào → xīngqī',
        examples: [
          { zh: '1992年5月16日/号，星期六', pinyin: 'yī jiǔ jiǔ èr nián wǔ yuè shíliù rì / hào, xīngqīliù', en: 'Saturday, May 16, 1992' },
          { zh: '2024年10月22日/号，星期二', pinyin: 'èr líng èr sì nián shí yuè èrshí’èr rì / hào, xīngqī’èr', en: 'Tuesday, October 22, 2024' },
          { zh: '今天9月8号。', pinyin: 'Jīntiān jiǔ yuè bā hào.', en: 'Today is September 8.' },
          { zh: '今天是2025年5月22日。', pinyin: 'Jīntiān shì èr líng èr wǔ nián wǔ yuè èrshí’èr rì.', en: 'Today is May 22, 2025.' },
          { zh: '明天是2024年8月18号，星期天。', pinyin: 'Míngtiān shì èr líng èr sì nián bā yuè shíbā hào, xīngqītiān.', en: 'Tomorrow is Sunday, August 18, 2024.' },
        ],
      },
      {
        id: 'tb-l5-g2',
        numberLabel: '2',
        titleZh: '名词谓语句',
        titlePinyin: 'Míngcí wèiyǔ jù',
        titleEn: 'Nominal-Predicate Sentences',
        ruleSummaryEn:
          'In a nominal-predicate sentence, the predicate consists only of a noun or a nominal phrase (without 是 shì), usually used to indicate time, date, age, and so on.',
        patternZh: 'Subject + Nominal Phrase (time / date / age)',
        patternPinyin: 'Subject + Nominal Phrase',
        examples: [
          { zh: 'A: 今天几号？ B: 今天5月1号。', pinyin: 'A: Jīntiān jǐ hào? B: Jīntiān wǔ yuè yī hào.', en: 'A: What is the date today? B: Today is May 1st.' },
          { zh: '我妹妹12岁。', pinyin: 'Wǒ mèimei shí’èr suì.', en: 'My younger sister is 12 years old.' },
        ],
      },
      {
        id: 'tb-l5-g3',
        numberLabel: '3',
        titleZh: '能愿动词“会”',
        titlePinyin: 'Néngyuàn dòngcí “huì”',
        titleEn: 'Modal Verb “会”',
        ruleSummaryEn:
          'The word “会” placed before a verb indicates the knowledge or ability to perform an action that is acquired through learning.',
        patternZh: 'Subject + 会 / 不会 + Verb',
        patternPinyin: 'Subject + huì / bú huì + Verb',
        examples: [
          { zh: '我会做饭。', pinyin: 'Wǒ huì zuò fàn.', en: 'I know how to cook.' },
          { zh: '我会做面条儿、饺子，也会做一些菜。', pinyin: 'Wǒ huì zuò miàntiáor, jiǎozi, yě huì zuò yìxiē cài.', en: 'I can make noodles and dumplings, and also some dishes.' },
        ],
        ocrNote: 'Additional example lines under “Read aloud” were omitted by OCR in the uploaded Markdown.',
      },
    ],
    comprehensiveExercises: {
      instructionEn: 'Choose the proper words/phrases to fill in the blanks, and describe the pictures using the newly-learned words and language points in this lesson.',
      items: [
        {
          id: 'l5-ce1',
          type: 'fill-blank',
          instructionEn: 'Choose the proper words/phrases to fill in the blanks.',
          promptZh: '例：6月22号 (liù yuè èrshí’èr hào)',
          promptPinyin: 'liù yuè èrshí’èr hào',
          promptEn: 'Sample date option preserved in the textbook exercise (June 22).',
          ocrNote: 'Several blank-fill sentences on this page were fragmented by OCR; full interactive equivalents are available in the Dynamic Exercise Studio below.',
        },
        {
          id: 'l5-ce2',
          type: 'describe-picture',
          instructionEn: 'Describe the pictures using the newly-learned words and language points in this lesson.',
          ocrNote: 'Textbook picture illustrations are not embedded in the uploaded Markdown file.',
        },
      ],
    },
    classroomActivity: {
      titleEn: 'Group Game',
      instructionEn:
        'A student holds word cards and asks others whether they can do the actions on the cards. The others race to answer, and the one who gives the fewest answers becomes the next questioner.',
      kind: 'group-game',
    },
    referenceTables: {
      months: TEXTBOOK_MONTHS,
      weekdays: TEXTBOOK_WEEKDAYS,
    },
  },

  'lesson-6': {
    lessonId: 'lesson-6',
    lessonNumber: 6,
    titleZh: '你的手机号是多少？',
    titlePinyin: 'Nǐ de shǒujī hào shì duōshao?',
    titleEn: 'What’s your cell phone number?',
    sourcePath: '/assets/aistudio/hsk-course-1_79a08b60.md',
    sourceLabel: 'New HSK Course 1 · Lesson 6 (pp. 35–42)',
    objectives: [
      {
        id: 'l6-obj1',
        en: 'Be able to understand cell phone numbers and use them to make calls.',
      },
      {
        id: 'l6-obj2',
        en: 'Be able to understand and use two or more verbal phrases to express the purpose or manner of an action.',
      },
      {
        id: 'l6-obj3',
        en: 'Master the use of the modal verb “想”.',
      },
      {
        id: 'l6-obj4',
        en: 'Master the use of the interrogative pronoun “怎么” to ask about the manner or method of an action.',
      },
    ],
    warmup: {
      instructionEn: 'Match the words with the pictures.',
      items: [
        { id: 'l6-w1', letter: 'A', zh: '手机', pinyin: 'shǒujī', en: 'cell phone' },
        { id: 'l6-w2', letter: 'B', zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
        { id: 'l6-w3', letter: 'C', zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { id: 'l6-w4', letter: 'D', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
        { id: 'l6-w5', letter: 'E', zh: '出租车', pinyin: 'chūzūchē', en: 'taxi' },
        { id: 'l6-w6', letter: 'F', zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
      ],
    },
    texts: [
      {
        id: 'l6-text-1',
        label: 'Text 1',
        audioTrack: '6-1',
        settingZh: '在校园里，李文问白佳月的手机号。',
        settingPinyin: 'Zài xiàoyuán li, Lǐ Wén wèn Bái Jiāyuè de shǒujī hào.',
        settingEn: 'On campus, Li Wen was asking Bai Jiayue for her cell phone number.',
        instructionEn: 'Read the dialogue aloud.',
        roleplayInstructionEn: 'Role-play the dialogue. Work in pairs and have a dialogue based on real-life situations.',
        lines: [
          {
            id: 'l6-t1-1',
            speakerZh: '李文',
            speakerPinyin: 'Lǐ Wén',
            speakerEn: 'Li Wen',
            zh: '你的手机号是多少？',
            pinyin: 'Nǐ de shǒujī hào shì duōshao?',
            en: 'What is your cell phone number?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t1-2',
            speakerZh: '白佳月',
            speakerPinyin: 'Bái Jiāyuè',
            speakerEn: 'Bai Jiayue',
            zh: '我的手机号是 433601493190。',
            pinyin: 'Wǒ de shǒujī hào shì sì sān sān liù líng yāo sì jiǔ sān yāo jiǔ líng.',
            en: 'My cell phone number is 433601493190 (digit 1 read as yāo).',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t1-3',
            speakerZh: '李文',
            speakerPinyin: 'Lǐ Wén',
            speakerEn: 'Li Wen',
            zh: '我的手机号是 +86 13552721160。',
            pinyin: 'Wǒ de shǒujī hào shì +86 yāo sān wǔ wǔ èr qī èr yāo yāo liù líng.',
            en: 'My cell phone number is +86 13552721160.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t1-4',
            speakerZh: '白佳月',
            speakerPinyin: 'Bái Jiāyuè',
            speakerEn: 'Bai Jiayue',
            zh: '好的。',
            pinyin: 'Hǎo de.',
            en: 'Okay / Got it.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
        ],
        ocrNote:
          'Text 1 preserves exact phone numbers `433601493190` and `+86 13552721160` and the “yāo” reading cue from the Markdown OCR; surrounding Hanzi were reconstructed from the preserved Pinyin.',
      },
      {
        id: 'l6-text-2',
        label: 'Text 2',
        audioTrack: '6-3',
        settingZh: '下课后，白佳月和陈天中在教室里聊天儿。',
        settingPinyin: 'Xiàkè hòu, Bái Jiāyuè hé Chén Tiānzhōng zài jiàoshì li liáotiānr.',
        settingEn: 'After class, Bai Jiayue and Chen Tianzhong were chatting in the classroom.',
        instructionEn: 'Listen to the dialogue twice and choose the correct answer.',
        roleplayInstructionEn: 'Role-play the dialogue. Work in pairs and have a dialogue based on real-life situations.',
        lines: [
          {
            id: 'l6-t2-1',
            speakerZh: '陈天中',
            speakerPinyin: 'Chén Tiānzhōng',
            speakerEn: 'Chen Tianzhong',
            zh: '佳月，明天你去哪儿？',
            pinyin: 'Jiāyuè, míngtiān nǐ qù nǎr?',
            en: 'Jiayue, where are you going tomorrow?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t2-2',
            speakerZh: '白佳月',
            speakerPinyin: 'Bái Jiāyuè',
            speakerEn: 'Bai Jiayue',
            zh: '我想去超市买东西。',
            pinyin: 'Wǒ xiǎng qù chāoshì mǎi dōngxi.',
            en: 'I want to go to the supermarket to buy groceries.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t2-3',
            speakerZh: '陈天中',
            speakerPinyin: 'Chén Tiānzhōng',
            speakerEn: 'Chen Tianzhong',
            zh: '你去超市买什么？',
            pinyin: 'Nǐ qù chāoshì mǎi shénme?',
            en: 'What are you going to buy at the supermarket?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t2-4',
            speakerZh: '白佳月',
            speakerPinyin: 'Bái Jiāyuè',
            speakerEn: 'Bai Jiayue',
            zh: '我想买一些牛奶。',
            pinyin: 'Wǒ xiǎng mǎi yìxiē niúnǎi.',
            en: 'I want to buy some milk.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
        ],
        listeningQuestions: [
          {
            id: 'l6-t2-q1',
            promptZh: '(1) 白佳月 (     ) 想去超市。',
            promptPinyin: 'Bái Jiāyuè (     ) xiǎng qù chāoshì.',
            promptEn: 'Bai Jiayue wants to go to the supermarket (     ).',
            options: [
              { id: 'a', zh: '现在', pinyin: 'xiànzài', en: 'now' },
              { id: 'b', zh: '今天', pinyin: 'jīntiān', en: 'today' },
              { id: 'c', zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
            ],
            correctOptionId: 'c',
          },
          {
            id: 'l6-t2-q2',
            promptZh: '(2) 白佳月想买 (     )。',
            promptPinyin: 'Bái Jiāyuè xiǎng mǎi (     ).',
            promptEn: 'Bai Jiayue wants to buy (     ).',
            options: [
              { id: 'a', zh: '菜', pinyin: 'cài', en: 'vegetables / dishes' },
              { id: 'b', zh: '牛奶', pinyin: 'niúnǎi', en: 'milk' },
              { id: 'c', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
            ],
            correctOptionId: 'b',
          },
        ],
      },
      {
        id: 'l6-text-3',
        label: 'Text 3',
        audioTrack: '6-5',
        settingZh: '在家里，王一雪一家在讨论周末晚饭。',
        settingPinyin: 'Zài jiā li, Wáng Yīxuě yì jiā zài tǎolùn zhōumò wǎnfàn.',
        settingEn: 'At home, Wang Yixue’s family was discussing their plans for the weekend dinner.',
        instructionEn: 'Listen to the dialogue twice and choose the correct answer.',
        roleplayInstructionEn: 'Role-play the dialogue. Answer the questions according to the text.',
        lines: [
          {
            id: 'l6-t3-1',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '星期日我们去哪儿吃晚饭？',
            pinyin: 'Xīngqīrì wǒmen qù nǎr chī wǎnfàn?',
            en: 'Where are we going for dinner on Sunday?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t3-2',
            speakerZh: '刘明',
            speakerPinyin: 'Liú Míng',
            speakerEn: 'Liu Ming',
            zh: '我想再去西安饭店。',
            pinyin: 'Wǒ xiǎng zài qù Xī’ān Fàndiàn.',
            en: 'I’d like to go to Xi’an Restaurant again.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t3-3',
            speakerZh: '刘小雪',
            speakerPinyin: 'Liú Xiǎoxuě',
            speakerEn: 'Liu Xiaoxue',
            zh: '那边的包子非常好吃，我想吃包子。',
            pinyin: 'Nàbiān de bāozi fēicháng hǎochī, wǒ xiǎng chī bāozi.',
            en: 'The steamed stuffed buns there are very delicious—I’d love to eat some.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t3-4',
            speakerZh: '刘小明',
            speakerPinyin: 'Liú Xiǎomíng',
            speakerEn: 'Liu Xiaoming',
            zh: '妈妈，我想吃米饭，不想吃包子。',
            pinyin: 'Māma, wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi.',
            en: 'Mom, I’d rather have rice—not steamed stuffed buns.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t3-5',
            speakerZh: '王一雪',
            speakerPinyin: 'Wáng Yīxuě',
            speakerEn: 'Wang Yixue',
            zh: '好，我们怎么去？',
            pinyin: 'Hǎo, wǒmen zěnme qù?',
            en: 'Alright. How shall we get there?',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
          {
            id: 'l6-t3-6',
            speakerZh: '刘明',
            speakerPinyin: 'Liú Míng',
            speakerEn: 'Liu Ming',
            zh: '坐出租车去。',
            pinyin: 'Zuò chūzūchē qù.',
            en: 'Let’s take a taxi.',
            ocrStatus: 'restored-from-md-pinyin-en',
          },
        ],
        listeningQuestions: [
          {
            id: 'l6-t3-lq1',
            promptZh: '(1) 王一雪一家去西安饭店 (     )。',
            promptPinyin: 'Wáng Yīxuě yì jiā qù Xī’ān Fàndiàn (     ).',
            promptEn: 'Wang Yixue’s family goes to Xi’an Restaurant to (     ).',
            options: [
              { id: 'a', zh: '吃早饭', pinyin: 'chī zǎofàn', en: 'eat breakfast' },
              { id: 'b', zh: '吃晚饭', pinyin: 'chī wǎnfàn', en: 'eat dinner' },
              { id: 'c', zh: '吃午饭', pinyin: 'chī wǔfàn', en: 'eat lunch' },
            ],
            correctOptionId: 'b',
          },
          {
            id: 'l6-t3-lq2',
            promptZh: '(2) 刘小明不吃 (     )。',
            promptPinyin: 'Liú Xiǎomíng bù chī (     ).',
            promptEn: 'Liu Xiaoming does not want to eat (     ).',
            options: [
              { id: 'a', zh: '米饭', pinyin: 'mǐfàn', en: 'rice' },
              { id: 'b', zh: '包子', pinyin: 'bāozi', en: 'steamed buns' },
              { id: 'c', zh: '面条儿', pinyin: 'miàntiáor', en: 'noodles' },
            ],
            correctOptionId: 'b',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'l6-t3-q1',
            promptZh: '(1) 西安饭店的包子好吃吗？',
            promptPinyin: 'Xī’ān Fàndiàn de bāozi hǎochī ma?',
            promptEn: 'Are the steamed stuffed buns at Xi’an Restaurant delicious?',
            answerZh: '非常好吃。',
            answerPinyin: 'Fēicháng hǎochī.',
            answerEn: 'They are very delicious.',
          },
          {
            id: 'l6-t3-q2',
            promptZh: '(2) 他们怎么去西安饭店？',
            promptPinyin: 'Tāmen zěnme qù Xī’ān Fàndiàn?',
            promptEn: 'How will they go to Xi’an Restaurant?',
            answerZh: '坐出租车去。',
            answerPinyin: 'Zuò chūzūchē qù.',
            answerEn: 'They will take a taxi.',
          },
        ],
      },
    ],
    newWords: [
      { id: 'tb-l6-chi', hanzi: '吃', pinyin: 'chī', partOfSpeech: 'v.', english: 'eat; have', textRef: 'Text 3', exampleZh: '我想吃包子。', examplePinyin: 'Wǒ xiǎng chī bāozi.', exampleEn: 'I’d love to eat steamed buns.' },
      { id: 'tb-l6-wanfan', hanzi: '晚饭', pinyin: 'wǎnfàn', partOfSpeech: 'n.', english: 'dinner; supper', textRef: 'Text 3', exampleZh: '星期日我们去哪儿吃晚饭？', examplePinyin: 'Xīngqīrì wǒmen qù nǎr chī wǎnfàn?', exampleEn: 'Where are we going for dinner on Sunday?' },
      { id: 'tb-l6-nabian', hanzi: '那边', pinyin: 'nàbiān', partOfSpeech: 'pron.', english: 'there', textRef: 'Text 3', exampleZh: '那边的包子非常好吃。', examplePinyin: 'Nàbiān de bāozi fēicháng hǎochī.', exampleEn: 'The steamed buns there are very delicious.' },
      { id: 'tb-l6-baozi', hanzi: '包子', pinyin: 'bāozi', partOfSpeech: 'n.', english: 'steamed stuffed bun', textRef: 'Text 3', exampleZh: '我想吃包子。', examplePinyin: 'Wǒ xiǎng chī bāozi.', exampleEn: 'I want to eat steamed buns.' },
      { id: 'tb-l6-feichang', hanzi: '非常', pinyin: 'fēicháng', partOfSpeech: 'adv.', english: 'very; extremely', textRef: 'Text 3', exampleZh: '那边的包子非常好吃。', examplePinyin: 'Nàbiān de bāozi fēicháng hǎochī.', exampleEn: 'The buns there are extremely delicious.' },
      { id: 'tb-l6-haochi', hanzi: '好吃', pinyin: 'hǎochī', partOfSpeech: 'adj.', english: 'tasty; delicious', textRef: 'Text 3', exampleZh: '西安饭店的包子非常好吃。', examplePinyin: 'Xī’ān Fàndiàn de bāozi fēicháng hǎochī.', exampleEn: 'Xi’an Restaurant’s buns are very tasty.' },
      { id: 'tb-l6-mifan', hanzi: '米饭', pinyin: 'mǐfàn', partOfSpeech: 'n.', english: '(cooked) rice', textRef: 'Text 3', exampleZh: '妈妈，我想吃米饭。', examplePinyin: 'Māma, wǒ xiǎng chī mǐfàn.', exampleEn: 'Mom, I’d like to have rice.' },
      { id: 'tb-l6-zenme', hanzi: '怎么', pinyin: 'zěnme', partOfSpeech: 'pron.', english: 'how (indicating nature, condition, or manner)', textRef: 'Text 3', exampleZh: '我们怎么去？', examplePinyin: 'Wǒmen zěnme qù?', exampleEn: 'How shall we get there?' },
      { id: 'tb-l6-zuo', hanzi: '坐', pinyin: 'zuò', partOfSpeech: 'v.', english: 'take; travel by or on', textRef: 'Text 3', exampleZh: '坐出租车去。', examplePinyin: 'Zuò chūzūchē qù.', exampleEn: 'Take a taxi to go there.' },
      { id: 'tb-l6-chuzuche', hanzi: '出租车', pinyin: 'chūzūchē', partOfSpeech: 'n.', english: 'taxi', textRef: 'Text 3', exampleZh: '我们坐出租车去西安饭店。', examplePinyin: 'Wǒmen zuò chūzūchē qù Xī’ān Fàndiàn.', exampleEn: 'Let’s take a taxi to Xi’an Restaurant.' },
      { id: 'tb-l6-xian', hanzi: '西安饭店', pinyin: 'Xī’ān Fàndiàn', partOfSpeech: 'Proper N.', english: 'Xi’an Restaurant', textRef: 'Text 3', exampleZh: '我想再去西安饭店。', examplePinyin: 'Wǒ xiǎng zài qù Xī’ān Fàndiàn.', exampleEn: 'I’d like to go to Xi’an Restaurant again.' },
    ],
    grammar: [
      {
        id: 'tb-l6-g1',
        numberLabel: '1',
        titleZh: '能愿动词“想”',
        titlePinyin: 'Néngyuàn dòngcí “xiǎng”',
        titleEn: 'Modal Verb “想”',
        ruleSummaryEn:
          'The modal verb “想” (xiǎng), when used before a verb, indicates desire or intention.',
        patternZh: 'Subject + 想 / 不想 + Verb (+ Object)',
        patternPinyin: 'Subject + xiǎng / bù xiǎng + Verb (+ Object)',
        examples: [
          { zh: '我想去超市买东西。', pinyin: 'Wǒ xiǎng qù chāoshì mǎi dōngxi.', en: 'I want to go to the supermarket to buy things.' },
          { zh: '我想吃米饭，不想吃包子。', pinyin: 'Wǒ xiǎng chī mǐfàn, bù xiǎng chī bāozi.', en: 'I would like to eat rice, not steamed buns.' },
        ],
        ocrNote: 'Original “Read aloud” examples under “想” were omitted by OCR in the uploaded Markdown.',
      },
      {
        id: 'tb-l6-g2',
        numberLabel: '2',
        titleZh: '连动句（1）',
        titlePinyin: 'Liándòngjù (1)',
        titleEn: 'Serial Verb Sentences (1)',
        ruleSummaryEn:
          'A serial verb sentence consists of two or more verbal phrases in the predicate. It typically expresses either the purpose of going somewhere or the manner/means of performing an action.',
        patternZh: 'V1 (去 + Place / 坐 + Transport) + V2 (Purpose / Action)',
        patternPinyin: 'V1 (qù + Place / zuò + Transport) + V2',
        examples: [
          { zh: '我想去超市买一些牛奶。', pinyin: 'Wǒ xiǎng qù chāoshì mǎi yìxiē niúnǎi.', en: 'I want to go to the supermarket to buy some milk.', note: 'Purpose type' },
          { zh: '我们坐出租车去西安饭店。', pinyin: 'Wǒmen zuò chūzūchē qù Xī’ān Fàndiàn.', en: 'We take a taxi to go to Xi’an Restaurant.', note: 'Manner/means type' },
        ],
        ocrNote: 'Original numbered examples under “Serial Verb Sentences (1)” were largely missing in the Markdown OCR.',
      },
      {
        id: 'tb-l6-g3',
        numberLabel: '3',
        titleZh: '疑问代词“怎么”',
        titlePinyin: 'Yíwèn dàicí “zěnme”',
        titleEn: 'Interrogative Pronoun “怎么”',
        ruleSummaryEn:
          'The interrogative pronoun “怎么” (zěnme) is used before a verb to ask about the manner or method of an action.',
        patternZh: 'Subject + 怎么 + Verb (+ Place)?',
        patternPinyin: 'Subject + zěnme + Verb (+ Place)?',
        examples: [
          { zh: '我们怎么去？ — 坐出租车去。', pinyin: 'Wǒmen zěnme qù? — Zuò chūzūchē qù.', en: 'How shall we get there? — Let’s take a taxi.' },
          { zh: '你怎么去超市？', pinyin: 'Nǐ zěnme qù chāoshì?', en: 'How are you going to the supermarket?' },
        ],
        ocrNote: 'Original numbered examples under “怎么” were missing in the Markdown OCR.',
      },
    ],
    comprehensiveExercises: {
      instructionEn: 'Choose the proper words to fill in the blanks, and describe the pictures using the newly-learned words and language points in this lesson.',
      items: [
        {
          id: 'l6-ce1',
          type: 'phone-read',
          instructionEn: 'Read the textbook phone number aloud digit by digit (pronouncing 1 as 幺 yāo).',
          promptZh: '213126975002',
          promptPinyin: 'èr yāo sān yāo èr liù jiǔ qī wǔ líng líng èr',
          promptEn: 'Original textbook phone number from Comprehensive Exercises (Lesson 6).',
        },
        {
          id: 'l6-ce2',
          type: 'describe-picture',
          instructionEn: 'Describe the pictures using the newly-learned words and language points in this lesson.',
          ocrNote: 'Original fill-in-the-blank word bank and picture illustrations were truncated/garbled by OCR in the Markdown file.',
        },
      ],
    },
    classroomActivity: {
      titleEn: 'Fill in the Table',
      instructionEn:
        'Work in pairs to choose what you would have for breakfast on Monday, Tuesday, and Saturday, and then share your answers.',
      kind: 'breakfast-table',
    },
  },
};

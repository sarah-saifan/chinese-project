export type LessonTag = 'Lesson 5' | 'Lesson 6' | 'Review';

export type DistrictId =
  | 'courtyard'
  | 'kitchen'
  | 'market'
  | 'teahouse'
  | 'pagoda';

export interface VocabItem {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  partOfSpeech: string;
  lesson: 'Lesson 5' | 'Lesson 6';
  exampleZh: string;
  examplePinyin: string;
  exampleEn: string;
  note?: string;
}

export interface DialogueChoice {
  zh: string;
  pinyin: string;
  en: string;
  correct: boolean;
  feedback: string;
  npcReplyZh: string;
  npcReplyPinyin: string;
  npcReplyEn: string;
}

export interface DialogueTurn {
  id: string;
  speakerZh: string;
  speakerPinyin: string;
  speakerEn: string;
  speakerRole: string;
  zh: string;
  pinyin: string;
  en: string;
  choices: DialogueChoice[];
}

export interface GrammarPoint {
  pattern: string;
  patternPinyin: string;
  title: string;
  explanation: string;
  examples: {
    zh: string;
    pinyin: string;
    en: string;
  }[];
}

export interface TrialOption {
  id: string;
  labelZh?: string;
  labelPinyin?: string;
  labelEn?: string;
}

export interface TrialQuestion {
  id: string;
  promptEn: string;
  promptZh?: string;
  promptPinyin?: string;
  audioZh?: string;
  options: TrialOption[];
  correctOptionId: string;
  explanation: string;
}

export interface District {
  id: DistrictId;
  hanziName: string;
  pinyinName: string;
  englishName: string;
  sealChar: string;
  sealPinyin: string;
  lesson: LessonTag;
  lessonTitleZh: string;
  lessonTitlePinyin: string;
  lessonTitleEn: string;
  shortDesc: string;
  arrivalQuoteZh: string;
  arrivalQuotePinyin: string;
  arrivalQuoteEn: string;
  imageUrl: string;
  mapX: number; // percentage on city_panorama
  mapY: number; // percentage on city_panorama
  labelAlign?: 'left' | 'center' | 'right';
  vocabulary: VocabItem[];
  dialogue: DialogueTurn[];
  grammar: GrammarPoint[];
  trial: TrialQuestion[];
  culturalInsight: {
    title: string;
    body: string;
  };
}

export const ASSETS = {
  heroGate: '/src/assets/images/hero_city_gate_1798732960082.jpg',
  cityPanorama: '/src/assets/images/city_panorama_1798732960196.jpg',
  courtyard: '/src/assets/images/scene_courtyard_calendar_1798732960144.jpg',
  kitchen: '/src/assets/images/scene_kitchen_restaurant_1798732961306.jpg',
  market: '/src/assets/images/scene_night_market_1798732962168.jpg',
  teahouse: '/src/assets/images/scene_teahouse_bridge_1798732961363.jpg',
} as const;

export const DISTRICTS: District[] = [
  {
    id: 'courtyard',
    hanziName: '静园',
    pinyinName: 'Jìng Yuán',
    englishName: 'Courtyard of Rest',
    sealChar: '静',
    sealPinyin: 'jìng',
    lesson: 'Lesson 5',
    lessonTitleZh: '今天我休息',
    lessonTitlePinyin: 'Jīntiān wǒ xiūxi',
    lessonTitleEn: 'Dates & Rest',
    shortDesc: 'Learn dates, days of the week, and talking about your day off beside the lotus pond.',
    arrivalQuoteZh: '今天星期日，我休息。',
    arrivalQuotePinyin: 'Jīntiān xīngqīrì, wǒ xiūxi.',
    arrivalQuoteEn: 'Today is Sunday, and I am resting.',
    imageUrl: ASSETS.courtyard,
    mapX: 16,
    mapY: 66,
    labelAlign: 'left',
    vocabulary: [
      {
        id: 'l5-jintian',
        hanzi: '今天',
        pinyin: 'jīntiān',
        english: 'today',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '今天几月几号？',
        examplePinyin: 'Jīntiān jǐ yuè jǐ hào?',
        exampleEn: 'What is the date today?',
      },
      {
        id: 'l5-yue',
        hanzi: '月',
        pinyin: 'yuè',
        english: 'month',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '今天十月八号。',
        examplePinyin: 'Jīntiān shí yuè bā hào.',
        exampleEn: 'Today is October 8th.',
        note: 'Months are formed with number + 月 (yuè): 一月 (yīyuè, January) to 十二月 (shí’èryuè, December).',
      },
      {
        id: 'l5-hao',
        hanzi: '号',
        pinyin: 'hào',
        english: 'date of the month / number',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '今天五月十二号。',
        examplePinyin: 'Jīntiān wǔ yuè shí’èr hào.',
        exampleEn: 'Today is May 12th.',
        note: 'Used in everyday spoken Chinese for calendar dates; 日 (rì) is more formal and written.',
      },
      {
        id: 'l5-ri',
        hanzi: '日',
        pinyin: 'rì',
        english: 'day / date (formal)',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '今天是十月二十日。',
        examplePinyin: 'Jīntiān shì shí yuè èrshí rì.',
        exampleEn: 'Today is October 20th.',
      },
      {
        id: 'l5-xingqi',
        hanzi: '星期',
        pinyin: 'xīngqī',
        english: 'week',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '今天星期几？',
        examplePinyin: 'Jīntiān xīngqī jǐ?',
        exampleEn: 'What day of the week is today?',
      },
      {
        id: 'l5-xingqiri',
        hanzi: '星期日 / 星期天',
        pinyin: 'xīngqīrì / xīngqītiān',
        english: 'Sunday',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '星期天我不工作，我休息。',
        examplePinyin: 'Xīngqītiān wǒ bù gōngzuò, wǒ xiūxi.',
        exampleEn: 'On Sunday I do not work; I rest.',
        note: '星期日 (xīngqīrì) is slightly more formal; 星期天 (xīngqītiān) is very common in conversation. Never say *星期七 (*xīngqī qī).',
      },
      {
        id: 'l5-xiuxi',
        hanzi: '休息',
        pinyin: 'xiūxi',
        english: 'to rest, to take a break',
        partOfSpeech: 'Verb',
        lesson: 'Lesson 5',
        exampleZh: '今天我休息，想在家喝茶。',
        examplePinyin: 'Jīntiān wǒ xiūxi, xiǎng zài jiā hē chá.',
        exampleEn: 'I am off today and want to drink tea at home.',
      },
    ],
    dialogue: [
      {
        id: 'ct-1',
        speakerZh: '林先生',
        speakerPinyin: 'Lín xiānsheng',
        speakerEn: 'Mr. Lin',
        speakerRole: 'Courtyard Scholar',
        zh: '你好！请问，今天几月几号？',
        pinyin: 'Nǐ hǎo! Qǐngwèn, jīntiān jǐ yuè jǐ hào?',
        en: 'Hello! May I ask, what is the date today?',
        choices: [
          {
            zh: '今天十月十二号。',
            pinyin: 'Jīntiān shí yuè shí’èr hào.',
            en: 'Today is October 12th.',
            correct: true,
            feedback: 'Exact word order: largest unit — month, 月 (yuè) — before smallest unit — day, 号 (hào).',
            npcReplyZh: '啊，十月十二号！那今天星期几？',
            npcReplyPinyin: 'A, shí yuè shí’èr hào! Nà jīntiān xīngqī jǐ?',
            npcReplyEn: 'Ah, October 12th! Then what day of the week is today?',
          },
          {
            zh: '今天十二号十月。',
            pinyin: 'Jīntiān shí’èr hào shí yuè.',
            en: 'Today is 12th October (reversed order).',
            correct: false,
            feedback: 'In Chinese, dates always move from larger unit to smaller: month 月 (yuè) first, then day 号 (hào).',
            npcReplyZh: '在汉语里，我们先说“月”，再说“号”。今天十月十二号！',
            npcReplyPinyin: 'Zài Hànyǔ lǐ, wǒmen xiān shuō “yuè”, zài shuō “hào”. Jīntiān shí yuè shí’èr hào!',
            npcReplyEn: 'In Chinese, we say the month first, then the day. Today is October 12th!',
          },
        ],
      },
      {
        id: 'ct-2',
        speakerZh: '林先生',
        speakerPinyin: 'Lín xiānsheng',
        speakerEn: 'Mr. Lin',
        speakerRole: 'Courtyard Scholar',
        zh: '今天是星期日吗？你今天工作吗？',
        pinyin: 'Jīntiān shì xīngqīrì ma? Nǐ jīntiān gōngzuò ma?',
        en: 'Is today Sunday? Are you working today?',
        choices: [
          {
            zh: '对，今天星期天，我休息。',
            pinyin: 'Duì, jīntiān xīngqītiān, wǒ xiūxi.',
            en: 'Yes, today is Sunday, I am resting.',
            correct: true,
            feedback: 'Natural and idiomatic! Notice how 星期天 (xīngqītiān) replaces 星期日 (xīngqīrì) smoothly in speech.',
            npcReplyZh: '太好了！请坐，我们一起喝茶休息一下吧。',
            npcReplyPinyin: 'Tài hǎo le! Qǐng zuò, wǒmen yìqǐ hē chá xiūxi yíxià ba.',
            npcReplyEn: 'Wonderful! Please sit, let us drink tea and rest together.',
          },
          {
            zh: '对，今天星期七，我休息。',
            pinyin: 'Duì, jīntiān xīngqī qī, wǒ xiūxi.',
            en: 'Yes, today is week-seven, I am resting.',
            correct: false,
            feedback: 'Sunday is never *星期七 (*xīngqī qī) — always use 星期日 (xīngqīrì) or 星期天 (xīngqītiān).',
            npcReplyZh: '哈哈，不说“星期七”，我们说“星期日”或者“星期天”。',
            npcReplyPinyin: 'Hāhā, bù shuō “xīngqī qī”, wǒmen shuō “xīngqīrì” huòzhě “xīngqītiān”.',
            npcReplyEn: 'Haha, we do not say “week-seven”; we say xīngqīrì or xīngqītiān.',
          },
        ],
      },
    ],
    grammar: [
      {
        pattern: '年 → 月 → 日/号 → 星期',
        patternPinyin: 'nián → yuè → rì / hào → xīngqī',
        title: 'Chinese Date Order (Largest to Smallest)',
        explanation:
          'Unlike English dates, Mandarin strictly sequences time from the broadest container to the narrowest. Spoken dates favor 号 (hào), while formal writing and calendars display 日 (rì).',
        examples: [
          {
            zh: '今天三月八号，星期三。',
            pinyin: 'Jīntiān sān yuè bā hào, xīngqīsān.',
            en: 'Today is Wednesday, March 8th.',
          },
          {
            zh: '明天是五月一日，星期天。',
            pinyin: 'Míngtiān shì wǔ yuè yī rì, xīngqītiān.',
            en: 'Tomorrow is Sunday, May 1st.',
          },
        ],
      },
      {
        pattern: '星期 + 一 / 二 / 三 / 四 / 五 / 六 / 日(天)',
        patternPinyin: 'xīngqī + yī / èr / sān / sì / wǔ / liù / rì (tiān)',
        title: 'Days of the Week & Asking What Day',
        explanation:
          'Monday through Saturday simply add numbers 一 (yī) to 六 (liù) after 星期 (xīngqī). Sunday is the sole exception, using 日 (rì) or 天 (tiān). Use 几 (jǐ) to ask which day or date.',
        examples: [
          {
            zh: '今天星期几？— 今天星期五。',
            pinyin: 'Jīntiān xīngqī jǐ? — Jīntiān xīngqīwǔ.',
            en: 'What day is today? — Today is Friday.',
          },
        ],
      },
    ],
    trial: [
      {
        id: 'ct-t1',
        promptEn: 'How do you ask "What is the date today?" in natural spoken Chinese?',
        audioZh: '今天几月几号？',
        options: [
          { id: 'a', labelZh: '今天几月几号？', labelPinyin: 'Jīntiān jǐ yuè jǐ hào?' },
          { id: 'b', labelZh: '今天星期几号？', labelPinyin: 'Jīntiān xīngqī jǐ hào?' },
          { id: 'c', labelZh: '今天几号几月？', labelPinyin: 'Jīntiān jǐ hào jǐ yuè?' },
        ],
        correctOptionId: 'a',
        explanation: 'Month 几月 (jǐ yuè) precedes date 几号 (jǐ hào).',
      },
      {
        id: 'ct-t2',
        promptEn: 'Which option accurately says "Sunday"?',
        options: [
          { id: 'a', labelZh: '星期七', labelPinyin: 'xīngqī qī' },
          { id: 'b', labelZh: '星期天', labelPinyin: 'xīngqītiān' },
          { id: 'c', labelZh: '星期六', labelPinyin: 'xīngqīliù' },
        ],
        correctOptionId: 'b',
        explanation: 'Sunday is 星期日 (xīngqīrì) or 星期天 (xīngqītiān); 星期六 (xīngqīliù) is Saturday.',
      },
      {
        id: 'ct-t3',
        promptEn: 'Choose the missing word meaning "to rest":',
        promptZh: '今天我_____，不工作。',
        promptPinyin: 'Jīntiān wǒ _____, bù gōngzuò.',
        options: [
          { id: 'a', labelZh: '休息', labelPinyin: 'xiūxi', labelEn: 'rest' },
          { id: 'b', labelZh: '星期', labelPinyin: 'xīngqī', labelEn: 'week' },
          { id: 'c', labelZh: '号', labelPinyin: 'hào', labelEn: 'number/date' },
        ],
        correctOptionId: 'a',
        explanation: '休息 (xiūxi) means to rest or take the day off.',
      },
    ],
    culturalInsight: {
      title: 'The Moon Gate & Quiet Time',
      body: 'Classical Chinese gardens frame distant scenery like living paintings through circular moon gates, 月亮门 (yuèliàng mén). Historically, scholars treated their rest days not as idleness, but as moments to harmonize schedule, nature, and tea.',
    },
  },
  {
    id: 'kitchen',
    hanziName: '食坊',
    pinyinName: 'Shí Fāng',
    englishName: 'Golden Lantern Kitchen',
    sealChar: '味',
    sealPinyin: 'wèi',
    lesson: 'Lesson 5',
    lessonTitleZh: '今天我休息',
    lessonTitlePinyin: 'Jīntiān wǒ xiūxi',
    lessonTitleEn: 'Cooking & Skills',
    shortDesc: 'Master learning-based ability while making noodles, dumplings, and home-style dishes.',
    arrivalQuoteZh: '我会做饭，也会做饺子。',
    arrivalQuotePinyin: 'Wǒ huì zuò fàn, yě huì zuò jiǎozi.',
    arrivalQuoteEn: 'I know how to cook, and I can also make dumplings.',
    imageUrl: ASSETS.kitchen,
    mapX: 38,
    mapY: 45,
    labelAlign: 'center',
    vocabulary: [
      {
        id: 'l5-hui',
        hanzi: '会',
        pinyin: 'huì',
        english: 'can / know how to (learned skill)',
        partOfSpeech: 'Modal Verb',
        lesson: 'Lesson 5',
        exampleZh: '你会做中国菜吗？',
        examplePinyin: 'Nǐ huì zuò Zhōngguó cài ma?',
        exampleEn: 'Do you know how to cook Chinese food?',
        note: 'Negated with 不会 (bú huì). Used for abilities acquired through study or practice.',
      },
      {
        id: 'l5-zuofan',
        hanzi: '做饭',
        pinyin: 'zuò fàn',
        english: 'to cook (a meal)',
        partOfSpeech: 'Verb-Object',
        lesson: 'Lesson 5',
        exampleZh: '我妈妈很会做饭。',
        examplePinyin: 'Wǒ māma hěn huì zuò fàn.',
        exampleEn: 'My mother is very good at cooking.',
      },
      {
        id: 'l5-zuo',
        hanzi: '做',
        pinyin: 'zuò',
        english: 'to make / to do',
        partOfSpeech: 'Verb',
        lesson: 'Lesson 5',
        exampleZh: '今天我想做面条儿。',
        examplePinyin: 'Jīntiān wǒ xiǎng zuò miàntiáor.',
        exampleEn: 'Today I want to make noodles.',
      },
      {
        id: 'l5-miantiaor',
        hanzi: '面条儿',
        pinyin: 'miàntiáor',
        english: 'noodles',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '你喜欢吃面条儿吗？',
        examplePinyin: 'Nǐ xǐhuan chī miàntiáor ma?',
        exampleEn: 'Do you like eating noodles?',
        note: 'Features Beijing-style retroflex suffix 儿 (ér): pronounce the ending lightly blended as “tiáor”.',
      },
      {
        id: 'l5-jiaozi',
        hanzi: '饺子',
        pinyin: 'jiǎozi',
        english: 'Chinese dumplings',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '星期日我们一起做饺子。',
        examplePinyin: 'Xīngqīrì wǒmen yìqǐ zuò jiǎozi.',
        exampleEn: 'Let us make dumplings together on Sunday.',
      },
      {
        id: 'l5-yixie',
        hanzi: '一些',
        pinyin: 'yìxiē',
        english: 'some / a few',
        partOfSpeech: 'Quantifier',
        lesson: 'Lesson 5',
        exampleZh: '我做了饺子，也做了一些菜。',
        examplePinyin: 'Wǒ zuò le jiǎozi, yě zuò le yìxiē cài.',
        exampleEn: 'I made dumplings and also made a few dishes.',
      },
      {
        id: 'l5-cai',
        hanzi: '菜',
        pinyin: 'cài',
        english: 'dish / cuisine / vegetable',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 5',
        exampleZh: '这些中国菜很好吃！',
        examplePinyin: 'Zhèxiē Zhōngguó cài hěn hǎochī!',
        exampleEn: 'These Chinese dishes are delicious!',
      },
    ],
    dialogue: [
      {
        id: 'kt-1',
        speakerZh: '王师傅',
        speakerPinyin: 'Wáng shīfu',
        speakerEn: 'Master Wang',
        speakerRole: 'Kitchen Master',
        zh: '欢迎！你会做饭吗？',
        pinyin: 'Huānyíng! Nǐ huì zuò fàn ma?',
        en: 'Welcome! Do you know how to cook?',
        choices: [
          {
            zh: '我会做一些菜，也会做面条儿。',
            pinyin: 'Wǒ huì zuò yìxiē cài, yě huì zuò miàntiáor.',
            en: 'I can cook a few dishes, and I can also make noodles.',
            correct: true,
            feedback: 'Smooth sentence combining 会 (huì), 一些 (yìxiē), and 面条儿 (miàntiáor)!',
            npcReplyZh: '不错！那你会做饺子吗？',
            npcReplyPinyin: 'Búcuò! Nà nǐ huì zuò jiǎozi ma?',
            npcReplyEn: 'Not bad at all! Then do you know how to make dumplings?',
          },
          {
            zh: '我不做饭会。',
            pinyin: 'Wǒ bù zuò fàn huì.',
            en: 'I do not cook can (incorrect word order).',
            correct: false,
            feedback: 'Place the modal verb 会 (huì) right before the main verb: 我会做饭 (wǒ huì zuò fàn) or 我不会做饭 (wǒ bú huì zuò fàn).',
            npcReplyZh: '别忘了，“会”要放在动词“做饭”前面：我会做饭 / 我不会做饭。',
            npcReplyPinyin: 'Bié wàng le, “huì” yào fàng zài dòngcí “zuò fàn” qiánmiàn: wǒ huì zuò fàn / wǒ bú huì zuò fàn.',
            npcReplyEn: 'Remember, huì goes before the verb zuò fàn: I can cook / I cannot cook.',
          },
        ],
      },
      {
        id: 'kt-2',
        speakerZh: '王师傅',
        speakerPinyin: 'Wáng shīfu',
        speakerEn: 'Master Wang',
        speakerRole: 'Kitchen Master',
        zh: '今天我做饺子，也做一些中国菜。你想吃什么？',
        pinyin: 'Jīntiān wǒ zuò jiǎozi, yě zuò yìxiē Zhōngguó cài. Nǐ xiǎng chī shénme?',
        en: 'Today I am making dumplings and some Chinese dishes. What would you like to eat?',
        choices: [
          {
            zh: '我想吃饺子和一些菜。',
            pinyin: 'Wǒ xiǎng chī jiǎozi hé yìxiē cài.',
            en: 'I would like to eat dumplings and some dishes.',
            correct: true,
            feedback: 'Perfectly polite and uses both Lesson 5 nouns naturally.',
            npcReplyZh: '好，请稍等，马上就好！',
            npcReplyPinyin: 'Hǎo, qǐng shāoděng, mǎshàng jiù hǎo!',
            npcReplyEn: 'Great, please wait a moment — ready right away!',
          },
          {
            zh: '我想喝饺子。',
            pinyin: 'Wǒ xiǎng hē jiǎozi.',
            en: 'I want to drink dumplings.',
            correct: false,
            feedback: 'Use 吃 (chī, to eat) for solid foods like dumplings and noodles; reserve 喝 (hē) for drinks.',
            npcReplyZh: '饺子要用“吃”，不用“喝”哦！',
            npcReplyPinyin: 'Jiǎozi yào yòng “chī”, bú yòng “hē” o!',
            npcReplyEn: 'For dumplings we say chī (eat), not hē (drink)!',
          },
        ],
      },
    ],
    grammar: [
      {
        pattern: 'Subject + 会 / 不会 + Verb (+ Object)',
        patternPinyin: 'Subject + huì / bú huì + Verb (+ Object)',
        title: 'Modal Verb for Learned Abilities',
        explanation:
          'Use 会 (huì) when describing skills learned through training or experience (cooking, speaking a language, writing characters). Its negative form is 不会 (bú huì) — tone sandhi shifts 不 (bù) to rising 2nd tone bú.',
        examples: [
          {
            zh: '我会做饺子，不会做中国菜。',
            pinyin: 'Wǒ huì zuò jiǎozi, bú huì zuò Zhōngguó cài.',
            en: 'I know how to make dumplings, not Chinese dishes.',
          },
        ],
      },
      {
        pattern: '一些 + Noun',
        patternPinyin: 'yìxiē + Noun',
        title: 'Expressing "Some / A Few"',
        explanation:
          'Unlike numbered measure words like 一碗面条儿 (yì wǎn miàntiáor, a bowl of noodles), 一些 (yìxiē) attaches directly before plural or uncountable nouns when the exact count is left open.',
        examples: [
          {
            zh: '今天我做了些菜 / 一些菜。',
            pinyin: 'Jīntiān wǒ zuò le xiē cài / yìxiē cài.',
            en: 'Today I cooked some dishes.',
          },
        ],
      },
    ],
    trial: [
      {
        id: 'kt-t1',
        promptEn: 'Choose the proper negative form for "I do not know how to cook."',
        options: [
          { id: 'a', labelZh: '我不会做饭。', labelPinyin: 'Wǒ bú huì zuò fàn.' },
          { id: 'b', labelZh: '我没会做饭。', labelPinyin: 'Wǒ méi huì zuò fàn.' },
          { id: 'c', labelZh: '我会不做饭。', labelPinyin: 'Wǒ huì bú zuò fàn.' },
        ],
        correctOptionId: 'a',
        explanation: '会 (huì) is always negated directly with 不 (bù, spoken bú before 4th-tone huì).',
      },
      {
        id: 'kt-t2',
        promptEn: 'Listen or read: which word means "noodles"?',
        promptZh: '面条儿',
        promptPinyin: 'miàntiáor',
        audioZh: '面条儿',
        options: [
          { id: 'a', labelZh: '饺子', labelPinyin: 'jiǎozi', labelEn: 'Dumplings' },
          { id: 'b', labelZh: '面条儿', labelPinyin: 'miàntiáor', labelEn: 'Noodles' },
          { id: 'c', labelZh: '包子', labelPinyin: 'bāozi', labelEn: 'Steamed buns' },
        ],
        correctOptionId: 'b',
        explanation: '面条儿 (miàntiáor) refers to noodles: 面 (miàn, flour) + 条 (tiáo, long strips) + 儿 (ér).',
      },
      {
        id: 'kt-t3',
        promptEn: 'Pick the sentence meaning "She can make some Chinese dishes."',
        options: [
          { id: 'a', labelZh: '她会做一些中国菜。', labelPinyin: 'Tā huì zuò yìxiē Zhōngguó cài.' },
          { id: 'b', labelZh: '她想买中国面条儿。', labelPinyin: 'Tā xiǎng mǎi Zhōngguó miàntiáor.' },
          { id: 'c', labelZh: '她休息做饺子。', labelPinyin: 'Tā xiūxi zuò jiǎozi.' },
        ],
        correctOptionId: 'a',
        explanation: '会 (huì, can) + 做 (zuò, make) + 一些 (yìxiē, some) + 中国菜 (Zhōngguó cài, Chinese dishes).',
      },
    ],
    culturalInsight: {
      title: 'Why Dumplings Mean Togetherness',
      body: 'In northern China, making 饺子 (jiǎozi) on a rest day or holiday turns cooking into conversation. Their crescent shape resembles ancient silver ingots, symbolizing warmth, abundance, and shared hospitality.',
    },
  },
  {
    id: 'market',
    hanziName: '夜市',
    pinyinName: 'Yè Shì',
    englishName: 'Lantern Market',
    sealChar: '市',
    sealPinyin: 'shì',
    lesson: 'Lesson 6',
    lessonTitleZh: '你的手机号是多少？',
    lessonTitlePinyin: 'Nǐ de shǒujī hào shì duōshao?',
    lessonTitleEn: 'Shopping & Dinner',
    shortDesc: 'Buy steamed buns, milk, and evening groceries beneath canopies of glowing red lanterns.',
    arrivalQuoteZh: '我去超市买一些东西。',
    arrivalQuotePinyin: 'Wǒ qù chāoshì mǎi yìxiē dōngxi.',
    arrivalQuoteEn: 'I am going to the supermarket to buy some things.',
    imageUrl: ASSETS.market,
    mapX: 75,
    mapY: 62,
    labelAlign: 'center',
    vocabulary: [
      {
        id: 'l6-chaoshi',
        hanzi: '超市',
        pinyin: 'chāoshì',
        english: 'supermarket / market',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '明天我想去超市。',
        examplePinyin: 'Míngtiān wǒ xiǎng qù chāoshì.',
        exampleEn: 'Tomorrow I want to go to the supermarket.',
      },
      {
        id: 'l6-mai',
        hanzi: '买',
        pinyin: 'mǎi',
        english: 'to buy',
        partOfSpeech: 'Verb',
        lesson: 'Lesson 6',
        exampleZh: '你想买什么东西？',
        examplePinyin: 'Nǐ xiǎng mǎi shénme dōngxi?',
        exampleEn: 'What things would you like to buy?',
      },
      {
        id: 'l6-dongxi',
        hanzi: '东西',
        pinyin: 'dōngxi',
        english: 'things / items',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '我去那边买点儿东西。',
        examplePinyin: 'Wǒ qù nàbiān mǎi diǎnr dōngxi.',
        exampleEn: 'I am going over there to buy a few things.',
        note: 'Literally “east-west” (dōng-xī). Spoken with a neutral second syllable: dōngxi.',
      },
      {
        id: 'l6-xie',
        hanzi: '些',
        pinyin: 'xiē',
        english: 'some (plural measure word)',
        partOfSpeech: 'Measure Word',
        lesson: 'Lesson 6',
        exampleZh: '我买了一些牛奶和包子。',
        examplePinyin: 'Wǒ mǎi le yìxiē niúnǎi hé bāozi.',
        exampleEn: 'I bought some milk and steamed buns.',
      },
      {
        id: 'l6-niunai',
        hanzi: '牛奶',
        pinyin: 'niúnǎi',
        english: 'milk',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '超市那边有牛奶。',
        examplePinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
        exampleEn: 'Over there at the supermarket there is milk.',
      },
      {
        id: 'l6-baozi',
        hanzi: '包子',
        pinyin: 'bāozi',
        english: 'steamed stuffed buns',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '晚饭我想吃包子。',
        examplePinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
        exampleEn: 'For dinner I would like to eat steamed buns.',
      },
      {
        id: 'l6-wanfan',
        hanzi: '晚饭',
        pinyin: 'wǎnfàn',
        english: 'dinner / supper',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '你晚饭想吃什么？',
        examplePinyin: 'Nǐ wǎnfàn xiǎng chī shénme?',
        exampleEn: 'What do you want to eat for dinner?',
      },
      {
        id: 'l6-nabian',
        hanzi: '那边',
        pinyin: 'nàbiān',
        english: 'over there / that side',
        partOfSpeech: 'Noun (Location)',
        lesson: 'Lesson 6',
        exampleZh: '包子在那边！',
        examplePinyin: 'Bāozi zài nàbiān!',
        exampleEn: 'The steamed buns are over there!',
      },
      {
        id: 'l6-chi',
        hanzi: '吃',
        pinyin: 'chī',
        english: 'to eat',
        partOfSpeech: 'Verb',
        lesson: 'Lesson 6',
        exampleZh: '我们去那边吃晚饭吧。',
        examplePinyin: 'Wǒmen qù nàbiān chī wǎnfàn ba.',
        exampleEn: 'Let us go over there to eat dinner.',
      },
    ],
    dialogue: [
      {
        id: 'mk-1',
        speakerZh: '陈阿姨',
        speakerPinyin: 'Chén āyí',
        speakerEn: 'Auntie Chen',
        speakerRole: 'Market Stall Keeper',
        zh: '晚上好！你想买些什么东西？',
        pinyin: 'Wǎnshang hǎo! Nǐ xiǎng mǎi xiē shénme dōngxi?',
        en: 'Good evening! What items would you like to buy?',
        choices: [
          {
            zh: '我想买一些包子和牛奶。',
            pinyin: 'Wǒ xiǎng mǎi yìxiē bāozi hé niúnǎi.',
            en: 'I would like to buy some steamed buns and milk.',
            correct: true,
            feedback: 'Clear, polite, and uses 想 (xiǎng) + 买 (mǎi) + 一些 (yìxiē) + nouns perfectly!',
            npcReplyZh: '好的！热包子在这边，牛奶在那边。',
            npcReplyPinyin: 'Hǎo de! Rè bāozi zài zhèbiān, niúnǎi zài nàbiān.',
            npcReplyEn: 'Certainly! Hot steamed buns are here, and milk is over there.',
          },
          {
            zh: '我想买晚饭牛奶。',
            pinyin: 'Wǒ xiǎng mǎi wǎnfàn niúnǎi.',
            en: 'I want to buy dinner milk (awkward phrasing).',
            correct: false,
            feedback: 'Use 和 (hé) to join items you buy, or say 吃晚饭 (chī wǎnfàn, eat dinner) separately.',
            npcReplyZh: '你是想买牛奶，还是想买晚饭吃的东西？可以说“一些包子和牛奶”。',
            npcReplyPinyin: 'Nǐ shì xiǎng mǎi niúnǎi, háishi xiǎng mǎi wǎnfàn chī de dōngxi? Kěyǐ shuō “yìxiē bāozi hé niúnǎi”.',
            npcReplyEn: 'Do you want milk, or food for dinner? You can say “some steamed buns and milk.”',
          },
        ],
      },
      {
        id: 'mk-2',
        speakerZh: '陈阿姨',
        speakerPinyin: 'Chén āyí',
        speakerEn: 'Auntie Chen',
        speakerRole: 'Market Stall Keeper',
        zh: '明天你去哪儿吃晚饭？',
        pinyin: 'Míngtiān nǐ qù nǎr chī wǎnfàn?',
        en: 'Where are you going to eat dinner tomorrow?',
        choices: [
          {
            zh: '我去那边吃晚饭，也买一些东西。',
            pinyin: 'Wǒ qù nàbiān chī wǎnfàn, yě mǎi yìxiē dōngxi.',
            en: 'I am going over there to eat dinner and also buy some things.',
            correct: true,
            feedback: 'Awesome serial verb construction: 去 (qù) + place + action!',
            npcReplyZh: '那边的晚饭很好吃，祝你玩得开心！',
            npcReplyPinyin: 'Nàbiān de wǎnfàn hěn hǎochī, zhù nǐ wán de kāixīn!',
            npcReplyEn: 'The dinner over there is delicious — enjoy your evening!',
          },
          {
            zh: '我吃晚饭去那边。',
            pinyin: 'Wǒ chī wǎnfàn qù nàbiān.',
            en: 'I eat dinner go over there (reversed serial verbs).',
            correct: false,
            feedback: 'In Mandarin, the movement verb — 去 (qù) + location — always precedes the purpose verb — 吃晚饭 (chī wǎnfàn).',
            npcReplyZh: '先说“去哪儿”，再说“做什么”：我去那边吃晚饭。',
            npcReplyPinyin: 'Xiān shuō “qù nǎr”, zài shuō “zuò shénme”: wǒ qù nàbiān chī wǎnfàn.',
            npcReplyEn: 'State where you are going first, then the purpose: wǒ qù nàbiān chī wǎnfàn.',
          },
        ],
      },
    ],
    grammar: [
      {
        pattern: '去 + Place + Verb (+ Object)',
        patternPinyin: 'qù + Place + Verb (+ Object)',
        title: 'Going Somewhere to Do Something',
        explanation:
          'Mandarin links motion and purpose directly without needing “to” or “in order to.” Always put 去 (qù) + destination first, followed immediately by the action.',
        examples: [
          {
            zh: '我去超市买牛奶。',
            pinyin: 'Wǒ qù chāoshì mǎi niúnǎi.',
            en: 'I am going to the supermarket to buy milk.',
          },
          {
            zh: '我们去那边吃晚饭。',
            pinyin: 'Wǒmen qù nàbiān chī wǎnfàn.',
            en: 'We are going over there to have dinner.',
          },
        ],
      },
      {
        pattern: '想 + Verb',
        patternPinyin: 'xiǎng + Verb',
        title: 'Polite Desires',
        explanation:
          '想 (xiǎng) expresses “would like to” or “plan to” in a softer, more polite register than 要 (yào). Pair it directly with shopping or eating verbs.',
        examples: [
          {
            zh: '晚饭我想吃包子。',
            pinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
            en: 'I would like to eat steamed buns for dinner.',
          },
        ],
      },
    ],
    trial: [
      {
        id: 'mk-t1',
        promptEn: 'Which word means "things / stuff" bought at the market?',
        promptZh: '东西',
        promptPinyin: 'dōngxi',
        audioZh: '东西',
        options: [
          { id: 'a', labelZh: '东西', labelPinyin: 'dōngxi' },
          { id: 'b', labelZh: '那边', labelPinyin: 'nàbiān' },
          { id: 'c', labelZh: '晚饭', labelPinyin: 'wǎnfàn' },
        ],
        correctOptionId: 'a',
        explanation: '东西 (dōngxi) literally combines “east” and “west” to mean things or items.',
      },
      {
        id: 'mk-t2',
        promptEn: 'Choose the right word order for "go to the supermarket to buy buns."',
        options: [
          { id: 'a', labelZh: '买包子去超市', labelPinyin: 'mǎi bāozi qù chāoshì' },
          { id: 'b', labelZh: '去超市买包子', labelPinyin: 'qù chāoshì mǎi bāozi' },
          { id: 'c', labelZh: '超市买去包子', labelPinyin: 'chāoshì mǎi qù bāozi' },
        ],
        correctOptionId: 'b',
        explanation: 'Motion + location, 去超市 (qù chāoshì), always precedes the purpose verb, 买包子 (mǎi bāozi).',
      },
      {
        id: 'mk-t3',
        promptEn: 'What are you ordering if you ask for this drink?',
        promptZh: '牛奶',
        promptPinyin: 'niúnǎi',
        audioZh: '牛奶',
        options: [
          { id: 'a', labelEn: 'Steamed buns' },
          { id: 'b', labelEn: 'Milk' },
          { id: 'c', labelEn: 'Noodles' },
        ],
        correctOptionId: 'b',
        explanation: '牛 (niú, cow) + 奶 (nǎi, milk) = 牛奶 (niúnǎi, milk).',
      },
    ],
    culturalInsight: {
      title: 'Why Things Are Called “East-West”',
      body: 'In Tang-dynasty Chang’an, the imperial capital was anchored by two grand trading quarters: the East Market, 东市 (dōngshì), and West Market, 西市 (xīshì). Going out to buy goods from both gave rise to the everyday word 东西 (dōngxi).',
    },
  },
  {
    id: 'teahouse',
    hanziName: '茶楼',
    pinyinName: 'Chá Lóu',
    englishName: 'Bridge & Courier Teahouse',
    sealChar: '信',
    sealPinyin: 'xìn',
    lesson: 'Lesson 6',
    lessonTitleZh: '你的手机号是多少？',
    lessonTitlePinyin: 'Nǐ de shǒujī hào shì duōshao?',
    lessonTitleEn: 'Numbers & Plans',
    shortDesc: 'Cross the lantern-lit bridge to exchange phone numbers and share your plans for tomorrow.',
    arrivalQuoteZh: '明天你想去哪儿？',
    arrivalQuotePinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
    arrivalQuoteEn: 'Where would you like to go tomorrow?',
    imageUrl: ASSETS.teahouse,
    mapX: 86,
    mapY: 40,
    labelAlign: 'right',
    vocabulary: [
      {
        id: 'l6-shouji',
        hanzi: '手机',
        pinyin: 'shǒujī',
        english: 'mobile phone',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '你的手机号是多少？',
        examplePinyin: 'Nǐ de shǒujī hào shì duōshao?',
        exampleEn: 'What is your mobile phone number?',
      },
      {
        id: 'l6-dianhua',
        hanzi: '电话',
        pinyin: 'diànhuà',
        english: 'telephone / phone call',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '这是我的电话号码。',
        examplePinyin: 'Zhè shì wǒ de diànhuà hàomǎ.',
        exampleEn: 'This is my telephone number.',
      },
      {
        id: 'l6-haonum',
        hanzi: '号',
        pinyin: 'hào',
        english: 'number (phone, room, date)',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '他的手机号是一三八……',
        examplePinyin: 'Tā de shǒujī hào shì yāo sān bā...',
        exampleEn: 'His mobile number is 1-3-8...',
        note: 'In phone and room numbers, the digit 1 is read 幺 (yāo) so it is never confused with 7, 七 (qī).',
      },
      {
        id: 'l6-mingtian',
        hanzi: '明天',
        pinyin: 'míngtiān',
        english: 'tomorrow',
        partOfSpeech: 'Noun',
        lesson: 'Lesson 6',
        exampleZh: '明天是星期一。',
        examplePinyin: 'Míngtiān shì xīngqīyī.',
        exampleEn: 'Tomorrow is Monday.',
      },
      {
        id: 'l6-qu',
        hanzi: '去',
        pinyin: 'qù',
        english: 'to go',
        partOfSpeech: 'Verb',
        lesson: 'Lesson 6',
        exampleZh: '明天你去不去超市？',
        examplePinyin: 'Míngtiān nǐ qù bú qù chāoshì?',
        exampleEn: 'Are you going to the supermarket tomorrow?',
      },
      {
        id: 'l6-nar',
        hanzi: '哪儿',
        pinyin: 'nǎr',
        english: 'where',
        partOfSpeech: 'Pronoun',
        lesson: 'Lesson 6',
        exampleZh: '明天你想去哪儿？',
        examplePinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
        exampleEn: 'Where would you like to go tomorrow?',
        note: 'Listen for the tone: 哪儿 (nǎr, 3rd tone) = where. 那儿 (nàr, 4th tone) = there.',
      },
      {
        id: 'l6-xiang',
        hanzi: '想',
        pinyin: 'xiǎng',
        english: 'to want to / would like to / to miss',
        partOfSpeech: 'Modal Verb',
        lesson: 'Lesson 6',
        exampleZh: '我想去朋友家吃晚饭。',
        examplePinyin: 'Wǒ xiǎng qù péngyou jiā chī wǎnfàn.',
        exampleEn: 'I would like to go to my friend’s home for dinner.',
      },
    ],
    dialogue: [
      {
        id: 'th-1',
        speakerZh: '李敏',
        speakerPinyin: 'Lǐ Mǐn',
        speakerEn: 'Li Min',
        speakerRole: 'University Fellow',
        zh: '明天你想去哪儿？',
        pinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
        en: 'Where would you like to go tomorrow?',
        choices: [
          {
            zh: '明天我想去超市买东西。',
            pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
            en: 'Tomorrow I would like to go to the supermarket to buy things.',
            correct: true,
            feedback: 'Time word 明天 (míngtiān) at the start or right after the subject — crystal clear!',
            npcReplyZh: '我明天也想去超市！你的手机号是多少？',
            npcReplyPinyin: 'Wǒ míngtiān yě xiǎng qù chāoshì! Nǐ de shǒujī hào shì duōshao?',
            npcReplyEn: 'I want to go tomorrow too! What is your mobile number?',
          },
          {
            zh: '明天我想去哪儿？',
            pinyin: 'Míngtiān wǒ xiǎng qù nǎr?',
            en: 'Tomorrow where do I want to go? (asking instead of answering)',
            correct: false,
            feedback: 'Use 哪儿 (nǎr) to ask “where”; answer with a specific place like 超市 (chāoshì, supermarket).',
            npcReplyZh: '可以说一个地方，比如“明天我想去超市”。',
            npcReplyPinyin: 'Kěyǐ shuō yí gè dìfang, bǐrú “míngtiān wǒ xiǎng qù chāoshì”.',
            npcReplyEn: 'You can name a place, such as “Tomorrow I want to go to the supermarket.”',
          },
        ],
      },
      {
        id: 'th-2',
        speakerZh: '李敏',
        speakerPinyin: 'Lǐ Mǐn',
        speakerEn: 'Li Min',
        speakerRole: 'University Fellow',
        zh: '你的手机号是多少？',
        pinyin: 'Nǐ de shǒujī hào shì duōshao?',
        en: 'What is your mobile phone number?',
        choices: [
          {
            zh: '我的手机号是138-0102-6678。',
            pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
            en: 'My mobile number is 138-0102-6678 (reading 1 as yāo).',
            correct: true,
            feedback: 'Native mastery! Reading 1 as 幺 (yāo) makes phone numbers instantly clear.',
            npcReplyZh: '太好了！我记下了，明天见！',
            npcReplyPinyin: 'Tài hǎo le! Wǒ jìxià le, míngtiān jiàn!',
            npcReplyEn: 'Wonderful! I have saved it — see you tomorrow!',
          },
          {
            zh: '我的手机号是几？',
            pinyin: 'Wǒ de shǒujī hào shì jǐ?',
            en: 'My mobile number is how many (incorrect question pronoun).',
            correct: false,
            feedback: 'Use 多少 (duōshao) to ask for long numbers like phone numbers, and answer with digits.',
            npcReplyZh: '问电话号码要用“多少”，回答的时候把“1”读作“yāo”。',
            npcReplyPinyin: 'Wèn diànhuà hàomǎ yào yòng “duōshao”, huídá de shíhou bǎ “1” dú zuò “yāo”.',
            npcReplyEn: 'Ask phone numbers with duōshao, and pronounce the digit 1 as yāo.',
          },
        ],
      },
    ],
    grammar: [
      {
        pattern: '你的手机号是多少？',
        patternPinyin: 'Nǐ de shǒujī hào shì duōshao?',
        title: 'Reading Phone Numbers with Duōshao & Yāo',
        explanation:
          'Because phone numbers contain many digits, always ask with 多少 (duōshao) rather than 几 (jǐ). Read each digit individually, pronouncing “1” as 幺 (yāo) so it is clearly distinguished from “7”, 七 (qī).',
        examples: [
          {
            zh: '139-1012',
            pinyin: 'yāo sān jiǔ, yāo líng yāo èr',
            en: 'My mobile phone number digits (reading 1 as yāo).',
          },
        ],
      },
      {
        pattern: 'Subject + 明天 + 去哪儿？',
        patternPinyin: 'Subject + míngtiān + qù nǎr?',
        title: 'Asking Where Someone Is Going',
        explanation:
          'Question words stay in place in Mandarin — 哪儿 (nǎr) occupies the exact slot where the destination will go in the answer.',
        examples: [
          {
            zh: '明天你去哪儿？— 我去超市。',
            pinyin: 'Míngtiān nǐ qù nǎr? — Wǒ qù chāoshì.',
            en: 'Where are you going tomorrow? — I am going to the supermarket.',
          },
        ],
      },
    ],
    trial: [
      {
        id: 'th-t1',
        promptEn: 'In Chinese phone numbers, how is the digit "1" pronounced aloud?',
        options: [
          { id: 'a', labelZh: '幺', labelPinyin: 'yāo' },
          { id: 'b', labelZh: '二', labelPinyin: 'èr' },
          { id: 'c', labelZh: '七', labelPinyin: 'qī' },
        ],
        correctOptionId: 'a',
        explanation: '1 is read 幺 (yāo) in phone numbers, room numbers, and codes to avoid confusion with 7, 七 (qī).',
      },
      {
        id: 'th-t2',
        promptEn: 'Which question pronoun correctly asks for a phone number?',
        promptZh: '你的手机号是多少？',
        promptPinyin: 'Nǐ de shǒujī hào shì duōshao?',
        audioZh: '你的手机号是多少？',
        options: [
          { id: 'a', labelZh: '几', labelPinyin: 'jǐ' },
          { id: 'b', labelZh: '多少', labelPinyin: 'duōshao' },
          { id: 'c', labelZh: '哪儿', labelPinyin: 'nǎr' },
        ],
        correctOptionId: 'b',
        explanation: '多少 (duōshao) is used for multi-digit numbers such as mobile phone numbers.',
      },
      {
        id: 'th-t3',
        promptEn: 'Compare these two location pronouns and choose their exact meanings:',
        promptZh: '哪儿 · 那儿',
        promptPinyin: 'nǎr · nàr',
        options: [
          { id: 'a', labelZh: '哪儿 / 那儿', labelPinyin: 'nǎr / nàr', labelEn: 'where / there' },
          { id: 'b', labelZh: '哪儿 / 那儿', labelPinyin: 'nǎr / nàr', labelEn: 'here / who' },
          { id: 'c', labelZh: '哪儿 / 那儿', labelPinyin: 'nǎr / nàr', labelEn: 'today / tomorrow' },
        ],
        correctOptionId: 'a',
        explanation: '哪儿 (nǎr, 3rd tone) asks “where”; 那儿 (nàr, 4th tone) points to “there.”',
      },
    ],
    culturalInsight: {
      title: 'Why Digits Sing Together',
      body: 'Teahouses and stone bridges have always been where friends paused to share news and coordinate tomorrow’s path. Even today, exchanging a mobile number with crisp yāo-sān-bā rhythm connects ancient hospitality to modern campus life.',
    },
  },
  {
    id: 'pagoda',
    hanziName: '文塔',
    pinyinName: 'Wén Tǎ',
    englishName: 'Scholar’s Pagoda',
    sealChar: '文',
    sealPinyin: 'wén',
    lesson: 'Review',
    lessonTitleZh: '复习挑战',
    lessonTitlePinyin: 'Fùxí tiǎozhàn',
    lessonTitleEn: 'Lessons 5 & 6 Grand Trial',
    shortDesc: 'Ascend the central pagoda to unite everything from Lessons 5 and 6 in one final seal trial.',
    arrivalQuoteZh: '千里之行，始于足下。',
    arrivalQuotePinyin: 'Qiān lǐ zhī xíng, shǐ yú zú xià.',
    arrivalQuoteEn: 'A journey of a thousand miles begins with a single step.',
    imageUrl: ASSETS.cityPanorama,
    mapX: 56,
    mapY: 31,
    labelAlign: 'center',
    vocabulary: [],
    dialogue: [],
    grammar: [],
    trial: [
      {
        id: 'pg-1',
        promptEn: 'Listen or read carefully. What is the speaker asking?',
        promptZh: '今天星期日，你会做饺子吗？',
        promptPinyin: 'Jīntiān xīngqīrì, nǐ huì zuò jiǎozi ma?',
        audioZh: '今天星期日，你会做饺子吗？',
        options: [
          {
            id: 'a',
            labelZh: '会做饺子',
            labelPinyin: 'huì zuò jiǎozi',
            labelEn: 'Do you know how to make dumplings on Sunday?',
          },
          {
            id: 'b',
            labelZh: '买牛奶',
            labelPinyin: 'mǎi niúnǎi',
            labelEn: 'Are you buying milk at the supermarket?',
          },
          {
            id: 'c',
            labelZh: '手机号',
            labelPinyin: 'shǒujī hào',
            labelEn: 'What is your phone number?',
          },
        ],
        correctOptionId: 'a',
        explanation: '星期日 (xīngqīrì, Sunday) + 会做饺子 (huì zuò jiǎozi, know how to make dumplings).',
      },
      {
        id: 'pg-2',
        promptEn: 'Complete the conversation:',
        promptZh: 'A: 明天你想去哪儿？ B: 我想去_____买一些东西。',
        promptPinyin: 'A: Míngtiān nǐ xiǎng qù nǎr? B: Wǒ xiǎng qù _____ mǎi yìxiē dōngxi.',
        options: [
          { id: 'a', labelZh: '超市', labelPinyin: 'chāoshì', labelEn: 'supermarket' },
          { id: 'b', labelZh: '休息', labelPinyin: 'xiūxi', labelEn: 'rest' },
          { id: 'c', labelZh: '手机号', labelPinyin: 'shǒujī hào', labelEn: 'mobile number' },
        ],
        correctOptionId: 'a',
        explanation: '去超市 (qù chāoshì, go to the supermarket) fits naturally with 买一些东西 (mǎi yìxiē dōngxi, buy some things).',
      },
      {
        id: 'pg-3',
        promptEn: 'Which phrase correctly pairs an activity with its verb?',
        options: [
          { id: 'a', labelZh: '喝面条儿', labelPinyin: 'hē miàntiáor' },
          { id: 'b', labelZh: '吃包子', labelPinyin: 'chī bāozi' },
          { id: 'c', labelZh: '做星期天', labelPinyin: 'zuò xīngqītiān' },
        ],
        correctOptionId: 'b',
        explanation: '吃包子 (chī bāozi) means “to eat steamed buns.” Noodles use 吃 (chī), not 喝 (hē).',
      },
      {
        id: 'pg-4',
        promptEn: 'How would a university student read the date “July 15th, Wednesday” in natural speech?',
        options: [
          { id: 'a', labelZh: '七月十五号，星期三', labelPinyin: 'Qī yuè shíwǔ hào, xīngqīsān' },
          { id: 'b', labelZh: '十五号七月，星期三', labelPinyin: 'Shíwǔ hào qī yuè, xīngqīsān' },
          { id: 'c', labelZh: '星期三，十五号七月', labelPinyin: 'Xīngqīsān, shíwǔ hào qī yuè' },
        ],
        correctOptionId: 'a',
        explanation: 'Dates follow largest-to-smallest order: month 七月 (qī yuè) → date 十五号 (shíwǔ hào) → weekday 星期三 (xīngqīsān).',
      },
      {
        id: 'pg-5',
        promptEn: 'A friend texts the following message. Where does the friend say they are going?',
        promptZh: '晚饭我去那边买饺子和牛奶。',
        promptPinyin: 'Wǎnfàn wǒ qù nàbiān mǎi jiǎozi hé niúnǎi.',
        audioZh: '晚饭我去那边买饺子和牛奶。',
        options: [
          {
            id: 'a',
            labelZh: '那边 · 饺子 · 牛奶',
            labelPinyin: 'nàbiān · jiǎozi · niúnǎi',
            labelEn: 'Over there to buy dumplings and milk for dinner',
          },
          {
            id: 'b',
            labelZh: '休息 · 明天',
            labelPinyin: 'xiūxi · míngtiān',
            labelEn: 'Home to rest tomorrow morning',
          },
          {
            id: 'c',
            labelZh: '电话 · 超市',
            labelPinyin: 'diànhuà · chāoshì',
            labelEn: 'To make a phone call at the market',
          },
        ],
        correctOptionId: 'a',
        explanation: '晚饭 (wǎnfàn, dinner) + 去那边 (qù nàbiān, go over there) + 买饺子和牛奶 (mǎi jiǎozi hé niúnǎi, buy dumplings and milk).',
      },
      {
        id: 'pg-6',
        promptEn: 'How do you ask a classmate for their mobile number in Lesson 6?',
        audioZh: '你的手机号是多少？',
        options: [
          { id: 'a', labelZh: '你的手机号是多少？', labelPinyin: 'Nǐ de shǒujī hào shì duōshao?' },
          { id: 'b', labelZh: '你的手机几月几号？', labelPinyin: 'Nǐ de shǒujī jǐ yuè jǐ hào?' },
          { id: 'c', labelZh: '你的电话会做饭吗？', labelPinyin: 'Nǐ de diànhuà huì zuò fàn ma?' },
        ],
        correctOptionId: 'a',
        explanation: '你的手机号 (nǐ de shǒujī hào, your mobile number) + 是 (shì, is) + 多少 (duōshao, what)?',
      },
    ],
    culturalInsight: {
      title: 'The Scholar’s Pagoda',
      body: 'Across historic river towns, multi-tiered 文塔 (Wén Tǎ, Scholar’s Pagodas) stood at the bend of the water as symbols of literary perseverance. Each story climbed broadens your view of the city — and each Mandarin phrase deepens your connection to the people within it.',
    },
  },
];

export const ALL_VOCAB: VocabItem[] = DISTRICTS.flatMap((d) => d.vocabulary);

import { DISTRICTS, DialogueTurn, GrammarPoint, TrialQuestion, VocabItem } from './curriculum';
import { REALISTIC_ASSETS, TOTAL_LESSON_GAMES_COUNT } from './games';

export type LessonZoneId = 'intro' | 'vocab' | 'dialogue' | 'grammar' | 'practice';

export interface LessonZoneMeta {
  id: Exclude<LessonZoneId, 'intro'>;
  hanzi: string;
  pinyin: string;
  english: string;
  tagline: string;
  sealChar: string;
  sealPinyin: string;
  hotspotX: number; // % on hero lesson scene
  hotspotY: number; // % on hero lesson scene
  bgImage: string;
}

export interface DialogueScriptLine {
  id: string;
  speakerKey: 'a' | 'b';
  zh: string;
  pinyin: string;
  en: string;
}

export interface LessonCharacter {
  key: 'a' | 'b';
  zh: string;
  pinyin: string;
  en: string;
  role: string;
  portraitUrl: string;
}

export interface LessonWorldConfig {
  id: 'lesson-5' | 'lesson-6';
  numberLabel: string;
  numberZh: string;
  numberPinyin: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  themeSubtitle: string;
  heroImage: string;
  heroAlt: string;
  /** Distinct theme tokens so Lesson 5 and Lesson 6 feel like different locations in one world */
  palette: {
    overlayGradient: string;
    accentBg: string;
    accentBorder: string;
    accentText: string;
    surfaceTint: string;
    glowColor: string;
    badgeBg: string;
    timeMoodLabel: string;
    timeMoodZh: string;
    timeMoodPinyin: string;
  };
  zones: LessonZoneMeta[];
  characters: [LessonCharacter, LessonCharacter];
  fullDialogue: DialogueScriptLine[];
  interactiveTurns: DialogueTurn[];
  vocabulary: VocabItem[];
  grammar: GrammarPoint[];
  trial: TrialQuestion[];
  culturalHighlight: {
    title: string;
    zh: string;
    pinyin: string;
    body: string;
  };
}

export const LESSON_ASSETS = {
  lesson5Courtyard: '/src/assets/images/lesson5_courtyard_day_1798734761288.jpg',
  lesson6Street: '/src/assets/images/lesson6_shopping_street_1798734760832.jpg',
  charLin: '/src/assets/images/char_lin_xiansheng_1798734761184.jpg',
  charWang: '/src/assets/images/char_wang_shifu_1798734761461.jpg',
  charLiMin: '/src/assets/images/char_li_min_1798734761728.jpg',
  charChenAyi: '/src/assets/images/char_chen_ayi_1798734762389.jpg',
  courtyardDusk: '/src/assets/images/scene_courtyard_calendar_1798732960144.jpg',
  kitchen: REALISTIC_ASSETS.kitchenInterior,
  market: REALISTIC_ASSETS.supermarketInterior,
  teahouse: '/src/assets/images/scene_teahouse_bridge_1798732961363.jpg',
  calendarVeranda: REALISTIC_ASSETS.calendarVeranda,
  lanternSquareDusk: REALISTIC_ASSETS.lanternSquareDusk,
} as const;

const courtyard = DISTRICTS.find((d) => d.id === 'courtyard')!;
const kitchen = DISTRICTS.find((d) => d.id === 'kitchen')!;
const market = DISTRICTS.find((d) => d.id === 'market')!;
const teahouse = DISTRICTS.find((d) => d.id === 'teahouse')!;

export const LESSON_WORLDS: Record<'lesson-5' | 'lesson-6', LessonWorldConfig> = {
  'lesson-5': {
    id: 'lesson-5',
    numberLabel: 'Lesson 5',
    numberZh: '第五课',
    numberPinyin: 'Dì wǔ kè',
    titleZh: '今天我休息',
    titlePinyin: 'Jīntiān wǒ xiūxi',
    titleEn: 'Today I Am Off',
    themeSubtitle:
      'A peaceful sunlit courtyard where dates, quiet rest days, and homemade cooking unfold.',
    heroImage: LESSON_ASSETS.lesson5Courtyard,
    heroAlt:
      'Sunlit traditional Chinese residential courtyard with jade-green tiled roofs, bamboo, tea table, and hanging red wall calendar',
    palette: {
      overlayGradient:
        'linear-gradient(180deg, rgba(24, 45, 43, 0.56) 0%, rgba(24, 45, 43, 0.16) 40%, rgba(16, 32, 30, 0.86) 100%)',
      accentBg: 'bg-[#182D2B]',
      accentBorder: 'border-[#D5A34A]/65',
      accentText: 'text-[#E5C17B]',
      surfaceTint:
        'linear-gradient(180deg, rgba(241, 229, 204, 0.96) 0%, rgba(230, 218, 191, 0.95) 100%)',
      glowColor: 'rgba(213, 163, 74, 0.34)',
      badgeBg: 'bg-[#182D2B]',
      timeMoodLabel: 'Afternoon Courtyard Sunlight',
      timeMoodZh: '午后静院',
      timeMoodPinyin: 'Wǔhòu jìngyuàn',
    },
    zones: [
      {
        id: 'vocab',
        hanzi: '词汇屋',
        pinyin: 'Cíhuì wū',
        english: 'Vocabulary House',
        tagline: 'Explore 14 illustrated words for dates, rest, and cooking.',
        sealChar: '词',
        sealPinyin: 'cí',
        hotspotX: 34,
        hotspotY: 50,
        bgImage: REALISTIC_ASSETS.kitchenInterior,
      },
      {
        id: 'dialogue',
        hanzi: '对话亭',
        pinyin: 'Duìhuà tíng',
        english: 'Dialogue Pavilion',
        tagline: 'Listen to Mr. Lin and Master Wang at the courtyard tea table.',
        sealChar: '话',
        sealPinyin: 'huà',
        hotspotX: 56,
        hotspotY: 66,
        bgImage: LESSON_ASSETS.lesson5Courtyard,
      },
      {
        id: 'grammar',
        hanzi: '语法园',
        pinyin: 'Yǔfǎ yuán',
        english: 'Grammar Garden',
        tagline: 'Study date ordering, weekdays, and learned skills with 会 (huì).',
        sealChar: '法',
        sealPinyin: 'fǎ',
        hotspotX: 17,
        hotspotY: 64,
        bgImage: REALISTIC_ASSETS.calendarVeranda,
      },
      {
        id: 'practice',
        hanzi: '练习庭',
        pinyin: 'Liànxí tíng',
        english: 'Practice Courtyard',
        tagline: `Play ${TOTAL_LESSON_GAMES_COUNT} interactive games and missions beside the courtyard calendar.`,
        sealChar: '练',
        sealPinyin: 'liàn',
        hotspotX: 85,
        hotspotY: 45,
        bgImage: REALISTIC_ASSETS.kitchenInterior,
      },
    ],
    characters: [
      {
        key: 'a',
        zh: '林先生',
        pinyin: 'Lín xiānsheng',
        en: 'Mr. Lin',
        role: 'Courtyard Scholar',
        portraitUrl: LESSON_ASSETS.charLin,
      },
      {
        key: 'b',
        zh: '王师傅',
        pinyin: 'Wáng shīfu',
        en: 'Master Wang',
        role: 'Noodle & Dumpling Cook',
        portraitUrl: LESSON_ASSETS.charWang,
      },
    ],
    fullDialogue: [
      {
        id: 'l5-d1',
        speakerKey: 'a',
        zh: '你好！请问，今天几月几号？',
        pinyin: 'Nǐ hǎo! Qǐngwèn, jīntiān jǐ yuè jǐ hào?',
        en: 'Hello! May I ask, what is the date today?',
      },
      {
        id: 'l5-d2',
        speakerKey: 'b',
        zh: '今天十月十二号，星期日。',
        pinyin: 'Jīntiān shí yuè shí’èr hào, xīngqīrì.',
        en: 'Today is October 12th, Sunday.',
      },
      {
        id: 'l5-d3',
        speakerKey: 'a',
        zh: '太好了！今天星期天，我休息。你呢？',
        pinyin: 'Tài hǎo le! Jīntiān xīngqītiān, wǒ xiūxi. Nǐ ne?',
        en: 'Wonderful! Today is Sunday, so I am resting. And you?',
      },
      {
        id: 'l5-d4',
        speakerKey: 'b',
        zh: '我也休息。我会做饭，今天想做饺子和面条儿。',
        pinyin: 'Wǒ yě xiūxi. Wǒ huì zuò fàn, jīntiān xiǎng zuò jiǎozi hé miàntiáor.',
        en: 'I am resting too. I can cook, and today I want to make dumplings and noodles.',
      },
      {
        id: 'l5-d5',
        speakerKey: 'a',
        zh: '真不错！我还会做一些中国菜，我们一起做吧！',
        pinyin: 'Zhēn búcuò! Wǒ hái huì zuò yìxiē Zhōngguó cài, wǒmen yìqǐ zuò ba!',
        en: 'How great! I can also cook a few Chinese dishes — let us cook together!',
      },
    ],
    interactiveTurns: [...courtyard.dialogue, ...kitchen.dialogue],
    vocabulary: [...courtyard.vocabulary, ...kitchen.vocabulary],
    grammar: [...courtyard.grammar, ...kitchen.grammar],
    trial: [...courtyard.trial, ...kitchen.trial],
    culturalHighlight: {
      title: 'A Day of Rest & Shared Table',
      zh: '休息 · 团聚',
      pinyin: 'xiūxi · tuánjù',
      body: 'In traditional Chinese courtyards, rest days align the rhythm of the calendar with hospitality — pausing work, steeping warm tea, and folding 饺子 (jiǎozi) together.',
    },
  },

  'lesson-6': {
    id: 'lesson-6',
    numberLabel: 'Lesson 6',
    numberZh: '第六课',
    numberPinyin: 'Dì liù kè',
    titleZh: '你的手机号是多少？',
    titlePinyin: 'Nǐ de shǒujī hào shì duōshao?',
    titleEn: 'What Is Your Mobile Phone Number?',
    themeSubtitle:
      'A lively lantern-lit commercial street bustling with market stalls, warm dinners, phone numbers, and evening taxis.',
    heroImage: LESSON_ASSETS.lesson6Street,
    heroAlt:
      'Lively traditional Chinese commercial shopping street at evening with red lanterns, supermarket entrance, food stalls, and amber-green taxi',
    palette: {
      overlayGradient:
        'linear-gradient(180deg, rgba(16, 32, 30, 0.54) 0%, rgba(143, 32, 40, 0.14) 38%, rgba(22, 18, 16, 0.90) 100%)',
      accentBg: 'bg-[#8F2028]',
      accentBorder: 'border-[#E5C17B]/75',
      accentText: 'text-[#E5C17B]',
      surfaceTint:
        'linear-gradient(180deg, rgba(241, 229, 204, 0.96) 0%, rgba(235, 217, 186, 0.95) 100%)',
      glowColor: 'rgba(185, 104, 66, 0.40)',
      badgeBg: 'bg-[#8F2028]',
      timeMoodLabel: 'Evening Lantern Street',
      timeMoodZh: '华灯夜市',
      timeMoodPinyin: 'Huádēng yèshì',
    },
    zones: [
      {
        id: 'vocab',
        hanzi: '词汇铺',
        pinyin: 'Cíhuì pù',
        english: 'Vocabulary Shop',
        tagline: 'Browse 16 illustrated words for phones, market goods, and dinner.',
        sealChar: '货',
        sealPinyin: 'huò',
        hotspotX: 16,
        hotspotY: 56,
        bgImage: REALISTIC_ASSETS.supermarketInterior,
      },
      {
        id: 'dialogue',
        hanzi: '茶楼驿站',
        pinyin: 'Chálóu yìzhàn',
        english: 'Dialogue Teahouse',
        tagline: 'Follow Li Min and Auntie Chen chatting along the glowing street.',
        sealChar: '谈',
        sealPinyin: 'tán',
        hotspotX: 39,
        hotspotY: 50,
        bgImage: REALISTIC_ASSETS.lanternSquareDusk,
      },
      {
        id: 'grammar',
        hanzi: '街心书阁',
        pinyin: 'Jiēxīn shūgé',
        english: 'Grammar Study',
        tagline: 'Master 去 (qù) + place, polite 想 (xiǎng), and reading phone numbers with 幺 (yāo).',
        sealChar: '诀',
        sealPinyin: 'jué',
        hotspotX: 59,
        hotspotY: 36,
        bgImage: LESSON_ASSETS.lesson6Street,
      },
      {
        id: 'practice',
        hanzi: '夜市驿场',
        pinyin: 'Yèshì yìchǎng',
        english: 'Practice Courtyard',
        tagline: `Play ${TOTAL_LESSON_GAMES_COUNT} interactive games and shop missions along the evening market.`,
        sealChar: '试',
        sealPinyin: 'shì',
        hotspotX: 79,
        hotspotY: 66,
        bgImage: REALISTIC_ASSETS.supermarketInterior,
      },
    ],
    characters: [
      {
        key: 'a',
        zh: '李敏',
        pinyin: 'Lǐ Mǐn',
        en: 'Li Min',
        role: 'University Fellow',
        portraitUrl: LESSON_ASSETS.charLiMin,
      },
      {
        key: 'b',
        zh: '陈阿姨',
        pinyin: 'Chén āyí',
        en: 'Auntie Chen',
        role: 'Market Shopkeeper',
        portraitUrl: LESSON_ASSETS.charChenAyi,
      },
    ],
    fullDialogue: [
      {
        id: 'l6-d1',
        speakerKey: 'a',
        zh: '陈阿姨，晚上好！明天我想去超市买一些东西。',
        pinyin: 'Chén āyí, wǎnshang hǎo! Míngtiān wǒ xiǎng qù chāoshì mǎi yìxiē dōngxi.',
        en: 'Good evening, Auntie Chen! Tomorrow I want to go to the supermarket to buy some things.',
      },
      {
        id: 'l6-d2',
        speakerKey: 'b',
        zh: '欢迎！你想买牛奶还是包子？',
        pinyin: 'Huānyíng! Nǐ xiǎng mǎi niúnǎi háishi bāozi?',
        en: 'Welcome! Would you like to buy milk or steamed buns?',
      },
      {
        id: 'l6-d3',
        speakerKey: 'a',
        zh: '我都想买！请问包子在哪边？',
        pinyin: 'Wǒ dōu xiǎng mǎi! Qǐngwèn bāozi zài nǎbiān?',
        en: 'I would like both! May I ask which side the steamed buns are on?',
      },
      {
        id: 'l6-d4',
        speakerKey: 'b',
        zh: '包子在那边！晚饭你想吃什么？',
        pinyin: 'Bāozi zài nàbiān! Wǎnfàn nǐ xiǎng chī shénme?',
        en: 'The steamed buns are over there! What would you like to eat for dinner?',
      },
      {
        id: 'l6-d5',
        speakerKey: 'a',
        zh: '我想吃包子。对了，你的手机号是多少？',
        pinyin: 'Wǒ xiǎng chī bāozi. Duì le, nǐ de shǒujī hào shì duōshao?',
        en: 'I would like steamed buns. By the way, what is your mobile phone number?',
      },
      {
        id: 'l6-d6',
        speakerKey: 'b',
        zh: '我的手机号是138-0102-6678！',
        pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā!',
        en: 'My mobile number is 138-0102-6678!',
      },
    ],
    interactiveTurns: [...market.dialogue, ...teahouse.dialogue],
    vocabulary: [...market.vocabulary, ...teahouse.vocabulary],
    grammar: [...market.grammar, ...teahouse.grammar],
    trial: [...market.trial, ...teahouse.trial],
    culturalHighlight: {
      title: 'Street Life & Connecting Digits',
      zh: '东西 · 幺',
      pinyin: 'dōngxi · yāo',
      body: 'From Tang-dynasty East and West Markets (giving us 东西 (dōngxi) for everyday items) to modern mobile numbers read crisply with 幺 (yāo) for “1”, Chinese commercial streets blend timeless warmth with daily convenience.',
    },
  },
};

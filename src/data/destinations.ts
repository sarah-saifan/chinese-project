import { ASSETS } from './curriculum';

export type MainDestinationId = 'academy' | 'lantern-square' | 'training-world' | 'adventure-gate';

export interface CityDestination {
  id: MainDestinationId;
  hanziName: string;
  pinyinName: string;
  englishName: string;
  roleTitle: string;
  shortDesc: string;
  atmosphereQuoteZh: string;
  atmosphereQuotePinyin: string;
  atmosphereQuoteEn: string;
  imageUrl: string;
  /** Center position (%) directly over the painted building on city_panorama */
  mapX: number;
  mapY: number;
  /** Subtle radial spotlight dimensions for building emphasis on hover */
  glowWidth: number;
  glowHeight: number;
  sealChar: string;
  sealPinyin: string;
}

export interface AcademyLessonEntrance {
  id: 'lesson-5' | 'lesson-6';
  numberLabel: string;
  numberZh: string;
  numberPinyin: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  subtitle: string;
  imageUrl: string;
  highlights: {
    zh: string;
    pinyin: string;
    en: string;
  }[];
  culturalNote: string;
}

export interface UpcomingGamePavilion {
  id: 'lantern-listening' | 'sentence-courtyard' | 'market-match';
  indexLabel: string;
  titleZh: string;
  titlePinyin: string;
  titleEn: string;
  taglineZh: string;
  taglinePinyin: string;
  description: string;
  focusLabel: string;
  lanternChar: string;
  lanternPinyin: string;
}

export const CITY_DESTINATIONS: CityDestination[] = [
  {
    id: 'academy',
    hanziName: '书院',
    pinyinName: 'Shūyuàn',
    englishName: 'Chinese Academy',
    roleTitle: 'Learning Journey',
    shortDesc:
      'Step inside the scholar’s hall to explore New HSK Course 1, Lessons 5 and 6 at your own pace.',
    atmosphereQuoteZh: '学而时习之',
    atmosphereQuotePinyin: 'Xué ér shí xí zhī',
    atmosphereQuoteEn: 'To learn and practice in good time.',
    imageUrl: ASSETS.courtyard,
    mapX: 56,
    mapY: 33,
    glowWidth: 18,
    glowHeight: 38,
    sealChar: '学',
    sealPinyin: 'xué',
  },
  {
    id: 'lantern-square',
    hanziName: '灯市广场',
    pinyinName: 'Dēngshì Guǎngchǎng',
    englishName: 'Lantern Square',
    roleTitle: 'Game World',
    shortDesc:
      'A glowing festival square beneath crimson lanterns where three interactive Mandarin games are being prepared.',
    atmosphereQuoteZh: '灯火阑珊处',
    atmosphereQuotePinyin: 'Dēnghuǒ lánshān chù',
    atmosphereQuoteEn: 'Where the evening lanterns warmly gleam.',
    imageUrl: ASSETS.market,
    mapX: 75,
    mapY: 62,
    glowWidth: 22,
    glowHeight: 32,
    sealChar: '乐',
    sealPinyin: 'lè',
  },
  {
    id: 'training-world',
    hanziName: '演练天地',
    pinyinName: 'Yǎnliàn Tiāndì',
    englishName: 'Training World',
    roleTitle: 'Interactive Practice Realm',
    shortDesc:
      'Enter six immersive experiences — Balloon Challenge, Time Traveler, Puzzle Master, Mystery Box, Acting Studio, and Phone Chat — plus focused skill benches.',
    atmosphereQuoteZh: '温故而知新',
    atmosphereQuotePinyin: 'Wēn gù ér zhī xīn',
    atmosphereQuoteEn: 'By revisiting what you know, you master what comes next.',
    imageUrl: ASSETS.courtyard,
    mapX: 40,
    mapY: 64,
    glowWidth: 20,
    glowHeight: 30,
    sealChar: '练',
    sealPinyin: 'liàn',
  },
  {
    id: 'adventure-gate',
    hanziName: '冒险之门',
    pinyinName: 'Màoxiǎn zhī Mén',
    englishName: 'Adventure Gate',
    roleTitle: 'Final Exam',
    shortDesc:
      'A quiet, mist-wrapped threshold waiting at the edge of the city for the final examination.',
    atmosphereQuoteZh: '千里之行，始于足下',
    atmosphereQuotePinyin: 'Qiān lǐ zhī xíng, shǐ yú zú xià',
    atmosphereQuoteEn: 'A journey of a thousand miles begins with a single step.',
    imageUrl: ASSETS.heroGate,
    mapX: 19,
    mapY: 59,
    glowWidth: 20,
    glowHeight: 32,
    sealChar: '门',
    sealPinyin: 'mén',
  },
];

export const ACADEMY_LESSONS: AcademyLessonEntrance[] = [
  {
    id: 'lesson-5',
    numberLabel: 'Lesson 5',
    numberZh: '第五课',
    numberPinyin: 'Dì wǔ kè',
    titleZh: '今天我休息',
    titlePinyin: 'Jīntiān wǒ xiūxi',
    titleEn: 'Today I Am Off',
    subtitle: 'Dates, days of the week, resting, and talking about cooking skills.',
    imageUrl: ASSETS.kitchen,
    highlights: [
      { zh: '星期日 / 星期天', pinyin: 'xīngqīrì / xīngqītiān', en: 'Sunday' },
      { zh: '会做饭', pinyin: 'huì zuò fàn', en: 'know how to cook' },
      { zh: '面条儿 · 饺子', pinyin: 'miàntiáor · jiǎozi', en: 'noodles · dumplings' },
    ],
    culturalNote:
      'A tranquil chapter doorway connecting daily calendar rhythms with the warmth of homemade meals on a rest day.',
  },
  {
    id: 'lesson-6',
    numberLabel: 'Lesson 6',
    numberZh: '第六课',
    numberPinyin: 'Dì liù kè',
    titleZh: '你的手机号是多少？',
    titlePinyin: 'Nǐ de shǒujī hào shì duōshao?',
    titleEn: 'What Is Your Mobile Phone Number?',
    subtitle: 'Exchanging phone numbers, tomorrow’s plans, and buying evening provisions.',
    imageUrl: ASSETS.teahouse,
    highlights: [
      { zh: '手机号 · 电话', pinyin: 'shǒujī hào · diànhuà', en: 'mobile number · telephone' },
      { zh: '明天去哪儿', pinyin: 'míngtiān qù nǎr', en: 'where to go tomorrow' },
      { zh: '买东西 · 包子', pinyin: 'mǎi dōngxi · bāozi', en: 'buy things · steamed buns' },
    ],
    culturalNote:
      'A lively chapter doorway bridging bridge-side conversations, sharing digits with 幺 (yāo), and wandering the evening market.',
  },
];

export const UPCOMING_GAMES: UpcomingGamePavilion[] = [
  {
    id: 'lantern-listening',
    indexLabel: 'Listening',
    titleZh: '听音寻灯',
    titlePinyin: 'Tīng yīn xún dēng',
    titleEn: 'Listening Detective',
    taglineZh: '听声音，选词语',
    taglinePinyin: 'Tīng shēngyīn, xuǎn cíyǔ',
    description:
      'Listen to spoken Chinese from Lessons 5 and 6 and choose the matching word.',
    focusLabel: 'Listening · Play Now',
    lanternChar: '听',
    lanternPinyin: 'tīng',
  },
  {
    id: 'sentence-courtyard',
    indexLabel: 'Sentence Building',
    titleZh: '拼句长廊',
    titlePinyin: 'Pīn jù cháng láng',
    titleEn: 'Sentence Builder',
    taglineZh: '连词成句',
    taglinePinyin: 'Lián cí chéng jù',
    description:
      'Put the Chinese words in the right order to build sentences from Lessons 5 and 6.',
    focusLabel: 'Sentence Building · Play Now',
    lanternChar: '句',
    lanternPinyin: 'jù',
  },
  {
    id: 'market-match',
    indexLabel: 'Vocabulary & Memory',
    titleZh: '夜市寻宝',
    titlePinyin: 'Yèshì xúnbǎo',
    titleEn: 'Word Matching & Memory',
    taglineZh: '词义配对 · 记忆翻牌',
    taglinePinyin: 'Cíyì pèiduì · Jìyì fānpái',
    description:
      'Match Chinese words with their meanings, or flip tiles to remember and find pairs.',
    focusLabel: 'Vocabulary & Memory · Play Now',
    lanternChar: '词',
    lanternPinyin: 'cí',
  },
];

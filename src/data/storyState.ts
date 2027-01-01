export type L6SceneId = 'street' | 'supermarket' | 'food-stall';

export interface InventoryItem {
  id: 'shopping-list' | 'milk' | 'baozi' | 'phone-card';
  vocabId?: string;
  zh: string;
  pinyin: string;
  en: string;
  noteEn: string;
  acquiredAt: string;
}

export interface L6StoryFlags {
  metLiMin: boolean;
  hasShoppingList: boolean;
  talkedToAuntie: boolean;
  talkedToMrLin: boolean;
  inspectedNoticeBoard: boolean;
  inspectedSnacks: boolean;
  arrangedSign: boolean;
  collectedMilk: boolean;
  collectedBaozi: boolean;
  deliveredToLiMin: boolean;
  exchangedPhone: boolean;
  completedDinner: boolean;
}

export interface L6VocabDiscovery {
  zh: string;
  pinyin: string;
  en: string;
}

export interface L6StoryState {
  currentScene: L6SceneId;
  playerPos: { x: number; y: number };
  facing: 'left' | 'right';
  inventory: InventoryItem[];
  discoveredLocations: L6SceneId[];
  discoveredVocab: L6VocabDiscovery[];
  flags: L6StoryFlags;
  metCharacters: ('li-min' | 'chen-ayi' | 'lin-xiansheng')[];
  storyLog: string[];
}

export const STORY_STORAGE_KEY = 'zhongguo_zhilv_l6_story_v1';

export const TRAVELER_AVATAR = {
  portraitUrl: '/src/assets/images/char_traveler_avatar_1798739049156.jpg',
  zh: '旅人',
  pinyin: 'Lǚrén',
  en: 'Traveler (You)',
};

export const INITIAL_L6_STORY_STATE: L6StoryState = {
  currentScene: 'street',
  playerPos: { x: 240, y: 490 },
  facing: 'right',
  inventory: [],
  discoveredLocations: ['street'],
  discoveredVocab: [],
  flags: {
    metLiMin: false,
    hasShoppingList: false,
    talkedToAuntie: false,
    talkedToMrLin: false,
    inspectedNoticeBoard: false,
    inspectedSnacks: false,
    arrangedSign: false,
    collectedMilk: false,
    collectedBaozi: false,
    deliveredToLiMin: false,
    exchangedPhone: false,
    completedDinner: false,
  },
  metCharacters: [],
  storyLog: ['Arrived on the lantern-lit shopping street before dinner.'],
};

export function createFreshL6StoryState(): L6StoryState {
  return {
    currentScene: 'street',
    playerPos: { x: 240, y: 490 },
    facing: 'right',
    inventory: [],
    discoveredLocations: ['street'],
    discoveredVocab: [],
    flags: { ...INITIAL_L6_STORY_STATE.flags },
    metCharacters: [],
    storyLog: ['Arrived on the lantern-lit shopping street before dinner.'],
  };
}

export function loadL6StoryState(): L6StoryState {
  if (typeof window === 'undefined') return INITIAL_L6_STORY_STATE;
  try {
    const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return INITIAL_L6_STORY_STATE;
    const parsed = JSON.parse(raw) as Partial<L6StoryState>;
    const scene: L6SceneId =
      parsed.currentScene === 'supermarket' || parsed.currentScene === 'food-stall'
        ? parsed.currentScene
        : 'street';
    const defaultPos =
      scene === 'supermarket' ? { x: 180, y: 490 } : { x: 240, y: 490 };
    const pos =
      parsed.playerPos &&
      typeof parsed.playerPos.x === 'number' &&
      typeof parsed.playerPos.y === 'number'
        ? parsed.playerPos
        : defaultPos;

    return {
      currentScene: scene,
      playerPos: pos,
      facing: parsed.facing === 'left' ? 'left' : 'right',
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      discoveredLocations: Array.isArray(parsed.discoveredLocations)
        ? parsed.discoveredLocations
        : ['street'],
      discoveredVocab: Array.isArray(parsed.discoveredVocab)
        ? parsed.discoveredVocab
        : [],
      flags: {
        ...INITIAL_L6_STORY_STATE.flags,
        ...(parsed.flags || {}),
      },
      metCharacters: Array.isArray(parsed.metCharacters) ? parsed.metCharacters : [],
      storyLog: Array.isArray(parsed.storyLog) ? parsed.storyLog : [],
    };
  } catch {
    return INITIAL_L6_STORY_STATE;
  }
}

export function saveL6StoryState(state: L6StoryState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function addInventoryItem(
  state: L6StoryState,
  item: Omit<InventoryItem, 'acquiredAt'>
): InventoryItem[] {
  if (state.inventory.some((i) => i.id === item.id)) return state.inventory;
  return [...state.inventory, { ...item, acquiredAt: new Date().toISOString() }];
}

export function addDiscoveredVocab(
  list: L6VocabDiscovery[],
  entry: L6VocabDiscovery
): L6VocabDiscovery[] {
  if (list.some((v) => v.zh === entry.zh)) return list;
  return [...list, entry];
}

export interface QuestStep {
  id: string;
  zh: string;
  pinyin: string;
  en: string;
  detailEn: string;
  status: 'completed' | 'active' | 'locked';
}

export function deriveL6QuestSteps(flags: L6StoryFlags): QuestStep[] {
  const hasBothItems = flags.collectedMilk && flags.collectedBaozi;
  return [
    {
      id: 'meet-limin',
      zh: '会见李敏',
      pinyin: 'Huìjiàn Lǐ Mǐn',
      en: 'Walk East & Meet Li Min',
      detailEn: 'Explore the evening street, approach Li Min, and take her shopping list.',
      status: flags.hasShoppingList ? 'completed' : 'active',
    },
    {
      id: 'enter-market',
      zh: '进入超市',
      pinyin: 'Jìnrù chāoshì',
      en: 'Enter the Corner Supermarket',
      detailEn: 'Walk to the glowing shop doorway and speak with Auntie Chen behind the counter.',
      status: flags.talkedToAuntie
        ? 'completed'
        : flags.hasShoppingList
        ? 'active'
        : 'locked',
    },
    {
      id: 'collect-items',
      zh: '买牛奶和包子',
      pinyin: 'Mǎi niúnǎi hé bāozi',
      en: 'Explore Aisles for Milk & Buns',
      detailEn: 'Navigate around the shelves to discover and collect both requested items.',
      status: hasBothItems
        ? 'completed'
        : flags.hasShoppingList
        ? 'active'
        : 'locked',
    },
    {
      id: 'return-limin',
      zh: '回到街上找李敏',
      pinyin: 'Huídào jiēshàng zhǎo Lǐ Mǐn',
      en: 'Return to Li Min & Exchange Number',
      detailEn: 'Exit to the street, deliver the groceries, and save her mobile number (yāo = 1).',
      status: flags.exchangedPhone
        ? 'completed'
        : hasBothItems
        ? 'active'
        : 'locked',
    },
    {
      id: 'evening-dinner',
      zh: '吃晚饭',
      pinyin: 'Chī wǎnfàn',
      en: 'Walk to the Food Stall for Dinner',
      detailEn: 'Visit the newly lit evening stall to conclude the chapter.',
      status: flags.completedDinner
        ? 'completed'
        : flags.exchangedPhone
        ? 'active'
        : 'locked',
    },
  ];
}

export function getActiveObjective(flags: L6StoryFlags): QuestStep {
  const steps = deriveL6QuestSteps(flags);
  return steps.find((s) => s.status === 'active') || steps[steps.length - 1];
}

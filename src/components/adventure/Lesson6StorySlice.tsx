import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Compass,
  DoorOpen,
  Flame,
  Hammer,
  ScrollText,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { REALISTIC_ASSETS } from '../../data/games';
import {
  STREET_LAYOUT,
  SUPERMARKET_LAYOUT,
  WorldEntity,
  findNearestInteractable,
  resolveMovement,
} from '../../data/l6WorldLayout';
import { LESSON_WORLDS, LessonZoneId } from '../../data/lessonWorlds';
import {
  INITIAL_L6_STORY_STATE,
  L6SceneId,
  L6StoryState,
  TRAVELER_AVATAR,
  addDiscoveredVocab,
  addInventoryItem,
  getActiveObjective,
  loadL6StoryState,
  saveL6StoryState,
} from '../../data/storyState';
import { playChime, playFootstep, speakMandarin } from '../../utils/audio';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { AdventureJournalDrawer } from './AdventureJournalDrawer';
import { InWorldDialogueBar, InWorldDialoguePayload } from './InWorldDialogueBar';
import { TravelBagBar } from './TravelBagBar';
import { TravelerSprite } from './TravelerSprite';

interface Lesson6StorySliceProps {
  muted: boolean;
  onOpenClassicZone: (zone: LessonZoneId) => void;
  onZoneComplete?: (zoneKey: string) => void;
  onBackToAcademy: () => void;
}

const SIGN_WORDS = [
  { id: 'w-go', zh: '去超市', pinyin: 'qù chāoshì' },
  { id: 'w-i', zh: '我', pinyin: 'wǒ' },
  { id: 'w-buy', zh: '买牛奶。', pinyin: 'mǎi niúnǎi.' },
];
const SIGN_ORDER = ['w-i', 'w-go', 'w-buy'];

const MOVE_SPEED = 235; // world px / second
const FOOTSTEP_INTERVAL_MS = 290;
const STAGE_HEIGHT = 600;

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

export const Lesson6StorySlice: React.FC<Lesson6StorySliceProps> = ({
  muted,
  onOpenClassicZone,
  onZoneComplete,
  onBackToAcademy,
}) => {
  const [story, setStory] = useState<L6StoryState>(loadL6StoryState);
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>(
    () => loadL6StoryState().playerPos
  );
  const [facing, setFacing] = useState<'left' | 'right'>(() => loadL6StoryState().facing);
  const [isMoving, setIsMoving] = useState(false);
  const [viewW, setViewW] = useState(1100);
  const [ripple, setRipple] = useState<ClickRipple | null>(null);

  const [dialogue, setDialogue] = useState<InWorldDialoguePayload | null>(null);
  const [showJournal, setShowJournal] = useState(false);
  const [showListSlip, setShowListSlip] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showSignPuzzle, setShowSignPuzzle] = useState(false);
  const [signPicked, setSignPicked] = useState<string[]>([]);
  const [signFeedback, setSignFeedback] = useState<string | null>(null);
  const [sceneFade, setSceneFade] = useState(false);
  const [worldToast, setWorldToast] = useState<{
    zh: string;
    pinyin: string;
    en: string;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const targetRef = useRef<{ x: number; y: number; pendingEntityId?: string } | null>(null);
  const posRef = useRef(playerPos);
  const facingRef = useRef(facing);
  const movingRef = useRef(false);
  const lastStepTimeRef = useRef(0);
  const rippleIdRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);
  const interactRef = useRef<(entityId: string) => void>(() => {});
  const storyRef = useRef(story);
  const mutedRef = useRef(muted);

  const [liMin, chenAyi] = LESSON_WORLDS['lesson-6'].characters;
  const [mrLin] = LESSON_WORLDS['lesson-5'].characters;

  const isStreet = story.currentScene === 'street';
  const layout = isStreet ? STREET_LAYOUT : SUPERMARKET_LAYOUT;
  const layoutRef = useRef(layout);
  const isStreetRef = useRef(isStreet);
  const uiBlocked = Boolean(
    dialogue || showJournal || showListSlip || showNoticeModal || showSignPuzzle || sceneFade
  );
  const uiBlockedRef = useRef(uiBlocked);

  useEffect(() => {
    storyRef.current = story;
    saveL6StoryState(story);
  }, [story]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    layoutRef.current = layout;
    isStreetRef.current = isStreet;
  }, [layout, isStreet]);

  useEffect(() => {
    uiBlockedRef.current = uiBlocked;
    if (uiBlocked) {
      keysRef.current.clear();
      dpadRef.current = { up: false, down: false, left: false, right: false };
      targetRef.current = null;
      if (movingRef.current) {
        movingRef.current = false;
        setIsMoving(false);
      }
    }
  }, [uiBlocked]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Measure viewport width so horizontal camera clamps cleanly on desktop & mobile
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setViewW(el.clientWidth || 1000);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const notifyWorld = useCallback((zh: string, pinyin: string, en: string) => {
    setWorldToast({ zh, pinyin, en });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setWorldToast(null), 3200);
  }, []);

  const logEntry = (prev: L6StoryState, line: string): string[] => {
    if (prev.storyLog[0] === line) return prev.storyLog;
    return [line, ...prev.storyLog].slice(0, 12);
  };

  const commitPosition = useCallback((pos: { x: number; y: number }, dir: 'left' | 'right') => {
    setStory((prev) => ({ ...prev, playerPos: pos, facing: dir }));
  }, []);

  const transitionScene = useCallback(
    (nextScene: L6SceneId, startPos: { x: number; y: number }, startFacing: 'left' | 'right') => {
      targetRef.current = null;
      keysRef.current.clear();
      setDialogue(null);
      setSceneFade(true);
      playChime('enter', mutedRef.current);

      window.setTimeout(() => {
        posRef.current = startPos;
        facingRef.current = startFacing;
        setPlayerPos(startPos);
        setFacing(startFacing);
        setStory((prev) => ({
          ...prev,
          currentScene: nextScene,
          playerPos: startPos,
          facing: startFacing,
          discoveredLocations: prev.discoveredLocations.includes(nextScene)
            ? prev.discoveredLocations
            : [...prev.discoveredLocations, nextScene],
        }));
        window.setTimeout(() => setSceneFade(false), 120);
      }, 240);
    },
    []
  );

  /* -------------------------- Entity Interactions -------------------------- */

  const handleTalkMrLin = useCallback(() => {
    playChime('select', mutedRef.current);
    speakMandarin('今天我休息。', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, talkedToMrLin: true },
      metCharacters: prev.metCharacters.includes('lin-xiansheng')
        ? prev.metCharacters
        : [...prev.metCharacters, 'lin-xiansheng'],
      discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
        zh: '休息',
        pinyin: 'xiūxi',
        en: 'rest / day off',
      }),
      storyLog: logEntry(prev, 'Greeted Mr. Lin enjoying his quiet evening off near the planter.'),
    }));
    setDialogue({
      speakerNameZh: mrLin.zh,
      speakerNamePinyin: mrLin.pinyin,
      speakerNameEn: mrLin.en,
      speakerPortrait: mrLin.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '今天我休息。',
      textbookPinyin: 'Jīntiān wǒ xiūxi.',
      narrationEn:
        'A familiar scholar from the sunlit courtyard waves calmly from beside the planter. He is taking a quiet evening stroll before dinner.',
      choices: [
        {
          id: 'lin-next-plan',
          zh: '明天我想去超市买东西。',
          pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
          en: 'Tell him about your shopping errand',
          isTextbook: true,
          onSelect: () => {
            playChime('correct', mutedRef.current);
            setDialogue({
              speakerNameZh: mrLin.zh,
              speakerNamePinyin: mrLin.pinyin,
              speakerNameEn: mrLin.en,
              speakerPortrait: mrLin.portraitUrl,
              sourceTag: 'story',
              textbookZh: '超市那边有牛奶。',
              textbookPinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
              narrationEn:
                'He nods east along the lantern street toward Li Min and the Corner Supermarket doorway.',
              continueLabel: 'Thank Him',
              onContinue: () => setDialogue(null),
            });
          },
        },
        {
          id: 'lin-close',
          en: 'Continue exploring the street',
          onSelect: () => setDialogue(null),
        },
      ],
    });
  }, [mrLin]);

  const handleTalkLiMin = useCallback(() => {
    const s = storyRef.current;
    playChime('select', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, metLiMin: true },
      metCharacters: prev.metCharacters.includes('li-min')
        ? prev.metCharacters
        : [...prev.metCharacters, 'li-min'],
    }));

    // Phase C: Returning with both milk & buns
    if (s.flags.collectedMilk && s.flags.collectedBaozi && !s.flags.exchangedPhone) {
      setDialogue({
        speakerNameZh: liMin.zh,
        speakerNamePinyin: liMin.pinyin,
        speakerNameEn: liMin.en,
        speakerPortrait: liMin.portraitUrl,
        sourceTag: 'textbook',
        textbookZh: '你的手机号是多少？',
        textbookPinyin: 'Nǐ de shǒujī hào shì duōshao?',
        narrationEn:
          'Li Min smiles warmly as you unpack the chilled milk and warm steamed buns. Before dinner, she asks for your mobile number so you can stay in touch.',
        choices: [
          {
            id: 'share-phone',
            zh: '我的手机号是138-0102-6678。',
            pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
            en: 'Share your number (read digit 1 as yao)',
            isTextbook: true,
            onSelect: () => {
              playChime('seal', mutedRef.current);
              speakMandarin('太好了！我记下了，明天见！', mutedRef.current);
              setStory((prev) => ({
                ...prev,
                flags: {
                  ...prev.flags,
                  deliveredToLiMin: true,
                  exchangedPhone: true,
                },
                inventory: addInventoryItem(prev, {
                  id: 'phone-card',
                  vocabId: 'l6-shouji',
                  zh: '手机号',
                  pinyin: 'shǒujī hào',
                  en: 'Phone Note (138-0102-6678)',
                  noteEn: 'Saved after exchanging numbers — read 1 aloud as yao.',
                }),
                discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
                  zh: '手机号',
                  pinyin: 'shǒujī hào',
                  en: 'mobile phone number',
                }),
                storyLog: logEntry(
                  prev,
                  'Delivered milk and steamed buns to Li Min and exchanged phone numbers. The food stall is now glowing for dinner!'
                ),
              }));
              onZoneComplete?.('lesson-6:dialogue');
              notifyWorld('晚饭食摊已亮灯', 'Wǎnfàn shítān yǐ liàngdēng', 'Food Stall Unlocked!');
              setDialogue({
                speakerNameZh: liMin.zh,
                speakerNamePinyin: liMin.pinyin,
                speakerNameEn: liMin.en,
                speakerPortrait: liMin.portraitUrl,
                sourceTag: 'textbook',
                textbookZh: '太好了！我记下了，明天见！',
                textbookPinyin: 'Tài hǎo le! Wǒ jìxià le, míngtiān jiàn!',
                narrationEn:
                  'Her phone card is tucked into your Travel Bag. Walk east along the lanterns — the Lantern Food Stall is now warm and open for dinner!',
                continueLabel: 'Walk to the Stall',
                onContinue: () => setDialogue(null),
              });
            },
          },
          {
            id: 'wrong-phone-q',
            zh: '我的手机号是几？',
            pinyin: 'Wǒ de shǒujī hào shì jǐ?',
            en: 'Try answering with ji',
            onSelect: () => {
              playChime('wrong', mutedRef.current);
              setDialogue({
                speakerNameZh: liMin.zh,
                speakerNamePinyin: liMin.pinyin,
                speakerNameEn: liMin.en,
                speakerPortrait: liMin.portraitUrl,
                sourceTag: 'textbook',
                textbookZh: '问电话号码要用“多少”，回答的时候把“1”读作“yāo”。',
                textbookPinyin:
                  'Wèn diànhuà hàomǎ yào yòng “duōshao”, huídá de shíhou bǎ “1” dú zuò “yāo”.',
                narrationEn: 'She laughs gently and encourages you to read the digits aloud.',
                continueLabel: 'Try Again',
                onContinue: handleTalkLiMin,
              });
            },
          },
        ],
      });
      return;
    }

    // Phase D: After exchanging phone numbers
    if (s.flags.exchangedPhone) {
      setDialogue({
        speakerNameZh: liMin.zh,
        speakerNamePinyin: liMin.pinyin,
        speakerNameEn: liMin.en,
        speakerPortrait: liMin.portraitUrl,
        sourceTag: 'textbook',
        textbookZh: '明天你想去哪儿？',
        textbookPinyin: 'Míngtiān nǐ xiǎng qù nǎr?',
        narrationEn: s.flags.completedDinner
          ? 'Thank you for helping with dinner tonight! Keep strolling the street or visit the Academy study pavilions anytime.'
          : 'Walk east past the notice board to the glowing Lantern Food Stall when you are ready for dinner!',
        choices: [
          {
            id: 'tomorrow-plan',
            zh: '明天我想去超市买东西。',
            pinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
            en: 'Plan to visit the supermarket tomorrow',
            isTextbook: true,
            onSelect: () => {
              playChime('correct', mutedRef.current);
              speakMandarin('明天见！', mutedRef.current);
              setDialogue(null);
            },
          },
          {
            id: 'close-chat',
            en: 'Continue exploring',
            onSelect: () => setDialogue(null),
          },
        ],
      });
      return;
    }

    // Phase B: Already has list, still shopping
    if (s.flags.hasShoppingList) {
      const missing = [
        !s.flags.collectedMilk ? 'milk' : null,
        !s.flags.collectedBaozi ? 'steamed buns' : null,
      ].filter(Boolean);
      setDialogue({
        speakerNameZh: liMin.zh,
        speakerNamePinyin: liMin.pinyin,
        speakerNameEn: liMin.en,
        speakerPortrait: liMin.portraitUrl,
        sourceTag: 'story',
        textbookZh: '超市那边有牛奶。',
        textbookPinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
        narrationEn: `Still need ${missing.join(' and ')} inside the Corner Supermarket west of here. Auntie Chen behind the counter can guide you to the right shelves.`,
        continueLabel: 'Got It',
        onContinue: () => setDialogue(null),
      });
      return;
    }

    // Phase A: First meeting — receive the Shopping List
    setDialogue({
      speakerNameZh: liMin.zh,
      speakerNamePinyin: liMin.pinyin,
      speakerNameEn: liMin.en,
      speakerPortrait: liMin.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '明天我想去超市买东西。',
      textbookPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
      narrationEn:
        'Good evening! I lost track of time before dinner. Could you take my shopping list west to the Corner Supermarket and pick up milk and steamed buns?',
      choices: [
        {
          id: 'take-list',
          zh: '好的，我去超市买东西！',
          pinyin: 'Hǎo de, wǒ qù chāoshì mǎi dōngxi!',
          en: 'Take the Shopping List and help Li Min',
          onSelect: () => {
            playChime('correct', mutedRef.current);
            setStory((prev) => ({
              ...prev,
              flags: { ...prev.flags, hasShoppingList: true },
              inventory: addInventoryItem(prev, {
                id: 'shopping-list',
                vocabId: 'l6-dongxi',
                zh: '购物单',
                pinyin: 'gòuwù dān',
                en: 'Shopping List',
                noteEn: 'Click in your Travel Bag anytime to check off Milk & Buns.',
              }),
              discoveredVocab: addDiscoveredVocab(
                addDiscoveredVocab(prev.discoveredVocab, {
                  zh: '超市',
                  pinyin: 'chāoshì',
                  en: 'supermarket',
                }),
                { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' }
              ),
              storyLog: logEntry(
                prev,
                'Received the shopping list from Li Min. Walk west to enter the Corner Supermarket!'
              ),
            }));
            notifyWorld('得到购物单', 'Dédào gòuwù dān', 'Shopping List Added!');
            setShowListSlip(true);
            setDialogue(null);
          },
        },
        {
          id: 'ask-list-first',
          en: 'Ask what is on the list first',
          onSelect: () => {
            playChime('select', mutedRef.current);
            setDialogue({
              speakerNameZh: liMin.zh,
              speakerNamePinyin: liMin.pinyin,
              speakerNameEn: liMin.en,
              speakerPortrait: liMin.portraitUrl,
              sourceTag: 'story',
              textbookZh: '我想买一些包子和牛奶。',
              textbookPinyin: 'Wǒ xiǎng mǎi yìxiē bāozi hé niúnǎi.',
              narrationEn:
                'We need two items tonight: chilled milk and warm steamed buns. Auntie Chen knows where each shelf sits inside.',
              continueLabel: 'Take the Shopping List',
              onContinue: () => {
                playChime('correct', mutedRef.current);
                setStory((prev) => ({
                  ...prev,
                  flags: { ...prev.flags, hasShoppingList: true },
                  inventory: addInventoryItem(prev, {
                    id: 'shopping-list',
                    vocabId: 'l6-dongxi',
                    zh: '购物单',
                    pinyin: 'gòuwù dān',
                    en: 'Shopping List',
                    noteEn: 'Click in your Travel Bag anytime to check off Milk & Buns.',
                  }),
                  discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
                    zh: '超市',
                    pinyin: 'chāoshì',
                    en: 'supermarket',
                  }),
                  storyLog: logEntry(
                    prev,
                    'Received the shopping list from Li Min. Enter the Corner Supermarket!'
                  ),
                }));
                notifyWorld('得到购物单', 'Dédào gòuwù dān', 'Shopping List Added!');
                setShowListSlip(true);
                setDialogue(null);
              },
            });
          },
        },
      ],
    });
  }, [liMin, notifyWorld, onZoneComplete]);

  const handleEnterSupermarket = useCallback(() => {
    const s = storyRef.current;
    if (!s.flags.hasShoppingList) {
      playChime('select', mutedRef.current);
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        narrationEn:
          'The Corner Supermarket glows warmly inside, though I do not know what Li Min needs yet. I should walk east to speak with her under the lanterns first.',
        continueLabel: 'Okay',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    transitionScene('supermarket', { x: 155, y: 495 }, 'right');
  }, [transitionScene]);

  const handleInspectNoticeBoard = useCallback(() => {
    playChime('select', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, inspectedNoticeBoard: true },
      discoveredVocab: [
        { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
        { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
        { zh: '那边', pinyin: 'nàbiān', en: 'over there' },
      ].reduce((acc, w) => addDiscoveredVocab(acc, w), prev.discoveredVocab),
      storyLog: logEntry(prev, 'Read the evening street notice board and recorded 4 useful signs.'),
    }));
    setShowNoticeModal(true);
  }, []);

  const handleOpenFoodStall = useCallback(() => {
    const s = storyRef.current;
    if (!s.flags.exchangedPhone) {
      playChime('select', mutedRef.current);
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        narrationEn:
          'The food stall lanterns are dimmed until evening service opens. I should deliver the groceries to Li Min and exchange numbers first.',
        continueLabel: 'Okay',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    playChime('correct', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      discoveredLocations: prev.discoveredLocations.includes('food-stall')
        ? prev.discoveredLocations
        : [...prev.discoveredLocations, 'food-stall'],
    }));
    setDialogue({
      speakerNameZh: chenAyi.zh,
      speakerNamePinyin: chenAyi.pinyin,
      speakerNameEn: chenAyi.en,
      speakerPortrait: chenAyi.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '你晚饭想吃什么？',
      textbookPinyin: 'Nǐ wǎnfàn xiǎng chī shénme?',
      narrationEn:
        'Steam curls beneath the warm lanterns as Auntie Chen welcomes you and Li Min to the wooden evening table.',
      choices: [
        {
          id: 'order-baozi',
          zh: '晚饭我想吃包子。',
          pinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
          en: 'Complete the evening dinner chapter!',
          isTextbook: true,
          onSelect: () => {
            playChime('seal', mutedRef.current);
            speakMandarin('我们去那边吃晚饭吧。', mutedRef.current);
            setStory((prev) => ({
              ...prev,
              flags: { ...prev.flags, completedDinner: true },
              discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
                zh: '晚饭',
                pinyin: 'wǎnfàn',
                en: 'dinner',
              }),
              storyLog: logEntry(
                prev,
                'Completed The Lost Shopping List chapter over warm dinner with Li Min and Auntie Chen!'
              ),
            }));
            onZoneComplete?.('lesson-6:vocab');
            notifyWorld('华灯夜市成', 'Huádēng yèshì chéng', 'Chapter Complete!');
            setDialogue({
              speakerNameZh: liMin.zh,
              speakerNamePinyin: liMin.pinyin,
              speakerNameEn: liMin.en,
              speakerPortrait: liMin.portraitUrl,
              sourceTag: 'textbook',
              textbookZh: '我们去那边吃晚饭吧。',
              textbookPinyin: 'Wǒmen qù nàbiān chī wǎnfàn ba.',
              narrationEn:
                'Chapter complete! Keep wandering the street, check your Travel Journal, or step into the Academy study rooms and mini-games anytime.',
              continueLabel: 'Stay on the Street',
              onContinue: () => setDialogue(null),
            });
          },
        },
      ],
    });
  }, [chenAyi, liMin, notifyWorld, onZoneComplete]);

  const handleTalkAuntie = useCallback(() => {
    const s = storyRef.current;
    playChime('select', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      metCharacters: prev.metCharacters.includes('chen-ayi')
        ? prev.metCharacters
        : [...prev.metCharacters, 'chen-ayi'],
    }));

    if (s.flags.collectedMilk && s.flags.collectedBaozi) {
      setDialogue({
        speakerNameZh: chenAyi.zh,
        speakerNamePinyin: chenAyi.pinyin,
        speakerNameEn: chenAyi.en,
        speakerPortrait: chenAyi.portraitUrl,
        sourceTag: 'textbook',
        textbookZh: '那边的晚饭很好吃，祝你玩得开心！',
        textbookPinyin: 'Nàbiān de wǎnfàn hěn hǎochī, zhù nǐ wán de kāixīn!',
        narrationEn:
          'You have both milk and steamed buns in your Travel Bag. Walk down to the west exit door to bring them back to Li Min!',
        continueLabel: 'Got It',
        onContinue: () => setDialogue(null),
      });
      return;
    }

    setDialogue({
      speakerNameZh: chenAyi.zh,
      speakerNamePinyin: chenAyi.pinyin,
      speakerNameEn: chenAyi.en,
      speakerPortrait: chenAyi.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '晚上好！你想买些什么东西？',
      textbookPinyin: 'Wǎnshang hǎo! Nǐ xiǎng mǎi xiē shénme dōngxi?',
      narrationEn: 'Auntie Chen greets you warmly from behind the wooden checkout counter.',
      choices: [
        {
          id: 'ask-both',
          zh: '我想买一些包子和牛奶。',
          pinyin: 'Wǒ xiǎng mǎi yìxiē bāozi hé niúnǎi.',
          en: 'Ask politely for steamed buns and milk',
          isTextbook: true,
          onSelect: () => {
            playChime('correct', mutedRef.current);
            speakMandarin('好的！热包子在这边，牛奶在那边。', mutedRef.current);
            setStory((prev) => ({
              ...prev,
              flags: { ...prev.flags, talkedToAuntie: true },
              discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
                zh: '那边',
                pinyin: 'nàbiān',
                en: 'over there',
              }),
              storyLog: logEntry(
                prev,
                'Auntie Chen lit the way to the chilled dairy cabinet and bamboo bun steamer.'
              ),
            }));
            setDialogue({
              speakerNameZh: chenAyi.zh,
              speakerNamePinyin: chenAyi.pinyin,
              speakerNameEn: chenAyi.en,
              speakerPortrait: chenAyi.portraitUrl,
              sourceTag: 'textbook',
              textbookZh: '好的！热包子在这边，牛奶在那边。',
              textbookPinyin: 'Hǎo de! Rè bāozi zài zhèbiān, niúnǎi zài nàbiān.',
              narrationEn:
                'Both shelves now glow softly in gold. Navigate around the center aisles to pick up milk on the west side and steamed buns on the east side.',
              continueLabel: 'Explore the Aisles',
              onContinue: () => setDialogue(null),
            });
          },
        },
        {
          id: 'awkward-ask',
          zh: '我想买晚饭牛奶。',
          pinyin: 'Wǒ xiǎng mǎi wǎnfàn niúnǎi.',
          en: 'Say dinner milk',
          onSelect: () => {
            playChime('wrong', mutedRef.current);
            setDialogue({
              speakerNameZh: chenAyi.zh,
              speakerNamePinyin: chenAyi.pinyin,
              speakerNameEn: chenAyi.en,
              speakerPortrait: chenAyi.portraitUrl,
              sourceTag: 'textbook',
              textbookZh: '可以说“一些包子和牛奶”。',
              textbookPinyin: 'Kěyǐ shuō “yìxiē bāozi hé niúnǎi”.',
              narrationEn: 'Join two shopping items cleanly with he (and). Try asking again!',
              continueLabel: 'Ask Again',
              onContinue: handleTalkAuntie,
            });
          },
        },
      ],
    });
  }, [chenAyi]);

  const handlePickupMilk = useCallback(() => {
    const s = storyRef.current;
    if (s.flags.collectedMilk) {
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        textbookZh: '超市那边有牛奶。',
        textbookPinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
        narrationEn: 'Fresh chilled milk is already packed safely in my Travel Bag.',
        continueLabel: 'Close',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    playChime('correct', mutedRef.current);
    speakMandarin('牛奶', mutedRef.current);
    setStory((prev) => {
      const nextFlags = { ...prev.flags, collectedMilk: true };
      return {
        ...prev,
        flags: nextFlags,
        inventory: addInventoryItem(prev, {
          id: 'milk',
          vocabId: 'l6-niunai',
          zh: '牛奶',
          pinyin: 'niúnǎi',
          en: 'Milk',
          noteEn: 'Picked up from the chilled dairy cabinet.',
        }),
        discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
          zh: '牛奶',
          pinyin: 'niúnǎi',
          en: 'milk',
        }),
        storyLog: logEntry(
          prev,
          nextFlags.collectedBaozi
            ? 'Collected both Milk and Steamed Buns! Exit west to meet Li Min.'
            : 'Collected chilled milk from the dairy shelf. Still need steamed buns.'
        ),
      };
    });
    notifyWorld('牛奶', 'niúnǎi', 'Milk Added to Bag!');
    setDialogue({
      speakerNameZh: TRAVELER_AVATAR.zh,
      speakerNamePinyin: TRAVELER_AVATAR.pinyin,
      speakerNameEn: TRAVELER_AVATAR.en,
      speakerPortrait: TRAVELER_AVATAR.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '超市那边有牛奶。',
      textbookPinyin: 'Chāoshì nàbiān yǒu niúnǎi.',
      narrationEn: 'Added chilled milk to your Travel Bag and checked it off your Shopping List.',
      continueLabel: s.flags.collectedBaozi ? 'Head to Exit Door' : 'Keep Exploring',
      onContinue: () => setDialogue(null),
    });
  }, [notifyWorld]);

  const handlePickupBaozi = useCallback(() => {
    const s = storyRef.current;
    if (s.flags.collectedBaozi) {
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        textbookZh: '包子在那边！',
        textbookPinyin: 'Bāozi zài nàbiān!',
        narrationEn: 'Warm steamed buns are already tucked into my Travel Bag.',
        continueLabel: 'Close',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    playChime('correct', mutedRef.current);
    speakMandarin('包子', mutedRef.current);
    setStory((prev) => {
      const nextFlags = { ...prev.flags, collectedBaozi: true };
      return {
        ...prev,
        flags: nextFlags,
        inventory: addInventoryItem(prev, {
          id: 'baozi',
          vocabId: 'l6-baozi',
          zh: '包子',
          pinyin: 'bāozi',
          en: 'Steamed Buns',
          noteEn: 'Picked up warm from the bamboo steamer.',
        }),
        discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
          zh: '包子',
          pinyin: 'bāozi',
          en: 'steamed buns',
        }),
        storyLog: logEntry(
          prev,
          nextFlags.collectedMilk
            ? 'Collected both Milk and Steamed Buns! Exit west to meet Li Min.'
            : 'Collected warm steamed buns. Still need chilled milk.'
        ),
      };
    });
    notifyWorld('包子', 'bāozi', 'Steamed Buns Added to Bag!');
    setDialogue({
      speakerNameZh: TRAVELER_AVATAR.zh,
      speakerNamePinyin: TRAVELER_AVATAR.pinyin,
      speakerNameEn: TRAVELER_AVATAR.en,
      speakerPortrait: TRAVELER_AVATAR.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '包子在那边！',
      textbookPinyin: 'Bāozi zài nàbiān!',
      narrationEn: 'Added warm steamed buns to your Travel Bag and checked them off your Shopping List.',
      continueLabel: s.flags.collectedMilk ? 'Head to Exit Door' : 'Keep Exploring',
      onContinue: () => setDialogue(null),
    });
  }, [notifyWorld]);

  const handleInspectSnacks = useCallback(() => {
    playChime('select', mutedRef.current);
    speakMandarin('东西', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, inspectedSnacks: true },
      discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
        zh: '东西',
        pinyin: 'dōngxi',
        en: 'things / goods',
      }),
      storyLog: logEntry(prev, 'Inspected the snack aisle shelves and recorded everyday goods.'),
    }));
    setDialogue({
      speakerNameZh: TRAVELER_AVATAR.zh,
      speakerNamePinyin: TRAVELER_AVATAR.pinyin,
      speakerNameEn: TRAVELER_AVATAR.en,
      speakerPortrait: TRAVELER_AVATAR.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '晚上好！你想买些什么东西？',
      textbookPinyin: 'Wǎnshang hǎo! Nǐ xiǎng mǎi xiē shénme dōngxi?',
      narrationEn:
        'Tea tins, sweet rice cakes, and jars of plum sauce line the timber aisle — the everyday goods of a corner neighborhood shop. Added to your Travel Journal.',
      continueLabel: 'Continue Exploring',
      onContinue: () => setDialogue(null),
    });
  }, []);

  const triggerEntityInteraction = useCallback(
    (entityId: string) => {
      switch (entityId) {
        case 'npc-mr-lin':
          handleTalkMrLin();
          break;
        case 'npc-li-min':
          handleTalkLiMin();
          break;
        case 'door-supermarket':
          handleEnterSupermarket();
          break;
        case 'prop-notice':
          handleInspectNoticeBoard();
          break;
        case 'prop-food-stall':
          handleOpenFoodStall();
          break;
        case 'door-exit':
          transitionScene('street', { x: 440, y: 440 }, 'right');
          break;
        case 'npc-auntie':
          handleTalkAuntie();
          break;
        case 'item-milk':
          handlePickupMilk();
          break;
        case 'item-baozi':
          handlePickupBaozi();
          break;
        case 'item-snacks':
          handleInspectSnacks();
          break;
        case 'prop-sign':
          playChime('select', mutedRef.current);
          setSignFeedback(null);
          setSignPicked([]);
          setShowSignPuzzle(true);
          break;
        default:
          break;
      }
    },
    [
      handleEnterSupermarket,
      handleInspectNoticeBoard,
      handleInspectSnacks,
      handleOpenFoodStall,
      handlePickupBaozi,
      handlePickupMilk,
      handleTalkAuntie,
      handleTalkLiMin,
      handleTalkMrLin,
      transitionScene,
    ]
  );

  useEffect(() => {
    interactRef.current = triggerEntityInteraction;
  }, [triggerEntityInteraction]);

  /* -------------------------- 2.5D Movement Engine ------------------------- */

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (uiBlockedRef.current) return;
      const key = e.key.toLowerCase();
      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '].includes(key)
      ) {
        e.preventDefault();
      }
      if (key === 'e' || key === ' ' || key === 'enter') {
        const near = findNearestInteractable(posRef.current, layoutRef.current);
        if (near) {
          e.preventDefault();
          interactRef.current(near.entity.id);
        }
        return;
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        targetRef.current = null;
        keysRef.current.add(key);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
      dpadRef.current = { up: false, down: false, left: false, right: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!uiBlockedRef.current) {
        let vx = 0;
        let vy = 0;
        const k = keysRef.current;
        const d = dpadRef.current;

        if (k.has('a') || k.has('arrowleft') || d.left) vx -= 1;
        if (k.has('d') || k.has('arrowright') || d.right) vx += 1;
        if (k.has('w') || k.has('arrowup') || d.up) vy -= 1;
        if (k.has('s') || k.has('arrowdown') || d.down) vy += 1;

        let arrivedEntity: string | null = null;

        if (vx === 0 && vy === 0 && targetRef.current) {
          const tx = targetRef.current.x;
          const ty = targetRef.current.y;
          const dx = tx - posRef.current.x;
          const dy = ty - posRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            arrivedEntity = targetRef.current.pendingEntityId || null;
            targetRef.current = null;
          } else {
            vx = dx / dist;
            vy = dy / dist;
          }
        }

        if (vx !== 0 || vy !== 0) {
          const mag = Math.hypot(vx, vy) || 1;
          const stepX = (vx / mag) * MOVE_SPEED * dt;
          const stepY = (vy / mag) * MOVE_SPEED * dt * 0.78;
          const prev = posRef.current;
          const next = resolveMovement(prev, stepX, stepY, layoutRef.current);
          const movedDist = Math.hypot(next.x - prev.x, next.y - prev.y);

          if (vx < -0.05 && facingRef.current !== 'left') {
            facingRef.current = 'left';
            setFacing('left');
          } else if (vx > 0.05 && facingRef.current !== 'right') {
            facingRef.current = 'right';
            setFacing('right');
          }

          if (movedDist > 0.15) {
            posRef.current = next;
            setPlayerPos(next);
            if (!movingRef.current) {
              movingRef.current = true;
              setIsMoving(true);
            }
            if (now - lastStepTimeRef.current >= FOOTSTEP_INTERVAL_MS) {
              lastStepTimeRef.current = now;
              playFootstep(isStreetRef.current ? 'stone' : 'wood', mutedRef.current);
            }
          } else {
            // Hit a solid obstacle while click-walking
            if (targetRef.current && !targetRef.current.pendingEntityId) {
              targetRef.current = null;
            } else if (targetRef.current?.pendingEntityId) {
              const near = findNearestInteractable(posRef.current, layoutRef.current);
              if (near && near.entity.id === targetRef.current.pendingEntityId) {
                arrivedEntity = near.entity.id;
                targetRef.current = null;
              }
            }
            if (movingRef.current) {
              movingRef.current = false;
              setIsMoving(false);
            }
          }
        } else if (movingRef.current) {
          movingRef.current = false;
          setIsMoving(false);
          commitPosition(posRef.current, facingRef.current);
        }

        if (arrivedEntity) {
          commitPosition(posRef.current, facingRef.current);
          interactRef.current(arrivedEntity);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [commitPosition]);

  const nearest = useMemo(
    () => findNearestInteractable(playerPos, layout),
    [playerPos, layout]
  );

  // Horizontal camera offset clamped smoothly to world edges
  const maxCamX = Math.max(0, layout.width - viewW);
  const camX = Math.max(0, Math.min(maxCamX, playerPos.x - viewW / 2));

  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (uiBlocked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleY = STAGE_HEIGHT / rect.height;
    const clickX = e.clientX - rect.left + camX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const targetX = Math.max(layout.walkBounds.minX, Math.min(layout.walkBounds.maxX, clickX));
    const targetY = Math.max(layout.walkBounds.minY, Math.min(layout.walkBounds.maxY, clickY));

    targetRef.current = { x: targetX, y: targetY };
    const id = (rippleIdRef.current += 1);
    setRipple({ id, x: targetX, y: targetY });
    window.setTimeout(() => {
      setRipple((curr) => (curr?.id === id ? null : curr));
    }, 640);
  };

  const handleEntityClick = (e: React.MouseEvent, entity: WorldEntity) => {
    e.stopPropagation();
    if (uiBlocked) return;
    const dist = Math.hypot(playerPos.x - entity.x, playerPos.y - entity.y);
    if (dist <= entity.interactRadius + 24) {
      triggerEntityInteraction(entity.id);
      return;
    }
    const sx = entity.standX ?? entity.x;
    const sy = entity.standY ?? entity.y + 38;
    targetRef.current = { x: sx, y: sy, pendingEntityId: entity.id };
    const id = (rippleIdRef.current += 1);
    setRipple({ id, x: sx, y: sy });
    window.setTimeout(() => {
      setRipple((curr) => (curr?.id === id ? null : curr));
    }, 640);
  };

  const getPromptLabel = (entity: WorldEntity): string => {
    if (entity.kind === 'npc') return '[E] Talk';
    if (entity.kind === 'door') return '[E] Enter';
    if (entity.kind === 'item') return '[E] Pick Up';
    return '[E] Inspect';
  };

  const setDpad = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    if (active) targetRef.current = null;
    dpadRef.current[dir] = active;
  };

  /* ----------------------- Signboard Puzzle Handlers ----------------------- */

  const handleToggleSignWord = (id: string, zh: string) => {
    playChime('select', muted);
    speakMandarin(zh, muted);
    setSignFeedback(null);
    setSignPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCheckSign = () => {
    if (signPicked.length !== SIGN_ORDER.length) return;
    const ok = signPicked.every((id, i) => id === SIGN_ORDER[i]);
    if (ok) {
      playChime('seal', muted);
      speakMandarin('我去超市买牛奶。', muted);
      setStory((prev) => ({
        ...prev,
        flags: { ...prev.flags, arrangedSign: true },
        discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
          zh: '去',
          pinyin: 'qù',
          en: 'go',
        }),
        storyLog: logEntry(prev, 'Restored Auntie Chen’s wooden shop signboard cleanly!'),
      }));
      setSignFeedback('Signboard restored cleanly! Auntie Chen smiles warmly from behind the counter.');
      window.setTimeout(() => setShowSignPuzzle(false), 1200);
    } else {
      playChime('wrong', muted);
      setSignFeedback('Hint: Subject, then Go to Place, then Action.');
    }
  };

  const handleResetStory = () => {
    const fresh = INITIAL_L6_STORY_STATE;
    posRef.current = fresh.playerPos;
    facingRef.current = fresh.facing;
    targetRef.current = null;
    setPlayerPos(fresh.playerPos);
    setFacing(fresh.facing);
    setStory(fresh);
    setDialogue(null);
    setShowJournal(false);
    setShowListSlip(false);
    setShowNoticeModal(false);
    setShowSignPuzzle(false);
    setSignPicked([]);
    setSignFeedback(null);
    playChime('select', muted);
  };

  const activeObj = getActiveObjective(story.flags);
  const bothCollected = story.flags.collectedMilk && story.flags.collectedBaozi;
  const sceneBg = isStreet
    ? '/src/assets/images/lesson6_shopping_street_1798734760832.jpg'
    : REALISTIC_ASSETS.supermarketInterior;

  const progressPct = Math.round(
    ((playerPos.x - layout.walkBounds.minX) /
      Math.max(1, layout.walkBounds.maxX - layout.walkBounds.minX)) *
      100
  );

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col overflow-hidden bg-[#0D1A18]">
      {/* Top In-World Objective Compass & Escape Strip */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#D5A34A]/35 bg-[#10201E]/95 px-4 py-2.5 backdrop-blur-md md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToAcademy}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/40 bg-[#182D2B]/80 px-3 py-1.5 text-xs text-[#F1E5CC] hover:border-[#E5C17B]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
            <span>Academy</span>
          </button>

          <div className="flex items-center gap-2.5 border-l border-[#D5A34A]/30 pl-3">
            <Compass className="h-4 w-4 shrink-0 text-[#E5C17B]" />
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-[#E5C17B] uppercase">
                Quest:
              </span>
              <span className="text-xs font-semibold text-[#F1E5CC]">{activeObj.en}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Compact World Position Bar */}
          <div className="hidden items-center gap-2 border border-[#D5A34A]/30 bg-[#182D2B]/70 px-2.5 py-1 md:flex">
            <span className="text-[9px] tracking-[0.14em] text-[#E5C17B]/85 uppercase">
              {isStreet ? 'Street Map' : 'Shop Floor'}
            </span>
            <div className="relative h-1.5 w-20 overflow-hidden bg-[#0B1615]">
              <div
                className="absolute top-0 h-full w-2.5 -translate-x-1/2 bg-[#E5C17B] transition-all duration-100"
                style={{ left: `${Math.max(5, Math.min(95, progressPct))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenClassicZone('intro')}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B]/80 px-2.5 py-1.5 text-[11px] text-[#F1E5CC] hover:border-[#E5C17B]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
            <span className="hidden sm:inline">Lesson 6</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenClassicZone('vocab')}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/35 bg-[#182D2B]/70 px-2.5 py-1.5 text-[11px] text-[#E5C17B] hover:border-[#E5C17B] hover:text-[#F1E5CC]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Study Pavilions</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenClassicZone('practice')}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/35 bg-[#182D2B]/70 px-2.5 py-1.5 text-[11px] text-[#E5C17B] hover:border-[#E5C17B] hover:text-[#F1E5CC]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Game Quarter</span>
          </button>
        </div>
      </div>

      {/* Main 2.5D Scrollable World Viewport */}
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden bg-[#0B1513] select-none"
        style={{ height: `${STAGE_HEIGHT}px`, minHeight: '470px', maxHeight: '600px' }}
      >
        {/* Scrollable World Camera Layer */}
        <div
          onClick={handleFloorClick}
          className={`relative h-full will-change-transform transition-opacity duration-300 ${
            sceneFade ? 'opacity-20' : 'opacity-100'
          }`}
          style={{
            width: `${layout.width}px`,
            height: `${STAGE_HEIGHT}px`,
            transform: `translate3d(${-camX}px, 0, 0)`,
            cursor: 'crosshair',
          }}
        >
          {/* Scene Backdrop Photography */}
          <img
            src={sceneBg}
            alt={
              isStreet
                ? 'Lantern-lit Chinese shopping street'
                : 'Warm corner supermarket interior'
            }
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-90"
          />

          {/* Reactive Atmospheric Lighting */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-700"
            style={{
              background: isStreet
                ? story.flags.exchangedPhone
                  ? 'radial-gradient(circle at 1320px 380px, rgba(229, 193, 123, 0.34), transparent 28%), linear-gradient(180deg, rgba(16, 32, 30, 0.44) 0%, rgba(16, 32, 30, 0.08) 46%, rgba(16, 26, 24, 0.88) 100%)'
                  : 'linear-gradient(180deg, rgba(16, 32, 30, 0.48) 0%, rgba(16, 32, 30, 0.14) 48%, rgba(16, 26, 24, 0.90) 100%)'
                : 'radial-gradient(circle at 210px 260px, rgba(190, 224, 215, 0.16), transparent 24%), radial-gradient(circle at 1015px 270px, rgba(229, 193, 123, 0.24), transparent 25%), linear-gradient(180deg, rgba(16, 32, 30, 0.42) 0%, rgba(16, 32, 30, 0.14) 45%, rgba(14, 24, 22, 0.88) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Walkable Stone / Timber Floor Band */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0"
            style={{
              top: `${layout.walkBounds.minY - 12}px`,
              background: isStreet
                ? 'repeating-linear-gradient(90deg, rgba(24,38,36,0.22) 0px, rgba(24,38,36,0.22) 68px, rgba(213,163,74,0.08) 68px, rgba(213,163,74,0.08) 70px), linear-gradient(180deg, rgba(26,34,30,0.25) 0%, rgba(16,24,22,0.58) 100%)'
                : 'repeating-linear-gradient(0deg, rgba(110,72,38,0.26) 0px, rgba(110,72,38,0.26) 36px, rgba(24,18,12,0.34) 36px, rgba(24,18,12,0.34) 38px), linear-gradient(180deg, rgba(52,36,24,0.38) 0%, rgba(22,16,12,0.72) 100%)',
              borderTop: '1px solid rgba(213,163,74,0.24)',
            }}
            aria-hidden="true"
          />

          {/* Ambient Strolling Pedestrians on Evening Street */}
          {isStreet && (
            <div className="pointer-events-none absolute inset-x-0 top-[300px] h-20 overflow-hidden" aria-hidden="true">
              {[0, 14, 27].map((delay, idx) => (
                <div
                  key={idx}
                  className="animate-pedestrian absolute bottom-2 flex flex-col items-center opacity-35"
                  style={{ animationDelay: `-${delay}s` }}
                >
                  <span className="h-3.5 w-3.5 rounded-full bg-[#201A17] ring-1 ring-[#E5C17B]/35" />
                  <span className="-mt-0.5 h-8 w-4 rounded-t-md bg-gradient-to-b from-[#2B201C] to-[#121614]" />
                </div>
              ))}
            </div>
          )}

          {/* Click-to-Move Ground Ripple */}
          {ripple && (
            <div
              key={ripple.id}
              className="animate-ripple pointer-events-none absolute h-10 w-10 rounded-full border-2 border-[#E5C17B]"
              style={{ left: `${ripple.x}px`, top: `${ripple.y}px`, zIndex: 250 }}
              aria-hidden="true"
            />
          )}

          {/* ------------------ ARCHITECTURAL SOLID OBSTACLES ------------------ */}
          {isStreet ? (
            <>
              {/* Planter Box (x:95, y:360, w:92, h:48) */}
              <div
                className="pointer-events-none absolute flex flex-col items-center justify-end border-2 border-[#B9924D]/70 bg-gradient-to-b from-[#3A2F24] to-[#1E1A16] shadow-xl"
                style={{ left: 95, top: 350, width: 92, height: 58, zIndex: 408 }}
                aria-hidden="true"
              >
                <div className="absolute -top-6 flex gap-1">
                  <span className="h-8 w-2 rotate-[-14deg] rounded-full bg-[#2D5A44]" />
                  <span className="h-10 w-2 rounded-full bg-[#3A7456]" />
                  <span className="h-7 w-2 rotate-[16deg] rounded-full bg-[#28503D]" />
                </div>
                <div className="h-2.5 w-full bg-[#8F2028]/65" />
              </div>

              {/* Supermarket Facade Pillars & Glowing Doorway Arch */}
              <div
                className="pointer-events-none absolute border-x-2 border-[#D5A34A]/60 bg-gradient-to-b from-[#8F2028]/90 via-[#4B1618]/92 to-[#1D1614]"
                style={{ left: 318, top: 230, width: 58, height: 164, zIndex: 394 }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute border-x-2 border-[#D5A34A]/60 bg-gradient-to-b from-[#8F2028]/90 via-[#4B1618]/92 to-[#1D1614]"
                style={{ left: 505, top: 230, width: 46, height: 164, zIndex: 394 }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute flex flex-col items-center justify-center border-2 border-[#D5A34A] bg-[#8F2028]/92 shadow-2xl"
                style={{ left: 312, top: 204, width: 245, height: 42, zIndex: 396 }}
                aria-hidden="true"
              >
                <ChineseText
                  zh="街角超市"
                  pinyin="Jiējiǎo chāoshì"
                  size="xs"
                  tone="light"
                  align="center"
                  zhClassName="text-sm leading-none tracking-[0.18em]"
                  pinyinClassName="text-[9px] text-[#E5C17B]"
                />
              </div>

              {/* Central Stone Lantern Pedestal (x:745, y:382, w:54, h:40) */}
              <div
                className="pointer-events-none absolute flex flex-col items-center"
                style={{ left: 745, top: 320, width: 54, height: 102, zIndex: 422 }}
                aria-hidden="true"
              >
                <div className="h-6 w-12 rounded-t-lg border border-[#D5A34A]/60 bg-[#4E4C46]" />
                <div className="flex h-8 w-8 items-center justify-center border border-[#E5C17B] bg-[#E5C17B]/85 shadow-[0_0_24px_rgba(229,193,123,0.85)]">
                  <span className="h-3 w-3 rounded-full bg-[#FFF5D2]" />
                </div>
                <div className="h-14 w-6 bg-gradient-to-b from-[#66635C] to-[#3B3934]" />
                <div className="h-4 w-14 border border-[#29231F] bg-[#55524B]" />
              </div>

              {/* Street Notice Board (x:995, y:360, w:72, h:38) */}
              <div
                className="pointer-events-none absolute flex flex-col items-center"
                style={{ left: 995, top: 298, width: 72, height: 100, zIndex: 398 }}
                aria-hidden="true"
              >
                <div className="flex h-14 w-20 flex-col items-center justify-center border-2 border-[#D5A34A] bg-[#2D1F18]/95 shadow-xl">
                  <ChineseText
                    zh="街牌"
                    pinyin="Jiēpái"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-xs leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]"
                  />
                </div>
                <div className="flex w-12 justify-between">
                  <span className="h-12 w-2 bg-[#4A3525]" />
                  <span className="h-12 w-2 bg-[#4A3525]" />
                </div>
              </div>

              {/* Food Stall Cart (x:1215, y:356, w:210, h:66) */}
              <div
                className={`pointer-events-none absolute flex flex-col justify-between border-2 shadow-2xl transition-all duration-700 ${
                  story.flags.exchangedPhone
                    ? 'border-[#E5C17B] bg-gradient-to-b from-[#5E281C] to-[#2F1812] shadow-[0_0_40px_rgba(229,193,123,0.45)]'
                    : 'border-[#D5A34A]/45 bg-gradient-to-b from-[#332722] to-[#1D1816]'
                }`}
                style={{ left: 1215, top: 342, width: 210, height: 80, zIndex: 422 }}
                aria-hidden="true"
              >
                <div className="flex items-center justify-around border-b border-[#D5A34A]/40 bg-[#8F2028]/85 px-3 py-1">
                  <span className="h-3 w-3 rounded-full bg-[#E5C17B] shadow-[0_0_12px_rgba(229,193,123,0.9)]" />
                  <ChineseText
                    zh="晚饭食摊"
                    pinyin="Wǎnfàn shítān"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-xs leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]"
                  />
                  <span className="h-3 w-3 rounded-full bg-[#E5C17B] shadow-[0_0_12px_rgba(229,193,123,0.9)]" />
                </div>
                <div className="flex items-end justify-center gap-4 pb-2">
                  <div className="h-6 w-10 rounded-t-sm border border-[#B9924D]/70 bg-[#C7A06A]" />
                  <div className="h-5 w-12 rounded-t-sm border border-[#D5A34A]/60 bg-[#9C7847]" />
                  <div className="h-6 w-8 rounded-t-sm border border-[#B9924D]/70 bg-[#C7A06A]" />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Dairy Display Chiller Cabinet (x:110, y:268, w:195, h:72) */}
              <div
                className={`pointer-events-none absolute flex flex-col justify-between border-2 bg-gradient-to-b from-[#233F40] to-[#122424] shadow-xl ${
                  story.flags.talkedToAuntie && !story.flags.collectedMilk
                    ? 'border-[#E5C17B] shadow-[0_0_28px_rgba(229,193,123,0.45)]'
                    : 'border-[#7BA7A2]/60'
                }`}
                style={{ left: 110, top: 256, width: 195, height: 84, zIndex: 340 }}
                aria-hidden="true"
              >
                <div className="bg-[#182D2B] py-1 text-center">
                  <ChineseText
                    zh="牛奶"
                    pinyin="niúnǎi"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-xs leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]"
                  />
                </div>
                <div className="flex items-end justify-around px-4 pb-2.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className="h-9 w-5 rounded-t-md border border-white/40 bg-gradient-to-b from-[#F4EFE4] to-[#C8D8D5]"
                    />
                  ))}
                </div>
              </div>

              {/* Left-Center Wooden Aisle Gondola (x:295, y:405, w:215, h:66) */}
              <div
                className="pointer-events-none absolute flex flex-col justify-between border-2 border-[#B9924D]/70 bg-gradient-to-b from-[#5A3E28] to-[#2F2016] shadow-2xl"
                style={{ left: 295, top: 392, width: 215, height: 79, zIndex: 471 }}
                aria-hidden="true"
              >
                <div className="flex items-end justify-around px-3 pt-2">
                  <span className="h-6 w-8 border border-[#E5C17B]/40 bg-[#8F2028]/85" />
                  <span className="h-7 w-7 rounded-t-full border border-[#E5C17B]/40 bg-[#D5A34A]/80" />
                  <span className="h-6 w-9 border border-[#E5C17B]/40 bg-[#1E3B37]" />
                  <span className="h-7 w-6 border border-[#E5C17B]/40 bg-[#B96842]" />
                </div>
                <div className="h-3 border-t border-[#D5A34A]/45 bg-[#3D2A1C]" />
              </div>

              {/* Wooden Checkout Counter (x:520, y:292, w:185, h:60) */}
              <div
                className="pointer-events-none absolute flex items-center justify-between border-2 border-[#D5A34A]/80 bg-gradient-to-b from-[#6B4529] to-[#3A2416] px-4 shadow-2xl"
                style={{ left: 520, top: 292, width: 185, height: 60, zIndex: 352 }}
                aria-hidden="true"
              >
                <span className="h-6 w-9 border border-[#E5C17B]/60 bg-[#1A2D2B]" />
                <ChineseText
                  zh="柜台"
                  pinyin="guìtái"
                  size="xs"
                  tone="light"
                  align="center"
                  zhClassName="text-[11px] leading-none"
                  pinyinClassName="text-[8px] text-[#E5C17B]"
                />
                <span className="h-4 w-6 rounded-sm bg-[#D5A34A]/80" />
              </div>

              {/* Right-Center Snack Aisle Shelf (x:690, y:412, w:210, h:64) */}
              <div
                className="pointer-events-none absolute flex flex-col justify-between border-2 border-[#B9924D]/70 bg-gradient-to-b from-[#5A3E28] to-[#2F2016] shadow-2xl"
                style={{ left: 690, top: 398, width: 210, height: 78, zIndex: 476 }}
                aria-hidden="true"
              >
                <div className="flex items-end justify-around px-3 pt-2">
                  <span className="h-7 w-7 rounded-sm border border-[#E5C17B]/40 bg-[#B96842]" />
                  <span className="h-6 w-9 rounded-t-sm border border-[#E5C17B]/40 bg-[#D5A34A]/75" />
                  <span className="h-7 w-7 border border-[#E5C17B]/40 bg-[#8F2028]/80" />
                  <span className="h-6 w-8 border border-[#E5C17B]/40 bg-[#2C4F4A]" />
                </div>
                <div className="h-3 border-t border-[#D5A34A]/45 bg-[#3D2A1C]" />
              </div>

              {/* Far-Right Bamboo Bun Steamer Counter (x:935, y:274, w:165, h:72) */}
              <div
                className={`pointer-events-none absolute flex flex-col justify-between border-2 bg-gradient-to-b from-[#69492D] to-[#3A2818] shadow-xl ${
                  story.flags.talkedToAuntie && !story.flags.collectedBaozi
                    ? 'border-[#E5C17B] shadow-[0_0_28px_rgba(229,193,123,0.45)]'
                    : 'border-[#D5A34A]/65'
                }`}
                style={{ left: 935, top: 262, width: 165, height: 84, zIndex: 346 }}
                aria-hidden="true"
              >
                <div className="bg-[#8F2028]/85 py-1 text-center">
                  <ChineseText
                    zh="包子"
                    pinyin="bāozi"
                    size="xs"
                    tone="light"
                    align="center"
                    zhClassName="text-xs leading-none"
                    pinyinClassName="text-[8px] text-[#E5C17B]"
                  />
                </div>
                <div className="flex items-end justify-center gap-3 pb-2.5">
                  <div className="h-9 w-12 rounded-sm border-2 border-[#C7A06A] bg-[#9E7B48]" />
                  <div className="h-11 w-12 rounded-sm border-2 border-[#C7A06A] bg-[#B48D55]" />
                </div>
              </div>
            </>
          )}

          {/* ---------------------- INTERACTABLE ENTITIES ---------------------- */}
          {layout.entities.map((entity) => {
            const isNear = nearest?.entity.id === entity.id;

            // NPCs use full-body TravelerSprite
            if (entity.kind === 'npc') {
              const spriteY =
                entity.id === 'npc-auntie' ? 302 : entity.y;
              const isHighlighted =
                (entity.id === 'npc-li-min' &&
                  (!story.flags.hasShoppingList ||
                    (bothCollected && !story.flags.exchangedPhone))) ||
                (entity.id === 'npc-auntie' && !story.flags.talkedToAuntie);

              return (
                <div
                  key={entity.id}
                  onClick={(e) => handleEntityClick(e, entity)}
                  className="pointer-events-auto cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={entity.en}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerEntityInteraction(entity.id);
                    }
                  }}
                >
                  <TravelerSprite
                    x={entity.x}
                    y={spriteY}
                    facing={playerPos.x < entity.x ? 'left' : 'right'}
                    isMoving={false}
                    portraitUrl={entity.portraitUrl || ''}
                    zh={entity.zh}
                    pinyin={entity.pinyin}
                    badgeColor={isHighlighted ? 'imperial' : 'gold'}
                    showPrompt={isNear && !uiBlocked}
                    promptText={getPromptLabel(entity)}
                  />
                </div>
              );
            }

            // Doors, Items, and Props render crisp diegetic markers
            const collected =
              (entity.id === 'item-milk' && story.flags.collectedMilk) ||
              (entity.id === 'item-baozi' && story.flags.collectedBaozi) ||
              (entity.id === 'prop-sign' && story.flags.arrangedSign);

            const questPulse =
              (entity.id === 'door-supermarket' &&
                story.flags.hasShoppingList &&
                !bothCollected) ||
              (entity.id === 'door-exit' && bothCollected) ||
              (entity.id === 'prop-food-stall' &&
                story.flags.exchangedPhone &&
                !story.flags.completedDinner) ||
              (entity.id === 'item-milk' &&
                story.flags.talkedToAuntie &&
                !story.flags.collectedMilk) ||
              (entity.id === 'item-baozi' &&
                story.flags.talkedToAuntie &&
                !story.flags.collectedBaozi);

            return (
              <button
                key={entity.id}
                type="button"
                onClick={(e) => handleEntityClick(e, entity)}
                className="group absolute -translate-x-1/2 -translate-y-full transition-transform hover:scale-105"
                style={{
                  left: `${entity.x}px`,
                  top: `${entity.y - 6}px`,
                  zIndex: Math.round(entity.y) + 60,
                }}
              >
                <div className="relative flex flex-col items-center">
                  {isNear && !uiBlocked && (
                    <div className="animate-float-lantern mb-1 whitespace-nowrap border border-[#E5C17B] bg-[#8F2028] px-2 py-0.5 text-[10px] font-semibold text-[#F1E5CC] shadow-xl">
                      {getPromptLabel(entity)}
                    </div>
                  )}

                  {questPulse && (
                    <span
                      className="animate-hotspot-pulse pointer-events-none absolute -inset-2.5 rounded-sm border-2 border-[#E5C17B]"
                      aria-hidden="true"
                    />
                  )}

                  <div
                    className={`relative flex items-center gap-2 border-2 px-3 py-1.5 backdrop-blur-md shadow-xl ${
                      questPulse
                        ? 'border-[#E5C17B] bg-[#8F2028]/92 text-[#F1E5CC]'
                        : collected
                        ? 'border-[#D5A34A]/45 bg-[#182D2B]/85 text-[#F1E5CC]/80'
                        : 'border-[#D5A34A]/65 bg-[#10201E]/88 text-[#F1E5CC] group-hover:border-[#E5C17B]'
                    }`}
                  >
                    {collected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    ) : entity.id === 'prop-food-stall' ? (
                      story.flags.exchangedPhone ? (
                        <Flame className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                      ) : (
                        <Utensils className="h-3.5 w-3.5 shrink-0 text-[#D5A34A]/70" />
                      )
                    ) : entity.kind === 'door' ? (
                      <DoorOpen className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    ) : entity.id === 'prop-sign' ? (
                      <Hammer className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    ) : entity.id === 'prop-notice' ? (
                      <ScrollText className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E5C17B]" />
                    )}
                    <ChineseText
                      zh={entity.zh}
                      pinyin={entity.pinyin}
                      en={collected ? 'Checked' : entity.en}
                      size="xs"
                      tone="light"
                      align="left"
                      zhClassName="text-[11px] leading-none whitespace-nowrap"
                      pinyinClassName="text-[8px] text-[#E5C17B] whitespace-nowrap"
                      enClassName="text-[8px] text-[#F1E5CC]/78 whitespace-nowrap"
                    />
                  </div>
                </div>
              </button>
            );
          })}

          {/* ---------------------- PLAYABLE TRAVELER ---------------------- */}
          <TravelerSprite
            x={playerPos.x}
            y={playerPos.y}
            facing={facing}
            isMoving={isMoving}
            portraitUrl={TRAVELER_AVATAR.portraitUrl}
            zh={TRAVELER_AVATAR.zh}
            pinyin={TRAVELER_AVATAR.pinyin}
            isPlayer
          />
        </div>

        {/* Fixed Atmospheric & HUD Overlay */}
        <AtmosphereOverlay intensity={isStreet ? 'rich' : 'subtle'} />

        {/* Scene Plaque Title */}
        <div className="pointer-events-none absolute left-4 top-4 z-20 border border-[#D5A34A]/50 bg-[#10201E]/84 px-3.5 py-2 backdrop-blur-md">
          <ChineseText
            zh={isStreet ? '华灯夜市' : '街角超市'}
            pinyin={isStreet ? 'Huádēng yèshì' : 'Jiējiǎo chāoshì'}
            en={isStreet ? 'Evening Shopping Street' : 'Corner Supermarket'}
            size="sm"
            tone="light"
            align="left"
          />
        </div>

        {/* Subtle Desktop Control Hint */}
        {!uiBlocked && (
          <div className="pointer-events-none absolute bottom-3 left-4 z-20 hidden border border-[#D5A34A]/35 bg-[#10201E]/80 px-3 py-1.5 text-[10px] tracking-[0.08em] text-[#F1E5CC]/80 backdrop-blur-sm lg:block">
            WASD / Arrows to walk · Click floor or characters · [E] to interact
          </div>
        )}

        {/* Transient In-World Discovery Toast */}
        {worldToast && (
          <div className="animate-pop-discover pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 border-2 border-[#E5C17B] bg-[#8F2028]/95 px-5 py-2.5 shadow-2xl">
            <ChineseText
              zh={worldToast.zh}
              pinyin={worldToast.pinyin}
              en={worldToast.en}
              size="sm"
              tone="light"
              align="center"
            />
          </div>
        )}

        {/* Compact Mobile Touch D-Pad + Interact Button */}
        {!uiBlocked && (
          <div className="absolute bottom-3 inset-x-3 z-20 flex items-end justify-between lg:hidden">
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                aria-label="Walk up"
                onPointerDown={() => setDpad('up', true)}
                onPointerUp={() => setDpad('up', false)}
                onPointerLeave={() => setDpad('up', false)}
                onPointerCancel={() => setDpad('up', false)}
                className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#10201E]/85 text-[#E5C17B] active:bg-[#8F2028]"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Walk left"
                onPointerDown={() => setDpad('left', true)}
                onPointerUp={() => setDpad('left', false)}
                onPointerLeave={() => setDpad('left', false)}
                onPointerCancel={() => setDpad('left', false)}
                className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#10201E]/85 text-[#E5C17B] active:bg-[#8F2028]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk down"
                onPointerDown={() => setDpad('down', true)}
                onPointerUp={() => setDpad('down', false)}
                onPointerLeave={() => setDpad('down', false)}
                onPointerCancel={() => setDpad('down', false)}
                className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#10201E]/85 text-[#E5C17B] active:bg-[#8F2028]"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk right"
                onPointerDown={() => setDpad('right', true)}
                onPointerUp={() => setDpad('right', false)}
                onPointerLeave={() => setDpad('right', false)}
                onPointerCancel={() => setDpad('right', false)}
                className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#10201E]/85 text-[#E5C17B] active:bg-[#8F2028]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {nearest && (
              <button
                type="button"
                onClick={() => triggerEntityInteraction(nearest.entity.id)}
                className="border-2 border-[#E5C17B] bg-[#8F2028]/95 px-4 py-2.5 text-xs font-semibold text-[#F1E5CC] shadow-xl"
              >
                {getPromptLabel(nearest.entity).replace('[E] ', '')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Diegetic Dialogue OR Travel Bag */}
      {dialogue ? (
        <InWorldDialogueBar
          dialogue={dialogue}
          muted={muted}
          onClose={() => setDialogue(null)}
        />
      ) : (
        <TravelBagBar
          inventory={story.inventory}
          flags={story.flags}
          onInspectList={() => setShowListSlip(true)}
          onOpenJournal={() => setShowJournal(true)}
        />
      )}

      {/* Travel Journal Drawer */}
      {showJournal && (
        <AdventureJournalDrawer
          story={story}
          onClose={() => setShowJournal(false)}
          onResetStory={handleResetStory}
        />
      )}

      {/* Inspectable Shopping List Slip */}
      {showListSlip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1615]/75 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping List"
        >
          <div className="animate-pop-discover silk-surface relative w-full max-w-sm border-2 border-[#D5A34A] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowListSlip(false)}
              aria-label="Close shopping list"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#29231F]/25 text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="购物单"
              pinyin="Gòuwù dān"
              en="Li Min’s Shopping List"
              size="md"
              tone="dark"
              align="left"
            />
            <p className="mt-2 text-xs text-[#29231F]/72">
              Walk west into the Corner Supermarket and gather both items for tonight.
            </p>

            <div className="mt-5 space-y-3">
              <div
                className={`flex items-center justify-between border p-3 ${
                  story.flags.collectedMilk
                    ? 'border-[#182D2B] bg-[#182D2B]/10'
                    : 'border-[#D5A34A]/65 bg-white/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10">
                    <VocabIllustration id="l6-niunai" accent="imperial" />
                  </div>
                  <ChineseText
                    zh="牛奶"
                    pinyin="niúnǎi"
                    en="Chilled Milk"
                    size="xs"
                    tone="dark"
                    align="left"
                  />
                </div>
                {story.flags.collectedMilk && <Check className="h-5 w-5 text-[#182D2B]" />}
              </div>

              <div
                className={`flex items-center justify-between border p-3 ${
                  story.flags.collectedBaozi
                    ? 'border-[#182D2B] bg-[#182D2B]/10'
                    : 'border-[#D5A34A]/65 bg-white/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10">
                    <VocabIllustration id="l6-baozi" accent="imperial" />
                  </div>
                  <ChineseText
                    zh="包子"
                    pinyin="bāozi"
                    en="Steamed Buns"
                    size="xs"
                    tone="dark"
                    align="left"
                  />
                </div>
                {story.flags.collectedBaozi && <Check className="h-5 w-5 text-[#182D2B]" />}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowListSlip(false)}
              className="mt-5 w-full border border-[#8F2028] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              Tuck Back Into Bag
            </button>
          </div>
        </div>
      )}

      {/* Inspectable Street Notice Board */}
      {showNoticeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1615]/75 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Evening Street Notice Board"
        >
          <div className="animate-pop-discover silk-surface relative w-full max-w-md border-2 border-[#D5A34A] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowNoticeModal(false)}
              aria-label="Close notice board"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#29231F]/25 text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="华灯街牌"
              pinyin="Huádēng jiēpái"
              en="Evening Street Signs"
              size="md"
              tone="dark"
              align="left"
            />
            <p className="mt-2 text-xs text-[#29231F]/72">
              These four painted wooden notices have been added to your Travel Journal.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
                { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
                { zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
                { zh: '那边', pinyin: 'nàbiān', en: 'over there' },
              ].map((sign) => (
                <button
                  key={sign.zh}
                  type="button"
                  onClick={() => speakMandarin(sign.zh, muted)}
                  className="border border-[#D5A34A]/65 bg-white/85 p-3 text-left hover:border-[#8F2028]"
                >
                  <ChineseText
                    zh={sign.zh}
                    pinyin={sign.pinyin}
                    en={sign.en}
                    size="sm"
                    tone="dark"
                    align="left"
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowNoticeModal(false)}
              className="mt-5 w-full border border-[#8F2028] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              Close Notice
            </button>
          </div>
        </div>
      )}

      {/* Integrated Wooden Shop Signboard Puzzle */}
      {showSignPuzzle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1615]/78 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Repair Fallen Shop Sign"
        >
          <div className="animate-pop-discover silk-surface relative w-full max-w-md border-2 border-[#D5A34A] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowSignPuzzle(false)}
              aria-label="Close signboard puzzle"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#29231F]/25 text-[#29231F] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="修复木牌"
              pinyin="Xiūfù mùpái"
              en="Repair Auntie Chen’s Signboard"
              size="md"
              tone="dark"
              align="left"
            />
            <p className="mt-2 text-xs leading-relaxed text-[#29231F]/75">
              Three carved wooden tiles fell beneath the counter. Arrange them in natural Mandarin order to say: “I go to the supermarket to buy milk.”
            </p>

            {/* Assembled Strip */}
            <div className="mt-4 flex min-h-[68px] flex-wrap items-center gap-2 border-2 border-dashed border-[#8F2028]/40 bg-white/75 p-3">
              {signPicked.length === 0 ? (
                <span className="text-xs italic text-[#29231F]/45">Tap tiles below in order…</span>
              ) : (
                signPicked.map((id) => {
                  const tile = SIGN_WORDS.find((w) => w.id === id)!;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleSignWord(id, tile.zh)}
                      className="border border-[#8F2028] bg-[#8F2028] px-3 py-1.5 text-[#F1E5CC]"
                    >
                      <ChineseText zh={tile.zh} pinyin={tile.pinyin} size="xs" tone="light" align="center" />
                    </button>
                  );
                })
              )}
            </div>

            {/* Available Tiles */}
            <div className="mt-3 flex flex-wrap gap-2">
              {SIGN_WORDS.filter((w) => !signPicked.includes(w.id)).map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleToggleSignWord(tile.id, tile.zh)}
                  className="border border-[#D5A34A] bg-white px-3.5 py-2 shadow-sm hover:border-[#8F2028]"
                >
                  <ChineseText zh={tile.zh} pinyin={tile.pinyin} size="xs" tone="dark" align="center" />
                </button>
              ))}
            </div>

            {signFeedback && (
              <p className="mt-3 border-l-2 border-[#8F2028] bg-[#F3DFC8]/75 px-3 py-2 text-xs text-[#29231F]">
                {signFeedback}
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckSign}
              disabled={signPicked.length !== SIGN_ORDER.length}
              className="mt-5 w-full border border-[#8F2028] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] disabled:opacity-45 hover:bg-[#A92831]"
            >
              Hang Signboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

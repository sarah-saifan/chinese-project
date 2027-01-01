import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  BookOpen,
  Check,
  Compass,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  ScrollText,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { LESSON_WORLDS, LessonZoneId } from '../../data/lessonWorlds';
import {
  L6SceneId,
  L6StoryState,
  TRAVELER_AVATAR,
  addDiscoveredVocab,
  addInventoryItem,
  createFreshL6StoryState,
  deriveL6QuestSteps,
  getActiveObjective,
  loadL6StoryState,
  saveL6StoryState,
} from '../../data/storyState';
import { playChime, playFootstep, playGameSfx, speakMandarin, stopSpeech } from '../../utils/audio';
import { ChineseText } from '../ChineseText';
import { VocabIllustration } from '../VocabIllustration';
import { AdventureJournalDrawer } from '../adventure/AdventureJournalDrawer';
import { InWorldDialoguePayload } from '../adventure/InWorldDialogueBar';
import { Lesson6StorySlice } from '../adventure/Lesson6StorySlice';
import {
  animateCharacterRig,
  buildCharacterRig,
} from './characterRig';
import {
  STREET_3D_LAYOUT,
  SUPERMARKET_3D_LAYOUT,
  WorldEntity3D,
  findNearest3DEntity,
  resolve3DMovement,
} from './l63dLayout';
import { createTextureRegistry } from './proceduralTextures';
import { buildEveningStreet3D } from './streetBuilder';
import { buildSupermarket3D } from './supermarketBuilder';

interface Lesson6World3DProps {
  muted: boolean;
  onOpenClassicZone: (zone: LessonZoneId) => void;
  onZoneComplete?: (zoneKey: string) => void;
  onBackToAcademy: () => void;
  onOpenSettings?: () => void;
}

interface PickupBannerState {
  vocabId?: string;
  zh: string;
  pinyin: string;
  en: string;
  noteEn: string;
  accent?: 'gold' | 'crimson';
}

const SIGN_WORDS = [
  { id: 'w-go', zh: '去超市', pinyin: 'qù chāoshì' },
  { id: 'w-i', zh: '我', pinyin: 'wǒ' },
  { id: 'w-buy', zh: '买牛奶。', pinyin: 'mǎi niúnǎi.' },
];
const SIGN_ORDER = ['w-i', 'w-go', 'w-buy'];

// Pre-allocated math helpers outside render loop (zero GC)
const _camTarget = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const Lesson6World3D: React.FC<Lesson6World3DProps> = ({
  muted,
  onOpenClassicZone,
  onZoneComplete,
  onBackToAcademy,
  onOpenSettings,
}) => {
  const [fallback2D, setFallback2D] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [story, setStory] = useState<L6StoryState>(loadL6StoryState);
  const [activeScene, setActiveScene] = useState<'street' | 'supermarket'>(() =>
    loadL6StoryState().currentScene === 'supermarket' ? 'supermarket' : 'street'
  );
  const [sceneFade, setSceneFade] = useState(false);
  const [nearEntity, setNearEntity] = useState<WorldEntity3D | null>(null);

  const [dialogue, setDialogue] = useState<InWorldDialoguePayload | null>(null);
  const [showBag, setShowBag] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showListSlip, setShowListSlip] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showSignPuzzle, setShowSignPuzzle] = useState(false);
  const [signPicked, setSignPicked] = useState<string[]>([]);
  const [signFeedback, setSignFeedback] = useState<string | null>(null);
  const [pickupBanner, setPickupBanner] = useState<PickupBannerState | null>(null);
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const storyRef = useRef(story);
  const mutedRef = useRef(muted);
  const activeSceneRef = useRef<'street' | 'supermarket'>(activeScene);
  const uiBlockedRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);
  const transientTimersRef = useRef<number[]>([]);

  // Mutable 3D simulation state kept outside React renders
  const simRef = useRef({
    x: activeScene === 'supermarket' ? 0 : -2.2,
    z: activeScene === 'supermarket' ? 3.2 : 1.6,
    vx: 0,
    vz: 0,
    yaw: activeScene === 'supermarket' ? Math.PI : Math.PI * 0.65,
    camYaw: activeScene === 'supermarket' ? 0 : -0.28,
    camPitch: activeScene === 'supermarket' ? 0.28 : 0.30,
    camDist: activeScene === 'supermarket' ? 6.8 : 6.4,
    snapCamera: true,
    lastStepMs: 0,
    dragging: false,
    downPtrX: 0,
    downPtrY: 0,
    lastPtrX: 0,
    lastPtrY: 0,
    dragMoved: 0,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef({ up: false, down: false, left: false, right: false });
  const interactRef = useRef<(entityId: string) => void>(() => {});
  const nearIdRef = useRef<string | null>(null);
  const sceneSwitchRef = useRef<(next: 'street' | 'supermarket') => void>(() => {});

  const [liMin, chenAyi] = LESSON_WORLDS['lesson-6'].characters;
  const [mrLin] = LESSON_WORLDS['lesson-5'].characters;

  const uiBlocked = Boolean(
    dialogue ||
      showBag ||
      showJournal ||
      showListSlip ||
      showNoticeModal ||
      showSignPuzzle ||
      showCompletionModal ||
      sceneFade
  );

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      transientTimersRef.current = transientTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    transientTimersRef.current.push(id);
    return id;
  }, []);

  const clearAllTransientTimers = useCallback(() => {
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    for (const id of transientTimersRef.current) {
      window.clearTimeout(id);
    }
    transientTimersRef.current = [];
  }, []);

  useEffect(() => {
    storyRef.current = story;
    saveL6StoryState(story);
  }, [story]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    activeSceneRef.current = activeScene;
  }, [activeScene]);

  useEffect(() => {
    uiBlockedRef.current = uiBlocked;
    if (uiBlocked) {
      keysRef.current.clear();
      dpadRef.current = { up: false, down: false, left: false, right: false };
    }
  }, [uiBlocked]);

  useEffect(() => {
    return () => {
      clearAllTransientTimers();
      stopSpeech();
    };
  }, [clearAllTransientTimers]);

  const showFloatingBanner = useCallback((banner: PickupBannerState, durationMs = 3600) => {
    setPickupBanner(banner);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setPickupBanner(null), durationMs);
  }, []);

  const logEntry = (prev: L6StoryState, line: string): string[] => {
    if (prev.storyLog[0] === line) return prev.storyLog;
    return [line, ...prev.storyLog].slice(0, 12);
  };

  /* ------------------------- Global Game Shortcuts ------------------------- */

  useEffect(() => {
    if (fallback2D) return;
    const onShortcut = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();

      if (k === 'escape') {
        if (showCompletionModal) {
          setShowCompletionModal(false);
        } else if (showListSlip) {
          setShowListSlip(false);
        } else if (showNoticeModal) {
          setShowNoticeModal(false);
        } else if (showSignPuzzle) {
          setShowSignPuzzle(false);
        } else if (showBag) {
          setShowBag(false);
        } else if (showJournal) {
          setShowJournal(false);
        } else if (dialogue) {
          setDialogue(null);
        }
        return;
      }

      if (
        k === 'b' &&
        !dialogue &&
        !showNoticeModal &&
        !showSignPuzzle &&
        !showListSlip &&
        !showCompletionModal
      ) {
        e.preventDefault();
        playGameSfx('ui', mutedRef.current);
        setShowJournal(false);
        setShowBag((v) => !v);
        return;
      }

      if (
        k === 'j' &&
        !dialogue &&
        !showNoticeModal &&
        !showSignPuzzle &&
        !showListSlip &&
        !showCompletionModal
      ) {
        e.preventDefault();
        playGameSfx('ui', mutedRef.current);
        setShowBag(false);
        setShowJournal((v) => !v);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [
    dialogue,
    fallback2D,
    showBag,
    showCompletionModal,
    showJournal,
    showListSlip,
    showNoticeModal,
    showSignPuzzle,
  ]);

  /* ------------------------- Scene Transition Logic ------------------------ */

  const transitionScene = useCallback((nextScene: 'street' | 'supermarket') => {
    keysRef.current.clear();
    dpadRef.current = { up: false, down: false, left: false, right: false };
    setDialogue(null);
    setSceneFade(true);
    playGameSfx('door', mutedRef.current);

    scheduleTimer(() => {
      activeSceneRef.current = nextScene;
      setActiveScene(nextScene);

      if (nextScene === 'supermarket') {
        simRef.current.x = 0;
        simRef.current.z = 3.2;
        simRef.current.vx = 0;
        simRef.current.vz = 0;
        simRef.current.yaw = Math.PI;
        simRef.current.camYaw = 0;
        simRef.current.camPitch = 0.28;
        simRef.current.camDist = 6.8;
      } else {
        simRef.current.x = -6.0;
        simRef.current.z = -1.9;
        simRef.current.vx = 0;
        simRef.current.vz = 0;
        simRef.current.yaw = 0;
        simRef.current.camYaw = -0.22;
        simRef.current.camPitch = 0.30;
        simRef.current.camDist = 6.4;
      }
      simRef.current.snapCamera = true;

      sceneSwitchRef.current(nextScene);

      setStory((prev) => ({
        ...prev,
        currentScene: nextScene as L6SceneId,
        discoveredLocations: prev.discoveredLocations.includes(nextScene)
          ? prev.discoveredLocations
          : [...prev.discoveredLocations, nextScene],
      }));

      scheduleTimer(() => setSceneFade(false), 180);
    }, 240);
  }, [scheduleTimer]);

  /* -------------------------- Entity Interactions -------------------------- */

  const handleTalkMrLin = useCallback(() => {
    playGameSfx('dialogue', mutedRef.current);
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
      storyLog: logEntry(prev, 'Greeted Mr. Lin enjoying his quiet evening off beside the bamboo planter.'),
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
        'A familiar scholar from the sunlit courtyard waves calmly from beside the bamboo planter.',
      choices: [
        {
          id: 'lin-plan',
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
          en: 'Keep walking the street',
          onSelect: () => setDialogue(null),
        },
      ],
    });
  }, [mrLin]);

  const handleTalkLiMin = useCallback(() => {
    const s = storyRef.current;
    playGameSfx('dialogue', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, metLiMin: true },
      metCharacters: prev.metCharacters.includes('li-min')
        ? prev.metCharacters
        : [...prev.metCharacters, 'li-min'],
    }));

    // Returning with both milk & buns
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
          'Li Min smiles warmly as you unpack the milk and steamed buns. Before dinner, she asks for your mobile number.',
        choices: [
          {
            id: 'share-phone',
            zh: '我的手机号是138-0102-6678。',
            pinyin: 'Wǒ de shǒujī hào shì yāo sān bā, líng yāo líng èr, liù liù qī bā.',
            en: 'Share your number (read digit 1 as yao)',
            isTextbook: true,
            onSelect: () => {
              playGameSfx('quest', mutedRef.current);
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
                  'Delivered milk and buns to Li Min and exchanged phone numbers. The food stall is now lit for dinner!'
                ),
              }));
              onZoneComplete?.('lesson-6:dialogue');
              showFloatingBanner({
                vocabId: 'l6-shouji',
                zh: '晚饭食摊已亮灯',
                pinyin: 'Wǎnfàn shítān yǐ liàngdēng',
                en: 'Lantern Food Stall Unlocked!',
                noteEn: 'Phone card saved to your bag. Walk east for dinner.',
                accent: 'crimson',
              }, 4400);
              setDialogue({
                speakerNameZh: liMin.zh,
                speakerNamePinyin: liMin.pinyin,
                speakerNameEn: liMin.en,
                speakerPortrait: liMin.portraitUrl,
                sourceTag: 'textbook',
                textbookZh: '太好了！我记下了，明天见！',
                textbookPinyin: 'Tài hǎo le! Wǒ jìxià le, míngtiān jiàn!',
                narrationEn:
                  'Her phone card is now in your Travel Bag. Walk east past the notice board — the Lantern Food Stall is glowing for dinner!',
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
          ? 'Thank you for helping with dinner tonight! Keep wandering the 3D town or step back into the Academy.'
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
            en: 'Keep exploring',
            onSelect: () => setDialogue(null),
          },
        ],
      });
      return;
    }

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
        narrationEn: `Still need ${missing.join(' and ')} inside the Corner Supermarket west of here. Walk up to its glowing doorway and press E or click it.`,
        continueLabel: 'Got It',
        onContinue: () => setDialogue(null),
      });
      return;
    }

    setDialogue({
      speakerNameZh: liMin.zh,
      speakerNamePinyin: liMin.pinyin,
      speakerNameEn: liMin.en,
      speakerPortrait: liMin.portraitUrl,
      sourceTag: 'textbook',
      textbookZh: '明天我想去超市买东西。',
      textbookPinyin: 'Míngtiān wǒ xiǎng qù chāoshì mǎi dōngxi.',
      narrationEn:
        'Good evening! Could you take my shopping list west to the Corner Supermarket and grab chilled milk and steamed buns?',
      choices: [
        {
          id: 'take-list',
          zh: '好的，我去超市买东西！',
          pinyin: 'Hǎo de, wǒ qù chāoshì mǎi dōngxi!',
          en: 'Take the Shopping List and help Li Min',
          onSelect: () => {
            playGameSfx('pickup', mutedRef.current);
            setStory((prev) => ({
              ...prev,
              flags: { ...prev.flags, hasShoppingList: true },
              inventory: addInventoryItem(prev, {
                id: 'shopping-list',
                vocabId: 'l6-dongxi',
                zh: '购物单',
                pinyin: 'gòuwù dān',
                en: 'Shopping List',
                noteEn: 'Press B anytime to check off Milk & Buns.',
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
                'Received the shopping list from Li Min. Walk west to the glowing Corner Supermarket!'
              ),
            }));
            showFloatingBanner({
              vocabId: 'l6-dongxi',
              zh: '得到购物单',
              pinyin: 'Dédào gòuwù dān',
              en: 'Shopping List Added!',
              noteEn: 'Head west to the glowing Corner Supermarket doorway.',
              accent: 'gold',
            });
            setShowListSlip(true);
            setDialogue(null);
          },
        },
        {
          id: 'ask-list-first',
          en: 'Ask what is on the list first',
          onSelect: () => {
            playGameSfx('dialogue', mutedRef.current);
            setDialogue({
              speakerNameZh: liMin.zh,
              speakerNamePinyin: liMin.pinyin,
              speakerNameEn: liMin.en,
              speakerPortrait: liMin.portraitUrl,
              sourceTag: 'story',
              textbookZh: '我想买一些包子和牛奶。',
              textbookPinyin: 'Wǒ xiǎng mǎi yìxiē bāozi hé niúnǎi.',
              narrationEn: 'We need milk and steamed buns. Auntie Chen inside knows where both are.',
              continueLabel: 'Take the Shopping List',
              onContinue: () => {
                playGameSfx('pickup', mutedRef.current);
                setStory((prev) => ({
                  ...prev,
                  flags: { ...prev.flags, hasShoppingList: true },
                  inventory: addInventoryItem(prev, {
                    id: 'shopping-list',
                    vocabId: 'l6-dongxi',
                    zh: '购物单',
                    pinyin: 'gòuwù dān',
                    en: 'Shopping List',
                    noteEn: 'Press B anytime to check off Milk & Buns.',
                  }),
                  discoveredVocab: addDiscoveredVocab(prev.discoveredVocab, {
                    zh: '超市',
                    pinyin: 'chāoshì',
                    en: 'supermarket',
                  }),
                  storyLog: logEntry(prev, 'Received the shopping list from Li Min.'),
                }));
                showFloatingBanner({
                  vocabId: 'l6-dongxi',
                  zh: '得到购物单',
                  pinyin: 'Dédào gòuwù dān',
                  en: 'Shopping List Added!',
                  noteEn: 'Head west to the glowing Corner Supermarket doorway.',
                  accent: 'gold',
                });
                setShowListSlip(true);
                setDialogue(null);
              },
            });
          },
        },
      ],
    });
  }, [liMin, onZoneComplete, showFloatingBanner]);

  const handleEnterSupermarket = useCallback(() => {
    const s = storyRef.current;
    if (!s.flags.hasShoppingList) {
      playGameSfx('dialogue', mutedRef.current);
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        narrationEn:
          'The Corner Supermarket glows warmly inside. I should speak with Li Min east along the stone street first to get her shopping list.',
        continueLabel: 'Okay',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    transitionScene('supermarket');
  }, [transitionScene]);

  const handleInspectNoticeBoard = useCallback(() => {
    playGameSfx('ui', mutedRef.current);
    setStory((prev) => ({
      ...prev,
      flags: { ...prev.flags, inspectedNoticeBoard: true },
      discoveredVocab: [
        { zh: '明天', pinyin: 'míngtiān', en: 'tomorrow' },
        { zh: '超市', pinyin: 'chāoshì', en: 'supermarket' },
        { zh: '晚饭', pinyin: 'wǎnfàn', en: 'dinner' },
        { zh: '那边', pinyin: 'nàbiān', en: 'over there' },
      ].reduce((acc, w) => addDiscoveredVocab(acc, w), prev.discoveredVocab),
      storyLog: logEntry(prev, 'Inspected the painted street notice board and recorded 4 words.'),
    }));
    setShowNoticeModal(true);
  }, []);

  const handleOpenFoodStall = useCallback(() => {
    const s = storyRef.current;
    if (!s.flags.exchangedPhone) {
      playGameSfx('dialogue', mutedRef.current);
      setDialogue({
        speakerNameZh: TRAVELER_AVATAR.zh,
        speakerNamePinyin: TRAVELER_AVATAR.pinyin,
        speakerNameEn: TRAVELER_AVATAR.en,
        speakerPortrait: TRAVELER_AVATAR.portraitUrl,
        sourceTag: 'story',
        narrationEn:
          'The evening stall is still warming up. I should bring Li Min her groceries and exchange phone numbers first.',
        continueLabel: 'Okay',
        onContinue: () => setDialogue(null),
      });
      return;
    }
    playGameSfx('dialogue', mutedRef.current);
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
        'Warm lantern light and steam greet you and Li Min at the wooden food stall counter.',
      choices: [
        {
          id: 'order-baozi',
          zh: '晚饭我想吃包子。',
          pinyin: 'Wǎnfàn wǒ xiǎng chī bāozi.',
          en: 'Complete the evening dinner chapter!',
          isTextbook: true,
          onSelect: () => {
            playGameSfx('quest', mutedRef.current);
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
                'Completed The Lost Shopping List over warm dinner with Li Min and Auntie Chen!'
              ),
            }));
            onZoneComplete?.('lesson-6:vocab');
            showFloatingBanner({
              zh: '华灯夜市成',
              pinyin: 'Huádēng yèshì chéng',
              en: 'Chapter Complete!',
              noteEn: 'Warm dinner shared with Li Min and Auntie Chen.',
              accent: 'crimson',
            }, 4600);
            setDialogue(null);
            setShowCompletionModal(true);
          },
        },
      ],
    });
  }, [chenAyi, liMin, onZoneComplete, showFloatingBanner]);

  const handleTalkAuntie = useCallback(() => {
    const s = storyRef.current;
    playGameSfx('dialogue', mutedRef.current);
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
          'You have both milk and steamed buns! Walk toward the front doorway behind you to return to the lantern street.',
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
      narrationEn: 'Auntie Chen welcomes you warmly from behind the wooden checkout counter.',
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
                'Auntie Chen lit the way to the chilled milk cabinet and bamboo bun steamer.'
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
                'Both floor beacons now pulse gold! Grab chilled milk on the left and warm steamed buns on the right.',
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
              narrationEn: 'Join two shopping items cleanly with he (and). Try again!',
              continueLabel: 'Ask Again',
              onContinue: handleTalkAuntie,
            });
          },
        },
      ],
    });
  }, [chenAyi]);

  // Non-blocking immediate item pickup — physically removes 3D bottles from cabinet
  const handlePickupMilk = useCallback(() => {
    const s = storyRef.current;
    if (s.flags.collectedMilk) {
      playGameSfx('ui', mutedRef.current);
      showFloatingBanner({
        vocabId: 'l6-niunai',
        zh: '牛奶',
        pinyin: 'niúnǎi',
        en: 'Already in Your Bag',
        noteEn: s.flags.collectedBaozi
          ? 'Both items ready — head to the front exit!'
          : 'Now grab warm steamed buns on the right.',
        accent: 'gold',
      }, 2800);
      return;
    }

    const willHaveBoth = s.flags.collectedBaozi;
    playGameSfx('pickup', mutedRef.current);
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
            ? 'Collected both Milk and Steamed Buns! Exit to meet Li Min.'
            : 'Collected chilled milk from the dairy cabinet.'
        ),
      };
    });
    showFloatingBanner({
      vocabId: 'l6-niunai',
      zh: '牛奶',
      pinyin: 'niúnǎi',
      en: willHaveBoth ? 'Milk Collected · All Items Ready!' : 'Milk Added to Bag (1/2)',
      noteEn: willHaveBoth
        ? 'Head to the exit doorway behind you to meet Li Min.'
        : 'Walk right to the bamboo steamer for steamed buns.',
      accent: willHaveBoth ? 'crimson' : 'gold',
    }, 4000);
  }, [showFloatingBanner]);

  // Non-blocking immediate item pickup — physically removes 3D buns from steamer
  const handlePickupBaozi = useCallback(() => {
    const s = storyRef.current;
    if (s.flags.collectedBaozi) {
      playGameSfx('ui', mutedRef.current);
      showFloatingBanner({
        vocabId: 'l6-baozi',
        zh: '包子',
        pinyin: 'bāozi',
        en: 'Already in Your Bag',
        noteEn: s.flags.collectedMilk
          ? 'Both items ready — head to the front exit!'
          : 'Now grab chilled milk on the left.',
        accent: 'gold',
      }, 2800);
      return;
    }

    const willHaveBoth = s.flags.collectedMilk;
    playGameSfx('pickup', mutedRef.current);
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
            ? 'Collected both Milk and Steamed Buns! Exit to meet Li Min.'
            : 'Collected warm steamed buns from the bamboo steamer.'
        ),
      };
    });
    showFloatingBanner({
      vocabId: 'l6-baozi',
      zh: '包子',
      pinyin: 'bāozi',
      en: willHaveBoth ? 'Steamed Buns · All Items Ready!' : 'Steamed Buns Added (1/2)',
      noteEn: willHaveBoth
        ? 'Head to the exit doorway behind you to meet Li Min.'
        : 'Walk left to the chilled cabinet for milk.',
      accent: willHaveBoth ? 'crimson' : 'gold',
    }, 4000);
  }, [showFloatingBanner]);

  const handleInspectSnacks = useCallback(() => {
    playGameSfx('dialogue', mutedRef.current);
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
        'Tea tins, sweet rice cakes, and jars line the timber aisle — everyday goods of the corner shop.',
      continueLabel: 'Keep Exploring',
      onContinue: () => setDialogue(null),
    });
  }, []);

  const triggerEntity = useCallback(
    (id: string) => {
      switch (id) {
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
          transitionScene('street');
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
          playGameSfx('ui', mutedRef.current);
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
    interactRef.current = triggerEntity;
  }, [triggerEntity]);

  /* -------------------------- Three.js World Setup ------------------------- */

  useEffect(() => {
    if (fallback2D) return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setFallback2D(true);
      return;
    }

    let disposed = false;
    let frameId = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) setFallback2D(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101a28);
    scene.fog = new THREE.FogExp2(0x16202e, 0.0155);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const width = mount.clientWidth || 1000;
    const height = mount.clientHeight || 560;
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 145);

    // Balanced cool-twilight vs. warm-amber three-point lighting rig (≤ 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0x6b8bc2, 0x3b271c, 0.86);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xffdfb8, 1.12);
    moonKey.position.set(12, 18, 10);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.set(1024, 1024);
      moonKey.shadow.camera.left = -22;
      moonKey.shadow.camera.right = 22;
      moonKey.shadow.camera.top = 16;
      moonKey.shadow.camera.bottom = -16;
      moonKey.shadow.camera.near = 1;
      moonKey.shadow.camera.far = 48;
      moonKey.shadow.bias = -0.0005;
      moonKey.shadow.normalBias = 0.03;
    }
    scene.add(moonKey);

    // Subtle cool twilight rim backlight carving crisp silhouettes along roofs & characters
    const rimLight = new THREE.DirectionalLight(0x82abeb, 0.62);
    rimLight.position.set(-14, 12, -14);
    scene.add(rimLight);

    const tex = createTextureRegistry(renderer.capabilities.getMaxAnisotropy());
    const streetHandles = buildEveningStreet3D(tex, isSoftwareGl);
    const marketHandles = buildSupermarket3D(tex, isSoftwareGl);

    scene.add(streetHandles.group);
    scene.add(marketHandles.group);

    // Visible 3D Player Character (sculpted Traveler with woven linen tunic, 512px face & satchel)
    const travelerFace = tex.createFaceTexture({
      skinHex: '#e9c4a4',
      cheekHex: 'rgba(206,118,98,0.18)',
      browHex: '#201916',
      eyeHex: '#2a1f1a',
      smile: 0.95,
    });
    const travelerCoat = tex.fabricTex('#1e3f3b', { pattern: 'linen', repeatX: 2, repeatY: 2 });
    const playerRig = buildCharacterRig(
      {
        buildType: 'athletic',
        scale: 1.0,
        coatColor: 0x1e3f3b,
        coatTex: travelerCoat.map,
        coatBump: travelerCoat.bumpMap,
        innerColor: 0xe6dcc6,
        trimColor: 0xd5a34a,
        trouserColor: 0x1e2226,
        skinColor: 0xe9c4a4,
        hairColor: 0x1b1614,
        shoeColor: 0x241914,
        faceTex: travelerFace,
        hairStyle: 'traveler',
        hasSatchel: true,
        scarfColor: 0x8f2028,
        jadeAccent: true,
      },
      tex.contactShadow()
    );
    playerRig.root.position.set(simRef.current.x, 0, simRef.current.z);
    playerRig.root.rotation.y = simRef.current.yaw;
    scene.add(playerRig.root);

    const applySceneVisibility = (sc: 'street' | 'supermarket') => {
      streetHandles.group.visible = sc === 'street';
      marketHandles.group.visible = sc === 'supermarket';
      if (sc === 'street') {
        scene.background = new THREE.Color(0x101a28);
        scene.fog = new THREE.FogExp2(0x16202e, 0.0155);
        hemi.intensity = 0.86;
        rimLight.intensity = 0.62;
      } else {
        scene.background = new THREE.Color(0x231a14);
        scene.fog = new THREE.FogExp2(0x231a14, 0.019);
        hemi.intensity = 1.05;
        rimLight.intensity = 0.24;
      }
    };
    applySceneVisibility(activeSceneRef.current);
    sceneSwitchRef.current = applySceneVisibility;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ---- Camera Drag Orbit, Wheel Zoom & 3D Click/Tap Raycasting ----
    const onPointerDown = (e: PointerEvent) => {
      if (uiBlockedRef.current) return;
      simRef.current.dragging = true;
      simRef.current.downPtrX = e.clientX;
      simRef.current.downPtrY = e.clientY;
      simRef.current.lastPtrX = e.clientX;
      simRef.current.lastPtrY = e.clientY;
      simRef.current.dragMoved = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!simRef.current.dragging) return;
      const dx = e.clientX - simRef.current.lastPtrX;
      const dy = e.clientY - simRef.current.lastPtrY;
      simRef.current.lastPtrX = e.clientX;
      simRef.current.lastPtrY = e.clientY;
      simRef.current.dragMoved += Math.hypot(dx, dy);
      simRef.current.camYaw -= dx * 0.0065;
      simRef.current.camPitch = THREE.MathUtils.clamp(
        simRef.current.camPitch + dy * 0.0045,
        0.16,
        0.92
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = simRef.current.dragging && simRef.current.dragMoved < 6;
      simRef.current.dragging = false;
      if (!wasClick || uiBlockedRef.current) return;

      // Perform 3D raycast on click/tap inside the canvas bounds
      const rect = renderer.domElement.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }

      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);

      const sc = activeSceneRef.current;
      const targetGroup = sc === 'street' ? streetHandles.group : marketHandles.group;
      const hits = _raycaster.intersectObjects(targetGroup.children, true);

      let entityId: string | null = null;
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (typeof obj.userData?.entityId === 'string') {
            entityId = obj.userData.entityId;
            break;
          }
          obj = obj.parent;
        }
        if (entityId) break;
      }
      if (!entityId) return;

      const layout = sc === 'street' ? STREET_3D_LAYOUT : SUPERMARKET_3D_LAYOUT;
      const entity = layout.entities.find((item) => item.id === entityId);
      if (!entity) return;

      const dist = Math.hypot(simRef.current.x - entity.x, simRef.current.z - entity.z);
      if (dist <= entity.interactRadius + 2.5) {
        interactRef.current(entity.id);
      } else {
        playGameSfx('ui', mutedRef.current);
        showFloatingBanner(
          {
            zh: '走近一点',
            pinyin: 'Zǒujìn yìdiǎn',
            en: 'Walk Closer to Interact',
            noteEn: `Move nearer to ${entity.en} and click or press E.`,
            accent: 'gold',
          },
          2200
        );
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (uiBlockedRef.current) return;
      e.preventDefault();
      simRef.current.camDist = THREE.MathUtils.clamp(
        simRef.current.camDist + e.deltaY * 0.004,
        4.2,
        12.5
      );
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 1000;
      const h = mount.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);
    window.addEventListener('resize', onResize);

    // Keyboard movement & interact handlers
    const onKeyDown = (e: KeyboardEvent) => {
      if (uiBlockedRef.current) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'e' || k === ' ' || k === 'enter') {
        if (nearIdRef.current) {
          e.preventDefault();
          interactRef.current(nearIdRef.current);
        }
        return;
      }
      keysRef.current.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    const onBlur = () => {
      keysRef.current.clear();
      dpadRef.current = { up: false, down: false, left: false, right: false };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Software-WebGL friendly frame pacing helper
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const clock = new THREE.Clock();
    setWebglReady(true);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, clock.getDelta()));
      const elapsed = clock.elapsedTime;
      const sim = simRef.current;
      const sc = activeSceneRef.current;
      const layout = sc === 'street' ? STREET_3D_LAYOUT : SUPERMARKET_3D_LAYOUT;

      // Read camera-relative movement input
      let inX = 0;
      let inZ = 0;
      if (!uiBlockedRef.current) {
        const k = keysRef.current;
        const d = dpadRef.current;
        if (k.has('a') || k.has('arrowleft') || d.left) inX -= 1;
        if (k.has('d') || k.has('arrowright') || d.right) inX += 1;
        if (k.has('w') || k.has('arrowup') || d.up) inZ -= 1;
        if (k.has('s') || k.has('arrowdown') || d.down) inZ += 1;
      }

      const maxSpeed = 4.6;
      let targetVx = 0;
      let targetVz = 0;
      if (inX !== 0 || inZ !== 0) {
        const len = Math.hypot(inX, inZ);
        const nx = inX / len;
        const nz = inZ / len;
        const sinY = Math.sin(sim.camYaw);
        const cosY = Math.cos(sim.camYaw);
        targetVx = (nx * cosY + nz * sinY) * maxSpeed;
        targetVz = (-nx * sinY + nz * cosY) * maxSpeed;
      }

      // Smooth acceleration & deceleration
      sim.vx = THREE.MathUtils.damp(sim.vx, targetVx, 11, dt);
      sim.vz = THREE.MathUtils.damp(sim.vz, targetVz, 11, dt);

      const speed = Math.hypot(sim.vx, sim.vz);
      if (speed > 0.04) {
        const nextPos = resolve3DMovement(sim.x, sim.z, sim.vx * dt, sim.vz * dt, layout);
        const moved = Math.hypot(nextPos.x - sim.x, nextPos.z - sim.z);
        sim.x = nextPos.x;
        sim.z = nextPos.z;

        const targetYaw = Math.atan2(sim.vx, sim.vz);
        const diff = Math.atan2(Math.sin(targetYaw - sim.yaw), Math.cos(targetYaw - sim.yaw));
        sim.yaw += diff * Math.min(1, dt * 11);

        const nowMs = performance.now();
        const cadenceMs = 280 + (1 - Math.min(1, speed / maxSpeed)) * 120;
        if (moved > 0.015 && nowMs - sim.lastStepMs > cadenceMs) {
          sim.lastStepMs = nowMs;
          playFootstep(sc === 'street' ? 'stone' : 'wood', mutedRef.current);
        }
      }

      playerRig.root.position.set(sim.x, 0, sim.z);
      playerRig.root.rotation.y = sim.yaw;
      animateCharacterRig(playerRig, dt, speed / maxSpeed, elapsed, false, 'default');

      // Update nearest interactable entity first so world highlights stay synchronous
      const near = findNearest3DEntity(sim.x, sim.z, layout);
      const nextId = near?.entity.id ?? null;
      if (nextId !== nearIdRef.current) {
        nearIdRef.current = nextId;
        setNearEntity(near?.entity ?? null);
      }

      // Update active scene actors & reactive beacons
      const flags = storyRef.current.flags;
      if (sc === 'street') {
        streetHandles.update(dt, elapsed, sim.x, sim.z, {
          hasShoppingList: flags.hasShoppingList,
          bothCollected: flags.collectedMilk && flags.collectedBaozi,
          exchangedPhone: flags.exchangedPhone,
          completedDinner: flags.completedDinner,
          nearEntityId: nextId,
        });
      } else {
        marketHandles.update(dt, elapsed, sim.x, sim.z, {
          talkedToAuntie: flags.talkedToAuntie,
          collectedMilk: flags.collectedMilk,
          collectedBaozi: flags.collectedBaozi,
          arrangedSign: flags.arrangedSign,
          nearEntityId: nextId,
        });
      }

      // Smooth damped cinematic third-person camera framing roofs & horizon
      _desiredLook.set(sim.x + sim.vx * 0.08, 1.48, sim.z + sim.vz * 0.08);
      const horiz = Math.cos(sim.camPitch) * sim.camDist;
      const vert = Math.sin(sim.camPitch) * sim.camDist;
      _desiredCamPos.set(
        sim.x + Math.sin(sim.camYaw) * horiz,
        Math.max(1.30, 1.34 + vert),
        sim.z + Math.cos(sim.camYaw) * horiz
      );

      if (sc === 'street') {
        _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, -16.0, 16.0);
        _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -4.15, 7.25);
        _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, 1.30, 9.4);
      } else {
        _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, -7.35, 7.35);
        _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -4.10, 4.55);
        _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, 1.35, 4.30);
      }

      if (sim.snapCamera) {
        _camTarget.copy(_desiredLook);
        camera.position.copy(_desiredCamPos);
        sim.snapCamera = false;
      } else {
        _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLook.x, 11, dt);
        _camTarget.y = THREE.MathUtils.damp(_camTarget.y, _desiredLook.y, 11, dt);
        _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLook.z, 11, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 9, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 9, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 9, dt);
      }
      camera.lookAt(_camTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    // Snap camera nicely to initial player framing
    camera.position.set(
      simRef.current.x + Math.sin(simRef.current.camYaw) * simRef.current.camDist,
      3.4,
      simRef.current.z + Math.cos(simRef.current.camYaw) * simRef.current.camDist
    );
    camera.lookAt(simRef.current.x, 1.48, simRef.current.z);

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTex.dispose();
      tex.disposeAll();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [fallback2D, showFloatingBanner]);

  /* ----------------------- Signboard Puzzle Handlers ----------------------- */

  const handleToggleSignWord = (id: string, zh: string) => {
    playGameSfx('ui', muted);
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
      playGameSfx('quest', muted);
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
      scheduleTimer(() => setShowSignPuzzle(false), 1100);
    } else {
      playChime('wrong', muted);
      setSignFeedback('Hint: Subject, then Go to Place, then Action.');
    }
  };

  const handleResetStory = useCallback(() => {
    clearAllTransientTimers();
    stopSpeech();

    const fresh = createFreshL6StoryState();
    storyRef.current = fresh;
    saveL6StoryState(fresh);
    setStory(fresh);

    activeSceneRef.current = 'street';
    setActiveScene('street');
    sceneSwitchRef.current('street');

    keysRef.current.clear();
    dpadRef.current = { up: false, down: false, left: false, right: false };
    nearIdRef.current = null;
    setNearEntity(null);

    simRef.current.x = -2.2;
    simRef.current.z = 1.6;
    simRef.current.vx = 0;
    simRef.current.vz = 0;
    simRef.current.yaw = Math.PI * 0.65;
    simRef.current.camYaw = -0.28;
    simRef.current.camPitch = 0.30;
    simRef.current.camDist = 6.4;
    simRef.current.snapCamera = true;
    simRef.current.lastStepMs = 0;
    simRef.current.dragging = false;
    simRef.current.dragMoved = 0;

    setDialogue(null);
    setShowBag(false);
    setShowJournal(false);
    setShowListSlip(false);
    setShowNoticeModal(false);
    setShowSignPuzzle(false);
    setShowCompletionModal(false);
    setSignPicked([]);
    setSignFeedback(null);
    setPickupBanner(null);
    setSceneFade(false);

    playGameSfx('ui', mutedRef.current);
  }, [clearAllTransientTimers]);

  const setDpad = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    dpadRef.current[dir] = active;
  };

  // Graceful fallback to existing 2.5D adventure world
  if (fallback2D) {
    return (
      <div className="relative flex flex-col">
        <div className="flex items-center justify-between border-b border-[#D5A34A]/35 bg-[#10201E] px-4 py-2 text-xs text-[#E5C17B]">
          <span>Playing 2.5D Adventure Mode (your quest progress is shared).</span>
          <button
            type="button"
            onClick={() => {
              setWebglReady(false);
              setFallback2D(false);
            }}
            className="inline-flex items-center gap-1.5 border border-[#D5A34A]/55 bg-[#182D2B] px-3 py-1 text-[11px] font-semibold text-[#F1E5CC] hover:bg-[#8F2028]"
          >
            <Layers className="h-3.5 w-3.5 text-[#E5C17B]" />
            <span>Switch to 3D World</span>
          </button>
        </div>
        <Lesson6StorySlice
          muted={muted}
          onOpenClassicZone={onOpenClassicZone}
          onZoneComplete={onZoneComplete}
          onBackToAcademy={onBackToAcademy}
        />
      </div>
    );
  }

  const questSteps = deriveL6QuestSteps(story.flags);
  const activeObj = getActiveObjective(story.flags);
  const isStreet = activeScene === 'street';

  return (
    <div
      className="relative h-[calc(100vh-4rem)] min-h-[540px] w-full overflow-hidden bg-[#0E1620]"
      aria-label="Lesson 6 3D Adventure: The Lost Shopping List"
    >
      {/* Dedicated Edge-to-Edge WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Scene Transition Curtain */}
      <div
        className={`pointer-events-none absolute inset-0 z-30 bg-[#0A1312] transition-opacity duration-300 ${
          sceneFade ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Initial 3D Scene Loading Curtain */}
      {!webglReady && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[#10201E] text-center">
          <ChineseText
            zh="华灯夜市 · 三维世界"
            pinyin="Huádēng yèshì · sānwéi shìjiè"
            en="Entering the 3D lantern street…"
            size="lg"
            tone="light"
            align="center"
          />
          <div className="h-1 w-48 overflow-hidden bg-[#182D2B]">
            <div className="h-full w-1/2 bg-[#E5C17B]" />
          </div>
        </div>
      )}

      {/* TOP-LEFT: Ultra-Slim Floating Objective Strip (zero backdrop-blur over WebGL) */}
      <button
        type="button"
        onClick={() => {
          playGameSfx('ui', muted);
          setShowBag(false);
          setShowJournal(true);
        }}
        className="group absolute left-3 top-3 z-20 flex max-w-[238px] flex-col gap-1 border border-[#D5A34A]/32 bg-[#0C1817]/78 px-3 py-1.5 text-left shadow-[0_6px_18px_rgba(0,0,0,0.34)] transition-colors hover:border-[#E5C17B]/70 hover:bg-[#112220]/90 sm:left-4 sm:top-3.5 sm:max-w-[264px]"
        aria-label="Open Travel Journal and objectives"
      >
        <div className="flex items-center justify-between gap-2.5">
          <ChineseText
            zh={isStreet ? '华灯夜市' : '街角超市'}
            pinyin={isStreet ? 'Huádēng yèshì' : 'Jiējiǎo chāoshì'}
            size="xs"
            tone="light"
            align="left"
            zhClassName="text-[11px] font-semibold leading-none text-[#E5C17B]"
            pinyinClassName="text-[8px] text-[#E5C17B]/70 mt-0.5"
          />
          {/* Minimal 5-Step Quest Dots */}
          <div className="flex items-center gap-1" aria-label="Quest progress">
            {questSteps.map((step) => (
              <span
                key={step.id}
                title={step.en}
                className={`h-1.5 w-1.5 rounded-full border transition-all ${
                  step.status === 'completed'
                    ? 'border-[#E5C17B] bg-[#D5A34A]'
                    : step.status === 'active'
                    ? 'border-[#F1E5CC] bg-[#8F2028]'
                    : 'border-[#D5A34A]/30 bg-transparent'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 border-t border-[#D5A34A]/15 pt-1">
          <Compass className="h-3 w-3 shrink-0 text-[#E5C17B]/85 transition-transform group-hover:rotate-12" />
          <span className="truncate text-[10.5px] font-medium text-[#F1E5CC]/92">
            {activeObj.en}
          </span>
        </div>
      </button>

      {/* TOP-RIGHT: Single Sleek Grouped Control Dock (primary crisp, secondary muted) */}
      <div className="absolute right-3 top-3 z-20 flex items-center divide-x divide-[#D5A34A]/20 border border-[#D5A34A]/32 bg-[#0C1817]/78 shadow-[0_6px_18px_rgba(0,0,0,0.34)] sm:right-4 sm:top-3.5">
        <button
          type="button"
          onClick={() => {
            playGameSfx('ui', muted);
            setShowJournal(false);
            setShowBag((v) => !v);
          }}
          title="Travel Bag (B)"
          aria-label="Open Travel Bag"
          className={`relative flex items-center gap-1 px-2.5 py-1.5 text-[10.5px] font-medium transition-colors ${
            showBag
              ? 'bg-[#8F2028] text-[#F1E5CC]'
              : 'text-[#F1E5CC]/95 hover:bg-[#162926]'
          }`}
        >
          <Backpack className="h-3.5 w-3.5 text-[#E5C17B]" />
          <span className="hidden sm:inline">Bag</span>
          {story.inventory.length > 0 && (
            <span className="flex h-3.5 min-w-[14px] items-center justify-center bg-[#D5A34A] px-0.5 text-[8.5px] font-bold text-[#10201E]">
              {story.inventory.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            playGameSfx('ui', muted);
            setShowBag(false);
            setShowJournal((v) => !v);
          }}
          title="Travel Journal (J)"
          aria-label="Open Travel Journal"
          className={`flex items-center gap-1 px-2.5 py-1.5 text-[10.5px] font-medium transition-colors ${
            showJournal
              ? 'bg-[#8F2028] text-[#F1E5CC]'
              : 'text-[#F1E5CC]/95 hover:bg-[#162926]'
          }`}
        >
          <ScrollText className="h-3.5 w-3.5 text-[#E5C17B]" />
          <span className="hidden sm:inline">Journal</span>
        </button>

        {onOpenSettings && (
          <button
            type="button"
            onClick={() => {
              playGameSfx('ui', muted);
              onOpenSettings();
            }}
            title="Sound & Settings"
            aria-label="Open Sound and Settings"
            className="flex h-[30px] w-[30px] items-center justify-center text-[#F1E5CC]/68 transition-colors hover:bg-[#162926] hover:text-[#E5C17B]"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playGameSfx('ui', muted);
            setFallback2D(true);
          }}
          title="Switch to 2.5D Fallback View"
          aria-label="Switch to 2.5D View"
          className="flex h-[30px] items-center gap-1 px-2 text-[10px] font-medium text-[#F1E5CC]/68 transition-colors hover:bg-[#162926] hover:text-[#E5C17B]"
        >
          <Layers className="h-3 w-3" />
          <span className="hidden sm:inline">2.5D</span>
        </button>

        {story.flags.completedDinner && (
          <button
            type="button"
            onClick={() => setShowCompletionModal(true)}
            title="Play Again / View Chapter Summary"
            aria-label="Replay Experience"
            className="flex h-[30px] items-center gap-1 px-2 text-[10px] font-semibold text-[#E5C17B] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC]"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Replay</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playGameSfx('ui', muted);
            onOpenClassicZone('intro');
          }}
          title="Return to Lesson 6 Hub"
          aria-label="Return to Lesson 6 Hub"
          className="flex h-[30px] items-center gap-1 px-2 text-[10px] font-medium text-[#E5C17B] transition-colors hover:bg-[#162926] hover:text-[#F1E5CC]"
        >
          <BookOpen className="h-3 w-3" />
          <span className="hidden sm:inline">Lesson 6</span>
        </button>

        <button
          type="button"
          onClick={onBackToAcademy}
          title="Return to Chinese Academy"
          aria-label="Return to Chinese Academy"
          className="flex h-[30px] items-center gap-1 px-2 text-[10px] font-medium text-[#F1E5CC]/68 transition-colors hover:bg-[#8F2028]/85 hover:text-[#F1E5CC]"
        >
          <ArrowLeft className="h-3 w-3" />
          <span className="hidden md:inline">Academy</span>
        </button>
      </div>

      {/* Fleeting Non-Blocking Pickup & Discovery Banner */}
      {pickupBanner && (
        <div
          className={`animate-pop-discover pointer-events-none absolute left-1/2 top-20 z-20 flex max-w-[90vw] -translate-x-1/2 items-center gap-3.5 border-2 px-4 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.72)] sm:top-4 ${
            pickupBanner.accent === 'crimson'
              ? 'border-[#E5C17B] bg-[#8F2028]/96'
              : 'border-[#D5A34A] bg-[#0F1E1C]/95'
          }`}
          role="status"
          aria-live="polite"
        >
          {pickupBanner.vocabId && (
            <div className="h-11 w-11 shrink-0 overflow-hidden border border-[#E5C17B]/60 bg-[#F1E5CC]/95">
              <VocabIllustration id={pickupBanner.vocabId} accent="imperial" />
            </div>
          )}
          <div className="min-w-0">
            <ChineseText
              zh={pickupBanner.zh}
              pinyin={pickupBanner.pinyin}
              en={pickupBanner.en}
              size="sm"
              tone="light"
              align="left"
              zhClassName="text-sm font-bold leading-none"
              pinyinClassName="text-[10px] text-[#E5C17B]"
              enClassName="text-[11px] font-semibold text-[#F1E5CC]"
            />
            <p className="mt-0.5 text-[10px] text-[#F1E5CC]/80">{pickupBanner.noteEn}</p>
          </div>
        </div>
      )}

      {/* Contextual Floating [E] Interaction Prompt */}
      {nearEntity && !uiBlocked && (
        <div className="absolute bottom-20 left-1/2 z-20 -translate-x-1/2 lg:bottom-11">
          <button
            type="button"
            onClick={() => triggerEntity(nearEntity.id)}
            className="animate-pop-discover flex items-center gap-3 border-2 border-[#E5C17B] bg-[#8F2028]/95 px-4 py-2 text-[#F1E5CC] shadow-[0_10px_28px_rgba(0,0,0,0.65)] transition-transform hover:scale-[1.03] hover:bg-[#A92831]"
          >
            <span className="border border-[#E5C17B]/85 bg-[#0F1E1C] px-2 py-0.5 text-[11px] font-bold text-[#E5C17B]">
              E
            </span>
            <ChineseText
              zh={nearEntity.zh}
              pinyin={nearEntity.pinyin}
              en={nearEntity.promptAction}
              size="xs"
              tone="light"
              align="left"
              zhClassName="text-xs leading-none whitespace-nowrap"
              pinyinClassName="text-[9px] text-[#E5C17B] whitespace-nowrap"
              enClassName="text-[9px] text-[#F1E5CC]/88 whitespace-nowrap"
            />
          </button>
        </div>
      )}

      {/* Desktop Whisper-Quiet Hint (Bottom-Left) + Camera Zoom Controls (Bottom-Right) */}
      {!uiBlocked && (
        <>
          <div className="pointer-events-none absolute bottom-2.5 left-4 z-10 hidden text-[10px] tracking-[0.06em] text-[#F1E5CC]/58 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] lg:block">
            WASD move · Drag orbit · E interact · B bag · J journal
          </div>
          <div className="absolute bottom-2.5 right-4 z-10 hidden items-center divide-x divide-[#D5A34A]/18 border border-[#D5A34A]/26 bg-[#0C1817]/70 lg:flex">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => {
                simRef.current.camDist = THREE.MathUtils.clamp(simRef.current.camDist - 1.1, 4.2, 12.5);
              }}
              className="flex h-6 w-6 items-center justify-center text-[#E5C17B]/78 hover:bg-[#162926] hover:text-[#E5C17B]"
            >
              <Plus className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => {
                simRef.current.camDist = THREE.MathUtils.clamp(simRef.current.camDist + 1.1, 4.2, 12.5);
              }}
              className="flex h-6 w-6 items-center justify-center text-[#E5C17B]/78 hover:bg-[#162926] hover:text-[#E5C17B]"
            >
              <Minus className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Reset camera"
              onClick={() => {
                const isMarket = activeSceneRef.current === 'supermarket';
                simRef.current.camYaw = isMarket ? 0 : -0.28;
                simRef.current.camPitch = isMarket ? 0.28 : 0.30;
                simRef.current.camDist = isMarket ? 6.8 : 6.4;
              }}
              className="flex h-6 w-6 items-center justify-center text-[#E5C17B]/78 hover:bg-[#162926] hover:text-[#E5C17B]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </>
      )}

      {/* Mobile Touch D-Pad + Contextual Action Button */}
      {!uiBlocked && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between lg:hidden">
          <div className="pointer-events-auto grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Walk forward"
              onPointerDown={() => setDpad('up', true)}
              onPointerUp={() => setDpad('up', false)}
              onPointerLeave={() => setDpad('up', false)}
              onPointerCancel={() => setDpad('up', false)}
              className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#0F1E1C]/86 text-[#E5C17B] active:bg-[#8F2028]"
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
              className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#0F1E1C]/86 text-[#E5C17B] active:bg-[#8F2028]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Walk back"
              onPointerDown={() => setDpad('down', true)}
              onPointerUp={() => setDpad('down', false)}
              onPointerLeave={() => setDpad('down', false)}
              onPointerCancel={() => setDpad('down', false)}
              className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#0F1E1C]/86 text-[#E5C17B] active:bg-[#8F2028]"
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
              className="flex h-10 w-10 items-center justify-center border border-[#D5A34A]/65 bg-[#0F1E1C]/86 text-[#E5C17B] active:bg-[#8F2028]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {nearEntity && (
            <button
              type="button"
              onClick={() => triggerEntity(nearEntity.id)}
              className="pointer-events-auto border-2 border-[#E5C17B] bg-[#8F2028] px-4 py-2.5 text-xs font-semibold text-[#F1E5CC] shadow-xl active:bg-[#A92831]"
            >
              {nearEntity.promptAction}
            </button>
          )}
        </div>
      )}

      {/* CINEMATIC FLOATING BOTTOM DIALOGUE CARD (zero backdrop-blur over WebGL) */}
      {dialogue && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center sm:inset-x-5 sm:bottom-5">
          <div className="animate-pop-discover pointer-events-auto relative w-full max-w-4xl border-2 border-[#D5A34A]/85 bg-[#0F1E1C]/96 px-4 py-4 shadow-[0_22px_60px_rgba(0,0,0,0.82)] sm:px-6 sm:py-5">
            <button
              type="button"
              onClick={() => setDialogue(null)}
              aria-label="Close dialogue"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-start">
              {/* Speaker Portrait */}
              <div className="flex items-center gap-3 md:w-20 md:flex-col md:items-center">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#182D2B] shadow-lg md:h-18 md:w-18">
                  <img
                    src={dialogue.speakerPortrait}
                    alt={dialogue.speakerNameEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <ChineseText
                  zh={dialogue.speakerNameZh}
                  pinyin={dialogue.speakerNamePinyin}
                  en={dialogue.speakerNameEn}
                  size="xs"
                  tone="light"
                  align="center"
                  zhClassName="text-xs font-bold leading-none"
                  pinyinClassName="text-[9px] text-[#E5C17B]"
                  enClassName="text-[9px] text-[#F1E5CC]/65"
                />
              </div>

              {/* Lines & Choices */}
              <div className="min-w-0 space-y-2.5 pr-6 md:pr-0">
                <div className="flex flex-wrap items-center gap-2">
                  {dialogue.sourceTag === 'textbook' ? (
                    <span className="inline-flex items-center gap-1 border border-[#D5A34A]/65 bg-[#8F2028]/90 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#F1E5CC] uppercase">
                      <BookOpen className="h-3 w-3 text-[#E5C17B]" />
                      Textbook Line
                    </span>
                  ) : (
                    <span className="border border-[#D5A34A]/35 bg-[#182D2B] px-2 py-0.5 text-[10px] font-medium tracking-[0.1em] text-[#E5C17B] uppercase">
                      Story Context
                    </span>
                  )}

                  {dialogue.textbookZh && (
                    <button
                      type="button"
                      onClick={() => speakMandarin(dialogue.textbookZh!, muted)}
                      className="inline-flex items-center gap-1 border border-[#D5A34A]/40 bg-[#182D2B] px-2.5 py-0.5 text-[10px] text-[#E5C17B] transition-colors hover:border-[#E5C17B]"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Browser Voice (zh-CN)</span>
                    </button>
                  )}
                </div>

                {dialogue.textbookZh && dialogue.textbookPinyin && (
                  <div className="border-l-2 border-[#D5A34A] pl-3">
                    <ChineseText
                      zh={dialogue.textbookZh}
                      pinyin={dialogue.textbookPinyin}
                      size="lg"
                      tone="light"
                      align="left"
                    />
                  </div>
                )}

                <p className="text-sm leading-relaxed text-[#F1E5CC]/90">
                  {dialogue.narrationEn}
                </p>

                {dialogue.choices && dialogue.choices.length > 0 ? (
                  <div className="grid gap-2 pt-1 sm:grid-cols-2">
                    {dialogue.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={choice.onSelect}
                        className="group flex flex-col items-start gap-1 border border-[#D5A34A]/50 bg-[#182D2B]/95 px-3.5 py-2.5 text-left transition-all hover:border-[#E5C17B] hover:bg-[#8F2028]"
                      >
                        {choice.zh && choice.pinyin ? (
                          <ChineseText
                            zh={choice.zh}
                            pinyin={choice.pinyin}
                            en={choice.en}
                            size="sm"
                            tone="light"
                            align="left"
                          />
                        ) : (
                          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1E5CC]">
                            <span>{choice.en}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B] transition-transform group-hover:translate-x-0.5" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                ) : dialogue.onContinue ? (
                  <button
                    type="button"
                    onClick={dialogue.onContinue}
                    className="inline-flex items-center gap-2 border border-[#E5C17B] bg-[#8F2028] px-5 py-2 text-xs font-semibold tracking-[0.1em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
                  >
                    <span>{dialogue.continueLabel || 'Continue'}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bespoke Dark-Lacquer Travel Bag Drawer [B] */}
      {showBag && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#071110]/76"
          role="dialog"
          aria-modal="true"
          aria-label="Travel Bag"
        >
          <div className="absolute inset-0" onClick={() => setShowBag(false)} aria-hidden="true" />
          <aside className="animate-scene-arrive adventure-scroll relative z-10 flex h-full w-full max-w-sm flex-col overflow-y-auto border-l-2 border-[#D5A34A] bg-[#10201E] text-[#F1E5CC] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#D5A34A]/30 bg-[#0B1715] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center border border-[#D5A34A]/65 bg-[#8F2028] text-[#E5C17B]">
                  <Backpack className="h-4 w-4" />
                </span>
                <ChineseText
                  zh="行囊"
                  pinyin="Xíngnáng"
                  en={`Travel Bag · ${story.inventory.length} Items`}
                  size="sm"
                  tone="light"
                  align="left"
                  zhClassName="text-lg font-bold leading-none"
                  pinyinClassName="text-[10px] text-[#E5C17B]"
                  enClassName="text-[10px] text-[#F1E5CC]/72"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowBag(false)}
                aria-label="Close travel bag"
                className="flex h-8 w-8 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 p-5">
              {/* Quick Errand Checklist */}
              {story.flags.hasShoppingList && (
                <div className="border border-[#D5A34A]/40 bg-[#182D2B]/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#E5C17B] uppercase">
                      Active Errand
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowBag(false);
                        setShowListSlip(true);
                      }}
                      className="text-[10px] text-[#E5C17B] underline underline-offset-2 hover:text-[#F1E5CC]"
                    >
                      Open List Slip
                    </button>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div
                      className={`flex items-center justify-between border px-2.5 py-1.5 text-[11px] ${
                        story.flags.collectedMilk
                          ? 'border-[#D5A34A] bg-[#D5A34A]/18 text-[#F1E5CC]'
                          : 'border-[#D5A34A]/25 bg-[#0F1E1C]/60 text-[#F1E5CC]/65'
                      }`}
                    >
                      <ChineseText zh="牛奶" pinyin="niúnǎi" size="xs" tone="light" align="left" />
                      {story.flags.collectedMilk && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
                    </div>
                    <div
                      className={`flex items-center justify-between border px-2.5 py-1.5 text-[11px] ${
                        story.flags.collectedBaozi
                          ? 'border-[#D5A34A] bg-[#D5A34A]/18 text-[#F1E5CC]'
                          : 'border-[#D5A34A]/25 bg-[#0F1E1C]/60 text-[#F1E5CC]/65'
                      }`}
                    >
                      <ChineseText zh="包子" pinyin="bāozi" size="xs" tone="light" align="left" />
                      {story.flags.collectedBaozi && <Check className="h-3.5 w-3.5 text-[#E5C17B]" />}
                    </div>
                  </div>
                </div>
              )}

              {/* Inventory Grid */}
              {story.inventory.length === 0 ? (
                <div className="border border-dashed border-[#D5A34A]/35 bg-[#182D2B]/40 p-5 text-center text-xs text-[#F1E5CC]/70">
                  Your satchel is empty. Speak with Li Min along the lantern street to begin the errand.
                </div>
              ) : (
                <div className="space-y-3">
                  {story.inventory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 border border-[#D5A34A]/45 bg-[#182D2B]/75 p-3"
                    >
                      {item.vocabId && (
                        <div className="h-14 w-14 shrink-0 overflow-hidden border border-[#D5A34A]/50 bg-[#F1E5CC]/95">
                          <VocabIllustration id={item.vocabId} accent="imperial" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <ChineseText
                          zh={item.zh}
                          pinyin={item.pinyin}
                          en={item.en}
                          size="xs"
                          tone="light"
                          align="left"
                        />
                        <p className="text-[10px] leading-snug text-[#F1E5CC]/72">{item.noteEn}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {item.id === 'shopping-list' && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowBag(false);
                                setShowListSlip(true);
                              }}
                              className="border border-[#D5A34A]/55 bg-[#8F2028] px-2.5 py-0.5 text-[10px] font-medium text-[#F1E5CC] hover:bg-[#A92831]"
                            >
                              Inspect Slip
                            </button>
                          )}
                          {item.id === 'phone-card' ? (
                            <button
                              type="button"
                              onClick={() => speakMandarin('我的手机号是138-0102-6678。', muted)}
                              className="inline-flex items-center gap-1 border border-[#D5A34A]/55 bg-[#10201E] px-2.5 py-0.5 text-[10px] text-[#E5C17B] hover:border-[#E5C17B]"
                            >
                              <Volume2 className="h-3 w-3" />
                              <span>Hear Number (yāo = 1)</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => speakMandarin(item.zh, muted)}
                              className="inline-flex items-center gap-1 border border-[#D5A34A]/45 bg-[#10201E] px-2 py-0.5 text-[10px] text-[#E5C17B] hover:border-[#E5C17B]"
                            >
                              <Volume2 className="h-3 w-3" />
                              <span>Hear</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Links to Classic Lesson 6 Pavilions */}
            <div className="border-t border-[#D5A34A]/30 bg-[#0B1715] p-4">
              <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-[#E5C17B]/80 uppercase">
                Lesson 6 Educational Hub
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowBag(false);
                    onOpenClassicZone('intro');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B] px-2.5 py-2 text-[11px] font-medium text-[#F1E5CC] hover:border-[#E5C17B]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBag(false);
                    onOpenClassicZone('vocab');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B] px-2.5 py-2 text-[11px] font-medium text-[#F1E5CC] hover:border-[#E5C17B]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Study</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBag(false);
                    onOpenClassicZone('practice');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 border border-[#D5A34A]/45 bg-[#182D2B] px-2.5 py-2 text-[11px] font-medium text-[#F1E5CC] hover:border-[#E5C17B]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E5C17B]" />
                  <span>Games</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Travel Journal Drawer [J] */}
      {showJournal && (
        <AdventureJournalDrawer
          story={story}
          onClose={() => setShowJournal(false)}
          onResetStory={handleResetStory}
        />
      )}

      {/* Shopping List Modal (Dark Lacquer Styled) */}
      {showListSlip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071110]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping List"
        >
          <div className="animate-pop-discover relative w-full max-w-sm border-2 border-[#D5A34A] bg-[#10201E] p-6 text-[#F1E5CC] shadow-2xl">
            <button
              type="button"
              onClick={() => setShowListSlip(false)}
              aria-label="Close shopping list"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="购物单"
              pinyin="Gòuwù dān"
              en="Li Min’s Shopping List"
              size="md"
              tone="light"
              align="left"
            />
            <p className="mt-2 text-xs text-[#F1E5CC]/78">
              Enter the Corner Supermarket doorway west along the street and collect both items.
            </p>

            <div className="mt-5 space-y-3">
              {[
                { id: 'l6-niunai', zh: '牛奶', py: 'niúnǎi', en: 'Chilled Milk', done: story.flags.collectedMilk },
                { id: 'l6-baozi', zh: '包子', py: 'bāozi', en: 'Steamed Buns', done: story.flags.collectedBaozi },
              ].map((it) => (
                <div
                  key={it.id}
                  className={`flex items-center justify-between border p-3 ${
                    it.done
                      ? 'border-[#E5C17B] bg-[#D5A34A]/18'
                      : 'border-[#D5A34A]/45 bg-[#182D2B]/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 overflow-hidden border border-[#D5A34A]/50 bg-[#F1E5CC]/95">
                      <VocabIllustration id={it.id} accent="imperial" />
                    </div>
                    <ChineseText zh={it.zh} pinyin={it.py} en={it.en} size="xs" tone="light" align="left" />
                  </div>
                  {it.done && <Check className="h-5 w-5 text-[#E5C17B]" />}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowListSlip(false)}
              className="mt-5 w-full border border-[#E5C17B] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              Tuck Back Into Bag
            </button>
          </div>
        </div>
      )}

      {/* Street Notice Board Modal (Dark Lacquer Styled) */}
      {showNoticeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071110]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Evening Street Notice Board"
        >
          <div className="animate-pop-discover relative w-full max-w-md border-2 border-[#D5A34A] bg-[#10201E] p-6 text-[#F1E5CC] shadow-2xl">
            <button
              type="button"
              onClick={() => setShowNoticeModal(false)}
              aria-label="Close notice board"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="华灯街牌"
              pinyin="Huádēng jiēpái"
              en="Evening Street Signs"
              size="md"
              tone="light"
              align="left"
            />
            <p className="mt-2 text-xs text-[#F1E5CC]/76">
              Tap any sign to hear browser Mandarin pronunciation. All four words are recorded in your Journal.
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
                  className="border border-[#D5A34A]/50 bg-[#182D2B]/85 p-3 text-left transition-colors hover:border-[#E5C17B] hover:bg-[#8F2028]"
                >
                  <ChineseText zh={sign.zh} pinyin={sign.pinyin} en={sign.en} size="sm" tone="light" align="left" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowNoticeModal(false)}
              className="mt-5 w-full border border-[#E5C17B] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] hover:bg-[#A92831]"
            >
              Close Notice
            </button>
          </div>
        </div>
      )}

      {/* Fallen Shop Sign Puzzle Modal (Dark Lacquer Styled) */}
      {showSignPuzzle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071110]/84 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Repair Fallen Shop Sign"
        >
          <div className="animate-pop-discover relative w-full max-w-md border-2 border-[#D5A34A] bg-[#10201E] p-6 text-[#F1E5CC] shadow-2xl">
            <button
              type="button"
              onClick={() => setShowSignPuzzle(false)}
              aria-label="Close signboard puzzle"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <ChineseText
              zh="修复木牌"
              pinyin="Xiūfù mùpái"
              en="Repair Auntie Chen’s Signboard"
              size="md"
              tone="light"
              align="left"
            />
            <p className="mt-2 text-xs leading-relaxed text-[#F1E5CC]/78">
              Arrange the fallen tiles to say: “I go to the supermarket to buy milk.”
            </p>

            <div className="mt-4 flex min-h-[68px] flex-wrap items-center gap-2 border-2 border-dashed border-[#D5A34A]/45 bg-[#0B1715] p-3">
              {signPicked.length === 0 ? (
                <span className="text-xs italic text-[#F1E5CC]/45">Tap tiles below in order…</span>
              ) : (
                signPicked.map((id) => {
                  const tile = SIGN_WORDS.find((w) => w.id === id)!;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleSignWord(id, tile.zh)}
                      className="border border-[#E5C17B] bg-[#8F2028] px-3 py-1.5 text-[#F1E5CC]"
                    >
                      <ChineseText zh={tile.zh} pinyin={tile.pinyin} size="xs" tone="light" align="center" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {SIGN_WORDS.filter((w) => !signPicked.includes(w.id)).map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleToggleSignWord(tile.id, tile.zh)}
                  className="border border-[#D5A34A]/65 bg-[#182D2B] px-3.5 py-2 shadow-sm hover:border-[#E5C17B]"
                >
                  <ChineseText zh={tile.zh} pinyin={tile.pinyin} size="xs" tone="light" align="center" />
                </button>
              ))}
            </div>

            {signFeedback && (
              <p className="mt-3 border-l-2 border-[#E5C17B] bg-[#182D2B] px-3 py-2 text-xs text-[#F1E5CC]">
                {signFeedback}
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckSign}
              disabled={signPicked.length !== SIGN_ORDER.length}
              className="mt-5 w-full border border-[#E5C17B] bg-[#8F2028] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] disabled:opacity-40 hover:bg-[#A92831]"
            >
              Hang Signboard
            </button>
          </div>
        </div>
      )}

      {/* Chapter Complete End Screen Modal with Play Again & Hub Return */}
      {showCompletionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071110]/84 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="3D Chapter Complete"
        >
          <div className="animate-pop-discover relative w-full max-w-lg border-2 border-[#E5C17B] bg-[#10201E] p-6 text-[#F1E5CC] shadow-[0_28px_70px_rgba(0,0,0,0.85)] sm:p-8">
            <button
              type="button"
              onClick={() => setShowCompletionModal(false)}
              aria-label="Keep exploring street"
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/40 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#E5C17B] bg-[#182D2B] shadow-lg">
                  <img
                    src={liMin.portraitUrl}
                    alt={liMin.en}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#182D2B] shadow-lg">
                  <img
                    src={chenAyi.portraitUrl}
                    alt={chenAyi.en}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>

              <ChineseText
                zh="华灯夜市 · 完成"
                pinyin="Huádēng yèshì · wánchéng"
                en="Chapter Complete · The Lost Shopping List"
                size="lg"
                tone="light"
                align="center"
                zhClassName="text-2xl font-bold text-[#E5C17B]"
                pinyinClassName="text-xs text-[#E5C17B]/85 mt-1"
                enClassName="text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase mt-1"
              />

              <div className="flex w-full items-center justify-between gap-3 border-l-2 border-[#D5A34A] bg-[#182D2B]/75 px-4 py-3 text-left">
                <ChineseText
                  zh="我们去那边吃晚饭吧。"
                  pinyin="Wǒmen qù nàbiān chī wǎnfàn ba."
                  en="Let’s go over there for dinner."
                  size="sm"
                  tone="light"
                  align="left"
                />
                <button
                  type="button"
                  onClick={() => speakMandarin('我们去那边吃晚饭吧。', muted)}
                  aria-label="Play closing line"
                  className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#D5A34A]/50 text-[#E5C17B] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {/* Session Summary */}
              <div className="grid w-full grid-cols-3 gap-2.5 text-center">
                <div className="border border-[#D5A34A]/35 bg-[#0C1817]/75 p-3">
                  <p className="font-display text-lg font-bold text-[#E5C17B] tabular-nums">
                    {questSteps.filter((s) => s.status === 'completed').length} / {questSteps.length}
                  </p>
                  <p className="text-[10px] text-[#F1E5CC]/72 uppercase tracking-wider">Tasks</p>
                </div>
                <div className="border border-[#D5A34A]/35 bg-[#0C1817]/75 p-3">
                  <p className="font-display text-lg font-bold text-[#E5C17B] tabular-nums">
                    {story.inventory.length}
                  </p>
                  <p className="text-[10px] text-[#F1E5CC]/72 uppercase tracking-wider">Items</p>
                </div>
                <div className="border border-[#D5A34A]/35 bg-[#0C1817]/75 p-3">
                  <p className="font-display text-lg font-bold text-[#E5C17B] tabular-nums">
                    {story.discoveredVocab.length}
                  </p>
                  <p className="text-[10px] text-[#F1E5CC]/72 uppercase tracking-wider">Words</p>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[#F1E5CC]/72">
                Replaying restarts only this 3D chapter. Your overall Lesson 6 progress, saved stars, completed mini-games, and achievements stay preserved.
              </p>

              {/* Actions */}
              <div className="flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleResetStory}
                  className="inline-flex flex-1 items-center justify-center gap-2 border border-[#E5C17B] bg-[#8F2028] px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase transition-colors hover:bg-[#A92831]"
                >
                  <RotateCcw className="h-4 w-4 text-[#E5C17B]" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCompletionModal(false);
                    onOpenClassicZone('intro');
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 border border-[#D5A34A]/65 bg-[#182D2B] px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] uppercase transition-colors hover:border-[#E5C17B] hover:bg-[#1F3A37]"
                >
                  <BookOpen className="h-4 w-4 text-[#E5C17B]" />
                  <span>Lesson 6 Hub</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowCompletionModal(false)}
                className="text-xs font-medium text-[#E5C17B]/85 underline underline-offset-4 hover:text-[#F1E5CC]"
              >
                Keep Exploring the Lantern Street
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

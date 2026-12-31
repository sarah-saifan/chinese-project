export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export type InteractableKind = 'npc' | 'door' | 'item' | 'prop';

export interface WorldEntity {
  id: string;
  kind: InteractableKind;
  x: number; // world center X
  y: number; // world foot/base Y
  interactRadius: number;
  standX?: number; // preferred stop X for click-to-interact
  standY?: number; // preferred stop Y for click-to-interact
  zh: string;
  pinyin: string;
  en: string;
  portraitUrl?: string;
}

export interface WorldSceneLayout {
  width: number;
  height: number;
  walkBounds: { minX: number; maxX: number; minY: number; maxY: number };
  obstacles: Rect[];
  entities: WorldEntity[];
}

export const PLAYER_HALF_W = 20;
export const PLAYER_HALF_H = 12;

export const STREET_LAYOUT: WorldSceneLayout = {
  width: 1580,
  height: 600,
  walkBounds: {
    minX: 55,
    maxX: 1525,
    minY: 365,
    maxY: 562,
  },
  obstacles: [
    // Left planter box beside tea bench
    { x: 95, y: 360, w: 92, h: 48, label: 'Planter' },
    // Supermarket outer wall pillar
    { x: 318, y: 350, w: 58, h: 44, label: 'Shop Pillar' },
    // Right pillar of supermarket doorway
    { x: 505, y: 350, w: 46, h: 44, label: 'Shop Pillar' },
    // Central stone lantern pedestal
    { x: 745, y: 382, w: 54, h: 40, label: 'Stone Lantern' },
    // Street notice board post
    { x: 995, y: 360, w: 72, h: 38, label: 'Notice Board' },
    // Food stall cooking cart (player walks in front of it!)
    { x: 1215, y: 356, w: 210, h: 66, label: 'Food Stall Counter' },
  ],
  entities: [
    {
      id: 'npc-mr-lin',
      kind: 'npc',
      x: 205,
      y: 445,
      interactRadius: 112,
      standX: 255,
      standY: 472,
      zh: '林先生',
      pinyin: 'Lín xiānsheng',
      en: 'Mr. Lin',
      portraitUrl: '/src/assets/images/char_lin_xiansheng_1798734761184.jpg',
    },
    {
      id: 'door-supermarket',
      kind: 'door',
      x: 440,
      y: 378,
      interactRadius: 108,
      standX: 440,
      standY: 425,
      zh: '街角超市',
      pinyin: 'Jiējiǎo chāoshì',
      en: 'Corner Supermarket',
    },
    {
      id: 'npc-li-min',
      kind: 'npc',
      x: 840,
      y: 452,
      interactRadius: 118,
      standX: 780,
      standY: 474,
      zh: '李敏',
      pinyin: 'Lǐ Mǐn',
      en: 'Li Min',
      portraitUrl: '/src/assets/images/char_li_min_1798734761728.jpg',
    },
    {
      id: 'prop-notice',
      kind: 'prop',
      x: 1030,
      y: 398,
      interactRadius: 102,
      standX: 1030,
      standY: 442,
      zh: '街牌',
      pinyin: 'Jiēpái',
      en: 'Street Notice',
    },
    {
      id: 'prop-food-stall',
      kind: 'door',
      x: 1320,
      y: 428,
      interactRadius: 122,
      standX: 1320,
      standY: 476,
      zh: '晚饭食摊',
      pinyin: 'Wǎnfàn shítān',
      en: 'Lantern Food Stall',
    },
  ],
};

export const SUPERMARKET_LAYOUT: WorldSceneLayout = {
  width: 1180,
  height: 600,
  walkBounds: {
    minX: 55,
    maxX: 1125,
    minY: 280,
    maxY: 562,
  },
  obstacles: [
    // Left dairy display cabinet (player walks beside it in front!)
    { x: 110, y: 268, w: 195, h: 72, label: 'Dairy Shelf' },
    // Left-center wooden aisle gondola (player walks around top/bottom!)
    { x: 295, y: 405, w: 215, h: 66, label: 'Center Aisle Shelf' },
    // Checkout counter (Auntie Chen stands behind it at y=288)
    { x: 520, y: 292, w: 185, h: 60, label: 'Checkout Counter' },
    // Right-center wooden snack shelf
    { x: 690, y: 412, w: 210, h: 64, label: 'Snack Aisle Shelf' },
    // Far-right bamboo steamer counter
    { x: 935, y: 274, w: 165, h: 72, label: 'Bun Steamer' },
  ],
  entities: [
    {
      id: 'door-exit',
      kind: 'door',
      x: 92,
      y: 495,
      interactRadius: 108,
      standX: 145,
      standY: 495,
      zh: '回到街上',
      pinyin: 'Huídào jiēshàng',
      en: 'Exit to Street',
    },
    {
      id: 'item-milk',
      kind: 'item',
      x: 208,
      y: 342,
      interactRadius: 106,
      standX: 208,
      standY: 378,
      zh: '牛奶',
      pinyin: 'niúnǎi',
      en: 'Chilled Milk',
    },
    {
      id: 'npc-auntie',
      kind: 'npc',
      x: 612,
      y: 356,
      interactRadius: 120,
      standX: 612,
      standY: 392,
      zh: '陈阿姨',
      pinyin: 'Chén āyí',
      en: 'Auntie Chen',
      portraitUrl: '/src/assets/images/char_chen_ayi_1798734762389.jpg',
    },
    {
      id: 'prop-sign',
      kind: 'prop',
      x: 405,
      y: 472,
      interactRadius: 105,
      standX: 405,
      standY: 508,
      zh: '木牌',
      pinyin: 'mùpái',
      en: 'Fallen Shop Sign',
    },
    {
      id: 'item-snacks',
      kind: 'prop',
      x: 795,
      y: 476,
      interactRadius: 104,
      standX: 795,
      standY: 512,
      zh: '东西',
      pinyin: 'dōngxi',
      en: 'Market Goods',
    },
    {
      id: 'item-baozi',
      kind: 'item',
      x: 1018,
      y: 348,
      interactRadius: 108,
      standX: 1018,
      standY: 386,
      zh: '包子',
      pinyin: 'bāozi',
      en: 'Steamed Buns',
    },
  ],
};

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  b: Rect
): boolean {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

/**
 * Axis-separated AABB collision resolution so diagonal movement slides smoothly
 * along counters, walls, and supermarket aisles without snagging.
 */
export function resolveMovement(
  current: { x: number; y: number },
  dx: number,
  dy: number,
  layout: WorldSceneLayout
): { x: number; y: number } {
  const { minX, maxX, minY, maxY } = layout.walkBounds;

  let nx = Math.max(minX, Math.min(maxX, current.x + dx));
  let ny = current.y;

  const hitX = layout.obstacles.some((ob) =>
    rectsOverlap(
      nx - PLAYER_HALF_W,
      ny - PLAYER_HALF_H,
      PLAYER_HALF_W * 2,
      PLAYER_HALF_H * 2,
      ob
    )
  );
  if (hitX) {
    nx = current.x;
  }

  ny = Math.max(minY, Math.min(maxY, current.y + dy));
  const hitY = layout.obstacles.some((ob) =>
    rectsOverlap(
      nx - PLAYER_HALF_W,
      ny - PLAYER_HALF_H,
      PLAYER_HALF_W * 2,
      PLAYER_HALF_H * 2,
      ob
    )
  );
  if (hitY) {
    ny = current.y;
  }

  return { x: nx, y: ny };
}

export function findNearestInteractable(
  pos: { x: number; y: number },
  layout: WorldSceneLayout
): { entity: WorldEntity; distance: number } | null {
  let best: { entity: WorldEntity; distance: number } | null = null;
  for (const entity of layout.entities) {
    const dist = Math.hypot(pos.x - entity.x, pos.y - entity.y);
    if (dist <= entity.interactRadius) {
      if (!best || dist < best.distance) {
        best = { entity, distance: dist };
      }
    }
  }
  return best;
}

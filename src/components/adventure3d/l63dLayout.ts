export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export type Entity3DKind = 'npc' | 'door' | 'item' | 'prop';

export interface WorldEntity3D {
  id: string;
  kind: Entity3DKind;
  x: number;
  z: number;
  y?: number;
  interactRadius: number;
  zh: string;
  pinyin: string;
  en: string;
  promptAction: string;
}

export interface Scene3DLayout {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox[];
  entities: WorldEntity3D[];
}

export const PLAYER_RADIUS_3D = 0.42;

/**
 * Evening Street 3D Layout (meters, Y-up).
 * Buildings line z < -5.2 (north facade: supermarket, teahouse, notice alcove, food stall)
 * and z > 5.2 (south facade shophouses framing the street vista).
 */
export const STREET_3D_LAYOUT: Scene3DLayout = {
  bounds: {
    minX: -16.5,
    maxX: 16.5,
    minZ: -4.4,
    maxZ: 4.4,
  },
  colliders: [
    // Planter box near Mr. Lin (west side)
    { minX: -13.1, maxX: -10.5, minZ: -4.4, maxZ: -2.4, label: 'Bamboo Planter' },
    // Supermarket left & right facade pillars framing recessed doorway
    { minX: -8.9, maxX: -7.5, minZ: -4.6, maxZ: -3.55, label: 'Shop Pillar Left' },
    { minX: -4.5, maxX: -3.1, minZ: -4.6, maxZ: -3.55, label: 'Shop Pillar Right' },
    // Central carved stone lantern pedestal
    { minX: -0.65, maxX: 0.65, minZ: -0.65, maxZ: 0.65, label: 'Stone Lantern' },
    // Street notice board posts (east-north)
    { minX: 4.4, maxX: 6.6, minZ: -4.3, maxZ: -3.1, label: 'Notice Board' },
    // Food stall cooking counter (east)
    { minX: 9.2, maxX: 14.2, minZ: -4.4, maxZ: -2.2, label: 'Food Stall' },
    // Low decorative bench on south side
    { minX: -4.2, maxX: -1.8, minZ: 3.1, maxZ: 4.15, label: 'Wooden Bench' },
    // Small stone planter south-east
    { minX: 6.8, maxX: 8.6, minZ: 3.0, maxZ: 4.3, label: 'South Planter' },
  ],
  entities: [
    {
      id: 'npc-mr-lin',
      kind: 'npc',
      x: -9.8,
      z: -1.85,
      interactRadius: 2.8,
      zh: '林先生',
      pinyin: 'Lín xiānsheng',
      en: 'Mr. Lin',
      promptAction: 'Talk',
    },
    {
      id: 'door-supermarket',
      kind: 'door',
      x: -6.0,
      z: -3.65,
      interactRadius: 2.9,
      zh: '街角超市',
      pinyin: 'Jiējiǎo chāoshì',
      en: 'Corner Supermarket',
      promptAction: 'Enter Shop',
    },
    {
      id: 'npc-li-min',
      kind: 'npc',
      x: 2.1,
      z: -0.8,
      interactRadius: 2.9,
      zh: '李敏',
      pinyin: 'Lǐ Mǐn',
      en: 'Li Min',
      promptAction: 'Talk',
    },
    {
      id: 'prop-notice',
      kind: 'prop',
      x: 5.5,
      z: -3.05,
      interactRadius: 2.6,
      zh: '街牌',
      pinyin: 'Jiēpái',
      en: 'Street Notice',
      promptAction: 'Inspect',
    },
    {
      id: 'prop-food-stall',
      kind: 'door',
      x: 11.7,
      z: -2.05,
      interactRadius: 3.1,
      zh: '晚饭食摊',
      pinyin: 'Wǎnfàn shítān',
      en: 'Lantern Food Stall',
      promptAction: 'Visit Stall',
    },
  ],
};

/**
 * Corner Supermarket Interior 3D Layout (meters, Y-up).
 * Enclosed timber-and-plaster interior with real walkable aisles.
 */
export const SUPERMARKET_3D_LAYOUT: Scene3DLayout = {
  bounds: {
    minX: -7.8,
    maxX: 7.8,
    minZ: -4.4,
    maxZ: 4.5,
  },
  colliders: [
    // Refrigerated dairy cabinet (back-left wall)
    { minX: -7.4, maxX: -3.4, minZ: -4.6, maxZ: -2.9, label: 'Dairy Cabinet' },
    // Checkout counter (back-center; Auntie Chen stands behind at z=-3.6)
    { minX: -1.75, maxX: 1.75, minZ: -3.0, maxZ: -1.75, label: 'Checkout Counter' },
    // Bamboo bun steamer counter (back-right wall)
    { minX: 3.4, maxX: 7.4, minZ: -4.6, maxZ: -2.9, label: 'Bun Steamer' },
    // Left center aisle shelf gondola
    { minX: -5.4, maxX: -1.5, minZ: 0.7, maxZ: 1.85, label: 'Center Aisle Shelf' },
    // Right center snack aisle shelf gondola
    { minX: 1.5, maxX: 5.4, minZ: 0.7, maxZ: 1.85, label: 'Snack Aisle Shelf' },
  ],
  entities: [
    {
      id: 'door-exit',
      kind: 'door',
      x: 0,
      z: 4.45,
      interactRadius: 2.7,
      zh: '回到街上',
      pinyin: 'Huídào jiēshàng',
      en: 'Exit to Street',
      promptAction: 'Exit',
    },
    {
      id: 'item-milk',
      kind: 'item',
      x: -5.4,
      z: -2.75,
      interactRadius: 2.6,
      zh: '牛奶',
      pinyin: 'niúnǎi',
      en: 'Chilled Milk',
      promptAction: 'Pick Up',
    },
    {
      id: 'npc-auntie',
      kind: 'npc',
      x: 0,
      z: -1.75,
      interactRadius: 3.1,
      zh: '陈阿姨',
      pinyin: 'Chén āyí',
      en: 'Auntie Chen',
      promptAction: 'Talk',
    },
    {
      id: 'prop-sign',
      kind: 'prop',
      x: -3.4,
      z: 2.05,
      interactRadius: 2.3,
      zh: '木牌',
      pinyin: 'mùpái',
      en: 'Fallen Shop Sign',
      promptAction: 'Repair',
    },
    {
      id: 'item-snacks',
      kind: 'prop',
      x: 3.45,
      z: 2.05,
      interactRadius: 2.4,
      zh: '东西',
      pinyin: 'dōngxi',
      en: 'Market Goods',
      promptAction: 'Inspect',
    },
    {
      id: 'item-baozi',
      kind: 'item',
      x: 5.4,
      z: -2.75,
      interactRadius: 2.6,
      zh: '包子',
      pinyin: 'bāozi',
      en: 'Steamed Buns',
      promptAction: 'Pick Up',
    },
  ],
};

function circleHitsBox(cx: number, cz: number, r: number, box: ColliderBox): boolean {
  const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  return dx * dx + dz * dz < r * r;
}

/**
 * Axis-separated circle-vs-AABB sliding collision in XZ plane.
 */
export function resolve3DMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  layout: Scene3DLayout
): { x: number; z: number } {
  const { minX, maxX, minZ, maxZ } = layout.bounds;

  let nx = Math.max(minX, Math.min(maxX, x + dx));
  let nz = z;

  if (layout.colliders.some((b) => circleHitsBox(nx, nz, PLAYER_RADIUS_3D, b))) {
    nx = x;
  }

  nz = Math.max(minZ, Math.min(maxZ, z + dz));
  if (layout.colliders.some((b) => circleHitsBox(nx, nz, PLAYER_RADIUS_3D, b))) {
    nz = z;
  }

  return { x: nx, z: nz };
}

export function findNearest3DEntity(
  x: number,
  z: number,
  layout: Scene3DLayout
): { entity: WorldEntity3D; distance: number } | null {
  let best: { entity: WorldEntity3D; distance: number } | null = null;
  for (const entity of layout.entities) {
    const dist = Math.hypot(x - entity.x, z - entity.z);
    if (dist <= entity.interactRadius) {
      if (!best || dist < best.distance) {
        best = { entity, distance: dist };
      }
    }
  }
  return best;
}

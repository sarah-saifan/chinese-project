import * as THREE from 'three';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  buildCharacterRig,
  createNameplateSprite,
} from './characterRig';
import { createTextureRegistry } from './proceduralTextures';

export interface Street3DHandles {
  group: THREE.Group;
  liMinRig: ArticulatedCharacterRig;
  mrLinRig: ArticulatedCharacterRig;
  shopBeacon: THREE.Mesh;
  stallBeacon: THREE.Mesh;
  stallLight: THREE.PointLight;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    state: {
      hasShoppingList: boolean;
      bothCollected: boolean;
      exchangedPhone: boolean;
      completedDinner: boolean;
      nearEntityId?: string | null;
    }
  ) => void;
}

interface LanternSwingItem {
  pivot: THREE.Group;
  phase: number;
  amp: number;
  isBanner?: boolean;
}

interface AmbientWalker {
  rig: ArticulatedCharacterRig;
  dir: 1 | -1;
  speed: number;
  z: number;
}

function tagInteractive(obj: THREE.Object3D, entityId: string) {
  obj.traverse((child) => {
    child.userData.entityId = entityId;
  });
}

/**
 * Curved traditional Chinese roof with exposed ridge beam, upturned flying eaves,
 * carved rafters/purlins, and sculpted corner finials.
 */
function buildChineseRoof(
  width: number,
  depth: number,
  height: number,
  tileMat: THREE.Material,
  ridgeMat: THREE.Material,
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  includeRafters = true
): THREE.Group {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-depth * 0.56, 0);
  shape.quadraticCurveTo(-depth * 0.24, height * 0.22, 0, height);
  shape.quadraticCurveTo(depth * 0.24, height * 0.22, depth * 0.56, 0);
  shape.lineTo(depth * 0.52, -0.09);
  shape.quadraticCurveTo(depth * 0.22, height * 0.14, 0, height - 0.12);
  shape.quadraticCurveTo(-depth * 0.22, height * 0.14, -depth * 0.52, -0.09);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width + 0.9,
    bevelEnabled: false,
  });
  extrudeGeo.center();
  extrudeGeo.rotateY(Math.PI / 2);

  const roofMesh = new THREE.Mesh(extrudeGeo, tileMat);
  roofMesh.position.y = height * 0.44;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Heavy cylindrical main ridge beam with raised dark tile courses
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 1.15, 0.24, 0.32), ridgeMat);
  ridge.position.y = height * 0.95;
  ridge.castShadow = true;
  g.add(ridge);

  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(width + 1.25, 0.08, 0.42), ridgeMat);
  ridgeCap.position.y = height * 1.07;
  g.add(ridgeCap);

  // Integrated fascia & exposed timber rafter tails along front & back eaves
  if (includeRafters) {
    const count = Math.max(4, Math.floor(width / 0.62));
    for (const sz of [-1, 1]) {
      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.85, 0.14, 0.14),
        woodMat
      );
      fascia.position.set(0, -0.06, sz * (depth * 0.47));
      g.add(fascia);

      for (let i = 0; i <= count; i++) {
        const rx = -width * 0.48 + (i / count) * (width * 0.96);
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.42), woodMat);
        rafter.position.set(rx, -0.08, sz * (depth * 0.50));
        rafter.rotation.x = sz * 0.22;
        g.add(rafter);
      }
    }
  }

  // Stylized upturned chiwen finials & curved corner flying eaves
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), ridgeMat);
    fin.position.set(sx * (width * 0.5 + 0.52), height * 1.12, 0);
    fin.rotation.z = sx * -0.35;
    g.add(fin);

    const goldTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), goldMat);
    goldTip.position.set(sx * (width * 0.5 + 0.58), height * 1.32, 0);
    g.add(goldTip);

    for (const sz of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.54, 6), ridgeMat);
      tip.position.set(sx * (width * 0.5 + 0.46), 0.16, sz * (depth * 0.56));
      tip.rotation.x = sz * 0.58;
      tip.rotation.z = sx * -0.46;
      g.add(tip);
    }
  }

  return g;
}

/**
 * Recessed wooden lattice window with dark timber casing, projecting sill, and side shutters.
 */
function buildRecessedWindow(
  w: number,
  h: number,
  windowMat: THREE.Material,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Outer raised frame casing
  const frameDepth = 0.14;
  const bar = 0.08;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + bar * 2, bar, frameDepth), woodMat);
  topBar.position.y = h * 0.5 + bar * 0.5;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + bar * 3.2, bar * 1.25, frameDepth + 0.12), woodMat);
  sill.position.set(0, -h * 0.5 - bar * 0.5, 0.05);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, frameDepth), woodMat);
  leftBar.position.x = -w * 0.5 - bar * 0.5;
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, frameDepth), woodMat);
  rightBar.position.x = w * 0.5 + bar * 0.5;
  g.add(topBar, sill, leftBar, rightBar);

  // Inner warm lattice pane recessed slightly behind frame face
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
  pane.position.z = 0.01;
  g.add(pane);

  // Hinged side shutters swung slightly outward for rich facade silhouette depth
  for (const sx of [-1, 1]) {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h, 0.04), woodMat);
    shutter.position.set(sx * (w * 0.5 + bar + w * 0.11), 0, 0.07);
    shutter.rotation.y = sx * -0.45;
    g.add(shutter);
  }

  return g;
}

/**
 * Traditional slatted carved balcony railing (top rail, bottom rail, vertical balusters).
 */
function buildBalustrade(width: number, height: number, woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.12), woodMat);
  topRail.position.y = height;
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.08), woodMat);
  midRail.position.y = height * 0.68;
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.10), woodMat);
  botRail.position.y = 0.04;
  g.add(topRail, midRail, botRail);

  const count = Math.max(6, Math.floor(width / 0.34));
  for (let i = 0; i <= count; i++) {
    const bx = -width * 0.48 + (i / count) * (width * 0.96);
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(i === 0 || i === count ? 0.11 : 0.055, height, 0.07),
      woodMat
    );
    post.position.set(bx, height * 0.5, 0);
    g.add(post);
  }
  return g;
}

/**
 * Iconic stepped horse-head gable end wall (马头墙) capping shophouse sides.
 */
function buildHorseHeadGable(
  x: number,
  depth: number,
  baseY: number,
  plasterMat: THREE.Material,
  ridgeMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, baseY, 0);

  const tiers = [
    { d: depth * 0.96, h: 1.45, y: 0.72 },
    { d: depth * 0.66, h: 1.2, y: 1.55 },
    { d: depth * 0.34, h: 0.95, y: 2.30 },
  ];
  for (const t of tiers) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, t.h, t.d), plasterMat);
    wall.position.y = t.y;
    wall.castShadow = true;
    g.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, t.d + 0.28), ridgeMat);
    cap.position.y = t.y + t.h * 0.5 + 0.06;
    g.add(cap);
  }
  return g;
}

/**
 * Glazed ceramic wine/tea jar sculpted with LatheGeometry.
 */
function buildCeramicJar(scale = 1.0, color = 0x5c3422): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.20, 0.64),
    new THREE.Vector2(0.14, 0.72),
    new THREE.Vector2(0.17, 0.78),
  ];
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 14),
    new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.12 })
  );
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildHangingLantern(
  silkMat: THREE.Material,
  goldMat: THREE.Material,
  haloMat: THREE.SpriteMaterial,
  scale = 1.0
): THREE.Group {
  const pivot = new THREE.Group();

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.38 * scale, 6),
    goldMat
  );
  cord.position.y = -0.19 * scale;
  pivot.add(cord);

  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.14 * scale, 0.06 * scale, 12),
    goldMat
  );
  capTop.position.y = -0.39 * scale;
  pivot.add(capTop);

  // Sculpted ribbed lantern globe via LatheGeometry
  const lPts = [
    new THREE.Vector2(0.10 * scale, -0.26 * scale),
    new THREE.Vector2(0.21 * scale, -0.16 * scale),
    new THREE.Vector2(0.25 * scale, 0.0),
    new THREE.Vector2(0.21 * scale, 0.16 * scale),
    new THREE.Vector2(0.10 * scale, 0.26 * scale),
  ];
  const globe = new THREE.Mesh(new THREE.LatheGeometry(lPts, 16), silkMat);
  globe.position.y = -0.66 * scale;
  pivot.add(globe);

  // Restrained warm silk halo (no washed-out bloom!)
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.06 * scale, 1.06 * scale, 1);
  halo.position.y = -0.66 * scale;
  pivot.add(halo);

  const capBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.095 * scale, 0.055 * scale, 12),
    goldMat
  );
  capBot.position.y = -0.93 * scale;
  pivot.add(capBot);

  const tassel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026 * scale, 0.048 * scale, 0.26 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x991e22, roughness: 0.85 })
  );
  tassel.position.y = -1.09 * scale;
  pivot.add(tassel);

  return pivot;
}

/**
 * Ornate traditional Chinese archway gate (Paifang) framing both ends of the street vista.
 */
function buildStreetArchway(
  x: number,
  tileMat: THREE.Material,
  ridgeMat: THREE.Material,
  vermilionMat: THREE.Material,
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  brickMat: THREE.Material,
  signTex: THREE.Texture,
  haloMat: THREE.SpriteMaterial,
  silkMat: THREE.Material,
  swings: LanternSwingItem[]
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, 0);
  g.rotation.y = Math.PI / 2;

  for (const px of [-4.65, 4.65]) {
    // Stepped carved stone drum base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.92, 0.96), brickMat);
    base.position.set(px, 0.46, 0);
    g.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.29, 6.2, 14), vermilionMat);
    pillar.position.set(px, 3.55, 0);
    pillar.castShadow = true;
    g.add(pillar);

    // Subtle decorative collar ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(px, 5.15, 0);
    g.add(ring);

    const l = buildHangingLantern(silkMat, goldMat, haloMat, 0.86);
    l.position.set(px * 0.72, 5.15, 0.56);
    g.add(l);
    swings.push({ pivot: l, phase: x + px, amp: 0.038 });
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.46, 0.44), vermilionMat);
  beam.position.y = 5.45;
  g.add(beam);

  const architrave = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.36, 0.46), woodMat);
  architrave.position.y = 6.08;
  g.add(architrave);

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 1.12, 0.16),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: new THREE.Color(0x523414),
        emissiveMap: signTex,
        emissiveIntensity: 0.42,
      }),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: new THREE.Color(0x523414),
        emissiveMap: signTex,
        emissiveIntensity: 0.42,
      }),
    ]
  );
  plaque.position.set(0, 5.76, 0);
  g.add(plaque);

  const roof = buildChineseRoof(11.5, 2.35, 1.48, tileMat, ridgeMat, woodMat, goldMat, true);
  roof.position.y = 6.32;
  g.add(roof);

  return g;
}

export function buildEveningStreet3D(
  tex: ReturnType<typeof createTextureRegistry>,
  isSoftwareGl: boolean
): Street3DHandles {
  const group = new THREE.Group();
  const lanternSwings: LanternSwingItem[] = [];

  // ---- SHARED HIGH-DETAIL PROCEDURAL PBR MATERIALS ----
  const stoneMaps = tex.stoneStreet(16, 5);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneMaps.map,
    bumpMap: stoneMaps.bumpMap,
    bumpScale: 0.085,
    roughnessMap: stoneMaps.roughnessMap,
    roughness: 0.62,
    metalness: 0.14,
  });

  const sidewalkMaps = tex.stoneStreet(18, 2);
  const curbMat = new THREE.MeshStandardMaterial({
    map: sidewalkMaps.map,
    bumpMap: sidewalkMaps.bumpMap,
    bumpScale: 0.04,
    color: 0xa29d94,
    roughness: 0.80,
    metalness: 0.04,
  });

  const brickMaps = tex.greyBrick(4, 1);
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickMaps.map,
    bumpMap: brickMaps.bumpMap,
    bumpScale: 0.055,
    roughness: 0.86,
    metalness: 0.02,
  });

  const tileMaps = tex.roofTiles(5, 2);
  const roofTileMat = new THREE.MeshStandardMaterial({
    map: tileMaps.map,
    bumpMap: tileMaps.bumpMap,
    bumpScale: 0.11,
    roughnessMap: tileMaps.roughnessMap,
    roughness: 0.56,
    metalness: 0.24,
  });

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x222a32,
    roughness: 0.44,
    metalness: 0.28,
  });

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0x862126,
    roughness: 0.46,
    metalness: 0.08,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x322118,
    roughness: 0.72,
    metalness: 0.04,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4e,
    roughness: 0.28,
    metalness: 0.78,
  });

  const plasterWarmMaps = tex.plasterWall('#d2c5ae');
  const plasterWarmMat = new THREE.MeshStandardMaterial({
    map: plasterWarmMaps.map,
    bumpMap: plasterWarmMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.90,
  });

  const plasterCoolMaps = tex.plasterWall('#b9b8b0');
  const plasterCoolMat = new THREE.MeshStandardMaterial({
    map: plasterCoolMaps.map,
    bumpMap: plasterCoolMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.92,
  });

  const plasterWhiteMaps = tex.plasterWall('#dbd4c5');
  const plasterWhiteMat = new THREE.MeshStandardMaterial({
    map: plasterWhiteMaps.map,
    bumpMap: plasterWhiteMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.88,
  });

  const woodDoorTex = tex.woodDoor();
  const woodDoorMat = new THREE.MeshStandardMaterial({
    map: woodDoorTex,
    roughness: 0.62,
    metalness: 0.08,
  });

  const windowWarmTex = tex.latticeWindow(true);
  const windowWarmMat = new THREE.MeshStandardMaterial({
    map: windowWarmTex,
    emissive: new THREE.Color(0xdc9844),
    emissiveMap: windowWarmTex,
    emissiveIntensity: 0.72,
    roughness: 0.55,
  });

  const windowDimMat = new THREE.MeshStandardMaterial({
    map: tex.latticeWindow(false),
    roughness: 0.42,
    metalness: 0.22,
  });

  const lanternSilkMat = new THREE.MeshStandardMaterial({
    map: tex.lanternSilk(),
    emissive: new THREE.Color(0xd45828),
    emissiveIntensity: 0.88,
    roughness: 0.54,
  });

  const haloMat = new THREE.SpriteMaterial({
    map: tex.lanternHalo('rgba(255,212,135,0.58)', 'rgba(218,108,42,0.14)'),
    transparent: true,
    opacity: 0.19,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const warmGoldHaloMat = new THREE.SpriteMaterial({
    map: tex.lanternHalo('rgba(255,228,168,0.62)', 'rgba(220,162,72,0.16)'),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const bambooMaps = tex.bambooWeave();
  const bambooSteamerMat = new THREE.MeshStandardMaterial({
    map: bambooMaps.map,
    bumpMap: bambooMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.80,
  });

  const contactShadowTex = tex.contactShadow();

  // ---- DUSK BLUE-HOUR SKY DOME ----
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(102, 28, 18),
    new THREE.MeshBasicMaterial({
      map: tex.duskSky(),
      side: THREE.BackSide,
      fog: false,
    })
  );
  group.add(skyDome);

  // ---- LAYERED DISTANT HILLS & 5-TIER MOONLIT PAGODA ----
  const mountainFarMat = new THREE.MeshStandardMaterial({
    color: 0x162130,
    roughness: 0.96,
  });
  const mountainNearMat = new THREE.MeshStandardMaterial({
    color: 0x1b2430,
    roughness: 0.95,
  });
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const isNear = i % 2 === 0;
    const dist = isNear ? 48 + (i % 3) * 5 : 64 + (i % 4) * 6;
    const mh = isNear ? 12 + (i % 3) * 4 : 20 + (i % 4) * 6;
    const mw = isNear ? 20 + (i % 3) * 5 : 28 + (i % 3) * 7;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(mw * 0.65, mh, 6),
      isNear ? mountainNearMat : mountainFarMat
    );
    peak.position.set(Math.cos(angle) * dist, mh * 0.4 - 2.4, Math.sin(angle) * dist);
    peak.rotation.y = i * 0.72;
    group.add(peak);
  }

  // Distant 5-tier pagoda landmark perched softly on north-east ridge
  const pagoda = new THREE.Group();
  pagoda.position.set(21, 9.5, -44);
  for (let tier = 0; tier < 5; tier++) {
    const w = 3.5 - tier * 0.48;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w, 1.8, w),
      new THREE.MeshStandardMaterial({
        color: 0x202730,
        emissive: new THREE.Color(0x523416),
        emissiveIntensity: 0.28,
      })
    );
    core.position.y = tier * 2.15;
    pagoda.add(core);
    const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 1.02, 0.92, 4), ridgeMat);
    eave.rotation.y = Math.PI / 4;
    eave.position.y = tier * 2.15 + 1.08;
    pagoda.add(eave);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.9, 6), goldMat);
  spire.position.y = 11.4;
  pagoda.add(spire);
  group.add(pagoda);

  // ---- SEAMLESS GRANITE FLAGSTONE STREET & CURBED SIDEWALKS ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(132, 86), stoneMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const northWalk = new THREE.Mesh(new THREE.BoxGeometry(64, 0.18, 4.3), curbMat);
  northWalk.position.set(0, 0.09, -6.25);
  northWalk.receiveShadow = true;
  group.add(northWalk);

  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(64, 0.18, 4.3), curbMat);
  southWalk.position.set(0, 0.09, 6.45);
  southWalk.receiveShadow = true;
  group.add(southWalk);

  // Dressed granite curb coping stones separating roadway & walkways
  for (const cz of [-4.12, 4.32]) {
    const curbTrim = new THREE.Mesh(new THREE.BoxGeometry(62, 0.22, 0.24), brickMat);
    curbTrim.position.set(0, 0.11, cz);
    curbTrim.receiveShadow = true;
    group.add(curbTrim);
  }

  // Subtle inlaid granite runner strip down center path
  const centerPath = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 2.2),
    new THREE.MeshStandardMaterial({
      color: 0x454442,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.03,
      roughnessMap: stoneMaps.roughnessMap,
      roughness: 0.48,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  centerPath.rotation.x = -Math.PI / 2;
  centerPath.position.y = 0.012;
  centerPath.receiveShadow = true;
  group.add(centerPath);

  // Carved granite roadside bollard piers near west & east entrances
  for (const bx of [-16.0, 16.0]) {
    for (const bz of [-3.7, 3.85]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.72, 8), brickMat);
      bollard.position.set(bx, 0.36, bz);
      bollard.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), curbMat);
      cap.position.set(bx, 0.74, bz);
      group.add(bollard, cap);
    }
  }

  // ---- TWIN ARCHWAY GATES FRAMING THE VISTA ----
  const westArch = buildStreetArchway(
    -17.6,
    roofTileMat,
    ridgeMat,
    vermilionMat,
    darkWoodMat,
    goldMat,
    brickMat,
    tex.createSignTexture('西街门', 'Xījiē mén', { bg: '#182d2b' }),
    haloMat,
    lanternSilkMat,
    lanternSwings
  );
  const eastArch = buildStreetArchway(
    17.6,
    roofTileMat,
    ridgeMat,
    vermilionMat,
    darkWoodMat,
    goldMat,
    brickMat,
    tex.createSignTexture('华灯夜市', 'Huádēng yèshì', { bg: '#6e1c21' }),
    haloMat,
    lanternSilkMat,
    lanternSwings
  );
  group.add(westArch, eastArch);

  // ---- HELPER: VERTICAL SWAYING CALLIGRAPHY BANNER ----
  const addVerticalBanner = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    zh: string,
    pinyin: string,
    bg = '#6d1c22'
  ) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.96, 6), darkWoodMat);
    pole.rotation.x = Math.PI / 2;
    pole.position.set(x, y, z + 0.44);
    parent.add(pole);

    const pivot = new THREE.Group();
    pivot.position.set(x, y, z + 0.85);
    const bTex = tex.createVerticalBannerTexture(zh, pinyin, bg);
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 1.42),
      new THREE.MeshStandardMaterial({
        map: bTex,
        emissive: new THREE.Color(0x2e1e0e),
        emissiveMap: bTex,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.82,
      })
    );
    cloth.position.y = -0.74;
    pivot.add(cloth);
    parent.add(pivot);
    lanternSwings.push({ pivot, phase: x * 0.7, amp: 0.048, isBanner: true });
  };

  // ---- COHESIVE TRADITIONAL 2-STORY SHOPHOUSE WITH HORSE-HEAD GABLES & RECESSED DETAILS ----
  const buildShophouse = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    faceDir: 1 | -1,
    wallMat: THREE.Material,
    options?: {
      sign?: { zh: string; pinyin: string; bg?: string };
      banner?: { zh: string; pinyin: string; bg?: string };
      dimUpper?: boolean;
      horseHeadGables?: boolean;
      brickLower?: boolean;
      darkGround?: boolean;
      awning?: { c1: string; c2: string };
    }
  ) => {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    if (faceDir === -1) house.rotation.y = Math.PI;

    // Carved grey brick plinth base + granite entrance step
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.56, d + 0.28), brickMat);
    plinth.position.y = 0.28;
    plinth.receiveShadow = true;
    house.add(plinth);

    const step = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.52), curbMat);
    step.position.set(0, 0.09, d * 0.5 + 0.28);
    house.add(step);

    // First floor structural wall (varied finish per storefront!)
    const f1h = h * 0.52;
    const f1Mat = options?.brickLower ? brickMat : options?.darkGround ? darkWoodMat : wallMat;
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(w, f1h, d), f1Mat);
    f1.position.y = 0.56 + f1h * 0.5;
    f1.castShadow = true;
    f1.receiveShadow = true;
    house.add(f1);

    // Structural timber columns + horizontal carved tie-beam
    for (const cx of [-w * 0.47, -w * 0.18, w * 0.18, w * 0.47]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, f1h, 12), vermilionMat);
      col.position.set(cx, 0.56 + f1h * 0.5, d * 0.5 + 0.08);
      col.castShadow = true;
      house.add(col);
      // Stone column plinth drum
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.22, 10), brickMat);
      drum.position.set(cx, 0.56 + 0.11, d * 0.5 + 0.08);
      house.add(drum);
    }

    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, 0.22), darkWoodMat);
    tieBeam.position.set(0, 0.56 + f1h - 0.12, d * 0.5 + 0.1);
    house.add(tieBeam);

    // Integrated wooden bracket blocks (dougong) under lower eave
    const bracketCount = Math.max(4, Math.floor(w / 1.1));
    for (let bi = 0; bi <= bracketCount; bi++) {
      const bx = -w * 0.44 + (bi / bracketCount) * (w * 0.88);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.36), darkWoodMat);
      br.position.set(bx, 0.56 + f1h - 0.24, d * 0.5 + 0.22);
      house.add(br);
    }

    const lowerEave = buildChineseRoof(
      w + 0.2,
      2.25,
      0.74,
      roofTileMat,
      ridgeMat,
      darkWoodMat,
      goldMat,
      true
    );
    lowerEave.position.set(0, 0.56 + f1h - 0.04, d * 0.5 + 0.68);
    house.add(lowerEave);

    // Recessed framed first-floor lattice windows with shutters
    for (const wx of [-w * 0.325, w * 0.325]) {
      const win = buildRecessedWindow(1.32, 1.38, windowWarmMat, darkWoodMat);
      win.position.set(wx, 0.56 + f1h * 0.52, d * 0.5 + 0.02);
      house.add(win);
    }

    // Recessed double paneled wooden door with transom lintel
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 2.38, 0.18), darkWoodMat);
    doorFrame.position.set(0, 0.56 + 1.19, d * 0.5 + 0.01);
    house.add(doorFrame);
    const doorLeaf = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.18), woodDoorMat);
    doorLeaf.position.set(0, 0.56 + 1.09, d * 0.5 + 0.105);
    house.add(doorLeaf);

    // Second floor slightly stepped inward for real architectural depth
    const f2h = h * 0.44;
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(w - 0.38, f2h, d - 0.32), wallMat);
    f2.position.y = 0.56 + f1h + f2h * 0.5;
    f2.castShadow = true;
    f2.receiveShadow = true;
    house.add(f2);

    // Proper slatted wooden balcony balustrade
    const bal = buildBalustrade(w - 0.35, 0.64, darkWoodMat);
    bal.position.set(0, 0.56 + f1h + 0.12, d * 0.5 + 0.04);
    house.add(bal);

    const upperWinMat = options?.dimUpper ? windowDimMat : windowWarmMat;
    for (const wx of [-w * 0.27, 0, w * 0.27]) {
      const uwin = buildRecessedWindow(1.06, 1.14, upperWinMat, darkWoodMat);
      uwin.position.set(wx, 0.56 + f1h + f2h * 0.56, (d - 0.32) * 0.5 + 0.02);
      house.add(uwin);
    }

    const mainRoof = buildChineseRoof(
      w + 0.55,
      d + 1.5,
      1.72,
      roofTileMat,
      ridgeMat,
      darkWoodMat,
      goldMat,
      true
    );
    mainRoof.position.set(0, 0.56 + f1h + f2h - 0.08, 0);
    house.add(mainRoof);

    // Iconic horse-head end gables framing skyline silhouette
    if (options?.horseHeadGables) {
      house.add(
        buildHorseHeadGable(-w * 0.5 - 0.04, d + 0.3, 0.56 + f1h - 0.1, plasterWhiteMat, ridgeMat),
        buildHorseHeadGable(w * 0.5 + 0.04, d + 0.3, 0.56 + f1h - 0.1, plasterWhiteMat, ridgeMat)
      );
    }

    if (options?.sign) {
      const signTex = tex.createSignTexture(options.sign.zh, options.sign.pinyin, {
        bg: options.sign.bg ?? '#521519',
      });
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.92, 0.12),
        [
          goldMat,
          goldMat,
          goldMat,
          goldMat,
          new THREE.MeshStandardMaterial({
            map: signTex,
            emissive: new THREE.Color(0x523414),
            emissiveMap: signTex,
            emissiveIntensity: 0.42,
            roughness: 0.42,
          }),
          goldMat,
        ]
      );
      signBoard.position.set(0, 0.56 + f1h - 0.14, d * 0.5 + 1.24);
      house.add(signBoard);
    }

    if (options?.banner) {
      addVerticalBanner(
        house,
        w * 0.42,
        0.56 + f1h - 0.25,
        d * 0.5,
        options.banner.zh,
        options.banner.pinyin,
        options.banner.bg
      );
    }

    if (options?.awning) {
      const awningTex = tex.canopyClothTex(options.awning.c1, options.awning.c2);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.64, 0.08, 1.38),
        new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.90 })
      );
      canopy.position.set(0, 0.56 + f1h * 0.72, d * 0.5 + 0.78);
      canopy.rotation.x = 0.34;
      canopy.castShadow = true;
      house.add(canopy);
    }

    for (const lx of [-w * 0.37, w * 0.37]) {
      const lantern = buildHangingLantern(lanternSilkMat, goldMat, haloMat, 0.76);
      lantern.position.set(lx, 0.56 + f1h - 0.22, d * 0.5 + 1.28);
      house.add(lantern);
      lanternSwings.push({ pivot: lantern, phase: x + lx, amp: 0.036 });
    }

    group.add(house);
  };

  // ---- BACKGROUND LAYERED COURTYARD ROOFTOP SILHOUETTES (deepens the district!) ----
  for (const [bx, bz, bw, bh, bd] of [
    [-11.5, -13.2, 8.2, 7.6, 5.2],
    [-2.5, -14.0, 9.4, 8.8, 5.8],
    [7.5, -13.0, 8.5, 7.9, 5.4],
    [15.2, -13.8, 7.6, 8.4, 5.0],
    [-8.5, 15.6, 8.8, 7.8, 5.0],
    [3.5, 15.8, 9.2, 8.4, 5.2],
  ] as const) {
    const bgBlock = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), plasterCoolMat);
    bgBlock.position.set(bx, bh * 0.5, bz);
    group.add(bgBlock);
    const bgRoof = buildChineseRoof(bw + 0.6, bd + 1.2, 1.55, roofTileMat, ridgeMat, darkWoodMat, goldMat, false);
    bgRoof.position.set(bx, bh - 0.05, bz);
    group.add(bgRoof);
  }

  // ---- NORTH ROW ARCHITECTURE (varied materials, heights, gables & awnings) ----
  buildShophouse(-13.8, -7.1, 6.2, 6.2, 4.8, 1, plasterCoolMat, {
    sign: { zh: '静雅居', pinyin: 'Jìngyǎ jū', bg: '#182d2b' },
    dimUpper: true,
    horseHeadGables: true,
    brickLower: true,
  });

  // ---- HERO: CORNER SUPERMARKET WITH REAL OPEN RECESSED INTERIOR BAY (x = -6.0) ----
  const market = new THREE.Group();
  market.position.set(-6.0, 0, -6.9);

  // Grey brick foundation + granite steps
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 5.4), brickMat);
  mBase.position.y = 0.21;
  market.add(mBase);

  const mStep = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.72), curbMat);
  mStep.position.set(0, 0.08, 2.86);
  market.add(mStep);

  // Main upper body & framing left/right piers (leaving open central vestibule!)
  const mUpper = new THREE.Mesh(new THREE.BoxGeometry(7.1, 3.3, 4.9), plasterWarmMat);
  mUpper.position.y = 5.15;
  mUpper.castShadow = true;
  mUpper.receiveShadow = true;
  market.add(mUpper);

  const mBal = buildBalustrade(6.6, 0.62, darkWoodMat);
  mBal.position.set(0, 3.62, 2.52);
  market.add(mBal);

  for (const wx of [-2.0, 0, 2.0]) {
    const uwin = buildRecessedWindow(1.08, 1.12, windowWarmMat, darkWoodMat);
    uwin.position.set(wx, 5.25, 2.46);
    market.add(uwin);
  }

  // Left & right storefront wings around recessed open bay
  for (const sx of [-2.3, 2.3]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 4.9), plasterWarmMat);
    wing.position.set(sx, 1.97, 0);
    wing.castShadow = true;
    wing.receiveShadow = true;
    market.add(wing);

    const wingWin = buildRecessedWindow(1.45, 1.5, windowWarmMat, darkWoodMat);
    wingWin.position.set(sx, 1.95, 2.46);
    market.add(wingWin);
  }

  // Recessed illuminated vestibule interior (real depth instead of flat yellow rectangle!)
  const vestFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.08, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.6 })
  );
  vestFloor.position.set(0, 0.22, 1.45);
  market.add(vestFloor);

  const vestBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.0),
    new THREE.MeshStandardMaterial({
      color: 0xd8b47c,
      emissive: new THREE.Color(0x6e4a1f),
      emissiveIntensity: 0.45,
      roughness: 0.85,
    })
  );
  vestBack.position.set(0, 1.72, 0.45);
  market.add(vestBack);

  // Silhouette interior grocery shelves inside vestibule!
  for (const shelfX of [-0.72, 0.72]) {
    const innerRack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.42), darkWoodMat);
    innerRack.position.set(shelfX, 1.15, 0.82);
    market.add(innerRack);
    for (const ry of [0.85, 1.35, 1.75]) {
      const boxItem = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.24, 0.3),
        new THREE.MeshStandardMaterial({
          color: shelfX < 0 ? 0x2a666a : 0x8f282a,
          emissive: new THREE.Color(0x28180c),
          emissiveIntensity: 0.25,
        })
      );
      boxItem.position.set(shelfX, ry, 0.96);
      market.add(boxItem);
    }
  }

  // Swung-open crimson-framed folding wooden doorway panels
  for (const side of [-1, 1]) {
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.55, 0.08), woodDoorMat);
    doorPanel.position.set(side * 1.12, 1.5, 2.15);
    doorPanel.rotation.y = side * -1.08;
    market.add(doorPanel);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.65, 12), vermilionMat);
    col.position.set(side * 2.15, 1.9, 2.85);
    col.castShadow = true;
    market.add(col);
    const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.28, 10), brickMat);
    colBase.position.set(side * 2.15, 0.28, 2.85);
    market.add(colBase);
  }

  // Woven doorway welcome mat flush on granite step
  const welcomeMat = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.98),
    new THREE.MeshStandardMaterial({
      map: tex.doorwayMat(),
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  welcomeMat.rotation.x = -Math.PI / 2;
  welcomeMat.position.set(0, 0.165, 2.95);
  market.add(welcomeMat);

  const mEave = buildChineseRoof(7.6, 2.75, 0.92, roofTileMat, ridgeMat, darkWoodMat, goldMat, true);
  mEave.position.set(0, 3.45, 2.92);
  market.add(mEave);

  const mTopRoof = buildChineseRoof(7.6, 5.8, 1.92, roofTileMat, ridgeMat, darkWoodMat, goldMat, true);
  mTopRoof.position.set(0, 6.72, 0);
  market.add(mTopRoof);
  market.add(
    buildHorseHeadGable(-3.6, 5.1, 3.5, plasterWhiteMat, ridgeMat),
    buildHorseHeadGable(3.6, 5.1, 3.5, plasterWhiteMat, ridgeMat)
  );

  const shopSignTex = tex.createSignTexture('街角超市', 'Jiējiǎo chāoshì', {
    bg: '#7d1b22',
    border: '#e5c17b',
  });
  const shopSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 1.12, 0.16),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: shopSignTex,
        emissive: new THREE.Color(0x6e4419),
        emissiveMap: shopSignTex,
        emissiveIntensity: 0.52,
        roughness: 0.36,
      }),
      goldMat,
    ]
  );
  shopSign.position.set(0, 3.52, 3.74);
  market.add(shopSign);

  const shopBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.18, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  shopBeacon.rotation.x = -Math.PI / 2;
  shopBeacon.position.set(0, 0.035, 3.35);
  market.add(shopBeacon);

  const marketLight = new THREE.PointLight(0xffb964, 24, 15, 1.45);
  marketLight.position.set(0, 2.55, 2.25);
  market.add(marketLight);
  tagInteractive(market, 'door-supermarket');
  group.add(market);

  // Teahouse next to Li Min with dark timber facade, striped awning & swaying banner
  buildShophouse(1.8, -7.2, 6.6, 7.1, 5.0, 1, plasterWarmMat, {
    sign: { zh: '茗香茶楼', pinyin: 'Míngxiāng chálóu', bg: '#182d2b' },
    banner: { zh: '茶', pinyin: 'chá', bg: '#182d2b' },
    horseHeadGables: true,
    darkGround: true,
    awning: { c1: '#23443e', c2: '#e2d2b2' },
  });

  // East Arcade behind notice board & food stall with brick ground story & warm awning
  buildShophouse(10.8, -7.3, 8.8, 6.5, 4.8, 1, plasterCoolMat, {
    sign: { zh: '华灯夜市', pinyin: 'Huádēng yèshì', bg: '#5c1418' },
    banner: { zh: '食', pinyin: 'shí', bg: '#7d1b22' },
    dimUpper: false,
    brickLower: true,
    awning: { c1: '#7d1b22', c2: '#ead9b8' },
  });

  // ---- SOUTH ROW SHOPHOUSES ----
  buildShophouse(-11.5, 8.8, 7.6, 6.2, 4.6, -1, plasterCoolMat, { dimUpper: true, brickLower: true });
  buildShophouse(-2.4, 9.0, 8.2, 6.8, 4.8, -1, plasterWarmMat, {
    sign: { zh: '墨韵书坊', pinyin: 'Mòyùn shūfāng', bg: '#182d2b' },
    banner: { zh: '书', pinyin: 'shū', bg: '#182d2b' },
    horseHeadGables: true,
    darkGround: true,
  });
  buildShophouse(7.2, 8.9, 8.4, 6.1, 4.8, -1, plasterCoolMat, {
    sign: { zh: '云锦丝庄', pinyin: 'Yúnjǐn sīzhuāng', bg: '#5c1418' },
    banner: { zh: '丝', pinyin: 'sī', bg: '#6d1b22' },
    awning: { c1: '#6e1c21', c2: '#e5d4b4' },
  });

  // ---- GROUNDED MARKET FURNITURE & LIVING VIGNETTES ----
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.85 });
  const jarClusters = [
    { x: -3.2, z: -4.05, jars: 2 },
    { x: 9.25, z: -4.0, jars: 2 },
  ];
  jarClusters.forEach((cl) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.50, 0.58), crateMat);
    crate.position.set(cl.x, 0.25, cl.z);
    crate.castShadow = true;
    group.add(crate);
    for (let j = 0; j < cl.jars; j++) {
      const jar = buildCeramicJar(j === 0 ? 0.82 : 0.64, j === 0 ? 0x5c3422 : 0x3b3530);
      jar.position.set(cl.x + 0.55 + j * 0.42, 0, cl.z + (j === 1 ? 0.12 : -0.05));
      group.add(jar);
    }
  });

  // Ceramic flowering urns framing the Corner Supermarket entrance steps (grounded on northWalk)
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xd9a844, roughness: 0.62 });
  const leafMatSm = new THREE.MeshStandardMaterial({ color: 0x305e42, roughness: 0.82 });
  const swayFoliageGroups: { obj: THREE.Object3D; phase: number; amp: number }[] = [];
  for (const fx of [-8.25, -3.75]) {
    const urn = buildCeramicJar(0.72, 0x2f4b4f);
    urn.position.set(fx, 0.18, -4.22);
    group.add(urn);
    const plantCluster = new THREE.Group();
    plantCluster.position.set(fx, 0.70, -4.22);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 1), leafMatSm);
    shrub.position.y = 0.14;
    plantCluster.add(shrub);
    for (let bi = 0; bi < 4; bi++) {
      const ang = (bi / 4) * Math.PI * 2;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), flowerMat);
      bud.position.set(Math.cos(ang) * 0.16, 0.25, Math.sin(ang) * 0.16);
      plantCluster.add(bud);
    }
    group.add(plantCluster);
    swayFoliageGroups.push({ obj: plantCluster, phase: fx * 0.6, amp: 0.045 });
  }

  // Outdoor teahouse table, stools & porcelain teapot outside 茗香茶楼
  const teaSet = new THREE.Group();
  teaSet.position.set(2.95, 0, -4.35);
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.85), darkWoodMat);
  tTop.position.y = 0.72;
  tTop.castShadow = true;
  teaSet.add(tTop);
  for (const [lx, lz] of [[-0.46, -0.32], [0.46, -0.32], [-0.46, 0.32], [0.46, 0.32]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.70, 0.08), darkWoodMat);
    leg.position.set(lx, 0.35, lz);
    teaSet.add(leg);
  }
  const tp = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b6e68, roughness: 0.25 })
  );
  tp.position.set(0, 0.86, 0);
  teaSet.add(tp);
  for (const sx of [-0.82, 0.82]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.44, 10), darkWoodMat);
    st.position.set(sx, 0.22, 0);
    st.castShadow = true;
    teaSet.add(st);
  }
  group.add(teaSet);

  // Wooden market handcart parked cleanly near the east food stall
  const cart = new THREE.Group();
  cart.position.set(14.8, 0, -3.75);
  cart.rotation.y = -0.22;
  const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.92), crateMat);
  cartBed.position.y = 0.56;
  cartBed.castShadow = true;
  cart.add(cartBed);
  for (const wz of [-0.52, 0.52]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 18), darkWoodMat);
    wheel.position.set(0, 0.34, wz);
    wheel.castShadow = true;
    cart.add(wheel);
  }
  for (const hz of [-0.36, 0.36]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6), darkWoodMat);
    handle.rotation.z = Math.PI / 2 - 0.18;
    handle.position.set(1.1, 0.68, hz);
    cart.add(handle);
  }
  const cartCrate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.56), crateMat);
  cartCrate.position.set(-0.22, 0.82, 0);
  cart.add(cartCrate);
  group.add(cart);

  // ---- COURTYARD PLANTER WITH JOINTED BAMBOO & LAYERED LANCEOLATE FOLIAGE (x:-11.8, z:-3.4) ----
  const planter = new THREE.Group();
  planter.position.set(-11.8, 0, -3.4);
  const pRim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.56, 1.92), brickMat);
  pRim.position.y = 0.28;
  pRim.castShadow = true;
  pRim.receiveShadow = true;
  planter.add(pRim);
  const pCap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 2.08), curbMat);
  pCap.position.y = 0.58;
  planter.add(pCap);
  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.12, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x241e18, roughness: 0.96 })
  );
  soil.position.y = 0.56;
  planter.add(soil);

  const bambooFoliage = new THREE.Group();
  bambooFoliage.position.y = 0.56;
  const stalkGeo = new THREE.CylinderGeometry(0.044, 0.058, 3.0, 8);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58 });
  const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, 14);
  const nodeGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.045, 8);
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0x274c33, roughness: 0.65 });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, 42);
  // Sculpted slender lanceolate leaf blade (flat tapered diamond) instead of heavy cones
  const leafGeo = new THREE.PlaneGeometry(0.24, 0.78);
  leafGeo.translate(0, 0.34, 0);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, 56);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < 14; i++) {
    const ox = -0.84 + (i % 5) * 0.42 + Math.sin(i * 5) * 0.07;
    const oz = -0.45 + Math.floor(i / 5) * 0.45 + Math.cos(i * 7) * 0.07;
    const sc = 0.8 + ((i * 19) % 42) / 100;
    const leanX = Math.sin(i) * 0.07;
    const leanZ = Math.cos(i * 2) * 0.07;
    dummy.position.set(ox, 1.5 * sc, oz);
    dummy.rotation.set(leanX, i * 0.7, leanZ);
    dummy.scale.set(1, sc, 1);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(i % 2 === 0 ? 0x3b6e4b : 0x4b7e57);
    stalks.setColorAt(i, cTmp);

    for (let n = 0; n < 3; n++) {
      const ny = (0.72 + n * 0.78) * sc;
      dummy.position.set(ox - leanZ * ny, ny, oz + leanX * ny);
      dummy.rotation.set(leanX, 0, leanZ);
      dummy.scale.set(0.95 - n * 0.06, 1, 0.95 - n * 0.06);
      dummy.updateMatrix();
      nodes.setMatrixAt(i * 3 + n, dummy.matrix);
    }

    for (let j = 0; j < 4; j++) {
      const baseH = (1.35 + (j % 2) * 0.85) * sc;
      const yaw = i * 1.3 + j * (Math.PI * 0.5);
      dummy.position.set(ox + Math.cos(yaw) * 0.06, baseH, oz + Math.sin(yaw) * 0.06);
      dummy.rotation.set(0.68 + (j % 2) * 0.24, yaw, 0.35 * (j % 2 === 0 ? 1 : -1));
      dummy.scale.set(1.0, 0.82 + (j % 2) * 0.24, 1.0);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 4 + j, dummy.matrix);
      cTmp.setHex(j % 2 === 0 ? 0x2c5c3d : 0x3d764e);
      leaves.setColorAt(i * 4 + j, cTmp);
    }
  }
  stalks.computeBoundingSphere();
  nodes.computeBoundingSphere();
  leaves.computeBoundingSphere();
  bambooFoliage.add(stalks, nodes, leaves);
  planter.add(bambooFoliage);
  swayFoliageGroups.push({ obj: bambooFoliage, phase: 0.4, amp: 0.028 });
  group.add(planter);

  // Small south-east brick planter with sculpted foliage
  const southPlanter = new THREE.Group();
  southPlanter.position.set(7.7, 0, 3.65);
  const spBox = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.52, 1.24), brickMat);
  spBox.position.y = 0.26;
  spBox.castShadow = true;
  southPlanter.add(spBox);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x305e42, roughness: 0.84 });
  for (const fx of [-0.46, 0, 0.46]) {
    const bushPivot = new THREE.Group();
    bushPivot.position.set(fx, 0.52, 0);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), bushMat);
    bush.position.y = 0.26;
    bush.scale.set(1.1, 0.86, 0.95);
    bushPivot.add(bush);
    southPlanter.add(bushPivot);
    swayFoliageGroups.push({ obj: bushPivot, phase: fx * 2.1 + 1.5, amp: 0.036 });
  }
  group.add(southPlanter);

  // Wooden slatted bench on south side
  const bench = new THREE.Group();
  bench.position.set(-3.0, 0, 3.6);
  for (const sz of [-0.16, 0.16]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.22), darkWoodMat);
    slat.position.set(0, 0.46, sz);
    slat.castShadow = true;
    bench.add(slat);
  }
  for (const bx of [-0.88, 0.88]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.50), brickMat);
    leg.position.set(bx, 0.22, 0);
    bench.add(leg);
  }
  group.add(bench);

  // ---- CENTRAL CARVED STONE LANTERN (x:0, z:0) ----
  const stoneLantern = new THREE.Group();
  const sPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.34, 6), brickMat);
  sPedestal.position.y = 0.17;
  sPedestal.castShadow = true;
  const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 1.18, 8), curbMat);
  sShaft.position.y = 0.91;
  sShaft.castShadow = true;
  const sPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.30, 0.16, 6), brickMat);
  sPlate.position.y = 1.56;
  const sGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.38, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: new THREE.Color(0xf0a644),
      emissiveIntensity: 1.25,
      roughness: 0.38,
    })
  );
  sGlow.position.y = 1.83;
  const sHalo = new THREE.Sprite(warmGoldHaloMat);
  sHalo.scale.set(1.85, 1.85, 1);
  sHalo.position.y = 1.85;
  const sCap = new THREE.Mesh(new THREE.ConeGeometry(0.70, 0.48, 6), ridgeMat);
  sCap.position.y = 2.26;
  sCap.castShadow = true;
  const sFinial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), curbMat);
  sFinial.position.y = 2.52;
  const sLight = new THREE.PointLight(0xffb45c, 22, 15, 1.5);
  sLight.position.y = 1.86;
  stoneLantern.add(sPedestal, sShaft, sPlate, sGlow, sHalo, sCap, sFinial, sLight);
  group.add(stoneLantern);

  // ---- STREET NOTICE BOARD (x:5.5, z:-3.7) ----
  const noticeGroup = new THREE.Group();
  noticeGroup.position.set(5.5, 0, -3.7);
  for (const px of [-0.92, 0.92]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.38, 0.16), darkWoodMat);
    post.position.set(px, 1.19, 0);
    post.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), brickMat);
    base.position.set(px, 0.12, 0);
    noticeGroup.add(post, base);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.32, 0.14), darkWoodMat);
  boardFrame.position.set(0, 1.60, 0);
  boardFrame.castShadow = true;
  noticeGroup.add(boardFrame);
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 1.14),
    new THREE.MeshStandardMaterial({
      map: tex.noticeBoardPoster(),
      emissive: new THREE.Color(0x3a2814),
      emissiveIntensity: 0.26,
      roughness: 0.85,
    })
  );
  poster.position.set(0, 1.60, 0.08);
  noticeGroup.add(poster);
  const nRoof = buildChineseRoof(2.35, 1.0, 0.44, roofTileMat, ridgeMat, darkWoodMat, goldMat, false);
  nRoof.position.set(0, 2.32, 0);
  noticeGroup.add(nRoof);
  const noticeBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.96, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  noticeBeacon.rotation.x = -Math.PI / 2;
  noticeBeacon.position.set(0, 0.032, 0.75);
  noticeGroup.add(noticeBeacon);
  tagInteractive(noticeGroup, 'prop-notice');
  group.add(noticeGroup);

  // ---- EVENING FOOD STALL (x:11.7, z:-3.3) ----
  const stall = new THREE.Group();
  stall.position.set(11.7, 0, -3.3);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.65, 1.06, 1.52), darkWoodMat);
  counter.position.y = 0.53;
  counter.castShadow = true;
  counter.receiveShadow = true;
  stall.add(counter);

  // Decorative recessed crimson front panels + warm hearth ember slit
  for (const cx of [-1.45, 0, 1.45]) {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 0.06), vermilionMat);
    pan.position.set(cx, 0.54, 0.76);
    stall.add(pan);
  }
  const stallHearthMat = new THREE.MeshStandardMaterial({
    color: 0x3a180c,
    emissive: new THREE.Color(0xd9581e),
    emissiveIntensity: 0.42,
    roughness: 0.85,
  });
  const stallHearth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.04), stallHearthMat);
  stallHearth.position.set(-0.35, 0.54, 0.79);
  stall.add(stallHearth);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 1.74), curbMat);
  counterTop.position.y = 1.08;
  stall.add(counterTop);

  // Wooden stools with leg rails
  for (const sx of [-1.35, 0, 1.35]) {
    const stool = new THREE.Group();
    stool.position.set(sx, 0, 1.18);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 12), darkWoodMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    stool.add(seat);
    for (const [lx, lz] of [
      [-0.12, -0.1],
      [0.12, -0.1],
      [-0.12, 0.1],
      [0.12, 0.1],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.45, 6), darkWoodMat);
      leg.position.set(lx, 0.225, lz);
      stool.add(leg);
    }
    stall.add(stool);
  }

  for (const sx of [-2.18, 2.18]) {
    for (const sz of [-0.62, 0.62]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.86, 8), vermilionMat);
      p.position.set(sx, 1.43, sz);
      p.castShadow = true;
      stall.add(p);
    }
  }
  const stallRoof = buildChineseRoof(5.25, 2.55, 0.96, roofTileMat, ridgeMat, darkWoodMat, goldMat, true);
  stallRoof.position.set(0, 2.84, 0);
  stall.add(stallRoof);

  // Textured bamboo steamer stacks
  for (const bx of [-1.25, -0.35, 0.55]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.46, 14), bambooSteamerMat);
    stack.position.set(bx, 1.37, 0.08);
    stack.castShadow = true;
    stall.add(stack);
  }

  // Ceramic bowls via LatheGeometry
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.26 });
  const bowlPts = [
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.11, 0.04),
    new THREE.Vector2(0.16, 0.12),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlPts, 14);
  for (const bx of [1.25, 1.68]) {
    const bowl = new THREE.Mesh(bowlGeo, bowlMat);
    bowl.position.set(bx, 1.14, 0.22);
    stall.add(bowl);
  }

  // Rising warm steam plume over stall steamers
  const stallSteamCount = isSoftwareGl ? 14 : 26;
  const stallSteamPos = new Float32Array(stallSteamCount * 3);
  for (let i = 0; i < stallSteamCount; i++) {
    stallSteamPos[i * 3] = -1.25 + Math.random() * 2.1;
    stallSteamPos[i * 3 + 1] = 1.62 + Math.random() * 1.4;
    stallSteamPos[i * 3 + 2] = (Math.random() - 0.5) * 0.4 + 0.08;
  }
  const stallSteamGeo = new THREE.BufferGeometry();
  stallSteamGeo.setAttribute('position', new THREE.BufferAttribute(stallSteamPos, 3));
  const stallSteam = new THREE.Points(
    stallSteamGeo,
    new THREE.PointsMaterial({
      color: 0xfff3dc,
      size: 0.20,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  stall.add(stallSteam);

  const stallSignTex = tex.createSignTexture('晚饭食摊', 'Wǎnfàn shítān', {
    bg: '#7d1b22',
  });
  const stallSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.85, 0.12),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: stallSignTex,
        emissive: new THREE.Color(0x633814),
        emissiveMap: stallSignTex,
        emissiveIntensity: 0.52,
      }),
      goldMat,
    ]
  );
  stallSign.position.set(0, 2.72, 1.25);
  stall.add(stallSign);

  const stallLight = new THREE.PointLight(0xffad58, 7, 14, 1.5);
  stallLight.position.set(0, 2.25, 0.9);
  stall.add(stallLight);

  const stallBeacon = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.30, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  stallBeacon.rotation.x = -Math.PI / 2;
  stallBeacon.position.set(0, 0.035, 1.55);
  stall.add(stallBeacon);
  tagInteractive(stall, 'prop-food-stall');
  group.add(stall);

  // ---- OVERHEAD CROSS-STREET LANTERN STRINGS ----
  const stringXs = [-11.0, -5.5, 0.2, 5.8, 11.4];
  stringXs.forEach((sx, si) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 5.45, -4.75),
      new THREE.Vector3(sx, 4.48, 0),
      new THREE.Vector3(sx, 5.45, 5.15),
    ]);
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.018, 5, false),
      darkWoodMat
    );
    group.add(rope);

    for (let t = 0.2; t <= 0.8; t += 0.2) {
      const pt = curve.getPoint(t);
      const l = buildHangingLantern(lanternSilkMat, goldMat, haloMat, 0.90);
      l.position.copy(pt);
      group.add(l);
      lanternSwings.push({ pivot: l, phase: si * 1.4 + t * 6.0, amp: 0.044 });
    }

    if (!isSoftwareGl && si % 2 === 1) {
      const pl = new THREE.PointLight(0xff8c48, 14, 15, 1.6);
      pl.position.set(sx, 4.15, 0);
      group.add(pl);
    }
  });

  // ---- SUBTLE WARM FLOATING DUST MOTES ----
  const emberCount = isSoftwareGl ? 28 : 68;
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 34;
    emberPos[i * 3 + 1] = 0.4 + Math.random() * 5.2;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 8.4;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberPoints = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({
      color: 0xffd796,
      size: 0.072,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  group.add(emberPoints);

  // ---- DISTINCTIVE ART-DIRECTED NPCs (bespoke silhouettes, woven fabrics & 512px faces) ----
  const liMinFace = tex.createFaceTexture({
    skinHex: '#edd0b6',
    cheekHex: 'rgba(220,118,108,0.28)',
    browHex: '#231b18',
    eyeHex: '#382218',
    lipHex: '#b24b47',
    feminine: true,
    smile: 1.25,
  });
  const liMinCoat = tex.fabricTex('#862126', { pattern: 'silk', repeatX: 2, repeatY: 2 });
  const liMinSkirt = tex.fabricTex('#202b36', { pleats: 10, pattern: 'silk', repeatX: 2, repeatY: 1 });
  const liMinRig = buildCharacterRig(
    {
      buildType: 'slender',
      scale: 0.94,
      coatColor: 0x862126,
      coatTex: liMinCoat.map,
      coatBump: liMinCoat.bumpMap,
      innerColor: 0xf4ead2,
      trimColor: 0xe0bc78,
      skirtColor: 0x202b36,
      skirtTex: liMinSkirt.map,
      skirtBump: liMinSkirt.bumpMap,
      trouserColor: 0x20262b,
      skinColor: 0xedd0b6,
      hairColor: 0x1a1514,
      shoeColor: 0x2a1a18,
      faceTex: liMinFace,
      hairStyle: 'bun-high',
      scarfColor: 0xd9b36c,
      jadeAccent: true,
    },
    contactShadowTex
  );
  liMinRig.root.position.set(2.1, 0, -0.8);
  const liMinTag = createNameplateSprite('李敏', 'Lǐ Mǐn');
  liMinTag.position.y = 2.18;
  liMinRig.root.add(liMinTag);
  tagInteractive(liMinRig.root, 'npc-li-min');
  group.add(liMinRig.root);

  const mrLinFace = tex.createFaceTexture({
    skinHex: '#e3be9e',
    cheekHex: 'rgba(195,112,92,0.16)',
    browHex: '#3e3a36',
    eyeHex: '#2c221e',
    hasBeard: true,
    beardHex: '#46413c',
    mature: true,
    smile: 0.85,
  });
  const mrLinRobe = tex.fabricTex('#213d3a', { pattern: 'silk', repeatX: 2, repeatY: 3 });
  const mrLinRig = buildCharacterRig(
    {
      buildType: 'scholar',
      scale: 1.04,
      coatColor: 0x213d3a,
      coatTex: mrLinRobe.map,
      coatBump: mrLinRobe.bumpMap,
      innerColor: 0xeee5d2,
      trimColor: 0xcfa04f,
      trouserColor: 0x192020,
      skinColor: 0xe3be9e,
      hairColor: 0x35312e,
      shoeColor: 0x191615,
      faceTex: mrLinFace,
      hairStyle: 'scholar',
      scholarRobe: true,
      hasGlasses: true,
      hasFan: true,
      hasBeard3D: true,
      beardColor: 0x45413d,
      jadeAccent: true,
    },
    contactShadowTex
  );
  mrLinRig.root.position.set(-9.8, 0, -1.85);
  const mrLinTag = createNameplateSprite('林先生', 'Lín xiānsheng');
  mrLinTag.position.y = 2.34;
  mrLinRig.root.add(mrLinTag);
  tagInteractive(mrLinRig.root, 'npc-mr-lin');
  group.add(mrLinRig.root);

  // Food-stall vendor tending the evening steamers (adds inhabited district warmth!)
  const vendorFace = tex.createFaceTexture({
    skinHex: '#e2bc99',
    browHex: '#2b241f',
    smile: 1.15,
  });
  const vendorRig = buildCharacterRig(
    {
      buildType: 'warm',
      scale: 0.96,
      coatColor: 0x5c3c2a,
      trimColor: 0xd5a34a,
      trouserColor: 0x22201f,
      skinColor: 0xe2bc99,
      hairColor: 0x1d1a18,
      shoeColor: 0x1a1614,
      faceTex: vendorFace,
      hasApron: true,
      apronColor: 0xe6d8bd,
    },
    contactShadowTex
  );
  vendorRig.root.position.set(11.7, 0, -4.45);
  group.add(vendorRig.root);

  // ---- AMBIENT TOWNSFOLK (distinct linen textures & bamboo hat) ----
  const walkerFace = tex.createFaceTexture({
    skinHex: '#e0b998',
    browHex: '#26201c',
    smile: 0.7,
  });
  const walkerCoat1 = tex.fabricTex('#344859', { pattern: 'linen', repeatX: 2, repeatY: 2 });
  const walkerCoat2 = tex.fabricTex('#624334', { pattern: 'linen', repeatX: 2, repeatY: 2 });
  const walkers: AmbientWalker[] = [
    {
      rig: buildCharacterRig(
        {
          buildType: 'townsfolk',
          scale: 1.0,
          coatColor: 0x344859,
          coatTex: walkerCoat1.map,
          coatBump: walkerCoat1.bumpMap,
          trimColor: 0x9ea296,
          trouserColor: 0x202429,
          skinColor: 0xe0b998,
          hairColor: 0x1d1a18,
          shoeColor: 0x191614,
          faceTex: walkerFace,
          hasBambooHat: true,
        },
        contactShadowTex
      ),
      dir: 1,
      speed: 1.08,
      z: 2.35,
    },
    {
      rig: buildCharacterRig(
        {
          buildType: 'slender',
          scale: 0.93,
          coatColor: 0x624334,
          coatTex: walkerCoat2.map,
          coatBump: walkerCoat2.bumpMap,
          trimColor: 0xc29e68,
          trouserColor: 0x231d1b,
          skinColor: 0xdfba9b,
          hairColor: 0x221d1a,
          shoeColor: 0x1b1715,
          faceTex: walkerFace,
          hairStyle: 'bun-low',
        },
        contactShadowTex
      ),
      dir: -1,
      speed: 0.90,
      z: 2.85,
    },
  ];
  walkers[0].rig.root.position.set(-14, 0, walkers[0].z);
  walkers[1].rig.root.position.set(12, 0, walkers[1].z);
  walkers.forEach((w) => group.add(w.rig.root));

  return {
    group,
    liMinRig,
    mrLinRig,
    shopBeacon,
    stallBeacon,
    stallLight,
    update: (dt, elapsed, playerX, playerZ, state) => {
      for (const ls of lanternSwings) {
        ls.pivot.rotation.z = Math.sin(elapsed * 1.45 + ls.phase) * ls.amp;
        ls.pivot.rotation.x = Math.cos(elapsed * 1.05 + ls.phase * 1.3) * ls.amp * 0.55;
        if (ls.isBanner) {
          ls.pivot.rotation.y = Math.sin(elapsed * 1.9 + ls.phase) * 0.075;
        }
      }

      for (const fl of swayFoliageGroups) {
        fl.obj.rotation.z = Math.sin(elapsed * 1.35 + fl.phase) * fl.amp;
        fl.obj.rotation.x = Math.cos(elapsed * 0.95 + fl.phase * 0.7) * fl.amp * 0.65;
      }

      const updateNpc = (
        rig: ArticulatedCharacterRig,
        nx: number,
        nz: number,
        behavior: 'scholar' | 'casual' | 'vendor',
        detectDist = 6.0,
        waveDist = 3.4,
        baseYaw = 0
      ) => {
        const d = Math.hypot(playerX - nx, playerZ - nz);
        const targetYaw = d < detectDist ? Math.atan2(playerX - nx, playerZ - nz) : baseYaw;
        const diff = Math.atan2(
          Math.sin(targetYaw - rig.root.rotation.y),
          Math.cos(targetYaw - rig.root.rotation.y)
        );
        rig.root.rotation.y += diff * Math.min(1, dt * 4.5);
        animateCharacterRig(rig, dt, 0, elapsed, d < waveDist, behavior);
      };
      updateNpc(liMinRig, 2.1, -0.8, 'casual', 6.2, 3.4, -0.35);
      updateNpc(mrLinRig, -9.8, -1.85, 'scholar', 5.8, 3.3, 0.42);
      updateNpc(vendorRig, 11.7, -4.45, 'vendor', 5.4, 3.5, 0);

      for (const w of walkers) {
        w.rig.root.position.x += w.dir * w.speed * dt;
        w.rig.root.rotation.y = w.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        if (w.rig.root.position.x > 16.5) w.rig.root.position.x = -16.5;
        if (w.rig.root.position.x < -16.5) w.rig.root.position.x = 16.5;
        animateCharacterRig(w.rig, dt, 0.52, elapsed, false, 'default');
      }

      const posArr = emberGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < emberCount; i++) {
        posArr[i * 3] += Math.sin(elapsed * 0.75 + i) * 0.045 * dt;
        posArr[i * 3 + 1] += dt * (0.20 + (i % 3) * 0.05);
        if (posArr[i * 3 + 1] > 5.8) {
          posArr[i * 3 + 1] = 0.35;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;

      const sArr = stallSteamGeo.attributes.position.array as Float32Array;
      const steamSpeed = state.exchangedPhone ? 0.56 : 0.32;
      for (let i = 0; i < stallSteamCount; i++) {
        sArr[i * 3] += Math.sin(elapsed * 1.6 + i * 0.9) * 0.16 * dt;
        sArr[i * 3 + 1] += dt * steamSpeed;
        if (sArr[i * 3 + 1] > 3.25) {
          sArr[i * 3] = -1.25 + ((i * 0.37) % 2.1);
          sArr[i * 3 + 1] = 1.62;
        }
      }
      stallSteamGeo.attributes.position.needsUpdate = true;

      // Subtle living warm flicker on stone lantern & food stall brazier
      sLight.intensity = 22 + Math.sin(elapsed * 4.2) * 1.1 + Math.cos(elapsed * 9.5) * 0.5;
      const baseStallLight = state.exchangedPhone ? 26 : 7.2;
      stallLight.intensity =
        baseStallLight + Math.sin(elapsed * 6.8) * 1.2 + Math.cos(elapsed * 12.4) * 0.55;
      stallHearthMat.emissiveIntensity =
        (state.exchangedPhone ? 0.92 : 0.42) + Math.sin(elapsed * 5.2) * 0.14;

      const nearId = state.nearEntityId ?? null;
      const shopMat = shopBeacon.material as THREE.MeshBasicMaterial;
      const shopTarget =
        nearId === 'door-supermarket'
          ? 0.72
          : state.hasShoppingList && !state.bothCollected
          ? 0.42 + 0.26 * Math.sin(elapsed * 3.4)
          : 0.14;
      shopMat.opacity = THREE.MathUtils.damp(shopMat.opacity, shopTarget, 8, dt);

      const stallMat = stallBeacon.material as THREE.MeshBasicMaterial;
      const stallTarget =
        nearId === 'prop-food-stall'
          ? 0.72
          : state.exchangedPhone && !state.completedDinner
          ? 0.45 + 0.28 * Math.sin(elapsed * 3.4)
          : state.completedDinner
          ? 0.18
          : 0.0;
      stallMat.opacity = THREE.MathUtils.damp(stallMat.opacity, stallTarget, 8, dt);

      const noticeMat = noticeBeacon.material as THREE.MeshBasicMaterial;
      noticeMat.opacity = THREE.MathUtils.damp(
        noticeMat.opacity,
        nearId === 'prop-notice' ? 0.46 : 0.0,
        9,
        dt
      );
    },
  };
}

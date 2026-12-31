import * as THREE from 'three';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  buildCharacterRig,
  createNameplateSprite,
} from './characterRig';
import { createTextureRegistry } from './proceduralTextures';

export interface Supermarket3DHandles {
  group: THREE.Group;
  auntieRig: ArticulatedCharacterRig;
  milkBeacon: THREE.Mesh;
  baoziBeacon: THREE.Mesh;
  exitBeacon: THREE.Mesh;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    state: {
      talkedToAuntie: boolean;
      collectedMilk: boolean;
      collectedBaozi: boolean;
      arrangedSign: boolean;
      nearEntityId?: string | null;
    }
  ) => void;
}

function tagInteractive(obj: THREE.Object3D, entityId: string) {
  obj.traverse((child) => {
    child.userData.entityId = entityId;
  });
}

function buildProduceBasket(
  fruitColor: number,
  x: number,
  z: number,
  wovenMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const basketPts = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.32, 0.30),
  ];
  const basket = new THREE.Mesh(
    new THREE.LatheGeometry(basketPts, 14),
    wovenMat
  );
  basket.castShadow = true;
  basket.receiveShadow = true;
  g.add(basket);

  const fMat = new THREE.MeshStandardMaterial({ color: fruitColor, roughness: 0.42 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), fMat);
    fruit.position.set(Math.cos(ang) * 0.13, 0.31, Math.sin(ang) * 0.13);
    g.add(fruit);
  }
  const topFruit = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), fMat);
  topFruit.position.set(0, 0.37, 0);
  g.add(topFruit);
  return g;
}

/**
 * Richly stocked traditional wooden grocery gondola with varied packaging:
 * labeled boxes, cylindrical tea tins, curved bottles, and stacked flat packs.
 */
function buildAisleShelf(
  width: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  brassMat: THREE.Material,
  boxMats: THREE.Material[],
  seedOffset: number
): THREE.Group {
  const g = new THREE.Group();

  // Solid recessed kick-base + baseboard lip
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 1.08), darkWoodMat);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Central pegboard divider
  const divider = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 1.56, 0.08), darkWoodMat);
  divider.position.y = 0.96;
  divider.castShadow = true;
  divider.receiveShadow = true;
  g.add(divider);

  // Framed wooden end panels with top molding & brass corner caps
  for (const sx of [-width * 0.5 + 0.06, width * 0.5 - 0.06]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.68, 1.12), woodMat);
    end.position.set(sx, 0.92, 0);
    end.castShadow = true;
    g.add(end);
    for (const sz of [-0.55, 0.55]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.68, 0.04), darkWoodMat);
      trim.position.set(sx, 0.92, sz);
      g.add(trim);
    }
  }
  const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.09, 1.18), darkWoodMat);
  crown.position.y = 1.76;
  g.add(crown);

  const jarMat = new THREE.MeshStandardMaterial({ color: 0x3b2419, roughness: 0.24, metalness: 0.12 });
  const jarCapMat = new THREE.MeshStandardMaterial({ color: 0x9c2824, roughness: 0.44 });
  const tinMats = [
    new THREE.MeshStandardMaterial({ color: 0x204742, roughness: 0.34, metalness: 0.38 }),
    new THREE.MeshStandardMaterial({ color: 0x872328, roughness: 0.34, metalness: 0.34 }),
    new THREE.MeshStandardMaterial({ color: 0xc49a4c, roughness: 0.30, metalness: 0.52 }),
  ];
  const noodleMat = new THREE.MeshStandardMaterial({ color: 0xdccaa2, roughness: 0.72 });

  for (const ty of [0.46, 0.92, 1.38]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.06, 1.06), woodMat);
    plank.position.y = ty;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    // Subtle brass price-tag lip trim
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.028, 0.015), brassMat);
      strip.position.set(0, ty - 0.008, side * 0.535);
      g.add(strip);
    }

    // Densely & naturally varied items (9 slots across shelf — eliminates empty holes!)
    const slots = 9;
    for (let i = 0; i < slots; i++) {
      const jitter = Math.sin(i * 4.7 + seedOffset + ty * 3.1) * 0.022;
      const px = -width * 0.42 + i * ((width * 0.84) / (slots - 1)) + jitter;
      for (const side of [-1, 1]) {
        const key = i * 3 + Math.round(ty * 10) + seedOffset + (side > 0 ? 5 : 0);
        const type = key % 4;

        if (type === 0) {
          // Glazed soy-sauce / sesame-oil bottle
          const bottle = new THREE.Group();
          bottle.position.set(px, ty + 0.03, side * 0.30);
          const bH = 0.20 + (key % 2) * 0.05;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, bH, 10), jarMat);
          body.position.y = bH * 0.5;
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.046, 0.08, 8), jarMat);
          neck.position.y = bH + 0.03;
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 8), jarCapMat);
          cap.position.y = bH + 0.08;
          bottle.add(body, neck, cap);
          g.add(bottle);
        } else if (type === 1) {
          // Cylindrical painted tea canister with brass lid
          const tin = new THREE.Group();
          tin.position.set(px, ty + 0.03, side * 0.29);
          const tBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.072, 0.072, 0.21, 12),
            tinMats[key % tinMats.length]
          );
          tBody.position.y = 0.105;
          const lid = new THREE.Mesh(
            new THREE.CylinderGeometry(0.076, 0.076, 0.032, 12),
            brassMat
          );
          lid.position.y = 0.22;
          tin.add(tBody, lid);
          g.add(tin);
        } else if (type === 2) {
          // Crisp labeled grocery carton
          const bMat = boxMats[key % boxMats.length];
          const isTall = key % 3 === 0;
          const h = isTall ? 0.29 : 0.23;
          const w = isTall ? 0.19 : 0.22;
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, 0.16),
            [darkWoodMat, darkWoodMat, darkWoodMat, darkWoodMat, bMat, bMat]
          );
          box.position.set(px, ty + 0.03 + h * 0.5, side * 0.29);
          box.rotation.y = Math.sin(key * 2.1) * 0.08;
          box.castShadow = true;
          g.add(box);
        } else {
          // Stacked dried noodle / paper pouch packs
          for (let s = 0; s < 2; s++) {
            const pack = new THREE.Mesh(
              new THREE.BoxGeometry(0.22, 0.095, 0.17),
              s === 0 ? noodleMat : boxMats[(key + 1) % boxMats.length]
            );
            pack.position.set(px, ty + 0.078 + s * 0.098, side * 0.30);
            pack.rotation.y = (s === 1 ? 0.09 : -0.04);
            g.add(pack);
          }
        }
      }
    }
  }

  return g;
}

export function buildSupermarket3D(
  tex: ReturnType<typeof createTextureRegistry>,
  isSoftwareGl: boolean
): Supermarket3DHandles {
  const group = new THREE.Group();

  // ---- SHARED PBR MATERIALS ----
  const woodFloorMaps = tex.woodPlanks(6, 4);
  const floorMat = new THREE.MeshStandardMaterial({
    map: woodFloorMaps.map,
    bumpMap: woodFloorMaps.bumpMap,
    bumpScale: 0.042,
    roughnessMap: woodFloorMaps.roughnessMap,
    roughness: 0.56,
    metalness: 0.08,
  });

  const plasterMaps = tex.plasterWall('#d8ccb5');
  const plasterMat = new THREE.MeshStandardMaterial({
    map: plasterMaps.map,
    bumpMap: plasterMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.90,
  });

  const brickMaps = tex.greyBrick(6, 1);
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickMaps.map,
    bumpMap: brickMaps.bumpMap,
    bumpScale: 0.045,
    roughness: 0.85,
  });

  const tileMaps = tex.tiledBacksplash(3, 2);
  const backsplashMat = new THREE.MeshStandardMaterial({
    map: tileMaps.map,
    bumpMap: tileMaps.bumpMap,
    bumpScale: 0.03,
    roughness: 0.36,
    metalness: 0.06,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x342016,
    roughness: 0.68,
    metalness: 0.05,
  });

  const midWoodMat = new THREE.MeshStandardMaterial({
    color: 0x624129,
    roughness: 0.72,
    metalness: 0.04,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4e,
    roughness: 0.26,
    metalness: 0.82,
  });

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0x862126,
    roughness: 0.44,
    metalness: 0.08,
  });

  // Delicate, subtle pendant halo (no giant glowing UFO orbs!)
  const lampHaloMat = new THREE.SpriteMaterial({
    map: tex.lanternHalo('rgba(255,228,175,0.58)', 'rgba(225,158,68,0.12)'),
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const bambooMaps = tex.bambooWeave();
  const bambooMat = new THREE.MeshStandardMaterial({
    map: bambooMaps.map,
    bumpMap: bambooMaps.bumpMap,
    bumpScale: 0.05,
    roughness: 0.78,
  });

  const contactShadowTex = tex.contactShadow();

  // ---- ROOM SHELL, WAINSCOTING, BASEBOARD SKIRTING & COFFERED CEILING ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 10.6), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Woven crimson-and-gold floor runner
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 5.2),
    new THREE.MeshStandardMaterial({
      map: tex.shopRunner(),
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.015, 1.35);
  runner.receiveShadow = true;
  group.add(runner);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17.6, 5.3, 0.28), plasterMat);
  backWall.position.set(0, 2.65, -5.0);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.3, 10.6), plasterMat);
  leftWall.position.set(-8.6, 2.65, 0.2);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.3, 10.6), plasterMat);
  rightWall.position.set(8.6, 2.65, 0.2);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Timber wainscoting dado + chair rail + solid floor baseboard skirting
  const backDado = new THREE.Mesh(new THREE.BoxGeometry(17.3, 1.08, 0.34), darkWoodMat);
  backDado.position.set(0, 0.54, -4.96);
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(17.3, 0.08, 0.40), midWoodMat);
  backRail.position.set(0, 1.1, -4.94);
  const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(17.3, 0.16, 0.42), brickMat);
  backSkirt.position.set(0, 0.08, -4.92);
  group.add(backDado, backRail, backSkirt);

  for (const sx of [-8.54, 8.54]) {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.08, 10.4), darkWoodMat);
    dado.position.set(sx, 0.54, 0.2);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 10.4), midWoodMat);
    rail.position.set(sx, 1.1, 0.2);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 10.4), brickMat);
    skirt.position.set(sx, 0.08, 0.2);
    group.add(dado, rail, skirt);
  }

  // Structural corner & wall pilasters with stone plinth bases
  for (const [px, pz] of [
    [-8.35, -4.75],
    [8.35, -4.75],
    [-2.85, -4.82],
    [2.85, -4.82],
  ]) {
    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.30, 5.0, 0.30), darkWoodMat);
    pCol.position.set(px, 2.5, pz);
    const pDrum = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), brickMat);
    pDrum.position.set(px, 0.17, pz);
    group.add(pCol, pDrum);
  }

  // Coffered timber ceiling grid with cornice molding
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(17.6, 10.6),
    new THREE.MeshStandardMaterial({ color: 0x332217, roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 5.12;
  group.add(ceiling);

  const backCornice = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.22, 0.36), darkWoodMat);
  backCornice.position.set(0, 4.98, -4.82);
  group.add(backCornice);

  for (const cz of [-3.2, -0.4, 2.4]) {
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.20, 0.22), darkWoodMat);
    crossBeam.position.set(0, 4.98, cz);
    group.add(crossBeam);
  }

  // ---- ELEGANT, PROPORTIONAL PENDANT LAMPS (compact, raised cleanly above sightline) ----
  for (const rx of [-5.2, 0, 5.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 10.6), darkWoodMat);
    beam.position.set(rx, 4.96, 0.2);
    group.add(beam);

    // Slim braided dark cord
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.66, 6), darkWoodMat);
    cord.position.set(rx, 4.62, -0.4);
    group.add(cord);

    // Compact brushed-brass flared canopy
    const brassCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.145, 0.075, 16), goldMat);
    brassCap.position.set(rx, 4.30, -0.4);
    group.add(brassCap);

    // Refined small opal-glass shade (~32cm wide instead of oversized 64cm UFO!)
    const globePts = [
      new THREE.Vector2(0.0, -0.10),
      new THREE.Vector2(0.11, -0.075),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.105, 0.068),
    ];
    const shade = new THREE.Mesh(
      new THREE.LatheGeometry(globePts, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfff0cc,
        emissive: new THREE.Color(0xf0b256),
        emissiveIntensity: 0.72,
        roughness: 0.36,
      })
    );
    shade.position.set(rx, 4.21, -0.4);
    group.add(shade);

    const brassFinial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
    brassFinial.position.set(rx, 4.10, -0.4);
    group.add(brassFinial);

    // Restrained delicate atmospheric glow
    const halo = new THREE.Sprite(lampHaloMat);
    halo.scale.set(0.72, 0.72, 1);
    halo.position.set(rx, 4.18, -0.4);
    group.add(halo);

    if (!isSoftwareGl || rx === 0) {
      const lamp = new THREE.PointLight(0xffcf92, 15, 16, 1.45);
      lamp.position.set(rx, 3.85, -0.4);
      group.add(lamp);
    }
  }

  // Subtle warm floating dust motes catching the pendant lights
  const dustCount = isSoftwareGl ? 16 : 36;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14.5;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 3.4;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 7.6;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffe4ad,
      size: 0.056,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  group.add(dustPoints);

  // Hanging calligraphy scroll behind Auntie Chen on back wall
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(0, 2.95, -4.83);
  const scrollTex = tex.wallScroll();
  const scrollPaper = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.92),
    new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.86 })
  );
  scrollGroup.add(scrollPaper);
  for (const ry of [0.97, -0.97]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.32, 10), darkWoodMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.y = ry;
    scrollGroup.add(roller);
  }
  group.add(scrollGroup);

  // Subtle framed chalkboard price menu on back wall (left of Auntie Chen)
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.96, 0.06),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      new THREE.MeshStandardMaterial({ map: tex.menuBoardTex(), roughness: 0.78 }),
      darkWoodMat,
    ]
  );
  menuBoard.position.set(-1.95, 2.85, -4.82);
  group.add(menuBoard);

  // Stocked narrow wall display cabinet on back wall (right of Auntie Chen)
  const backRack = new THREE.Group();
  backRack.position.set(1.98, 2.55, -4.74);
  const rFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.42, 0.30), darkWoodMat);
  backRack.add(rFrame);
  const jarColors = [0x872328, 0x204742, 0xc99c4e, 0x4b3326];
  for (const ry of [-0.36, 0.14]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.28), midWoodMat);
    shelf.position.set(0, ry - 0.12, 0.04);
    backRack.add(shelf);
    for (let i = 0; i < 4; i++) {
      const tin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: jarColors[(i + Math.round(ry * 5)) & 3], roughness: 0.32, metalness: 0.26 })
      );
      tin.position.set(-0.48 + i * 0.32, ry + 0.02, 0.08);
      backRack.add(tin);
    }
  }
  group.add(backRack);

  // ---- EXIT DOORWAY LOOKING OUT AT COOL BLUE-HOUR EVENING STREET (+Z WALL) ----
  const exitFrame = new THREE.Group();
  exitFrame.position.set(0, 0, 5.05);

  const duskVista = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.95),
    new THREE.MeshBasicMaterial({ color: 0x162438, side: THREE.DoubleSide })
  );
  duskVista.position.set(0, 1.48, -0.01);
  exitFrame.add(duskVista);

  for (const lx of [-0.65, 0.65]) {
    const outerLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xd96838 })
    );
    outerLantern.position.set(lx, 2.15, -0.04);
    exitFrame.add(outerLantern);
  }

  const exitMullionMat = new THREE.MeshStandardMaterial({ color: 0x382016, roughness: 0.55 });
  for (const mx of [-0.62, 0, 0.62]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.9, 0.08), exitMullionMat);
    bar.position.set(mx, 1.45, -0.06);
    exitFrame.add(bar);
  }
  for (const my of [0.95, 1.95]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.06, 0.08), exitMullionMat);
    bar.position.set(0, my, -0.06);
    exitFrame.add(bar);
  }

  const duskSpill = new THREE.PointLight(0x6e8ec2, 7.5, 8, 1.6);
  duskSpill.position.set(0, 1.85, -1.1);
  exitFrame.add(duskSpill);

  const exitMat = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.05),
    new THREE.MeshStandardMaterial({
      map: tex.doorwayMat(),
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  exitMat.rotation.x = -Math.PI / 2;
  exitMat.position.set(0, 0.025, -0.78);
  exitFrame.add(exitMat);

  for (const sx of [-1.38, 1.38]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.12, 0.28), vermilionMat);
    jamb.position.set(sx, 1.56, -0.05);
    exitFrame.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 0.30), vermilionMat);
  lintel.position.set(0, 3.05, -0.05);
  exitFrame.add(lintel);

  const exitSignTex = tex.createSignTexture('回到街上', 'Huídào jiēshàng', { bg: '#182d2b' });
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.72, 0.1),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: exitSignTex,
        emissive: new THREE.Color(0x4b3b18),
        emissiveMap: exitSignTex,
        emissiveIntensity: 0.42,
      }),
    ]
  );
  exitSign.position.set(0, 3.42, -0.1);
  exitFrame.add(exitSign);

  const exitBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.12, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
    })
  );
  exitBeacon.rotation.x = -Math.PI / 2;
  exitBeacon.position.set(0, 0.03, -0.74);
  exitFrame.add(exitBeacon);
  tagInteractive(exitFrame, 'door-exit');
  group.add(exitFrame);

  // ---- HERO: REFRIGERATED DAIRY COOLER WITH VENT GRILLE, MULLIONS & VARIED DAIRY (x = -5.4) ----
  const fridge = new THREE.Group();
  fridge.position.set(-5.4, 0, -3.85);

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0x203538,
    roughness: 0.32,
    metalness: 0.54,
  });
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(3.88, 2.66, 1.48), stainlessMat);
  fBody.position.y = 1.33;
  fBody.castShadow = true;
  fBody.receiveShadow = true;
  fridge.add(fBody);

  // Projecting top cornice header + bottom slatted compressor vent grille
  const fHeader = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.18, 1.60), darkWoodMat);
  fHeader.position.y = 2.68;
  fridge.add(fHeader);

  for (let vy = 0.16; vy <= 0.42; vy += 0.085) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.032, 0.05), darkWoodMat);
    slat.position.set(0, vy, 0.75);
    fridge.add(slat);
  }

  // Cool white-cyan illuminated interior cabinet
  const coolerBack = new THREE.Mesh(
    new THREE.PlaneGeometry(3.48, 1.76),
    new THREE.MeshStandardMaterial({
      color: 0xe6f6fa,
      emissive: new THREE.Color(0x8ecad8),
      emissiveIntensity: 0.52,
      roughness: 0.3,
    })
  );
  coolerBack.position.set(0, 1.46, 0.745);
  fridge.add(coolerBack);

  const coolerLight = new THREE.PointLight(0xaee4f2, 6.5, 6.0, 1.6);
  coolerLight.position.set(0, 1.7, 1.25);
  fridge.add(coolerLight);

  // Varied dairy goods: gabled milk cartons, glass milk bottles with foil caps, yogurt tubs
  const cartonTex = tex.milkCartonTex();
  const cartonFaceMat = new THREE.MeshStandardMaterial({ map: cartonTex, roughness: 0.34 });
  const cartonSideMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.36 });
  const roofTopMat = new THREE.MeshStandardMaterial({ color: 0x255a7e, roughness: 0.4 });
  const glassBottleMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.16, metalness: 0.1 });
  const yogurtMat = new THREE.MeshStandardMaterial({ color: 0xe8c4b4, roughness: 0.38 });
  const collectibleMilkMeshes: THREE.Object3D[] = [];

  for (const rowY of [0.76, 1.48]) {
    const shelfBar = new THREE.Mesh(new THREE.BoxGeometry(3.50, 0.05, 0.55), stainlessMat);
    shelfBar.position.set(0, rowY - 0.025, 0.48);
    fridge.add(shelfBar);

    for (let i = 0; i < 8; i++) {
      const bx = -1.42 + i * 0.405;
      const cGroup = new THREE.Group();
      cGroup.position.set(bx, rowY, 0.61);

      if (rowY < 1.0 && i >= 1 && i <= 5) {
        // Hero labeled gabled milk cartons
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.34, 0.21),
          [cartonSideMat, cartonSideMat, roofTopMat, cartonSideMat, cartonFaceMat, cartonFaceMat]
        );
        body.position.y = 0.17;
        const gable = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.11, 4), roofTopMat);
        gable.rotation.y = Math.PI / 4;
        gable.position.y = 0.39;
        cGroup.add(body, gable);
        collectibleMilkMeshes.push(cGroup);
      } else if (i % 2 === 0) {
        // Traditional glass milk bottle with red foil cap
        const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 0.30, 12), glassBottleMat);
        bot.position.y = 0.15;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.04, 10), vermilionMat);
        cap.position.y = 0.32;
        cGroup.add(bot, cap);
      } else {
        // Stacked cream/berry yogurt cups
        for (let yc = 0; yc < 2; yc++) {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.13, 12), yogurtMat);
          cup.position.y = 0.065 + yc * 0.135;
          cGroup.add(cup);
        }
      }
      fridge.add(cGroup);
    }
  }

  // Twin beveled glass doors with steel center mullion & gold handles
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.15,
    roughness: 0.08,
    metalness: 0.25,
    depthWrite: false,
  });
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.80, 0.06), stainlessMat);
  mullion.position.set(0, 1.46, 0.775);
  fridge.add(mullion);

  for (const side of [-1, 1]) {
    const doorPane = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.76), glassDoorMat);
    doorPane.position.set(side * 0.86, 1.46, 0.77);
    doorPane.renderOrder = 4;
    fridge.add(doorPane);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.50, 8), goldMat);
    handle.position.set(side * 0.16, 1.42, 0.83);
    fridge.add(handle);
  }

  const milkSignTex = tex.createSignTexture('牛奶', 'niúnǎi', { bg: '#1d444e', w: 320, h: 120 });
  const milkSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.64, 0.08),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: milkSignTex,
        emissive: new THREE.Color(0x3a6468),
        emissiveMap: milkSignTex,
        emissiveIntensity: 0.42,
      }),
      goldMat,
    ]
  );
  milkSign.position.set(0, 3.04, 0.68);
  fridge.add(milkSign);

  const milkBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.12, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  milkBeacon.rotation.x = -Math.PI / 2;
  milkBeacon.position.set(0, 0.032, 1.38);
  fridge.add(milkBeacon);
  tagInteractive(fridge, 'item-milk');
  group.add(fridge);

  // ---- HERO: BAMBOO BUN STEAMER STATION WITH TILED BACKSPLASH & HEARTH (x = 5.4) ----
  const steamerStation = new THREE.Group();
  steamerStation.position.set(5.4, 0, -3.85);

  const sBase = new THREE.Mesh(new THREE.BoxGeometry(3.76, 1.02, 1.44), brickMat);
  sBase.position.y = 0.51;
  sBase.castShadow = true;
  sBase.receiveShadow = true;
  steamerStation.add(sBase);

  // Warm recessed hearth arch with subtle glowing coals
  const hearthMat = new THREE.MeshStandardMaterial({
    color: 0x3b1a10,
    emissive: new THREE.Color(0xc8521c),
    emissiveIntensity: 0.55,
    roughness: 0.85,
  });
  const hearth = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.54, 0.08),
    hearthMat
  );
  hearth.position.set(0, 0.42, 0.725);
  steamerStation.add(hearth);
  const hearthLight = new THREE.PointLight(0xff7d3a, 3.2, 4.2, 1.7);
  hearthLight.position.set(0, 0.52, 1.12);
  steamerStation.add(hearthLight);
  for (const gx of [-0.3, 0, 0.3]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 6), darkWoodMat);
    bar.position.set(gx, 0.42, 0.765);
    steamerStation.add(bar);
  }

  // Cream subway-tile backsplash behind steamers
  const splash = new THREE.Mesh(new THREE.PlaneGeometry(3.68, 1.72), backsplashMat);
  splash.position.set(0, 1.98, -0.66);
  steamerStation.add(splash);

  const sTop = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.12, 1.56), darkWoodMat);
  sTop.position.y = 1.08;
  steamerStation.add(sTop);

  for (const px of [-1.72, 1.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.72, 0.14), darkWoodMat);
    post.position.set(px, 1.94, 0.55);
    steamerStation.add(post);
  }
  const hood = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.28, 1.45), darkWoodMat);
  hood.position.set(0, 2.86, 0.05);
  steamerStation.add(hood);

  // Sculpted pleated baozi buns via LatheGeometry
  const baoziPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.132, 0.05),
    new THREE.Vector2(0.10, 0.105),
    new THREE.Vector2(0.025, 0.132),
    new THREE.Vector2(0.0, 0.125),
  ];
  const baoziGeo = new THREE.LatheGeometry(baoziPts, 14);
  const baoziMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.65 });
  const collectibleBaoziMeshes: THREE.Object3D[] = [];

  for (const sx of [-0.95, 0, 0.95]) {
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 18), bambooMat);
    tier1.position.set(sx, 1.26, 0.1);
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 18), bambooMat);
    tier2.position.set(sx, 1.50, 0.1);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.028, 8, 22), darkWoodMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(sx, 1.62, 0.1);
    steamerStation.add(tier1, tier2, rim);

    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2;
      const bun = new THREE.Mesh(baoziGeo, baoziMat);
      bun.position.set(sx + Math.cos(ang) * 0.16, 1.56, 0.1 + Math.sin(ang) * 0.16);
      steamerStation.add(bun);
      if (sx === 0) collectibleBaoziMeshes.push(bun);
    }
  }

  // Leaning bamboo steamer lid beside the stacks
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 18), bambooMat);
  lid.position.set(1.52, 1.38, -0.15);
  lid.rotation.z = -1.12;
  lid.rotation.y = 0.25;
  steamerStation.add(lid);

  const baoziSignTex = tex.createSignTexture('包子', 'bāozi', { bg: '#7d1b22', w: 320, h: 120 });
  const baoziSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.64, 0.08),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({
        map: baoziSignTex,
        emissive: new THREE.Color(0x6e3f16),
        emissiveMap: baoziSignTex,
        emissiveIntensity: 0.44,
      }),
      goldMat,
    ]
  );
  baoziSign.position.set(0, 2.94, 0.78);
  steamerStation.add(baoziSign);

  const baoziBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.12, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  baoziBeacon.rotation.x = -Math.PI / 2;
  baoziBeacon.position.set(0, 0.032, 1.38);
  steamerStation.add(baoziBeacon);

  const steamCount = isSoftwareGl ? 14 : 26;
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = (Math.random() - 0.5) * 2.2;
    steamPos[i * 3 + 1] = 1.7 + Math.random() * 1.25;
    steamPos[i * 3 + 2] = (Math.random() - 0.5) * 0.45 + 0.1;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamPoints = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({
      color: 0xfff5e4,
      size: 0.19,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  steamerStation.add(steamPoints);
  tagInteractive(steamerStation, 'item-baozi');
  group.add(steamerStation);

  // ---- PANELED CHECKOUT COUNTER WITH BRASS GUARDS, REGISTER, ABACUS, TEAPOT & BAGS ----
  const counter = new THREE.Group();
  counter.position.set(0, 0, -2.4);
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.04, 1.12), darkWoodMat);
  cBody.position.y = 0.52;
  cBody.castShadow = true;
  cBody.receiveShadow = true;
  counter.add(cBody);

  // Mitered molding framing recessed vermilion panels with brass corner guards
  for (const cx of [-1.05, 0, 1.05]) {
    const molding = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.045), midWoodMat);
    molding.position.set(cx, 0.54, 0.56);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.64, 0.06), vermilionMat);
    panel.position.set(cx, 0.54, 0.57);
    counter.add(molding, panel);
  }
  for (const bx of [-1.72, 1.72]) {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.04, 0.06), goldMat);
    guard.position.set(bx, 0.52, 0.56);
    counter.add(guard);
  }

  const cTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.62, 0.10, 1.26),
    new THREE.MeshStandardMaterial({ color: 0x45403c, roughness: 0.34, metalness: 0.14 })
  );
  cTop.position.y = 1.08;
  counter.add(cTop);

  // Sculpted brass cash register with angled display & key slope
  const regGroup = new THREE.Group();
  regGroup.position.set(-1.02, 1.13, 0);
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.38), goldMat);
  regBase.position.y = 0.06;
  const regBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.28), darkWoodMat);
  regBody.position.set(0, 0.21, -0.02);
  const regScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.10, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x224640, emissive: new THREE.Color(0x3a6f62), emissiveIntensity: 0.35 })
  );
  regScreen.position.set(0, 0.36, -0.06);
  regGroup.add(regBase, regBody, regScreen);
  counter.add(regGroup);

  // Wooden abacus with brass bead rods
  const abacus = new THREE.Group();
  abacus.position.set(-0.24, 1.15, 0.28);
  abacus.rotation.y = 0.16;
  const abFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.24), midWoodMat);
  abacus.add(abFrame);
  for (let r = 0; r < 5; r++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.20, 6), goldMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(-0.14 + r * 0.07, 0.026, 0);
    abacus.add(rod);
  }
  counter.add(abacus);

  // Ceramic glazed teapot & small cup on right counter side
  const teapotPts = [
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.115, 0.08),
    new THREE.Vector2(0.095, 0.17),
    new THREE.Vector2(0.055, 0.21),
    new THREE.Vector2(0.022, 0.24),
  ];
  const teapot = new THREE.Mesh(
    new THREE.LatheGeometry(teapotPts, 14),
    new THREE.MeshStandardMaterial({ color: 0x6b3222, roughness: 0.26, metalness: 0.12 })
  );
  teapot.position.set(1.18, 1.13, 0.12);
  counter.add(teapot);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.032, 0.07, 10),
    new THREE.MeshStandardMaterial({ color: 0xf1e5cc, roughness: 0.24 })
  );
  cup.position.set(0.95, 1.165, 0.24);
  counter.add(cup);

  // Stacked crimson paper shopping bags with cord handles
  for (let b = 0; b < 3; b++) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), vermilionMat);
    bag.position.set(0.66 + b * 0.05, 1.27, -0.18 + b * 0.06);
    bag.rotation.y = b * 0.16;
    counter.add(bag);
  }
  group.add(counter);

  // Burlap rice sacks nestled near back-left corner
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xb19568, roughness: 0.94 });
  for (const [rx, rz, sc] of [
    [-2.45, -4.18, 1.0],
    [-2.88, -4.10, 0.85],
  ] as const) {
    const sackPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24 * sc, 0.02),
      new THREE.Vector2(0.28 * sc, 0.32 * sc),
      new THREE.Vector2(0.20 * sc, 0.62 * sc),
      new THREE.Vector2(0.10 * sc, 0.72 * sc),
    ];
    const sack = new THREE.Mesh(new THREE.LatheGeometry(sackPts, 12), sackMat);
    sack.position.set(rx, 0, rz);
    sack.castShadow = true;
    group.add(sack);
  }

  // Woven fresh produce baskets placed cleanly at shelf aisle ends (adds lively color & warmth)
  group.add(
    buildProduceBasket(0xd97328, -5.75, 1.25, bambooMat),
    buildProduceBasket(0x9e2c26, -6.38, 1.48, bambooMat),
    buildProduceBasket(0x52803e, 5.75, 1.25, bambooMat)
  );

  // ---- WALKABLE LABELED AISLE SHELVES ----
  const productMats = [
    new THREE.MeshStandardMaterial({ map: tex.productBoxTex('#1e423e', '#d5a34a', '茶', 'chá'), roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ map: tex.productBoxTex('#7d2126', '#e5c17b', '米', 'mǐ'), roughness: 0.58 }),
    new THREE.MeshStandardMaterial({ map: tex.productBoxTex('#2f4c5e', '#d5a34a', '面', 'miàn'), roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ map: tex.productBoxTex('#6e4826', '#e5c17b', '油', 'yóu'), roughness: 0.45 }),
  ];

  const leftShelf = buildAisleShelf(3.75, midWoodMat, darkWoodMat, goldMat, productMats, 1);
  leftShelf.position.set(-3.45, 0, 1.28);
  group.add(leftShelf);

  const rightShelf = buildAisleShelf(3.75, midWoodMat, darkWoodMat, goldMat, productMats, 4);
  rightShelf.position.set(3.45, 0, 1.28);
  const snackSignTex = tex.createSignTexture('东西', 'dōngxi', { bg: '#203d39', w: 256, h: 110 });
  const snackSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.45, 0.06),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({ map: snackSignTex, roughness: 0.48 }),
      new THREE.MeshStandardMaterial({ map: snackSignTex, roughness: 0.48 }),
    ]
  );
  snackSign.position.set(0, 2.02, 0);
  rightShelf.add(snackSign);
  const snacksBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.74, 0.94, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  snacksBeacon.rotation.x = -Math.PI / 2;
  snacksBeacon.position.set(0, 0.028, 0.85);
  rightShelf.add(snacksBeacon);
  tagInteractive(rightShelf, 'item-snacks');
  group.add(rightShelf);

  // ---- FALLEN WOODEN SHOP SIGN (interactive puzzle prop) ----
  const signGroup = new THREE.Group();
  signGroup.position.set(-3.4, 0, 2.08);
  const signTex = tex.createSignTexture('木牌', 'mùpái', { bg: '#68221c', w: 256, h: 110 });
  const fallenSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.48, 0.08),
    [
      goldMat,
      goldMat,
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 }),
      goldMat,
    ]
  );
  fallenSign.position.y = 0.24;
  fallenSign.rotation.x = -0.58;
  fallenSign.rotation.z = 0.18;
  fallenSign.castShadow = true;
  signGroup.add(fallenSign);

  const signBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.84, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe5c17b,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  signBeacon.rotation.x = -Math.PI / 2;
  signBeacon.position.y = 0.028;
  signGroup.add(signBeacon);
  tagInteractive(signGroup, 'prop-sign');
  group.add(signGroup);

  // ---- AUNTIE CHEN 3D NPC (bespoke 'warm' silhouette + quilted fabric + 512px mature face) ----
  const auntieFace = tex.createFaceTexture({
    skinHex: '#e7be9c',
    cheekHex: 'rgba(206,118,98,0.26)',
    browHex: '#332c29',
    eyeHex: '#281d18',
    lipHex: '#a3564c',
    mature: true,
    feminine: true,
    smile: 1.32,
  });
  const auntieCoat = tex.fabricTex('#355b56', { pattern: 'quilted', repeatX: 2, repeatY: 2 });
  const auntieRig = buildCharacterRig(
    {
      buildType: 'warm',
      scale: 0.94,
      coatColor: 0x355b56,
      coatTex: auntieCoat.map,
      coatBump: auntieCoat.bumpMap,
      trimColor: 0xdcb874,
      trouserColor: 0x1e2529,
      skinColor: 0xe7be9c,
      hairColor: 0x262120,
      shoeColor: 0x1c1715,
      faceTex: auntieFace,
      apronTex: tex.apronFabric('#efe3cb'),
      hairStyle: 'bun-low',
      hasApron: true,
      jadeAccent: true,
    },
    contactShadowTex
  );
  auntieRig.root.position.set(0, 0, -3.45);
  const auntieTag = createNameplateSprite('陈阿姨', 'Chén āyí');
  auntieTag.position.y = 2.18;
  auntieRig.root.add(auntieTag);
  tagInteractive(auntieRig.root, 'npc-auntie');
  group.add(auntieRig.root);

  return {
    group,
    auntieRig,
    milkBeacon,
    baoziBeacon,
    exitBeacon,
    update: (dt, elapsed, playerX, playerZ, state) => {
      const distToAuntie = Math.hypot(playerX - 0, playerZ - -2.0);
      const targetYaw = distToAuntie < 5.6 ? Math.atan2(playerX - 0, playerZ - -3.45) : 0;
      const diff = Math.atan2(
        Math.sin(targetYaw - auntieRig.root.rotation.y),
        Math.cos(targetYaw - auntieRig.root.rotation.y)
      );
      auntieRig.root.rotation.y += diff * Math.min(1, dt * 4.5);
      animateCharacterRig(auntieRig, dt, 0, elapsed, distToAuntie < 3.4, 'shopkeeper');

      const sArr = steamGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        sArr[i * 3] += Math.sin(elapsed * 1.45 + i * 0.85) * 0.13 * dt;
        sArr[i * 3 + 1] += dt * 0.40;
        if (sArr[i * 3 + 1] > 2.95) {
          sArr[i * 3] = -1.1 + ((i * 0.29) % 2.2);
          sArr[i * 3 + 1] = 1.7;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      const dArr = dustGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        dArr[i * 3] += Math.sin(elapsed * 0.55 + i) * 0.03 * dt;
        dArr[i * 3 + 1] += dt * (0.09 + (i % 3) * 0.03);
        if (dArr[i * 3 + 1] > 4.2) dArr[i * 3 + 1] = 0.55;
      }
      dustGeo.attributes.position.needsUpdate = true;

      // Living hearth ember flicker & gentle chiller glow pulse
      hearthMat.emissiveIntensity = 0.52 + Math.sin(elapsed * 4.4) * 0.15 + Math.cos(elapsed * 10.2) * 0.06;
      hearthLight.intensity = 3.1 + Math.sin(elapsed * 5.2) * 0.55;
      coolerLight.intensity =
        state.talkedToAuntie && !state.collectedMilk
          ? 7.6 + Math.sin(elapsed * 2.8) * 0.8
          : 6.4;

      collectibleMilkMeshes.forEach((m) => {
        m.visible = !state.collectedMilk;
      });
      collectibleBaoziMeshes.forEach((m) => {
        m.visible = !state.collectedBaozi;
      });

      if (state.arrangedSign) {
        fallenSign.rotation.x = THREE.MathUtils.damp(fallenSign.rotation.x, 0, 5, dt);
        fallenSign.rotation.z = THREE.MathUtils.damp(fallenSign.rotation.z, 0, 5, dt);
        fallenSign.position.y = THREE.MathUtils.damp(fallenSign.position.y, 0.34, 5, dt);
      }

      const nearId = state.nearEntityId ?? null;
      const milkMat = milkBeacon.material as THREE.MeshBasicMaterial;
      const milkTarget =
        nearId === 'item-milk' && !state.collectedMilk
          ? 0.74
          : state.talkedToAuntie && !state.collectedMilk
          ? 0.42 + 0.28 * Math.sin(elapsed * 3.6)
          : state.collectedMilk
          ? 0.0
          : 0.18;
      milkMat.opacity = THREE.MathUtils.damp(milkMat.opacity, milkTarget, 9, dt);

      const baoziMatB = baoziBeacon.material as THREE.MeshBasicMaterial;
      const baoziTarget =
        nearId === 'item-baozi' && !state.collectedBaozi
          ? 0.74
          : state.talkedToAuntie && !state.collectedBaozi
          ? 0.42 + 0.28 * Math.sin(elapsed * 3.6)
          : state.collectedBaozi
          ? 0.0
          : 0.18;
      baoziMatB.opacity = THREE.MathUtils.damp(baoziMatB.opacity, baoziTarget, 9, dt);

      const exitMat = exitBeacon.material as THREE.MeshBasicMaterial;
      const exitTarget =
        nearId === 'door-exit'
          ? 0.72
          : state.collectedMilk && state.collectedBaozi
          ? 0.42 + 0.28 * Math.sin(elapsed * 3.4)
          : 0.16;
      exitMat.opacity = THREE.MathUtils.damp(exitMat.opacity, exitTarget, 9, dt);

      const signMat = signBeacon.material as THREE.MeshBasicMaterial;
      signMat.opacity = THREE.MathUtils.damp(
        signMat.opacity,
        nearId === 'prop-sign' ? 0.46 : !state.arrangedSign ? 0.14 : 0.0,
        9,
        dt
      );

      const snacksMat = snacksBeacon.material as THREE.MeshBasicMaterial;
      snacksMat.opacity = THREE.MathUtils.damp(
        snacksMat.opacity,
        nearId === 'item-snacks' ? 0.46 : 0.0,
        9,
        dt
      );
    },
  };
}

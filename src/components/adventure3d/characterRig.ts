import * as THREE from 'three';

export interface CharacterPalette {
  buildType?: 'athletic' | 'slender' | 'scholar' | 'warm' | 'townsfolk';
  coatColor: number;
  innerColor?: number;
  trimColor: number;
  trouserColor: number;
  skinColor: number;
  hairColor: number;
  shoeColor: number;
  faceTex?: THREE.Texture;
  coatTex?: THREE.Texture;
  coatBump?: THREE.Texture;
  skirtTex?: THREE.Texture;
  skirtBump?: THREE.Texture;
  apronTex?: THREE.Texture;
  scale?: number;
  hasSatchel?: boolean;
  hasApron?: boolean;
  apronColor?: number;
  hairStyle?: 'traveler' | 'bun-high' | 'bun-low' | 'scholar' | 'short';
  scholarRobe?: boolean;
  skirtColor?: number;
  hasGlasses?: boolean;
  hasFan?: boolean;
  hasBeard3D?: boolean;
  beardColor?: number;
  hasBambooHat?: boolean;
  scarfColor?: number;
  jadeAccent?: boolean;
}

export type CharacterIdleBehavior = 'default' | 'scholar' | 'shopkeeper' | 'casual' | 'vendor';

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfTail?: THREE.Group;
  walkPhase: number;
  walkBlend: number;
  waveBlend: number;
  shadowDisc: THREE.Mesh;
}

/** Sculpted stylized hand with flat palm, tapered fingers, and thumb (no ball-on-a-stick). */
function buildSculptedHand(skinMat: THREE.Material, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.052), skinMat);
  palm.position.set(0, -0.025, 0.004);
  g.add(palm);

  // Tapered soft finger block slightly curled inward
  const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.058, 0.048), skinMat);
  fingers.position.set(side * -0.006, -0.072, 0.01);
  fingers.rotation.z = side * 0.14;
  fingers.rotation.x = 0.18;
  g.add(fingers);

  // Thumb angled forward
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.028, 4, 6), skinMat);
  thumb.position.set(side * -0.012, -0.026, 0.034);
  thumb.rotation.x = 0.55;
  thumb.rotation.z = side * -0.22;
  g.add(thumb);

  return g;
}

/** Sculpted tapered head/jawline via LatheGeometry (eliminates doll-sphere silhouette). */
function buildHeadGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.00, -0.148),
    new THREE.Vector2(0.052, -0.136),
    new THREE.Vector2(0.094, -0.102),
    new THREE.Vector2(0.118, -0.042),
    new THREE.Vector2(0.132, 0.022),
    new THREE.Vector2(0.134, 0.088),
    new THREE.Vector2(0.118, 0.138),
    new THREE.Vector2(0.072, 0.168),
    new THREE.Vector2(0.00, 0.178),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/** Sculpted lock/strand of hair tapering smoothly along a curved path. */
function buildHairStrand(
  points: THREE.Vector3[],
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 12, radius, 7, false);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

/**
 * Builds a refined, natural-proportion (~1:5.8 head-to-body) stylized 3D adventure character
 * pivoted flush at y = 0. Each archetype has a distinct torso/shoulder/hip silhouette,
 * tailored woven fabrics, sculpted 3D facial planes, and expressive multi-part hair.
 */
export function buildCharacterRig(
  palette: CharacterPalette,
  contactShadowTex?: THREE.Texture
): ArticulatedCharacterRig {
  const root = new THREE.Group();
  const s = palette.scale ?? 1.0;
  const build = palette.buildType ?? (palette.scholarRobe ? 'scholar' : palette.skirtColor ? 'slender' : palette.hasApron ? 'warm' : 'athletic');

  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);

  // Soft ground contact shadow directly beneath feet
  const shadowGeo = new THREE.PlaneGeometry(1.06 * s, 1.06 * s);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex ?? null,
    color: 0x000000,
    transparent: true,
    opacity: contactShadowTex ? 0.56 : 0.30,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.014;
  root.add(shadowDisc);

  // Build archetype-specific proportions
  const isSlender = build === 'slender';
  const isScholar = build === 'scholar';
  const isWarm = build === 'warm';

  const shoulderW = isSlender ? 0.215 : isWarm ? 0.238 : isScholar ? 0.236 : 0.242;
  const waistW = isSlender ? 0.132 : isWarm ? 0.194 : isScholar ? 0.175 : 0.156;
  const hipW = isSlender ? 0.178 : isWarm ? 0.215 : isScholar ? 0.186 : 0.172;
  const hipY = isSlender ? 0.84 : isScholar ? 0.86 : 0.82;
  const neckBaseY = isScholar ? 1.50 : isSlender ? 1.44 : isWarm ? 1.40 : 1.47;

  // Tailored fabrics (separate roughness/sheen between coat, trim, inner shirt, leather & skin)
  const coatMat = new THREE.MeshStandardMaterial({
    map: palette.coatTex ?? null,
    bumpMap: palette.coatBump ?? null,
    bumpScale: palette.coatBump ? 0.025 : 0,
    color: palette.coatTex ? 0xffffff : palette.coatColor,
    roughness: isScholar ? 0.62 : isSlender ? 0.56 : 0.82,
    metalness: isScholar || isSlender ? 0.10 : 0.03,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: palette.innerColor ?? 0xece3cf,
    roughness: 0.86,
    metalness: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.trimColor,
    roughness: 0.34,
    metalness: 0.42,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: palette.trouserColor,
    roughness: 0.88,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: palette.skinColor,
    roughness: 0.54,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: palette.hairColor,
    roughness: 0.42,
    metalness: 0.16,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: palette.shoeColor,
    roughness: 0.50,
    metalness: 0.10,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xd9cdb6,
    roughness: 0.86,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd5a34a,
    roughness: 0.24,
    metalness: 0.88,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x62391d,
    roughness: 0.52,
    metalness: 0.08,
  });

  // ---- SCULPTED LEGS & TAILORED BOOTS / CLOTH SHOES ----
  const calfR = isSlender ? 0.048 : isWarm ? 0.062 : 0.056;
  const thighR = isSlender ? 0.072 : isWarm ? 0.090 : 0.082;
  const legProfile = [
    new THREE.Vector2(calfR * 0.84, -0.71),
    new THREE.Vector2(calfR, -0.52),
    new THREE.Vector2(calfR * 1.18, -0.34), // subtle calf contour
    new THREE.Vector2(thighR * 0.90, -0.18), // knee taper
    new THREE.Vector2(thighR, 0.0),
  ];
  const legGeo = new THREE.LatheGeometry(legProfile, 16);

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const hip = new THREE.Group();
    const legSpread = isSlender ? 0.092 : isWarm ? 0.112 : 0.104;
    hip.position.set(side * legSpread, hipY, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(thighR * 0.98, 12, 10), trouserMat);
    hip.add(hipCap);

    const legMesh = new THREE.Mesh(legGeo, trouserMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    hip.add(legMesh);

    // Boot cuff / traditional ankle wrap
    if (!palette.scholarRobe && !palette.skirtColor) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(calfR * 1.08, calfR * 0.96, 0.11, 14),
        isWarm ? trouserMat : leatherMat
      );
      cuff.position.y = -0.66;
      hip.add(cuff);
    }

    // Tailored cloth shoe / explorer boot with flat sole & slightly upturned toe
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -hipY + 0.052, 0.042);

    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(isSlender ? 0.046 : 0.054, 0.095, 6, 12),
      shoeMat
    );
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(0.95, 1.0, 0.72);
    upper.position.y = 0.012;
    upper.castShadow = true;
    shoeGroup.add(upper);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(isSlender ? 0.09 : 0.106, 0.024, 0.195),
      soleMat
    );
    sole.position.set(0, -0.028, 0.002);
    shoeGroup.add(sole);

    // Heel block for crisp grounded stance
    const heel = new THREE.Mesh(
      new THREE.BoxGeometry(isSlender ? 0.088 : 0.102, 0.032, 0.068),
      soleMat
    );
    heel.position.set(0, -0.022, -0.064);
    shoeGroup.add(heel);

    hip.add(shoeGroup);
    return hip;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // ---- ARCHETYPE-SPECIFIC TORSO (smooth shoulder slope + defined waist) ----
  const torsoH = neckBaseY - hipY;
  const torsoProfile = [
    new THREE.Vector2(hipW, -0.02),
    new THREE.Vector2(waistW, torsoH * 0.24),
    new THREE.Vector2(waistW * 1.08, torsoH * 0.44),
    new THREE.Vector2(shoulderW * 0.90, torsoH * 0.68),
    new THREE.Vector2(shoulderW * 0.92, torsoH * 0.80),
    new THREE.Vector2(shoulderW * 0.64, torsoH * 0.92), // natural sloped trapezius
    new THREE.Vector2(0.082, torsoH * 1.01),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 24), coatMat);
  torso.position.y = hipY;
  torso.scale.set(1.04, 1.0, isSlender ? 0.72 : 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // ---- DISTINCT GARMENT SILHOUETTES ----
  if (palette.scholarRobe) {
    // Mr. Lin: full-length silk changshan robe with subtle split side panels & cream under-robe trim
    const robePts = [
      new THREE.Vector2(0.285, 0.0),
      new THREE.Vector2(0.268, 0.24),
      new THREE.Vector2(0.232, 0.50),
      new THREE.Vector2(0.194, 0.72),
      new THREE.Vector2(hipW * 1.02, 0.80),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(robePts, 24), coatMat);
    robe.position.y = 0.13;
    robe.scale.set(1.04, 1, 0.80);
    robe.castShadow = true;
    robe.receiveShadow = true;
    body.add(robe);

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.014, 6, 30), trimMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.04, 0.80, 1);
    hemTrim.position.y = 0.136;
    body.add(hemTrim);

    // Subtle cream inner collar peeking out at neck
    const innerCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.092, 0.07, 16),
      innerMat
    );
    innerCollar.position.y = neckBaseY + 0.025;
    body.add(innerCollar);

    // Draped scholarly silk stole over shoulders
    const stole = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.028, 8, 22),
      trimMat
    );
    stole.rotation.x = Math.PI / 2 + 0.18;
    stole.scale.set(1.08, 0.72, 1);
    stole.position.y = neckBaseY - 0.12;
    body.add(stole);
  } else if (palette.skirtColor) {
    // Li Min: high-waisted pleated mamianqun skirt with flat front apron panel
    const skirtMat = new THREE.MeshStandardMaterial({
      map: palette.skirtTex ?? null,
      bumpMap: palette.skirtBump ?? null,
      bumpScale: palette.skirtBump ? 0.045 : 0,
      color: palette.skirtTex ? 0xffffff : palette.skirtColor,
      roughness: 0.74,
      metalness: 0.08,
    });
    const skirtPts = [
      new THREE.Vector2(0.325, 0.0),
      new THREE.Vector2(0.295, 0.18),
      new THREE.Vector2(0.252, 0.42),
      new THREE.Vector2(0.205, 0.62),
      new THREE.Vector2(waistW * 1.12, 0.72),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 28), skirtMat);
    skirt.position.y = 0.24;
    skirt.scale.set(1.04, 1, 0.84);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    body.add(skirt);

    // Raised gold-bordered front panel (裙门) on mamianqun
    const panelShape = new THREE.BoxGeometry(0.16, 0.68, 0.032);
    const frontPanel = new THREE.Mesh(panelShape, skirtMat);
    frontPanel.position.set(0, 0.59, 0.22);
    frontPanel.rotation.x = -0.14;
    body.add(frontPanel);

    const panelBorder = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.048, 0.038), trimMat);
    panelBorder.position.set(0, 0.27, 0.268);
    body.add(panelBorder);

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.013, 6, 32), trimMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.04, 0.84, 1);
    hemTrim.position.y = 0.248;
    body.add(hemTrim);

    // Cream silk shawl collar on cropped crimson Mandarin jacket
    const shawlCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.030, 8, 22),
      innerMat
    );
    shawlCollar.rotation.x = Math.PI / 2 + 0.14;
    shawlCollar.scale.set(1.08, 0.82, 1);
    shawlCollar.position.y = neckBaseY - 0.04;
    body.add(shawlCollar);
  } else {
    // Traveler / Auntie Chen / Townsfolk: flared layered coat peplum over inner tunic hem
    const peplumLen = isWarm ? 0.26 : 0.30;
    const peplumPts = [
      new THREE.Vector2(hipW * 1.32, 0.0),
      new THREE.Vector2(hipW * 1.18, peplumLen * 0.5),
      new THREE.Vector2(hipW * 1.02, peplumLen),
    ];
    const peplum = new THREE.Mesh(new THREE.LatheGeometry(peplumPts, 20), coatMat);
    peplum.position.y = hipY - peplumLen + 0.11;
    peplum.scale.set(1.05, 1, 0.80);
    peplum.castShadow = true;
    body.add(peplum);

    // Contrasting inner tunic edge peeking slightly under coat tail
    const underHem = new THREE.Mesh(
      new THREE.CylinderGeometry(hipW * 1.24, hipW * 1.30, 0.06, 18),
      innerMat
    );
    underHem.scale.set(1.04, 1, 0.78);
    underHem.position.y = hipY - peplumLen + 0.085;
    body.add(underHem);

    const coatHem = new THREE.Mesh(new THREE.TorusGeometry(hipW * 1.31, 0.011, 6, 26), trimMat);
    coatHem.rotation.x = Math.PI / 2;
    coatHem.scale.set(1.05, 0.80, 1);
    coatHem.position.y = hipY - peplumLen + 0.115;
    body.add(coatHem);

    // Layered chest panel on Traveler for richer explorer silhouette
    if (build === 'athletic') {
      const vestMat = new THREE.MeshStandardMaterial({
        color: 0x293b39,
        roughness: 0.78,
      });
      const vest = new THREE.Mesh(
        new THREE.CylinderGeometry(shoulderW * 0.82, waistW * 1.06, torsoH * 0.62, 16),
        vestMat
      );
      vest.scale.set(1.0, 1, 0.80);
      vest.position.set(0, hipY + torsoH * 0.48, 0.008);
      body.add(vest);
    }
  }

  // Waist sash belt with sculpted knot & optional jade pendant
  const belt = new THREE.Mesh(new THREE.TorusGeometry(waistW * 1.06, 0.028, 10, 26), palette.hasSatchel ? leatherMat : trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.82, 1);
  belt.position.y = hipY + torsoH * 0.22;
  body.add(belt);

  // Brass buckle or traditional cloth knot
  if (palette.hasSatchel) {
    const bkl = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.026), brassMat);
    bkl.position.set(0, hipY + torsoH * 0.22, waistW * 0.90);
    body.add(bkl);

    // Small leather compass pouch on right hip
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.11, 0.068), leatherMat);
    pouch.position.set(hipW * 0.98, hipY + 0.02, 0.05);
    pouch.rotation.z = -0.14;
    body.add(pouch);
  } else {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), trimMat);
    knot.position.set(0.036, hipY + torsoH * 0.21, waistW * 0.88);
    body.add(knot);
  }

  if (palette.jadeAccent) {
    const jadeMat = new THREE.MeshStandardMaterial({
      color: 0x3b8c74,
      roughness: 0.22,
      metalness: 0.16,
    });
    const jade = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.009, 8, 18), jadeMat);
    jade.position.set(-0.072, hipY + 0.035, waistW * 0.88 + 0.02);
    body.add(jade);
    const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.015, 0.105, 6), trimMat);
    drop.position.set(-0.072, hipY - 0.045, waistW * 0.88 + 0.02);
    body.add(drop);
  }

  // Overlapping Mandarin standing collar & diagonal frog buttons
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.102, 0.068, 18), trimMat);
  collar.position.y = neckBaseY - 0.015;
  body.add(collar);

  const frogPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.024, torsoH * 0.60, 0.020), trimMat);
  frogPlacket.position.set(0.038, hipY + torsoH * 0.64, hipW * 0.72);
  frogPlacket.rotation.z = -0.12;
  body.add(frogPlacket);
  for (let i = 0; i < 3; i++) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.018), brassMat);
    clasp.position.set(0.052 - i * 0.016, neckBaseY - 0.14 - i * 0.095, hipW * 0.74 + 0.01);
    body.add(clasp);
  }

  // Draped scarf with twin asymmetric tails (Traveler & Li Min)
  let scarfTail: THREE.Group | undefined;
  if (palette.scarfColor) {
    const scarfMat = new THREE.MeshStandardMaterial({
      color: palette.scarfColor,
      roughness: 0.76,
    });
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.038, 10, 24), scarfMat);
    scarfCollar.rotation.x = Math.PI / 2 + 0.10;
    scarfCollar.scale.set(1.06, 0.86, 1);
    scarfCollar.position.y = neckBaseY - 0.035;
    body.add(scarfCollar);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0.068, neckBaseY - 0.06, -0.11);
    const tail1 = buildHairStrand(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.04, -0.14, -0.05),
        new THREE.Vector3(0.025, -0.32, -0.09),
        new THREE.Vector3(-0.02, -0.45, -0.11),
      ],
      0.032,
      scarfMat
    );
    tail1.scale.set(1.45, 1, 0.42);
    const tail2 = buildHairStrand(
      [
        new THREE.Vector3(-0.03, 0, 0.01),
        new THREE.Vector3(-0.05, -0.13, -0.04),
        new THREE.Vector3(-0.06, -0.26, -0.07),
      ],
      0.026,
      scarfMat
    );
    tail2.scale.set(1.3, 1, 0.4);
    tailGroup.add(tail1, tail2);
    body.add(tailGroup);
    scarfTail = tailGroup;
  }

  // Structured leather travel satchel with flap, strap & brass buckle (Player)
  if (palette.hasSatchel) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.017, 8, 28), leatherMat);
    strap.position.set(0, hipY + torsoH * 0.56, 0);
    strap.rotation.y = Math.PI / 2;
    strap.rotation.x = 0.58;
    strap.scale.set(0.84, 1.08, 1);
    body.add(strap);

    const bagGroup = new THREE.Group();
    bagGroup.position.set(-hipW * 1.28, hipY + 0.08, -0.02);
    bagGroup.rotation.z = 0.09;

    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.215, 0.265), leatherMat);
    bagBody.castShadow = true;
    bagGroup.add(bagBody);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.10, 0.275), leatherMat);
    flap.position.set(-0.012, 0.062, 0);
    flap.rotation.z = 0.1;
    bagGroup.add(flap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.052), brassMat);
    buckle.position.set(-0.074, 0.01, 0);
    bagGroup.add(buckle);

    body.add(bagGroup);
  }

  // Full tailored stitched apron with bib, neck strap, back bow & tucked towel (Auntie Chen)
  if (palette.hasApron) {
    const apronMat = new THREE.MeshStandardMaterial({
      map: palette.apronTex ?? null,
      color: palette.apronTex ? 0xffffff : palette.apronColor ?? 0xf0e5ce,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.028), apronMat);
    bib.position.set(0, hipY + torsoH * 0.52, hipW * 0.72);
    body.add(bib);

    // Apron neck strap looping over shoulders
    const neckLoop = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 6, 18, Math.PI), apronMat);
    neckLoop.rotation.x = Math.PI / 2;
    neckLoop.position.set(0, neckBaseY - 0.06, 0.02);
    body.add(neckLoop);

    // Wrapped lower apron skirt
    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(waistW * 1.08, hipW * 1.24, 0.52, 18, 1, true, -1.05, 2.1),
      apronMat
    );
    lower.position.set(0, hipY - 0.08, 0.015);
    lower.scale.set(1.06, 1, 0.84);
    body.add(lower);

    // Rear bow tie on apron waist
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.032), apronMat);
    bow.position.set(0, hipY + torsoH * 0.22, -waistW * 0.88);
    body.add(bow);

    // Small crimson folded hand towel tucked into waist tie
    const towel = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.20, 0.034),
      new THREE.MeshStandardMaterial({ color: 0x992a2d, roughness: 0.9 })
    );
    towel.position.set(0.16, hipY + 0.04, 0.14);
    towel.rotation.z = -0.15;
    body.add(towel);
  }

  // ---- CONNECTED ARMS (shoulder cap + upper sleeve + elbow + forearm/bell sleeve + sculpted hand) ----
  const upperLen = 0.24;
  const foreLen = 0.22;
  const makeArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderW * 0.98), neckBaseY - 0.11, 0);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(isSlender ? 0.060 : 0.070, 12, 10), coatMat);
    cap.castShadow = true;
    shoulder.add(cap);

    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(
        isSlender ? 0.056 : 0.066,
        isSlender ? 0.050 : 0.060,
        upperLen,
        12
      ),
      coatMat
    );
    upperSleeve.position.y = -upperLen * 0.5;
    upperSleeve.castShadow = true;
    shoulder.add(upperSleeve);

    // Slight natural forward elbow bend
    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    elbow.rotation.x = -0.14;
    shoulder.add(elbow);

    // Forearm silhouette varies by archetype!
    const foreBottomR = isSlender
      ? 0.078 // graceful bell sleeve
      : isScholar
      ? 0.086 // wide scholarly drape sleeve
      : isWarm
      ? 0.044 // rolled sleeves showing bare forearm
      : 0.052;
    const foreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        isSlender ? 0.050 : 0.060,
        foreBottomR,
        foreLen,
        14
      ),
      isWarm ? skinMat : coatMat
    );
    foreMesh.position.y = -foreLen * 0.5;
    foreMesh.castShadow = true;
    elbow.add(foreMesh);

    // Cuff band (rolled sleeve cuff for Auntie Chen, silk trim for Li Min / Mr. Lin, leather bracer for Traveler)
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(isWarm ? 0.058 : foreBottomR * 0.96, 0.013, 8, 16),
      build === 'athletic' ? leatherMat : trimMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = isWarm ? -0.02 : -foreLen + 0.01;
    elbow.add(cuff);

    const hand = buildSculptedHand(skinMat, side);
    hand.position.y = -foreLen;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArmRig = makeArm(-1);
  const rightArmRig = makeArm(1);
  const leftArm = leftArmRig.shoulder;
  const rightArm = rightArmRig.shoulder;
  const leftElbow = leftArmRig.elbow;
  const rightElbow = rightArmRig.elbow;

  // Folded ribbed bamboo fan held naturally in Mr. Lin's hand
  if (palette.hasFan) {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, -0.25, 0.085);
    fanGroup.rotation.x = 0.36;
    fanGroup.rotation.z = -0.14;
    const fanRibMat = new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.52 });
    const fanPaperMat = new THREE.MeshStandardMaterial({ color: 0xf1e5cc, roughness: 0.85, side: THREE.DoubleSide });
    const fanStick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.28), fanRibMat);
    fanGroup.add(fanStick);
    const fanEdge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.006, 0.20), fanPaperMat);
    fanEdge.position.set(0.018, 0.006, 0.04);
    fanEdge.rotation.y = 0.18;
    fanGroup.add(fanEdge);
    const fanTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 0.095, 6), trimMat);
    fanTassel.position.set(0, -0.048, -0.14);
    fanGroup.add(fanTassel);
    rightElbow.add(fanGroup);
  }

  body.add(leftArm, rightArm);

  // ---- SCULPTED HEAD (~1:5.8 NATURAL RATIO), 3D NOSE BRIDGE, PAINTED 512px FACE & HAIR ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, neckBaseY + 0.01, 0);
  body.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isSlender ? 0.048 : 0.056, isSlender ? 0.062 : 0.070, 0.125, 14),
    skinMat
  );
  neck.position.y = 0.032;
  headGroup.add(neck);

  // Tapered oval head with sculpted jaw & chin
  const headGeo = buildHeadGeometry();
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.205;
  head.scale.set(isWarm ? 1.02 : 0.96, 1.02, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle sculpted 3D nose bridge (gives realistic silhouette in profile & 3/4 view!)
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.048, 6),
    skinMat
  );
  nose.rotation.x = Math.PI * 0.44;
  nose.scale.set(0.75, 1.0, 0.85);
  nose.position.set(0, 0.186, 0.132);
  headGroup.add(nose);

  // Contoured ears on sides
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    ear.scale.set(0.42, 0.98, 0.72);
    ear.position.set(side * (isWarm ? 0.134 : 0.126), 0.195, -0.008);
    headGroup.add(ear);
  }

  // Tightly fitted front curved face patch mapped with 512px painted texture
  if (palette.faceTex) {
    const facePatch = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.136,
        22,
        18,
        Math.PI * 0.29,
        Math.PI * 0.42,
        Math.PI * 0.28,
        Math.PI * 0.48
      ),
      new THREE.MeshStandardMaterial({
        map: palette.faceTex,
        roughness: 0.50,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    facePatch.position.set(0, 0.205, 0.002);
    facePatch.scale.set(isWarm ? 1.02 : 0.96, 1.02, 0.98);
    headGroup.add(facePatch);
  }

  // 3D sculpted mustache & tapered goatee for Mr. Lin
  if (palette.hasBeard3D) {
    const beardMat = new THREE.MeshStandardMaterial({
      color: palette.beardColor ?? 0x45413d,
      roughness: 0.65,
    });
    const goatee = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.095, 8),
      beardMat
    );
    goatee.rotation.x = Math.PI - 0.18;
    goatee.scale.set(0.95, 1, 0.55);
    goatee.position.set(0, 0.055, 0.098);
    headGroup.add(goatee);
  }

  // Round brass spectacles WITH thin temple arms extending to ears
  if (palette.hasGlasses) {
    for (const ex of [-0.044, 0.044]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0038, 6, 18), brassMat);
      rim.position.set(ex, 0.212, 0.134);
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0045, 0.0045), brassMat);
    bridge.position.set(0, 0.214, 0.136);
    headGroup.add(bridge);
    for (const side of [-1, 1]) {
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.12), brassMat);
      temple.position.set(side * 0.074, 0.212, 0.075);
      temple.rotation.y = side * 0.34;
      headGroup.add(temple);
    }
  }

  // ---- LAYERED MULTI-PART HAIRSTYLES (no flat bowl spheres!) ----
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairBase.position.set(0, 0.222, -0.012);
  hairBase.rotation.x = -0.26;
  hairBase.scale.set(isWarm ? 1.04 : 0.99, 1.08, 1.04);
  hairBase.castShadow = true;
  headGroup.add(hairBase);

  // Back nape hair mass curving snugly against skull
  const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.08, 8, 14), hairMat);
  backHair.scale.set(1.12, 1.0, 0.70);
  backHair.position.set(0, 0.165, -0.082);
  backHair.castShadow = true;
  headGroup.add(backHair);

  const style = palette.hairStyle ?? 'short';

  if (style === 'traveler') {
    // Wind-swept sculpted front locks + ear side strands + short tied half-ponytail
    headGroup.add(
      buildHairStrand(
        [new THREE.Vector3(-0.02, 0.34, 0.08), new THREE.Vector3(-0.08, 0.29, 0.12), new THREE.Vector3(-0.11, 0.23, 0.095)],
        0.028,
        hairMat
      ),
      buildHairStrand(
        [new THREE.Vector3(0.03, 0.34, 0.08), new THREE.Vector3(0.09, 0.29, 0.12), new THREE.Vector3(0.11, 0.24, 0.09)],
        0.025,
        hairMat
      ),
      buildHairStrand(
        [new THREE.Vector3(0, 0.34, 0.085), new THREE.Vector3(-0.03, 0.285, 0.132)],
        0.022,
        hairMat
      ),
      buildHairStrand(
        [new THREE.Vector3(0, 0.24, -0.14), new THREE.Vector3(0, 0.14, -0.18), new THREE.Vector3(0.02, 0.04, -0.16)],
        0.034,
        hairMat
      )
    );
    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 14), trimMat);
    hairTie.position.set(0, 0.22, -0.145);
    hairTie.rotation.x = 0.7;
    headGroup.add(hairTie);
  } else if (style === 'bun-high') {
    // Li Min: sculpted high braided chignon bun + twin gold hairpins + delicate cheek-framing locks
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), hairMat);
    bun.position.set(0, 0.355, -0.095);
    bun.scale.set(1.08, 0.92, 1.0);
    bun.castShadow = true;
    headGroup.add(bun);

    const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 20), brassMat);
    bunBand.position.set(0, 0.33, -0.085);
    bunBand.rotation.x = 0.72;
    headGroup.add(bunBand);

    const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.25, 6), brassMat);
    pin1.rotation.z = Math.PI / 2 - 0.20;
    pin1.position.set(0.01, 0.36, -0.095);
    headGroup.add(pin1);

    const pinPearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.2, metalness: 0.2 })
    );
    pinPearl.position.set(-0.12, 0.382, -0.095);
    headGroup.add(pinPearl);

    for (const side of [-1, 1]) {
      headGroup.add(
        buildHairStrand(
          [
            new THREE.Vector3(side * 0.025, 0.335, 0.09),
            new THREE.Vector3(side * 0.095, 0.285, 0.115),
            new THREE.Vector3(side * 0.118, 0.18, 0.085),
            new THREE.Vector3(side * 0.11, 0.08, 0.065),
          ],
          0.020,
          hairMat
        )
      );
    }
  } else if (style === 'bun-low') {
    // Auntie Chen: neat low chignon bun + carved jade hairpin + soft parted bangs
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
    bun.position.set(0, 0.165, -0.155);
    headGroup.add(bun);

    const jadePin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.004, 0.21, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b8c74, roughness: 0.24, metalness: 0.18 })
    );
    jadePin.rotation.z = Math.PI / 2 + 0.14;
    jadePin.position.set(0, 0.165, -0.162);
    headGroup.add(jadePin);

    for (const side of [-1, 1]) {
      headGroup.add(
        buildHairStrand(
          [
            new THREE.Vector3(side * 0.015, 0.33, 0.095),
            new THREE.Vector3(side * 0.09, 0.295, 0.11),
          ],
          0.022,
          hairMat
        )
      );
    }
  } else if (style === 'scholar') {
    // Mr. Lin: sleek swept-back scholarly crown with silver sideburns
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), hairMat);
    crest.scale.set(1.18, 0.50, 0.94);
    crest.position.set(0, 0.348, 0.006);
    headGroup.add(crest);
  }

  // Optional woven conical bamboo hat (douli) for ambient townsfolk
  if (palette.hasBambooHat) {
    const hatMat = new THREE.MeshStandardMaterial({
      color: 0xb79056,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const hatProfile = [
      new THREE.Vector2(0.0, 0.175),
      new THREE.Vector2(0.15, 0.118),
      new THREE.Vector2(0.34, 0.018),
      new THREE.Vector2(0.38, 0.0),
    ];
    const hat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 22), hatMat);
    hat.position.set(0, 0.31, -0.01);
    hat.castShadow = true;
    headGroup.add(hat);
  }

  return {
    root,
    body,
    headGroup,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    scarfTail,
    walkPhase: Math.random() * Math.PI * 2,
    walkBlend: 0,
    waveBlend: 0,
    shadowDisc,
  };
}

/**
 * Updates fluid walking stride with damped idle-walk transitions, forearm follow-through,
 * pelvis bounce, shoulder counter-twist, distinct NPC idle behaviors, and welcoming waves.
 */
export function animateCharacterRig(
  rig: ArticulatedCharacterRig,
  dt: number,
  speedRatio: number,
  elapsedTime: number,
  isWaving = false,
  behavior: CharacterIdleBehavior = 'default'
) {
  const clamped = Math.max(0, Math.min(1, speedRatio));
  rig.walkBlend = THREE.MathUtils.damp(rig.walkBlend, clamped, 9.5, dt);
  rig.waveBlend = THREE.MathUtils.damp(rig.waveBlend, isWaving ? 1 : 0, 7.5, dt);

  const w = rig.walkBlend;
  const g = rig.waveBlend;

  if (w > 0.008) {
    rig.walkPhase += dt * (4.2 + w * 6.0);
  }

  // ---- WALKING KINEMATICS (phase-locked limbs, forearm lag, counter-twist & head steadying) ----
  const s = Math.sin(rig.walkPhase);
  const c = Math.cos(rig.walkPhase);
  const sLag = Math.sin(rig.walkPhase - 0.55);

  const walkLeftLegX = s * 0.50;
  const walkRightLegX = -s * 0.50;
  const walkLeftArmX = -s * 0.36;
  const walkRightArmX = s * 0.36;
  const walkLeftElbowX = -0.18 - Math.max(0, -sLag) * 0.34;
  const walkRightElbowX = -0.18 - Math.max(0, sLag) * 0.34;
  const walkBodyY = Math.abs(c) * 0.038;
  const walkBodyRotY = -s * 0.058;
  const walkBodyRotZ = s * 0.022;
  const walkBodyRotX = 0.056;
  const walkHeadY = s * 0.028;
  const walkHeadX = -0.022;

  // ---- ARCHETYPE-SPECIFIC IDLE KINEMATICS ----
  const t = elapsedTime + rig.walkPhase * 0.25;
  const breath = Math.sin(t * 1.75);
  let idleBodyY = breath * 0.010;
  let idleBodyX = 0;
  let idleBodyZ = 0;
  let idleLeftArmX = Math.sin(t * 1.15) * 0.028;
  let idleRightArmX = -Math.sin(t * 1.15) * 0.028;
  let idleLeftArmZ = 0.03;
  let idleRightArmZ = -0.03;
  let idleLeftElbowX = -0.16;
  let idleRightElbowX = -0.16;
  let idleHeadY = Math.sin(t * 0.55) * 0.035;
  let idleHeadX = breath * 0.012;
  let idleHeadZ = 0;

  if (behavior === 'scholar') {
    // Mr. Lin gently sways his folded bamboo fan & surveys the lantern street calmly
    idleRightArmX = -0.44 + Math.sin(t * 2.5) * 0.06;
    idleRightArmZ = -0.08 + Math.sin(t * 2.5) * 0.07;
    idleRightElbowX = -0.58 + Math.sin(t * 2.5 - 0.5) * 0.08;
    idleLeftArmX = 0.12 + breath * 0.02;
    idleLeftArmZ = 0.05;
    idleLeftElbowX = -0.24;
    idleHeadY = Math.sin(t * 0.65) * 0.11;
    idleHeadX = 0.02 + Math.sin(t * 1.3) * 0.025;
  } else if (behavior === 'casual') {
    // Li Min shifts weight softly and glances toward passing lanterns & stalls
    idleBodyZ = Math.sin(t * 0.9) * 0.016;
    idleLeftArmX = -0.06 + Math.sin(t * 1.2) * 0.04;
    idleRightArmX = -0.10 - Math.sin(t * 1.2) * 0.04;
    idleLeftElbowX = -0.22;
    idleRightElbowX = -0.28 + Math.sin(t * 1.4) * 0.04;
    idleHeadY = Math.sin(t * 0.78) * 0.13;
    idleHeadZ = Math.sin(t * 0.78) * 0.022;
  } else if (behavior === 'shopkeeper') {
    // Auntie Chen subtly tends the abacus & counter wares until greeting player
    idleLeftArmX = -0.24 + Math.sin(t * 1.8) * 0.06;
    idleRightArmX = -0.32 + Math.cos(t * 2.1) * 0.07;
    idleLeftElbowX = -0.52 + Math.sin(t * 1.8 + 0.4) * 0.06;
    idleRightElbowX = -0.60 + Math.cos(t * 2.1 - 0.3) * 0.08;
    idleHeadY = Math.sin(t * 0.9) * 0.07;
    idleBodyY = breath * 0.008;
  } else if (behavior === 'vendor') {
    // Food stall vendor gently tends steaming bamboo baskets
    idleBodyX = 0.04 + Math.sin(t * 2.2) * 0.015;
    idleRightArmX = -0.52 + Math.sin(t * 2.2) * 0.11;
    idleRightArmZ = -0.08 + Math.sin(t * 1.1) * 0.06;
    idleRightElbowX = -0.66 + Math.cos(t * 2.2) * 0.12;
    idleLeftArmX = -0.26 + Math.sin(t * 1.7) * 0.05;
    idleLeftElbowX = -0.45;
    idleHeadX = 0.06;
    idleHeadY = Math.sin(t * 0.95) * 0.09;
  }

  // ---- FRIENDLY WAVE OVERLAY (blended cleanly over idle right arm & head) ----
  const waveArmX = -1.78 + Math.sin(elapsedTime * 5.2) * 0.08;
  const waveArmZ = Math.sin(elapsedTime * 5.2) * 0.18 - 0.16;
  const waveElbowX = -0.52 + Math.cos(elapsedTime * 5.2) * 0.14;
  const finalIdleRightArmX = THREE.MathUtils.lerp(idleRightArmX, waveArmX, g);
  const finalIdleRightArmZ = THREE.MathUtils.lerp(idleRightArmZ, waveArmZ, g);
  const finalIdleRightElbowX = THREE.MathUtils.lerp(idleRightElbowX, waveElbowX, g);
  const finalIdleHeadY = THREE.MathUtils.lerp(idleHeadY, Math.sin(elapsedTime * 1.6) * 0.07, g);
  const finalIdleHeadZ = THREE.MathUtils.lerp(idleHeadZ, 0.035 + Math.sin(elapsedTime * 1.6) * 0.02, g);

  // ---- UNIFIED SMOOTH BLEND (zero snapping!) ----
  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(0, walkLeftLegX, w);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(0, walkRightLegX, w);

  rig.leftArm.rotation.x = THREE.MathUtils.lerp(idleLeftArmX, walkLeftArmX, w);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(idleLeftArmZ, 0.04, w);
  rig.leftElbow.rotation.x = THREE.MathUtils.lerp(idleLeftElbowX, walkLeftElbowX, w);

  rig.rightArm.rotation.x = THREE.MathUtils.lerp(finalIdleRightArmX, walkRightArmX, w);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(finalIdleRightArmZ, -0.04, w);
  rig.rightElbow.rotation.x = THREE.MathUtils.lerp(finalIdleRightElbowX, walkRightElbowX, w);

  rig.body.position.y = THREE.MathUtils.lerp(idleBodyY, walkBodyY, w);
  rig.body.rotation.x = THREE.MathUtils.lerp(idleBodyX, walkBodyRotX, w);
  rig.body.rotation.y = THREE.MathUtils.lerp(0, walkBodyRotY, w);
  rig.body.rotation.z = THREE.MathUtils.lerp(idleBodyZ, walkBodyRotZ, w);

  rig.headGroup.rotation.x = THREE.MathUtils.lerp(idleHeadX, walkHeadX, w);
  rig.headGroup.rotation.y = THREE.MathUtils.lerp(finalIdleHeadY, walkHeadY, w);
  rig.headGroup.rotation.z = THREE.MathUtils.lerp(finalIdleHeadZ, 0, w);

  if (rig.scarfTail) {
    const walkScarfX = 0.20 + w * 0.44 + Math.sin(rig.walkPhase * 2) * 0.14;
    const idleScarfX = Math.sin(elapsedTime * 1.6) * 0.06;
    const walkScarfZ = c * 0.12;
    const idleScarfZ = Math.cos(elapsedTime * 1.2) * 0.045;
    rig.scarfTail.rotation.x = THREE.MathUtils.lerp(idleScarfX, walkScarfX, w);
    rig.scarfTail.rotation.z = THREE.MathUtils.lerp(idleScarfZ, walkScarfZ, w);
  }
}

/**
 * Sleek, compact floating 3D nameplate sprite with mandatory vertical Hanzi + Pinyin.
 */
export function createNameplateSprite(zh: string, pinyin: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 88;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(11, 22, 21, 0.80)';
  ctx.fillRect(18, 12, 220, 64);
  ctx.strokeStyle = 'rgba(213, 163, 74, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 12, 220, 64);

  ctx.fillStyle = '#f5ead3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 27px "Noto Sans SC", "PingFang SC", sans-serif';
  ctx.fillText(zh, 128, 34);

  ctx.fillStyle = '#e5c17b';
  ctx.font = '600 16px "Inter", system-ui, sans-serif';
  ctx.fillText(pinyin, 128, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.22, 0.42, 1);
  sprite.renderOrder = 20;
  return sprite;
}

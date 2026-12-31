import * as THREE from 'three';

export interface ProceduralTextureRegistry {
  textures: THREE.Texture[];
  disposeAll: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export interface FaceTextureOptions {
  skinHex: string;
  cheekHex?: string;
  browHex: string;
  eyeHex?: string;
  lipHex?: string;
  hasBeard?: boolean;
  beardHex?: string;
  smile?: number;
  mature?: boolean;
  feminine?: boolean;
}

export function createTextureRegistry(maxAnisotropy: number) {
  const textures: THREE.Texture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX > 1 || repeatY > 1) {
      tex.repeat.set(repeatX, repeatY);
    }
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  /**
   * Rich weathered granite flagstone street (albedo + bump + dampness roughnessMap).
   * Natural damp specular sheen is encoded directly in the roughness map (no fake floating puddle discs).
   */
  const stoneStreet = (repeatX = 14, repeatY = 5) => {
    const [colC, c] = makeCanvas(512, 512);
    const [bmpC, b] = makeCanvas(512, 512);
    const [rghC, r] = makeCanvas(512, 512);

    c.fillStyle = '#1b1d20';
    c.fillRect(0, 0, 512, 512);
    b.fillStyle = '#181818';
    b.fillRect(0, 0, 512, 512);
    r.fillStyle = '#c8c8c8';
    r.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let row = 0; row < rows; row++) {
      const cols = 4;
      const colW = 512 / cols;
      const offset = (row % 2) * (colW * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * colW + offset;
        const y = row * rowH;
        const n = hash(row * 17.3 + col * 31.7);
        const warm = hash(row * 7.1 + col * 11.9) * 8;
        const base = 52 + n * 24;
        const rv = Math.round(base + warm + 4);
        const gv = Math.round(base + warm * 0.8 + 3);
        const bv = Math.round(base + 8);

        // Soft stone gradient inside each slab
        const sg = c.createLinearGradient(x, y, x + colW, y + rowH);
        sg.addColorStop(0, `rgb(${rv + 8}, ${gv + 7}, ${bv + 7})`);
        sg.addColorStop(0.55, `rgb(${rv}, ${gv}, ${bv})`);
        sg.addColorStop(1, `rgb(${rv - 8}, ${gv - 8}, ${bv - 6})`);
        c.fillStyle = sg;
        c.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

        // Subtle moss / mineral edge patina in mortar crevices
        c.strokeStyle = 'rgba(28, 34, 28, 0.35)';
        c.lineWidth = 4;
        c.strokeRect(x + 3, y + 3, colW - 6, rowH - 6);

        // Faint worn center bevel highlight
        c.strokeStyle = 'rgba(210, 200, 185, 0.10)';
        c.lineWidth = 1.5;
        c.strokeRect(x + 6, y + 6, colW - 12, rowH - 12);

        // Micro-crack lines on some slabs
        if (n > 0.72) {
          c.strokeStyle = 'rgba(12, 12, 14, 0.32)';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(x + colW * 0.25, y + 5);
          c.lineTo(x + colW * 0.42, y + rowH * 0.48);
          c.lineTo(x + colW * 0.6, y + rowH - 5);
          c.stroke();
        }

        // Bump height per slab
        const bh = Math.round(148 + n * 75);
        b.fillStyle = `rgb(${bh},${bh},${bh})`;
        b.fillRect(x + 4, y + 4, colW - 8, rowH - 8);

        // Damp lantern-reflecting roughness variation (darker = shinier)
        const wetPatch = hash(row * 3.7 + col * 5.3);
        const rh = wetPatch > 0.68 ? Math.round(58 + wetPatch * 30) : Math.round(148 + n * 65);
        r.fillStyle = `rgb(${rh},${rh},${rh})`;
        r.fillRect(x + 3, y + 3, colW - 6, rowH - 6);
      }
    }

    // Organic soft damp streaks across the surface roughness map
    for (let i = 0; i < 6; i++) {
      const px = hash(i * 19.3) * 512;
      const py = hash(i * 41.7) * 512;
      const rad = 75 + hash(i * 7.9) * 85;
      const rg = r.createRadialGradient(px, py, 8, px, py, rad);
      rg.addColorStop(0, 'rgba(42,42,42,0.72)');
      rg.addColorStop(0.6, 'rgba(85,85,85,0.28)');
      rg.addColorStop(1, 'rgba(180,180,180,0)');
      r.fillStyle = rg;
      r.fillRect(0, 0, 512, 512);
    }

    // Mineral speckles
    for (let i = 0; i < 2400; i++) {
      const px = Math.floor(hash(i * 1.13) * 512);
      const py = Math.floor(hash(i * 2.71) * 512);
      c.fillStyle = i % 2 === 0 ? 'rgba(255,245,230,0.045)' : 'rgba(8,10,12,0.08)';
      c.fillRect(px, py, 2, 2);
    }

    return {
      map: register(colC, true, repeatX, repeatY),
      bumpMap: register(bmpC, false, repeatX, repeatY),
      roughnessMap: register(rghC, false, repeatX, repeatY),
    };
  };

  /** Warm waxed cedar plank flooring for supermarket interior (albedo + bump + roughness) */
  const woodPlanks = (repeatX = 5, repeatY = 3) => {
    const [colC, c] = makeCanvas(512, 512);
    const [bmpC, b] = makeCanvas(512, 512);
    const [rghC, r] = makeCanvas(512, 512);

    const planks = 8;
    const h = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const shade = 86 + Math.round(hash(p * 11.7) * 28);
      const grad = c.createLinearGradient(0, p * h, 0, (p + 1) * h);
      grad.addColorStop(0, `rgb(${shade + 28}, ${Math.round(shade * 0.78)}, ${Math.round(shade * 0.48)})`);
      grad.addColorStop(0.5, `rgb(${shade + 20}, ${Math.round(shade * 0.70)}, ${Math.round(shade * 0.42)})`);
      grad.addColorStop(1, `rgb(${shade + 10}, ${Math.round(shade * 0.62)}, ${Math.round(shade * 0.36)})`);
      c.fillStyle = grad;
      c.fillRect(0, p * h, 512, h - 2);

      // Organic wood grain waves
      for (let g = 0; g < 22; g++) {
        const yBase = p * h + (g / 22) * (h - 4) + 2;
        c.strokeStyle = g % 2 === 0 ? 'rgba(38,20,8,0.14)' : 'rgba(235,190,130,0.08)';
        c.lineWidth = 1.2 + (g % 2);
        c.beginPath();
        c.moveTo(0, yBase);
        c.bezierCurveTo(
          160,
          yBase + (hash(p * 3 + g) - 0.5) * 4,
          340,
          yBase + (hash(p * 5 + g) - 0.5) * 4,
          512,
          yBase
        );
        c.stroke();
      }

      // Plank seams & staggered end-joints
      c.fillStyle = '#25170d';
      c.fillRect(0, (p + 1) * h - 2, 512, 2);
      const jx = Math.floor(hash(p * 17.3) * 380) + 60;
      c.fillRect(jx, p * h, 2, h);

      // Bump & satin sheen variation
      const bv = Math.round(145 + hash(p * 7.7) * 55);
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(0, p * h, 512, h - 2);
      b.fillStyle = '#1e1e1e';
      b.fillRect(0, (p + 1) * h - 2, 512, 2);

      const rv = Math.round(92 + hash(p * 13.1) * 58);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(0, p * h, 512, h - 2);
      r.fillStyle = '#d0d0d0';
      r.fillRect(0, (p + 1) * h - 2, 512, 2);
    }

    return {
      map: register(colC, true, repeatX, repeatY),
      bumpMap: register(bmpC, false, repeatX, repeatY),
      roughnessMap: register(rghC, false, repeatX, repeatY),
    };
  };

  /** Traditional curved dark slate clay roof tiles (albedo + bump + roughness) */
  const roofTiles = (repeatX = 6, repeatY = 3) => {
    const [colC, c] = makeCanvas(256, 256);
    const [bmpC, b] = makeCanvas(256, 256);
    const [rghC, r] = makeCanvas(256, 256);

    c.fillStyle = '#181c22';
    c.fillRect(0, 0, 256, 256);
    b.fillStyle = '#1c1c1c';
    b.fillRect(0, 0, 256, 256);
    r.fillStyle = '#a0a0a0';
    r.fillRect(0, 0, 256, 256);

    const cols = 8;
    const rows = 8;
    const cw = 256 / cols;
    const rh = 256 / rows;

    for (let x = 0; x < cols; x++) {
      const grad = c.createLinearGradient(x * cw, 0, (x + 1) * cw, 0);
      grad.addColorStop(0, '#12161b');
      grad.addColorStop(0.28, '#28313a');
      grad.addColorStop(0.5, '#46525c');
      grad.addColorStop(0.75, '#2a323b');
      grad.addColorStop(1, '#101419');
      c.fillStyle = grad;
      c.fillRect(x * cw, 0, cw - 1, 256);

      const bgrad = b.createLinearGradient(x * cw, 0, (x + 1) * cw, 0);
      bgrad.addColorStop(0, '#222222');
      bgrad.addColorStop(0.5, '#f0f0f0');
      bgrad.addColorStop(1, '#222222');
      b.fillStyle = bgrad;
      b.fillRect(x * cw, 0, cw - 1, 256);

      const rgrad = r.createLinearGradient(x * cw, 0, (x + 1) * cw, 0);
      rgrad.addColorStop(0, '#dadada');
      rgrad.addColorStop(0.5, '#686868');
      rgrad.addColorStop(1, '#dadada');
      r.fillStyle = rgrad;
      r.fillRect(x * cw, 0, cw - 1, 256);
    }

    for (let y = 0; y < rows; y++) {
      c.fillStyle = 'rgba(0,0,0,0.52)';
      c.fillRect(0, y * rh, 256, 3);
      c.fillStyle = 'rgba(130,150,165,0.12)';
      c.fillRect(0, y * rh + 3, 256, 2);
      b.fillStyle = '#0e0e0e';
      b.fillRect(0, y * rh, 256, 3);
    }

    return {
      map: register(colC, true, repeatX, repeatY),
      bumpMap: register(bmpC, false, repeatX, repeatY),
      roughnessMap: register(rghC, false, repeatX, repeatY),
    };
  };

  /** Warm weathered lime plaster wall with subtle damp gradient & bump */
  const plasterWall = (tint = '#cfc1a8') => {
    const [colC, c] = makeCanvas(256, 256);
    const [bmpC, b] = makeCanvas(256, 256);
    c.fillStyle = tint;
    c.fillRect(0, 0, 256, 256);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, 256, 256);

    // Gentle vertical weathering gradient (darker near bottom plinth & eaves)
    const vg = c.createLinearGradient(0, 0, 0, 256);
    vg.addColorStop(0, 'rgba(20,16,12,0.18)');
    vg.addColorStop(0.22, 'rgba(255,250,240,0.03)');
    vg.addColorStop(0.82, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(28,22,16,0.22)');
    c.fillStyle = vg;
    c.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i++) {
      const x = Math.floor(hash(i * 3.1) * 256);
      const y = Math.floor(hash(i * 7.3) * 256);
      const sz = 2 + (i % 9);
      c.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.055)' : 'rgba(55,42,30,0.055)';
      c.fillRect(x, y, sz, sz);
      const bv = i % 2 === 0 ? 142 : 112;
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(x, y, sz, sz);
    }
    return {
      map: register(colC, true, 2, 1),
      bumpMap: register(bmpC, false, 2, 1),
    };
  };

  /** Traditional carved grey brick plinth texture */
  const greyBrick = (repeatX = 4, repeatY = 1) => {
    const [colC, c] = makeCanvas(256, 128);
    const [bmpC, b] = makeCanvas(256, 128);
    c.fillStyle = '#2b2d30';
    c.fillRect(0, 0, 256, 128);
    b.fillStyle = '#181818';
    b.fillRect(0, 0, 256, 128);

    const rows = 4;
    const cols = 4;
    const rh = 128 / rows;
    const cw = 256 / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off;
        const y = row * rh;
        const n = Math.round(74 + hash(row * 13 + col * 29) * 28);
        c.fillStyle = `rgb(${n + 2}, ${n + 2}, ${n + 6})`;
        c.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        b.fillStyle = `rgb(${155 + (n % 50)}, ${155 + (n % 50)}, ${155 + (n % 50)})`;
        b.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      }
    }
    return {
      map: register(colC, true, repeatX, repeatY),
      bumpMap: register(bmpC, false, repeatX, repeatY),
    };
  };

  /** Warm illuminated traditional wooden lattice window with subtle interior silhouette */
  const latticeWindow = (warm = true) => {
    const [colC, c] = makeCanvas(256, 256);
    if (warm) {
      const g = c.createRadialGradient(128, 138, 18, 128, 128, 175);
      g.addColorStop(0, '#fff0c4');
      g.addColorStop(0.55, '#dfa154');
      g.addColorStop(1, '#6f3a1c');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);

      // Subtle paper fiber mottling
      for (let i = 0; i < 160; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(255,244,210,0.08)' : 'rgba(90,48,18,0.07)';
        c.fillRect(hash(i * 4.1) * 256, hash(i * 9.7) * 256, 18, 2);
      }
    } else {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#364654');
      g.addColorStop(1, '#1a242c');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }

    // Fine traditional ice-ray / grid woodwork
    c.strokeStyle = '#331c13';
    c.lineWidth = 14;
    c.strokeRect(7, 7, 242, 242);

    c.lineWidth = 6;
    c.strokeRect(32, 32, 192, 192);
    for (let i = 1; i < 4; i++) {
      c.beginPath();
      c.moveTo(i * 64, 8);
      c.lineTo(i * 64, 248);
      c.stroke();
    }
    for (let j = 1; j < 4; j++) {
      c.beginPath();
      c.moveTo(8, j * 64);
      c.lineTo(248, j * 64);
      c.stroke();
    }
    // Corner fretwork accents
    c.lineWidth = 4;
    for (const [cx, cy] of [
      [32, 32],
      [224, 32],
      [32, 224],
      [224, 224],
    ]) {
      c.beginPath();
      c.arc(cx, cy, 18, 0, Math.PI * 2);
      c.stroke();
    }

    return register(colC, true);
  };

  /** Carved paneled double wooden door texture */
  const woodDoor = () => {
    const [colC, c] = makeCanvas(256, 384);
    c.fillStyle = '#3c2117';
    c.fillRect(0, 0, 256, 384);

    // Subtle timber grain
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(20,8,4,0.18)' : 'rgba(130,82,52,0.08)';
      c.fillRect(i * 5.4, 0, 2, 384);
    }

    // Center seam between leaves
    c.fillStyle = '#180d09';
    c.fillRect(126, 0, 4, 384);

    // Recessed carved panels on each leaf
    for (const lx of [16, 142]) {
      for (const [py, ph] of [
        [24, 150],
        [198, 156],
      ]) {
        c.fillStyle = '#2f1911';
        c.fillRect(lx, py, 98, ph);
        c.strokeStyle = '#5c3624';
        c.lineWidth = 4;
        c.strokeRect(lx + 4, py + 4, 90, ph - 8);
      }
      // Subtle gold brass ring handle
      const kx = lx === 16 ? 104 : 152;
      c.strokeStyle = '#d5a34a';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(kx, 212, 11, 0, Math.PI * 2);
      c.stroke();
    }
    return register(colC, true);
  };

  /** Red silk lantern ribbing texture (refined muted crimson-amber, not neon) */
  const lanternSilk = () => {
    const [colC, c] = makeCanvas(256, 256);
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5a1014');
    g.addColorStop(0.24, '#ad2e26');
    g.addColorStop(0.5, '#e68c44');
    g.addColorStop(0.76, '#ad2e26');
    g.addColorStop(1, '#5a1014');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);

    c.strokeStyle = 'rgba(55,10,10,0.5)';
    c.lineWidth = 4;
    for (let x = 0; x < 256; x += 24) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 256);
      c.stroke();
    }
    c.strokeStyle = 'rgba(229,193,123,0.42)';
    c.lineWidth = 2.5;
    for (let y = 42; y < 220; y += 36) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y);
      c.stroke();
    }
    return register(colC, true);
  };

  /** Crisp woven bamboo steamer texture */
  const bambooWeave = () => {
    const [colC, c] = makeCanvas(256, 128);
    const [bmpC, b] = makeCanvas(256, 128);
    c.fillStyle = '#c4975a';
    c.fillRect(0, 0, 256, 128);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, 256, 128);

    for (let y = 0; y < 128; y += 16) {
      const dark = y % 32 === 0;
      c.fillStyle = dark ? '#a87d45' : '#d2a86b';
      c.fillRect(0, y, 256, 14);
      b.fillStyle = dark ? '#585858' : '#b8b8b8';
      b.fillRect(0, y, 256, 14);
    }
    // Vertical rattan binding strips
    for (let x = 0; x < 256; x += 48) {
      c.fillStyle = '#845d30';
      c.fillRect(x, 0, 6, 128);
      b.fillStyle = '#e0e0e0';
      b.fillRect(x, 0, 6, 128);
    }
    return {
      map: register(colC, true, 2, 1),
      bumpMap: register(bmpC, false, 2, 1),
    };
  };

  /**
   * Milk carton label texture (with mandatory Hanzi + Pinyin stacked cleanly)
   */
  const milkCartonTex = () => {
    const [colC, c] = makeCanvas(256, 256);
    c.fillStyle = '#f5f2e9';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#255a7e';
    c.fillRect(0, 0, 256, 78);
    c.fillRect(0, 206, 256, 50);

    c.fillStyle = '#e5c17b';
    c.fillRect(0, 76, 256, 6);
    c.fillRect(0, 200, 256, 6);

    c.fillStyle = '#18364a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 58px "Noto Sans SC", "PingFang SC", sans-serif';
    c.fillText('牛奶', 128, 128);
    c.fillStyle = '#255a7e';
    c.font = '600 28px "Inter", system-ui, sans-serif';
    c.fillText('niúnǎi', 128, 174);
    return register(colC, true);
  };

  /** Crisp grocery shelf product label texture */
  const productBoxTex = (bgHex: string, accentHex: string, zh: string, pinyin: string) => {
    const [colC, c] = makeCanvas(128, 160);
    c.fillStyle = bgHex;
    c.fillRect(0, 0, 128, 160);
    c.fillStyle = accentHex;
    c.fillRect(0, 12, 128, 18);
    c.fillRect(0, 130, 128, 16);
    c.strokeStyle = 'rgba(241,229,204,0.55)';
    c.lineWidth = 3;
    c.strokeRect(8, 36, 112, 88);

    c.fillStyle = '#f8f0dc';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 36px "Noto Sans SC", sans-serif';
    c.fillText(zh, 64, 72);
    c.fillStyle = '#e5c17b';
    c.font = '600 18px "Inter", sans-serif';
    c.fillText(pinyin, 64, 106);
    return register(colC, true);
  };

  /** Stylized-realistic hanging ink scroll for supermarket wall behind Auntie Chen */
  const wallScroll = () => {
    const [colC, c] = makeCanvas(256, 440);
    // Silk brocade outer border
    c.fillStyle = '#283634';
    c.fillRect(0, 0, 256, 440);
    // Inner cream rice paper
    c.fillStyle = '#efe2c6';
    c.fillRect(22, 34, 212, 372);
    c.strokeStyle = '#d5a34a';
    c.lineWidth = 2;
    c.strokeRect(22, 34, 212, 372);

    // Subtle mountain wash in background
    c.fillStyle = 'rgba(42, 60, 56, 0.14)';
    c.beginPath();
    c.moveTo(22, 380);
    c.quadraticCurveTo(95, 290, 150, 345);
    c.quadraticCurveTo(200, 265, 234, 330);
    c.lineTo(234, 406);
    c.lineTo(22, 406);
    c.closePath();
    c.fill();

    // Vertical calligraphy (with Pinyin directly beneath each character stack)
    c.fillStyle = '#1f1916';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 58px "Noto Sans SC", "PingFang SC", sans-serif';
    c.fillText('和气', 128, 126);
    c.fillStyle = '#8f2028';
    c.font = '600 22px "Inter", system-ui, sans-serif';
    c.fillText('héqì', 128, 174);

    c.fillStyle = '#1f1916';
    c.font = '700 58px "Noto Sans SC", "PingFang SC", sans-serif';
    c.fillText('生财', 128, 240);
    c.fillStyle = '#8f2028';
    c.font = '600 22px "Inter", system-ui, sans-serif';
    c.fillText('shēngcái', 128, 288);

    // Red artist seal stamp
    c.fillStyle = '#8f2028';
    c.fillRect(178, 348, 28, 28);
    return register(colC, true);
  };

  /** Woven dark slate-and-gold supermarket runner rug */
  const shopRunner = () => {
    const [colC, c] = makeCanvas(256, 512);
    c.fillStyle = '#3b2421';
    c.fillRect(0, 0, 256, 512);
    c.strokeStyle = '#c89c52';
    c.lineWidth = 10;
    c.strokeRect(12, 12, 232, 488);
    c.strokeStyle = '#8f2028';
    c.lineWidth = 6;
    c.strokeRect(28, 28, 200, 456);
    for (let y = 72; y < 450; y += 72) {
      c.strokeStyle = 'rgba(229,193,123,0.3)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(128, y - 22);
      c.lineTo(156, y);
      c.lineTo(128, y + 22);
      c.lineTo(100, y);
      c.closePath();
      c.stroke();
    }
    return register(colC, true);
  };

  /**
   * 512x512 stylized-indie painted character face texture with layered eyes,
   * brow hair strokes, soft cheek planes, sculpted nose/lip shading, and natural warmth.
   */
  const createFaceTexture = (opts: FaceTextureOptions) => {
    const [canvas, c] = makeCanvas(512, 512);
    // Warm skin base with soft forehead/temple/jaw contour
    c.fillStyle = opts.skinHex;
    c.fillRect(0, 0, 512, 512);

    const sg = c.createRadialGradient(256, 232, 36, 256, 256, 260);
    sg.addColorStop(0, 'rgba(255,246,236,0.18)');
    sg.addColorStop(0.62, 'rgba(0,0,0,0)');
    sg.addColorStop(1, 'rgba(78,38,24,0.28)');
    c.fillStyle = sg;
    c.fillRect(0, 0, 512, 512);

    // Subtle warm forehead shadow under hairline
    const hg = c.createLinearGradient(0, 0, 0, 145);
    hg.addColorStop(0, 'rgba(65,32,22,0.26)');
    hg.addColorStop(1, 'rgba(65,32,22,0)');
    c.fillStyle = hg;
    c.fillRect(0, 0, 512, 145);

    // Soft natural blush on cheekbones
    const cheek = opts.cheekHex ?? (opts.feminine ? 'rgba(222, 118, 108, 0.28)' : 'rgba(208, 114, 92, 0.19)');
    for (const cx of [146, 366]) {
      const cg = c.createRadialGradient(cx, 304, 10, cx, 304, 62);
      cg.addColorStop(0, cheek);
      cg.addColorStop(1, 'rgba(212,118,98,0)');
      c.fillStyle = cg;
      c.fillRect(cx - 66, 238, 132, 132);
    }

    // Subtle eye-socket ambient occlusion for depth
    for (const ex of [178, 334]) {
      const eg = c.createRadialGradient(ex, 242, 12, ex, 242, 54);
      eg.addColorStop(0, 'rgba(112,62,44,0.16)');
      eg.addColorStop(1, 'rgba(112,62,44,0)');
      c.fillStyle = eg;
      c.fillRect(ex - 60, 184, 120, 116);
    }

    // Refined nose bridge shading & tip highlight (complements subtle 3D nose ridge)
    const ng = c.createLinearGradient(236, 236, 276, 316);
    ng.addColorStop(0, 'rgba(105,60,38,0.14)');
    ng.addColorStop(0.45, 'rgba(255,244,230,0.22)');
    ng.addColorStop(1, 'rgba(98,54,34,0.16)');
    c.fillStyle = ng;
    c.fillRect(236, 236, 40, 82);
    c.fillStyle = 'rgba(105,58,36,0.26)';
    c.beginPath();
    c.ellipse(244, 320, 8, 4.5, 0.25, 0, Math.PI * 2);
    c.ellipse(268, 320, 8, 4.5, -0.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,246,236,0.34)';
    c.beginPath();
    c.ellipse(256, 308, 12, 7, 0, 0, Math.PI * 2);
    c.fill();

    // Soft philtrum dimple
    c.fillStyle = 'rgba(115,66,44,0.14)';
    c.beginPath();
    c.ellipse(256, 344, 10, 11, 0, 0, Math.PI * 2);
    c.fill();

    // Expressive sculpted eyebrows with feathered strokes
    c.strokeStyle = opts.browHex;
    c.lineCap = 'round';
    const browThickness = opts.feminine ? 7.5 : opts.mature ? 11 : 9.5;
    c.lineWidth = browThickness;
    c.beginPath();
    c.moveTo(130, opts.feminine ? 210 : 206);
    c.quadraticCurveTo(176, opts.feminine ? 186 : 190, 218, 204);
    c.stroke();
    c.beginPath();
    c.moveTo(294, 204);
    c.quadraticCurveTo(336, opts.feminine ? 186 : 190, 382, opts.feminine ? 210 : 206);
    c.stroke();

    // Layered expressive almond eyes
    const eyeHex = opts.eyeHex ?? '#35221a';
    for (const [ex, side] of [
      [178, -1],
      [334, 1],
    ] as const) {
      // Soft crease eyelid fold
      c.strokeStyle = 'rgba(72,40,26,0.34)';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(ex - 38, 232);
      c.quadraticCurveTo(ex, 210, ex + 38, 232);
      c.stroke();

      // Sclera with soft top shadow from upper lid
      c.save();
      c.beginPath();
      c.moveTo(ex - 35, 254);
      c.quadraticCurveTo(ex, 224, ex + 35, 254);
      c.quadraticCurveTo(ex, 278, ex - 35, 254);
      c.closePath();
      c.fillStyle = '#f4efe6';
      c.fill();
      c.clip();

      // Upper shadow band across sclera
      const esg = c.createLinearGradient(0, 228, 0, 256);
      esg.addColorStop(0, 'rgba(62,48,46,0.28)');
      esg.addColorStop(1, 'rgba(62,48,46,0)');
      c.fillStyle = esg;
      c.fillRect(ex - 40, 226, 80, 32);

      // Rich layered iris gradient
      const ig = c.createRadialGradient(ex, 256, 3, ex, 252, 21);
      ig.addColorStop(0, '#17100e');
      ig.addColorStop(0.45, eyeHex);
      ig.addColorStop(0.88, '#5a3a28');
      ig.addColorStop(1, '#1f1512');
      c.fillStyle = ig;
      c.beginPath();
      c.arc(ex, 253, 19.5, 0, Math.PI * 2);
      c.fill();

      // Crisp pupil
      c.fillStyle = '#0e0a09';
      c.beginPath();
      c.arc(ex, 253, 9.5, 0, Math.PI * 2);
      c.fill();

      // Dual specular catchlights for lively expression
      c.fillStyle = 'rgba(255,252,246,0.94)';
      c.beginPath();
      c.arc(ex - 6.5, 245, 4.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,252,246,0.65)';
      c.beginPath();
      c.arc(ex + 5.5, 259, 2.3, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Subtle inner tear duct accent
      c.fillStyle = 'rgba(182,102,92,0.55)';
      c.beginPath();
      c.arc(ex - side * 32, 255, 3, 0, Math.PI * 2);
      c.fill();

      // Crisp upper lash line (slightly winged for feminine faces)
      c.strokeStyle = '#18110e';
      c.lineWidth = opts.feminine ? 7.5 : 6.2;
      c.beginPath();
      c.moveTo(ex - 36 - (side === -1 && opts.feminine ? 6 : 0), 252 - (side === -1 && opts.feminine ? 3 : 0));
      c.quadraticCurveTo(ex, 224, ex + 36 + (side === 1 && opts.feminine ? 6 : 0), 252 - (side === 1 && opts.feminine ? 3 : 0));
      c.stroke();

      // Faint soft lower lash line
      c.strokeStyle = 'rgba(62,36,28,0.28)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(ex - 26, 265);
      c.quadraticCurveTo(ex, 274, ex + 26, 265);
      c.stroke();
    }

    // Gentle expression / mature laugh lines
    if (opts.mature) {
      c.strokeStyle = 'rgba(110,66,46,0.26)';
      c.lineWidth = 3;
      for (const lx of [126, 386]) {
        c.beginPath();
        c.moveTo(lx, 248);
        c.lineTo(lx + (lx < 256 ? -14 : 14), 258);
        c.moveTo(lx, 259);
        c.lineTo(lx + (lx < 256 ? -12 : 12), 268);
        c.stroke();
      }
      // Subtle nasolabial warmth
      c.strokeStyle = 'rgba(115,68,48,0.16)';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(212, 316);
      c.quadraticCurveTo(192, 344, 188, 376);
      c.moveTo(300, 316);
      c.quadraticCurveTo(320, 344, 324, 376);
      c.stroke();
    }

    // Natural sculpted lips with cupid's bow & lower-lip highlight
    const smile = opts.smile ?? 1;
    const lipHex = opts.lipHex ?? (opts.feminine ? '#b85450' : '#9c5a4c');
    // Upper lip soft tint
    c.fillStyle = lipHex;
    c.globalAlpha = opts.feminine ? 0.62 : 0.34;
    c.beginPath();
    c.moveTo(216, 372);
    c.quadraticCurveTo(240, 360, 256, 366);
    c.quadraticCurveTo(272, 360, 296, 372);
    c.quadraticCurveTo(256, 374 + 14 * smile, 216, 372);
    c.fill();
    c.globalAlpha = 1;

    // Lower lip fullness & gentle highlight
    c.fillStyle = lipHex;
    c.globalAlpha = opts.feminine ? 0.56 : 0.28;
    c.beginPath();
    c.moveTo(222, 374);
    c.quadraticCurveTo(256, 392 + 12 * smile, 290, 374);
    c.quadraticCurveTo(256, 382 + 8 * smile, 222, 374);
    c.fill();
    c.globalAlpha = 1;

    // Crisp mouth crease line
    c.strokeStyle = 'rgba(72,34,26,0.68)';
    c.lineWidth = 4.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(214, 370);
    c.quadraticCurveTo(256, 372 + 18 * smile, 298, 370);
    c.stroke();

    // Subtle chin dimple shadow
    const chg = c.createRadialGradient(256, 424, 4, 256, 424, 26);
    chg.addColorStop(0, 'rgba(95,52,36,0.16)');
    chg.addColorStop(1, 'rgba(95,52,36,0)');
    c.fillStyle = chg;
    c.fillRect(224, 398, 64, 52);

    // Optional delicate painted mustache backing (main beard sculpted in 3D in characterRig.ts!)
    if (opts.hasBeard) {
      c.strokeStyle = opts.beardHex ?? '#3d3935';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(208, 356);
      c.quadraticCurveTo(256, 342, 304, 356);
      c.stroke();
    }

    return register(canvas, true);
  };

  /**
   * Crisp wooden shop signboard with MANDATORY vertical Chinese + Pinyin layout!
   */
  const createSignTexture = (
    zh: string,
    pinyin: string,
    options?: {
      bg?: string;
      border?: string;
      zhColor?: string;
      pinyinColor?: string;
      w?: number;
      h?: number;
    }
  ) => {
    const w = options?.w ?? 512;
    const h = options?.h ?? 180;
    const [canvas, c] = makeCanvas(w, h);
    c.fillStyle = options?.bg ?? '#521519';
    c.fillRect(0, 0, w, h);

    // Subtle lacquered wood sheen
    const lg = c.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, 'rgba(255,235,200,0.08)');
    lg.addColorStop(0.5, 'rgba(0,0,0,0)');
    lg.addColorStop(1, 'rgba(0,0,0,0.22)');
    c.fillStyle = lg;
    c.fillRect(0, 0, w, h);

    // Ornate double gold frame
    c.strokeStyle = options?.border ?? '#e0be7c';
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.lineWidth = 2;
    c.strokeRect(22, 22, w - 44, h - 44);

    // Hanzi on top
    c.fillStyle = options?.zhColor ?? '#fff1d0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const zhFontSize = zh.length >= 5 ? 50 : 62;
    c.font = `700 ${zhFontSize}px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
    c.fillText(zh, w / 2, h * 0.42);

    // Pinyin directly underneath
    c.fillStyle = options?.pinyinColor ?? '#e5c17b';
    const pyFontSize = pinyin.length >= 16 ? 25 : 29;
    c.font = `600 ${pyFontSize}px "Inter", system-ui, sans-serif`;
    c.fillText(pinyin, w / 2, h * 0.77);

    return register(canvas, true);
  };

  /** Atmospheric blue-hour dusk sky dome (cool indigo zenith -> muted peach-slate horizon) */
  const duskSky = () => {
    const [canvas, c] = makeCanvas(1024, 512);
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#070f1b');
    g.addColorStop(0.28, '#101f33');
    g.addColorStop(0.50, '#223146');
    g.addColorStop(0.66, '#4c3844');
    g.addColorStop(0.76, '#64443c');
    g.addColorStop(0.86, '#1f232c');
    g.addColorStop(1.0, '#0c1118');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);

    // Soft wispy horizon cloud bands catching dying dusk light
    for (let i = 0; i < 14; i++) {
      const cx = hash(i * 13.7) * 1024;
      const cy = 225 + hash(i * 5.9) * 115;
      const cw = 110 + hash(i * 8.3) * 170;
      const ch = 12 + hash(i * 2.1) * 18;
      const cg = c.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.6);
      cg.addColorStop(0, 'rgba(205, 148, 122, 0.16)');
      cg.addColorStop(1, 'rgba(80, 62, 74, 0)');
      c.fillStyle = cg;
      c.fillRect(cx - cw, cy - ch, cw * 2, ch * 2);
    }

    // Refined moon with restrained halo
    const mg = c.createRadialGradient(780, 118, 8, 780, 118, 85);
    mg.addColorStop(0, 'rgba(255,246,218,0.95)');
    mg.addColorStop(0.22, 'rgba(218,225,240,0.42)');
    mg.addColorStop(1, 'rgba(140,165,205,0)');
    c.fillStyle = mg;
    c.fillRect(680, 20, 200, 200);

    // Subtle crisp stars
    for (let i = 0; i < 160; i++) {
      const sx = hash(i * 11.7) * 1024;
      const sy = hash(i * 4.3) * 230;
      const sr = i % 9 === 0 ? 1.6 : 0.9;
      const a = 0.22 + hash(i * 7.1) * 0.58;
      c.fillStyle = `rgba(240,244,255,${a})`;
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }

    return register(canvas, true);
  };

  /** Soft radial contact shadow */
  const contactShadow = () => {
    const [canvas, c] = makeCanvas(128, 128);
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return register(canvas, false);
  };

  /** Notice board poster sheet texture */
  const noticeBoardPoster = () => {
    const [canvas, c] = makeCanvas(512, 320);
    c.fillStyle = '#e7d7b8';
    c.fillRect(0, 0, 512, 320);
    c.strokeStyle = '#5e3d21';
    c.lineWidth = 10;
    c.strokeRect(6, 6, 500, 308);

    const items = [
      { zh: '明天', py: 'míngtiān', x: 135, y: 95 },
      { zh: '超市', py: 'chāoshì', x: 375, y: 95 },
      { zh: '晚饭', py: 'wǎnfàn', x: 135, y: 225 },
      { zh: '那边', py: 'nàbiān', x: 375, y: 225 },
    ];
    for (const it of items) {
      c.fillStyle = '#f5ebd6';
      c.fillRect(it.x - 102, it.y - 52, 204, 104);
      c.strokeStyle = '#8f2028';
      c.lineWidth = 3;
      c.strokeRect(it.x - 102, it.y - 52, 204, 104);

      c.fillStyle = '#29231f';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '700 44px "Noto Sans SC", sans-serif';
      c.fillText(it.zh, it.x, it.y - 12);

      c.fillStyle = '#8f2028';
      c.font = '600 22px "Inter", sans-serif';
      c.fillText(it.py, it.x, it.y + 30);
    }

    return register(canvas, true);
  };

  /** Soft restrained radial warm halo sprite (subtle atmospheric warmth, never washed out) */
  const lanternHalo = (innerHex = 'rgba(255,212,135,0.65)', midHex = 'rgba(218,112,48,0.18)') => {
    const [canvas, c] = makeCanvas(128, 128);
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, innerHex);
    g.addColorStop(0.32, midHex);
    g.addColorStop(0.68, 'rgba(150,55,22,0.04)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return register(canvas, true);
  };

  /** Vertical hanging silk shop banner with mandatory Hanzi + Pinyin stacked cleanly */
  const createVerticalBannerTexture = (
    zh: string,
    pinyin: string,
    bgColor = '#7d1b22'
  ) => {
    const [canvas, c] = makeCanvas(160, 384);
    c.fillStyle = bgColor;
    c.fillRect(0, 0, 160, 384);

    const g = c.createLinearGradient(0, 0, 160, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.22)');
    g.addColorStop(0.5, 'rgba(255,225,165,0.07)');
    g.addColorStop(1, 'rgba(0,0,0,0.22)');
    c.fillStyle = g;
    c.fillRect(0, 0, 160, 384);

    c.strokeStyle = '#d5a34a';
    c.lineWidth = 6;
    c.strokeRect(10, 10, 140, 364);
    c.lineWidth = 2;
    c.strokeRect(20, 20, 120, 344);

    c.fillStyle = '#fff0cf';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${zh.length > 1 ? 58 : 88}px "Noto Sans SC", "PingFang SC", sans-serif`;
    c.fillText(zh, 80, 168);

    c.fillStyle = '#e5c17b';
    c.font = '600 28px "Inter", system-ui, sans-serif';
    c.fillText(pinyin, 80, 258);

    c.fillStyle = '#e5c17b';
    c.beginPath();
    c.moveTo(80, 304);
    c.lineTo(92, 316);
    c.lineTo(80, 328);
    c.lineTo(68, 316);
    c.closePath();
    c.fill();

    return register(canvas, true);
  };

  /** Woven dark crimson & gold doorway mat texture */
  const doorwayMat = () => {
    const [canvas, c] = makeCanvas(256, 128);
    c.fillStyle = '#53181d';
    c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#c89b4e';
    c.lineWidth = 8;
    c.strokeRect(10, 10, 236, 108);
    c.lineWidth = 2;
    c.strokeRect(22, 22, 212, 84);
    c.fillStyle = '#f1e5cc';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 30px "Noto Sans SC", sans-serif';
    c.fillText('欢迎', 128, 52);
    c.fillStyle = '#e5c17b';
    c.font = '600 18px "Inter", system-ui, sans-serif';
    c.fillText('huānyíng', 128, 86);
    return register(canvas, true);
  };

  /** Supermarket apron fabric texture with stitched pocket */
  const apronFabric = (baseHex = '#efe4ce') => {
    const [canvas, c] = makeCanvas(256, 256);
    c.fillStyle = baseHex;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = 'rgba(42,32,22,0.10)';
    c.lineWidth = 2;
    for (let x = 0; x < 256; x += 6) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 256);
      c.stroke();
    }
    for (let y = 0; y < 256; y += 6) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y);
      c.stroke();
    }
    // Front stitched pocket with subtle shadow
    c.fillStyle = 'rgba(20,38,34,0.08)';
    c.fillRect(64, 118, 128, 82);
    c.strokeStyle = '#8f2028';
    c.lineWidth = 3;
    c.setLineDash([7, 5]);
    c.strokeRect(66, 120, 124, 78);
    c.setLineDash([]);
    return register(canvas, true);
  };

  /** Woven linen/silk garment texture with vertical fold shading & subtle brocade sheen */
  const fabricTex = (
    baseHex: string,
    opts?: { pleats?: number; pattern?: 'silk' | 'linen' | 'quilted'; repeatX?: number; repeatY?: number }
  ) => {
    const [colC, c] = makeCanvas(256, 256);
    const [bmpC, b] = makeCanvas(256, 256);
    c.fillStyle = baseHex;
    c.fillRect(0, 0, 256, 256);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, 256, 256);

    const pat = opts?.pattern ?? 'linen';
    if (pat === 'linen') {
      for (let i = 0; i < 256; i += 4) {
        const a = 0.04 + hash(i * 3.1) * 0.05;
        c.fillStyle = i % 8 === 0 ? `rgba(255,248,236,${a})` : `rgba(0,0,0,${a})`;
        c.fillRect(i, 0, 2, 256);
        c.fillRect(0, i, 256, 1);
        b.fillStyle = i % 8 === 0 ? '#8c8c8c' : '#747474';
        b.fillRect(i, 0, 2, 256);
      }
    } else if (pat === 'silk') {
      // Subtle cloud/diamond brocade motif
      c.strokeStyle = 'rgba(229, 193, 123, 0.14)';
      c.lineWidth = 2;
      for (let y = 0; y < 256; y += 64) {
        for (let x = 0; x < 256; x += 64) {
          c.beginPath();
          c.moveTo(x + 32, y + 10);
          c.lineTo(x + 54, y + 32);
          c.lineTo(x + 32, y + 54);
          c.lineTo(x + 10, y + 32);
          c.closePath();
          c.stroke();
        }
      }
      const sheen = c.createLinearGradient(0, 0, 256, 0);
      sheen.addColorStop(0, 'rgba(0,0,0,0.10)');
      sheen.addColorStop(0.5, 'rgba(255,240,210,0.08)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.10)');
      c.fillStyle = sheen;
      c.fillRect(0, 0, 256, 256);
    } else if (pat === 'quilted') {
      c.strokeStyle = 'rgba(0,0,0,0.18)';
      c.lineWidth = 2.5;
      b.strokeStyle = '#525252';
      b.lineWidth = 4;
      for (let d = -256; d < 512; d += 44) {
        c.beginPath();
        c.moveTo(d, 0);
        c.lineTo(d + 256, 256);
        c.moveTo(d + 256, 0);
        c.lineTo(d, 256);
        c.stroke();
        b.beginPath();
        b.moveTo(d, 0);
        b.lineTo(d + 256, 256);
        b.moveTo(d + 256, 0);
        b.lineTo(d, 256);
        b.stroke();
      }
    }

    if (opts?.pleats && opts.pleats > 0) {
      const pw = 256 / opts.pleats;
      for (let i = 0; i < opts.pleats; i++) {
        const px = i * pw;
        const pg = c.createLinearGradient(px, 0, px + pw, 0);
        pg.addColorStop(0, 'rgba(0,0,0,0.28)');
        pg.addColorStop(0.32, 'rgba(255,245,230,0.10)');
        pg.addColorStop(0.68, 'rgba(0,0,0,0.04)');
        pg.addColorStop(1, 'rgba(0,0,0,0.28)');
        c.fillStyle = pg;
        c.fillRect(px, 0, pw, 256);

        const bg = b.createLinearGradient(px, 0, px + pw, 0);
        bg.addColorStop(0, '#383838');
        bg.addColorStop(0.5, '#d2d2d2');
        bg.addColorStop(1, '#383838');
        b.fillStyle = bg;
        b.fillRect(px, 0, pw, 256);
      }
    }

    return {
      map: register(colC, true, opts?.repeatX ?? 1, opts?.repeatY ?? 1),
      bumpMap: register(bmpC, false, opts?.repeatX ?? 1, opts?.repeatY ?? 1),
    };
  };

  /** Striped cloth storefront awning texture */
  const canopyClothTex = (c1: string, c2: string) => {
    const [canvas, c] = makeCanvas(256, 128);
    const stripes = 8;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      c.fillStyle = i % 2 === 0 ? c1 : c2;
      c.fillRect(i * sw, 0, sw, 128);
    }
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.24)');
    g.addColorStop(0.85, 'rgba(0,0,0,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0.32)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 128);
    return register(canvas, true);
  };

  /** Crisp cream ceramic subway tile backsplash for supermarket steamer wall */
  const tiledBacksplash = (repeatX = 3, repeatY = 2) => {
    const [colC, c] = makeCanvas(256, 256);
    const [bmpC, b] = makeCanvas(256, 256);
    c.fillStyle = '#3b3228';
    c.fillRect(0, 0, 256, 256);
    b.fillStyle = '#202020';
    b.fillRect(0, 0, 256, 256);
    const rows = 6;
    const rh = 256 / rows;
    const cols = 3;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const n = hash(r * 13 + col * 7) * 14;
        const v = Math.round(188 + n);
        c.fillStyle = `rgb(${v + 12}, ${v + 4}, ${v - 10})`;
        c.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        b.fillStyle = '#d4d4d4';
        b.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
    return {
      map: register(colC, true, repeatX, repeatY),
      bumpMap: register(bmpC, false, repeatX, repeatY),
    };
  };

  /** Supermarket chalkboard price menu with mandatory vertical Hanzi + Pinyin */
  const menuBoardTex = () => {
    const [canvas, c] = makeCanvas(384, 240);
    c.fillStyle = '#1b2b29';
    c.fillRect(0, 0, 384, 240);
    c.strokeStyle = '#c89b4e';
    c.lineWidth = 8;
    c.strokeRect(8, 8, 368, 224);

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#e5c17b';
    c.font = '700 30px "Noto Sans SC", sans-serif';
    c.fillText('今日推荐', 192, 46);
    c.fillStyle = '#f1e5cc';
    c.font = '500 15px "Inter", sans-serif';
    c.fillText('jīnrì tuījiàn', 192, 74);

    const rows = [
      { zh: '牛奶', py: 'niúnǎi', price: '¥8', y: 118 },
      { zh: '包子', py: 'bāozi', price: '¥4', y: 162 },
      { zh: '绿茶', py: 'lǜchá', price: '¥12', y: 204 },
    ];
    for (const r of rows) {
      c.textAlign = 'left';
      c.fillStyle = '#f5ead3';
      c.font = '700 22px "Noto Sans SC", sans-serif';
      c.fillText(r.zh, 48, r.y - 6);
      c.fillStyle = '#e5c17b';
      c.font = '500 13px "Inter", sans-serif';
      c.fillText(r.py, 48, r.y + 13);

      c.textAlign = 'right';
      c.fillStyle = '#f1e5cc';
      c.font = '700 22px "Inter", sans-serif';
      c.fillText(r.price, 336, r.y);
    }
    return register(canvas, true);
  };

  return {
    stoneStreet,
    woodPlanks,
    roofTiles,
    plasterWall,
    greyBrick,
    latticeWindow,
    woodDoor,
    lanternSilk,
    bambooWeave,
    milkCartonTex,
    productBoxTex,
    wallScroll,
    shopRunner,
    createFaceTexture,
    createSignTexture,
    duskSky,
    contactShadow,
    noticeBoardPoster,
    lanternHalo,
    createVerticalBannerTexture,
    doorwayMat,
    apronFabric,
    fabricTex,
    canopyClothTex,
    tiledBacksplash,
    menuBoardTex,
    disposeAll: () => {
      textures.forEach((t) => t.dispose());
      textures.length = 0;
    },
  };
}

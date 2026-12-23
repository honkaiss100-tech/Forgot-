/**
 * Authentic 16-bit hi-bit pixel-art 6-stage Screen Transition renderer
 * modeled directly after the user's Pixel Rider storyboard (IMG_2834, IMG_2879, IMG_2880, IMG_2881):
 *  01 START WIPE       — Layered right-pointing cyan/navy Bayer-dithered pixel chevrons
 *  02 SWEEP            — Diagonal cyan checkered ribbon + crimson-gold energy stripe
 *  03 CENTER EMBLEM    — Golden V-crest & halo ring, PIXEL RIDER plaque & LOADING bar (IMG_2879)
 *  04 TRANSITION FLASH — Needle 8-point cyan starburst, crimson ring & Rider silhouette (IMG_2880)
 *  05 REVEAL           — Layered left-pointing cyan/navy chevrons wiping right to reveal stage
 *  06 STAGE READY      — Crisp cyan-framed READY / GO! pixel plaque
 */

export interface TransitionRenderOptions {
  fast: boolean;
  showReadyBanner: boolean;
  readyText: string;
}

// 4x4 Bayer dithering matrix normalized to 0..15 for crisp retro shading
const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// Crisp 5x7 uppercase bitmap font (used for NEXT >, READY / GO!, and LOADING)
const FONT_5X7: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11100, 0b10010, 0b10001, 0b10001, 0b10001, 0b10010, 0b11100],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01111, 0b10000, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b11111],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b10010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  '0': [0b01110, 0b10011, 0b10101, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '4': [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b01110, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
  '/': [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  '!': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00000, 0b00100],
  '.': [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b01100, 0b01100],
  '-': [0b00000, 0b00000, 0b00000, 0b11111, 0b00000, 0b00000, 0b00000],
  ':': [0b00000, 0b00100, 0b00100, 0b00000, 0b00100, 0b00100, 0b00000],
  '>': [0b10000, 0b11000, 0b11100, 0b11110, 0b11100, 0b11000, 0b10000],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

/**
 * Sleek chamfered 10x16 hi-bit arcade glyph set specifically crafted to match
 * the bold "PIXEL RIDER" plaque typography in IMG_2879.
 */
const HI_PIXEL_RIDER_GLYPHS: Record<string, string[]> = {
  P: [
    '#########.',
    '##########',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '##########',
    '#########.',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
  ],
  I: [
    '..######..',
    '..######..',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '....##....',
    '..######..',
    '..######..',
  ],
  X: [
    '###....###',
    '###....###',
    '.###..###.',
    '.###..###.',
    '..######..',
    '...####...',
    '...####...',
    '..######..',
    '..######..',
    '...####...',
    '..######..',
    '.###..###.',
    '.###..###.',
    '###....###',
    '###....###',
    '###....###',
  ],
  E: [
    '##########',
    '##########',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '########..',
    '########..',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '##########',
    '##########',
  ],
  L: [
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '###.......',
    '##########',
    '##########',
  ],
  R: [
    '#########.',
    '##########',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '##########',
    '#########.',
    '###..###..',
    '###...###.',
    '###...###.',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
  ],
  D: [
    '########..',
    '#########.',
    '###...####',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###....###',
    '###...####',
    '#########.',
    '########..',
  ],
  ' ': Array(16).fill('......'),
};

function measurePixelText(text: string, scale: number, letterGap = 1): number {
  if (!text.length) return 0;
  return (text.length * (5 + letterGap) - letterGap) * scale;
}

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  scale: number,
  colorTop: string,
  colorMid?: string,
  colorBottom?: string,
  shadowColor?: string,
  letterGap = 1
) {
  const upper = text.toUpperCase();
  const sx = x | 0;
  const sy = y | 0;
  const step = (5 + letterGap) * scale;

  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
    const gx = sx + i * step;

    if (shadowColor) {
      ctx.fillStyle = shadowColor;
      for (let r = 0; r < 7; r++) {
        const bits = glyph[r];
        if (!bits) continue;
        for (let c = 0; c < 5; c++) {
          if (bits & (1 << (4 - c))) {
            ctx.fillRect(gx + c * scale, sy + r * scale + Math.max(1, scale), scale, scale);
          }
        }
      }
    }

    for (let r = 0; r < 7; r++) {
      const bits = glyph[r];
      if (!bits) continue;
      if (colorMid && colorBottom) {
        ctx.fillStyle = r <= 1 ? colorTop : r <= 4 ? colorMid : colorBottom;
      } else {
        ctx.fillStyle = colorTop;
      }
      for (let c = 0; c < 5; c++) {
        if (bits & (1 << (4 - c))) {
          ctx.fillRect(gx + c * scale, sy + r * scale, scale, scale);
        }
      }
    }
  }
}

function drawHiPixelRiderTitle(ctx: CanvasRenderingContext2D, cx: number, topY: number) {
  const text = 'PIXEL RIDER';
  const gap = 3;
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const rows = HI_PIXEL_RIDER_GLYPHS[text[i]] ?? HI_PIXEL_RIDER_GLYPHS[' '];
    totalW += rows[0].length + (i < text.length - 1 ? gap : 0);
  }
  let cursorX = Math.round(cx - totalW / 2);

  for (let i = 0; i < text.length; i++) {
    const rows = HI_PIXEL_RIDER_GLYPHS[text[i]] ?? HI_PIXEL_RIDER_GLYPHS[' '];
    const gw = rows[0].length;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      // Warm cream -> pale gold -> amber vertical metallic bevel (IMG_2879)
      const col =
        r <= 2
          ? '#FFFDF0'
          : r <= 6
            ? '#FEF08A'
            : r <= 11
              ? '#FDE047'
              : '#F59E0B';
      for (let c = 0; c < gw; c++) {
        if (row[c] !== '#') continue;
        ctx.fillStyle = '#1E0D04';
        ctx.fillRect(cursorX + c, topY + r + 1, 1, 1);
        ctx.fillStyle = col;
        ctx.fillRect(cursorX + c, topY + r, 1, 1);
      }
    }
    cursorX += gw + gap;
  }
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const p = 1 - clamp01(t);
  return 1 - p * p * p;
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Draw a sleek notched/rounded beveled pixel plaque (used for PIXEL RIDER and READY / GO!).
 */
function drawPixelPlaque(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  borderMain: string,
  borderTop: string,
  borderBottom: string,
  outerOutline = '#03080F',
  doubleGoldTrim = false
) {
  const ix = x | 0;
  const iy = y | 0;
  const iw = w | 0;
  const ih = h | 0;

  // Outer dark outline with 3px chamfered corners
  ctx.fillStyle = outerOutline;
  ctx.fillRect(ix + 3, iy - 1, iw - 6, ih + 2);
  ctx.fillRect(ix + 1, iy + 1, iw - 2, ih - 2);
  ctx.fillRect(ix - 1, iy + 3, iw + 2, ih - 6);

  // Main border shell
  ctx.fillStyle = borderMain;
  ctx.fillRect(ix + 3, iy, iw - 6, ih);
  ctx.fillRect(ix + 1, iy + 1, iw - 2, ih - 2);
  ctx.fillRect(ix, iy + 3, iw, ih - 6);

  // Top highlight & bottom bevel
  ctx.fillStyle = borderTop;
  ctx.fillRect(ix + 3, iy, iw - 6, 1);
  ctx.fillStyle = borderBottom;
  ctx.fillRect(ix + 3, iy + ih - 1, iw - 6, 1);

  // Inner dark fill
  ctx.fillStyle = fill;
  ctx.fillRect(ix + 3, iy + 2, iw - 6, ih - 4);
  ctx.fillRect(ix + 2, iy + 3, iw - 4, ih - 6);

  if (doubleGoldTrim && ih >= 16) {
    ctx.fillStyle = borderBottom;
    ctx.fillRect(ix + 4, iy + 4, iw - 8, 1);
    ctx.fillRect(ix + 4, iy + ih - 5, iw - 8, 1);
    ctx.fillRect(ix + 3, iy + 5, 1, ih - 10);
    ctx.fillRect(ix + iw - 4, iy + 5, 1, ih - 10);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(ix + 3, iy + 2, iw - 6, 1);
  }
}

let cachedEmblemCanvas: HTMLCanvasElement | null = null;
let cachedRiderCanvas: HTMLCanvasElement | null = null;

/**
 * Generates the sculpted golden Kamen Rider V-Crest & halo ring matching IMG_2879
 * on a crisp 132x124 1x buffer (zero double-upscaling blur or square-block distortion).
 */
function getEmblemCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedEmblemCanvas) return cachedEmblemCanvas;

  const W = 132;
  const H = 124;
  const cx = 66;
  const cy = 62;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Large Golden Halo Ring behind the V-crest (visibly peeks top-center, sides & lower frame per IMG_2879)
  const ringR = 40;
  ctx.save();
  ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
  ctx.shadowBlur = 8;
  const ringGrad = ctx.createLinearGradient(0, cy - ringR, 0, cy + ringR);
  ringGrad.addColorStop(0, '#FFFBEB');
  ringGrad.addColorStop(0.28, '#FEF08A');
  ringGrad.addColorStop(0.65, '#FACC15');
  ringGrad.addColorStop(1, '#D97706');

  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = '#3F1204';
  ctx.lineWidth = 9.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 6.5;
  ctx.stroke();
  ctx.restore();

  // Dark subtle drop shadow behind the V-crest to separate it from the golden ring
  const drawCrestShapes = (offsetY: number, mode: 'SHADOW' | 'OUTLINE' | 'FILL' | 'HIGHLIGHT') => {
    const mirrorPoly = (pts: Array<[number, number]>) => {
      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(cx - px, py + offsetY);
        else ctx.lineTo(cx - px, py + offsetY);
      });
      ctx.closePath();
      if (mode === 'OUTLINE') ctx.stroke();
      else ctx.fill();

      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(cx + px, py + offsetY);
        else ctx.lineTo(cx + px, py + offsetY);
      });
      ctx.closePath();
      if (mode === 'OUTLINE') ctx.stroke();
      else ctx.fill();
    };

    // Left/Right sweeping V-Horns (sharp upward-curved tips, clean separation from central bridge)
    mirrorPoly([
      [44, 11],
      [39, 20],
      [9, 31],
      [9, 41],
      [41, 27],
      [46, 17],
    ]);

    // Central straight vertical bridge pillar (from forehead between horns down to chin Y-split)
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, 22 + offsetY);
    ctx.lineTo(cx + 4.5, 22 + offsetY);
    ctx.lineTo(cx + 4.5, 67 + offsetY);
    ctx.lineTo(cx + 16.5, 79 + offsetY);
    ctx.lineTo(cx + 16.5, 100 + offsetY);
    ctx.lineTo(cx + 10.5, 106 + offsetY);
    ctx.lineTo(cx + 10.5, 84 + offsetY);
    ctx.lineTo(cx + 3.5, 76 + offsetY);
    ctx.lineTo(cx - 3.5, 76 + offsetY);
    ctx.lineTo(cx - 10.5, 84 + offsetY);
    ctx.lineTo(cx - 10.5, 106 + offsetY);
    ctx.lineTo(cx - 16.5, 100 + offsetY);
    ctx.lineTo(cx - 16.5, 79 + offsetY);
    ctx.lineTo(cx - 4.5, 67 + offsetY);
    ctx.closePath();
    if (mode === 'OUTLINE') ctx.stroke();
    else ctx.fill();

    // Inner vertical chin prongs framing the dark central chin notch (IMG_2879 signature!)
    mirrorPoly([
      [16.5, 85],
      [23, 79],
      [23, 98],
      [14, 107],
      [11, 104],
      [16.5, 97],
    ]);
    // Also clean vertical inner fang bars flanking the center slit
    mirrorPoly([
      [8, 80],
      [3.5, 80],
      [3.5, 102],
      [8, 104],
    ]);

    // Twin open geometric visor/eye frames (left & right hollow angular pentagons)
    // Outer cheek frame top rail + outer vertical + diagonal bottom rail
    mirrorPoly([
      [34, 41],
      [9, 49],
      [9, 55],
      [28, 49],
      [28, 63],
      [15, 73],
      [9, 68],
      [9, 75],
      [16, 80],
      [34, 66],
    ]);
  };

  // Pass 1: Soft drop shadow
  ctx.fillStyle = 'rgba(5, 10, 18, 0.72)';
  drawCrestShapes(3, 'SHADOW');

  // Pass 2: Bold deep crimson-brown outline (#3A0E04)
  ctx.strokeStyle = '#3A0E04';
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawCrestShapes(0, 'OUTLINE');

  // Pass 3: Dark recessed interiors inside the hollow eye-frames (drawn cleanly behind fill rim)
  ctx.fillStyle = '#0D1724';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 10, 50);
    ctx.lineTo(cx + side * 30, 44);
    ctx.lineTo(cx + side * 30, 64);
    ctx.lineTo(cx + side * 15, 75);
    ctx.lineTo(cx + side * 10, 70);
    ctx.closePath();
    ctx.fill();
  }

  // Pass 4: Rich metallic orange-to-gold gradient body fill
  const crestGrad = ctx.createLinearGradient(0, 12, 0, 108);
  crestGrad.addColorStop(0, '#FFFBEB');
  crestGrad.addColorStop(0.18, '#FDE047');
  crestGrad.addColorStop(0.5, '#F59E0B');
  crestGrad.addColorStop(0.82, '#EA580C');
  crestGrad.addColorStop(1, '#B9380C');
  ctx.fillStyle = crestGrad;
  drawCrestShapes(0, 'FILL');

  // Pass 5: Crisp warm cream top-bevel highlights for sculpted 16-bit metallic pop
  ctx.fillStyle = '#FFFDF0';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * 44, 12);
    ctx.lineTo(cx + side * 39, 21);
    ctx.lineTo(cx + side * 10, 32);
    ctx.lineTo(cx + side * 10, 34);
    ctx.lineTo(cx + side * 40, 22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(cx - 3.5, 22, 7, 2);

  cachedEmblemCanvas = canvas;
  return canvas;
}

/**
 * Generates the iconic Kamen Rider henshin silhouette matching IMG_2880_1b9c3f36.png
 * on a 156x174 1x buffer (sharp 1px electric-cyan rim, large tilted crimson compound eyes,
 * raised index-finger henshin pose, outward right ready fist, Typhoon belt & wide boots).
 */
function getRiderSilhouetteCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedRiderCanvas) return cachedRiderCanvas;

  const W = 156;
  const H = 174;
  const cx = 78;

  // Step 1: Rasterize silhouette body onto an alpha-mask buffer so we can extract an exact 1px cyan rim!
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return null;

  mctx.fillStyle = '#030812';
  mctx.lineCap = 'round';
  mctx.lineJoin = 'round';

  // Left & Right pointed Rider helmet horns/antennae
  for (const side of [-1, 1]) {
    mctx.beginPath();
    mctx.moveTo(cx + side * 10, 26);
    mctx.lineTo(cx + side * 15, 11);
    mctx.lineTo(cx + side * 11, 17);
    mctx.lineTo(cx + side * 6, 24);
    mctx.closePath();
    mctx.fill();
  }

  // Helmet dome & sleek jaw
  mctx.beginPath();
  mctx.ellipse(cx, 31, 12.5, 13.5, 0, 0, Math.PI * 2);
  mctx.fill();
  mctx.fillRect(cx - 6, 40, 12, 8);

  // Broad muscular upper torso & tapered waist
  mctx.beginPath();
  mctx.moveTo(cx - 21, 52);
  mctx.quadraticCurveTo(cx, 44, cx + 21, 52);
  mctx.lineTo(cx + 16, 75);
  mctx.lineTo(cx + 12, 92);
  mctx.lineTo(cx - 12, 92);
  mctx.lineTo(cx - 16, 75);
  mctx.closePath();
  mctx.fill();

  // Viewer's-left arm (Rider's right): raised henshin pose with upright index finger salute (IMG_2880!)
  mctx.strokeStyle = '#030812';
  mctx.lineWidth = 10;
  mctx.beginPath();
  mctx.moveTo(cx - 17, 54);
  mctx.lineTo(cx - 27, 65);
  mctx.lineTo(cx - 23, 47);
  mctx.stroke();
  // Hand & distinct raised index finger pointing upward
  mctx.beginPath();
  mctx.ellipse(cx - 23, 44, 5.5, 5, 0, 0, Math.PI * 2);
  mctx.fill();
  mctx.beginPath();
  mctx.moveTo(cx - 21, 41);
  mctx.lineTo(cx - 19, 31);
  mctx.lineTo(cx - 16, 33);
  mctx.lineTo(cx - 18, 42);
  mctx.closePath();
  mctx.fill();

  // Viewer's-right arm (Rider's left): bent cleanly outward with ready fist beside hip (IMG_2880!)
  mctx.lineWidth = 10;
  mctx.beginPath();
  mctx.moveTo(cx + 18, 54);
  mctx.lineTo(cx + 26, 70);
  mctx.lineTo(cx + 31, 79);
  mctx.stroke();
  mctx.beginPath();
  mctx.ellipse(cx + 31, 80, 6, 6, 0, 0, Math.PI * 2);
  mctx.fill();

  // Heroic wide-planted legs & angled boots
  mctx.beginPath();
  // Left leg
  mctx.moveTo(cx - 12, 90);
  mctx.lineTo(cx - 26, 126);
  mctx.lineTo(cx - 42, 158);
  mctx.lineTo(cx - 49, 162);
  mctx.lineTo(cx - 46, 165);
  mctx.lineTo(cx - 31, 163);
  mctx.lineTo(cx - 14, 126);
  mctx.lineTo(cx - 1, 98);
  // Right leg
  mctx.lineTo(cx + 1, 98);
  mctx.lineTo(cx + 14, 126);
  mctx.lineTo(cx + 31, 161);
  mctx.lineTo(cx + 46, 163);
  mctx.lineTo(cx + 49, 159);
  mctx.lineTo(cx + 42, 155);
  mctx.lineTo(cx + 26, 123);
  mctx.lineTo(cx + 12, 90);
  mctx.closePath();
  mctx.fill();

  // Step 2: Output canvas with crisp 1.5px electric-cyan rim outline + interior details
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const imgData = mctx.getImageData(0, 0, W, H);
  const src = imgData.data;
  const outData = ctx.createImageData(W, H);
  const dst = outData.data;

  const isOpaqueAt = (px: number, py: number) => {
    if (px < 0 || px >= W || py < 0 || py >= H) return false;
    return src[(py * W + px) * 4 + 3] > 90;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      if (src[idx + 3] > 90) {
        dst[idx] = 3;
        dst[idx + 1] = 8;
        dst[idx + 2] = 18;
        dst[idx + 3] = 255;
      } else {
        // 1px bright cyan rim-light if adjacent to opaque silhouette
        const touch1 =
          isOpaqueAt(x - 1, y) ||
          isOpaqueAt(x + 1, y) ||
          isOpaqueAt(x, y - 1) ||
          isOpaqueAt(x, y + 1);
        if (touch1) {
          dst[idx] = 103;
          dst[idx + 1] = 232;
          dst[idx + 2] = 249;
          dst[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(outData, 0, 0);

  // Glowing tilted crimson oval/teardrop compound eyes (IMG_2880!)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + side * 5.6, 31.5);
    ctx.rotate(side * -0.26);
    ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.ellipse(-side * 0.7, -1.6, 1.7, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Silver Typhoon belt + circular glowing red buckle (IMG_2880!)
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(cx - 13, 86, 26, 7);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(cx - 12, 87, 24, 3);
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 5, 85, 10, 9);
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(cx, 89.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx - 1, 88, 2, 2);

  cachedRiderCanvas = out;
  return out;
}

function drawScreenBorderFrame(ctx: CanvasRenderingContext2D, vw: number, vh: number) {
  ctx.fillStyle = '#2E6288';
  ctx.fillRect(0, 0, vw, 1);
  ctx.fillRect(0, vh - 1, vw, 1);
  ctx.fillRect(0, 0, 1, vh);
  ctx.fillRect(vw - 1, 0, 1, vh);
}

function drawNextTag(ctx: CanvasRenderingContext2D, vw: number, vh: number, blinkOn: boolean) {
  if (!blinkOn) return;
  const label = 'NEXT >';
  const scale = 1;
  const w = measurePixelText(label, scale, 2);
  const x = vw - w - 14;
  const y = vh - 16;
  drawPixelText(ctx, label, x, y, scale, '#D6F6FF', undefined, undefined, '#040B14', 2);
}

/**
 * Shared layered chevron curtain drawer scaled cleanly for 240p (IMG_2881 & IMG_2834).
 */
const CHEVRON_BANDS: ReadonlyArray<[number, number, string, string?, number?]> = [
  [134, 158, '#0E2942', '#091B2E', 8],
  [95, 122, '#184A73', '#103252', 9],
  [54, 83, '#277AA8', '#1A567E', 11],
  [11, 43, '#44D6E7', '#2B9EC4', 12],
  [0, 4, '#5CE9F7'],
];

function drawChevronCurtain(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  tipX: number,
  direction: 'RIGHT' | 'LEFT'
) {
  const cy = (vh / 2) | 0;
  const slope = 0.86;

  for (let y = 0; y < vh; y++) {
    const dy = y > cy ? y - cy : cy - y;
    const edgeX =
      direction === 'RIGHT' ? Math.round(tipX - dy * slope) : Math.round(tipX + dy * slope);

    if (direction === 'RIGHT') {
      if (edgeX <= 0) continue;
      const clampRight = Math.min(vw, edgeX);
      ctx.fillStyle = '#071524';
      ctx.fillRect(0, y, clampRight, 1);

      for (const [dStart, dEnd, color, ditherAlt, ditherSpan = 0] of CHEVRON_BANDS) {
        const bx0 = Math.max(0, edgeX - dEnd);
        const bx1 = Math.min(vw, edgeX - dStart);
        if (bx1 <= bx0) continue;
        ctx.fillStyle = color;
        ctx.fillRect(bx0, y, bx1 - bx0, 1);

        if (ditherAlt && ditherSpan > 0) {
          const bRow = BAYER_4[y & 3];
          ctx.fillStyle = ditherAlt;
          const fadeEnd = Math.min(bx1, bx0 + ditherSpan);
          for (let px = bx0; px < fadeEnd; px++) {
            const rel = (px - bx0) / ditherSpan;
            const thresh = Math.round(rel * 15);
            if (bRow[px & 3] >= thresh) {
              ctx.fillRect(px, y, 1, 1);
            }
          }
        }
      }
    } else {
      if (edgeX >= vw) continue;
      const clampLeft = Math.max(0, edgeX);
      ctx.fillStyle = '#071524';
      ctx.fillRect(clampLeft, y, vw - clampLeft, 1);

      for (const [dStart, dEnd, color, ditherAlt, ditherSpan = 0] of CHEVRON_BANDS) {
        const bx0 = Math.max(0, edgeX + dStart);
        const bx1 = Math.min(vw, edgeX + dEnd);
        if (bx1 <= bx0) continue;
        ctx.fillStyle = color;
        ctx.fillRect(bx0, y, bx1 - bx0, 1);

        if (ditherAlt && ditherSpan > 0) {
          const bRow = BAYER_4[y & 3];
          ctx.fillStyle = ditherAlt;
          const fadeStart = Math.max(bx0, bx1 - ditherSpan);
          for (let px = fadeStart; px < bx1; px++) {
            const rel = (bx1 - 1 - px) / ditherSpan;
            const thresh = Math.round(rel * 15);
            if (bRow[px & 3] >= thresh) {
              ctx.fillRect(px, y, 1, 1);
            }
          }
        }
      }
    }
  }
}

/**
 * Panel 02: Diagonal cyan racing checkerboard ribbon + full-width crimson-gold energy stripe (240p).
 */
function drawSweepStage(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  local: number
) {
  const cy = (vh / 2) | 0;
  ctx.fillStyle = '#081422';
  ctx.fillRect(0, 0, vw, vh);

  const diagCenter = -64 + easeInOutQuad(local) * (vw + 128);
  const halfW = 58;
  const scrollV = Math.floor(local * 48);

  for (let y = 0; y < vh; y++) {
    const centerX = Math.round(diagCenter + (cy - y) * 0.94);
    const nearCenterY = Math.abs(y - cy) < 40;
    const v = Math.floor((y + scrollV) / 12);

    const p1L = centerX - halfW - 7;
    const p1R = centerX + halfW + 5;
    ctx.fillStyle = '#23719E';
    if (p1L >= 0 && p1L < vw) ctx.fillRect(p1L, y, 2, 1);
    if (p1R >= 0 && p1R < vw) ctx.fillRect(p1R, y, 2, 1);

    const p2L = centerX - halfW - 13;
    const p2R = centerX + halfW + 12;
    ctx.fillStyle = '#123A59';
    if (p2L >= 0 && p2L < vw) ctx.fillRect(p2L, y, 1, 1);
    if (p2R >= 0 && p2R < vw) ctx.fillRect(p2R, y, 1, 1);

    const rx0 = Math.max(0, centerX - halfW);
    const rx1 = Math.min(vw, centerX + halfW);
    if (rx1 > rx0) {
      const cellW = 13;
      let x = rx0;
      while (x < rx1) {
        const dx = x - (centerX - halfW);
        const u = Math.floor(dx / cellW);
        const nextBoundary = Math.min(rx1, centerX - halfW + (u + 1) * cellW);
        const isLight = ((u + v) & 1) === 0;
        if (isLight) {
          ctx.fillStyle = nearCenterY ? '#70E8F8' : '#42C2DA';
        } else {
          ctx.fillStyle = nearCenterY ? '#2576A3' : '#174B70';
        }
        ctx.fillRect(x, y, nextBoundary - x, 1);
        x = nextBoundary;
      }
      ctx.fillStyle = '#5DE2F5';
      if (centerX - halfW >= 0 && centerX - halfW < vw) ctx.fillRect(centerX - halfW, y, 2, 1);
      if (centerX + halfW - 2 >= 0 && centerX + halfW - 2 < vw) {
        ctx.fillRect(centerX + halfW - 2, y, 2, 1);
      }
    }
  }

  const openRatio = clamp01(local * 4.2);
  const barHalfH = Math.max(3, Math.round(16 * openRatio));
  const topY = cy - barHalfH;
  const barH = barHalfH * 2;

  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, topY - 4, vw, 1);
  ctx.fillRect(0, topY + barH + 3, vw, 1);

  ctx.fillStyle = '#7F1218';
  ctx.fillRect(0, topY, vw, barH);
  ctx.fillStyle = '#C81E24';
  ctx.fillRect(0, topY + 2, vw, Math.max(1, barH - 4));
  ctx.fillStyle = '#F87171';
  ctx.fillRect(0, topY, vw, 1);
  ctx.fillRect(0, topY + barH - 1, vw, 1);

  const arrowShift = Math.floor(local * 290);
  const spacing = 18;
  for (let y = topY + 2; y < topY + barH - 2; y++) {
    const dy = Math.abs(y - cy);
    for (let base = (arrowShift % spacing) - spacing; base < vw + spacing; base += spacing) {
      const ax = base - dy;
      if (ax + 5 < 0 || ax >= vw) continue;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ax, y, 4, 1);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(ax - 2, y, 2, 1);
    }
  }

  const coreSpan = Math.round(vw * (0.34 + easeOutCubic(local) * 0.42));
  const coreX = ((vw - coreSpan) / 2 + (local - 0.5) * 40) | 0;
  ctx.fillStyle = '#F97316';
  ctx.fillRect(coreX - 16, cy - Math.max(3, barHalfH - 3), coreSpan + 32, Math.max(6, barH - 6));
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(coreX - 6, cy - Math.max(2, barHalfH - 6), coreSpan + 12, Math.max(4, barH - 12));
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(coreX, cy - Math.max(2, barHalfH - 9), coreSpan, Math.max(4, barH - 18));
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(coreX + 10, cy - 1, Math.max(10, coreSpan - 20), 2);

  drawScreenBorderFrame(ctx, vw, vh);
  drawNextTag(ctx, vw, vh, true);
}

/**
 * Panel 03: Center golden V-crest & halo ring, bold PIXEL RIDER plaque, LOADING text & segmented bar
 * modeled 1-to-1 after IMG_2879_852fcdcc.png.
 */
function drawCenterEmblemStage(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  local: number
) {
  const cx = (vw / 2) | 0;
  const cy = (vh / 2) | 0;

  // 1. Subtle perimeter dark checkerboard + smooth circular dark radial spotlight (IMG_2879)
  const tile = 12;
  ctx.fillStyle = '#0D1B2C';
  ctx.fillRect(0, 0, vw, vh);

  for (let ty = 0; ty < vh; ty += tile) {
    for (let tx = 0; tx < vw; tx += tile) {
      if ((((tx / tile) | 0) + ((ty / tile) | 0)) % 2 !== 0) continue;
      ctx.fillStyle = '#14263C';
      ctx.fillRect(tx, ty, tile, tile);
    }
  }

  // Circular radial vignette covering the middle cleanly and fading into corners
  const vignetteGrad = ctx.createRadialGradient(
    cx,
    cy - 4,
    Math.round(vh * 0.28),
    cx,
    cy - 4,
    Math.round(vh * 0.72)
  );
  vignetteGrad.addColorStop(0, 'rgba(13, 27, 44, 1)');
  vignetteGrad.addColorStop(0.58, 'rgba(13, 27, 44, 0.94)');
  vignetteGrad.addColorStop(0.84, 'rgba(13, 27, 44, 0.42)');
  vignetteGrad.addColorStop(1, 'rgba(13, 27, 44, 0)');
  ctx.fillStyle = vignetteGrad;
  ctx.fillRect(0, 0, vw, vh);

  // 2. Soft glowing golden horizontal light flare behind emblem (no chunky solid bar!)
  const emblemCy = cy - 26;
  const pulse = Math.sin(local * Math.PI * 3.5) * 0.5 + 0.5;
  const flareHalfW = Math.round(125 + pulse * 18);

  const flareHGrad = ctx.createLinearGradient(cx - flareHalfW, 0, cx + flareHalfW, 0);
  flareHGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
  flareHGrad.addColorStop(0.24, 'rgba(245, 158, 11, 0.22)');
  flareHGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.9)');
  flareHGrad.addColorStop(0.76, 'rgba(245, 158, 11, 0.22)');
  flareHGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');

  ctx.save();
  ctx.fillStyle = flareHGrad;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(cx - flareHalfW, emblemCy - 8, flareHalfW * 2, 16);
  ctx.globalAlpha = 0.65;
  ctx.fillRect(cx - Math.round(flareHalfW * 0.78), emblemCy - 3, Math.round(flareHalfW * 1.56), 6);
  ctx.globalAlpha = 0.95;
  ctx.fillRect(cx - Math.round(flareHalfW * 0.56), emblemCy - 1, Math.round(flareHalfW * 1.12), 2);
  ctx.restore();

  // 3. Sculpted Golden V-Crest & Halo Ring sprite (132x124 crisp 1x)
  const emblem = getEmblemCanvas();
  if (emblem) {
    const enterPop = local < 0.14 ? Math.round((1 - easeOutCubic(local / 0.14)) * 6) : 0;
    ctx.drawImage(
      emblem,
      Math.round(cx - emblem.width / 2),
      Math.round(emblemCy - emblem.height / 2 + enterPop)
    );
  }

  // 4. Bold PIXEL RIDER double-gold beveled plaque overlapping slightly over bottom tip of emblem (IMG_2879!)
  const plaqueW = 196;
  const plaqueH = 30;
  const plaqueX = Math.round(cx - plaqueW / 2);
  const plaqueY = cy + 14;
  drawPixelPlaque(
    ctx,
    plaqueX,
    plaqueY,
    plaqueW,
    plaqueH,
    '#0A1624',
    '#FACC15',
    '#FEF08A',
    '#B45309',
    '#03080F',
    true
  );
  drawHiPixelRiderTitle(ctx, cx, plaqueY + 7);

  // 5. Crisp LOADING label centered cleanly below plaque
  const loadText = 'LOADING';
  const loadW = measurePixelText(loadText, 1, 2);
  drawPixelText(
    ctx,
    loadText,
    Math.round(cx - loadW / 2),
    plaqueY + 36,
    1,
    '#C4DEF0',
    undefined,
    undefined,
    '#03080F',
    2
  );

  // 6. Sleek cyan-framed segmented gradient loading bar (12 crisp blocks, IMG_2879)
  const totalSegs = 12;
  const segW = 6;
  const segGap = 2;
  const innerW = totalSegs * (segW + segGap) - segGap;
  const barW = innerW + 10;
  const barH = 11;
  const barX = Math.round(cx - barW / 2);
  const barY = plaqueY + 47;

  drawPixelPlaque(ctx, barX, barY, barW, barH, '#06101C', '#2E8BB0', '#67E8F9', '#164E6B', '#03080F', false);

  const filled = Math.max(1, Math.min(totalSegs, Math.ceil(easeInOutQuad(local) * totalSegs)));
  for (let i = 0; i < totalSegs; i++) {
    const sx = barX + 5 + i * (segW + segGap);
    if (i < filled) {
      const ratio = i / (totalSegs - 1);
      const topCol =
        ratio < 0.28
          ? '#FDA4AF'
          : ratio < 0.56
            ? '#FDBA74'
            : ratio < 0.84
              ? '#FEF08A'
              : '#FEFCE8';
      const baseCol =
        ratio < 0.28
          ? '#D95B66'
          : ratio < 0.56
            ? '#F97316'
            : ratio < 0.84
              ? '#FACC15'
              : '#FDE68A';
      ctx.fillStyle = baseCol;
      ctx.fillRect(sx, barY + 3, segW, barH - 6);
      ctx.fillStyle = topCol;
      ctx.fillRect(sx, barY + 3, segW, 1);
    } else {
      ctx.fillStyle = '#0F2236';
      ctx.fillRect(sx, barY + 3, segW, barH - 6);
    }
  }

  drawScreenBorderFrame(ctx, vw, vh);
}

/**
 * Helper: Draw a needle-sharp tapered 4-point crimson sparkle star with optional diagonal rays (IMG_2880).
 */
function drawCrimsonSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  armLen: number,
  hasStreak = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (hasStreak) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-armLen * 2.2, armLen * 1.4);
    ctx.lineTo(armLen * 2.2, -armLen * 1.4);
    ctx.stroke();
  }
  ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(0, -armLen);
  ctx.lineTo(1.8, -1.8);
  ctx.lineTo(armLen, 0);
  ctx.lineTo(1.8, 1.8);
  ctx.lineTo(0, armLen);
  ctx.lineTo(-1.8, 1.8);
  ctx.lineTo(-armLen, 0);
  ctx.lineTo(-1.8, -1.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FECACA';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.3, armLen * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Panel 04: Long needle 8-point cyan starburst, glowing crimson shockwave ring & Rider silhouette
 * modeled 1-to-1 after IMG_2880_1b9c3f36.png.
 */
function drawTransitionFlashStage(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  local: number
) {
  const cx = (vw / 2) | 0;
  const cy = ((vh / 2) | 0) - 4;

  ctx.fillStyle = '#081422';
  ctx.fillRect(0, 0, vw, vh);

  const burst = easeOutCubic(clamp01(local * 1.3));
  const mlH = Math.round(vw * (0.32 + burst * 0.14));
  const mlV = Math.round(vh * (0.4 + burst * 0.09));
  const dl = Math.round(vh * (0.28 + burst * 0.1));

  // 1. Soft radial electric-cyan burst aura behind Rider torso
  const auraGrad = ctx.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, Math.round(vh * 0.44));
  auraGrad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
  auraGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.65)');
  auraGrad.addColorStop(0.65, 'rgba(2, 132, 199, 0.18)');
  auraGrad.addColorStop(1, 'rgba(8, 20, 34, 0)');
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 0, vw, vh);

  // 2. Crimson henshin shockwave ring behind beams & silhouette (IMG_2880!)
  const ringR = Math.round(vh * (0.27 + burst * 0.03));
  const ringCy = cy - 4;
  ctx.save();
  ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Long tapered 8-point cyan starburst (sleek needle tips reaching near edges per IMG_2880!)
  const drawRay = (tipX: number, tipY: number, baseHalfW: number, color: string, blur = 0) => {
    const dx = tipX - cx;
    const dy = tipY - (cy + 4);
    const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const nx = (-dy / len) * baseHalfW;
    const ny = (dx / len) * baseHalfW;
    ctx.save();
    if (blur > 0) {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = blur;
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx + nx, cy + 4 + ny);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(cx - nx, cy + 4 - ny);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Diagonal needle rays (extending cleanly into all 4 quadrants)
  const diagTips: Array<[number, number]> = [
    [cx - dl, cy - dl],
    [cx + dl, cy - dl],
    [cx - dl, cy + dl],
    [cx + dl, cy + dl],
  ];
  for (const [tx, ty] of diagTips) {
    drawRay(tx, ty, 5.5, 'rgba(56, 189, 248, 0.85)', 6);
    drawRay(tx, ty, 2.2, '#E0F2FE');
  }

  // Horizontal & Vertical main starburst needles
  const cardinalTips: Array<[number, number, number]> = [
    [cx - mlH, cy + 4, 15],
    [cx + mlH, cy + 4, 15],
    [cx, cy + 4 - mlV, 14],
    [cx, cy + 4 + mlV, 14],
  ];
  for (const [tx, ty, bw] of cardinalTips) {
    drawRay(tx, ty, bw, 'rgba(14, 165, 233, 0.65)', 10);
    drawRay(tx, ty, bw * 0.62, '#38BDF8');
    drawRay(tx, ty, bw * 0.34, '#BAE6FD');
    drawRay(tx, ty, bw * 0.16, '#FFFFFF');
  }

  // 4. Orbiting crimson diamond sparkles & diagonal glints (IMG_2880 exact accents)
  const sparkSpecs: Array<[number, number, number, boolean]> = [
    [0.42, 6, 8, false],
    [-0.58, 7, 7, true],
    [2.62, 6, 8, true],
    [-2.42, 5, 5, false],
    [1.12, 4, 4, false],
    [3.88, 5, 5, false],
  ];
  for (const [ang, distAdd, arm, streak] of sparkSpecs) {
    const r = ringR + distAdd;
    const sx = Math.round(cx + Math.cos(ang) * r);
    const sy = Math.round(ringCy + Math.sin(ang) * r);
    drawCrimsonSparkle(ctx, sx, sy, arm, streak);
  }

  // 5. Crisp Kamen Rider henshin silhouette centered in front of burst (IMG_2880!)
  const rider = getRiderSilhouetteCanvas();
  if (rider) {
    ctx.drawImage(
      rider,
      Math.round(cx - rider.width / 2),
      Math.round(cy - rider.height / 2 + 2)
    );
  }

  // Brief crisp cyan-white flash pulse on entry
  if (local < 0.14) {
    const alpha = Math.round((1 - local / 0.14) * 3) / 4;
    if (alpha > 0) {
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha * 0.45})`;
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  drawScreenBorderFrame(ctx, vw, vh);
}

/**
 * Panel 06: Crisp cyan-framed READY / GO! banner over the newly revealed stage (240p).
 */
function drawReadyBannerStage(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  local: number,
  readyText: string
) {
  const cx = (vw / 2) | 0;
  const cy = (vh / 2) | 0;

  const text = readyText || 'READY / GO!';
  const textW = measurePixelText(text, 2, 2);
  const plaqueW = Math.min(vw - 28, textW + 36);
  const fullH = 34;

  let alpha = 1;
  let drawH = fullH;
  if (local < 0.2) {
    const e = easeOutCubic(local / 0.2);
    drawH = Math.max(10, Math.round(fullH * (0.45 + 0.55 * e)));
  } else if (local > 0.74) {
    alpha = clamp01(1 - (local - 0.74) / 0.26);
  }

  if (alpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const px = Math.round(cx - plaqueW / 2);
  const py = Math.round(cy - drawH / 2);
  drawPixelPlaque(
    ctx,
    px,
    py,
    plaqueW,
    drawH,
    '#0A192B',
    '#4FD7E8',
    '#A5F3FC',
    '#1B6B8A'
  );

  if (drawH >= fullH - 5) {
    const useScale = textW + 24 <= plaqueW ? 2 : 1;
    const tw = measurePixelText(text, useScale, 2);
    const th = 7 * useScale;
    drawPixelText(
      ctx,
      text,
      Math.round(cx - tw / 2),
      Math.round(cy - th / 2),
      useScale,
      '#FEFCE8',
      '#FACC15',
      '#F59E0B',
      '#03080F',
      2
    );
  }
  ctx.restore();
}

export interface TransitionFrameResult {
  /** Whether the screen is 100% opaque (safe to swap the underlying React scene) */
  isOpaque: boolean;
  /** Whether the optional subtitle caption should be visible */
  showSubtitle: boolean;
  /** Whether the transition is in the final READY overlay where clicks may pass through */
  isInteractiveReveal: boolean;
}

export function renderTransitionFrame(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  progress: number,
  options: TransitionRenderOptions
): TransitionFrameResult {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, vw, vh);

  const t = clamp01(progress);

  if (options.fast) {
    const revealEnd = options.showReadyBanner ? 0.84 : 1.0;
    if (t < 0.28) {
      const local = easeOutCubic(t / 0.28);
      const tipX = -26 + local * (vw + 190);
      drawChevronCurtain(ctx, vw, vh, tipX, 'RIGHT');
      drawNextTag(ctx, vw, vh, local > 0.28);
      return { isOpaque: false, showSubtitle: false, isInteractiveReveal: false };
    }
    if (t < 0.56) {
      const local = (t - 0.28) / 0.28;
      drawTransitionFlashStage(ctx, vw, vh, local);
      return { isOpaque: true, showSubtitle: true, isInteractiveReveal: false };
    }
    if (t < revealEnd) {
      const local = easeInOutCubic((t - 0.56) / (revealEnd - 0.56));
      const tipX = -135 + local * (vw + 160);
      drawChevronCurtain(ctx, vw, vh, tipX, 'LEFT');
      return { isOpaque: false, showSubtitle: false, isInteractiveReveal: false };
    }
    const local = (t - revealEnd) / (1 - revealEnd);
    drawReadyBannerStage(ctx, vw, vh, local, options.readyText);
    return { isOpaque: false, showSubtitle: false, isInteractiveReveal: true };
  }

  // Full 6-stage retro storyboard sequence matching IMG_2834, IMG_2879, IMG_2880, IMG_2881
  const s1End = 0.16; // 01 START WIPE
  const s2End = 0.34; // 02 SWEEP
  const s3End = 0.58; // 03 CENTER EMBLEM
  const s4End = 0.74; // 04 TRANSITION FLASH
  const s5End = options.showReadyBanner ? 0.87 : 1.0; // 05 REVEAL
  // s5End .. 1.0      // 06 STAGE READY

  if (t < s1End) {
    const local = easeOutCubic(t / s1End);
    const tipX = -26 + local * (vw + 190);
    drawChevronCurtain(ctx, vw, vh, tipX, 'RIGHT');
    drawNextTag(ctx, vw, vh, local > 0.25);
    return { isOpaque: false, showSubtitle: false, isInteractiveReveal: false };
  }

  if (t < s2End) {
    const local = (t - s1End) / (s2End - s1End);
    drawSweepStage(ctx, vw, vh, local);
    return { isOpaque: true, showSubtitle: false, isInteractiveReveal: false };
  }

  if (t < s3End) {
    const local = (t - s2End) / (s3End - s2End);
    drawCenterEmblemStage(ctx, vw, vh, local);
    return { isOpaque: true, showSubtitle: true, isInteractiveReveal: false };
  }

  if (t < s4End) {
    const local = (t - s3End) / (s4End - s3End);
    drawTransitionFlashStage(ctx, vw, vh, local);
    return { isOpaque: true, showSubtitle: false, isInteractiveReveal: false };
  }

  if (t < s5End) {
    const local = easeInOutCubic((t - s4End) / (s5End - s4End));
    const tipX = -135 + local * (vw + 160);
    drawChevronCurtain(ctx, vw, vh, tipX, 'LEFT');
    return { isOpaque: false, showSubtitle: false, isInteractiveReveal: false };
  }

  const local = (t - s5End) / (1 - s5End);
  drawReadyBannerStage(ctx, vw, vh, local, options.readyText);
  return { isOpaque: false, showSubtitle: false, isInteractiveReveal: true };
}

/**
 * Returns the normalized timestamp (0..1) where a user tap can skip straight
 * into the Stage 05 Reveal chevron wipe.
 */
export function getRevealStartProgress(fast: boolean): number {
  return fast ? 0.56 : 0.74;
}

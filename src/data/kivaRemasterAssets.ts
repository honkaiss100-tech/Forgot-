// High-detail Gothic pixel-art component renderers for Kamen Rider Kiva — Kiva Form
// Faithfully modeled after the attached TV-series references:
// - Kivat Bat III (99DA7CBE-ECA5-468A-BD48-B6B5906B37C1_a97567e2.jpeg)
// - Kiva Full Moon Emblem (E8DE9791-00D2-4A9B-93DE-AB5DC540DF8F_b51a640c.jpeg)
// - Kiva Belt & Hell's Gate Right-Leg Bat-Wing Seal Release (63265CF1-69DD-4295-A355-54C08F5AD7A8_cd41997b.jpeg)

export const KIVA_ATTACHED_EMBLEM_URL = '/assets/aistudio/E8DE9791-00D2-4A9B-93DE-AB5DC540DF8F_b51a640c.jpeg';

const OUTLINE = '#09070B';

function createPixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  return [cvs, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlineCanvas(cvs: HTMLCanvasElement, color = OUTLINE) {
  const ctx = cvs.getContext('2d');
  if (!ctx) return;
  const { width: w, height: h } = cvs;
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const isOpaque = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return src[(y * w + x) * 4 + 3] > 20;
  };
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(x, y)) continue;
      if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

// =====================================================================
// 1. KIVAT BAT III (76x40 crisp pixel art, 2 wing frames: OPEN / FLAP)
//    Gold face, fangs, green forehead gem, huge crimson eyes, black body,
//    gold-rimmed curved black wings with crisp white spider-web tracery!
// =====================================================================
export const KIVAT_W = 76;
export const KIVAT_H = 40;

const kivatCache = new Map<string, HTMLCanvasElement>();

export function getKivatCanvas(wingMode: 'OPEN' | 'FLAP' = 'OPEN'): HTMLCanvasElement | null {
  const key = `KIVAT_${wingMode}`;
  const cached = kivatCache.get(key);
  if (cached) return cached;
  const res = createPixelCanvas(KIVAT_W, KIVAT_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  const wingYOff = wingMode === 'FLAP' ? -5 : 0;
  const wingSquash = wingMode === 'FLAP' ? 0.72 : 1.0;

  // Draw left & right symmetrical curved bat wings with gold rim & white stained-glass tracery
  for (const dir of [-1, 1]) {
    const cx = 38;
    const baseY = 20;

    // Wing inner black web membrane
    for (let dx = 12; dx <= 35; dx++) {
      const t = (dx - 12) / 23;
      const topArc = Math.round((Math.sin(t * Math.PI) * -9 - (dx > 20 ? 3 : 0)) * wingSquash) + wingYOff;
      // Scalloped bottom bat-wing edge
      const scallop = Math.sin(t * Math.PI * 3) * 2.2;
      const botArc = Math.round((4 + t * 5 + scallop) * wingSquash) + wingYOff;
      const x = cx + dir * dx;
      const y0 = baseY + topArc;
      const h = Math.max(2, botArc - topArc);

      // Black stained-glass wing membrane
      px(ctx, x, y0, 1, h, '#18181B');
      if (dx % 4 === 0 && h > 4) {
        px(ctx, x, y0 + 2, 1, h - 3, '#27272A');
      }

      // Iconic thick metallic gold upper wing rim
      px(ctx, x, y0 - 1, 1, 2, t < 0.75 ? '#EAB308' : '#CA8A04');
      if (t > 0.2 && t < 0.68) px(ctx, x, y0 - 1, 1, 1, '#FEF08A');
      // Gold lower shoulder cuff near body
      if (dx < 16) px(ctx, x, y0 + h - 2, 1, 2, '#CA8A04');

      // White spider-web stained-glass tracery lines inside wings (signature Kivat detail!)
      if (
        (dx >= 15 && dx <= 32 && Math.abs((dx - 15) % 8 - 0) <= 0) ||
        (dx >= 15 && dx <= 33 && Math.abs(Math.sin(t * Math.PI * 2.2) * 3) < 0.8)
      ) {
        px(ctx, x, y0 + 2, 1, Math.max(1, h - 4), '#E2E8F0');
      }
    }
    // Curved white cross-rib arcs across wing
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const wx = cx + dir * Math.round(14 + f * 18);
      const wy1 = baseY + wingYOff + Math.round((-2 + Math.sin(f * Math.PI) * 7) * wingSquash);
      const wy2 = baseY + wingYOff + Math.round((4 - Math.sin(f * Math.PI) * 6) * wingSquash);
      px(ctx, wx, wy1, 1, 1, '#F8FAFC');
      px(ctx, wx, wy2, 1, 1, '#F8FAFC');
    }
    // Small white horn spike on upper wing elbow
    const sx = cx + dir * 16;
    const sy = baseY + wingYOff - Math.round(6 * wingSquash);
    px(ctx, sx, sy, 2, 3, '#E2E8F0');
    px(ctx, sx, sy - 1, 1, 1, '#FFFFFF');
  }

  // Bat lower claws / belt docking feet
  for (const fx of [29, 44]) {
    px(ctx, fx, 31, 4, 6, '#18181B');
    px(ctx, fx + 1, 31, 1, 5, '#3F3F46');
    px(ctx, fx + 3, 31, 1, 5, '#27272A');
    px(ctx, fx, 36, 4, 1, '#52525B');
  }

  // Gold bat ears with black/white web inner panels
  for (const dir of [-1, 1]) {
    const ex = 38 + dir * 7;
    px(ctx, ex - 3, 5, 6, 8, '#CA8A04');
    px(ctx, ex - 2, 4, 4, 9, '#EAB308');
    px(ctx, ex - 2, 4, 2, 2, '#FEF08A');
    px(ctx, ex - 1, 6, 3, 5, '#18181B');
    // Tiny white web line inside ear
    px(ctx, ex, 7, 1, 3, '#F8FAFC');
    px(ctx, ex - 1, 8, 3, 1, '#E2E8F0');
  }

  // Rounded central mechanical head (black bottom jaw + metallic gold brow/face mask)
  for (let y = 10; y <= 31; y++) {
    for (let x = 23; x <= 53; x++) {
      const dx = (x - 38) / 14.5;
      const dy = (y - 20.5) / 10.5;
      if (dx * dx + dy * dy <= 1) {
        if (y >= 25) {
          px(ctx, x, y, 1, 1, y >= 28 ? '#09090B' : '#18181B');
        } else {
          const col = dy < -0.55 ? '#FEF08A' : dx < -0.35 || dx > 0.35 ? '#CA8A04' : '#EAB308';
          px(ctx, x, y, 1, 1, col);
        }
      }
    }
  }
  // Open mechanical mouth recess (shows Fuestle slot!)
  px(ctx, 32, 25, 12, 3, '#09090B');
  px(ctx, 34, 26, 8, 1, '#7F1D1D');

  // Iconic sharp golden vampire fangs!
  px(ctx, 30, 23, 2, 5, '#FACC15');
  px(ctx, 30, 27, 1, 2, '#FEF08A');
  px(ctx, 44, 23, 2, 5, '#FACC15');
  px(ctx, 45, 27, 1, 2, '#FEF08A');

  // Emerald green forehead jewel (signature Kivat Bat III mark!)
  px(ctx, 35, 12, 6, 2, '#15803D');
  px(ctx, 36, 12, 4, 2, '#22C55E');
  px(ctx, 37, 12, 2, 1, '#86EFAC');

  // Huge faceted crimson-red compound eyes!
  for (const ecx of [32, 44]) {
    for (let y = 14; y <= 24; y++) {
      for (let x = ecx - 5; x <= ecx + 5; x++) {
        const dx = (x - ecx) / 4.8;
        const dy = (y - 19) / 4.8;
        const d = dx * dx + dy * dy;
        if (d <= 1) {
          const col =
            d < 0.18
              ? '#FCA5A5'
              : d < 0.45
                ? '#EF4444'
                : d < 0.78
                  ? '#DC2626'
                  : '#7F1D1D';
          px(ctx, x, y, 1, 1, col);
        }
      }
    }
    // Crisp specular eye glint
    px(ctx, ecx - 2, 16, 2, 2, '#FECACA');
    px(ctx, ecx - 1, 16, 1, 1, '#FFFFFF');
    // Subtle dark compound ring
    px(ctx, ecx - 2, 21, 4, 1, '#991B1B');
  }

  outlineCanvas(cvs, OUTLINE);
  kivatCache.set(key, cvs);
  return cvs;
}

// =====================================================================
// 2. WAKE UP FUESTLE (22x14 crimson/silver whistle)
// =====================================================================
export const FUESTLE_W = 22;
export const FUESTLE_H = 14;
let cachedFuestle: HTMLCanvasElement | null = null;
export function getWakeUpFuestleCanvas(): HTMLCanvasElement | null {
  if (cachedFuestle) return cachedFuestle;
  const res = createPixelCanvas(FUESTLE_W, FUESTLE_H);
  if (!res) return null;
  const [cvs, ctx] = res;
  // Silver mouthpiece & red armored whistle casing
  px(ctx, 1, 5, 5, 4, '#CBD5E1');
  px(ctx, 2, 5, 3, 1, '#FFFFFF');
  px(ctx, 6, 3, 12, 8, '#DC2626');
  px(ctx, 7, 3, 10, 2, '#FCA5A5');
  px(ctx, 7, 9, 10, 2, '#7F1D1D');
  // Gold whistle ridge & crimson core
  px(ctx, 9, 5, 6, 4, '#18181B');
  px(ctx, 10, 6, 4, 2, '#FACC15');
  // Rear attachment loop
  px(ctx, 18, 5, 3, 4, '#94A3B8');
  px(ctx, 19, 6, 1, 2, '#18181B');
  outlineCanvas(cvs, OUTLINE);
  cachedFuestle = cvs;
  return cvs;
}

// =====================================================================
// 3. KIVA BELT STRAP & FUESTLE HOLSTERS (104x28)
//    Pairs directly behind Kivat Bat III during Phase 02 close-up!
// =====================================================================
export const KIVA_BELT_W = 104;
export const KIVA_BELT_H = 28;
let cachedKivaBelt: HTMLCanvasElement | null = null;
export function getKivaBeltCanvas(): HTMLCanvasElement | null {
  if (cachedKivaBelt) return cachedKivaBelt;
  const res = createPixelCanvas(KIVA_BELT_W, KIVA_BELT_H);
  if (!res) return null;
  const [cvs, ctx] = res;
  // Dark burgundy/black armored leather belt strap
  px(ctx, 0, 8, 104, 12, '#2A0B12');
  px(ctx, 0, 7, 104, 2, '#7F1D1D');
  px(ctx, 0, 19, 104, 2, '#18181B');
  // Silver buckle rails framing center docking cradle
  px(ctx, 30, 5, 44, 18, '#3F3F46');
  px(ctx, 32, 6, 40, 16, '#18181B');
  px(ctx, 30, 5, 44, 2, '#CBD5E1');
  px(ctx, 30, 21, 44, 2, '#52525B');
  // Red inner glowing dock ring behind Kivat
  px(ctx, 38, 8, 28, 12, '#7F1D1D');
  px(ctx, 41, 10, 22, 8, '#DC2626');
  // Side Fuestle Holsters (Blue, Purple, Green/Gold — iconic Kiva belt look from reference!)
  const leftCols = ['#3B82F6', '#22C55E', '#A855F7'];
  leftCols.forEach((col, i) => {
    const x = 6 + i * 7;
    px(ctx, x, 5, 5, 16, '#52525B');
    px(ctx, x + 1, 6, 3, 12, col);
    px(ctx, x + 1, 6, 1, 6, '#FFFFFF');
  });
  const rightCols = ['#EF4444', '#FACC15', '#94A3B8'];
  rightCols.forEach((col, i) => {
    const x = 78 + i * 7;
    px(ctx, x, 5, 5, 16, '#52525B');
    px(ctx, x + 1, 6, 3, 12, col);
    px(ctx, x + 1, 6, 1, 6, '#FFFFFF');
  });
  outlineCanvas(cvs, OUTLINE);
  cachedKivaBelt = cvs;
  return cvs;
}

// =====================================================================
// 4. HELL'S GATE RIGHT-LEG ARMOR — SEPARATE HINGED LAYERS (Phase 03!)
//    Allows chains to visibly uncoil and bat-wing plates to open wide!
// =====================================================================
export const LEG_BASE_W = 48;
export const LEG_BASE_H = 84;
let cachedLegBase: HTMLCanvasElement | null = null;
export function getHellsGateLegBaseCanvas(): HTMLCanvasElement | null {
  if (cachedLegBase) return cachedLegBase;
  const res = createPixelCanvas(LEG_BASE_W, LEG_BASE_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  // Muscular black vampire bodysuit thigh & shin
  px(ctx, 14, 2, 20, 26, '#18181B');
  px(ctx, 16, 4, 6, 20, '#27272A');
  px(ctx, 15, 28, 18, 38, '#18181B');
  // Metallic silver knee guard with crimson eye-node
  px(ctx, 12, 22, 24, 13, '#64748B');
  px(ctx, 14, 23, 20, 10, '#94A3B8');
  px(ctx, 15, 23, 14, 2, '#F8FAFC');
  px(ctx, 20, 26, 8, 6, '#DC2626');
  px(ctx, 22, 27, 4, 3, '#FDE047');

  // Deep crimson glowing inner Hell's Gate core behind opening wings!
  for (let y = 36; y <= 62; y++) {
    for (let x = 18; x <= 30; x++) {
      const dx = (x - 24) / 6;
      const dy = (y - 49) / 13;
      const d = dx * dx + dy * dy;
      if (d < 1) {
        px(ctx, x, y, 1, 1, d < 0.25 ? '#FEF08A' : d < 0.58 ? '#EF4444' : '#7F1D1D');
      }
    }
  }
  // Golden Hell's Gate structural ribs inside the shin
  for (let ry = 38; ry <= 58; ry += 5) {
    px(ctx, 17, ry, 14, 2, '#CA8A04');
    px(ctx, 19, ry, 10, 1, '#FEF08A');
  }

  // Crimson & silver vampire greave cuff & armored boot
  px(ctx, 13, 64, 22, 9, '#991B1B');
  px(ctx, 15, 65, 18, 2, '#EF4444');
  px(ctx, 10, 72, 28, 9, '#18181B');
  px(ctx, 12, 74, 24, 4, '#7F1D1D');
  px(ctx, 14, 79, 24, 3, '#52525B');
  // Red sole fang accents
  px(ctx, 28, 74, 9, 4, '#DC2626');
  px(ctx, 32, 75, 4, 1, '#FCA5A5');

  outlineCanvas(cvs, OUTLINE);
  cachedLegBase = cvs;
  return cvs;
}

// Hinged crimson bat-wing armor flap ('LEFT' or 'RIGHT' side of right leg!)
export const WING_PLATE_W = 36;
export const WING_PLATE_H = 38;
const wingPlateCache = new Map<'LEFT' | 'RIGHT', HTMLCanvasElement>();
export function getHellsGateWingPlateCanvas(side: 'LEFT' | 'RIGHT'): HTMLCanvasElement | null {
  const cached = wingPlateCache.get(side);
  if (cached) return cached;
  const res = createPixelCanvas(WING_PLATE_W, WING_PLATE_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  for (let y = 2; y < 35; y++) {
    const ty = (y - 2) / 33;
    // Bat-wing scalloped outer edge silhouette
    const reach = Math.round(12 + Math.sin(ty * Math.PI) * 20 - Math.abs(Math.sin(ty * Math.PI * 2.5)) * 4);
    for (let dx = 0; dx < reach; dx++) {
      const x = side === 'RIGHT' ? dx : WING_PLATE_W - 1 - dx;
      const isEdge = dx >= reach - 3 || y < 5 || y > 32;
      const col = isEdge
        ? '#CBD5E1' // silver razor edge!
        : dx < 5
          ? '#7F1D1D'
          : dx % 5 === 0
            ? '#FACC15' // gold vein accent!
            : '#DC2626';
      px(ctx, x, y, 1, 1, col);
      // Bright bevel along upper ridge
      if (y <= 6 && dx < reach - 2) px(ctx, x, y, 1, 1, '#FCA5A5');
    }
  }
  outlineCanvas(cvs, OUTLINE);
  wingPlateCache.set(side, cvs);
  return cvs;
}

// Crisp silver Catena restraint chain link strip
export const CHAIN_W = 68;
export const CHAIN_H = 12;
let cachedChain: HTMLCanvasElement | null = null;
export function getCatenaChainCanvas(): HTMLCanvasElement | null {
  if (cachedChain) return cachedChain;
  const res = createPixelCanvas(CHAIN_W, CHAIN_H);
  if (!res) return null;
  const [cvs, ctx] = res;
  for (let i = 0; i < 7; i++) {
    const lx = 2 + i * 9;
    px(ctx, lx, 2, 10, 8, '#64748B');
    px(ctx, lx + 1, 2, 8, 2, '#F8FAFC');
    px(ctx, lx + 2, 4, 6, 4, '#09070B');
    px(ctx, lx + 1, 8, 8, 1, '#CBD5E1');
  }
  outlineCanvas(cvs, OUTLINE);
  cachedChain = cvs;
  return cvs;
}

// =====================================================================
// 5. PIXEL BAT SILHOUETTES (2 flap frames for Gothic night sky)
// =====================================================================
export const BAT_W = 24;
export const BAT_H = 12;
const batCache = new Map<string, HTMLCanvasElement>();
export function getPixelBatCanvas(up: boolean): HTMLCanvasElement | null {
  const key = up ? 'UP' : 'DOWN';
  const cached = batCache.get(key);
  if (cached) return cached;
  const res = createPixelCanvas(BAT_W, BAT_H);
  if (!res) return null;
  const [cvs, ctx] = res;
  // Body
  px(ctx, 10, 4, 4, 5, '#09070B');
  px(ctx, 10, 2, 1, 2, '#09070B');
  px(ctx, 13, 2, 1, 2, '#09070B');
  // Tiny crimson eye specks
  px(ctx, 11, 5, 1, 1, '#EF4444');
  px(ctx, 13, 5, 1, 1, '#EF4444');
  // Wings
  const wy = up ? 1 : 6;
  for (const dir of [-1, 1]) {
    px(ctx, 12 + dir * 3, up ? 3 : 5, 3, 3, '#09070B');
    px(ctx, 12 + dir * 6, wy, 4, 3, '#09070B');
    px(ctx, 12 + dir * 10, up ? 0 : 8, 2, 2, '#09070B');
  }
  batCache.set(key, cvs);
  return cvs;
}

// =====================================================================
// 6. KIVA BAT EMBLEM — Transparent alpha-keyed from user's exact JPEG!
//    (E8DE9791-00D2-4A9B-93DE-AB5DC540DF8F_b51a640c.jpeg)
// =====================================================================
let emblemPromise: Promise<{ crimson: HTMLCanvasElement | null; moonTint: HTMLCanvasElement | null }> | null = null;
let cachedEmblems: { crimson: HTMLCanvasElement | null; moonTint: HTMLCanvasElement | null } = {
  crimson: null,
  moonTint: null,
};

export function getLoadedKivaEmblems() {
  return cachedEmblems;
}

export function loadKivaEmblemCanvases(): Promise<{
  crimson: HTMLCanvasElement | null;
  moonTint: HTMLCanvasElement | null;
}> {
  if (emblemPromise) return emblemPromise;
  if (typeof window === 'undefined') return Promise.resolve(cachedEmblems);

  emblemPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const c1 = document.createElement('canvas');
        c1.width = size;
        c1.height = size;
        const ctx1 = c1.getContext('2d');
        const c2 = document.createElement('canvas');
        c2.width = size;
        c2.height = size;
        const ctx2 = c2.getContext('2d');
        if (!ctx1 || !ctx2) {
          resolve(cachedEmblems);
          return;
        }
        ctx1.drawImage(img, 0, 0, size, size);
        const data1 = ctx1.getImageData(0, 0, size, size);
        const data2 = ctx2.createImageData(size, size);
        const src = data1.data;
        const dst1 = data1.data;
        const dst2 = data2.data;
        for (let i = 0; i < src.length; i += 4) {
          const R = src[i];
          const G = src[i + 1];
          const B = src[i + 2];
          // Measure "redness" vs pure white background/glyph so white strips cleanly!
          const redness = Math.max(0, R - Math.max(G, B));
          const alpha = Math.min(255, Math.max(0, Math.round((redness - 18) * 2.1)));
          // Crimson crest version (impact flash & ground crater!)
          dst1[i] = Math.min(255, Math.round(R * 1.15));
          dst1[i + 1] = Math.min(255, Math.round(G * 0.65));
          dst1[i + 2] = Math.min(255, Math.round(B * 0.7));
          dst1[i + 3] = alpha;
          // Pale rose-white moonlight watermark version (etched inside Full Moon!)
          dst2[i] = 255;
          dst2[i + 1] = 228;
          dst2[i + 2] = 232;
          dst2[i + 3] = Math.round(alpha * 0.68);
        }
        ctx1.putImageData(data1, 0, 0);
        ctx2.putImageData(data2, 0, 0);
        cachedEmblems = { crimson: c1, moonTint: c2 };
      } catch {
        // graceful no-op
      }
      resolve(cachedEmblems);
    };
    img.onerror = () => resolve(cachedEmblems);
    img.src = KIVA_ATTACHED_EMBLEM_URL;
  });
  return emblemPromise;
}

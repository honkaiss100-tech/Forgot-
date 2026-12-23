/**
 * Kamen Rider Fourze Base States — Rider Rocket Drill Kick (RRDK) Asset Bank
 *
 * Extracted non-destructively into `/assets/fourze/rrdk/` without modifying
 * existing `/assets/fourze/base/*` or `/assets/fourze/finisher/*` assets.
 *
 * Source inspection & anatomy lock:
 *   - IMG_3354_7d13c233.png (1024×1024, 4×4): High-res Base States poses + Astro Switch Driver
 *   - IMG_3364_480d58f9.png (512×288, 6×4): Native crisp pixel-art Rider Rocket Drill Kick frames
 *
 * STRICT EQUIPMENT PLACEMENT:
 *   - Orange Rocket Module = anatomical RIGHT ARM (viewer's LEFT).
 *   - Yellow/Silver Drill Module = anatomical LEFT LEG (viewer's RIGHT).
 *   - Blue X = RIGHT shin, Yellow Triangle = LEFT shin.
 *   - NEVER mirror / flipX any Fourze sprite.
 */

export const FOURZE_EMBLEM_URL = '/assets/emblems/13_fourze.png';
export const FOURZE_CUTIN_FACE_URL = '/assets/fourze/rrdk/cutin_face.png';
export const FOURZE_CUTIN_BELT_URL = '/assets/fourze/rrdk/cutin_belt.png';
export const FOURZE_CUTIN_KICK_URL = '/assets/fourze/rrdk/fin_13.png';

export interface FourzeAnchorSpec {
  /** Normalized [x, y] of Rocket exhaust nozzle inside frame bbox (0..1) */
  rocket?: [number, number];
  /** Normalized [x, y] of Drill tip inside frame bbox (0..1) */
  drill?: [number, number];
  /** Normalized [x, y] of Astro Switch Driver belt inside frame bbox (0..1) */
  belt?: [number, number];
  /** Grounded baseline (true = feet sit at y=0, false = airborne centered) */
  grounded?: boolean;
}

/**
 * Curated subset of verified finisher frames (rejected fin_01, fin_02, fin_07, fin_18
 * where modules are absent or mismatched during the Rocket+Drill sequence).
 */
export const RRDK_CURATED_FIN_INDICES = [
  0, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23,
] as const;

export const RRDK_CURATED_BASE_INDICES = [0, 8, 9, 10, 11, 15] as const;

export const RRDK_FIN_ANCHORS: Partial<Record<number, FourzeAnchorSpec>> = {
  0: { rocket: [0.14, 0.72], belt: [0.46, 0.52], grounded: true },
  3: { rocket: [0.14, 0.72], belt: [0.58, 0.52], grounded: true },
  4: { rocket: [0.14, 0.78], belt: [0.52, 0.52], grounded: true },
  5: { rocket: [0.15, 0.72], belt: [0.52, 0.50], grounded: true },
  6: { rocket: [0.14, 0.72], grounded: false },
  8: { rocket: [0.16, 0.62], drill: [0.64, 0.90], grounded: false },
  9: { rocket: [0.16, 0.62], grounded: false },
  10: { rocket: [0.14, 0.52], drill: [0.42, 0.94], grounded: false },
  11: { rocket: [0.10, 0.44], drill: [0.95, 0.80], grounded: false },
  12: { rocket: [0.10, 0.50], drill: [0.95, 0.86], grounded: false },
  13: { rocket: [0.06, 0.36], drill: [0.92, 0.74], grounded: false },
  14: { rocket: [0.08, 0.36], drill: [0.94, 0.70], grounded: false },
  15: { rocket: [0.06, 0.54], drill: [0.92, 0.54], grounded: false },
  16: { rocket: [0.08, 0.54], drill: [0.92, 0.52], grounded: false },
  17: { rocket: [0.10, 0.52], drill: [0.96, 0.54], grounded: false },
  19: { rocket: [0.10, 0.58], drill: [0.94, 0.86], grounded: false },
  20: { rocket: [0.22, 0.76], grounded: true },
  21: { rocket: [0.22, 0.78], grounded: true },
  22: { rocket: [0.22, 0.76], grounded: true },
  23: { belt: [0.50, 0.52], grounded: true },
};

export interface FourzeRrdkAssetBank {
  fin: Record<number, HTMLImageElement>;
  finFlash: Record<number, HTMLCanvasElement>;
  base: Record<number, HTMLImageElement>;
  loadedCount: number;
  ready: boolean;
}

const bank: FourzeRrdkAssetBank = {
  fin: {},
  finFlash: {},
  base: {},
  loadedCount: 0,
  ready: false,
};

let loadStarted = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

function makeFlashCanvas(img: HTMLImageElement, color = '#FFF7ED'): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

export function preloadFourzeRrdkAssets(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  const totalExpected = RRDK_CURATED_FIN_INDICES.length + RRDK_CURATED_BASE_INDICES.length;
  const markLoaded = () => {
    bank.loadedCount += 1;
    if (bank.loadedCount >= Math.min(8, totalExpected)) {
      bank.ready = true;
    }
    notify();
  };

  RRDK_CURATED_FIN_INDICES.forEach((idx) => {
    const pad = String(idx).padStart(2, '0');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      bank.fin[idx] = img;
      const fl = makeFlashCanvas(img);
      if (fl) bank.finFlash[idx] = fl;
      markLoaded();
    };
    img.onerror = markLoaded;
    img.src = `/assets/fourze/rrdk/fin_${pad}.png`;
  });

  RRDK_CURATED_BASE_INDICES.forEach((idx) => {
    const pad = String(idx).padStart(2, '0');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      bank.base[idx] = img;
      markLoaded();
    };
    img.onerror = markLoaded;
    img.src = `/assets/fourze/rrdk/base_${pad}.png`;
  });
}

export function getFourzeRrdkAssetBank(): FourzeRrdkAssetBank {
  preloadFourzeRrdkAssets();
  return bank;
}

export function subscribeFourzeRrdkAssets(listener: () => void): () => void {
  preloadFourzeRrdkAssets();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

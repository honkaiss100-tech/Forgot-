/**
 * Crisp pixel-art asset bank for Kamen Rider W CycloneJoker (PR-016)
 * Primary source: IMG_3385_bf75ac52.png (4x4 = 16 series-accurate poses)
 *
 * Complementary half-body split PNGs share identical canvas dimensions so
 * drawing both at offset (0, 0) reconstructs ONE exact complete Rider W:
 * - Standing split (from cell 15): 165 x 227
 * - Aerial kick split (from cell 10): 227 x 213
 * Scarf is strictly attached to the Cyclone (left) half only.
 */

export const W_CJ_BASE = '/assets/w/cj';
export const W_EMBLEM_URL = '/assets/emblems/11_double.png';

export const W_CJ_FRAME_COUNT = 16;

export const W_CJ_POSE = {
  IDLE: 0,
  DRIVER_RING: 1,
  GUARD_STANCE: 2,
  CROUCH_WIND: 3,
  RUN: 4,
  JUMP_LAUNCH: 5,
  AIR_CHARGE: 6,
  CRACK_START: 7,
  CRACK_SPLIT: 8,
  AIR_TUCK: 9,
  KICK_DIVE_1: 10,
  KICK_DIVE_2: 11,
  SIDE_KICK: 12,
  LAND_DUST: 13,
  RECOVER_KNEEL: 14,
  VICTORY_POINT: 15,
} as const;

export const W_CJ_URLS = {
  cutinFace: `${W_CJ_BASE}/cutin_face.png`,
  cutinDriver: `${W_CJ_BASE}/cutin_driver.png`,
  splitStandCyclone: `${W_CJ_BASE}/split_stand_cyclone.png`,
  splitStandJoker: `${W_CJ_BASE}/split_stand_joker.png`,
  splitKickCyclone: `${W_CJ_BASE}/split_kick_cyclone.png`,
  splitKickJoker: `${W_CJ_BASE}/split_kick_joker.png`,
  frame: (idx: number) => `${W_CJ_BASE}/w_${String(idx).padStart(2, '0')}.png`,
} as const;

export const W_SPLIT_STAND_DIM = { w: 165, h: 227 } as const;
export const W_SPLIT_KICK_DIM = { w: 227, h: 213 } as const;

export interface WCjSpriteEntry {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tintGreen: HTMLCanvasElement;
  tintPurple: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface WCjAssetBank {
  frames: Array<WCjSpriteEntry | null>;
  splitStandCyclone: WCjSpriteEntry | null;
  splitStandJoker: WCjSpriteEntry | null;
  splitKickCyclone: WCjSpriteEntry | null;
  splitKickJoker: WCjSpriteEntry | null;
  ready: boolean;
}

function makeTintedCanvas(img: HTMLImageElement, color: string, alpha = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function buildEntry(img: HTMLImageElement): WCjSpriteEntry {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const normal = document.createElement('canvas');
  normal.width = width;
  normal.height = height;
  const ctx = normal.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
  }
  return {
    normal,
    flash: makeTintedCanvas(img, '#FFFFFF', 0.92),
    tintGreen: makeTintedCanvas(img, '#4ADE80', 0.85),
    tintPurple: makeTintedCanvas(img, '#C084FC', 0.85),
    width,
    height,
  };
}

let cachedBank: WCjAssetBank | null = null;
let loadPromise: Promise<WCjAssetBank> | null = null;

function createEmptyBank(): WCjAssetBank {
  return {
    frames: new Array<WCjSpriteEntry | null>(W_CJ_FRAME_COUNT).fill(null),
    splitStandCyclone: null,
    splitStandJoker: null,
    splitKickCyclone: null,
    splitKickJoker: null,
    ready: false,
  };
}

export function getWCjAssetBankSync(): WCjAssetBank {
  if (!cachedBank) {
    cachedBank = createEmptyBank();
  }
  return cachedBank;
}

export function preloadWCjAssets(): Promise<WCjAssetBank> {
  if (typeof window === 'undefined') {
    return Promise.resolve(createEmptyBank());
  }
  if (!cachedBank) {
    cachedBank = createEmptyBank();
  }
  if (cachedBank.ready) {
    return Promise.resolve(cachedBank);
  }
  if (loadPromise) {
    return loadPromise;
  }

  const bank = cachedBank;
  const tasks: Promise<void>[] = [];

  const loadOne = (url: string, assign: (entry: WCjSpriteEntry) => void) => {
    tasks.push(
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          try {
            assign(buildEntry(img));
          } finally {
            resolve();
          }
        };
        img.onerror = () => resolve();
        img.src = url;
      })
    );
  };

  for (let i = 0; i < W_CJ_FRAME_COUNT; i++) {
    loadOne(W_CJ_URLS.frame(i), (entry) => {
      bank.frames[i] = entry;
    });
  }

  loadOne(W_CJ_URLS.splitStandCyclone, (entry) => {
    bank.splitStandCyclone = entry;
  });
  loadOne(W_CJ_URLS.splitStandJoker, (entry) => {
    bank.splitStandJoker = entry;
  });
  loadOne(W_CJ_URLS.splitKickCyclone, (entry) => {
    bank.splitKickCyclone = entry;
  });
  loadOne(W_CJ_URLS.splitKickJoker, (entry) => {
    bank.splitKickJoker = entry;
  });

  // Warm cut-in close-ups into browser cache
  for (const url of [W_CJ_URLS.cutinFace, W_CJ_URLS.cutinDriver, W_EMBLEM_URL]) {
    tasks.push(
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = url;
      })
    );
  }

  loadPromise = Promise.all(tasks).then(() => {
    bank.ready = true;
    return bank;
  });
  return loadPromise;
}

/**
 * Retrieve a crisp CycloneJoker battle frame (triggers lazy preload once).
 * Returns null only before the image finishes loading so renderers can fall back seamlessly.
 */
export function getWCjBattleFrame(index: number): WCjSpriteEntry | null {
  if (typeof window === 'undefined') return null;
  const bank = getWCjAssetBankSync();
  const entry = bank.frames[index] ?? null;
  if (!entry && !loadPromise) {
    void preloadWCjAssets();
  }
  return entry;
}

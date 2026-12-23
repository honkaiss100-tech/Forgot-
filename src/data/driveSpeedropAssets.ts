/**
 * Asset catalog & offscreen pixel-art cache for Kamen Rider Drive's
 * SPEEDROP (スピードロップ) cinematic finisher animation.
 *
 * All sprites are pre-extracted with hard-edged pixel outlines and unified scale:
 * - Drive Type Speed (24 frames): IMG_3342_695325ea.png
 * - Tridoron (24 angles/states): IMG_3343_96219193.png
 * - Alloy / Spinning Wheels (6 frames): IMG_3344_6d27b705.png
 */

export interface SpeedropSpriteEntry {
  normal: HTMLCanvasElement;
  tintRed: HTMLCanvasElement;
  tintWhite: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface SpeedropAssetBank {
  drive: Array<SpeedropSpriteEntry | null>;
  car: Array<SpeedropSpriteEntry | null>;
  wheels: Array<HTMLCanvasElement | null>;
  ready: boolean;
}

export const DRIVE_FRAME_COUNT = 24;
export const TRIDORON_FRAME_COUNT = 24;
export const WHEEL_FRAME_COUNT = 6;

/**
 * Semantic frame map for IMG_3342 (Drive Type Speed, 6 cols x 4 rows)
 */
export const DRIVE_SPEEDROP_FRAME = {
  IDLE: 0,
  DRIVER_REACH: 1,
  DRIVER_TAP: 2,
  CROUCH_START: 3,
  SPRINT_LEAN: 4,
  SPRINT_FAST: 5,
  RUN_1: 6,
  RUN_2: 7,
  AIR_TUCK_1: 8,
  AIR_TUCK_2: 9,
  AIR_DROP: 10,
  JUMP_CROUCH: 11,
  JUMP_RISE: 12,
  JUMP_LEAP: 13,
  KICK_CHAMBER: 14,
  KICK_COMPACT: 15,
  KICK_HIGH: 16,
  KICK_SPEEDROP: 17,
  RECOIL_CROUCH: 18,
  SLIDE_1: 19,
  SLIDE_2: 20,
  RISE_READY: 21,
  HIP_CONFIDENT: 22,
  VICTORY: 23,
} as const;

export interface TridoronViewChoice {
  index: number;
  flipX: boolean;
  /** Whether the rear taillights face the camera (for brake/exhaust glow placement) */
  isRearFacing: boolean;
  /** Whether headlights face the camera (for beam flare placement) */
  isFrontFacing: boolean;
  /** Approximate nose direction on screen (-1 left, 0 center, 1 right) */
  noseDirX: number;
}

/**
 * Selects the exact Tridoron sprite index & horizontal mirror matching a
 * continuous 2D screen-space velocity vector `(vx, vy)`.
 *
 * Uses all 8 compass sectors plus high-speed wheel-blur and headlight-lit frames
 * so Tridoron orbits smoothly 360° around the enemy without teleporting or flipping backward.
 */
export function pickTridoronView(
  vx: number,
  vy: number,
  speedNorm: number,
  animTick: number,
  braking = false
): TridoronViewChoice {
  const angle = Math.atan2(vy, vx); // -PI..PI, 0 = right, +PI/2 = down (toward camera), -PI/2 = up (away)
  const sector = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
  const spinFrame = [9, 10, 11][Math.floor(animTick) % 3];
  const highSpeed = speedNorm > 0.65 && !braking;

  switch (sector) {
    case 0: // East: moving RIGHT
      return {
        index: 2,
        flipX: false,
        isRearFacing: false,
        isFrontFacing: false,
        noseDirX: 1,
      };
    case 1: // South-East: moving DOWN-RIGHT (toward camera right)
      return {
        index: highSpeed ? (Math.floor(animTick) % 2 === 0 ? 17 : spinFrame) : 17,
        flipX: highSpeed && Math.floor(animTick) % 2 !== 0,
        isRearFacing: false,
        isFrontFacing: true,
        noseDirX: 1,
      };
    case 2: // South: moving STRAIGHT TOWARD camera
      return {
        index: 1,
        flipX: false,
        isRearFacing: false,
        isFrontFacing: true,
        noseDirX: 0,
      };
    case 3: // South-West: moving DOWN-LEFT (toward camera left)
      return {
        index: highSpeed ? (Math.floor(animTick) % 2 === 0 ? 23 : spinFrame) : 23,
        flipX: false,
        isRearFacing: false,
        isFrontFacing: true,
        noseDirX: -1,
      };
    case 4: // West: moving LEFT
      return {
        index: 3,
        flipX: false,
        isRearFacing: false,
        isFrontFacing: false,
        noseDirX: -1,
      };
    case 5: // North-West: moving UP-LEFT (away from camera left)
      return {
        index: Math.floor(animTick) % 2 === 0 ? 4 : 16,
        flipX: true,
        isRearFacing: true,
        isFrontFacing: false,
        noseDirX: -1,
      };
    case 6: // North: moving STRAIGHT AWAY from camera
      return {
        index: 5,
        flipX: false,
        isRearFacing: true,
        isFrontFacing: false,
        noseDirX: 0,
      };
    case 7: // North-East: moving UP-RIGHT (away from camera right)
    default:
      return {
        index: Math.floor(animTick) % 2 === 0 ? 4 : 16,
        flipX: false,
        isRearFacing: true,
        isFrontFacing: false,
        noseDirX: 1,
      };
  }
}

function buildEntryFromImage(img: HTMLImageElement, tintHex: string): SpeedropSpriteEntry | null {
  if (typeof document === 'undefined') return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;

  const normal = document.createElement('canvas');
  normal.width = w;
  normal.height = h;
  const nCtx = normal.getContext('2d');
  if (!nCtx) return null;
  nCtx.imageSmoothingEnabled = false;
  nCtx.drawImage(img, 0, 0, w, h);

  const tintRed = document.createElement('canvas');
  tintRed.width = w;
  tintRed.height = h;
  const rCtx = tintRed.getContext('2d');
  if (!rCtx) return null;
  rCtx.imageSmoothingEnabled = false;
  rCtx.drawImage(img, 0, 0, w, h);
  rCtx.globalCompositeOperation = 'source-in';
  rCtx.fillStyle = tintHex;
  rCtx.fillRect(0, 0, w, h);
  rCtx.globalCompositeOperation = 'source-over';

  const tintWhite = document.createElement('canvas');
  tintWhite.width = w;
  tintWhite.height = h;
  const wCtx = tintWhite.getContext('2d');
  if (!wCtx) return null;
  wCtx.imageSmoothingEnabled = false;
  wCtx.drawImage(img, 0, 0, w, h);
  wCtx.globalCompositeOperation = 'source-in';
  wCtx.fillStyle = '#FFFFFF';
  wCtx.fillRect(0, 0, w, h);
  wCtx.globalCompositeOperation = 'source-over';

  return { normal, tintRed, tintWhite, width: w, height: h };
}

function buildWheelCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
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
  return c;
}

const bank: SpeedropAssetBank = {
  drive: Array.from({ length: DRIVE_FRAME_COUNT }, () => null),
  car: Array.from({ length: TRIDORON_FRAME_COUNT }, () => null),
  wheels: Array.from({ length: WHEEL_FRAME_COUNT }, () => null),
  ready: false,
};

let loadStarted = false;
let loadedCount = 0;
const totalCount = DRIVE_FRAME_COUNT + TRIDORON_FRAME_COUNT + WHEEL_FRAME_COUNT;
const listeners = new Set<() => void>();

function notify() {
  if (loadedCount >= totalCount && !bank.ready) {
    bank.ready = true;
  }
  listeners.forEach((fn) => fn());
}

function loadOne(
  url: string,
  onImg: (img: HTMLImageElement) => void
) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    onImg(img);
    loadedCount++;
    notify();
  };
  img.onerror = () => {
    loadedCount++;
    notify();
  };
  img.src = url;
}

export function preloadDriveSpeedropAssets(): SpeedropAssetBank {
  if (loadStarted || typeof window === 'undefined') return bank;
  loadStarted = true;

  for (let i = 0; i < DRIVE_FRAME_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/drive/speedrop/drive_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.drive[idx] = buildEntryFromImage(img, '#EF4444');
    });
  }

  for (let i = 0; i < TRIDORON_FRAME_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/drive/speedrop/tridoron_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.car[idx] = buildEntryFromImage(img, '#DC2626');
    });
  }

  for (let i = 0; i < WHEEL_FRAME_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/drive/speedrop/wheel_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.wheels[idx] = buildWheelCanvas(img);
    });
  }

  return bank;
}

export function getDriveSpeedropAssetBank(): SpeedropAssetBank {
  if (!loadStarted) preloadDriveSpeedropAssets();
  return bank;
}

export function subscribeDriveSpeedropAssets(listener: () => void): () => void {
  preloadDriveSpeedropAssets();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

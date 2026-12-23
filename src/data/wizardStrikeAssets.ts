/**
 * Asset catalog & crisp offscreen pixel-art cache for Kamen Rider Wizard Flame Style
 * — STRIKE WIZARD cinematic finisher.
 *
 * Extracted at unified pixel density from the supplied sheets:
 * - Standard Flame Style (16 frames): IMG_3347_f8685154.png
 * - Finisher Flame Style (16 frames): IMG_3350_5eeb1ece.png
 * - Red Magical Circle VFX (16 frames): IMG_3349_5b96023f.png
 */

export interface WizardSpriteEntry {
  normal: HTMLCanvasElement;
  tintRed: HTMLCanvasElement;
  tintGold: HTMLCanvasElement;
  tintWhite: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface WizardAssetBank {
  standard: Array<WizardSpriteEntry | null>;
  finisher: Array<WizardSpriteEntry | null>;
  circle: Array<HTMLCanvasElement | null>;
  ready: boolean;
}

export const WIZARD_STD_COUNT = 16;
export const WIZARD_FIN_COUNT = 16;
export const WIZARD_CIRCLE_COUNT = 16;

export const WIZARD_PORTRAIT_URL = '/assets/wizard/portrait_face.png';
export const WIZARD_EMBLEM_URL = '/assets/emblems/14_wizard.png';

/** Semantic frame indices for IMG_3347 (Standard Flame Style, 4x4) */
export const WIZARD_STD_FRAME = {
  IDLE: 0,
  RING_CHECK: 1,
  WALK: 2,
  RUN: 3,
  STANCE: 4,
  PUNCH: 5,
  GUARD: 6,
  SWORDSLASH: 7,
  RING_ACTIVATE: 8,
  FIREBALL_CAST: 9,
  RING_SEAL: 10,
  DASH: 11,
  JUMP_OPEN: 12,
  FLYING_KICK: 13,
  DAMAGE: 14,
  VICTORY_WAVE: 15,
} as const;

/** Semantic frame indices for IMG_3350 (Finisher Flame Style, 4x4) */
export const WIZARD_FIN_FRAME = {
  READY: 0,
  DRIVER_ACTIVATE: 1,
  SUMMON_CIRCLE: 2,
  CROUCH_PUSH: 3,
  DASH_LAUNCH: 4,
  LEAP_RISE_1: 5,
  LEAP_RISE_2: 6,
  BLAZING_BOOTS: 7,
  AIR_COIL_1: 8,
  AIR_COIL_2: 9,
  KICK_CHAMBER: 10,
  KICK_EXTEND: 11,
  STRIKE_WIZARD: 12,
  FOLLOW_THROUGH: 13,
  LANDING_SLIDE: 14,
  VICTORY: 15,
} as const;

function buildTintCanvas(img: HTMLImageElement, color: string): HTMLCanvasElement | null {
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

function buildEntry(img: HTMLImageElement): WizardSpriteEntry | null {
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

  const tintRed = buildTintCanvas(img, '#EF4444');
  const tintGold = buildTintCanvas(img, '#F59E0B');
  const tintWhite = buildTintCanvas(img, '#FEF2F2');
  if (!tintRed || !tintGold || !tintWhite) return null;

  return { normal, tintRed, tintGold, tintWhite, width: w, height: h };
}

function buildPlain(img: HTMLImageElement): HTMLCanvasElement | null {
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

const bank: WizardAssetBank = {
  standard: Array.from({ length: WIZARD_STD_COUNT }, () => null),
  finisher: Array.from({ length: WIZARD_FIN_COUNT }, () => null),
  circle: Array.from({ length: WIZARD_CIRCLE_COUNT }, () => null),
  ready: false,
};

let loadStarted = false;
let loadedCount = 0;
const totalCount = WIZARD_STD_COUNT + WIZARD_FIN_COUNT + WIZARD_CIRCLE_COUNT;
const listeners = new Set<() => void>();

function notify() {
  if (loadedCount >= totalCount && !bank.ready) {
    bank.ready = true;
  }
  listeners.forEach((fn) => fn());
}

function loadOne(url: string, cb: (img: HTMLImageElement) => void) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    cb(img);
    loadedCount++;
    notify();
  };
  img.onerror = () => {
    loadedCount++;
    notify();
  };
  img.src = url;
}

export function preloadWizardStrikeAssets(): WizardAssetBank {
  if (loadStarted || typeof window === 'undefined') return bank;
  loadStarted = true;

  for (let i = 0; i < WIZARD_STD_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/wizard/standard_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.standard[idx] = buildEntry(img);
    });
  }
  for (let i = 0; i < WIZARD_FIN_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/wizard/finisher_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.finisher[idx] = buildEntry(img);
    });
  }
  for (let i = 0; i < WIZARD_CIRCLE_COUNT; i++) {
    const idx = i;
    loadOne(`/assets/wizard/circle_${String(idx).padStart(2, '0')}.png`, (img) => {
      bank.circle[idx] = buildPlain(img);
    });
  }
  return bank;
}

export function getWizardStrikeAssetBank(): WizardAssetBank {
  if (!loadStarted) preloadWizardStrikeAssets();
  return bank;
}

export function subscribeWizardStrikeAssets(listener: () => void): () => void {
  preloadWizardStrikeAssets();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

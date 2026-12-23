import { AnimState } from '../types/game';

/**
 * Kamen Rider Fourze Base States (PR-010, formMode !== 'FINAL')
 * Master sprite height normalized to 128px from user-supplied transparent RGBA sheets:
 *   - IMG_3323_0cba634d.png (24 Base States combat frames, B01–B24)
 *   - IMG_3326_9c77d5e0.png (24 Rider Rocket Drill Kick finisher frames, F01–F24)
 *
 * STRICT ANATOMY INVARIANT:
 *   - Orange Rocket Module = anatomical RIGHT ARM (viewer's LEFT).
 *   - Yellow/Silver Drill Module = anatomical LEFT LEG (viewer's RIGHT).
 *   - NEVER flipX / mirror any Fourze sprite with Astro Modules attached.
 */
export const FOURZE_SPRITE_BASE_HEIGHT = 128;

export const FOURZE_SOURCE_SHEETS = {
  base: {
    file: '/assets/aistudio/IMG_3323_0cba634d.png',
    label: 'Base States Combat Sheet (6×4 · 24F)',
    downloadName: 'fourze_base_states_24f.png',
  },
  finisher: {
    file: '/assets/aistudio/IMG_3326_9c77d5e0.png',
    label: 'Rider Rocket Drill Kick Sheet (6×4 · 24F)',
    downloadName: 'fourze_rocket_drill_kick_24f.png',
  },
} as const;

export type FourzeBaseFrameKey =
  | 'B01' | 'B02' | 'B03' | 'B04' | 'B05' | 'B06'
  | 'B07' | 'B08' | 'B09' | 'B10' | 'B11' | 'B12'
  | 'B13' | 'B14' | 'B15' | 'B16' | 'B17' | 'B18'
  | 'B19' | 'B20' | 'B21' | 'B22' | 'B23' | 'B24';

export type FourzeFinisherFrameKey =
  | 'F01' | 'F02' | 'F03' | 'F04' | 'F05' | 'F06'
  | 'F07' | 'F08' | 'F09' | 'F10' | 'F11' | 'F12'
  | 'F13' | 'F14' | 'F15' | 'F16' | 'F17' | 'F18'
  | 'F19' | 'F20' | 'F21' | 'F22' | 'F23' | 'F24';

export type FourzeAnyFrameKey = FourzeBaseFrameKey | FourzeFinisherFrameKey;

export interface FourzeFrameAsset {
  key: FourzeAnyFrameKey;
  sheet: 'BASE' | 'FINISHER';
  index: number; // 1..24
  file: string;
  label: string;
  phaseLabel?: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  airborne: boolean;
  hasRocket: boolean;
  hasDrill: boolean;
  /** Normalized [x, y] anchor of Rocket exhaust nozzle inside sprite bbox (0..1) */
  rocketNozzleAnchor?: [number, number];
  /** Normalized [x, y] anchor of Drill Module tip inside sprite bbox (0..1) */
  drillTipAnchor?: [number, number];
  /** Normalized [x, y] anchor of Fourze Driver belt inside sprite bbox (0..1) */
  driverAnchor?: [number, number];
}

function makeBaseFrame(
  index: number,
  label: string,
  width: number,
  height: number,
  footCenterFrac: number,
  options: Partial<Pick<FourzeFrameAsset, 'airborne' | 'hasRocket' | 'hasDrill' | 'rocketNozzleAnchor'>> = {}
): FourzeFrameAsset {
  const padded = String(index).padStart(2, '0');
  const key = `B${padded}` as FourzeBaseFrameKey;
  const airborne = options.airborne ?? false;
  return {
    key,
    sheet: 'BASE',
    index,
    file: `/assets/fourze/base/fz_base_${padded}.png`,
    label,
    width,
    height,
    pivotX: airborne ? Math.round(width / 2) : Math.round(width * footCenterFrac),
    pivotY: airborne ? Math.round(height / 2) : height - 1,
    airborne,
    hasRocket: options.hasRocket ?? false,
    hasDrill: options.hasDrill ?? false,
    rocketNozzleAnchor: options.rocketNozzleAnchor,
    driverAnchor: [0.48, 0.56],
  };
}

function makeFinisherFrame(
  index: number,
  label: string,
  phaseLabel: string,
  width: number,
  height: number,
  footCenterFrac: number,
  options: Partial<
    Pick<FourzeFrameAsset, 'airborne' | 'hasRocket' | 'hasDrill' | 'rocketNozzleAnchor' | 'drillTipAnchor' | 'driverAnchor'>
  > = {}
): FourzeFrameAsset {
  const padded = String(index).padStart(2, '0');
  const key = `F${padded}` as FourzeFinisherFrameKey;
  const airborne = options.airborne ?? false;
  return {
    key,
    sheet: 'FINISHER',
    index,
    file: `/assets/fourze/finisher/fz_fin_${padded}.png`,
    label,
    phaseLabel,
    width,
    height,
    pivotX: airborne ? Math.round(width / 2) : Math.round(width * footCenterFrac),
    pivotY: airborne ? Math.round(height / 2) : height - 1,
    airborne,
    hasRocket: options.hasRocket ?? false,
    hasDrill: options.hasDrill ?? false,
    rocketNozzleAnchor: options.rocketNozzleAnchor,
    drillTipAnchor: options.drillTipAnchor,
    driverAnchor: options.driverAnchor ?? [0.48, 0.56],
  };
}

export const FOURZE_BASE_FRAMES: Record<FourzeBaseFrameKey, FourzeFrameAsset> = {
  B01: makeBaseFrame(1, 'Idle Stance A', 95, 128, 0.49),
  B02: makeBaseFrame(2, 'Idle Stance B', 95, 128, 0.50),
  B03: makeBaseFrame(3, 'Guard Ready', 85, 127, 0.47),
  B04: makeBaseFrame(4, 'Run Stride 1', 103, 121, 0.50),
  B05: makeBaseFrame(5, 'Run Stride 2', 99, 126, 0.50),
  B06: makeBaseFrame(6, 'Run Stride 3', 89, 122, 0.50),
  B07: makeBaseFrame(7, 'Run Stride 4', 79, 124, 0.50),
  B08: makeBaseFrame(8, 'Battle Ready', 93, 128, 0.48),
  B09: makeBaseFrame(9, 'Punch Combo A', 107, 125, 0.44),
  B10: makeBaseFrame(10, 'Punch Combo B', 101, 127, 0.45),
  B11: makeBaseFrame(11, 'Rocket Equip', 98, 127, 0.50, { hasRocket: true, rocketNozzleAnchor: [0.05, 0.54] }),
  B12: makeBaseFrame(12, 'Rocket Punch!', 110, 128, 0.44, { hasRocket: true, rocketNozzleAnchor: [0.22, 0.45] }),
  B13: makeBaseFrame(13, 'Rocket Brace', 102, 128, 0.48, { hasRocket: true, rocketNozzleAnchor: [0.05, 0.52] }),
  B14: makeBaseFrame(14, 'Dash Lunge', 104, 117, 0.50, { airborne: false }),
  B15: makeBaseFrame(15, 'Aerial Jump', 100, 125, 0.50, { airborne: true }),
  B16: makeBaseFrame(16, 'Hurt / Recoil', 101, 124, 0.56),
  B17: makeBaseFrame(17, 'Recovery Brace', 70, 120, 0.47),
  B18: makeBaseFrame(18, 'Driver Check', 69, 130, 0.47),
  B19: makeBaseFrame(19, 'Switch On!', 68, 129, 0.49),
  B20: makeBaseFrame(20, 'Challenge Point', 101, 129, 0.43),
  B21: makeBaseFrame(21, 'Switch Ready', 89, 129, 0.48),
  B22: makeBaseFrame(22, 'Limit Break Prep', 92, 129, 0.49),
  B23: makeBaseFrame(23, 'Charge Stance', 89, 122, 0.45),
  B24: makeBaseFrame(24, 'UCHUU KITAAA!!', 112, 129, 0.50),
};

export const FOURZE_FINISHER_FRAMES: Record<FourzeFinisherFrameKey, FourzeFrameAsset> = {
  // Phase 1: Astro Switch Activation (F01–F04)
  F01: makeFinisherFrame(1, 'Base Ready', 'SWITCH ACT', 95, 129, 0.49),
  F02: makeFinisherFrame(2, 'Rocket On (R-Arm)', 'SWITCH ACT', 103, 128, 0.52, {
    hasRocket: true,
    rocketNozzleAnchor: [0.04, 0.58],
  }),
  F03: makeFinisherFrame(3, 'Driver Switch On', 'SWITCH ACT', 89, 127, 0.52),
  F04: makeFinisherFrame(4, 'Rocket + Drill Run', 'SWITCH ACT', 110, 121, 0.50, {
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.22, 0.36],
  }),

  // Phase 2: Limit Break Preparation (F05–F08)
  F05: makeFinisherFrame(5, 'Stride Charge', 'LIMIT BREAK', 96, 127, 0.50, {
    hasRocket: true,
    hasDrill: true,
  }),
  F06: makeFinisherFrame(6, 'Drive Forward', 'LIMIT BREAK', 93, 122, 0.50, {
    hasRocket: true,
    hasDrill: true,
  }),
  F07: makeFinisherFrame(7, 'Ignition Sprint', 'LIMIT BREAK', 87, 124, 0.50, {
    hasRocket: true,
    hasDrill: true,
  }),
  F08: makeFinisherFrame(8, 'Limit Break Lock', 'LIMIT BREAK', 93, 128, 0.48, {
    hasRocket: true,
    hasDrill: true,
  }),

  // Phase 3: Rocket Ignition & Vertical Ascent (F09–F12)
  F09: makeFinisherFrame(9, 'Booster Ready', 'ASCENT', 100, 125, 0.52, {
    hasRocket: true,
    rocketNozzleAnchor: [0.08, 0.68],
  }),
  F10: makeFinisherFrame(10, 'Takeoff Thrust', 'ASCENT', 96, 128, 0.50, {
    airborne: true,
    hasRocket: true,
    rocketNozzleAnchor: [0.10, 0.66],
  }),
  F11: makeFinisherFrame(11, 'Vertical Climb', 'ASCENT', 97, 129, 0.50, {
    airborne: true,
    hasRocket: true,
    rocketNozzleAnchor: [0.09, 0.65],
  }),
  F12: makeFinisherFrame(12, 'High Altitude Ascent', 'ASCENT', 94, 129, 0.50, {
    airborne: true,
    hasRocket: true,
    rocketNozzleAnchor: [0.08, 0.63],
  }),

  // Phase 4: Aerial Transition & Rotation (F13–F16)
  F13: makeFinisherFrame(13, 'Apex Hover', 'AERIAL TURN', 101, 129, 0.50, {
    airborne: true,
    hasRocket: true,
    rocketNozzleAnchor: [0.08, 0.50],
  }),
  F14: makeFinisherFrame(14, 'Target Lock', 'AERIAL TURN', 113, 117, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.12, 0.44],
  }),
  F15: makeFinisherFrame(15, 'Drill Swing Forward', 'AERIAL TURN', 113, 125, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.18, 0.40],
    drillTipAnchor: [0.97, 0.90],
  }),
  F16: makeFinisherFrame(16, 'Drill Charge Pivot', 'DRILL FOCUS', 123, 125, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.10, 0.42],
    drillTipAnchor: [0.97, 0.84],
  }),

  // Phase 5: Rider Rocket Drill Kick (F17–F18)
  F17: makeFinisherFrame(17, 'Rocket Drill Kick!', 'DRILL KICK', 134, 98, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.05, 0.48],
    drillTipAnchor: [0.96, 0.90],
  }),
  F18: makeFinisherFrame(18, 'Limit Break Dive', 'DRILL KICK', 119, 128, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.06, 0.45],
    drillTipAnchor: [0.95, 0.93],
  }),

  // Phase 6: Impact & Piercing Burst (F19–F20)
  F19: makeFinisherFrame(19, 'Drill Piercing Impact', 'IMPACT', 130, 116, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.04, 0.56],
    drillTipAnchor: [0.97, 0.86],
  }),
  F20: makeFinisherFrame(20, 'Follow-Through', 'IMPACT', 114, 126, 0.50, {
    airborne: true,
    hasRocket: true,
    hasDrill: true,
    rocketNozzleAnchor: [0.06, 0.52],
    drillTipAnchor: [0.96, 0.90],
  }),

  // Phase 7: Landing & Recovery (F21–F24)
  F21: makeFinisherFrame(21, 'Landing Touchdown', 'RECOVERY', 95, 129, 0.49),
  F22: makeFinisherFrame(22, 'Switch Release', 'RECOVERY', 92, 129, 0.48),
  F23: makeFinisherFrame(23, 'Power-Down Brace', 'RECOVERY', 89, 122, 0.44),
  F24: makeFinisherFrame(24, 'UCHUU KITAAA!!', 'VICTORY', 111, 129, 0.50),
};

export const FOURZE_ALL_FRAMES: Record<FourzeAnyFrameKey, FourzeFrameAsset> = {
  ...FOURZE_BASE_FRAMES,
  ...FOURZE_FINISHER_FRAMES,
};

export const FOURZE_BASE_FRAME_LIST: FourzeFrameAsset[] = Object.values(FOURZE_BASE_FRAMES);
export const FOURZE_FINISHER_FRAME_LIST: FourzeFrameAsset[] = Object.values(FOURZE_FINISHER_FRAMES);

// =============================================================================
// Runtime Crisp Offscreen Canvas Cache (normal / flash / tint)
// =============================================================================

export interface FourzeCachedCanvasPair {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
}

const fourzeCache = new Map<FourzeAnyFrameKey, FourzeCachedCanvasPair>();
const fourzeLoading = new Set<FourzeAnyFrameKey>();
const fourzeListeners = new Set<() => void>();
let fourzeCombatPreloadStarted = false;
let fourzeFinisherPreloadStarted = false;

function notifyFourzeListeners(): void {
  fourzeListeners.forEach((fn) => fn());
}

function buildFourzePairFromImage(img: HTMLImageElement): FourzeCachedCanvasPair | null {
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

  const flash = document.createElement('canvas');
  flash.width = w;
  flash.height = h;
  const fCtx = flash.getContext('2d');
  if (!fCtx) return null;
  fCtx.imageSmoothingEnabled = false;
  fCtx.drawImage(img, 0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-in';
  fCtx.fillStyle = '#FFF7ED';
  fCtx.fillRect(0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-over';

  const tint = document.createElement('canvas');
  tint.width = w;
  tint.height = h;
  const tCtx = tint.getContext('2d');
  if (!tCtx) return null;
  tCtx.imageSmoothingEnabled = false;
  tCtx.drawImage(img, 0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = '#38BDF8';
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  return { normal, flash, tint, width: w, height: h };
}

function loadFourzeFrame(frameKey: FourzeAnyFrameKey): void {
  if (typeof window === 'undefined' || fourzeCache.has(frameKey) || fourzeLoading.has(frameKey)) {
    return;
  }
  const asset = FOURZE_ALL_FRAMES[frameKey];
  if (!asset) return;
  fourzeLoading.add(frameKey);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const built = buildFourzePairFromImage(img);
    if (built) {
      fourzeCache.set(frameKey, built);
      notifyFourzeListeners();
    }
    fourzeLoading.delete(frameKey);
  };
  img.onerror = () => {
    fourzeLoading.delete(frameKey);
  };
  img.src = asset.file;
}

const COMBAT_PRELOAD_KEYS: FourzeAnyFrameKey[] = [
  'B01', 'B02', 'B04', 'B05', 'B06', 'B07',
  'B09', 'B10', 'B11', 'B12', 'B14', 'B16',
  'B19', 'B22', 'B23', 'B24',
  'F17', 'F18',
];

export function preloadFourzeCombatSprites(): void {
  if (fourzeCombatPreloadStarted || typeof window === 'undefined') return;
  fourzeCombatPreloadStarted = true;
  COMBAT_PRELOAD_KEYS.forEach(loadFourzeFrame);
}

export function preloadFourzeFinisherSprites(): void {
  if (fourzeFinisherPreloadStarted || typeof window === 'undefined') return;
  fourzeFinisherPreloadStarted = true;
  (Object.keys(FOURZE_FINISHER_FRAMES) as FourzeFinisherFrameKey[]).forEach(loadFourzeFrame);
}

export function getFourzeFrameCanvases(frameKey: FourzeAnyFrameKey): FourzeCachedCanvasPair | null {
  const existing = fourzeCache.get(frameKey);
  if (existing) return existing;
  preloadFourzeCombatSprites();
  loadFourzeFrame(frameKey);
  return null;
}

export function subscribeFourzeSpritesLoaded(listener: () => void): () => void {
  preloadFourzeCombatSprites();
  fourzeListeners.add(listener);
  return () => {
    fourzeListeners.delete(listener);
  };
}

/**
 * Maps game AnimState to Kamen Rider Fourze Base States' crisp 128px extracted frames.
 * Real 4-frame run cycle (B04–B07), Rocket Punch attacks (B11–B12), Switch On skill (B19/B22/B23),
 * iconic Rider Rocket Drill Kick preview (F17/F18), and UCHUU KITAAA!! victory (B24).
 */
export function mapAnimStateToFourzeFrame(anim: AnimState, frame: number): FourzeAnyFrameKey {
  const f = Math.abs(frame) % 4;
  switch (anim) {
    case 'IDLE':
      return f < 2 ? 'B01' : 'B02';
    case 'VICTORY':
      return 'B24';
    case 'RUN':
      return (['B04', 'B05', 'B06', 'B07'] as FourzeBaseFrameKey[])[f];
    case 'DASH':
      return 'B14';
    case 'ATTACK':
      return (['B09', 'B10', 'B11', 'B12'] as FourzeBaseFrameKey[])[f];
    case 'SLASH':
      return f < 2 ? 'B11' : 'B12';
    case 'SKILL':
      return (['B19', 'B22', 'B23', 'B19'] as FourzeBaseFrameKey[])[f];
    case 'FINISHER':
      return f < 2 ? 'F17' : 'F18';
    case 'DAMAGE':
    default:
      return 'B16';
  }
}

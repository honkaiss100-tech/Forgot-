import { AnimState } from '../types/game';

export const ZIO_SPRITE_BASE_HEIGHT = 128;

export interface ZioPoseAsset {
  key: string;
  file: string;
  label: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  airborne: boolean;
  sourceBox: [number, number, number, number];
  sourceBodyBox: [number, number, number, number];
}

export interface ZioVfxAsset {
  key: string;
  file: string;
  label: string;
  sourcePose: string;
  width: number;
  height: number;
  anchorDx: number;
  anchorDy: number;
  category: 'DRIVER_AURA' | 'CLOCK_KATAKANA' | 'IMPACT_DUST' | 'COMBAT';
}

export type ZioBasePoseKey =
  | 'zio_idle'
  | 'zio_run'
  | 'zio_dash'
  | 'zio_atk_sword'
  | 'zio_atk_gun'
  | 'zio_hurt'
  | 'zio_prep'
  | 'zio_time_break';

export type ZioFinisherPoseKey =
  | 'zio_finisher_01_activation'
  | 'zio_finisher_02_rotation'
  | 'zio_finisher_03_ready'
  | 'zio_finisher_04_takeoff'
  | 'zio_finisher_05_charge'
  | 'zio_finisher_06_execution'
  | 'zio_finisher_07_impact'
  | 'zio_finisher_08_recovery';

export type ZioAnyPoseKey = ZioBasePoseKey | ZioFinisherPoseKey;

export type ZioVfxKey =
  | 'vfx_speed_lines'
  | 'vfx_melee_impact'
  | 'vfx_sword_slash'
  | 'vfx_gun_muzzle'
  | 'vfx_gun_projectile'
  | 'vfx_hurt_spark'
  | 'vfx_driver_ring_prep'
  | 'vfx_katakana_kick_single'
  | 'vfx_clock_circle_large'
  | 'vfx_time_break_impact_sheet1'
  | 'vfx_wrist_spark'
  | 'vfx_driver_spin_arcs'
  | 'vfx_ready_aura'
  | 'vfx_takeoff_streaks'
  | 'vfx_charge_trail'
  | 'vfx_katakana_kick_upper'
  | 'vfx_katakana_kick_lower'
  | 'vfx_kick_flare_exec'
  | 'vfx_katakana_kick_impact'
  | 'vfx_katakana_kiku_impact'
  | 'vfx_shockwave_ring'
  | 'vfx_impact_starburst'
  | 'vfx_landing_dust';

export const ZIO_ASSET_MANIFEST_URL = '/assets/zio/manifest.json';

/**
 * Crisp 128px-normalized base poses extracted directly from IMG_3146 & IMG_3147.
 * All grounded poses share a consistent pixel scale anchored at the bottom-center boot pivot.
 */
export const ZIO_BASE_POSE_ASSETS: Record<ZioBasePoseKey, ZioPoseAsset> = {
  zio_idle: {
    key: 'zio_idle',
    file: '/assets/zio/poses/zio_idle.png',
    label: 'IDLE (WAIT)',
    width: 72,
    height: 128,
    pivotX: 34,
    pivotY: 127,
    airborne: false,
    sourceBox: [153, 153, 279, 379],
    sourceBodyBox: [153, 153, 279, 379],
  },
  zio_run: {
    key: 'zio_run',
    file: '/assets/zio/poses/zio_run.png',
    label: 'RUN',
    width: 99,
    height: 117,
    pivotX: 36,
    pivotY: 116,
    airborne: false,
    sourceBox: [440, 171, 617, 378],
    sourceBodyBox: [440, 171, 617, 378],
  },
  zio_dash: {
    key: 'zio_dash',
    file: '/assets/zio/poses/zio_dash.png',
    label: 'DASH / DODGE',
    width: 122,
    height: 108,
    pivotX: 46,
    pivotY: 107,
    airborne: false,
    sourceBox: [112, 494, 333, 684],
    sourceBodyBox: [112, 494, 333, 684],
  },
  zio_atk_sword: {
    key: 'zio_atk_sword',
    file: '/assets/zio/poses/zio_atk_sword.png',
    label: 'SWORD MODE',
    width: 138,
    height: 123,
    pivotX: 53,
    pivotY: 122,
    airborne: false,
    sourceBox: [713, 162, 956, 379],
    sourceBodyBox: [713, 162, 956, 379],
  },
  zio_atk_gun: {
    key: 'zio_atk_gun',
    file: '/assets/zio/poses/zio_atk_gun.png',
    label: 'GUN MODE',
    width: 99,
    height: 121,
    pivotX: 38,
    pivotY: 120,
    airborne: false,
    sourceBox: [1040, 165, 1215, 379],
    sourceBodyBox: [1040, 165, 1215, 379],
  },
  zio_hurt: {
    key: 'zio_hurt',
    file: '/assets/zio/poses/zio_hurt.png',
    label: 'HURT',
    width: 100,
    height: 129,
    pivotX: 57,
    pivotY: 128,
    airborne: false,
    sourceBox: [428, 457, 605, 684],
    sourceBodyBox: [428, 457, 605, 684],
  },
  zio_prep: {
    key: 'zio_prep',
    file: '/assets/zio/poses/zio_prep.png',
    label: 'FINISH TIME (PREP)',
    width: 70,
    height: 124,
    pivotX: 35,
    pivotY: 123,
    airborne: false,
    sourceBox: [755, 466, 878, 685],
    sourceBodyBox: [755, 466, 878, 685],
  },
  zio_time_break: {
    key: 'zio_time_break',
    file: '/assets/zio/poses/zio_time_break.png',
    label: 'TIME BREAK (KICK)',
    width: 103,
    height: 99,
    pivotX: 52,
    pivotY: 50,
    airborne: true,
    sourceBox: [383, 460, 564, 634],
    sourceBodyBox: [383, 460, 564, 634],
  },
};

export const ZIO_FINISHER_POSE_ASSETS: Record<ZioFinisherPoseKey, ZioPoseAsset> = {
  zio_finisher_01_activation: {
    key: 'zio_finisher_01_activation',
    file: '/assets/zio/finisher/zio_finisher_01_activation.png',
    label: '01 RIDEWATCH SPIN',
    width: 69,
    height: 126,
    pivotX: 36,
    pivotY: 125,
    airborne: false,
    sourceBox: [142, 155, 265, 378],
    sourceBodyBox: [142, 155, 265, 378],
  },
  zio_finisher_02_rotation: {
    key: 'zio_finisher_02_rotation',
    file: '/assets/zio/finisher/zio_finisher_02_rotation.png',
    label: '02 CLOCK CROUCH',
    width: 121,
    height: 98,
    pivotX: 56,
    pivotY: 97,
    airborne: false,
    sourceBox: [418, 184, 631, 357],
    sourceBodyBox: [418, 184, 631, 357],
  },
  zio_finisher_03_ready: {
    key: 'zio_finisher_03_ready',
    file: '/assets/zio/finisher/zio_finisher_03_ready.png',
    label: '03 HIGH LEAP',
    width: 85,
    height: 118,
    pivotX: 43,
    pivotY: 59,
    airborne: true,
    sourceBox: [744, 155, 893, 364],
    sourceBodyBox: [744, 155, 893, 364],
  },
  zio_finisher_04_takeoff: {
    key: 'zio_finisher_04_takeoff',
    file: '/assets/zio/finisher/zio_finisher_04_takeoff.png',
    label: '04 KICK CHARGE',
    width: 96,
    height: 114,
    pivotX: 48,
    pivotY: 57,
    airborne: true,
    sourceBox: [1030, 151, 1205, 352],
    sourceBodyBox: [1030, 151, 1205, 352],
  },
  zio_finisher_05_charge: {
    key: 'zio_finisher_05_charge',
    file: '/assets/zio/finisher/zio_finisher_05_charge.png',
    label: '05 KICK WINDUP',
    width: 90,
    height: 96,
    pivotX: 45,
    pivotY: 48,
    airborne: true,
    sourceBox: [89, 451, 247, 624],
    sourceBodyBox: [89, 451, 247, 624],
  },
  zio_finisher_06_execution: {
    key: 'zio_finisher_06_execution',
    file: '/assets/zio/finisher/zio_finisher_06_execution.png',
    label: '06 TIME BREAK KICK',
    width: 103,
    height: 99,
    pivotX: 52,
    pivotY: 50,
    airborne: true,
    sourceBox: [383, 460, 564, 634],
    sourceBodyBox: [383, 460, 564, 634],
  },
  zio_finisher_07_impact: {
    key: 'zio_finisher_07_impact',
    file: '/assets/zio/finisher/zio_finisher_07_impact.png',
    label: '07 LANDING',
    width: 82,
    height: 97,
    pivotX: 42,
    pivotY: 96,
    airborne: false,
    sourceBox: [772, 500, 917, 671],
    sourceBodyBox: [772, 500, 917, 671],
  },
  zio_finisher_08_recovery: {
    key: 'zio_finisher_08_recovery',
    file: '/assets/zio/finisher/zio_finisher_08_recovery.png',
    label: '08 VICTORY (IWAE!)',
    width: 55,
    height: 128,
    pivotX: 26,
    pivotY: 127,
    airborne: false,
    sourceBox: [1089, 448, 1186, 674],
    sourceBodyBox: [1089, 448, 1186, 674],
  },
};

export const ZIO_VFX_ASSETS: Record<ZioVfxKey, ZioVfxAsset> = {
  vfx_speed_lines: {
    key: 'vfx_speed_lines',
    file: '/assets/zio/vfx/vfx_speed_lines.png',
    label: 'Run Speed Lines',
    sourcePose: 'zio_run',
    width: 37,
    height: 37,
    anchorDx: -49,
    anchorDy: -55,
    category: 'COMBAT',
  },
  vfx_melee_impact: {
    key: 'vfx_melee_impact',
    file: '/assets/zio/vfx/vfx_melee_impact.png',
    label: 'Melee Fist Impact Starburst',
    sourcePose: 'zio_atk_sword',
    width: 21,
    height: 21,
    anchorDx: 26,
    anchorDy: -49,
    category: 'COMBAT',
  },
  vfx_sword_slash: {
    key: 'vfx_sword_slash',
    file: '/assets/zio/vfx/vfx_sword_slash.png',
    label: 'Zikan Girade Ken Slash Arc',
    sourcePose: 'zio_atk_sword',
    width: 31,
    height: 52,
    anchorDx: 7,
    anchorDy: -58,
    category: 'COMBAT',
  },
  vfx_gun_muzzle: {
    key: 'vfx_gun_muzzle',
    file: '/assets/zio/vfx/vfx_gun_muzzle.png',
    label: 'Zikan Girade Ju Muzzle Flash',
    sourcePose: 'zio_atk_gun',
    width: 9,
    height: 15,
    anchorDx: 36,
    anchorDy: -47,
    category: 'COMBAT',
  },
  vfx_gun_projectile: {
    key: 'vfx_gun_projectile',
    file: '/assets/zio/vfx/vfx_gun_projectile.png',
    label: 'Energy Bolt Projectile',
    sourcePose: 'zio_atk_gun',
    width: 13,
    height: 7,
    anchorDx: 46,
    anchorDy: -44,
    category: 'COMBAT',
  },
  vfx_hurt_spark: {
    key: 'vfx_hurt_spark',
    file: '/assets/zio/vfx/vfx_hurt_spark.png',
    label: 'Hurt Impact Spikes',
    sourcePose: 'zio_hurt',
    width: 9,
    height: 22,
    anchorDx: 9,
    anchorDy: -53,
    category: 'COMBAT',
  },
  vfx_driver_ring_prep: {
    key: 'vfx_driver_ring_prep',
    file: '/assets/zio/vfx/vfx_driver_ring_prep.png',
    label: 'Ziku-Driver Prep Clock Ring',
    sourcePose: 'zio_prep',
    width: 46,
    height: 19,
    anchorDx: -21,
    anchorDy: -38,
    category: 'DRIVER_AURA',
  },
  vfx_katakana_kick_single: {
    key: 'vfx_katakana_kick_single',
    file: '/assets/zio/vfx/vfx_katakana_kick_single.png',
    label: 'Katakana キック (Kick)',
    sourcePose: 'zio_time_break',
    width: 25,
    height: 14,
    anchorDx: 23,
    anchorDy: -14,
    category: 'CLOCK_KATAKANA',
  },
  vfx_clock_circle_large: {
    key: 'vfx_clock_circle_large',
    file: '/assets/zio/vfx/vfx_clock_circle_large.png',
    label: 'Time Break Clock Ring',
    sourcePose: 'zio_time_break',
    width: 52,
    height: 54,
    anchorDx: -28,
    anchorDy: -23,
    category: 'CLOCK_KATAKANA',
  },
  vfx_time_break_impact_sheet1: {
    key: 'vfx_time_break_impact_sheet1',
    file: '/assets/zio/vfx/vfx_time_break_impact_sheet1.png',
    label: 'Time Break Kick Starburst (Sheet 1)',
    sourcePose: 'zio_time_break',
    width: 37,
    height: 35,
    anchorDx: 7,
    anchorDy: 3,
    category: 'IMPACT_DUST',
  },
  vfx_wrist_spark: {
    key: 'vfx_wrist_spark',
    file: '/assets/zio/vfx/vfx_wrist_spark.png',
    label: 'Ridewatch Activation Spark',
    sourcePose: 'zio_finisher_01_activation',
    width: 13,
    height: 7,
    anchorDx: -10,
    anchorDy: -32,
    category: 'DRIVER_AURA',
  },
  vfx_driver_spin_arcs: {
    key: 'vfx_driver_spin_arcs',
    file: '/assets/zio/vfx/vfx_driver_spin_arcs.png',
    label: 'Ziku-Driver Spin Arcs',
    sourcePose: 'zio_finisher_02_rotation',
    width: 48,
    height: 12,
    anchorDx: -23,
    anchorDy: -32,
    category: 'DRIVER_AURA',
  },
  vfx_ready_aura: {
    key: 'vfx_ready_aura',
    file: '/assets/zio/vfx/vfx_ready_aura.png',
    label: 'Time Break Charging Aura',
    sourcePose: 'zio_finisher_03_ready',
    width: 51,
    height: 32,
    anchorDx: -25,
    anchorDy: -32,
    category: 'DRIVER_AURA',
  },
  vfx_takeoff_streaks: {
    key: 'vfx_takeoff_streaks',
    file: '/assets/zio/vfx/vfx_takeoff_streaks.png',
    label: 'Takeoff Launch Streaks',
    sourcePose: 'zio_finisher_04_takeoff',
    width: 27,
    height: 17,
    anchorDx: -32,
    anchorDy: 15,
    category: 'DRIVER_AURA',
  },
  vfx_charge_trail: {
    key: 'vfx_charge_trail',
    file: '/assets/zio/vfx/vfx_charge_trail.png',
    label: 'Airborne Energy Trail',
    sourcePose: 'zio_finisher_05_charge',
    width: 21,
    height: 33,
    anchorDx: -25,
    anchorDy: -17,
    category: 'DRIVER_AURA',
  },
  vfx_katakana_kick_upper: {
    key: 'vfx_katakana_kick_upper',
    file: '/assets/zio/vfx/vfx_katakana_kick_upper.png',
    label: 'Katakana キック (Upper Right)',
    sourcePose: 'zio_finisher_06_execution',
    width: 30,
    height: 36,
    anchorDx: 7,
    anchorDy: -25,
    category: 'CLOCK_KATAKANA',
  },
  vfx_katakana_kick_lower: {
    key: 'vfx_katakana_kick_lower',
    file: '/assets/zio/vfx/vfx_katakana_kick_lower.png',
    label: 'Katakana キック (Lower Left)',
    sourcePose: 'zio_finisher_06_execution',
    width: 37,
    height: 36,
    anchorDx: -46,
    anchorDy: -1,
    category: 'CLOCK_KATAKANA',
  },
  vfx_kick_flare_exec: {
    key: 'vfx_kick_flare_exec',
    file: '/assets/zio/vfx/vfx_kick_flare_exec.png',
    label: 'Flying Kick Energy Flare',
    sourcePose: 'zio_finisher_06_execution',
    width: 29,
    height: 24,
    anchorDx: 4,
    anchorDy: 6,
    category: 'IMPACT_DUST',
  },
  vfx_katakana_kick_impact: {
    key: 'vfx_katakana_kick_impact',
    file: '/assets/zio/vfx/vfx_katakana_kick_impact.png',
    label: 'Katakana キック (Impact)',
    sourcePose: 'zio_finisher_07_impact',
    width: 25,
    height: 12,
    anchorDx: 25,
    anchorDy: -12,
    category: 'CLOCK_KATAKANA',
  },
  vfx_katakana_kiku_impact: {
    key: 'vfx_katakana_kiku_impact',
    file: '/assets/zio/vfx/vfx_katakana_kiku_impact.png',
    label: 'Katakana キク (Impact)',
    sourcePose: 'zio_finisher_07_impact',
    width: 18,
    height: 16,
    anchorDx: 6,
    anchorDy: 22,
    category: 'CLOCK_KATAKANA',
  },
  vfx_shockwave_ring: {
    key: 'vfx_shockwave_ring',
    file: '/assets/zio/vfx/vfx_shockwave_ring.png',
    label: 'Temporal Shockwave Ring',
    sourcePose: 'zio_finisher_07_impact',
    width: 31,
    height: 28,
    anchorDx: -22,
    anchorDy: 4,
    category: 'CLOCK_KATAKANA',
  },
  vfx_impact_starburst: {
    key: 'vfx_impact_starburst',
    file: '/assets/zio/vfx/vfx_impact_starburst.png',
    label: 'Time Break Impact Starburst',
    sourcePose: 'zio_finisher_07_impact',
    width: 39,
    height: 26,
    anchorDx: 13,
    anchorDy: 0,
    category: 'IMPACT_DUST',
  },
  vfx_landing_dust: {
    key: 'vfx_landing_dust',
    file: '/assets/zio/vfx/vfx_landing_dust.png',
    label: 'Landing Dust Puff',
    sourcePose: 'zio_finisher_08_recovery',
    width: 13,
    height: 17,
    anchorDx: -33,
    anchorDy: -17,
    category: 'IMPACT_DUST',
  },
};

export interface ZioVfxLayerRef {
  key: ZioVfxKey;
  z: 'behind' | 'front';
  dx?: number;
  dy?: number;
  opacity?: number;
}

export interface ZioTimeBreakStage {
  id: string;
  stageCode: string;
  title: string;
  subtitle: string;
  pose: ZioAnyPoseKey;
  durationMs: number;
  hitStopMs?: number;
  shake?: boolean;
  cue?: 'sparkle' | 'hit' | 'ultimate';
  offsetXvw: number;
  offsetYpx: number;
  vfx: ZioVfxLayerRef[];
}

export const ZIO_TIME_BREAK_SEQUENCE: ZioTimeBreakStage[] = [
  {
    id: 'zio-tb-01',
    stageCode: '01',
    title: '01 · RIDEWATCH',
    subtitle: 'FINISH TIME READY',
    pose: 'zio_finisher_01_activation',
    durationMs: 700,
    cue: 'ultimate',
    offsetXvw: 0,
    offsetYpx: 0,
    vfx: [],
  },
  {
    id: 'zio-tb-02',
    stageCode: '02',
    title: '02 · CLOCK CROUCH',
    subtitle: 'TEMPORAL LOCK',
    pose: 'zio_finisher_02_rotation',
    durationMs: 650,
    cue: 'sparkle',
    offsetXvw: 0,
    offsetYpx: 0,
    vfx: [],
  },
  {
    id: 'zio-tb-03',
    stageCode: '03',
    title: '03 · HIGH LEAP',
    subtitle: 'CAMERA TILT-UP',
    pose: 'zio_finisher_03_ready',
    durationMs: 520,
    cue: 'sparkle',
    offsetXvw: -16,
    offsetYpx: -88,
    vfx: [],
  },
  {
    id: 'zio-tb-04',
    stageCode: '04',
    title: '04 · KICK CHARGE',
    subtitle: 'LOW-ANGLE TRACK',
    pose: 'zio_finisher_04_takeoff',
    durationMs: 420,
    offsetXvw: -10,
    offsetYpx: -96,
    vfx: [],
  },
  {
    id: 'zio-tb-05',
    stageCode: '05',
    title: '05 · TIME BREAK',
    subtitle: 'DIAGONAL DIVE',
    pose: 'zio_time_break',
    durationMs: 480,
    cue: 'hit',
    offsetXvw: 0,
    offsetYpx: -48,
    vfx: [],
  },
  {
    id: 'zio-tb-06',
    stageCode: '06',
    title: '06 · IMPACT',
    subtitle: 'キック!',
    pose: 'zio_finisher_06_execution',
    durationMs: 520,
    hitStopMs: 90,
    shake: true,
    cue: 'ultimate',
    offsetXvw: 8,
    offsetYpx: -34,
    vfx: [],
  },
  {
    id: 'zio-tb-07',
    stageCode: '07',
    title: '07 · LANDING',
    subtitle: 'TIME RESET',
    pose: 'zio_finisher_07_impact',
    durationMs: 480,
    offsetXvw: 18,
    offsetYpx: 0,
    vfx: [],
  },
  {
    id: 'zio-tb-08',
    stageCode: '08',
    title: '08 · IWAE!',
    subtitle: 'VICTORY STANCE',
    pose: 'zio_finisher_08_recovery',
    durationMs: 550,
    offsetXvw: 18,
    offsetYpx: 0,
    vfx: [],
  },
];

export const ZIO_BASE_POSE_PAIRED_VFX: Record<ZioBasePoseKey, ZioVfxKey[]> = {
  zio_idle: [],
  zio_run: [],
  zio_dash: [],
  zio_atk_sword: [],
  zio_atk_gun: [],
  zio_hurt: [],
  zio_prep: [],
  zio_time_break: [],
};

export const ZIO_ALL_POSE_ASSETS: Record<ZioAnyPoseKey, ZioPoseAsset> = {
  ...ZIO_BASE_POSE_ASSETS,
  ...ZIO_FINISHER_POSE_ASSETS,
};

export const ZIO_BASE_POSE_LIST: ZioPoseAsset[] = Object.values(ZIO_BASE_POSE_ASSETS);
export const ZIO_FINISHER_POSE_LIST: ZioPoseAsset[] = Object.values(ZIO_FINISHER_POSE_ASSETS);
export const ZIO_VFX_LIST: ZioVfxAsset[] = Object.values(ZIO_VFX_ASSETS);

// =============================================================================
// Runtime PNG Sprite & VFX Cache
// =============================================================================

export interface ZioCachedCanvasPair {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
}

const zioPoseCache = new Map<ZioAnyPoseKey, ZioCachedCanvasPair>();
const zioPoseLoading = new Set<ZioAnyPoseKey>();
const zioVfxCache = new Map<ZioVfxKey, HTMLCanvasElement>();
const zioVfxLoading = new Set<ZioVfxKey>();
const zioLoadListeners = new Set<() => void>();
let zioPreloadStarted = false;

function notifyZioListeners(): void {
  zioLoadListeners.forEach((fn) => fn());
}

function buildZioPairFromImage(img: HTMLImageElement): ZioCachedCanvasPair | null {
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
  fCtx.fillStyle = '#FCE7F3';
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
  tCtx.fillStyle = '#EC4899';
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  return { normal, flash, tint, width: w, height: h };
}

function loadZioPose(poseKey: ZioAnyPoseKey): void {
  if (typeof window === 'undefined' || zioPoseCache.has(poseKey) || zioPoseLoading.has(poseKey)) {
    return;
  }
  const asset = ZIO_ALL_POSE_ASSETS[poseKey];
  if (!asset) return;
  zioPoseLoading.add(poseKey);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const built = buildZioPairFromImage(img);
    if (built) {
      zioPoseCache.set(poseKey, built);
      notifyZioListeners();
    }
    zioPoseLoading.delete(poseKey);
  };
  img.onerror = () => {
    zioPoseLoading.delete(poseKey);
  };
  img.src = asset.file;
}

function loadZioVfx(vfxKey: ZioVfxKey): void {
  if (typeof window === 'undefined' || zioVfxCache.has(vfxKey) || zioVfxLoading.has(vfxKey)) {
    return;
  }
  const asset = ZIO_VFX_ASSETS[vfxKey];
  if (!asset) return;
  zioVfxLoading.add(vfxKey);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (typeof document !== 'undefined') {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w > 0 && h > 0) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const cCtx = c.getContext('2d');
        if (cCtx) {
          cCtx.imageSmoothingEnabled = false;
          cCtx.drawImage(img, 0, 0, w, h);
          zioVfxCache.set(vfxKey, c);
          notifyZioListeners();
        }
      }
    }
    zioVfxLoading.delete(vfxKey);
  };
  img.onerror = () => {
    zioVfxLoading.delete(vfxKey);
  };
  img.src = asset.file;
}

const COMBAT_PRELOAD_POSES: ZioAnyPoseKey[] = [
  'zio_idle',
  'zio_run',
  'zio_dash',
  'zio_atk_sword',
  'zio_atk_gun',
  'zio_hurt',
  'zio_prep',
  'zio_time_break',
  'zio_finisher_01_activation',
  'zio_finisher_03_ready',
  'zio_finisher_04_takeoff',
  'zio_finisher_06_execution',
  'zio_finisher_07_impact',
  'zio_finisher_08_recovery',
];

export function preloadZioCombatSprites(): void {
  if (zioPreloadStarted || typeof window === 'undefined') return;
  zioPreloadStarted = true;
  COMBAT_PRELOAD_POSES.forEach(loadZioPose);
}

export function getZioPoseCanvases(poseKey: ZioAnyPoseKey): ZioCachedCanvasPair | null {
  const existing = zioPoseCache.get(poseKey);
  if (existing) return existing;
  preloadZioCombatSprites();
  loadZioPose(poseKey);
  return null;
}

export function getZioVfxCanvas(vfxKey: ZioVfxKey): HTMLCanvasElement | null {
  const existing = zioVfxCache.get(vfxKey);
  if (existing) return existing;
  preloadZioCombatSprites();
  loadZioVfx(vfxKey);
  return null;
}

export function subscribeZioSpritesLoaded(listener: () => void): () => void {
  preloadZioCombatSprites();
  zioLoadListeners.add(listener);
  return () => {
    zioLoadListeners.delete(listener);
  };
}

/**
 * Maps game AnimState to Kamen Rider Zi-O Base Form's crisp 128px extracted sprites.
 */
export function mapAnimStateToZioPose(anim: AnimState, frame: number): ZioAnyPoseKey {
  const f = frame % 4;
  switch (anim) {
    case 'IDLE':
      return 'zio_idle';
    case 'VICTORY':
      return 'zio_finisher_08_recovery';
    case 'RUN':
      return 'zio_run';
    case 'DASH':
      return 'zio_dash';
    case 'ATTACK':
      return f < 2 ? 'zio_atk_sword' : 'zio_atk_gun';
    case 'SLASH':
      return 'zio_atk_sword';
    case 'SKILL':
      return f < 2 ? 'zio_prep' : 'zio_finisher_01_activation';
    case 'FINISHER':
      return 'zio_time_break';
    case 'DAMAGE':
    default:
      return 'zio_hurt';
  }
}

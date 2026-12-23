import { AnimState } from '../types/game';

export type DrivePoseKey =
  | 'drive_idle'
  | 'drive_run'
  | 'drive_atk_handle_ken'
  | 'drive_atk_door_ju'
  | 'drive_dodge'
  | 'drive_hurt'
  | 'drive_skill_tire_koukan'
  | 'drive_finisher_speedrop';

export type DriveVfxKey =
  | 'vfx_run_speed_trail'
  | 'vfx_run_tire_marks'
  | 'vfx_handle_ken_arc'
  | 'vfx_door_ju_muzzle'
  | 'vfx_drift_lines'
  | 'vfx_drift_dust'
  | 'vfx_hurt_impact'
  | 'vfx_hurt_dust'
  | 'vfx_koukan_tire'
  | 'vfx_koukan_ring'
  | 'vfx_speedrop_tire'
  | 'vfx_speedrop_ring';

export interface DrivePoseAsset {
  key: DrivePoseKey;
  file: string;
  label: string;
  thLabel: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  airborne: boolean;
}

export interface DriveVfxAsset {
  key: DriveVfxKey;
  file: string;
  label: string;
  sourcePose: DrivePoseKey;
  width: number;
  height: number;
  anchorDx: number;
  anchorDy: number;
}

export interface DriveVfxLayerRef {
  key: DriveVfxKey;
  z: 'behind' | 'front';
  dx?: number;
  dy?: number;
  opacity?: number;
}

export const DRIVE_ASSET_MANIFEST_URL = '/assets/drive/manifest.json';

export const DRIVE_POSE_ASSETS: Record<DrivePoseKey, DrivePoseAsset> = {
  drive_idle: {
    key: 'drive_idle',
    file: '/assets/drive/poses/drive_idle.png',
    label: '01 IDLE (RACING READY)',
    thLabel: 'ท่าเตรียมพร้อมแข่ง',
    width: 43,
    height: 63,
    pivotX: 21,
    pivotY: 62,
    airborne: false,
  },
  drive_run: {
    key: 'drive_run',
    file: '/assets/drive/poses/drive_run.png',
    label: '02 RUN (FULL THROTTLE)',
    thLabel: 'เร่งเครื่องเต็มสปีด',
    width: 49,
    height: 58,
    pivotX: 31,
    pivotY: 57,
    airborne: false,
  },
  drive_atk_handle_ken: {
    key: 'drive_atk_handle_ken',
    file: '/assets/drive/poses/drive_atk_handle_ken.png',
    label: '03 ATTACK 1 (HANDLE-KEN)',
    thLabel: 'ดาบแฮนเดิลเคน',
    width: 53,
    height: 61,
    pivotX: 27,
    pivotY: 60,
    airborne: false,
  },
  drive_atk_door_ju: {
    key: 'drive_atk_door_ju',
    file: '/assets/drive/poses/drive_atk_door_ju.png',
    label: '04 ATTACK 2 (DOOR-JU)',
    thLabel: 'ปืนดอร์จู',
    width: 49,
    height: 61,
    pivotX: 19,
    pivotY: 60,
    airborne: false,
  },
  drive_dodge: {
    key: 'drive_dodge',
    file: '/assets/drive/poses/drive_dodge.png',
    label: '05 DASH / SPEED DRIFT',
    thLabel: 'ดริฟต์หลบความเร็วสูง',
    width: 64,
    height: 51,
    pivotX: 29,
    pivotY: 50,
    airborne: false,
  },
  drive_hurt: {
    key: 'drive_hurt',
    file: '/assets/drive/poses/drive_hurt.png',
    label: '06 HURT (KNOCKBACK)',
    thLabel: 'ชะงักกระเด็นรับดาเมจ',
    width: 51,
    height: 56,
    pivotX: 12,
    pivotY: 55,
    airborne: false,
  },
  drive_skill_tire_koukan: {
    key: 'drive_skill_tire_koukan',
    file: '/assets/drive/poses/drive_skill_tire_koukan.png',
    label: '07 SKILL (TIRE KOUKAN)',
    thLabel: 'เปลี่ยนยางไทร์โคคัน',
    width: 40,
    height: 63,
    pivotX: 18,
    pivotY: 62,
    airborne: false,
  },
  drive_finisher_speedrop: {
    key: 'drive_finisher_speedrop',
    file: '/assets/drive/poses/drive_finisher_speedrop.png',
    label: '08 FINISHER (SPEEDROP)',
    thLabel: 'ลูกเตะสปีดร็อป',
    width: 65,
    height: 53,
    pivotX: 33,
    pivotY: 27,
    airborne: true,
  },
};

export const DRIVE_VFX_ASSETS: Record<DriveVfxKey, DriveVfxAsset> = {
  vfx_run_speed_trail: {
    key: 'vfx_run_speed_trail',
    file: '/assets/drive/vfx/vfx_run_speed_trail.png',
    label: 'Full Throttle Red Exhaust',
    sourcePose: 'drive_run',
    width: 28,
    height: 22,
    anchorDx: -37,
    anchorDy: -38,
  },
  vfx_run_tire_marks: {
    key: 'vfx_run_tire_marks',
    file: '/assets/drive/vfx/vfx_run_tire_marks.png',
    label: 'Racing Tire Skid Marks',
    sourcePose: 'drive_run',
    width: 29,
    height: 23,
    anchorDx: -38,
    anchorDy: -22,
  },
  vfx_handle_ken_arc: {
    key: 'vfx_handle_ken_arc',
    file: '/assets/drive/vfx/vfx_handle_ken_arc.png',
    label: 'Handle-Ken Red Slash Arc & Tire',
    sourcePose: 'drive_atk_handle_ken',
    width: 72,
    height: 52,
    anchorDx: -29,
    anchorDy: -59,
  },
  vfx_door_ju_muzzle: {
    key: 'vfx_door_ju_muzzle',
    file: '/assets/drive/vfx/vfx_door_ju_muzzle.png',
    label: 'Door-Ju Muzzle Flash & Bolt',
    sourcePose: 'drive_atk_door_ju',
    width: 19,
    height: 19,
    anchorDx: 29,
    anchorDy: -47,
  },
  vfx_drift_lines: {
    key: 'vfx_drift_lines',
    file: '/assets/drive/vfx/vfx_drift_lines.png',
    label: 'Drift Speed Lines',
    sourcePose: 'drive_dodge',
    width: 29,
    height: 16,
    anchorDx: -28,
    anchorDy: -38,
  },
  vfx_drift_dust: {
    key: 'vfx_drift_dust',
    file: '/assets/drive/vfx/vfx_drift_dust.png',
    label: 'Tire Drift Smoke',
    sourcePose: 'drive_dodge',
    width: 19,
    height: 19,
    anchorDx: -29,
    anchorDy: -19,
  },
  vfx_hurt_impact: {
    key: 'vfx_hurt_impact',
    file: '/assets/drive/vfx/vfx_hurt_impact.png',
    label: 'Impact Burst & Dust',
    sourcePose: 'drive_hurt',
    width: 16,
    height: 28,
    anchorDx: 4,
    anchorDy: -50,
  },
  vfx_hurt_dust: {
    key: 'vfx_hurt_dust',
    file: '/assets/drive/vfx/vfx_hurt_dust.png',
    label: 'Knockback Dust',
    sourcePose: 'drive_hurt',
    width: 11,
    height: 10,
    anchorDx: -21,
    anchorDy: -14,
  },
  vfx_koukan_tire: {
    key: 'vfx_koukan_tire',
    file: '/assets/drive/vfx/vfx_koukan_tire.png',
    label: 'Type Speed Exchange Tire',
    sourcePose: 'drive_skill_tire_koukan',
    width: 21,
    height: 32,
    anchorDx: 15,
    anchorDy: -46,
  },
  vfx_koukan_ring: {
    key: 'vfx_koukan_ring',
    file: '/assets/drive/vfx/vfx_koukan_ring.png',
    label: 'Tire Koukan Energy Ring',
    sourcePose: 'drive_skill_tire_koukan',
    width: 44,
    height: 18,
    anchorDx: -26,
    anchorDy: -35,
  },
  vfx_speedrop_tire: {
    key: 'vfx_speedrop_tire',
    file: '/assets/drive/vfx/vfx_speedrop_tire.png',
    label: 'Speedrop Flaming Tire',
    sourcePose: 'drive_finisher_speedrop',
    width: 29,
    height: 35,
    anchorDx: 21,
    anchorDy: -7,
  },
  vfx_speedrop_ring: {
    key: 'vfx_speedrop_ring',
    file: '/assets/drive/vfx/vfx_speedrop_ring.png',
    label: 'Speedrop Acceleration Ring',
    sourcePose: 'drive_finisher_speedrop',
    width: 10,
    height: 20,
    anchorDx: -33,
    anchorDy: -1,
  },
};

export const DRIVE_POSE_LIST: DrivePoseAsset[] = Object.values(DRIVE_POSE_ASSETS);
export const DRIVE_VFX_LIST: DriveVfxAsset[] = Object.values(DRIVE_VFX_ASSETS);

export const DRIVE_POSE_PAIRED_VFX: Record<DrivePoseKey, DriveVfxLayerRef[]> = {
  drive_idle: [],
  drive_run: [
    { key: 'vfx_run_tire_marks', z: 'behind', opacity: 0.92 },
    { key: 'vfx_run_speed_trail', z: 'behind', opacity: 0.96 },
  ],
  drive_atk_handle_ken: [{ key: 'vfx_handle_ken_arc', z: 'front', opacity: 0.98 }],
  drive_atk_door_ju: [{ key: 'vfx_door_ju_muzzle', z: 'front', opacity: 1 }],
  drive_dodge: [
    { key: 'vfx_drift_lines', z: 'behind', opacity: 0.92 },
    { key: 'vfx_drift_dust', z: 'behind', opacity: 0.88 },
  ],
  drive_hurt: [
    { key: 'vfx_hurt_impact', z: 'front', opacity: 0.96 },
    { key: 'vfx_hurt_dust', z: 'behind', opacity: 0.88 },
  ],
  drive_skill_tire_koukan: [
    { key: 'vfx_koukan_ring', z: 'front', opacity: 0.94 },
    { key: 'vfx_koukan_tire', z: 'front', opacity: 1 },
  ],
  drive_finisher_speedrop: [
    { key: 'vfx_speedrop_ring', z: 'behind', opacity: 0.94 },
    { key: 'vfx_speedrop_tire', z: 'front', opacity: 1 },
  ],
};

export function mapAnimStateToDrivePose(anim: AnimState, frame: number): DrivePoseKey {
  const f = frame % 4;
  switch (anim) {
    case 'RUN':
      return 'drive_run';
    case 'DASH':
      return 'drive_dodge';
    case 'ATTACK':
      return f < 2 ? 'drive_atk_handle_ken' : 'drive_atk_door_ju';
    case 'SLASH':
      return 'drive_atk_handle_ken';
    case 'SKILL':
      return 'drive_skill_tire_koukan';
    case 'FINISHER':
      return 'drive_finisher_speedrop';
    case 'DAMAGE':
      return 'drive_hurt';
    case 'VICTORY':
      return f % 2 === 0 ? 'drive_idle' : 'drive_skill_tire_koukan';
    case 'IDLE':
    default:
      return 'drive_idle';
  }
}

export interface DriveCachedCanvasPair {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
}

const drivePoseCache = new Map<DrivePoseKey, DriveCachedCanvasPair>();
const drivePoseLoading = new Set<DrivePoseKey>();
const driveVfxCache = new Map<DriveVfxKey, HTMLCanvasElement>();
const driveVfxLoading = new Set<DriveVfxKey>();
const driveLoadListeners = new Set<() => void>();
let drivePreloadStarted = false;

function notifyDriveListeners(): void {
  driveLoadListeners.forEach((cb) => cb());
}

function buildPairFromImage(img: HTMLImageElement): DriveCachedCanvasPair | null {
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

  // Crisp bright white-crimson hit flash silhouette
  const flash = document.createElement('canvas');
  flash.width = w;
  flash.height = h;
  const fCtx = flash.getContext('2d');
  if (!fCtx) return null;
  fCtx.imageSmoothingEnabled = false;
  fCtx.drawImage(img, 0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-in';
  fCtx.fillStyle = '#FEE2E2';
  fCtx.fillRect(0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-over';

  // High-speed crimson afterimage silhouette for Dash / Full Throttle
  const tint = document.createElement('canvas');
  tint.width = w;
  tint.height = h;
  const tCtx = tint.getContext('2d');
  if (!tCtx) return null;
  tCtx.imageSmoothingEnabled = false;
  tCtx.drawImage(img, 0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = '#EF4444';
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  return { normal, flash, tint, width: w, height: h };
}

function loadDrivePose(poseKey: DrivePoseKey): void {
  if (typeof window === 'undefined' || drivePoseCache.has(poseKey) || drivePoseLoading.has(poseKey)) {
    return;
  }
  const asset = DRIVE_POSE_ASSETS[poseKey];
  if (!asset) return;
  drivePoseLoading.add(poseKey);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const built = buildPairFromImage(img);
    if (built) {
      drivePoseCache.set(poseKey, built);
      notifyDriveListeners();
    }
    drivePoseLoading.delete(poseKey);
  };
  img.onerror = () => {
    drivePoseLoading.delete(poseKey);
  };
  img.src = asset.file;
}

function loadDriveVfx(vfxKey: DriveVfxKey): void {
  if (typeof window === 'undefined' || driveVfxCache.has(vfxKey) || driveVfxLoading.has(vfxKey)) {
    return;
  }
  const asset = DRIVE_VFX_ASSETS[vfxKey];
  if (!asset) return;
  driveVfxLoading.add(vfxKey);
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
          driveVfxCache.set(vfxKey, c);
          notifyDriveListeners();
        }
      }
    }
    driveVfxLoading.delete(vfxKey);
  };
  img.onerror = () => {
    driveVfxLoading.delete(vfxKey);
  };
  img.src = asset.file;
}

export function preloadDriveCombatSprites(): void {
  if (drivePreloadStarted || typeof window === 'undefined') return;
  drivePreloadStarted = true;
  (Object.keys(DRIVE_POSE_ASSETS) as DrivePoseKey[]).forEach(loadDrivePose);
  (Object.keys(DRIVE_VFX_ASSETS) as DriveVfxKey[]).forEach(loadDriveVfx);
}

export function getDrivePoseCanvases(poseKey: DrivePoseKey): DriveCachedCanvasPair | null {
  const existing = drivePoseCache.get(poseKey);
  if (existing) return existing;
  preloadDriveCombatSprites();
  loadDrivePose(poseKey);
  return null;
}

export function getDriveVfxCanvas(vfxKey: DriveVfxKey): HTMLCanvasElement | null {
  const existing = driveVfxCache.get(vfxKey);
  if (existing) return existing;
  preloadDriveCombatSprites();
  loadDriveVfx(vfxKey);
  return null;
}

export function subscribeDriveSpritesLoaded(listener: () => void): () => void {
  preloadDriveCombatSprites();
  driveLoadListeners.add(listener);
  return () => {
    driveLoadListeners.delete(listener);
  };
}

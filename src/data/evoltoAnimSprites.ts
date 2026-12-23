import { AnimState, EnemyDefinition } from '../types/game';

export type EvoltoAnimPose =
  | 'IDLE'
  | 'HOVER'
  | 'ATTACK'
  | 'SLAM'
  | 'WARP'
  | 'HURT'
  | 'CHARGE'
  | 'FINISH';

export const EVOLTO_ANIM_FILES: Record<EvoltoAnimPose, string> = {
  IDLE: 'idle.png',
  HOVER: 'hover.png',
  ATTACK: 'attack.png',
  SLAM: 'slam.png',
  WARP: 'warp.png',
  HURT: 'hurt.png',
  CHARGE: 'charge.png',
  FINISH: 'finish.png',
};

export interface EvoltoPoseMeta {
  pose: EvoltoAnimPose;
  label: string;
  thLabel: string;
  /** Relative body scale vs IDLE so poses with huge black-hole VFX match Evolto's body height */
  heightRatio: number;
  /** Vertical lift ratio above ground line (for floating/hovering poses) */
  floatRatio: number;
}

export const EVOLTO_POSE_META: Record<EvoltoAnimPose, EvoltoPoseMeta> = {
  IDLE: { pose: 'IDLE', label: 'IDLE (FLOAT)', thLabel: 'ลอยตัวประจำการ', heightRatio: 0.90, floatRatio: 0.04 },
  HOVER: { pose: 'HOVER', label: 'DRIFT / HOVER', thLabel: 'ลอยเคลื่อนที่เร็ว', heightRatio: 0.86, floatRatio: 0.07 },
  ATTACK: { pose: 'ATTACK', label: 'ENERGY BEAM', thLabel: 'ลำแสงพลังงานมืด', heightRatio: 0.88, floatRatio: 0.02 },
  SLAM: { pose: 'SLAM', label: 'GRAVITY SLAM', thLabel: 'ทุบแรงโน้มถ่วง', heightRatio: 0.92, floatRatio: 0.0 },
  WARP: { pose: 'WARP', label: 'PHASE WARP', thLabel: 'วาร์ปมิติหลบหลีก', heightRatio: 0.88, floatRatio: 0.04 },
  HURT: { pose: 'HURT', label: 'HURT', thLabel: 'ชะงักเมื่อโดนโจมตี', heightRatio: 0.84, floatRatio: 0.05 },
  CHARGE: { pose: 'CHARGE', label: 'BLACK HOLE CHARGE', thLabel: 'ชาร์จหลุมดำ', heightRatio: 0.92, floatRatio: 0.06 },
  FINISH: { pose: 'FINISH', label: 'SINGULARITY FINISH', thLabel: 'ปล่อยหลุมดำปิดฉาก', heightRatio: 0.92, floatRatio: 0.01 },
};

function getBasePath(): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export function getEvoltoAssetUrl(file: string): string {
  return `${getBasePath()}assets/evolto/${file}`;
}

export function isEvoltoBlackHoleBoss(enemy?: EnemyDefinition | null): boolean {
  if (!enemy) return false;
  if (enemy.spriteId === 'evolto-ultimate') return true;
  if (enemy.spriteId) return false;
  const nameLower = enemy.name.toLowerCase();
  return Boolean(enemy.isBoss && nameLower.includes('evolto') && !nameLower.includes('cobra'));
}

export function mapAnimStateToEvoltoPose(anim: AnimState, frame: number): EvoltoAnimPose {
  const f = frame % 4;
  switch (anim) {
    case 'RUN':
      return 'HOVER';
    case 'DASH':
      return 'WARP';
    case 'ATTACK':
      return f === 0 ? 'HOVER' : 'ATTACK';
    case 'SLASH':
      return f === 0 ? 'CHARGE' : 'SLAM';
    case 'SKILL':
      return f < 2 ? 'CHARGE' : 'SLAM';
    case 'FINISHER':
      return f === 0 ? 'CHARGE' : 'FINISH';
    case 'DAMAGE':
      return 'HURT';
    case 'VICTORY':
      return f % 2 === 0 ? 'IDLE' : 'CHARGE';
    case 'IDLE':
    default:
      return 'IDLE';
  }
}

export interface EvoltoCachedCanvasPair {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
}

const evoltoCanvasCache = new Map<EvoltoAnimPose, EvoltoCachedCanvasPair>();
const evoltoLoading = new Set<EvoltoAnimPose>();
const evoltoLoadListeners = new Set<() => void>();
let preloadStarted = false;

function buildPairFromImage(img: HTMLImageElement): EvoltoCachedCanvasPair | null {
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

  // Solid white-crimson hit flash silhouette via source-in compositing
  const flash = document.createElement('canvas');
  flash.width = w;
  flash.height = h;
  const fCtx = flash.getContext('2d');
  if (!fCtx) return null;
  fCtx.imageSmoothingEnabled = false;
  fCtx.drawImage(img, 0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-in';
  fCtx.fillStyle = '#FFE4E6';
  fCtx.fillRect(0, 0, w, h);
  fCtx.globalCompositeOperation = 'source-over';

  // Cosmic violet afterimage silhouette for Phase Warp / Dash
  const tint = document.createElement('canvas');
  tint.width = w;
  tint.height = h;
  const tCtx = tint.getContext('2d');
  if (!tCtx) return null;
  tCtx.imageSmoothingEnabled = false;
  tCtx.drawImage(img, 0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = '#C084FC';
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  return { normal, flash, tint, width: w, height: h };
}

function loadPose(pose: EvoltoAnimPose): void {
  if (typeof window === 'undefined' || evoltoCanvasCache.has(pose) || evoltoLoading.has(pose)) return;
  evoltoLoading.add(pose);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const built = buildPairFromImage(img);
    if (built) {
      evoltoCanvasCache.set(pose, built);
      evoltoLoadListeners.forEach((cb) => cb());
    }
    evoltoLoading.delete(pose);
  };
  img.onerror = () => {
    evoltoLoading.delete(pose);
  };
  img.src = getEvoltoAssetUrl(EVOLTO_ANIM_FILES[pose]);
}

export function preloadEvoltoAnimSprites(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  (Object.keys(EVOLTO_ANIM_FILES) as EvoltoAnimPose[]).forEach(loadPose);
}

export function getEvoltoPoseCanvases(pose: EvoltoAnimPose): EvoltoCachedCanvasPair | null {
  const existing = evoltoCanvasCache.get(pose);
  if (existing) return existing;
  preloadEvoltoAnimSprites();
  loadPose(pose);
  return null;
}

export function subscribeEvoltoSpritesLoaded(listener: () => void): () => void {
  preloadEvoltoAnimSprites();
  evoltoLoadListeners.add(listener);
  return () => {
    evoltoLoadListeners.delete(listener);
  };
}

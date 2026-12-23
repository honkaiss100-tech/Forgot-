// Pixelized Dragreder modular sprite assets extracted from IMG_3245_7aabfa38.png
// All parts are horizontally oriented facing RIGHT (+X) with hard binary alpha
// and quantized crimson/silver/gold palettes matching Kamen Rider Ryuki's 64px pixel grid.

export type DragrederPartKey =
  | 'head_normal'
  | 'head_roar'
  | 'neck'
  | 'seg_front'
  | 'seg_mid'
  | 'seg_b'
  | 'seg_rear'
  | 'tail'
  | 'tail_blade'
  | 'closeup_head'
  | 'closeup_roar';

export interface DragrederPartMeta {
  key: DragrederPartKey;
  src: string;
  /** Natural pixel width of the extracted PNG */
  w: number;
  /** Natural pixel height of the extracted PNG */
  h: number;
  /** Normalized pivot X (0..1) inside the sprite for joint-to-joint attachment */
  pivotX: number;
  /** Normalized pivot Y (0..1) inside the sprite for spine alignment */
  pivotY: number;
  /**
   * Optional base rotation adjustment (radians) so slanted modular parts align
   * horizontally along the spline tangent at angleRad = 0 (facing right).
   */
  rotOffsetRad?: number;
  /**
   * Approximate world-unit body span occupied along the spline (in virtual px at scale=1)
   * so arc-length sampling locks joints together cleanly with zero gaps.
   */
  spanPx: number;
}

export const DRAGREDER_PARTS: Record<DragrederPartKey, DragrederPartMeta> = {
  head_normal: {
    key: 'head_normal',
    src: '/assets/dragreder/head_normal.png',
    w: 44,
    h: 38,
    pivotX: 0.34,
    pivotY: 0.62,
    spanPx: 14,
  },
  head_roar: {
    key: 'head_roar',
    src: '/assets/dragreder/head_roar.png',
    w: 47,
    h: 40,
    pivotX: 0.34,
    pivotY: 0.56,
    spanPx: 14,
  },
  neck: {
    key: 'neck',
    src: '/assets/dragreder/neck.png',
    w: 30,
    h: 24,
    pivotX: 0.5,
    pivotY: 0.5,
    rotOffsetRad: 0.52,
    spanPx: 12,
  },
  seg_front: {
    key: 'seg_front',
    src: '/assets/dragreder/seg_front.png',
    w: 37,
    h: 30,
    pivotX: 0.52,
    pivotY: 0.36,
    rotOffsetRad: 0.22,
    spanPx: 14,
  },
  seg_mid: {
    key: 'seg_mid',
    src: '/assets/dragreder/seg_mid.png',
    w: 43,
    h: 20,
    pivotX: 0.5,
    pivotY: 0.5,
    spanPx: 15,
  },
  seg_b: {
    key: 'seg_b',
    src: '/assets/dragreder/seg_b.png',
    w: 34,
    h: 18,
    pivotX: 0.5,
    pivotY: 0.5,
    spanPx: 13,
  },
  seg_rear: {
    key: 'seg_rear',
    src: '/assets/dragreder/seg_rear.png',
    w: 38,
    h: 32,
    pivotX: 0.52,
    pivotY: 0.34,
    spanPx: 14,
  },
  tail: {
    key: 'tail',
    src: '/assets/dragreder/tail.png',
    w: 71,
    h: 19,
    pivotX: 0.54,
    pivotY: 0.54,
    spanPx: 22,
  },
  tail_blade: {
    key: 'tail_blade',
    src: '/assets/dragreder/tail_blade.png',
    w: 56,
    h: 14,
    pivotX: 0.86,
    pivotY: 0.56,
    spanPx: 16,
  },
  closeup_head: {
    key: 'closeup_head',
    src: '/assets/dragreder/closeup_head.png',
    w: 89,
    h: 68,
    pivotX: 0.48,
    pivotY: 0.52,
    spanPx: 14,
  },
  closeup_roar: {
    key: 'closeup_roar',
    src: '/assets/dragreder/closeup_roar.png',
    w: 96,
    h: 68,
    pivotX: 0.48,
    pivotY: 0.5,
    spanPx: 14,
  },
};

const imageCache = new Map<DragrederPartKey, HTMLImageElement>();
let preloadStarted = false;

export function preloadDragrederAssets(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  (Object.keys(DRAGREDER_PARTS) as DragrederPartKey[]).forEach((key) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = DRAGREDER_PARTS[key].src;
    imageCache.set(key, img);
  });
}

export function getDragrederImage(key: DragrederPartKey): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  if (!preloadStarted) {
    preloadDragrederAssets();
  }
  const img = imageCache.get(key);
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  return img;
}

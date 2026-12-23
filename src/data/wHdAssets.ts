// HD Pixel-Art Finisher & Half-Body Separation Assets for Kamen Rider W — CycloneJoker
// Sliced from user-provided 24-frame (6x4, 1248x832 RGBA) sprite sheet (IMG_3299_353cb240.png).
// Explicitly REJECTED anatomically inconsistent frames (two complete Riders instead of halves):
//   F15, F16, F17, F19 — NEVER exported or referenced here.

export type WFullPoseKey =
  | 'f01_stance'
  | 'f02_memory_hold'
  | 'f03_memory_insert'
  | 'f04_max_drive'
  | 'f05_wind_swirl'
  | 'f06_arms_open'
  | 'f07_levitate_front'
  | 'f08_levitate_angle'
  | 'f09_levitate_wide'
  | 'f10_levitate_scarf'
  | 'f11_levitate_high'
  | 'f12_split_beam'
  | 'f20_recombine'
  | 'f21_descend'
  | 'f22_land_crouch'
  | 'f23_stand_ready'
  | 'f24_finish_point';

export type WHalfLayerKey =
  | 'split_13_cyclone'
  | 'split_13_joker'
  | 'split_14_cyclone'
  | 'split_14_joker'
  | 'kick_18_cyclone'
  | 'kick_18_joker';

export type WCloseupKey = 'helmet' | 'driver';

export const W_EMBLEM_URL = '/assets/emblems/11_double.png';

export const W_FULL_FRAMES: Record<WFullPoseKey, string> = {
  f01_stance: '/assets/w/f01_stance.png',
  f02_memory_hold: '/assets/w/f02_memory_hold.png',
  f03_memory_insert: '/assets/w/f03_memory_insert.png',
  f04_max_drive: '/assets/w/f04_max_drive.png',
  f05_wind_swirl: '/assets/w/f05_wind_swirl.png',
  f06_arms_open: '/assets/w/f06_arms_open.png',
  f07_levitate_front: '/assets/w/f07_levitate_front.png',
  f08_levitate_angle: '/assets/w/f08_levitate_angle.png',
  f09_levitate_wide: '/assets/w/f09_levitate_wide.png',
  f10_levitate_scarf: '/assets/w/f10_levitate_scarf.png',
  f11_levitate_high: '/assets/w/f11_levitate_high.png',
  f12_split_beam: '/assets/w/f12_split_beam.png',
  f20_recombine: '/assets/w/f20_recombine.png',
  f21_descend: '/assets/w/f21_descend.png',
  f22_land_crouch: '/assets/w/f22_land_crouch.png',
  f23_stand_ready: '/assets/w/f23_stand_ready.png',
  f24_finish_point: '/assets/w/f24_finish_point.png',
};

// Independent complementary vertical half-body layers.
// Each layer strictly contains ONE eye, ONE arm, ONE leg, HALF Double Driver,
// and straight central separation boundary. Silver scarf appears ONLY on Cyclone.
export const W_HALF_LAYERS: Record<WHalfLayerKey, string> = {
  split_13_cyclone: '/assets/w/split_13_cyclone.png',
  split_13_joker: '/assets/w/split_13_joker.png',
  split_14_cyclone: '/assets/w/split_14_cyclone.png',
  split_14_joker: '/assets/w/split_14_joker.png',
  kick_18_cyclone: '/assets/w/kick_18_cyclone.png',
  kick_18_joker: '/assets/w/kick_18_joker.png',
};

// Native pixel dimensions of each half-body PNG (used for exact seam alignment).
export const W_HALF_DIMENSIONS: Record<WHalfLayerKey, { w: number; h: number }> = {
  split_13_cyclone: { w: 71, h: 167 },
  split_13_joker: { w: 58, h: 167 },
  split_14_cyclone: { w: 71, h: 164 },
  split_14_joker: { w: 69, h: 163 },
  kick_18_cyclone: { w: 78, h: 113 },
  kick_18_joker: { w: 77, h: 113 },
};

export const W_CLOSEUP_ASSETS: Record<WCloseupKey, string> = {
  helmet: '/assets/w/closeup_helmet.png',
  driver: '/assets/w/closeup_driver.png',
};

let preloadPromise: Promise<void> | null = null;
const imageCache = new Map<string, HTMLImageElement>();

function loadImg(url: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(url, img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

export function preloadWFinisherAssets(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (preloadPromise) return preloadPromise;
  const urls = [
    W_EMBLEM_URL,
    ...Object.values(W_FULL_FRAMES),
    ...Object.values(W_HALF_LAYERS),
    ...Object.values(W_CLOSEUP_ASSETS),
  ];
  preloadPromise = Promise.all(urls.map(loadImg)).then(() => undefined);
  return preloadPromise;
}

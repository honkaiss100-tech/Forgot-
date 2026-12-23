// HD Pixel-Art Finisher & Close-Up Assets for Kamen Rider Kiva — Kiva Form
// Sliced from user-provided 4x4 sprite sheet (IMG_3280_6beb144c.png),
// belt reference photo (48BB0436-5B44-4FAA-A1CB-939742748A01_e076781a.jpeg),
// and Kiva bat crest emblem (E8DE9791-00D2-4A9B-93DE-AB5DC540DF8F_b51a640c.jpeg).

export type KivaHdPoseKey =
  | 'ready'
  | 'fuestle_reach'
  | 'fuestle_blow'
  | 'power_stance'
  | 'chain_break'
  | 'gate_open'
  | 'leg_raise'
  | 'crouch'
  | 'jump'
  | 'air_tuck'
  | 'air_flip'
  | 'kick'
  | 'impact'
  | 'kneel'
  | 'royal_pose'
  | 'finish';

export type KivaCloseupKey =
  | 'belt'
  | 'helmet'
  | 'hellsgate'
  | 'emblem_crimson'
  | 'emblem_moon';

export const KIVA_FINISHER_ASSETS: Record<KivaHdPoseKey, string> = {
  ready: '/assets/kiva/finisher_00_ready.png',
  fuestle_reach: '/assets/kiva/finisher_01_fuestle_reach.png',
  fuestle_blow: '/assets/kiva/finisher_02_fuestle_blow.png',
  power_stance: '/assets/kiva/finisher_03_power_stance.png',
  chain_break: '/assets/kiva/finisher_04_chain_break.png',
  gate_open: '/assets/kiva/finisher_05_gate_open.png',
  leg_raise: '/assets/kiva/finisher_06_leg_raise.png',
  crouch: '/assets/kiva/finisher_07_crouch.png',
  jump: '/assets/kiva/finisher_08_jump.png',
  air_tuck: '/assets/kiva/finisher_09_air_tuck.png',
  air_flip: '/assets/kiva/finisher_10_air_flip.png',
  kick: '/assets/kiva/finisher_11_kick.png',
  impact: '/assets/kiva/finisher_12_impact.png',
  kneel: '/assets/kiva/finisher_13_kneel.png',
  royal_pose: '/assets/kiva/finisher_14_royal_pose.png',
  finish: '/assets/kiva/finisher_15_finish.png',
};

export const KIVA_CLOSEUP_ASSETS: Record<KivaCloseupKey, string> = {
  belt: '/assets/kiva/closeup_belt.png',
  helmet: '/assets/kiva/closeup_helmet.png',
  hellsgate: '/assets/kiva/closeup_hellsgate.png',
  emblem_crimson: '/assets/kiva/emblem_crimson.png',
  emblem_moon: '/assets/kiva/emblem_moon.png',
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

export function preloadKivaFinisherAssets(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (preloadPromise) return preloadPromise;
  const urls = [
    ...Object.values(KIVA_FINISHER_ASSETS),
    ...Object.values(KIVA_CLOSEUP_ASSETS),
  ];
  preloadPromise = Promise.all(urls.map(loadImg)).then(() => undefined);
  return preloadPromise;
}

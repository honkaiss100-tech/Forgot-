import { AnimState } from '../types/game';

export type BladeBattlePoseKey =
  | 'idle'
  | 'run'
  | 'slash'
  | 'card'
  | 'dash'
  | 'damage'
  | 'skill'
  | 'kick';

export type BladeFinisherPoseKey =
  | 'ready'
  | 'card_draw'
  | 'card_scan'
  | 'triple_cards'
  | 'charge_a'
  | 'charge_b'
  | 'crouch'
  | 'dash'
  | 'jump'
  | 'air_tuck'
  | 'air_prep'
  | 'kick_start'
  | 'kick_mid'
  | 'kick_impact'
  | 'landing'
  | 'finish';

export type BladeCloseupKey = 'helmet' | 'rouzer' | 'bust' | 'kick';

// Sprite Sheet 01 (4x2 = 352x352 per cell, full HD RGBA transparent)
export const BLADE_BATTLE_ASSETS: Record<BladeBattlePoseKey, string> = {
  idle: '/assets/blade/battle_idle.png',
  run: '/assets/blade/battle_run.png',
  slash: '/assets/blade/battle_slash.png',
  card: '/assets/blade/battle_card.png',
  dash: '/assets/blade/battle_dash.png',
  damage: '/assets/blade/battle_damage.png',
  skill: '/assets/blade/battle_skill.png',
  kick: '/assets/blade/battle_kick.png',
};

// Sprite Sheet 02 (4x4 = 256x256 per cell, full HD RGBA transparent)
export const BLADE_FINISHER_ASSETS: Record<BladeFinisherPoseKey, string> = {
  ready: '/assets/blade/finisher_00_ready.png',
  card_draw: '/assets/blade/finisher_01_card_draw.png',
  card_scan: '/assets/blade/finisher_02_card_scan.png',
  triple_cards: '/assets/blade/finisher_03_triple_cards.png',
  charge_a: '/assets/blade/finisher_04_charge_a.png',
  charge_b: '/assets/blade/finisher_05_charge_b.png',
  crouch: '/assets/blade/finisher_06_crouch.png',
  dash: '/assets/blade/finisher_07_dash.png',
  jump: '/assets/blade/finisher_08_jump.png',
  air_tuck: '/assets/blade/finisher_09_air_tuck.png',
  air_prep: '/assets/blade/finisher_10_air_prep.png',
  kick_start: '/assets/blade/finisher_11_kick_start.png',
  kick_mid: '/assets/blade/finisher_12_kick_mid.png',
  kick_impact: '/assets/blade/finisher_13_kick_impact.png',
  landing: '/assets/blade/finisher_14_landing.png',
  finish: '/assets/blade/finisher_15_finish.png',
};

// Sprite Sheet 03 (2x2 = 512x512 per cell, full HD RGBA transparent)
export const BLADE_CLOSEUP_ASSETS: Record<BladeCloseupKey, string> = {
  helmet: '/assets/blade/closeup_helmet.png',
  rouzer: '/assets/blade/closeup_rouzer.png',
  bust: '/assets/blade/closeup_bust.png',
  kick: '/assets/blade/closeup_kick.png',
};

export function mapAnimStateToBladeBattlePose(
  anim: AnimState,
  frame: number,
  isFullBody = false
): BladeBattlePoseKey {
  if (isFullBody) return 'idle';
  const f = frame % 4;
  switch (anim) {
    case 'IDLE':
      return 'idle';
    case 'RUN':
      return 'run';
    case 'DASH':
      return f % 2 === 0 ? 'dash' : 'run';
    case 'ATTACK':
      return 'slash';
    case 'SLASH':
      return f < 2 ? 'slash' : 'card';
    case 'SKILL':
      return f < 2 ? 'card' : 'skill';
    case 'FINISHER':
      return 'kick';
    case 'DAMAGE':
      return 'damage';
    case 'VICTORY':
      return f % 2 === 0 ? 'skill' : 'idle';
    default:
      return 'idle';
  }
}

const imageCache = new Map<string, HTMLImageElement>();
const loadingSet = new Set<string>();
const loadListeners = new Set<() => void>();
let battlePreloadStarted = false;
let finisherPreloadPromise: Promise<void> | null = null;

function notifyBladeListeners(): void {
  loadListeners.forEach((cb) => cb());
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const existing = imageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = existing ?? new Image();
    img.decoding = 'async';
    const done = (ok: boolean) => {
      loadingSet.delete(url);
      if (ok && img.naturalWidth > 0) {
        imageCache.set(url, img);
        notifyBladeListeners();
        resolve(img);
      } else {
        resolve(null);
      }
    };
    if (loadingSet.has(url)) {
      img.addEventListener('load', () => done(true), { once: true });
      img.addEventListener('error', () => done(false), { once: true });
      return;
    }
    loadingSet.add(url);
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = url;
    imageCache.set(url, img);
  });
}

export function preloadBladeBattleSprites(): void {
  if (battlePreloadStarted || typeof window === 'undefined') return;
  battlePreloadStarted = true;
  Object.values(BLADE_BATTLE_ASSETS).forEach((url) => {
    void loadImage(url);
  });
}

export function preloadBladeFinisherAssets(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (finisherPreloadPromise) return finisherPreloadPromise;
  const urls = [
    ...Object.values(BLADE_FINISHER_ASSETS),
    ...Object.values(BLADE_CLOSEUP_ASSETS),
  ];
  finisherPreloadPromise = Promise.all(urls.map(loadImage)).then(() => undefined);
  return finisherPreloadPromise;
}

export function getBladeBattleImage(pose: BladeBattlePoseKey): HTMLImageElement | null {
  const url = BLADE_BATTLE_ASSETS[pose];
  const img = imageCache.get(url);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  preloadBladeBattleSprites();
  void loadImage(url);
  return null;
}

export function subscribeBladeSpritesLoaded(listener: () => void): () => void {
  preloadBladeBattleSprites();
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

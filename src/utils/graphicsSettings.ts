import { GraphicsFpsCap, GraphicsQuality, GraphicsSettings, TransitionMode } from '../types/game';

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsSettings> = {
  LOW: {
    quality: 'LOW',
    fpsCap: 30,
    transitionMode: 'FAST',
    blurAndGlow: false,
    screenShake: false,
    battleVfx: false,
    parallax: false,
  },
  MEDIUM: {
    quality: 'MEDIUM',
    fpsCap: 60,
    transitionMode: 'FULL',
    blurAndGlow: false,
    screenShake: true,
    battleVfx: true,
    parallax: false,
  },
  HIGH: {
    quality: 'HIGH',
    fpsCap: 60,
    transitionMode: 'FULL',
    blurAndGlow: true,
    screenShake: true,
    battleVfx: true,
    parallax: true,
  },
};

export function detectRecommendedQuality(): GraphicsQuality {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'HIGH';
  }

  try {
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    if (prefersReducedMotion) {
      return 'LOW';
    }

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };

    const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
    const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
    const saveData = Boolean(nav.connection?.saveData);

    if (saveData || cores <= 2 || memoryGb <= 2) {
      return 'LOW';
    }

    const isTouchDevice =
      window.matchMedia?.('(pointer: coarse)').matches === true ||
      'ontouchstart' in window ||
      (typeof nav.maxTouchPoints === 'number' && nav.maxTouchPoints > 0);
    const ua = nav.userAgent || '';
    const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

    if (isTouchDevice || isMobileUa || cores <= 4 || memoryGb <= 4) {
      return 'MEDIUM';
    }

    return 'HIGH';
  } catch {
    return 'MEDIUM';
  }
}

export function getRecommendedGraphicsSettings(): GraphicsSettings {
  return { ...GRAPHICS_PRESETS[detectRecommendedQuality()] };
}

function isValidQuality(val: unknown): val is GraphicsQuality {
  return val === 'LOW' || val === 'MEDIUM' || val === 'HIGH';
}

function isValidTransitionMode(val: unknown): val is TransitionMode {
  return val === 'FULL' || val === 'FAST' || val === 'OFF';
}

function isValidFpsCap(val: unknown): val is GraphicsFpsCap {
  return val === 30 || val === 60;
}

export function normalizeGraphicsSettings(
  raw?: Partial<GraphicsSettings> | null
): GraphicsSettings {
  const recommended = getRecommendedGraphicsSettings();
  if (!raw || typeof raw !== 'object') {
    return recommended;
  }

  const quality: GraphicsQuality = isValidQuality(raw.quality) ? raw.quality : recommended.quality;
  const base = GRAPHICS_PRESETS[quality];

  return {
    quality,
    fpsCap: isValidFpsCap(raw.fpsCap) ? raw.fpsCap : base.fpsCap,
    transitionMode: isValidTransitionMode(raw.transitionMode)
      ? raw.transitionMode
      : base.transitionMode,
    blurAndGlow: typeof raw.blurAndGlow === 'boolean' ? raw.blurAndGlow : base.blurAndGlow,
    screenShake: typeof raw.screenShake === 'boolean' ? raw.screenShake : base.screenShake,
    battleVfx: typeof raw.battleVfx === 'boolean' ? raw.battleVfx : base.battleVfx,
    parallax: typeof raw.parallax === 'boolean' ? raw.parallax : base.parallax,
  };
}

let currentSettings: GraphicsSettings = getRecommendedGraphicsSettings();
const listeners = new Set<(settings: GraphicsSettings) => void>();

export function getCurrentGraphicsSettings(): GraphicsSettings {
  return currentSettings;
}

export function subscribeGraphicsSettings(
  listener: (settings: GraphicsSettings) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function applyGraphicsSettings(settings: GraphicsSettings): void {
  currentSettings = settings;
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-gfx-quality', settings.quality.toLowerCase());
    root.setAttribute('data-gfx-blur', settings.blurAndGlow ? 'on' : 'off');
    root.setAttribute('data-gfx-shake', settings.screenShake ? 'on' : 'off');
    root.setAttribute('data-gfx-vfx', settings.battleVfx ? 'on' : 'off');
    root.setAttribute('data-gfx-fps', String(settings.fpsCap));
  }
  listeners.forEach((fn) => fn(settings));
}

export function getQualityLabelThai(quality: GraphicsQuality): string {
  if (quality === 'LOW') return 'ลื่นสุด';
  if (quality === 'MEDIUM') return 'สมดุล';
  return 'สูงสุด';
}

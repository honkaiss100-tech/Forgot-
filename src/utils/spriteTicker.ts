import { getCurrentGraphicsSettings } from './graphicsSettings';

interface SpriteSubscription {
  element: HTMLCanvasElement;
  baseIntervalMs: number;
  isIdle: boolean;
  lastTickAt: number;
  visible: boolean;
  onTick: () => void;
}

const subscriptions = new Map<HTMLCanvasElement, SpriteSubscription>();
let rafId = 0;
let observer: IntersectionObserver | null = null;
let visibilityBound = false;
let isDocumentHidden = typeof document !== 'undefined' ? document.hidden : false;
let lastLoopAt = 0;

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const sub = subscriptions.get(entry.target as HTMLCanvasElement);
          if (sub) {
            sub.visible = entry.isIntersecting;
          }
        }
      },
      { rootMargin: '80px' }
    );
  }
  return observer;
}

function handleVisibilityChange() {
  isDocumentHidden = document.hidden;
  if (!isDocumentHidden && subscriptions.size > 0 && !rafId) {
    lastLoopAt = 0;
    rafId = window.requestAnimationFrame(loop);
  }
}

function isInsidePausedScene(el: HTMLElement): boolean {
  let node: HTMLElement | null = el.parentElement;
  while (node) {
    if (node.dataset && node.dataset.spritePaused === '1') {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function loop(now: number) {
  rafId = 0;
  if (isDocumentHidden || subscriptions.size === 0) {
    return;
  }

  const gfx = getCurrentGraphicsSettings();
  const minLoopDelta = gfx.fpsCap === 30 ? 32 : 16;
  if (lastLoopAt && now - lastLoopAt < minLoopDelta) {
    rafId = window.requestAnimationFrame(loop);
    return;
  }
  lastLoopAt = now;

  // On low quality, slow down idle sprite redraws noticeably to save mobile CPU/battery
  const idleMultiplier = gfx.quality === 'LOW' ? 2.1 : gfx.quality === 'MEDIUM' ? 1.25 : 1;
  const activeMultiplier = gfx.quality === 'LOW' ? 1.35 : 1;

  for (const sub of subscriptions.values()) {
    if (!sub.visible || !sub.element.isConnected) continue;
    const targetInterval = Math.max(
      minLoopDelta,
      Math.round(sub.baseIntervalMs * (sub.isIdle ? idleMultiplier : activeMultiplier))
    );
    if (now - sub.lastTickAt >= targetInterval) {
      if (isInsidePausedScene(sub.element)) {
        sub.lastTickAt = now;
        continue;
      }
      sub.lastTickAt = now;
      sub.onTick();
    }
  }

  if (subscriptions.size > 0 && !isDocumentHidden) {
    rafId = window.requestAnimationFrame(loop);
  }
}

export function registerSpriteTicker(
  element: HTMLCanvasElement,
  fps: number,
  isIdle: boolean,
  onTick: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const sub: SpriteSubscription = {
    element,
    baseIntervalMs: Math.max(60, Math.round(1000 / Math.max(1, fps))),
    isIdle,
    lastTickAt: now,
    visible: true,
    onTick,
  };

  subscriptions.set(element, sub);
  const io = getObserver();
  io?.observe(element);

  if (!rafId && !isDocumentHidden) {
    rafId = window.requestAnimationFrame(loop);
  }

  return () => {
    subscriptions.delete(element);
    io?.unobserve(element);
    if (subscriptions.size === 0 && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}

import React, { useEffect, useState } from 'react';
import { Maximize2, RotateCw, Smartphone } from 'lucide-react';

interface LandscapeGuardProps {
  children: React.ReactNode;
}

export type LandscapeTier =
  | 'small-mobile'    // 568–667px
  | 'standard-mobile' // 668–844px
  | 'large-mobile'    // 845–1023px
  | 'tablet'          // 1024–1365px
  | 'desktop'         // 1366–1919px
  | 'wide';           // 1920px+

export interface ViewportInfo {
  width: number;
  height: number;
  isTouch: boolean;
  tier: LandscapeTier;
  isShortLandscape: boolean;
  isUltrawide: boolean;
}

export function classifyLandscapeTier(width: number, height: number): LandscapeTier {
  // Always factor both width and real viewport height so compact phones
  // with wide logical CSS widths stay comfortably scaled.
  if (width >= 1920) return 'wide';
  if (width >= 1366) return 'desktop';
  if (width >= 1024) return height < 520 ? 'large-mobile' : 'tablet';
  if (width >= 845) return 'large-mobile';
  if (width >= 668) return 'standard-mobile';
  return 'small-mobile';
}

function readViewport(): ViewportInfo {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isTouch: false,
      tier: 'tablet',
      isShortLandscape: false,
      isUltrawide: false,
    };
  }
  const width = Math.max(1, Math.round(window.visualViewport?.width ?? window.innerWidth));
  const height = Math.max(1, Math.round(window.visualViewport?.height ?? window.innerHeight));
  const isTouch =
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;
  return {
    width,
    height,
    isTouch,
    tier: classifyLandscapeTier(width, height),
    isShortLandscape: height <= 480,
    isUltrawide: width / height >= 2.1,
  };
}

function syncViewportAttrs(vp: ViewportInfo): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.landscapeTier = vp.tier;
  root.dataset.shortLandscape = vp.isShortLandscape ? '1' : '0';
  root.dataset.ultrawide = vp.isUltrawide ? '1' : '0';
  root.dataset.orientationMode = vp.width <= vp.height ? 'portrait' : 'landscape';
  root.style.setProperty('--vp-w', `${vp.width}px`);
  root.style.setProperty('--vp-h', `${vp.height}px`);
}

async function tryLockLandscapeOrientation(requestFullscreenIfAllowed = false): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const el = document.documentElement;
    if (requestFullscreenIfAllowed && !document.fullscreenElement && el.requestFullscreen) {
      await el.requestFullscreen();
    }
  } catch {
    // Fullscreen can be blocked when not triggered by user gesture
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // iOS Safari / desktop browsers disallow orientation.lock outside fullscreen/PWA;
    // the Rotate Device overlay handles portrait blocking cleanly.
  }
}

/**
 * Strict Landscape-Only Guard:
 * - Attempts Screen Orientation API lock to 'landscape' on supported devices/PWAs.
 * - Strictly blocks portrait & square viewports (width <= height) by hiding/unmounting
 *   all gameplay UI and showing the animated "PLEASE ROTATE YOUR DEVICE" screen.
 * - Publishes live 6-tier landscape viewport attributes (width + height aware) onto <html>
 *   so every screen adapts natively at 1:1 scale with crisp pixel-art fidelity.
 */
export const LandscapeGuard: React.FC<LandscapeGuardProps> = ({ children }) => {
  const [vp, setVp] = useState<ViewportInfo>(() => {
    const initial = readViewport();
    syncViewportAttrs(initial);
    return initial;
  });

  useEffect(() => {
    const sync = () => {
      const next = readViewport();
      syncViewportAttrs(next);
      setVp(next);
    };
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    screen.orientation?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
      screen.orientation?.removeEventListener?.('change', sync);
    };
  }, []);

  // Attempt Screen Orientation API landscape lock on mount, fullscreen entry,
  // and once on first user pointer interaction (Android Chrome PWA / WebView).
  useEffect(() => {
    void tryLockLandscapeOrientation(false);
    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        void tryLockLandscapeOrientation(false);
      }
    };
    const onFirstGesture = () => {
      void tryLockLandscapeOrientation(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('pointerdown', onFirstGesture);
    };
  }, []);

  // Strict Landscape-Only: block portrait AND square viewports so gameplay never squishes
  const isPortraitBlocked = vp.width <= vp.height;

  const handleRequestLandscapeFullscreen = async () => {
    await tryLockLandscapeOrientation(true);
    const next = readViewport();
    syncViewportAttrs(next);
    setVp(next);
  };

  if (isPortraitBlocked) {
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="landscape-required-heading"
        className="landscape-rotate-guard fixed inset-0 z-[200] bg-[#060912] text-[#F1EDE4] flex flex-col items-center justify-center p-5 pt-safe pb-safe pl-safe pr-safe text-center select-none overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.22), rgba(234,179,8,0.14) 44%, transparent 72%)',
          }}
        />
        <div className="relative z-10 w-full max-w-sm bg-[#0C1324]/96 border-2 border-amber-400/80 shadow-[0_24px_64px_rgba(0,0,0,0.92)] p-6 space-y-4">
          {/* Animated Rotate Phone Visual */}
          <div className="relative w-24 h-24 mx-auto flex items-center justify-center bg-[#121D36] border-2 border-cyan-400/60">
            <Smartphone className="landscape-rotate-phone w-11 h-11 text-[#FDE047]" />
            <RotateCw className="w-5 h-5 text-cyan-300 absolute -top-2.5 -right-2.5 bg-[#070B16] border border-cyan-400 p-0.5" />
          </div>

          <div className="space-y-2">
            <div className="inline-block px-2.5 py-0.5 bg-cyan-500/15 border border-cyan-400/55 text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase">
              LANDSCAPE ONLY
            </div>
            <h1
              id="landscape-required-heading"
              className="text-lg sm:text-xl font-bold text-[#FDE047] tracking-wide leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              PLEASE ROTATE YOUR DEVICE
            </h1>
            <p className="text-sm font-semibold text-white">
              กรุณาหมุนหน้าจอเป็นแนวนอน
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Pixel Rider Heroes รองรับการเล่นในแนวนอนเท่านั้น เมื่อหมุนเครื่องกลับเป็นแนวนอน เกมจะเปิดกลับมาแสดงผลตามปกติทันที
            </p>
          </div>

          <button
            type="button"
            onClick={handleRequestLandscapeFullscreen}
            className="w-full min-h-[44px] px-4 py-2.5 bg-gradient-to-r from-[#FDE047] to-amber-400 hover:brightness-105 text-[#090B14] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-transform active:translate-y-[1px]"
          >
            <Maximize2 className="w-4 h-4 shrink-0" />
            <span>เปิดเต็มจอแนวนอน</span>
          </button>

          <p className="text-[10.5px] font-mono text-slate-400 leading-snug">
            {vp.isTouch
              ? '* iPhone / iPad: ปิด Orientation Lock ในศูนย์ควบคุมแล้วหมุนเครื่องเป็นแนวนอน'
              : '* Desktop: ขยายความกว้างหน้าต่างให้มากกว่าความสูงเพื่อเริ่มเล่น'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      id="landscape-stage"
      data-landscape-tier={vp.tier}
      data-short-landscape={vp.isShortLandscape ? '1' : '0'}
      data-ultrawide={vp.isUltrawide ? '1' : '0'}
      className="relative w-full h-[100dvh] overflow-hidden bg-[#090B10]"
    >
      {children}
    </div>
  );
};

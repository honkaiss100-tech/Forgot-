import React, { useEffect, useRef } from 'react';
import { getCurrentGraphicsSettings } from '../utils/graphicsSettings';
import { getRevealStartProgress, renderTransitionFrame } from '../utils/transitionRenderer';
import type { SceneTransitionConfig } from './SceneTransition';

interface StagePixelTransitionProps {
  config: SceneTransitionConfig;
  zIndexClassName?: string;
  hidden?: boolean;
  onMidpoint: () => void;
  onComplete: () => void;
}

const VIRTUAL_HEIGHT = 240;

/**
 * 16-bit 6-stage pixel-art stage transition canvas (used strictly for stage changes):
 * 01 Start Wipe -> 02 Sweep -> 03 Center Emblem -> 04 Transition Flash -> 05 Reveal -> 06 READY / GO!
 */
export const StagePixelTransition: React.FC<StagePixelTransitionProps> = ({
  config,
  zIndexClassName = 'z-[120]',
  hidden = false,
  onMidpoint,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subtitleRef = useRef<HTMLDivElement | null>(null);

  const onMidpointRef = useRef(onMidpoint);
  const onCompleteRef = useRef(onComplete);
  onMidpointRef.current = onMidpoint;
  onCompleteRef.current = onComplete;

  const midpointFiredRef = useRef(false);
  const finishedRef = useRef(false);
  const skipRequestedRef = useRef(false);

  useEffect(() => {
    const gfx = getCurrentGraphicsSettings();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

    const effectiveMode = config.forcePreview
      ? 'FULL'
      : gfx.transitionMode === 'OFF'
        ? 'OFF'
        : gfx.transitionMode === 'FAST' || prefersReducedMotion
          ? 'FAST'
          : 'FULL';

    if (effectiveMode === 'OFF') {
      onMidpointRef.current();
      onCompleteRef.current();
      return;
    }

    const isFast = effectiveMode === 'FAST';
    const showReadyBanner = config.showReadyBanner !== false;
    const readyText = (config.readyText || 'READY / GO!').toUpperCase();
    const baseDuration = config.durationMs ?? (showReadyBanner ? 2600 : 1950);
    const totalDuration = isFast
      ? Math.max(720, Math.min(1150, Math.round(baseDuration * 0.44)))
      : Math.max(1600, Math.min(3800, baseDuration));
    const minFrameMs = gfx.fpsCap === 30 ? 32 : 16;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      onMidpointRef.current();
      onCompleteRef.current();
      return;
    }

    // Match aspect ratio with square pixels (locked virtual height = 240px for hi-bit 16-bit clarity)
    const rect = container.getBoundingClientRect();
    const aspect = rect.height > 0 ? rect.width / rect.height : 16 / 9;
    const vw = Math.max(320, Math.min(580, Math.round(VIRTUAL_HEIGHT * aspect)));
    const vh = VIRTUAL_HEIGHT;
    if (canvas.width !== vw) canvas.width = vw;
    if (canvas.height !== vh) canvas.height = vh;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      onMidpointRef.current();
      onCompleteRef.current();
      return;
    }
    ctx.imageSmoothingEnabled = false;

    midpointFiredRef.current = false;
    finishedRef.current = false;
    skipRequestedRef.current = false;
    container.style.pointerEvents = 'auto';
    if (subtitleRef.current) {
      subtitleRef.current.style.opacity = '0';
    }

    let rafId = 0;
    let startedAt = 0;
    let lastDrawAt = 0;
    let skipOffsetMs = 0;
    let lastSubtitleVisible = false;
    let lastInteractive = false;

    const swapThreshold = isFast ? 0.34 : 0.38;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      if (!startedAt) startedAt = now;

      if (lastDrawAt && now - lastDrawAt < minFrameMs) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawAt = now;

      let elapsed = now - startedAt + skipOffsetMs;
      let progress = Math.min(1, Math.max(0, elapsed / totalDuration));

      // Allow smooth tap-to-skip straight into Stage 05 Reveal after stage has swapped
      if (skipRequestedRef.current && midpointFiredRef.current) {
        const revealStart = getRevealStartProgress(isFast);
        if (progress < revealStart) {
          skipOffsetMs += (revealStart - progress) * totalDuration;
          elapsed = now - startedAt + skipOffsetMs;
          progress = revealStart;
        }
        skipRequestedRef.current = false;
      }

      const result = renderTransitionFrame(ctx, vw, vh, progress, {
        fast: isFast,
        showReadyBanner,
        readyText,
      });

      if (result.isOpaque && progress >= swapThreshold && !midpointFiredRef.current) {
        midpointFiredRef.current = true;
        onMidpointRef.current();
      }

      if (subtitleRef.current && result.showSubtitle !== lastSubtitleVisible) {
        lastSubtitleVisible = result.showSubtitle;
        subtitleRef.current.style.opacity = result.showSubtitle ? '1' : '0';
      }

      if (result.isInteractiveReveal !== lastInteractive) {
        lastInteractive = result.isInteractiveReveal;
        container.style.pointerEvents = result.isInteractiveReveal ? 'none' : 'auto';
      }

      if (progress >= 1) {
        if (!midpointFiredRef.current) {
          midpointFiredRef.current = true;
          onMidpointRef.current();
        }
        finishedRef.current = true;
        ctx.clearRect(0, 0, vw, vh);
        onCompleteRef.current();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    // Draw initial frame synchronously to prevent any 1-frame flash
    renderTransitionFrame(ctx, vw, vh, 0.01, {
      fast: isFast,
      showReadyBanner,
      readyText,
    });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      finishedRef.current = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [config]);

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="polite"
      aria-label={config.title || 'Changing stage'}
      onClick={() => {
        if (midpointFiredRef.current && !finishedRef.current) {
          skipRequestedRef.current = true;
        }
      }}
      className={`fixed inset-0 ${zIndexClassName} overflow-hidden select-none`}
      style={{
        contain: 'layout paint',
        ...(hidden ? { visibility: 'hidden', pointerEvents: 'none' } : {}),
      }}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixelated"
        style={{ imageRendering: 'pixelated' }}
      />

      {config.subtitle && (
        <div
          ref={subtitleRef}
          className="pointer-events-none fixed inset-x-4 bottom-6 sm:bottom-8 flex justify-center transition-opacity duration-150"
          style={{ opacity: 0 }}
        >
          <span className="max-w-full truncate font-mono text-[11px] sm:text-xs font-bold tracking-[0.16em] text-sky-200/90 uppercase">
            {config.subtitle}
          </span>
        </div>
      )}
    </div>
  );
};

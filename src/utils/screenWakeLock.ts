import { useEffect } from 'react';

type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
};

type WakeLockApiLike = {
  request?: (type: 'screen') => Promise<WakeLockSentinelLike>;
};

// Tiny valid silent 1x1 blank MP4 loop fallback for iOS/older browsers without navigator.wakeLock
const SILENT_KEEPALIVE_MP4_DATA_URI =
  'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAu1tZGF0AAAC' +
  'rgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjc5NSA2YThhOWI2IC0g' +
  'SC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAxNyAtIGh0dHA6Ly93' +
  'd3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVib' +
  'G9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lf' +
  'cmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxs' +
  'aXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21h' +
  'X3FwX29mZnNldD0tMiB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhy' +
  'ZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNv' +
  'bnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0zIGJfcHlyYW1pZD0yIGJfYWRhcHQ9MSBiX2Jp' +
  'YXM9MCBkaXJlY3Q9MSB3ZWlnaHRiPTEgb3Blbl9nb3A9MCB3ZWlnaHRwPTIga2V5aW50PTI1' +
  'MCBrZXlpbnRfbWluPTI1IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhl' +
  'YWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1h' +
  'eD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMAgAAABiW2WIhAAX//728P/+' +
  'v8AAQAAa21tZGF0AAABAAgAAAEAAACgAAAAfQAAAAoAAABtb292AAAAbG12aGQAAAAAAAAA' +
  'AAAAAAAAAAAAA+gAAAPoAAEAAAEAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAA' +
  'AAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAABidWR0YQAAAFJt' +
  'ZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAACVpbHN0AAAAHX10' +
  'b28AAAAVdGFnZGF0YQAAAANsYXZmNTcAAAB8dHJhawAAAFx0a2hkAAAAAwAAAAAAAAAAAAAA' +
  'AQAAAAAAAAPoAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAA' +
  'AAAAAALAAAAACAAAAAQAAAAEdG1kaWEAAAAgbWRoZAAAAAAAAAAAAAAAAAAAKAAAACgAAQAA' +
  'AAAAAC1oZGxyAAAAAAAAAAB2aWRlAAAAAAAAAAAAAAAAVmlkZW9IYW5kbGVyAAAAAlNtaW5m' +
  'AAAAFHZtaGQAAAABAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAA' +
  'AAEAAAH0c3RibAAAALhzdHNkAAAAAAAAAAEAAACoYXZjMQAAAAAAAAABAAAAAAAAAAAAAAAA' +
  'AAAAAAACAAIA//wAAABISEgAAAEAAAABAAAAAAAAAABhdmNDAWQAHv/hABlnZAAeq2zZgFoQ' +
  'gAAAwAAQAAADA8WLZYgBAAZo6+PLIsAAAAAEhZ2V0AAAAF3N0dHMAAAAAAAAAAQAAAAEAAAAB' +
  'AAAADHN0c2MAAAAAAAAAAQAAAAEAAAABAAAAAQAAABRzdHN6AAAAAAAAAAAAAAABAAAAYgAA' +
  'ABRzdGNvAAAAAAAAAAEAAAAs';

/**
 * Keeps the device screen awake while playing using the Screen Wake Lock API,
 * automatically re-acquiring on visibility/focus/gesture changes and falling
 * back to a silent 1x1 muted playsInline video loop when wakeLock is unavailable.
 */
export function useKeepScreenAwake(enabled = true): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let disposed = false;
    let sentinel: WakeLockSentinelLike | null = null;
    let fallbackVideo: HTMLVideoElement | null = null;
    let usingFallback = false;

    const handleSentinelRelease = () => {
      sentinel = null;
    };

    const stopFallbackVideo = () => {
      if (fallbackVideo) {
        try {
          fallbackVideo.pause();
          fallbackVideo.removeAttribute('src');
          fallbackVideo.load();
          fallbackVideo.remove();
        } catch {
          // Ignore cleanup errors
        }
        fallbackVideo = null;
      }
      usingFallback = false;
    };

    const startFallbackVideo = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      if (!fallbackVideo) {
        const video = document.createElement('video');
        video.setAttribute('aria-hidden', 'true');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.playsInline = true;
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.preload = 'auto';
        video.src = SILENT_KEEPALIVE_MP4_DATA_URI;
        video.style.position = 'fixed';
        video.style.width = '1px';
        video.style.height = '1px';
        video.style.opacity = '0.001';
        video.style.pointerEvents = 'none';
        video.style.bottom = '0';
        video.style.right = '0';
        video.style.zIndex = '-1';
        document.body.appendChild(video);
        fallbackVideo = video;
      }
      try {
        await fallbackVideo.play();
        usingFallback = true;
      } catch {
        // Requires user gesture on strict mobile webviews; next pointerdown retries cleanly
      }
    };

    const acquireWakeLock = async (fromGesture = false) => {
      if (disposed || document.visibilityState !== 'visible') return;
      if (sentinel && !sentinel.released) return;

      const wakeLockApi = (navigator as { wakeLock?: WakeLockApiLike }).wakeLock;
      if (wakeLockApi?.request) {
        try {
          const nextSentinel = await wakeLockApi.request('screen');
          if (disposed || document.visibilityState !== 'visible') {
            await nextSentinel.release().catch(() => {});
            return;
          }
          sentinel = nextSentinel;
          sentinel.addEventListener?.('release', handleSentinelRelease);
          if (usingFallback) {
            stopFallbackVideo();
          }
          return;
        } catch {
          // Browser blocked wakeLock (e.g., power saver / iOS WebView) -> fallback on gesture
        }
      }

      if (fromGesture || !wakeLockApi?.request) {
        await startFallbackVideo();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void acquireWakeLock(false);
      } else {
        if (sentinel && !sentinel.released) {
          void sentinel.release().catch(() => {});
        }
        sentinel = null;
        if (fallbackVideo && !fallbackVideo.paused) {
          fallbackVideo.pause();
        }
      }
    };

    const onFullscreenChange = () => {
      if (document.visibilityState === 'visible') {
        void acquireWakeLock(false);
      }
    };

    const onUserGesture = () => {
      if (document.visibilityState !== 'visible') return;
      if (!sentinel || sentinel.released || usingFallback) {
        void acquireWakeLock(true);
      }
    };

    void acquireWakeLock(false);

    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('pointerdown', onUserGesture, { passive: true });
    window.addEventListener('touchstart', onUserGesture, { passive: true });
    window.addEventListener('keydown', onUserGesture, { passive: true });

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('pointerdown', onUserGesture);
      window.removeEventListener('touchstart', onUserGesture);
      window.removeEventListener('keydown', onUserGesture);
      if (sentinel && !sentinel.released) {
        sentinel.removeEventListener?.('release', handleSentinelRelease);
        void sentinel.release().catch(() => {});
      }
      sentinel = null;
      stopFallbackVideo();
    };
  }, [enabled]);
}

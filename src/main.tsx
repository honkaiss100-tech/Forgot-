import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __pixelRiderBootTimer?: number;
    __pixelRiderClearAndReload?: () => void;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__pixelRiderDeferredInstallPrompt = e as unknown as NonNullable<
      Window['__pixelRiderDeferredInstallPrompt']
    >;
  });

  // Register PWA service worker only in production so dev preview never serves stale bundles
  if (import.meta.env.PROD) {
    try {
      if ('serviceWorker' in navigator) {
        registerSW({
          immediate: true,
          onRegisterError: () => {
            // Ignore service worker registration errors in restricted iframes
          },
        });
      }
    } catch {
      // Ignore restricted navigator.serviceWorker access
    }
  }

  // Auto-recover if a lazy chunk fails after a fresh deploy while the tab is open
  window.addEventListener('vite:preloadError', (e) => {
    e.preventDefault();
    window.__pixelRiderClearAndReload?.();
  });
}

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#090B10] text-[#F1EDE4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121522] border-2 border-amber-500 p-5 space-y-3">
            <h1 className="text-base font-bold text-amber-300">เกิดข้อผิดพลาดในการโหลดเกม</h1>
            <p className="text-xs font-mono text-rose-300 break-words">{this.state.error.message}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (window.__pixelRiderClearAndReload) {
                    window.__pixelRiderClearAndReload();
                  } else {
                    window.location.reload();
                  }
                }}
                className="min-h-[40px] px-4 py-2 bg-cyan-400 text-[#090B10] font-bold text-xs cursor-pointer"
              >
                ล้างแคชและโหลดใหม่
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('pixel_rider_save_v0_2');
                  } catch {
                    // Ignore storage access errors
                  }
                  window.location.reload();
                }}
                className="min-h-[40px] px-4 py-2 bg-amber-500 text-[#090B10] font-bold text-xs cursor-pointer"
              >
                รีเซ็ตเซฟและโหลดใหม่
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root')!;
rootEl.setAttribute('data-mounted', '1');
if (typeof window !== 'undefined') {
  if (window.__pixelRiderBootTimer) {
    window.clearTimeout(window.__pixelRiderBootTimer);
  }
  try {
    window.sessionStorage.removeItem('pr_boot_recover_v1');
  } catch {
    // Ignore storage access errors
  }
  // Remove cache-busting query param added by automatic boot recovery
  try {
    if (window.location.search.includes('_r=')) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('_r');
      window.history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    }
  } catch {
    // Ignore history API errors
  }
}

document.getElementById('boot-splash')?.remove();
const bootFallbackEl = document.getElementById('boot-fallback');
if (bootFallbackEl) {
  bootFallbackEl.remove();
}

createRoot(rootEl).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);

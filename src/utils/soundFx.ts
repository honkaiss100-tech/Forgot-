import { BgmTrackMode, Rarity, SoundSettings, UltimateAudioMode } from '../types/game';
import { ArcadeBgmEngine, ArcadeBgmTrack } from './arcadeBgm';

export type SoundChannel = 'ui' | 'sfx' | 'ultimate' | 'bgm';
export type BgmScene = 'title' | 'event' | 'menu' | 'battle' | 'boss';

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  masterEnabled: true,
  masterVolume: 0.85,
  bgmVolume: 0.65,
  bgmTrackMode: 'AUTO',
  uiVolume: 0.85,
  sfxVolume: 0.85,
  ultimateVolume: 0.9,
  ultimateAudioMode: 'ALWAYS',
};

function clampVolume(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

function normalizeUltimateAudioMode(val: unknown): UltimateAudioMode {
  return val === 'STAGE_START' ? 'STAGE_START' : 'ALWAYS';
}

function normalizeBgmTrackMode(val: unknown): BgmTrackMode {
  switch (val) {
    case 'ARCADE_MENU':
    case 'ARCADE_BATTLE':
    case 'ARCADE_BOSS':
    case 'THEME_MP3':
    case 'OFF':
      return val;
    default:
      return 'AUTO';
  }
}

export function normalizeSoundSettings(
  raw?: Partial<SoundSettings> | null,
  legacyEnabled = true
): SoundSettings {
  return {
    masterEnabled:
      typeof raw?.masterEnabled === 'boolean' ? raw.masterEnabled : Boolean(legacyEnabled),
    masterVolume: clampVolume(raw?.masterVolume, DEFAULT_SOUND_SETTINGS.masterVolume),
    bgmVolume: clampVolume(raw?.bgmVolume, DEFAULT_SOUND_SETTINGS.bgmVolume ?? 0.65),
    bgmTrackMode: normalizeBgmTrackMode(raw?.bgmTrackMode),
    uiVolume: clampVolume(raw?.uiVolume, DEFAULT_SOUND_SETTINGS.uiVolume),
    sfxVolume: clampVolume(raw?.sfxVolume, DEFAULT_SOUND_SETTINGS.sfxVolume),
    ultimateVolume: clampVolume(raw?.ultimateVolume, DEFAULT_SOUND_SETTINGS.ultimateVolume),
    ultimateAudioMode: normalizeUltimateAudioMode(raw?.ultimateAudioMode),
  };
}

function getBasePath(): string {
  const rawBase = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  return rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
}

function getZeztzAudioUrl(file: string): string {
  return `${getBasePath()}assets/zeztz/${file}`;
}

export function getMainThemeBgmUrl(): string {
  return `${getBasePath()}assets/aistudio/5190714Klu9RGuiF7jUNkp2tke2oxLTyZDS-8bjKzBZ0xuQ_Jw_cb65e112.mp3`;
}

export function getExAidFinisherAudioUrl(): string {
  return `${getBasePath()}assets/aistudio/Ex-aid_finisher_sound_effect_4febbb28.mp3`;
}

export function getBuildFinisherAudioUrl(): string {
  return `${getBasePath()}assets/aistudio/build_vortex_finish.mp3`;
}

export function getOooFinisherAudioUrl(): string {
  return `${getBasePath()}assets/aistudio/ooo_tatoba_kick.mp3`;
}

export function getDecadeFinisherAudioUrl(): string {
  return `${getBasePath()}assets/decade/decade_finisher.mp3`;
}

export function getGachaSwirlVortexUrl(): string {
  return `${getBasePath()}assets/aistudio/_1_Swirl__Retro_8-bi__1-1797685583532_aeaa089f.mp3`;
}

export function getGachaSwirlRevealUrl(): string {
  return `${getBasePath()}assets/aistudio/_1_Swirl__Retro_8-bi__4-1797685583535_d30de1b7.mp3`;
}

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export interface CutsceneTrackController {
  getCurrentTimeSec: () => number;
  isAudioPlaying: () => boolean;
  setMuted: (muted: boolean) => void;
  fadeOut: (durationMs?: number, resetTime?: boolean) => void;
  stop: () => void;
}

interface HtmlAudioPoolSlot {
  el: HTMLAudioElement;
  unlocked: boolean;
  inUseToken: number | null;
  cleanupListeners: (() => void) | null;
}

interface ManagedWebClip {
  kind: 'webaudio';
  key: string;
  source: AudioBufferSourceNode;
  gainNode: GainNode;
  ctx: AudioContext;
  startCtxTime: number;
  startOffsetSec: number;
  durationSec: number;
  playbackRate: number;
  channel: SoundChannel;
  baseGain: number;
  muted: boolean;
  fading: boolean;
  stopped: boolean;
  fadeTimer?: number;
}

interface ManagedHtmlClip {
  kind: 'html';
  key: string;
  audio: HTMLAudioElement;
  channel: SoundChannel;
  baseGain: number;
  external: boolean;
  muted: boolean;
  fading: boolean;
  stopped: boolean;
  onRelease?: () => void;
}

type ActiveClipEntry = ManagedWebClip | ManagedHtmlClip;

interface BgmState {
  key: string;
  url: string;
  audio: HTMLAudioElement;
  baseGain: number;
  fadeTimer: number | null;
  pendingGesture: boolean;
  fadingOut: boolean;
  owners: Set<string>;
}

class SoundFxEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseCache: AudioBuffer | null = null;
  private activeGachaBus: GainNode | null = null;
  private activeGachaNodes: Set<AudioNode> = new Set();
  private ctxUnlocked = false;
  private corePreloaded = false;
  private settings: SoundSettings = { ...DEFAULT_SOUND_SETTINGS };
  private activeClips = new Map<string, ActiveClipEntry>();
  private fadeTimers = new Map<HTMLAudioElement, number>();
  private throttles = new Map<string, number>();
  private listeners = new Set<(settings: SoundSettings) => void>();
  private audioBuffers = new Map<string, AudioBuffer>();
  private bufferLoads = new Map<string, Promise<AudioBuffer | null>>();
  private htmlPool: HtmlAudioPoolSlot[] = [];
  private nextClipToken = 1;
  private bgm: BgmState | null = null;
  private bgmPausedByMute = false;
  private arcadeBgm = new ArcadeBgmEngine();
  private currentBgmScene: BgmScene = 'title';
  private activeCutsceneDuckKeys = new Set<string>();
  private bgmDuckMultiplier = 1;

  constructor() {
    this.installGestureUnlock();
  }

  private ensurePlaybackAudioSession(): void {
    if (typeof navigator === 'undefined') return;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore unsupported audioSession APIs
    }
  }

  private ensureHtmlPool(): HtmlAudioPoolSlot[] {
    if (this.htmlPool.length > 0 || typeof Audio === 'undefined') {
      return this.htmlPool;
    }
    for (let i = 0; i < 3; i++) {
      try {
        const el = new Audio();
        el.preload = 'auto';
        (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
        this.htmlPool.push({
          el,
          unlocked: false,
          inUseToken: null,
          cleanupListeners: null,
        });
      } catch {
        break;
      }
    }
    return this.htmlPool;
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    return this.ctx;
  }

  private playSilentWebBuffer(ctx: AudioContext): void {
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore silent buffer errors
    }
  }

  public unlockAudio(strictGesture = false): void {
    this.ensurePlaybackAudioSession();

    const ctx = this.getOrCreateContext();
    if (ctx) {
      if (ctx.state !== 'running') {
        ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running' && !this.ctxUnlocked) {
              this.playSilentWebBuffer(ctx);
              this.ctxUnlocked = true;
            }
          })
          .catch(() => {});
      } else if (!this.ctxUnlocked) {
        this.playSilentWebBuffer(ctx);
        this.ctxUnlocked = true;
      }
    }

    if (strictGesture) {
      this.tryResumePendingBgm();
      this.refreshActiveBgm();
      const pool = this.ensureHtmlPool();
      pool.forEach((slot) => {
        if (slot.unlocked || slot.inUseToken !== null) return;
        try {
          slot.el.muted = false;
          slot.el.volume = 0.01;
          slot.el.src = SILENT_WAV_DATA_URI;
          const p = slot.el.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (slot.inUseToken === null) {
                try {
                  slot.el.pause();
                  slot.el.currentTime = 0;
                } catch {
                  // Ignore
                }
              }
              slot.unlocked = true;
            }).catch(() => {});
          } else {
            slot.unlocked = true;
          }
        } catch {
          // Will retry on next strict gesture
        }
      });
    }

    if (!this.corePreloaded) {
      this.corePreloaded = true;
      this.preloadCoreFinishers();
    }
  }

  private installGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const onStrictGesture = () => {
      this.unlockAudio(true);
    };
    const onSoftGesture = () => {
      this.unlockAudio(false);
    };
    const strictEvents: (keyof WindowEventMap)[] = [
      'click',
      'touchend',
      'keydown',
      'pointerup',
      'mousedown',
    ];
    strictEvents.forEach((ev) => {
      window.addEventListener(ev, onStrictGesture, { capture: true, passive: true });
    });
    window.addEventListener('touchstart', onSoftGesture, { capture: true, passive: true });
  }

  public preloadCoreFinishers(): void {
    const urls = [
      getBuildFinisherAudioUrl(),
      getExAidFinisherAudioUrl(),
      getOooFinisherAudioUrl(),
      getDecadeFinisherAudioUrl(),
      getGachaSwirlVortexUrl(),
      getGachaSwirlRevealUrl(),
      getZeztzAudioUrl('zeztz_banish.mp3'),
      getZeztzAudioUrl('zeztz_over_banish.mp3'),
    ];
    urls.forEach((url) => {
      void this.preloadAudioBuffer(url);
    });
  }

  public preloadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    const cached = this.audioBuffers.get(url);
    if (cached) return Promise.resolve(cached);

    const inflight = this.bufferLoads.get(url);
    if (inflight) return inflight;

    const ctx = this.getOrCreateContext();
    if (!ctx || typeof fetch === 'undefined') {
      return Promise.resolve(null);
    }

    const promise = fetch(url, { cache: 'force-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then(
        (arr) =>
          new Promise<AudioBuffer>((resolve, reject) => {
            try {
              const maybePromise = ctx.decodeAudioData(
                arr,
                (decoded) => resolve(decoded),
                (err) => reject(err)
              );
              if (maybePromise && typeof (maybePromise as Promise<AudioBuffer>).then === 'function') {
                (maybePromise as Promise<AudioBuffer>).then(resolve, reject);
              }
            } catch (err) {
              reject(err);
            }
          })
      )
      .then((decoded) => {
        this.audioBuffers.set(url, decoded);
        this.bufferLoads.delete(url);
        return decoded;
      })
      .catch(() => {
        this.bufferLoads.delete(url);
        return null;
      });

    this.bufferLoads.set(url, promise);
    return promise;
  }

  public get enabled(): boolean {
    return this.settings.masterEnabled && this.settings.masterVolume > 0;
  }

  public set enabled(value: boolean) {
    if (this.settings.masterEnabled === value) return;
    this.applySettings({ ...this.settings, masterEnabled: value });
  }

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  public shouldPlayUltimateAudio(alreadyPlayedInStage: boolean): boolean {
    if (this.getEffectiveVolume('ultimate') <= 0.001) return false;
    if (this.settings.ultimateAudioMode === 'STAGE_START' && alreadyPlayedInStage) {
      return false;
    }
    return true;
  }

  public applySettings(next: SoundSettings): void {
    const normalized = normalizeSoundSettings(next, next.masterEnabled);
    this.settings = normalized;

    this.activeClips.forEach((entry) => {
      if (entry.fading || entry.stopped) return;
      const vol = this.getEffectiveVolume(entry.channel) * entry.baseGain;
      const clamped = Math.max(0, Math.min(1, vol));
      if (entry.kind === 'webaudio') {
        try {
          entry.gainNode.gain.setTargetAtTime(
            entry.muted ? 0 : clamped,
            entry.ctx.currentTime,
            0.015
          );
        } catch {
          entry.gainNode.gain.value = entry.muted ? 0 : clamped;
        }
      } else {
        if (this.fadeTimers.has(entry.audio)) return;
        entry.audio.volume = clamped;
        if (!entry.external) {
          entry.audio.muted = entry.muted || clamped <= 0.001;
        }
      }
    });

    this.syncBgmVolume();
    this.refreshActiveBgm();

    this.listeners.forEach((fn) => {
      try {
        fn(normalized);
      } catch {
        // Ignore listener errors
      }
    });
  }

  public subscribeSettings(listener: (settings: SoundSettings) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getEffectiveVolume(channel: SoundChannel): number {
    if (!this.settings.masterEnabled || this.settings.masterVolume <= 0) return 0;
    const channelVal =
      channel === 'ui'
        ? this.settings.uiVolume
        : channel === 'ultimate'
          ? this.settings.ultimateVolume
          : channel === 'bgm'
            ? (this.settings.bgmVolume ?? DEFAULT_SOUND_SETTINGS.bgmVolume ?? 0.65)
            : this.settings.sfxVolume;
    return Math.max(0, Math.min(1, this.settings.masterVolume * channelVal));
  }

  // ---- LOOPING STREAMING BGM (TITLE & MYTHIC EVENT) ----
  private clearBgmFade(bgm: BgmState): void {
    if (bgm.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(bgm.fadeTimer);
      bgm.fadeTimer = null;
    }
  }

  private animateBgmVolume(bgm: BgmState, targetVol: number, durationMs: number, onDone?: () => void): void {
    this.clearBgmFade(bgm);
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    if (typeof window === 'undefined' || durationMs <= 16) {
      try {
        bgm.audio.volume = clampedTarget;
      } catch {
        // Ignore
      }
      onDone?.();
      return;
    }
    const startVol = bgm.audio.volume;
    const startTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    bgm.fadeTimer = window.setInterval(() => {
      if (this.bgm !== bgm) {
        this.clearBgmFade(bgm);
        return;
      }
      const nowTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const progress = Math.min(1, (nowTs - startTs) / durationMs);
      const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const val = startVol + (clampedTarget - startVol) * eased;
      try {
        bgm.audio.volume = Math.max(0, Math.min(1, val));
      } catch {
        // Ignore
      }
      if (progress >= 1) {
        this.clearBgmFade(bgm);
        onDone?.();
      }
    }, 24);
  }

  private syncBgmVolume(): void {
    const bgm = this.bgm;
    const mode = this.settings.bgmTrackMode ?? 'AUTO';
    if (!bgm || bgm.fadingOut) return;
    const forceArcadeOverride =
      mode === 'OFF' || mode === 'ARCADE_MENU' || mode === 'ARCADE_BATTLE' || mode === 'ARCADE_BOSS';
    const target = forceArcadeOverride
      ? 0
      : Math.max(0, Math.min(1, this.getEffectiveVolume('bgm') * bgm.baseGain * this.bgmDuckMultiplier));
    if (target <= 0.001) {
      this.clearBgmFade(bgm);
      try {
        bgm.audio.volume = 0;
        bgm.audio.muted = true;
        if (!bgm.audio.paused) {
          bgm.audio.pause();
          this.bgmPausedByMute = true;
        }
      } catch {
        // Ignore
      }
      return;
    }
    try {
      bgm.audio.muted = false;
    } catch {
      // Ignore
    }
    if (this.bgmPausedByMute || (bgm.audio.paused && !bgm.pendingGesture && bgm.owners.size > 0)) {
      this.bgmPausedByMute = false;
      bgm.audio.volume = Math.min(0.05, target);
      const p = bgm.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (this.bgm === bgm && !bgm.fadingOut) {
            bgm.pendingGesture = false;
            this.animateBgmVolume(bgm, target, 240);
          }
        }).catch(() => {
          if (this.bgm === bgm) bgm.pendingGesture = true;
        });
      }
      return;
    }
    this.clearBgmFade(bgm);
    try {
      bgm.audio.volume = target;
    } catch {
      // Ignore
    }
  }

  private tryResumePendingBgm(): void {
    const bgm = this.bgm;
    if (!bgm || bgm.fadingOut || bgm.owners.size === 0) return;
    if (!bgm.pendingGesture && !bgm.audio.paused) return;
    const target = Math.max(0, Math.min(1, this.getEffectiveVolume('bgm') * bgm.baseGain));
    if (target <= 0.001) return;
    this.ensurePlaybackAudioSession();
    try {
      bgm.audio.muted = false;
      bgm.audio.volume = 0.01;
    } catch {
      // Ignore
    }
    const p = bgm.audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (this.bgm !== bgm || bgm.fadingOut || bgm.owners.size === 0) {
          try {
            bgm.audio.pause();
          } catch {
            // Ignore
          }
          return;
        }
        bgm.pendingGesture = false;
        this.bgmPausedByMute = false;
        this.animateBgmVolume(bgm, this.getEffectiveVolume('bgm') * bgm.baseGain, 550);
      }).catch(() => {
        // Still waiting for allowed gesture
      });
    }
  }

  public playBgm(
    ownerId: string,
    url: string,
    options?: { baseGain?: number; fadeInMs?: number; restartIfDifferent?: boolean }
  ): void {
    if (typeof Audio === 'undefined') return;
    const baseGain = options?.baseGain ?? 0.58;
    const fadeInMs = options?.fadeInMs ?? 700;
    const target = this.shouldSuppressMp3Bgm()
      ? 0
      : Math.max(0, Math.min(1, this.getEffectiveVolume('bgm') * baseGain * this.bgmDuckMultiplier));

    if (this.bgm && this.bgm.url === url) {
      const bgm = this.bgm;
      bgm.owners.add(ownerId);
      bgm.baseGain = baseGain;
      bgm.fadingOut = false;
      this.arcadeBgm.stop(0.18);
      if (target <= 0.001) {
        this.bgmPausedByMute = true;
        this.refreshActiveBgm();
        return;
      }
      if (bgm.audio.paused) {
        try {
          bgm.audio.muted = false;
          bgm.audio.volume = 0.01;
        } catch {
          // Ignore
        }
        const p = bgm.audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.bgm === bgm && !bgm.fadingOut && bgm.owners.size > 0) {
              bgm.pendingGesture = false;
              this.bgmPausedByMute = false;
              this.animateBgmVolume(
                bgm,
                this.getEffectiveVolume('bgm') * bgm.baseGain * this.bgmDuckMultiplier,
                fadeInMs
              );
            }
          }).catch(() => {
            if (this.bgm === bgm) bgm.pendingGesture = true;
          });
        }
      } else {
        this.animateBgmVolume(bgm, target, fadeInMs);
      }
      return;
    }

    if (this.bgm) {
      this.stopBgmImmediate();
    }

    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.volume = 0.01;
    audio.muted = target <= 0.001;

    const bgm: BgmState = {
      key: url,
      url,
      audio,
      baseGain,
      fadeTimer: null,
      pendingGesture: false,
      fadingOut: false,
      owners: new Set([ownerId]),
    };
    this.bgm = bgm;
    this.bgmPausedByMute = target <= 0.001;
    if (!this.shouldSuppressMp3Bgm()) {
      this.arcadeBgm.stop(0.18);
    }

    if (target <= 0.001) {
      this.refreshActiveBgm();
      return;
    }

    this.ensurePlaybackAudioSession();
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (this.bgm !== bgm || bgm.fadingOut || bgm.owners.size === 0) {
          try {
            audio.pause();
          } catch {
            // Ignore
          }
          return;
        }
        bgm.pendingGesture = false;
        this.animateBgmVolume(bgm, this.getEffectiveVolume('bgm') * bgm.baseGain, fadeInMs);
      }).catch(() => {
        if (this.bgm === bgm) {
          bgm.pendingGesture = true;
        }
      });
    }
  }

  public releaseBgm(ownerId: string, fadeOutMs = 500): void {
    const bgm = this.bgm;
    if (!bgm) return;
    bgm.owners.delete(ownerId);
    if (bgm.owners.size > 0) return;

    bgm.fadingOut = true;
    bgm.pendingGesture = false;
    this.bgmPausedByMute = false;
    this.animateBgmVolume(bgm, 0, fadeOutMs, () => {
      if (this.bgm === bgm && bgm.owners.size === 0) {
        this.stopBgmImmediate();
        this.refreshActiveBgm();
      }
    });
  }

  public stopBgmImmediate(): void {
    const bgm = this.bgm;
    if (!bgm) return;
    this.clearBgmFade(bgm);
    this.bgm = null;
    this.bgmPausedByMute = false;
    try {
      bgm.audio.pause();
      bgm.audio.currentTime = 0;
      bgm.audio.src = '';
    } catch {
      // Ignore
    }
  }

  public isBgmActive(): boolean {
    return (
      Boolean(this.bgm && this.bgm.owners.size > 0 && !this.bgm.fadingOut) ||
      this.arcadeBgm.isPlaying()
    );
  }

  private shouldSuppressMp3Bgm(): boolean {
    const mode = this.settings.bgmTrackMode ?? 'AUTO';
    return (
      mode === 'OFF' ||
      mode === 'ARCADE_MENU' ||
      mode === 'ARCADE_BATTLE' ||
      mode === 'ARCADE_BOSS'
    );
  }

  private resolveArcadeTrackForScene(scene: BgmScene): ArcadeBgmTrack | null {
    const mode = this.settings.bgmTrackMode ?? 'AUTO';
    if (mode === 'OFF' || mode === 'THEME_MP3') return null;
    if (mode === 'ARCADE_MENU' || mode === 'ARCADE_BATTLE' || mode === 'ARCADE_BOSS') {
      return mode;
    }
    if (scene === 'title' || scene === 'event') return null;
    if (scene === 'boss') return 'ARCADE_BOSS';
    if (scene === 'battle') return 'ARCADE_BATTLE';
    return 'ARCADE_MENU';
  }

  public setBgmScene(scene: BgmScene): void {
    this.currentBgmScene = scene;
    this.refreshActiveBgm();
  }

  public refreshActiveBgm(): void {
    const mode = this.settings.bgmTrackMode ?? 'AUTO';
    const eff = this.getEffectiveVolume('bgm');

    // Mode OFF silences both arcade synth and MP3 theme
    if (mode === 'OFF' || eff <= 0.001) {
      this.arcadeBgm.stop(0.14);
      this.releaseBgm('user-theme-mode', 200);
      return;
    }

    // User selected Theme MP3 for all screens (even during gameplay)
    if (mode === 'THEME_MP3') {
      this.arcadeBgm.stop(0.2);
      if (!this.bgm || this.bgm.fadingOut) {
        this.playBgm('user-theme-mode', getMainThemeBgmUrl(), {
          baseGain: 0.5,
          fadeInMs: 550,
        });
      }
      return;
    }

    // Release user-theme-mode MP3 if user switched away from THEME_MP3
    if (this.bgm && this.bgm.owners.has('user-theme-mode')) {
      this.releaseBgm('user-theme-mode', 280);
    }

    const desiredArcadeTrack = this.resolveArcadeTrackForScene(this.currentBgmScene);
    const externalMp3Active = Boolean(
      this.bgm &&
        !this.bgm.fadingOut &&
        this.bgm.owners.size > 0 &&
        !this.bgm.owners.has('user-theme-mode') &&
        mode === 'AUTO'
    );

    if (!desiredArcadeTrack || externalMp3Active) {
      this.arcadeBgm.stop(0.22);
      return;
    }

    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      const dest = this.getOutputBus(ctx);
      this.arcadeBgm.start(ctx, dest, desiredArcadeTrack, eff);
    } else {
      // Wait for user gesture unlock; store current scene/track intent
      this.arcadeBgm.attachContext(ctx, this.getOutputBus(ctx));
      this.arcadeBgm.start(ctx, this.getOutputBus(ctx), desiredArcadeTrack, eff);
    }
  }

  public setBgmDuckKey(key: string, active: boolean): void {
    if (active) {
      this.activeCutsceneDuckKeys.add(key);
    } else {
      this.activeCutsceneDuckKeys.delete(key);
    }
    const shouldDuck = this.activeCutsceneDuckKeys.size > 0;
    this.bgmDuckMultiplier = shouldDuck ? 0.22 : 1;
    this.arcadeBgm.setDucked(shouldDuck);
    this.syncBgmVolume();
  }

  private ensureContext(channel: SoundChannel): AudioContext | null {
    if (this.getEffectiveVolume(channel) <= 0.001) return null;
    this.ensurePlaybackAudioSession();
    const ctx = this.getOrCreateContext();
    if (!ctx) return null;
    if (ctx.state !== 'running') {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running' && !this.ctxUnlocked) {
            this.playSilentWebBuffer(ctx);
            this.ctxUnlocked = true;
          }
        })
        .catch(() => {});
    }
    return ctx;
  }

  // ---- SHARED WEBAUDIO MASTER BUS & UPGRADED SYNTH PRIMITIVES ----
  private getOutputBus(ctx: AudioContext): AudioNode {
    if (!this.masterBus || this.masterBus.context !== ctx) {
      const bus = ctx.createGain();
      bus.gain.value = 1;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(5, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);
      bus.connect(comp);
      comp.connect(ctx.destination);
      this.masterBus = bus;
      this.compressor = comp;
    }
    return this.masterBus;
  }

  private getGachaBus(ctx: AudioContext): GainNode {
    if (!this.activeGachaBus || this.activeGachaBus.context !== ctx) {
      const bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(this.getOutputBus(ctx));
      this.activeGachaBus = bus;
      this.activeGachaNodes = new Set();
    }
    return this.activeGachaBus;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseCache && this.noiseCache.sampleRate === ctx.sampleRate) {
      return this.noiseCache;
    }
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseCache = buf;
    return buf;
  }

  private envTone(options: {
    freq: number;
    freqEnd?: number;
    duration: number;
    type?: OscillatorType;
    volume?: number;
    delay?: number;
    attack?: number;
    channel?: SoundChannel;
    filterFreq?: number;
    filterFreqEnd?: number;
    filterType?: BiquadFilterType;
    Q?: number;
    detune?: number;
    toGachaBus?: boolean;
  }) {
    const channel = options.channel ?? 'sfx';
    const effective = this.getEffectiveVolume(channel);
    if (effective <= 0.001) return;
    const ctx = this.ensureContext(channel);
    if (!ctx) return;

    const baseVol = options.volume ?? 0.08;
    const scaledVol = Math.max(0.0006, Math.min(0.42, baseVol * effective * 1.4));
    const start = ctx.currentTime + (options.delay ?? 0);
    const attack = Math.min(options.duration * 0.4, options.attack ?? 0.008);
    const end = start + Math.max(0.025, options.duration);

    const osc = ctx.createOscillator();
    osc.type = options.type ?? 'triangle';
    osc.frequency.setValueAtTime(Math.max(20, options.freq), start);
    if (options.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.freqEnd), end);
    }
    if (options.detune) {
      osc.detune.setValueAtTime(options.detune, start);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(scaledVol, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    let tail: AudioNode = osc;
    if (options.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = options.filterType ?? 'lowpass';
      filter.frequency.setValueAtTime(Math.max(60, options.filterFreq), start);
      if (options.filterFreqEnd) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, options.filterFreqEnd), end);
      }
      if (options.Q) filter.Q.setValueAtTime(options.Q, start);
      tail.connect(filter);
      tail = filter;
    }

    tail.connect(gain);
    const dest = options.toGachaBus ? this.getGachaBus(ctx) : this.getOutputBus(ctx);
    gain.connect(dest);

    const activeNodesSet = options.toGachaBus ? this.activeGachaNodes : null;
    if (options.toGachaBus) {
      activeNodesSet?.add(osc);
      osc.onended = () => {
        activeNodesSet?.delete(osc);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore
        }
      };
    }

    osc.start(start);
    osc.stop(end + 0.02);
  }

  private noiseBurst(options: {
    duration: number;
    volume?: number;
    delay?: number;
    attack?: number;
    channel?: SoundChannel;
    filterType?: BiquadFilterType;
    filterFreq?: number;
    filterFreqEnd?: number;
    Q?: number;
    playbackRate?: number;
    toGachaBus?: boolean;
  }) {
    const channel = options.channel ?? 'sfx';
    const effective = this.getEffectiveVolume(channel);
    if (effective <= 0.001) return;
    const ctx = this.ensureContext(channel);
    if (!ctx) return;

    const scaledVol = Math.max(0.0006, Math.min(0.45, (options.volume ?? 0.12) * effective * 1.25));
    const start = ctx.currentTime + (options.delay ?? 0);
    const attack = Math.min(options.duration * 0.45, options.attack ?? 0.006);
    const end = start + Math.max(0.03, options.duration);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;
    if (options.playbackRate) {
      src.playbackRate.setValueAtTime(options.playbackRate, start);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = options.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(Math.max(60, options.filterFreq ?? 1200), start);
    if (options.filterFreqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, options.filterFreqEnd), end);
    }
    if (options.Q !== undefined) {
      filter.Q.setValueAtTime(options.Q, start);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(scaledVol, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(gain);
    const dest = options.toGachaBus ? this.getGachaBus(ctx) : this.getOutputBus(ctx);
    gain.connect(dest);

    const activeNodesSet = options.toGachaBus ? this.activeGachaNodes : null;
    if (options.toGachaBus) {
      activeNodesSet?.add(src);
      src.onended = () => {
        activeNodesSet?.delete(src);
        try {
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // Ignore
        }
      };
    }

    src.start(start, Math.random() * 0.5);
    src.stop(end + 0.02);
  }

  private canFireThrottled(key: string, throttleMs: number): boolean {
    if (throttleMs <= 0) return true;
    const now = Date.now();
    const last = this.throttles.get(key) || 0;
    if (now - last < throttleMs) return false;
    this.throttles.set(key, now);
    return true;
  }

  // ---- UI / MENU / UPGRADE (UPGRADED LAYERED AUDIO) ----
  tap() {
    this.unlockAudio(true);
    this.envTone({
      freq: 760,
      freqEnd: 460,
      duration: 0.048,
      type: 'triangle',
      volume: 0.055,
      attack: 0.003,
      channel: 'ui',
      filterFreq: 2400,
    });
    this.envTone({
      freq: 1480,
      freqEnd: 1120,
      duration: 0.022,
      type: 'sine',
      volume: 0.028,
      attack: 0.002,
      channel: 'ui',
    });
  }

  summon(isHighRarity: boolean) {
    this.unlockAudio(true);
    if (isHighRarity) {
      this.gachaFlip('UR');
    } else {
      this.gachaFlip('R');
    }
  }

  sparkle() {
    this.unlockAudio(false);
    this.envTone({ freq: 880, duration: 0.14, type: 'triangle', volume: 0.055, attack: 0.005, channel: 'ui' });
    this.envTone({ freq: 1318.5, duration: 0.18, type: 'sine', volume: 0.055, delay: 0.045, attack: 0.005, channel: 'ui' });
    this.envTone({ freq: 1760, duration: 0.24, type: 'sine', volume: 0.045, delay: 0.095, attack: 0.005, channel: 'ui' });
    this.noiseBurst({ duration: 0.12, volume: 0.025, delay: 0.04, filterType: 'highpass', filterFreq: 4800, channel: 'ui' });
  }

  error() {
    this.envTone({
      freq: 210,
      freqEnd: 155,
      duration: 0.12,
      type: 'sawtooth',
      volume: 0.075,
      channel: 'ui',
      filterFreq: 900,
      filterFreqEnd: 420,
    });
    this.envTone({
      freq: 155,
      freqEnd: 110,
      duration: 0.19,
      type: 'sawtooth',
      volume: 0.08,
      delay: 0.11,
      channel: 'ui',
      filterFreq: 760,
      filterFreqEnd: 320,
    });
  }

  upgrade() {
    this.unlockAudio(false);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: idx === notes.length - 1 ? 0.34 : 0.13,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        volume: 0.068,
        delay: idx * 0.055,
        attack: 0.006,
        channel: 'ui',
      });
    });
    this.envTone({
      freq: 2093,
      duration: 0.28,
      type: 'sine',
      volume: 0.032,
      delay: 0.17,
      attack: 0.005,
      channel: 'ui',
    });
    this.noiseBurst({
      duration: 0.16,
      volume: 0.028,
      delay: 0.15,
      filterType: 'highpass',
      filterFreq: 4200,
      channel: 'ui',
    });
  }

  transitionCue() {
    this.unlockAudio(true);
    this.noiseBurst({
      duration: 0.32,
      volume: 0.07,
      attack: 0.05,
      filterType: 'bandpass',
      filterFreq: 420,
      filterFreqEnd: 2600,
      Q: 1.8,
      channel: 'ui',
    });
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: idx === notes.length - 1 ? 0.22 : 0.11,
        type: 'triangle',
        volume: 0.05,
        delay: idx * 0.055,
        attack: 0.008,
        channel: 'ui',
        filterFreq: 2800,
      });
    });
  }

  // ---- SYNCHRONIZED GACHA SUMMON CUTSCENE SFX ----
  stopGachaPhaseSfx(fadeMs = 55) {
    this.fadeOutManagedClip('gacha-swirl', fadeMs);
    const ctx = this.ctx;
    const bus = this.activeGachaBus;
    if (!ctx || !bus) return;
    const nodes = Array.from(this.activeGachaNodes);
    this.activeGachaBus = null;
    this.activeGachaNodes = new Set();

    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
    } catch {
      // Ignore
    }

    window.setTimeout(() => {
      nodes.forEach((node) => {
        try {
          if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
            (node as AudioScheduledSourceNode).stop();
          }
          node.disconnect();
        } catch {
          // Ignore already stopped
        }
      });
      try {
        bus.disconnect();
      } catch {
        // Ignore
      }
    }, fadeMs + 25);
  }

  playGachaSwirl(stage: 'VORTEX' | 'PORTAL' | 'SILHOUETTE') {
    if (this.getEffectiveVolume('ui') <= 0.001) return;
    const isVortex = stage === 'VORTEX';
    const isSilhouette = stage === 'SILHOUETTE';
    const url = isVortex ? getGachaSwirlVortexUrl() : getGachaSwirlRevealUrl();
    const baseGain = isVortex ? 0.78 : isSilhouette ? 0.54 : 0.74;
    const playbackRate = isSilhouette ? 1.18 : 1;
    this.playCutsceneTrack('gacha-swirl', url, {
      channel: 'ui',
      baseGain,
      playbackRate,
    });
  }

  gachaVortex(durationMs = 1250) {
    this.unlockAudio(true);
    this.stopGachaPhaseSfx(40);
    const durSec = Math.max(0.7, durationMs / 1000);

    // Swirling cosmic vortex wind
    this.noiseBurst({
      duration: durSec,
      volume: 0.09,
      attack: 0.22,
      filterType: 'bandpass',
      filterFreq: 220,
      filterFreqEnd: 1650,
      Q: 2.6,
      channel: 'ui',
      toGachaBus: true,
    });
    // Deep rising wormhole bass drone
    this.envTone({
      freq: 68,
      freqEnd: 148,
      duration: durSec,
      type: 'triangle',
      volume: 0.11,
      attack: 0.18,
      channel: 'ui',
      toGachaBus: true,
    });
    // Stepping pixel cosmos arpeggio accelerating upward
    const arp = [261.63, 329.63, 392, 493.88, 523.25, 659.25, 783.99, 987.77, 1046.5];
    arp.forEach((n, idx) => {
      const t = idx * 0.115;
      if (t >= durSec - 0.05) return;
      this.envTone({
        freq: n,
        duration: 0.14,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        volume: 0.042 + idx * 0.003,
        delay: t,
        attack: 0.008,
        channel: 'ui',
        filterFreq: 2200 + idx * 280,
        toGachaBus: true,
      });
    });
  }

  gachaPortal(isHighRarity: boolean, durationMs = 1050) {
    this.unlockAudio(true);
    this.stopGachaPhaseSfx(40);
    const durSec = Math.max(0.6, durationMs / 1000);

    // Portal gate ignition punch
    this.envTone({
      freq: 280,
      freqEnd: 72,
      duration: 0.34,
      type: 'sawtooth',
      volume: 0.11,
      attack: 0.008,
      channel: 'ui',
      filterFreq: 1800,
      filterFreqEnd: 240,
      toGachaBus: true,
    });
    // Shimmering dimensional ring swell
    this.envTone({
      freq: 440,
      freqEnd: isHighRarity ? 1318.5 : 880,
      duration: durSec * 0.9,
      type: 'triangle',
      volume: 0.072,
      attack: 0.12,
      channel: 'ui',
      filterFreq: 3200,
      toGachaBus: true,
    });
    this.envTone({
      freq: 659.25,
      freqEnd: isHighRarity ? 1975.5 : 1318.5,
      duration: durSec * 0.9,
      type: 'sine',
      volume: 0.052,
      attack: 0.14,
      channel: 'ui',
      toGachaBus: true,
    });
    // Pixel staircase lightning crackles
    const zaps = [0.06, 0.24, 0.44, 0.66, 0.84];
    zaps.forEach((delay, idx) => {
      if (delay >= durSec - 0.05) return;
      this.noiseBurst({
        duration: 0.075,
        volume: isHighRarity ? 0.095 : 0.065,
        delay,
        attack: 0.003,
        filterType: 'bandpass',
        filterFreq: 2400 + idx * 450,
        filterFreqEnd: 900,
        Q: 2.2,
        channel: 'ui',
        toGachaBus: true,
      });
      this.envTone({
        freq: 1450 + idx * 240,
        freqEnd: 520,
        duration: 0.065,
        type: 'square',
        volume: 0.032,
        delay,
        attack: 0.003,
        channel: 'ui',
        filterFreq: 2600,
        toGachaBus: true,
      });
    });
  }

  gachaBeam(rarity: Rarity, durationMs = 1050) {
    this.unlockAudio(true);
    this.stopGachaPhaseSfx(35);
    const durSec = Math.max(0.65, durationMs / 1000);
    const rank =
      rarity === 'SECRET' ? 5 : rarity === 'UR' ? 4 : rarity === 'SSR' ? 3 : rarity === 'SR' ? 2 : 1;

    // Massive beam eruption boom
    this.envTone({
      freq: 150,
      freqEnd: 42,
      duration: 0.56,
      type: 'triangle',
      volume: 0.15 + rank * 0.015,
      attack: 0.005,
      channel: 'ui',
      toGachaBus: true,
    });
    this.envTone({
      freq: 112,
      freqEnd: 38,
      duration: 0.44,
      type: 'sawtooth',
      volume: 0.095,
      attack: 0.006,
      channel: 'ui',
      filterFreq: 950,
      filterFreqEnd: 160,
      toGachaBus: true,
    });
    // Sky-piercing noise pillar roar
    this.noiseBurst({
      duration: durSec * 0.88,
      volume: 0.14 + rank * 0.018,
      attack: 0.012,
      filterType: 'lowpass',
      filterFreq: 2600 + rank * 650,
      filterFreqEnd: 420,
      channel: 'ui',
      toGachaBus: true,
    });
    // Rising harmonic pillar chord scaled by rarity
    const chords: Record<Rarity, number[]> = {
      R: [392, 493.88, 587.33],
      SR: [440, 554.37, 659.25],
      SSR: [523.25, 659.25, 783.99, 1046.5],
      UR: [523.25, 659.25, 783.99, 987.77, 1318.5],
      SECRET: [587.33, 739.99, 880, 1174.66, 1479.98],
    };
    chords[rarity].forEach((n, idx) => {
      this.envTone({
        freq: n * 0.92,
        freqEnd: n,
        duration: durSec * 0.78,
        type: idx === 0 ? 'sawtooth' : 'triangle',
        volume: 0.044 + (rank >= 3 ? 0.01 : 0),
        delay: 0.06 + idx * 0.035,
        attack: 0.035,
        channel: 'ui',
        filterFreq: 2200 + rank * 420,
        toGachaBus: true,
      });
    });
    // Orbiting pixel card shimmer whooshes
    if (rank >= 3) {
      for (let i = 0; i < rank; i++) {
        this.envTone({
          freq: 1046.5 + i * 220,
          duration: 0.16,
          type: 'sine',
          volume: 0.032,
          delay: 0.18 + i * 0.11,
          attack: 0.008,
          channel: 'ui',
          toGachaBus: true,
        });
      }
    }
  }

  gachaSilhouette(rarity: Rarity, durationMs = 1150) {
    this.unlockAudio(true);
    this.stopGachaPhaseSfx(45);
    const durSec = Math.max(0.65, durationMs / 1000);
    const rank =
      rarity === 'SECRET' ? 5 : rarity === 'UR' ? 4 : rarity === 'SSR' ? 3 : rarity === 'SR' ? 2 : 1;

    // Winged silhouette ethereal swell
    const chordMap: Record<Rarity, number[]> = {
      R: [293.66, 440, 587.33],
      SR: [329.63, 493.88, 659.25, 880],
      SSR: [349.23, 523.25, 659.25, 880, 1046.5],
      UR: [392, 493.88, 587.33, 783.99, 1174.66],
      SECRET: [440, 554.37, 659.25, 880, 1318.5, 1760],
    };
    chordMap[rarity].forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: durSec * 0.92,
        type: idx < 2 ? 'triangle' : 'sine',
        volume: 0.048,
        delay: idx * 0.03,
        attack: 0.18,
        detune: idx % 2 === 0 ? -5 : 5,
        channel: 'ui',
        filterFreq: 1800 + rank * 420,
        toGachaBus: true,
      });
    });
    // Rising wind / angelic wing unfurl
    this.noiseBurst({
      duration: durSec * 0.72,
      volume: 0.055 + rank * 0.008,
      attack: 0.14,
      filterType: 'bandpass',
      filterFreq: 900,
      filterFreqEnd: 4200,
      Q: 1.5,
      channel: 'ui',
      toGachaBus: true,
    });
    // Subtle crystalline sparkle accents
    const sparkles = rank >= 4 ? [0.18, 0.34, 0.5, 0.68, 0.84] : [0.22, 0.48, 0.72];
    sparkles.forEach((delay, idx) => {
      if (delay >= durSec - 0.05) return;
      this.envTone({
        freq: 1318.5 + idx * 260,
        duration: 0.16,
        type: 'sine',
        volume: 0.028,
        delay,
        attack: 0.006,
        channel: 'ui',
        toGachaBus: true,
      });
    });
  }

  gachaFlip(rarity: Rarity, durationMs = 850) {
    this.unlockAudio(true);
    this.stopGachaPhaseSfx(30);
    const durSec = Math.max(0.45, durationMs / 1000);

    // Crisp 3D card flip whoosh
    this.noiseBurst({
      duration: 0.18,
      volume: 0.09,
      attack: 0.02,
      filterType: 'bandpass',
      filterFreq: 700,
      filterFreqEnd: 3200,
      Q: 1.6,
      channel: 'ui',
      toGachaBus: true,
    });

    if (rarity === 'R') {
      [523.25, 659.25, 783.99].forEach((n, idx) => {
        this.envTone({
          freq: n,
          duration: idx === 2 ? 0.32 : 0.14,
          type: 'triangle',
          volume: 0.068,
          delay: 0.04 + idx * 0.065,
          attack: 0.005,
          channel: 'ui',
          toGachaBus: true,
        });
      });
    } else if (rarity === 'SR') {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
        this.envTone({
          freq: n,
          duration: idx === 3 ? 0.42 : 0.15,
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          volume: 0.072,
          delay: 0.03 + idx * 0.06,
          attack: 0.005,
          channel: 'ui',
          toGachaBus: true,
        });
      });
    } else if (rarity === 'SSR') {
      // Golden radiant brass fanfare
      this.envTone({ freq: 130.81, duration: 0.52, type: 'triangle', volume: 0.1, delay: 0.03, channel: 'ui', toGachaBus: true });
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, idx) => {
        this.envTone({
          freq: n,
          duration: idx >= 3 ? 0.52 : 0.18,
          type: idx === 0 ? 'sawtooth' : 'triangle',
          volume: 0.075,
          delay: 0.02 + idx * 0.055,
          attack: 0.005,
          filterFreq: 3200,
          channel: 'ui',
          toGachaBus: true,
        });
      });
      this.noiseBurst({ duration: 0.24, volume: 0.04, delay: 0.22, filterType: 'highpass', filterFreq: 4600, channel: 'ui', toGachaBus: true });
    } else if (rarity === 'UR') {
      // Grand cosmic UR fanfare
      this.envTone({ freq: 130.81, duration: 0.72, type: 'sawtooth', volume: 0.095, delay: 0.02, filterFreq: 900, channel: 'ui', toGachaBus: true });
      this.envTone({ freq: 65.41, freqEnd: 55, duration: 0.58, type: 'triangle', volume: 0.14, delay: 0.01, channel: 'ui', toGachaBus: true });
      [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((n, idx) => {
        this.envTone({
          freq: n,
          duration: idx >= 4 ? Math.max(0.45, durSec * 0.75) : 0.2,
          type: idx % 2 === 0 ? 'sawtooth' : 'triangle',
          volume: 0.068,
          delay: 0.02 + idx * 0.05,
          attack: 0.006,
          detune: idx >= 4 ? 6 : 0,
          filterFreq: 3800,
          channel: 'ui',
          toGachaBus: true,
        });
      });
      this.noiseBurst({ duration: 0.36, volume: 0.055, delay: 0.16, filterType: 'highpass', filterFreq: 4200, channel: 'ui', toGachaBus: true });
    } else {
      // SECRET mythic overdrive drop
      this.envTone({ freq: 146.83, duration: 0.78, type: 'sawtooth', volume: 0.105, delay: 0.01, filterFreq: 1100, channel: 'ui', toGachaBus: true });
      this.envTone({ freq: 73.42, freqEnd: 58, duration: 0.62, type: 'triangle', volume: 0.15, delay: 0.0, channel: 'ui', toGachaBus: true });
      [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32].forEach((n, idx) => {
        this.envTone({
          freq: n,
          duration: idx >= 4 ? 0.68 : 0.22,
          type: idx < 3 ? 'sawtooth' : 'triangle',
          volume: 0.068,
          delay: 0.02 + idx * 0.048,
          attack: 0.005,
          detune: idx % 2 === 0 ? -7 : 7,
          filterFreq: 4400,
          channel: 'ui',
          toGachaBus: true,
        });
      });
      this.noiseBurst({ duration: 0.42, volume: 0.065, delay: 0.14, filterType: 'highpass', filterFreq: 3800, channel: 'ui', toGachaBus: true });
    }
  }

  gachaCardReveal(rarity: Rarity, index = 0) {
    this.unlockAudio(false);
    const pitchBoost = Math.pow(1.022, index % 6);
    if (rarity === 'SECRET' || rarity === 'UR') {
      this.envTone({ freq: 587.33 * pitchBoost, duration: 0.18, type: 'triangle', volume: 0.068, channel: 'ui' });
      this.envTone({ freq: 880 * pitchBoost, duration: 0.22, type: 'triangle', volume: 0.068, delay: 0.04, channel: 'ui' });
      this.envTone({ freq: 1174.66 * pitchBoost, duration: 0.34, type: 'sine', volume: 0.072, delay: 0.08, channel: 'ui' });
      this.noiseBurst({ duration: 0.12, volume: 0.036, delay: 0.04, filterType: 'highpass', filterFreq: 4800, channel: 'ui' });
    } else if (rarity === 'SSR') {
      this.envTone({ freq: 523.25 * pitchBoost, duration: 0.16, type: 'triangle', volume: 0.065, channel: 'ui' });
      this.envTone({ freq: 783.99 * pitchBoost, duration: 0.24, type: 'sine', volume: 0.065, delay: 0.045, channel: 'ui' });
      this.envTone({ freq: 1046.5 * pitchBoost, duration: 0.28, type: 'sine', volume: 0.055, delay: 0.09, channel: 'ui' });
    } else if (rarity === 'SR') {
      this.envTone({ freq: 493.88 * pitchBoost, duration: 0.11, type: 'triangle', volume: 0.052, channel: 'ui' });
      this.envTone({ freq: 659.25 * pitchBoost, duration: 0.16, type: 'sine', volume: 0.048, delay: 0.04, channel: 'ui' });
    } else {
      this.envTone({ freq: 620 * pitchBoost, freqEnd: 780 * pitchBoost, duration: 0.07, type: 'triangle', volume: 0.042, attack: 0.004, channel: 'ui' });
    }
  }

  gachaConfettiBurst(rarity: Rarity) {
    const isHigh = rarity === 'SSR' || rarity === 'UR' || rarity === 'SECRET';
    const notes = isHigh ? [1046.5, 1318.5, 1567.98, 2093] : [880, 1174.66];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: 0.22,
        type: 'sine',
        volume: 0.032,
        delay: idx * 0.065,
        attack: 0.006,
        channel: 'ui',
      });
    });
    this.noiseBurst({
      duration: 0.18,
      volume: isHigh ? 0.038 : 0.02,
      filterType: 'highpass',
      filterFreq: 5200,
      channel: 'ui',
    });
  }

  // ---- BATTLE COMBAT SFX (UPGRADED PUNCHY ARCADE DESIGN) ----
  attack() {
    this.noiseBurst({
      duration: 0.11,
      volume: 0.11,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 2100,
      filterFreqEnd: 460,
      Q: 1.4,
      channel: 'sfx',
    });
    this.envTone({
      freq: 290,
      freqEnd: 88,
      duration: 0.11,
      type: 'sawtooth',
      volume: 0.08,
      attack: 0.004,
      filterFreq: 1400,
      filterFreqEnd: 320,
      channel: 'sfx',
    });
    this.envTone({
      freq: 145,
      freqEnd: 58,
      duration: 0.08,
      type: 'triangle',
      volume: 0.095,
      attack: 0.003,
      channel: 'sfx',
    });
  }

  attackThrottled(throttleMs = 240) {
    if (!this.canFireThrottled('sfx-attack', throttleMs)) return;
    this.attack();
  }

  skill() {
    this.noiseBurst({
      duration: 0.22,
      volume: 0.095,
      attack: 0.02,
      filterType: 'bandpass',
      filterFreq: 580,
      filterFreqEnd: 3200,
      Q: 2.0,
      channel: 'sfx',
    });
    this.envTone({
      freq: 330,
      freqEnd: 660,
      duration: 0.16,
      type: 'sawtooth',
      volume: 0.068,
      filterFreq: 1800,
      filterFreqEnd: 3400,
      channel: 'sfx',
    });
    this.envTone({
      freq: 659.25,
      duration: 0.18,
      type: 'triangle',
      volume: 0.065,
      delay: 0.06,
      channel: 'sfx',
    });
    this.envTone({
      freq: 987.77,
      duration: 0.24,
      type: 'sine',
      volume: 0.06,
      delay: 0.12,
      channel: 'sfx',
    });
  }

  hit() {
    this.envTone({
      freq: 155,
      freqEnd: 48,
      duration: 0.12,
      type: 'triangle',
      volume: 0.13,
      attack: 0.002,
      channel: 'sfx',
    });
    this.noiseBurst({
      duration: 0.075,
      volume: 0.11,
      attack: 0.002,
      filterType: 'bandpass',
      filterFreq: 1350,
      filterFreqEnd: 380,
      Q: 1.2,
      channel: 'sfx',
    });
  }

  buff(channel: SoundChannel = 'ui') {
    const notes = [440, 587.33, 880];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: idx === 2 ? 0.28 : 0.14,
        type: idx === 2 ? 'sine' : 'triangle',
        volume: 0.058,
        delay: idx * 0.055,
        attack: 0.01,
        channel,
      });
    });
    this.noiseBurst({
      duration: 0.14,
      volume: 0.025,
      delay: 0.06,
      filterType: 'highpass',
      filterFreq: 4200,
      channel,
    });
  }

  victory() {
    this.envTone({ freq: 130.81, duration: 0.48, type: 'triangle', volume: 0.095, delay: 0, channel: 'sfx' });
    this.envTone({ freq: 196.0, duration: 0.52, type: 'triangle', volume: 0.09, delay: 0.22, channel: 'sfx' });
    const melody = [
      { n: 523.25, d: 0.12, t: 0 },
      { n: 659.25, d: 0.12, t: 0.11 },
      { n: 783.99, d: 0.14, t: 0.22 },
      { n: 1046.5, d: 0.44, t: 0.34 },
    ];
    melody.forEach(({ n, d, t }) => {
      this.envTone({ freq: n, duration: d, type: 'sawtooth', volume: 0.058, delay: t, filterFreq: 2600, channel: 'sfx' });
      this.envTone({ freq: n, duration: d, type: 'triangle', volume: 0.06, delay: t, channel: 'sfx' });
    });
    this.envTone({ freq: 1318.5, duration: 0.42, type: 'sine', volume: 0.04, delay: 0.34, channel: 'sfx' });
  }

  defeat() {
    this.envTone({ freq: 110, freqEnd: 55, duration: 0.72, type: 'triangle', volume: 0.1, delay: 0, channel: 'sfx' });
    const notes = [329.63, 293.66, 246.94, 196];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        freqEnd: n * 0.94,
        duration: idx === 3 ? 0.46 : 0.22,
        type: 'sawtooth',
        volume: 0.058,
        delay: idx * 0.13,
        filterFreq: 1100 - idx * 140,
        channel: 'sfx',
      });
    });
  }

  // ---- ULTIMATE & CUTSCENE AUDIO ----
  ultimate() {
    this.envTone({ freq: 92, freqEnd: 48, duration: 0.44, type: 'triangle', volume: 0.15, attack: 0.006, channel: 'ultimate' });
    this.noiseBurst({
      duration: 0.38,
      volume: 0.12,
      attack: 0.02,
      filterType: 'bandpass',
      filterFreq: 420,
      filterFreqEnd: 3800,
      Q: 1.9,
      channel: 'ultimate',
    });
    const notes = [261.63, 392, 523.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: idx === notes.length - 1 ? 0.48 : 0.16,
        type: idx < 3 ? 'sawtooth' : 'triangle',
        volume: 0.072,
        delay: idx * 0.068,
        filterFreq: 2400 + idx * 450,
        channel: 'ultimate',
      });
    });
  }

  ultimateThrottled(throttleMs = 420) {
    if (!this.canFireThrottled('ult-synth', throttleMs)) return;
    this.ultimate();
  }

  cutsceneCue(kind: 'sparkle' | 'hit' | 'victory') {
    if (kind === 'sparkle') {
      this.envTone({ freq: 880, duration: 0.12, type: 'triangle', volume: 0.062, channel: 'ultimate' });
      this.envTone({ freq: 1318.5, duration: 0.2, type: 'sine', volume: 0.06, delay: 0.055, channel: 'ultimate' });
      this.noiseBurst({ duration: 0.1, volume: 0.032, delay: 0.04, filterType: 'highpass', filterFreq: 4600, channel: 'ultimate' });
    } else if (kind === 'hit') {
      this.envTone({ freq: 165, freqEnd: 46, duration: 0.15, type: 'triangle', volume: 0.14, attack: 0.002, channel: 'ultimate' });
      this.noiseBurst({ duration: 0.09, volume: 0.13, attack: 0.002, filterType: 'bandpass', filterFreq: 1200, filterFreqEnd: 320, channel: 'ultimate' });
    } else {
      this.envTone({ freq: 130.81, duration: 0.48, type: 'triangle', volume: 0.095, channel: 'ultimate' });
      [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
        this.envTone({ freq: n, duration: idx === 3 ? 0.36 : 0.14, type: 'triangle', volume: 0.068, delay: idx * 0.09, channel: 'ultimate' });
      });
    }
  }

  playOooScanStep(medalIndex: 1 | 2 | 3) {
    const freqs = medalIndex === 1 ? [523.25, 659.25] : medalIndex === 2 ? [659.25, 783.99] : [783.99, 1046.5];
    this.envTone({ freq: freqs[0], duration: 0.1, type: 'triangle', volume: 0.075, channel: 'ultimate' });
    this.envTone({ freq: freqs[1], duration: 0.14, type: 'sawtooth', volume: 0.055, delay: 0.055, filterFreq: 2600, channel: 'ultimate' });
    this.noiseBurst({ duration: 0.05, volume: 0.04, delay: 0.02, filterType: 'highpass', filterFreq: 3400, channel: 'ultimate' });
  }

  playOooScanningCharge() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.envTone({
        freq: n,
        duration: idx === notes.length - 1 ? 0.34 : 0.12,
        type: idx % 2 === 0 ? 'sawtooth' : 'triangle',
        volume: 0.068,
        delay: idx * 0.07,
        filterFreq: 2400 + idx * 420,
        channel: 'ultimate',
      });
    });
    this.noiseBurst({ duration: 0.34, volume: 0.055, filterType: 'bandpass', filterFreq: 1200, filterFreqEnd: 3800, channel: 'ultimate' });
  }

  playOooTatobaKickImpact() {
    this.envTone({ freq: 185, freqEnd: 40, duration: 0.28, type: 'triangle', volume: 0.17, attack: 0.002, channel: 'ultimate' });
    this.noiseBurst({ duration: 0.24, volume: 0.16, attack: 0.002, filterType: 'lowpass', filterFreq: 2200, filterFreqEnd: 240, channel: 'ultimate' });
    this.envTone({ freq: 880, freqEnd: 440, duration: 0.14, type: 'sawtooth', volume: 0.065, delay: 0.02, filterFreq: 2800, channel: 'ultimate' });
    this.envTone({ freq: 587.33, duration: 0.22, type: 'triangle', volume: 0.07, delay: 0.075, channel: 'ultimate' });
  }

  explosion() {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;

    this.envTone({ freq: 135, freqEnd: 36, duration: 0.36, type: 'sawtooth', volume: 0.13, attack: 0.004, filterFreq: 900, filterFreqEnd: 140, channel: 'ultimate' });
    this.envTone({ freq: 72, freqEnd: 30, duration: 0.56, type: 'triangle', volume: 0.16, attack: 0.004, channel: 'ultimate' });
    this.noiseBurst({
      duration: 0.62,
      volume: 0.24,
      attack: 0.004,
      filterType: 'lowpass',
      filterFreq: 2200,
      filterFreqEnd: 150,
      channel: 'ultimate',
    });
    this.noiseBurst({
      duration: 0.14,
      volume: 0.14,
      attack: 0.002,
      filterType: 'highpass',
      filterFreq: 2800,
      channel: 'ultimate',
    });
  }

  private acquireHtmlAudio(
    url: string,
    playbackRate: number
  ): {
    audio: HTMLAudioElement;
    release: () => void;
  } | null {
    if (typeof Audio === 'undefined') return null;

    const pool = this.ensureHtmlPool();
    const slot =
      pool.find((s) => s.inUseToken === null && s.unlocked) ||
      pool.find((s) => s.inUseToken === null) ||
      null;

    const token = ++this.nextClipToken;
    let audio: HTMLAudioElement;
    if (slot) {
      slot.inUseToken = token;
      slot.cleanupListeners?.();
      slot.cleanupListeners = null;
      audio = slot.el;
      this.cancelFadeTimer(audio);
      try {
        audio.pause();
      } catch {
        // Ignore
      }
      audio.src = url;
    } else {
      audio = new Audio(url);
      (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    }

    audio.preload = 'auto';
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore before metadata
    }

    const applyRate = () => {
      try {
        if (Math.abs(audio.playbackRate - playbackRate) > 0.01) {
          audio.playbackRate = playbackRate;
        }
      } catch {
        // Ignore unsupported rate errors
      }
    };
    applyRate();

    audio.addEventListener('loadedmetadata', applyRate);
    audio.addEventListener('playing', applyRate);

    let released = false;
    const detachListeners = () => {
      audio.removeEventListener('loadedmetadata', applyRate);
      audio.removeEventListener('playing', applyRate);
    };
    if (slot) {
      slot.cleanupListeners = detachListeners;
    }

    const release = () => {
      if (released) return;
      released = true;
      detachListeners();
      if (slot && slot.inUseToken === token) {
        slot.cleanupListeners = null;
        slot.inUseToken = null;
      }
    };

    return { audio, release };
  }

  private startWebBufferClip(
    key: string,
    buffer: AudioBuffer,
    options: {
      channel: SoundChannel;
      baseGain: number;
      playbackRate: number;
      muted: boolean;
      offsetSec?: number;
    }
  ): ManagedWebClip | null {
    const ctx = this.getOrCreateContext();
    if (!ctx || ctx.state !== 'running') return null;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = options.playbackRate;

    const gainNode = ctx.createGain();
    const targetGain = options.muted
      ? 0
      : Math.max(0, Math.min(1, this.getEffectiveVolume(options.channel) * options.baseGain));
    gainNode.gain.setValueAtTime(targetGain, ctx.currentTime);

    source.connect(gainNode);
    gainNode.connect(ctx.destination);

    const offsetSec = Math.max(0, Math.min(buffer.duration - 0.05, options.offsetSec || 0));
    const entry: ManagedWebClip = {
      kind: 'webaudio',
      key,
      source,
      gainNode,
      ctx,
      startCtxTime: ctx.currentTime,
      startOffsetSec: offsetSec,
      durationSec: buffer.duration,
      playbackRate: options.playbackRate,
      channel: options.channel,
      baseGain: options.baseGain,
      muted: options.muted,
      fading: false,
      stopped: false,
    };

    source.onended = () => {
      entry.stopped = true;
      const cur = this.activeClips.get(key);
      if (cur === entry) {
        this.activeClips.delete(key);
      }
      try {
        source.disconnect();
        gainNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };

    this.activeClips.set(key, entry);
    try {
      source.start(0, offsetSec);
      entry.startCtxTime = ctx.currentTime;
    } catch {
      entry.stopped = true;
      this.activeClips.delete(key);
      return null;
    }
    return entry;
  }

  private stopWebClipImmediate(entry: ManagedWebClip): void {
    if (entry.fadeTimer !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(entry.fadeTimer);
      entry.fadeTimer = undefined;
    }
    entry.stopped = true;
    try {
      entry.source.stop();
    } catch {
      // Ignore already stopped
    }
    try {
      entry.source.disconnect();
      entry.gainNode.disconnect();
    } catch {
      // Ignore disconnect
    }
  }

  private fadeOutWebClip(entry: ManagedWebClip, durationMs = 520): void {
    if (entry.stopped) return;
    if (entry.fadeTimer !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(entry.fadeTimer);
      entry.fadeTimer = undefined;
    }
    entry.fading = true;
    if (durationMs <= 16) {
      this.stopWebClipImmediate(entry);
      return;
    }

    const ctx = entry.ctx;
    const now = ctx.currentTime;
    const end = now + durationMs / 1000;
    try {
      const curVal = Math.max(0.0001, entry.gainNode.gain.value);
      entry.gainNode.gain.cancelScheduledValues(now);
      entry.gainNode.gain.setValueAtTime(curVal, now);
      entry.gainNode.gain.exponentialRampToValueAtTime(0.0001, end);
    } catch {
      entry.gainNode.gain.value = 0;
    }

    if (typeof window !== 'undefined') {
      entry.fadeTimer = window.setTimeout(() => {
        this.stopWebClipImmediate(entry);
      }, durationMs + 30);
    } else {
      this.stopWebClipImmediate(entry);
    }
  }

  /**
   * Unified cutscene track player:
   * 1) Prefers pre-unlocked HTMLAudioElement (plays through media playback channel on iPadOS/iOS Safari even in Silent Mode).
   * 2) Falls back to decoded WebAudio AudioBuffer + GainNode when AudioContext is running, then synth cue if blocked.
   */
  playCutsceneTrack(
    key: string,
    url: string,
    options?: {
      channel?: SoundChannel;
      baseGain?: number;
      playbackRate?: number;
      muted?: boolean;
      onFallbackSynth?: () => void;
    }
  ): CutsceneTrackController {
    const channel = options?.channel ?? 'ultimate';
    const baseGain = options?.baseGain ?? 0.95;
    const playbackRate = options?.playbackRate ?? 1;
    let muted = Boolean(options?.muted);
    let disposed = false;
    let webEntry: ManagedWebClip | null = null;
    let htmlAudio: HTMLAudioElement | null = null;
    let htmlRelease: (() => void) | null = null;
    let htmlPlaying = false;
    const startedWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    this.stopManagedClip(key);
    this.unlockAudio(false);
    void this.preloadAudioBuffer(url);
    if (!muted) {
      this.setBgmDuckKey(key, true);
    }

    const eff = this.getEffectiveVolume(channel);
    const acquired = this.acquireHtmlAudio(url, playbackRate);

    if (acquired) {
      const { audio, release } = acquired;
      htmlAudio = audio;
      htmlRelease = release;
      audio.volume = Math.max(0, Math.min(1, eff * baseGain));
      audio.muted = muted || eff <= 0.001;

      const htmlEntry: ManagedHtmlClip = {
        kind: 'html',
        key,
        audio,
        channel,
        baseGain,
        external: false,
        muted,
        fading: false,
        stopped: false,
        onRelease: release,
      };
      this.activeClips.set(key, htmlEntry);

      const onEndedOrError = () => {
        if (this.activeClips.get(key) === htmlEntry) {
          this.activeClips.delete(key);
        }
        this.setBgmDuckKey(key, false);
        release();
      };
      audio.addEventListener('ended', onEndedOrError, { once: true });

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (disposed) {
              try {
                audio.pause();
                audio.currentTime = 0;
              } catch {
                // Ignore
              }
              release();
              return;
            }
            htmlPlaying = true;
            try {
              if (Math.abs(audio.playbackRate - playbackRate) > 0.01) {
                audio.playbackRate = playbackRate;
              }
            } catch {
              // Ignore
            }
          })
          .catch(() => {
            htmlPlaying = false;
            if (this.activeClips.get(key) === htmlEntry) {
              this.activeClips.delete(key);
            }
            try {
              audio.pause();
            } catch {
              // Ignore
            }
            if (htmlAudio === audio) {
              htmlAudio = null;
            }
            release();
            htmlRelease = null;

            if (disposed) return;

            // HTMLAudio was blocked (e.g. Auto-Battle before gesture): recover via running WebAudio buffer
            const tryStartWebFallback = async () => {
              const decoded = await this.preloadAudioBuffer(url);
              if (disposed || webEntry || htmlPlaying) return;
              const ctx = this.getOrCreateContext();
              if (ctx && ctx.state !== 'running') {
                await ctx.resume().catch(() => {});
              }
              if (disposed || webEntry || htmlPlaying) return;

              const elapsedSec =
                ((typeof performance !== 'undefined' ? performance.now() : Date.now()) -
                  startedWallMs) /
                1000 *
                playbackRate;

              if (decoded && ctx && ctx.state === 'running' && elapsedSec < decoded.duration - 0.5) {
                webEntry = this.startWebBufferClip(key, decoded, {
                  channel,
                  baseGain,
                  playbackRate,
                  muted,
                  offsetSec: elapsedSec,
                });
                const activeWeb = webEntry;
                if (activeWeb) {
                  activeWeb.source.addEventListener(
                    'ended',
                    () => {
                      if (!disposed) this.setBgmDuckKey(key, false);
                    },
                    { once: true }
                  );
                }
              }
              if (!webEntry) {
                this.setBgmDuckKey(key, false);
                if (!muted && this.getEffectiveVolume(channel) > 0.001) {
                  options?.onFallbackSynth?.();
                }
              }
            };
            void tryStartWebFallback();
          });
      } else {
        htmlPlaying = true;
      }
    } else {
      const cachedBuffer = this.audioBuffers.get(url);
      if (cachedBuffer) {
        webEntry = this.startWebBufferClip(key, cachedBuffer, {
          channel,
          baseGain,
          playbackRate,
          muted,
        });
        const activeWeb = webEntry;
        if (activeWeb) {
          activeWeb.source.addEventListener(
            'ended',
            () => {
              if (!disposed) this.setBgmDuckKey(key, false);
            },
            { once: true }
          );
        }
      }
      if (!webEntry) {
        this.setBgmDuckKey(key, false);
        if (!muted && eff > 0.001) {
          options?.onFallbackSynth?.();
        }
      }
    }

    return {
      getCurrentTimeSec: () => {
        if (webEntry && !webEntry.stopped) {
          const elapsed =
            webEntry.startOffsetSec +
            Math.max(0, webEntry.ctx.currentTime - webEntry.startCtxTime) * webEntry.playbackRate;
          return Math.min(webEntry.durationSec, elapsed);
        }
        if (htmlAudio && !htmlAudio.paused && !htmlAudio.ended && htmlAudio.currentTime > 0.02) {
          return htmlAudio.currentTime;
        }
        return 0;
      },
      isAudioPlaying: () => {
        if (webEntry && !webEntry.stopped) {
          return webEntry.ctx.state === 'running';
        }
        return Boolean(htmlAudio && htmlPlaying && !htmlAudio.paused && !htmlAudio.ended);
      },
      setMuted: (nextMuted: boolean) => {
        muted = nextMuted;
        const nextEff = this.getEffectiveVolume(channel);
        const vol = Math.max(0, Math.min(1, nextEff * baseGain));
        if (webEntry && !webEntry.stopped) {
          webEntry.muted = nextMuted;
          if (!nextMuted && webEntry.ctx.state !== 'running') {
            webEntry.ctx.resume().catch(() => {});
          }
          try {
            webEntry.gainNode.gain.setTargetAtTime(
              nextMuted ? 0 : vol,
              webEntry.ctx.currentTime,
              0.015
            );
          } catch {
            webEntry.gainNode.gain.value = nextMuted ? 0 : vol;
          }
        } else if (htmlAudio) {
          const cur = this.activeClips.get(key);
          if (cur && cur.kind === 'html') cur.muted = nextMuted;
          htmlAudio.volume = vol;
          htmlAudio.muted = nextMuted || vol <= 0.001;
          if (!nextMuted && htmlAudio.paused && !disposed) {
            htmlAudio
              .play()
              .then(() => {
                htmlPlaying = true;
              })
              .catch(() => {});
          }
        }
      },
      fadeOut: (durationMs = 320, resetTime = true) => {
        if (disposed) return;
        disposed = true;
        this.setBgmDuckKey(key, false);
        if (webEntry) {
          const cur = this.activeClips.get(key);
          if (cur === webEntry) this.activeClips.delete(key);
          this.fadeOutWebClip(webEntry, durationMs);
          webEntry = null;
        }
        if (htmlAudio) {
          const audio = htmlAudio;
          const rel = htmlRelease;
          htmlAudio = null;
          htmlRelease = null;
          const cur = this.activeClips.get(key);
          if (cur && cur.kind === 'html' && cur.audio === audio) {
            this.activeClips.delete(key);
          }
          this.fadeOutAudio(audio, durationMs, {
            resetTime,
            onDone: rel || undefined,
          });
        }
      },
      stop: () => {
        if (disposed) return;
        disposed = true;
        this.setBgmDuckKey(key, false);
        if (webEntry) {
          const cur = this.activeClips.get(key);
          if (cur === webEntry) this.activeClips.delete(key);
          this.stopWebClipImmediate(webEntry);
          webEntry = null;
        }
        if (htmlAudio) {
          const audio = htmlAudio;
          const rel = htmlRelease;
          htmlAudio = null;
          htmlRelease = null;
          const cur = this.activeClips.get(key);
          if (cur && cur.kind === 'html' && cur.audio === audio) {
            this.activeClips.delete(key);
          }
          this.cancelFadeTimer(audio);
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch {
            // Ignore
          }
          rel?.();
        }
      },
    };
  }

  registerExternalAudio(
    key: string,
    audio: HTMLAudioElement,
    channel: SoundChannel = 'ultimate',
    baseGain = 1
  ): () => void {
    const clamped = Math.max(0, Math.min(1, this.getEffectiveVolume(channel) * baseGain));
    audio.volume = clamped;
    const entry: ManagedHtmlClip = {
      kind: 'html',
      key,
      audio,
      channel,
      baseGain,
      external: true,
      muted: false,
      fading: false,
      stopped: false,
    };
    this.activeClips.set(key, entry);
    return () => {
      const current = this.activeClips.get(key);
      if (current && current.kind === 'html' && current.audio === audio) {
        this.activeClips.delete(key);
      }
    };
  }

  playManagedClip(
    key: string,
    url: string,
    options?: {
      channel?: SoundChannel;
      baseGain?: number;
      playbackRate?: number;
      throttleMs?: number;
      fallbackToUltimateSynth?: boolean;
    }
  ): HTMLAudioElement | null {
    const channel = options?.channel ?? 'ultimate';
    const baseGain = options?.baseGain ?? 0.95;
    const playbackRate = options?.playbackRate ?? 1;
    const effective = this.getEffectiveVolume(channel);
    if (effective <= 0.001) return null;

    if (options?.throttleMs && !this.canFireThrottled(`clip-${key}`, options.throttleMs)) {
      return null;
    }

    this.stopManagedClip(key);
    this.unlockAudio(false);
    void this.preloadAudioBuffer(url);

    const acquired = this.acquireHtmlAudio(url, playbackRate);
    if (!acquired) {
      const cached = this.audioBuffers.get(url);
      if (cached) {
        const started = this.startWebBufferClip(key, cached, {
          channel,
          baseGain,
          playbackRate,
          muted: false,
        });
        if (started) return null;
      }
      if (options?.fallbackToUltimateSynth) this.ultimateThrottled(350);
      return null;
    }

    const { audio, release } = acquired;
    audio.volume = Math.max(0, Math.min(1, effective * baseGain));
    audio.muted = false;

    const cleanup = () => {
      const entry = this.activeClips.get(key);
      if (entry && entry.kind === 'html' && entry.audio === audio) {
        this.activeClips.delete(key);
      }
      release();
    };

    audio.addEventListener('ended', cleanup, { once: true });
    audio.addEventListener('error', cleanup, { once: true });

    const htmlEntry: ManagedHtmlClip = {
      kind: 'html',
      key,
      audio,
      channel,
      baseGain,
      external: false,
      muted: false,
      fading: false,
      stopped: false,
      onRelease: release,
    };
    this.activeClips.set(key, htmlEntry);

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.then(() => {
        try {
          if (Math.abs(audio.playbackRate - playbackRate) > 0.01) {
            audio.playbackRate = playbackRate;
          }
        } catch {
          // Ignore
        }
      }).catch(() => {
        cleanup();
        const cached = this.audioBuffers.get(url);
        if (cached) {
          const started = this.startWebBufferClip(key, cached, {
            channel,
            baseGain,
            playbackRate,
            muted: false,
          });
          if (started) return;
        }
        if (options?.fallbackToUltimateSynth && this.getEffectiveVolume('ultimate') > 0.001) {
          this.ultimateThrottled(350);
        }
      });
    }

    return audio;
  }

  stopManagedClip(key?: string) {
    if (key) {
      const entry = this.activeClips.get(key);
      if (!entry) return;
      if (entry.kind === 'webaudio') {
        this.activeClips.delete(key);
        this.stopWebClipImmediate(entry);
      } else if (!entry.external) {
        this.cancelFadeTimer(entry.audio);
        try {
          entry.audio.pause();
          entry.audio.currentTime = 0;
        } catch {
          // Ignore pause errors
        }
        this.activeClips.delete(key);
        entry.onRelease?.();
      }
      return;
    }
    Array.from(this.activeClips.entries()).forEach(([k, entry]) => {
      if (entry.kind === 'webaudio') {
        this.activeClips.delete(k);
        this.stopWebClipImmediate(entry);
        return;
      }
      if (entry.external) return;
      this.cancelFadeTimer(entry.audio);
      try {
        entry.audio.pause();
        entry.audio.currentTime = 0;
      } catch {
        // Ignore pause errors
      }
      this.activeClips.delete(k);
      entry.onRelease?.();
    });
  }

  private cancelFadeTimer(audio: HTMLAudioElement) {
    const existing = this.fadeTimers.get(audio);
    if (existing !== undefined && typeof window !== 'undefined') {
      window.clearInterval(existing);
      this.fadeTimers.delete(audio);
    }
  }

  fadeOutAudio(
    audio: HTMLAudioElement | null | undefined,
    durationMs = 550,
    options?: { resetTime?: boolean; onDone?: () => void }
  ) {
    if (!audio) {
      options?.onDone?.();
      return;
    }
    this.cancelFadeTimer(audio);
    const resetTime = options?.resetTime ?? true;
    const finish = () => {
      this.cancelFadeTimer(audio);
      try {
        audio.volume = 0;
        audio.pause();
        if (resetTime) audio.currentTime = 0;
      } catch {
        // Ignore pause errors
      }
      options?.onDone?.();
    };

    if (
      typeof window === 'undefined' ||
      audio.paused ||
      audio.ended ||
      durationMs <= 0 ||
      audio.volume <= 0.002
    ) {
      finish();
      return;
    }

    const startVol = audio.volume;
    const startTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const timer = window.setInterval(() => {
      const nowTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const progress = Math.min(1, (nowTs - startTs) / durationMs);
      const eased = Math.pow(1 - progress, 1.75);
      try {
        audio.volume = Math.max(0, Math.min(1, startVol * eased));
      } catch {
        // Ignore volume errors
      }
      if (progress >= 1 || audio.paused || audio.ended) {
        finish();
      }
    }, 20);
    this.fadeTimers.set(audio, timer);
  }

  fadeOutManagedClip(key?: string, durationMs = 520) {
    if (key) {
      const entry = this.activeClips.get(key);
      if (!entry) return;
      if (entry.kind === 'webaudio') {
        this.activeClips.delete(key);
        this.fadeOutWebClip(entry, durationMs);
      } else if (!entry.external) {
        this.activeClips.delete(key);
        this.fadeOutAudio(entry.audio, durationMs, {
          resetTime: true,
          onDone: entry.onRelease,
        });
      }
      return;
    }
    Array.from(this.activeClips.entries()).forEach(([k, entry]) => {
      if (entry.kind === 'webaudio') {
        this.activeClips.delete(k);
        this.fadeOutWebClip(entry, durationMs);
        return;
      }
      if (entry.external) return;
      this.activeClips.delete(k);
      this.fadeOutAudio(entry.audio, durationMs, {
        resetTime: true,
        onDone: entry.onRelease,
      });
    });
  }

  playZeztzFinisherClip(
    isOverVanish: boolean,
    speedMultiplier = 1,
    key = 'zeztz-finisher',
    throttleMs = 2600
  ): HTMLAudioElement | null {
    const file = isOverVanish ? 'zeztz_over_banish.mp3' : 'zeztz_banish.mp3';
    const rate = speedMultiplier >= 3 ? 1.55 : speedMultiplier >= 2 ? 1.32 : 1;
    return this.playManagedClip(key, getZeztzAudioUrl(file), {
      channel: 'ultimate',
      baseGain: 0.95,
      playbackRate: rate,
      throttleMs,
      fallbackToUltimateSynth: true,
    });
  }

  playExAidFinisherClip(
    speedMultiplier = 1,
    key = 'exaid-finisher',
    throttleMs = 12000
  ): HTMLAudioElement | null {
    const rate = speedMultiplier >= 3 ? 1.65 : speedMultiplier >= 2 ? 1.45 : 1;
    return this.playManagedClip(key, getExAidFinisherAudioUrl(), {
      channel: 'ultimate',
      baseGain: 0.95,
      playbackRate: rate,
      throttleMs,
      fallbackToUltimateSynth: true,
    });
  }

  playBuildFinisherClip(
    speedMultiplier = 1,
    key = 'build-finisher',
    throttleMs = 12000
  ): HTMLAudioElement | null {
    const rate = speedMultiplier >= 3 ? 1.65 : speedMultiplier >= 2 ? 1.48 : 1;
    return this.playManagedClip(key, getBuildFinisherAudioUrl(), {
      channel: 'ultimate',
      baseGain: 0.95,
      playbackRate: rate,
      throttleMs,
      fallbackToUltimateSynth: true,
    });
  }

  playOooFinisherClip(
    speedMultiplier = 1,
    key = 'ooo-finisher',
    throttleMs = 10000
  ): HTMLAudioElement | null {
    const rate = speedMultiplier >= 3 ? 1.65 : speedMultiplier >= 2 ? 1.48 : 1;
    return this.playManagedClip(key, getOooFinisherAudioUrl(), {
      channel: 'ultimate',
      baseGain: 0.95,
      playbackRate: rate,
      throttleMs,
      fallbackToUltimateSynth: true,
    });
  }

  playDecadeFinisherClip(
    speedMultiplier = 1,
    key = 'decade-finisher',
    throttleMs = 10000
  ): HTMLAudioElement | null {
    const rate = speedMultiplier >= 3 ? 1.65 : speedMultiplier >= 2 ? 1.48 : 1;
    return this.playManagedClip(key, getDecadeFinisherAudioUrl(), {
      channel: 'ultimate',
      baseGain: 0.95,
      playbackRate: rate,
      throttleMs,
      fallbackToUltimateSynth: true,
    });
  }

  // ---- KAMEN RIDER HIBIKI: AUTHENTIC TAIKO & ONI CEREMONIAL AUDIO ----
  private hibikiBus: GainNode | null = null;
  private hibikiBusFadeTimer: number | null = null;
  private hibikiSaturationCurve: Float32Array<ArrayBuffer> | null = null;

  private getHibikiSaturationCurve(): Float32Array<ArrayBuffer> {
    if (this.hibikiSaturationCurve) return this.hibikiSaturationCurve;
    const samples = 256;
    const buf = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buf);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.9);
    }
    this.hibikiSaturationCurve = curve;
    return curve;
  }

  private getHibikiBus(ctx: AudioContext): GainNode {
    if (!this.hibikiBus || this.hibikiBus.context !== ctx) {
      this.hibikiBus = ctx.createGain();
      this.hibikiBus.gain.setValueAtTime(1, ctx.currentTime);
      this.hibikiBus.connect(this.getOutputBus(ctx));
    }
    return this.hibikiBus;
  }

  private prepareHibikiBus(ctx: AudioContext): GainNode {
    if (this.hibikiBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.hibikiBusFadeTimer);
      this.hibikiBusFadeTimer = null;
    }
    const bus = this.getHibikiBus(ctx);
    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(1, now);
    } catch {
      // Ignore gain scheduling issues
    }
    return bus;
  }

  stopHibikiAudio(fadeMs = 180): void {
    const bus = this.hibikiBus;
    const ctx = this.ctx;
    if (!bus || !ctx) return;
    const now = ctx.currentTime;
    const dur = Math.max(0.02, fadeMs / 1000);
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value || 1), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } catch {
      // Ignore fade errors
    }
    if (this.hibikiBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.hibikiBusFadeTimer);
    }
    if (typeof window !== 'undefined') {
      this.hibikiBusFadeTimer = window.setTimeout(() => {
        this.hibikiBusFadeTimer = null;
        if (this.hibikiBus === bus) {
          try {
            bus.disconnect();
          } catch {
            // Ignore disconnect errors
          }
          this.hibikiBus = null;
        }
      }, fadeMs + 60);
    }
  }

  taikoBeat(options?: {
    intensity?: number;
    pitch?: 'DEEP' | 'LOW' | 'MID' | 'HIGH' | 'RIM';
    pan?: number;
    flame?: boolean;
  }): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;

    const bus = this.prepareHibikiBus(ctx);
    const now = ctx.currentTime;
    const intensity = Math.max(0.2, Math.min(1.4, options?.intensity ?? 0.9));
    const pitch = options?.pitch ?? 'LOW';
    const panVal = Math.max(-0.85, Math.min(0.85, options?.pan ?? 0));

    let outNode: AudioNode = bus;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panVal, now);
      panner.connect(bus);
      outNode = panner;
    }

    const masterGain = Math.min(0.95, effective * intensity * 0.58);

    // Authentic wooden rim ("KA!") strike
    if (pitch === 'RIM') {
      const clickOsc = ctx.createOscillator();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(1480, now);
      clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.045);

      const clickOsc2 = ctx.createOscillator();
      clickOsc2.type = 'sine';
      clickOsc2.frequency.setValueAtTime(2520, now);
      clickOsc2.frequency.exponentialRampToValueAtTime(1180, now + 0.032);

      const rimGain = ctx.createGain();
      rimGain.gain.setValueAtTime(0.0001, now);
      rimGain.gain.linearRampToValueAtTime(masterGain * 0.42, now + 0.002);
      rimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

      clickOsc.connect(rimGain);
      clickOsc2.connect(rimGain);
      rimGain.connect(outNode);
      clickOsc.start(now);
      clickOsc2.start(now);
      clickOsc.stop(now + 0.08);
      clickOsc2.stop(now + 0.08);

      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.getNoiseBuffer(ctx);
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.setValueAtTime(2200, now);
      nFilt.Q.setValueAtTime(2.6, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(masterGain * 0.5, now + 0.0015);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(outNode);
      nSrc.start(now, Math.random() * 0.4);
      nSrc.stop(now + 0.06);
      return;
    }

    const params =
      pitch === 'DEEP'
        ? { fStart: 148, fEnd: 48, decay: 0.78, overtone: 1.54, snapFreq: 720, snapDur: 0.065 }
        : pitch === 'LOW'
          ? { fStart: 176, fEnd: 58, decay: 0.56, overtone: 1.58, snapFreq: 900, snapDur: 0.055 }
          : pitch === 'MID'
            ? { fStart: 222, fEnd: 78, decay: 0.39, overtone: 1.62, snapFreq: 1180, snapDur: 0.042 }
            : { fStart: 278, fEnd: 108, decay: 0.28, overtone: 1.66, snapFreq: 1480, snapDur: 0.036 };

    // 1) Main membrane body tone with gentle warm saturation
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(params.fStart, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(params.fEnd, now + Math.min(0.16, params.decay * 0.38));

    const bodyShaper = ctx.createWaveShaper();
    bodyShaper.curve = this.getHibikiSaturationCurve();

    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = 'lowpass';
    bodyLp.frequency.setValueAtTime(pitch === 'DEEP' ? 360 : 520, now);
    bodyLp.frequency.exponentialRampToValueAtTime(140, now + params.decay * 0.85);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(masterGain * 1.12, now + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + params.decay);

    bodyOsc.connect(bodyShaper);
    bodyShaper.connect(bodyLp);
    bodyLp.connect(bodyGain);
    bodyGain.connect(outNode);
    bodyOsc.start(now);
    bodyOsc.stop(now + params.decay + 0.04);

    // 2) Authentic circular membrane shell overtone (Bessel ratio ~1.58x)
    const modeOsc = ctx.createOscillator();
    modeOsc.type = 'triangle';
    modeOsc.frequency.setValueAtTime(params.fStart * params.overtone, now);
    modeOsc.frequency.exponentialRampToValueAtTime(params.fEnd * params.overtone, now + params.decay * 0.45);
    const modeGain = ctx.createGain();
    modeGain.gain.setValueAtTime(0.0001, now);
    modeGain.gain.linearRampToValueAtTime(masterGain * 0.28, now + 0.004);
    modeGain.gain.exponentialRampToValueAtTime(0.0001, now + params.decay * 0.56);
    modeOsc.connect(modeGain);
    modeGain.connect(outNode);
    modeOsc.start(now);
    modeOsc.stop(now + params.decay * 0.62);

    // 3) Wooden bachi striking stretched hide transient
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.getNoiseBuffer(ctx);
    const snapFilt = ctx.createBiquadFilter();
    snapFilt.type = 'bandpass';
    snapFilt.frequency.setValueAtTime(params.snapFreq, now);
    snapFilt.frequency.exponentialRampToValueAtTime(params.snapFreq * 0.52, now + params.snapDur);
    snapFilt.Q.setValueAtTime(1.4, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0001, now);
    snapGain.gain.linearRampToValueAtTime(masterGain * 0.52, now + 0.002);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + params.snapDur + 0.015);
    snapSrc.connect(snapFilt);
    snapFilt.connect(snapGain);
    snapGain.connect(outNode);
    snapSrc.start(now, Math.random() * 0.5);
    snapSrc.stop(now + params.snapDur + 0.03);

    // 4) Optional sacred flame whoosh accent trailing off blazing bachi
    if (options?.flame) {
      const fSrc = ctx.createBufferSource();
      fSrc.buffer = this.getNoiseBuffer(ctx);
      const fFilt = ctx.createBiquadFilter();
      fFilt.type = 'bandpass';
      fFilt.frequency.setValueAtTime(520, now);
      fFilt.frequency.exponentialRampToValueAtTime(1600, now + 0.09);
      fFilt.frequency.exponentialRampToValueAtTime(340, now + 0.24);
      fFilt.Q.setValueAtTime(0.9, now);
      const fGain = ctx.createGain();
      fGain.gain.setValueAtTime(0.0001, now);
      fGain.gain.linearRampToValueAtTime(masterGain * 0.16, now + 0.018);
      fGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      fSrc.connect(fFilt);
      fFilt.connect(fGain);
      fGain.connect(outNode);
      fSrc.start(now, Math.random() * 0.5);
      fSrc.stop(now + 0.28);
    }
  }

  taikoOnsaChime(options?: { baseFreq?: number; duration?: number; volume?: number }): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;

    const bus = this.prepareHibikiBus(ctx);
    const now = ctx.currentTime;
    const baseFreq = options?.baseFreq ?? 392; // G4 tuning fork resonance
    const dur = options?.duration ?? 1.45;
    const vol = Math.min(0.45, effective * (options?.volume ?? 0.24));

    // Tuning fork fundamental + pure slightly-detuned twin + soft metallic 2.75x partial
    const partials: Array<{ ratio: number; gain: number; decayMul: number }> = [
      { ratio: 1.0, gain: 0.65, decayMul: 1.0 },
      { ratio: 1.003, gain: 0.42, decayMul: 0.92 },
      { ratio: 2.0, gain: 0.22, decayMul: 0.62 },
      { ratio: 2.756, gain: 0.12, decayMul: 0.35 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * p.gain, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur * p.decayMul);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + dur * p.decayMul + 0.04);
    });
  }

  taikoRisingCall(durationSec = 0.68): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;

    const bus = this.prepareHibikiBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.65, effective * 0.36);

    // Deep rising ceremonial sub-resonance swell
    const drone = ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.setValueAtTime(64, now);
    drone.frequency.exponentialRampToValueAtTime(142, now + durationSec);

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(180, now);
    filt.frequency.exponentialRampToValueAtTime(680, now + durationSec);
    filt.Q.setValueAtTime(2.8, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.55, now + durationSec * 0.78);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.05);

    drone.connect(filt);
    filt.connect(g);
    g.connect(bus);
    drone.start(now);
    drone.stop(now + durationSec + 0.08);

    // Accelerating soft air flame swirl
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(260, now);
    nFilt.frequency.exponentialRampToValueAtTime(1450, now + durationSec);
    nFilt.Q.setValueAtTime(1.6, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(vol * 0.42, now + durationSec * 0.85);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.04);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(bus);
    nSrc.start(now, Math.random() * 0.5);
    nSrc.stop(now + durationSec + 0.08);
  }

  taikoPurificationBurst(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;

    const bus = this.prepareHibikiBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.95, effective * 0.65);

    // 1) Massive Grand O-daiko impact sub-drop
    this.taikoBeat({ pitch: 'DEEP', intensity: 1.35, flame: true });

    // 2) Secondary resonant membrane boom
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.92);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(vol * 1.1, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    subOsc.connect(subGain);
    subGain.connect(bus);
    subOsc.start(now);
    subOsc.stop(now + 1.3);

    // 3) Ceremonial temple gong / bonsho purification ring (inharmonic warm bell ratios)
    const gongFreqs = [
      { f: 146.8, g: 0.34, d: 1.9 },
      { f: 220.0, g: 0.24, d: 1.65 },
      { f: 293.7, g: 0.18, d: 1.45 },
      { f: 412.0, g: 0.11, d: 1.15 },
      { f: 587.3, g: 0.09, d: 0.92 },
    ];
    gongFreqs.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.992, now + p.d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * p.g, now + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + p.d + 0.05);
    });

    // 4) Sacred purifying flame shockwave sweep (organic roar, no laser!)
    const fSrc = ctx.createBufferSource();
    fSrc.buffer = this.getNoiseBuffer(ctx);
    const fFilt = ctx.createBiquadFilter();
    fFilt.type = 'lowpass';
    fFilt.frequency.setValueAtTime(3200, now);
    fFilt.frequency.exponentialRampToValueAtTime(220, now + 1.15);
    const fGain = ctx.createGain();
    fGain.gain.setValueAtTime(0.0001, now);
    fGain.gain.linearRampToValueAtTime(vol * 0.58, now + 0.012);
    fGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    fSrc.connect(fFilt);
    fFilt.connect(fGain);
    fGain.connect(bus);
    fSrc.start(now, Math.random() * 0.5);
    fSrc.stop(now + 1.25);
  }

  // =========================================================================
  // KAMEN RIDER KABUTO — ZECTER MECHANICAL & CLOCK UP AUDIO ENGINE
  // (No dedicated MP3 voice files exist in repo; high-precision Web Audio SFX
  // routed through a cancellable bus so mute/skip/unmount always cuts cleanly.)
  // =========================================================================
  private kabutoBus: GainNode | null = null;
  private kabutoBusFadeTimer: number | null = null;

  private getKabutoBus(ctx: AudioContext): GainNode {
    if (!this.kabutoBus || this.kabutoBus.context !== ctx) {
      this.kabutoBus = ctx.createGain();
      this.kabutoBus.gain.setValueAtTime(1, ctx.currentTime);
      this.kabutoBus.connect(this.getOutputBus(ctx));
    }
    return this.kabutoBus;
  }

  private prepareKabutoBus(ctx: AudioContext): GainNode {
    if (this.kabutoBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.kabutoBusFadeTimer);
      this.kabutoBusFadeTimer = null;
    }
    const bus = this.getKabutoBus(ctx);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
    bus.gain.linearRampToValueAtTime(1, now + 0.012);
    return bus;
  }

  stopKabutoAudio(fadeMs = 140): void {
    const bus = this.kabutoBus;
    if (!bus) return;
    const ctx = bus.context as AudioContext;
    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.02, fadeMs / 1000));
    } catch {
      // ignore if context closed
    }
    if (this.kabutoBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.kabutoBusFadeTimer);
    }
    if (typeof window !== 'undefined') {
      this.kabutoBusFadeTimer = window.setTimeout(() => {
        this.kabutoBusFadeTimer = null;
        if (this.kabutoBus === bus) {
          try {
            bus.disconnect();
          } catch {
            // ignore
          }
          this.kabutoBus = null;
        }
      }, fadeMs + 40);
    }
  }

  kabutoBootSettle(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.32, effective * 0.18);

    // Subtle crisp metallic settle + distant cool air hush
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  kabutoButtonTone(step: 1 | 2 | 3): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.55, effective * 0.34);

    // Mechanical tactile switch snap
    const click = ctx.createOscillator();
    click.type = 'square';
    click.frequency.setValueAtTime(1650 + step * 280, now);
    click.frequency.exponentialRampToValueAtTime(420, now + 0.032);
    const cG = ctx.createGain();
    cG.gain.setValueAtTime(0.0001, now);
    cG.gain.linearRampToValueAtTime(vol * 0.52, now + 0.002);
    cG.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    click.connect(cG);
    cG.connect(bus);
    click.start(now);
    click.stop(now + 0.05);

    // Rising electronic Zecter confirmation tone ("ONE! -> TWO! -> THREE!")
    const freqs: Record<1 | 2 | 3, number> = { 1: 523.25, 2: 659.25, 3: 783.99 };
    const base = freqs[step];
    const tone = ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(base, now + 0.008);
    tone.frequency.exponentialRampToValueAtTime(base * 1.015, now + 0.16);
    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(base * 2.0, now + 0.008);

    const tG = ctx.createGain();
    tG.gain.setValueAtTime(0.0001, now);
    tG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.014);
    tG.gain.exponentialRampToValueAtTime(0.0001, now + (step === 3 ? 0.28 : 0.19));

    const hG = ctx.createGain();
    hG.gain.setValueAtTime(0.0001, now);
    hG.gain.linearRampToValueAtTime(vol * 0.34, now + 0.012);
    hG.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    tone.connect(tG);
    tG.connect(bus);
    harmonic.connect(hG);
    hG.connect(bus);
    tone.start(now + 0.006);
    tone.stop(now + 0.32);
    harmonic.start(now + 0.006);
    harmonic.stop(now + 0.2);
  }

  kabutoZecterHornFlip(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.62, effective * 0.42);

    // Metallic sliding lever clack + double lock latch
    [0, 0.085].forEach((offset, idx) => {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 1900 : 3200, now + offset);
      bp.Q.setValueAtTime(3.6, now + offset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(vol * (idx === 0 ? 0.72 : 1.0), now + offset + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.07);
      nSrc.connect(bp);
      bp.connect(g);
      g.connect(bus);
      nSrc.start(now + offset, Math.random() * 0.3);
      nSrc.stop(now + offset + 0.09);
    });

    // Crisp electric cyan lock chime
    [880, 1318.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.085);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.085);
      g.gain.linearRampToValueAtTime(vol * (idx === 0 ? 0.38 : 0.25), now + 0.095);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      osc.connect(g);
      g.connect(bus);
      osc.start(now + 0.085);
      osc.stop(now + 0.46);
    });
  }

  kabutoRiderKickCharge(durationSec = 0.72): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.55, effective * 0.36);

    // High-precision rising tachyon electric current hum
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + durationSec);

    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(420, now);
    filt.frequency.exponentialRampToValueAtTime(3400, now + durationSec);
    filt.Q.setValueAtTime(4.2, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.48, now + durationSec * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.06);

    osc.connect(filt);
    filt.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + durationSec + 0.08);
  }

  kabutoClockUp(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.75, effective * 0.5);

    // Iconic time-dilation sub drop (world slows suddenly)
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(190, now);
    sub.frequency.exponentialRampToValueAtTime(40, now + 0.55);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 0.95, now + 0.015);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 0.72);

    // Crystalline shimmering high-frequency freeze chord
    [1046.5, 1567.98, 2093.0].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.018);
      o.frequency.exponentialRampToValueAtTime(f * 0.975, now + 0.62);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.018);
      g.gain.linearRampToValueAtTime(vol * (0.28 - idx * 0.05), now + 0.03 + idx * 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      o.connect(g);
      g.connect(bus);
      o.start(now + idx * 0.018);
      o.stop(now + 0.72);
    });

    // Air suction reverse-whoosh
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(3800, now);
    nFilt.frequency.exponentialRampToValueAtTime(340, now + 0.42);
    nFilt.Q.setValueAtTime(1.8, now);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.45, now + 0.02);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    nSrc.connect(nFilt);
    nFilt.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.5);
  }

  kabutoTimeTick(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.24, effective * 0.14);

    // Delicate suspended crystalline watch tick during Silent Counter pause
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(2480, now);
    o.frequency.exponentialRampToValueAtTime(1420, now + 0.035);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    o.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.065);
  }

  kabutoHighSpeedSnap(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.65, effective * 0.42);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(4800, now + 0.16);
    bp.Q.setValueAtTime(2.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.72, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    nSrc.connect(bp);
    bp.connect(g);
    g.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.24);
  }

  kabutoCounterImpact(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.92, effective * 0.68);

    // 1) Razor-sharp instantaneous electric whip-crack
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, now);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.9, now + 0.003);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    nSrc.connect(hp);
    hp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.32);

    // 2) Deep focused kinetic kick punch
    const punch = ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(185, now);
    punch.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    const pG = ctx.createGain();
    pG.gain.setValueAtTime(0.0001, now);
    pG.gain.linearRampToValueAtTime(vol * 1.15, now + 0.005);
    pG.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    punch.connect(pG);
    pG.connect(bus);
    punch.start(now);
    punch.stop(now + 0.45);

    // 3) Electric cyan harmonic ring
    const ring = ctx.createOscillator();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1480, now);
    ring.frequency.exponentialRampToValueAtTime(420, now + 0.24);
    const rG = ctx.createGain();
    rG.gain.setValueAtTime(0.0001, now);
    rG.gain.linearRampToValueAtTime(vol * 0.38, now + 0.004);
    rG.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    ring.connect(rG);
    rG.connect(bus);
    ring.start(now);
    ring.stop(now + 0.3);
  }

  kabutoClockOver(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.62, effective * 0.4);

    // Crisp upward time-restore sweep (exact inverse of Clock Up)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.26);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.48, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.36);

    // Mechanical disengage click
    const cl = ctx.createOscillator();
    cl.type = 'triangle';
    cl.frequency.setValueAtTime(1820, now + 0.04);
    cl.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    const cG = ctx.createGain();
    cG.gain.setValueAtTime(0.0001, now + 0.04);
    cG.gain.linearRampToValueAtTime(vol * 0.55, now + 0.044);
    cG.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    cl.connect(cG);
    cG.connect(bus);
    cl.start(now + 0.04);
    cl.stop(now + 0.12);
  }

  kabutoExplosion(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.88, effective * 0.62);

    // Deep distant tokusatsu pyrotechnic boom behind Kabuto
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.9);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 0.95, now + 0.015);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 1.1);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 1.1);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.02);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    nSrc.connect(lp);
    lp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 1.25);
  }

  kabutoHeavenlyChime(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKabutoBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.42, effective * 0.24);

    // Calm noble single crystalline fifth resonance ("Path of Heaven")
    [523.25, 783.99, 1046.5].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.055);
      g.gain.linearRampToValueAtTime(vol * (0.45 - idx * 0.1), now + idx * 0.055 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 1.35);
      o.connect(g);
      g.connect(bus);
      o.start(now + idx * 0.055);
      o.stop(now + idx * 0.055 + 1.4);
    });
  }

  // ---- DEN-O SWORD FORM EXTREME SLASH (Cancellable Audio Engine) ----
  private denoBus: GainNode | null = null;
  private denoBusFadeTimer: number | null = null;

  private getDenOBus(ctx: AudioContext): GainNode {
    if (!this.denoBus || this.denoBus.context !== ctx) {
      this.denoBus = ctx.createGain();
      this.denoBus.gain.setValueAtTime(1, ctx.currentTime);
      this.denoBus.connect(this.getOutputBus(ctx));
    }
    return this.denoBus;
  }

  private prepareDenOBus(ctx: AudioContext): GainNode {
    if (this.denoBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.denoBusFadeTimer);
      this.denoBusFadeTimer = null;
    }
    const bus = this.getDenOBus(ctx);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(1, now);
    return bus;
  }

  stopDenOAudio(fadeMs = 140): void {
    const bus = this.denoBus;
    if (!bus) return;
    const ctx = bus.context as AudioContext;
    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
    } catch {
      // ignore
    }
    if (this.denoBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.denoBusFadeTimer);
    }
    if (typeof window !== 'undefined') {
      this.denoBusFadeTimer = window.setTimeout(() => {
        this.denoBusFadeTimer = null;
        if (this.denoBus === bus) {
          try {
            bus.disconnect();
          } catch {
            // ignore
          }
          this.denoBus = null;
        }
      }, fadeMs + 40);
    }
  }

  denoPassScan(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.75, effective * 0.48);

    // Quick metallic card-swipe across Den-O belt scanner
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.exponentialRampToValueAtTime(4200, now + 0.16);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.55, now + 0.02);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    nSrc.connect(bp);
    bp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.25);

    // Dual ascending rail-scanner chirp
    [740, 1108.73].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(f, now + 0.08 + idx * 0.065);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.08 + idx * 0.065);
      g.gain.linearRampToValueAtTime(vol * 0.34, now + 0.086 + idx * 0.065);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + idx * 0.065);
      o.connect(lp);
      lp.connect(g);
      g.connect(bus);
      o.start(now + 0.08 + idx * 0.065);
      o.stop(now + 0.21 + idx * 0.065);
    });
  }

  denoFullChargeChime(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.82, effective * 0.56);

    // Punchy electric train-horn inspired power chord
    [329.63, 440, 659.25].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f * 0.96, now + idx * 0.025);
      o.frequency.exponentialRampToValueAtTime(f, now + idx * 0.025 + 0.08);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, now);
      lp.frequency.exponentialRampToValueAtTime(900, now + 0.45);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.025);
      g.gain.linearRampToValueAtTime(vol * (0.42 - idx * 0.08), now + idx * 0.025 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      o.connect(lp);
      lp.connect(g);
      g.connect(bus);
      o.start(now + idx * 0.025);
      o.stop(now + 0.56);
    });
  }

  denoSwordCharge(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.76, effective * 0.5);

    // Rising crimson aura energy flow up the DenGasher rail
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(160, now);
    o.frequency.exponentialRampToValueAtTime(980, now + 0.72);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.72);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.5, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    o.connect(bp);
    bp.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.9);
  }

  denoBladeDetach(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.86, effective * 0.6);

    // Crisp metallic unlatch snap
    const cl = ctx.createOscillator();
    cl.type = 'triangle';
    cl.frequency.setValueAtTime(1680, now);
    cl.frequency.exponentialRampToValueAtTime(460, now + 0.09);
    const cG = ctx.createGain();
    cG.gain.setValueAtTime(0.0001, now);
    cG.gain.linearRampToValueAtTime(vol * 0.85, now + 0.004);
    cG.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    cl.connect(cG);
    cG.connect(bus);
    cl.start(now);
    cl.stop(now + 0.16);

    // Red aura tether ignition whip
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.9;
    bp.frequency.setValueAtTime(600, now + 0.03);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.28);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now + 0.03);
    nG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.06);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    nSrc.connect(bp);
    bp.connect(nG);
    nG.connect(bus);
    nSrc.start(now + 0.03, Math.random() * 0.4);
    nSrc.stop(now + 0.4);
  }

  denoBladeWhoosh(pitch = 1): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.78, effective * 0.52);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(520 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(2400 * pitch, now + 0.12);
    bp.frequency.exponentialRampToValueAtTime(480 * pitch, now + 0.32);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.85, now + 0.05);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    nSrc.connect(bp);
    bp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.39);

    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(290 * pitch, now);
    o.frequency.exponentialRampToValueAtTime(840 * pitch, now + 0.11);
    o.frequency.exponentialRampToValueAtTime(220 * pitch, now + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.32, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    o.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.36);
  }

  denoExtremeImpact(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.95, effective * 0.7);

    // Sharp razor cross-slash metallic ring
    const ring = ctx.createOscillator();
    ring.type = 'sawtooth';
    ring.frequency.setValueAtTime(1640, now);
    ring.frequency.exponentialRampToValueAtTime(340, now + 0.32);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 2.0;
    hp.frequency.setValueAtTime(2100, now);
    const rG = ctx.createGain();
    rG.gain.setValueAtTime(0.0001, now);
    rG.gain.linearRampToValueAtTime(vol * 0.55, now + 0.005);
    rG.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    ring.connect(hp);
    hp.connect(rG);
    rG.connect(bus);
    ring.start(now);
    ring.stop(now + 0.4);

    // Heavy low impact punch
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 1.1, now + 0.006);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 0.5);

    // Crisp noise crack
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'highpass';
    lp.frequency.value = 1100;
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.85, now + 0.004);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    nSrc.connect(lp);
    lp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.32);
  }

  denoBladeLock(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.8, effective * 0.55);

    // Crisp twin metallic lock clack
    [0, 0.06].forEach((offset, idx) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(idx === 0 ? 1120 : 1960, now + offset);
      o.frequency.exponentialRampToValueAtTime(idx === 0 ? 380 : 620, now + offset + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(vol * 0.72, now + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
      o.connect(g);
      g.connect(bus);
      o.start(now + offset);
      o.stop(now + offset + 0.13);
    });
  }

  denoExplosion(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareDenOBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.9, effective * 0.64);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.85);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 0.96, now + 0.015);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 1.05);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 1.05);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.02);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    nSrc.connect(lp);
    lp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 1.2);
  }

  // ---- KIVA DARKNESS MOON BREAK (Cancellable Gothic Audio Engine) ----
  private kivaBus: GainNode | null = null;
  private kivaBusFadeTimer: number | null = null;

  private getKivaBus(ctx: AudioContext): GainNode {
    if (!this.kivaBus || this.kivaBus.context !== ctx) {
      this.kivaBus = ctx.createGain();
      this.kivaBus.gain.setValueAtTime(1, ctx.currentTime);
      this.kivaBus.connect(this.getOutputBus(ctx));
    }
    return this.kivaBus;
  }

  private prepareKivaBus(ctx: AudioContext): GainNode {
    if (this.kivaBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.kivaBusFadeTimer);
      this.kivaBusFadeTimer = null;
    }
    const bus = this.getKivaBus(ctx);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(1, now);
    return bus;
  }

  stopKivaAudio(fadeMs = 150): void {
    const bus = this.kivaBus;
    if (!bus) return;
    const ctx = bus.context as AudioContext;
    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
    } catch {
      // ignore
    }
    if (this.kivaBusFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.kivaBusFadeTimer);
    }
    if (typeof window !== 'undefined') {
      this.kivaBusFadeTimer = window.setTimeout(() => {
        this.kivaBusFadeTimer = null;
        if (this.kivaBus === bus) {
          try {
            bus.disconnect();
          } catch {
            // ignore
          }
          this.kivaBus = null;
        }
      }, fadeMs + 40);
    }
  }

  kivaNightfallAmbient(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.48, effective * 0.28);

    // Subtle Gothic minor organ/cello low fifth (D2 + A2)
    [73.42, 110.0, 146.83].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(idx === 0 ? 280 : 420, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * (idx === 0 ? 0.42 : 0.24), now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      o.connect(lp);
      lp.connect(g);
      g.connect(bus);
      o.start(now);
      o.stop(now + 2.7);
    });
  }

  kivaFuestleWhistle(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.7, effective * 0.44);

    // Iconic eerie high silver whistle trill ("Fuestle!")
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1174.66, now);
    o.frequency.linearRampToValueAtTime(1318.51, now + 0.14);
    o.frequency.linearRampToValueAtTime(1567.98, now + 0.28);
    o.frequency.linearRampToValueAtTime(1479.98, now + 0.56);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 18;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 16;
    lfo.connect(lfoG);
    lfoG.connect(o.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.55, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    o.connect(g);
    g.connect(bus);
    lfo.start(now);
    o.start(now);
    lfo.stop(now + 0.68);
    o.stop(now + 0.68);
  }

  kivaWakeUpPulse(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.8, effective * 0.54);

    // Deep vampiric chime + crimson resonance
    [220, 261.63, 329.63].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now + idx * 0.03);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(480, now + 0.62);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.03);
      g.gain.linearRampToValueAtTime(vol * (0.44 - idx * 0.1), now + idx * 0.03 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      o.connect(lp);
      lp.connect(g);
      g.connect(bus);
      o.start(now + idx * 0.03);
      o.stop(now + 0.74);
    });
  }

  kivaChainsRelease(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.85, effective * 0.56);

    // Staggered metallic Catena chain clatter & snap
    [0, 0.11, 0.21, 0.34, 0.44].forEach((delay, idx) => {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.Q.value = 4.5;
      hp.frequency.setValueAtTime(2600 + (idx % 3) * 850, now + delay);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(vol * (0.55 + (idx === 4 ? 0.3 : 0)), now + delay + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.12);
      nSrc.connect(hp);
      hp.connect(g);
      g.connect(bus);
      nSrc.start(now + delay, Math.random() * 0.4);
      nSrc.stop(now + delay + 0.15);

      const cl = ctx.createOscillator();
      cl.type = 'triangle';
      cl.frequency.setValueAtTime(1420 + idx * 240, now + delay);
      cl.frequency.exponentialRampToValueAtTime(520, now + delay + 0.09);
      const cG = ctx.createGain();
      cG.gain.setValueAtTime(0.0001, now + delay);
      cG.gain.linearRampToValueAtTime(vol * 0.38, now + delay + 0.004);
      cG.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.11);
      cl.connect(cG);
      cG.connect(bus);
      cl.start(now + delay);
      cl.stop(now + delay + 0.12);
    });
  }

  kivaHellsGateOpen(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.84, effective * 0.58);

    // Heavy Gothic stone/armor hinge opening + crimson energy bloom
    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.65);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(1800, now + 0.25);
    lp.frequency.exponentialRampToValueAtTime(320, now + 0.72);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.68, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    sub.connect(lp);
    lp.connect(g);
    g.connect(bus);
    sub.start(now);
    sub.stop(now + 0.82);
  }

  kivaMoonAscend(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.7, effective * 0.45);

    // Leaping wind + bat flock flutter upward
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.7, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    nSrc.connect(bp);
    bp.connect(g);
    g.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.76);
  }

  kivaDarknessImpact(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.95, effective * 0.7);

    // Heavy Gothic bell-like strike + kinetic bass impact
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.5);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 1.15, now + 0.005);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 0.65);

    // Cathedral toll harmonic
    [293.66, 440, 880].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * (0.34 - idx * 0.08), now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      o.connect(lp);
      lp.connect(g);
      g.connect(bus);
      o.start(now);
      o.stop(now + 0.95);
    });

    // Crisp shatter noise crack
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 950;
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.85, now + 0.004);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    nSrc.connect(hp);
    hp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 0.38);
  }

  kivaSealClose(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.72, effective * 0.46);

    [0, 0.09].forEach((offset, idx) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(idx === 0 ? 1280 : 880, now + offset);
      o.frequency.exponentialRampToValueAtTime(idx === 0 ? 420 : 280, now + offset + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(vol * 0.65, now + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
      o.connect(g);
      g.connect(bus);
      o.start(now + offset);
      o.stop(now + offset + 0.16);
    });
  }

  kivaExplosion(): void {
    const effective = this.getEffectiveVolume('ultimate');
    if (effective <= 0.001) return;
    const ctx = this.ensureContext('ultimate');
    if (!ctx) return;
    const bus = this.prepareKivaBus(ctx);
    const now = ctx.currentTime;
    const vol = Math.min(0.88, effective * 0.62);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.92);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(vol * 0.94, now + 0.015);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 1.1);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(150, now + 1.1);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.0001, now);
    nG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.02);
    nG.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    nSrc.connect(lp);
    lp.connect(nG);
    nG.connect(bus);
    nSrc.start(now, Math.random() * 0.4);
    nSrc.stop(now + 1.25);
  }
}

export const soundFx = new SoundFxEngine();

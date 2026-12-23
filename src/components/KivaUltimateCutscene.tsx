import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  KIVA_CLOSEUP_ASSETS,
  KIVA_FINISHER_ASSETS,
  KivaHdPoseKey,
  preloadKivaFinisherAssets,
} from '../data/kivaHdAssets';
import {
  BAT_H,
  BAT_W,
  CHAIN_H,
  CHAIN_W,
  getCatenaChainCanvas,
  getPixelBatCanvas,
} from '../data/kivaRemasterAssets';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

// =====================================================================
// KAMEN RIDER KIVA — KIVA FORM
// DARKNESS MOON BREAK — HD PIXEL-ART CINEMATIC REMASTER (12.0s / 10 Phases)
// Uses user-provided 16-pose sprite sheet, real Kivat Bat III belt photo,
// and Kiva bat emblem crest while keeping Pixel Rider Heroes' gothic charm.
// =====================================================================

export const KIVA_ULTIMATE_DURATION_MS = 12000;

export function getKivaUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(KIVA_ULTIMATE_DURATION_MS * scale);
}

type KivaPhaseId =
  | 'AWAKENING'
  | 'KIVAT_WAKE_UP'
  | 'HELLS_GATE_RELEASE'
  | 'NIGHTFALL'
  | 'SIGNATURE_STANCE'
  | 'MOONLIGHT_ASCENSION'
  | 'DARKNESS_MOON_BREAK'
  | 'CURSED_IMPACT'
  | 'ROYAL_LANDING'
  | 'END_OF_NIGHT';

interface PhaseMeta {
  id: KivaPhaseId;
  index: number;
  startSec: number;
  endSec: number;
  label: string;
  subtitle: string;
}

const PHASE_TIMELINE: PhaseMeta[] = [
  { id: 'AWAKENING', index: 1, startSec: 0.0, endSec: 1.0, label: '01 · AWAKENING', subtitle: 'THE NIGHT AWAKENS' },
  { id: 'KIVAT_WAKE_UP', index: 2, startSec: 1.0, endSec: 2.2, label: '02 · KIVAT WAKE UP', subtitle: 'WAKE UP! · KIVAT BAT III' },
  { id: 'HELLS_GATE_RELEASE', index: 3, startSec: 2.2, endSec: 3.5, label: "03 · HELL'S GATE", subtitle: "CATENA UNSEALED · RIGHT LEG" },
  { id: 'NIGHTFALL', index: 4, startSec: 3.5, endSec: 4.5, label: '04 · NIGHTFALL', subtitle: 'CRIMSON FULL MOON RISES' },
  { id: 'SIGNATURE_STANCE', index: 5, startSec: 4.5, endSec: 5.5, label: '05 · SIGNATURE STANCE', subtitle: "HELL'S GATE OPEN" },
  { id: 'MOONLIGHT_ASCENSION', index: 6, startSec: 5.5, endSec: 7.0, label: '06 · ASCENSION', subtitle: 'INTO THE BLOOD MOON' },
  { id: 'DARKNESS_MOON_BREAK', index: 7, startSec: 7.0, endSec: 8.5, label: '07 · DARKNESS MOON BREAK', subtitle: 'DARKNESS MOON BREAK!' },
  { id: 'CURSED_IMPACT', index: 8, startSec: 8.5, endSec: 9.3, label: '08 · CURSED IMPACT', subtitle: 'EMBLEM STRIKE!' },
  { id: 'ROYAL_LANDING', index: 9, startSec: 9.3, endSec: 10.5, label: '09 · ROYAL LANDING', subtitle: 'MARK OF THE VAMPIRE' },
  { id: 'END_OF_NIGHT', index: 10, startSec: 10.5, endSec: 12.0, label: '10 · END OF NIGHT', subtitle: 'SEAL RESTORED' },
];

function getActivePhase(sec: number): PhaseMeta {
  for (let i = PHASE_TIMELINE.length - 1; i >= 0; i--) {
    if (sec >= PHASE_TIMELINE[i].startSec) return PHASE_TIMELINE[i];
  }
  return PHASE_TIMELINE[0];
}

// =====================================================================
// Deterministic Math & Easing Helpers
// =====================================================================
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (sec: number, start: number, end: number) =>
  end <= start ? 1 : clamp((sec - start) / (end - start));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// =====================================================================
// Deterministic Pixel FX Layout Constants
// =====================================================================
const IMPACT_SHARDS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i * Math.PI * 2) / 18 + ((i % 3) - 1) * 0.14;
  const speed = 0.72 + ((i * 7) % 5) * 0.15;
  return {
    id: i,
    dx: Math.cos(angle),
    dy: Math.sin(angle),
    speed,
    w: i % 3 === 0 ? 12 : i % 2 === 0 ? 8 : 6,
    h: i % 4 === 0 ? 6 : 4,
    color: i % 4 === 0 ? '#FDE047' : i % 3 === 0 ? '#FFE4E6' : i % 2 === 0 ? '#EF4444' : '#991B1B',
  };
});

const CHAIN_SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i * Math.PI * 2) / 14 + (i % 2) * 0.16;
  return {
    id: i,
    dx: Math.cos(angle),
    dy: Math.sin(angle),
    dist: 0.65 + ((i * 5) % 4) * 0.18,
    size: i % 3 === 0 ? 7 : 4,
    color: i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#F8FAFC' : '#EF4444',
  };
});

const SKY_BATS = [
  { id: 0, startX: 6, baseY: 20, speed: 18, scale: 1.5, phase: 0 },
  { id: 1, startX: 16, baseY: 31, speed: 22, scale: 1.15, phase: 2 },
  { id: 2, startX: 74, baseY: 16, speed: -16, scale: 1.7, phase: 1 },
  { id: 3, startX: 82, baseY: 28, speed: -21, scale: 1.25, phase: 3 },
  { id: 4, startX: 30, baseY: 13, speed: 14, scale: 1.05, phase: 1 },
  { id: 5, startX: 60, baseY: 36, speed: -19, scale: 1.35, phase: 0 },
  { id: 6, startX: 44, baseY: 24, speed: 24, scale: 1.4, phase: 2 },
  { id: 7, startX: 90, baseY: 35, speed: -15, scale: 1.2, phase: 3 },
  { id: 8, startX: 52, baseY: 18, speed: 13, scale: 0.95, phase: 2 },
];

const PIXEL_CLOUDS = [
  { id: 0, x: 2, y: 11, w: 200, h: 24, speed: 5.2, color: '#270D19', lip: '#5C1E34', under: '#16070F' },
  { id: 1, x: 36, y: 7, w: 240, h: 28, speed: 3.8, color: '#1F0A15', lip: '#4A182B', under: '#11050C' },
  { id: 2, x: 68, y: 18, w: 210, h: 22, speed: 6.8, color: '#2C101F', lip: '#712138', under: '#180811' },
  { id: 3, x: 16, y: 32, w: 260, h: 26, speed: 6.0, color: '#1B0913', lip: '#441524', under: '#0E040A' },
  { id: 4, x: 56, y: 40, w: 220, h: 20, speed: 8.2, color: '#260E1B', lip: '#5C1C2F', under: '#13060D' },
];

const GOTHIC_SPIRES = [
  { x: 2, w: 50, h: 140, peakH: 58, lit: '#EF4444' },
  { x: 10, w: 34, h: 98, peakH: 38, lit: '#F59E0B' },
  { x: 20, w: 62, h: 112, peakH: 32, lit: '#DC2626' },
  { x: 31, w: 28, h: 74, peakH: 22, lit: '#991B1B' },
  { x: 66, w: 56, h: 106, peakH: 34, lit: '#DC2626' },
  { x: 77, w: 40, h: 148, peakH: 62, lit: '#F59E0B' },
  { x: 86, w: 52, h: 98, peakH: 32, lit: '#EF4444' },
  { x: 94, w: 32, h: 80, peakH: 26, lit: '#991B1B' },
];

const MOON_CRATERS = [
  { cx: 32, cy: 34, rx: 16, ry: 13 },
  { cx: 65, cy: 26, rx: 12, ry: 10 },
  { cx: 70, cy: 62, rx: 17, ry: 14 },
  { cx: 28, cy: 66, rx: 13, ry: 11 },
  { cx: 52, cy: 76, rx: 13, ry: 9 },
];

const DUST_MIST = [
  { id: 0, x: 0, w: 260, h: 20, speed: 12, y: 12 },
  { id: 1, x: 35, w: 300, h: 24, speed: -9, y: 20 },
  { id: 2, x: 70, w: 230, h: 18, speed: 15, y: 8 },
  { id: 3, x: 18, w: 320, h: 16, speed: 10, y: 28 },
];

const PIXEL_STARS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  x: ((i * 37 + 13) % 94) + 3,
  y: ((i * 23 + 7) % 44) + 4,
  size: i % 5 === 0 ? 4 : i % 3 === 0 ? 3 : 2,
  color: i % 4 === 0 ? '#FEF08A' : i % 2 === 0 ? '#FCA5A5' : '#FFE4E6',
  phase: (i * 0.7) % (Math.PI * 2),
}));

const CanvasBlit: React.FC<{
  source: HTMLCanvasElement | null;
  nativeW: number;
  nativeH: number;
  displayW: number;
  displayH: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ source, nativeW, nativeH, displayW, displayH, className = '', style }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs || !source) return;
    cvs.width = nativeW;
    cvs.height = nativeH;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, nativeW, nativeH);
    ctx.drawImage(source, 0, 0, nativeW, nativeH);
  }, [source, nativeW, nativeH]);

  return (
    <canvas
      ref={ref}
      width={nativeW}
      height={nativeH}
      className={className}
      style={{
        width: `${Math.round(displayW)}px`,
        height: `${Math.round(displayH)}px`,
        imageRendering: 'pixelated',
        ...style,
      }}
    />
  );
};

// Crisp Gothic Pixel Corner Ornament
const GothicCornerBracket: React.FC<{ flipX?: boolean; flipY?: boolean; gold?: boolean }> = ({
  flipX = false,
  flipY = false,
  gold = true,
}) => (
  <div
    className="pointer-events-none flex flex-col"
    style={{ transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }}
  >
    <div className="flex items-start">
      <div className={`w-3 h-3 ${gold ? 'bg-amber-300' : 'bg-red-500'} border border-black`} />
      <div className="w-7 h-1.5 bg-red-600 border-y border-r border-black" />
      <div className="w-3 h-1 bg-amber-300" />
    </div>
    <div className="w-1.5 h-6 bg-red-600 border-x border-b border-black" />
    <div className="w-1 h-3 bg-amber-300" />
  </div>
);

export const KivaUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  skillName,
  speedMultiplier = 1,
  targetEnemies,
  showExplosionInCutscene = false,
  allowAudio = true,
  onComplete,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const completedRef = useRef(false);
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;

  const cueFlagsRef = useRef<Set<string>>(new Set());
  const impactTriggeredRef = useRef(false);

  const timeScale = speedMultiplier >= 2 ? 1 / 0.62 : 1;
  const totalSec = KIVA_ULTIMATE_DURATION_MS / 1000;
  const isFinalForm = formMode === 'FINAL';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () => (targetEnemies && targetEnemies.length > 0 ? targetEnemies.slice(0, 3) : [FALLBACK_CUTSCENE_ENEMY]),
    [targetEnemies]
  );

  const canPlayAudio = () =>
    allowAudio && !audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001;

  const cancelSpeech = () => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore speech cancellation failure
    }
  };

  const speakWakeUp = () => {
    if (!canPlayAudio()) return;
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance('Wake up!');
      u.rate = 0.96;
      u.pitch = 0.72;
      u.volume = Math.min(0.95, soundFx.getEffectiveVolume('ultimate'));
      synth.speak(u);
    } catch {
      // graceful fallback to synthesized Web Audio cues
    }
  };

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    cancelSpeech();
    soundFx.stopKivaAudio(120);
    onComplete();
  };

  // Preload all 16 HD pixel sprites, belt/helmet/leg close-ups & pixel bat/chain caches
  useEffect(() => {
    void preloadKivaFinisherAssets();
    getCatenaChainCanvas();
    getPixelBatCanvas(true);
    getPixelBatCanvas(false);
  }, []);

  // Deterministic 60 FPS RAF cinematic clock + synchronized Gothic audio cues
  useEffect(() => {
    completedRef.current = false;
    cueFlagsRef.current = new Set();
    impactTriggeredRef.current = false;
    setElapsedSec(0);

    const startMs = performance.now();
    let rafId = 0;

    const triggerOnce = (key: string, fn: () => void) => {
      if (cueFlagsRef.current.has(key)) return;
      cueFlagsRef.current.add(key);
      fn();
    };

    const tick = (nowMs: number) => {
      if (completedRef.current) return;
      const virtualSec = ((nowMs - startMs) / 1000) * timeScale;
      const sec = Math.min(totalSec, Math.max(0, virtualSec));
      setElapsedSec(sec);

      if (sec >= 0.02) {
        triggerOnce('nightfall', () => {
          if (canPlayAudio()) soundFx.kivaNightfallAmbient();
        });
      }
      if (sec >= 1.12) {
        triggerOnce('fuestle', () => {
          if (canPlayAudio()) soundFx.kivaFuestleWhistle();
        });
      }
      if (sec >= 1.48) {
        triggerOnce('wakeup', () => {
          if (canPlayAudio()) {
            soundFx.kivaWakeUpPulse();
            speakWakeUp();
          }
        });
      }
      if (sec >= 2.28) {
        triggerOnce('chains', () => {
          if (canPlayAudio()) soundFx.kivaChainsRelease();
        });
      }
      if (sec >= 2.75) {
        triggerOnce('hellsgate', () => {
          if (canPlayAudio()) soundFx.kivaHellsGateOpen();
        });
      }
      if (sec >= 5.58) {
        triggerOnce('ascend', () => {
          if (canPlayAudio()) soundFx.kivaMoonAscend();
        });
      }
      if (sec >= 7.04) {
        triggerOnce('title_sting', () => {
          if (canPlayAudio()) soundFx.kivaWakeUpPulse();
        });
      }
      if (sec >= 8.52 && !impactTriggeredRef.current) {
        impactTriggeredRef.current = true;
        if (canPlayAudio()) soundFx.kivaDarknessImpact();
      }
      if (sec >= 9.65 && showExplosionInCutscene) {
        triggerOnce('explosion', () => {
          if (canPlayAudio()) soundFx.kivaExplosion();
        });
      }
      if (sec >= 10.62) {
        triggerOnce('seal', () => {
          if (canPlayAudio()) soundFx.kivaSealClose();
        });
      }

      if (sec >= totalSec) {
        finishOnce();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      cancelSpeech();
      soundFx.stopKivaAudio(120);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, timeScale, showExplosionInCutscene, allowAudio]);

  // Freeze frame (~100ms) right at impact (8.52–8.62s)
  const isImpactFreeze = elapsedSec >= 8.52 && elapsedSec < 8.62;
  const visualSec = isImpactFreeze ? 8.52 : elapsedSec;
  const phase = getActivePhase(elapsedSec);
  const fxStep = Math.floor(visualSec * 15);

  // Nightfall atmosphere blend
  const nightBlend = (() => {
    if (visualSec < 3.5) return lerp(0.24, 0.54, seg(visualSec, 0, 3.5));
    if (visualSec < 4.5) return lerp(0.54, 1.0, easeOutCubic(seg(visualSec, 3.5, 4.5)));
    if (visualSec < 10.5) return 1.0;
    return lerp(1.0, 0.16, easeInOutCubic(seg(visualSec, 10.5, 11.8)));
  })();

  // Giant Crimson Full Moon trajectory
  const moonProps = (() => {
    if (visualSec < 3.45) {
      return { opacity: 0, leftPct: 56, topPct: 48, sizePx: 210 };
    }
    if (visualSec < 4.5) {
      const t = easeOutCubic(seg(visualSec, 3.5, 4.5));
      return {
        opacity: t,
        leftPct: lerp(54, 49, t),
        topPct: lerp(54, 28, t),
        sizePx: lerp(190, 290, t),
      };
    }
    if (visualSec < 5.5) {
      const t = easeOutCubic(seg(visualSec, 4.5, 5.5));
      return {
        opacity: 1,
        leftPct: lerp(49, 41, t),
        topPct: lerp(28, 25, t),
        sizePx: lerp(290, 336, t),
      };
    }
    if (visualSec < 7.0) {
      // Ascension: giant blood moon centers dramatically behind Kiva's inverted flip!
      const t = easeOutCubic(seg(visualSec, 5.5, 7.0));
      return {
        opacity: 1,
        leftPct: lerp(41, 50, t),
        topPct: lerp(25, 34, t),
        sizePx: lerp(336, 380, t),
      };
    }
    if (visualSec < 8.5) {
      const t = easeOutCubic(seg(visualSec, 7.0, 8.5));
      return {
        opacity: 0.96,
        leftPct: lerp(50, 27, t),
        topPct: lerp(34, 22, t),
        sizePx: lerp(380, 260, t),
      };
    }
    if (visualSec < 10.5) {
      return { opacity: 0.92, leftPct: 27, topPct: 22, sizePx: 260 };
    }
    const t = easeInOutCubic(seg(visualSec, 10.5, 11.75));
    return {
      opacity: 1 - t,
      leftPct: 27,
      topPct: lerp(22, 32, t),
      sizePx: lerp(260, 210, t),
    };
  })();

  // Camera Rig
  const camera = (() => {
    let scale = 1.0;
    let panX = 0;
    let panY = 0;

    if (phase.id === 'AWAKENING') {
      const t = easeOutCubic(seg(visualSec, 0, 1.0));
      scale = lerp(1.0, 1.15, t);
      panX = lerp(0, 6, t);
      panY = lerp(0, 1.5, t);
    } else if (phase.id === 'NIGHTFALL') {
      const t = easeOutCubic(seg(visualSec, 3.5, 4.5));
      scale = lerp(1.08, 0.98, t);
      panY = lerp(2, -1, t);
    } else if (phase.id === 'SIGNATURE_STANCE') {
      const t = easeOutCubic(seg(visualSec, 4.5, 5.5));
      scale = lerp(1.04, 1.2, t);
      panX = lerp(3, 9, t);
      panY = lerp(-1, 3, t);
    } else if (phase.id === 'MOONLIGHT_ASCENSION') {
      const t = easeInOutCubic(seg(visualSec, 5.5, 7.0));
      scale = lerp(1.08, 1.02, t);
      panY = lerp(2, 10, t);
    } else if (phase.id === 'DARKNESS_MOON_BREAK') {
      const t = easeInCubic(seg(visualSec, 7.58, 8.5));
      scale = lerp(1.02, 1.14, t);
      panX = lerp(0, -4, t);
    } else if (phase.id === 'CURSED_IMPACT') {
      const t = easeOutCubic(seg(visualSec, 8.5, 9.3));
      scale = lerp(1.22, 1.08, t);
      panX = lerp(-7, -3, t);
    } else if (phase.id === 'ROYAL_LANDING') {
      const t = easeOutCubic(seg(visualSec, 9.3, 10.5));
      scale = lerp(1.08, 1.12, t);
      panX = lerp(-2, 3, t);
      panY = lerp(1, 2, t);
    } else if (phase.id === 'END_OF_NIGHT') {
      const t = easeInOutCubic(seg(visualSec, 10.5, 12.0));
      scale = lerp(1.12, 1.0, t);
      panX = lerp(3, 0, t);
      panY = lerp(2, 0, t);
    }

    let shakeX = 0;
    let shakeY = 0;
    if (elapsedSec >= 8.52 && elapsedSec < 9.08) {
      const amp = Math.round(lerp(13, 1, seg(elapsedSec, 8.52, 9.08)));
      const s = Math.floor(elapsedSec * 46);
      shakeX = (s % 2 === 0 ? 1 : -1) * amp;
      shakeY = ((s >> 1) % 2 === 0 ? 1 : -1) * Math.round(amp * 0.65);
    }

    return { scale, panX, panY, shakeX, shakeY };
  })();

  // Hero Position, Exact 16-Frame Sprite Mapping, Orientation & Dramatic Lighting
  const hero = (() => {
    let leftPct = 26;
    let bottomPct = 15;
    let sizePx = 196;
    let pose: KivaHdPoseKey = 'ready';
    let flipX = false;
    let rotateDeg = 0;
    let silhouette = false;
    let opacity = 1;

    if (visualSec < 1.0) {
      pose = visualSec < 0.5 ? 'ready' : 'power_stance';
      leftPct = 26;
      bottomPct = 15;
      sizePx = 204;
    } else if (visualSec < 2.2) {
      pose = visualSec < 1.55 ? 'fuestle_reach' : 'fuestle_blow';
      leftPct = 26;
      bottomPct = 15;
      sizePx = 196;
      opacity = 0.2;
    } else if (visualSec < 3.5) {
      pose = visualSec < 2.85 ? 'chain_break' : 'gate_open';
      leftPct = 26;
      bottomPct = 15;
      sizePx = 196;
      opacity = 0.2;
    } else if (visualSec < 4.5) {
      pose = visualSec < 3.98 ? 'chain_break' : 'gate_open';
      leftPct = 26;
      bottomPct = 15;
      sizePx = 208;
    } else if (visualSec < 5.5) {
      // Dramatic Hell's Gate reveal pose!
      pose = visualSec < 4.88 ? 'gate_open' : 'leg_raise';
      leftPct = 28;
      bottomPct = 15;
      sizePx = 224;
    } else if (visualSec < 7.0) {
      // 4-frame Moonlight Ascension straight from the 16-pose sprite sheet!
      const t = seg(visualSec, 5.5, 7.0);
      if (t < 0.22) {
        pose = 'crouch';
        leftPct = 28;
        bottomPct = 14;
        sizePx = 212;
      } else if (t < 0.48) {
        const u = easeOutCubic((t - 0.22) / 0.26);
        pose = 'jump';
        flipX = true;
        leftPct = lerp(28, 39, u);
        bottomPct = lerp(16, 40, u);
        sizePx = 206;
        rotateDeg = lerp(-6, -12, u);
      } else if (t < 0.72) {
        const u = easeOutCubic((t - 0.48) / 0.24);
        pose = 'air_tuck';
        flipX = true;
        leftPct = lerp(39, 47, u);
        bottomPct = lerp(40, 50, u);
        sizePx = 198;
        rotateDeg = lerp(-10, 8, u);
      } else {
        const u = easeOutCubic((t - 0.72) / 0.28);
        pose = 'air_flip';
        flipX = false;
        leftPct = lerp(47, 50, u);
        bottomPct = lerp(50, 48, u);
        sizePx = lerp(198, 204, u);
        rotateDeg = lerp(-18, 0, u);
        silhouette = u > 0.25 && u < 0.92;
      }
    } else if (visualSec < 8.5) {
      // Iconic Darkness Moon Break diving kick (flipped horizontally so right leg strikes down-right into enemy!)
      const t = seg(visualSec, 7.50, 8.5);
      const diveT = easeInCubic(clamp(t));
      pose = 'kick';
      flipX = true;
      leftPct = lerp(26, 61, diveT);
      bottomPct = lerp(52, 20, diveT);
      sizePx = lerp(198, 232, diveT);
      rotateDeg = lerp(16, 10, diveT);
    } else if (visualSec < 9.3) {
      // Cursed Impact follow-through!
      const t = easeOutCubic(seg(visualSec, 8.5, 9.3));
      pose = t < 0.55 ? 'kick' : 'impact';
      flipX = t < 0.55;
      leftPct = lerp(61, 56, t);
      bottomPct = lerp(20, 14, t);
      sizePx = t < 0.55 ? 236 : 218;
      rotateDeg = t < 0.55 ? lerp(10, 4, t * 1.8) : 0;
    } else if (visualSec < 10.5) {
      // Heavy Stomp -> Heroic Kneel -> Dramatic Royal Pose!
      const t = seg(visualSec, 9.3, 10.5);
      if (t < 0.34) {
        const u = easeOutCubic(t / 0.34);
        pose = 'impact';
        leftPct = lerp(56, 36, u);
        bottomPct = lerp(15, 14, u);
        sizePx = 216;
      } else if (t < 0.68) {
        pose = 'kneel';
        leftPct = 34;
        bottomPct = 14;
        sizePx = 208;
      } else {
        pose = 'royal_pose';
        leftPct = 32;
        bottomPct = 15;
        sizePx = 220;
      }
    } else {
      // End of Night: Chains restored, calm iconic finish stance
      const t = easeInOutCubic(seg(visualSec, 10.5, 12.0));
      pose = t < 0.35 ? 'royal_pose' : 'finish';
      leftPct = lerp(32, 25, t);
      bottomPct = 15;
      sizePx = lerp(218, 198, t);
    }

    return { leftPct, bottomPct, sizePx, pose, flipX, rotateDeg, silhouette, opacity };
  })();

  // Phase 02 Close-Up Animation State (Real Kivat Bat III Belt Photo + Eye Glow + Fuestle Wave)
  const p2 = seg(visualSec, 1.0, 2.2);
  const beltZoom = lerp(0.92, 1.04, easeOutBack(clamp(p2 / 0.48)));
  const beltPulseT = seg(p2, 0.42, 1.0);
  const fuestleGlow = Math.sin(clamp(seg(p2, 0.25, 0.95)) * Math.PI);

  // Phase 03 Close-Up Animation State (Actual Hell's Gate Leg Close-Up + Snapping Catena Chains)
  const p3 = seg(visualSec, 2.2, 3.5);
  const chainSnapT = easeOutCubic(seg(p3, 0.08, 0.58));
  const gatePopT = easeOutBack(clamp(p3 / 0.45));
  const corePulse = 0.72 + 0.28 * Math.sin(visualSec * 24);

  // Phase 07 Crisp Diagonal Cut-In Banner (7.00–7.62s) — replaces old blurry banner!
  const showCutInBanner = visualSec >= 7.0 && visualSec < 7.64;
  const bannerIn = easeOutCubic(seg(visualSec, 7.0, 7.18));
  const bannerOut = seg(visualSec, 7.46, 7.64);
  const bannerOpacity = bannerIn * (1 - bannerOut);
  const bannerSlideX = lerp(-40, 0, bannerIn) + lerp(0, 40, bannerOut);

  // Phase 08 Impact FX
  const isEnemyHit = visualSec >= 8.48 && visualSec < 9.5;
  const isEnemyStaggered = visualSec >= 9.5 && visualSec < 10.6;
  const impactT = seg(visualSec, 8.5, 9.3);
  const impactFlash = visualSec >= 8.5 && visualSec < 8.68 ? 1 - seg(visualSec, 8.5, 8.68) : 0;

  // Phase 09 Ground Emblem Crater & Delayed Explosion
  const groundEmblemOpacity =
    visualSec >= 9.3 && visualSec < 11.4
      ? easeOutCubic(seg(visualSec, 9.3, 9.58)) * (1 - seg(visualSec, 10.7, 11.4))
      : 0;
  const showDelayedExplosion = showExplosionInCutscene && visualSec >= 9.65 && visualSec < 10.6;

  // Fade out at the end
  const endFadeOut = seg(visualSec, 11.45, 12.0);
  const groundYShiftPx =
    phase.id === 'MOONLIGHT_ASCENSION' ? Math.round(seg(visualSec, 5.5, 7.0) * 165) : 0;

  const displaySkillTitle = skillName ? skillName.toUpperCase() : 'DARKNESS MOON BREAK';

  return (
    <div
      role="dialog"
      aria-label="Kamen Rider Kiva Darkness Moon Break"
      className="fixed inset-0 z-[80] overflow-hidden select-none bg-[#070308]"
    >
      {/* CAMERA STAGE — transformed independently of controls/HUD */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          transform: `translate(${camera.shakeX}px, ${camera.shakeY}px) scale(${camera.scale}) translate(${camera.panX}%, ${camera.panY}%)`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        {/* 1. GOTHIC SKY BACKDROP */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg,
              #07020A 0%,
              #1D0514 ${Math.round(lerp(42, 30, nightBlend))}%,
              #4C0B1E ${Math.round(lerp(72, 60, nightBlend))}%,
              #16050D 100%)`,
          }}
        />

        {/* Crisp stepped scanline/dither horizon texture */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 2px, transparent 2px, transparent 6px)',
          }}
        />

        {/* Twinkling pixel stars & crimson embers */}
        <div className="absolute inset-0 pointer-events-none" style={{ opacity: clamp(nightBlend * 0.85) }}>
          {PIXEL_STARS.map((st) => {
            const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(visualSec * 2.8 + st.phase));
            return (
              <div
                key={st.id}
                className="absolute"
                style={{
                  left: `${st.x}%`,
                  top: `${st.y}%`,
                  width: `${st.size}px`,
                  height: `${st.size}px`,
                  backgroundColor: st.color,
                  opacity: twinkle,
                }}
              />
            );
          })}
        </div>

        {/* 2. GIANT CRIMSON FULL MOON WITH ALPHA-KEYED KIVA EMBLEM */}
        {moonProps.opacity > 0.01 && (
          <div
            className="absolute pointer-events-none"
            style={{
              left: `${moonProps.leftPct}%`,
              top: `${moonProps.topPct}%`,
              width: `${moonProps.sizePx}px`,
              height: `${moonProps.sizePx}px`,
              transform: 'translate(-50%, -50%)',
              opacity: moonProps.opacity,
              zIndex: 10,
            }}
          >
            {/* Outer stepped pixel moonlight halo rings */}
            <div className="absolute -inset-6 rounded-full border-4 border-rose-500/20" />
            <div className="absolute -inset-3 rounded-full border-2 border-rose-300/45" />
            <div
              className="absolute -inset-12 rounded-full opacity-35"
              style={{
                background: 'radial-gradient(circle, rgba(220,38,38,0.55) 0%, transparent 68%)',
              }}
            />

            {/* Main Crimson Full Moon disc */}
            <div
              className="relative w-full h-full rounded-full overflow-hidden border-4 border-[#FFE4E6]"
              style={{
                background:
                  'radial-gradient(circle at 46% 38%, #FECDD3 0%, #FB7185 24%, #DC2626 58%, #7F1D1D 100%)',
                boxShadow: 'inset 0 0 28px rgba(69,10,10,0.55)',
              }}
            >
              {/* Stepped lunar crater shadows */}
              {MOON_CRATERS.map((c, idx) => (
                <div
                  key={idx}
                  className="absolute rounded-full bg-[#450A0A]/28"
                  style={{
                    left: `${c.cx}%`,
                    top: `${c.cy}%`,
                    width: `${c.rx}%`,
                    height: `${c.ry}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              ))}

              {/* Exact User Kiva Bat Emblem etched inside the Moon! */}
              <div className="absolute inset-0 flex items-center justify-center p-[6%]">
                <img
                  src={KIVA_CLOSEUP_ASSETS.emblem_moon}
                  alt="Kiva Moon Emblem"
                  draggable={false}
                  className="w-full h-full object-contain pixelated"
                  style={{ opacity: 0.72, mixBlendMode: 'screen' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. DRIFTING PIXEL STORM CLOUDS (multi-tone stepped pixel blocks) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: clamp(nightBlend * 1.05),
            transform: `translateY(${Math.round(groundYShiftPx * 0.35)}px)`,
            zIndex: 14,
          }}
        >
          {PIXEL_CLOUDS.map((cl) => {
            const driftX = ((cl.x + visualSec * cl.speed) % 132) - 20;
            return (
              <div
                key={cl.id}
                className="absolute"
                style={{
                  left: `${driftX}%`,
                  top: `${cl.y}%`,
                  width: `${cl.w}px`,
                  height: `${cl.h}px`,
                  backgroundColor: cl.color,
                  borderTop: `3px solid ${cl.lip}`,
                  borderBottom: `4px solid ${cl.under}`,
                }}
              >
                <div
                  className="absolute -top-2.5 left-6 w-[56%] h-2.5"
                  style={{ backgroundColor: cl.lip }}
                />
                <div
                  className="absolute -top-4 left-12 w-[30%] h-2"
                  style={{ backgroundColor: cl.color }}
                />
                <div
                  className="absolute -bottom-2 right-5 w-[48%] h-2"
                  style={{ backgroundColor: cl.under }}
                />
              </div>
            );
          })}
        </div>

        {/* 4. FLAPPING PIXEL BATS FLOCK */}
        {nightBlend > 0.35 && (
          <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 16 }}>
            {SKY_BATS.map((b) => {
              const bx = (((b.startX + visualSec * b.speed) % 120) + 120) % 120 - 10;
              const by = b.baseY + Math.sin(visualSec * 4.5 + b.phase) * 4;
              const flapUp = (fxStep + b.phase) % 2 === 0;
              return (
                <div
                  key={b.id}
                  className="absolute"
                  style={{
                    left: `${bx}%`,
                    top: `${by}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <CanvasBlit
                    source={getPixelBatCanvas(flapUp)}
                    nativeW={BAT_W}
                    nativeH={BAT_H}
                    displayW={BAT_W * b.scale}
                    displayH={BAT_H * b.scale}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* 5. GOTHIC CATHEDRAL SPIRES & STAINED-GLASS WINDOWS */}
        <div
          className="absolute inset-x-0 bottom-[21%] pointer-events-none"
          style={{
            transform: `translateY(${Math.round(groundYShiftPx * 0.65)}px)`,
            opacity: lerp(0.55, 0.96, nightBlend),
            zIndex: 17,
          }}
        >
          {GOTHIC_SPIRES.map((sp, i) => (
            <div
              key={i}
              className="absolute bottom-0 flex flex-col items-center"
              style={{ left: `${sp.x}%`, width: `${sp.w}px` }}
            >
              {/* Iron spire cross/finial */}
              <div className="w-1 h-2 bg-rose-900/90" />
              <div className="w-2.5 h-0.5 -mt-1.5 mb-1 bg-rose-900/90" />
              {/* Stepped Gothic spire peak */}
              <div className="w-1.5 bg-[#09040A]" style={{ height: `${Math.round(sp.peakH * 0.42)}px` }} />
              <div className="w-3.5 bg-[#0B050D]" style={{ height: `${Math.round(sp.peakH * 0.32)}px` }} />
              <div
                className="w-7 bg-[#0E0610] border-t border-rose-500/25"
                style={{ height: `${Math.round(sp.peakH * 0.26)}px` }}
              />
              {/* Main tower with crimson/gold Gothic arched windows */}
              <div
                className="w-full bg-[#09040B] border-t-2 border-rose-800/70 border-x border-[#1C0A15] flex flex-col items-center pt-3 gap-2.5"
                style={{ height: `${sp.h}px` }}
              >
                <div
                  className="w-3 h-6 border border-black"
                  style={{
                    backgroundColor: '#2A0914',
                    boxShadow: `inset 0 2px 0 ${sp.lit}55, 0 0 8px ${sp.lit}33`,
                  }}
                />
                <div
                  className="w-3 h-5 border border-black"
                  style={{ backgroundColor: '#1E060F', boxShadow: `inset 0 1px 0 ${sp.lit}44` }}
                />
                {sp.h > 105 && (
                  <div className="w-4 h-7 bg-[#12040A] border-t border-amber-400/25 rounded-t-full" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 6. BATTLEFIELD STONE FLOOR + PERSPECTIVE KIVA CRATER EMBLEM */}
        <div
          className="absolute inset-x-0 bottom-0 h-[23%] pointer-events-none border-t-2 border-red-600/75"
          style={{
            transform: `translateY(${groundYShiftPx}px)`,
            background: 'linear-gradient(180deg, #270C15 0%, #110409 62%, #070206 100%)',
            zIndex: 18,
          }}
        >
          {/* Stepped stone masonry grid */}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(239,68,68,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(239,68,68,0.2) 1px, transparent 1px)',
              backgroundSize: '48px 16px',
            }}
          />

          {/* Rolling crimson mist strips */}
          {DUST_MIST.map((m) => {
            const mx = (((m.x + visualSec * m.speed) % 120) + 120) % 120 - 15;
            return (
              <div
                key={m.id}
                className="absolute bg-[#6B1A2E]/25"
                style={{
                  left: `${mx}%`,
                  bottom: `${m.y}px`,
                  width: `${m.w}px`,
                  height: `${m.h}px`,
                }}
              />
            );
          })}

          {/* Perspective-branded Crimson Kiva Bat Emblem on Ground during Phase 09 */}
          {groundEmblemOpacity > 0.01 && (
            <div
              className="absolute left-[58%] bottom-[22%] flex items-center justify-center"
              style={{
                transform: 'translate(-50%, 0) perspective(420px) rotateX(68deg)',
                opacity: groundEmblemOpacity,
              }}
            >
              <div className="relative flex items-center justify-center">
                <div className="absolute w-[250px] h-[250px] rounded-full border-4 border-red-400/80" />
                <div className="absolute w-[296px] h-[296px] rounded-full border-2 border-amber-300/55" />
                <img
                  src={KIVA_CLOSEUP_ASSETS.emblem_crimson}
                  alt="Kiva Ground Seal"
                  draggable={false}
                  className="w-[220px] h-[220px] object-contain pixelated"
                  style={{ filter: 'drop-shadow(0 0 12px rgba(254,240,138,0.7))' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* 7. TARGET ENEMY(S) */}
        <div
          className="absolute right-[10%] sm:right-[15%] bottom-[16%] flex items-end gap-2"
          style={{
            transform: `translateY(${groundYShiftPx}px)`,
            opacity: phase.id === 'KIVAT_WAKE_UP' || phase.id === 'HELLS_GATE_RELEASE' ? 0.2 : 1,
            zIndex: 25,
          }}
        >
          {resolvedTargets.map((target, idx) => {
            const isPrimary = idx === 0;
            const sz = isPrimary ? (target.enemyDef?.isBoss ? 168 : 152) : 112;
            const recoilX = isEnemyHit
              ? Math.round(lerp(26, 14, seg(visualSec, 8.5, 9.3)))
              : isEnemyStaggered
                ? 12
                : 0;
            const showEnemy = !(showDelayedExplosion && visualSec >= 10.05 && isPrimary);
            return (
              <div
                key={`${target.name}-${idx}`}
                className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-85' : ''}`}
                style={{
                  transform: `translateX(${recoilX}px) rotate(${isEnemyHit ? 6 : 0}deg)`,
                  opacity: showEnemy ? 1 : 0.2,
                  filter: isEnemyHit ? 'brightness(1.65) contrast(1.2)' : undefined,
                }}
              >
                {target.isRivalRider && target.charDef ? (
                  <PixelSprite
                    character={target.charDef}
                    mode="BATTLE"
                    anim={isEnemyHit || isEnemyStaggered ? 'DAMAGE' : 'IDLE'}
                    size={sz}
                    formMode={target.formMode || 'BASE'}
                    flipX
                  />
                ) : (
                  <PixelSprite
                    enemy={target.enemyDef}
                    anim={isEnemyHit || isEnemyStaggered ? 'DAMAGE' : 'IDLE'}
                    size={sz}
                  />
                )}
                <div className="mt-1 px-2 py-0.5 bg-black/88 border border-red-600/70 text-[9px] sm:text-[10px] font-mono font-bold text-red-100 whitespace-nowrap">
                  {target.name}
                </div>
              </div>
            );
          })}
        </div>

        {/* 8. PHASE 07 DIVING KICK TRAIL — Afterimages + Crimson/Gold/Violet Energy + Spectral Bats */}
        {!isFinalForm && visualSec >= 7.5 && visualSec < 8.55 && (
          <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 28 }}>
            {/* Diagonal Energy Beam Streaks */}
            {[0, 1, 2, 3, 4].map((i) => {
              const t = seg(visualSec, 7.5, 8.5);
              const lagX = hero.leftPct - 7 - i * 5.2;
              const lagY = hero.bottomPct + 11 + i * 6.5;
              return (
                <div
                  key={i}
                  className="absolute"
                  style={{
                    left: `${lagX}%`,
                    bottom: `${lagY}%`,
                    width: `${Math.round(108 - i * 13)}px`,
                    height: `${i === 0 ? 14 : i % 2 === 0 ? 9 : 6}px`,
                    backgroundColor:
                      i === 0
                        ? '#FFE4E6'
                        : i === 1
                          ? '#FACC15'
                          : i === 2
                            ? '#EF4444'
                            : i === 3
                              ? '#9333EA'
                              : '#7F1D1D',
                    opacity: clamp(0.95 - i * 0.16) * clamp(t * 2.2),
                    transform: 'rotate(36deg)',
                  }}
                />
              );
            })}
            {/* Staggered Kick Sprite Afterimages */}
            {[1, 2, 3].map((i) => (
              <img
                key={`ai-${i}`}
                src={KIVA_FINISHER_ASSETS.kick}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute pixelated object-contain"
                style={{
                  left: `${hero.leftPct - i * 5.5}%`,
                  bottom: `${hero.bottomPct + i * 4.5}%`,
                  width: `${Math.round(hero.sizePx * (0.94 - i * 0.06))}px`,
                  height: `${Math.round(hero.sizePx * (0.94 - i * 0.06))}px`,
                  transform: 'translateX(-50%) scaleX(-1) rotate(-10deg)',
                  opacity: 0.42 - i * 0.11,
                  filter: 'sepia(1) hue-rotate(-50deg) saturate(5) brightness(0.9)',
                }}
              />
            ))}
            {/* Trailing crimson pixel bats */}
            {[0, 1, 2].map((i) => (
              <div
                key={`b-${i}`}
                className="absolute"
                style={{
                  left: `${hero.leftPct - 8 - i * 7}%`,
                  bottom: `${hero.bottomPct + 16 + i * 8}%`,
                  opacity: 0.78 - i * 0.2,
                  transform: 'translate(-50%, 50%) rotate(22deg)',
                }}
              >
                <CanvasBlit
                  source={getPixelBatCanvas((fxStep + i) % 2 === 0)}
                  nativeW={BAT_W}
                  nativeH={BAT_H}
                  displayW={48 - i * 6}
                  displayH={24 - i * 3}
                />
              </div>
            ))}
          </div>
        )}

        {/* Phase 06 Vertical Moonlight Ascension Energy Ribbons */}
        {phase.id === 'MOONLIGHT_ASCENSION' && visualSec >= 5.7 && (
          <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 27 }}>
            {[0, 1, 2, 3, 4].map((i) => {
              const rise = (visualSec * 145 + i * 36) % 100;
              return (
                <div
                  key={i}
                  className="absolute w-1.5"
                  style={{
                    left: `${24 + i * 11}%`,
                    bottom: `${rise}%`,
                    height: `${36 + (i % 2) * 22}px`,
                    backgroundColor: i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#EF4444' : '#C084FC',
                    opacity: 0.7,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* 9. KAMEN RIDER KIVA CHARACTER (16-Pose HD Pixel Sprite Sheet!) */}
        <div
          className="absolute"
          style={{
            left: `${hero.leftPct}%`,
            bottom: `${hero.bottomPct}%`,
            transform: `translateX(-50%) rotate(${hero.rotateDeg}deg)`,
            opacity: hero.opacity,
            zIndex: 32,
          }}
        >
          {/* Phase 01 Crisp Golden Eye Flare Sweep */}
          {phase.id === 'AWAKENING' && (
            <div
              className="absolute left-[50%] top-[28%] pointer-events-none"
              style={{
                width: '52px',
                height: '6px',
                backgroundColor: '#FEF08A',
                boxShadow: '0 0 12px #FACC15',
                opacity: Math.sin(seg(visualSec, 0.2, 0.85) * Math.PI) * 0.95,
                transform: `translate(-50%, -50%) scaleX(${lerp(0.2, 2.3, seg(visualSec, 0.2, 0.65))})`,
                zIndex: 35,
              }}
            />
          )}

          {/* Phase 05 / 10 Hell's Gate Seal Energy Square Accent */}
          {(phase.id === 'SIGNATURE_STANCE' || (phase.id === 'END_OF_NIGHT' && visualSec < 11.1)) && (
            <div
              className="absolute pointer-events-none border-2"
              style={{
                left: '14%',
                top: '56%',
                width: '54px',
                height: '58px',
                borderColor: phase.id === 'END_OF_NIGHT' ? '#E2E8F0' : '#EF4444',
                backgroundColor:
                  phase.id === 'END_OF_NIGHT'
                    ? 'rgba(226,232,240,0.16)'
                    : `rgba(220,38,38,${0.18 + 0.12 * Math.sin(visualSec * 16)})`,
                opacity: phase.id === 'END_OF_NIGHT' ? 1 - seg(visualSec, 10.6, 11.1) : 1,
                zIndex: 34,
              }}
            />
          )}

          {isFinalForm ? (
            <PixelSprite
              character={character}
              mode="BATTLE"
              anim={
                phase.id === 'CURSED_IMPACT' || phase.id === 'DARKNESS_MOON_BREAK'
                  ? 'FINISHER'
                  : phase.id === 'MOONLIGHT_ASCENSION'
                    ? 'RUN'
                    : 'IDLE'
              }
              size={hero.sizePx}
              formMode="FINAL"
            />
          ) : (
            <img
              src={KIVA_FINISHER_ASSETS[hero.pose]}
              alt="Kamen Rider Kiva"
              draggable={false}
              className="pixelated object-contain select-none"
              style={{
                width: `${hero.sizePx}px`,
                height: `${hero.sizePx}px`,
                transform: hero.flipX ? 'scaleX(-1)' : undefined,
                filter: hero.silhouette
                  ? 'brightness(0.08) contrast(1.4) drop-shadow(0 0 8px rgba(239,68,68,0.85))'
                  : 'drop-shadow(0 6px 0 rgba(9,3,8,0.55))',
              }}
            />
          )}
        </div>

        {/* 10. PHASE 08 — CURSED IMPACT (Alpha-Keyed Crimson Emblem Shockwave + Shards) */}
        {phase.id === 'CURSED_IMPACT' && (
          <div
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              left: '70%',
              bottom: '34%',
              transform: 'translate(-50%, 50%)',
              zIndex: 38,
            }}
          >
            <img
              src={KIVA_CLOSEUP_ASSETS.emblem_crimson}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="w-[186px] h-[186px] object-contain pixelated"
              style={{
                transform: `scale(${lerp(0.6, 1.95, easeOutCubic(impactT))})`,
                opacity: clamp(1.15 - impactT * 0.45),
              }}
            />
            <img
              src={KIVA_CLOSEUP_ASSETS.emblem_moon}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="absolute w-[220px] h-[220px] object-contain pixelated"
              style={{
                transform: `scale(${lerp(0.85, 2.6, easeOutCubic(impactT))})`,
                opacity: clamp(0.7 - impactT * 0.7),
              }}
            />
            <div
              className="absolute rounded-full border-4 border-rose-200"
              style={{
                width: `${Math.round(lerp(90, 310, easeOutCubic(impactT)))}px`,
                height: `${Math.round(lerp(90, 310, easeOutCubic(impactT)))}px`,
                opacity: 1 - impactT * 0.85,
              }}
            />
            <div
              className="absolute rounded-full border-2 border-red-500"
              style={{
                width: `${Math.round(lerp(130, 380, easeOutCubic(impactT)))}px`,
                height: `${Math.round(lerp(130, 380, easeOutCubic(impactT)))}px`,
                opacity: 0.9 - impactT * 0.9,
              }}
            />
            {IMPACT_SHARDS.map((s) => {
              const d = lerp(24, 186 * s.speed, easeOutCubic(impactT));
              return (
                <div
                  key={s.id}
                  className="absolute"
                  style={{
                    width: `${s.w}px`,
                    height: `${s.h}px`,
                    backgroundColor: s.color,
                    opacity: 1 - impactT * 0.72,
                    transform: `translate(${Math.round(s.dx * d)}px, ${Math.round(s.dy * d)}px) rotate(${s.id * 20}deg)`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* 11. PHASE 09 — OPTIONAL DELAYED FINISHING EXPLOSION */}
        {showDelayedExplosion && (
          <div
            className="absolute pointer-events-none"
            style={{ left: '72%', bottom: '18%', transform: 'translate(-50%, 0)', zIndex: 36 }}
          >
            <PixelExplosionEffect accentPrimary="#DC2626" accentSecondary="#FACC15" hideLabel />
          </div>
        )}
      </div>

      {/* ============================================================
          DEDICATED CLOSE-UP: PHASE 02 — KIVAT BAT III WAKE UP!
          Uses the user's real Kivat Belt photo crisply pixel-framed,
          with glowing crimson eye pulses & Fuestle activation wave!
          ============================================================ */}
      {phase.id === 'KIVAT_WAKE_UP' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4"
          style={{
            background: 'radial-gradient(circle at 50% 48%, #340815 0%, #10030B 68%, #050206 100%)',
            zIndex: 42,
          }}
        >
          <div className="relative px-4 py-5 sm:px-9 sm:py-7 border-2 border-amber-300 bg-[#12040B]/95 flex flex-col items-center max-w-[92vw]">
            <div className="absolute -top-1 -left-1"><GothicCornerBracket /></div>
            <div className="absolute -top-1 -right-1"><GothicCornerBracket flipX /></div>
            <div className="absolute -bottom-1 -left-1"><GothicCornerBracket flipY /></div>
            <div className="absolute -bottom-1 -right-1"><GothicCornerBracket flipX flipY /></div>

            {/* Real Kivat Belt Pixel-Art Frame */}
            <div className="relative w-[296px] sm:w-[432px] aspect-[240/133] border-2 border-red-600/85 bg-[#090307] overflow-hidden flex items-center justify-center">
              {beltPulseT > 0.02 && (
                <div
                  className="absolute rounded-full border-4 border-amber-300/80 z-20"
                  style={{
                    width: `${Math.round(lerp(60, 340, easeOutCubic(beltPulseT)))}px`,
                    height: `${Math.round(lerp(40, 220, easeOutCubic(beltPulseT)))}px`,
                    opacity: 1 - beltPulseT,
                  }}
                />
              )}

              <img
                src={KIVA_CLOSEUP_ASSETS.belt}
                alt="Kivat Bat III Wake Up Fuestle"
                draggable={false}
                className="w-full h-full object-cover pixelated select-none"
                style={{
                  transform: `scale(${beltZoom})`,
                  filter: `brightness(${lerp(0.95, 1.18, fuestleGlow)}) contrast(1.08) saturate(1.12)`,
                }}
              />

              {/* Subtle pixel scanline overlay to unify with game aesthetic */}
              <div
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 4px)',
                }}
              />

              {/* Twin Kivat compound-eye activation flare */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 44% 48%, rgba(239,68,68,0.45) 0%, transparent 18%), radial-gradient(circle at 58% 48%, rgba(239,68,68,0.45) 0%, transparent 18%)',
                  opacity: fuestleGlow,
                  mixBlendMode: 'screen',
                }}
              />

              {/* Brief golden Wake Up energy glint on Fuestle */}
              <div
                className="pointer-events-none absolute left-[51%] top-[22%] w-10 h-10 -translate-x-1/2 -translate-y-1/2"
                style={{
                  background: 'radial-gradient(circle, rgba(254,240,138,0.9) 0%, transparent 70%)',
                  opacity: fuestleGlow * 0.85,
                  mixBlendMode: 'screen',
                }}
              />
            </div>

            <div
              className="mt-3 sm:mt-4 text-xl sm:text-3xl font-black tracking-[0.22em] text-amber-200"
              style={{ fontFamily: 'var(--font-display)', textShadow: '3px 3px 0 #090306' }}
            >
              WAKE UP!
            </div>
            <div className="mt-1 text-[10px] sm:text-xs font-mono tracking-[0.2em] text-rose-300">
              KIVAT BAT III · FUESTLE ENGAGED
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          DEDICATED CLOSE-UP: PHASE 03 — HELL'S GATE RIGHT-LEG RELEASE!
          Uses the actual unsealed Hell's Gate bat-wing leg from the
          sprite sheet + snapping silver Catena chains & pixel sparks!
          ============================================================ */}
      {phase.id === 'HELLS_GATE_RELEASE' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #3A0815 0%, #10040B 70%, #060207 100%)',
            zIndex: 42,
          }}
        >
          <div className="relative px-7 py-5 sm:px-16 sm:py-8 border-2 border-red-500/85 bg-[#12040A]/95 flex flex-col items-center max-w-[92vw]">
            <div className="absolute -top-1 -left-1"><GothicCornerBracket gold={false} /></div>
            <div className="absolute -top-1 -right-1"><GothicCornerBracket gold={false} flipX /></div>
            <div className="absolute -bottom-1 -left-1"><GothicCornerBracket gold={false} flipY /></div>
            <div className="absolute -bottom-1 -right-1"><GothicCornerBracket gold={false} flipX flipY /></div>

            <div className="relative w-[260px] sm:w-[340px] h-[200px] sm:h-[250px] flex items-center justify-center">
              {/* Crimson Hell's Gate aura burst ring */}
              <div
                className="absolute rounded-full border-4 border-amber-300/80"
                style={{
                  width: `${Math.round(lerp(72, 200, gatePopT))}px`,
                  height: `${Math.round(lerp(72, 200, gatePopT))}px`,
                  backgroundColor: `rgba(220,38,38,${0.18 + 0.14 * corePulse})`,
                  opacity: gatePopT,
                }}
              />
              <div
                className="absolute w-[180px] h-[180px] rounded-full opacity-50"
                style={{
                  background: 'radial-gradient(circle, rgba(34,197,94,0.45) 0%, rgba(220,38,38,0.25) 45%, transparent 72%)',
                }}
              />

              {/* Crisp HD Pixel Close-Up of Kiva's Unsealed Hell's Gate Right Leg */}
              <img
                src={KIVA_CLOSEUP_ASSETS.hellsgate}
                alt="Hell's Gate Right Leg Unsealed"
                draggable={false}
                className="relative z-20 w-[228px] sm:w-[276px] h-auto object-contain pixelated select-none"
                style={{
                  transform: `scale(${lerp(0.84, 1.04, gatePopT)})`,
                  filter: 'drop-shadow(0 0 12px rgba(239,68,68,0.65))',
                }}
              />

              {/* Two silver Catena restraint chains snapping outward */}
              <div
                className="absolute z-30"
                style={{
                  left: '50%',
                  top: '56%',
                  transform: `translate(${Math.round(-115 - chainSnapT * 92)}px, ${Math.round(-chainSnapT * 28)}px) rotate(${Math.round(-14 - chainSnapT * 24)}deg)`,
                  opacity: 1 - seg(p3, 0.72, 1.0),
                }}
              >
                <CanvasBlit
                  source={getCatenaChainCanvas()}
                  nativeW={CHAIN_W}
                  nativeH={CHAIN_H}
                  displayW={156}
                  displayH={Math.round(156 * (CHAIN_H / CHAIN_W))}
                />
              </div>
              <div
                className="absolute z-30"
                style={{
                  left: '50%',
                  top: '48%',
                  transform: `translate(${Math.round(-42 + chainSnapT * 94)}px, ${Math.round(chainSnapT * 18)}px) rotate(${Math.round(10 + chainSnapT * 22)}deg)`,
                  opacity: 1 - seg(p3, 0.72, 1.0),
                }}
              >
                <CanvasBlit
                  source={getCatenaChainCanvas()}
                  nativeW={CHAIN_W}
                  nativeH={CHAIN_H}
                  displayW={156}
                  displayH={Math.round(156 * (CHAIN_H / CHAIN_W))}
                />
              </div>

              {/* Crisp pixel fracture sparks */}
              {p3 > 0.1 &&
                CHAIN_SPARKS.map((sp) => {
                  const st = seg(p3, 0.1, 0.82);
                  const d = lerp(22, 140 * sp.dist, easeOutCubic(st));
                  return (
                    <div
                      key={sp.id}
                      className="absolute z-30"
                      style={{
                        width: `${sp.size}px`,
                        height: `${sp.size}px`,
                        backgroundColor: sp.color,
                        opacity: 1 - st,
                        transform: `translate(${Math.round(sp.dx * d)}px, ${Math.round(sp.dy * d)}px)`,
                      }}
                    />
                  );
                })}
            </div>

            <div
              className="mt-2 text-base sm:text-2xl font-black tracking-[0.22em] text-amber-200"
              style={{ fontFamily: 'var(--font-display)', textShadow: '3px 3px 0 #090306' }}
            >
              HELL&apos;S GATE UNSEALED
            </div>
            <div className="mt-1 text-[10px] sm:text-xs font-mono tracking-[0.18em] text-rose-300">
              RIGHT LEG · CATENA RESTRAINT RELEASED
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          CRISP GOTHIC DIAGONAL CUT-IN BANNER (Phase 07: 7.00–7.62s)
          Preserves the game's signature diagonal banner identity from
          IMG_3264 while upgrading portrait & belt to razor-sharp pixels!
          ============================================================ */}
      {showCutInBanner && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
          style={{
            opacity: bannerOpacity,
            backgroundColor: 'rgba(12, 3, 9, 0.74)',
            zIndex: 45,
          }}
        >
          {/* Background Crimson Moon Speedlines */}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-14deg, transparent 0px, transparent 18px, rgba(239,68,68,0.45) 18px, rgba(239,68,68,0.45) 21px)',
            }}
          />

          {/* Crisp Left Helmet Portrait */}
          <div
            className="absolute left-[4%] sm:left-[8%] top-[12%] sm:top-[14%] flex items-end"
            style={{ transform: `translateX(${Math.round(bannerSlideX * 0.7)}px)` }}
          >
            <img
              src={KIVA_CLOSEUP_ASSETS.helmet}
              alt="Kamen Rider Kiva"
              draggable={false}
              className="w-[168px] sm:w-[248px] h-auto object-contain pixelated select-none"
              style={{ filter: 'drop-shadow(0 0 18px rgba(250,204,21,0.45))' }}
            />
          </div>

          {/* Crisp Right Kivat Belt Close-Up */}
          <div
            className="absolute right-[4%] sm:right-[7%] bottom-[14%] sm:bottom-[16%] w-[164px] sm:w-[258px] aspect-[240/133] border-2 border-amber-300/90 bg-[#0A0307] overflow-hidden"
            style={{
              transform: `translateX(${Math.round(-bannerSlideX * 0.7)}px)`,
              boxShadow: '0 8px 28px rgba(0,0,0,0.8)',
            }}
          >
            <img
              src={KIVA_CLOSEUP_ASSETS.belt}
              alt="Kivat Belt"
              draggable={false}
              className="w-full h-full object-cover pixelated select-none"
            />
          </div>

          {/* Signature Slanted Crimson & Gold Finisher Ribbon */}
          <div
            className="relative w-[118%] py-2.5 sm:py-4 border-y-4 border-amber-300 flex items-center justify-center gap-3 sm:gap-5"
            style={{
              transform: `rotate(-11deg) translateX(${Math.round(bannerSlideX)}px)`,
              background:
                'linear-gradient(90deg, #450A0A 0%, #991B1B 24%, #DC2626 50%, #991B1B 76%, #450A0A 100%)',
              boxShadow: '0 10px 34px rgba(0,0,0,0.85), inset 0 2px 0 rgba(254,240,138,0.45)',
            }}
          >
            <img
              src={KIVA_CLOSEUP_ASSETS.emblem_crimson}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="hidden sm:block w-11 h-11 object-contain pixelated"
            />
            <span
              className="text-xl sm:text-4xl md:text-5xl font-black italic tracking-[0.14em] text-amber-200 whitespace-nowrap"
              style={{
                fontFamily: 'var(--font-display)',
                WebkitTextStroke: '1px #090306',
                textShadow: '4px 4px 0 #090306',
              }}
            >
              {displaySkillTitle}!
            </span>
            <img
              src={KIVA_CLOSEUP_ASSETS.emblem_crimson}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="hidden sm:block w-11 h-11 object-contain pixelated"
            />
          </div>

          {/* Bottom Rider Label */}
          <div
            className="absolute bottom-[4%] left-1/2 -translate-x-1/2 text-[11px] sm:text-sm font-black tracking-[0.28em] text-white/95"
            style={{ fontFamily: 'var(--font-display)', textShadow: '2px 2px 0 #090306' }}
          >
            KAMEN RIDER KIVA {isFinalForm ? '· EMPEROR FORM' : ''}
          </div>
        </div>
      )}

      {/* CRISP IMPACT FLASH */}
      {impactFlash > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: `rgba(255, 228, 230, ${impactFlash * 0.72})`,
            zIndex: 48,
          }}
        />
      )}

      {/* SMOOTH FADE-OUT TO BATTLEFIELD */}
      {endFadeOut > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none bg-[#070308]"
          style={{ opacity: endFadeOut, zIndex: 49 }}
        />
      )}

      {/* ============================================================
          OUTSIDE CAMERA TRANSFORM: SLIM HUD, MUTE & SKIP CONTROLS
          ============================================================ */}
      <div className="absolute top-2.5 inset-x-3 sm:inset-x-8 z-50 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1 bg-[#14050B]/92 border border-red-600/75">
          <img
            src={KIVA_CLOSEUP_ASSETS.emblem_crimson}
            alt="Kiva"
            draggable={false}
            className="w-[18px] h-[18px] object-contain pixelated"
          />
          <span className="text-[10px] sm:text-xs font-mono font-bold tracking-wider text-amber-200">
            {phase.label}
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {allowAudio && (
            <button
              onClick={() => {
                soundFx.unlockAudio();
                setAudioMuted((prev) => {
                  const next = !prev;
                  if (next) {
                    cancelSpeech();
                    soundFx.stopKivaAudio(80);
                  }
                  return next;
                });
              }}
              aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
              className="inline-flex items-center justify-center p-1.5 bg-[#16060D]/92 hover:bg-[#2B0F1A] border border-red-500/75 text-rose-200 cursor-pointer"
            >
              {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
          <button
            onClick={finishOnce}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16060D]/92 hover:bg-[#2B0F1A] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer"
          >
            <span>SKIP</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom slim subtitle & 10-phase progress strip */}
      <div className="absolute bottom-2.5 inset-x-3 sm:inset-x-8 z-50 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex items-center justify-between px-3 py-1 bg-[#14050B]/90 border border-red-700/60">
          <span
            className="text-[11px] sm:text-sm font-black tracking-[0.18em] text-amber-200"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {phase.subtitle}
          </span>
          <span className="text-[10px] font-mono text-rose-300 tabular-nums">
            {elapsedSec.toFixed(1)}s / {totalSec.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-1">
          {PHASE_TIMELINE.map((p) => {
            const active = p.id === phase.id;
            const passed = p.index < phase.index;
            return (
              <div
                key={p.id}
                className={`flex-1 h-1.5 border ${
                  active
                    ? 'bg-amber-300 border-white'
                    : passed
                      ? 'bg-red-700 border-red-400'
                      : 'bg-zinc-950 border-zinc-800'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

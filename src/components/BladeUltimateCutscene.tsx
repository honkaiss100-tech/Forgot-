import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  BLADE_CLOSEUP_ASSETS,
  BLADE_FINISHER_ASSETS,
  BladeFinisherPoseKey,
  preloadBladeFinisherAssets,
} from '../data/bladeHdAssets';
import { soundFx } from '../utils/soundFx';
import { FALLBACK_CUTSCENE_ENEMY, UltimateTargetEnemy } from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const BLADE_CREST_EMBLEM = '/assets/emblems/05_blade.png';

// Total cinematic target duration: 8.50 seconds (8500ms)
export const BLADE_ULTIMATE_DURATION_MS = 8500;
const T_TOTAL = 8.5;

// Exact 8-scene timeline markers (seconds)
const T_S1_END = 0.8; // Scene 01 (0.0–0.8s): Battle Preparation
const T_CARD_KICK = 0.8; // Scene 02 (0.8–2.3s): Triple Rouse Card Scan
const T_CARD_THUNDER = 1.3;
const T_CARD_MACH = 1.8;
const T_S2_END = 2.3;
const T_S3_END = 3.0; // Scene 03 (2.3–3.0s): Lightning Sonic Activation (Helmet + Brief Cut-in)
const T_S4_END = 4.0; // Scene 04 (3.0–4.0s): Triple Card Manifestation
const T_S5_END = 5.0; // Scene 05 (4.0–5.0s): Mach Acceleration
const T_PASS_KICK = 5.28; // Scene 06 (5.0–6.3s): Sequential Aerial Card Pass
const T_PASS_THUNDER = 5.62;
const T_PASS_MACH = 5.96;
const T_S6_END = 6.3;
const T_IMPACT_AT = 6.56; // Scene 07 (6.3–7.0s): Lightning Sonic Impact + 130ms freeze
const T_FREEZE_END = 6.69;
const T_S7_END = 7.0;
const T_STAND_AT = 7.72; // Scene 08 (7.0–8.5s): Hero Landing -> Standing Pose -> Reset

type BladeSceneId =
  | 'PREP'
  | 'ROUSE_SCAN'
  | 'ACTIVATION'
  | 'MANIFEST'
  | 'MACH_DASH'
  | 'AERIAL_PASS'
  | 'IMPACT'
  | 'LANDING';

const SCENE_META: Array<{ id: BladeSceneId; label: string }> = [
  { id: 'PREP', label: '01 · BATTLE PREPARATION' },
  { id: 'ROUSE_SCAN', label: '02 · ROUSE CARD SCAN' },
  { id: 'ACTIVATION', label: '03 · LIGHTNING SONIC' },
  { id: 'MANIFEST', label: '04 · CARD MANIFESTATION' },
  { id: 'MACH_DASH', label: '05 · MACH ACCELERATION' },
  { id: 'AERIAL_PASS', label: '06 · AERIAL CARD PASS' },
  { id: 'IMPACT', label: '07 · LIGHTNING IMPACT' },
  { id: 'LANDING', label: '08 · HERO LANDING' },
];

// Official Rouse Card combination for Kamen Rider Blade Lightning Sonic
const ROUSE_CARDS = [
  {
    rank: '5',
    short: 'KICK',
    name: 'KICK LOCUST',
    effectLabel: 'KICK POWER',
    imageUrl: '/assets/aistudio/IMG_3255_436dbad7.jpeg',
    color: '#FACC15',
    glow: 'rgba(250,204,21,0.85)',
    bg: 'linear-gradient(155deg, rgba(66,44,8,0.88) 0%, rgba(16,24,48,0.92) 60%, rgba(10,16,34,0.95) 100%)',
    worldX: 43,
    worldBottom: 29,
    passAt: T_PASS_KICK,
  },
  {
    rank: '6',
    short: 'THUNDER',
    name: 'THUNDER DEER',
    effectLabel: 'LIGHTNING ENERGY',
    imageUrl: '/assets/aistudio/IMG_3256_479a8e00.jpeg',
    color: '#38BDF8',
    glow: 'rgba(56,189,248,0.9)',
    bg: 'linear-gradient(155deg, rgba(12,52,92,0.9) 0%, rgba(14,24,52,0.92) 55%, rgba(62,48,8,0.82) 100%)',
    worldX: 55,
    worldBottom: 39,
    passAt: T_PASS_THUNDER,
  },
  {
    rank: '9',
    short: 'MACH',
    name: 'MACH JAGUAR',
    effectLabel: 'ACCELERATION',
    imageUrl: '/assets/aistudio/IMG_3257_a21bb5c7.jpeg',
    color: '#22D3EE',
    glow: 'rgba(34,211,238,0.95)',
    bg: 'linear-gradient(155deg, rgba(8,68,84,0.9) 0%, rgba(10,24,50,0.92) 60%, rgba(14,116,144,0.78) 100%)',
    worldX: 66,
    worldBottom: 47,
    passAt: T_PASS_MACH,
  },
] as const;

// Fixed world coordinates (% of stage viewport)
const BLADE_START_X = 22;
const ENEMY_WORLD_X = 76;
const ENEMY_WORLD_BOTTOM = 17;
const BLADE_LAND_X = 32;
const BLADE_FINISH_X = 26;
const GROUND_BOTTOM = 16;

// Deterministic ambient particles, speed streaks & card dissolve shards
const AMBIENT_SPARKS = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 19 + 11) % 90) + 5,
  bottomPct: 16 + ((idx * 13) % 58),
  size: idx % 4 === 0 ? 4 : 2.5,
  phase: (idx * 0.43) % (Math.PI * 2),
  color: idx % 5 === 0 ? '#FDE047' : idx % 3 === 0 ? '#FFFFFF' : '#38BDF8',
}));

const SPEED_STREAKS = Array.from({ length: 18 }, (_, idx) => ({
  id: idx,
  topPct: 8 + idx * 5.0,
  widthPct: 26 + ((idx * 17) % 44),
  speed: 1.6 + ((idx * 5) % 4) * 0.4,
  offset: (idx * 0.21) % 1,
  color: idx % 4 === 0 ? '#FFFFFF' : idx % 3 === 0 ? '#FDE047' : '#22D3EE',
  opacity: 0.35 + ((idx * 7) % 5) * 0.13,
}));

const CARD_DISSOLVE_SHARDS = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  angle: (idx / 16) * Math.PI * 2 + (idx % 2) * 0.18,
  dist: 36 + ((idx * 17) % 48),
  size: idx % 3 === 0 ? 6 : 4,
}));

export function getBladeUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.65 : 1;
  return Math.round(BLADE_ULTIMATE_DURATION_MS * scale);
}

// Easing helpers
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOutQuad(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) * (1 - c);
}
function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}
function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}
function easeInCubic(t: number): number {
  const c = clamp01(t);
  return c * c * c;
}
function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

// Optional Web Speech announcement helper (cleanly cancelled on unmount/skip)
function speakCue(phrase: string, enabled: boolean, rate = 1.15): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = 0.85;
    utter.volume = Math.min(0.65, soundFx.getEffectiveVolume('ultimate') * 0.8);
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful silent fallback when browser blocks synthesis
  }
}

function cancelSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

// Smooth HD Lightning Arcs Canvas (NEVER pixelated!)
function drawSmoothBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  outerColor: string,
  coreColor: string,
  width: number,
  seed: number,
  segments = 7,
  spread = 18
) {
  const pts: Array<[number, number]> = [[x0, y0]];
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const jx = Math.sin(seed * 3.7 + i * 7.3) * spread;
    const jy = Math.cos(seed * 2.9 + i * 5.9) * spread;
    pts.push([lerp(x0, x1, f) + jx, lerp(y0, y1, f) + jy]);
  }
  pts.push([x1, y1]);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer electric glow
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = width * 2.8;
  ctx.globalAlpha = 0.28;
  trace();

  // Vivid mid arc
  ctx.lineWidth = width * 1.35;
  ctx.globalAlpha = 0.85;
  trace();

  // Razor-sharp incandescent core
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(1, width * 0.65);
  ctx.globalAlpha = 1;
  trace();

  ctx.restore();
}

interface BladeLightningCanvasProps {
  mode: 'PREP' | 'CHARGE' | 'DASH' | 'AERIAL' | 'KICK' | 'IMPACT_BG' | 'LAND_FADE';
  timeSec: number;
  intensity?: number;
  className?: string;
}

const BladeSmoothLightningCanvas: React.FC<BladeLightningCanvasProps> = ({
  mode,
  timeSec,
  intensity = 1,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = 360;
  const h = 320;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    if (intensity <= 0.02) return;

    const seed = Math.floor(timeSec * 18);
    ctx.save();
    ctx.globalAlpha = clamp01(intensity);

    if (mode === 'PREP') {
      // Subtle gathering electric filaments only (full lightning held back!)
      drawSmoothBolt(ctx, 118, 224, 152, 134, '#38BDF8', '#E0F2FE', 1.8, seed, 5, 10);
      drawSmoothBolt(ctx, 232, 236, 214, 166, '#22D3EE', '#FFFFFF', 1.5, seed + 4, 4, 8);
    } else if (mode === 'CHARGE') {
      drawSmoothBolt(ctx, 72, 258, 124, 58, '#38BDF8', '#FFFFFF', 2.8, seed + 1, 7, 16);
      drawSmoothBolt(ctx, 286, 254, 232, 54, '#22D3EE', '#FFFFFF', 2.8, seed + 5, 7, 16);
      drawSmoothBolt(ctx, 112, 268, 246, 178, '#FACC15', '#FEF08A', 2.1, seed + 9, 6, 14);
      // Ground electric ring
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(180, 266, 98, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(180, 266, 76, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mode === 'DASH') {
      drawSmoothBolt(ctx, 28, 218, 262, 186, '#22D3EE', '#FFFFFF', 2.6, seed + 2, 7, 14);
      drawSmoothBolt(ctx, 52, 142, 220, 156, '#38BDF8', '#E0F2FE', 2.0, seed + 7, 6, 12);
      drawSmoothBolt(ctx, 46, 256, 244, 244, '#FACC15', '#FFFFFF', 1.8, seed + 11, 5, 10);
    } else if (mode === 'AERIAL') {
      drawSmoothBolt(ctx, 78, 226, 252, 92, '#38BDF8', '#FFFFFF', 3.0, seed + 3, 7, 18);
      drawSmoothBolt(ctx, 118, 258, 284, 154, '#FACC15', '#FEF08A', 2.4, seed + 8, 6, 15);
      drawSmoothBolt(ctx, 96, 128, 246, 212, '#22D3EE', '#FFFFFF', 2.0, seed + 12, 6, 14);
    } else if (mode === 'KICK') {
      // Intense concentrated blue-white aura + golden arcs streaming past kicking boot!
      drawSmoothBolt(ctx, 26, 112, 316, 198, '#38BDF8', '#FFFFFF', 4.2, seed + 2, 8, 16);
      drawSmoothBolt(ctx, 44, 206, 326, 194, '#22D3EE', '#FFFFFF', 3.4, seed + 6, 7, 14);
      drawSmoothBolt(ctx, 88, 142, 324, 182, '#FACC15', '#FEF08A', 2.8, seed + 10, 6, 13);
      // Glowing electric boot flare (right edge)
      const grad = ctx.createRadialGradient(294, 186, 4, 294, 186, 56);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.28, 'rgba(56,189,248,0.82)');
      grad.addColorStop(0.62, 'rgba(250,204,21,0.34)');
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(294, 186, 56, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'IMPACT_BG') {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + (seed % 3) * 0.14;
        const len = 112 + ((i * 23 + seed * 9) % 44);
        drawSmoothBolt(
          ctx,
          180,
          160,
          180 + Math.cos(ang) * len,
          160 + Math.sin(ang) * len,
          i % 3 === 0 ? '#FACC15' : '#38BDF8',
          '#FFFFFF',
          i % 2 === 0 ? 3.8 : 2.6,
          seed + i * 5,
          6,
          18
        );
      }
    } else if (mode === 'LAND_FADE') {
      drawSmoothBolt(ctx, 118, 256, 152, 174, '#38BDF8', '#E0F2FE', 1.8, seed + 3, 5, 10);
      drawSmoothBolt(ctx, 238, 258, 212, 198, '#FACC15', '#FFFFFF', 1.4, seed + 7, 4, 9);
    }

    ctx.restore();
  }, [mode, timeSec, intensity]);

  return (
    <canvas
      ref={canvasRef}
      width={w}
      height={h}
      className={`pointer-events-none select-none ${className}`}
    />
  );
};

// Large Glowing Spade (♠) Symbol Emergent from Lightning Energy at Impact!
const SpadeLightningEmblem: React.FC<{ progress: number; timeSec: number }> = ({
  progress,
  timeSec,
}) => {
  const p = clamp01(progress);
  const scale = lerp(0.55, 1.38, easeOutCubic(Math.min(1, p * 1.45)));
  const opacity = p < 0.18 ? p / 0.18 : p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
  const pulse = 0.88 + 0.12 * Math.sin(timeSec * 36);

  return (
    <div
      className="pointer-events-none flex items-center justify-center"
      style={{
        transform: `scale(${scale})`,
        opacity,
        filter: `drop-shadow(0 0 ${18 * pulse}px rgba(56,189,248,0.95)) drop-shadow(0 0 ${34 * pulse}px rgba(250,204,21,0.55))`,
      }}
    >
      <svg
        viewBox="0 0 120 132"
        className="w-[clamp(140px,24vw,260px)] h-auto"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bladeSpadeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#38BDF8" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#0284C7" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        {/* Outer golden lightning rim */}
        <path
          d="M60 6 C50 28 10 52 10 78 C10 96 24 106 38 106 C46 106 52 102 55 96 L46 124 L74 124 L65 96 C68 102 74 106 82 106 C96 106 110 96 110 78 C110 52 70 28 60 6 Z"
          fill="url(#bladeSpadeFill)"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M60 16 C51 36 20 55 20 77 C20 90 30 96 39 96 C46 96 51 92 55 86 L60 80 L65 86 C69 92 74 96 81 96 C90 96 100 90 100 77 C100 55 69 36 60 16 Z"
          fill="none"
          stroke="#FACC15"
          strokeWidth="2.4"
          strokeDasharray="10 6"
        />
      </svg>
    </div>
  );
};

// 3D Spatial Rouse Card Energy Projection (Scene 04 & Scene 06)
const SpatialRouseCard: React.FC<{
  card: (typeof ROUSE_CARDS)[number];
  appear: number; // 0..1 pop-in
  passProgress: number; // 0 = intact, >0 = triggered & dissolving!
  timeSec: number;
  index: number;
}> = ({ card, appear, passProgress, timeSec, index }) => {
  const isDissolving = passProgress > 0.01;
  const visibleOpacity = isDissolving
    ? Math.max(0, 1 - passProgress * 1.45)
    : clamp01(appear) * 0.96;
  if (visibleOpacity <= 0.01) return null;

  const hoverY = Math.sin(timeSec * 3.8 + index * 1.3) * 5;
  const scale = isDissolving
    ? lerp(1.16, 1.55, easeOutCubic(passProgress))
    : lerp(0.6, 1.0, easeOutCubic(appear));
  const sheenX = ((timeSec * 0.65 + index * 0.34) % 1) * 180 - 40;

  return (
    <div
      className="pointer-events-none absolute z-20"
      style={{
        left: `${card.worldX}%`,
        bottom: `${card.worldBottom}%`,
        transform: `translate(-50%, ${hoverY}px) perspective(680px) rotateY(-20deg) rotateZ(-4deg) scale(${scale})`,
        opacity: visibleOpacity,
      }}
    >
      {/* Authentic Rouse Card Energy Projection */}
      <div
        className="relative w-[clamp(76px,11.8vw,122px)] aspect-[5/7] rounded-[6px] border-2 overflow-hidden"
        style={{
          backgroundColor: '#0A1224',
          borderColor: isDissolving ? '#FFFFFF' : card.color,
          boxShadow: `0 0 ${isDissolving ? 38 : 24}px ${card.glow}, inset 0 0 14px ${card.glow}`,
        }}
      >
        <img
          src={card.imageUrl}
          alt={card.name}
          draggable={false}
          className="w-full h-full object-fill select-none"
          style={{
            filter: isDissolving
              ? 'brightness(1.38) contrast(1.08)'
              : 'brightness(1.04) contrast(1.05)',
          }}
        />
        {/* Subtle holographic energy sheen */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(125deg, transparent ${sheenX - 24}%, rgba(255,255,255,0.28) ${sheenX}%, transparent ${sheenX + 24}%)`,
            mixBlendMode: 'screen',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: `inset 0 0 16px ${card.glow}`,
            backgroundColor: isDissolving ? 'rgba(255,255,255,0.28)' : 'transparent',
          }}
        />
      </div>

      {/* Activation Ring & Dissolve Shards when Blade passes through! */}
      {isDissolving && (
        <>
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-4"
            style={{
              width: `${lerp(40, 175, easeOutCubic(passProgress))}px`,
              height: `${lerp(40, 175, easeOutCubic(passProgress))}px`,
              borderColor: passProgress < 0.35 ? '#FFFFFF' : card.color,
              opacity: Math.max(0, 1 - passProgress),
              boxShadow: `0 0 24px ${card.glow}`,
            }}
          />
          {CARD_DISSOLVE_SHARDS.map((sh) => {
            const d = sh.dist * easeOutCubic(passProgress);
            return (
              <span
                key={sh.id}
                className="absolute left-1/2 top-1/2 rounded-[1px]"
                style={{
                  width: sh.size,
                  height: sh.size,
                  backgroundColor: sh.id % 2 === 0 ? '#FFFFFF' : card.color,
                  boxShadow: `0 0 8px ${card.glow}`,
                  transform: `translate(${Math.cos(sh.angle) * d}px, ${Math.sin(sh.angle) * d}px) rotate(${sh.id * 28}deg)`,
                  opacity: Math.max(0, 1 - passProgress * 1.25),
                }}
              />
            );
          })}
        </>
      )}
    </div>
  );
};

// Continuous Time-Based Frame State
interface BladeFrameState {
  tSec: number;
  scene: BladeSceneId;
  pose: BladeFinisherPoseKey;
  useCloseupKick: boolean;
  heroX: number;
  heroBottom: number;
  heroScale: number;
  heroOpacity: number;
  camFocusX: number;
  camFocusY: number;
  camZoom: number;
  camTiltDeg: number;
  shakeX: number;
  shakeY: number;
  backdropDarkness: number;
  spotlightAlpha: number;
  floorParallaxPct: number;
  lightningMode: BladeLightningCanvasProps['mode'];
  lightningIntensity: number;
  speedLinesAlpha: number;
  afterimageCount: number;
  cardsVisible: boolean;
  cardsAppear: number;
  cardPassProgress: [number, number, number];
  enemyHit: boolean;
  enemyPushPx: number;
  enemyDefeated: boolean;
  spadeEmblemVisible: boolean;
  spadeEmblemProgress: number;
  impactFlashAlpha: number;
  landingShockwaveProgress: number;
  // Overlay modes for Scene 02 (Rouzer Close-Up) & Scene 03 (Helmet + Brief Cut-in)
  activeCardScanIdx: number; // -1 none, 0 Kick, 1 Thunder, 2 Mach
  cardScanLocalP: number;
  activationProgress: number; // 0..1 inside Scene 03
  cutinBannerProgress: number; // 0..1 brief diagonal banner entering & exiting
}

function computeBladeFrame(tRaw: number, allowEnemyDefeat: boolean): BladeFrameState {
  const t = Math.max(0, Math.min(T_TOTAL, tRaw));

  let scene: BladeSceneId = 'PREP';
  let pose: BladeFinisherPoseKey = 'ready';
  let useCloseupKick = false;
  let heroX = BLADE_START_X;
  let heroBottom = GROUND_BOTTOM;
  let heroScale = 1.0;
  let heroOpacity = 1;

  let camFocusX = 50;
  let camFocusY = 54;
  let camZoom = 1.0;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let backdropDarkness = 0;
  let spotlightAlpha = 0;
  let floorParallaxPct = 0;
  let lightningMode: BladeLightningCanvasProps['mode'] = 'PREP';
  let lightningIntensity = 0;
  let speedLinesAlpha = 0;
  let afterimageCount = 0;

  let cardsVisible = false;
  let cardsAppear = 0;
  const cardPassProgress: [number, number, number] = [0, 0, 0];

  let enemyHit = false;
  let enemyPushPx = 0;
  let enemyDefeated = false;
  let spadeEmblemVisible = false;
  let spadeEmblemProgress = 0;
  let impactFlashAlpha = 0;
  let landingShockwaveProgress = 0;

  let activeCardScanIdx = -1;
  let cardScanLocalP = 0;
  let activationProgress = 0;
  let cutinBannerProgress = 0;

  if (t < T_S1_END) {
    // SCENE 01 (0.00–0.80s): BATTLE PREPARATION
    scene = 'PREP';
    const p = clamp01(t / T_S1_END);
    pose = p < 0.72 ? 'ready' : 'card_draw';
    heroX = BLADE_START_X;
    heroBottom = GROUND_BOTTOM;
    heroScale = 1.0;

    camFocusX = lerp(50, 32, easeInOutCubic(p));
    camFocusY = lerp(52, 58, easeInOutCubic(p));
    camZoom = lerp(1.0, 1.18, easeInOutCubic(p));
    camTiltDeg = 0;

    backdropDarkness = lerp(0.05, 0.52, easeOutQuad(p));
    spotlightAlpha = easeOutQuad(p) * 0.85;
    lightningMode = 'PREP';
    lightningIntensity = lerp(0.1, 0.55, p);
  } else if (t < T_S2_END) {
    // SCENE 02 (0.80–2.30s): TRIPLE ROUSE CARD SCAN (HD closeup_rouzer.png)
    scene = 'ROUSE_SCAN';
    pose = 'card_scan';
    if (t < T_CARD_THUNDER) {
      activeCardScanIdx = 0; // SPADE 5 — KICK LOCUST
      cardScanLocalP = clamp01((t - T_CARD_KICK) / 0.5);
    } else if (t < T_CARD_MACH) {
      activeCardScanIdx = 1; // SPADE 6 — THUNDER DEER
      cardScanLocalP = clamp01((t - T_CARD_THUNDER) / 0.5);
    } else {
      activeCardScanIdx = 2; // SPADE 9 — MACH JAGUAR
      cardScanLocalP = clamp01((t - T_CARD_MACH) / 0.5);
    }
    backdropDarkness = 0.65;
  } else if (t < T_S3_END) {
    // SCENE 03 (2.30–3.00s): LIGHTNING SONIC ACTIVATION (HD closeup_helmet.png + Brief Cut-in)
    scene = 'ACTIVATION';
    activationProgress = clamp01((t - T_S2_END) / (T_S3_END - T_S2_END));
    cutinBannerProgress = activationProgress;
    backdropDarkness = 0.72;
  } else if (t < T_S4_END) {
    // SCENE 04 (3.00–4.00s): TRIPLE CARD MANIFESTATION
    scene = 'MANIFEST';
    const p = clamp01((t - T_S3_END) / (T_S4_END - T_S3_END));
    pose = p < 0.42 ? 'triple_cards' : p < 0.72 ? 'charge_a' : 'charge_b';
    heroX = BLADE_START_X;
    heroBottom = GROUND_BOTTOM;
    heroScale = 1.02;

    // Three-quarter perspective framing showing Blade AND all 3 spatial cards!
    camFocusX = lerp(38, 46, easeOutCubic(p));
    camFocusY = lerp(58, 53, easeOutCubic(p));
    camZoom = lerp(1.16, 1.04, easeOutCubic(p));
    camTiltDeg = lerp(-1.8, -0.8, p);

    backdropDarkness = 0.48;
    spotlightAlpha = 0.55;
    lightningMode = 'CHARGE';
    lightningIntensity = lerp(0.45, 0.9, p);
    cardsVisible = true;
    cardsAppear = easeOutCubic(Math.min(1, p * 1.45));
  } else if (t < T_S5_END) {
    // SCENE 05 (4.00–5.00s): MACH ACCELERATION
    scene = 'MACH_DASH';
    const p = clamp01((t - T_S4_END) / (T_S5_END - T_S4_END));
    if (p < 0.28) {
      pose = 'crouch';
      heroX = BLADE_START_X;
      heroBottom = GROUND_BOTTOM;
      heroScale = 1.04;
      lightningMode = 'CHARGE';
      lightningIntensity = 0.95;
      speedLinesAlpha = 0.18;
    } else {
      pose = 'dash';
      const dp = clamp01((p - 0.28) / 0.72);
      heroX = lerp(BLADE_START_X, 37, easeInQuad(dp));
      heroBottom = GROUND_BOTTOM + Math.sin(dp * Math.PI) * 1.5;
      heroScale = 1.04;
      lightningMode = 'DASH';
      lightningIntensity = 0.95;
      speedLinesAlpha = lerp(0.25, 0.85, dp);
      afterimageCount = 3;
    }

    camFocusX = lerp(34, 46, easeInOutCubic(p));
    camFocusY = 56;
    camZoom = lerp(1.12, 1.2, easeOutQuad(p));
    camTiltDeg = lerp(-0.8, 1.4, p);
    backdropDarkness = 0.52;
    cardsVisible = true;
    cardsAppear = 1;
    floorParallaxPct = easeInQuad(p) * 18;
  } else if (t < T_S6_END) {
    // SCENE 06 (5.00–6.30s): AERIAL CARD PASS (Slow-Mo Curve Through 3 Rouse Cards!)
    scene = 'AERIAL_PASS';
    const p = clamp01((t - T_S5_END) / (T_S6_END - T_S5_END));

    // Sequential card pass reactions
    cardPassProgress[0] = clamp01((t - T_PASS_KICK) / 0.55);
    cardPassProgress[1] = clamp01((t - T_PASS_THUNDER) / 0.55);
    cardPassProgress[2] = clamp01((t - T_PASS_MACH) / 0.55);

    // Smooth curved ascent passing through ♠5 (43,29) -> ♠6 (55,39) -> ♠9 (66,47)
    if (p < 0.24) {
      pose = 'jump';
    } else if (p < 0.52) {
      pose = 'air_tuck';
    } else if (p < 0.76) {
      pose = 'air_prep';
    } else {
      // Smooth transition into dedicated HD flying Rider Kick illustration!
      pose = 'kick_start';
      useCloseupKick = true;
    }

    // Subtle slow-motion feel near middle Thunder/Mach cards
    const arcT = easeInOutCubic(p);
    heroX = lerp(37, 65, arcT);
    heroBottom = lerp(GROUND_BOTTOM + 2, 48, easeOutQuad(Math.min(1, p * 1.15)));
    heroScale = lerp(1.04, 1.15, p);

    // Dramatic low-angle ascent tracking!
    camFocusX = lerp(46, 59, easeOutQuad(p));
    camFocusY = lerp(56, 44, easeOutCubic(p));
    camZoom = lerp(1.18, 1.24, p);
    camTiltDeg = lerp(-2.2, 2.0, easeInOutCubic(p));

    backdropDarkness = 0.56;
    floorParallaxPct = lerp(18, 30, easeOutQuad(p));
    lightningMode = p > 0.7 ? 'KICK' : 'AERIAL';
    lightningIntensity = lerp(0.65, 1.0, p);
    speedLinesAlpha = p > 0.7 ? 0.85 : 0.45;
    afterimageCount = p > 0.72 ? 3 : 2;
    cardsVisible = true;
    cardsAppear = 1;
  } else if (t < T_S7_END) {
    // SCENE 07 (6.30–7.00s): LIGHTNING SONIC IMPACT (Freeze + Spade Lightning Emblem!)
    scene = 'IMPACT';
    const isBeforeImpact = t < T_IMPACT_AT;
    const isFreeze = t >= T_IMPACT_AT && t < T_FREEZE_END;

    if (isBeforeImpact) {
      const p = clamp01((t - T_S6_END) / (T_IMPACT_AT - T_S6_END));
      pose = 'kick_mid';
      useCloseupKick = true;
      heroX = lerp(65, ENEMY_WORLD_X - 9, easeInCubic(p));
      heroBottom = lerp(48, 22, easeInCubic(p));
      heroScale = lerp(1.15, 1.2, p);

      camFocusX = lerp(59, ENEMY_WORLD_X - 6, easeOutQuad(p));
      camFocusY = lerp(44, 62, easeOutQuad(p));
      camZoom = lerp(1.24, 1.38, easeInQuad(p));
      camTiltDeg = lerp(2.0, 3.2, p);

      backdropDarkness = 0.6;
      floorParallaxPct = lerp(30, 0, easeInQuad(p));
      lightningMode = 'KICK';
      lightningIntensity = 1.0;
      speedLinesAlpha = 0.92;
      afterimageCount = 3;
      cardsVisible = true;
      cardsAppear = 1;
      cardPassProgress[0] = 1;
      cardPassProgress[1] = 1;
      cardPassProgress[2] = 1;
    } else {
      // Exact 130ms cinematic impact freeze -> crisp follow-through!
      const ip = clamp01((t - T_IMPACT_AT) / (T_S7_END - T_IMPACT_AT));
      pose = isFreeze ? 'kick_impact' : 'kick_impact';
      useCloseupKick = isFreeze;
      heroX = isFreeze ? ENEMY_WORLD_X - 8 : lerp(ENEMY_WORLD_X - 8, ENEMY_WORLD_X - 4, ip);
      heroBottom = isFreeze ? 21 : lerp(21, 20, ip);
      heroScale = isFreeze ? 1.24 : 1.18;

      camFocusX = ENEMY_WORLD_X - 4;
      camFocusY = 63;
      camZoom = isFreeze ? 1.46 : lerp(1.46, 1.3, easeOutQuad(ip));
      camTiltDeg = isFreeze ? 2.6 : lerp(2.6, 0.8, ip);

      const shakeMag = isFreeze ? 9.5 : Math.max(0, (1 - ip) * 6.5);
      shakeX = Math.sin(t * 210) * shakeMag;
      shakeY = Math.cos(t * 190) * shakeMag * 0.65;

      backdropDarkness = 0.62;
      lightningMode = 'IMPACT_BG';
      lightningIntensity = 1.0;
      speedLinesAlpha = Math.max(0, (1 - ip) * 0.7);
      enemyHit = true;
      enemyPushPx = lerp(6, 22, easeOutCubic(ip));
      spadeEmblemVisible = true;
      spadeEmblemProgress = ip * 0.78;
      impactFlashAlpha = ip < 0.24 ? lerp(0.92, 0.18, ip / 0.24) : 0;
    }
  } else {
    // SCENE 08 (7.00–8.50s): HERO LANDING -> FINAL STANDING POSE -> CAMERA RESET
    scene = 'LANDING';
    const p = clamp01((t - T_S7_END) / (T_TOTAL - T_S7_END));
    const standing = t >= T_STAND_AT;

    if (!standing) {
      const lp = clamp01((t - T_S7_END) / (T_STAND_AT - T_S7_END));
      pose = 'landing';
      heroX = lerp(ENEMY_WORLD_X - 18, BLADE_LAND_X, easeOutCubic(Math.min(1, lp * 1.35)));
      heroBottom = GROUND_BOTTOM;
      heroScale = 1.08;
      landingShockwaveProgress = clamp01(lp * 1.4);
      lightningMode = 'LAND_FADE';
      lightningIntensity = lerp(0.85, 0.35, lp);
      spadeEmblemVisible = lp < 0.38;
      spadeEmblemProgress = 0.78 + lp * 0.55;
      enemyHit = lp < 0.25;
      enemyPushPx = 22;
      enemyDefeated = allowEnemyDefeat && lp > 0.22;

      camFocusX = lerp(ENEMY_WORLD_X - 12, 34, easeOutCubic(lp));
      camFocusY = lerp(63, 61, lp);
      camZoom = lerp(1.3, 1.18, easeOutCubic(lp));
      camTiltDeg = lerp(-1.8, -0.6, lp);
      backdropDarkness = lerp(0.54, 0.28, lp);
    } else {
      const sp = clamp01((t - T_STAND_AT) / (T_TOTAL - T_STAND_AT));
      pose = 'finish';
      heroX = lerp(BLADE_LAND_X, BLADE_FINISH_X, easeOutCubic(Math.min(1, sp * 1.4)));
      heroBottom = GROUND_BOTTOM;
      heroScale = lerp(1.06, 1.02, sp);
      lightningMode = 'LAND_FADE';
      lightningIntensity = Math.max(0, 0.35 * (1 - sp * 1.5));
      enemyDefeated = allowEnemyDefeat;
      enemyPushPx = 22;

      // Smoothly restore original neutral battlefield camera!
      camFocusX = lerp(34, 50, easeInOutCubic(sp));
      camFocusY = lerp(61, 52, easeInOutCubic(sp));
      camZoom = lerp(1.18, 1.0, easeInOutCubic(sp));
      camTiltDeg = lerp(-0.6, 0, easeInOutCubic(sp));
      backdropDarkness = lerp(0.28, 0.0, easeInOutCubic(sp));
    }
  }

  return {
    tSec: t,
    scene,
    pose,
    useCloseupKick,
    heroX,
    heroBottom,
    heroScale,
    heroOpacity,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    backdropDarkness,
    spotlightAlpha,
    floorParallaxPct,
    lightningMode,
    lightningIntensity,
    speedLinesAlpha,
    afterimageCount,
    cardsVisible,
    cardsAppear,
    cardPassProgress,
    enemyHit,
    enemyPushPx,
    enemyDefeated,
    spadeEmblemVisible,
    spadeEmblemProgress,
    impactFlashAlpha,
    landingShockwaveProgress,
    activeCardScanIdx,
    cardScanLocalP,
    activationProgress,
    cutinBannerProgress,
  };
}

export const BladeUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  skillName,
  speedMultiplier = 1,
  targetEnemies,
  showExplosionInCutscene = true,
  allowAudio = true,
  onComplete,
}) => {
  const isFinal = formMode === 'FINAL';
  const scale = speedMultiplier >= 2 ? 0.65 : 1;

  const [assetsReady, setAssetsReady] = useState(isFinal);
  const [frame, setFrame] = useState<BladeFrameState>(() =>
    computeBladeFrame(0, showExplosionInCutscene)
  );
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const impactTriggeredRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    cancelSpeech();
    onCompleteRef.current();
  };

  // Preload all 20 HD finisher & close-up PNG assets before starting timeline
  useEffect(() => {
    if (isFinal) {
      setAssetsReady(true);
      return;
    }
    let active = true;
    const safetyTimer = window.setTimeout(() => {
      if (active) setAssetsReady(true);
    }, 1500);
    const cardPreloads = ROUSE_CARDS.map(
      (c) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = c.imageUrl;
        })
    );
    Promise.all([preloadBladeFinisherAssets(), ...cardPreloads]).then(() => {
      if (!active) return;
      window.clearTimeout(safetyTimer);
      setAssetsReady(true);
    });
    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
    };
  }, [isFinal]);

  // Continuous 60 FPS time-based animation timeline
  useEffect(() => {
    if (!assetsReady) return;
    completedRef.current = false;
    impactTriggeredRef.current = false;

    const audioEnabled = () =>
      allowAudio &&
      !audioMutedRef.current &&
      soundFx.getEffectiveVolume('ultimate') > 0.001;

    const playCue = (fn: () => void) => {
      if (audioEnabled()) fn();
    };

    const fired = {
      prep: false,
      kickCard: false,
      thunderCard: false,
      machCard: false,
      activation: false,
      manifest: false,
      machDash: false,
      passKick: false,
      passThunder: false,
      passMach: false,
      impact: false,
      landing: false,
    };

    const realDurationMs = BLADE_ULTIMATE_DURATION_MS * scale;
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedMs = now - startMs;
      const tSec = Math.min(T_TOTAL, (elapsedMs / realDurationMs) * T_TOTAL);

      // Synchronized audio & Rouse Card voice announcements
      if (!fired.prep && tSec >= 0) {
        fired.prep = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.kickCard && tSec >= T_CARD_KICK) {
        fired.kickCard = true;
        playCue(() => soundFx.tap());
        speakCue('Kick!', audioEnabled(), 1.25);
      }
      if (!fired.thunderCard && tSec >= T_CARD_THUNDER) {
        fired.thunderCard = true;
        playCue(() => soundFx.skill());
        speakCue('Thunder!', audioEnabled(), 1.22);
      }
      if (!fired.machCard && tSec >= T_CARD_MACH) {
        fired.machCard = true;
        playCue(() => soundFx.skill());
        speakCue('Mach!', audioEnabled(), 1.32);
      }
      if (!fired.activation && tSec >= T_S2_END) {
        fired.activation = true;
        playCue(() => soundFx.cutsceneCue('sparkle'));
        speakCue('Lightning Sonic!', audioEnabled(), 1.08);
      }
      if (!fired.manifest && tSec >= T_S3_END) {
        fired.manifest = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.machDash && tSec >= T_S4_END + 0.28) {
        fired.machDash = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.passKick && tSec >= T_PASS_KICK) {
        fired.passKick = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.passThunder && tSec >= T_PASS_THUNDER) {
        fired.passThunder = true;
        playCue(() => soundFx.hit());
      }
      if (!fired.passMach && tSec >= T_PASS_MACH) {
        fired.passMach = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.impact && tSec >= T_IMPACT_AT) {
        fired.impact = true;
        // Single impact damage trigger guard
        if (!impactTriggeredRef.current) {
          impactTriggeredRef.current = true;
          playCue(() => soundFx.explosion());
        }
      }
      if (!fired.landing && tSec >= T_S7_END) {
        fired.landing = true;
        playCue(() => soundFx.tap());
      }

      setFrame(computeBladeFrame(tSec, showExplosionInCutscene));

      if (tSec >= T_TOTAL) {
        finishOnce();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    tick();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      cancelSpeech();
    };
  }, [assetsReady, allowAudio, scale, showExplosionInCutscene]);

  const sceneIdx = SCENE_META.findIndex((s) => s.id === frame.scene);
  const worldCameraTransform = `translate(${frame.shakeX}px, ${frame.shakeY}px) scale(${frame.camZoom}) rotate(${frame.camTiltDeg}deg) translate(${50 - frame.camFocusX}%, ${50 - frame.camFocusY}%)`;

  const displayTitle = isFinal
    ? (skillName || 'ROYAL STRAIGHT FLUSH').trim().toUpperCase()
    : 'LIGHTNING SONIC!';

  const currentHeroSrc = frame.useCloseupKick
    ? BLADE_CLOSEUP_ASSETS.kick
    : BLADE_FINISHER_ASSETS[frame.pose];

  const activeScanCard =
    frame.activeCardScanIdx >= 0 ? ROUSE_CARDS[frame.activeCardScanIdx] : null;

  // Brief diagonal cut-in enter -> hold -> exit curve strictly inside Scene 03!
  const cutinX =
    frame.cutinBannerProgress < 0.2
      ? lerp(-120, 0, easeOutCubic(frame.cutinBannerProgress / 0.2))
      : frame.cutinBannerProgress > 0.78
        ? lerp(0, 130, easeInCubic((frame.cutinBannerProgress - 0.78) / 0.22))
        : 0;

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Lightning Sonic Ultimate`}
      className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#040917] select-none"
    >
      {/* Top Audio & SKIP Controls */}
      <div className="absolute top-2 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => {
                if (!prev) cancelSpeech();
                return !prev;
              });
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#071124]/90 hover:bg-[#112447] border border-sky-400/80 text-sky-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#071124]/90 hover:bg-[#112447] border border-cyan-300/80 text-sky-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Slim Top Cinematic Letterbox Header */}
      <div className="relative z-40 h-9 sm:h-11 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/92 border-b border-sky-400/65 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={BLADE_CREST_EMBLEM}
            alt="Blade Crest"
            className="w-5 h-5 object-contain shrink-0"
          />
          <span
            className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-sky-300 truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {SCENE_META[sceneIdx]?.label || 'BLADE · LIGHTNING SONIC'}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1">
          {SCENE_META.map((item, idx) => (
            <span
              key={item.id}
              className={`h-1.5 w-3.5 transition-all ${
                idx <= sceneIdx
                  ? 'bg-gradient-to-r from-blue-500 via-cyan-300 to-yellow-300 shadow-[0_0_6px_rgba(56,189,248,0.75)]'
                  : 'bg-white/15'
              }`}
            />
          ))}
        </div>
      </div>

      {/* MAIN VIEWPORT STAGE */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#040917]">
        {/* Preload spinner fallback (usually instant once cached) */}
        {!assetsReady && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#040917] text-sky-300 font-mono text-xs tracking-widest">
            LOADING ♠ BLAY ROUZER...
          </div>
        )}

        {/* =================================================================
            BATTLEFIELD WORLD LAYER (Scenes 01, 04, 05, 06, 07, 08)
           ================================================================= */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{
            transformOrigin: '50% 50%',
            transform: worldCameraTransform,
          }}
        >
          {/* Layer 1: Deep Navy Atmosphere & Electric Cyan Horizon */}
          <div
            className="absolute -inset-[65%] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 52% 56%, rgba(14,116,144,0.42) 0%, rgba(15,28,58,0.85) 38%, rgba(4,9,23,1) 76%)',
            }}
          />

          {/* Subtle Distant Spade Crest Watermark */}
          <img
            src={BLADE_CREST_EMBLEM}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[clamp(180px,30vw,340px)] h-auto opacity-[0.09]"
          />

          {/* Parallax Perspective Ground Plane */}
          <div
            className="absolute -left-[85%] -right-[85%] -bottom-[62%] h-[78%] pointer-events-none border-t-2 border-sky-400/75"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,30,64,0.96) 0%, rgba(6,13,30,0.99) 34%, rgba(3,7,18,1) 100%)',
              transform: `translateY(${frame.floorParallaxPct}%)`,
            }}
          >
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(56,189,248,0.34) 1px, transparent 1px), linear-gradient(0deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
                backgroundSize: '42px 24px',
              }}
            />
          </div>

          {/* Ambient Darkness & Blue Spotlight on Blade (Scene 01 -> 08) */}
          {frame.backdropDarkness > 0.01 && (
            <div
              className="pointer-events-none absolute -inset-[65%] bg-[#02050D] z-10"
              style={{ opacity: frame.backdropDarkness }}
            />
          )}
          {frame.spotlightAlpha > 0.01 && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2"
              style={{
                left: `${frame.heroX}%`,
                top: '-25%',
                width: '42%',
                height: '130%',
                background:
                  'radial-gradient(ellipse at 50% 62%, rgba(56,189,248,0.32) 0%, rgba(14,116,144,0.14) 38%, transparent 72%)',
                opacity: frame.spotlightAlpha,
              }}
            />
          )}

          {/* Layer 2: Ambient Electrical Particles */}
          <div className="absolute inset-0 pointer-events-none z-10">
            {AMBIENT_SPARKS.map((sp) => {
              const drift = Math.sin(frame.tSec * 2.8 + sp.phase) * 8;
              return (
                <span
                  key={sp.id}
                  className="absolute rounded-full"
                  style={{
                    left: `${sp.leftPct}%`,
                    bottom: `${sp.bottomPct}%`,
                    width: sp.size,
                    height: sp.size,
                    backgroundColor: sp.color,
                    boxShadow: `0 0 8px ${sp.color}`,
                    transform: `translateY(${drift}px)`,
                    opacity: 0.45 + 0.4 * Math.sin(frame.tSec * 6 + sp.phase),
                  }}
                />
              );
            })}
          </div>

          {/* Layer 7: Directional Cyan/Gold Speed Lines (Scenes 05, 06, 07) */}
          {frame.speedLinesAlpha > 0.02 && (
            <div
              className="pointer-events-none absolute inset-0 z-10 overflow-visible"
              style={{ opacity: frame.speedLinesAlpha }}
            >
              {SPEED_STREAKS.map((line) => {
                const slide = ((line.offset + frame.tSec * line.speed) % 1) * 140 - 30;
                return (
                  <div
                    key={line.id}
                    className="absolute h-[2px] sm:h-[3px]"
                    style={{
                      top: `${line.topPct}%`,
                      left: `${slide}%`,
                      width: `${line.widthPct}%`,
                      background: `linear-gradient(90deg, transparent 0%, ${line.color} 68%, transparent 100%)`,
                      opacity: line.opacity,
                      transform:
                        frame.scene === 'IMPACT' || frame.scene === 'AERIAL_PASS'
                          ? 'rotate(16deg)'
                          : 'rotate(0deg)',
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Layer 3: Translucent 3D Rouse Card Spatial Projections */}
          {!isFinal &&
            frame.cardsVisible &&
            ROUSE_CARDS.map((card, idx) => (
              <SpatialRouseCard
                key={card.rank}
                card={card}
                appear={frame.cardsAppear}
                passProgress={frame.cardPassProgress[idx]}
                timeSec={frame.tSec}
                index={idx}
              />
            ))}

          {/* Target Enemy(ies) */}
          <div
            className="absolute z-20 flex items-end justify-center gap-2 sm:gap-4"
            style={{
              left: `${ENEMY_WORLD_X}%`,
              bottom: `${ENEMY_WORLD_BOTTOM}%`,
              opacity: frame.enemyDefeated ? 0 : 1,
              transform: `translate(calc(-50% + ${frame.enemyPushPx}px), 0)`,
              transition: 'opacity 180ms ease-out',
            }}
          >
            {resolvedTargets.map((target, idx) => {
              const isPrimary = idx === 0;
              const monsterSize = isPrimary
                ? target.enemyDef?.isBoss
                  ? 162
                  : 138
                : 102;
              return (
                <div
                  key={`${target.name}-${idx}`}
                  className={`relative flex flex-col items-center ${
                    !isPrimary ? 'hidden sm:flex opacity-90' : ''
                  }`}
                >
                  <div className={frame.enemyHit ? 'animate-ult-monster-hit' : ''}>
                    {target.isRivalRider && target.charDef ? (
                      <PixelSprite
                        character={target.charDef}
                        mode="BATTLE"
                        anim={frame.enemyHit ? 'DAMAGE' : 'IDLE'}
                        size={monsterSize}
                        formMode={target.formMode || 'BASE'}
                        flipX
                      />
                    ) : (
                      <PixelSprite
                        enemy={target.enemyDef}
                        anim={frame.enemyHit ? 'DAMAGE' : 'IDLE'}
                        size={monsterSize}
                      />
                    )}
                  </div>
                  <div className="mt-1 px-2 py-0.5 bg-black/80 border border-sky-400/60 text-[9px] sm:text-[10px] font-mono font-bold text-sky-100 whitespace-nowrap max-w-[140px] truncate">
                    {target.name}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ground Landing Shockwave Ring (Scene 08) */}
          {frame.landingShockwaveProgress > 0.01 && frame.landingShockwaveProgress < 0.99 && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2"
              style={{
                left: `${frame.heroX}%`,
                bottom: `${GROUND_BOTTOM - 2}%`,
                width: `${lerp(40, 260, easeOutCubic(frame.landingShockwaveProgress))}px`,
                height: `${lerp(12, 48, easeOutCubic(frame.landingShockwaveProgress))}px`,
                borderRadius: '50%',
                border: '3px solid #38BDF8',
                boxShadow: '0 0 18px rgba(56,189,248,0.85), inset 0 0 12px rgba(250,204,21,0.45)',
                opacity: Math.max(0, 1 - frame.landingShockwaveProgress),
              }}
            />
          )}

          {/* Layer 6: Mach Afterimages (Sharp HD silhouettes trailing Blade!) */}
          {!isFinal &&
            frame.afterimageCount > 0 &&
            Array.from({ length: frame.afterimageCount }, (_, idx) => {
              const ghostFrame = computeBladeFrame(
                Math.max(0, frame.tSec - (idx + 1) * 0.055),
                showExplosionInCutscene
              );
              const ghostSrc = ghostFrame.useCloseupKick
                ? BLADE_CLOSEUP_ASSETS.kick
                : BLADE_FINISHER_ASSETS[ghostFrame.pose];
              return (
                <div
                  key={idx}
                  className="pointer-events-none absolute z-20 flex flex-col items-center"
                  style={{
                    left: `${ghostFrame.heroX}%`,
                    bottom: `${ghostFrame.heroBottom}%`,
                    transform: `translate(-50%, 0) scale(${ghostFrame.heroScale * 0.99})`,
                    opacity: 0.36 - idx * 0.1,
                    filter: 'brightness(1.45) drop-shadow(0 0 10px rgba(34,211,238,0.85))',
                  }}
                >
                  <img
                    src={ghostSrc}
                    alt=""
                    aria-hidden="true"
                    className="pixelated w-[clamp(140px,36dvh,255px)] h-[clamp(140px,36dvh,255px)] object-contain select-none"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              );
            })}

          {/* Layer 4 (Behind): Smooth Electric Arcs Behind Character */}
          {frame.lightningIntensity > 0.05 && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 flex items-center justify-center"
              style={{
                left: `${frame.heroX}%`,
                bottom: `${frame.heroBottom - 5}%`,
              }}
            >
              <BladeSmoothLightningCanvas
                mode={frame.lightningMode}
                timeSec={frame.tSec}
                intensity={frame.lightningIntensity}
                className="w-[clamp(220px,48dvh,360px)] h-auto"
              />
            </div>
          )}

          {/* Layer 5: KAMEN RIDER BLADE HD CHARACTER (Full Res, Smooth Filtering!) */}
          <div
            className="pointer-events-none absolute z-30 flex flex-col items-center"
            style={{
              left: `${frame.heroX}%`,
              bottom: `${frame.heroBottom}%`,
              transform: `translate(-50%, 0) scale(${frame.heroScale})`,
              opacity: frame.heroOpacity,
            }}
          >
            {isFinal ? (
              <PixelSprite
                character={character}
                mode="BATTLE"
                anim={
                  frame.scene === 'PREP' || frame.scene === 'MANIFEST'
                    ? 'SKILL'
                    : frame.scene === 'MACH_DASH'
                      ? 'DASH'
                      : frame.scene === 'AERIAL_PASS' || frame.scene === 'IMPACT'
                        ? 'FINISHER'
                        : 'VICTORY'
                }
                size={172}
                formMode="FINAL"
                customImageUrl={customImageUrl}
              />
            ) : (
              <img
                src={currentHeroSrc}
                alt="Kamen Rider Blade"
                className="pixelated w-[clamp(142px,36dvh,260px)] h-[clamp(142px,36dvh,260px)] object-contain select-none"
                style={{
                  imageRendering: 'pixelated',
                  transform: frame.useCloseupKick ? 'scale(0.92)' : undefined,
                  filter:
                    frame.scene === 'IMPACT' || frame.scene === 'AERIAL_PASS'
                      ? 'drop-shadow(0 0 12px rgba(56,189,248,0.65))'
                      : undefined,
                }}
              />
            )}

            {/* Ground Contact Shadow */}
            {(frame.scene === 'PREP' ||
              frame.scene === 'MANIFEST' ||
              frame.scene === 'MACH_DASH' ||
              frame.scene === 'LANDING') && (
              <div
                className="w-[46%] h-2.5 -mt-2.5 rounded-full bg-black/55 blur-[2px]"
              />
            )}
          </div>

          {/* Layer 9: Lightning-Forged Spade (♠) Energy Symbol at Impact Location! */}
          {frame.spadeEmblemVisible && (
            <div
              className="pointer-events-none absolute z-40 -translate-x-1/2 translate-y-1/2"
              style={{ left: `${ENEMY_WORLD_X}%`, bottom: `${ENEMY_WORLD_BOTTOM + 16}%` }}
            >
              <SpadeLightningEmblem
                progress={frame.spadeEmblemProgress}
                timeSec={frame.tSec}
              />
            </div>
          )}
        </div>

        {/* =================================================================
            SCENE 02: DEDICATED HD BLAY ROUZER TRIPLE CARD SCAN CLOSE-UP
           ================================================================= */}
        {!isFinal && frame.scene === 'ROUSE_SCAN' && activeScanCard && (
          <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#040B1F] via-[#0B1E42] to-[#040917]">
            {/* Ambient radial glow tinted by currently scanned card */}
            <div
              className="pointer-events-none absolute inset-0 transition-all duration-150"
              style={{
                background: `radial-gradient(circle at 52% 52%, ${activeScanCard.glow} 0%, rgba(4,12,30,0.4) 48%, rgba(2,6,18,0.96) 85%)`,
                opacity: 0.45 + Math.sin(frame.cardScanLocalP * Math.PI) * 0.4,
              }}
            />

            {/* HD Close-Up Illustration: Blade's Armored Hands & Blay Rouzer */}
            <div
              className="relative z-10 h-full flex items-center justify-center"
              style={{
                transform: `scale(${lerp(1.06, 1.18, easeOutCubic(frame.cardScanLocalP))}) translate(${Math.sin(frame.cardScanLocalP * Math.PI) * -6}px, ${activeScanCard.rank === '6' ? Math.sin(frame.tSec * 90) * 2.5 : 0}px)`,
                maskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
              }}
            >
              <img
                src={BLADE_CLOSEUP_ASSETS.rouzer}
                alt="Blay Rouzer Card Scan"
                className="pixelated h-full max-h-[600px] w-auto object-contain select-none"
                style={{
                  imageRendering: 'pixelated',
                  filter: `drop-shadow(0 0 22px ${activeScanCard.glow})`,
                }}
              />
            </div>

            {/* Animated Sweeping Card Entering the Blay Rouzer Slot */}
            <div
              className="pointer-events-none absolute z-20 flex flex-col items-center"
              style={{
                left: `${lerp(72, 46, easeOutCubic(Math.min(1, frame.cardScanLocalP * 1.25)))}%`,
                top: `${lerp(36, 52, easeOutCubic(Math.min(1, frame.cardScanLocalP * 1.25)))}%`,
                transform: 'translate(-50%, -50%) rotate(-18deg)',
                opacity:
                  frame.cardScanLocalP > 0.85
                    ? Math.max(0, (1 - frame.cardScanLocalP) / 0.15)
                    : 1,
              }}
            >
              <div
                className="relative w-[clamp(92px,14.5vw,154px)] aspect-[5/7] rounded-[8px] border-2 overflow-hidden"
                style={{
                  backgroundColor: '#0A1224',
                  borderColor: '#FFFFFF',
                  boxShadow: `0 0 32px ${activeScanCard.glow}, 0 0 60px ${activeScanCard.glow}`,
                }}
              >
                <img
                  src={activeScanCard.imageUrl}
                  alt={activeScanCard.name}
                  draggable={false}
                  className="w-full h-full object-fill select-none"
                  style={{
                    filter: `brightness(${lerp(1.02, 1.24, Math.sin(frame.cardScanLocalP * Math.PI))}) contrast(1.05)`,
                  }}
                />
                {/* Energy scan gloss sweep across card face */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(120deg, transparent ${lerp(-35, 95, frame.cardScanLocalP)}%, rgba(255,255,255,0.55) ${lerp(-15, 115, frame.cardScanLocalP)}%, transparent ${lerp(5, 135, frame.cardScanLocalP)}%)`,
                    mixBlendMode: 'screen',
                  }}
                />
              </div>
            </div>

            {/* Distinct Card Activation Energy Wave */}
            {frame.activeCardScanIdx === 0 && (
              // KICK: Sharp Golden Energy Pulse
              <div
                className="pointer-events-none absolute z-20 rounded-full border-4 border-yellow-300"
                style={{
                  width: `${lerp(60, 420, easeOutCubic(frame.cardScanLocalP))}px`,
                  height: `${lerp(60, 420, easeOutCubic(frame.cardScanLocalP))}px`,
                  opacity: Math.max(0, 1 - frame.cardScanLocalP),
                  boxShadow: '0 0 40px rgba(250,204,21,0.9)',
                }}
              />
            )}
            {frame.activeCardScanIdx === 1 && (
              // THUNDER: Powerful Electrical Discharge
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <BladeSmoothLightningCanvas
                  mode="IMPACT_BG"
                  timeSec={frame.tSec}
                  intensity={Math.max(0.2, 1 - frame.cardScanLocalP * 0.55)}
                  className="w-[min(85vw,520px)] h-auto"
                />
              </div>
            )}
            {frame.activeCardScanIdx === 2 && (
              // MACH: Fast Cyan Energy Streak Sweep
              <div
                className="pointer-events-none absolute inset-0 z-20 flex items-center"
                style={{
                  transform: `translateX(${lerp(-100, 110, easeOutCubic(frame.cardScanLocalP))}%) skewX(-22deg)`,
                }}
              >
                <div className="w-[55%] h-24 bg-gradient-to-r from-transparent via-cyan-300/80 to-white/95 shadow-[0_0_40px_#22D3EE]" />
              </div>
            )}

            {/* Clean Top-Left Card Sequence Indicator (3 Cards, synced!) */}
            <div className="absolute left-4 sm:left-8 top-4 z-30 flex items-center gap-2">
              {ROUSE_CARDS.map((c, idx) => (
                <div
                  key={c.rank}
                  className={`px-2.5 py-1 border text-[10px] sm:text-xs font-mono font-black tracking-wider transition-all ${
                    idx === frame.activeCardScanIdx
                      ? 'scale-110 bg-white text-[#040917] border-white shadow-[0_0_16px_rgba(255,255,255,0.85)]'
                      : idx < frame.activeCardScanIdx
                        ? 'bg-sky-900/90 text-cyan-200 border-cyan-400'
                        : 'bg-black/60 text-slate-400 border-slate-600'
                  }`}
                >
                  ♠{c.rank} {c.short}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================================================================
            SCENE 03: DEDICATED HD HELMET CLOSE-UP + BRIEF DIAGONAL CUT-IN
           ================================================================= */}
        {!isFinal && frame.scene === 'ACTIVATION' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#061433] via-[#030A1C] to-[#020612]">
            {/* Background Electric Halo */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.45) 0%, rgba(250,204,21,0.16) 36%, transparent 68%)',
              }}
            />

            {/* HD Helmet Close-Up Pushing Straight Toward Red Compound Eyes */}
            <div
              className="relative z-10 h-full flex items-center justify-center"
              style={{
                transform: `scale(${lerp(1.02, 1.24, easeInOutCubic(frame.activationProgress))})`,
                maskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 10%, black 90%, transparent 100%)',
              }}
            >
              <img
                src={BLADE_CLOSEUP_ASSETS.helmet}
                alt="Kamen Rider Blade Helmet"
                className="pixelated h-full max-h-[620px] w-auto object-contain select-none"
                style={{
                  imageRendering: 'pixelated',
                  filter: 'drop-shadow(0 0 28px rgba(56,189,248,0.55))',
                }}
              />

              {/* Moving Blue & Golden Electrical Reflections Across Silver Helmet */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ mixBlendMode: 'screen' }}
              >
                <div
                  className="absolute -inset-y-8 w-24 bg-gradient-to-r from-transparent via-cyan-300/75 to-yellow-200/65 -skew-x-[24deg]"
                  style={{
                    left: `${lerp(-35, 118, frame.activationProgress)}%`,
                  }}
                />
              </div>
            </div>

            {/* Brief Diagonal Skill Title Cut-In (Enters & Exits Before Scene 04!) */}
            <div
              className="pointer-events-none absolute left-1/2 top-[62%] w-[145%] z-30 -rotate-[12deg]"
              style={{
                transform: `translate(calc(-50% + ${cutinX}%), -50%)`,
              }}
            >
              <div
                className="py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_32px_rgba(56,189,248,0.9)] flex items-center justify-center"
                style={{
                  background:
                    'linear-gradient(90deg, #06132E 0%, #0369A1 30%, #22D3EE 66%, #FACC15 100%)',
                }}
              >
                <span
                  className="text-2xl sm:text-5xl md:text-6xl font-black italic tracking-[0.12em] text-white"
                  style={{
                    fontFamily: 'var(--font-display)',
                    WebkitTextStroke: '2px #050E24',
                    textShadow: '4px 4px 0 #040917',
                  }}
                >
                  {displayTitle}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Slim Bottom Cinematic Letterbox Footer */}
      <div className="relative z-40 h-9 sm:h-11 px-3 sm:px-6 bg-black/92 border-t border-sky-400/65 flex items-center justify-center shrink-0">
        <span
          className="text-xs sm:text-base md:text-lg font-black tracking-[0.2em] text-sky-300"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {frame.scene === 'ROUSE_SCAN' && activeScanCard
            ? `♠${activeScanCard.rank} · ${activeScanCard.name}`
            : frame.scene === 'LANDING'
              ? 'UNDEAD SEALED · ♠A'
              : `KAMEN RIDER ${character.name.toUpperCase()} · ACE FORM`}
        </span>
      </div>

      {/* Brief Sharp White-Blue Impact Flash */}
      {frame.impactFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[85] bg-sky-100"
          style={{ opacity: frame.impactFlashAlpha }}
        />
      )}
    </div>
  );
};

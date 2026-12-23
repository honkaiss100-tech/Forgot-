import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { HIBIKI_ANIM_SPRITES, HibikiAnimPose } from '../data/hibikiAnimSprites';
import {
  HIBIKI_FINISHER_SPRITES,
  HibikiFinisherPose,
} from '../data/hibikiFinisherSprites';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const HIBIKI_CREST_EMBLEM = '/assets/emblems/06_hibiki.png';

// Total cinematic duration: 9.0 seconds
export const HIBIKI_ULTIMATE_DURATION_MS = 9000;

export function getHibikiUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(HIBIKI_ULTIMATE_DURATION_MS * scale);
}

type HibikiVisualPose =
  | { source: 'FINISHER'; key: HibikiFinisherPose }
  | { source: 'ANIM'; key: HibikiAnimPose };

interface SpriteTipAnchors {
  left: [number, number] | null; // normalized 0..1 within sprite box
  right: [number, number] | null;
}

interface SpriteFrameEntry {
  width: number;
  height: number;
  bottomGapPx: number;
  matrix: string[][];
}

// =========================================================================
// RHYTHM-SYNCHRONIZED TAIKO BEAT SCORE (Central Timing System)
// =========================================================================
type TaikoPitch = 'DEEP' | 'LOW' | 'MID' | 'HIGH' | 'RIM';
interface TaikoBeatCue {
  timeMs: number;
  hand: 'LEFT' | 'RIGHT' | 'BOTH';
  pitch: TaikoPitch;
  intensity: number;
  pose: HibikiVisualPose;
  flame: boolean;
  shot?: 'OPEN' | 'FIRST' | 'A' | 'B' | 'C' | 'D' | 'FINAL';
}

const TAIKO_SCORE: TaikoBeatCue[] = [
  // Scene 01 — Awakening ceremonial strike
  {
    timeMs: 320,
    hand: 'BOTH',
    pitch: 'DEEP',
    intensity: 0.92,
    pose: { source: 'FINISHER', key: 'ACTIVATION' },
    flame: true,
    shot: 'OPEN',
  },

  // Scene 04 — First Taiko Rhythm (2.6–4.0s): Heavy, deliberate opening strikes
  {
    timeMs: 2680,
    hand: 'RIGHT',
    pitch: 'LOW',
    intensity: 1.0,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'FIRST',
  },
  {
    timeMs: 3040,
    hand: 'LEFT',
    pitch: 'MID',
    intensity: 0.92,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'FIRST',
  },
  {
    timeMs: 3400,
    hand: 'RIGHT',
    pitch: 'LOW',
    intensity: 1.06,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'FIRST',
  },
  {
    timeMs: 3740,
    hand: 'LEFT',
    pitch: 'RIM',
    intensity: 0.9,
    pose: { source: 'FINISHER', key: 'ATTACH' },
    flame: false,
    shot: 'FIRST',
  },

  // Scene 05 — Kaen Renda Rapid Rhythm (4.0–6.0s): Accelerating taiko crescendo
  // SHOT A (4.0–4.52s): Medium side shot
  {
    timeMs: 4040,
    hand: 'RIGHT',
    pitch: 'MID',
    intensity: 0.96,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'A',
  },
  {
    timeMs: 4230,
    hand: 'LEFT',
    pitch: 'LOW',
    intensity: 0.98,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'A',
  },
  {
    timeMs: 4410,
    hand: 'RIGHT',
    pitch: 'MID',
    intensity: 1.0,
    pose: { source: 'FINISHER', key: 'ATTACH' },
    flame: true,
    shot: 'A',
  },
  // SHOT B (4.52–5.02s): Controlled close-up on vibrating drum face
  {
    timeMs: 4570,
    hand: 'LEFT',
    pitch: 'HIGH',
    intensity: 1.02,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'B',
  },
  {
    timeMs: 4720,
    hand: 'RIGHT',
    pitch: 'MID',
    intensity: 1.05,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'B',
  },
  {
    timeMs: 4865,
    hand: 'LEFT',
    pitch: 'HIGH',
    intensity: 1.08,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'B',
  },
  // SHOT C (5.02–5.52s): Dynamic diagonal framing
  {
    timeMs: 5020,
    hand: 'RIGHT',
    pitch: 'LOW',
    intensity: 1.1,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'C',
  },
  {
    timeMs: 5155,
    hand: 'LEFT',
    pitch: 'MID',
    intensity: 1.12,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'C',
  },
  {
    timeMs: 5285,
    hand: 'RIGHT',
    pitch: 'HIGH',
    intensity: 1.14,
    pose: { source: 'FINISHER', key: 'SOUND_CHARGE' },
    flame: true,
    shot: 'C',
  },
  {
    timeMs: 5410,
    hand: 'LEFT',
    pitch: 'MID',
    intensity: 1.16,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'C',
  },
  // SHOT D (5.52–6.00s): Wider accumulation shot
  {
    timeMs: 5545,
    hand: 'RIGHT',
    pitch: 'LOW',
    intensity: 1.18,
    pose: { source: 'FINISHER', key: 'FIRST_STRIKE' },
    flame: true,
    shot: 'D',
  },
  {
    timeMs: 5670,
    hand: 'LEFT',
    pitch: 'HIGH',
    intensity: 1.2,
    pose: { source: 'FINISHER', key: 'KAENRENDA' },
    flame: true,
    shot: 'D',
  },
  {
    timeMs: 5785,
    hand: 'RIGHT',
    pitch: 'MID',
    intensity: 1.22,
    pose: { source: 'FINISHER', key: 'SOUND_CHARGE' },
    flame: true,
    shot: 'D',
  },
  {
    timeMs: 5895,
    hand: 'LEFT',
    pitch: 'HIGH',
    intensity: 1.24,
    pose: { source: 'FINISHER', key: 'ATTACH' },
    flame: true,
    shot: 'D',
  },
];

const FINAL_STRIKE_MS = 6880;
const FREEZE_START_MS = 6900;
const FREEZE_END_MS = 7000; // 100ms true impact freeze!

// =========================================================================
// MATH & EASING HELPERS
// =========================================================================
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 4);
}

// =========================================================================
// OFFSCREEN PIXEL SPRITE CACHE (Preserves Existing Assets 100% Intact)
// =========================================================================
const spriteCanvasCache = new Map<string, HTMLCanvasElement>();
const spriteTipCache = new Map<string, SpriteTipAnchors>();

function getSpriteFrame(pose: HibikiVisualPose): SpriteFrameEntry {
  return pose.source === 'FINISHER'
    ? HIBIKI_FINISHER_SPRITES[pose.key]
    : HIBIKI_ANIM_SPRITES[pose.key];
}

function getPoseCacheKey(pose: HibikiVisualPose): string {
  return `${pose.source}:${pose.key}`;
}

function getCachedSpriteCanvas(pose: HibikiVisualPose): HTMLCanvasElement {
  const key = getPoseCacheKey(pose);
  const existing = spriteCanvasCache.get(key);
  if (existing) return existing;

  const frame = getSpriteFrame(pose);
  const canvas = document.createElement('canvas');
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < frame.height; y++) {
      const row = frame.matrix[y];
      for (let x = 0; x < frame.width; x++) {
        const col = row[x];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  spriteCanvasCache.set(key, canvas);
  return canvas;
}

// Computes exact normalized flame-tip positions from the existing sprite matrices
// so flame trails attach directly to Hibiki's actual Ongekibou Rekka tips!
function getSpriteFlameTips(pose: HibikiVisualPose): SpriteTipAnchors {
  const key = getPoseCacheKey(pose);
  const cached = spriteTipCache.get(key);
  if (cached) return cached;

  const fallback: Record<string, SpriteTipAnchors> = {
    'FINISHER:ACTIVATION': { left: [0.21, 0.23], right: [0.92, 0.49] },
    'FINISHER:DEPLOY': { left: [0.08, 0.71], right: [0.89, 0.74] },
    'FINISHER:ATTACH': { left: [0.35, 0.68], right: [0.84, 0.39] },
    'FINISHER:FIRST_STRIKE': { left: [0.28, 0.26], right: [0.91, 0.30] },
    'FINISHER:KAENRENDA': { left: [0.19, 0.56], right: [0.64, 0.14] },
    'FINISHER:SOUND_CHARGE': { left: [0.26, 0.74], right: [0.76, 0.30] },
    'FINISHER:FINAL_BURST': { left: [0.26, 0.74], right: [0.76, 0.30] },
    'FINISHER:FINISH_POSE': { left: null, right: [0.75, 0.74] },
    'ANIM:HENSHIN': { left: [0.16, 0.22], right: [0.84, 0.24] },
    'ANIM:RUN': { left: [0.22, 0.48], right: [0.88, 0.40] },
    'ANIM:IDLE': { left: null, right: [0.75, 0.78] },
  };
  const result = fallback[key] ?? { left: null, right: null };
  spriteTipCache.set(key, result);
  return result;
}

// =========================================================================
// CAMERA & TIMELINE STATE
// =========================================================================
interface CameraState {
  scale: number;
  tx: number; // px offset (scene-relative)
  ty: number;
  rotDeg: number; // subtle diagonal framing (NOT fake 3D rotation!)
  horizonOffsetPct: number; // low-angle-inspired horizon shift
  darkness: number; // 0 = normal battlefield lighting, 1 = deep Oni night
  cutinBlend: number; // 0..1 Scene 02 framing
}

function computeCameraState(t: number, reducedMotion: boolean): CameraState {
  const m = reducedMotion ? 0.35 : 1;

  // Scene 01 — Awakening (0–800ms): smooth low-angle push-in on Hibiki
  if (t < 800) {
    const p = easeInOutCubic(t / 800);
    return {
      scale: lerp(1.0, 1.18, p),
      tx: lerp(0, 110, p) * m,
      ty: lerp(0, 18, p) * m,
      rotDeg: 0,
      horizonOffsetPct: lerp(0, 6, p) * m,
      darkness: lerp(0.18, 0.88, p),
      cutinBlend: 0,
    };
  }

  // Scene 02 — Cut-in (800–1500ms)
  if (t < 1500) {
    const p = (t - 800) / 700;
    const enter = easeOutCubic(Math.min(1, p / 0.24));
    const exit = p > 0.82 ? easeInOutCubic((p - 0.82) / 0.18) : 0;
    return {
      scale: 1.04,
      tx: 0,
      ty: 0,
      rotDeg: 0,
      horizonOffsetPct: 4 * m,
      darkness: 0.94,
      cutinBlend: enter * (1 - exit),
    };
  }

  // Scene 03 — Ongekiko Kaentsuzumi Deploy & Attach (1500–2600ms)
  // Smooth medium two-character framing showing Hibiki + Enemy + attached drum
  if (t < 2600) {
    const p = easeInOutCubic((t - 1500) / 1100);
    return {
      scale: lerp(1.12, 1.08, p),
      tx: lerp(64, -22, p) * m,
      ty: lerp(12, 6, p) * m,
      rotDeg: 0,
      horizonOffsetPct: lerp(5, 3, p) * m,
      darkness: 0.88,
      cutinBlend: 0,
    };
  }

  // Scene 04 — First Taiko Rhythm (2600–4000ms)
  // Low side-angle-inspired composition showing both fighters clearly
  if (t < 4000) {
    const p = easeInOutCubic((t - 2600) / 1400);
    return {
      scale: lerp(1.08, 1.14, p),
      tx: lerp(-22, -46, p) * m,
      ty: lerp(6, 16, p) * m,
      rotDeg: lerp(0, -1.2, p) * m,
      horizonOffsetPct: lerp(3, 6.5, p) * m,
      darkness: 0.9,
      cutinBlend: 0,
    };
  }

  // Scene 05 — Kaen Renda Rapid Rhythm (4000–6000ms): 4 rhythm-synced compositions
  if (t < 4520) {
    // SHOT A: Medium side shot showing Hibiki upper body & drumsticks
    const p = easeInOutCubic((t - 4000) / 280);
    return {
      scale: lerp(1.14, 1.24, p),
      tx: lerp(-46, 36, p) * m,
      ty: lerp(16, 18, p) * m,
      rotDeg: lerp(-1.2, 0.8, p) * m,
      horizonOffsetPct: lerp(6.5, 5, p) * m,
      darkness: 0.91,
      cutinBlend: 0,
    };
  }
  if (t < 5020) {
    // SHOT B: Controlled close-up on vibrating Ongekiko drum surface & impacts
    const p = easeInOutCubic((t - 4520) / 260);
    return {
      scale: lerp(1.24, 1.38, p),
      tx: lerp(36, -155, p) * m,
      ty: lerp(18, 22, p) * m,
      rotDeg: lerp(0.8, -0.6, p) * m,
      horizonOffsetPct: lerp(5, 4, p) * m,
      darkness: 0.92,
      cutinBlend: 0,
    };
  }
  if (t < 5520) {
    // SHOT C: Dynamic diagonal composition showing Hibiki, enemy, and expanding waves
    const p = easeInOutCubic((t - 5020) / 280);
    return {
      scale: lerp(1.38, 1.18, p),
      tx: lerp(-155, -18, p) * m,
      ty: lerp(22, 6, p) * m,
      rotDeg: lerp(-0.6, -2.6, p) * m,
      horizonOffsetPct: lerp(4, 3, p) * m,
      darkness: 0.94,
      cutinBlend: 0,
    };
  }
  if (t < 6000) {
    // SHOT D: Wider shot showing accumulating spiritual energy around enemy
    const p = easeInOutCubic((t - 5520) / 360);
    return {
      scale: lerp(1.18, 1.02, p),
      tx: lerp(-18, 0, p) * m,
      ty: lerp(6, 0, p) * m,
      rotDeg: lerp(-2.6, 0, p) * m,
      horizonOffsetPct: lerp(3, 1.5, p) * m,
      darkness: 0.95,
      cutinBlend: 0,
    };
  }

  // Scene 06 — Final Sacred Beat (6000–7000ms)
  // Low-angle hero anticipation -> tight push into double-drumstick contact freeze
  if (t < 6840) {
    const p = easeInOutCubic((t - 6000) / 840);
    return {
      scale: lerp(1.02, 1.28, p),
      tx: lerp(0, 74, p) * m,
      ty: lerp(0, 24, p) * m,
      rotDeg: lerp(0, 1.4, p) * m,
      horizonOffsetPct: lerp(1.5, 8.5, p) * m,
      darkness: lerp(0.95, 0.98, p),
      cutinBlend: 0,
    };
  }
  if (t < 7000) {
    // Slam & impact freeze
    const p = easeOutQuart((t - 6840) / 60);
    return {
      scale: lerp(1.28, 1.22, p),
      tx: lerp(74, -42, p) * m,
      ty: lerp(24, 12, p) * m,
      rotDeg: lerp(1.4, -1.6, p) * m,
      horizonOffsetPct: lerp(8.5, 3.5, p) * m,
      darkness: 0.98,
      cutinBlend: 0,
    };
  }

  // Scene 07 — Purifying Sound Explosion (7000–7800ms)
  if (t < 7800) {
    const p = easeOutCubic((t - 7000) / 800);
    return {
      scale: lerp(1.26, 1.0, p),
      tx: lerp(-34, 0, p) * m,
      ty: lerp(10, 0, p) * m,
      rotDeg: lerp(-1.2, 0, p) * m,
      horizonOffsetPct: lerp(3.5, 0, p) * m,
      darkness: lerp(0.95, 0.72, p),
      cutinBlend: 0,
    };
  }

  // Scene 08 — Oni Victory (7800–9000ms)
  // Calm pull-back & smooth restoration of normal battlefield lighting
  const p = easeInOutCubic((t - 7800) / 1200);
  return {
    scale: lerp(1.06, 1.0, p),
    tx: lerp(32, 0, p) * m,
    ty: lerp(6, 0, p) * m,
    rotDeg: 0,
    horizonOffsetPct: 0,
    darkness: lerp(0.72, 0.0, p),
    cutinBlend: 0,
  };
}

// =========================================================================
// PARTICLE & VFX POOL STRUCTURES (60 FPS Canvas Simulation)
// =========================================================================
interface SoundWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  lineWidth: number;
  color: string;
  secondaryColor?: string;
  ellipseY: number;
  angle: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glow: boolean;
  layer: 'BG' | 'FG';
}

interface FlameArcTrail {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
  thickness: number;
  color: string;
}

interface BrushArcStroke {
  cx: number;
  cy: number;
  radius: number;
  startAngle: number;
  sweepAngle: number;
  thickness: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ImpactBurstFlash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  scale: number;
}

// Deterministic ambient ember seeds (no harsh random popping)
const AMBIENT_EMBERS = Array.from({ length: 34 }, (_, i) => ({
  seedX: ((i * 29.7 + 7) % 94 + 3) / 100,
  speed: 0.06 + (i % 7) * 0.024,
  phase: (i * 0.37) % 1,
  size: i % 4 === 0 ? 3.2 : i % 2 === 0 ? 2.1 : 1.5,
  driftAmp: 0.012 + (i % 5) * 0.005,
  driftFreq: 1.4 + (i % 4) * 0.6,
  isGold: i % 5 === 0,
  isPurple: i % 3 === 0,
  isForeground: i % 4 === 0,
}));

// Deterministic pixel spark seeds for the signature Phase 1 CHARGE screen
const CHARGE_PIXEL_PARTICLES = Array.from({ length: 24 }, (_, i) => ({
  leftPct: ((i * 19.3 + 4) % 92) + 4,
  bottomPct: ((i * 13.7 + 6) % 42) + 6,
  size: i % 5 === 0 ? 5 : i % 3 === 0 ? 4 : 3,
  delaySec: ((i * 0.17) % 1.4).toFixed(2),
  durationSec: (1.05 + (i % 4) * 0.24).toFixed(2),
  color:
    i % 4 === 0
      ? '#FDE047'
      : i % 4 === 1
        ? '#F97316'
        : i % 4 === 2
          ? '#EF4444'
          : '#A855F7',
}));

// =========================================================================
// PHYSICAL 3D-INSPIRED ONGEKIKO KAENTSUZUMI DRUM RENDERER
// (Perspective cylinder thickness, lacquered wood shell, shirabe tension cords,
// obsidian drum hide, glowing golden Mitsudomoe Oni emblem!)
// =========================================================================
function drawOngekikoDrum(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  perspectiveX: number, // 0.65..1.0 horizontal foreshortening
  thickness: number, // visible cylinder depth extending backward (toward enemy)
  hitSquash: number, // 0..1 deflection on strike
  energyCharge: number, // 0..1 rising spiritual glow
  alpha: number,
  emblemImg: HTMLImageElement | null,
  timeSec: number
) {
  if (alpha <= 0.01 || radius <= 2) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  const rx = Math.max(4, radius * perspectiveX * (1 + hitSquash * 0.07));
  const ry = Math.max(4, radius * (1 - hitSquash * 0.05));
  const depthX = thickness * (1 - hitSquash * 0.25);

  // Subtle ambient Oni resonance halo behind drum
  const auraR = radius * (1.45 + energyCharge * 0.65 + hitSquash * 0.3);
  const aura = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, auraR);
  aura.addColorStop(0, `rgba(251, 191, 36, ${0.22 + energyCharge * 0.42 + hitSquash * 0.28})`);
  aura.addColorStop(0.45, `rgba(147, 51, 234, ${0.2 + energyCharge * 0.3})`);
  aura.addColorStop(0.78, `rgba(185, 28, 28, ${0.1 + energyCharge * 0.14})`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // ---- 1) Physical Rear Shell Body (Visible Thickness) ----
  const bodyGrad = ctx.createLinearGradient(cx, cy - ry, cx + depthX, cy + ry);
  bodyGrad.addColorStop(0, '#450A0A');
  bodyGrad.addColorStop(0.28, '#991B1B');
  bodyGrad.addColorStop(0.55, '#DC2626');
  bodyGrad.addColorStop(0.82, '#581C87');
  bodyGrad.addColorStop(1, '#1A0826');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(cx + depthX, cy, rx * 0.96, ry * 0.96, 0, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(cx, cy + ry);
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#18050D';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Golden shirabe tension cords criss-crossing the drum shell
  ctx.save();
  ctx.strokeStyle = energyCharge > 0.55 ? '#FDE047' : '#D97706';
  ctx.lineWidth = Math.max(1.1, radius * 0.042);
  ctx.globalAlpha = clamp01(alpha * (0.78 + energyCharge * 0.22));
  const cordCount = 7;
  for (let i = 0; i <= cordCount; i++) {
    const u = i / cordCount;
    const ang = lerp(-Math.PI * 0.46, Math.PI * 0.46, u);
    const fx = cx + Math.cos(ang) * rx * 0.98;
    const fy = cy + Math.sin(ang) * ry * 0.98;
    const angNext = lerp(-Math.PI * 0.46, Math.PI * 0.46, Math.min(1, u + 0.14));
    const bx = cx + depthX + Math.cos(angNext) * rx * 0.94;
    const by = cy + Math.sin(angNext) * ry * 0.94;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.restore();

  // ---- 2) Outer Lacquered Metallic Rim ----
  const rimGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  rimGrad.addColorStop(0, '#F59E0B');
  rimGrad.addColorStop(0.28, '#991B1B');
  rimGrad.addColorStop(0.55, '#DC2626');
  rimGrad.addColorStop(0.85, '#4C1D95');
  rimGrad.addColorStop(1, '#F59E0B');

  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#120618';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Glowing rim edge ring
  ctx.strokeStyle =
    hitSquash > 0.25
      ? '#FFFFFF'
      : `rgba(253, 224, 71, ${0.42 + energyCharge * 0.52})`;
  ctx.lineWidth = Math.max(1.4, 2.2 * (1 + hitSquash * 0.6));
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Metallic perimeter studs (byou rivets)
  const studCount = 12;
  for (let i = 0; i < studCount; i++) {
    const a = (i / studCount) * Math.PI * 2;
    const sx = cx + Math.cos(a) * rx * 0.89;
    const sy = cy + Math.sin(a) * ry * 0.89;
    ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#CBD5E1';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.2, radius * 0.042), 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- 3) Stretched Drum Hide Face (Recessed Obsidian-Violet Shading) ----
  const faceRx = rx * 0.78;
  const faceRy = ry * 0.78;
  const faceGrad = ctx.createRadialGradient(
    cx - faceRx * 0.18,
    cy - faceRy * 0.2,
    faceRy * 0.08,
    cx,
    cy,
    faceRy * 1.08
  );
  if (hitSquash > 0.35) {
    faceGrad.addColorStop(0, '#FFFBEB');
    faceGrad.addColorStop(0.45, '#F97316');
    faceGrad.addColorStop(0.85, '#581C87');
    faceGrad.addColorStop(1, '#1A0826');
  } else {
    faceGrad.addColorStop(0, energyCharge > 0.55 ? '#6D28D9' : '#31124B');
    faceGrad.addColorStop(0.55, '#190A2B');
    faceGrad.addColorStop(1, '#090312');
  }
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, faceRx, faceRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner engraved gold circle
  ctx.strokeStyle = `rgba(250, 204, 21, ${0.48 + energyCharge * 0.48})`;
  ctx.lineWidth = Math.max(1, radius * 0.032);
  ctx.beginPath();
  ctx.ellipse(cx, cy, faceRx * 0.86, faceRy * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();

  // ---- 4) Rotating Mitsudomoe / Oni Crest on Drum Surface ----
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(perspectiveX, 1);
  ctx.rotate(timeSec * (0.45 + energyCharge * 3.4));

  const mR = radius * 0.56;
  if (emblemImg && emblemImg.complete && emblemImg.naturalWidth > 0) {
    // Draw authentic Hibiki emblem integrated into drum skin
    ctx.globalAlpha = clamp01(alpha * (0.62 + energyCharge * 0.38));
    ctx.drawImage(emblemImg, -mR, -mR, mR * 2, mR * 2);
    ctx.globalAlpha = clamp01(alpha);
  }

  // Crisp golden Mitsudomoe resonance commas over drum skin
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.fillStyle =
      hitSquash > 0.3 ? '#FFFFFF' : energyCharge > 0.5 ? '#FDE047' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, -mR * 0.42, mR * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hitSquash > 0.3 ? '#FEF08A' : '#F97316';
    ctx.lineWidth = Math.max(1.5, mR * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, mR * 0.42, -Math.PI * 0.5, -Math.PI * 0.08);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Concentric surface ripple ring when freshly struck
  if (hitSquash > 0.06) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${hitSquash * 0.9})`;
    ctx.lineWidth = Math.max(1.5, 3 * hitSquash);
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      faceRx * (0.3 + (1 - hitSquash) * 0.72),
      faceRy * (0.3 + (1 - hitSquash) * 0.72),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// =========================================================================
// MAIN REMASTERED COMPONENT
// =========================================================================
export const HibikiUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  skillName,
  speedMultiplier = 1,
  targetEnemies,
  allowAudio = true,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRigRef = useRef<HTMLDivElement | null>(null);
  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const enemyWrapRef = useRef<HTMLDivElement | null>(null);
  const flashOverlayRef = useRef<HTMLDivElement | null>(null);
  const horizonLayerRef = useRef<HTMLDivElement | null>(null);
  const parallaxMidRef = useRef<HTMLDivElement | null>(null);
  const heroShadowRef = useRef<HTMLDivElement | null>(null);

  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const [finalFormAnim, setFinalFormAnim] = useState<'IDLE' | 'RUN' | 'SKILL' | 'SLASH' | 'FINISHER' | 'VICTORY'>('SKILL');
  const [enemyAnim, setEnemyAnim] = useState<'IDLE' | 'DAMAGE'>('IDLE');
  const [uiPhase, setUiPhase] = useState<'CHARGE' | 'CUTIN' | 'ACTION'>('CHARGE');

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isFinal = formMode === 'FINAL';
  const speedScale = speedMultiplier >= 2 ? 0.62 : 1;
  const accentPrimary = isFinal ? '#FACC15' : '#DC2626';
  const accentSecondary = isFinal ? '#EF4444' : '#A855F7';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const primaryMonsterSize = resolvedTargets[0]?.enemyDef?.isBoss ? 166 : 140;

  const slashTitle = useMemo(() => {
    if (!isFinal) {
      return { top: 'ONGEKIDA:', main: 'KAENRENDA!' };
    }
    const clean = (skillName || 'KISHIN KAKUSEI').trim().toUpperCase();
    const parts = clean.split(/[:\-–\s]+/).filter(Boolean);
    if (parts.length >= 2) {
      return {
        top: `${parts[0]}:`,
        main: `${parts.slice(1).join(' ')}!`,
      };
    }
    return { top: 'ARMED HIBIKI:', main: `${clean}!` };
  }, [isFinal, skillName]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundFx.stopHibikiAudio(180);
    onCompleteRef.current();
  };

  // Respect prefers-reduced-motion
  const reducedMotionRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    completedRef.current = false;
    setUiPhase('CHARGE');
    setEnemyAnim('IDLE');
    setFinalFormAnim('SKILL');

    // Preload real Hibiki Oni emblem
    const emblemImg = new Image();
    emblemImg.src = HIBIKI_CREST_EMBLEM;

    // Pre-warm all existing Hibiki sprite canvases (0 runtime decode lag!)
    const allPoses: HibikiVisualPose[] = [
      { source: 'FINISHER', key: 'ACTIVATION' },
      { source: 'FINISHER', key: 'DEPLOY' },
      { source: 'FINISHER', key: 'ATTACH' },
      { source: 'FINISHER', key: 'FIRST_STRIKE' },
      { source: 'FINISHER', key: 'KAENRENDA' },
      { source: 'FINISHER', key: 'SOUND_CHARGE' },
      { source: 'FINISHER', key: 'FINAL_BURST' },
      { source: 'FINISHER', key: 'FINISH_POSE' },
      { source: 'ANIM', key: 'RUN' },
      { source: 'ANIM', key: 'HENSHIN' },
      { source: 'ANIM', key: 'IDLE' },
    ];
    allPoses.forEach((p) => getCachedSpriteCanvas(p));

    // Audio cue helper honoring mute + master volume + allowAudio
    const playCue = (fn: () => void) => {
      if (
        allowAudio &&
        !audioMutedRef.current &&
        soundFx.getEffectiveVolume('ultimate') > 0.001
      ) {
        fn();
      }
    };

    // Canvas helper with clean DPR clamping (performance + sharpness on mobile/desktop)
    let vw = 1280;
    let vh = 720;
    const syncCanvasSizes = () => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      vw = Math.max(320, Math.round(rect.width));
      vh = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      [bgCanvasRef.current, fxCanvasRef.current].forEach((cvs) => {
        if (!cvs) return;
        if (cvs.width !== Math.round(vw * dpr) || cvs.height !== Math.round(vh * dpr)) {
          cvs.width = Math.round(vw * dpr);
          cvs.height = Math.round(vh * dpr);
        }
        const c = cvs.getContext('2d');
        if (c) {
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      });
    };
    syncCanvasSizes();
    window.addEventListener('resize', syncCanvasSizes);

    // Draw crisp native-pixel pose into hero canvas (never blurred!)
    let currentPoseKey = '';
    const heroCanvasSize = 240;
    const renderHeroPose = (pose: HibikiVisualPose) => {
      const key = getPoseCacheKey(pose);
      if (key === currentPoseKey) return;
      currentPoseKey = key;
      const cvs = heroCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;

      const frame = getSpriteFrame(pose);
      const src = getCachedSpriteCanvas(pose);
      ctx.clearRect(0, 0, heroCanvasSize, heroCanvasSize);
      ctx.imageSmoothingEnabled = false;

      // Uniform 64px vertical reference grid preserves natural proportions across all poses
      const unitScale = (heroCanvasSize * 0.8) / 64;
      let drawW = Math.round(frame.width * unitScale);
      let drawH = Math.round(frame.height * unitScale);
      if (drawW > heroCanvasSize * 0.96) {
        const shrink = (heroCanvasSize * 0.96) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const drawX = Math.round((heroCanvasSize - drawW) / 2);
      const groundY = Math.round(heroCanvasSize * 0.95);
      const gapOffset = Math.round(frame.bottomGapPx * unitScale);
      const drawY = Math.max(2, groundY - drawH - gapOffset);
      ctx.drawImage(src, 0, 0, frame.width, frame.height, drawX, drawY, drawW, drawH);
    };

    // Mutable high-frequency animation state (zero React re-renders per frame!)
    let t = 0;
    let lastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;
    let firedOnsaOpen = false;
    let firedDeploySound = false;
    let firedAttachSound = false;
    let firedRisingCall = false;
    let firedFinalBurst = false;
    let firedVictoryChime = false;
    let nextBeatIdx = 0;
    let currentPose: HibikiVisualPose = { source: 'FINISHER', key: 'ACTIVATION' };
    let lastUiPhase: 'CHARGE' | 'CUTIN' | 'ACTION' = 'CHARGE';
    let lastEnemyStruckFlag = false;
    let lastFinalAnim = 'SKILL';

    // Physical FX simulation pools
    let drumHitSquash = 0;
    let cameraImpulseX = 0;
    let cameraImpulseY = 0;
    let enemyRecoilX = 0;
    let enemyRecoilY = 0;
    let flashAlpha = 0;
    const soundWaves: SoundWave[] = [];
    const sparkParticles: EmberParticle[] = [];
    const flameArcs: FlameArcTrail[] = [];
    const brushArcs: BrushArcStroke[] = [];
    const impactFlashes: ImpactBurstFlash[] = [];

    const spawnSoundWave = (
      x: number,
      y: number,
      maxR: number,
      color: string,
      lineWidth: number,
      maxLife: number,
      ellipseY = 0.92,
      secondaryColor?: string
    ) => {
      soundWaves.push({
        x,
        y,
        radius: Math.max(8, maxR * 0.08),
        maxRadius: maxR,
        life: 0,
        maxLife,
        lineWidth,
        color,
        secondaryColor,
        ellipseY,
        angle: -0.06 + (Math.random() - 0.5) * 0.14,
      });
    };

    const spawnStrikeSparks = (x: number, y: number, count: number, boost = 1) => {
      const palette = ['#FEF08A', '#F97316', '#C084FC', '#FFFFFF', '#DC2626'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const spd = (95 + Math.random() * 230) * boost;
        sparkParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 2 + Math.random() * 3.8,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.36,
          color: palette[i % palette.length],
          glow: i % 2 === 0,
          layer: 'FG',
        });
      }
    };

    const spawnFlameArc = (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      hand: 'LEFT' | 'RIGHT' | 'BOTH',
      intensity: number
    ) => {
      const bend = hand === 'LEFT' ? -1 : hand === 'RIGHT' ? 1 : -0.6;
      const midX = (fromX + toX) * 0.5;
      const midY = (fromY + toY) * 0.5 + bend * (vh * 0.14 + Math.random() * 22);
      flameArcs.push({
        x0: fromX,
        y0: fromY,
        cx: midX,
        cy: midY,
        x1: toX,
        y1: toY,
        life: 0,
        maxLife: 0.22,
        thickness: 4.5 + intensity * 4.5,
        color: hand === 'LEFT' ? '#C084FC' : '#F97316',
      });
      if (hand === 'BOTH') {
        flameArcs.push({
          x0: fromX,
          y0: fromY - 22,
          cx: midX,
          cy: midY - vh * 0.22,
          x1: toX,
          y1: toY,
          life: 0,
          maxLife: 0.26,
          thickness: 6.5,
          color: '#FDE047',
        });
      }
    };

    // Helper: compute stage positions cleanly across desktop, tablet & mobile
    const getStageAnchors = (timeMs: number) => {
      const groundY = vh * 0.79;
      const baseHeroX = vw * (vw < 640 ? 0.27 : 0.26);
      const engagedHeroX = vw * (vw < 640 ? 0.51 : 0.53);
      const enemyX = vw * (vw < 640 ? 0.77 : 0.75);
      const enemyCenterY = groundY - Math.round(primaryMonsterSize * 0.52);

      let heroX = baseHeroX;
      if (timeMs >= 1500 && timeMs < 2380) {
        const p = easeInOutCubic((timeMs - 1500) / 880);
        heroX = lerp(baseHeroX, engagedHeroX * 0.96, p);
      } else if (timeMs >= 2380 && timeMs < 2680) {
        const p = easeOutCubic((timeMs - 2380) / 300);
        heroX = lerp(engagedHeroX * 0.96, engagedHeroX, p);
      } else if (timeMs >= 2680 && timeMs < 6000) {
        heroX = engagedHeroX;
      } else if (timeMs >= 6000 && timeMs < 6820) {
        // Pull back slightly to frame full overhead hero anticipation pose
        const p = easeInOutCubic((timeMs - 6000) / 500);
        heroX = lerp(engagedHeroX, vw * (vw < 640 ? 0.44 : 0.47), p);
      } else if (timeMs >= 6820 && timeMs < 7750) {
        const p = easeOutQuart((timeMs - 6820) / 140);
        heroX = lerp(vw * (vw < 640 ? 0.44 : 0.47), engagedHeroX + vw * 0.025, p);
      } else if (timeMs >= 7750) {
        const p = easeInOutCubic((timeMs - 7750) / 900);
        heroX = lerp(engagedHeroX + vw * 0.025, baseHeroX * 1.08, p);
      }

      // Ongekiko Kaentsuzumi drum position: detaches from belt -> locks spatially onto enemy!
      const beltX = heroX + Math.min(28, vw * 0.03);
      const beltY = groundY - Math.min(vh * 0.125, 76);
      const attachX = enemyX + enemyRecoilX - Math.min(vw * 0.012, 10);
      const attachY = enemyCenterY + enemyRecoilY;

      let drumVisible = false;
      let drumX = beltX;
      let drumY = beltY;
      let drumRadius = Math.min(vh * 0.095, vw * 0.08, 62);
      let drumPersp = 0.78;
      let drumAlpha = 0;

      if (timeMs >= 1650 && timeMs < 7350) {
        drumVisible = true;
        if (timeMs < 2080) {
          const p = easeInOutCubic((timeMs - 1650) / 430);
          drumX = lerp(beltX, attachX, p);
          drumY = lerp(beltY, attachY, p) - Math.sin(p * Math.PI) * vh * 0.11;
          drumRadius = lerp(drumRadius * 0.42, drumRadius * 0.92, p);
          drumPersp = lerp(0.55, 0.76, p);
          drumAlpha = clamp01(p * 1.8);
        } else if (timeMs < 6000) {
          drumX = attachX;
          drumY = attachY;
          drumRadius *= timeMs >= 4520 && timeMs < 5020 ? 1.1 : 1.0;
          drumPersp = 0.76;
          drumAlpha = 1;
        } else if (timeMs < 7000) {
          // Charged anticipation swell
          const p = clamp01((timeMs - 6000) / 880);
          drumX = attachX;
          drumY = attachY;
          drumRadius *= 1.0 + p * 0.22;
          drumPersp = 0.78 + p * 0.08;
          drumAlpha = 1;
        } else {
          // Purifying release fade
          const p = clamp01((timeMs - 7000) / 350);
          drumX = attachX;
          drumY = attachY;
          drumRadius *= 1.22 + p * 0.45;
          drumPersp = 0.88;
          drumAlpha = 1 - p;
        }
      }

      // Drum energy charge ramp
      let energyCharge = 0;
      if (timeMs >= 2680 && timeMs < 6000) {
        energyCharge = lerp(0.15, 0.65, (timeMs - 2680) / 3320);
      } else if (timeMs >= 6000 && timeMs < 7000) {
        energyCharge = lerp(0.65, 1.0, (timeMs - 6000) / 900);
      } else if (timeMs >= 7000) {
        energyCharge = Math.max(0, 1 - (timeMs - 7000) / 600);
      }

      return {
        groundY,
        heroX,
        heroBottomPct: 21,
        enemyX,
        enemyCenterY,
        drumVisible,
        drumX,
        drumY,
        drumRadius,
        drumPersp,
        drumAlpha,
        energyCharge,
      };
    };

    const drawBackgroundLayer = (
      timeMs: number,
      dtSec: number,
      anchors: ReturnType<typeof getStageAnchors>,
      cam: CameraState
    ) => {
      const cvs = bgCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, vw, vh);

      // Atmospheric depth gradient fading cleanly back to normal lighting at end
      const baseAlpha = lerp(0.18, 1.0, cam.darkness);
      const grad = ctx.createRadialGradient(
        anchors.heroX * 0.65 + anchors.drumX * 0.35,
        anchors.groundY * 0.62,
        vh * 0.05,
        vw * 0.5,
        vh * 0.52,
        Math.max(vw, vh) * 0.85
      );
      if (timeMs >= 7000 && timeMs < 7750) {
        const bp = 1 - clamp01((timeMs - 7000) / 750);
        grad.addColorStop(0, `rgba(251, 146, 60, ${0.42 * bp + 0.16})`);
        grad.addColorStop(0.32, `rgba(126, 34, 206, ${0.55 * baseAlpha})`);
        grad.addColorStop(0.7, `rgba(24, 10, 42, ${0.95 * baseAlpha})`);
        grad.addColorStop(1, `rgba(9, 4, 18, ${0.98 * baseAlpha})`);
      } else {
        grad.addColorStop(0, `rgba(107, 33, 168, ${0.28 * baseAlpha})`);
        grad.addColorStop(0.38, `rgba(127, 29, 29, ${0.2 * baseAlpha})`);
        grad.addColorStop(0.72, `rgba(20, 9, 36, ${0.92 * baseAlpha})`);
        grad.addColorStop(1, `rgba(9, 5, 16, ${0.96 * baseAlpha})`);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);

      // Purple Oni aura pillar behind Hibiki (scales up during Awakening & Final Anticipation)
      const auraIntensity =
        timeMs < 800
          ? easeOutCubic(timeMs / 800) * 0.65
          : timeMs >= 6000 && timeMs < 7000
            ? 0.55 + ((timeMs - 6000) / 1000) * 0.45
            : timeMs >= 7800
              ? (1 - clamp01((timeMs - 7800) / 1100)) * 0.45
              : 0.38;
      if (auraIntensity > 0.02) {
        const auraGrad = ctx.createRadialGradient(
          anchors.heroX,
          anchors.groundY - vh * 0.14,
          12,
          anchors.heroX,
          anchors.groundY - vh * 0.14,
          Math.min(vw, vh) * (0.28 + auraIntensity * 0.18)
        );
        auraGrad.addColorStop(0, `rgba(249, 115, 22, ${0.28 * auraIntensity})`);
        auraGrad.addColorStop(0.45, `rgba(147, 51, 234, ${0.32 * auraIntensity})`);
        auraGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(
          anchors.heroX,
          anchors.groundY - vh * 0.14,
          Math.min(vw, vh) * (0.28 + auraIntensity * 0.18),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Scene 06 rising sacred flame spiral behind Hibiki
      if (timeMs >= 6000 && timeMs < 7100) {
        const sp = clamp01((timeMs - 6000) / 860);
        const fadeOut = timeMs > 6900 ? 1 - clamp01((timeMs - 6900) / 200) : 1;
        ctx.save();
        ctx.globalAlpha = sp * fadeOut * 0.85;
        for (let strand = 0; strand < 3; strand++) {
          ctx.beginPath();
          const baseAng = timeMs * 0.009 + (strand * Math.PI * 2) / 3;
          for (let i = 0; i <= 28; i++) {
            const u = i / 28;
            const y = anchors.groundY - u * vh * (0.34 + sp * 0.24);
            const r = (1 - u * 0.55) * (42 + sp * 38);
            const x = anchors.heroX + Math.sin(baseAng + u * 6.5) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle =
            strand === 0 ? '#F97316' : strand === 1 ? '#C084FC' : '#FDE047';
          ctx.lineWidth = 3 + sp * 3;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }

      // Ambient drifting background embers
      const emberAlphaScale =
        timeMs >= 7800 ? 1 - clamp01((timeMs - 7800) / 1150) * 0.85 : 1;
      AMBIENT_EMBERS.forEach((em) => {
        if (em.isForeground) return;
        const life = (em.phase + (timeMs / 1000) * em.speed) % 1;
        const x =
          (em.seedX + Math.sin(life * Math.PI * 2 * em.driftFreq) * em.driftAmp) *
          vw;
        const y = lerp(anchors.groundY + 12, vh * 0.06, life);
        const fade = Math.sin(life * Math.PI) * emberAlphaScale;
        if (fade <= 0.02) return;
        ctx.globalAlpha = fade * 0.72;
        ctx.fillStyle = em.isGold ? '#FDE047' : em.isPurple ? '#C084FC' : '#FB923C';
        ctx.beginPath();
        ctx.arc(x, y, em.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      void dtSec;
    };

    const drawForegroundFx = (
      timeMs: number,
      dtSec: number,
      anchors: ReturnType<typeof getStageAnchors>
    ) => {
      const cvs = fxCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);

      const timeSec = timeMs / 1000;
      const tips = getSpriteFlameTips(currentPose);
      const heroSpriteH = Math.max(142, Math.min(vh * 0.34, vw * 0.28, 224));
      const heroSpriteW = heroSpriteH;
      const heroTopY = anchors.groundY - heroSpriteH;
      const heroLeftX = anchors.heroX - heroSpriteW * 0.5;

      // 1) Subtle live flames & heat shimmer strictly anchored to Hibiki's actual pixel drumstick tips
      // (Never draws duplicate drumsticks!)
      const showTipFlames =
        !isFinal &&
        timeMs < 7850 &&
        (timeMs < 800 || (timeMs >= 1500 && timeMs < 7200));
      if (showTipFlames) {
        const ignition =
          timeMs < 800 ? easeOutCubic(clamp01((timeMs - 140) / 560)) : 1;
        const intense = timeMs >= 4000 && timeMs < 7000 ? 1.25 : 1.0;
        const drawTipGlow = (pt: [number, number] | null, phaseShift: number) => {
          if (!pt) return;
          const tx = heroLeftX + pt[0] * heroSpriteW;
          const ty = heroTopY + pt[1] * heroSpriteH;
          const flicker = 0.85 + Math.sin(timeSec * 24 + phaseShift) * 0.15;
          const r = (14 + intense * 8) * ignition * flicker;
          const g = ctx.createRadialGradient(tx, ty, 1, tx, ty, r);
          g.addColorStop(0, `rgba(255, 251, 235, ${0.85 * ignition})`);
          g.addColorStop(0.35, `rgba(249, 115, 22, ${0.65 * ignition})`);
          g.addColorStop(0.72, `rgba(147, 51, 234, ${0.32 * ignition})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.fill();

          // Subtle heat-ripple ring around drumstick tips during Scene 01 Awakening
          if (timeMs < 800 && ignition > 0.2) {
            const rp = ((timeSec * 2.2 + phaseShift * 0.3) % 1);
            ctx.strokeStyle = `rgba(253, 186, 116, ${(1 - rp) * 0.35 * ignition})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(tx, ty, 8 + rp * 22, 0, Math.PI * 2);
            ctx.stroke();
          }
        };
        drawTipGlow(tips.left, 0);
        drawTipGlow(tips.right, 1.9);
      }

      // 2) Drum detachment energy ribbon in Scene 03
      if (timeMs >= 1650 && timeMs < 2240) {
        const p = clamp01((timeMs - 1650) / 520);
        const tailAlpha = timeMs < 2080 ? 0.85 : 1 - (timeMs - 2080) / 160;
        const beltX = anchors.heroX + Math.min(28, vw * 0.03);
        const beltY = anchors.groundY - Math.min(vh * 0.125, 76);
        ctx.save();
        ctx.strokeStyle = `rgba(192, 132, 252, ${tailAlpha * 0.7})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(beltX, beltY);
        ctx.quadraticCurveTo(
          (beltX + anchors.drumX) * 0.5,
          Math.min(beltY, anchors.drumY) - vh * 0.12 * p,
          anchors.drumX,
          anchors.drumY
        );
        ctx.stroke();
        ctx.strokeStyle = `rgba(253, 224, 71, ${tailAlpha * 0.85})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 3) Physical 3D-perspective Ongekiko Kaentsuzumi drum locked to enemy coordinates
      if (anchors.drumVisible) {
        drawOngekikoDrum(
          ctx,
          anchors.drumX,
          anchors.drumY,
          anchors.drumRadius,
          anchors.drumPersp,
          anchors.drumRadius * 0.44,
          drumHitSquash,
          anchors.energyCharge,
          anchors.drumAlpha,
          emblemImg,
          timeSec
        );
      }

      // 4) Drumstick motion arcs with sacred fire trails
      for (let i = flameArcs.length - 1; i >= 0; i--) {
        const a = flameArcs[i];
        a.life += dtSec;
        if (a.life >= a.maxLife) {
          flameArcs.splice(i, 1);
          continue;
        }
        const p = a.life / a.maxLife;
        const alpha = (1 - p) * (1 - p * 0.4);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.lineCap = 'round';

        // Outer purple-crimson fire ribbon
        ctx.strokeStyle = a.color;
        ctx.globalAlpha = alpha * 0.78;
        ctx.lineWidth = a.thickness * (1.7 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(a.x0, a.y0);
        ctx.quadraticCurveTo(a.cx, a.cy, a.x1, a.y1);
        ctx.stroke();

        // Inner golden-white core streak
        ctx.strokeStyle = '#FEF08A';
        ctx.globalAlpha = alpha * 0.95;
        ctx.lineWidth = Math.max(1.5, a.thickness * 0.45);
        ctx.beginPath();
        ctx.moveTo(a.x0, a.y0);
        ctx.quadraticCurveTo(a.cx, a.cy, a.x1, a.y1);
        ctx.stroke();
        ctx.restore();
      }

      // 5) Synchronized drum surface impact flashes
      for (let i = impactFlashes.length - 1; i >= 0; i--) {
        const fl = impactFlashes[i];
        fl.life += dtSec;
        if (fl.life >= fl.maxLife) {
          impactFlashes.splice(i, 1);
          continue;
        }
        const p = fl.life / fl.maxLife;
        const alpha = 1 - p;
        const r = (24 + p * 54) * fl.scale;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const fg = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, r);
        fg.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        fg.addColorStop(0.32, `rgba(253, 224, 71, ${alpha * 0.85})`);
        fg.addColorStop(0.68, `rgba(249, 115, 22, ${alpha * 0.45})`);
        fg.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6) Concentric purifying sound waves originating strictly from the drum surface!
      for (let i = soundWaves.length - 1; i >= 0; i--) {
        const w = soundWaves[i];
        w.life += dtSec;
        if (w.life >= w.maxLife) {
          soundWaves.splice(i, 1);
          continue;
        }
        const p = easeOutCubic(w.life / w.maxLife);
        const alpha = (1 - w.life / w.maxLife) * 0.92;
        w.radius = lerp(12, w.maxRadius, p);
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(w.angle);
        ctx.scale(1, w.ellipseY);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = Math.max(1.2, w.lineWidth * (1 - p * 0.45));
        ctx.beginPath();
        ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (w.secondaryColor) {
          ctx.globalAlpha = alpha * 0.65;
          ctx.strokeStyle = w.secondaryColor;
          ctx.lineWidth = Math.max(1, w.lineWidth * 0.45);
          ctx.beginPath();
          ctx.arc(0, 0, w.radius * 0.92, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7) Stylized Japanese sumi-e ink-brush energy arcs (Scene 07 Purification)
      for (let i = brushArcs.length - 1; i >= 0; i--) {
        const b = brushArcs[i];
        b.life += dtSec;
        if (b.life >= b.maxLife) {
          brushArcs.splice(i, 1);
          continue;
        }
        const p = easeOutCubic(b.life / b.maxLife);
        const alpha = (1 - b.life / b.maxLife) * 0.9;
        ctx.save();
        ctx.translate(b.cx, b.cy);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = Math.max(2, b.thickness * (1 - p * 0.55));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          b.radius * (0.45 + p * 0.95),
          b.startAngle + p * 0.45,
          b.startAngle + b.sweepAngle + p * 0.45
        );
        ctx.stroke();
        ctx.restore();
      }

      // 8) Scene 07 — Real Hibiki Oni Emblem blooming organically inside the resonance!
      if (timeMs >= 6960 && timeMs < 8100) {
        const p = clamp01((timeMs - 6960) / 1140);
        const bloomIn = easeOutQuart(Math.min(1, p / 0.18));
        const bloomOut = p > 0.58 ? easeInOutCubic((p - 0.58) / 0.42) : 0;
        const embAlpha = bloomIn * (1 - bloomOut);

        if (embAlpha > 0.01) {
          const ex = anchors.drumX;
          const ey = anchors.drumY;
          const embSize = Math.min(vw, vh) * (0.28 + bloomIn * 0.24 + p * 0.1);

          // Soft purple-gold-white purification core behind emblem
          const core = ctx.createRadialGradient(ex, ey, 4, ex, ey, embSize * 0.92);
          core.addColorStop(0, `rgba(255, 255, 255, ${0.88 * embAlpha})`);
          core.addColorStop(0.28, `rgba(253, 224, 71, ${0.65 * embAlpha})`);
          core.addColorStop(0.55, `rgba(249, 115, 22, ${0.38 * embAlpha})`);
          core.addColorStop(0.78, `rgba(147, 51, 234, ${0.34 * embAlpha})`);
          core.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(ex, ey, embSize * 0.92, 0, Math.PI * 2);
          ctx.fill();

          if (emblemImg.complete && emblemImg.naturalWidth > 0) {
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(lerp(-0.26, 0.08, p));
            ctx.globalAlpha = clamp01(embAlpha * 0.96);
            ctx.globalCompositeOperation = 'screen';
            ctx.drawImage(emblemImg, -embSize / 2, -embSize / 2, embSize, embSize);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = clamp01(embAlpha * 0.7);
            ctx.drawImage(emblemImg, -embSize * 0.44, -embSize * 0.44, embSize * 0.88, embSize * 0.88);
            ctx.restore();
          }
        }
      }

      // 9) Active strike sparks
      for (let i = sparkParticles.length - 1; i >= 0; i--) {
        const sp = sparkParticles[i];
        sp.life += dtSec;
        if (sp.life >= sp.maxLife) {
          sparkParticles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dtSec;
        sp.y += sp.vy * dtSec;
        sp.vy += 280 * dtSec;
        sp.vx *= 0.96;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.45 + alpha * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 10) Foreground glowing embers (drift gently across camera plane)
      const fgEmberFade =
        timeMs >= 7900 ? 1 - clamp01((timeMs - 7900) / 1050) : 1;
      AMBIENT_EMBERS.forEach((em) => {
        if (!em.isForeground) return;
        const life = (em.phase + timeSec * em.speed * 1.35) % 1;
        const x =
          (em.seedX + Math.cos(life * Math.PI * 2 * em.driftFreq) * em.driftAmp * 1.5) *
          vw;
        const y = lerp(vh * 0.94, vh * 0.04, life);
        const fade = Math.sin(life * Math.PI) * fgEmberFade;
        if (fade <= 0.02) return;
        ctx.globalAlpha = fade * 0.8;
        ctx.fillStyle = em.isGold ? '#FDE047' : '#FB923C';
        ctx.beginPath();
        ctx.arc(x, y, em.size * 1.25, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rawDtMs = Math.max(0, Math.min(48, now - lastPerf));
      lastPerf = now;

      // Subtle slow-motion dilation right before Final Sacred Beat + 100ms Impact Freeze
      const isFrozen = t >= FREEZE_START_MS && t < FREEZE_END_MS;
      const isSlowMo = t >= 6120 && t < 6800;
      const timeRate = (isSlowMo ? 0.78 : 1) / speedScale;
      const dtMs = isFrozen ? rawDtMs / speedScale : rawDtMs * timeRate;
      const dtSec = isFrozen ? 0.002 : Math.min(0.05, dtMs / 1000);

      t += dtMs;

      const reduced = reducedMotionRef.current;
      const cam = computeCameraState(t, reduced);
      const anchors = getStageAnchors(t);

      // ---- Trigger synchronized story & audio cues ----
      if (!firedOnsaOpen && t >= 90) {
        firedOnsaOpen = true;
        playCue(() => soundFx.taikoOnsaChime({ baseFreq: 392, duration: 1.55, volume: 0.24 }));
      }

      // Signature Phase 1 CHARGE (0–800ms) -> Phase 2 Diagonal CUTIN (800–1580ms) -> Remastered ACTION (1580–9000ms)
      const nowUiPhase: 'CHARGE' | 'CUTIN' | 'ACTION' =
        t < 800 ? 'CHARGE' : t < 1580 ? 'CUTIN' : 'ACTION';
      if (nowUiPhase !== lastUiPhase) {
        lastUiPhase = nowUiPhase;
        setUiPhase(nowUiPhase);
      }

      if (t >= 1500 && t < 1860) {
        currentPose = { source: 'ANIM', key: 'RUN' };
      } else if (t >= 1860 && t < 2240) {
        currentPose = { source: 'FINISHER', key: 'DEPLOY' };
        if (!firedDeploySound) {
          firedDeploySound = true;
          playCue(() => soundFx.taikoBeat({ pitch: 'RIM', intensity: 0.65, flame: false }));
        }
      } else if (t >= 2240 && t < 2680) {
        currentPose = { source: 'FINISHER', key: 'ATTACH' };
        if (!firedAttachSound) {
          firedAttachSound = true;
          playCue(() => {
            soundFx.taikoBeat({ pitch: 'LOW', intensity: 0.72, pan: 0.25 });
            soundFx.taikoOnsaChime({ baseFreq: 523.25, duration: 0.75, volume: 0.14 });
          });
          spawnSoundWave(
            anchors.drumX,
            anchors.drumY,
            Math.min(vw, vh) * 0.24,
            '#C084FC',
            3.5,
            0.48,
            0.85,
            '#FDE047'
          );
          drumHitSquash = 0.7;
        }
      }

      // Process ALL taiko beats in score order (never drops beats even on slower frames!)
      while (nextBeatIdx < TAIKO_SCORE.length && t >= TAIKO_SCORE[nextBeatIdx].timeMs) {
        const beat = TAIKO_SCORE[nextBeatIdx];
        nextBeatIdx++;

        currentPose = beat.pose;
        drumHitSquash = Math.min(1, 0.65 + beat.intensity * 0.35);

        const pan = beat.hand === 'LEFT' ? -0.32 : beat.hand === 'RIGHT' ? 0.32 : 0;
        playCue(() =>
          soundFx.taikoBeat({
            pitch: beat.pitch,
            intensity: beat.intensity,
            pan,
            flame: beat.flame,
          })
        );

        // Directional subtle camera impulse (no continuous random shaking!)
        if (!reduced) {
          const imp = beat.pitch === 'DEEP' ? 6.5 : 3.8 + beat.intensity * 2.8;
          cameraImpulseX = (beat.hand === 'LEFT' ? -1 : 1) * imp * 0.7;
          cameraImpulseY = imp * 0.65;
        }

        if (beat.timeMs >= 2600) {
          // Subtle enemy flinch synced to strike (drum moves WITH enemy!)
          enemyRecoilX = Math.min(16, 6 + beat.intensity * 6);
          enemyRecoilY = -2;

          // Flame motion arc from Hibiki's actual drumstick tip to drum face!
          const tips = getSpriteFlameTips(currentPose);
          const heroSpriteH = Math.max(142, Math.min(vh * 0.34, vw * 0.28, 224));
          const heroLeftX = anchors.heroX - heroSpriteH * 0.5;
          const heroTopY = anchors.groundY - heroSpriteH;
          const chosenTip =
            beat.hand === 'LEFT'
              ? tips.left || [0.3, 0.45]
              : tips.right || [0.75, 0.42];
          spawnFlameArc(
            heroLeftX + chosenTip[0] * heroSpriteH,
            heroTopY + chosenTip[1] * heroSpriteH,
            anchors.drumX,
            anchors.drumY,
            beat.hand,
            beat.intensity
          );

          // Synchronized impact flash, concentric sound wave, and sparks!
          impactFlashes.push({
            x: anchors.drumX,
            y: anchors.drumY,
            life: 0,
            maxLife: 0.16,
            scale: 0.72 + beat.intensity * 0.35,
          });
          spawnSoundWave(
            anchors.drumX,
            anchors.drumY,
            Math.min(vw, vh) * (0.18 + beat.intensity * 0.14),
            beat.pitch === 'RIM' ? '#FDE047' : beat.hand === 'LEFT' ? '#C084FC' : '#F97316',
            2.8 + beat.intensity * 2.2,
            0.38 + beat.intensity * 0.16,
            0.9,
            beat.intensity > 1.05 ? '#FDE047' : undefined
          );
          spawnStrikeSparks(
            anchors.drumX,
            anchors.drumY,
            beat.intensity > 1.05 ? 11 : 7,
            0.75 + beat.intensity * 0.3
          );
        } else {
          // Scene 01 ceremonial awakening resonance wave around Hibiki
          spawnSoundWave(
            anchors.heroX,
            anchors.groundY - vh * 0.14,
            Math.min(vw, vh) * 0.25,
            '#C084FC',
            2.6,
            0.55,
            0.9,
            '#F97316'
          );
        }
      }

      // Scene 06 — Final Sacred Beat anticipation (both drumsticks raised overhead!)
      if (t >= 6000 && t < FINAL_STRIKE_MS) {
        currentPose = { source: 'ANIM', key: 'HENSHIN' };
        if (!firedRisingCall) {
          firedRisingCall = true;
          playCue(() => soundFx.taikoRisingCall(0.66));
        }
      }

      // Scene 06 -> 07 — Final Double-Drumstick Slam + 100ms Impact Freeze + Purifying Sound Explosion!
      if (t >= FINAL_STRIKE_MS && !firedFinalBurst) {
        firedFinalBurst = true;
        currentPose = { source: 'FINISHER', key: 'FINAL_BURST' };
        drumHitSquash = 1.0;
        flashAlpha = reduced ? 0.28 : 0.72;
        enemyRecoilX = 24;
        enemyRecoilY = -8;
        if (!reduced) {
          cameraImpulseX = 11;
          cameraImpulseY = 9;
        }
        playCue(() => soundFx.taikoPurificationBurst());

        // Twin double-stick flame arcs slamming simultaneously into drum center
        const heroSpriteH = Math.max(142, Math.min(vh * 0.34, vw * 0.28, 224));
        const heroLeftX = anchors.heroX - heroSpriteH * 0.5;
        const heroTopY = anchors.groundY - heroSpriteH;
        spawnFlameArc(
          heroLeftX + heroSpriteH * 0.25,
          heroTopY + heroSpriteH * 0.18,
          anchors.drumX,
          anchors.drumY,
          'BOTH',
          1.6
        );
        impactFlashes.push({
          x: anchors.drumX,
          y: anchors.drumY,
          life: 0,
          maxLife: 0.34,
          scale: 2.2,
        });

        // Layered purifying sound explosion rings (white -> gold -> orange -> crimson -> violet)
        const baseMax = Math.max(vw, vh) * 0.62;
        spawnSoundWave(anchors.drumX, anchors.drumY, baseMax * 0.92, '#FFFFFF', 9, 0.56, 0.94);
        spawnSoundWave(anchors.drumX, anchors.drumY, baseMax * 1.02, '#FDE047', 7.5, 0.68, 0.94, '#F97316');
        spawnSoundWave(anchors.drumX, anchors.drumY, baseMax * 0.8, '#F97316', 6, 0.74, 0.94, '#DC2626');
        spawnSoundWave(anchors.drumX, anchors.drumY, baseMax * 1.12, '#A855F7', 5.5, 0.86, 0.92, '#FDE047');

        // Japanese sumi-e ink-brush circular arcs whipping around the purifying blast
        const arcColors = ['#FDE047', '#C084FC', '#F97316', '#FFFFFF', '#7E22CE'];
        for (let i = 0; i < 6; i++) {
          brushArcs.push({
            cx: anchors.drumX,
            cy: anchors.drumY,
            radius: Math.min(vw, vh) * (0.2 + (i % 3) * 0.08),
            startAngle: (Math.PI * 2 * i) / 6,
            sweepAngle: 0.95 + (i % 2) * 0.55,
            thickness: 7 + (i % 3) * 4,
            life: 0,
            maxLife: 0.52 + (i % 3) * 0.14,
            color: arcColors[i % arcColors.length],
          });
        }
        spawnStrikeSparks(anchors.drumX, anchors.drumY, 28, 1.55);
      }

      // Scene 08 — Oni Victory Calm Finishing Pose
      if (t >= 7850) {
        currentPose = { source: 'FINISHER', key: 'FINISH_POSE' };
        if (!firedVictoryChime) {
          firedVictoryChime = true;
          playCue(() => soundFx.taikoOnsaChime({ baseFreq: 392, duration: 1.1, volume: 0.14 }));
        }
      }

      // Decay impulses cleanly every frame
      const decay = Math.exp(-dtSec * 14);
      drumHitSquash *= Math.exp(-dtSec * 13);
      cameraImpulseX *= decay;
      cameraImpulseY *= decay;
      enemyRecoilX *= Math.exp(-dtSec * 10);
      enemyRecoilY *= Math.exp(-dtSec * 10);
      flashAlpha = Math.max(0, flashAlpha - dtSec * 3.1);

      // Update enemy damage state only on transition (no render thrash)
      const isEnemyStruckNow = t >= 2680 && t < 7480;
      if (isEnemyStruckNow !== lastEnemyStruckFlag) {
        lastEnemyStruckFlag = isEnemyStruckNow;
        setEnemyAnim(isEnemyStruckNow ? 'DAMAGE' : 'IDLE');
      }

      // Armed Hibiki (FINAL form) fallback anim sync
      if (isFinal) {
        const nextAnim =
          t < 1500
            ? 'SKILL'
            : t < 1860
              ? 'RUN'
              : t < 2680
                ? 'SKILL'
                : t < 6000
                  ? 'SLASH'
                  : t < 7850
                    ? 'FINISHER'
                    : 'VICTORY';
        if (nextAnim !== lastFinalAnim) {
          lastFinalAnim = nextAnim;
          setFinalFormAnim(nextAnim);
        }
      } else {
        renderHeroPose(currentPose);
      }

      // Apply smooth cinematic camera transform directly to DOM rig (60 FPS!)
      if (cameraRigRef.current) {
        cameraRigRef.current.style.transform = `translate3d(${(
          cam.tx + cameraImpulseX
        ).toFixed(2)}px, ${(cam.ty + cameraImpulseY).toFixed(2)}px, 0) scale(${cam.scale.toFixed(
          4
        )}) rotate(${cam.rotDeg.toFixed(3)}deg)`;
      }

      // Apply subtle horizon shift & background parallax
      if (horizonLayerRef.current) {
        horizonLayerRef.current.style.transform = `translate3d(${(
          cam.tx * 0.28
        ).toFixed(1)}px, ${(cam.horizonOffsetPct * 0.65).toFixed(2)}vh, 0)`;
      }
      if (parallaxMidRef.current) {
        parallaxMidRef.current.style.transform = `translate3d(${(
          cam.tx * 0.45
        ).toFixed(1)}px, ${(cam.horizonOffsetPct * 0.35).toFixed(2)}vh, 0)`;
      }

      // Position Hibiki cleanly in stage coordinates
      if (heroWrapRef.current) {
        heroWrapRef.current.style.left = `${anchors.heroX.toFixed(1)}px`;
        heroWrapRef.current.style.bottom = `${anchors.heroBottomPct}%`;
      }
      if (heroShadowRef.current) {
        heroShadowRef.current.style.opacity = `${lerp(0.65, 0.35, cam.darkness * 0.5).toFixed(2)}`;
      }

      // Position enemy + smoothly dissolve enemy during Scene 07–08 purification
      if (enemyWrapRef.current) {
        const enemyFadeOut =
          t >= 7160 ? 1 - clamp01((t - 7160) / 480) : 1;
        enemyWrapRef.current.style.left = `${(anchors.enemyX + enemyRecoilX).toFixed(1)}px`;
        enemyWrapRef.current.style.bottom = `${anchors.heroBottomPct}%`;
        enemyWrapRef.current.style.transform = `translate(-50%, ${enemyRecoilY.toFixed(1)}px)`;
        enemyWrapRef.current.style.opacity = enemyFadeOut.toFixed(3);
      }

      // Impact flash overlay
      if (flashOverlayRef.current) {
        flashOverlayRef.current.style.opacity = flashAlpha.toFixed(3);
      }

      // Render independent Canvas layers only while the ACTION stage is visible
      if (nowUiPhase === 'ACTION') {
        drawBackgroundLayer(t, dtSec, anchors, cam);
        drawForegroundFx(t, dtSec, anchors);
      }

      if (t >= HIBIKI_ULTIMATE_DURATION_MS) {
        finishOnce();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', syncCanvasSizes);
      if (rafId) window.cancelAnimationFrame(rafId);
      soundFx.stopHibikiAudio(160);
    };
  }, [allowAudio, isFinal, primaryMonsterSize, speedScale]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label={`${character.title} Ongekida Kaen Renda Ultimate`}
      className="fixed inset-0 z-[80] overflow-hidden bg-[#090512] select-none"
    >
      {/* LAYER 1: Atmospheric Oni Background + Rising Spiral Energy + BG Embers */}
      <canvas
        ref={bgCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      />

      {/* LAYER 2: Cinematic Camera Rig (Moves stage with parallax, framing & impulses) */}
      <div
        ref={cameraRigRef}
        className="absolute inset-0 z-20 will-change-transform origin-center"
      >
        {/* Distant atmospheric mountain ridge & shrine torii silhouette (parallax depth) */}
        <div
          ref={horizonLayerRef}
          className="pointer-events-none absolute inset-x-[-14%] bottom-[20%] h-[34%] flex items-end justify-between opacity-38"
        >
          <svg
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            {/* Distant mountain silhouettes */}
            <path
              d="M0 240 L0 165 L140 120 L290 155 L460 88 L640 142 L820 96 L980 146 L1160 76 L1330 132 L1440 102 L1440 240 Z"
              fill="#190B2A"
            />
            {/* Minimal Japanese Torii gate silhouette in distance */}
            <g fill="#2A0F28" opacity="0.9">
              <rect x="615" y="138" width="12" height="102" />
              <rect x="745" y="138" width="12" height="102" />
              <rect x="595" y="130" width="182" height="11" />
              <rect x="605" y="152" width="162" height="7" />
              <rect x="681" y="141" width="10" height="16" />
            </g>
          </svg>
        </div>

        {/* Mid-ground shrine ground plane */}
        <div
          ref={parallaxMidRef}
          className="pointer-events-none absolute inset-x-[-18%] bottom-[-8%] h-[29%] border-t border-purple-500/45"
          style={{
            background:
              'linear-gradient(180deg, rgba(42,14,52,0.92) 0%, rgba(16,8,28,0.98) 55%, rgba(8,4,14,1) 100%)',
          }}
        >
          {/* Subtle glowing reflection sweep across stone courtyard floor */}
          <div
            className="absolute inset-0 opacity-24"
            style={{
              backgroundImage:
                'radial-gradient(ellipse at 52% 0%, rgba(249,115,22,0.45) 0%, rgba(147,51,234,0.22) 38%, transparent 72%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-16"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(192,132,252,0.28) 1px, transparent 1px)',
              backgroundSize: '84px 100%',
            }}
          />
        </div>

        {/* TARGET ENEMY(IES) — Locked spatially with Ongekiko drum */}
        <div
          ref={enemyWrapRef}
          className="pointer-events-none absolute z-20 -translate-x-1/2 flex items-end justify-center gap-3 will-change-transform"
          style={{ left: '75%', bottom: '21%' }}
        >
          {resolvedTargets.map((target, idx) => {
            const isPrimary = idx === 0;
            const monsterSize = isPrimary
              ? target.enemyDef?.isBoss
                ? 166
                : 140
              : 102;
            return (
              <div
                key={`${target.name}-${idx}`}
                className={`relative flex flex-col items-center ${
                  !isPrimary ? 'hidden sm:flex opacity-85' : ''
                }`}
              >
                <div className="relative landscape-cutscene-monster">
                  {target.isRivalRider && target.charDef ? (
                    <PixelSprite
                      character={target.charDef}
                      mode="BATTLE"
                      anim={enemyAnim}
                      size={monsterSize}
                      formMode={target.formMode || 'BASE'}
                      flipX
                    />
                  ) : (
                    <PixelSprite
                      enemy={target.enemyDef}
                      anim={enemyAnim}
                      size={monsterSize}
                    />
                  )}
                </div>
                <div className="w-[62%] h-2.5 -mt-1.5 rounded-full bg-black/60" />
              </div>
            );
          })}
        </div>

        {/* KAMEN RIDER HIBIKI — Crisp Native Pixel Grid, ZERO Duplicate Weapons */}
        <div
          ref={heroWrapRef}
          className="pointer-events-none absolute z-30 -translate-x-1/2 flex flex-col items-center will-change-transform"
          style={{ left: '26%', bottom: '21%' }}
        >
          {isFinal ? (
            <div className="landscape-cutscene-sprite">
              <PixelSprite
                character={character}
                mode="BATTLE"
                anim={finalFormAnim}
                size={184}
                formMode="FINAL"
                customImageUrl={customImageUrl}
              />
            </div>
          ) : (
            <canvas
              ref={heroCanvasRef}
              width={240}
              height={240}
              className="pixelated select-none w-[clamp(142px,34dvh,224px)] h-[clamp(142px,34dvh,224px)] drop-shadow-[0_0_16px_rgba(168,85,247,0.38)]"
            />
          )}
          <div
            ref={heroShadowRef}
            className="w-[54%] h-2.5 -mt-2 rounded-full bg-black/70"
          />
        </div>

        {/* LAYER 3: Dedicated Foreground VFX Canvas
            (Tip flames, 3D Ongekiko drum, motion arcs, impact flashes, purifying waves, Oni emblem!) */}
        <canvas
          ref={fxCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-40"
        />
      </div>

      {/* =================================================================
          SIGNATURE PHASE 1: CHARGE (Original Game Highlight Restored)
          Spinning Oni rings + Hibiki crest watermark + red grid floor + HUD bars
         ================================================================= */}
      {uiPhase === 'CHARGE' && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, #2B0D2E 0%, #14061B 48%, #090410 100%)',
          }}
        >
          {/* Red-bordered dark purple ground grid plane along the bottom */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] border-t-2 border-red-600/80"
            style={{
              backgroundColor: 'rgba(18, 6, 26, 0.96)',
              backgroundImage:
                'linear-gradient(90deg, rgba(168,85,247,0.18) 1px, transparent 1px), linear-gradient(0deg, rgba(220,38,38,0.2) 1px, transparent 1px), linear-gradient(180deg, rgba(46,10,48,0.88) 0%, rgba(18,6,26,0.96) 100%)',
              backgroundSize: '56px 42px, 56px 42px, 100% 100%',
            }}
          />

          {/* Rising pixel ember particles */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {CHARGE_PIXEL_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="animate-ult-particle absolute block"
                style={{
                  left: `${p.leftPct}%`,
                  bottom: `${p.bottomPct}%`,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  animationDelay: `${p.delaySec}s`,
                  animationDuration: `${p.durationSec}s`,
                }}
              />
            ))}
          </div>

          {/* Top Arcade Header Bar */}
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-red-500/80 bg-[#1B0C20]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-orange-300">
              {isFinal ? 'ARMED HIBIKI' : 'TAKESHI // ONI FORM'}
            </span>
            <span className="text-white hidden sm:inline">
              {isFinal ? 'ARMED SABER' : '音撃打・火炎連打の型'}
            </span>
            <span className="text-yellow-200 pr-24">ONGEKIKO READY</span>
          </div>

          {/* Centered Hibiki with Spinning Perspective Rings + Crest Watermark */}
          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80 landscape-cutscene-ring-wrap">
              <img
                src={HIBIKI_CREST_EMBLEM}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute w-[88%] h-[88%] object-contain opacity-25 pixelated"
              />
              <div
                className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: accentPrimary,
                  boxShadow: `0 0 24px ${accentPrimary}88`,
                }}
              />
              <div
                className="absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full border-2 border-dashed animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{
                  borderColor: accentSecondary,
                  animationDirection: 'reverse',
                  animationDuration: '0.95s',
                }}
              />
              <div className="relative z-10 landscape-cutscene-sprite">
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="SKILL"
                  size={168}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              </div>
            </div>

            <div className="absolute bottom-2 sm:bottom-4 left-4 sm:left-10 z-30">
              <div
                className="text-base sm:text-2xl font-bold tracking-wide drop-shadow-[0_2px_0_#000]"
                style={{ fontFamily: 'var(--font-display)', color: '#FDE047' }}
              >
                {`PLAYER 06 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-orange-300 tracking-wider flex items-center gap-1.5">
                {isFinal && <Shield className="w-3.5 h-3.5 text-white" />}
                <span>
                  {isFinal
                    ? 'ARMED SABER & ONGEKI READY!'
                    : 'ONGEKIBOU REKKA & KAENDUTSUMI READY!'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Arcade Footer Bar */}
          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-red-500/80 bg-[#1B0C20]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-orange-300">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">
              ONSA ONKAKU : RESONATING
            </span>
            <span className="text-yellow-200">響鬼 · ONI</span>
          </div>
        </div>
      )}

      {/* =================================================================
          SIGNATURE PHASE 2: DIAGONAL SPLIT CUTIN (Original Game Highlight Restored)
          Upper-left FACE panel + Lower-right BELT_FOOT panel + -15deg slash ribbon
         ================================================================= */}
      {uiPhase === 'CUTIN' && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070910] overflow-hidden">
          <div className="h-11 sm:h-16 bg-black border-b border-red-500/70 flex items-center justify-center landscape-cutscene-bar shrink-0">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400" />
              <span>{isFinal ? 'ARMED HIBIKI!!' : 'ONGEKIDA · 音撃打!!'}</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-purple-300" />
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#070910]">
            {/* Upper-Left Panel: Hibiki Helmet & Visor */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#3B0764] via-[#1E1B4B] to-[#0D0718]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-65"
                style={{
                  background: `radial-gradient(circle at 26% 32%, ${accentSecondary}77 0%, transparent 70%)`,
                }}
              />
              <div className="absolute left-[3%] sm:left-[7%] top-[2%] w-[56vw] sm:w-[430px] max-w-[460px] h-[64%] sm:h-[70%] animate-ult-portrait landscape-cutscene-face-panel">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                />
              </div>
            </div>

            {/* Lower-Right Panel: Hibiki Driver Belt */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#7F1D1D] via-[#4C1D95] to-[#0D0718]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 75% 70%, rgba(249,115,22,0.5) 0%, rgba(220,38,38,0.34) 45%, transparent 74%)',
                }}
              />
              <div className="absolute right-[2%] sm:right-[5%] bottom-[2%] w-[72vw] sm:w-[540px] max-w-[560px] h-[62%] sm:h-[68%] landscape-cutscene-beltfoot-panel">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                />
              </div>
            </div>

            {/* Diagonal Crimson-Purple-Orange Slash Ribbon */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-amber-200 shadow-[0_0_32px_rgba(249,115,22,0.9)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background: isFinal
                      ? 'linear-gradient(90deg, #991B1B 0%, #DC2626 36%, #FACC15 68%, #FFFFFF 100%)'
                      : 'linear-gradient(90deg, #0D0718 0%, #581C87 28%, #DC2626 62%, #F97316 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #1E0A2A',
                        textShadow: '3px 3px 0 #090A0F',
                      }}
                    >
                      {slashTitle.top}
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FDE047] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #1E0A2A',
                        textShadow: '4px 4px 0 #090A0F',
                      }}
                    >
                      {slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-red-500/70 flex items-center justify-center landscape-cutscene-bar shrink-0">
            <span
              className="text-xs sm:text-xl font-bold tracking-[0.22em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isFinal
                ? 'KAMEN RIDER HIBIKI · ARMED'
                : 'KAMEN RIDER HIBIKI · ONI FORM'}
            </span>
          </div>
        </div>
      )}

      {/* Top-Right Controls — Always clickable above CHARGE, CUTIN & ACTION */}
      <div className="absolute top-3 right-3 z-[90] flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => {
                const next = !prev;
                if (next) soundFx.stopHibikiAudio(100);
                return next;
              });
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0F0820]/85 hover:bg-[#23143F]/95 border border-purple-400/60 text-amber-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F0820]/85 hover:bg-[#23143F]/95 border border-amber-300/70 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Luminous Impact Flash Overlay */}
      <div
        ref={flashOverlayRef}
        className="pointer-events-none fixed inset-0 z-[70]"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 68% 58%, rgba(255,255,255,0.96) 0%, rgba(253,224,71,0.68) 38%, rgba(168,85,247,0.34) 76%, transparent 100%)',
        }}
      />
    </div>
  );
};

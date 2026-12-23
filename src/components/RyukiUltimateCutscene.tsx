import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  RYUKI_ANIM_SPRITES,
  RyukiAnimPose,
} from '../data/ryukiAnimSprites';
import {
  DRAGREDER_PARTS,
  DragrederPartKey,
  getDragrederImage,
  preloadDragrederAssets,
} from '../data/dragrederAssets';
import {
  RYUKI_FINISHER_SPRITES,
  RyukiFinisherPose,
} from '../data/ryukiFinisherSprites';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

type CutscenePhase = 'CHARGE' | 'CUTIN' | 'ACTION';
type RyukiActionStage =
  | 'ENTRANCE'
  | 'ORBIT'
  | 'SPIRAL'
  | 'FLAME_CHARGE'
  | 'DRAGON_KICK'
  | 'IMPACT'
  | 'VICTORY';

type RyukiSpriteSource =
  | { kind: 'finisher'; pose: RyukiFinisherPose }
  | { kind: 'anim'; pose: RyukiAnimPose };

const RYUKI_CREST_EMBLEM = '/assets/emblems/03_ryuki.png';

// Preserved Phase 1 & Phase 2 timings (ms)
// CHARGE (0–820ms) + CUTIN (820–1900ms) + ACTION (1900–8100ms, 6.20s Dragon Rider Kick)
const PHASE_CUTIN_MS = 820;
const PHASE_ACTION_MS = 1900;
const ACTION_DURATION_MS = 6200;
export const RYUKI_ULTIMATE_DURATION_MS = PHASE_ACTION_MS + ACTION_DURATION_MS; // 8100ms

// Action timeline markers (seconds relative to ACTION start, immediately after CUTIN)
const T_ENTRANCE_END = 0.8; // 0.00–0.80s: Phase 1 — Dragon Entrance (foreground flyby)
const T_ORBIT_END = 1.7; // 0.80–1.70s: Phase 2 — Dragon Orbit (3D elliptical coil)
const T_SPIRAL_END = 2.7; // 1.70–2.70s: Phase 3 — Spiral Ascension (high-angle -> low-angle)
const T_CHARGE_CLOSEUP_END = 3.28; // 2.70–3.28s: Dragreder head close-up & jaw fire build
const T_CHARGE_END = 3.6; // 3.28–3.60s: Pull-back combined Rider + Dragon shot
const T_KICK_END = 4.3; // 3.60–4.30s: Phase 5 — Fire-propelled Dragon Rider Kick
const T_HIT_STOP_END = 4.435; // 4.30–4.435s: ~135ms white-hot contact hit-stop
const T_IMPACT_END = 4.9; // 4.435–4.90s: Phase 6 — Fire explosion & shockwave follow-through
const T_EXPLODE_AT = 5.18; // Defeated enemy delayed explosion behind/across from Ryuki
const T_ENEMY_GONE_AT = 5.62;
const T_ACTION_END = 6.2; // 4.90–6.20s: Phase 7 — Dragon Victory & background flyby exit

// Fixed world coordinates (% of stage viewport)
const RYUKI_HOME_X = 24;
const ENEMY_WORLD_X = 72;
const ENEMY_WORLD_BOTTOM = 18;
const GROUND_Y_BOTTOM = 16;

// Virtual pixel resolution for articulated Dragreder & fire FX canvases (strict nearest-neighbor)
const DX_W = 400;
const DX_H = 225;

// Ordered progress steps for top letterbox indicator
const ACTION_PROGRESS_STEPS: Array<{ stage: RyukiActionStage; label: string }> = [
  { stage: 'ENTRANCE', label: 'DRAGREDER IN' },
  { stage: 'ORBIT', label: 'DRAGON ORBIT' },
  { stage: 'SPIRAL', label: 'SPIRAL ASCENT' },
  { stage: 'FLAME_CHARGE', label: 'FLAME CHARGE' },
  { stage: 'DRAGON_KICK', label: 'DRAGON KICK' },
  { stage: 'IMPACT', label: 'IMPACT' },
  { stage: 'VICTORY', label: 'VICTORY' },
];

export function getRyukiUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(RYUKI_ULTIMATE_DURATION_MS * scale);
}

const HIT_POPUPS_RYUKI = [
  {
    id: 'r-hit-1',
    text: 'HIT!',
    top: '20%',
    left: '55%',
    delay: 0,
    bg: 'from-red-600 to-orange-500',
    border: '#FDE047',
  },
  {
    id: 'r-hit-2',
    text: 'CRITICAL!',
    top: '38%',
    left: '44%',
    delay: 85,
    bg: 'from-amber-400 via-orange-500 to-red-600',
    border: '#FFFFFF',
  },
  {
    id: 'r-hit-3',
    text: 'FINAL VENT!',
    top: '56%',
    left: '56%',
    delay: 165,
    bg: 'from-zinc-900 via-red-700 to-amber-500',
    border: '#FEF08A',
  },
];

const DIVE_SPEED_LINES = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  topPct: 6 + idx * 5.8,
  leftOffsetPct: ((idx * 17) % 36) - 18,
  widthPct: 26 + ((idx * 19) % 44),
  opacity: 0.42 + ((idx * 7) % 5) * 0.1,
  color:
    idx % 3 === 0
      ? 'rgba(254,240,138,0.86)'
      : idx % 2 === 0
        ? 'rgba(251,146,60,0.82)'
        : 'rgba(239,68,68,0.75)',
}));

const EMBER_SEEDS = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 29 + 5) % 94) + 3,
  speedY: 16 + ((idx * 13) % 28),
  phase: (idx * 71) % 1000,
  sizePx: idx % 3 === 0 ? 5 : 3,
  color: idx % 4 === 0 ? '#FEF08A' : idx % 2 === 0 ? '#FB923C' : '#EF4444',
}));

const LANDING_DUST = [
  { id: 0, dx: -38, dy: 4, size: 12 },
  { id: 1, dx: -20, dy: -4, size: 11 },
  { id: 2, dx: 18, dy: 3, size: 12 },
  { id: 3, dx: 36, dy: -3, size: 14 },
];

// Deterministic math & easing helpers
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeInQuad(t: number): number {
  const u = clamp01(t);
  return u * u;
}
function easeOutQuad(t: number): number {
  const u = clamp01(t);
  return 1 - (1 - u) * (1 - u);
}
function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}
function easeInCubic(t: number): number {
  const u = clamp01(t);
  return u * u * u;
}
function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

// =========================================================================
// Offscreen pixel sprite caches (clean RYUKI_ANIM_SPRITES + RYUKI_FINISHER_SPRITES)
// =========================================================================
const ryukiFinisherCache = new Map<RyukiFinisherPose, HTMLCanvasElement>();
const ryukiAnimCache = new Map<RyukiAnimPose, HTMLCanvasElement>();

function buildSpriteCanvas(
  width: number,
  height: number,
  matrix: string[][]
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < height; y++) {
      const row = matrix[y];
      if (!row) continue;
      for (let x = 0; x < width; x++) {
        const hex = row[x];
        if (!hex) continue;
        ctx.fillStyle = hex;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

function getRyukiFinisherCanvas(pose: RyukiFinisherPose): HTMLCanvasElement {
  const cached = ryukiFinisherCache.get(pose);
  if (cached) return cached;
  const s = RYUKI_FINISHER_SPRITES[pose];
  const c = buildSpriteCanvas(s.width, s.height, s.matrix);
  ryukiFinisherCache.set(pose, c);
  return c;
}

function getRyukiAnimCanvas(pose: RyukiAnimPose): HTMLCanvasElement {
  const cached = ryukiAnimCache.get(pose);
  if (cached) return cached;
  const s = RYUKI_ANIM_SPRITES[pose];
  const c = buildSpriteCanvas(s.width, s.height, s.matrix);
  ryukiAnimCache.set(pose, c);
  return c;
}

// =========================================================================
// Independent Articulated Dragreder Path (world % coords: x 0..100, y 0..100 top-down)
// z > 0 = FRONT layer (in front of Ryuki), z < 0 = BACK layer (behind Ryuki)
// =========================================================================
interface DragonSample {
  xPct: number;
  yTopPct: number;
  z: number; // -1 (deep back) .. +1.4 (close camera foreground)
  scale: number;
  jawOpen: number; // 0..1 articulated mouth opening
  fireCharge: number; // 0..1 internal throat fire buildup
  fireBlast: number; // 0..1 active roaring flame jet
  visible: boolean;
}

function sampleDragrederHead(tRaw: number): DragonSample {
  const t = Math.max(-0.4, Math.min(T_ACTION_END + 0.5, tRaw));

  // Pre-entrance offscreen left for clean smooth spline tail lag
  if (t <= 0) {
    return {
      xPct: lerp(-46, -12, clamp01((t + 0.4) / 0.4)),
      yTopPct: 58 + Math.sin(t * 9) * 3,
      z: 1.25,
      scale: 1.68,
      jawOpen: 0.25,
      fireCharge: 0,
      fireBlast: 0,
      visible: t > -0.38,
    };
  }

  // Phase 1: DRAGON ENTRANCE (0.00–0.80s)
  // Sweeps massively across foreground from left to right close to camera,
  // then curves around Ryuki's right side to enter the orbit seamlessly!
  if (t < T_ENTRANCE_END) {
    const p = clamp01(t / T_ENTRANCE_END);
    if (p < 0.62) {
      const q = easeOutQuad(p / 0.62);
      return {
        xPct: lerp(-12, 48, q),
        yTopPct: lerp(58, 66, q) + Math.sin(p * Math.PI * 2.1) * 4,
        z: lerp(1.25, 1.32, Math.sin(q * Math.PI)) - q * 0.25,
        scale: lerp(1.62, 1.72, Math.sin(q * Math.PI)),
        jawOpen: 0.35 + Math.sin(p * Math.PI) * 0.2,
        fireCharge: 0,
        fireBlast: 0,
        visible: true,
      };
    }
    const q = easeInOutCubic((p - 0.62) / 0.38);
    // Curve right->back to enter elliptical orbit angle = 0 smoothly at (x=40, y=56, z=0)
    return {
      xPct: lerp(48, RYUKI_HOME_X + 16, q),
      yTopPct: lerp(66, 56, q),
      z: lerp(1.0, 0.05, q),
      scale: lerp(1.48, 1.0, q),
      jawOpen: lerp(0.35, 0.15, q),
      fireCharge: 0,
      fireBlast: 0,
      visible: true,
    };
  }

  // Phase 2: DRAGON ORBIT (0.80–1.70s)
  // Iconic continuous elliptical 3D orbit around Ryuki (alternating BACK and FRONT!)
  if (t < T_ORBIT_END) {
    const p = clamp01((t - T_ENTRANCE_END) / (T_ORBIT_END - T_ENTRANCE_END));
    const angle = p * Math.PI * 3.15; // ~1.6 full dramatic loops
    const rx = 17;
    const ry = 8.5;
    const z = Math.sin(angle); // >0 front (occludes Ryuki), <0 behind (occluded by Ryuki)
    return {
      xPct: RYUKI_HOME_X + Math.cos(angle) * rx,
      yTopPct: 60 + Math.sin(angle) * ry - p * 4,
      z,
      scale: lerp(0.84, 1.24, (z + 1) / 2),
      jawOpen: 0.18 + Math.max(0, z) * 0.18,
      fireCharge: p * 0.2,
      fireBlast: 0,
      visible: true,
    };
  }

  // Phase 3: SPIRAL ASCENSION (1.70–2.70s)
  // Independent ascending helical spiral circling Ryuki as both climb into the sky!
  if (t < T_SPIRAL_END) {
    const p = clamp01((t - T_ORBIT_END) / (T_SPIRAL_END - T_ORBIT_END));
    const ryukiBottom = lerp(GROUND_Y_BOTTOM, 54, 1 - Math.pow(1 - p, 2.2));
    const ryukiCenterYTop = 100 - ryukiBottom - 16;
    const ryukiX = lerp(RYUKI_HOME_X, 34, easeOutQuad(p));

    const startAngle = Math.PI * 3.15;
    const angle = startAngle + p * Math.PI * 2.85;
    const rx = lerp(17, 13.5, p);
    const z = Math.sin(angle);
    return {
      xPct: ryukiX + Math.cos(angle) * rx,
      yTopPct: ryukiCenterYTop + Math.sin(angle) * 6.5 - 3,
      z,
      scale: lerp(0.86, 1.22, (z + 1) / 2),
      jawOpen: 0.22 + p * 0.15,
      fireCharge: lerp(0.2, 0.35, p),
      fireBlast: 0,
      visible: true,
    };
  }

  // Phase 4: DRAGON FLAME CHARGE (2.70–3.60s)
  // Dragreder sweeps cleanly behind Ryuki (upper-left) facing RIGHT toward Ryuki's back,
  // opens its mechanical jaw wide and charges incandescent orange-yellow fire inside its mouth!
  if (t < T_CHARGE_END) {
    const p = clamp01((t - T_SPIRAL_END) / (T_CHARGE_END - T_SPIRAL_END));
    const moveP = easeOutCubic(Math.min(1, p / 0.34));
    const startAngle = Math.PI * 6.0;
    const sx = 34 + Math.cos(startAngle) * 13.5;
    const sy = 100 - 54 - 19;

    const chargeIn = clamp01((p - 0.16) / 0.62);
    const tremble = chargeIn * Math.sin(t * 72) * 0.28;

    return {
      xPct: lerp(sx, 25.5, moveP) + tremble,
      yTopPct: lerp(sy, 26.5, moveP) + Math.sin(t * 6) * 0.45,
      z: lerp(0, -0.35, moveP),
      scale: lerp(1.05, 1.18, moveP),
      jawOpen: easeOutCubic(chargeIn), // Dramatic jaw opening!
      fireCharge: easeInQuad(chargeIn), // Furnace glow intensifies inside throat
      fireBlast: 0,
      visible: true,
    };
  }

  // Phase 5: DRAGON RIDER KICK (3.60–4.30s)
  // Dragreder stays BEHIND upper-left unleashing a massive roaring fire stream directly
  // into Ryuki's back to rocket-propel him diagonally downward!
  if (t < T_KICK_END) {
    const p = clamp01((t - T_CHARGE_END) / (T_KICK_END - T_CHARGE_END));
    const recoil = Math.sin(Math.min(1, p * 4) * Math.PI) * 1.4;
    return {
      xPct: 25.5 - recoil - p * 1.5,
      yTopPct: 26.5 - p * 1.0 + Math.sin(t * 48) * 0.4,
      z: -0.35,
      scale: 1.18,
      jawOpen: 1.0,
      fireCharge: 1.0,
      fireBlast: p < 0.08 ? p / 0.08 : 1.0,
      visible: true,
    };
  }

  // Phase 6: DRAGON IMPACT (4.30–4.90s)
  // Fire stream cuts down sharply as Dragon recoil-coils smoothly above left
  if (t < T_IMPACT_END) {
    const p = clamp01((t - T_KICK_END) / (T_IMPACT_END - T_KICK_END));
    return {
      xPct: lerp(24, 16, easeOutCubic(p)),
      yTopPct: lerp(25.5, 29, easeOutCubic(p)),
      z: -0.42,
      scale: lerp(1.16, 0.96, p),
      jawOpen: lerp(0.9, 0.25, easeOutQuad(p)),
      fireCharge: Math.max(0, 1 - p * 1.8),
      fireBlast: Math.max(0, 1 - p * 2.8),
      visible: true,
    };
  }

  // Phase 7: DRAGON VICTORY (4.90–6.20s)
  // Sweeping triumphant fly-by across the BACKGROUND behind Ryuki, exiting cleanly off right!
  const p = clamp01((t - T_IMPACT_END) / (T_ACTION_END - T_IMPACT_END));
  const sweepP = easeInOutCubic(p);
  return {
    xPct: lerp(16, 128, sweepP),
    yTopPct: lerp(29, 25, sweepP) + Math.sin(p * Math.PI * 2.5) * 6.5,
    z: lerp(-0.42, -0.68, p),
    scale: lerp(0.96, 0.88, p),
    jawOpen: 0.14,
    fireCharge: 0,
    fireBlast: 0,
    visible: true,
  };
}

// =========================================================================
// World-space camera + Ryuki state timeline
// =========================================================================
interface ActionFrameState {
  stage: RyukiActionStage;
  tSec: number;
  ryukiSource: RyukiSpriteSource;
  heroX: number;
  heroBottom: number;
  heroScale: number;
  heroTiltDeg: number;
  camFocusX: number;
  camFocusY: number;
  camZoom: number;
  camTiltDeg: number;
  shakeX: number;
  shakeY: number;
  isHitStop: boolean;
  floorParallaxOffsetPct: number; // Shifts floor down during aerial spiral to communicate altitude!
  skyShiftPct: number;
  enemyHit: boolean;
  enemyPushPx: number;
  enemyExploded: boolean;
  enemyGone: boolean;
  impactFlashAlpha: number;
  landingDustAlpha: number;
  emberFade: number;
  showDiveSpeedLines: boolean;
  dragonMouthCloseupGlow: number;
}

function computeActionFrame(tRaw: number): ActionFrameState {
  const t = Math.max(0, Math.min(T_ACTION_END, tRaw));

  let stage: RyukiActionStage = 'ENTRANCE';
  let ryukiSource: RyukiSpriteSource = { kind: 'finisher', pose: 'CARD_VENT' };
  let heroX = RYUKI_HOME_X;
  let heroBottom = GROUND_Y_BOTTOM;
  let heroScale = 1.06;
  let heroTiltDeg = 0;

  let camFocusX = 46;
  let camFocusY = 60;
  let camZoom = 1.0;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let isHitStop = false;
  let floorParallaxOffsetPct = 0;
  let skyShiftPct = 0;
  let enemyHit = false;
  let enemyPushPx = 0;
  let enemyExploded = false;
  let enemyGone = false;
  let impactFlashAlpha = 0;
  let landingDustAlpha = 0;
  let emberFade = 1;
  let showDiveSpeedLines = false;
  let dragonMouthCloseupGlow = 0;

  if (t < T_ENTRANCE_END) {
    // Phase 1: DRAGON ENTRANCE (0.00–0.80s)
    // Wide entrance shot -> subtle tracking following Dragreder's foreground flyby
    stage = 'ENTRANCE';
    ryukiSource = { kind: 'finisher', pose: 'CARD_VENT' };
    const p = clamp01(t / T_ENTRANCE_END);
    heroX = RYUKI_HOME_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = 1.06;

    const head = sampleDragrederHead(t);
    const followX = Math.max(26, Math.min(48, lerp(42, head.xPct * 0.55 + 22, Math.sin(p * Math.PI))));
    camFocusX = followX;
    camFocusY = lerp(61, 63, Math.sin(p * Math.PI));
    camZoom = lerp(1.0, 1.08, easeOutQuad(p));
    camTiltDeg = Math.sin(p * Math.PI) * -1.1;
  } else if (t < T_ORBIT_END) {
    // Phase 2: DRAGON ORBIT (0.80–1.70s)
    // Slow zoom toward center of Dragreder's continuous elliptical 3D orbit
    stage = 'ORBIT';
    ryukiSource = { kind: 'anim', pose: 'SKILL' };
    const p = clamp01((t - T_ENTRANCE_END) / (T_ORBIT_END - T_ENTRANCE_END));
    heroX = RYUKI_HOME_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.06, 1.08, p);

    camFocusX = lerp(38, RYUKI_HOME_X + 2.5, easeOutCubic(p));
    camFocusY = lerp(62, 60, easeOutCubic(p));
    camZoom = lerp(1.08, 1.24, easeOutCubic(p));
    camTiltDeg = 0;
  } else if (t < T_SPIRAL_END) {
    // Phase 3: SPIRAL ASCENSION (1.70–2.70s)
    // High-angle composition shifting smoothly into dramatic low-angle aerial space!
    stage = 'SPIRAL';
    ryukiSource = { kind: 'finisher', pose: 'TAKEOFF' };
    const p = clamp01((t - T_ORBIT_END) / (T_SPIRAL_END - T_ORBIT_END));
    const leapArc = 1 - Math.pow(1 - p, 2.2);
    heroX = lerp(RYUKI_HOME_X, 34, easeOutQuad(p));
    heroBottom = lerp(GROUND_Y_BOTTOM, 54, leapArc);
    heroScale = lerp(1.08, 1.06, p);

    // First half simulates high-angle looking down (-3.2deg); second half tilts into low-angle aerial (+2.6deg)
    const angleShift = p < 0.45 ? lerp(-3.0, 0, easeOutQuad(p / 0.45)) : lerp(0, 2.6, easeInOutCubic((p - 0.45) / 0.55));
    camFocusX = lerp(RYUKI_HOME_X + 2.5, 34, easeOutQuad(p));
    camFocusY = lerp(60, 32, easeOutCubic(p));
    camZoom = lerp(1.24, 1.18, p);
    camTiltDeg = angleShift;

    // Parallax drops ground far below to convey soaring altitude
    floorParallaxOffsetPct = easeInQuad(p) * 34;
    skyShiftPct = easeOutQuad(p) * 18;

    if (p < 0.2) {
      const mag = (1 - p / 0.2) * 4.5;
      shakeX = Math.sin(t * 95) * mag * 0.4;
      shakeY = Math.cos(t * 115) * mag;
    }
  } else if (t < T_CHARGE_END) {
    // Phase 4: DRAGON FLAME CHARGE (2.70–3.60s)
    // Dramatic CLOSE-UP on Dragreder's opening jaw charging fire -> pull back to combined shot!
    stage = 'FLAME_CHARGE';
    ryukiSource = { kind: 'finisher', pose: 'TAKEOFF' };
    const p = clamp01((t - T_SPIRAL_END) / (T_CHARGE_END - T_SPIRAL_END));
    heroX = lerp(34, 37.5, easeOutCubic(p));
    heroBottom = lerp(54, 57, easeOutCubic(p));
    heroScale = lerp(1.06, 1.09, p);
    heroTiltDeg = lerp(0, 6, easeOutCubic(p));
    floorParallaxOffsetPct = 34;
    skyShiftPct = 18;

    const head = sampleDragrederHead(t);
    if (t < T_CHARGE_CLOSEUP_END) {
      // Tight close-up centered on Dragreder's head & opening fiery mouth
      const cp = clamp01((t - T_SPIRAL_END) / (T_CHARGE_CLOSEUP_END - T_SPIRAL_END));
      const zoomIn = easeOutCubic(Math.min(1, cp / 0.35));
      camFocusX = lerp(34, head.xPct + 2.8, zoomIn);
      camFocusY = lerp(32, head.yTopPct + 0.5, zoomIn);
      camZoom = lerp(1.18, 2.38, zoomIn);
      camTiltDeg = lerp(2.6, -1.6, zoomIn);
      dragonMouthCloseupGlow = clamp01((cp - 0.15) / 0.65);
    } else {
      // Pull back crisply to show BOTH Dragreder poised upper-left AND Ryuki ahead!
      const bp = clamp01((t - T_CHARGE_CLOSEUP_END) / (T_CHARGE_END - T_CHARGE_CLOSEUP_END));
      camFocusX = lerp(head.xPct + 2.8, 37, easeOutCubic(bp));
      camFocusY = lerp(head.yTopPct + 0.5, 38, easeOutCubic(bp));
      camZoom = lerp(2.38, 1.16, easeOutCubic(bp));
      camTiltDeg = lerp(-1.6, 2.2, easeOutCubic(bp));
      dragonMouthCloseupGlow = 1.0;
    }
  } else if (t < T_KICK_END) {
    // Phase 5: DRAGON RIDER KICK (3.60–4.30s)
    // Exact instant Dragreder blasts fire, Ryuki skyrockets diagonally downward into the enemy!
    stage = 'DRAGON_KICK';
    const p = clamp01((t - T_CHARGE_END) / (T_KICK_END - T_CHARGE_END));
    ryukiSource = {
      kind: 'finisher',
      pose: p < 0.28 ? 'FLYING_KICK' : 'DRAGON_BOOST',
    };
    const blastAccel = easeInQuad(p);
    heroX = lerp(37.5, 62.5, blastAccel);
    heroBottom = lerp(57, 21.5, blastAccel);
    heroScale = lerp(1.09, 1.17, p);
    heroTiltDeg = lerp(4, 1, p);
    floorParallaxOffsetPct = lerp(34, 0, easeInQuad(p));
    skyShiftPct = lerp(18, 0, p);

    // Rapid push-in then dynamic high-speed diagonal dive tracking
    camFocusX = lerp(45, 58, easeOutQuad(p));
    camFocusY = lerp(44, 62, easeOutQuad(p));
    camZoom = lerp(1.16, 1.28, easeInQuad(p));
    camTiltDeg = lerp(4.6, 2.5, p);

    if (p < 0.16) {
      const mag = (1 - p / 0.16) * 5.5;
      shakeX = Math.sin(t * 140) * mag;
      shakeY = Math.cos(t * 130) * mag * 0.6;
    }
    showDiveSpeedLines = true;
    dragonMouthCloseupGlow = 0.85;
  } else if (t < T_HIT_STOP_END) {
    // Phase 6a: DRAGON IMPACT — ~135ms white-hot Hit-Stop at exact contact!
    stage = 'IMPACT';
    ryukiSource = { kind: 'finisher', pose: 'IMPACT' };
    isHitStop = true;
    const p = clamp01((t - T_KICK_END) / (T_HIT_STOP_END - T_KICK_END));
    heroX = 62.5;
    heroBottom = 21.5;
    heroScale = 1.2;

    camFocusX = 67.5;
    camFocusY = 66;
    camZoom = lerp(1.62, 1.56, p);
    camTiltDeg = 1.8;

    const mag = 12 * (1 - p * 0.2);
    shakeX = Math.sin(t * 220) * mag;
    shakeY = Math.cos(t * 185) * mag * 0.65;

    enemyHit = true;
    enemyPushPx = lerp(8, 22, easeOutQuad(p));
    impactFlashAlpha = p < 0.35 ? 0.92 : lerp(0.92, 0.32, (p - 0.35) / 0.65);
  } else if (t < T_IMPACT_END) {
    // Phase 6b: Impact explosion shockwave & short recoil before landing
    stage = 'IMPACT';
    ryukiSource = { kind: 'finisher', pose: 'IMPACT' };
    const p = clamp01((t - T_HIT_STOP_END) / (T_IMPACT_END - T_HIT_STOP_END));
    heroX = lerp(62.5, 42, easeInOutCubic(p));
    heroBottom = lerp(21.5, 32, Math.sin(p * Math.PI) * 0.7) - p * 3.5;
    heroScale = lerp(1.18, 1.07, p);

    camFocusX = lerp(67.5, 50, easeOutCubic(p));
    camFocusY = lerp(66, 61, easeOutCubic(p));
    camZoom = lerp(1.56, 1.18, easeOutCubic(p));
    camTiltDeg = lerp(1.8, 0, easeOutCubic(p));

    if (p < 0.55) {
      const mag = (1 - p / 0.55) * 7.5;
      shakeX = Math.sin(t * 155) * mag;
      shakeY = Math.cos(t * 140) * mag * 0.55;
    }

    enemyHit = true;
    enemyPushPx = lerp(22, 16, easeOutQuad(p));
    impactFlashAlpha = Math.max(0, 0.32 * (1 - p * 3.0));
  } else {
    // Phase 7: DRAGON VICTORY (4.90–6.20s)
    // Natural landing -> clean heroic standing pose (NO thumbs-up!) -> enemy explodes
    // behind/across from Ryuki -> Dragreder sweeps majestically across background exiting right!
    stage = 'VICTORY';
    const p = clamp01((t - T_IMPACT_END) / (T_ACTION_END - T_IMPACT_END));
    const landed = p >= 0.24;
    ryukiSource = landed
      ? { kind: 'anim', pose: 'IDLE' }
      : { kind: 'finisher', pose: 'LANDING' };

    const settleP = easeOutCubic(Math.min(1, p / 0.24));
    heroX = lerp(42, RYUKI_HOME_X, settleP);
    heroBottom = landed ? GROUND_Y_BOTTOM : lerp(22, GROUND_Y_BOTTOM, settleP);
    heroScale = landed ? lerp(1.05, 1.08, easeOutCubic(Math.min(1, (p - 0.24) * 3))) : 1.06;

    landingDustAlpha =
      p < 0.08 ? 0 : p < 0.24 ? (p - 0.08) / 0.16 : Math.max(0, 1 - (p - 0.24) * 3.5);

    // Wide victory pull-back
    camFocusX = lerp(50, 48, easeOutCubic(p));
    camFocusY = lerp(61, 58.5, easeOutCubic(p));
    camZoom = lerp(1.18, 0.98, easeInOutCubic(p));
    camTiltDeg = 0;

    // Delayed enemy explosion across on the right
    enemyExploded = t >= T_EXPLODE_AT;
    enemyGone = t >= T_ENEMY_GONE_AT;
    enemyPushPx = 16;
    if (enemyExploded) {
      const exSec = t - T_EXPLODE_AT;
      if (exSec < 0.36) {
        const mag = (1 - exSec / 0.36) * 9;
        shakeX = Math.sin(t * 165) * mag;
        shakeY = Math.cos(t * 145) * mag * 0.7;
      }
      if (exSec < 0.12) {
        impactFlashAlpha = (1 - exSec / 0.12) * 0.55;
      }
    }

    emberFade = p < 0.45 ? 1 : lerp(1, 0.14, (p - 0.45) / 0.55);
  }

  return {
    stage,
    tSec: t,
    ryukiSource,
    heroX,
    heroBottom,
    heroScale,
    heroTiltDeg,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    isHitStop,
    floorParallaxOffsetPct,
    skyShiftPct,
    enemyHit,
    enemyPushPx,
    enemyExploded,
    enemyGone,
    impactFlashAlpha,
    landingDustAlpha,
    emberFade,
    showDiveSpeedLines,
    dragonMouthCloseupGlow,
  };
}

// =========================================================================
// Pixelized Modular Dragreder Renderer (extracted from IMG_3245 sprite sheet)
// Draws tightly jointed parts into separate BACK (z < 0) and FRONT (z >= 0) canvases
// with strict nearest-neighbor rendering matching Ryuki's 64px pixel grid.
// =========================================================================
const DRAGREDER_BODY_CHAIN: DragrederPartKey[] = [
  'neck',
  'seg_front',
  'seg_mid',
  'seg_b',
  'seg_mid',
  'seg_b',
  'seg_rear',
  'seg_b',
  'tail',
  'tail_blade',
];

function drawDragrederPartSprite(
  ctx: CanvasRenderingContext2D,
  partKey: DragrederPartKey,
  x: number,
  y: number,
  angleRad: number,
  scale: number
) {
  const meta = DRAGREDER_PARTS[partKey];
  const img = getDragrederImage(partKey);
  if (!img) return;

  const isLeg = partKey === 'seg_front' || partKey === 'seg_rear';
  const isTail = partKey === 'tail' || partKey === 'tail_blade';
  const sizeMul = partKey === 'tail_blade' ? 0.72 : isLeg || isTail ? 0.68 : 0.64;

  const drawW = Math.max(4, Math.round(meta.w * sizeMul * scale));
  const drawH = Math.max(4, Math.round(meta.h * sizeMul * scale));
  const ox = -Math.round(drawW * meta.pivotX);
  const oy = -Math.round(drawH * meta.pivotY);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angleRad);
  // Keep Dragreder upright (horns/dorsal fins UP, claws DOWN) when orbiting right-to-left
  if (Math.cos(angleRad) < 0) {
    ctx.scale(1, -1);
  }
  if (meta.rotOffsetRad) {
    ctx.rotate(meta.rotOffsetRad);
  }
  ctx.drawImage(img, ox, oy, drawW, drawH);
  ctx.restore();
}

function drawDragrederHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale: number,
  jawOpen: number,
  fireCharge: number,
  tSec: number,
  useCloseup: boolean
): { mouthX: number; mouthY: number } {
  const partKey: DragrederPartKey = useCloseup
    ? jawOpen > 0.28
      ? 'closeup_roar'
      : 'closeup_head'
    : jawOpen > 0.34
      ? 'head_roar'
      : 'head_normal';

  const meta = DRAGREDER_PARTS[partKey];
  const img = getDragrederImage(partKey);
  const sizeMul = useCloseup ? 0.52 : 0.68;
  const drawW = Math.max(8, Math.round(meta.w * sizeMul * scale));
  const drawH = Math.max(8, Math.round(meta.h * sizeMul * scale));
  const ox = -Math.round(drawW * meta.pivotX);
  const oy = -Math.round(drawH * meta.pivotY);

  const flipY = Math.cos(angleRad) < 0 ? -1 : 1;

  // Compute exact roaring mouth nozzle in world space
  const mouthNormX = useCloseup ? 0.78 : partKey === 'head_roar' ? 0.72 : 0.78;
  const mouthNormY = useCloseup ? 0.58 : partKey === 'head_roar' ? 0.62 : 0.64;
  const mouthLocalX = (mouthNormX - meta.pivotX) * drawW;
  const mouthLocalY = (mouthNormY - meta.pivotY) * drawH * flipY;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const mouthX = x + mouthLocalX * cosA - mouthLocalY * sinA;
  const mouthY = y + mouthLocalX * sinA + mouthLocalY * cosA;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angleRad);
  ctx.scale(1, flipY);

  if (img) {
    ctx.drawImage(img, ox, oy, drawW, drawH);
  }

  // Incandescent orange-yellow furnace glow blazing inside Dragreder's open jaw!
  if (jawOpen > 0.14 && fireCharge > 0.05) {
    const pulse = 0.86 + Math.sin(tSec * 58) * 0.18;
    const gx = Math.round((mouthNormX - meta.pivotX) * drawW);
    const gy = Math.round((mouthNormY - meta.pivotY) * drawH);
    const r = Math.max(2, Math.round((2.6 + fireCharge * 5.2) * scale * pulse));

    ctx.fillStyle = '#DC2626';
    ctx.fillRect(gx - Math.round(r * 0.5), gy - Math.round(r * 0.85), Math.round(r * 1.4), Math.round(r * 1.7));
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(gx - Math.round(r * 0.3), gy - Math.round(r * 0.6), Math.round(r * 1.1), Math.round(r * 1.2));
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(gx - Math.round(r * 0.15), gy - Math.round(r * 0.35), Math.round(r * 0.72), Math.round(r * 0.7));
    if (fireCharge > 0.45) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx, gy - Math.round(r * 0.18), Math.round(r * 0.42), Math.round(r * 0.36));
    }
  }

  ctx.restore();
  return { mouthX, mouthY };
}

function drawDragonFireStream(
  ctx: CanvasRenderingContext2D,
  mouthX: number,
  mouthY: number,
  targetX: number,
  targetY: number,
  intensity: number,
  tSec: number
) {
  if (intensity <= 0.02) return;
  const dx = targetX - mouthX;
  const dy = targetY - mouthY;
  const len = Math.max(10, Math.hypot(dx, dy));
  const nx = dx / len;
  const ny = dy / len;
  const px = -ny;
  const py = nx;

  const steps = Math.max(10, Math.floor(len / 3));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const jitter = Math.sin(tSec * 62 + i * 0.9) * (1.8 + f * 3.8);
    const cx = mouthX + dx * f + px * jitter;
    const cy = mouthY + dy * f + py * jitter;
    const halfW = (3.5 + f * 15) * intensity;

    // Outer crimson fire envelope
    ctx.fillStyle = f > 0.85 ? 'rgba(220,38,38,0.5)' : '#DC2626';
    ctx.fillRect(Math.round(cx - px * halfW), Math.round(cy - py * halfW), 5, Math.round(halfW * 2));

    // Mid bright orange roaring core
    const orangeW = halfW * 0.68;
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(Math.round(cx - px * orangeW), Math.round(cy - py * orangeW), 4, Math.round(orangeW * 2));

    // Inner white-yellow incandescent plasma jet
    const yellowW = halfW * 0.36;
    ctx.fillStyle = f < 0.32 ? '#FFFFFF' : '#FEF08A';
    ctx.fillRect(Math.round(cx - px * yellowW), Math.round(cy - py * yellowW), 3, Math.round(yellowW * 2));
  }

  // Crisp flying pixel flame sparks radiating off the roaring stream
  for (let k = 0; k < 14; k++) {
    const prog = ((tSec * 3.4 + k * 0.19) % 1);
    const side = k % 2 === 0 ? 1 : -1;
    const spread = (prog * 18 + (k % 3) * 4) * side;
    const sx = mouthX + dx * prog + px * spread;
    const sy = mouthY + dy * prog + py * spread;
    ctx.fillStyle = k % 3 === 0 ? '#FFFFFF' : k % 2 === 0 ? '#FDE047' : '#FB923C';
    const sz = k % 3 === 0 ? 3 : 2;
    ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
  }
}

/**
 * Crisp nearest-neighbor Ryuki sprite canvas supporting clean ANIM or FINISHER pose sources.
 */
const RyukiSpriteCanvas: React.FC<{
  source: RyukiSpriteSource;
  className?: string;
}> = ({ source, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawSize = 180;
  const unitScale = (drawSize * 0.86) / 64;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src =
      source.kind === 'finisher'
        ? getRyukiFinisherCanvas(source.pose)
        : getRyukiAnimCanvas(source.pose);
    const meta =
      source.kind === 'finisher'
        ? RYUKI_FINISHER_SPRITES[source.pose]
        : RYUKI_ANIM_SPRITES[source.pose];

    ctx.clearRect(0, 0, drawSize, drawSize);
    ctx.imageSmoothingEnabled = false;

    let drawW = Math.round(meta.width * unitScale);
    let drawH = Math.round(meta.height * unitScale);
    if (drawW > drawSize * 0.96) {
      const shrink = (drawSize * 0.96) / drawW;
      drawW = Math.round(drawW * shrink);
      drawH = Math.round(drawH * shrink);
    }
    const groundY = Math.round(drawSize * 0.95);
    const gapOffset = Math.round(meta.bottomGapPx * unitScale);
    const drawX = Math.round((drawSize - drawW) / 2);
    const drawY = Math.max(2, groundY - drawH - gapOffset);

    ctx.drawImage(src, 0, 0, meta.width, meta.height, drawX, drawY, drawW, drawH);
  }, [source.kind, source.pose, unitScale]);

  return (
    <canvas
      ref={canvasRef}
      width={drawSize}
      height={drawSize}
      className={`pixelated select-none ${className}`}
    />
  );
};

export const RyukiUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  skillName,
  speedMultiplier = 1,
  targetEnemies,
  allowAudio = true,
  onComplete,
}) => {
  const [phase, setPhase] = useState<CutscenePhase>('CHARGE');
  const [frame, setFrame] = useState<ActionFrameState>(() => computeActionFrame(0));
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  // Separate world-space pixel canvases for depth-sorted Dragreder (occluded behind & occluding in front!)
  const dragonBackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragonFrontCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);

  const isFinal = formMode === 'FINAL';
  const scale = speedMultiplier >= 2 ? 0.62 : 1;

  const accentPrimary = isFinal ? '#FACC15' : '#DC2626';
  const accentSecondary = isFinal ? '#FB923C' : '#F97316';

  const resolvedTargets = useMemo<UltimateTargetEnemy[]>(() => {
    if (targetEnemies && targetEnemies.length > 0) {
      return targetEnemies.slice(0, 3);
    }
    return [FALLBACK_CUTSCENE_ENEMY];
  }, [targetEnemies]);

  const slashTitle = useMemo(() => {
    const raw = (skillName || 'DRAGON RIDER KICK').trim().toUpperCase();
    const withBang = raw.endsWith('!') ? raw : `${raw}!`;
    const words = withBang.split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words.slice(0, -1).join(' '),
        main: words[words.length - 1],
      };
    }
    return { top: 'DRAGON RIDER', main: 'KICK!' };
  }, [skillName]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  // Pre-warm all needed pose canvases & Dragreder modular sprites on mount for zero-flicker transitions
  useEffect(() => {
    preloadDragrederAssets();
    if (!isFinal) {
      (['CARD_VENT', 'TAKEOFF', 'FLYING_KICK', 'DRAGON_BOOST', 'IMPACT', 'LANDING'] as RyukiFinisherPose[]).forEach(
        (p) => getRyukiFinisherCanvas(p)
      );
      (['SKILL', 'IDLE'] as RyukiAnimPose[]).forEach((p) => getRyukiAnimCanvas(p));
    }
  }, [isFinal]);

  // Phase 1 & 2 scheduling (CHARGE -> CUTIN -> ACTION)
  useEffect(() => {
    completedRef.current = false;
    setPhase('CHARGE');
    setFrame(computeActionFrame(0));

    const timers: number[] = [];
    const playCue = (fn: () => void) => {
      if (
        allowAudio &&
        !audioMutedRef.current &&
        soundFx.getEffectiveVolume('ultimate') > 0.001
      ) {
        fn();
      }
    };

    playCue(() => soundFx.buff('ultimate'));

    timers.push(
      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(PHASE_CUTIN_MS * scale))
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('ACTION');
      }, Math.round(PHASE_ACTION_MS * scale))
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [allowAudio, scale]);

  // Smooth elapsed-time rAF driver for Phase 3 (camera + Ryuki + depth-sorted Dragreder)
  useEffect(() => {
    if (phase !== 'ACTION') return;

    const playCue = (fn: () => void) => {
      if (
        allowAudio &&
        !audioMutedRef.current &&
        soundFx.getEffectiveVolume('ultimate') > 0.001
      ) {
        fn();
      }
    };

    const fired = {
      entrance: false,
      orbit: false,
      spiral: false,
      charge: false,
      kick: false,
      impact: false,
      landing: false,
      explode: false,
    };

    const actionDurationRealMs = ACTION_DURATION_MS * scale;
    const startMs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const renderDragrederLayers = (tSec: number, nextFrame: ActionFrameState) => {
      const backCanvas = dragonBackCanvasRef.current;
      const frontCanvas = dragonFrontCanvasRef.current;
      if (!backCanvas || !frontCanvas) return;
      const bCtx = backCanvas.getContext('2d');
      const fCtx = frontCanvas.getContext('2d');
      if (!bCtx || !fCtx) return;

      // Match canvas buffer aspect ratio to displayed element so pixels stay 1:1 square
      // on both 16:9 desktop and 4:3 iPad / ultrawide screens.
      const rect = backCanvas.getBoundingClientRect();
      const aspect =
        rect.width > 10 && rect.height > 10
          ? Math.max(1.05, Math.min(2.4, rect.width / rect.height))
          : DX_W / DX_H;
      const bufW = DX_W;
      const bufH = Math.round(DX_W / aspect);
      if (backCanvas.width !== bufW || backCanvas.height !== bufH) {
        backCanvas.width = bufW;
        backCanvas.height = bufH;
        frontCanvas.width = bufW;
        frontCanvas.height = bufH;
      }

      bCtx.imageSmoothingEnabled = false;
      fCtx.imageSmoothingEnabled = false;
      bCtx.clearRect(0, 0, bufW, bufH);
      fCtx.clearRect(0, 0, bufW, bufH);

      // Build dense arc-length table backward from tSec so every modular joint stays
      // tightly locked together regardless of flight speed (no gaps on fast flybys!).
      const dt = 0.008;
      const maxBack = 1.65;
      const curvePts: Array<{
        sample: DragonSample;
        px: number;
        py: number;
        dist: number;
      }> = [];
      let totalDist = 0;
      for (let back = 0; back <= maxBack; back += dt) {
        const s = sampleDragrederHead(tSec - back);
        const px = (s.xPct / 100) * bufW;
        const py = (s.yTopPct / 100) * bufH;
        if (curvePts.length > 0) {
          const prev = curvePts[curvePts.length - 1];
          totalDist += Math.hypot(px - prev.px, py - prev.py);
        }
        curvePts.push({ sample: s, px, py, dist: totalDist });
      }

      const sampleAtDist = (targetDist: number) => {
        for (let i = 1; i < curvePts.length; i++) {
          if (curvePts[i].dist >= targetDist) {
            const a = curvePts[i - 1];
            const b = curvePts[i];
            const span = Math.max(0.0001, b.dist - a.dist);
            const f = (targetDist - a.dist) / span;
            return {
              sample: {
                xPct: lerp(a.sample.xPct, b.sample.xPct, f),
                yTopPct: lerp(a.sample.yTopPct, b.sample.yTopPct, f),
                z: lerp(a.sample.z, b.sample.z, f),
                scale: lerp(a.sample.scale, b.sample.scale, f),
                jawOpen: lerp(a.sample.jawOpen, b.sample.jawOpen, f),
                fireCharge: lerp(a.sample.fireCharge, b.sample.fireCharge, f),
                fireBlast: lerp(a.sample.fireBlast, b.sample.fireBlast, f),
                visible: a.sample.visible || b.sample.visible,
              },
              px: lerp(a.px, b.px, f),
              py: lerp(a.py, b.py, f),
            };
          }
        }
        const last = curvePts[curvePts.length - 1];
        return { sample: last.sample, px: last.px, py: last.py };
      };

      const useCloseup = tSec >= T_SPIRAL_END && tSec < T_CHARGE_CLOSEUP_END;

      // Head node + arc-length spaced modular body chain
      const headNode = curvePts[0];
      const nodes: Array<{
        partKey: DragrederPartKey | 'HEAD';
        orderIdx: number;
        sample: DragonSample;
        px: number;
        py: number;
        angleRad: number;
      }> = [
        {
          partKey: 'HEAD',
          orderIdx: 0,
          sample: headNode.sample,
          px: headNode.px,
          py: headNode.py,
          angleRad: 0,
        },
      ];

      // Start stepping from head center backward along spine
      let cursorDist = 11 * headNode.sample.scale;
      for (let i = 0; i < DRAGREDER_BODY_CHAIN.length; i++) {
        const key = DRAGREDER_BODY_CHAIN[i];
        const meta = DRAGREDER_PARTS[key];
        const pt = sampleAtDist(cursorDist);
        nodes.push({
          partKey: key,
          orderIdx: i + 1,
          sample: pt.sample,
          px: pt.px,
          py: pt.py,
          angleRad: 0,
        });
        cursorDist += meta.spanPx * pt.sample.scale;
      }

      // Compute authentic facing angle along the curved flight tangent
      for (let idx = 0; idx < nodes.length; idx++) {
        if (idx === 0) {
          const next = nodes[1];
          // During Flame Charge & Dragon Kick, lock head aiming straight at Ryuki's back/kick trajectory!
          if (tSec >= T_SPIRAL_END + 0.16 && tSec < T_IMPACT_END) {
            const aimX = (nextFrame.heroX / 100) * bufW;
            const aimY = ((100 - nextFrame.heroBottom - 11) / 100) * bufH;
            const rawAim = Math.atan2(aimY - nodes[0].py, aimX - nodes[0].px);
            nodes[0].angleRad = Math.max(0.14, Math.min(0.68, rawAim));
          } else {
            nodes[0].angleRad = Math.atan2(
              nodes[0].py - next.py,
              nodes[0].px - next.px
            );
          }
        } else {
          const prev = nodes[idx - 1];
          nodes[idx].angleRad = Math.atan2(
            prev.py - nodes[idx].py,
            prev.px - nodes[idx].px
          );
        }
      }

      // Draw body segments back-to-front by z (and tail-to-neck on ties) so overlaps stay natural
      const orderedBody = nodes
        .slice(1)
        .filter((s) => s.sample.visible)
        .sort((a, b) => {
          const zDiff = a.sample.z - b.sample.z;
          if (Math.abs(zDiff) > 0.04) return zDiff;
          return b.orderIdx - a.orderIdx;
        });

      for (const seg of orderedBody) {
        if (seg.partKey === 'HEAD') continue;
        const ctx = seg.sample.z >= 0 ? fCtx : bCtx;
        drawDragrederPartSprite(
          ctx,
          seg.partKey,
          seg.px,
          seg.py,
          seg.angleRad,
          seg.sample.scale
        );
      }

      // Draw articulated Dragreder head last on its proper depth canvas (BACK vs FRONT)
      const head = nodes[0];
      if (head.sample.visible) {
        const headCtx = head.sample.z >= 0 ? fCtx : bCtx;
        const { mouthX, mouthY } = drawDragrederHead(
          headCtx,
          head.px,
          head.py,
          head.angleRad,
          head.sample.scale,
          head.sample.jawOpen,
          head.sample.fireCharge,
          tSec,
          useCloseup
        );

        // Phase 5: Roaring Fire Breath Jet from Dragreder's OPEN MOUTH directly into Ryuki's back!
        if (head.sample.fireBlast > 0.02) {
          const targetX = (nextFrame.heroX / 100) * bufW + 4;
          const targetY = ((100 - nextFrame.heroBottom - 11) / 100) * bufH;
          // Draw on back layer behind Ryuki so Ryuki silhouette rides in front of the fire blast!
          drawDragonFireStream(
            bCtx,
            mouthX,
            mouthY,
            targetX,
            targetY,
            head.sample.fireBlast,
            tSec
          );
        }
      }
    };

    const tick = () => {
      if (completedRef.current) return;
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedRealMs = now - startMs;
      const tSec = Math.min(
        T_ACTION_END,
        (elapsedRealMs / actionDurationRealMs) * T_ACTION_END
      );

      // Synchronized audio cues
      if (!fired.entrance && tSec >= 0) {
        fired.entrance = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.orbit && tSec >= T_ENTRANCE_END) {
        fired.orbit = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.spiral && tSec >= T_ORBIT_END) {
        fired.spiral = true;
        playCue(() => soundFx.hit());
      }
      if (!fired.charge && tSec >= T_SPIRAL_END) {
        fired.charge = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.kick && tSec >= T_CHARGE_END) {
        fired.kick = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.impact && tSec >= T_KICK_END) {
        fired.impact = true;
        playCue(() => soundFx.explosion());
      }
      if (!fired.landing && tSec >= T_IMPACT_END) {
        fired.landing = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.explode && tSec >= T_EXPLODE_AT) {
        fired.explode = true;
        playCue(() => soundFx.explosion());
      }

      const nextFrame = computeActionFrame(tSec);
      setFrame(nextFrame);
      renderDragrederLayers(tSec, nextFrame);

      if (tSec >= T_ACTION_END) {
        finishOnce();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    tick();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, allowAudio, scale]);

  const stageIdx = ACTION_PROGRESS_STEPS.findIndex(
    (s) => s.stage === frame.stage
  );

  const worldCameraTransform = `translate(${frame.shakeX}px, ${frame.shakeY}px) scale(${frame.camZoom}) rotate(${frame.camTiltDeg}deg) translate(${50 - frame.camFocusX}%, ${50 - frame.camFocusY}%)`;

  const finalFormAnim =
    frame.stage === 'ENTRANCE' || frame.stage === 'ORBIT'
      ? 'SKILL'
      : frame.stage === 'SPIRAL' ||
          frame.stage === 'FLAME_CHARGE' ||
          frame.stage === 'DRAGON_KICK' ||
          frame.stage === 'IMPACT'
        ? 'FINISHER'
        : 'IDLE';

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#0A0306] select-none"
    >
      {/* Mirror World Crimson / Metallic Backdrop for CHARGE & CUTIN (Preserved Verbatim) */}
      {phase !== 'ACTION' && (
        <>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 52% 60%, rgba(220,38,38,0.4) 0%, rgba(127,29,29,0.42) 38%, rgba(8,4,8,0.98) 82%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none opacity-15"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, rgba(226,232,240,0.18) 0px, rgba(226,232,240,0.18) 2px, transparent 2px, transparent 28px)',
            }}
          />
        </>
      )}

      {/* Scanline CRT Arcade Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25 z-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(251,146,60,0.08) 0px, rgba(251,146,60,0.08) 2px, transparent 2px, transparent 6px)',
        }}
      />

      {/* Preserved Crest Watermark & Floor for CHARGE */}
      {phase === 'CHARGE' && (
        <>
          <img
            src={RYUKI_CREST_EMBLEM}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(140px,28vw,310px)] h-auto pixelated opacity-25 scale-105"
          />
          <div
            className="absolute left-0 right-0 bottom-0 h-[16%] pointer-events-none border-t-2 border-red-400/65"
            style={{
              background:
                'linear-gradient(180deg, rgba(52,14,18,0.96) 0%, rgba(18,6,10,0.99) 100%)',
            }}
          >
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(226,232,240,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(248,113,113,0.22) 1px, transparent 1px)',
                backgroundSize: '36px 20px',
              }}
            />
          </div>
        </>
      )}

      {/* Top Audio & SKIP Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-red-400/70 text-amber-200 cursor-pointer transition-colors"
          >
            {audioMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* =================================================================
          PHASE 1: CHARGE (Preserved Verbatim)
         ================================================================= */}
      {phase === 'CHARGE' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-red-400/80 bg-[#1B090C]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">ADVENT · FINAL VENT</span>
            <span className="text-slate-100 hidden sm:inline">
              MIRROR WORLD · HEISEI #03
            </span>
            <span className="text-rose-300 pr-24">DRAGREDER READY</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-4 border-dashed animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{ borderColor: accentPrimary }}
              />
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{
                  borderColor: accentSecondary,
                  animationDirection: 'reverse',
                  animationDuration: '0.85s',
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
                {`PLAYER 01 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-rose-300 tracking-wider flex items-center gap-1.5">
                {isFinal && <Shield className="w-3.5 h-3.5 text-amber-300" />}
                <span>CARD VENT ENGAGED - FINAL VENT!</span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-red-400/80 bg-[#1B090C]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">
              V-BUCKLE SYSTEM : ONLINE
            </span>
            <span className="text-rose-300">DRAGON CONTRACT</span>
          </div>
        </>
      )}

      {/* =================================================================
          PHASE 2: CUTIN (Preserved Verbatim — Diagonal Tokusatsu Split)
         ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#080306]">
          <div className="h-11 sm:h-16 bg-black border-b border-red-500/70 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
              <span>FINAL VENT · ADVENT!!</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#080306]">
            {/* Upper-Left Panel: Helmet & Visor */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#5C0E14] via-[#2A0A10] to-[#0D0609]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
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

            {/* Lower-Right Panel: V-Buckle Belt */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#7C2D12] via-[#2A0E08] to-[#1A050A]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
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

            {/* Diagonal Crimson-Silver-Gold Slash Ribbon */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_24px_rgba(220,38,38,0.85)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background:
                      'linear-gradient(90deg, #18181B 0%, #991B1B 28%, #DC2626 52%, #F59E0B 78%, #FEF08A 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #450A0A',
                        textShadow: '3px 3px 0 #090A0F',
                      }}
                    >
                      {slashTitle.top}
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FEF08A] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #450A0A',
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

          <div className="h-11 sm:h-16 bg-black border-t border-red-500/70 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {`KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* =================================================================
          PHASE 3: ACTION (Independent Depth-Sorted Dragreder + Camera System)
         ================================================================= */}
      {phase === 'ACTION' && (
        <>
          {/* Fixed Top Letterbox Bar */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/90 border-b border-red-500/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={RYUKI_CREST_EMBLEM}
                alt="Ryuki Crest"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain pixelated shrink-0"
              />
              <span
                className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-amber-300 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {`RYUKI · ${ACTION_PROGRESS_STEPS[stageIdx]?.label || 'FINAL VENT'}`}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {ACTION_PROGRESS_STEPS.map((item, idx) => (
                <span
                  key={item.stage}
                  className={`h-1.5 w-3.5 transition-all ${
                    idx <= stageIdx
                      ? 'bg-gradient-to-r from-red-500 to-amber-300 shadow-[0_0_6px_rgba(251,146,60,0.75)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Viewport Mask for Transformed World Layer */}
          <div className="relative z-20 flex-1 min-h-0 overflow-hidden bg-[#0A0306]">
            {/* INDEPENDENT CINEMATIC WORLD LAYER (Zoom, Pan, Tilt, Shake) */}
            <div
              className="absolute inset-0 will-change-transform"
              style={{
                transformOrigin: '50% 50%',
                transform: worldCameraTransform,
              }}
            >
              {/* Extended Mirror World Crimson Backdrop (no exposed edges on pan/zoom/tilt) */}
              <div
                className="absolute -inset-[68%] pointer-events-none"
                style={{
                  background: `radial-gradient(ellipse at 52% ${58 + frame.skyShiftPct * 0.4}%, rgba(220,38,38,0.44) 0%, rgba(127,29,29,0.42) 38%, rgba(8,4,8,0.98) 80%)`,
                }}
              />

              {/* Subtle Parallax Diagonal Mirror-Shard Stripes */}
              <div
                className="absolute -inset-[68%] pointer-events-none opacity-15"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(-45deg, rgba(226,232,240,0.18) 0px, rgba(226,232,240,0.18) 2px, transparent 2px, transparent 28px)',
                  transform: `translateY(${frame.skyShiftPct * 0.7}%)`,
                }}
              />

              {/* Subtle Ryuki Crest Watermark in World Space */}
              <img
                src={RYUKI_CREST_EMBLEM}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute left-[50%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(150px,28vw,320px)] h-auto pixelated transition-opacity duration-300 ${
                  frame.stage === 'VICTORY'
                    ? 'opacity-30'
                    : frame.stage === 'IMPACT'
                      ? 'opacity-20'
                      : 'opacity-12'
                }`}
              />

              {/* Extended Mirror Grid Floor with Altitude Parallax during Spiral Ascension */}
              <div
                className="absolute -left-[85%] -right-[85%] -bottom-[62%] h-[78%] pointer-events-none border-t-2 border-red-400/65"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(52,14,18,0.96) 0%, rgba(18,6,10,0.99) 34%, rgba(6,2,5,1) 100%)',
                  transform: `translateY(${frame.floorParallaxOffsetPct}%)`,
                }}
              >
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, rgba(226,232,240,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(248,113,113,0.22) 1px, transparent 1px)',
                    backgroundSize: '36px 20px',
                  }}
                />
              </div>

              {/* Ambient World Fire Embers (fade cleanly on Victory) */}
              <div
                className="absolute inset-0 pointer-events-none overflow-visible"
                style={{ opacity: frame.emberFade }}
              >
                {EMBER_SEEDS.map((em) => {
                  const yOff = ((frame.tSec * em.speedY * 2.1 + em.phase) % 108);
                  return (
                    <span
                      key={em.id}
                      className="absolute"
                      style={{
                        left: `${em.leftPct}%`,
                        bottom: `${16 + yOff * 0.72}%`,
                        width: `${em.sizePx}px`,
                        height: `${em.sizePx}px`,
                        backgroundColor: em.color,
                        opacity: 0.78,
                      }}
                    />
                  );
                })}
              </div>

              {/* Directional Dive Speed Lines during Dragon Rider Kick (+28deg clockwise) */}
              {frame.showDiveSpeedLines && (
                <div className="absolute inset-0 pointer-events-none overflow-visible z-10">
                  {DIVE_SPEED_LINES.map((line) => (
                    <div
                      key={line.id}
                      className="absolute h-[2px] sm:h-[3px]"
                      style={{
                        top: `${line.topPct}%`,
                        left: `${line.leftOffsetPct}%`,
                        width: `${line.widthPct}%`,
                        background: `linear-gradient(90deg, transparent 0%, ${line.color} 68%, transparent 100%)`,
                        opacity: line.opacity,
                        transform: 'rotate(28deg)',
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Subtle furnace aura halo during close-up jaw charge */}
              {frame.dragonMouthCloseupGlow > 0.05 && (
                <div
                  className="pointer-events-none absolute -inset-[55%] z-10"
                  style={{
                    background:
                      'radial-gradient(circle at 28% 28%, rgba(251,146,60,0.4) 0%, rgba(220,38,38,0.18) 28%, transparent 56%)',
                    opacity: frame.dragonMouthCloseupGlow,
                  }}
                />
              )}

              {/* ===============================================================
                  DEPTH LAYER A: DRAGREDER BACK (z < 0 — occluded behind Ryuki!)
                  Also renders Dragreder's roaring fire stream behind Ryuki's back
                 =============================================================== */}
              <canvas
                ref={dragonBackCanvasRef}
                width={DX_W}
                height={DX_H}
                className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
                style={{ imageRendering: 'pixelated' }}
              />

              {/* Fixed World-Space Target Enemy(ies) on Right */}
              <div
                className="absolute z-20 flex items-end justify-center gap-2 sm:gap-4"
                style={{
                  left: `${ENEMY_WORLD_X}%`,
                  bottom: `${ENEMY_WORLD_BOTTOM}%`,
                  opacity: frame.enemyGone ? 0 : 1,
                  transform: `translate(calc(-50% + ${frame.enemyPushPx}px), 0)`,
                }}
              >
                {resolvedTargets.map((target, idx) => {
                  const isPrimary = idx === 0;
                  const monsterSize = isPrimary
                    ? target.enemyDef?.isBoss
                      ? 158
                      : 134
                    : 100;
                  return (
                    <div
                      key={`${target.name}-${idx}`}
                      className={`relative flex flex-col items-center ${
                        !isPrimary ? 'hidden sm:flex opacity-90' : ''
                      }`}
                    >
                      {!frame.enemyHit &&
                        !frame.enemyExploded &&
                        isPrimary &&
                        frame.stage !== 'ENTRANCE' &&
                        frame.stage !== 'VICTORY' && (
                          <div
                            className="absolute -inset-2 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-75"
                            style={{
                              borderColor: '#FACC15',
                              animationDuration: '1.9s',
                            }}
                          />
                        )}
                      <div
                        className={`relative landscape-cutscene-monster ${
                          frame.enemyHit ? 'animate-ult-monster-hit' : ''
                        }`}
                        style={{ opacity: frame.enemyExploded ? 0.2 : 1 }}
                      >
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
                      {!frame.enemyExploded && (
                        <div className="mt-1 px-2 py-0.5 bg-black/85 border border-red-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap max-w-[140px] truncate">
                          {target.name}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Delayed Fire Explosion on Defeated Enemy during Victory */}
              {frame.enemyExploded && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X + 1.5}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                    transform: 'translate(-50%, 50%)',
                  }}
                >
                  <div className="absolute w-[clamp(140px,26vw,290px)] h-[clamp(140px,26vw,290px)] border-4 rotate-45 border-orange-400 animate-shockwave" />
                  <PixelExplosionEffect
                    accentPrimary="#FDE047"
                    accentSecondary="#DC2626"
                    hideLabel
                  />
                </div>
              )}

              {/* Landing Dust Puffs */}
              {frame.landingDustAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-20"
                  style={{
                    left: `${RYUKI_HOME_X}%`,
                    bottom: `${GROUND_Y_BOTTOM + 1}%`,
                    transform: 'translateX(-50%)',
                    opacity: frame.landingDustAlpha,
                  }}
                >
                  {LANDING_DUST.map((puff) => (
                    <span
                      key={puff.id}
                      className="absolute bg-stone-200/80"
                      style={{
                        left: puff.dx,
                        top: puff.dy,
                        width: puff.size,
                        height: puff.size,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Phase 6: Concentrated Red-Orange Fire Impact Explosion & Shockwave */}
              {frame.stage === 'IMPACT' && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X - 2.5}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 12}%`,
                    transform: 'translate(-50%, 50%)',
                  }}
                >
                  <div className="absolute w-[clamp(130px,25vw,280px)] h-[clamp(130px,25vw,280px)] border-4 rotate-45 border-amber-300 animate-shockwave" />
                  <div
                    className="absolute w-[clamp(96px,18vw,200px)] h-[clamp(96px,18vw,200px)] border-4 rounded-full border-orange-400 animate-shockwave"
                    style={{ animationDelay: '45ms' }}
                  />
                  <PixelExplosionEffect
                    accentPrimary="#FDE047"
                    accentSecondary="#DC2626"
                    hideLabel
                  />
                </div>
              )}

              {/* ===============================================================
                  MIDDLE LAYER: KAMEN RIDER RYUKI (z-20..30 — between back & front dragon!)
                 =============================================================== */}
              <div
                className="absolute z-20 flex flex-col items-center pointer-events-none"
                style={{
                  left: `${frame.heroX}%`,
                  bottom: `${frame.heroBottom}%`,
                  transform: `translate(-50%, 0) scale(${frame.heroScale}) rotate(${frame.heroTiltDeg}deg)`,
                }}
              >
                {isFinal ? (
                  <div className="landscape-cutscene-sprite">
                    <PixelSprite
                      character={character}
                      mode="BATTLE"
                      anim={finalFormAnim}
                      size={168}
                      formMode="FINAL"
                      customImageUrl={customImageUrl}
                    />
                  </div>
                ) : (
                  <RyukiSpriteCanvas
                    source={frame.ryukiSource}
                    className="w-[clamp(118px,32dvh,228px)] h-[clamp(118px,32dvh,228px)]"
                  />
                )}

                {/* Ground contact shadow when planted */}
                {(frame.stage === 'ENTRANCE' ||
                  frame.stage === 'ORBIT' ||
                  frame.stage === 'VICTORY') && (
                  <div className="w-[50%] h-2 -mt-2 bg-black/65" />
                )}
              </div>

              {/* ===============================================================
                  DEPTH LAYER B: DRAGREDER FRONT (z >= 0 — sweeps IN FRONT of Ryuki!)
                 =============================================================== */}
              <canvas
                ref={dragonFrontCanvasRef}
                width={DX_W}
                height={DX_H}
                className="pointer-events-none absolute inset-0 w-full h-full pixelated z-30"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {/* Screen-Space Impact Comic Popups (unscaled by camera zoom) */}
            {frame.stage === 'IMPACT' &&
              HIT_POPUPS_RYUKI.map((pop) => (
                <div
                  key={pop.id}
                  className="pointer-events-none absolute z-40 animate-ult-hit-pop"
                  style={{
                    top: pop.top,
                    left: pop.left,
                    animationDelay: `${pop.delay}ms`,
                  }}
                >
                  <div
                    className={`px-2.5 sm:px-5 py-1 sm:py-1.5 bg-gradient-to-r ${pop.bg} border-2 font-black italic text-base sm:text-3xl text-white tracking-wider shadow-[4px_4px_0_#090A0F] landscape-cutscene-pop`}
                    style={{
                      fontFamily: 'var(--font-display)',
                      borderColor: pop.border,
                      textShadow: '2px 2px 0 #090A0F',
                    }}
                  >
                    {pop.text}
                  </div>
                </div>
              ))}
          </div>

          {/* Fixed Bottom Letterbox Banner */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 bg-black/92 border-t border-red-500/60 flex items-center justify-center shrink-0">
            <span
              className="text-xs sm:text-lg md:text-xl font-black tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {frame.stage === 'VICTORY'
                ? 'ADVENT! · DRAGON RIDER KICK!'
                : frame.stage === 'IMPACT'
                  ? 'FINAL VENT IMPACT!'
                  : frame.stage === 'FLAME_CHARGE'
                    ? 'DRAGREDER · FLAME BREATH CHARGE!'
                    : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </>
      )}

      {/* Brief White-Hot Hit-Stop Flash */}
      {frame.impactFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[85] bg-amber-100"
          style={{ opacity: frame.impactFlashAlpha }}
        />
      )}
    </div>
  );
};

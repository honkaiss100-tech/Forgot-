import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  FAIZ_FINISHER_SPRITES,
  FaizFinisherPose,
} from '../data/faizFinisherSprites';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

type CutscenePhase = 'CHARGE' | 'CUTIN' | 'ACTION';
type FaizActionStage =
  | 'PHOTON_CHARGE'
  | 'TAKEOFF'
  | 'TARGET_LOCK'
  | 'CRIMSON_CONE'
  | 'PENETRATION'
  | 'PHI_REVEAL'
  | 'FINISH';

type FaizCharacterPose = Exclude<FaizFinisherPose, 'PHI'>;

const FAIZ_CREST_EMBLEM = '/assets/emblems/04_faiz.png';

// Preserved Phase 1 & Phase 2 timings (ms)
// CHARGE (0–740ms) + CUTIN (740–1800ms) + ACTION (1800–8550ms, 6.75s Crimson Smash)
const PHASE_CUTIN_MS = 740;
const PHASE_ACTION_MS = 1800;
const ACTION_DURATION_MS = 6750;
export const FAIZ_ULTIMATE_DURATION_MS = PHASE_ACTION_MS + ACTION_DURATION_MS; // 8550ms

// Action timeline markers (seconds relative to ACTION start, immediately after CUTIN)
const T_CHARGE_END = 0.6; // 0.00–0.60s: Phase 1 — Photon Charge close-up
const T_TAKEOFF_END = 1.4; // 0.60–1.40s: Phase 2 — Low-angle leap & apex hold
const T_LOCK_END = 2.3; // 1.40–2.30s: Phase 3 — Needle projectile shot & embed lock
const T_CONE_END = 3.25; // 2.30–3.25s: Phase 4 — Laser-mesh cone expands from pinned needle
const T_CONTACT_AT = 3.52; // 3.25–3.52s: Rapid dive into cone axis & initial impact
const T_DRILL_HOLD_END = 4.5; // 3.52–4.50s: ~0.98s planted kick-hold / grinding drill!
const T_PENETRATE_END = 4.8; // 4.50–4.80s: Clean surge pierce-through to right side
const T_PHI_END = 5.55; // 4.80–5.55s: Phase 6 — Silent red Φ reveal on motionless enemy
const T_BLUE_FLAME_AT = 5.81; // Delayed Orphnoch-inspired BLUE FLAME destruction behind Faiz
const T_ENEMY_GONE_AT = 6.21;
const T_ACTION_END = 6.75; // 5.55–6.75s: Phase 7 — Calm Faiz wrist-flick finish & blue flames

// Fixed world coordinates (% of stage viewport)
// Faiz starts on the left (22%), penetrates straight through enemy (54%), lands right (77%)!
const FAIZ_START_X = 22;
const ENEMY_WORLD_X = 54;
const ENEMY_WORLD_BOTTOM = 18;
const FAIZ_FINISH_X = 77;
const GROUND_Y_BOTTOM = 16;

// Virtual pixel resolution for world-space Crimson Cone / Photon Stream / Blue Flame FX
const FX_W = 400;
const FX_H = 225;

// Ordered progress steps for top letterbox indicator
const ACTION_PROGRESS_STEPS: Array<{ stage: FaizActionStage; label: string }> = [
  { stage: 'PHOTON_CHARGE', label: 'EXCEED CHARGE' },
  { stage: 'TAKEOFF', label: 'TAKEOFF' },
  { stage: 'TARGET_LOCK', label: 'TARGET LOCK' },
  { stage: 'CRIMSON_CONE', label: 'CRIMSON CONE' },
  { stage: 'PENETRATION', label: 'PENETRATION' },
  { stage: 'PHI_REVEAL', label: 'Φ REVEAL' },
  { stage: 'FINISH', label: 'Φ COMPLETE' },
];

export function getFaizUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(FAIZ_ULTIMATE_DURATION_MS * scale);
}

// Deterministic ambient sparks, narrow red speed lines & landing dust
const PHOTON_SPARKS = Array.from({ length: 20 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 23 + 7) % 90) + 5,
  delayMs: (idx * 80) % 900,
  sizePx: idx % 3 === 0 ? 5 : 3,
  color: idx % 3 === 0 ? '#FFFFFF' : idx % 2 === 0 ? '#EF4444' : '#FCA5A5',
}));

const NARROW_RED_SPEED_LINES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  topPct: 6 + idx * 6.4,
  leftOffsetPct: ((idx * 17) % 36) - 18,
  widthPct: 24 + ((idx * 19) % 42),
  opacity: 0.4 + ((idx * 7) % 5) * 0.1,
  color: idx % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(239,68,68,0.82)',
}));

const LANDING_DUST = [
  { id: 0, dx: -34, dy: 4, size: 11 },
  { id: 1, dx: -16, dy: -3, size: 9 },
  { id: 2, dx: 18, dy: 3, size: 11 },
  { id: 3, dx: 34, dy: -3, size: 12 },
];

// Deterministic blue Orphnoch-inspired flame plumes & ash particles (Faiz ONLY!)
const BLUE_FLAME_SEEDS = Array.from({ length: 26 }, (_, idx) => ({
  id: idx,
  dx: ((idx - 12.5) * 3.1) + Math.sin(idx * 2.3) * 4,
  height: 22 + ((idx * 17) % 36),
  width: idx % 3 === 0 ? 8 : idx % 2 === 0 ? 6 : 4,
  speed: 1.6 + ((idx * 7) % 5) * 0.25,
  delay: (idx * 0.04) % 0.28,
}));

const BLUE_EMBER_SEEDS = Array.from({ length: 22 }, (_, idx) => ({
  id: idx,
  angle: (idx / 22) * Math.PI * 2 + (idx % 3) * 0.12,
  speed: 18 + ((idx * 13) % 38),
  size: idx % 4 === 0 ? 4 : idx % 2 === 0 ? 3 : 2,
  color:
    idx % 4 === 0
      ? '#FFFFFF'
      : idx % 3 === 0
        ? '#7DD3FC'
        : idx % 2 === 0
          ? '#38BDF8'
          : '#2563EB',
}));

// Deterministic stepped Photon block streaks for Crimson Smash drill hold (inspired by 65E3592B)
const DRILL_BLOCK_SEEDS = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  lane: ((idx * 7) % 11) / 5 - 1, // -1 .. +1 across cone cross-section
  offset: (idx * 0.173) % 1,
  speed: 2.3 + ((idx * 5) % 4) * 0.45,
  len: 10 + ((idx * 11) % 16),
  thickness: idx % 4 === 0 ? 4 : idx % 2 === 0 ? 3 : 2,
  color:
    idx % 5 === 0
      ? '#FFFFFF'
      : idx % 4 === 0
        ? '#FEF08A'
        : idx % 2 === 0
          ? '#F97316'
          : '#EF4444',
}));

// Deterministic shatter shards when Faiz finally pierces through the enemy
const CONE_SHARD_SEEDS = Array.from({ length: 18 }, (_, idx) => ({
  id: idx,
  angle: -0.9 + (idx / 17) * 1.8 + Math.sin(idx * 3.1) * 0.18,
  speed: 26 + ((idx * 19) % 44),
  size: idx % 3 === 0 ? 4 : 2,
  color: idx % 3 === 0 ? '#FFFFFF' : idx % 2 === 0 ? '#FCA5A5' : '#EF4444',
}));

// Easing helpers
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}
function easeOutQuad(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) * (1 - c);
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

// =========================================================================
// Offscreen pixel sprite cache (12 sharp converted poses + preserved PHI)
// =========================================================================
const faizPoseCanvasCache = new Map<FaizFinisherPose, HTMLCanvasElement>();

function getFaizPoseCanvas(pose: FaizFinisherPose): HTMLCanvasElement {
  const cached = faizPoseCanvasCache.get(pose);
  if (cached) return cached;
  const sprite = FAIZ_FINISHER_SPRITES[pose];
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < sprite.height; y++) {
      const row = sprite.matrix[y];
      if (!row) continue;
      for (let x = 0; x < sprite.width; x++) {
        const col = row[x];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  faizPoseCanvasCache.set(pose, canvas);
  return canvas;
}

const FaizPixelPoseCanvas: React.FC<{
  pose: FaizFinisherPose;
  className?: string;
}> = ({ pose, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sprite = FAIZ_FINISHER_SPRITES[pose];
  const drawSize = 186;
  const unitScale = pose === 'PHI' ? (drawSize * 0.88) / 58 : (drawSize * 0.86) / 64;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src = getFaizPoseCanvas(pose);
    ctx.clearRect(0, 0, drawSize, drawSize);
    ctx.imageSmoothingEnabled = false;

    let drawW = Math.round(sprite.width * unitScale);
    let drawH = Math.round(sprite.height * unitScale);
    if (drawW > drawSize * 0.96) {
      const shrink = (drawSize * 0.96) / drawW;
      drawW = Math.round(drawW * shrink);
      drawH = Math.round(drawH * shrink);
    }
    const drawX = Math.round((drawSize - drawW) / 2);
    if (pose === 'PHI') {
      const drawY = Math.round((drawSize - drawH) / 2);
      ctx.drawImage(src, 0, 0, sprite.width, sprite.height, drawX, drawY, drawW, drawH);
      return;
    }
    const groundY = Math.round(drawSize * 0.95);
    const gapOffset = Math.round(sprite.bottomGapPx * unitScale);
    const drawY = Math.max(2, groundY - drawH - gapOffset);

    ctx.drawImage(src, 0, 0, sprite.width, sprite.height, drawX, drawY, drawW, drawH);
  }, [pose, sprite.width, sprite.height, sprite.bottomGapPx, unitScale]);

  return (
    <canvas
      ref={canvasRef}
      width={drawSize}
      height={drawSize}
      className={`pixelated select-none ${className}`}
    />
  );
};

// =========================================================================
// World-space Faiz state & cinematic camera timeline
// =========================================================================
interface ActionFrameState {
  stage: FaizActionStage;
  pose: FaizCharacterPose;
  tSec: number;
  heroX: number;
  heroBottom: number;
  heroScale: number;
  heroJitterX: number;
  heroJitterY: number;
  camFocusX: number;
  camFocusY: number;
  camZoom: number;
  camTiltDeg: number;
  shakeX: number;
  shakeY: number;
  isHitStop: boolean;
  floorParallaxPct: number;
  dimOverlayAlpha: number;
  photonFlowProgress: number; // 0..1 Belt -> Right Ankle Pointer flow
  photonFlowAlpha: number;
  needleProgress: number; // 0..1 Needle projectile flight from ankle -> enemy
  needleEmbedded: boolean; // True once needle has pinned into enemy
  needleAlpha: number;
  beamLockProgress: number; // 0..1 Impact burst & contracting reticle on pinned needle
  beamLockAlpha: number;
  coneProgress: number; // 0..1 Laser-mesh cone expansion outward from pinned needle
  coneCollapse: number; // 0..1 Shatter/fade progress after pierce-through
  coneAlpha: number;
  drillHoldIntensity: number; // 0..1 Blazing 65E3592B drill cone intensity during ~1s kick hold
  coneShatter: number; // 0..1 Burst shard progress when piercing through
  speedLinesAlpha: number;
  afterimageCount: number;
  enemyHit: boolean;
  enemyPushPx: number;
  enemyGone: boolean;
  phiVisible: boolean;
  phiBrightness: number; // 0..1
  phiScale: number;
  blueFlameActive: boolean;
  blueFlameProgress: number; // 0..1
  impactFlashColor: string;
  impactFlashAlpha: number;
  landingDustAlpha: number;
  particleFade: number;
  textBanner: 'NONE' | 'EXCEED_CHARGE' | 'CRIMSON_SMASH' | 'PHI_COMPLETE';
}

function computeActionFrame(tRaw: number, allowDestruction: boolean): ActionFrameState {
  const t = Math.max(0, Math.min(T_ACTION_END, tRaw));

  let stage: FaizActionStage = 'PHOTON_CHARGE';
  let pose: FaizCharacterPose = 'POINTER_ATTACH';
  let heroX = FAIZ_START_X;
  let heroBottom = GROUND_Y_BOTTOM;
  let heroScale = 1.06;
  let heroJitterX = 0;
  let heroJitterY = 0;

  let camFocusX = 24;
  let camFocusY = 66;
  let camZoom = 1.24;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let isHitStop = false;
  let floorParallaxPct = 0;
  let dimOverlayAlpha = 0;
  let photonFlowProgress = 0;
  let photonFlowAlpha = 0;
  let needleProgress = 0;
  let needleEmbedded = false;
  let needleAlpha = 0;
  let beamLockProgress = 0;
  let beamLockAlpha = 0;
  let coneProgress = 0;
  let coneCollapse = 0;
  let coneAlpha = 0;
  let drillHoldIntensity = 0;
  let coneShatter = 0;
  let speedLinesAlpha = 0;
  let afterimageCount = 0;

  let enemyHit = false;
  let enemyPushPx = 0;
  let enemyGone = false;
  let phiVisible = false;
  let phiBrightness = 0;
  let phiScale = 1;
  let blueFlameActive = false;
  let blueFlameProgress = 0;
  let impactFlashColor = '#FEE2E2';
  let impactFlashAlpha = 0;
  let landingDustAlpha = 0;
  let particleFade = 1;
  let textBanner: ActionFrameState['textBanner'] = 'NONE';

  if (t < T_CHARGE_END) {
    // PHASE 1 (0.00–0.60s): PHOTON CHARGE CLOSE-UP
    // Zoom toward Faiz Driver belt & right-ankle Faiz Pointer as Photon Blood flows!
    stage = 'PHOTON_CHARGE';
    const p = clamp01(t / T_CHARGE_END);
    pose = p < 0.34 ? 'POINTER_ATTACH' : p < 0.78 ? 'EXCEED' : 'TRANSFER';
    heroX = FAIZ_START_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = 1.08;

    const zoomIn = easeOutCubic(Math.min(1, p / 0.45));
    camFocusX = lerp(29, FAIZ_START_X - 0.8, zoomIn);
    camFocusY = lerp(63, 72.5, zoomIn);
    camZoom = lerp(1.24, 2.08, zoomIn);
    camTiltDeg = 0;

    photonFlowProgress = easeInOutCubic(p);
    photonFlowAlpha = p < 0.08 ? p / 0.08 : p > 0.92 ? (1 - p) / 0.08 : 1;
    textBanner = 'EXCEED_CHARGE';
  } else if (t < T_TAKEOFF_END) {
    // PHASE 2 (0.60–1.40s): LOW-ANGLE TAKEOFF -> AIRBORNE APEX HOLD
    // Keep apex at heroBottom=43% so Faiz's full helmet & horns never clip at the top edge!
    stage = 'TAKEOFF';
    const p = clamp01((t - T_CHARGE_END) / (T_TAKEOFF_END - T_CHARGE_END));
    if (p < 0.14) {
      pose = 'TRANSFER';
      heroX = FAIZ_START_X;
      heroBottom = GROUND_Y_BOTTOM;
    } else if (p < 0.76) {
      pose = 'TAKEOFF';
      const lp = clamp01((p - 0.14) / 0.62);
      const leapArc = 1 - Math.pow(1 - lp, 2.2);
      heroX = lerp(FAIZ_START_X, 26, easeOutQuad(lp));
      heroBottom = lerp(GROUND_Y_BOTTOM, 42, leapArc);
      afterimageCount = 2;
      speedLinesAlpha = Math.sin(lp * Math.PI) * 0.42;
    } else {
      pose = 'APEX_HOLD';
      const ap = clamp01((p - 0.76) / 0.24);
      heroX = lerp(26, 27, easeOutCubic(ap));
      heroBottom = lerp(42, 43.5, easeOutCubic(ap));
    }

    camFocusX = lerp(FAIZ_START_X, 39, easeOutQuad(p));
    camFocusY = lerp(69, 51, easeOutCubic(p));
    camZoom = lerp(1.36, 1.03, easeOutCubic(p));
    camTiltDeg = lerp(-2.2, 0, easeOutQuad(p));
    floorParallaxPct = easeInQuad(p) * 26;
  } else if (t < T_LOCK_END) {
    // PHASE 3 (1.40–2.30s): NEEDLE SHOT & EMBED LOCK
    // Fires a crisp short needle projectile from right-ankle Pointer -> embeds into enemy!
    stage = 'TARGET_LOCK';
    pose = 'APEX_HOLD';
    const p = clamp01((t - T_TAKEOFF_END) / (T_LOCK_END - T_TAKEOFF_END));
    heroX = 27;
    heroBottom = 43.5 + Math.sin(p * Math.PI) * 1.1;
    heroScale = 1.05;

    // Frame BOTH full airborne Faiz (left) & target enemy (right) with generous headroom!
    const panP = easeInOutCubic(Math.min(1, p / 0.56));
    camFocusX = lerp(39, 42, panP);
    camFocusY = lerp(51, 52.5, panP);
    camZoom = lerp(1.03, 1.07, panP);
    camTiltDeg = lerp(0, 1.1, panP);

    floorParallaxPct = 22;
    dimOverlayAlpha = Math.sin(Math.min(1, p * 1.35) * Math.PI * 0.5) * 0.42;

    const flightEnd = 0.42;
    needleAlpha = 1;
    if (p < flightEnd) {
      needleProgress = easeInQuad(p / flightEnd);
      needleEmbedded = false;
      beamLockAlpha = 0;
      beamLockProgress = 0;
    } else {
      needleProgress = 1;
      needleEmbedded = true;
      const lp = clamp01((p - flightEnd) / (1 - flightEnd));
      beamLockProgress = easeOutCubic(lp);
      beamLockAlpha = 1;
      // Tiny pin-impact micro-kick on enemy torso
      if (lp < 0.22) {
        enemyPushPx = Math.sin((lp / 0.22) * Math.PI) * 4;
      }
    }
  } else if (t < T_CONE_END) {
    // PHASE 4 (2.30–3.25s): EXPANDING LASER-MESH CONE
    // Blooms outward from the PINNED NEEDLE on the enemy back toward airborne Faiz!
    stage = 'CRIMSON_CONE';
    const p = clamp01((t - T_LOCK_END) / (T_CONE_END - T_LOCK_END));
    pose = p < 0.28 ? 'APEX_HOLD' : 'KICK_PREP';
    heroX = lerp(27, 28, easeOutCubic(p));
    heroBottom = lerp(43.5, 42, easeOutCubic(p));
    heroScale = lerp(1.05, 1.08, p);

    // Keep Faiz's entire helmet & enemy label comfortably inside the viewport!
    camFocusX = lerp(42, 41.5, easeOutCubic(Math.min(1, p / 0.48)));
    camFocusY = lerp(52.5, 53.5, easeOutCubic(Math.min(1, p / 0.48)));
    camZoom = lerp(1.07, 1.11, easeInOutCubic(p));
    camTiltDeg = lerp(1.1, 2.2, p);

    floorParallaxPct = lerp(22, 12, p);
    dimOverlayAlpha = lerp(0.42, 0.34, p);
    needleAlpha = 1;
    needleProgress = 1;
    needleEmbedded = true;
    beamLockAlpha = Math.max(0, 1 - p * 2.6);
    beamLockProgress = 1;
    coneProgress = easeOutCubic(Math.min(1, p / 0.72));
    coneAlpha = p < 0.06 ? p / 0.06 : 1;
  } else if (t < T_PENETRATE_END) {
    // PHASE 5 (3.25–4.80s): CRIMSON SMASH DIVE -> ~0.98s DRILL HOLD -> PIERCE THROUGH!
    stage = 'PENETRATION';
    const isBeforeContact = t < T_CONTACT_AT;
    const isDrillHold = t >= T_CONTACT_AT && t < T_DRILL_HOLD_END;
    isHitStop = isDrillHold && t < T_CONTACT_AT + 0.09;

    if (isBeforeContact) {
      // Rapid dive straight down the expanded laser-mesh cone toward the pinned enemy!
      const p = clamp01((t - T_CONE_END) / (T_CONTACT_AT - T_CONE_END));
      pose = p < 0.5 ? 'KICK' : 'DRILL';
      const accel = easeInCubic(p);
      heroX = lerp(28, ENEMY_WORLD_X - 7.5, accel);
      heroBottom = lerp(42, 20, accel);
      heroScale = lerp(1.08, 1.15, p);

      camFocusX = lerp(41.5, ENEMY_WORLD_X - 3.5, easeOutQuad(p));
      camFocusY = lerp(53.5, 64, easeOutQuad(p));
      camZoom = lerp(1.11, 1.34, easeInQuad(p));
      camTiltDeg = lerp(2.2, 3.2, p);

      coneProgress = 1;
      coneAlpha = 1;
      drillHoldIntensity = p * 0.65;
      needleAlpha = 1 - p * 0.5;
      needleProgress = 1;
      needleEmbedded = true;
      speedLinesAlpha = 0.85;
      afterimageCount = 3;
      dimOverlayAlpha = 0.3;
      floorParallaxPct = lerp(12, 0, easeInQuad(p));
      textBanner = 'CRIMSON_SMASH';
    } else if (isDrillHold) {
      // ~0.98s KICK-HOLD / GRINDING DRILL (65E3592B reference)!
      // Faiz stays locked kicking hard into the monster with roaring Photon drill cone!
      const hp = clamp01((t - T_CONTACT_AT) / (T_DRILL_HOLD_END - T_CONTACT_AT));
      pose = 'DRILL';
      // Press very subtly deeper as tension peaks right before piercing through!
      heroX = lerp(ENEMY_WORLD_X - 7.5, ENEMY_WORLD_X - 5.2, easeInCubic(hp));
      heroBottom = lerp(20, 19.5, hp);
      heroScale = lerp(1.16, 1.22, hp);

      // High-frequency kinetic grind vibration on Faiz!
      const jMag = 1.6 + hp * 2.2;
      heroJitterX = Math.sin(t * 240) * jMag;
      heroJitterY = Math.cos(t * 210) * jMag * 0.7;

      camFocusX = lerp(ENEMY_WORLD_X - 3.5, ENEMY_WORLD_X - 2, easeOutQuad(hp));
      camFocusY = 64;
      camZoom = lerp(1.34, 1.44, easeInOutCubic(hp));
      camTiltDeg = lerp(3.2, 2.4, hp);

      // Strong impact shake on contact -> sustained rhythmic grind shake -> ramping peak
      const shakeMag =
        hp < 0.14
          ? lerp(8.5, 2.6, hp / 0.14)
          : 2.0 + hp * 2.8;
      shakeX = Math.sin(t * 195) * shakeMag;
      shakeY = Math.cos(t * 175) * shakeMag * 0.65;

      coneProgress = 1;
      coneAlpha = 1;
      drillHoldIntensity = 0.75 + 0.25 * Math.sin(hp * Math.PI * 6) + hp * 0.2;
      speedLinesAlpha = 0.55 + hp * 0.3;
      dimOverlayAlpha = 0.32;
      enemyHit = true;
      enemyPushPx = lerp(4, 11, easeOutQuad(hp)) + Math.sin(t * 230) * (1.2 + hp * 1.4);

      if (hp < 0.13) {
        impactFlashColor = '#FEE2E2';
        impactFlashAlpha = (1 - hp / 0.13) * 0.75;
      } else if (hp > 0.92) {
        // Pre-pierce white-hot build-up flare
        impactFlashColor = '#FEF2F2';
        impactFlashAlpha = ((hp - 0.92) / 0.08) * 0.32;
      }
      textBanner = hp < 0.58 ? 'CRIMSON_SMASH' : 'NONE';
    } else {
      // Climactic clean PIERCE THROUGH enemy to opposite right side!
      const pp = clamp01((t - T_DRILL_HOLD_END) / (T_PENETRATE_END - T_DRILL_HOLD_END));
      pose = 'PENETRATE';
      heroX = lerp(ENEMY_WORLD_X - 5.2, FAIZ_FINISH_X, easeOutCubic(pp));
      heroBottom = lerp(19.5, GROUND_Y_BOTTOM + 6, pp);
      heroScale = lerp(1.19, 1.07, pp);

      camFocusX = lerp(ENEMY_WORLD_X - 2, ENEMY_WORLD_X + 7, easeOutQuad(pp));
      camFocusY = lerp(64, 65, pp);
      camZoom = lerp(1.44, 1.32, easeOutCubic(pp));
      camTiltDeg = lerp(2.4, 0, easeOutCubic(pp));

      coneProgress = 1;
      coneCollapse = easeOutQuad(pp);
      coneAlpha = Math.max(0, 1 - pp * 1.35);
      drillHoldIntensity = Math.max(0, 1 - pp * 2.2);
      coneShatter = easeOutCubic(pp);
      speedLinesAlpha = (1 - pp) * 0.75;
      afterimageCount = 2;
      enemyHit = true;
      enemyPushPx = lerp(14, 6, easeOutQuad(pp));

      if (pp < 0.25) {
        const mag = (1 - pp / 0.25) * 9.0;
        shakeX = Math.sin(t * 220) * mag;
        shakeY = Math.cos(t * 190) * mag * 0.65;
        impactFlashColor = '#FFFFFF';
        impactFlashAlpha = (1 - pp / 0.25) * 0.68;
      }
    }
  } else if (t < T_PHI_END) {
    // PHASE 6 (4.80–5.55s): SILENT PHI REVEAL
    // Deliberate stillness! Enemy stands motionless as red Φ symbol glows brighter.
    stage = 'PHI_REVEAL';
    const p = clamp01((t - T_PENETRATE_END) / (T_PHI_END - T_PENETRATE_END));
    pose = p < 0.3 ? 'AIR_RECOVERY' : 'LANDING';
    heroX = FAIZ_FINISH_X;
    heroBottom = p < 0.3 ? lerp(GROUND_Y_BOTTOM + 6, GROUND_Y_BOTTOM, p / 0.3) : GROUND_Y_BOTTOM;
    heroScale = 1.06;

    landingDustAlpha =
      p < 0.25 ? 0 : p < 0.45 ? (p - 0.25) / 0.2 : Math.max(0, 1 - (p - 0.45) * 3.2);

    camFocusX = lerp(ENEMY_WORLD_X + 7, ENEMY_WORLD_X + 2, easeOutCubic(p));
    camFocusY = 65;
    camZoom = lerp(1.32, 1.48, easeOutCubic(p));
    camTiltDeg = 0;

    dimOverlayAlpha = lerp(0.18, 0.34, p);
    phiVisible = true;
    phiBrightness = easeInOutCubic(p);
    phiScale = lerp(0.86, 1.08, easeOutCubic(p));
    textBanner = 'NONE';
  } else {
    // PHASE 7 (5.55–6.75s): SIGNATURE FAIZ FINISH
    // Calm casual wrist-flick pose facing right; delayed BLUE FLAME Orphnoch destruction behind Faiz!
    stage = 'FINISH';
    const p = clamp01((t - T_PHI_END) / (T_ACTION_END - T_PHI_END));
    pose = 'RECOVERY';
    heroX = FAIZ_FINISH_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.06, 1.09, easeOutCubic(Math.min(1, p * 2.5)));

    camFocusX = lerp(ENEMY_WORLD_X + 2, 54, easeOutCubic(p));
    camFocusY = lerp(65, 59, easeOutCubic(p));
    camZoom = lerp(1.48, 0.98, easeInOutCubic(p));
    camTiltDeg = 0;

    const blueStarted = t >= T_BLUE_FLAME_AT;
    if (!blueStarted) {
      phiVisible = true;
      phiBrightness = 1.0;
      phiScale = 1.12;
      dimOverlayAlpha = 0.28;
    } else if (allowDestruction) {
      blueFlameActive = true;
      blueFlameProgress = clamp01((t - T_BLUE_FLAME_AT) / (T_ACTION_END - T_BLUE_FLAME_AT));
      enemyGone = t >= T_ENEMY_GONE_AT;
      phiVisible = blueFlameProgress < 0.16;
      phiBrightness = Math.max(0, 1 - blueFlameProgress * 6.5);
      phiScale = 1.18 + blueFlameProgress * 0.6;
      dimOverlayAlpha = lerp(0.24, 0, blueFlameProgress);

      const bfSec = t - T_BLUE_FLAME_AT;
      if (bfSec < 0.32) {
        const mag = (1 - bfSec / 0.32) * 8.5;
        shakeX = Math.sin(t * 170) * mag;
        shakeY = Math.cos(t * 150) * mag * 0.65;
      }
      if (bfSec < 0.12) {
        impactFlashColor = '#E0F2FE';
        impactFlashAlpha = (1 - bfSec / 0.12) * 0.58;
      }
      textBanner = 'PHI_COMPLETE';
    } else {
      const np = clamp01((t - T_BLUE_FLAME_AT) / (T_ACTION_END - T_BLUE_FLAME_AT));
      phiVisible = np < 0.55;
      phiBrightness = Math.max(0, 1 - np * 1.9);
      phiScale = 1.08 + np * 0.25;
      dimOverlayAlpha = lerp(0.24, 0, np);
      enemyHit = np < 0.3;
      textBanner = 'PHI_COMPLETE';
    }

    particleFade = p < 0.5 ? 1 : lerp(1, 0.15, (p - 0.5) / 0.5);
  }

  return {
    stage,
    pose,
    tSec: t,
    heroX,
    heroBottom,
    heroScale,
    heroJitterX,
    heroJitterY,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    isHitStop,
    floorParallaxPct,
    dimOverlayAlpha,
    photonFlowProgress,
    photonFlowAlpha,
    needleProgress,
    needleEmbedded,
    needleAlpha,
    beamLockProgress,
    beamLockAlpha,
    coneProgress,
    coneCollapse,
    coneAlpha,
    drillHoldIntensity,
    coneShatter,
    speedLinesAlpha,
    afterimageCount,
    enemyHit,
    enemyPushPx,
    enemyGone,
    phiVisible,
    phiBrightness,
    phiScale,
    blueFlameActive,
    blueFlameProgress,
    impactFlashColor,
    impactFlashAlpha,
    landingDustAlpha,
    particleFade,
    textBanner,
  };
}

// =========================================================================
// World-space Photon Blood Stream, Targeting Beam & Perspective Crimson Cone
// =========================================================================
function drawPixelSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  size = 2
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / size));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(
      Math.round((x0 + dx * t) / size) * size,
      Math.round((y0 + dy * t) / size) * size,
      size,
      size
    );
  }
}

function drawFaizTechEffects(
  ctx: CanvasRenderingContext2D,
  f: ActionFrameState
) {
  ctx.clearRect(0, 0, FX_W, FX_H);
  ctx.imageSmoothingEnabled = false;

  const enemyX = (ENEMY_WORLD_X / 100) * FX_W;
  const enemyY = ((100 - ENEMY_WORLD_BOTTOM - 12) / 100) * FX_H;

  // Approximate right-ankle Faiz Pointer coordinates on screen based on current pose!
  const heroCenterX = (f.heroX / 100) * FX_W;
  const heroBottomY = ((100 - f.heroBottom) / 100) * FX_H;

  // Phase 1: Photon Blood flow from Faiz Driver belt -> Right thigh -> Right Ankle Pointer
  if (f.photonFlowAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = f.photonFlowAlpha;
    const beltX = heroCenterX;
    const beltY = heroBottomY - 34;
    const kneeX = heroCenterX - 8;
    const kneeY = heroBottomY - 22;
    const ankleX = heroCenterX - 13;
    const ankleY = heroBottomY - 9;

    // Subtle dark crimson Photon track lines
    drawPixelSegment(ctx, beltX, beltY, kneeX, kneeY, '#7F1D1D', 2);
    drawPixelSegment(ctx, kneeX, kneeY, ankleX, ankleY, '#7F1D1D', 2);

    // Bright traveling Photon Blood packet moving Belt -> Knee -> Faiz Pointer
    const p = f.photonFlowProgress;
    const pktX = p < 0.5 ? lerp(beltX, kneeX, p * 2) : lerp(kneeX, ankleX, (p - 0.5) * 2);
    const pktY = p < 0.5 ? lerp(beltY, kneeY, p * 2) : lerp(kneeY, ankleY, (p - 0.5) * 2);

    // Illuminated trail up to packet
    drawPixelSegment(ctx, beltX, beltY, p < 0.5 ? pktX : kneeX, p < 0.5 ? pktY : kneeY, '#EF4444', 2);
    if (p >= 0.5) {
      drawPixelSegment(ctx, kneeX, kneeY, pktX, pktY, '#EF4444', 2);
    }

    ctx.fillStyle = '#EF4444';
    ctx.fillRect(Math.round(pktX - 4), Math.round(pktY - 4), 8, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(pktX - 2), Math.round(pktY - 2), 4, 4);

    // Faiz Driver glow ring
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(beltX - 5), Math.round(beltY - 3), 10, 6);

    // Concentrated terminal red flash at Right-Ankle Faiz Pointer on arrival
    if (p > 0.62) {
      const charge = clamp01((p - 0.62) / 0.38);
      const r = Math.round(3 + charge * 7);
      ctx.fillStyle = 'rgba(239,68,68,0.5)';
      ctx.fillRect(Math.round(ankleX - r), Math.round(ankleY - r), r * 2, r * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(ankleX - 2), Math.round(ankleY - 2), 4, 4);
    }
    ctx.restore();
  }

  // Phase 3: Shot Needle Projectile from Right-Ankle Pointer -> Pins into Enemy!
  // (No long continuous laser beam stretching across the screen!)
  if (f.needleAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = f.needleAlpha;
    const ptrX = (27 / 100) * FX_W + 9;
    const ptrY = ((100 - 43.5) / 100) * FX_H - 11;
    const dx = enemyX - ptrX;
    const dy = enemyY - ptrY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;

    if (!f.needleEmbedded) {
      // Flying sharp red-white needle/dart projectile (~22px long)
      const tipX = lerp(ptrX, enemyX, f.needleProgress);
      const tipY = lerp(ptrY, enemyY, f.needleProgress);
      const tailLen = 22;
      const tailX = tipX - nx * tailLen;
      const tailY = tipY - ny * tailLen;

      // Muzzle spark flash right when launched
      if (f.needleProgress < 0.28) {
        const mr = Math.round((1 - f.needleProgress / 0.28) * 6 + 2);
        ctx.fillStyle = 'rgba(239,68,68,0.65)';
        ctx.fillRect(Math.round(ptrX - mr), Math.round(ptrY - mr), mr * 2, mr * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(ptrX - 2), Math.round(ptrY - 2), 4, 4);
      }

      // Faint separated Photon wake sparks behind dart
      for (let s = 1; s <= 4; s++) {
        const sx = tipX - nx * (tailLen + s * 9);
        const sy = tipY - ny * (tailLen + s * 9);
        if ((sx - ptrX) * nx + (sy - ptrY) * ny < 0) continue;
        ctx.fillStyle = s % 2 === 0 ? '#FCA5A5' : '#EF4444';
        ctx.globalAlpha = f.needleAlpha * (0.65 - s * 0.13);
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
      }
      ctx.globalAlpha = f.needleAlpha;

      // Sharp tapered dart body + blazing white needle tip
      drawPixelSegment(ctx, tailX, tailY, tipX, tipY, 'rgba(239,68,68,0.55)', 3);
      drawPixelSegment(ctx, tailX + nx * 4, tailY + ny * 4, tipX, tipY, '#EF4444', 2);
      drawPixelSegment(ctx, tailX + nx * 10, tailY + ny * 10, tipX, tipY, '#FFFFFF', 1.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(tipX - 2), Math.round(tipY - 2), 4, 4);
    } else {
      // Needle visibly embedded/pinned in enemy torso glowing red-white!
      const pinBackX = enemyX - nx * 14;
      const pinBackY = enemyY - ny * 14;
      drawPixelSegment(ctx, pinBackX, pinBackY, enemyX, enemyY, '#EF4444', 2);
      drawPixelSegment(ctx, pinBackX + nx * 5, pinBackY + ny * 5, enemyX, enemyY, '#FFFFFF', 1);

      // Pulsing glowing pin node embedded in the monster
      const pulse = 0.65 + 0.35 * Math.sin(f.tSec * 24);
      const pr = Math.round(3 + pulse * 3);
      ctx.fillStyle = 'rgba(239,68,68,0.55)';
      ctx.fillRect(Math.round(enemyX - pr), Math.round(enemyY - pr), pr * 2, pr * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(enemyX - 2), Math.round(enemyY - 2), 4, 4);
    }
    ctx.restore();
  }

  // Phase 3b: Impact spark ring & contracting reticle on the pinned needle
  if (f.beamLockAlpha > 0.02 && f.needleEmbedded) {
    ctx.save();
    ctx.globalAlpha = f.beamLockAlpha;
    const rp = f.beamLockProgress;

    // Brief needle-embed spark burst
    if (rp < 0.35) {
      const sp = rp / 0.35;
      const sparkR = 4 + sp * 20;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(enemyX, enemyY, sparkR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Restrained contracting red targeting reticle centered on pinned enemy
    const radius = lerp(38, 17, rp);
    ctx.strokeStyle = rp > 0.86 ? '#FFFFFF' : '#EF4444';
    ctx.lineWidth = rp > 0.86 ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(enemyX, enemyY, radius, 0, Math.PI * 2);
    ctx.stroke();

    const br = radius * 0.78;
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 1.5;
    const bLen = 5;
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sy]) => {
      const bx = enemyX + sx * br;
      const by = enemyY + sy * br;
      ctx.beginPath();
      ctx.moveTo(bx, by - sy * bLen);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx - sx * bLen, by);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Phase 4 & 5: Expanding LASER-MESH CONE from Pinned Needle -> 65E3592B Crimson Smash Drill!
  if (f.coneAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = f.coneAlpha;

    // Cone apex ALWAYS stays razor-sharp & pinned INTO the monster!
    const apexX = enemyX;
    const apexY = enemyY;

    // Open mouth direction points cleanly back along Faiz's airborne dive axis!
    const airBootX = (28 / 100) * FX_W + 9;
    const airBootY = ((100 - 42) / 100) * FX_H - 11;
    const axisDx = airBootX - apexX;
    const axisDy = airBootY - apexY;
    const axisDist = Math.max(24, Math.hypot(axisDx, axisDy));
    const ux = axisDx / axisDist; // unit vector pointing from enemy -> back toward airborne Faiz
    const uy = axisDy / axisDist;
    const px = -uy; // perpendicular unit vector
    const py = ux;

    const drill = clamp01(f.drillHoldIntensity);
    const collapseScale = 1 - f.coneCollapse * 0.35;
    // During CRIMSON_CONE, expand outward from pinned needle back to Faiz's boot!
    // During drill hold (65E3592B!), extend wide past Faiz's shoulders so the fiery cone wraps him!
    const coneLen =
      (f.stage === 'PENETRATION'
        ? lerp(axisDist * 0.92, 118, Math.min(1, drill))
        : axisDist * 0.98) * f.coneProgress;
    const mouthX = apexX + ux * coneLen;
    const mouthY = apexY + uy * coneLen;
    const maxRadius =
      (f.stage === 'PENETRATION'
        ? lerp(28, 42, Math.min(1, drill))
        : 27) *
      f.coneProgress *
      collapseScale;
    const angle = Math.atan2(uy, ux);

    // 1. Translucent conical body fill (shifts from laser crimson net -> blazing red-orange-white drill!)
    const grad = ctx.createLinearGradient(apexX, apexY, mouthX, mouthY);
    if (drill > 0.15) {
      grad.addColorStop(0, `rgba(255, 255, 255, ${0.42 * drill})`);
      grad.addColorStop(0.22, `rgba(249, 115, 22, ${0.32 * drill + 0.1})`);
      grad.addColorStop(0.65, `rgba(220, 38, 38, ${0.28})`);
      grad.addColorStop(1, 'rgba(127, 29, 29, 0.08)');
    } else {
      grad.addColorStop(0, 'rgba(255, 240, 240, 0.35)');
      grad.addColorStop(0.25, 'rgba(239, 68, 68, 0.22)');
      grad.addColorStop(1, 'rgba(185, 28, 28, 0.08)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(mouthX + px * maxRadius, mouthY + py * maxRadius);
    ctx.lineTo(mouthX - px * maxRadius, mouthY - py * maxRadius);
    ctx.closePath();
    ctx.fill();

    // 2. Dense longitudinal LASER-MESH ribs radiating outward from the pinned needle!
    const ribCount = 10;
    const spin = f.tSec * (drill > 0.15 ? 4.8 : 1.15);
    for (let i = 0; i < ribCount; i++) {
      const theta = (i / ribCount) * Math.PI * 2 + spin;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const rx = mouthX + px * (maxRadius * sinT) + ux * (maxRadius * 0.28 * cosT);
      const ry = mouthY + py * (maxRadius * sinT) + uy * (maxRadius * 0.28 * cosT);
      const isFront = cosT >= -0.15;
      ctx.globalAlpha = f.coneAlpha * (isFront ? 0.92 : 0.42);
      const ribColor =
        drill > 0.35 && i % 3 === 0
          ? '#FEF08A'
          : isFront
            ? i % 2 === 0
              ? '#EF4444'
              : '#FCA5A5'
            : '#991B1B';
      drawPixelSegment(ctx, apexX, apexY, rx, ry, ribColor, isFront ? 1.5 : 1);
    }
    ctx.globalAlpha = f.coneAlpha;

    // 3. Cross-sectional elliptical rings creating the unmistakable LASER NET / MESH cage!
    const ringCount = 8;
    const ringScroll = drill > 0.15 ? (1 - ((f.tSec * 4.2) % 1)) : ((f.tSec * 1.45) % 1);
    for (let i = 0; i < ringCount; i++) {
      const rawFrac = (i + ringScroll) / ringCount;
      const frac = Math.max(0.08, Math.min(1, rawFrac));
      const rx = lerp(apexX, mouthX, frac);
      const ry = lerp(apexY, mouthY, frac);
      const radMajor = Math.max(2, maxRadius * frac);
      const radMinor = Math.max(1.2, radMajor * 0.32);

      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(angle);
      ctx.strokeStyle =
        drill > 0.45 && i < 3
          ? '#FFFFFF'
          : i === ringCount - 1
            ? '#FCA5A5'
            : i % 2 === 0
              ? '#EF4444'
              : '#F87171';
      ctx.lineWidth = i === ringCount - 1 ? 1.8 : drill > 0.3 && i < 2 ? 1.8 : 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, radMinor, radMajor, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Stepped rectangular Photon blocks streaking down the cone walls toward the tip (65E3592B!)
    if (drill > 0.1) {
      DRILL_BLOCK_SEEDS.forEach((blk) => {
        const flow = (blk.offset + f.tSec * blk.speed) % 1;
        // flow: 0 at wide tail -> 1 at blazing white needle tip
        const distFromApex = lerp(coneLen * 0.94, 4, flow);
        const radiusHere = (distFromApex / Math.max(1, coneLen)) * maxRadius * 0.88;
        const bx = apexX + ux * distFromApex + px * (blk.lane * radiusHere);
        const by = apexY + uy * distFromApex + py * (blk.lane * radiusHere);

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(angle);
        ctx.globalAlpha = f.coneAlpha * Math.min(1, drill * 1.15) * (0.45 + 0.55 * flow);
        ctx.fillStyle = blk.color;
        ctx.fillRect(-blk.len * 0.5, -blk.thickness * 0.5, blk.len, blk.thickness);
        ctx.restore();
      });
      ctx.globalAlpha = f.coneAlpha;
    }

    // 5. Razor-bright white-hot tip flare right where the needle / Faiz's boot grinds into the enemy!
    const tipR = Math.round(4 + drill * 11 + Math.sin(f.tSec * 40) * (drill * 2));
    ctx.fillStyle = drill > 0.25 ? 'rgba(249,115,22,0.58)' : 'rgba(239,68,68,0.58)';
    ctx.fillRect(Math.round(apexX - tipR), Math.round(apexY - tipR), tipR * 2, tipR * 2);
    const innerR = Math.max(2, Math.round(tipR * 0.55));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(apexX - innerR), Math.round(apexY - innerR), innerR * 2, innerR * 2);

    ctx.restore();
  }

  // Phase 5c: Shattered red-white pixel shards flying outward as Faiz pierces through!
  if (f.coneShatter > 0.01 && f.coneShatter < 0.98) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.coneShatter);
    CONE_SHARD_SEEDS.forEach((sh) => {
      const d = sh.speed * f.coneShatter;
      const sx = Math.round(enemyX + Math.cos(sh.angle) * d);
      const sy = Math.round(enemyY + Math.sin(sh.angle) * d);
      ctx.fillStyle = sh.color;
      ctx.fillRect(sx, sy, sh.size, sh.size);
    });
    ctx.restore();
  }
}

/**
 * Orphnoch-inspired BLUE FLAME destruction effect strictly scoped to Faiz ONLY!
 */
const FaizBlueFlameExplosion: React.FC<{ progress: number }> = ({ progress }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const W = 200;
  const H = 200;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    const p = clamp01(progress);
    const fade = p > 0.65 ? Math.max(0, (1 - p) / 0.35) : 1;
    const cx = W / 2;
    const cy = H * 0.62;

    ctx.save();
    ctx.globalAlpha = fade;

    // Expanding blue-white shockwave rings
    if (p < 0.72) {
      const rp = easeOutCubic(p / 0.72);
      const r1 = 10 + rp * 76;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      if (p > 0.08) {
        const r2 = 6 + rp * 54;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Vertical Orphnoch-inspired rising BLUE FLAME plumes
    BLUE_FLAME_SEEDS.forEach((pl) => {
      const lp = Math.max(0, p - pl.delay * 0.45);
      if (lp <= 0) return;
      const climb = easeOutCubic(Math.min(1, lp * pl.speed));
      const h = pl.height * (0.65 + climb * 0.9) * (1 - lp * 0.42);
      const w = Math.max(2, pl.width * (1 - lp * 0.35));
      const px = Math.round(cx + pl.dx * (0.7 + climb * 0.6) - w / 2);
      const py = Math.round(cy - climb * 52 - h * 0.55);

      // Deep cobalt base -> electric sky blue body -> white-cyan incandescent tip
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(px - 1, py, Math.round(w + 2), Math.round(h));
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px, py + 2, Math.round(w), Math.max(2, Math.round(h * 0.72)));
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(
        px + Math.floor(w * 0.2),
        py + 3,
        Math.max(1, Math.round(w * 0.55)),
        Math.max(2, Math.round(h * 0.36))
      );
    });

    // Incandescent cyan-white core burst at ignition
    if (p < 0.42) {
      const cp = 1 - p / 0.42;
      const cr = Math.round(14 + cp * 30);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(cx - cr, cy - cr * 0.85, cr * 2, cr * 1.7);
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(cx - cr * 0.72, cy - cr * 0.62, cr * 1.44, cr * 1.24);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - cr * 0.42, cy - cr * 0.36, cr * 0.84, cr * 0.72);
    }

    // Flying blue-white ash sparks
    BLUE_EMBER_SEEDS.forEach((em) => {
      const dist = em.speed * easeOutQuad(p) * 1.45;
      const ex = Math.round(cx + Math.cos(em.angle) * dist);
      const ey = Math.round(cy + Math.sin(em.angle) * dist - p * 36);
      ctx.fillStyle = em.color;
      ctx.fillRect(ex, ey, em.size, em.size);
    });

    ctx.restore();
  }, [progress]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="pixelated pointer-events-none select-none w-[clamp(180px,34vw,360px)] h-[clamp(180px,34vw,360px)]"
    />
  );
};

export const FaizUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<CutscenePhase>('CHARGE');
  const [frame, setFrame] = useState<ActionFrameState>(() =>
    computeActionFrame(0, showExplosionInCutscene)
  );
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isFinal = formMode === 'FINAL';
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  const accentPrimary = '#EF4444';
  const accentSecondary = isFinal ? '#FFFFFF' : '#FACC15';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const slashTitle = useMemo(() => {
    const raw = isFinal
      ? 'PHOTON BUSTER!'
      : (skillName || 'CRIMSON SMASH').trim().toUpperCase();
    const withBang = raw.endsWith('!') ? raw : `${raw}!`;
    const words = withBang.split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words.slice(0, -1).join(' '),
        main: words[words.length - 1],
      };
    }
    return { top: 'CRIMSON', main: withBang };
  }, [isFinal, skillName]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  // Pre-warm all 12 sharp converted poses + preserved isolated PHI symbol
  useEffect(() => {
    if (!isFinal) {
      (Object.keys(FAIZ_FINISHER_SPRITES) as FaizFinisherPose[]).forEach((pose) => {
        getFaizPoseCanvas(pose);
      });
    }
  }, [isFinal]);

  // Phase 1 & Phase 2 scheduling (CHARGE -> CUTIN -> ACTION)
  useEffect(() => {
    completedRef.current = false;
    setPhase('CHARGE');
    setFrame(computeActionFrame(0, showExplosionInCutscene));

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
  }, [allowAudio, scale, showExplosionInCutscene]);

  // Smooth elapsed-time rAF driver for Phase 3 (camera + Faiz + Photon Cone + Blue Flame!)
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
      exceed: false,
      takeoff: false,
      lock: false,
      needlePin: false,
      cone: false,
      kick: false,
      contact: false,
      pierce: false,
      phi: false,
      blueFlame: false,
    };

    const actionDurationRealMs = ACTION_DURATION_MS * scale;
    const startMs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const tick = () => {
      if (completedRef.current) return;
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedRealMs = now - startMs;
      const tSec = Math.min(
        T_ACTION_END,
        (elapsedRealMs / actionDurationRealMs) * T_ACTION_END
      );

      // Synchronized technological sound cues
      if (!fired.exceed && tSec >= 0) {
        fired.exceed = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.takeoff && tSec >= T_CHARGE_END) {
        fired.takeoff = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.lock && tSec >= T_TAKEOFF_END) {
        fired.lock = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.needlePin && tSec >= T_TAKEOFF_END + (T_LOCK_END - T_TAKEOFF_END) * 0.42) {
        fired.needlePin = true;
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }
      if (!fired.cone && tSec >= T_LOCK_END) {
        fired.cone = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.kick && tSec >= T_CONE_END) {
        fired.kick = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.contact && tSec >= T_CONTACT_AT) {
        fired.contact = true;
        playCue(() => soundFx.hit());
      }
      if (!fired.pierce && tSec >= T_DRILL_HOLD_END) {
        fired.pierce = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.phi && tSec >= T_PENETRATE_END) {
        fired.phi = true;
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }
      if (!fired.blueFlame && tSec >= T_BLUE_FLAME_AT) {
        fired.blueFlame = true;
        playCue(() => soundFx.explosion());
      }

      const nextFrame = computeActionFrame(tSec, showExplosionInCutscene);
      setFrame(nextFrame);

      const fxCanvas = fxCanvasRef.current;
      if (fxCanvas && !isFinal) {
        const ctx = fxCanvas.getContext('2d');
        if (ctx) {
          drawFaizTechEffects(ctx, nextFrame);
        }
      }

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
  }, [phase, allowAudio, scale, isFinal, showExplosionInCutscene]);

  const stageIdx = ACTION_PROGRESS_STEPS.findIndex(
    (s) => s.stage === frame.stage
  );

  const worldCameraTransform = `translate(${frame.shakeX}px, ${frame.shakeY}px) scale(${frame.camZoom}) rotate(${frame.camTiltDeg}deg) translate(${50 - frame.camFocusX}%, ${50 - frame.camFocusY}%)`;

  const finalFormAnim =
    frame.stage === 'PHOTON_CHARGE' ||
    frame.stage === 'TARGET_LOCK' ||
    frame.stage === 'CRIMSON_CONE'
      ? 'SKILL'
      : frame.stage === 'TAKEOFF' || frame.stage === 'PENETRATION'
        ? 'FINISHER'
        : frame.stage === 'PHI_REVEAL'
          ? 'IDLE'
          : 'VICTORY';

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Crimson Smash Ultimate`}
      className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#06070B] select-none"
    >
      {/* Background for CHARGE & CUTIN (Preserved Smart Brain Red & Black Identity) */}
      {phase !== 'ACTION' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 52% 60%, rgba(185,28,28,0.34) 0%, rgba(39,14,18,0.48) 40%, rgba(6,7,11,0.99) 82%)',
          }}
        />
      )}

      {/* Crisp Pixel Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25 z-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(239,68,68,0.09) 0px, rgba(239,68,68,0.09) 2px, transparent 2px, transparent 6px)',
        }}
      />

      {/* Preserved Crest Watermark & Floor for CHARGE */}
      {phase === 'CHARGE' && (
        <>
          <img
            src={FAIZ_CREST_EMBLEM}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(140px,28vw,300px)] h-auto pixelated opacity-20"
          />
          <div
            className="absolute left-0 right-0 bottom-0 h-[21%] pointer-events-none border-t-2 border-red-500/70"
            style={{
              background:
                'linear-gradient(180deg, rgba(32,12,15,0.96) 0%, rgba(9,10,16,0.99) 100%)',
            }}
          >
            <div
              className="absolute inset-0 opacity-28"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(239,68,68,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
                backgroundSize: '34px 20px',
              }}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {PHOTON_SPARKS.map((p) => (
              <span
                key={p.id}
                className="absolute bottom-[18%] animate-ult-particle"
                style={{
                  left: `${p.leftPct}%`,
                  width: `${p.sizePx}px`,
                  height: `${p.sizePx}px`,
                  backgroundColor: p.color,
                  animationDelay: `${p.delayMs}ms`,
                }}
              />
            ))}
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-red-500/80 text-red-200 cursor-pointer transition-colors"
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-red-400/80 text-red-100 text-xs font-mono font-bold cursor-pointer transition-colors"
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
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-red-500/80 bg-[#17090C]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-red-400">
              {isFinal ? 'BLASTER MODE' : 'SMART BRAIN // SB-555P'}
            </span>
            <span className="text-white hidden sm:inline">
              {isFinal ? 'FAIZ BLASTER FORM' : 'EXCEED CHARGE · NORMAL FORM'}
            </span>
            <span className="text-amber-300 pr-24">READY · Φ</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: accentPrimary,
                  boxShadow: '0 0 22px rgba(239,68,68,0.65)',
                }}
              />
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 border-dashed animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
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
                style={{ fontFamily: 'var(--font-display)', color: '#FACC15' }}
              >
                {`PLAYER 04 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-red-400 tracking-wider flex items-center gap-1.5">
                {isFinal && <Shield className="w-3.5 h-3.5 text-white" />}
                <span>EXCEED CHARGE - FAIZ POINTER READY!</span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-red-500/80 bg-[#17090C]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-red-400">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">
              PHOTON BLOOD : ACTIVE
            </span>
            <span className="text-amber-300">SB-555L</span>
          </div>
        </>
      )}

      {/* =================================================================
          PHASE 2: CUTIN (Preserved Verbatim — Diagonal Tokusatsu Split)
         ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#06070B]">
          <div className="h-11 sm:h-16 bg-black border-b border-red-500/70 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-300 inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
              <span>{isFinal ? 'BLASTER FORM!!' : 'EXCEED CHARGE · Φ!!'}</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06070B]">
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#27272A] via-[#18181B] to-[#090A0F]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-55"
                style={{
                  background:
                    'radial-gradient(circle at 26% 32%, rgba(250,204,21,0.35) 0%, rgba(239,68,68,0.28) 45%, transparent 72%)',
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

            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#7F1D1D] via-[#270B0E] to-[#090A0F]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-70"
                style={{
                  background:
                    'radial-gradient(circle at 75% 70%, rgba(239,68,68,0.6) 0%, rgba(127,29,29,0.4) 45%, transparent 74%)',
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

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_28px_rgba(239,68,68,0.9)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background:
                      'linear-gradient(90deg, #090A0F 0%, #991B1B 28%, #EF4444 62%, #FACC15 100%)',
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
              {isFinal ? 'KAMEN RIDER FAIZ · BLASTER' : 'KAMEN RIDER 555 · FAIZ'}
            </span>
          </div>
        </div>
      )}

      {/* =================================================================
          PHASE 3: ACTION (Precision Crimson Smash + Blue Flame Finish)
         ================================================================= */}
      {phase === 'ACTION' && (
        <>
          {/* Fixed Top Arcade Letterbox Header */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/92 border-b border-red-500/65 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={FAIZ_CREST_EMBLEM}
                alt="Faiz Crest"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain pixelated shrink-0"
              />
              <span
                className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-red-400 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {ACTION_PROGRESS_STEPS[stageIdx]?.label || 'FAIZ · CRIMSON SMASH'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {ACTION_PROGRESS_STEPS.map((item, idx) => (
                <span
                  key={item.stage}
                  className={`h-1.5 w-3.5 transition-all ${
                    idx <= stageIdx
                      ? 'bg-gradient-to-r from-red-600 to-yellow-300 shadow-[0_0_6px_rgba(239,68,68,0.7)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Viewport Mask for Transformed World Layer */}
          <div className="relative z-20 flex-1 min-h-0 overflow-hidden bg-[#06070B]">
            {/* INDEPENDENT CINEMATIC WORLD LAYER (Zoom, Pan, Tilt, Shake) */}
            <div
              className="absolute inset-0 will-change-transform"
              style={{
                transformOrigin: '50% 50%',
                transform: worldCameraTransform,
              }}
            >
              {/* Extended Obsidian Smart Brain Backdrop */}
              <div
                className="absolute -inset-[68%] pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 52% 60%, rgba(185,28,28,0.34) 0%, rgba(39,14,18,0.48) 40%, rgba(6,7,11,0.99) 82%)',
                }}
              />

              {/* Subtle Phi Crest Watermark */}
              <img
                src={FAIZ_CREST_EMBLEM}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute left-[52%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(150px,28vw,310px)] h-auto pixelated transition-opacity duration-300 ${
                  frame.stage === 'FINISH'
                    ? 'opacity-20'
                    : frame.stage === 'PHI_REVEAL'
                      ? 'opacity-08'
                      : 'opacity-14'
                }`}
              />

              {/* Extended Horizon Grid Floor with Altitude Parallax */}
              <div
                className="absolute -left-[85%] -right-[85%] -bottom-[62%] h-[78%] pointer-events-none border-t-2 border-red-500/70"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(32,12,15,0.96) 0%, rgba(9,10,16,0.99) 34%, rgba(5,6,10,1) 100%)',
                  transform: `translateY(${frame.floorParallaxPct}%)`,
                }}
              >
                <div
                  className="absolute inset-0 opacity-28"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, rgba(239,68,68,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
                    backgroundSize: '34px 20px',
                  }}
                />
              </div>

              {/* Brief Ambient Dimming during Target Lock & Silent Phi Reveal */}
              {frame.dimOverlayAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute -inset-[68%] bg-[#030408] z-10"
                  style={{ opacity: frame.dimOverlayAlpha }}
                />
              )}

              {/* Subtle Blue Glow Wash when Orphnoch Blue Flame ignites behind Faiz */}
              {frame.blueFlameActive && (
                <div
                  className="pointer-events-none absolute -inset-[60%] z-10"
                  style={{
                    background:
                      'radial-gradient(circle at 54% 66%, rgba(56,189,248,0.5) 0%, rgba(37,99,235,0.22) 32%, transparent 62%)',
                    opacity: Math.max(0, 1 - frame.blueFlameProgress * 0.9),
                  }}
                />
              )}

              {/* Ambient Red Photon Sparks */}
              <div
                className="absolute inset-0 pointer-events-none overflow-visible"
                style={{ opacity: frame.particleFade }}
              >
                {PHOTON_SPARKS.map((p) => (
                  <span
                    key={p.id}
                    className="absolute bottom-[18%] animate-ult-particle"
                    style={{
                      left: `${p.leftPct}%`,
                      width: `${p.sizePx}px`,
                      height: `${p.sizePx}px`,
                      backgroundColor: p.color,
                      animationDelay: `${p.delayMs}ms`,
                    }}
                  />
                ))}
              </div>

              {/* Narrow Red Directional Speed Lines during Penetration (+26deg dive vector) */}
              {frame.speedLinesAlpha > 0.02 && (
                <div
                  className="absolute inset-0 pointer-events-none overflow-visible z-10"
                  style={{ opacity: frame.speedLinesAlpha }}
                >
                  {NARROW_RED_SPEED_LINES.map((line) => (
                    <div
                      key={line.id}
                      className="absolute h-[2px]"
                      style={{
                        top: `${line.topPct}%`,
                        left: `${line.leftOffsetPct}%`,
                        width: `${line.widthPct}%`,
                        background: `linear-gradient(90deg, transparent 0%, ${line.color} 72%, transparent 100%)`,
                        opacity: line.opacity,
                        transform: 'rotate(26deg)',
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Fixed World-Space Target Enemy(ies) at x=54% */}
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
                      <div
                        className={`relative landscape-cutscene-monster ${
                          frame.enemyHit ? 'animate-ult-monster-hit' : ''
                        }`}
                        style={{
                          opacity:
                            frame.blueFlameActive && frame.blueFlameProgress > 0.14
                              ? Math.max(0, 1 - (frame.blueFlameProgress - 0.14) * 3.5)
                              : 1,
                        }}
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
                      {!frame.blueFlameActive && (
                        <div className="mt-1 px-2 py-0.5 bg-black/85 border border-red-500/65 text-[9px] sm:text-[10px] font-mono font-bold text-red-100 whitespace-nowrap max-w-[140px] truncate">
                          {target.name}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Phase 6: Iconic Glowing Red Φ (Phi) Symbol Revealed AFTER Penetration */}
              {frame.phiVisible && !isFinal && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                    transform: `translate(-50%, 50%) scale(${frame.phiScale})`,
                    opacity: 0.35 + frame.phiBrightness * 0.65,
                    filter: `drop-shadow(0 0 ${8 + frame.phiBrightness * 22}px rgba(239,68,68,0.95)) brightness(${0.95 + frame.phiBrightness * 0.45})`,
                  }}
                >
                  <FaizPixelPoseCanvas
                    pose="PHI"
                    className="w-[clamp(118px,22vw,210px)] h-[clamp(118px,22vw,210px)]"
                  />
                </div>
              )}

              {/* Phase 7: Delayed BLUE FLAME Orphnoch Destruction Behind Faiz (FAIZ ONLY!) */}
              {frame.blueFlameActive && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 16}%`,
                    transform: 'translate(-50%, 50%)',
                  }}
                >
                  <FaizBlueFlameExplosion progress={frame.blueFlameProgress} />
                </div>
              )}

              {/* World-Space Photon Stream, Targeting Beam & Perspective Crimson Cone */}
              <canvas
                ref={fxCanvasRef}
                width={FX_W}
                height={FX_H}
                className="pointer-events-none absolute inset-0 w-full h-full pixelated z-20"
                style={{ imageRendering: 'pixelated' }}
              />

              {/* Landing Dust Puffs */}
              {frame.landingDustAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-20"
                  style={{
                    left: `${FAIZ_FINISH_X}%`,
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

              {/* Photon Blood Afterimages trailing Takeoff / Penetration */}
              {!isFinal &&
                frame.afterimageCount > 0 &&
                Array.from({ length: frame.afterimageCount }, (_, idx) => {
                  const ghostT = Math.max(0, frame.tSec - (idx + 1) * 0.045);
                  const g = computeActionFrame(ghostT, showExplosionInCutscene);
                  return (
                    <div
                      key={idx}
                      className="pointer-events-none absolute z-20 flex flex-col items-center"
                      style={{
                        left: `${g.heroX}%`,
                        bottom: `${g.heroBottom}%`,
                        transform: `translate(-50%, 0) scale(${g.heroScale})`,
                        opacity: 0.34 - idx * 0.1,
                        filter: 'drop-shadow(0 0 8px rgba(239,68,68,0.85)) brightness(1.3)',
                      }}
                    >
                      <FaizPixelPoseCanvas
                        pose={g.pose}
                        className="w-[clamp(124px,33dvh,234px)] h-[clamp(124px,33dvh,234px)]"
                      />
                    </div>
                  );
                })}

              {/* KAMEN RIDER FAIZ CHARACTER (Sharp 64px Converted Chibi Sheet!) */}
              <div
                className="absolute z-30 flex flex-col items-center pointer-events-none"
                style={{
                  left: `${frame.heroX}%`,
                  bottom: `${frame.heroBottom}%`,
                  transform: `translate(calc(-50% + ${frame.heroJitterX}px), ${frame.heroJitterY}px) scale(${frame.heroScale})`,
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
                  <FaizPixelPoseCanvas
                    pose={frame.pose}
                    className="w-[clamp(124px,33dvh,234px)] h-[clamp(124px,33dvh,234px)]"
                  />
                )}

                {/* Ground Contact Shadow */}
                {(frame.stage === 'PHOTON_CHARGE' ||
                  frame.stage === 'PHI_REVEAL' ||
                  frame.stage === 'FINISH') && (
                  <div className="w-[50%] h-2 -mt-2 bg-black/65" />
                )}
              </div>
            </div>

            {/* Single Separated Text Event (NEVER stacked simultaneously!) */}
            {frame.textBanner === 'EXCEED_CHARGE' && (
              <div className="pointer-events-none absolute left-4 sm:left-10 bottom-4 sm:bottom-6 z-40">
                <div
                  className="px-3 sm:px-5 py-1 bg-gradient-to-r from-[#18181B] via-[#991B1B] to-[#EF4444] border-2 border-white font-black italic text-sm sm:text-xl text-white tracking-wider shadow-[3px_3px_0_#090A0F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  EXCEED CHARGE
                </div>
              </div>
            )}

            {frame.textBanner === 'CRIMSON_SMASH' && (
              <div className="pointer-events-none absolute left-1/2 top-[12%] -translate-x-1/2 z-40 animate-ult-hit-pop">
                <div
                  className="px-4 sm:px-7 py-1 sm:py-1.5 bg-gradient-to-r from-red-700 via-rose-500 to-amber-300 border-2 border-white font-black italic text-lg sm:text-3xl text-white tracking-wider shadow-[4px_4px_0_#090A0F]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    textShadow: '2px 2px 0 #090A0F',
                  }}
                >
                  CRIMSON SMASH!
                </div>
              </div>
            )}

            {frame.textBanner === 'PHI_COMPLETE' && (
              <div className="pointer-events-none absolute left-4 sm:left-10 bottom-4 sm:bottom-6 z-40 animate-ult-hit-pop">
                <div
                  className="px-4 sm:px-6 py-1 sm:py-1.5 bg-gradient-to-r from-zinc-950 via-red-700 to-rose-500 border-2 border-red-200 font-black italic text-base sm:text-2xl text-white tracking-widest shadow-[4px_4px_0_#090A0F]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    textShadow: '2px 2px 0 #090A0F',
                  }}
                >
                  Φ COMPLETE
                </div>
              </div>
            )}
          </div>

          {/* Fixed Bottom Letterbox Footer */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 bg-black/92 border-t border-red-500/65 flex items-center justify-center shrink-0">
            <span
              className="text-xs sm:text-lg md:text-xl font-black tracking-[0.2em] text-red-300"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {frame.stage === 'FINISH'
                ? 'OPEN YOUR EYES FOR THE NEXT Φ!'
                : frame.stage === 'PHI_REVEAL'
                  ? '· Φ ·'
                  : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </>
      )}

      {/* Brief Crisp Hit-Stop Flash (Red-White on contact, Ice-Blue on Orphnoch flame!) */}
      {frame.impactFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[85]"
          style={{
            backgroundColor: frame.impactFlashColor,
            opacity: frame.impactFlashAlpha,
          }}
        />
      )}
    </div>
  );
};

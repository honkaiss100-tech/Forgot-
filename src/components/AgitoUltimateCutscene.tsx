import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AGITO_FINISHER_SPRITES,
  AgitoFinisherPose,
} from '../data/agitoFinisherSprites';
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
type AgitoActionStage =
  | 'AWAKENING'
  | 'EMBLEM'
  | 'ASCENSION'
  | 'PREP'
  | 'KICK'
  | 'IMPACT'
  | 'REBOUND'
  | 'VICTORY';

const AGITO_CREST_EMBLEM = '/assets/emblems/02_agito.png';

// Preserved Phase 1 & Phase 2 timings (ms)
// CHARGE (0–780ms) + CUTIN (780–1820ms) + ACTION (1820–7320ms, 5.50s unique Agito choreography)
const PHASE_CUTIN_MS = 780;
const PHASE_ACTION_MS = 1820;
const ACTION_DURATION_MS = 5500;
export const AGITO_ULTIMATE_DURATION_MS = PHASE_ACTION_MS + ACTION_DURATION_MS;

// Action timeline markers (seconds relative to ACTION start, immediately after CUTIN)
const T_AWAKENING_END = 0.85; // 0.00–0.85s: Cross Horn awakening helmet close-up
const T_EMBLEM_END = 1.65; // 0.85–1.65s: Ground Emblem perspective summon
const T_ASCENSION_END = 2.3; // 1.65–2.30s: Low-angle vertical golden leap
const T_PREP_END = 2.95; // 2.30–2.95s: Mid-air slow-mo charged-foot close-up
const T_KICK_END = 3.5; // 2.95–3.50s: Diagonal downward Golden Rider Kick
const T_HIT_STOP_END = 3.62; // 3.50–3.62s: 120ms Divine Golden Impact hit-stop
const T_REBOUND_END = 4.05; // 3.62–4.05s: Stamp emblem & spring backward to left
const T_EXPLODE_AT = 4.48; // Short silent beat before enemy detonates
const T_ENEMY_GONE_AT = 4.92; // Enemy vanishes after golden-white blast
const T_ACTION_END = 5.5; // 4.05–5.50s: Silent Victory standing hold & fade

// Fixed world coordinates (% of stage viewport)
const HERO_HOME_X = 26;
const ENEMY_WORLD_X = 68;
const ENEMY_WORLD_BOTTOM = 18;
const GROUND_Y_BOTTOM = 16;

// Ordered progress steps for top letterbox indicator
const ACTION_PROGRESS_STEPS: Array<{ stage: AgitoActionStage; label: string }> = [
  { stage: 'AWAKENING', label: 'CROSS HORN' },
  { stage: 'EMBLEM', label: 'EMBLEM' },
  { stage: 'ASCENSION', label: 'ASCENSION' },
  { stage: 'PREP', label: 'CHARGE FOOT' },
  { stage: 'KICK', label: 'RIDER KICK' },
  { stage: 'IMPACT', label: 'IMPACT' },
  { stage: 'REBOUND', label: 'REBOUND' },
  { stage: 'VICTORY', label: 'VICTORY' },
];

export function getAgitoUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(AGITO_ULTIMATE_DURATION_MS * scale);
}

// Deterministic ambient particles, directional dive speed lines, rays & dust
const GOLDEN_SPARKS = Array.from({ length: 22 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 23 + 7) % 90) + 5,
  delayMs: (idx * 85) % 950,
  sizePx: idx % 3 === 0 ? 6 : 4,
  color: idx % 3 === 0 ? '#FEF08A' : idx % 2 === 0 ? '#FBBF24' : '#F59E0B',
}));

const DIVE_SPEED_LINES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  topPct: 6 + idx * 6.5,
  leftOffsetPct: ((idx * 17) % 36) - 18,
  widthPct: 24 + ((idx * 19) % 42),
  opacity: 0.4 + ((idx * 7) % 5) * 0.1,
  color: idx % 3 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(251,191,36,0.78)',
}));

const ASCENSION_STREAMS = [
  { id: 0, dx: -26, heightPct: 38, width: 3, delay: 0 },
  { id: 1, dx: -11, heightPct: 54, width: 4, delay: 80 },
  { id: 2, dx: 0, heightPct: 66, width: 5, delay: 30 },
  { id: 3, dx: 12, heightPct: 50, width: 4, delay: 110 },
  { id: 4, dx: 27, heightPct: 34, width: 3, delay: 60 },
];

const EMBLEM_RISING_MOTES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  dx: ((idx - 6.5) * 11),
  heightPx: 26 + ((idx * 19) % 70),
  sizePx: idx % 3 === 0 ? 6 : 4,
  color: idx % 2 === 0 ? '#FEF08A' : '#FBBF24',
  phaseOffset: idx * 0.37,
}));

const CONVERGING_FOOT_RAYS = Array.from({ length: 10 }, (_, idx) => ({
  id: idx,
  deg: idx * 36 + 12,
  lenPx: idx % 2 === 0 ? 78 : 56,
  color: idx % 2 === 0 ? '#FFFFFF' : '#FDE047',
}));

const LANDING_DUST_CLOUDS = [
  { id: 0, dx: -38, dy: 4, size: 13 },
  { id: 1, dx: -20, dy: -4, size: 11 },
  { id: 2, dx: 18, dy: 3, size: 12 },
  { id: 3, dx: 36, dy: -3, size: 15 },
  { id: 4, dx: 0, dy: -6, size: 10 },
];

const IMPACT_RAYS = Array.from({ length: 12 }, (_, idx) => ({
  id: idx,
  deg: idx * 30,
  lenPx: idx % 2 === 0 ? 116 : 74,
  color: idx % 2 === 0 ? '#FFFFFF' : '#FDE047',
}));

const HIT_POPUPS_AGITO = [
  {
    id: 'a-hit-1',
    text: 'RIDER KICK!',
    top: '20%',
    left: '52%',
    delay: 0,
    bg: 'from-amber-400 via-yellow-500 to-orange-500',
    border: '#FFFFFF',
  },
  {
    id: 'a-hit-2',
    text: 'STAMPED!',
    top: '39%',
    left: '44%',
    delay: 90,
    bg: 'from-yellow-300 via-amber-500 to-amber-700',
    border: '#FEF08A',
  },
  {
    id: 'a-hit-3',
    text: 'AWAKENED!',
    top: '57%',
    left: '56%',
    delay: 165,
    bg: 'from-amber-600 to-yellow-500',
    border: '#FFFFFF',
  },
];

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

interface ActionFrameState {
  stage: AgitoActionStage;
  pose: AgitoFinisherPose;
  tSec: number;
  heroX: number; // % from left
  heroBottom: number; // % from bottom
  heroScale: number;
  camFocusX: number; // % from left
  camFocusY: number; // % from top
  camZoom: number;
  camTiltDeg: number;
  shakeX: number; // px
  shakeY: number; // px
  isHitStop: boolean;
  crossHornProgress: number; // 0..1 during AWAKENING
  crossHornAlpha: number;
  emblemGroundProgress: number; // 0..1 scale/glow
  emblemGroundAlpha: number;
  emblemFlowAlpha: number;
  ascensionTrailAlpha: number;
  prepRayProgress: number;
  prepRayAlpha: number;
  diveTrailAlpha: number;
  enemyHit: boolean;
  enemyPushPx: number;
  enemyStampVisible: boolean;
  enemyStampScale: number;
  enemyStampPulse: number;
  enemyExploded: boolean;
  enemyGone: boolean;
  impactFlashAlpha: number;
  landingDustAlpha: number;
  particleFade: number; // 1 -> 0 gently during silent victory
  victoryWashAlpha: number;
}

function computeActionFrame(tRaw: number): ActionFrameState {
  const t = Math.max(0, Math.min(T_ACTION_END, tRaw));

  let stage: AgitoActionStage = 'AWAKENING';
  let pose: AgitoFinisherPose = 'WINDUP';
  let heroX = HERO_HOME_X;
  let heroBottom = GROUND_Y_BOTTOM;
  let heroScale = 1.06;

  let camFocusX = 32;
  let camFocusY = 62;
  let camZoom = 1.18;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let isHitStop = false;
  let crossHornProgress = 0;
  let crossHornAlpha = 0;
  let emblemGroundProgress = 0;
  let emblemGroundAlpha = 0;
  let emblemFlowAlpha = 0;
  let ascensionTrailAlpha = 0;
  let prepRayProgress = 0;
  let prepRayAlpha = 0;
  let diveTrailAlpha = 0;

  let enemyHit = false;
  let enemyPushPx = 0;
  let enemyStampVisible = false;
  let enemyStampScale = 1;
  let enemyStampPulse = 0;
  let enemyExploded = false;
  let enemyGone = false;
  let impactFlashAlpha = 0;
  let landingDustAlpha = 0;
  let particleFade = 1;
  let victoryWashAlpha = 0;

  if (t < T_AWAKENING_END) {
    // 1. 0.00–0.85s — CROSS HORN AWAKENING (Helmet close-up)
    stage = 'AWAKENING';
    pose = 'WINDUP';
    const p = clamp01(t / T_AWAKENING_END);
    heroX = HERO_HOME_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.06, 1.09, easeOutQuad(p));

    // Slowly zoom toward Agito's helmet & unfolding Cross Horn
    camFocusX = lerp(34, HERO_HOME_X + 0.5, easeOutCubic(p));
    camFocusY = lerp(63, 55.5, easeOutCubic(p));
    camZoom = lerp(1.18, 1.98, easeOutCubic(p));
    camTiltDeg = 0;

    // Cross Horn opens smoothly into its six-horn configuration between p=0.14..0.72
    crossHornProgress = easeOutCubic(clamp01((p - 0.14) / 0.56));
    crossHornAlpha =
      p < 0.08 ? p / 0.08 : p > 0.88 ? (1 - p) / 0.12 : 1;
  } else if (t < T_EMBLEM_END) {
    // 2. 0.85–1.65s — AGITO GROUND EMBLEM (Pan down to perspective emblem at feet)
    stage = 'EMBLEM';
    pose = 'WINDUP';
    const p = clamp01((t - T_AWAKENING_END) / (T_EMBLEM_END - T_AWAKENING_END));
    heroX = HERO_HOME_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.09, 1.07, p);

    // Pan camera smoothly DOWN from helmet toward the feet and ground emblem
    camFocusX = lerp(HERO_HOME_X + 0.5, HERO_HOME_X + 1.5, easeInOutCubic(p));
    camFocusY = lerp(55.5, 78.5, easeInOutCubic(Math.min(1, p * 1.15)));
    camZoom = lerp(1.88, 1.46, easeInOutCubic(p));
    camTiltDeg = 0;

    // Subtle fading glow from open Cross Horn at start of pan
    crossHornProgress = 1;
    crossHornAlpha = Math.max(0, 1 - p * 3.2);

    // Authentic Agito emblem expands flat on ground in perspective + upward light flow
    emblemGroundProgress = easeOutCubic(Math.min(1, p / 0.65));
    emblemGroundAlpha = p < 0.1 ? p / 0.1 : 1;
    emblemFlowAlpha = clamp01((p - 0.15) / 0.45);
  } else if (t < T_ASCENSION_END) {
    // 3. 1.65–2.30s — GOLDEN ASCENSION (Low-angle vertical leap — NO running dash!)
    stage = 'ASCENSION';
    pose = 'TAKEOFF';
    const p = clamp01((t - T_EMBLEM_END) / (T_ASCENSION_END - T_EMBLEM_END));
    const leapArc = 1 - Math.pow(1 - p, 2.35);
    heroX = lerp(HERO_HOME_X, 30, easeOutQuad(p));
    heroBottom = lerp(GROUND_Y_BOTTOM, 56, leapArc);
    heroScale = lerp(1.07, 1.05, p);

    // Simulated low-angle shot looking up as Agito rockets vertically
    camFocusX = lerp(HERO_HOME_X + 1.5, 32, easeOutQuad(p));
    camFocusY = lerp(74, 34, easeOutCubic(p));
    camZoom = lerp(1.18, 1.24, easeOutQuad(p));
    camTiltDeg = lerp(-2.6, -0.4, easeOutQuad(p));

    // Subtle takeoff shake burst
    if (p < 0.22) {
      const mag = (1 - p / 0.22) * 5;
      shakeX = Math.sin(t * 95) * mag * 0.4;
      shakeY = Math.cos(t * 110) * mag;
    }

    // Ground emblem stays anchored and fades out cleanly below as Agito climbs
    emblemGroundProgress = lerp(1, 1.38, easeOutQuad(p));
    emblemGroundAlpha = Math.max(0, 1 - p * 1.45);
    emblemFlowAlpha = Math.max(0, 0.7 - p * 1.1);
    ascensionTrailAlpha = p < 0.12 ? p / 0.12 : p > 0.8 ? (1 - p) / 0.2 : 1;
  } else if (t < T_PREP_END) {
    // 4. 2.30–2.95s — MID-AIR RIDER KICK PREPARATION (Dramatic close-up on charged foot)
    stage = 'PREP';
    pose = 'PREP';
    const p = clamp01((t - T_ASCENSION_END) / (T_PREP_END - T_ASCENSION_END));
    const slowP = easeOutCubic(p);
    // Slow-motion hover near jump apex
    heroX = lerp(30, 31.6, slowP);
    heroBottom = lerp(56, 58.6, slowP);
    heroScale = lerp(1.05, 1.1, slowP);

    // Dramatic close-up focused squarely on Agito's charged extended right boot
    const focusIn = easeOutCubic(Math.min(1, p / 0.36));
    camFocusX = lerp(32, 35.8, focusIn);
    camFocusY = lerp(34, 30.8, focusIn);
    camZoom = lerp(1.24, 2.16, focusIn);
    camTiltDeg = lerp(-0.4, 2.0, focusIn);

    // Converging golden light rays pull strictly into the kicking foot
    prepRayProgress = easeInOutCubic(p);
    prepRayAlpha = p < 0.14 ? p / 0.14 : p > 0.9 ? (1 - p) / 0.1 : 1;
  } else if (t < T_KICK_END) {
    // 5. 2.95–3.50s — GOLDEN RIDER KICK EXECUTION (Diagonal dive toward enemy on right)
    stage = 'KICK';
    pose = 'KICK';
    const p = clamp01((t - T_PREP_END) / (T_KICK_END - T_PREP_END));
    const diveAccel = easeInQuad(p);
    // Stop cleanly AT enemy front contact point (do NOT pass through like Kuuga!)
    heroX = lerp(31.6, 58.2, diveAccel);
    heroBottom = lerp(58.6, 21.5, diveAccel);
    heroScale = lerp(1.1, 1.15, p);

    // Cut back wider & track diagonally downward with subtle clockwise tilt aligned to dive
    camFocusX = lerp(47, 57, easeOutQuad(p));
    camFocusY = lerp(46, 62, easeOutQuad(p));
    camZoom = lerp(1.06, 1.24, easeInQuad(p));
    camTiltDeg = lerp(4.6, 2.6, p);

    diveTrailAlpha = p < 0.12 ? p / 0.12 : 1;
  } else if (t < T_HIT_STOP_END) {
    // 6a. 3.50–3.62s — DIVINE GOLDEN IMPACT (120ms Hit-Stop at exact contact!)
    stage = 'IMPACT';
    pose = 'IMPACT';
    isHitStop = true;
    const p = clamp01((t - T_KICK_END) / (T_HIT_STOP_END - T_KICK_END));
    heroX = 58.2;
    heroBottom = 21.5;
    heroScale = 1.18;

    // Punch-in impact zoom focused on the collision point + Agito emblem stamp
    camFocusX = 63.5;
    camFocusY = 65.5;
    camZoom = lerp(1.58, 1.52, p);
    camTiltDeg = 1.8;

    // Crisp directional collision shake
    const mag = 11 * (1 - p * 0.25);
    shakeX = Math.sin(t * 210) * mag;
    shakeY = Math.cos(t * 175) * mag * 0.65;

    enemyHit = true;
    enemyPushPx = lerp(6, 18, easeOutQuad(p));
    enemyStampVisible = true;
    enemyStampScale = lerp(1.9, 1.0, easeOutCubic(Math.min(1, p * 1.4)));
    enemyStampPulse = 1;
    impactFlashAlpha = p < 0.35 ? 0.88 : lerp(0.88, 0.28, (p - 0.35) / 0.65);
  } else if (t < T_REBOUND_END) {
    // 6b. 3.62–4.05s — STAMP & REBOUND JUMP-BACK (Agito springs cleanly backward to the left!)
    stage = 'REBOUND';
    pose = 'RECOVERY';
    const p = clamp01((t - T_HIT_STOP_END) / (T_REBOUND_END - T_HIT_STOP_END));
    // Parabolic backward leap right -> left while keeping Agito facing right
    heroX = lerp(58.2, HERO_HOME_X, easeOutQuad(p));
    const hopArc = Math.sin(p * Math.PI);
    heroBottom = lerp(21.5, GROUND_Y_BOTTOM, p) + hopArc * 20;
    heroScale = lerp(1.13, 1.04, p);

    // Pull camera back wide so both Agito rebounding left AND stamped enemy on right remain framed
    camFocusX = lerp(63.5, 47.5, easeOutCubic(p));
    camFocusY = lerp(65.5, 60.5, easeOutCubic(p));
    camZoom = lerp(1.52, 1.12, easeOutCubic(p));
    camTiltDeg = lerp(1.8, 0, easeOutCubic(p));

    // Decaying residual impact shake
    if (p < 0.42) {
      const mag = (1 - p / 0.42) * 5;
      shakeX = Math.sin(t * 130) * mag;
      shakeY = Math.cos(t * 105) * mag * 0.5;
    }

    // Enemy remains stunned on the right with Agito's golden emblem glowing brightly on it
    enemyHit = p < 0.55;
    enemyPushPx = lerp(18, 12, easeOutQuad(p));
    enemyStampVisible = true;
    enemyStampScale = 1.0 + Math.sin(p * Math.PI * 3) * 0.08;
    enemyStampPulse = 0.85 + Math.sin(p * Math.PI * 4) * 0.15;
    impactFlashAlpha = Math.max(0, 0.24 * (1 - p * 3.5));

    // Landing dust kicks up as feet approach ground
    if (p > 0.78) {
      landingDustAlpha = (p - 0.78) / 0.22;
    }
  } else {
    // 7. 4.05–5.50s — SILENT VICTORY (Calm heroic stance on left; enemy explodes across on right)
    stage = 'VICTORY';
    pose = 'VICTORY';
    const p = clamp01((t - T_REBOUND_END) / (T_ACTION_END - T_REBOUND_END));
    heroX = HERO_HOME_X;
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.04, 1.08, easeOutCubic(Math.min(1, p * 2.4)));

    // Slow regal zoom out to wide victory shot
    camFocusX = lerp(47.5, 47, easeOutCubic(p));
    camFocusY = lerp(60.5, 59.5, easeOutCubic(p));
    camZoom = lerp(1.12, 0.98, easeInOutCubic(p));
    camTiltDeg = 0;

    // Fade landing dust out cleanly
    landingDustAlpha = Math.max(0, 1 - p * 3.8);

    // Delayed enemy explosion across on the right!
    const exploded = t >= T_EXPLODE_AT;
    const gone = t >= T_ENEMY_GONE_AT;
    enemyExploded = exploded;
    enemyGone = gone;
    enemyPushPx = 12;
    enemyStampVisible = !exploded;
    enemyStampScale = exploded ? 1.35 : 1 + Math.sin(t * 22) * 0.12;
    enemyStampPulse = exploded ? 0 : 1;

    if (exploded) {
      const exSec = t - T_EXPLODE_AT;
      if (exSec < 0.34) {
        const mag = (1 - exSec / 0.34) * 9.5;
        shakeX = Math.sin(t * 165) * mag;
        shakeY = Math.cos(t * 145) * mag * 0.7;
      }
      if (exSec < 0.45) {
        victoryWashAlpha = (1 - exSec / 0.45) * 0.42;
      }
      if (exSec < 0.1) {
        impactFlashAlpha = (1 - exSec / 0.1) * 0.55;
      }
    }

    // Gently fade golden particles out near the end
    particleFade = p < 0.45 ? 1 : lerp(1, 0.15, (p - 0.45) / 0.55);
  }

  return {
    stage,
    pose,
    tSec: t,
    heroX,
    heroBottom,
    heroScale,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    isHitStop,
    crossHornProgress,
    crossHornAlpha,
    emblemGroundProgress,
    emblemGroundAlpha,
    emblemFlowAlpha,
    ascensionTrailAlpha,
    prepRayProgress,
    prepRayAlpha,
    diveTrailAlpha,
    enemyHit,
    enemyPushPx,
    enemyStampVisible,
    enemyStampScale,
    enemyStampPulse,
    enemyExploded,
    enemyGone,
    impactFlashAlpha,
    landingDustAlpha,
    particleFade,
    victoryWashAlpha,
  };
}

// Cache offscreen canvases for each crisp 64px-grid Agito finisher pose
const agitoPoseCanvasCache = new Map<AgitoFinisherPose, HTMLCanvasElement>();

function getAgitoPoseCanvas(pose: AgitoFinisherPose): HTMLCanvasElement {
  const cached = agitoPoseCanvasCache.get(pose);
  if (cached) return cached;
  const sprite = AGITO_FINISHER_SPRITES[pose];
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < sprite.height; y++) {
      const row = sprite.matrix[y];
      for (let x = 0; x < sprite.width; x++) {
        const col = row[x];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  agitoPoseCanvasCache.set(pose, canvas);
  return canvas;
}

interface AgitoPixelPoseProps {
  pose: AgitoFinisherPose;
  className?: string;
}

/**
 * Renders Agito's crisp 64px-grid Rider Kick pose at strict nearest-neighbor scale.
 */
const AgitoPixelPoseCanvas: React.FC<AgitoPixelPoseProps> = ({
  pose,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sprite = AGITO_FINISHER_SPRITES[pose];
  const drawSize = 180;
  const unitScale = (drawSize * 0.86) / 64;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src = getAgitoPoseCanvas(pose);
    ctx.clearRect(0, 0, drawSize, drawSize);
    ctx.imageSmoothingEnabled = false;

    let drawW = Math.round(sprite.width * unitScale);
    let drawH = Math.round(sprite.height * unitScale);
    if (drawW > drawSize * 0.96) {
      const shrink = (drawSize * 0.96) / drawW;
      drawW = Math.round(drawW * shrink);
      drawH = Math.round(drawH * shrink);
    }
    const groundY = Math.round(drawSize * 0.95);
    const gapOffset = Math.round(sprite.bottomGapPx * unitScale);
    const drawX = Math.round((drawSize - drawW) / 2);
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

/**
 * Procedural pixel overlay animating Agito Ground Form's iconic six-horn
 * Cross Horn unfolding symmetrically above his helmet (strict nearest-neighbor).
 */
const AgitoCrossHornCanvas: React.FC<{
  progress: number;
  alpha: number;
  className?: string;
}> = ({ progress, alpha, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 48;
    const H = 30;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    const drawPixelRay = (
      x0: number,
      y0: number,
      angleDeg: number,
      length: number,
      thickness: number
    ) => {
      const rad = (angleDeg * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const px = -dy;
      const py = dx;

      // Dark outline pass
      ctx.fillStyle = '#1C1917';
      for (let i = 0; i <= length; i++) {
        const taper = 1 - (i / Math.max(1, length)) * 0.65;
        const half = Math.max(0.5, (thickness * taper) / 2);
        const cx = x0 + dx * i;
        const cy = y0 + dy * i;
        ctx.fillRect(Math.round(cx - px * (half + 0.9)), Math.round(cy - py * (half + 0.9)), 2, 2);
        ctx.fillRect(Math.round(cx + px * (half + 0.9)), Math.round(cy + py * (half + 0.9)), 2, 2);
      }

      // Gold core pass with bright tip highlight
      for (let i = 0; i <= length; i++) {
        const ratio = i / Math.max(1, length);
        const taper = 1 - ratio * 0.72;
        const half = Math.max(0.4, (thickness * taper) / 2);
        const cx = x0 + dx * i;
        const cy = y0 + dy * i;
        const color =
          ratio > 0.72 ? '#FEF08A' : ratio > 0.35 ? '#FBBF24' : '#D97706';
        ctx.fillStyle = color;
        for (let s = -half; s <= half; s += 0.85) {
          ctx.fillRect(Math.round(cx + px * s), Math.round(cy + py * s), 1, 1);
        }
      }
    };

    const p = clamp01(progress);
    const originX = 24;
    const originY = 18;

    // 6-Horn Cross Horn unfolding from closed crest into wide regal fan
    // Upper pair (tall, sweeping up-out)
    drawPixelRay(originX - 2, originY - 1, lerp(-102, -124, p), lerp(9, 14, p), 2.3);
    drawPixelRay(originX + 2, originY - 1, lerp(-78, -56, p), lerp(9, 14, p), 2.3);

    // Middle pair (unfolding horizontally outward — signature Agito silhouette)
    if (p > 0.08) {
      const mp = clamp01((p - 0.08) / 0.92);
      drawPixelRay(originX - 3, originY + 1, lerp(-128, -162, mp), lerp(6, 15, mp), 2.0);
      drawPixelRay(originX + 3, originY + 1, lerp(-52, -18, mp), lerp(6, 15, mp), 2.0);
    }

    // Lower pair (flaring slightly down-outward to complete 6 horns)
    if (p > 0.18) {
      const lp = clamp01((p - 0.18) / 0.82);
      drawPixelRay(originX - 2, originY + 3, lerp(-148, 162, lp), lerp(5, 11, lp), 1.6);
      drawPixelRay(originX + 2, originY + 3, lerp(-32, 18, lp), lerp(5, 11, lp), 1.6);
    }

    // Crisp central forehead jewel glint when horns lock open
    ctx.fillStyle = p > 0.62 ? '#FFFFFF' : '#FEF08A';
    ctx.fillRect(originX - 1, originY, 3, 2);
    if (p > 0.58) {
      const glintLen = Math.round(lerp(2, 6, (p - 0.58) / 0.42));
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.fillRect(originX - glintLen, originY + 1, glintLen * 2 + 1, 1);
      ctx.fillRect(originX, originY + 1 - Math.floor(glintLen * 0.7), 1, Math.floor(glintLen * 1.4));
    }
  }, [progress]);

  if (alpha <= 0.01) return null;

  return (
    <canvas
      ref={canvasRef}
      width={48}
      height={30}
      className={`pixelated pointer-events-none select-none ${className}`}
      style={{
        opacity: alpha,
        filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.75))',
      }}
    />
  );
};

/**
 * Authentic Agito Emblem stamped directly onto the enemy on impact, pulsing
 * while Agito rebounds backward before the delayed explosion.
 */
const AgitoEnemyStamp: React.FC<{
  visible: boolean;
  scale: number;
  pulse: number;
}> = ({ visible, scale, pulse }) => {
  if (!visible) return null;
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 z-30 flex items-center justify-center"
      style={{
        transform: `translate(-50%, -50%) scale(${scale})`,
      }}
    >
      {/* Crisp golden stamp ring */}
      <div
        className="w-[clamp(96px,17vw,168px)] h-[clamp(96px,17vw,168px)] rounded-full border-[3px] border-amber-300 flex items-center justify-center"
        style={{
          opacity: 0.7 + pulse * 0.3,
          boxShadow:
            '0 0 22px rgba(251,191,36,0.85), inset 0 0 14px rgba(254,240,138,0.55)',
        }}
      >
        <div className="w-[82%] h-[82%] rounded-full border-2 border-dashed border-yellow-100/90" />
      </div>
      {/* Authentic Agito Ground Form emblem */}
      <img
        src={AGITO_CREST_EMBLEM}
        alt=""
        aria-hidden="true"
        className="absolute w-[clamp(62px,11vw,112px)] h-auto pixelated"
        style={{
          opacity: 0.96,
          filter: `drop-shadow(0 0 ${10 + pulse * 10}px rgba(254,240,138,0.95))`,
        }}
      />
      {/* Delicate horizontal/vertical flash cross */}
      <div
        className="absolute w-[clamp(112px,20vw,192px)] h-[2px] bg-gradient-to-r from-transparent via-white to-transparent"
        style={{ opacity: 0.65 * pulse }}
      />
      <div
        className="absolute h-[clamp(112px,20vw,192px)] w-[2px] bg-gradient-to-b from-transparent via-amber-200 to-transparent"
        style={{ opacity: 0.65 * pulse }}
      />
    </div>
  );
};

export const AgitoUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isFinal = formMode === 'FINAL';
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  const accentPrimary = isFinal ? '#FFFFFF' : '#FBBF24';
  const accentSecondary = isFinal ? '#EF4444' : '#F59E0B';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const slashTitle = useMemo(() => {
    const raw = isFinal
      ? 'SHINING TWIN KICK!'
      : (skillName || 'AGITO RIDER KICK').trim().toUpperCase();
    const withBang = raw.endsWith('!') ? raw : `${raw}!`;
    const words = withBang.split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words.slice(0, -1).join(' '),
        main: words[words.length - 1],
      };
    }
    return { top: 'RIDER', main: withBang };
  }, [isFinal, skillName]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  // Pre-warm all pixel pose offscreen canvases on mount for zero-flicker playback
  useEffect(() => {
    if (!isFinal) {
      (Object.keys(AGITO_FINISHER_SPRITES) as AgitoFinisherPose[]).forEach(
        (pose) => {
          getAgitoPoseCanvas(pose);
        }
      );
    }
  }, [isFinal]);

  // Phase 1 & Phase 2 scheduling (CHARGE -> CUTIN -> ACTION)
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

    // Phase 1: CHARGE
    playCue(() => soundFx.buff('ultimate'));

    // Phase 2: CUTIN (Diagonal Tokusatsu Split)
    timers.push(
      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(PHASE_CUTIN_MS * scale))
    );

    // Phase 3: ACTION (5.50s Unique Dynamic Camera Choreography)
    timers.push(
      window.setTimeout(() => {
        setPhase('ACTION');
      }, Math.round(PHASE_ACTION_MS * scale))
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [allowAudio, scale]);

  // Smooth requestAnimationFrame driver for Phase 3 (ACTION)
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
      awakening: false,
      hornOpen: false,
      emblem: false,
      ascension: false,
      prep: false,
      kick: false,
      impact: false,
      rebound: false,
      landing: false,
      explode: false,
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

      // Synchronized audio cues
      if (!fired.awakening && tSec >= 0) {
        fired.awakening = true;
        playCue(() => soundFx.buff('ultimate'));
      }
      if (!fired.hornOpen && tSec >= 0.28) {
        fired.hornOpen = true;
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }
      if (!fired.emblem && tSec >= T_AWAKENING_END) {
        fired.emblem = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.ascension && tSec >= T_EMBLEM_END) {
        fired.ascension = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.prep && tSec >= T_ASCENSION_END) {
        fired.prep = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.kick && tSec >= T_PREP_END) {
        fired.kick = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.impact && tSec >= T_KICK_END) {
        fired.impact = true;
        playCue(() => soundFx.hit());
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }
      if (!fired.rebound && tSec >= T_HIT_STOP_END) {
        fired.rebound = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.landing && tSec >= T_REBOUND_END) {
        fired.landing = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.explode && tSec >= T_EXPLODE_AT) {
        fired.explode = true;
        playCue(() => soundFx.explosion());
      }

      setFrame(computeActionFrame(tSec));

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

  // Map Final Form fallback to standard PixelSprite anims
  const finalFormAnim =
    frame.stage === 'AWAKENING' || frame.stage === 'EMBLEM'
      ? 'SKILL'
      : frame.stage === 'ASCENSION' ||
          frame.stage === 'PREP' ||
          frame.stage === 'KICK' ||
          frame.stage === 'IMPACT'
        ? 'FINISHER'
        : frame.stage === 'REBOUND'
          ? 'IDLE'
          : 'VICTORY';

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#070910] select-none"
    >
      {/* Background for CHARGE & CUTIN (Preserved Agito Ground Form Identity) */}
      {phase !== 'ACTION' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isFinal
              ? 'radial-gradient(ellipse at 52% 60%, rgba(255,255,255,0.28) 0%, rgba(220,38,38,0.28) 38%, rgba(7,9,16,0.98) 80%)'
              : 'radial-gradient(ellipse at 52% 60%, rgba(245,158,11,0.34) 0%, rgba(120,53,15,0.42) 38%, rgba(7,9,16,0.98) 80%)',
          }}
        />
      )}

      {/* Crisp Pixel Scanlines (No Blur) */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25 z-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(251,191,36,0.08) 0px, rgba(251,191,36,0.08) 2px, transparent 2px, transparent 6px)',
        }}
      />

      {/* Crest Watermark & Ground Plane for CHARGE phase (Preserved) */}
      {phase === 'CHARGE' && (
        <>
          <img
            src={AGITO_CREST_EMBLEM}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(140px,28vw,310px)] h-auto pixelated opacity-25 scale-105"
          />
          <div
            className="absolute left-0 right-0 bottom-0 h-[21%] pointer-events-none border-t-2 border-amber-400/70"
            style={{
              background:
                'linear-gradient(180deg, rgba(36,24,10,0.96) 0%, rgba(11,13,22,0.99) 100%)',
            }}
          >
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(251,191,36,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(251,191,36,0.18) 1px, transparent 1px)',
                backgroundSize: '32px 20px',
              }}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {GOLDEN_SPARKS.map((p) => (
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-400/80 text-amber-200 cursor-pointer transition-colors"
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
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-amber-400/80 bg-[#181207]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">
              {isFinal ? 'SHINING EVOLUTION' : 'ALTERING AWAKENING'}
            </span>
            <span className="text-white hidden sm:inline">
              {isFinal ? 'SHINING FORM · FINAL' : 'GROUND FORM · HEISEI #02'}
            </span>
            <span className="text-yellow-200 pr-24">AGITO SEAL READY</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: accentPrimary,
                  boxShadow: `0 0 24px ${accentPrimary}88`,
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
                style={{ fontFamily: 'var(--font-display)', color: '#FEF08A' }}
              >
                {`PLAYER 02 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                {isFinal && <Shield className="w-3.5 h-3.5 text-white" />}
                <span>
                  {isFinal
                    ? 'SHINING CALIBER - READY!'
                    : 'ALTERING UNLEASHED - RIDER KICK!'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-amber-400/80 bg-[#181207]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">
              FINISHER SYSTEM : ONLINE
            </span>
            <span className="text-yellow-200">GOLDEN POWER</span>
          </div>
        </>
      )}

      {/* =================================================================
          PHASE 2: CUTIN (Preserved Verbatim — Diagonal Tokusatsu Split)
         ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#070910]">
          <div className="h-11 sm:h-16 bg-black border-b border-amber-400/70 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
              <span>{isFinal ? 'SHINING FORM!!' : 'AGITO · GROUND FORM!!'}</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-200" />
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#070910]">
            {/* Upper-Left Panel: Helmet & Red Compound Eyes */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#3B2606] via-[#1C1408] to-[#0A0D16]"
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

            {/* Lower-Right Panel: Altering Belt & Kicking Foot */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#713F12] via-[#271808] to-[#0B0E17]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 75% 70%, rgba(254,240,138,0.5) 0%, rgba(245,158,11,0.35) 45%, transparent 74%)',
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

            {/* Diagonal Gold Slash Ribbon */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_32px_rgba(251,191,36,0.9)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background: isFinal
                      ? 'linear-gradient(90deg, #991B1B 0%, #F59E0B 38%, #FFFFFF 64%, #F59E0B 100%)'
                      : 'linear-gradient(90deg, #1E1B18 0%, #B45309 30%, #F59E0B 62%, #FEF08A 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #451A03',
                        textShadow: '3px 3px 0 #090A0F',
                      }}
                    >
                      {slashTitle.top}
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FEF08A] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #451A03',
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

          <div className="h-11 sm:h-16 bg-black border-t border-amber-400/70 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isFinal
                ? 'KAMEN RIDER AGITO · SHINING'
                : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* =================================================================
          PHASE 3: ACTION (Unique Agito Ground Form Dynamic Camera Finisher)
         ================================================================= */}
      {phase === 'ACTION' && (
        <>
          {/* Fixed Top Letterbox Bar (Never Transformed) */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/90 border-b border-amber-400/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={AGITO_CREST_EMBLEM}
                alt="Agito Crest"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain pixelated shrink-0"
              />
              <span
                className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-amber-300 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isFinal ? 'AGITO · SHINING FORM' : 'AGITO · GROUND FORM'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {ACTION_PROGRESS_STEPS.map((item, idx) => (
                <span
                  key={item.stage}
                  className={`h-1.5 w-3.5 transition-all ${
                    idx <= stageIdx
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-200 shadow-[0_0_6px_rgba(251,191,36,0.7)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Viewport Mask for Transformed World Layer */}
          <div className="relative z-20 flex-1 min-h-0 overflow-hidden bg-[#070910]">
            {/* ===============================================================
                INDEPENDENT CINEMATIC WORLD LAYER (Zoom, Pan, Tilt, Shake)
               =============================================================== */}
            <div
              className="absolute inset-0 will-change-transform"
              style={{
                transformOrigin: '50% 50%',
                transform: worldCameraTransform,
              }}
            >
              {/* Extended Obsidian & Sun-Gold Backdrop (prevents edge clipping on zoom/tilt) */}
              <div
                className="absolute -inset-[65%] pointer-events-none"
                style={{
                  background: isFinal
                    ? 'radial-gradient(ellipse at 52% 60%, rgba(255,255,255,0.28) 0%, rgba(220,38,38,0.28) 38%, rgba(7,9,16,0.98) 78%)'
                    : 'radial-gradient(ellipse at 50% 60%, rgba(245,158,11,0.34) 0%, rgba(120,53,15,0.42) 38%, rgba(7,9,16,0.98) 78%)',
                }}
              />

              {/* Subtle World-Space Crest Watermark (Preserved low opacity — NOT the main ground emblem) */}
              <img
                src={AGITO_CREST_EMBLEM}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute left-[48%] top-[42%] -translate-x-1/2 -translate-y-1/2 w-[clamp(150px,28vw,320px)] h-auto pixelated transition-opacity duration-300 ${
                  frame.stage === 'VICTORY'
                    ? 'opacity-28'
                    : frame.stage === 'IMPACT'
                      ? 'opacity-20'
                      : 'opacity-10'
                }`}
              />

              {/* Extended Horizon Grid Floor in World Space */}
              <div
                className="absolute -left-[80%] -right-[80%] -bottom-[55%] h-[73%] pointer-events-none border-t-2 border-amber-400/70"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(36,24,10,0.96) 0%, rgba(11,13,22,0.99) 34%, rgba(6,7,12,1) 100%)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, rgba(251,191,36,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(251,191,36,0.18) 1px, transparent 1px)',
                    backgroundSize: '32px 20px',
                  }}
                />
              </div>

              {/* Delayed Explosion Golden Wash on Victory */}
              {frame.victoryWashAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute -inset-[55%]"
                  style={{
                    background:
                      'radial-gradient(circle at 68% 66%, rgba(254,240,138,0.85) 0%, rgba(245,158,11,0.35) 38%, transparent 70%)',
                    opacity: frame.victoryWashAlpha,
                  }}
                />
              )}

              {/* Ambient World Golden Pixel Sparks (fade gently on Silent Victory) */}
              <div
                className="absolute inset-0 pointer-events-none overflow-visible"
                style={{ opacity: frame.particleFade }}
              >
                {GOLDEN_SPARKS.map((p) => (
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

              {/* ===============================================================
                  STAGE 2: AUTHENTIC AGITO GROUND EMBLEM IN PERSPECTIVE
                 =============================================================== */}
              {frame.emblemGroundAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-10 flex items-center justify-center"
                  style={{
                    left: `${HERO_HOME_X}%`,
                    bottom: `${GROUND_Y_BOTTOM + 2}%`,
                    transform: 'translate(-50%, 50%)',
                    opacity: frame.emblemGroundAlpha,
                  }}
                >
                  {/* Perspective floor plane containing the real Agito crest */}
                  <div
                    className="relative flex items-center justify-center"
                    style={{
                      width: 'clamp(170px, 28vw, 320px)',
                      height: 'clamp(170px, 28vw, 320px)',
                      transform: `perspective(260px) rotateX(68deg) scale(${0.28 + frame.emblemGroundProgress * 0.85})`,
                    }}
                  >
                    {/* Crisp golden inner/outer seal rings lying flat on floor */}
                    <div
                      className="absolute inset-0 rounded-full border-4 border-amber-300"
                      style={{
                        boxShadow:
                          '0 0 28px rgba(251,191,36,0.85), inset 0 0 22px rgba(254,240,138,0.45)',
                      }}
                    />
                    <div className="absolute inset-[12%] rounded-full border-2 border-dashed border-yellow-100/85" />
                    <img
                      src={AGITO_CREST_EMBLEM}
                      alt=""
                      aria-hidden="true"
                      className="w-[74%] h-auto pixelated"
                      style={{
                        filter:
                          'drop-shadow(0 0 18px rgba(254,240,138,0.95)) brightness(1.18)',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Upward Golden Energy Flow Rising from Ground Emblem into Agito */}
              {frame.emblemFlowAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-10"
                  style={{
                    left: `${HERO_HOME_X}%`,
                    bottom: `${GROUND_Y_BOTTOM + 2}%`,
                    transform: 'translateX(-50%)',
                    opacity: frame.emblemFlowAlpha,
                  }}
                >
                  {EMBLEM_RISING_MOTES.map((m) => {
                    const cycle = (frame.tSec * 2.4 + m.phaseOffset) % 1;
                    return (
                      <span
                        key={m.id}
                        className="absolute"
                        style={{
                          left: `${m.dx}px`,
                          bottom: `${cycle * (m.heightPx + 145)}px`,
                          width: `${m.sizePx}px`,
                          height: `${m.sizePx * 2.2}px`,
                          backgroundColor: m.color,
                          opacity: Math.sin(cycle * Math.PI) * 0.9,
                          transform: 'translateX(-50%)',
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* ===============================================================
                  STAGE 3: LUMINOUS VERTICAL ASCENSION TRAIL (Low-Angle Leap)
                 =============================================================== */}
              {frame.ascensionTrailAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-10 flex justify-center"
                  style={{
                    left: `${frame.heroX}%`,
                    bottom: `${GROUND_Y_BOTTOM + 1}%`,
                    height: `${Math.max(12, frame.heroBottom - GROUND_Y_BOTTOM + 12)}%`,
                    width: '88px',
                    transform: 'translateX(-50%)',
                    opacity: frame.ascensionTrailAlpha,
                  }}
                >
                  {/* Tapered luminous vertical light needle (non-rectangular!) */}
                  <div
                    className="h-full w-10"
                    style={{
                      clipPath: 'polygon(50% 0%, 84% 22%, 56% 100%, 44% 100%, 16% 22%)',
                      background:
                        'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 38%, rgba(245,158,11,0.55) 78%, transparent 100%)',
                    }}
                  />
                  {ASCENSION_STREAMS.map((st) => (
                    <span
                      key={st.id}
                      className="absolute bottom-0"
                      style={{
                        left: `calc(50% + ${st.dx}px)`,
                        width: `${st.width}px`,
                        height: `${st.heightPct}%`,
                        clipPath: 'polygon(50% 0%, 100% 35%, 60% 100%, 40% 100%, 0% 35%)',
                        background:
                          'linear-gradient(180deg, #FEF08A 0%, rgba(245,158,11,0.45) 70%, transparent 100%)',
                        transform: 'translateX(-50%)',
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Directional Dive Speed Lines during STAGE 5 (KICK) — aligned clockwise (+28deg) to diagonal dive! */}
              {frame.stage === 'KICK' && (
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

              {/* Fixed World-Space Target Enemy(ies) on the Right */}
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
                    : 104;
                  return (
                    <div
                      key={`${target.name}-${idx}`}
                      className={`relative flex flex-col items-center ${
                        !isPrimary ? 'hidden sm:flex opacity-90' : ''
                      }`}
                    >
                      {/* Golden target lock ring before impact */}
                      {isPrimary &&
                        !frame.enemyStampVisible &&
                        !frame.enemyExploded &&
                        (frame.stage === 'ASCENSION' ||
                          frame.stage === 'PREP' ||
                          frame.stage === 'KICK') && (
                          <div
                            className="absolute -inset-2 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-75"
                            style={{
                              borderColor: '#FBBF24',
                              animationDuration: '2.2s',
                            }}
                          />
                        )}

                      {/* Authentic Agito Emblem Stamped onto Enemy after Impact */}
                      {isPrimary && (
                        <AgitoEnemyStamp
                          visible={frame.enemyStampVisible}
                          scale={frame.enemyStampScale}
                          pulse={frame.enemyStampPulse}
                        />
                      )}

                      <div
                        className={`relative landscape-cutscene-monster ${
                          frame.enemyHit ? 'animate-ult-monster-hit' : ''
                        }`}
                        style={{
                          opacity: frame.enemyExploded ? 0.25 : 1,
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
                      {!frame.enemyExploded && (
                        <div className="mt-1 px-2 py-0.5 bg-black/85 border border-amber-400/60 text-[9px] sm:text-[10px] font-mono font-bold text-amber-100 whitespace-nowrap max-w-[140px] truncate">
                          {target.name}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Delayed Enemy Explosion Across on the Right during SILENT VICTORY */}
              {frame.enemyExploded && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X + 1.5}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                    transform: 'translate(-50%, 50%)',
                  }}
                >
                  <div className="absolute w-[clamp(140px,26vw,290px)] h-[clamp(140px,26vw,290px)] border-4 rotate-45 border-amber-300 animate-shockwave" />
                  <PixelExplosionEffect
                    accentPrimary="#FFFFFF"
                    accentSecondary="#FBBF24"
                    hideLabel
                  />
                </div>
              )}

              {/* Landing Dust Burst when Rebound touches down on the Left */}
              {frame.landingDustAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-20"
                  style={{
                    left: `${HERO_HOME_X}%`,
                    bottom: `${GROUND_Y_BOTTOM + 1}%`,
                    transform: 'translateX(-50%)',
                    opacity: frame.landingDustAlpha,
                  }}
                >
                  {LANDING_DUST_CLOUDS.map((puff) => (
                    <span
                      key={puff.id}
                      className="absolute bg-amber-100/80"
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

              {/* Sharp Tapered Golden Energy Streak Behind Diagonal Kick (NO rectangular box-shadow!) */}
              {frame.diveTrailAlpha > 0.01 && (
                <div
                  className="pointer-events-none absolute z-20 origin-right"
                  style={{
                    left: `${frame.heroX + 1}%`,
                    bottom: `${frame.heroBottom + 10}%`,
                    width: 'clamp(140px, 24vw, 280px)',
                    height: '26px',
                    transform: 'translate(-100%, -50%) rotate(28deg)',
                    opacity: frame.diveTrailAlpha,
                    filter: 'drop-shadow(0 0 8px rgba(251,191,36,0.85))',
                  }}
                >
                  <div
                    className="w-full h-full"
                    style={{
                      clipPath: 'polygon(0% 50%, 76% 8%, 100% 50%, 76% 92%)',
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.75) 45%, #FDE047 80%, #FFFFFF 100%)',
                    }}
                  />
                </div>
              )}

              {/* STAGE 6: Concentrated Golden-White Impact Burst & Shockwave */}
              {frame.stage === 'IMPACT' && (
                <div
                  className="pointer-events-none absolute z-30 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X - 3.5}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 12}%`,
                    transform: 'translate(-50%, 50%)',
                  }}
                >
                  {IMPACT_RAYS.map((ray) => (
                    <span
                      key={ray.id}
                      className="absolute origin-left h-[4px] sm:h-[6px]"
                      style={{
                        width: ray.lenPx,
                        backgroundColor: ray.color,
                        clipPath: 'polygon(0% 0%, 100% 50%, 0% 100%)',
                        transform: `rotate(${ray.deg}deg) translateX(18px)`,
                      }}
                    />
                  ))}
                  <div className="absolute w-[clamp(120px,24vw,260px)] h-[clamp(120px,24vw,260px)] border-4 rotate-45 border-amber-300 animate-shockwave" />
                  <div
                    className="absolute w-[clamp(86px,17vw,190px)] h-[clamp(86px,17vw,190px)] border-4 rounded-full border-white animate-shockwave"
                    style={{ animationDelay: '40ms' }}
                  />
                </div>
              )}

              {/* KAMEN RIDER AGITO CHARACTER (64px Grid, Strictly Nearest-Neighbor) */}
              <div
                className="absolute z-30 flex flex-col items-center pointer-events-none"
                style={{
                  left: `${frame.heroX}%`,
                  bottom: `${frame.heroBottom}%`,
                  transform: `translate(-50%, 0) scale(${frame.heroScale})`,
                }}
              >
                {/* STAGE 1: Subtle Golden Awakening Pulse Behind Helmet (no generic fire!) */}
                {frame.stage === 'AWAKENING' && frame.crossHornAlpha > 0.05 && (
                  <div
                    className="pointer-events-none absolute left-[53%] top-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200/80"
                    style={{
                      width: `${46 + frame.crossHornProgress * 84}px`,
                      height: `${46 + frame.crossHornProgress * 84}px`,
                      opacity: (1 - frame.crossHornProgress * 0.45) * 0.65 * frame.crossHornAlpha,
                      boxShadow: '0 0 18px rgba(254,240,138,0.45)',
                    }}
                  />
                )}

                {/* STAGE 1: Procedural Six-Horn Cross Horn Opening Overlay (Ground Form only) */}
                {!isFinal && frame.crossHornAlpha > 0.01 && (
                  <AgitoCrossHornCanvas
                    progress={frame.crossHornProgress}
                    alpha={frame.crossHornAlpha}
                    className="absolute left-[53%] top-[19%] -translate-x-1/2 -translate-y-1/2 w-[56%] h-auto z-20"
                  />
                )}

                {/* STAGE 4: Converging Golden Light Rays Focused Strictly on Charged Right Foot */}
                {frame.prepRayAlpha > 0.01 && (
                  <div
                    className="pointer-events-none absolute left-[72%] top-[62%] -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
                    style={{ opacity: frame.prepRayAlpha }}
                  >
                    {CONVERGING_FOOT_RAYS.map((ray) => {
                      const dist = lerp(52, 8, frame.prepRayProgress);
                      return (
                        <span
                          key={ray.id}
                          className="absolute origin-left h-[2px] sm:h-[3px]"
                          style={{
                            width: `${ray.lenPx * (1 - frame.prepRayProgress * 0.4)}px`,
                            background: `linear-gradient(90deg, ${ray.color} 0%, transparent 100%)`,
                            transform: `rotate(${ray.deg}deg) translateX(${dist}px)`,
                          }}
                        />
                      );
                    })}
                    <div
                      className="w-5 h-5 rounded-full bg-white"
                      style={{
                        opacity: 0.4 + frame.prepRayProgress * 0.6,
                        boxShadow: '0 0 18px #FDE047, 0 0 32px #F59E0B',
                      }}
                    />
                  </div>
                )}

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
                  <AgitoPixelPoseCanvas
                    pose={frame.pose}
                    className="w-[clamp(118px,32dvh,228px)] h-[clamp(118px,32dvh,228px)]"
                  />
                )}

                {/* Ground Contact Shadow when planted */}
                {(frame.stage === 'AWAKENING' ||
                  frame.stage === 'EMBLEM' ||
                  frame.stage === 'VICTORY') && (
                  <div className="w-[50%] h-2 -mt-2 bg-black/65" />
                )}
              </div>
            </div>

            {/* Screen-Space Impact Comic Popups (unscaled by camera zoom) */}
            {frame.stage === 'IMPACT' &&
              HIT_POPUPS_AGITO.map((pop) => (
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
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 bg-black/92 border-t border-amber-400/60 flex items-center justify-center shrink-0">
            <span
              className="text-xs sm:text-lg md:text-xl font-black tracking-[0.2em] text-amber-200"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {frame.stage === 'VICTORY'
                ? 'AWAKENED SOUL · AGITO!'
                : frame.stage === 'IMPACT' || frame.stage === 'REBOUND'
                  ? 'RIDER KICK IMPACT!'
                  : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </>
      )}

      {/* Crisp Brief Hit-Stop Golden-White Flash */}
      {frame.impactFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[85] bg-amber-100"
          style={{ opacity: frame.impactFlashAlpha }}
        />
      )}
    </div>
  );
};

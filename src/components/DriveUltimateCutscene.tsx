import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  DRIVE_SPEEDROP_FRAME,
  getDriveSpeedropAssetBank,
  pickTridoronView,
  SpeedropAssetBank,
  subscribeDriveSpeedropAssets,
} from '../data/driveSpeedropAssets';
import { drawCharacterPixelFrame, drawEnemyPixelFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { SignatureRiderCutIn } from './SignatureRiderCutIn';
import { UltimateCutsceneProps } from './UltimateCutscene';

const DRIVE_EMBLEM_URL = '/assets/emblems/16_drive.png';

// Exact 10.0s cinematic timeline (scaled at 2x speed)
const TOTAL_DURATION_MS = 10000;
const STAGE_W = 640;
const STAGE_H = 360;

// Classic Tokusatsu Diagonal Cut-In window (preserves Drive's original cut-in style!)
const CUTIN_START_MS = 420;
const CUTIN_END_MS = 1320;

// Phase breakpoints (ms)
const P1_END = 1000; // Finisher Activation (0.0 - 1.0s)
const P2_END = 2200; // Tridoron Acceleration (1.0 - 2.2s)
const P3_END = 3500; // Circular Speed Field (2.2 - 3.5s)
const P4_END = 6500; // Pinball Rider Kick Combo (3.5 - 6.5s)
const P5_END = 8000; // Final Speedrop Impact (6.5 - 8.0s)
const FINAL_IMPACT_MS = 7240;
const FINAL_HITSTOP_MS = 115;

// Orbit center (Enemy position on asphalt arena)
const ORBIT_CX = 336;
const ORBIT_CY = 236;
const ORBIT_RX = 186;
const ORBIT_RY = 54;

export function getDriveUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(TOTAL_DURATION_MS * scale);
}

interface Afterimage {
  frameIdx: number;
  x: number;
  y: number;
  flipX: boolean;
  rot: number;
  age: number;
  maxAge: number;
  tone: 'red' | 'white';
}

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface ShockRing {
  x: number;
  y: number;
  rx: number;
  ry: number;
  maxR: number;
  age: number;
  maxAge: number;
  color: string;
  lineW: number;
}

interface PinballTrail {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  maxAge: number;
  color: string;
}

interface TireMark {
  x: number;
  y: number;
  alpha: number;
  hot: number;
}

interface KickSegment {
  startMs: number;
  hitMs: number;
  endMs: number;
  fromX: number;
  fromY: number;
  hitX: number;
  hitY: number;
  reboundX: number;
  reboundY: number;
  flipX: boolean;
  kickFrame: number;
  tiltRad: number;
  camBiasX: number;
  camBiasY: number;
}

const PINBALL_KICKS: KickSegment[] = [
  {
    startMs: 3500,
    hitMs: 3820,
    endMs: 4060,
    fromX: 162,
    fromY: 228,
    hitX: 298,
    hitY: 212,
    reboundX: 468,
    reboundY: 128,
    flipX: false,
    kickFrame: DRIVE_SPEEDROP_FRAME.KICK_COMPACT,
    tiltRad: -0.06,
    camBiasX: -18,
    camBiasY: -6,
  },
  {
    startMs: 4060,
    hitMs: 4320,
    endMs: 4540,
    fromX: 468,
    fromY: 128,
    hitX: 368,
    hitY: 196,
    reboundX: 194,
    reboundY: 256,
    flipX: true,
    kickFrame: DRIVE_SPEEDROP_FRAME.KICK_HIGH,
    tiltRad: -0.22,
    camBiasX: 24,
    camBiasY: -16,
  },
  {
    startMs: 4540,
    hitMs: 4800,
    endMs: 5020,
    fromX: 194,
    fromY: 256,
    hitX: 300,
    hitY: 224,
    reboundX: 492,
    reboundY: 206,
    flipX: false,
    kickFrame: DRIVE_SPEEDROP_FRAME.KICK_COMPACT,
    tiltRad: -0.1,
    camBiasX: -22,
    camBiasY: 8,
  },
  {
    startMs: 5020,
    hitMs: 5280,
    endMs: 5500,
    fromX: 492,
    fromY: 206,
    hitX: 372,
    hitY: 214,
    reboundX: 212,
    reboundY: 112,
    flipX: true,
    kickFrame: DRIVE_SPEEDROP_FRAME.KICK_HIGH,
    tiltRad: 0.05,
    camBiasX: 26,
    camBiasY: 2,
  },
  {
    startMs: 5500,
    hitMs: 5790,
    endMs: 6020,
    fromX: 212,
    fromY: 112,
    hitX: 306,
    hitY: 194,
    reboundX: 502,
    reboundY: 116,
    flipX: false,
    kickFrame: DRIVE_SPEEDROP_FRAME.KICK_SPEEDROP,
    tiltRad: 0.26,
    camBiasX: -16,
    camBiasY: -18,
  },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}
function easeInCubic(t: number): number {
  const u = clamp01(t);
  return u * u * u;
}
function easeInOutQuad(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
}

/**
 * Continuous parametric Tridoron orbit angle `theta(t)` in radians.
 * Guarantees 100% continuous circular motion with ZERO teleporting.
 */
function sampleTridoronState(tMs: number): {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depthSin: number;
  speedNorm: number;
  braking: boolean;
  orbitAlpha: number;
  headlightIntensity: number;
  taillightIntensity: number;
} {
  // Orbit Y flattening slightly widens during Phase 3 elevated 3/4 view
  const elevT =
    tMs < 2000
      ? 0
      : tMs < 2600
        ? easeInOutQuad((tMs - 2000) / 600)
        : tMs < 3500
          ? 1
          : tMs < 4300
            ? 1 - easeInOutQuad((tMs - 3500) / 800) * 0.45
            : tMs < 6500
              ? 0.55
              : tMs < 7200
                ? lerp(0.55, 0.25, easeInOutQuad((tMs - 6500) / 700))
                : lerp(0.25, 0.55, easeInOutQuad((tMs - 7200) / 1400));

  const effRy = ORBIT_RY + elevT * 26;
  const effRx = ORBIT_RX + elevT * 10;

  // Phase 01: Enters from offscreen left edge smoothly onto left side of arena
  if (tMs < P1_END) {
    const p = easeOutCubic(tMs / P1_END);
    const x = lerp(-86, 56, p);
    const y = lerp(262, 252, p);
    return {
      x,
      y,
      vx: 140 * (1 - p * 0.4),
      vy: -8,
      depthSin: 0.45,
      speedNorm: lerp(0.35, 0.55, p),
      braking: false,
      orbitAlpha: 0,
      headlightIntensity: lerp(0.5, 0.85, p),
      taillightIntensity: 0.2,
    };
  }

  // Phase 02: Accelerates straight into exact entry tangent on circular orbit (theta = 0.96*PI)
  const ENTRY_THETA = Math.PI * 0.96;
  const entryX = ORBIT_CX + Math.cos(ENTRY_THETA) * effRx;
  const entryY = ORBIT_CY + Math.sin(ENTRY_THETA) * effRy;

  if (tMs < P2_END) {
    const u = (tMs - P1_END) / (P2_END - P1_END);
    // First 45% rockets from x=56 into orbit entry tangent; remaining 55% starts sweeping counter-clockwise!
    if (u < 0.45) {
      const k = easeInOutQuad(u / 0.45);
      const x = lerp(56, entryX, k);
      const y = lerp(252, entryY, k);
      return {
        x,
        y,
        vx: 260,
        vy: -20,
        depthSin: Math.sin(ENTRY_THETA),
        speedNorm: lerp(0.55, 0.95, k),
        braking: false,
        orbitAlpha: k * 0.65,
        headlightIntensity: 1,
        taillightIntensity: 0.35,
      };
    }
    const k = (u - 0.45) / 0.55;
    const theta = ENTRY_THETA - k * (Math.PI * 0.82); // clockwise top/front sweep feels crisp & fast
    const x = ORBIT_CX + Math.cos(theta) * effRx;
    const y = ORBIT_CY + Math.sin(theta) * effRy;
    const vx = Math.sin(theta) * effRx; // d/dt(-theta) -> (sin, -cos)
    const vy = -Math.cos(theta) * effRy;
    return {
      x,
      y,
      vx,
      vy,
      depthSin: Math.sin(theta),
      speedNorm: 0.92,
      braking: false,
      orbitAlpha: lerp(0.65, 1, k),
      headlightIntensity: 1,
      taillightIntensity: 0.45,
    };
  }

  // Continuous orbit angle function from P2_END (2.2s) -> 10.0s!
  // We integrate angular velocity smoothly so Tridoron NEVER jumps or teleports.
  // t=2200: theta0 = 0.14*PI
  // t=3500 (P3_END): delta = -2.0*PI (one full blistering circular lap!)
  // t=6500 (P4_END): delta = -3.8*PI (almost two more continuous high-speed laps during pinball kicks!)
  // t=7240 (FINAL_IMPACT): theta passes DIRECTLY BEHIND enemy (sin == -1 => theta % 2PI == -PI/2)
  // t=8000 (P5_END): sweeps cleanly around left side toward parking brake spot
  // t=10000: eases smoothly to a stop at back-left of Drive (theta ≈ -6.96*PI => cos=-0.99, sin=-0.12)
  const thetaAtP2 = ENTRY_THETA - Math.PI * 0.82; // 0.14*PI
  const thetaAtP3 = thetaAtP2 - Math.PI * 2.0; // -1.86*PI
  const thetaAtImpact = -Math.PI * 6.5; // EXACTLY behind enemy: sin(-6.5π) = -1, cos(-6.5π) = 0!
  const thetaAtP4 = thetaAtImpact + Math.PI * 0.88; // approaches from right side going up-left behind enemy
  const monotonicP5 = -Math.PI * 6.84;
  const monotonicPark = -Math.PI * 7.06; // cos = -0.98, sin = +0.18 (parked cleanly front-left / side-left!)

  let theta = thetaAtP2;
  let speedNorm = 1;
  let braking = false;

  if (tMs < P3_END) {
    const u = (tMs - P2_END) / (P3_END - P2_END);
    theta = lerp(thetaAtP2, thetaAtP3, u);
    speedNorm = 1.0;
  } else if (tMs < P4_END) {
    const u = (tMs - P3_END) / (P4_END - P3_END);
    theta = lerp(thetaAtP3, thetaAtP4, u);
    speedNorm = 1.0;
  } else if (tMs < FINAL_IMPACT_MS) {
    const u = (tMs - P4_END) / (FINAL_IMPACT_MS - P4_END);
    theta = lerp(thetaAtP4, thetaAtImpact, easeInOutQuad(u));
    speedNorm = 1.05;
  } else if (tMs < P5_END) {
    const u = (tMs - FINAL_IMPACT_MS) / (P5_END - FINAL_IMPACT_MS);
    theta = lerp(thetaAtImpact, monotonicP5, u);
    speedNorm = lerp(1.0, 0.72, u);
  } else {
    const u = (tMs - P5_END) / (TOTAL_DURATION_MS - P5_END);
    // Smooth braking deceleration to dead stop by 9.35s
    const brakeU = clamp01(u / 0.68);
    theta = lerp(monotonicP5, monotonicPark, easeOutCubic(brakeU));
    speedNorm = brakeU < 1 ? (1 - brakeU) * 0.72 : 0;
    braking = brakeU > 0.05 && brakeU < 0.98;
  }

  // Note: during final victory pull-back, park slightly more right/rear-left so Drive & Tridoron share frame heroically
  const parkBlend = tMs > P5_END ? easeOutCubic(clamp01((tMs - P5_END) / 1400)) : 0;
  const x = ORBIT_CX + Math.cos(theta) * effRx + parkBlend * 22;
  const y = ORBIT_CY + Math.sin(theta) * effRy - parkBlend * 18;

  // Tangent velocity vector for clockwise motion (d/dt(-theta)):
  const vx = Math.sin(theta) * effRx;
  const vy = -Math.cos(theta) * effRy;

  // On final parked pose (speedNorm === 0), smoothly face slightly front-right 3/4 toward viewer/Drive
  const finalVx = speedNorm === 0 ? 0.65 : vx;
  const finalVy = speedNorm === 0 ? 0.75 : vy;

  return {
    x,
    y,
    vx: finalVx,
    vy: finalVy,
    depthSin: Math.sin(theta),
    speedNorm,
    braking,
    orbitAlpha: tMs > P5_END ? lerp(1, 0.25, parkBlend) : 1,
    headlightIntensity: tMs > P5_END ? lerp(1, 0.55, parkBlend) : 1,
    taillightIntensity: braking ? 1.0 : tMs > P5_END ? 0.65 : 0.45,
  };
}

function getPhaseLabel(tMs: number): { code: string; name: string; jp: string } {
  if (tMs < P1_END) return { code: 'PHASE 01', name: 'DRIVER ACTIVATION', jp: '始動' };
  if (tMs < P2_END) return { code: 'PHASE 02', name: 'TRIDORON ACCEL', jp: '加速' };
  if (tMs < P3_END) return { code: 'PHASE 03', name: 'SPEED FIELD ORBIT', jp: '旋回' };
  if (tMs < P4_END) return { code: 'PHASE 04', name: 'PINBALL KICK COMBO', jp: '連撃' };
  if (tMs < P5_END) return { code: 'PHASE 05', name: 'SPEEDROP IMPACT', jp: '必殺' };
  return { code: 'PHASE 06', name: 'FINISH · DRIVE', jp: '決着' };
}

function buildEnemyCanvasPair(target: UltimateTargetEnemy): {
  idle: HTMLCanvasElement;
  damage: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  size: number;
} | null {
  if (typeof document === 'undefined') return null;
  const size = target.enemyDef?.isBoss ? 124 : 108;

  const make = (anim: 'IDLE' | 'DAMAGE') => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    ctx.imageSmoothingEnabled = false;
    if (target.isRivalRider && target.charDef) {
      ctx.save();
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
      drawCharacterPixelFrame(
        ctx,
        target.charDef,
        'BATTLE',
        anim,
        0,
        size,
        size,
        target.formMode || 'BASE'
      );
      ctx.restore();
    } else if (target.enemyDef) {
      drawEnemyPixelFrame(ctx, target.enemyDef, anim, 0, size, size);
    }
    return c;
  };

  const idle = make('IDLE');
  const damage = make('DAMAGE');

  const flash = document.createElement('canvas');
  flash.width = size;
  flash.height = size;
  const fCtx = flash.getContext('2d');
  if (fCtx) {
    fCtx.imageSmoothingEnabled = false;
    fCtx.drawImage(damage, 0, 0);
    fCtx.globalCompositeOperation = 'source-in';
    fCtx.fillStyle = '#FEE2E2';
    fCtx.fillRect(0, 0, size, size);
    fCtx.globalCompositeOperation = 'source-over';
  }
  return { idle, damage, flash, size };
}

export const DriveUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  speedMultiplier = 1,
  targetEnemies,
  allowAudio = true,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;

  const [showCutIn, setShowCutIn] = useState(false);
  const [phaseCode, setPhaseCode] = useState(() => getPhaseLabel(0));
  const [isShaking, setIsShaking] = useState(false);

  const playbackRate = speedMultiplier >= 2 ? 1 / 0.62 : 1;

  const resolvedTarget = useMemo<UltimateTargetEnemy>(
    () => (targetEnemies && targetEnemies.length > 0 ? targetEnemies[0] : FALLBACK_CUTSCENE_ENEMY),
    [targetEnemies]
  );

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    completedRef.current = false;
    const assets: SpeedropAssetBank = getDriveSpeedropAssetBank();
    const unsub = subscribeDriveSpeedropAssets(() => {});

    let enemyPair = buildEnemyCanvasPair(resolvedTarget);

    const playCue = (kind: 'ultimate' | 'hit' | 'sparkle' | 'victory') => {
      if (!allowAudio || audioMutedRef.current || soundFx.getEffectiveVolume('ultimate') <= 0.001) {
        return;
      }
      if (kind === 'ultimate') soundFx.ultimate();
      else soundFx.cutsceneCue(kind);
    };

    // Runtime mutable VFX pools (zero React re-render per frame!)
    const afterimages: Afterimage[] = [];
    const particles: PixelParticle[] = [];
    const shockRings: ShockRing[] = [];
    const pinballTrails: PinballTrail[] = [];
    const tireMarks: TireMark[] = [];

    const spawnBurst = (
      bx: number,
      by: number,
      count: number,
      speedMin: number,
      speedMax: number,
      colors: string[],
      sizeMin = 3,
      sizeMax = 6,
      gravity = 140
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = lerp(speedMin, speedMax, Math.random());
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: Math.round(lerp(sizeMin, sizeMax, Math.random())),
          color: colors[i % colors.length],
          life: 0,
          maxLife: lerp(220, 560, Math.random()),
          gravity,
        });
      }
    };

    const spawnDust = (dx: number, dy: number, dirX: number, count = 2, big = false) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: dx + (Math.random() - 0.5) * 14,
          y: dy + (Math.random() - 0.5) * 6,
          vx: -dirX * lerp(24, 65, Math.random()) + (Math.random() - 0.5) * 24,
          vy: -lerp(18, 48, Math.random()),
          size: big ? Math.round(lerp(5, 9, Math.random())) : Math.round(lerp(3, 6, Math.random())),
          color: i % 3 === 0 ? '#E5E7EB' : '#94A3B8',
          life: 0,
          maxLife: lerp(260, 520, Math.random()),
          gravity: -12,
        });
      }
    };

    // Cue guards
    const hitFired = new Array<boolean>(PINBALL_KICKS.length).fill(false);
    let activationCueFired = false;
    let cutinCueFired = false;
    let accelCueFired = false;
    let finalChargeCueFired = false;
    let finalImpactFired = false;
    let victoryCueFired = false;

    let timelineMs = 0;
    let hitStopLeftMs = 0;
    let shakePower = 0;
    let flashAlpha = 0;
    let enemyRecoilX = 0;
    let enemyRecoilY = 0;
    let enemyFlashLeftMs = 0;
    let lastAfterimageMs = -100;
    let lastTireMarkMs = -100;
    let lastDustMs = -100;
    let lastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let lastPhaseKey = '';
    let cutinVisible = false;
    let shakingState = false;
    let rafId = 0;

    // Resize canvas cleanly to crisp DPR
    const resize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = c.getBoundingClientRect();
      const targetW = Math.max(320, Math.round(rect.width * dpr));
      const targetH = Math.max(180, Math.round(rect.height * dpr));
      if (c.width !== targetW || c.height !== targetH) {
        c.width = targetW;
        c.height = targetH;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const drawPixelBackdrop = (
      ctx: CanvasRenderingContext2D,
      tMs: number,
      pitch: number,
      camX: number,
      camY: number,
      camZoom: number
    ) => {
      // Deep tokusatsu twilight racing highway sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      skyGrad.addColorStop(0, '#090A14');
      skyGrad.addColorStop(0.42, '#1A0D18');
      skyGrad.addColorStop(0.62, '#2B1018');
      skyGrad.addColorStop(1, '#0F111A');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Subtle distant city silhouette blocks (crisp rectangles, parallax with camX)
      const shiftX = Math.round(-(camX - ORBIT_CX) * 0.25);
      const horizonY = Math.round(162 + pitch * 26 - (camY - 210) * 0.22);
      ctx.fillStyle = '#120C1A';
      for (let i = -2; i < 20; i++) {
        const bx = shiftX + i * 44;
        const bh = 24 + ((i * 37) & 31);
        ctx.fillRect(bx, horizonY - bh, 38, bh + 12);
        // Tiny red/amber window dots
        if (i % 2 === 0) {
          ctx.fillStyle = i % 4 === 0 ? '#7F1D1D' : '#451A03';
          ctx.fillRect(bx + 8, horizonY - bh + 8, 4, 4);
          ctx.fillRect(bx + 22, horizonY - bh + 14, 4, 4);
          ctx.fillStyle = '#120C1A';
        }
      }

      // Red dramatic speedway horizon glow
      ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
      ctx.fillRect(0, horizonY - 10, STAGE_W, 18);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, horizonY, STAGE_W, 2);

      // Asphalt ground plane
      const asphaltGrad = ctx.createLinearGradient(0, horizonY, 0, STAGE_H);
      asphaltGrad.addColorStop(0, '#161822');
      asphaltGrad.addColorStop(0.5, '#1D202C');
      asphaltGrad.addColorStop(1, '#0E1018');
      ctx.fillStyle = asphaltGrad;
      ctx.fillRect(0, horizonY + 2, STAGE_W, STAGE_H - horizonY);

      // Crisp pixel perspective road grid lines responding to camera zoom/pitch
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      const rowSteps = 8;
      for (let r = 1; r <= rowSteps; r++) {
        const frac = r / rowSteps;
        const gy = Math.round(horizonY + Math.pow(frac, 1.55) * (STAGE_H - horizonY + 20));
        ctx.fillRect(0, gy, STAGE_W, frac > 0.65 ? 2 : 1);
      }

      // Racing red/white rumble curb strips along horizon edge
      const curbScroll = Math.floor((tMs * (tMs > P1_END && tMs < P5_END ? 0.32 : 0.04)) % 32);
      for (let x = -32; x < STAGE_W + 32; x += 16) {
        const isRed = Math.floor((x + curbScroll) / 16) % 2 === 0;
        ctx.fillStyle = isRed ? '#B91C1C' : '#CBD5E1';
        ctx.fillRect(x - (curbScroll % 16), horizonY + 2, 16, 3);
      }

      // Radial crimson spotlight centered beneath arena action
      const spotR = Math.round(230 * camZoom);
      const spot = ctx.createRadialGradient(
        STAGE_W / 2,
        STAGE_H * 0.66,
        12,
        STAGE_W / 2,
        STAGE_H * 0.66,
        spotR
      );
      spot.addColorStop(0, 'rgba(239, 68, 68, 0.18)');
      spot.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, horizonY, STAGE_W, STAGE_H - horizonY);

      // Crisp horizontal pixel speed lines during Phase 2, 3, 4, 5
      const speedLineAlpha =
        tMs >= P2_END && tMs < P5_END
          ? 0.28
          : tMs >= P1_END && tMs < P2_END
            ? 0.18
            : 0;
      if (speedLineAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = speedLineAlpha;
        for (let i = 0; i < 12; i++) {
          const ly = ((i * 31) % (STAGE_H - 20)) + 10;
          const lw = 56 + ((i * 43) % 90);
          const lx =
            ((tMs * (0.95 + (i % 3) * 0.25) + i * 97) % (STAGE_W + lw * 2)) - lw;
          ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#EF4444' : '#FCA5A5';
          ctx.fillRect(Math.round(STAGE_W - lx), ly, lw, i % 4 === 0 ? 3 : 2);
        }
        ctx.restore();
      }
    };

    const drawCircularSpeedField = (
      ctx: CanvasRenderingContext2D,
      tMs: number,
      orbitAlpha: number
    ) => {
      if (orbitAlpha <= 0.01) return;
      const elevT =
        tMs < 2000
          ? 0
          : tMs < 2600
            ? easeInOutQuad((tMs - 2000) / 600)
            : tMs < 3500
              ? 1
              : tMs < 4300
                ? 1 - easeInOutQuad((tMs - 3500) / 800) * 0.45
                : tMs < 6500
                  ? 0.55
                  : tMs < 7200
                    ? lerp(0.55, 0.25, easeInOutQuad((tMs - 6500) / 700))
                    : lerp(0.25, 0.55, easeInOutQuad((tMs - 7200) / 1400));

      const effRx = ORBIT_RX + elevT * 10;
      const effRy = ORBIT_RY + elevT * 26;

      // Stepped crisp pixel ellipse rings (outer crimson track + inner white guide dash)
      const segs = 48;
      ctx.save();
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const px = Math.round(ORBIT_CX + Math.cos(a) * effRx);
        const py = Math.round(ORBIT_CY + Math.sin(a) * effRy);
        const pulse = (Math.floor(tMs / 60) + i) % 4 === 0;
        ctx.globalAlpha = orbitAlpha * (pulse ? 0.85 : 0.42);
        ctx.fillStyle = pulse ? '#FFFFFF' : '#DC2626';
        ctx.fillRect(px - 3, py - 2, 6, 3);

        // Inner thin slipstream dash
        const ix = Math.round(ORBIT_CX + Math.cos(a) * (effRx - 18));
        const iy = Math.round(ORBIT_CY + Math.sin(a) * (effRy - 7));
        if (i % 2 === 0) {
          ctx.globalAlpha = orbitAlpha * 0.32;
          ctx.fillStyle = '#F87171';
          ctx.fillRect(ix - 2, iy - 1, 4, 2);
        }
      }
      ctx.restore();
    };

    const drawTireMarks = (ctx: CanvasRenderingContext2D) => {
      for (let i = 0; i < tireMarks.length; i++) {
        const m = tireMarks[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, m.alpha);
        ctx.fillStyle = m.hot > 0.35 ? '#EF4444' : '#09090B';
        ctx.fillRect(Math.round(m.x) - 3, Math.round(m.y) - 1, 6, 3);
        if (m.hot > 0.65) {
          ctx.fillStyle = '#FEF2F2';
          ctx.fillRect(Math.round(m.x) - 1, Math.round(m.y), 3, 1);
        }
        ctx.restore();
      }
    };

    const drawDriveSprite = (
      ctx: CanvasRenderingContext2D,
      frameIdx: number,
      x: number,
      y: number,
      flipX: boolean,
      rot: number,
      scaleMul = 1,
      alpha = 1,
      tint: 'none' | 'red' | 'white' = 'none'
    ) => {
      const entry = assets.drive[frameIdx] || assets.drive[0];
      if (!entry) return;
      const src =
        tint === 'red' ? entry.tintRed : tint === 'white' ? entry.tintWhite : entry.normal;
      const dw = Math.round(entry.width * scaleMul);
      const dh = Math.round(entry.height * scaleMul);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(x), Math.round(y - dh * 0.5));
      if (rot !== 0) ctx.rotate(rot);
      if (flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, Math.round(-dw / 2), Math.round(-dh / 2), dw, dh);
      ctx.restore();
    };

    const drawTridoron = (
      ctx: CanvasRenderingContext2D,
      state: ReturnType<typeof sampleTridoronState>,
      tMs: number
    ) => {
      const view = pickTridoronView(
        state.vx,
        state.vy,
        state.speedNorm,
        tMs / 55,
        state.braking
      );
      const entry = assets.car[view.index] || assets.car[0];
      if (!entry) return;

      // Subtle authentic perspective depth scaling (slightly smaller in rear behind enemy!)
      const depthScale = lerp(0.84, 1.12, (state.depthSin + 1) * 0.5);
      const dw = Math.round(entry.width * depthScale);
      const dh = Math.round(entry.height * depthScale);
      const drawX = Math.round(state.x);
      const drawY = Math.round(state.y);

      // Ground contact shadow beneath Tridoron
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(drawX, drawY + 2, dw * 0.44, 7 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Speeding red afterimage ghost just behind Tridoron during high-speed orbit
      if (state.speedNorm > 0.72) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.translate(
          Math.round(drawX - Math.sign(state.vx || 1) * 14 * depthScale),
          Math.round(drawY - Math.sign(state.vy || 0) * 3)
        );
        if (view.flipX) ctx.scale(-1, 1);
        ctx.drawImage(entry.tintRed, Math.round(-dw / 2), Math.round(-dh + 4), dw, dh);
        ctx.restore();
      }

      // Main crisp pixel-art Tridoron sprite
      ctx.save();
      ctx.translate(drawX, drawY);
      if (view.flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(entry.normal, Math.round(-dw / 2), Math.round(-dh + 4), dw, dh);
      ctx.restore();

      // Crisp animated wheel-spin glint overlay (uses IMG_3344 spinning wheels for side/3/4 velocity!)
      if (state.speedNorm > 0.2 && !view.isFrontFacing && !view.isRearFacing) {
        const wheelImg =
          assets.wheels[state.speedNorm > 0.7 ? 3 + (Math.floor(tMs / 45) % 3) : Math.floor(tMs / 90) % 3];
        if (wheelImg) {
          const wSize = Math.round(16 * depthScale);
          ctx.save();
          ctx.globalAlpha = 0.45;
          ctx.drawImage(
            wheelImg,
            Math.round(drawX - dw * 0.3 - wSize / 2),
            Math.round(drawY - wSize + 1),
            wSize,
            wSize
          );
          ctx.drawImage(
            wheelImg,
            Math.round(drawX + dw * 0.27 - wSize / 2),
            Math.round(drawY - wSize + 1),
            wSize,
            wSize
          );
          ctx.restore();
        }
      }

      // Crisp pixel headlight cone flare when facing toward camera
      if (view.isFrontFacing && state.headlightIntensity > 0.1) {
        ctx.save();
        ctx.globalAlpha = state.headlightIntensity * 0.7;
        const flareX = drawX + view.noseDirX * dw * 0.24;
        const flareY = drawY - dh * 0.28;
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(Math.round(flareX - 6), Math.round(flareY - 3), 12, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(flareX - 3), Math.round(flareY - 2), 6, 4);
        ctx.restore();
      }

      // Crisp red taillight brake flare when braking or rear-facing
      if ((state.braking || view.isRearFacing) && state.taillightIntensity > 0.2) {
        ctx.save();
        ctx.globalAlpha = state.taillightIntensity * 0.85;
        ctx.fillStyle = '#FF2A2A';
        ctx.fillRect(Math.round(drawX - 18 * depthScale), Math.round(drawY - dh * 0.45), 10, 5);
        ctx.fillRect(Math.round(drawX + 8 * depthScale), Math.round(drawY - dh * 0.45), 10, 5);
        ctx.restore();
      }
    };

    const drawPixelExplosion = (ctx: CanvasRenderingContext2D, progress: number) => {
      if (progress <= 0 || progress >= 1) return;
      const ex = ORBIT_CX;
      const ey = ORBIT_CY - 44;

      // Crisp stepped red/white starburst diamond core (NO blurry gradients!)
      const coreR = Math.round(lerp(18, 96, easeOutCubic(progress)));
      const fade = 1 - easeInCubic(progress);

      ctx.save();
      ctx.globalAlpha = fade;

      // Outer crimson jagged pixel cross
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(ex - coreR, ey - 10, coreR * 2, 20);
      ctx.fillRect(ex - 10, ey - coreR, 20, coreR * 2);

      // Diagonal crimson/white blocks
      const dR = Math.round(coreR * 0.72);
      ctx.fillStyle = '#EF4444';
      for (let i = -dR; i <= dR; i += 10) {
        ctx.fillRect(ex + i - 6, ey + i - 6, 12, 12);
        ctx.fillRect(ex + i - 6, ey - i - 6, 12, 12);
      }

      // Bright white center core block
      const innerR = Math.round(lerp(34, 8, progress));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ex - innerR, ey - innerR, innerR * 2, innerR * 2);

      // Crisp stepped pixel spark chunks radiating outward
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + 0.2;
        const dist = lerp(24, 148, easeOutCubic(progress));
        const px = Math.round(ex + Math.cos(ang) * dist);
        const py = Math.round(ey + Math.sin(ang) * dist * 0.75);
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FCA5A5' : '#DC2626';
        ctx.fillRect(px - 5, py - 5, 10, 10);
      }
      ctx.restore();
    };

    const drawShockRings = (ctx: CanvasRenderingContext2D) => {
      for (let i = 0; i < shockRings.length; i++) {
        const r = shockRings[i];
        const p = clamp01(r.age / r.maxAge);
        const curRx = lerp(r.rx, r.maxR, easeOutCubic(p));
        const curRy = lerp(r.ry, r.maxR * (r.ry / Math.max(1, r.rx)), easeOutCubic(p));
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.92;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineW * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, curRx, curRy, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawPinballTrails = (ctx: CanvasRenderingContext2D) => {
      for (let i = 0; i < pinballTrails.length; i++) {
        const tr = pinballTrails[i];
        const p = clamp01(tr.age / tr.maxAge);
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = Math.max(2, Math.round(6 * (1 - p)));
        ctx.beginPath();
        ctx.moveTo(Math.round(tr.x1), Math.round(tr.y1));
        ctx.lineTo(Math.round(tr.x2), Math.round(tr.y2));
        ctx.stroke();

        // Crisp white inner speed streak
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1, Math.round(2 * (1 - p)));
        ctx.beginPath();
        ctx.moveTo(Math.round(tr.x1), Math.round(tr.y1));
        ctx.lineTo(Math.round(tr.x2), Math.round(tr.y2));
        ctx.stroke();
        ctx.restore();
      }
    };

    const computeDriveState = (tMs: number) => {
      // Returns { frameIdx, x, y, groundY, flipX, rot, scaleMul, trailTone }
      if (tMs < P1_END) {
        const frameIdx =
          tMs < 260
            ? DRIVE_SPEEDROP_FRAME.IDLE
            : tMs < 460
              ? DRIVE_SPEEDROP_FRAME.DRIVER_REACH
              : DRIVE_SPEEDROP_FRAME.DRIVER_TAP;
        return {
          frameIdx,
          x: 214,
          y: 242,
          groundY: 242,
          flipX: false,
          rot: 0,
          scaleMul: 1,
          trailTone: null as 'red' | 'white' | null,
        };
      }

      if (tMs < P2_END) {
        const u = (tMs - P1_END) / (P2_END - P1_END);
        const frameIdx =
          u < 0.25
            ? DRIVE_SPEEDROP_FRAME.CROUCH_START
            : u < 0.55
              ? DRIVE_SPEEDROP_FRAME.SPRINT_LEAN
              : DRIVE_SPEEDROP_FRAME.SPRINT_FAST;
        return {
          frameIdx,
          x: lerp(214, 174, easeInOutQuad(u)),
          y: lerp(242, 236, u),
          groundY: 238,
          flipX: false,
          rot: 0,
          scaleMul: 1,
          trailTone: u > 0.5 ? ('red' as const) : null,
        };
      }

      if (tMs < P3_END) {
        const u = (tMs - P2_END) / (P3_END - P2_END);
        const runCycle = Math.floor(tMs / 95) % 2 === 0;
        const frameIdx =
          u < 0.78
            ? runCycle
              ? DRIVE_SPEEDROP_FRAME.RUN_1
              : DRIVE_SPEEDROP_FRAME.RUN_2
            : DRIVE_SPEEDROP_FRAME.JUMP_CROUCH;
        return {
          frameIdx,
          x: lerp(174, 162, u),
          y: u > 0.78 ? 236 : 236 - (runCycle ? 4 : 0),
          groundY: 236,
          flipX: false,
          rot: 0,
          scaleMul: 1,
          trailTone: 'red' as const,
        };
      }

      // Phase 04: Pinball Rider Kick Combo!
      if (tMs < P4_END) {
        for (let i = 0; i < PINBALL_KICKS.length; i++) {
          const seg = PINBALL_KICKS[i];
          if (tMs >= seg.startMs && tMs <= seg.endMs) {
            if (tMs <= seg.hitMs) {
              const u = (tMs - seg.startMs) / (seg.hitMs - seg.startMs);
              // Clear anticipation (chamber/tuck) -> extended flying kick contact!
              const frameIdx =
                u < 0.34 ? DRIVE_SPEEDROP_FRAME.KICK_CHAMBER : seg.kickFrame;
              const k = easeInCubic(u);
              return {
                frameIdx,
                x: lerp(seg.fromX, seg.hitX, k),
                y: lerp(seg.fromY, seg.hitY, k),
                groundY: 242,
                flipX: seg.flipX,
                rot: seg.tiltRad,
                scaleMul: 1.04,
                trailTone: i % 2 === 0 ? ('red' as const) : ('white' as const),
              };
            }
            const u = (tMs - seg.hitMs) / (seg.endMs - seg.hitMs);
            // Recoil arc outward like a pinball!
            const frameIdx =
              u < 0.32 ? DRIVE_SPEEDROP_FRAME.AIR_TUCK_1 : DRIVE_SPEEDROP_FRAME.AIR_DROP;
            const k = easeOutCubic(u);
            return {
              frameIdx,
              x: lerp(seg.hitX, seg.reboundX, k),
              y: lerp(seg.hitY, seg.reboundY, k) - Math.sin(u * Math.PI) * 24,
              groundY: 242,
              flipX: seg.flipX,
              rot: seg.tiltRad * 0.5 + (seg.flipX ? -0.25 : 0.25) * u,
              scaleMul: 1.0,
              trailTone: 'red' as const,
            };
          }
        }
        // Hold energy-charging launch crest 6020 -> 6500
        const u = clamp01((tMs - 6020) / (P4_END - 6020));
        return {
          frameIdx:
            u < 0.45 ? DRIVE_SPEEDROP_FRAME.JUMP_LEAP : DRIVE_SPEEDROP_FRAME.KICK_CHAMBER,
          x: lerp(502, 506, u),
          y: lerp(116, 108, Math.sin(u * Math.PI)),
          groundY: 242,
          flipX: true,
          rot: -0.14,
          scaleMul: 1.06,
          trailTone: 'white' as const,
        };
      }

      // Phase 05: Final Speedrop Impact (6.5 - 8.0s)
      if (tMs < P5_END) {
        if (tMs < 7040) {
          // Charge pose on crest before diving
          const u = (tMs - P4_END) / (7040 - P4_END);
          return {
            frameIdx:
              u < 0.55 ? DRIVE_SPEEDROP_FRAME.KICK_CHAMBER : DRIVE_SPEEDROP_FRAME.KICK_SPEEDROP,
            x: 506,
            y: 108 - Math.sin(u * Math.PI * 2) * 3,
            groundY: 244,
            flipX: true,
            rot: -0.28,
            scaleMul: 1.12,
            trailTone: 'red' as const,
          };
        }
        if (tMs < FINAL_IMPACT_MS) {
          // Blistering final Speedrop diagonal dive!
          const u = (tMs - 7040) / (FINAL_IMPACT_MS - 7040);
          const k = easeInCubic(u);
          return {
            frameIdx: DRIVE_SPEEDROP_FRAME.KICK_SPEEDROP,
            x: lerp(506, 358, k),
            y: lerp(108, 206, k),
            groundY: 244,
            flipX: true,
            rot: -0.34,
            scaleMul: 1.16,
            trailTone: u > 0.45 ? ('white' as const) : ('red' as const),
          };
        }
        // Recoil bounce left past enemy to prepare skid landing
        const u = (tMs - FINAL_IMPACT_MS) / (P5_END - FINAL_IMPACT_MS);
        const k = easeOutCubic(u);
        return {
          frameIdx:
            u < 0.45 ? DRIVE_SPEEDROP_FRAME.RECOIL_CROUCH : DRIVE_SPEEDROP_FRAME.SLIDE_1,
          x: lerp(358, 258, k),
          y: lerp(206, 248, k) - Math.sin(u * Math.PI) * 52,
          groundY: 248,
          flipX: false,
          rot: 0,
          scaleMul: 1.04,
          trailTone: u < 0.5 ? ('red' as const) : null,
        };
      }

      // Phase 06: Skid brake -> rise -> Confident Victory Stance (8.0 - 10.0s)
      const u = (tMs - P5_END) / (TOTAL_DURATION_MS - P5_END);
      if (u < 0.28) {
        const k = easeOutCubic(u / 0.28);
        return {
          frameIdx: u < 0.14 ? DRIVE_SPEEDROP_FRAME.SLIDE_1 : DRIVE_SPEEDROP_FRAME.SLIDE_2,
          x: lerp(258, 294, k),
          y: 250,
          groundY: 250,
          flipX: false,
          rot: 0,
          scaleMul: 1.02,
          trailTone: null,
        };
      }
      if (u < 0.52) {
        return {
          frameIdx:
            u < 0.4 ? DRIVE_SPEEDROP_FRAME.RISE_READY : DRIVE_SPEEDROP_FRAME.HIP_CONFIDENT,
          x: 294,
          y: 250,
          groundY: 250,
          flipX: false,
          rot: 0,
          scaleMul: 1.03,
          trailTone: null,
        };
      }
      return {
        frameIdx: DRIVE_SPEEDROP_FRAME.VICTORY,
        x: 294,
        y: 250,
        groundY: 250,
        flipX: false,
        rot: 0,
        scaleMul: 1.06,
        trailTone: null,
      };
    };

    const computeCamera = (tMs: number) => {
      // Dynamic cinematic camera framing across all 6 phases!
      let camX = ORBIT_CX;
      let camY = 212;
      let zoom = 1.0;
      let pitch = 0;

      if (tMs < P1_END) {
        // Medium close-up on Drive Driver -> smooth pull-back revealing Enemy & Tridoron!
        const p = easeInOutQuad(clamp01((tMs - 220) / 780));
        camX = lerp(228, 304, p);
        camY = lerp(218, 214, p);
        zoom = lerp(1.78, 1.04, p);
        pitch = lerp(-0.22, 0.0, p);
      } else if (tMs < P2_END) {
        // Wide dynamic 3/4 tracking Tridoron entering the arena
        const p = easeOutCubic((tMs - P1_END) / (P2_END - P1_END));
        camX = lerp(280, ORBIT_CX, p);
        camY = lerp(214, 206, p);
        zoom = lerp(1.04, 0.96, p);
        pitch = lerp(0, 0.18, p);
      } else if (tMs < P3_END) {
        // Slightly elevated 3/4 wide shot showcasing the FULL circular trajectory!
        const p = easeInOutQuad((tMs - P2_END) / (P3_END - P2_END));
        camX = ORBIT_CX + Math.sin(p * Math.PI) * 14;
        camY = 202;
        zoom = 0.92;
        pitch = 0.34;
      } else if (tMs < P4_END) {
        // Dynamic pinball tracking swings following Drive's directional kicks
        let biasX = 0;
        let biasY = 0;
        for (const seg of PINBALL_KICKS) {
          if (tMs >= seg.startMs && tMs <= seg.endMs) {
            const k = Math.sin(
              clamp01((tMs - seg.startMs) / (seg.endMs - seg.startMs)) * Math.PI
            );
            biasX = seg.camBiasX * k;
            biasY = seg.camBiasY * k;
            break;
          }
        }
        camX = ORBIT_CX + biasX;
        camY = 206 + biasY;
        zoom = 1.06 + Math.sin((tMs - P3_END) * 0.008) * 0.04;
        pitch = 0.12;
      } else if (tMs < P5_END) {
        // Dramatic low-angle 3/4 hero shot tightening on Final Speedrop Impact!
        if (tMs < FINAL_IMPACT_MS) {
          const p = easeInOutQuad((tMs - P4_END) / (FINAL_IMPACT_MS - P4_END));
          camX = lerp(368, 344, p);
          camY = lerp(186, 204, p);
          zoom = lerp(1.18, 1.36, p);
          pitch = lerp(-0.18, -0.32, p);
        } else {
          const p = easeOutCubic((tMs - FINAL_IMPACT_MS) / (P5_END - FINAL_IMPACT_MS));
          camX = lerp(344, 304, p);
          camY = lerp(204, 214, p);
          zoom = lerp(1.42, 1.1, p);
          pitch = lerp(-0.3, -0.05, p);
        }
      } else {
        // Slow majestic wide pull-back revealing BOTH Drive & parked Tridoron!
        const p = easeOutCubic((tMs - P5_END) / (TOTAL_DURATION_MS - P5_END));
        camX = lerp(304, 250, p);
        camY = lerp(214, 208, p);
        zoom = lerp(1.1, 1.02, p);
        pitch = lerp(-0.05, 0.06, p);
      }

      return { camX, camY, zoom, pitch };
    };

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rawDt = Math.max(0, Math.min(60, now - lastPerf));
      lastPerf = now;
      const scaledDt = rawDt * playbackRate;

      if (hitStopLeftMs > 0) {
        hitStopLeftMs = Math.max(0, hitStopLeftMs - scaledDt);
      } else {
        timelineMs += scaledDt;
      }

      if (timelineMs >= TOTAL_DURATION_MS) {
        finishOnce();
        return;
      }

      // Lazy retry enemy canvas in case external sprites finished loading
      if (!enemyPair) {
        enemyPair = buildEnemyCanvasPair(resolvedTarget);
      }

      // Phase label sync (minimal React updates only on phase boundary!)
      const pInfo = getPhaseLabel(timelineMs);
      if (pInfo.code !== lastPhaseKey) {
        lastPhaseKey = pInfo.code;
        setPhaseCode(pInfo);
      }

      // Classic Cut-In visibility sync
      const shouldShowCutIn = timelineMs >= CUTIN_START_MS && timelineMs <= CUTIN_END_MS;
      if (shouldShowCutIn !== cutinVisible) {
        cutinVisible = shouldShowCutIn;
        setShowCutIn(shouldShowCutIn);
      }

      // Audio cues & impact events
      if (!activationCueFired && timelineMs >= 160) {
        activationCueFired = true;
        playCue('ultimate');
        shockRings.push({
          x: 214,
          y: 204,
          rx: 10,
          ry: 10,
          maxR: 96,
          age: 0,
          maxAge: 520,
          color: '#EF4444',
          lineW: 4,
        });
      }
      if (!cutinCueFired && timelineMs >= CUTIN_START_MS) {
        cutinCueFired = true;
        playCue('sparkle');
      }
      if (!accelCueFired && timelineMs >= P1_END + 120) {
        accelCueFired = true;
        playCue('sparkle');
      }

      // Pinball kicks impact triggers
      PINBALL_KICKS.forEach((seg, idx) => {
        if (!hitFired[idx] && timelineMs >= seg.hitMs) {
          hitFired[idx] = true;
          playCue('hit');
          hitStopLeftMs = 46;
          shakePower = 7;
          flashAlpha = 0.28;
          enemyRecoilX = seg.flipX ? -18 : 18;
          enemyRecoilY = idx === 4 ? 10 : -8;
          enemyFlashLeftMs = 150;
          pinballTrails.push({
            x1: seg.fromX,
            y1: seg.fromY - 30,
            x2: seg.hitX,
            y2: seg.hitY - 28,
            age: 0,
            maxAge: 420,
            color: idx % 2 === 0 ? '#EF4444' : '#FCA5A5',
          });
          shockRings.push({
            x: seg.hitX,
            y: seg.hitY - 28,
            rx: 8,
            ry: 8,
            maxR: 62,
            age: 0,
            maxAge: 320,
            color: idx % 2 === 0 ? '#FFFFFF' : '#EF4444',
            lineW: 4,
          });
          spawnBurst(
            seg.hitX,
            seg.hitY - 28,
            12,
            70,
            210,
            ['#FFFFFF', '#EF4444', '#FCA5A5'],
            3,
            6,
            140
          );
        }
      });

      if (!finalChargeCueFired && timelineMs >= P4_END + 80) {
        finalChargeCueFired = true;
        playCue('sparkle');
        shockRings.push({
          x: 506,
          y: 78,
          rx: 12,
          ry: 12,
          maxR: 86,
          age: 0,
          maxAge: 480,
          color: '#FFFFFF',
          lineW: 4,
        });
      }

      if (!finalImpactFired && timelineMs >= FINAL_IMPACT_MS) {
        finalImpactFired = true;
        playCue('ultimate');
        hitStopLeftMs = FINAL_HITSTOP_MS;
        shakePower = 15;
        flashAlpha = 0.72;
        enemyRecoilX = -28;
        enemyRecoilY = -10;
        enemyFlashLeftMs = 340;
        pinballTrails.push({
          x1: 506,
          y1: 78,
          x2: ORBIT_CX,
          y2: ORBIT_CY - 38,
          age: 0,
          maxAge: 520,
          color: '#EF4444',
        });
        // Ground & core circular shockwaves!
        shockRings.push({
          x: ORBIT_CX,
          y: ORBIT_CY,
          rx: 28,
          ry: 12,
          maxR: 250,
          age: 0,
          maxAge: 620,
          color: '#EF4444',
          lineW: 7,
        });
        shockRings.push({
          x: ORBIT_CX,
          y: ORBIT_CY - 40,
          rx: 16,
          ry: 16,
          maxR: 170,
          age: 0,
          maxAge: 520,
          color: '#FFFFFF',
          lineW: 6,
        });
        spawnBurst(
          ORBIT_CX,
          ORBIT_CY - 42,
          28,
          100,
          310,
          ['#FFFFFF', '#EF4444', '#FCA5A5', '#DC2626'],
          4,
          9,
          160
        );
      }

      if (!victoryCueFired && timelineMs >= P5_END + 900) {
        victoryCueFired = true;
        playCue('victory');
      }

      // Compute continuous positions & camera
      const car = sampleTridoronState(timelineMs);
      const drv = computeDriveState(timelineMs);
      const cam = computeCamera(timelineMs);

      // Update VFX buffers (only when not frozen in hit-stop)
      if (hitStopLeftMs <= 0) {
        if (drv.trailTone && timelineMs - lastAfterimageMs > 46) {
          lastAfterimageMs = timelineMs;
          afterimages.push({
            frameIdx: drv.frameIdx,
            x: drv.x,
            y: drv.y,
            flipX: drv.flipX,
            rot: drv.rot,
            age: 0,
            maxAge: 230,
            tone: drv.trailTone,
          });
          if (afterimages.length > 7) afterimages.shift();
        }
        if (car.speedNorm > 0.3 && timelineMs >= P1_END && timelineMs - lastTireMarkMs > 36) {
          lastTireMarkMs = timelineMs;
          tireMarks.push({
            x: car.x,
            y: car.y,
            alpha: car.orbitAlpha * 0.65,
            hot: car.speedNorm > 0.85 ? 1 : 0.4,
          });
          if (tireMarks.length > 56) tireMarks.shift();
        }
        if (timelineMs - lastDustMs > 75) {
          lastDustMs = timelineMs;
          if (car.speedNorm > 0.45 && timelineMs >= P1_END && timelineMs < P5_END + 600) {
            spawnDust(car.x, car.y - 2, Math.sign(car.vx || 1), 1, false);
          }
          if (car.braking) {
            spawnDust(car.x, car.y - 2, Math.sign(car.vx || 1), 2, true);
          }
          if (timelineMs >= P5_END && timelineMs < P5_END + 540) {
            spawnDust(drv.x - 10, drv.y - 2, 1, 2, true);
          }
        }

        // Decay particles & rings
        for (let i = afterimages.length - 1; i >= 0; i--) {
          afterimages[i].age += scaledDt;
          if (afterimages[i].age >= afterimages[i].maxAge) afterimages.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += scaledDt;
          const s = scaledDt / 1000;
          p.x += p.vx * s;
          p.y += p.vy * s;
          p.vy += p.gravity * s;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }
        for (let i = shockRings.length - 1; i >= 0; i--) {
          shockRings[i].age += scaledDt;
          if (shockRings[i].age >= shockRings[i].maxAge) shockRings.splice(i, 1);
        }
        for (let i = pinballTrails.length - 1; i >= 0; i--) {
          pinballTrails[i].age += scaledDt;
          if (pinballTrails[i].age >= pinballTrails[i].maxAge) pinballTrails.splice(i, 1);
        }
        for (let i = tireMarks.length - 1; i >= 0; i--) {
          tireMarks[i].alpha -= scaledDt * 0.00045;
          tireMarks[i].hot = Math.max(0, tireMarks[i].hot - scaledDt * 0.0014);
          if (tireMarks[i].alpha <= 0.02) tireMarks.splice(i, 1);
        }
      }

      // Decay recoil, shake & flash
      enemyRecoilX *= Math.pow(0.08, rawDt / 160);
      enemyRecoilY *= Math.pow(0.08, rawDt / 160);
      enemyFlashLeftMs = Math.max(0, enemyFlashLeftMs - rawDt);
      shakePower = Math.max(0, shakePower - rawDt * 0.042);
      flashAlpha = Math.max(0, flashAlpha - rawDt * 0.0028);

      const nowShaking = shakePower > 1.5;
      if (nowShaking !== shakingState) {
        shakingState = nowShaking;
        setIsShaking(nowShaking);
      }

      const sx = shakePower > 0.2 ? (Math.random() - 0.5) * shakePower * 2 : 0;
      const sy = shakePower > 0.2 ? (Math.random() - 0.5) * shakePower * 1.4 : 0;

      // Render crisp full-viewport Canvas frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const cw = canvas.width;
        const ch = canvas.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, cw, ch);

        // Aspect-fit/cover scaling preserving full arena clarity on every landscape screen
        const baseScale = Math.max(cw / STAGE_W, ch / STAGE_H) * 0.96;
        const fitScale = Math.min(cw / STAGE_W, ch / STAGE_H);
        const stageScale = Math.min(baseScale, fitScale * 1.18);

        ctx.save();
        ctx.translate(cw / 2 + sx * stageScale, ch / 2 + sy * stageScale);
        ctx.scale(stageScale, stageScale);
        ctx.translate(-STAGE_W / 2, -STAGE_H / 2);

        // 1. Backdrop Layer
        drawPixelBackdrop(ctx, timelineMs, cam.pitch, cam.camX, cam.camY, cam.zoom);

        // Apply cinematic camera transform around world stage
        ctx.save();
        ctx.translate(STAGE_W / 2, STAGE_H * 0.58);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.camX, -cam.camY);

        // 2. Ground Track, Circular Speed Field & Tire-Mark Layer
        drawCircularSpeedField(ctx, timelineMs, car.orbitAlpha);
        drawTireMarks(ctx);
        drawShockRings(ctx);

        // 3. Pinball Trajectory Lines (behind actors)
        drawPinballTrails(ctx);

        // 4. Depth-Sorted Actor Layer (Tridoron vs Enemy vs Drive)
        const drawEnemy = () => {
          const isDefeated = timelineMs >= FINAL_IMPACT_MS + 650;
          const ex = Math.round(ORBIT_CX + enemyRecoilX);
          const ey = Math.round(ORBIT_CY + enemyRecoilY);
          const eAlpha = isDefeated ? Math.max(0.18, 1 - (timelineMs - (FINAL_IMPACT_MS + 650)) / 1000) : 1;

          // Enemy ground shadow
          ctx.save();
          ctx.globalAlpha = eAlpha;
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath();
          ctx.ellipse(ex, ORBIT_CY + 2, 34, 8, 0, 0, Math.PI * 2);
          ctx.fill();

          if (enemyPair) {
            const img = enemyFlashLeftMs > 0 ? enemyPair.damage : enemyPair.idle;
            const s = enemyPair.size;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, Math.round(ex - s / 2), Math.round(ey - s + 8), s, s);
            if (enemyFlashLeftMs > 0 && Math.floor(timelineMs / 35) % 2 === 0) {
              ctx.globalAlpha = 0.65;
              ctx.drawImage(enemyPair.flash, Math.round(ex - s / 2), Math.round(ey - s + 8), s, s);
            }
          }
          ctx.restore();
        };

        const drawDriveLayer = () => {
          // Ground contact shadow directly beneath Drive (shrinks when airborne!)
          const heightAboveGround = Math.max(0, drv.groundY - drv.y);
          const shScale = Math.max(0.35, 1 - heightAboveGround / 170);
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(drv.x, drv.groundY + 2, 24 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Translucent pixel afterimages ONLY (never duplicate solid Riders!)
          for (let i = 0; i < afterimages.length; i++) {
            const a = afterimages[i];
            const ratio = 1 - a.age / a.maxAge;
            drawDriveSprite(
              ctx,
              a.frameIdx,
              a.x,
              a.y,
              a.flipX,
              a.rot,
              1.0,
              ratio * 0.42,
              a.tone
            );
          }

          // Phase 01 Drive Driver pulse aura
          if (timelineMs >= 260 && timelineMs < 950) {
            const pulseP = ((timelineMs - 260) % 260) / 260;
            ctx.save();
            ctx.globalAlpha = (1 - pulseP) * 0.9;
            ctx.strokeStyle = pulseP < 0.5 ? '#FFFFFF' : '#EF4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(drv.x, drv.y - 32, 10 + pulseP * 40, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Phase 05 charge energy ring around Drive's kicking foot
          if (timelineMs >= 6480 && timelineMs < FINAL_IMPACT_MS) {
            const rPulse = 14 + Math.sin(timelineMs * 0.04) * 5;
            ctx.save();
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(drv.x - 16, drv.y - 18, rPulse + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(drv.x - 16, drv.y - 18, rPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Main SINGLE Drive Rider sprite
          drawDriveSprite(ctx, drv.frameIdx, drv.x, drv.y, drv.flipX, drv.rot, drv.scaleMul, 1, 'none');
        };

        // Proper depth sorting by ground Y / orbit sin(theta)
        const carBehindEnemy = car.depthSin < 0;
        if (carBehindEnemy) {
          drawTridoron(ctx, car, timelineMs);
          drawEnemy();
        } else {
          drawEnemy();
          drawTridoron(ctx, car, timelineMs);
        }
        drawDriveLayer();

        // 5. Crisp Pixel Explosion & VFX Particle Layer
        if (timelineMs >= FINAL_IMPACT_MS && timelineMs < FINAL_IMPACT_MS + 660) {
          drawPixelExplosion(ctx, (timelineMs - FINAL_IMPACT_MS) / 660);
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const alpha = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
          ctx.restore();
        }

        ctx.restore(); // end camera transform

        // High-speed pixel impact flash overlay
        if (flashAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = flashAlpha;
          ctx.fillStyle = flashAlpha > 0.45 ? '#FFFFFF' : '#EF4444';
          ctx.fillRect(0, 0, STAGE_W, STAGE_H);
          ctx.restore();
        }

        ctx.restore(); // end stage transform
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, playbackRate, resolvedTarget, allowAudio]);

  const content = (
    <div
      role="dialog"
      aria-label="Kamen Rider Drive Speedrop Finisher"
      className={`fixed inset-0 z-[9999] overflow-hidden select-none bg-[#090A14] ${
        isShaking ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Hybrid Crisp Pixel-Art Canvas Stage (Layers: Backdrop, Speed Track, Car/Enemy/Drive, VFX, Camera) */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Full-Bleed Signature Diagonal Split Cut-In Overlay (0.42s - 1.32s) */}
      {showCutIn && (
        <SignatureRiderCutIn
          riderLabel="KAMEN RIDER DRIVE"
          styleLabel="TYPE SPEED"
          finisherTitle="SPEEDROP!!"
          headerTagline="START YOUR ENGINE!"
          beltTagline="FULL THROTTLE"
          portraitUrl="/assets/drive/speedrop/cutin_face.png"
          beltUrl="/assets/drive/speedrop/cutin_belt.png"
          emblemUrl={DRIVE_EMBLEM_URL}
          accentPrimary="#DC2626"
          accentSecondary="#38BDF8"
          borderColor="#FACC15"
          upperPanelGradient="linear-gradient(135deg, #7F1D1D 0%, #1E1B2E 52%, #0F172A 100%)"
          lowerPanelGradient="linear-gradient(315deg, #0C4A6E 0%, #1E1420 48%, #7F1D1D 100%)"
          ribbonGradient="linear-gradient(90deg, #991B1B 0%, #DC2626 28%, #F59E0B 56%, #FEF08A 74%, #991B1B 100%)"
          bgDark="#05040A"
        />
      )}

      {/* Subtle Cinema Letterbox Bars (shown outside cut-in; cut-in provides full header/footer bars) */}
      {!showCutIn && (
        <>
          <div className="absolute inset-x-0 top-0 h-2 bg-black/90 pointer-events-none z-20" />
          <div className="absolute inset-x-0 bottom-0 h-2 bg-black/90 pointer-events-none z-20" />
        </>
      )}

      {/* Minimal Corner Title & Phase Indicator (Hidden during Cut-In for clean footer bar) */}
      {!showCutIn && (
        <div className="absolute bottom-3.5 left-4 z-40 pointer-events-none flex items-center gap-2.5 bg-[#090A12]/80 border-l-4 border-red-500 px-3 py-1.5 backdrop-blur-[1px]">
          <img src={DRIVE_EMBLEM_URL} alt="" className="w-6 h-6 object-contain hidden sm:block" />
          <div className="leading-tight">
            <div
              className="text-xs sm:text-sm font-black italic tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              SPEEDROP <span className="text-red-400 font-normal not-italic text-[11px]">スピードロップ</span>
            </div>
            <div className="text-[10px] font-mono tracking-widest text-slate-300">
              {phaseCode.code} · {phaseCode.name}
            </div>
          </div>
        </div>
      )}

      {/* Top Audio Mute & Skip Controls */}
      <div className="absolute top-2.5 right-3 z-[60] flex items-center gap-2">
        {allowAudio && (
          <button
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-red-500/80 text-red-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};

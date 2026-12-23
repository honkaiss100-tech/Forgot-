import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  KUUGA_FINISHER_SPRITES,
  KuugaFinisherPose,
} from '../data/kuugaFinisherSprites';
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
type KuugaActionStage = KuugaFinisherPose;

const KUUGA_CREST_EMBLEM = '/assets/emblems/01_kuuga.png';

// Preserved Phase 1 & Phase 2 timings (ms)
// CHARGE (0–820ms) + CUTIN (820–1900ms) + ACTION (1900–7100ms, 5.20s dynamic camera Rider Kick)
const PHASE_CUTIN_MS = 820;
const PHASE_ACTION_MS = 1900;
const ACTION_DURATION_MS = 5200;
export const KUUGA_ULTIMATE_DURATION_MS = PHASE_ACTION_MS + ACTION_DURATION_MS;

// Action timeline markers (seconds relative to ACTION start, immediately after CUTIN)
const T_DASH_END = 0.7; // 0.00–0.70s: DASH (frame 03)
const T_TAKEOFF_END = 1.3; // 0.70–1.30s: TAKEOFF (frame 04)
const T_PREP_END = 1.9; // 1.30–1.90s: KICK PREPARATION close-up (frame 05)
const T_KICK_END = 2.6; // 1.90–2.60s: FLYING RIDER KICK (frame 06)
const T_HIT_STOP_END = 2.72; // 2.60–2.72s: 120ms exact contact hit-stop (frame 07)
const T_IMPACT_END = 3.1; // 2.72–3.10s: Kick-through follow-through (frame 07)
const T_RECOVERY_END = 3.8; // 3.10–3.80s: Landing recovery past enemy (frame 08)
const T_EXPLODE_AT = 3.96; // Delayed tokusatsu explosion behind Kuuga
const T_ACTION_END = 5.2; // 3.80–5.20s: Iconic thumbs-up victory hold (frame 09)

// Fixed world coordinates (% of stage viewport) so Kuuga kicks cleanly THROUGH the enemy
const ENEMY_WORLD_X = 54;
const ENEMY_WORLD_BOTTOM = 18;
const GROUND_Y_BOTTOM = 16;

// Ordered progress steps for the top letterbox indicator (frames 03 -> 09)
const ACTION_PROGRESS_STEPS: KuugaActionStage[] = [
  'DASH',
  'TAKEOFF',
  'PREP',
  'KICK',
  'IMPACT',
  'RECOVERY',
  'FINISH',
];

export function getKuugaUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(KUUGA_ULTIMATE_DURATION_MS * scale);
}

// Deterministic pixel embers & speed lines (no re-randomizing per render)
const EMBER_PARTICLES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 19 + 5) % 92) + 4,
  delayMs: (idx * 95) % 1000,
  sizePx: idx % 3 === 0 ? 7 : 4,
  color: idx % 3 === 0 ? '#FDE047' : idx % 2 === 0 ? '#EF4444' : '#FB923C',
}));

const SPEED_LINES = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  topPct: 6 + idx * 5.8,
  leftOffsetPct: ((idx * 13) % 34) - 18,
  widthPct: 28 + ((idx * 19) % 44),
  opacity: 0.45 + ((idx * 7) % 5) * 0.1,
  color: idx % 3 === 0 ? 'rgba(253,224,71,0.82)' : 'rgba(248,113,113,0.78)',
}));

const DASH_DUST_PUFFS = [
  { id: 0, dx: -22, dy: 4, size: 12 },
  { id: 1, dx: -40, dy: -3, size: 16 },
  { id: 2, dx: -58, dy: 2, size: 10 },
];

const LANDING_DUST_PUFFS = [
  { id: 0, dx: -42, dy: 2, size: 15 },
  { id: 1, dx: -24, dy: -5, size: 12 },
  { id: 2, dx: 22, dy: 2, size: 14 },
  { id: 3, dx: 42, dy: -4, size: 16 },
  { id: 4, dx: 0, dy: -7, size: 10 },
];

const FADED_ENERGY_SPARKS = [
  { id: 0, dx: -34, dy: -22, size: 6, color: '#FDE047' },
  { id: 1, dx: -14, dy: -42, size: 5, color: '#FB923C' },
  { id: 2, dx: 18, dy: -36, size: 6, color: '#FACC15' },
  { id: 3, dx: 36, dy: -18, size: 5, color: '#EF4444' },
  { id: 4, dx: 6, dy: -54, size: 4, color: '#FFFFFF' },
];

const HIT_POPUPS_MIGHTY = [
  {
    id: 'k-hit-1',
    text: 'HIT!',
    top: '20%',
    left: '52%',
    delay: 0,
    bg: 'from-rose-600 to-orange-500',
    border: '#FDE047',
  },
  {
    id: 'k-hit-2',
    text: 'CRITICAL!',
    top: '36%',
    left: '40%',
    delay: 75,
    bg: 'from-amber-400 via-orange-500 to-rose-600',
    border: '#FFFFFF',
  },
  {
    id: 'k-hit-3',
    text: 'SEALING!',
    top: '55%',
    left: '58%',
    delay: 150,
    bg: 'from-red-600 to-amber-500',
    border: '#FEF08A',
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
  stage: KuugaActionStage;
  tSec: number;
  heroX: number; // % from left
  heroBottom: number; // % from bottom
  heroScale: number;
  heroMirrorX: boolean; // Only true on symmetric FINISH victory pose so explosion sits behind Kuuga on the left
  camFocusX: number; // % from left
  camFocusY: number; // % from top (100 - bottom)
  camZoom: number;
  camTiltDeg: number;
  shakeX: number; // px
  shakeY: number; // px
  isHitStop: boolean;
  enemyHit: boolean;
  enemySealVisible: boolean;
  enemyExploded: boolean;
  enemyGone: boolean;
  enemyPushPx: number;
  impactFlashAlpha: number;
  showThroughSlash: boolean;
  throughSlashProgress: number;
  goldenLightAlpha: number;
}

function computeActionFrame(tRaw: number): ActionFrameState {
  const t = Math.max(0, Math.min(T_ACTION_END, tRaw));

  // Default baseline
  let stage: KuugaActionStage = 'DASH';
  let heroX = 14;
  let heroBottom = GROUND_Y_BOTTOM;
  let heroScale = 1.04;
  let heroMirrorX = false;

  let camFocusX = 44;
  let camFocusY = 62;
  let camZoom = 1.0;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let isHitStop = false;
  let enemyHit = false;
  let enemySealVisible = false;
  let enemyExploded = false;
  let enemyGone = false;
  let enemyPushPx = 0;
  let impactFlashAlpha = 0;
  let showThroughSlash = false;
  let throughSlashProgress = 0;
  let goldenLightAlpha = 0;

  if (t < T_DASH_END) {
    // 0.00–0.70s — DASH (frame 03)
    // Accelerates left -> right; camera tracks Kuuga and zooms 1.0x -> 1.15x
    stage = 'DASH';
    const p = clamp01(t / T_DASH_END);
    const accel = easeInQuad(p);
    heroX = lerp(14, 34, accel);
    heroBottom = GROUND_Y_BOTTOM;
    heroScale = lerp(1.04, 1.07, p);

    // Camera tracks Kuuga while keeping the enemy framed ahead on the right
    camFocusX = lerp(45, 42, easeOutQuad(p));
    camFocusY = lerp(63, 66, easeOutQuad(p));
    camZoom = lerp(1.0, 1.15, easeOutQuad(p));
    camTiltDeg = 0;
  } else if (t < T_TAKEOFF_END) {
    // 0.70–1.30s — TAKEOFF (frame 04)
    // Natural curved upward jump arc; camera pans upward to follow Kuuga; enemy stays fixed
    stage = 'TAKEOFF';
    const p = clamp01((t - T_DASH_END) / (T_TAKEOFF_END - T_DASH_END));
    heroX = lerp(34, 40, easeOutQuad(p));
    // Parabolic takeoff curve rising cleanly to aerial apex
    const arc = 1 - Math.pow(1 - p, 2.2);
    heroBottom = lerp(GROUND_Y_BOTTOM, 50, arc);
    heroScale = lerp(1.07, 1.05, p);

    camFocusX = lerp(42, 43, easeOutQuad(p));
    camFocusY = lerp(66, 39, easeOutCubic(p));
    camZoom = lerp(1.15, 1.24, easeOutQuad(p));
    camTiltDeg = lerp(0, -1.2, easeOutQuad(p));
  } else if (t < T_PREP_END) {
    // 1.30–1.90s — KICK PREPARATION (frame 05)
    // Brief aerial slow-motion pause + dramatic camera close-up focused on extended flaming foot
    stage = 'PREP';
    const p = clamp01((t - T_TAKEOFF_END) / (T_PREP_END - T_TAKEOFF_END));
    // Slow-motion drift upward at apex for anticipation
    const slowP = easeOutCubic(p);
    heroX = lerp(40, 41.8, slowP);
    heroBottom = lerp(50, 52.5, slowP);
    heroScale = lerp(1.06, 1.1, slowP);

    // Dramatic close-up focused squarely on Kuuga's extended lower-right flaming boot
    const focusZoom = easeOutCubic(Math.min(1, p / 0.38));
    camFocusX = lerp(43, heroX + 3.8, focusZoom);
    camFocusY = lerp(39, 100 - (heroBottom + 6.5), focusZoom);
    camZoom = lerp(1.24, 2.15, focusZoom) + Math.sin(p * Math.PI) * 0.04;
    camTiltDeg = lerp(-1.2, -3.5, focusZoom);
  } else if (t < T_KICK_END) {
    // 1.90–2.60s — FLYING RIDER KICK (frame 06)
    // Snap cut wide + subtle ~5deg camera tilt; heavy accelerating diagonal dive into enemy
    stage = 'KICK';
    const p = clamp01((t - T_PREP_END) / (T_KICK_END - T_PREP_END));
    const dive = easeInCubic(p);
    heroX = lerp(33, ENEMY_WORLD_X + 0.5, dive);
    heroBottom = lerp(58, ENEMY_WORLD_BOTTOM + 6.5, dive);
    heroScale = lerp(1.06, 1.16, dive);

    // Wide cinematic cut back tracking the diagonal comet path toward the enemy
    camFocusX = lerp(45, 53, easeInOutCubic(p));
    camFocusY = lerp(50, 62, easeInOutCubic(p));
    camZoom = lerp(1.04, 1.18, easeInQuad(p));
    camTiltDeg = -4.9;
    // Slight wind vibration as kick reaches terminal velocity
    if (p > 0.55) {
      const vib = (p - 0.55) * 4.5;
      shakeX = Math.sin(t * 95) * vib;
      shakeY = Math.cos(t * 110) * vib * 0.6;
    }
  } else if (t < T_IMPACT_END) {
    // 2.60–3.10s — SEALING IMPACT (frame 07)
    // 120ms hit-stop at exact contact (2.60–2.72s), then Kuuga kicks CLEANLY THROUGH the enemy!
    stage = 'IMPACT';
    enemyHit = true;
    enemySealVisible = true;
    showThroughSlash = true;

    if (t < T_HIT_STOP_END) {
      // Exact 120ms Hit-Stop Freeze at collision point
      isHitStop = true;
      const hp = clamp01((t - T_KICK_END) / (T_HIT_STOP_END - T_KICK_END));
      heroX = ENEMY_WORLD_X + 0.5;
      heroBottom = ENEMY_WORLD_BOTTOM + 6.5;
      heroScale = 1.22;

      camFocusX = ENEMY_WORLD_X + 1.5;
      camFocusY = 66;
      camZoom = lerp(1.48, 1.54, hp);
      camTiltDeg = -2.4;

      // Directional shake along the diagonal kick vector
      const decay = 1 - hp * 0.25;
      shakeX = Math.sin(t * 165) * 10 * decay + 4 * decay;
      shakeY = Math.cos(t * 145) * 6 * decay + 3 * decay;
      enemyPushPx = 8;
      impactFlashAlpha = hp < 0.45 ? 0.68 * (1 - hp / 0.45) : 0;
      throughSlashProgress = hp * 0.35;
    } else {
      // 2.72–3.10s: Blazing kick-through slicing past the enemy to the right!
      const fp = clamp01((t - T_HIT_STOP_END) / (T_IMPACT_END - T_HIT_STOP_END));
      const through = easeOutCubic(fp);
      heroX = lerp(ENEMY_WORLD_X + 0.5, 76, through);
      heroBottom = lerp(ENEMY_WORLD_BOTTOM + 6.5, GROUND_Y_BOTTOM + 3.5, through);
      heroScale = lerp(1.22, 1.12, through);

      // Camera follows the kick-through cleanly without losing the enemy on the left
      camFocusX = lerp(ENEMY_WORLD_X + 1.5, 63, easeOutQuad(fp));
      camFocusY = lerp(66, 65, easeOutQuad(fp));
      camZoom = lerp(1.54, 1.28, easeOutQuad(fp));
      camTiltDeg = lerp(-2.4, -0.8, easeOutQuad(fp));

      const damp = Math.pow(1 - fp, 2);
      shakeX = Math.sin(t * 140) * 8 * damp;
      shakeY = Math.cos(t * 120) * 5 * damp;
      enemyPushPx = lerp(8, 18, easeOutQuad(fp));
      throughSlashProgress = lerp(0.35, 1.0, fp);
    }
  } else if (t < T_RECOVERY_END) {
    // 3.10–3.80s — RECOVERY (frame 08)
    // Kuuga lands naturally PAST the enemy on the right; camera eases wide to frame both
    stage = 'RECOVERY';
    enemyHit = true;
    enemySealVisible = true;
    enemyPushPx = 14;

    const p = clamp01((t - T_IMPACT_END) / (T_RECOVERY_END - T_IMPACT_END));
    const drop = easeOutCubic(Math.min(1, p / 0.34));
    heroX = lerp(76, 78, drop);
    // Subtle heroic landing settle bounce
    const bounce = p > 0.3 && p < 0.65 ? Math.sin(((p - 0.3) / 0.35) * Math.PI) * 1.4 : 0;
    heroBottom = lerp(GROUND_Y_BOTTOM + 3.5, GROUND_Y_BOTTOM, drop) + bounce;
    heroScale = lerp(1.12, 1.03, drop);

    // Smoothly pull camera back out to frame BOTH enemy (left) and Kuuga (right)
    camFocusX = lerp(63, 61, easeOutCubic(p));
    camFocusY = lerp(65, 62, easeOutCubic(p));
    camZoom = lerp(1.28, 1.06, easeOutCubic(p));
    camTiltDeg = lerp(-0.8, 0, easeOutCubic(p));
  } else {
    // 3.80–5.20s — ICONIC FINISH (frame 09)
    // Kuuga stands tall past the enemy, gives thumbs-up; enemy detonates BEHIND him!
    stage = 'FINISH';
    heroX = 78;
    heroBottom = GROUND_Y_BOTTOM;
    heroMirrorX = true; // Cleanly places thumbs-up outward on the right & baked-in blast toward the enemy on the left

    const p = clamp01((t - T_RECOVERY_END) / (T_ACTION_END - T_RECOVERY_END));
    heroScale = lerp(1.06, 1.12, easeOutQuad(Math.min(1, p / 0.35)));

    enemyExploded = t >= T_EXPLODE_AT;
    enemyGone = t >= T_EXPLODE_AT + 0.08;
    enemySealVisible = !enemyExploded;
    enemyHit = true;
    enemyPushPx = 14;

    if (enemyExploded) {
      const ep = clamp01((t - T_EXPLODE_AT) / 0.55);
      const damp = Math.pow(1 - ep, 2.1);
      shakeX = Math.sin(t * 150) * 9 * damp;
      shakeY = Math.cos(t * 125) * 6 * damp;
      goldenLightAlpha = ep < 0.3 ? lerp(0, 0.32, ep / 0.3) : lerp(0.32, 0.14, (ep - 0.3) / 0.7);
      if (ep < 0.16) {
        impactFlashAlpha = 0.38 * (1 - ep / 0.16);
      }
    }

    // Heroic wide victory composition framing Kuuga foreground-right & exploding enemy mid-left
    camFocusX = lerp(61, 63, easeOutCubic(p));
    camFocusY = lerp(62, 60, easeOutCubic(p));
    camZoom = lerp(1.06, 1.11, easeInOutCubic(p));
    camTiltDeg = 0;
  }

  return {
    stage,
    tSec: t,
    heroX,
    heroBottom,
    heroScale,
    heroMirrorX,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    isHitStop,
    enemyHit,
    enemySealVisible,
    enemyExploded,
    enemyGone,
    enemyPushPx,
    impactFlashAlpha,
    showThroughSlash,
    throughSlashProgress,
    goldenLightAlpha,
  };
}

// Cache offscreen canvases for each crisp 64px-grid finisher pose
const kuugaPoseCanvasCache = new Map<KuugaFinisherPose, HTMLCanvasElement>();

function getKuugaPoseCanvas(pose: KuugaFinisherPose): HTMLCanvasElement {
  const cached = kuugaPoseCanvasCache.get(pose);
  if (cached) return cached;
  const sprite = KUUGA_FINISHER_SPRITES[pose];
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
  kuugaPoseCanvasCache.set(pose, canvas);
  return canvas;
}

interface KuugaPixelPoseProps {
  pose: KuugaFinisherPose;
  mirrorX?: boolean;
  className?: string;
}

/**
 * Renders Kuuga's crisp 64px-grid Mighty Kick finisher pose at nearest-neighbor scale
 * preserving consistent pixel proportions across every pose.
 */
const KuugaPixelPoseCanvas: React.FC<KuugaPixelPoseProps> = ({
  pose,
  mirrorX = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sprite = KUUGA_FINISHER_SPRITES[pose];
  const drawSize = 180;
  const unitScale = (drawSize * 0.86) / 64;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src = getKuugaPoseCanvas(pose);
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

    ctx.save();
    if (mirrorX) {
      ctx.translate(drawSize, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0, sprite.width, sprite.height, drawX, drawY, drawW, drawH);
    } else {
      ctx.drawImage(src, 0, 0, sprite.width, sprite.height, drawX, drawY, drawW, drawH);
    }
    ctx.restore();
  }, [pose, mirrorX, sprite.width, sprite.height, sprite.bottomGapPx, unitScale]);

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
 * Crisp pixel-art golden electrical arcs crackling around Kuuga's extended foot
 * during KICK PREPARATION — complements the flame already baked into frame 05
 * without duplicating flames.
 */
const KuugaBootLightningCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const G = 48;
    const P = 3;
    ctx.imageSmoothingEnabled = false;

    const drawSeg = (x0: number, y0: number, x1: number, y1: number, col: string) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      ctx.fillStyle = col;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        ctx.fillRect(
          Math.round(x0 + (x1 - x0) * u) * P,
          Math.round(y0 + (y1 - y0) * u) * P,
          P,
          P
        );
      }
    };

    const drawBolt = (pts: Array<[number, number]>, outer: string, core: string) => {
      for (let i = 0; i < pts.length - 1; i++) {
        drawSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], outer);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        drawSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], core);
      }
    };

    let tick = 0;
    const render = () => {
      ctx.clearRect(0, 0, G * P, G * P);
      const j = (seed: number) => Math.round(Math.sin(tick * 2.1 + seed) * 3);

      // Branching golden-white pixel arcs focused around Kuuga's extended foot
      drawBolt(
        [
          [8, 12 + j(1)],
          [16, 18 - j(2)],
          [24, 22 + j(3)],
          [32, 30],
          [41 + j(4), 36],
        ],
        '#F59E0B',
        '#FEF08A'
      );
      drawBolt(
        [
          [14, 34 + j(5)],
          [22, 29 - j(1)],
          [30, 32 + j(2)],
          [38, 24 - j(3)],
          [44, 18 + j(4)],
        ],
        '#FACC15',
        '#FFFFFF'
      );
      if (tick % 2 === 0) {
        drawBolt(
          [
            [24, 42],
            [29 + j(2), 35],
            [36, 39 + j(1)],
            [43, 31],
          ],
          '#FDE047',
          '#FFFFFF'
        );
      }

      // Crisp corner sparks orbiting boot sole
      const sparks: Array<[number, number]> = [
        [20 + j(1), 24],
        [36, 16 + j(2)],
        [40 + j(3), 38],
        [18, 39 - j(4)],
      ];
      sparks.forEach(([sx, sy], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FDE047';
        ctx.fillRect((sx - 1) * P, sy * P, P * 3, P);
        ctx.fillRect(sx * P, (sy - 1) * P, P, P * 3);
      });
    };

    render();
    const id = window.setInterval(() => {
      tick += 1;
      render();
    }, 68);
    return () => window.clearInterval(id);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={144}
      height={144}
      className={`pixelated pointer-events-none select-none ${className}`}
    />
  );
};

/**
 * Kuuga's golden Linto Sealing Energy symbol projected onto the enemy at contact
 * (distinct from the foot flame/ring baked into frame 07).
 */
const KuugaSealingSymbol: React.FC<{ active: boolean; exploded: boolean }> = ({
  active,
  exploded,
}) => {
  if (!active || exploded) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex items-center justify-center">
      {/* Outer golden-red shock ring */}
      <div
        className="w-[clamp(98px,18vw,176px)] h-[clamp(98px,18vw,176px)] rounded-full border-[3px] border-amber-300 flex items-center justify-center animate-spin"
        style={{
          animationDuration: '3.2s',
          boxShadow:
            '0 0 24px rgba(250,204,21,0.9), inset 0 0 18px rgba(239,68,68,0.6)',
        }}
      >
        <div className="w-[82%] h-[82%] rounded-full border-2 border-dashed border-rose-400/90" />
      </div>
      {/* Inner crisp Kuuga crest / Linto seal mark */}
      <img
        src={KUUGA_CREST_EMBLEM}
        alt=""
        aria-hidden="true"
        className="absolute w-[clamp(56px,11vw,108px)] h-auto pixelated opacity-95 drop-shadow-[0_0_20px_rgba(253,224,71,0.95)]"
      />
      {/* Stylized golden ring cross-flares */}
      <div
        className="absolute w-[clamp(112px,20vw,196px)] h-[3px] bg-gradient-to-r from-transparent via-amber-200 to-transparent"
        style={{ boxShadow: '0 0 12px #FACC15' }}
      />
      <div
        className="absolute h-[clamp(112px,20vw,196px)] w-[3px] bg-gradient-to-b from-transparent via-amber-200 to-transparent"
        style={{ boxShadow: '0 0 12px #FACC15' }}
      />
    </div>
  );
};

export const KuugaUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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
  const accentPrimary = isFinal ? '#FACC15' : '#EF4444';
  const accentSecondary = isFinal ? '#FFFFFF' : '#F59E0B';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const slashTitle = useMemo(() => {
    const raw = isFinal
      ? 'ULTIMATE KICK!'
      : (skillName || 'MIGHTY KICK').trim().toUpperCase();
    const withBang = raw.endsWith('!') ? raw : `${raw}!`;
    const words = withBang.split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words.slice(0, -1).join(' '),
        main: words[words.length - 1],
      };
    }
    return { top: 'MIGHTY', main: withBang };
  }, [isFinal, skillName]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  // Warm the pixel pose cache immediately on mount for zero-flicker playback
  useEffect(() => {
    if (!isFinal) {
      (Object.keys(KUUGA_FINISHER_SPRITES) as KuugaFinisherPose[]).forEach((pose) => {
        getKuugaPoseCanvas(pose);
      });
    }
  }, [isFinal]);

  // Phase 1 & 2 orchestration (preserved verbatim timing) -> hands off cleanly to rAF ACTION engine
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

    // Phase 1: CHARGE (preserved)
    playCue(() => soundFx.buff('ultimate'));

    // Phase 2: CUTIN (preserved)
    timers.push(
      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(PHASE_CUTIN_MS * scale))
    );

    // Phase 3: ACTION (Dynamic camera Rider Kick timeline)
    timers.push(
      window.setTimeout(() => {
        setPhase('ACTION');
      }, Math.round(PHASE_ACTION_MS * scale))
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [allowAudio, scale]);

  // High-precision rAF camera + kick-through timeline during ACTION phase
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
      dash: false,
      takeoff: false,
      prep: false,
      kick: false,
      impact: false,
      recovery: false,
      finish: false,
      explode: false,
    };

    const actionDurationRealMs = ACTION_DURATION_MS * scale;
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedRealMs = now - startMs;
      const tSec = Math.min(T_ACTION_END, (elapsedRealMs / actionDurationRealMs) * T_ACTION_END);

      // Synchronized audio cues
      if (!fired.dash && tSec >= 0) {
        fired.dash = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.takeoff && tSec >= T_DASH_END) {
        fired.takeoff = true;
        playCue(() => soundFx.hit());
      }
      if (!fired.prep && tSec >= T_TAKEOFF_END) {
        fired.prep = true;
        playCue(() => soundFx.skill());
      }
      if (!fired.kick && tSec >= T_PREP_END) {
        fired.kick = true;
        playCue(() => soundFx.ultimate());
      }
      if (!fired.impact && tSec >= T_KICK_END) {
        fired.impact = true;
        playCue(() => soundFx.explosion());
      }
      if (!fired.recovery && tSec >= T_IMPACT_END) {
        fired.recovery = true;
        playCue(() => soundFx.tap());
      }
      if (!fired.finish && tSec >= T_RECOVERY_END) {
        fired.finish = true;
        playCue(() => soundFx.buff('ultimate'));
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

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, allowAudio, scale]);

  const stageIdx = ACTION_PROGRESS_STEPS.indexOf(frame.stage);

  // Map Final Form fallback to standard PixelSprite anims
  const finalFormAnim =
    frame.stage === 'DASH'
      ? 'DASH'
      : frame.stage === 'TAKEOFF' ||
          frame.stage === 'PREP' ||
          frame.stage === 'KICK' ||
          frame.stage === 'IMPACT'
        ? 'FINISHER'
        : frame.stage === 'RECOVERY'
          ? 'IDLE'
          : 'VICTORY';

  // Independent cinematic world camera transform (never transforms HUD / bars / nav)
  const worldCameraTransform = `translate3d(${frame.shakeX.toFixed(1)}px, ${frame.shakeY.toFixed(1)}px, 0) rotate(${frame.camTiltDeg.toFixed(2)}deg) scale(${frame.camZoom.toFixed(3)}) translate3d(${(50 - frame.camFocusX).toFixed(2)}%, ${(50 - frame.camFocusY).toFixed(2)}%, 0)`;

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#080306] select-none"
    >
      {/* Existing Kuuga Retro Crimson/Gold Base Background (Preserved Identity) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isFinal
            ? 'radial-gradient(ellipse at 52% 62%, rgba(250,204,21,0.34) 0%, rgba(120,53,15,0.45) 38%, rgba(7,6,14,0.98) 80%)'
            : 'radial-gradient(ellipse at 52% 62%, rgba(220,38,38,0.42) 0%, rgba(127,29,29,0.48) 38%, rgba(8,3,6,0.98) 80%)',
        }}
      />

      {/* Subtle Pixel Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,215,0,0.08) 0px, rgba(255,215,0,0.08) 2px, transparent 2px, transparent 6px)',
        }}
      />

      {/* Rising Ember / Aura Particles (Fixed Ambient Layer during CHARGE) */}
      {phase === 'CHARGE' && (
        <>
          <img
            src={KUUGA_CREST_EMBLEM}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(140px,28vw,320px)] h-auto pixelated opacity-25 scale-105"
          />
          <div
            className="absolute left-0 right-0 bottom-0 h-[21%] pointer-events-none border-t-2 border-amber-400/55"
            style={{
              background:
                'linear-gradient(180deg, rgba(58,18,18,0.95) 0%, rgba(20,7,10,0.98) 100%)',
              boxShadow: 'inset 0 6px 24px rgba(245,158,11,0.2)',
            }}
          >
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(253,224,71,0.25) 1px, transparent 1px), linear-gradient(0deg, rgba(253,224,71,0.18) 1px, transparent 1px)',
                backgroundSize: '36px 22px',
              }}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {EMBER_PARTICLES.map((p) => (
              <span
                key={p.id}
                className="absolute bottom-[18%] animate-ult-particle"
                style={{
                  left: `${p.leftPct}%`,
                  width: `${p.sizePx}px`,
                  height: `${p.sizePx}px`,
                  backgroundColor: p.color,
                  animationDelay: `${p.delayMs}ms`,
                  boxShadow: `0 0 10px ${p.color}`,
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* Top Audio & SKIP Controls (FIXED — never transformed by camera) */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-400/70 text-amber-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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
          PHASE 1: CHARGE (PRESERVED — Do Not Redesign)
         ================================================================= */}
      {phase === 'CHARGE' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-amber-400/80 bg-[#1B090C]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">
              {isFinal ? 'ULTIMATE DARKNESS' : 'ARCLE AWAKENING'}
            </span>
            <span className="text-white hidden sm:inline">
              {isFinal ? 'RISING MIGHTY · FINAL' : 'MIGHTY FORM · HEISEI #01'}
            </span>
            <span className="text-rose-300 pr-24">LINTO SEAL READY</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: accentPrimary,
                  boxShadow: `0 0 28px ${accentPrimary}99, inset 0 0 18px ${accentPrimary}44`,
                }}
              />
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{
                  borderColor: accentSecondary,
                  animationDirection: 'reverse',
                  animationDuration: '0.9s',
                  boxShadow: `0 0 22px ${accentSecondary}88`,
                }}
              />
              <div
                className="absolute w-40 h-40 rounded-full blur-2xl opacity-55 pointer-events-none"
                style={{ backgroundColor: accentPrimary }}
              />
              <div className="relative z-10 drop-shadow-[0_0_24px_rgba(250,204,21,0.9)] landscape-cutscene-sprite">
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
                <span>
                  {isFinal
                    ? 'ULTIMATE POWER - READY!'
                    : 'ARCLE SEAL ENGAGED - MIGHTY KICK!'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-amber-400/80 bg-[#1B090C]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">FINISHER SYSTEM : ONLINE</span>
            <span className="text-rose-300">LINTO POWER</span>
          </div>
        </>
      )}

      {/* =================================================================
          PHASE 2: CUTIN (PRESERVED — Do Not Redesign)
         ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#080306]">
          <div className="h-11 sm:h-16 bg-black border-b border-amber-400/60 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_12px_rgba(250,204,21,0.85)] inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
              <span>{isFinal ? 'ULTIMATE FORM!!' : 'ARCLE · MIGHTY FORM!!'}</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
            </span>
          </div>

          {/* Tokusatsu Diagonal Split Using Pixel Kuuga Model */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#080306]">
            {/* UPPER-LEFT PANEL: Zoomed Pixel Kuuga Helmet & Red Compound Eyes */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#5C0E18] via-[#2B080F] to-[#0D0609]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-65"
                style={{
                  background: `radial-gradient(circle at 26% 32%, ${accentPrimary}88 0%, transparent 70%)`,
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

            {/* LOWER-RIGHT PANEL: Zoomed Pixel Kuuga Arcle Belt */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#6B2D05] via-[#2A0E08] to-[#1A050A]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background: `radial-gradient(circle at 75% 70%, rgba(250,204,21,0.55) 0%, rgba(239,68,68,0.35) 45%, transparent 74%)`,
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

            {/* DIAGONAL CRIMSON-GOLD SLASH RIBBON */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_40px_rgba(245,158,11,0.9)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background: isFinal
                      ? 'linear-gradient(90deg, #111827 0%, #B45309 34%, #FACC15 55%, #FFFFFF 72%, #B45309 100%)'
                      : 'linear-gradient(90deg, #991B1B 0%, #DC2626 32%, #F59E0B 62%, #FDE047 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #7F1D1D',
                        textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(255,255,255,0.85)',
                      }}
                    >
                      {slashTitle.top}
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FEF08A] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #7F1D1D',
                        textShadow: '4px 4px 0 #090A0F, 0 0 22px rgba(250,204,21,0.95)',
                      }}
                    >
                      {slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-amber-400/60 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isFinal ? 'KAMEN RIDER KUUGA · ULTIMATE' : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* =================================================================
          PHASE 3: ACTION (Dynamic Camera Rider Kick-Through Choreography)
         ================================================================= */}
      {phase === 'ACTION' && (
        <>
          {/* FIXED Retro Arcade Letterbox Top Bar (Never Transformed) */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/90 border-b border-amber-400/55 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={KUUGA_CREST_EMBLEM}
                alt="Kuuga Crest"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain pixelated shrink-0"
              />
              <span
                className="text-[11px] sm:text-sm font-bold tracking-[0.16em] text-amber-300 truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isFinal ? 'KUUGA · ULTIMATE FORM' : 'KUUGA · MIGHTY FORM'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {ACTION_PROGRESS_STEPS.map((stepName, idx) => (
                <span
                  key={stepName}
                  className={`h-1.5 w-4 transition-all ${
                    idx <= stageIdx
                      ? 'bg-gradient-to-r from-amber-300 to-rose-500 shadow-[0_0_6px_rgba(251,191,36,0.75)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* VIEWPORT WINDOW (Masks transformed cinematic world layer cleanly) */}
          <div className="relative z-20 flex-1 min-h-0 overflow-hidden">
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
              {/* Extended World Backdrop so Pan/Zoom/Tilt never expose empty edges */}
              <div
                className="absolute -inset-[65%] pointer-events-none"
                style={{
                  background: isFinal
                    ? 'radial-gradient(ellipse at 52% 60%, rgba(250,204,21,0.34) 0%, rgba(120,53,15,0.45) 36%, rgba(7,6,14,0.98) 76%)'
                    : 'radial-gradient(ellipse at 52% 60%, rgba(220,38,38,0.42) 0%, rgba(127,29,29,0.46) 36%, rgba(8,3,6,0.98) 76%)',
                }}
              />

              {/* Giant Kuuga Crest Watermark in World Space */}
              <img
                src={KUUGA_CREST_EMBLEM}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute left-[54%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-[clamp(160px,28vw,340px)] h-auto pixelated transition-all duration-300 ${
                  frame.stage === 'FINISH'
                    ? 'opacity-45 scale-125 drop-shadow-[0_0_32px_rgba(253,224,71,0.85)]'
                    : frame.stage === 'IMPACT'
                      ? 'opacity-35 scale-115 drop-shadow-[0_0_24px_rgba(245,158,11,0.7)]'
                      : 'opacity-18 scale-100'
                }`}
              />

              {/* Extended Horizon Grid Floor in World Space */}
              <div
                className="absolute -left-[80%] -right-[80%] -bottom-[55%] h-[73%] pointer-events-none border-t-2 border-amber-400/60"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(58,18,18,0.96) 0%, rgba(20,7,10,0.99) 32%, rgba(8,3,6,1) 100%)',
                  boxShadow: 'inset 0 6px 24px rgba(245,158,11,0.24)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-32"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, rgba(253,224,71,0.28) 1px, transparent 1px), linear-gradient(0deg, rgba(253,224,71,0.2) 1px, transparent 1px)',
                    backgroundSize: '36px 22px',
                  }}
                />
              </div>

              {/* Ambient World Embers */}
              <div className="absolute inset-0 pointer-events-none overflow-visible">
                {EMBER_PARTICLES.map((p) => (
                  <span
                    key={p.id}
                    className="absolute bottom-[18%] animate-ult-particle"
                    style={{
                      left: `${p.leftPct}%`,
                      width: `${p.sizePx}px`,
                      height: `${p.sizePx}px`,
                      backgroundColor: p.color,
                      animationDelay: `${p.delayMs}ms`,
                      boxShadow: `0 0 10px ${p.color}`,
                    }}
                  />
                ))}
              </div>

              {/* Golden Victory Lighting Wash on FINISH explosion */}
              {frame.goldenLightAlpha > 0 && (
                <div
                  className="absolute -inset-[45%] pointer-events-none"
                  style={{
                    opacity: frame.goldenLightAlpha,
                    background:
                      'radial-gradient(circle at 54% 58%, rgba(254,240,138,0.95) 0%, rgba(245,158,11,0.5) 32%, rgba(220,38,38,0.18) 58%, transparent 78%)',
                  }}
                />
              )}

              {/* Directional Speed Lines in World Space */}
              {(frame.stage === 'DASH' || frame.stage === 'TAKEOFF' || frame.stage === 'KICK') && (
                <div
                  className="absolute -inset-[25%] pointer-events-none overflow-visible z-10"
                  style={{
                    transform:
                      frame.stage === 'KICK'
                        ? 'rotate(28deg)'
                        : frame.stage === 'TAKEOFF'
                          ? 'rotate(-18deg)'
                          : 'rotate(0deg)',
                  }}
                >
                  {SPEED_LINES.map((line) => {
                    const scroll = ((frame.tSec * (frame.stage === 'KICK' ? 280 : 190) + line.id * 17) % 90) - 25;
                    return (
                      <div
                        key={line.id}
                        className="absolute h-[2px] sm:h-[3px]"
                        style={{
                          top: `${line.topPct}%`,
                          left: `${line.leftOffsetPct + scroll}%`,
                          width: `${line.widthPct}%`,
                          opacity: line.opacity,
                          background: `linear-gradient(90deg, transparent 0%, ${line.color} 55%, transparent 100%)`,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Takeoff Ground Shockwave Ring (Fixed at Launch Spot) */}
              {frame.stage === 'TAKEOFF' && (
                <div
                  className="pointer-events-none absolute z-10 -translate-x-1/2 translate-y-1/2"
                  style={{ left: '34%', bottom: `${GROUND_Y_BOTTOM + 1}%` }}
                >
                  <div
                    className="w-[clamp(92px,17vw,170px)] h-[clamp(22px,4vw,40px)] rounded-full border-2 border-amber-300/90"
                    style={{
                      transform: `scale(${0.65 + clamp01((frame.tSec - T_DASH_END) / 0.45) * 1.15})`,
                      opacity: Math.max(0, 1 - (frame.tSec - T_DASH_END) / 0.48),
                      boxShadow: '0 0 18px rgba(250,204,21,0.7)',
                    }}
                  />
                </div>
              )}

              {/* Ground Dust on DASH (Frame 03) */}
              {frame.stage === 'DASH' && (
                <div
                  className="pointer-events-none absolute z-10 -translate-x-1/2"
                  style={{ left: `${frame.heroX - 2}%`, bottom: `${GROUND_Y_BOTTOM + 1}%` }}
                >
                  {DASH_DUST_PUFFS.map((puff) => (
                    <span
                      key={puff.id}
                      className="absolute bg-amber-100/75"
                      style={{
                        left: puff.dx - ((frame.tSec * 90) % 24),
                        top: puff.dy,
                        width: puff.size,
                        height: puff.size,
                        opacity: 0.55 - ((frame.tSec * 2 + puff.id * 0.2) % 0.45),
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Ground Dust + Fading Energy Particles on RECOVERY Landing (Frame 08) */}
              {frame.stage === 'RECOVERY' && (
                <div
                  className="pointer-events-none absolute z-20 -translate-x-1/2"
                  style={{ left: '78%', bottom: `${GROUND_Y_BOTTOM + 1}%` }}
                >
                  {LANDING_DUST_PUFFS.map((puff) => {
                    const rp = clamp01((frame.tSec - T_IMPACT_END) / 0.6);
                    return (
                      <span
                        key={puff.id}
                        className="absolute bg-amber-100/80"
                        style={{
                          left: puff.dx * (0.6 + rp * 0.85),
                          top: puff.dy - rp * 12,
                          width: puff.size,
                          height: puff.size,
                          opacity: Math.max(0, 0.75 * (1 - rp)),
                        }}
                      />
                    );
                  })}
                  {FADED_ENERGY_SPARKS.map((sp) => {
                    const rp = clamp01((frame.tSec - T_IMPACT_END) / 0.65);
                    return (
                      <span
                        key={sp.id}
                        className="absolute"
                        style={{
                          left: sp.dx * (0.8 + rp * 0.55),
                          top: sp.dy - rp * 22,
                          width: sp.size,
                          height: sp.size,
                          backgroundColor: sp.color,
                          opacity: Math.max(0, 0.9 * (1 - rp)),
                          boxShadow: `0 0 8px ${sp.color}`,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Piercing Tapered Kick-Through Slash Streak Slicing Right Across the Enemy */}
              {frame.showThroughSlash && (
                <div
                  className="pointer-events-none absolute z-[25] -translate-y-1/2 origin-left rotate-[16deg]"
                  style={{
                    left: `${ENEMY_WORLD_X - 8}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                    width: `${Math.round(frame.throughSlashProgress * 36)}%`,
                    height: 'clamp(10px, 2vw, 20px)',
                    opacity: Math.max(0.25, 1 - (frame.tSec - T_KICK_END) / 0.65),
                    clipPath: 'polygon(0% 50%, 72% 0%, 100% 50%, 72% 100%)',
                    background:
                      'linear-gradient(90deg, transparent 0%, #EF4444 26%, #FACC15 68%, #FFFFFF 94%, transparent 100%)',
                    filter: 'drop-shadow(0 0 10px rgba(253,224,71,0.85))',
                  }}
                />
              )}

              {/* FIXED TARGET ENEMY(IES) — Kuuga Kicks CLEANLY THROUGH This Position */}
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
                      {/* Target Lock Ring Before Contact */}
                      {!frame.enemyHit && isPrimary && (
                        <div
                          className="absolute -inset-2 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-75"
                          style={{
                            borderColor: '#FACC15',
                            animationDuration: '2s',
                          }}
                        />
                      )}

                      <div
                        className={`relative landscape-cutscene-monster ${
                          frame.enemyHit && !frame.isHitStop ? 'animate-ult-monster-hit' : ''
                        }`}
                        style={{
                          filter:
                            frame.enemyHit && frame.isHitStop
                              ? 'brightness(1.9) contrast(1.2)'
                              : undefined,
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

                      {/* Kuuga's Golden Linto Sealing Symbol Stamped on Enemy */}
                      {isPrimary && (
                        <KuugaSealingSymbol
                          active={frame.enemySealVisible}
                          exploded={frame.enemyExploded}
                        />
                      )}

                      <div className="mt-1 px-2 py-0.5 bg-black/80 border border-rose-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap max-w-[140px] truncate">
                        {target.name}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Expanding Golden-Red Impact Shockwave at Exact Collision Point */}
              {frame.stage === 'IMPACT' && (
                <div
                  className="pointer-events-none absolute z-30 -translate-x-1/2 translate-y-1/2 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X + 1}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                  }}
                >
                  <div
                    className="absolute w-[clamp(140px,28vw,300px)] h-[clamp(140px,28vw,300px)] border-4 rotate-45 border-amber-300 animate-shockwave"
                    style={{ boxShadow: '0 0 28px rgba(250,204,21,0.9)' }}
                  />
                  <div
                    className="absolute w-[clamp(100px,20vw,220px)] h-[clamp(100px,20vw,220px)] border-4 rotate-12 border-rose-500 animate-shockwave"
                    style={{
                      animationDelay: '75ms',
                      boxShadow: '0 0 24px rgba(239,68,68,0.85)',
                    }}
                  />
                </div>
              )}

              {/* Delayed Enemy Explosion Behind Kuuga on Iconic Finish */}
              {frame.enemyExploded && (
                <div
                  className="pointer-events-none absolute z-20 -translate-x-1/2 translate-y-1/2 flex items-center justify-center"
                  style={{
                    left: `${ENEMY_WORLD_X}%`,
                    bottom: `${ENEMY_WORLD_BOTTOM + 14}%`,
                  }}
                >
                  <PixelExplosionEffect
                    accentPrimary="#FACC15"
                    accentSecondary="#EF4444"
                    hideLabel
                  />
                </div>
              )}

              {/* KAMEN RIDER KUUGA (Crisp Nearest-Neighbor 64px Pixel Sprites, Always Facing Right During Attack) */}
              <div
                className="absolute z-30 flex flex-col items-center pointer-events-none"
                style={{
                  left: `${frame.heroX}%`,
                  bottom: `${frame.heroBottom}%`,
                  transform: `translateX(-50%) scale(${frame.heroScale.toFixed(3)})`,
                }}
              >
                {/* Golden Electrical Energy around the Existing Flame on KICK PREP (Frame 05) */}
                {frame.stage === 'PREP' && (
                  <KuugaBootLightningCanvas className="absolute right-[-12%] bottom-[-8%] w-[clamp(96px,22dvh,178px)] h-[clamp(96px,22dvh,178px)] z-20" />
                )}

                {isFinal ? (
                  <div className="landscape-cutscene-sprite drop-shadow-[0_0_20px_rgba(250,204,21,0.85)]">
                    <PixelSprite
                      character={character}
                      mode="BATTLE"
                      anim={finalFormAnim}
                      size={168}
                      formMode="FINAL"
                      customImageUrl={customImageUrl}
                      flipX={frame.heroMirrorX}
                    />
                  </div>
                ) : (
                  <KuugaPixelPoseCanvas
                    pose={frame.stage}
                    mirrorX={frame.heroMirrorX}
                    className={`w-[clamp(118px,32dvh,228px)] h-[clamp(118px,32dvh,228px)] ${
                      frame.stage === 'KICK' || frame.stage === 'IMPACT'
                        ? 'drop-shadow-[0_0_22px_rgba(251,146,60,0.92)]'
                        : frame.stage === 'PREP'
                          ? 'drop-shadow-[0_0_18px_rgba(253,224,71,0.9)]'
                          : frame.stage === 'FINISH' && frame.enemyExploded
                            ? 'drop-shadow-[0_0_24px_rgba(253,224,71,0.88)]'
                            : 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.72)]'
                    }`}
                  />
                )}

                {/* Ground Contact Shadow */}
                {(frame.stage === 'DASH' ||
                  frame.stage === 'RECOVERY' ||
                  frame.stage === 'FINISH') && (
                  <div className="w-[54%] h-2 -mt-2 bg-black/60" />
                )}
              </div>
            </div>

            {/* Subtle Focus Vignette during Dramatic Foot Close-Up (Screen Space, Fixed) */}
            {frame.stage === 'PREP' && (
              <div
                className="pointer-events-none absolute inset-0 z-30"
                style={{
                  background:
                    'radial-gradient(circle at 52% 52%, transparent 32%, rgba(8,3,6,0.58) 100%)',
                }}
              />
            )}

            {/* Retro Comic Hit Popups on Impact (Screen Space, Fixed & Readable) */}
            {frame.stage === 'IMPACT' &&
              HIT_POPUPS_MIGHTY.map((pop) => (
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

            {/* Brief Controlled Impact Flash (Bounded to Stage Viewport, Never Full-White Blinding) */}
            {frame.impactFlashAlpha > 0.01 && (
              <div
                className="pointer-events-none absolute inset-0 z-40"
                style={{
                  opacity: frame.impactFlashAlpha,
                  background:
                    'radial-gradient(circle at 54% 52%, rgba(255,251,235,0.95) 0%, rgba(250,204,21,0.58) 42%, rgba(239,68,68,0.28) 78%, transparent 100%)',
                }}
              />
            )}
          </div>

          {/* FIXED Retro Arcade Bottom Footer (Never Transformed) */}
          <div className="relative z-30 h-9 sm:h-12 px-3 sm:px-6 bg-black/92 border-t border-amber-400/55 flex items-center justify-center shrink-0">
            <span
              className="text-xs sm:text-lg md:text-xl font-black tracking-[0.22em] text-white drop-shadow-[0_2px_0_#7F1D1D]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {frame.stage === 'FINISH'
                ? 'NO FEAR · NO PAIN!'
                : frame.stage === 'IMPACT'
                  ? 'CRITICAL IMPACT!'
                  : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

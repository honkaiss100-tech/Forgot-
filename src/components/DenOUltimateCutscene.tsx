import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  DENO_FINISHER_SPRITES,
  DenOFinisherPose,
} from '../data/denoFinisherSprites';
import {
  DENGASHER_BLADE_H,
  DENGASHER_BLADE_TANG_X,
  DENGASHER_BLADE_TANG_Y,
  DENGASHER_BLADE_W,
  DENGASHER_HANDLE_GRIP_X,
  DENGASHER_HANDLE_GRIP_Y,
  DENGASHER_HANDLE_H,
  DENGASHER_HANDLE_SOCKET_X,
  DENGASHER_HANDLE_SOCKET_Y,
  DENGASHER_HANDLE_W,
  DENO_BELT_H,
  DENO_BELT_W,
  getDenGasherBladeCanvas,
  getDenGasherHandleCanvas,
  getDenOBeltCanvas,
  getRiderPassCanvas,
  RIDER_PASS_H,
  RIDER_PASS_W,
} from '../data/denoRemasterAssets';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const DENO_EMBLEM = '/assets/emblems/08_den-o.png';

// Total cinematic duration: 11.00 seconds (11000ms)
export const DENO_ULTIMATE_DURATION_MS = 11000;
const T_TOTAL = 11.0;

// Exact 9-phase timeline (seconds) — Ore no Hissatsu Waza Part 2 (Extreme Slash)
const T_P1_END = 1.0; // Phase 01 (0.00–1.00s): Momotaros Entrance
const T_P2_END = 2.2; // Phase 02 (1.00–2.20s): Rider Pass Full Charge (Belt Close-Up)
const T_P3_END = 3.2; // Phase 03 (2.20–3.20s): DenGasher Energy Charge (Rail Tracking)
const T_P4_END = 4.2; // Phase 04 (3.20–4.20s): Signature Declaration (Diagonal Cut-In)
const T_P5_END = 5.2; // Phase 05 (4.20–5.20s): Blade Separation (Socket Close-Up -> Pullback)
const T_P6_END = 7.2; // Phase 06 (5.20–7.20s): Extreme Slash (Remote Detached Blade)
const T_FREEZE_START = 7.22; // Phase 07 (7.20–8.20s): Final Impact + ~100ms impact freeze
const T_FREEZE_END = 7.32;
const T_P7_END = 8.2;
const T_LOCK_AT = 9.0; // Phase 08 (8.20–9.30s): Blade Return & Reassembly (locks at 9.00s)
const T_P8_END = 9.3;
// Phase 09 (9.30–11.00s): Momotaros Victory Pose

type DenOPhaseId =
  | 'ENTRANCE'
  | 'FULL_CHARGE'
  | 'SWORD_CHARGE'
  | 'DECLARATION'
  | 'BLADE_SEPARATION'
  | 'EXTREME_SLASH'
  | 'IMPACT'
  | 'BLADE_RETURN'
  | 'VICTORY_POSE';

const PHASE_META: Array<{ id: DenOPhaseId; label: string }> = [
  { id: 'ENTRANCE', label: '01 · MOMOTAROS ENTRANCE' },
  { id: 'FULL_CHARGE', label: '02 · RIDER PASS CHARGE' },
  { id: 'SWORD_CHARGE', label: '03 · DENGASHER CHARGE' },
  { id: 'DECLARATION', label: '04 · ORE NO HISSATSU WAZA' },
  { id: 'BLADE_SEPARATION', label: '05 · BLADE SEPARATION' },
  { id: 'EXTREME_SLASH', label: '06 · EXTREME SLASH' },
  { id: 'IMPACT', label: '07 · FINAL IMPACT' },
  { id: 'BLADE_RETURN', label: '08 · BLADE REASSEMBLY' },
  { id: 'VICTORY_POSE', label: '09 · ORE, SANJOU!' },
];

// Deterministic atmospheric embers & impact sparks
const EMBERS = Array.from({ length: 26 }, (_, idx) => ({
  id: idx,
  xPct: ((idx * 23 + 7) % 94) + 3,
  yBase: 14 + ((idx * 17) % 66),
  size: idx % 4 === 0 ? 5 : idx % 2 === 0 ? 4 : 3,
  speed: 0.45 + (idx % 5) * 0.16,
  phase: (idx * 0.57) % (Math.PI * 2),
  color: idx % 4 === 0 ? '#FDE047' : idx % 2 === 0 ? '#FB923C' : '#EF4444',
}));

const IMPACT_SPARKS = Array.from({ length: 18 }, (_, idx) => {
  const ang = (idx / 18) * Math.PI * 2 + (idx % 2) * 0.14;
  return {
    id: idx,
    dx: Math.cos(ang),
    dy: Math.sin(ang),
    dist: 75 + ((idx * 29) % 130),
    size: idx % 3 === 0 ? 8 : 5,
    color: idx % 3 === 0 ? '#FFF7ED' : idx % 2 === 0 ? '#FACC15' : '#EF4444',
  };
});

export function getDenOUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.65 : 1;
  return Math.round(DENO_ULTIMATE_DURATION_MS * scale);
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
function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

// Optional Web Speech cue (gracefully skipped when unsupported or muted)
function speakCue(phrase: string, enabled: boolean, lang = 'ja-JP', rate = 1.05): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = 0.88;
    utter.volume = Math.min(0.65, soundFx.getEffectiveVolume('ultimate') * 0.8);
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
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

// Offscreen cached crisp pixel sprites from existing denoFinisherSprites.ts
const finisherSpriteCache = new Map<string, HTMLCanvasElement>();

function getFinisherPoseCanvas(pose: DenOFinisherPose): HTMLCanvasElement | null {
  const key = `RAW_${pose}`;
  const cached = finisherSpriteCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const frame = DENO_FINISHER_SPRITES[pose];
  if (!frame) return null;
  const cvs = document.createElement('canvas');
  cvs.width = frame.width;
  cvs.height = frame.height;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  for (let r = 0; r < frame.height; r++) {
    for (let c = 0; c < frame.width; c++) {
      const hex = frame.matrix[r]?.[c];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(c, r, 1, 1);
    }
  }
  finisherSpriteCache.set(key, cvs);
  return cvs;
}

// Cleanly masked handle-only Den-O body cropped from BLADE_DETACH (cols 0..38)
// Removes baked-in flying blade, rear hilt, and pale pink aura ribbon so ONLY
// our separated DenGasher Handle + Blade render — zero duplicate swords!
const DETACH_BODY_W = 39;
const DETACH_BODY_H = 61;
const DETACH_HAND_COL = 34; // Extended front gloved hand pixel anchor
const DETACH_HAND_ROW = 31;

function getCleanDetachBodyCanvas(): HTMLCanvasElement | null {
  const key = 'CLEAN_DETACH_BODY';
  const cached = finisherSpriteCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const frame = DENO_FINISHER_SPRITES.BLADE_DETACH;
  if (!frame) return null;
  const cvs = document.createElement('canvas');
  cvs.width = DETACH_BODY_W;
  cvs.height = DETACH_BODY_H;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  for (let r = 0; r < DETACH_BODY_H; r++) {
    for (let c = 0; c < DETACH_BODY_W; c++) {
      const hex = frame.matrix[r]?.[c];
      if (!hex) continue;
      // Strip baked-in rear hilt pixels (bottom-left past gloved rear hand)
      if (c <= 9 && r >= 34) continue;
      // Strip stray tether stub extending past front hand
      if (c >= 36 && r >= 29) continue;
      // Strip stray pale peach/pink aura ribbon behind hip & across waist
      if (hex.length === 7 && hex[0] === '#') {
        const R = parseInt(hex.slice(1, 3), 16);
        const G = parseInt(hex.slice(3, 5), 16);
        const B = parseInt(hex.slice(5, 7), 16);
        if (c >= 10 && c <= 17 && r >= 31 && r <= 42 && R > B + 18) continue;
        if (c >= 18 && c <= 35 && r >= 34 && r <= 43 && R > 200 && G > 135 && B > 120) continue;
        if (c >= 10 && c <= 14 && r >= 33 && r <= 42 && R > 150 && G > 120) continue;
      }
      ctx.fillStyle = hex;
      ctx.fillRect(c, r, 1, 1);
    }
  }
  finisherSpriteCache.set(key, cvs);
  return cvs;
}

const CachedPixelCanvas: React.FC<{
  getCanvas: () => HTMLCanvasElement | null;
  cacheKey: string;
  heightPx?: number;
  widthPx?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ getCanvas, cacheKey, heightPx, widthPx, className = '', style }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 48, h: 64 });

  useEffect(() => {
    const src = getCanvas();
    const cvs = ref.current;
    if (!src || !cvs) return;
    cvs.width = src.width;
    cvs.height = src.height;
    setDims({ w: src.width, h: src.height });
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, src.width, src.height);
    ctx.drawImage(src, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  const computedStyle: React.CSSProperties = {
    imageRendering: 'pixelated',
    ...style,
  };
  if (heightPx) {
    computedStyle.height = `${heightPx}px`;
    computedStyle.width = `${Math.max(12, Math.round((dims.w / dims.h) * heightPx))}px`;
  } else if (widthPx) {
    computedStyle.width = `${widthPx}px`;
    computedStyle.height = `${Math.max(12, Math.round((dims.h / dims.w) * widthPx))}px`;
  }

  return <canvas ref={ref} className={className} style={computedStyle} />;
};

// =====================================================================
// Flowing Tokusatsu Multi-Strand Energy Tether & Blade Trail Helpers
// =====================================================================
function sampleDetachedBladeWorld(tSec: number): {
  x: number; // % of virtual 100x100 battlefield
  y: number; // % from TOP
  angleDeg: number; // 0 = pointing right (+X)
} {
  // Phase 05 pull-back tail (4.68..5.20): hovering ahead of handle socket
  if (tSec < T_P5_END) {
    const p = clamp01((tSec - 4.68) / (T_P5_END - 4.68));
    return {
      x: lerp(38, 43, easeOutCubic(p)),
      y: lerp(61, 56, easeOutCubic(p)),
      angleDeg: lerp(-12, -26, easeOutCubic(p)),
    };
  }
  // Phase 06 Sub-shot A (5.20–5.68): Sweeps high arching overhead
  if (tSec < 5.68) {
    const p = easeInOutCubic((tSec - T_P5_END) / 0.48);
    return {
      x: cubicBezier(43, 47, 56, 61, p),
      y: cubicBezier(56, 26, 18, 22, p),
      angleDeg: lerp(-26, 24, p),
    };
  }
  // Phase 06 Sub-shot B (5.68–6.28): Blistering curved dive across enemy flank!
  if (tSec < 6.28) {
    const p = easeInOutCubic((tSec - 5.68) / 0.6);
    return {
      x: cubicBezier(61, 76, 86, 68, p),
      y: cubicBezier(22, 26, 56, 73, p),
      angleDeg: lerp(24, 152, p),
    };
  }
  // Phase 06 Sub-shot C (6.28–6.72): Whip-back aerial loop as Momotaros yanks handle!
  if (tSec < 6.72) {
    const p = easeInOutCubic((tSec - 6.28) / 0.44);
    return {
      x: cubicBezier(68, 48, 44, 58, p),
      y: cubicBezier(73, 74, 30, 22, p),
      angleDeg: lerp(152, 32, p),
    };
  }
  // Phase 06 Sub-shot D (6.72–7.20): Final razor dive directly into enemy core!
  if (tSec < T_P6_END) {
    const p = easeInQuad((tSec - 6.72) / 0.48);
    return {
      x: lerp(58, 76, p),
      y: lerp(22, 52, p),
      angleDeg: lerp(32, 38, p),
    };
  }
  // Phase 07 (7.20–8.20): Lodged crossing through target during impact, slight kick recoil
  if (tSec < T_P7_END) {
    const p = clamp01((tSec - T_P6_END) / 1.0);
    return {
      x: lerp(76, 78, easeOutQuad(Math.min(1, p * 4))),
      y: lerp(52, 48, easeOutCubic(p)),
      angleDeg: lerp(38, -148, easeInOutCubic(clamp01((p - 0.35) / 0.65))),
    };
  }
  // Phase 08 (8.20–8.82): Reverse tracking zipping straight back to Den-O!
  if (tSec < 8.82) {
    const p = easeInOutCubic((tSec - T_P7_END) / 0.62);
    return {
      x: cubicBezier(78, 66, 52, 39, p),
      y: cubicBezier(48, 28, 36, 56, p),
      angleDeg: lerp(-148, -172, p),
    };
  }
  return { x: 39, y: 56, angleDeg: -10 };
}

function drawEnergyTether(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tSec: number,
  alpha: number,
  tension = 0.5
) {
  if (alpha <= 0.01) return;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;

  // Dynamic organic tokusatsu plasma curve (never a stiff straight beam!)
  const swayAmp = Math.min(82, dist * (0.28 - tension * 0.14));
  const sway1 = Math.sin(tSec * 14) * swayAmp * 0.55 + swayAmp * 0.65;
  const sway2 = Math.cos(tSec * 11 + 1.1) * swayAmp * 0.45 - swayAmp * 0.35;

  const cx1 = lerp(x0, x1, 0.33) + nx * sway1;
  const cy1 = lerp(y0, y1, 0.33) + ny * sway1;
  const cx2 = lerp(x0, x1, 0.68) + nx * sway2;
  const cy2 = lerp(y0, y1, 0.68) + ny * sway2;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = clamp01(alpha);

  // Outer crimson aura sheath
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 14;
  ctx.globalAlpha = clamp01(alpha) * 0.34;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
  ctx.stroke();

  // Mid vivid vermilion-orange ribbon
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 6.5;
  ctx.globalAlpha = clamp01(alpha) * 0.88;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
  ctx.stroke();

  // Crisp crackling secondary plasma filament
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = clamp01(alpha) * 0.9;
  ctx.beginPath();
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const bx = cubicBezier(x0, cx1, cx2, x1, f);
    const by = cubicBezier(y0, cy1, cy2, y1, f);
    const env = Math.sin(f * Math.PI);
    const jitter = Math.sin(tSec * 42 + i * 2.1) * 14 * env;
    const px = bx + nx * jitter;
    const py = by + ny * jitter;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Hot white-gold inner core
  ctx.strokeStyle = '#FFF7ED';
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
  ctx.stroke();

  // Glowing node flares at both socket & blade tang anchors
  for (const [ax, ay, r] of [
    [x0, y0, 15],
    [x1, y1, 13],
  ]) {
    const g = ctx.createRadialGradient(ax, ay, 1, ax, ay, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.35, '#FDE047');
    g.addColorStop(0.65, '#EF4444');
    g.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = clamp01(alpha) * 0.95;
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawElectricArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  width = 2.6,
  spread = 12
) {
  const segs = 7;
  const pts: Array<[number, number]> = [[x0, y0]];
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    pts.push([
      lerp(x0, x1, f) + Math.sin(seed * 3.7 + i * 6.9) * spread,
      lerp(y0, y1, f) + Math.cos(seed * 2.9 + i * 5.3) * spread,
    ]);
  }
  pts.push([x1, y1]);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, w, a] of [
    ['#EF4444', width * 2.6, 0.35],
    ['#FB923C', width * 1.35, 0.9],
    ['#FFF7ED', Math.max(1, width * 0.6), 1],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

// Continuous Frame State
interface DenOFrameState {
  tSec: number;
  phase: DenOPhaseId;
  localP: number;
  // Battlefield camera (virtual 100x100 frame)
  camFocusX: number;
  camFocusY: number;
  camZoom: number;
  camTiltDeg: number;
  shakeX: number;
  shakeY: number;
  // Enemy
  enemyHit: boolean;
  enemyPushPx: number;
  enemyDefeated: boolean;
  // Hero positioning in wide battlefield
  heroX: number; // % from left
  heroBottom: number; // % from bottom
  heroBobPx: number;
  heroUseCleanDetach: boolean;
  heroPose: DenOFinisherPose;
  // Handle angle (deg) during detached blade control
  handleAngleDeg: number;
  // FX
  flashAlpha: number;
  impactProgress: number;
  showExplosion: boolean;
  fadeToBattle: number;
}

function computeDenOFrame(tRaw: number, allowEnemyDefeat: boolean): DenOFrameState {
  const t = Math.max(0, Math.min(T_TOTAL, tRaw));
  // Subtle ~100ms impact freeze clock
  const isFreeze = t >= T_FREEZE_START && t < T_FREEZE_END;
  const tFx = isFreeze ? T_FREEZE_START : t;

  let phase: DenOPhaseId = 'ENTRANCE';
  let localP = 0;
  let camFocusX = 50;
  let camFocusY = 54;
  let camZoom = 1.0;
  let camTiltDeg = 0;
  let shakeX = 0;
  let shakeY = 0;

  let enemyHit = false;
  let enemyPushPx = 0;
  let enemyDefeated = false;

  let heroX = 24;
  let heroBottom = 16;
  let heroBobPx = 0;
  let heroUseCleanDetach = false;
  let heroPose: DenOFinisherPose = 'FINISH_POSE';
  let handleAngleDeg = -22;

  let flashAlpha = 0;
  let impactProgress = 0;
  let showExplosion = false;
  let fadeToBattle = 0;

  if (t < T_P1_END) {
    // PHASE 01: Momotaros Entrance — low-angle hero push-in, swagger shoulder rest
    phase = 'ENTRANCE';
    localP = t / T_P1_END;
    heroPose = 'FINISH_POSE';
    heroX = 26;
    heroBobPx = Math.sin(t * 7.5) * 3.5;
    camFocusX = lerp(39, 32, easeOutCubic(localP));
    camFocusY = lerp(56, 54, easeOutCubic(localP));
    camZoom = lerp(1.06, 1.24, easeOutCubic(localP));
    camTiltDeg = lerp(-0.6, 0.4, localP);
  } else if (t < T_P2_END) {
    // PHASE 02: Rider Pass Full Charge (Dedicated Belt Close-Up Overlay)
    phase = 'FULL_CHARGE';
    localP = (t - T_P1_END) / (T_P2_END - T_P1_END);
    flashAlpha = localP > 0.44 && localP < 0.62 ? (1 - Math.abs(localP - 0.5) / 0.12) * 0.28 : 0;
  } else if (t < T_P3_END) {
    // PHASE 03: DenGasher Energy Charge (Dedicated Sword Detail Tracking Overlay)
    phase = 'SWORD_CHARGE';
    localP = (t - T_P2_END) / (T_P3_END - T_P2_END);
  } else if (t < T_P4_END) {
    // PHASE 04: Signature Declaration (Diagonal Split-Screen Cut-In)
    phase = 'DECLARATION';
    localP = (t - T_P3_END) / (T_P4_END - T_P3_END);
  } else if (t < T_P5_END) {
    // PHASE 05: Blade Separation (0–0.48 close-up socket -> 0.48–1.00 pull-back to wide)
    phase = 'BLADE_SEPARATION';
    localP = (t - T_P4_END) / (T_P5_END - T_P4_END);
    heroUseCleanDetach = true;
    heroX = 24;
    handleAngleDeg = -14;
    if (localP < 0.48) {
      const sp = localP / 0.48;
      flashAlpha = sp > 0.22 && sp < 0.45 ? (1 - Math.abs(sp - 0.3) / 0.15) * 0.55 : 0;
    } else {
      const pb = easeOutCubic((localP - 0.48) / 0.52);
      camFocusX = lerp(38, 50, pb);
      camFocusY = lerp(55, 53, pb);
      camZoom = lerp(1.55, 1.0, pb);
    }
  } else if (t < T_P6_END) {
    // PHASE 06: Extreme Slash — Remote Detached Blade Flight + Multi-Shot Camera!
    phase = 'EXTREME_SLASH';
    localP = (t - T_P5_END) / (T_P6_END - T_P5_END);
    heroUseCleanDetach = true;
    heroX = 24;
    heroBobPx = Math.sin(tFx * 12) * 2.5;

    const blade = sampleDetachedBladeWorld(tFx);
    // Momotaros expressively flicks the DenGasher handle in sync with blade trajectory!
    if (t < 5.68) {
      const p = (t - T_P5_END) / 0.48;
      handleAngleDeg = lerp(-14, -52, easeOutCubic(p));
      // Shot A: Wide establishing shot
      camFocusX = lerp(50, 52, p);
      camFocusY = 50;
      camZoom = lerp(1.0, 1.06, p);
      camTiltDeg = -0.8;
    } else if (t < 6.28) {
      const p = (t - 5.68) / 0.6;
      handleAngleDeg = lerp(-52, 24, easeInOutCubic(p));
      // Shot B: Blade-follow tracking camera!
      camFocusX = clamp01((blade.x - 16) / 68) * 38 + 38;
      camFocusY = clamp01((blade.y - 12) / 76) * 26 + 38;
      camZoom = lerp(1.36, 1.52, Math.sin(p * Math.PI));
      camTiltDeg = lerp(-2.0, 2.2, p);
      enemyHit = p > 0.62 && p < 0.85;
      enemyPushPx = enemyHit ? 10 : 0;
    } else if (t < 6.72) {
      const p = (t - 6.28) / 0.44;
      handleAngleDeg = lerp(24, -66, easeOutCubic(p));
      // Shot C: Counter-angle Momotaros handle whip shot!
      camFocusX = lerp(34, 29, easeOutCubic(p));
      camFocusY = 53;
      camZoom = 1.42;
      camTiltDeg = 2.0;
    } else {
      const p = (t - 6.72) / 0.48;
      handleAngleDeg = lerp(-66, 12, easeInCubic(p));
      // Shot D: Final dive lock-on!
      camFocusX = lerp(50, 58, p);
      camFocusY = 50;
      camZoom = lerp(1.1, 1.24, p);
      camTiltDeg = -1.8;
    }
  } else if (t < T_P7_END) {
    // PHASE 07: Final Impact (~100ms freeze frame!)
    phase = 'IMPACT';
    localP = (t - T_P6_END) / (T_P7_END - T_P6_END);
    impactProgress = clamp01((tFx - T_P6_END) / 0.92);
    heroUseCleanDetach = true;
    heroX = 24;
    handleAngleDeg = lerp(12, -32, easeOutCubic(clamp01((t - 7.55) / 0.6)));
    enemyHit = true;
    enemyPushPx = isFreeze ? 16 : lerp(18, 10, easeOutQuad(localP));
    camFocusX = lerp(60, 66, easeOutCubic(Math.min(1, localP * 2.2)));
    camFocusY = 50;
    camZoom = lerp(1.26, 1.38, easeOutCubic(Math.min(1, localP * 2.2)));
    camTiltDeg = isFreeze ? -2.4 : lerp(-2.4, 0, easeOutCubic(localP));
    if (localP < 0.12) flashAlpha = 0.72;
    else if (localP < 0.28) flashAlpha = (1 - (localP - 0.12) / 0.16) * 0.42;
    if (!isFreeze && localP < 0.55) {
      const amp = (1 - localP / 0.55) * 10;
      shakeX = Math.sin(t * 95) * amp;
      shakeY = Math.cos(t * 112) * amp * 0.7;
    }
  } else if (t < T_P8_END) {
    // PHASE 08: Blade Return & Reassembly (Reverse tracking -> Socket lock-in!)
    phase = 'BLADE_RETURN';
    localP = (t - T_P7_END) / (T_P8_END - T_P7_END);
    heroUseCleanDetach = true;
    heroX = 24;
    handleAngleDeg = lerp(-32, -8, easeOutCubic(localP));
    enemyHit = localP < 0.45;
    enemyPushPx = 10;

    if (t < 8.82) {
      const p = (t - T_P7_END) / 0.62;
      const blade = sampleDetachedBladeWorld(t);
      // Reverse tracking following the blade zooming back to Den-O
      camFocusX = lerp(64, 34, easeInOutCubic(p));
      camFocusY = lerp(49, 54, easeInOutCubic(p));
      camZoom = lerp(1.22, 1.34, Math.sin(p * Math.PI * 0.5) * 0.5 + 0.5);
      void blade;
    } else {
      // Dedicated Socket Lock-In Medium Close-Up Overlay handles 8.82–9.30s!
      const sp = (t - T_LOCK_AT) / 0.3;
      if (t >= T_LOCK_AT && sp < 0.35) {
        flashAlpha = (1 - sp / 0.35) * 0.4;
      }
    }
  } else {
    // PHASE 09: Momotaros Victory Pose (Reassembled DenGasher on Shoulder!)
    phase = 'VICTORY_POSE';
    localP = (t - T_P8_END) / (T_TOTAL - T_P8_END);
    heroPose = 'FINISH_POSE';
    heroX = 28;
    heroBobPx = Math.sin(t * 6.5) * 3.0;
    enemyDefeated = allowEnemyDefeat && t >= 9.52;
    showExplosion = allowEnemyDefeat && t >= 9.52;
    enemyHit = !allowEnemyDefeat;
    enemyPushPx = allowEnemyDefeat ? 0 : 8;
    camFocusX = lerp(34, 46, easeOutCubic(Math.min(1, localP * 1.15)));
    camFocusY = lerp(52, 53, easeOutCubic(localP));
    camZoom = lerp(1.26, 1.0, easeOutCubic(Math.min(1, localP * 1.15)));
    if (showExplosion && t < 9.72) {
      const amp = (1 - (t - 9.52) / 0.2) * 7;
      shakeX = Math.sin(t * 80) * amp;
      shakeY = Math.cos(t * 96) * amp * 0.6;
    }
    if (t > 10.65) {
      fadeToBattle = clamp01((t - 10.65) / 0.35);
    }
  }

  return {
    tSec: t,
    phase,
    localP,
    camFocusX,
    camFocusY,
    camZoom,
    camTiltDeg,
    shakeX,
    shakeY,
    enemyHit,
    enemyPushPx,
    enemyDefeated,
    heroX,
    heroBottom,
    heroBobPx,
    heroUseCleanDetach,
    heroPose,
    handleAngleDeg,
    flashAlpha,
    impactProgress,
    showExplosion,
    fadeToBattle,
  };
}

export const DenOUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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

  const [frame, setFrame] = useState<DenOFrameState>(() =>
    computeDenOFrame(0, showExplosionInCutscene)
  );
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trailHistoryRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const completedRef = useRef(false);
  const impactTriggeredRef = useRef(false);
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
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
    soundFx.stopDenOAudio(100);
    cancelSpeech();
    onCompleteRef.current();
  };

  // Pre-warm all crisp offscreen pixel canvases once on mount
  useEffect(() => {
    getDenGasherHandleCanvas();
    getDenGasherBladeCanvas();
    getDenOBeltCanvas();
    getRiderPassCanvas();
    getCleanDetachBodyCanvas();
    getFinisherPoseCanvas('FINISH_POSE');
    getFinisherPoseCanvas('HISSATSU_STANCE');
  }, []);

  // Deterministic 60 FPS elapsed-time timeline & synchronized audio
  useEffect(() => {
    completedRef.current = false;
    impactTriggeredRef.current = false;
    trailHistoryRef.current = [];

    const audioEnabled = () =>
      allowAudio &&
      !audioMutedRef.current &&
      soundFx.getEffectiveVolume('ultimate') > 0.001;

    const playCue = (fn: () => void) => {
      if (audioEnabled()) fn();
    };

    const fired = {
      passScan: false,
      fullCharge: false,
      swordCharge: false,
      declare: false,
      detach: false,
      whoosh1: false,
      whoosh2: false,
      whoosh3: false,
      impact: false,
      returnWhoosh: false,
      lock: false,
      explosion: false,
    };

    const realDurationMs = DENO_ULTIMATE_DURATION_MS * scale;
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedMs = now - startMs;
      const tSec = Math.min(T_TOTAL, (elapsedMs / realDurationMs) * T_TOTAL);

      // Synchronized audio cues (exact single-fire triggers)
      if (!fired.passScan && tSec >= 1.18) {
        fired.passScan = true;
        playCue(() => soundFx.denoPassScan());
      }
      if (!fired.fullCharge && tSec >= 1.56) {
        fired.fullCharge = true;
        playCue(() => soundFx.denoFullChargeChime());
        speakCue('Full Charge!', audioEnabled(), 'en-US', 1.12);
      }
      if (!fired.swordCharge && tSec >= 2.25) {
        fired.swordCharge = true;
        playCue(() => soundFx.denoSwordCharge());
      }
      if (!fired.declare && tSec >= 3.24) {
        fired.declare = true;
        playCue(() => soundFx.cutsceneCue('sparkle'));
        speakCue('俺の必殺技！', audioEnabled(), 'ja-JP', 1.08);
      }
      if (!fired.detach && tSec >= 4.38) {
        fired.detach = true;
        playCue(() => soundFx.denoBladeDetach());
      }
      if (!fired.whoosh1 && tSec >= 5.25) {
        fired.whoosh1 = true;
        playCue(() => soundFx.denoBladeWhoosh(0.95));
      }
      if (!fired.whoosh2 && tSec >= 5.75) {
        fired.whoosh2 = true;
        playCue(() => soundFx.denoBladeWhoosh(1.22));
      }
      if (!fired.whoosh3 && tSec >= 6.45) {
        fired.whoosh3 = true;
        playCue(() => soundFx.denoBladeWhoosh(1.08));
      }
      if (!fired.impact && tSec >= T_P6_END) {
        fired.impact = true;
        if (!impactTriggeredRef.current) {
          impactTriggeredRef.current = true;
          playCue(() => soundFx.denoExtremeImpact());
        }
      }
      if (!fired.returnWhoosh && tSec >= 8.26) {
        fired.returnWhoosh = true;
        playCue(() => soundFx.denoBladeWhoosh(1.32));
      }
      if (!fired.lock && tSec >= T_LOCK_AT) {
        fired.lock = true;
        playCue(() => soundFx.denoBladeLock());
      }
      if (!fired.explosion && tSec >= 9.52 && showExplosionInCutscene) {
        fired.explosion = true;
        playCue(() => soundFx.denoExplosion());
      }

      const nextFrame = computeDenOFrame(tSec, showExplosionInCutscene);
      setFrame(nextFrame);

      // Update detached blade trail buffer inside Phases 06 & 08
      if (tSec >= T_P5_END && tSec < T_P7_END) {
        const b = sampleDetachedBladeWorld(tSec);
        trailHistoryRef.current.push({ x: b.x, y: b.y, t: tSec });
        while (trailHistoryRef.current.length > 26 || (trailHistoryRef.current[0] && tSec - trailHistoryRef.current[0].t > 0.36)) {
          trailHistoryRef.current.shift();
        }
      } else if (tSec >= T_P7_END && tSec < 8.82) {
        const b = sampleDetachedBladeWorld(tSec);
        trailHistoryRef.current.push({ x: b.x, y: b.y, t: tSec });
        while (trailHistoryRef.current.length > 18) trailHistoryRef.current.shift();
      } else {
        trailHistoryRef.current = [];
      }

      if (tSec >= T_TOTAL) {
        finishOnce();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    tick();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      soundFx.stopDenOAudio(100);
      cancelSpeech();
    };
  }, [allowAudio, scale, showExplosionInCutscene]);

  // Shared responsive Den-O sprite height so DOM sprite and canvas handle grip stay 100% locked across all screens
  const heroHeightPx =
    typeof window !== 'undefined'
      ? Math.round(Math.min(256, Math.max(150, window.innerHeight * 0.34)))
      : 220;

  // World-space Canvas renderer: EXACT alignment for DenGasher Handle + Flowing Tether + Detached Blade + Trail + X-Slash FX
  useEffect(() => {
    const cvs = stageCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const rect = cvs.getBoundingClientRect();
    const W = Math.max(320, Math.round(rect.width || 1280));
    const H = Math.max(200, Math.round(rect.height || 720));
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const targetW = Math.round(W * dpr);
    const targetH = Math.round(H * dpr);
    if (cvs.width !== targetW || cvs.height !== targetH) {
      cvs.width = targetW;
      cvs.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const showWorldWeapon =
      !isFinal &&
      ((frame.phase === 'BLADE_SEPARATION' && frame.localP >= 0.48) ||
        frame.phase === 'EXTREME_SLASH' ||
        frame.phase === 'IMPACT' ||
        (frame.phase === 'BLADE_RETURN' && frame.tSec < 8.82));

    if (!showWorldWeapon) return;

    const handleImg = getDenGasherHandleCanvas();
    const bladeImg = getDenGasherBladeCanvas();
    if (!handleImg || !bladeImg) return;

    // Exact world-space anchor aligned 1:1 to Den-O's extended gloved hand inside CLEAN_DETACH_BODY
    const heroScalePx = heroHeightPx / DETACH_BODY_H;
    const heroCenterX = (frame.heroX / 100) * W;
    const heroBottomY = (1 - frame.heroBottom / 100) * H + frame.heroBobPx;
    const spriteW = DETACH_BODY_W * heroScalePx;
    const spriteTopY = heroBottomY - heroHeightPx - 10; // accounts for -mt-2 shadow div height (10px - 8px)
    const gripWorldX = heroCenterX - spriteW / 2 + DETACH_HAND_COL * heroScalePx;
    const gripWorldY = spriteTopY + DETACH_HAND_ROW * heroScalePx;

    const wScale = Math.max(1.15, Math.min(2.2, heroHeightPx / 128));
    const handleRad = (frame.handleAngleDeg * Math.PI) / 180;
    const sockDx = (DENGASHER_HANDLE_SOCKET_X - DENGASHER_HANDLE_GRIP_X) * wScale;
    const sockDy = (DENGASHER_HANDLE_SOCKET_Y - DENGASHER_HANDLE_GRIP_Y) * wScale;
    const socketX = gripWorldX + Math.cos(handleRad) * sockDx - Math.sin(handleRad) * sockDy;
    const socketY = gripWorldY + Math.sin(handleRad) * sockDx + Math.cos(handleRad) * sockDy;

    // Detached blade pose in world coordinates
    const bladePose = sampleDetachedBladeWorld(frame.tSec);
    const bladeX = (bladePose.x / 100) * W;
    const bladeY = (bladePose.y / 100) * H;
    const bladeRad = (bladePose.angleDeg * Math.PI) / 180;

    // Tang anchor at base of detached blade
    const tangOff = (DENGASHER_BLADE_W * 0.5 - DENGASHER_BLADE_TANG_X) * wScale * 0.85;
    const tangX = bladeX - Math.cos(bladeRad) * tangOff;
    const tangY = bladeY - Math.sin(bladeRad) * tangOff;

    // 1) Blade motion trail ribbon (behind detached blade!)
    const hist = trailHistoryRef.current;
    if (hist.length > 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < hist.length; i++) {
        const f = i / hist.length;
        const p0 = hist[i - 1];
        const p1 = hist[i];
        ctx.strokeStyle = f > 0.7 ? '#FFF7ED' : f > 0.4 ? '#FB923C' : '#DC2626';
        ctx.globalAlpha = f * (frame.phase === 'EXTREME_SLASH' ? 0.78 : 0.48);
        ctx.lineWidth = f * 24;
        ctx.beginPath();
        ctx.moveTo((p0.x / 100) * W, (p0.y / 100) * H);
        ctx.lineTo((p1.x / 100) * W, (p1.y / 100) * H);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2) Flowing multi-strand red energy tether (handle socket -> blade tang!)
    const tension = frame.phase === 'BLADE_RETURN' ? 0.92 : frame.phase === 'IMPACT' ? 0.85 : 0.45;
    drawEnergyTether(ctx, socketX, socketY, tangX, tangY, frame.tSec, 0.98, tension);

    // 3) DenGasher HANDLE firmly held in Den-O's extended hand
    ctx.save();
    ctx.translate(gripWorldX, gripWorldY);
    ctx.rotate(handleRad);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      handleImg,
      -DENGASHER_HANDLE_GRIP_X * wScale,
      -DENGASHER_HANDLE_GRIP_Y * wScale,
      DENGASHER_HANDLE_W * wScale,
      DENGASHER_HANDLE_H * wScale
    );
    ctx.restore();

    // 4) Detached DenGasher CRIMSON BLADE flying independently!
    ctx.save();
    ctx.translate(bladeX, bladeY);
    ctx.rotate(bladeRad);
    ctx.shadowColor = 'rgba(239, 68, 68, 0.95)';
    ctx.shadowBlur = frame.phase === 'EXTREME_SLASH' || frame.phase === 'IMPACT' ? 22 : 14;
    ctx.imageSmoothingEnabled = false;
    const bScale = frame.phase === 'EXTREME_SLASH' ? wScale * 1.18 : wScale * 1.08;
    ctx.drawImage(
      bladeImg,
      -(DENGASHER_BLADE_W * 0.5) * bScale,
      -(DENGASHER_BLADE_H * 0.5) * bScale,
      DENGASHER_BLADE_W * bScale,
      DENGASHER_BLADE_H * bScale
    );
    ctx.restore();

    // 5) Final Impact X-Cross Slash Traces & Shockwave (Phase 07!)
    if (frame.phase === 'IMPACT') {
      const impX = 0.76 * W;
      const impY = 0.53 * H;
      const p = frame.impactProgress;

      ctx.save();
      ctx.translate(impX, impY);

      // Expanding crisp shockwave ring
      const ringR = lerp(24, 210, easeOutCubic(p));
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = Math.max(2, (1 - p) * 10);
      ctx.globalAlpha = Math.max(0, 1 - p * 1.1);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Twin razor diagonal crimson-white X-slashes
      const len = lerp(90, 310, easeOutCubic(Math.min(1, p * 2.4)));
      const thick = Math.max(2, (1 - p) * 18);
      for (const ang of [0.64, -0.64]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.globalAlpha = Math.max(0, 1 - p * 1.05);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(-len, -thick * 1.15, len * 2, thick * 2.3);
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(-len * 0.92, -thick * 0.65, len * 1.84, thick * 1.3);
        ctx.fillStyle = '#FFF7ED';
        ctx.fillRect(-len * 0.85, -thick * 0.25, len * 1.7, thick * 0.5);
        ctx.restore();
      }

      // Branching red-gold impact arcs
      const seed = Math.floor(frame.tSec * 20);
      drawElectricArc(ctx, -110, -80, 110, 80, seed + 1, 2.8, 16);
      drawElectricArc(ctx, -100, 75, 105, -75, seed + 5, 2.4, 15);

      // Pixel-crisp impact sparks radiating outward
      IMPACT_SPARKS.forEach((sp) => {
        const d = sp.dist * easeOutCubic(p);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, 1 - p * 1.15);
        ctx.fillRect(
          Math.round(sp.dx * d - sp.size / 2),
          Math.round(sp.dy * d - sp.size / 2),
          sp.size,
          sp.size
        );
      });

      ctx.restore();
    }
  }, [frame, isFinal, heroHeightPx]);

  const phaseIdx = PHASE_META.findIndex((p) => p.id === frame.phase);
  const displayTitle = isFinal ? (skillName || 'CLIMAX SLASH').toUpperCase() : 'EXTREME SLASH';
  const cameraTransform = `translate(${frame.shakeX}px, ${frame.shakeY}px) scale(${frame.camZoom}) rotate(${frame.camTiltDeg}deg) translate(${50 - frame.camFocusX}%, ${50 - frame.camFocusY}%)`;

  // Sub-window flags for dedicated pixel close-up cameras
  const isBeltCloseup = !isFinal && frame.phase === 'FULL_CHARGE';
  const isSwordChargeCloseup = !isFinal && frame.phase === 'SWORD_CHARGE';
  const isCutInOverlay = !isFinal && frame.phase === 'DECLARATION';
  const isSocketSplitCloseup = !isFinal && frame.phase === 'BLADE_SEPARATION' && frame.localP < 0.48;
  const isSocketLockCloseup = !isFinal && frame.phase === 'BLADE_RETURN' && frame.tSec >= 8.82;

  return (
    <div
      role="dialog"
      aria-label="Kamen Rider Den-O Sword Form Extreme Slash"
      className="fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#0B0404]"
    >
      {/* Audio & SKIP controls (always outside camera transform!) */}
      <div className="absolute top-2 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => {
                if (!prev) {
                  soundFx.stopDenOAudio(60);
                  cancelSpeech();
                }
                return !prev;
              });
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#1B0707]/90 hover:bg-[#320E0E] border border-orange-400/80 text-orange-200 cursor-pointer"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B0707]/90 hover:bg-[#320E0E] border border-amber-300/85 text-amber-100 text-xs font-mono font-bold cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Slim Top Letterbox Header */}
      <div className="relative z-40 h-9 sm:h-11 px-3 sm:px-6 pr-24 sm:pr-28 bg-black/92 border-b border-red-500/65 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={DENO_EMBLEM}
            alt="Den-O Crest"
            className="w-5 h-5 object-contain shrink-0"
            style={{ imageRendering: 'pixelated' }}
          />
          <span
            className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-orange-300 truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {PHASE_META[phaseIdx]?.label || 'DEN-O · EXTREME SLASH'}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1">
          {PHASE_META.map((item, idx) => (
            <span
              key={item.id}
              className={`h-1.5 w-3 transition-all ${
                idx <= phaseIdx
                  ? 'bg-gradient-to-r from-red-600 via-orange-400 to-amber-200'
                  : 'bg-white/15'
              }`}
            />
          ))}
        </div>
      </div>

      {/* MAIN VIEWPORT STAGE */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#0D0505]">
        {/* ===============================================================
            BATTLEFIELD WORLD LAYER (Phases 01, 05-pullback, 06, 07, 08-return, 09)
           =============================================================== */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{
            transformOrigin: '50% 50%',
            transform: cameraTransform,
          }}
        >
          {/* Warm Crimson-Charcoal Tokusatsu Warehouse / Rail-Yard Horizon */}
          <div
            className="absolute -inset-[55%] pointer-events-none"
            style={{
              background:
                frame.phase === 'EXTREME_SLASH' || frame.phase === 'IMPACT'
                  ? 'radial-gradient(ellipse at 54% 58%, rgba(220,38,38,0.42) 0%, rgba(124,45,18,0.34) 36%, rgba(13,5,5,1) 76%)'
                  : frame.phase === 'VICTORY_POSE'
                    ? 'radial-gradient(ellipse at 36% 62%, rgba(249,115,22,0.45) 0%, rgba(153,27,27,0.38) 34%, rgba(10,4,4,1) 74%)'
                    : 'radial-gradient(ellipse at 48% 58%, rgba(185,28,28,0.34) 0%, rgba(42,16,16,0.92) 42%, rgba(10,5,5,1) 78%)',
            }}
          />

          {/* Distant Industrial Building Silhouettes (nod to TV reference photo!) */}
          <div className="pointer-events-none absolute inset-x-[-20%] bottom-[22%] h-[42%] flex items-end justify-around opacity-25">
            {[110, 165, 86, 190, 130, 150, 95, 175].map((h, i) => (
              <div
                key={i}
                className="w-[10%] bg-[#1C0D0D] border-t border-red-400/30"
                style={{
                  height: `${h}px`,
                  backgroundImage:
                    'repeating-linear-gradient(0deg, transparent 0 18px, rgba(251,146,60,0.12) 18px 20px)',
                }}
              />
            ))}
          </div>

          {/* Parallax Ground Deck */}
          <div
            className="absolute -left-[60%] -right-[60%] -bottom-[55%] h-[78%] pointer-events-none border-t-2 border-red-500/60"
            style={{
              backgroundColor: '#160909',
              backgroundImage:
                'linear-gradient(180deg, rgba(69,10,10,0.85) 0%, rgba(16,6,6,0.98) 38%, rgba(7,3,3,1) 100%), linear-gradient(90deg, rgba(249,115,22,0.22) 1px, transparent 1px), linear-gradient(0deg, rgba(239,68,68,0.18) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 48px 100%, 100% 28px',
            }}
          />

          {/* Drifting Crimson/Gold Embers */}
          <div className="pointer-events-none absolute inset-0 z-10">
            {EMBERS.map((e) => {
              const yShift = ((frame.tSec * e.speed * 22 + e.id * 7) % 52);
              return (
                <span
                  key={e.id}
                  className="absolute"
                  style={{
                    left: `${e.xPct}%`,
                    bottom: `${e.yBase + yShift * 0.45}%`,
                    width: e.size,
                    height: e.size,
                    backgroundColor: e.color,
                    opacity: 0.35 + 0.45 * Math.sin(frame.tSec * 6 + e.phase),
                    transform: `translateX(${Math.sin(frame.tSec * 2 + e.phase) * 10}px)`,
                  }}
                />
              );
            })}
          </div>

          {/* Speed Streak Lines during Extreme Slash */}
          {frame.phase === 'EXTREME_SLASH' && (
            <div className="pointer-events-none absolute inset-0 z-10 opacity-55">
              {Array.from({ length: 12 }, (_, idx) => {
                const top = 12 + idx * 7.2;
                const shift = ((frame.tSec * 2.2 + idx * 0.17) % 1) * 140 - 30;
                return (
                  <div
                    key={idx}
                    className="absolute h-[2px]"
                    style={{
                      top: `${top}%`,
                      left: `${shift}%`,
                      width: `${28 + (idx % 4) * 12}%`,
                      background: `linear-gradient(90deg, transparent, ${idx % 3 === 0 ? '#FDE047' : '#EF4444'}, transparent)`,
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Delayed Background Pixel Explosion behind Den-O (Phase 09 if defeated!) */}
          {frame.showExplosion && (
            <div
              className="pointer-events-none absolute z-15 -translate-x-1/2 translate-y-1/2"
              style={{ left: '74%', bottom: '36%' }}
            >
              <PixelExplosionEffect
                accentPrimary="#EF4444"
                accentSecondary="#FB923C"
                hideLabel
              />
            </div>
          )}

          {/* Target Enemy(ies) */}
          <div
            className="absolute z-20 flex items-end justify-center gap-2 sm:gap-4"
            style={{
              left: '76%',
              bottom: '17%',
              opacity: frame.enemyDefeated ? 0 : 1,
              transform: `translate(calc(-50% + ${frame.enemyPushPx}px), 0)`,
              transition: 'opacity 180ms ease-out',
            }}
          >
            {resolvedTargets.map((target, idx) => {
              const isPrimary = idx === 0;
              const sz = isPrimary ? (target.enemyDef?.isBoss ? 158 : 140) : 102;
              return (
                <div
                  key={`${target.name}-${idx}`}
                  className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-90' : ''}`}
                >
                  <div className={frame.enemyHit ? 'animate-ult-monster-hit' : ''}>
                    {target.isRivalRider && target.charDef ? (
                      <PixelSprite
                        character={target.charDef}
                        mode="BATTLE"
                        anim={frame.enemyHit ? 'DAMAGE' : 'IDLE'}
                        size={sz}
                        formMode={target.formMode || 'BASE'}
                        flipX
                      />
                    ) : (
                      <PixelSprite
                        enemy={target.enemyDef}
                        anim={frame.enemyHit ? 'DAMAGE' : 'IDLE'}
                        size={sz}
                      />
                    )}
                  </div>
                  <div className="mt-1 px-2 py-0.5 bg-black/85 border border-red-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-orange-100 whitespace-nowrap max-w-[140px] truncate">
                    {target.name}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Den-O Sword Form Character Sprite (Crisp nearest-neighbor pixel art!) */}
          <div
            className="pointer-events-none absolute z-30 flex flex-col items-center"
            style={{
              left: `${frame.heroX}%`,
              bottom: `${frame.heroBottom}%`,
              transform: `translate(-50%, ${frame.heroBobPx}px)`,
            }}
          >
            {isFinal ? (
              <PixelSprite
                character={character}
                mode="BATTLE"
                anim={
                  frame.phase === 'EXTREME_SLASH' || frame.phase === 'IMPACT'
                    ? 'FINISHER'
                    : frame.phase === 'VICTORY_POSE'
                      ? 'VICTORY'
                      : 'SKILL'
                }
                size={182}
                formMode="FINAL"
                customImageUrl={customImageUrl}
              />
            ) : frame.heroUseCleanDetach ? (
              <CachedPixelCanvas
                getCanvas={getCleanDetachBodyCanvas}
                cacheKey="CLEAN_DETACH_BODY"
                heightPx={heroHeightPx}
                style={{
                  filter:
                    frame.phase === 'EXTREME_SLASH' || frame.phase === 'IMPACT'
                      ? 'drop-shadow(0 0 10px rgba(239,68,68,0.55))'
                      : undefined,
                }}
              />
            ) : (
              <CachedPixelCanvas
                getCanvas={() => getFinisherPoseCanvas(frame.heroPose)}
                cacheKey={`RAW_${frame.heroPose}`}
                heightPx={heroHeightPx}
                style={{
                  filter:
                    frame.phase === 'VICTORY_POSE'
                      ? 'drop-shadow(0 0 14px rgba(251,146,60,0.48))'
                      : undefined,
                }}
              />
            )}
            <div className="w-[54%] h-2.5 -mt-2 rounded-full bg-black/60 blur-[2px]" />
          </div>

          {/* World-Space Canvas: EXACT Handle + Flowing Energy Tether + Detached Blade + Trail + X-Slash FX */}
          <canvas
            ref={stageCanvasRef}
            className="pointer-events-none absolute inset-0 z-[34] w-full h-full"
          />
        </div>

        {/* ===============================================================
            PHASE 02: EXTREME CLOSE-UP — DEN-O BELT & RIDER PASS SCAN
            (Zero rotating orange diamond!)
           =============================================================== */}
        {isBeltCloseup && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0A0303] via-[#260808] to-[#080303]">
            {/* Warm subtle red visor ambient halo */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(239,68,68,0.45) 0%, rgba(124,45,18,0.2) 38%, rgba(8,3,3,0.94) 76%)',
                opacity: 0.4 + Math.sin(clamp01((frame.localP - 0.3) * 1.8) * Math.PI) * 0.55,
              }}
            />

            {/* Crisp Pixel Den-O Belt Close-Up (rack-focus push-in) */}
            <div
              className="relative z-10 flex items-center justify-center"
              style={{
                transform: `scale(${lerp(0.96, 1.12, easeOutCubic(frame.localP))})`,
              }}
            >
              <CachedPixelCanvas
                getCanvas={getDenOBeltCanvas}
                cacheKey="DENO_BELT"
                widthPx={Math.min(540, Math.round(window.innerWidth * 0.78))}
                style={{
                  filter:
                    frame.localP > 0.42
                      ? 'drop-shadow(0 0 28px rgba(239,68,68,0.85))'
                      : 'drop-shadow(0 0 10px rgba(0,0,0,0.9))',
                }}
              />

              {/* Red-orange activation pulse rings expanding after pass scans visor! */}
              {frame.localP > 0.44 && (
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-orange-300"
                  style={{
                    width: `${lerp(42, 340, easeOutCubic((frame.localP - 0.44) / 0.56))}px`,
                    height: `${lerp(42, 340, easeOutCubic((frame.localP - 0.44) / 0.56))}px`,
                    opacity: Math.max(0, 1 - (frame.localP - 0.44) / 0.56),
                    boxShadow: '0 0 36px rgba(239,68,68,0.85)',
                  }}
                />
              )}

              {/* Rider Pass swiping smoothly horizontally right across the Belt X-Visor! */}
              <div
                className="pointer-events-none absolute top-1/2 z-20"
                style={{
                  left: `${lerp(-18, 118, easeInOutCubic(clamp01((frame.localP - 0.08) / 0.62)))}%`,
                  transform: 'translate(-50%, -56%) rotate(-10deg)',
                  opacity: frame.localP < 0.06 ? 0 : frame.localP > 0.74 ? Math.max(0, (0.86 - frame.localP) / 0.12) : 1,
                }}
              >
                <CachedPixelCanvas
                  getCanvas={getRiderPassCanvas}
                  cacheKey="RIDER_PASS"
                  widthPx={Math.min(180, Math.round(window.innerWidth * 0.28))}
                  style={{ filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.85))' }}
                />
              </div>
            </div>

            {/* Clean understated cinematic subtitle */}
            <div className="relative z-20 mt-8 px-5 py-1.5 bg-black/80 border border-red-500/70 text-center">
              <div
                className="text-sm sm:text-lg font-black tracking-[0.22em] text-amber-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {frame.localP >= 0.46 ? 'FULL CHARGE!' : 'STANDBY · RIDER PASS'}
              </div>
              <div className="text-[10px] sm:text-xs font-mono tracking-widest text-red-300">
                DEN-O BELT · SWORD FORM
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            PHASE 03: DENGASHER SWORD CHARGE (Handle -> Socket -> Blade Tip Tracking!)
           =============================================================== */}
        {isSwordChargeCloseup && (
          <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#0A0303] via-[#220707] to-[#080303]">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(249,115,22,0.34) 0%, rgba(127,29,29,0.2) 44%, transparent 76%)',
              }}
            />

            {/* Assembled DenGasher sliding left under tracking camera so focus runs Grip -> Collar -> Blade Tip! */}
            <div
              className="relative z-10 flex items-center"
              style={{
                transform: `translateX(${lerp(20, -18, easeInOutCubic(frame.localP))}%) scale(${lerp(1.06, 1.24, frame.localP)}) rotate(-6deg)`,
              }}
            >
              {/* Handle */}
              <div className="relative flex items-center">
                <CachedPixelCanvas
                  getCanvas={getDenGasherHandleCanvas}
                  cacheKey="CHARGE_HANDLE"
                  widthPx={310}
                />
                {/* Blade interlocked straight into the handle socket collar */}
                <div className="relative -ml-[18px]">
                  <CachedPixelCanvas
                    getCanvas={getDenGasherBladeCanvas}
                    cacheKey="CHARGE_BLADE"
                    widthPx={290}
                    style={{
                      filter: `drop-shadow(0 0 ${lerp(6, 26, frame.localP)}px rgba(239,68,68,0.95))`,
                    }}
                  />
                </div>

                {/* Travelling concentrated energy node gliding Handle -> Collar -> Tip */}
                <div
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full"
                  style={{
                    left: `${lerp(14, 94, easeInOutCubic(frame.localP))}%`,
                    width: '68px',
                    height: '68px',
                    background:
                      'radial-gradient(circle, rgba(255,247,237,0.95) 0%, rgba(251,146,60,0.75) 35%, rgba(220,38,38,0) 72%)',
                  }}
                />
                {/* Concentrated spark ring pulsing around blade locking collar */}
                {frame.localP > 0.4 && (
                  <div
                    className="pointer-events-none absolute left-[49%] top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200"
                    style={{
                      width: `${lerp(18, 92, easeOutCubic((frame.localP - 0.4) / 0.6))}px`,
                      height: `${lerp(18, 92, easeOutCubic((frame.localP - 0.4) / 0.6))}px`,
                      opacity: Math.max(0, 1 - (frame.localP - 0.4) / 0.6),
                      boxShadow: '0 0 24px rgba(239,68,68,0.9)',
                    }}
                  />
                )}
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-1 bg-black/75 border border-red-500/60 text-[11px] sm:text-xs font-mono font-bold tracking-[0.22em] text-orange-200">
              DENGASHER · SWORD MODE CHARGING
            </div>
          </div>
        )}

        {/* ===============================================================
            PHASE 04: SIGNATURE DIAGONAL CUT-IN (Preserving Pixel Rider Heroes Identity!)
           =============================================================== */}
        {isCutInOverlay && (
          <div className="absolute inset-0 z-40 overflow-hidden bg-[#0A0404]">
            {/* Top-left panel: Sharp Pixel Helmet & Eyes */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#450A0A] via-[#991B1B]/90 to-[#1C0A0A]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 28%, 0 76%)' }}
            >
              <div className="absolute left-[4%] sm:left-[7%] top-[4%] w-[56vw] sm:w-[420px] max-w-[440px] h-[64%]">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary="#EF4444"
                  accentSecondary="#FB923C"
                />
              </div>
            </div>

            {/* Bottom-right panel: Complete crisp HISSATSU_STANCE raising DenGasher (no awkward crop!) */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#7C2D12] via-[#1C0A0A] to-[#450A0A]"
              style={{ clipPath: 'polygon(0 76%, 100% 28%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute right-[6%] sm:right-[12%] bottom-[2%] flex items-end justify-center"
                style={{
                  transform: `translateY(${lerp(24, 0, easeOutCubic(Math.min(1, frame.localP * 2.2)))}px)`,
                }}
              >
                <CachedPixelCanvas
                  getCanvas={() => getFinisherPoseCanvas('HISSATSU_STANCE')}
                  cacheKey="CUTIN_HISSATSU"
                  heightPx={Math.round(Math.min(280, Math.max(180, window.innerHeight * 0.44)))}
                  style={{ filter: 'drop-shadow(0 0 18px rgba(251,146,60,0.65))' }}
                />
              </div>
            </div>

            {/* Signature Diagonal Ribbon */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[142%] z-30 pointer-events-none -rotate-[12deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="py-2 sm:py-3.5 border-y-4 border-amber-200 flex flex-col items-center justify-center shadow-[0_0_28px_rgba(239,68,68,0.85)]"
                  style={{
                    background: 'linear-gradient(90deg, #7F1D1D 0%, #DC2626 35%, #F97316 70%, #7C2D12 100%)',
                  }}
                >
                  <span
                    className="text-xl sm:text-4xl md:text-5xl font-black italic tracking-[0.14em] text-white"
                    style={{
                      fontFamily: 'var(--font-display)',
                      WebkitTextStroke: '1.5px #090A0F',
                      textShadow: '3px 3px 0 #090A0F',
                    }}
                  >
                    {displayTitle}!
                  </span>
                  <span className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.26em] text-amber-100 mt-0.5">
                    俺の必殺技！ · ORE NO HISSATSU WAZA!
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            PHASE 05A & 08B: DEDICATED DENGASHER SOCKET DETACH / LOCK-IN CLOSE-UP
           =============================================================== */}
        {(isSocketSplitCloseup || isSocketLockCloseup) && (() => {
          const isLock = isSocketLockCloseup;
          const sp = isLock
            ? clamp01((frame.tSec - 8.82) / 0.48)
            : clamp01(frame.localP / 0.48);
          // Physical pixel gap between handle socket and blade tang
          const gapPx = isLock
            ? lerp(128, 0, easeInCubic(clamp01(sp / 0.4))) // locks solidly at sp=0.4 (t=9.01s)
            : sp < 0.24
              ? 0 // anticipation pause
              : lerp(0, 122, easeOutCubic((sp - 0.24) / 0.76));
          const locked = isLock && sp >= 0.4;
          const tetherAlpha = isLock
            ? locked
              ? Math.max(0, 1 - (sp - 0.4) / 0.35) // fades strictly AFTER lock-in!
              : 0.95
            : sp < 0.24
              ? 0
              : clamp01((sp - 0.24) / 0.22);

          return (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#090303] via-[#220707] to-[#080303]">
              <div
                className="relative z-10 flex items-center justify-center"
                style={{ transform: 'rotate(-8deg) scale(1.06)' }}
              >
                {/* Handle stays fixed on the left */}
                <div className="relative flex items-center">
                  <CachedPixelCanvas
                    getCanvas={getDenGasherHandleCanvas}
                    cacheKey={isLock ? 'LOCK_HANDLE' : 'SPLIT_HANDLE'}
                    widthPx={290}
                  />

                  {/* Glowing energy tether stretching cleanly across the physical separation gap */}
                  {gapPx > 2 && tetherAlpha > 0.02 && (
                    <div
                      className="pointer-events-none relative -ml-[12px] h-8 flex items-center"
                      style={{ width: `${gapPx + 18}px`, opacity: tetherAlpha }}
                    >
                      <div
                        className="w-full h-3 rounded-full"
                        style={{
                          background:
                            'linear-gradient(90deg, #FDE047 0%, #EF4444 35%, #FB923C 70%, #FDE047 100%)',
                          boxShadow: '0 0 18px rgba(239,68,68,0.95), 0 0 8px rgba(253,224,71,0.9)',
                        }}
                      />
                    </div>
                  )}

                  {/* The exact same crimson blade sliding off / locking straight back into socket */}
                  <div
                    className="relative"
                    style={{
                      marginLeft: gapPx > 2 ? '-14px' : '-18px',
                    }}
                  >
                    <CachedPixelCanvas
                      getCanvas={getDenGasherBladeCanvas}
                      cacheKey={isLock ? 'LOCK_BLADE' : 'SPLIT_BLADE'}
                      widthPx={270}
                      style={{
                        filter: 'drop-shadow(0 0 18px rgba(239,68,68,0.9))',
                      }}
                    />
                  </div>

                  {/* Concentrated socket spark pop right on unlock or lock-in collar seam! */}
                  {((!isLock && sp >= 0.2 && sp < 0.56) || (isLock && sp >= 0.36 && sp < 0.72)) && (
                    <div
                      className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-amber-200"
                      style={{
                        left: '276px',
                        width: `${lerp(20, 140, easeOutCubic(((isLock ? sp - 0.36 : sp - 0.2) / 0.36)))}px`,
                        height: `${lerp(20, 140, easeOutCubic(((isLock ? sp - 0.36 : sp - 0.2) / 0.36)))}px`,
                        opacity: Math.max(0, 1 - (isLock ? sp - 0.36 : sp - 0.2) / 0.36),
                        boxShadow: '0 0 36px rgba(255,247,237,0.95), 0 0 24px rgba(239,68,68,0.95)',
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-1 bg-black/80 border border-red-500/70 text-[11px] sm:text-xs font-mono font-bold tracking-[0.22em] text-amber-200">
                {isLock
                  ? locked
                    ? 'DENGASHER · REASSEMBLED!'
                    : 'BLADE RETURNING...'
                  : 'BLADE DETACH · PART 2'}
              </div>
            </div>
          );
        })()}

        {/* Clean Upper-Right Victory Title (never covers Den-O or his shoulder-rested sword!) */}
        {frame.phase === 'VICTORY_POSE' && (
          <div className="pointer-events-none absolute right-6 sm:right-12 top-6 sm:top-10 z-40 text-right">
            <div
              className="text-2xl sm:text-5xl font-black italic tracking-[0.14em] text-white"
              style={{
                fontFamily: 'var(--font-display)',
                WebkitTextStroke: '1.5px #450A0A',
                textShadow: '3px 3px 0 #090A0F, 0 0 22px rgba(239,68,68,0.7)',
              }}
            >
              {displayTitle}
            </div>
            <div className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.28em] text-amber-300 mt-1">
              俺、参上！ · ORE NO HISSATSU WAZA
            </div>
          </div>
        )}
      </div>

      {/* Slim Bottom Cinematic Letterbox Footer */}
      <div className="relative z-40 h-9 sm:h-11 px-3 sm:px-6 bg-black/92 border-t border-red-500/65 flex items-center justify-center shrink-0">
        <span
          className="text-xs sm:text-base md:text-lg font-black tracking-[0.22em] text-orange-200"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {frame.phase === 'EXTREME_SLASH'
            ? 'DENGASHER · BLADE DETACHED'
            : frame.phase === 'IMPACT'
              ? 'EXTREME SLASH HIT!'
              : frame.phase === 'VICTORY_POSE'
                ? 'KAMEN RIDER DEN-O · ORE, SANJOU!'
                : 'KAMEN RIDER DEN-O · SWORD FORM'}
        </span>
      </div>

      {/* Concentrated Red-White Impact Flash */}
      {frame.flashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[85] bg-orange-50"
          style={{ opacity: frame.flashAlpha }}
        />
      )}

      {/* Smooth Fade Back to Battle */}
      {frame.fadeToBattle > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-[90] bg-black"
          style={{ opacity: frame.fadeToBattle }}
        />
      )}
    </div>
  );
};

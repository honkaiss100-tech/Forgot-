import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  FOURZE_CUTIN_BELT_URL,
  FOURZE_CUTIN_FACE_URL,
  FOURZE_EMBLEM_URL,
  FourzeRrdkAssetBank,
  getFourzeRrdkAssetBank,
  RRDK_FIN_ANCHORS,
  subscribeFourzeRrdkAssets,
} from '../data/fourzeRrdkAssets';
import { drawCharacterPixelFrame, drawEnemyPixelFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';
import { FALLBACK_CUTSCENE_ENEMY, UltimateTargetEnemy } from './CutsceneEffects';
import { SignatureRiderCutIn } from './SignatureRiderCutIn';
import { UltimateCutsceneProps } from './UltimateCutscene';

// ============================================================================
// TIMELINE & WORLD CONSTANTS — 7 SCENES (8.85s total, scaled at 2x speed)
// ============================================================================
const TOTAL_DURATION_MS = 8850;
const STAGE_W = 640;
const STAGE_H = 360;

// Scene Breakpoints (ms)
const S1_DRIVER_MS = 550;       // 0.00 - 0.55s: Low-angle push-in on Fourze
const S1_CUTIN_START_MS = 1150; // 0.55 - 1.15s: Astro Switch Driver close-up
const S1_END_MS = 1850;         // 1.15 - 1.85s: Signature Cut-In (Single Opening Cut-In)
const S2_END_MS = 2950;         // 1.85 - 2.95s: Rocket Ignition & Takeoff
const S3_END_MS = 4050;         // 2.95 - 4.05s: Aerial Acceleration (side tracking -> 3/4)
const S4_END_MS = 5050;         // 4.05 - 5.05s: Left-Leg Mechanical Drill Activation Close-Up
const S5_IMPACT_MS = 6400;      // 5.05 - 6.40s: Continuous Rider Rocket Drill Kick
const S6_END_MS = 7450;         // 6.40 - 7.45s: Contact Hitstop & Controlled Explosion
// 7.45 - 8.85s: Scene 07 — Landing & Recovery (UCHUU KITAAA!!)

const HITSTOP_MS = 120;

// Arena baseline coordinates (virtual 640x360 crisp pixel canvas)
const GROUND_Y = 256;
const FOURZE_START_X = 166;
const ENEMY_X = 472;
const ENEMY_Y = 254;

export function getFourzeUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(TOTAL_DURATION_MS * scale);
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
  kind: 'flame' | 'smoke' | 'spark' | 'dust' | 'debris';
}

interface StarSpec {
  x: number;
  y: number;
  size: number;
  color: string;
  phase: number;
}

const STARS: StarSpec[] = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 53 + 19) % 624) + 8,
  y: ((i * 37 + 11) % 210) + 6,
  size: i % 6 === 0 ? 3 : i % 2 === 0 ? 2 : 1,
  color: i % 9 === 0 ? '#F97316' : i % 5 === 0 ? '#38BDF8' : '#F8FAFC',
  phase: i * 0.7,
}));

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function getSceneBadge(ms: number): { code: string; name: string } {
  if (ms < S1_DRIVER_MS) return { code: 'SCENE 01', name: 'FINISHER ACTIVATION' };
  if (ms < S1_CUTIN_START_MS) return { code: 'SCENE 01', name: 'ASTRO SWITCH DRIVER' };
  if (ms < S1_END_MS) return { code: 'SCENE 01', name: 'SIGNATURE CUT-IN' };
  if (ms < S2_END_MS) return { code: 'SCENE 02', name: 'ROCKET IGNITION' };
  if (ms < S3_END_MS) return { code: 'SCENE 03', name: 'AERIAL ACCELERATION' };
  if (ms < S4_END_MS) return { code: 'SCENE 04', name: 'DRILL ACTIVATION' };
  if (ms < S5_IMPACT_MS) return { code: 'SCENE 05', name: 'RIDER ROCKET DRILL KICK' };
  if (ms < S6_END_MS) return { code: 'SCENE 06', name: 'LIMIT BREAK IMPACT' };
  return { code: 'SCENE 07', name: 'UCHUU KITAAA!!' };
}

/**
 * Draw crisp stepped pixel Rocket Propulsion plume anchored directly behind
 * Fourze's anatomical RIGHT ARM Rocket nozzle.
 */
function drawRocketPropulsion(
  ctx: CanvasRenderingContext2D,
  nx: number,
  ny: number,
  angleRad: number,
  intensity: number,
  tSec: number
): void {
  if (intensity <= 0.04) return;
  ctx.save();
  ctx.translate(Math.round(nx), Math.round(ny));
  ctx.rotate(angleRad);

  const flicker = 0.86 + Math.sin(tSec * 42) * 0.14 + Math.cos(tSec * 67) * 0.08;
  const len = Math.round(36 * intensity * flicker);
  const halfH = Math.max(3, Math.round(10 * intensity));

  // Outer orange stepped flame
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(-len, -Math.round(halfH * 0.45), len, Math.round(halfH * 0.9));
  ctx.fillRect(-Math.round(len * 0.72), -halfH, Math.round(len * 0.72), halfH * 2);

  // Mid bright amber flame
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-Math.round(len * 0.62), -Math.round(halfH * 0.65), Math.round(len * 0.62), Math.round(halfH * 1.3));

  // White-hot nozzle core
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(-Math.round(len * 0.28), -Math.round(halfH * 0.35), Math.round(len * 0.28), Math.round(halfH * 0.7));

  ctx.restore();
}

/**
 * Draw concentric rotating pixel energy rings strictly centered on the
 * Left-Leg mechanical Drill Module tip axis.
 */
function drawDrillEnergyRings(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  radius: number,
  tSec: number,
  alpha: number,
  squashX = 0.44
): void {
  if (alpha <= 0.02 || radius <= 2) return;
  ctx.save();
  ctx.translate(Math.round(dx), Math.round(dy));
  ctx.globalAlpha = alpha;

  // Vertical-squashed perspective rings suggesting real spiral rotation around the cone axis
  const rings = [
    { r: radius, color: '#38BDF8', speed: 12, segs: 6, lw: 3 },
    { r: radius * 0.72, color: '#FACC15', speed: -16, segs: 5, lw: 3 },
    { r: radius * 0.45, color: '#F97316', speed: 20, segs: 4, lw: 2 },
  ];

  rings.forEach((ring) => {
    const phase = tSec * ring.speed;
    for (let i = 0; i < ring.segs; i++) {
      const a0 = phase + (i * Math.PI * 2) / ring.segs;
      const a1 = a0 + (Math.PI * 1.1) / ring.segs;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.lw;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.r * squashX, ring.r, 0, a0, a1);
      ctx.stroke();
    }
  });

  // Tip mechanical glint diamond
  ctx.fillStyle = '#FFFFFF';
  const tipS = Math.max(2, Math.round(radius * 0.16));
  ctx.fillRect(-Math.round(tipS * 0.5), -Math.round(tipS * 0.5), tipS, tipS);
  ctx.restore();
}

/**
 * Draw crisp pixel-art launchpad / orbital battlefield background layer.
 */
function drawSpaceTechBackdrop(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  camPanX: number,
  floorDropPx: number,
  horizonBoost: number
): void {
  // Deep orbital navy-to-horizon gradient
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, '#040814');
  grad.addColorStop(0.55, '#0B1B36');
  grad.addColorStop(0.74, '#13284A');
  grad.addColorStop(1, '#09111F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Subtle curved Earth/atmosphere orbital glow behind horizon
  const glowY = GROUND_Y + 42 + floorDropPx * 0.35;
  const glow = ctx.createRadialGradient(
    STAGE_W * 0.52 - camPanX * 0.15,
    glowY,
    24,
    STAGE_W * 0.52 - camPanX * 0.15,
    glowY,
    280
  );
  glow.addColorStop(0, `rgba(56, 189, 248, ${(0.22 + horizonBoost * 0.18).toFixed(2)})`);
  glow.addColorStop(0.55, `rgba(249, 115, 22, ${(0.08 + horizonBoost * 0.1).toFixed(2)})`);
  glow.addColorStop(1, 'rgba(4, 8, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Twinkling pixel stars
  STARS.forEach((s) => {
    const sx = ((s.x - camPanX * 0.2) % STAGE_W + STAGE_W) % STAGE_W;
    const sy = s.y + floorDropPx * 0.12;
    if (sy < 0 || sy > GROUND_Y + 60) return;
    const alpha = 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 2.8 + s.phase));
    ctx.fillStyle = s.color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
  });
  ctx.globalAlpha = 1;

  // Perspective launch grid floor
  const floorTop = Math.round(GROUND_Y - 12 + floorDropPx);
  if (floorTop < STAGE_H) {
    ctx.fillStyle = '#071225';
    ctx.fillRect(0, floorTop, STAGE_W, STAGE_H - floorTop);

    // Horizon energy bar
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, floorTop, STAGE_W, 2);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
    ctx.fillRect(0, floorTop + 2, STAGE_W, 2);

    // Horizontal grid rungs
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    [14, 30, 50, 74, 102].forEach((dy) => {
      const y = floorTop + dy;
      if (y < STAGE_H) ctx.fillRect(0, y, STAGE_W, 1);
    });

    // Perspective converging vertical lines
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.22)';
    ctx.lineWidth = 1;
    const vpX = STAGE_W * 0.5 - camPanX * 0.35;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vpX + i * 32, floorTop);
      ctx.lineTo(vpX + i * 86, STAGE_H + 10);
      ctx.stroke();
    }
  }
}

/**
 * Draw crisp layered pixel speed lines aligned to attack direction.
 */
function drawPixelSpeedLines(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  angleDeg: number,
  alpha: number,
  colors: string[] = ['#F97316', '#FACC15', '#38BDF8', '#FFFFFF']
): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(STAGE_W / 2, STAGE_H / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.globalAlpha = alpha;

  for (let i = 0; i < 18; i++) {
    const rowY = -190 + i * 22;
    const len = 80 + (i % 4) * 56;
    const speed = 780 + (i % 3) * 260;
    const x = -(((tSec * speed + i * 197) % 1080) - 540);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(Math.round(x), Math.round(rowY), len, i % 3 === 0 ? 4 : 2);
  }
  ctx.restore();
}

/**
 * Hybrid Canvas Finisher — Kamen Rider Fourze Base States
 * Finisher: RIDER ROCKET DRILL KICK (8 Cinematic Scenes)
 *
 * Separate layers:
 * 1. Background & launchpad grid
 * 2. Enemy target layer
 * 3. Fourze crisp pixel sprite layer (strictly unmirrored: R-Arm Rocket, L-Leg Drill)
 * 4. Rocket propulsion plume layer
 * 5. Drill rotation ring & mechanical spark layer
 * 6. Speed lines & controlled impact explosion layer
 * 7. Dynamic virtual camera & Signature diagonal split Cut-In UI overlay
 */
export const FourzeUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  speedMultiplier = 1,
  targetEnemies,
  allowAudio = true,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bankRef = useRef<FourzeRrdkAssetBank>(getFourzeRrdkAssetBank());
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;

  const [showCutIn, setShowCutIn] = useState(false);
  const [sceneBadge, setSceneBadge] = useState({ code: 'SCENE 01', name: 'FINISHER ACTIVATION' });
  const [isShaking, setIsShaking] = useState(false);

  const resolvedTarget: UltimateTargetEnemy = useMemo(
    () => (targetEnemies && targetEnemies.length > 0 ? targetEnemies[0] : FALLBACK_CUTSCENE_ENEMY),
    [targetEnemies]
  );

  const playbackRate = speedMultiplier >= 2 ? 1 / 0.62 : 1;

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    const unsub = subscribeFourzeRrdkAssets(() => {
      bankRef.current = getFourzeRrdkAssetBank();
    });

    const canvas = canvasRef.current;
    if (!canvas) return () => unsub();
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => unsub();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let timelineMs = 0;
    let lastPerf = performance.now();
    let lastParticleTick = 0;
    let lastBadgeKey = '';
    let lastCutIn = false;
    let lastShake = false;

    const particles: PixelParticle[] = [];
    const cueSet = new Set<string>();
    const playCue = (id: string, kind: 'ultimate' | 'sparkle' | 'hit' | 'victory') => {
      if (cueSet.has(id)) return;
      cueSet.add(id);
      if (!allowAudio || audioMutedRef.current || soundFx.getEffectiveVolume('ultimate') <= 0.001) return;
      if (kind === 'ultimate') soundFx.ultimate();
      else soundFx.cutsceneCue(kind);
    };

    const spawn = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      color: string,
      maxLife: number,
      kind: PixelParticle['kind']
    ) => {
      if (particles.length > 140) particles.shift();
      particles.push({ x, y, vx, vy, size, color, life: 0, maxLife, kind });
    };

    const drawSpriteFrame = (
      img: HTMLImageElement | HTMLCanvasElement | undefined,
      cx: number,
      cy: number,
      scale: number,
      rotDeg: number,
      grounded: boolean
    ) => {
      if (!img) return;
      const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
      const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
      if (!w || !h) return;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(cx), Math.round(cy));
      if (Math.abs(rotDeg) > 0.1) ctx.rotate((rotDeg * Math.PI) / 180);
      const dw = Math.round(w * scale);
      const dh = Math.round(h * scale);
      const ox = -Math.round(dw / 2);
      const oy = grounded ? -dh : -Math.round(dh / 2);
      ctx.drawImage(img, ox, oy, dw, dh);
      ctx.restore();
    };

    const computeAnchorWorld = (
      img: HTMLImageElement | undefined,
      anchor: [number, number] | undefined,
      cx: number,
      cy: number,
      scale: number,
      rotDeg: number,
      grounded: boolean
    ): [number, number] => {
      if (!img || !anchor) return [cx, cy];
      const w = img.naturalWidth || 64;
      const h = img.naturalHeight || 64;
      const lx = (anchor[0] - 0.5) * w * scale;
      const ly = grounded ? (anchor[1] - 1) * h * scale : (anchor[1] - 0.5) * h * scale;
      const rad = (rotDeg * Math.PI) / 180;
      return [
        cx + lx * Math.cos(rad) - ly * Math.sin(rad),
        cy + lx * Math.sin(rad) + ly * Math.cos(rad),
      ];
    };

    const tick = () => {
      if (completedRef.current) return;
      const now = performance.now();
      const dtMs = Math.max(0, Math.min(60, now - lastPerf));
      lastPerf = now;
      timelineMs += dtMs * playbackRate;
      const dtSec = (dtMs * playbackRate) / 1000;
      const tSec = timelineMs / 1000;

      if (timelineMs >= TOTAL_DURATION_MS) {
        finishOnce();
        return;
      }

      // Sync React HUD minimally (no per-frame React re-renders)
      const badge = getSceneBadge(timelineMs);
      const badgeKey = `${badge.code}-${badge.name}`;
      if (badgeKey !== lastBadgeKey) {
        lastBadgeKey = badgeKey;
        setSceneBadge(badge);
      }

      const nextCutIn = timelineMs >= S1_CUTIN_START_MS && timelineMs < S1_END_MS;
      if (nextCutIn !== lastCutIn) {
        lastCutIn = nextCutIn;
        setShowCutIn(nextCutIn);
      }

      const shouldShake = timelineMs >= S5_IMPACT_MS && timelineMs < S5_IMPACT_MS + 420;
      if (shouldShake !== lastShake) {
        lastShake = shouldShake;
        setIsShaking(shouldShake);
      }

      // Audio cues
      if (timelineMs >= 40) playCue('start', 'ultimate');
      if (timelineMs >= S1_DRIVER_MS) playCue('driver', 'sparkle');
      if (timelineMs >= S1_END_MS) playCue('ignite', 'hit');
      if (timelineMs >= S3_END_MS) playCue('drillOn', 'sparkle');
      if (timelineMs >= S5_IMPACT_MS - 620) playCue('dive', 'hit');
      if (timelineMs >= S5_IMPACT_MS) playCue('impact', 'ultimate');
      if (timelineMs >= S6_END_MS + 350) playCue('victory', 'victory');

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dtSec;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        if (p.kind === 'debris') p.vy += 280 * dtSec;
        if (p.kind === 'smoke' || p.kind === 'dust') {
          p.vx *= 0.94;
          p.vy *= 0.92;
        }
      }

      // Compute scene state across all 8 scenes
      const b = bankRef.current;
      let camX = STAGE_W / 2;
      let camY = STAGE_H / 2;
      let camZoom = 1;
      let camRot = 0;
      let floorDrop = 0;
      let horizonBoost = 0;

      let fX = FOURZE_START_X;
      let fY = GROUND_Y;
      let fScale = 1.65;
      let fRot = 0;
      let fGrounded = true;
      let fImg: HTMLImageElement | HTMLCanvasElement | undefined = b.fin[0];
      let fAnchor = RRDK_FIN_ANCHORS[0];

      let rocketIntensity = 0;
      let rocketAngleRad = Math.PI * 0.25;
      let drillRadius = 0;
      let drillAlpha = 0;
      let speedLineAlpha = 0;
      let speedLineAngle = 0;
      let showEnemy = true;
      let enemyX = ENEMY_X;
      let enemyY = ENEMY_Y;
      let enemyHit = false;
      let flashAlpha = 0;
      let shockProgress = 0;

      const isHitStop = timelineMs >= S5_IMPACT_MS && timelineMs < S5_IMPACT_MS + HITSTOP_MS;

      if (timelineMs < S1_DRIVER_MS) {
        // SCENE 01a: Confident low-angle hero push-in
        const p = easeOutCubic(clamp01(timelineMs / S1_DRIVER_MS));
        camX = lerp(STAGE_W / 2, FOURZE_START_X + 42, p * 0.65);
        camY = lerp(STAGE_H / 2, GROUND_Y - 56, p * 0.55);
        camZoom = lerp(1.0, 1.24, p);
        fImg = b.fin[0];
        fAnchor = RRDK_FIN_ANCHORS[0];
        fScale = 1.68;
      } else if (timelineMs < S1_CUTIN_START_MS) {
        // SCENE 01b: Close-up on Astro Switch Driver (base_09 crisp sheet!)
        const p = easeOutCubic(clamp01((timelineMs - S1_DRIVER_MS) / (S1_CUTIN_START_MS - S1_DRIVER_MS)));
        camX = FOURZE_START_X;
        camY = GROUND_Y - 58;
        camZoom = lerp(1.95, 2.25, p);
        fImg = b.base[9] || b.fin[0];
        fScale = 1.15; // base_09 is ~96px tall vs fin_00 ~63px -> matches exact proportions!
        fGrounded = true;
        showEnemy = false;
      } else if (timelineMs < S1_END_MS) {
        // SCENE 01c: Behind Signature Cut-In #1
        fImg = b.fin[3];
        fAnchor = RRDK_FIN_ANCHORS[3];
        rocketIntensity = 0.5;
      } else if (timelineMs < S2_END_MS) {
        // SCENE 02: Rocket Ignition & Vertical Launch! (fin_03 -> fin_04 -> fin_05 -> fin_06)
        const p = clamp01((timelineMs - S1_END_MS) / (S2_END_MS - S1_END_MS));
        if (p < 0.28) {
          fImg = b.fin[3];
          fAnchor = RRDK_FIN_ANCHORS[3];
          rocketIntensity = 0.45 + p;
          camX = FOURZE_START_X + 24;
          camY = GROUND_Y - 52;
          camZoom = 1.38;
        } else if (p < 0.55) {
          fImg = p < 0.42 ? b.fin[4] : b.fin[5];
          fAnchor = p < 0.42 ? RRDK_FIN_ANCHORS[4] : RRDK_FIN_ANCHORS[5];
          rocketIntensity = 1.05;
          camX = FOURZE_START_X + 20;
          camY = GROUND_Y - 62;
          camZoom = 1.3;
          camRot = -2;
        } else {
          const lp = easeInOutQuad((p - 0.55) / 0.45);
          fImg = b.fin[6];
          fAnchor = RRDK_FIN_ANCHORS[6];
          fGrounded = false;
          fX = FOURZE_START_X + lp * 22;
          fY = GROUND_Y - 54 - lp * 96;
          rocketIntensity = 1.32;
          rocketAngleRad = -0.35;
          floorDrop = lp * 90;
          horizonBoost = lp * 0.7;
          camX = lerp(FOURZE_START_X + 20, FOURZE_START_X + 38, lp);
          camY = lerp(GROUND_Y - 62, fY - 6, lp * 0.7);
          camZoom = lerp(1.3, 1.18, lp);
          camRot = lerp(-2, -4, lp);
          speedLineAlpha = lp * 0.55;
          speedLineAngle = -68;
        }
        if (timelineMs - lastParticleTick > 38) {
          lastParticleTick = timelineMs;
          const [rx, ry] = computeAnchorWorld(
            fImg instanceof HTMLImageElement ? fImg : undefined,
            fAnchor?.rocket,
            fX,
            fY,
            fScale,
            fRot,
            fGrounded
          );
          spawn(rx - 8, ry + 10, -45 - Math.random() * 45, 55 + Math.random() * 40, 5 + Math.random() * 4, '#CBD5E1', 0.45, 'smoke');
          spawn(rx - 4, ry + 6, -30 - Math.random() * 40, 70 + Math.random() * 45, 3, Math.random() > 0.4 ? '#FACC15' : '#F97316', 0.28, 'spark');
        }
      } else if (timelineMs < S3_END_MS) {
        // SCENE 03: Aerial Acceleration (side tracking -> front 3/4 view!)
        const p = clamp01((timelineMs - S2_END_MS) / (S3_END_MS - S2_END_MS));
        const ep = easeInOutQuad(p);
        fGrounded = false;
        floorDrop = 110;
        horizonBoost = 0.85;
        showEnemy = false;

        fX = lerp(146, 260, ep);
        fY = lerp(164, 152, Math.sin(p * Math.PI) * 0.6 + 0.4);
        fScale = lerp(1.68, 2.0, ep);
        fRot = lerp(-4, 6, ep);

        const idx = p < 0.34 ? 8 : p < 0.66 ? 10 : 12;
        fImg = b.fin[idx];
        fAnchor = RRDK_FIN_ANCHORS[idx];
        rocketIntensity = 1.25;
        rocketAngleRad = -0.2;
        drillRadius = p > 0.34 ? 18 : 10;
        drillAlpha = p > 0.34 ? 0.68 : 0.35;

        camX = fX + 44;
        camY = fY - 4;
        camZoom = lerp(1.16, 1.28, ep);
        camRot = lerp(-4, 2, ep);
        speedLineAlpha = 0.72;
        speedLineAngle = -14;

        if (timelineMs - lastParticleTick > 34) {
          lastParticleTick = timelineMs;
          const [rx, ry] = computeAnchorWorld(b.fin[idx], fAnchor?.rocket, fX, fY, fScale, fRot, false);
          spawn(rx - 10, ry, -120 - Math.random() * 60, 12 - Math.random() * 24, 5, '#E2E8F0', 0.38, 'smoke');
          spawn(rx - 6, ry, -160 - Math.random() * 60, -10 + Math.random() * 20, 3, '#FACC15', 0.24, 'spark');
        }
      } else if (timelineMs < S4_END_MS) {
        // SCENE 04: DRILL ACTIVATION CLOSE-UP (Locked onto Left-Leg mechanical spiral Drill!)
        const p = clamp01((timelineMs - S3_END_MS) / (S4_END_MS - S3_END_MS));
        fGrounded = false;
        showEnemy = false;
        floorDrop = 140;
        horizonBoost = 1.0;

        fX = 280;
        fY = 178;
        fScale = 2.05;
        fRot = -2;
        const idx = p < 0.72 ? 13 : 14;
        fImg = b.fin[idx];
        fAnchor = RRDK_FIN_ANCHORS[idx];

        const [dx, dy] = computeAnchorWorld(b.fin[idx], fAnchor?.drill, fX, fY, fScale, fRot, false);
        // Tight zoom onto left-leg Drill Module, then smooth pull back revealing full pose
        const pullBack = p > 0.65 ? easeOutCubic((p - 0.65) / 0.35) : 0;
        camX = lerp(dx - 24, fX + 12, pullBack);
        camY = lerp(dy - 14, fY - 8, pullBack);
        camZoom = lerp(2.25, 1.38, pullBack);
        camRot = lerp(3, -3, pullBack);

        drillRadius = lerp(22, 34, Math.sin(p * Math.PI * 0.85));
        drillAlpha = 0.95;
        rocketIntensity = 0.95;
        rocketAngleRad = -0.1;
        speedLineAlpha = 0.42;
        speedLineAngle = -18;

        // Mechanical activation flash at drill start
        if (p < 0.14) flashAlpha = (1 - p / 0.14) * 0.28;

        if (timelineMs - lastParticleTick > 36) {
          lastParticleTick = timelineMs;
          const a = Math.random() * Math.PI * 2;
          spawn(
            dx + Math.cos(a) * 18,
            dy + Math.sin(a) * 26,
            Math.cos(a) * 75,
            Math.sin(a) * 75,
            3,
            Math.random() > 0.45 ? '#38BDF8' : '#FACC15',
            0.25,
            'spark'
          );
        }
      } else if (timelineMs < S5_IMPACT_MS) {
        // SCENE 05: RIDER ROCKET DRILL KICK — Continuous diving kick into target!
        const p = clamp01((timelineMs - S4_END_MS) / (S5_IMPACT_MS - S4_END_MS));
        const ep = Math.pow(p, 1.25); // Punchy accelerating kick
        fGrounded = false;
        floorDrop = lerp(90, 0, ep);
        horizonBoost = 0.9;

        fX = lerp(118, ENEMY_X - 74, ep);
        fY = lerp(108, GROUND_Y - 58, ep);
        fScale = lerp(1.62, 2.02, ep); // Strong foreground perspective!
        fRot = lerp(-8, 4, ep);

        const idx = p < 0.28 ? 13 : p < 0.56 ? 14 : p < 0.82 ? 15 : 16;
        fImg = b.fin[idx];
        fAnchor = RRDK_FIN_ANCHORS[idx];
        rocketIntensity = 1.48;
        rocketAngleRad = 0.18;
        drillRadius = 26 + p * 12;
        drillAlpha = 0.95;

        // Dynamic low-angle tracking camera keeping both Fourze & enemy readable
        camX = lerp(fX + 70, ENEMY_X - 58, ep * 0.8);
        camY = lerp(fY + 12, GROUND_Y - 62, ep * 0.8);
        camZoom = lerp(1.14, 1.26, ep);
        camRot = lerp(-5, 2.5, ep);
        speedLineAlpha = 0.85;
        speedLineAngle = 14;

        if (timelineMs - lastParticleTick > 28) {
          lastParticleTick = timelineMs;
          const [rx, ry] = computeAnchorWorld(b.fin[idx], fAnchor?.rocket, fX, fY, fScale, fRot, false);
          spawn(rx - 8, ry, -140 - Math.random() * 60, -25 + Math.random() * 20, 4, Math.random() > 0.35 ? '#F97316' : '#FACC15', 0.28, 'flame');
          spawn(rx - 14, ry, -110 - Math.random() * 40, -10 + Math.random() * 20, 6, '#E2E8F0', 0.42, 'smoke');
        }
      } else if (timelineMs < S6_END_MS) {
        // SCENE 06: IMPACT — Hitstop, drill flash, shockwaves, knockback, controlled explosion
        const p = clamp01((timelineMs - S5_IMPACT_MS) / (S6_END_MS - S5_IMPACT_MS));
        fGrounded = false;
        fX = ENEMY_X - 78 - easeOutCubic(p) * 14;
        fY = GROUND_Y - 58 - easeOutCubic(p) * 6;
        fScale = 2.02;
        fRot = 3;
        const idx = p < 0.42 ? 16 : 17;
        fImg = isHitStop ? b.finFlash[16] || b.fin[16] : b.fin[idx];
        fAnchor = RRDK_FIN_ANCHORS[idx];
        drillRadius = 38 * (1 - p * 0.3);
        drillAlpha = 0.9 * (1 - p * 0.4);
        rocketIntensity = 0.7 * (1 - p);

        enemyHit = true;
        enemyX = ENEMY_X + easeOutCubic(p) * 34;
        shockProgress = p;
        camX = ENEMY_X - 58;
        camY = GROUND_Y - 62;
        camZoom = lerp(1.36, 1.12, easeOutCubic(p));
        camRot = (1 - p) * 2.5;
        if (p < 0.18) flashAlpha = (1 - p / 0.18) * 0.44;

        if (p < 0.1 && cueSet.has('impact') && !cueSet.has('burstSpawned')) {
          cueSet.add('burstSpawned');
          for (let i = 0; i < 26; i++) {
            const a = (i * Math.PI * 2) / 26 + (Math.random() - 0.5) * 0.2;
            const spd = 90 + Math.random() * 190;
            spawn(
              ENEMY_X - 18,
              ENEMY_Y - 52,
              Math.cos(a) * spd,
              Math.sin(a) * spd - 40,
              i % 3 === 0 ? 7 : 4,
              i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#38BDF8' : i % 2 === 0 ? '#FACC15' : '#F97316',
              0.42 + Math.random() * 0.35,
              'debris'
            );
          }
        }
      } else {
        // SCENE 07: Landing & Recovery (fin_19 -> fin_20 -> fin_21 -> fin_22 -> fin_23!)
        const p = clamp01((timelineMs - S6_END_MS) / (TOTAL_DURATION_MS - S6_END_MS));
        enemyHit = true;
        enemyX = ENEMY_X + 36;
        camX = lerp(STAGE_W / 2 - 22, STAGE_W / 2, easeOutCubic(p));
        camY = STAGE_H / 2;
        camZoom = lerp(1.12, 1.0, easeOutCubic(p));

        if (p < 0.28) {
          const dp = easeOutCubic(p / 0.28);
          fGrounded = false;
          fX = lerp(ENEMY_X - 108, FOURZE_START_X + 26, dp);
          fY = lerp(154, GROUND_Y - 48, dp);
          fImg = b.fin[19];
          fAnchor = RRDK_FIN_ANCHORS[19];
          drillRadius = (1 - dp) * 18;
          drillAlpha = (1 - dp) * 0.55;
        } else if (p < 0.52) {
          fGrounded = true;
          fX = FOURZE_START_X + 24;
          fY = GROUND_Y;
          fImg = b.fin[20];
          fAnchor = RRDK_FIN_ANCHORS[20];
          if (!cueSet.has('landDust')) {
            cueSet.add('landDust');
            for (let i = 0; i < 12; i++) {
              const dir = i % 2 === 0 ? -1 : 1;
              spawn(
                fX + dir * (12 + Math.random() * 14),
                GROUND_Y - 6,
                dir * (36 + Math.random() * 65),
                -18 - Math.random() * 34,
                5 + Math.random() * 3,
                i % 3 === 0 ? '#38BDF8' : '#E2E8F0',
                0.48,
                'dust'
              );
            }
          }
        } else if (p < 0.68) {
          fGrounded = true;
          fX = FOURZE_START_X + 20;
          fImg = b.fin[21];
          fAnchor = RRDK_FIN_ANCHORS[21];
        } else if (p < 0.82) {
          fGrounded = true;
          fX = FOURZE_START_X + 18;
          fImg = b.fin[22];
          fAnchor = RRDK_FIN_ANCHORS[22];
        } else {
          fGrounded = true;
          fX = FOURZE_START_X + 18;
          fImg = b.fin[23];
          fAnchor = RRDK_FIN_ANCHORS[23];
        }
      }

      // ============================
      // RENDER TO VIRTUAL 640×360 CANVAS
      // ============================
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Cover-fit 16:9 stage cleanly
      const scaleX = canvas.width / STAGE_W;
      const scaleY = canvas.height / STAGE_H;
      const fit = Math.max(scaleX, scaleY);
      const offX = (canvas.width - STAGE_W * fit) / 2;
      const offY = (canvas.height - STAGE_H * fit) / 2;
      ctx.translate(offX, offY);
      ctx.scale(fit, fit);

      // Virtual Camera Layer
      ctx.save();
      const shakeX = shouldShake ? (Math.random() - 0.5) * 10 : 0;
      const shakeY = shouldShake ? (Math.random() - 0.5) * 8 : 0;
      ctx.translate(STAGE_W / 2 + shakeX, STAGE_H / 2 + shakeY);
      ctx.scale(camZoom, camZoom);
      ctx.rotate((camRot * Math.PI) / 180);
      ctx.translate(-camX, -camY);

      // Layer 1: Space-Tech Backdrop & Grid
      drawSpaceTechBackdrop(ctx, tSec, camX - STAGE_W / 2, floorDrop, horizonBoost);

      // Layer 4: Speed Lines (behind actors so Fourze stays sharp)
      drawPixelSpeedLines(ctx, tSec, speedLineAngle, speedLineAlpha);

      // Ground Contact Shadow beneath Fourze
      const alt = Math.max(0, GROUND_Y - fY);
      const shScale = Math.max(0.35, 1 - alt / 220);
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.55 * shScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(Math.round(fX), GROUND_Y + 2 - floorDrop * 0.2, 34 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2: Enemy Target
      if (showEnemy) {
        const eSize = resolvedTarget.enemyDef?.isBoss ? 128 : 112;
        ctx.save();
        ctx.translate(Math.round(enemyX - eSize / 2), Math.round(enemyY - eSize + 8));
        if (resolvedTarget.isRivalRider && resolvedTarget.charDef) {
          ctx.translate(eSize, 0);
          ctx.scale(-1, 1);
          drawCharacterPixelFrame(
            ctx,
            resolvedTarget.charDef,
            'BATTLE',
            enemyHit ? 'DAMAGE' : 'IDLE',
            Math.floor(tSec * 6) % 4,
            eSize,
            eSize,
            resolvedTarget.formMode || 'BASE'
          );
        } else if (resolvedTarget.enemyDef) {
          drawEnemyPixelFrame(
            ctx,
            resolvedTarget.enemyDef,
            enemyHit ? 'DAMAGE' : 'IDLE',
            Math.floor(tSec * 6) % 4,
            eSize,
            eSize
          );
        }
        ctx.restore();
      }

      // Layer 3: Rocket Propulsion Plume (behind Fourze right-arm Rocket!)
      if (rocketIntensity > 0.04) {
        const [rx, ry] = computeAnchorWorld(
          fImg instanceof HTMLImageElement ? fImg : undefined,
          fAnchor?.rocket,
          fX,
          fY,
          fScale,
          fRot,
          fGrounded
        );
        drawRocketPropulsion(ctx, rx, ry, rocketAngleRad, rocketIntensity, tSec);
      }

      // Layer 3: Fourze Crisp Pixel Sprite (STRICTLY unmirrored!)
      drawSpriteFrame(fImg, fX, fY, fScale, fRot, fGrounded);

      // Subtle Astro Switch Driver Lock-On Reticle in Scene 01b
      if (timelineMs >= S1_DRIVER_MS && timelineMs < S1_CUTIN_START_MS) {
        const rp = clamp01((timelineMs - S1_DRIVER_MS) / (S1_CUTIN_START_MS - S1_DRIVER_MS));
        const beltY = GROUND_Y - 46;
        ctx.save();
        ctx.translate(Math.round(fX), Math.round(beltY));
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(rp * Math.PI * 3) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#F97316';
        ctx.setLineDash([6, 4]);
        ctx.rotate(tSec * 4);
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Layer 5: Drill Rotation Energy Rings (anchored to Left-Leg Drill!)
      if (drillAlpha > 0.02) {
        const [dx, dy] = computeAnchorWorld(
          fImg instanceof HTMLImageElement ? fImg : undefined,
          fAnchor?.drill,
          fX,
          fY,
          fScale,
          fRot,
          fGrounded
        );
        drawDrillEnergyRings(ctx, dx, dy, drillRadius, tSec, drillAlpha);
      }

      // Layer 6: Controlled Impact Shockwaves & Starburst (centered on target contact!)
      if (shockProgress > 0 && shockProgress < 1) {
        const sx = ENEMY_X - 24;
        const sy = ENEMY_Y - 52;
        ctx.save();
        ctx.translate(sx, sy);

        // Expanding pixel rings
        const ringR = 16 + easeOutCubic(shockProgress) * 110;
        ctx.globalAlpha = (1 - shockProgress) * 0.92;
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = Math.max(2, 8 * (1 - shockProgress));
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = Math.max(1.5, 5 * (1 - shockProgress));
        ctx.beginPath();
        ctx.arc(0, 0, ringR * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        // Brief white-orange core burst (does NOT bury Fourze!)
        if (shockProgress < 0.45) {
          const core = 1 - shockProgress / 0.45;
          ctx.fillStyle = '#FFFBEB';
          ctx.globalAlpha = core * 0.85;
          ctx.fillRect(-Math.round(18 * core), -Math.round(18 * core), Math.round(36 * core), Math.round(36 * core));
        }
        ctx.restore();
      }

      // Pixel Particles Layer (exhaust, smoke, sparks, dust, debris)
      particles.forEach((p) => {
        const lifeFrac = p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, 1 - lifeFrac);
        ctx.fillStyle = p.color;
        const sz = p.kind === 'smoke' || p.kind === 'dust' ? Math.round(p.size * (1 + lifeFrac * 0.8)) : p.size;
        ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
      });
      ctx.globalAlpha = 1;

      ctx.restore(); // end camera transform

      // Controlled Impact Flash Overlay (capped <= 0.44)
      if (flashAlpha > 0.01) {
        ctx.fillStyle = flashAlpha > 0.34 ? '#FFFBEB' : '#F97316';
        ctx.globalAlpha = flashAlpha;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
        ctx.globalAlpha = 1;
      }

      ctx.restore(); // end stage fit transform

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      unsub();
    };
  }, [character.id, formMode, playbackRate, resolvedTarget, allowAudio]);

  const content = (
    <div
      role="dialog"
      aria-label="Kamen Rider Fourze Rider Rocket Drill Kick Finisher"
      className={`fixed inset-0 z-[9999] overflow-hidden select-none bg-[#040814] ${
        isShaking ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Layer 1-6: Hybrid Crisp Pixel-Art Canvas Engine */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Layer 7: Single Signature Diagonal Split Cut-In */}
      {showCutIn && (
        <SignatureRiderCutIn
          riderLabel="KAMEN RIDER FOURZE"
          styleLabel="LIMIT BREAK!"
          finisherTitle="RIDER ROCKET DRILL KICK!"
          headerTagline="ASTRO SWITCH ON!"
          beltTagline="SWITCH · LOCK"
          portraitUrl={FOURZE_CUTIN_FACE_URL}
          beltUrl={FOURZE_CUTIN_BELT_URL}
          emblemUrl={FOURZE_EMBLEM_URL}
          accentPrimary="#F97316"
          accentSecondary="#38BDF8"
          borderColor="#FACC15"
          upperPanelGradient="linear-gradient(135deg, #7C2D12 0%, #102446 54%, #060C18 100%)"
          lowerPanelGradient="linear-gradient(315deg, #075985 0%, #1E1B2E 50%, #9A3412 100%)"
          ribbonGradient="linear-gradient(90deg, #9A3412 0%, #F97316 32%, #FACC15 58%, #38BDF8 84%, #0284C7 100%)"
          bgDark="#040814"
        />
      )}

      {/* Subtle Cinema Letterbox Framing outside cut-in */}
      {!showCutIn && (
        <>
          <div className="absolute inset-x-0 top-0 h-2 bg-black/90 pointer-events-none z-20" />
          <div className="absolute inset-x-0 bottom-0 h-2 bg-black/90 pointer-events-none z-20" />
        </>
      )}

      {/* Minimal Corner Scene Badge (hidden during cut-ins for clean footer bar) */}
      {!showCutIn && (
        <div className="absolute bottom-3.5 left-4 z-50 pointer-events-none flex items-center gap-2.5 bg-[#060C18]/85 border-l-4 border-orange-500 px-3 py-1.5">
          <img src={FOURZE_EMBLEM_URL} alt="" className="w-6 h-6 object-contain hidden sm:block" />
          <div className="leading-tight">
            <div
              className="text-xs sm:text-sm font-black italic tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ROCKET DRILL KICK <span className="text-sky-300 font-normal not-italic text-[11px]">BASE STATES</span>
            </div>
            <div className="text-[10px] font-mono tracking-widest text-amber-200">
              {sceneBadge.code} · {sceneBadge.name}
            </div>
          </div>
        </div>
      )}

      {/* Top Audio Mute & Skip Controls (always crisp & clickable inside header bar) */}
      <div className="absolute top-2.5 right-3 z-[60] flex items-center gap-2">
        {allowAudio && (
          <button
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#060C18]/90 hover:bg-[#111E36] border border-sky-400/80 text-sky-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#060C18]/90 hover:bg-[#111E36] border border-orange-400/85 text-orange-100 text-xs font-mono font-bold cursor-pointer transition-colors"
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

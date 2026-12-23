import React, { useEffect, useRef } from 'react';

export type SingularityPhaseId =
  | 'CUT_IN'
  | 'CREATION'
  | 'COLLAPSE'
  | 'CONSUMPTION'
  | 'FINISH'
  | 'ENDING';

export interface SingularityTimelineSnapshot {
  phase: SingularityPhaseId;
  /** Total elapsed normalized progress 0..1 across the 6.2s cutscene */
  totalProgress: number;
  /** Normalized progress 0..1 inside the current phase */
  phaseProgress: number;
  /** Seconds elapsed (unscaled logical timeline, 0..6.2) */
  t: number;
}

export interface EvoltoSingularityCanvasProps {
  /** Ref holding live logical elapsed time (0..6.2s) updated by parent rAF loop */
  timeRef: React.MutableRefObject<number>;
  /** Total logical duration in seconds (default 6.2) */
  durationSec?: number;
  /** Normalized center X (0..1) of the active black hole in viewport coords */
  bhPosRef: React.MutableRefObject<{ x: number; y: number; radiusPx: number; strength: number }>;
}

interface OrbitParticle {
  angle: number;
  radiusNorm: number;
  speed: number;
  inwardSpeed: number;
  size: number;
  color: string;
  orbitRatio: number;
  isDebris: boolean;
}

interface BurstParticle {
  angle: number;
  speed: number;
  size: number;
  color: string;
  lifeOffset: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  color: string;
  width: number;
  ttl: number;
  maxTtl: number;
}

const ACCRETION_PALETTE = ['#FFFFFF', '#FDE68A', '#FB923C', '#F43F5E', '#E879F9', '#A855F7', '#7E22CE'];
const PIXEL_STEP = 2;

function snap(v: number): number {
  return Math.round(v / PIXEL_STEP) * PIXEL_STEP;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function createOrbitParticles(count: number): OrbitParticle[] {
  const arr: OrbitParticle[] = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const rnd = seed - Math.floor(seed);
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const rnd2 = seed2 - Math.floor(seed2);
    arr.push({
      angle: rnd * Math.PI * 2,
      radiusNorm: 1.05 + rnd2 * 2.9,
      speed: 1.4 + rnd * 2.8,
      inwardSpeed: 0.35 + rnd2 * 0.55,
      size: i % 5 === 0 ? 6 : i % 2 === 0 ? 4 : 2,
      color: ACCRETION_PALETTE[i % ACCRETION_PALETTE.length],
      orbitRatio: 0.32 + rnd * 0.14,
      isDebris: i % 7 === 0,
    });
  }
  return arr;
}

function createBurstParticles(count: number): BurstParticle[] {
  const arr: BurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.sin(i * 19.3) * 0.12;
    const speed = 180 + ((i * 73) % 420);
    arr.push({
      angle,
      speed,
      size: i % 4 === 0 ? 8 : i % 2 === 0 ? 6 : 4,
      color: ['#FFFFFF', '#FDE047', '#F43F5E', '#E879F9', '#A855F7'][i % 5],
      lifeOffset: (i % 6) * 0.02,
    });
  }
  return arr;
}

function spawnJaggedBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
  ttl: number
): LightningBolt {
  const segments = 7;
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const jitter = (Math.random() - 0.5) * Math.min(46, len * 0.24);
    pts.push({
      x: snap(x1 + dx * f + nx * jitter),
      y: snap(y1 + dy * f + ny * jitter),
    });
  }
  pts.push({ x: x2, y: y2 });
  return { points: pts, color, width, ttl, maxTtl: ttl };
}

/**
 * Pure 60fps Pixel-Art Canvas VFX layer for Evolto's SINGULARITY COLLAPSE ultimate.
 * Renders:
 *  - Gravitationally warped cosmic grid
 *  - Multi-layered tilted rotating accretion disk (back-half + photon rim + front-half)
 *  - Purple energy rings & arcane tick halo
 *  - Inward particle attraction stream (phases 2–4) & radial explosion burst (phase 5)
 *  - Procedural cosmic pixel lightning bolts
 *  - Pixel shockwave rings on Singularity implosion
 */
export const EvoltoSingularityCanvas: React.FC<EvoltoSingularityCanvasProps> = ({
  timeRef,
  durationSec = 6.2,
  bhPosRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const orbitParticles = createOrbitParticles(92);
    const burstParticles = createBurstParticles(64);
    const bolts: LightningBolt[] = [];

    let rotAngle = 0;
    let ringSpin = 0;
    let lastNow = performance.now();
    let boltCooldown = 0;
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      // Render at crisp pixel-friendly resolution (max DPR 1.5 for smooth 60fps)
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const drawGridWithDistortion = (
      w: number,
      h: number,
      bhX: number,
      bhY: number,
      warpStrength: number,
      bhR: number
    ) => {
      const step = Math.max(28, Math.round(Math.min(w, h) / 16));
      const r0 = Math.max(40, bhR * 1.45);
      const warpPt = (px: number, py: number) => {
        if (warpStrength <= 0.01) return { x: px, y: py };
        const dx = px - bhX;
        const dy = py - bhY;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq);
        if (dist < 2) return { x: px, y: py };
        // Strong inward lens bending near the event horizon
        const pull = (warpStrength * r0 * r0) / (distSq + r0 * r0 * 0.72);
        const factor = 1 - Math.min(0.62, pull * 0.65);
        return {
          x: bhX + dx * factor,
          y: bhY + dy * factor,
        };
      };

      ctx.save();
      ctx.strokeStyle = 'rgba(88, 66, 150, 0.28)';
      ctx.lineWidth = 1;

      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;

      // Vertical grid lines
      for (let c = 0; c <= cols; c++) {
        const x = c * step;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const p = warpPt(x, r * step);
          if (r === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      // Horizontal grid lines
      for (let r = 0; r <= rows; r++) {
        const y = r * step;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const p = warpPt(c * step, y);
          if (c === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawAccretionHalf = (
      cx: number,
      cy: number,
      bhR: number,
      tiltRad: number,
      backHalf: boolean,
      spin: number,
      intensity: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);

      const bandCount = 5;
      for (let b = bandCount - 1; b >= 0; b--) {
        const ratio = 1.15 + b * 0.34;
        const rx = bhR * ratio * 1.48;
        const ry = bhR * ratio * 0.42;
        const arcCount = 26;

        for (let i = 0; i < arcCount; i++) {
          const baseA = (i / arcCount) * Math.PI * 2 + spin * (1.5 - b * 0.16);
          const normA = ((baseA % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const isBack = normA >= Math.PI;
          if (isBack !== backHalf) continue;

          const x = Math.cos(normA) * rx;
          const y = Math.sin(normA) * ry;
          const wobble = Math.sin(normA * 4 + spin * 2.2) * (bhR * 0.06);
          const color =
            b === 0
              ? '#FFFFFF'
              : b === 1
                ? i % 2 === 0
                  ? '#FDE047'
                  : '#FB7185'
                : b === 2
                  ? i % 2 === 0
                    ? '#F43F5E'
                    : '#F97316'
                  : b === 3
                    ? '#E879F9'
                    : '#7E22CE';

          const segW = Math.max(4, Math.round(bhR * (0.24 - b * 0.02)));
          const segH = Math.max(3, Math.round(bhR * (0.11 - b * 0.012)));
          ctx.globalAlpha = Math.min(1, intensity * (0.95 - b * 0.13) * (backHalf ? 0.85 : 1));
          ctx.fillStyle = color;
          ctx.fillRect(snap(x - segW / 2), snap(y + wobble - segH / 2), segW, segH);
        }
      }
      ctx.restore();
    };

    const drawPixelShockwave = (
      cx: number,
      cy: number,
      radius: number,
      thickness: number,
      color: string,
      alpha: number
    ) => {
      if (alpha <= 0.01 || radius <= 2) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      const steps = Math.max(24, Math.min(72, Math.floor(radius * 0.45)));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = snap(cx + Math.cos(a) * radius);
        const y = snap(cy + Math.sin(a) * radius);
        ctx.fillRect(x - thickness / 2, y - thickness / 2, thickness, thickness);
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const t = Math.max(0, Math.min(durationSec, timeRef.current));
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;

      // Timeline markers (6.2s total):
      // 0.00 - 1.05: CUT_IN
      // 1.05 - 2.05: CREATION
      // 2.05 - 3.15: COLLAPSE
      // 3.15 - 4.35: CONSUMPTION
      // 4.35 - 5.40: FINISH
      // 5.40 - 6.20: ENDING
      const isCreation = t >= 1.05 && t < 2.05;
      const isCollapse = t >= 2.05 && t < 3.15;
      const isConsumption = t >= 3.15 && t < 4.35;
      const isFinish = t >= 4.35 && t < 5.4;
      const isEnding = t >= 5.4;

      // Smooth rotation speeds up dramatically into Collapse & Consumption
      const rotSpeed = isConsumption ? 5.6 : isCollapse ? 4.2 : isCreation ? 2.4 : isFinish ? 7.2 : 1.5;
      rotAngle += dt * rotSpeed;
      ringSpin += dt * (isCollapse || isConsumption ? 1.8 : 0.7);

      const { x: bhX, y: bhY, radiusPx: bhR, strength } = bhPosRef.current;

      // 1. Clear with deep cosmic void backdrop gradient
      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        Math.min(w, h) * 0.05,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      if (isFinish && t < 4.68) {
        bgGrad.addColorStop(0, '#4C1D95');
        bgGrad.addColorStop(0.5, '#1F0B2E');
        bgGrad.addColorStop(1, '#07040F');
      } else {
        bgGrad.addColorStop(0, '#1B1136');
        bgGrad.addColorStop(0.55, '#100A22');
        bgGrad.addColorStop(1, '#06030D');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Subtle pixel starfield
      ctx.save();
      for (let i = 0; i < 40; i++) {
        const sx = snap(((i * 97 + 13) % 100) * 0.01 * w);
        const sy = snap(((i * 61 + 19) % 100) * 0.01 * h);
        const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.5 + i * 1.3));
        ctx.globalAlpha = twinkle * (isFinish ? 0.95 : 0.55);
        ctx.fillStyle = i % 3 === 0 ? '#E879F9' : i % 3 === 1 ? '#FDE047' : '#FFFFFF';
        const st = i % 4 === 0 ? 4 : 2;
        ctx.fillRect(sx, sy, st, st);
      }
      ctx.restore();

      // 3. Gravitationally distorted pixel grid
      drawGridWithDistortion(w, h, bhX, bhY, strength * (isEnding ? 0.15 : 1), bhR);

      // 4. Phase 1–2 ambient purple energy halo pulses
      if (t < 2.2) {
        const pAlpha = isCreation ? 0.5 : 0.32 * easeOutCubic(t / 0.8);
        const haloR = (isCreation ? 110 : 140) + Math.sin(t * 6) * 10;
        drawPixelShockwave(
          isCreation ? bhX : w * 0.24,
          isCreation ? bhY : h * 0.45,
          haloR,
          4,
          '#A855F7',
          pAlpha
        );
      }

      // 5. Rotating Black Hole (phases CREATION -> CONSUMPTION -> implosion)
      const showBlackHole = !isEnding && bhR > 2 && (!isFinish || t < 4.58);
      if (showBlackHole) {
        let renderR = bhR;
        if (isFinish) {
          // Rapid implosion crunch right before white supernova!
          const impl = Math.max(0, Math.min(1, (t - 4.35) / 0.22));
          renderR = bhR * Math.max(0.08, 1 - easeInOutQuad(impl) * 0.94);
        }

        const tiltRad = isConsumption ? -0.32 : isCollapse ? -0.28 : -0.18;

        // Outer cosmic purple energy glow
        ctx.save();
        const glow = ctx.createRadialGradient(bhX, bhY, renderR * 0.4, bhX, bhY, renderR * 3.1);
        glow.addColorStop(0, 'rgba(244, 63, 94, 0.52)');
        glow.addColorStop(0.45, 'rgba(168, 85, 247, 0.28)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bhX, bhY, renderR * 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Purple energy ring & gravitational lensing distortion arc
        drawPixelShockwave(
          bhX,
          bhY,
          renderR * 1.95 + Math.sin(ringSpin * 4) * 4,
          4,
          '#C084FC',
          0.42 * strength
        );
        drawPixelShockwave(
          bhX,
          bhY,
          renderR * 1.48,
          2,
          '#F43F5E',
          0.55 * strength
        );

        // Rotating dashed purple rune ticks
        ctx.save();
        ctx.translate(bhX, bhY);
        ctx.rotate(ringSpin);
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const dist = renderR * 2.15;
          ctx.fillStyle = k % 2 === 0 ? '#E879F9' : '#FDA4AF';
          ctx.globalAlpha = 0.65 * strength;
          ctx.fillRect(snap(Math.cos(a) * dist - 3), snap(Math.sin(a) * dist - 3), 6, 4);
        }
        ctx.restore();

        // Back half of tilted pixel accretion disk
        drawAccretionHalf(bhX, bhY, renderR, tiltRad, true, rotAngle, Math.min(1, strength + 0.2));

        // Event Horizon pitch-black core with glowing photon ring
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(bhX, bhY, renderR + 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#E879F9';
        ctx.beginPath();
        ctx.arc(bhX, bhY, renderR + 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#030108';
        ctx.beginPath();
        ctx.arc(bhX, bhY, renderR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Front half of tilted pixel accretion disk sweeping across the event horizon!
        drawAccretionHalf(bhX, bhY, renderR, tiltRad, false, rotAngle, Math.min(1, strength + 0.25));

        // Particle attraction spiraling inward toward singularity!
        ctx.save();
        for (let i = 0; i < orbitParticles.length; i++) {
          const p = orbitParticles[i];
          const pullMult = isConsumption ? 2.1 : isCollapse ? 1.5 : 0.7;
          p.angle += dt * p.speed * pullMult;
          p.radiusNorm -= dt * p.inwardSpeed * pullMult;
          if (p.radiusNorm < 0.85) {
            p.radiusNorm = 2.6 + (i % 7) * 0.25;
          }
          const rx = renderR * p.radiusNorm * (isConsumption ? 1.35 : 1.15);
          const ry = rx * (isConsumption ? 0.52 : p.orbitRatio);
          const px = snap(bhX + Math.cos(p.angle) * rx);
          const py = snap(bhY + Math.sin(p.angle) * ry);
          ctx.globalAlpha = Math.max(0.15, Math.min(0.95, 1.3 - (p.radiusNorm - 0.85) * 0.32));
          ctx.fillStyle = p.isDebris ? '#C084FC' : p.color;
          ctx.fillRect(px, py, p.size, p.size);
        }
        ctx.restore();
      }

      // 6. Phase 5: Singularity Implosion Explosion & Radial Pixel Burst
      if (isFinish && t >= 4.54) {
        const expT = (t - 4.54) / 0.86;
        const p = Math.min(1, expT);
        const ep = easeOutCubic(p);

        // Multi-ring pixel shockwave blast
        drawPixelShockwave(bhX, bhY, ep * Math.max(w, h) * 0.58, 8, '#FFFFFF', Math.max(0, 1 - p * 1.1));
        drawPixelShockwave(bhX, bhY, ep * Math.max(w, h) * 0.44, 10, '#E879F9', Math.max(0, 0.95 - p * 0.95));
        drawPixelShockwave(bhX, bhY, ep * Math.max(w, h) * 0.31, 8, '#F43F5E', Math.max(0, 0.9 - p * 0.9));

        // Central bright pixel cross-flare
        if (p < 0.55) {
          const flareAlpha = 1 - p / 0.55;
          ctx.save();
          ctx.globalAlpha = flareAlpha;
          ctx.fillStyle = '#FFFFFF';
          const flW = w * 0.9 * (1 - p * 0.4);
          const flH = Math.max(4, Math.round(36 * flareAlpha));
          ctx.fillRect(snap(bhX - flW / 2), snap(bhY - flH / 2), snap(flW), flH);
          const vH = h * 0.9 * (1 - p * 0.4);
          ctx.fillRect(snap(bhX - flH / 2), snap(bhY - vH / 2), flH, snap(vH));
          ctx.restore();
        }

        // Flying outward pixel debris
        ctx.save();
        for (let i = 0; i < burstParticles.length; i++) {
          const bp = burstParticles[i];
          const localP = Math.max(0, Math.min(1, expT - bp.lifeOffset));
          if (localP <= 0) continue;
          const dist = easeOutCubic(localP) * bp.speed;
          const px = snap(bhX + Math.cos(bp.angle) * dist);
          const py = snap(bhY + Math.sin(bp.angle) * dist);
          ctx.globalAlpha = Math.max(0, 1 - localP * 1.05);
          ctx.fillStyle = bp.color;
          ctx.fillRect(px, py, bp.size, bp.size);
        }
        ctx.restore();
      }

      // 7. Procedural Cosmic Pixel Lightning Bolts
      boltCooldown -= dt;
      const shouldSpawnBolt =
        (isCreation && boltCooldown <= 0) ||
        (isCollapse && boltCooldown <= 0) ||
        (isConsumption && boltCooldown <= 0) ||
        (isFinish && t < 5.05 && boltCooldown <= 0);

      if (shouldSpawnBolt) {
        boltCooldown = isConsumption ? 0.065 : isFinish ? 0.05 : isCollapse ? 0.095 : 0.16;
        const angle = Math.random() * Math.PI * 2;
        const outerR = Math.max(90, bhR * (isFinish ? 4.2 : 2.9));
        const x1 = snap(bhX + Math.cos(angle) * Math.max(12, bhR * 0.95));
        const y1 = snap(bhY + Math.sin(angle) * Math.max(12, bhR * 0.95));
        const x2 = snap(bhX + Math.cos(angle + (Math.random() - 0.5) * 0.45) * outerR);
        const y2 = snap(bhY + Math.sin(angle + (Math.random() - 0.5) * 0.45) * outerR);
        const boltColor = ['#FFFFFF', '#E879F9', '#F43F5E', '#FDE047'][Math.floor(Math.random() * 4)];
        bolts.push(spawnJaggedBolt(x1, y1, x2, y2, boltColor, Math.random() > 0.5 ? 3 : 2, 0.14 + Math.random() * 0.09));
      }

      // Render & decay active bolts
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.ttl -= dt;
        if (b.ttl <= 0) {
          bolts.splice(i, 1);
          continue;
        }
        const a = Math.max(0, b.ttl / b.maxTtl);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        b.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        // Crisp white core highlight
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // 8. Ending Pose fading purple embers
      if (isEnding) {
        const endP = (t - 5.4) / 0.8;
        ctx.save();
        for (let i = 0; i < 24; i++) {
          const ex = snap(((i * 53 + 17) % 100) * 0.01 * w);
          const ey = snap(h - ((endP * 140 + i * 31) % h));
          ctx.globalAlpha = Math.max(0, (1 - endP) * 0.7);
          ctx.fillStyle = i % 2 === 0 ? '#E879F9' : '#FDA4AF';
          ctx.fillRect(ex, ey, 4, 4);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [timeRef, durationSec, bhPosRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full pixelated"
    />
  );
};

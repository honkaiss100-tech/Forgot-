import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  getWizardStrikeAssetBank,
  subscribeWizardStrikeAssets,
  WIZARD_EMBLEM_URL,
  WIZARD_FIN_FRAME,
  WIZARD_STD_FRAME,
  WizardAssetBank,
} from '../data/wizardStrikeAssets';
import { drawCharacterPixelFrame, drawEnemyPixelFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';
import { FALLBACK_CUTSCENE_ENEMY, UltimateTargetEnemy } from './CutsceneEffects';
import { SignatureRiderCutIn } from './SignatureRiderCutIn';
import { UltimateCutsceneProps } from './UltimateCutscene';

// Exact 8.6s cinematic timeline (scaled cleanly at 2x speed)
const TOTAL_DURATION_MS = 8600;
const STAGE_W = 640;
const STAGE_H = 360;

// 8 Phase Breakpoints (ms)
const P1_END = 1150; // Phase 01: Wizard Ring & Wizardriver Activation (0.00 - 1.15s)
const P2_END = 1850; // Phase 02: Signature Cut-In (1.15 - 1.85s, 0.70s!)
const P3_END = 3450; // Phase 03: Red Magical Circle Materialization (1.85 - 3.45s)
const P4_END = 4750; // Phase 04: Magical Portal Movement (3.45 - 4.75s)
const P5_IMPACT_MS = 5920; // Phase 05/06 -> Phase 07: Exact Strike Wizard Contact!
const P7_END = 6950; // Phase 07: Finishing Impact (5.92 - 6.95s)
const HITSTOP_MS = 120;

// World coordinates on asphalt/obsidian arena
const GROUND_Y = 248;
const WIZARD_START_X = 166;
const PORTAL_X = 278;
const PORTAL_Y = 186;
const ENEMY_X = 468;
const ENEMY_Y = 246;

export function getWizardUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(TOTAL_DURATION_MS * scale);
}

interface EchoImage {
  sheet: 'std' | 'fin';
  frameIdx: number;
  x: number;
  y: number;
  rot: number;
  age: number;
  maxAge: number;
  tone: 'red' | 'gold' | 'white';
}

interface MagicParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  layer: 'bg' | 'fg';
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  age: number;
  maxAge: number;
  color: string;
  lineW: number;
  flatY: number; // 1 = true circular ring, <1 = perspective ellipse
}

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

function getPhaseInfo(tMs: number): { code: string; name: string } {
  if (tMs < P1_END) return { code: 'PHASE 01', name: 'WIZARD RING ACTIVATION' };
  if (tMs < P2_END) return { code: 'PHASE 02', name: 'SIGNATURE CUT-IN' };
  if (tMs < P3_END) return { code: 'PHASE 03', name: 'MAGIC CIRCLE MATERIALIZE' };
  if (tMs < P4_END) return { code: 'PHASE 04', name: 'PORTAL TRANSITION' };
  if (tMs < P5_IMPACT_MS) return { code: 'PHASE 05', name: 'STRIKE WIZARD' };
  if (tMs < P7_END) return { code: 'PHASE 07', name: 'FLAME IMPACT' };
  return { code: 'PHASE 08', name: 'SHOWTIME RECOVERY' };
}

function buildEnemyCanvasPair(target: UltimateTargetEnemy): {
  idle: HTMLCanvasElement;
  damage: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  size: number;
} | null {
  if (typeof document === 'undefined') return null;
  const size = target.enemyDef?.isBoss ? 128 : 112;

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
    fCtx.fillStyle = '#FEF3C7';
    fCtx.fillRect(0, 0, size, size);
    fCtx.globalCompositeOperation = 'source-over';
  }
  return { idle, damage, flash, size };
}

export const WizardUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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
  const [phaseInfo, setPhaseInfo] = useState(() => getPhaseInfo(0));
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
    const assets: WizardAssetBank = getWizardStrikeAssetBank();
    const unsub = subscribeWizardStrikeAssets(() => {});
    let enemyPair = buildEnemyCanvasPair(resolvedTarget);

    const playCue = (kind: 'ultimate' | 'sparkle' | 'hit' | 'victory') => {
      if (!allowAudio || audioMutedRef.current || soundFx.getEffectiveVolume('ultimate') <= 0.001) {
        return;
      }
      if (kind === 'ultimate') soundFx.ultimate();
      else soundFx.cutsceneCue(kind);
    };

    const echoes: EchoImage[] = [];
    const particles: MagicParticle[] = [];
    const rings: ShockRing[] = [];

    const spawnBurst = (
      bx: number,
      by: number,
      count: number,
      minSpd: number,
      maxSpd: number,
      colors: string[],
      sizeMin = 3,
      sizeMax = 6,
      gravity = 90,
      layer: 'bg' | 'fg' = 'fg'
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = lerp(minSpd, maxSpd, Math.random());
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: Math.round(lerp(sizeMin, sizeMax, Math.random())),
          color: colors[i % colors.length],
          life: 0,
          maxLife: lerp(260, 620, Math.random()),
          gravity,
          layer,
        });
      }
    };

    // Audio cue guards (each cue fires ONCE per timeline!)
    let ringCue = false;
    let cutinCue = false;
    let circleCue = false;
    let portalCue = false;
    let kickLaunchCue = false;
    let impactFired = false;
    let recoveryCue = false;

    let timelineMs = 0;
    let hitStopLeftMs = 0;
    let shakePower = 0;
    let flashAlpha = 0;
    let enemyRecoilX = 0;
    let enemyFlashLeftMs = 0;
    let lastEchoMs = -100;
    let lastEmberMs = -100;
    let lastPhaseKey = '';
    let cutinVisible = false;
    let shakingNow = false;
    let lastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const resize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = c.getBoundingClientRect();
      const tw = Math.max(320, Math.round(rect.width * dpr));
      const th = Math.max(180, Math.round(rect.height * dpr));
      if (c.width !== tw || c.height !== th) {
        c.width = tw;
        c.height = th;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // ------------------------------------------------------------------
    // Layer 1 & 2: Background & Battle Arena (Gothic Twilight Sanctuary)
    // ------------------------------------------------------------------
    const drawBackgroundAndArena = (
      ctx: CanvasRenderingContext2D,
      tMs: number,
      camX: number,
      pitch: number
    ) => {
      const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      sky.addColorStop(0, '#070916');
      sky.addColorStop(0.45, '#190C1C');
      sky.addColorStop(0.68, '#2C0F14');
      sky.addColorStop(1, '#0C0E18');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Subtle distant cathedral spires & arches (parallax!)
      const horizonY = Math.round(166 + pitch * 24);
      const pxShift = Math.round(-(camX - 320) * 0.22);
      ctx.fillStyle = '#120C1E';
      for (let i = -2; i < 16; i++) {
        const bx = pxShift + i * 52;
        const bh = 28 + ((i * 29) & 31);
        ctx.fillRect(bx, horizonY - bh, 42, bh + 12);
        // Pointed gothic turret cap
        ctx.fillRect(bx + 14, horizonY - bh - 12, 14, 12);
        ctx.fillRect(bx + 19, horizonY - bh - 20, 4, 8);
        // Warm distant stained-glass glint
        if (i % 3 === 0) {
          ctx.fillStyle = '#7F1D1D';
          ctx.fillRect(bx + 17, horizonY - bh + 8, 8, 12);
          ctx.fillStyle = '#120C1E';
        }
      }

      // Crimson-amber horizon band
      ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
      ctx.fillRect(0, horizonY - 8, STAGE_W, 14);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(0, horizonY, STAGE_W, 2);

      // Battle arena stone floor
      const floor = ctx.createLinearGradient(0, horizonY, 0, STAGE_H);
      floor.addColorStop(0, '#141320');
      floor.addColorStop(0.55, '#1D1824');
      floor.addColorStop(1, '#0D0B14');
      ctx.fillStyle = floor;
      ctx.fillRect(0, horizonY + 2, STAGE_W, STAGE_H - horizonY);

      // Crisp perspective floor grid (subtle red-gold rune floor accents)
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      for (let r = 1; r <= 7; r++) {
        const frac = r / 7;
        const gy = Math.round(horizonY + Math.pow(frac, 1.5) * (STAGE_H - horizonY + 18));
        ctx.fillRect(0, gy, STAGE_W, 1);
      }

      // Radial ember glow centered beneath active magic circle / action
      const glowPulse = 0.16 + Math.sin(tMs * 0.008) * 0.04;
      const g = ctx.createRadialGradient(STAGE_W / 2, STAGE_H * 0.65, 10, STAGE_W / 2, STAGE_H * 0.65, 240);
      g.addColorStop(0, `rgba(239, 68, 68, ${glowPulse})`);
      g.addColorStop(0.55, `rgba(245, 158, 11, ${glowPulse * 0.35})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, horizonY, STAGE_W, STAGE_H - horizonY);
    };

    // ------------------------------------------------------------------
    // Layer 4: World-Space Red Flame Style Magical Circle (Exact Proportions!)
    // ------------------------------------------------------------------
    const drawMagicalCircle = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      frameIdx: number,
      rotRad: number,
      alpha: number,
      perspectiveScaleX = 1.0,
      perspectiveScaleY = 1.0
    ) => {
      if (alpha <= 0.01) return;
      const clampedIdx = Math.max(0, Math.min(15, Math.floor(frameIdx)));
      const img = assets.circle[clampedIdx];
      if (!img) return;
      const size = Math.round(radius * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.scale(perspectiveScaleX, perspectiveScaleY);
      ctx.rotate(rotRad);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(-size / 2), Math.round(-size / 2), size, size);
      ctx.restore();
    };

    // ------------------------------------------------------------------
    // Layer 6: Wizard Character Sprite (Single Rider, Crisp Nearest-Neighbor)
    // ------------------------------------------------------------------
    const drawWizardSprite = (
      ctx: CanvasRenderingContext2D,
      sheet: 'std' | 'fin',
      frameIdx: number,
      x: number,
      y: number,
      rot = 0,
      scaleMul = 1,
      alpha = 1,
      tint: 'none' | 'red' | 'gold' | 'white' = 'none'
    ) => {
      const bankList = sheet === 'std' ? assets.standard : assets.finisher;
      const entry = bankList[frameIdx] || assets.standard[0];
      if (!entry) return;
      const src =
        tint === 'red'
          ? entry.tintRed
          : tint === 'gold'
            ? entry.tintGold
            : tint === 'white'
              ? entry.tintWhite
              : entry.normal;
      const dw = Math.round(entry.width * scaleMul);
      const dh = Math.round(entry.height * scaleMul);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(x), Math.round(y - dh * 0.5));
      if (rot !== 0) ctx.rotate(rot);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, Math.round(-dw / 2), Math.round(-dh / 2), dw, dh);
      ctx.restore();
    };

    const drawPixelShockImpact = (ctx: CanvasRenderingContext2D, p: number) => {
      if (p <= 0 || p >= 1) return;
      const ex = ENEMY_X - 6;
      const ey = ENEMY_Y - 46;
      const fade = 1 - easeInCubic(p);
      const span = Math.round(lerp(18, 108, easeOutCubic(p)));

      ctx.save();
      ctx.globalAlpha = fade;

      // Crisp stepped crimson/orange/gold diamond starburst (NO blurry fire!)
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(ex - span, ey - 10, span * 2, 20);
      ctx.fillRect(ex - 10, ey - span, 20, span * 2);

      const d = Math.round(span * 0.72);
      ctx.fillStyle = '#F97316';
      for (let i = -d; i <= d; i += 10) {
        ctx.fillRect(ex + i - 6, ey + i - 6, 12, 12);
        ctx.fillRect(ex + i - 6, ey - i - 6, 12, 12);
      }

      const core = Math.round(lerp(30, 8, p));
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(ex - core, ey - core, core * 2, core * 2);
      ctx.fillStyle = '#FFFFFF';
      const inner = Math.round(core * 0.55);
      ctx.fillRect(ex - inner, ey - inner, inner * 2, inner * 2);

      // Radial geometric pixel diamond fragments
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + 0.15;
        const dist = lerp(24, 152, easeOutCubic(p));
        const px = Math.round(ex + Math.cos(ang) * dist);
        const py = Math.round(ey + Math.sin(ang) * dist * 0.85);
        ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : i % 2 === 0 ? '#EF4444' : '#F97316';
        ctx.fillRect(px - 5, py - 5, 10, 10);
      }
      ctx.restore();
    };

    const computeWizardPose = (tMs: number) => {
      // Phase 01: Raise left hand showing Wizard Ring -> Wizardriver activation!
      if (tMs < P1_END) {
        if (tMs < 280) {
          return { sheet: 'std' as const, frame: WIZARD_STD_FRAME.STANCE, x: WIZARD_START_X, y: GROUND_Y, rot: 0, alpha: 1, echo: null as 'red' | 'gold' | null, groundY: GROUND_Y };
        }
        if (tMs < 780) {
          return { sheet: 'std' as const, frame: WIZARD_STD_FRAME.RING_ACTIVATE, x: WIZARD_START_X, y: GROUND_Y, rot: 0, alpha: 1, echo: null, groundY: GROUND_Y };
        }
        return { sheet: 'fin' as const, frame: WIZARD_FIN_FRAME.DRIVER_ACTIVATE, x: WIZARD_START_X, y: GROUND_Y, rot: 0, alpha: 1, echo: null, groundY: GROUND_Y };
      }

      // Phase 02: Cut-in (Wizard holds summoning stance behind overlay)
      if (tMs < P2_END) {
        return { sheet: 'fin' as const, frame: WIZARD_FIN_FRAME.SUMMON_CIRCLE, x: WIZARD_START_X, y: GROUND_Y, rot: 0, alpha: 1, echo: null, groundY: GROUND_Y };
      }

      // Phase 03: Summon Red Magical Circle in front of Wizard
      if (tMs < P3_END) {
        return {
          sheet: 'fin' as const,
          frame: tMs < P2_END + 900 ? WIZARD_FIN_FRAME.SUMMON_CIRCLE : WIZARD_FIN_FRAME.CROUCH_PUSH,
          x: WIZARD_START_X,
          y: GROUND_Y,
          rot: 0,
          alpha: 1,
          echo: null,
          groundY: GROUND_Y,
        };
      }

      // Phase 04: Approach & Pass VISIBLY Through Magical Circle Portal!
      if (tMs < P4_END) {
        const u = (tMs - P3_END) / (P4_END - P3_END);
        if (u < 0.34) {
          // Sprint/dash up to portal entrance
          const k = easeInOutQuad(u / 0.34);
          return {
            sheet: 'fin' as const,
            frame: u < 0.16 ? WIZARD_FIN_FRAME.DASH_LAUNCH : WIZARD_FIN_FRAME.LEAP_RISE_1,
            x: lerp(WIZARD_START_X, PORTAL_X - 18, k),
            y: lerp(GROUND_Y, 214, k),
            rot: 0.04,
            alpha: 1,
            echo: 'red' as const,
            groundY: GROUND_Y,
          };
        }
        if (u < 0.62) {
          // Passes directly INTO the blazing portal plane (brief pixel energy fade, NO teleport!)
          const k = (u - 0.34) / 0.28;
          return {
            sheet: 'fin' as const,
            frame: WIZARD_FIN_FRAME.LEAP_RISE_2,
            x: lerp(PORTAL_X - 18, PORTAL_X + 18, k),
            y: lerp(214, 178, k),
            rot: 0.08,
            alpha: k < 0.5 ? lerp(1, 0.32, k * 2) : lerp(0.32, 1, (k - 0.5) * 2),
            echo: 'gold' as const,
            groundY: GROUND_Y,
          };
        }
        // Emerges gracefully out the far side of the portal with blazing crimson boots!
        const k = easeOutCubic((u - 0.62) / 0.38);
        return {
          sheet: 'fin' as const,
          frame: k < 0.5 ? WIZARD_FIN_FRAME.BLAZING_BOOTS : WIZARD_FIN_FRAME.AIR_COIL_1,
          x: lerp(PORTAL_X + 18, 326, k),
          y: lerp(178, 152, k),
          rot: 0.08,
          alpha: 1,
          echo: 'red' as const,
          groundY: GROUND_Y,
        };
      }

      // Phase 05/06: Signature Strike Wizard Flying Flame Kick!
      if (tMs < P5_IMPACT_MS) {
        const u = (tMs - P4_END) / (P5_IMPACT_MS - P4_END);
        if (u < 0.26) {
          return {
            sheet: 'fin' as const,
            frame: WIZARD_FIN_FRAME.AIR_COIL_2,
            x: lerp(326, 314, u / 0.26),
            y: lerp(152, 140, u / 0.26),
            rot: -0.05,
            alpha: 1,
            echo: 'gold' as const,
            groundY: GROUND_Y,
          };
        }
        if (u < 0.48) {
          return {
            sheet: 'fin' as const,
            frame: WIZARD_FIN_FRAME.KICK_CHAMBER,
            x: lerp(314, 342, (u - 0.26) / 0.22),
            y: lerp(140, 160, (u - 0.26) / 0.22),
            rot: 0.1,
            alpha: 1,
            echo: 'red' as const,
            groundY: GROUND_Y,
          };
        }
        // Full blazing Strike Wizard kick streak directly into Enemy!
        const k = easeInCubic((u - 0.48) / 0.52);
        return {
          sheet: 'fin' as const,
          frame: k < 0.35 ? WIZARD_FIN_FRAME.KICK_EXTEND : WIZARD_FIN_FRAME.STRIKE_WIZARD,
          x: lerp(342, ENEMY_X - 38, k),
          y: lerp(160, ENEMY_Y - 12, k),
          rot: 0.14,
          alpha: 1,
          echo: k > 0.4 ? ('gold' as const) : ('red' as const),
          groundY: GROUND_Y,
        };
      }

      // Phase 07: Impact hold / brief follow-through recoil
      if (tMs < P7_END) {
        const u = (tMs - P5_IMPACT_MS) / (P7_END - P5_IMPACT_MS);
        const k = easeOutCubic(u);
        return {
          sheet: 'fin' as const,
          frame: u < 0.42 ? WIZARD_FIN_FRAME.STRIKE_WIZARD : WIZARD_FIN_FRAME.FOLLOW_THROUGH,
          x: lerp(ENEMY_X - 38, 356, k),
          y: lerp(ENEMY_Y - 12, GROUND_Y, k) - Math.sin(u * Math.PI) * 34,
          rot: lerp(0.12, 0, k),
          alpha: 1,
          echo: u < 0.35 ? ('red' as const) : null,
          groundY: GROUND_Y,
        };
      }

      // Phase 08: Knee-slide landing -> Showtime recovery -> Victory Wave!
      const u = (tMs - P7_END) / (TOTAL_DURATION_MS - P7_END);
      if (u < 0.28) {
        return {
          sheet: 'fin' as const,
          frame: WIZARD_FIN_FRAME.LANDING_SLIDE,
          x: lerp(356, 332, easeOutCubic(u / 0.28)),
          y: GROUND_Y,
          rot: 0,
          alpha: 1,
          echo: null,
          groundY: GROUND_Y,
        };
      }
      if (u < 0.62) {
        return {
          sheet: 'fin' as const,
          frame: WIZARD_FIN_FRAME.VICTORY,
          x: 332,
          y: GROUND_Y,
          rot: 0,
          alpha: 1,
          echo: null,
          groundY: GROUND_Y,
        };
      }
      return {
        sheet: 'std' as const,
        frame: WIZARD_STD_FRAME.VICTORY_WAVE,
        x: 332,
        y: GROUND_Y,
        rot: 0,
        alpha: 1,
        echo: null,
        groundY: GROUND_Y,
      };
    };

    const computeCamera = (tMs: number) => {
      if (tMs < P1_END) {
        // Medium 3/4 -> tight push toward left-hand Wizard Ring & Wizardriver -> pull back
        if (tMs < 760) {
          const k = easeInOutQuad(tMs / 760);
          return { x: lerp(212, WIZARD_START_X + 18, k), y: lerp(210, 198, k), zoom: lerp(1.22, 1.88, k), pitch: -0.06 };
        }
        const k = easeInOutQuad((tMs - 760) / (P1_END - 760));
        return { x: lerp(WIZARD_START_X + 18, 224, k), y: lerp(198, 208, k), zoom: lerp(1.88, 1.24, k), pitch: 0.0 };
      }
      if (tMs < P2_END) {
        return { x: 254, y: 204, zoom: 1.12, pitch: 0.08 };
      }
      if (tMs < P3_END) {
        // Elevated 3/4 pull-back revealing ENTIRE red magical circle, then lowering!
        const u = (tMs - P2_END) / (P3_END - P2_END);
        if (u < 0.72) {
          const k = easeOutCubic(u / 0.72);
          return { x: lerp(266, 290, k), y: lerp(200, 194, k), zoom: lerp(1.18, 0.94, k), pitch: lerp(0.18, 0.34, k) };
        }
        const k = easeInOutQuad((u - 0.72) / 0.28);
        return { x: lerp(290, 276, k), y: lerp(194, 204, k), zoom: lerp(0.94, 1.08, k), pitch: lerp(0.34, -0.06, k) };
      }
      if (tMs < P4_END) {
        // Three-quarter portal tracking behind/through magical circle
        const u = (tMs - P3_END) / (P4_END - P3_END);
        return { x: lerp(262, 316, easeInOutQuad(u)), y: lerp(200, 192, u), zoom: lerp(1.16, 1.24, Math.sin(u * Math.PI)), pitch: 0.06 };
      }
      if (tMs < P5_IMPACT_MS) {
        // Dramatic low-angle tracking shot highlighting blazing kicking foot!
        const u = (tMs - P4_END) / (P5_IMPACT_MS - P4_END);
        return { x: lerp(318, 412, easeInCubic(u)), y: lerp(192, 204, u), zoom: lerp(1.12, 1.38, easeInQuadLocal(u)), pitch: lerp(-0.12, -0.26, u) };
      }
      if (tMs < P7_END) {
        // Tight Impact Shot pulling slightly back
        const u = (tMs - P5_IMPACT_MS) / (P7_END - P5_IMPACT_MS);
        return { x: lerp(420, 386, easeOutCubic(u)), y: lerp(204, 208, u), zoom: lerp(1.42, 1.12, easeOutCubic(u)), pitch: lerp(-0.22, -0.02, u) };
      }
      // Smooth Final Wide Shot recovery
      const u = (tMs - P7_END) / (TOTAL_DURATION_MS - P7_END);
      return { x: lerp(386, 336, easeOutCubic(u)), y: lerp(208, 212, u), zoom: lerp(1.12, 1.02, easeOutCubic(u)), pitch: 0.0 };
    };

    const easeInQuadLocal = (v: number) => {
      const u = clamp01(v);
      return u * u;
    };

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rawDt = Math.max(0, Math.min(60, now - lastPerf));
      lastPerf = now;
      const dt = rawDt * playbackRate;

      if (hitStopLeftMs > 0) {
        hitStopLeftMs = Math.max(0, hitStopLeftMs - dt);
      } else {
        timelineMs += dt;
      }

      if (timelineMs >= TOTAL_DURATION_MS) {
        finishOnce();
        return;
      }

      if (!enemyPair) {
        enemyPair = buildEnemyCanvasPair(resolvedTarget);
      }

      // Sync phase label & signature cut-in overlay
      const pInfo = getPhaseInfo(timelineMs);
      if (pInfo.code !== lastPhaseKey) {
        lastPhaseKey = pInfo.code;
        setPhaseInfo(pInfo);
      }

      const showNow = timelineMs >= P1_END && timelineMs <= P2_END;
      if (showNow !== cutinVisible) {
        cutinVisible = showNow;
        setShowCutIn(showNow);
      }

      // Single-shot audio & VFX cues
      if (!ringCue && timelineMs >= 260) {
        ringCue = true;
        playCue('sparkle');
        rings.push({ x: WIZARD_START_X + 18, y: GROUND_Y - 52, r: 6, maxR: 52, age: 0, maxAge: 460, color: '#EF4444', lineW: 3, flatY: 1 });
        spawnBurst(WIZARD_START_X + 18, GROUND_Y - 52, 12, 32, 86, ['#FEF08A', '#EF4444', '#F97316'], 3, 5, -20);
      }
      if (!cutinCue && timelineMs >= P1_END) {
        cutinCue = true;
        playCue('sparkle');
      }
      if (!circleCue && timelineMs >= P2_END) {
        circleCue = true;
        playCue('ultimate');
      }
      if (!portalCue && timelineMs >= P3_END + 350) {
        portalCue = true;
        playCue('sparkle');
        rings.push({ x: PORTAL_X, y: PORTAL_Y, r: 12, maxR: 112, age: 0, maxAge: 440, color: '#FDE047', lineW: 4, flatY: 1 });
      }
      if (!kickLaunchCue && timelineMs >= P4_END + 420) {
        kickLaunchCue = true;
        playCue('hit');
      }
      if (!impactFired && timelineMs >= P5_IMPACT_MS) {
        impactFired = true;
        playCue('ultimate');
        hitStopLeftMs = HITSTOP_MS;
        shakePower = 14;
        flashAlpha = 0.68;
        enemyRecoilX = 28;
        enemyFlashLeftMs = 320;
        rings.push({ x: ENEMY_X - 4, y: ENEMY_Y - 46, r: 14, maxR: 168, age: 0, maxAge: 560, color: '#FEF08A', lineW: 6, flatY: 1 });
        rings.push({ x: ENEMY_X - 4, y: ENEMY_Y, r: 22, maxR: 210, age: 0, maxAge: 620, color: '#EF4444', lineW: 6, flatY: 0.36 });
        spawnBurst(ENEMY_X - 4, ENEMY_Y - 46, 28, 90, 290, ['#FEF08A', '#F97316', '#EF4444', '#FFFFFF'], 4, 8, 120);
      }
      if (!recoveryCue && timelineMs >= P7_END + 520) {
        recoveryCue = true;
        playCue('victory');
      }

      const pose = computeWizardPose(timelineMs);
      const cam = computeCamera(timelineMs);

      if (hitStopLeftMs <= 0) {
        if (pose.echo && timelineMs - lastEchoMs > 46) {
          lastEchoMs = timelineMs;
          echoes.push({
            sheet: pose.sheet,
            frameIdx: pose.frame,
            x: pose.x,
            y: pose.y,
            rot: pose.rot,
            age: 0,
            maxAge: 230,
            tone: pose.echo,
          });
          if (echoes.length > 6) echoes.shift();
        }
        // Subtle ambient crimson/gold pixel embers around circle & kicking foot
        if (timelineMs - lastEmberMs > 68) {
          lastEmberMs = timelineMs;
          const emitX = timelineMs >= P4_END && timelineMs < P5_IMPACT_MS ? pose.x + 28 : timelineMs >= P2_END && timelineMs < P4_END ? PORTAL_X + (Math.random() - 0.5) * 90 : WIZARD_START_X + 16;
          const emitY = timelineMs >= P4_END && timelineMs < P5_IMPACT_MS ? pose.y - 20 : timelineMs >= P2_END && timelineMs < P4_END ? PORTAL_Y + (Math.random() - 0.5) * 90 : GROUND_Y - 46;
          particles.push({
            x: emitX,
            y: emitY,
            vx: (Math.random() - 0.5) * 44,
            vy: -lerp(24, 68, Math.random()),
            size: Math.random() > 0.5 ? 4 : 3,
            color: Math.random() > 0.4 ? '#F97316' : '#FEF08A',
            life: 0,
            maxLife: lerp(280, 560, Math.random()),
            gravity: -16,
            layer: Math.random() > 0.5 ? 'fg' : 'bg',
          });
        }
        // Landing dust puffs
        if (timelineMs >= P7_END && timelineMs < P7_END + 420 && Math.random() < 0.45) {
          particles.push({
            x: pose.x - 16 + (Math.random() - 0.5) * 20,
            y: GROUND_Y - 4,
            vx: -lerp(18, 56, Math.random()),
            vy: -lerp(12, 34, Math.random()),
            size: 5,
            color: '#CBD5E1',
            life: 0,
            maxLife: 360,
            gravity: -8,
            layer: 'fg',
          });
        }

        for (let i = echoes.length - 1; i >= 0; i--) {
          echoes[i].age += dt;
          if (echoes[i].age >= echoes[i].maxAge) echoes.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          const s = dt / 1000;
          p.x += p.vx * s;
          p.y += p.vy * s;
          p.vy += p.gravity * s;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }
        for (let i = rings.length - 1; i >= 0; i--) {
          rings[i].age += dt;
          if (rings[i].age >= rings[i].maxAge) rings.splice(i, 1);
        }
      }

      enemyRecoilX *= Math.pow(0.08, rawDt / 160);
      enemyFlashLeftMs = Math.max(0, enemyFlashLeftMs - rawDt);
      shakePower = Math.max(0, shakePower - rawDt * 0.045);
      flashAlpha = Math.max(0, flashAlpha - rawDt * 0.0028);

      const shakeFlag = shakePower > 1.5;
      if (shakeFlag !== shakingNow) {
        shakingNow = shakeFlag;
        setIsShaking(shakeFlag);
      }

      const sx = shakePower > 0.2 ? (Math.random() - 0.5) * shakePower * 2 : 0;
      const sy = shakePower > 0.2 ? (Math.random() - 0.5) * shakePower * 1.4 : 0;

      // Render layered Hybrid Canvas frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const cw = canvas.width;
        const ch = canvas.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, cw, ch);

        const fitScale = Math.min(cw / STAGE_W, ch / STAGE_H);
        const coverScale = Math.max(cw / STAGE_W, ch / STAGE_H) * 0.96;
        const stageScale = Math.min(coverScale, fitScale * 1.18);

        ctx.save();
        ctx.translate(cw / 2 + sx * stageScale, ch / 2 + sy * stageScale);
        ctx.scale(stageScale, stageScale);
        ctx.translate(-STAGE_W / 2, -STAGE_H / 2);

        // Layer 1 & 2: Background & Arena
        drawBackgroundAndArena(ctx, timelineMs, cam.x, cam.pitch);

        // World camera transform
        ctx.save();
        ctx.translate(STAGE_W / 2, STAGE_H * 0.58);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.x, -cam.y);

        // Layer 3: Ground / Background Magical Circle (strict circular proportions!)
        if (timelineMs >= P2_END && timelineMs < P7_END + 650) {
          let cirIdx = 0;
          let cirAlpha = 1;
          let cirRadius = 78;
          let cirX = PORTAL_X;
          let cirY = PORTAL_Y;
          let perspX = 1.0;

          if (timelineMs < P3_END) {
            const u = (timelineMs - P2_END) / (P3_END - P2_END);
            cirIdx = Math.min(8, Math.floor(u * 9));
            cirRadius = lerp(52, 82, easeOutCubic(u));
            perspX = lerp(0.92, 0.72, u); // subtle 3/4 vertical portal angle
          } else if (timelineMs < P4_END) {
            const u = (timelineMs - P3_END) / (P4_END - P3_END);
            cirIdx = 8 + (Math.floor(u * 6) % 4); // frames 8..11 blazing portal!
            cirRadius = 84 + Math.sin(timelineMs * 0.02) * 3;
            perspX = 0.62;
          } else if (timelineMs < P5_IMPACT_MS) {
            cirIdx = 11;
            cirRadius = 84;
            cirAlpha = lerp(1, 0.45, (timelineMs - P4_END) / (P5_IMPACT_MS - P4_END));
            perspX = 0.58;
          } else {
            // At impact: starburst peak circle[12] -> shattering circle[13..15]!
            const u = clamp01((timelineMs - P5_IMPACT_MS) / (P7_END + 650 - P5_IMPACT_MS));
            cirIdx = Math.min(15, 12 + Math.floor(u * 4));
            cirX = ENEMY_X - 4;
            cirY = ENEMY_Y - 46;
            cirRadius = lerp(92, 134, easeOutCubic(u));
            cirAlpha = 1 - easeInCubic(u);
            perspX = 1.0;
          }

          drawMagicalCircle(
            ctx,
            cirX,
            cirY,
            cirRadius,
            cirIdx,
            timelineMs * 0.0018,
            cirAlpha,
            perspX,
            1.0
          );
        }

        // Background particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.layer !== 'bg') continue;
          ctx.save();
          ctx.globalAlpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
          ctx.restore();
        }

        // Layer 4: Target Enemy
        {
          const ex = Math.round(ENEMY_X + enemyRecoilX);
          const defeatedFade =
            timelineMs >= P5_IMPACT_MS + 600
              ? Math.max(0.22, 1 - (timelineMs - (P5_IMPACT_MS + 600)) / 950)
              : 1;
          ctx.save();
          ctx.globalAlpha = defeatedFade;
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(ex, ENEMY_Y + 2, 34, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          if (enemyPair) {
            const img = enemyFlashLeftMs > 0 ? enemyPair.damage : enemyPair.idle;
            const s = enemyPair.size;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, Math.round(ex - s / 2), Math.round(ENEMY_Y - s + 8), s, s);
            if (enemyFlashLeftMs > 0 && Math.floor(timelineMs / 35) % 2 === 0) {
              ctx.globalAlpha = 0.65;
              ctx.drawImage(enemyPair.flash, Math.round(ex - s / 2), Math.round(ENEMY_Y - s + 8), s, s);
            }
          }
          ctx.restore();
        }

        // Layer 5 & 6: Wizard Ground Shadow, Temporary Echoes, and Single Active Wizard
        {
          const alt = Math.max(0, pose.groundY - pose.y);
          const shScale = Math.max(0.38, 1 - alt / 160);
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath();
          ctx.ellipse(pose.x, pose.groundY + 2, 24 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Temporary echo afterimages (never solid duplicate Wizards!)
          for (let i = 0; i < echoes.length; i++) {
            const e = echoes[i];
            const ratio = 1 - e.age / e.maxAge;
            drawWizardSprite(ctx, e.sheet, e.frameIdx, e.x, e.y, e.rot, 1.0, ratio * 0.42, e.tone);
          }

          // Phase 01 small golden-red ring pulse around Wizard's raised left hand
          if (timelineMs >= 280 && timelineMs < 960) {
            const pulse = ((timelineMs - 280) % 260) / 260;
            ctx.save();
            ctx.globalAlpha = (1 - pulse) * 0.9;
            ctx.strokeStyle = pulse < 0.5 ? '#FEF08A' : '#EF4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(pose.x + 18, pose.y - 54, 6 + pulse * 26, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          drawWizardSprite(ctx, pose.sheet, pose.frame, pose.x, pose.y, pose.rot, 1.0, pose.alpha, 'none');

          // Kick flame streak behind boot (never covers helmet or body!)
          if (timelineMs >= P4_END + 350 && timelineMs < P5_IMPACT_MS + 140) {
            ctx.save();
            ctx.fillStyle = '#EF4444';
            ctx.globalAlpha = 0.72;
            for (let i = 0; i < 4; i++) {
              ctx.fillRect(
                Math.round(pose.x - 16 - i * 16),
                Math.round(pose.y - 26 + i * 2),
                14,
                i === 0 ? 8 : 5
              );
            }
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(Math.round(pose.x + 22), Math.round(pose.y - 24), 16, 6);
            ctx.restore();
          }
        }

        // Layer 7: Expanding Circular Magical Shockwave Rings
        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          const p = clamp01(r.age / r.maxAge);
          const curR = lerp(r.r, r.maxR, easeOutCubic(p));
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.92;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lineW * (1 - p * 0.5);
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, curR, curR * r.flatY, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Layer 8: Pixel Impact Starburst
        if (timelineMs >= P5_IMPACT_MS && timelineMs < P5_IMPACT_MS + 660) {
          drawPixelShockImpact(ctx, (timelineMs - P5_IMPACT_MS) / 660);
        }

        // Layer 9: Foreground Particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.layer !== 'fg') continue;
          ctx.save();
          ctx.globalAlpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
          ctx.restore();
        }

        ctx.restore(); // end camera transform

        // Controlled Impact Flash
        if (flashAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = flashAlpha;
          ctx.fillStyle = flashAlpha > 0.4 ? '#FEF08A' : '#EF4444';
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
      aria-label="Kamen Rider Wizard Flame Style Strike Wizard"
      className={`fixed inset-0 z-[9999] overflow-hidden select-none bg-[#070916] ${
        isShaking ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Hybrid Crisp Pixel-Art Canvas Stage (Layers 1 - 8) */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Layer 9: Full-Bleed Signature Diagonal Split Cut-In (Phase 02: 1.15 - 1.85s) */}
      {showCutIn && (
        <SignatureRiderCutIn
          riderLabel="KAMEN RIDER WIZARD"
          styleLabel="FLAME STYLE"
          finisherTitle="STRIKE WIZARD!"
          headerTagline="PLEASE! · SHOWTIME"
          beltTagline="STRIKE · PLEASE"
          portraitUrl="/assets/wizard/cutin_face.png"
          beltUrl="/assets/wizard/cutin_belt.png"
          emblemUrl={WIZARD_EMBLEM_URL}
          accentPrimary="#DC2626"
          accentSecondary="#F97316"
          borderColor="#FACC15"
          upperPanelGradient="linear-gradient(135deg, #6B0B1B 0%, #2A0A1B 52%, #0F172A 100%)"
          lowerPanelGradient="linear-gradient(315deg, #451A03 0%, #240B18 48%, #7F1D1D 100%)"
          ribbonGradient="linear-gradient(90deg, #B91C1C 0%, #EF4444 26%, #F97316 52%, #FEF08A 72%, #B91C1C 100%)"
          bgDark="#05040A"
        />
      )}

      {/* Cinema Letterbox Framing (shown outside cut-in; cut-in provides full header/footer bars) */}
      {!showCutIn && (
        <>
          <div className="absolute inset-x-0 top-0 h-2 bg-black/90 pointer-events-none z-20" />
          <div className="absolute inset-x-0 bottom-0 h-2 bg-black/90 pointer-events-none z-20" />
        </>
      )}

      {/* Layer 10: Minimal Corner Phase Badge (Hidden during Cut-In for clean footer bar) */}
      {!showCutIn && (
        <div className="absolute bottom-3.5 left-4 z-50 pointer-events-none flex items-center gap-2.5 bg-[#090A12]/80 border-l-4 border-amber-500 px-3 py-1.5">
          <img src={WIZARD_EMBLEM_URL} alt="" className="w-6 h-6 object-contain hidden sm:block" />
          <div className="leading-tight">
            <div
              className="text-xs sm:text-sm font-black italic tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              STRIKE WIZARD <span className="text-amber-400 font-normal not-italic text-[11px]">FLAME STYLE</span>
            </div>
            <div className="text-[10px] font-mono tracking-widest text-slate-300">
              {phaseInfo.code} · {phaseInfo.name}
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-500/80 text-amber-200 cursor-pointer transition-colors"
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

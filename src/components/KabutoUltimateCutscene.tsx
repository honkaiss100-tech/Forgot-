import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  KABUTO_ANIM_SPRITES,
  KABUTO_CAST_OFF_PLATES,
  KabutoAnimPose,
} from '../data/kabutoAnimSprites';
import {
  KABUTO_FINISHER_SPRITES,
  KabutoFinisherPose,
} from '../data/kabutoFinisherSprites';
import { STAGE_BACKGROUNDS } from '../data/stageBackgrounds';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const KABUTO_EMBLEM = '/assets/emblems/07_kabuto.png';

// Total cinematic duration: 9.0 seconds
export const KABUTO_ULTIMATE_DURATION_MS = 9000;

export function getKabutoUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(KABUTO_ULTIMATE_DURATION_MS * scale);
}

// =========================================================================
// KEY TIMING MARKS (Single Source of Truth)
// Phase 1 CHARGE (0–850ms): Signature Cast Off grid screen
// Phase 2 CUTIN  (850–2800ms): Signature diagonal split + ONE! TWO! THREE! -> RIDER KICK!
// Phase 3 ACTION (2800–9000ms): Clock Up -> Silent Counter -> Grounded Kick -> Clock Over -> Heavenly Finish
// =========================================================================
const T_CAST_OFF_SPLIT = 260;
const T_CAST_OFF_DONE = 560;
const T_CUTIN_START = 850;
const T_BTN_1 = 960;
const T_BTN_2 = 1320;
const T_BTN_3 = 1680;
const T_HORN_FLIP = 2050;
const T_CLOCK_UP = 2800;
const T_SILENT_COUNTER = 4000;
const T_KICK_START = 5200;
const T_KICK_SPIN = 5340;
const T_KICK_IMPACT = 5560;
const T_FREEZE_START = 5580;
const T_FREEZE_END = 5690; // 110ms true impact freeze
const T_CLOCK_OVER = 6000;
const T_EXPLOSION = 6260;
const T_HEAVEN_FINISH = 7000;
const T_FADE_OUT = 8560;

type UiPhase = 'CHARGE' | 'CUTIN' | 'ACTION';
type CutinStep = 0 | 1 | 2 | 3 | 4; // 0 intro, 1 ONE!, 2 TWO!, 3 THREE!, 4 RIDER KICK!
type KabutoPoseSpec =
  | { source: 'FINISHER'; key: KabutoFinisherPose }
  | { source: 'ANIM'; key: KabutoAnimPose };

interface SpriteFrameEntry {
  width: number;
  height: number;
  bottomGapPx?: number;
  matrix: string[][];
}

interface KabutoCachedSprite {
  normal: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
  bottomGapPx: number;
}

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
// OFFSCREEN PIXEL SPRITE CACHE (Preserves Existing Kabuto Artwork 100%)
// =========================================================================
const poseCache = new Map<string, KabutoCachedSprite>();
const castOffPlateCache = new Map<keyof typeof KABUTO_CAST_OFF_PLATES, HTMLCanvasElement>();

function getPoseFrame(pose: KabutoPoseSpec): SpriteFrameEntry {
  return pose.source === 'FINISHER'
    ? KABUTO_FINISHER_SPRITES[pose.key]
    : KABUTO_ANIM_SPRITES[pose.key];
}

function getPoseKey(pose: KabutoPoseSpec): string {
  return `${pose.source}:${pose.key}`;
}

function getCachedPose(pose: KabutoPoseSpec): KabutoCachedSprite | null {
  const key = getPoseKey(pose);
  const existing = poseCache.get(key);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const frame = getPoseFrame(pose);
  const normal = document.createElement('canvas');
  normal.width = frame.width;
  normal.height = frame.height;
  const nCtx = normal.getContext('2d');

  const tint = document.createElement('canvas');
  tint.width = frame.width;
  tint.height = frame.height;
  const tCtx = tint.getContext('2d');
  if (!nCtx || !tCtx) return null;

  nCtx.imageSmoothingEnabled = false;
  tCtx.imageSmoothingEnabled = false;

  for (let y = 0; y < frame.height; y++) {
    const row = frame.matrix[y];
    if (!row) continue;
    for (let x = 0; x < frame.width; x++) {
      const hex = row[x];
      if (!hex) continue;
      nCtx.fillStyle = hex;
      nCtx.fillRect(x, y, 1, 1);
      tCtx.fillStyle = hex === '#0B0C10' ? '#082F49' : '#38BDF8';
      tCtx.fillRect(x, y, 1, 1);
    }
  }

  const built: KabutoCachedSprite = {
    normal,
    tint,
    width: frame.width,
    height: frame.height,
    bottomGapPx: frame.bottomGapPx ?? 0,
  };
  poseCache.set(key, built);
  return built;
}

function getPlateCanvas(key: keyof typeof KABUTO_CAST_OFF_PLATES): HTMLCanvasElement | null {
  const cached = castOffPlateCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const mat = KABUTO_CAST_OFF_PLATES[key];
  if (!mat || !mat.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = mat[0].length;
  canvas.height = mat.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[0].length; c++) {
      const hex = mat[r]?.[c];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(c, r, 1, 1);
    }
  }
  castOffPlateCache.set(key, canvas);
  return canvas;
}

const ChargePoseCanvas: React.FC<{
  pose: KabutoFinisherPose;
  heightPx: number;
}> = ({ pose, heightPx }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = KABUTO_FINISHER_SPRITES[pose];
  const scale = heightPx / 64;
  const w = Math.max(16, Math.round((frame?.width ?? 34) * scale));
  const h = Math.max(16, Math.round((frame?.height ?? 64) * scale));

  useEffect(() => {
    const cvs = canvasRef.current;
    const cached = getCachedPose({ source: 'FINISHER', key: pose });
    if (!cvs || !cached) return;
    cvs.width = cached.width;
    cvs.height = cached.height;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cached.width, cached.height);
    ctx.drawImage(cached.normal, 0, 0);
  }, [pose]);

  return (
    <canvas
      ref={canvasRef}
      width={frame?.width ?? 34}
      height={frame?.height ?? 64}
      style={{
        width: `${w}px`,
        height: `${h}px`,
        imageRendering: 'pixelated',
      }}
    />
  );
};

const ArmorPlateCanvas: React.FC<{
  plate: keyof typeof KABUTO_CAST_OFF_PLATES;
  scale: number;
  style?: React.CSSProperties;
}> = ({ plate, scale, style }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mat = KABUTO_CAST_OFF_PLATES[plate];
  const w = mat[0].length;
  const h = mat.length;

  useEffect(() => {
    const cvs = canvasRef.current;
    const src = getPlateCanvas(plate);
    if (!cvs || !src) return;
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(src, 0, 0);
  }, [plate, w, h]);

  return (
    <canvas
      ref={canvasRef}
      width={w}
      height={h}
      style={{
        width: `${Math.round(w * scale)}px`,
        height: `${Math.round(h * scale)}px`,
        imageRendering: 'pixelated',
        ...style,
      }}
    />
  );
};

// Measured normalized eye anchor inside each real Kabuto sprite matrix
const EYE_ANCHORS: Record<string, [number, number]> = {
  'FINISHER:COUNTDOWN': [0.5, 0.24],
  'FINISHER:ZECTER_FLIP': [0.46, 0.24],
  'FINISHER:ENERGY_CHARGE': [0.5, 0.23],
  'FINISHER:COUNTER_SPIN': [0.58, 0.24],
  'FINISHER:SPINNING_KICK': [0.55, 0.3],
  'FINISHER:IMPACT_KICK': [0.62, 0.28],
  'FINISHER:HEAVEN_POINT': [0.53, 0.23],
  'ANIM:CLOCK_UP': [0.72, 0.28],
};

// =========================================================================
// CAMERA DIRECTION (Smooth easing, clean framing, zero blurry stickers)
// =========================================================================
interface CameraRigState {
  scale: number;
  tx: number;
  ty: number;
  horizonShiftVh: number;
  clockUpBlend: number; // 0 = normal crimson sunset, 1 = frozen midnight cyan
  dimBlend: number; // 0 = normal lighting, 1 = darkened moody contrast
}

function computeCameraRig(t: number, reduced: boolean): CameraRigState {
  const m = reduced ? 0.3 : 1;

  // Before Action (CHARGE / CUTIN)
  if (t < T_CLOCK_UP) {
    return {
      scale: 1.08,
      tx: 0,
      ty: 0,
      horizonShiftVh: 0,
      clockUpBlend: 0.25,
      dimBlend: 0.45,
    };
  }

  // Clock Up (2800–4000ms): snap wide cool world-freeze composition
  if (t < T_SILENT_COUNTER) {
    const p = easeOutCubic((t - T_CLOCK_UP) / 520);
    return {
      scale: lerp(1.18, 1.04, p),
      tx: lerp(38, 0, p) * m,
      ty: lerp(6, 0, p) * m,
      horizonShiftVh: lerp(2.4, 0.8, p) * m,
      clockUpBlend: lerp(0.25, 1.0, clamp01((t - T_CLOCK_UP) / 260)),
      dimBlend: lerp(0.55, 0.36, p),
    };
  }

  // Silent Counter (4000–5200ms): tense three-quarter medium hold + micro push-in
  if (t < T_KICK_START) {
    const p = easeInOutCubic((t - T_SILENT_COUNTER) / 1200);
    return {
      scale: lerp(1.05, 1.15, p),
      tx: lerp(16, 40, p) * m,
      ty: lerp(2, 10, p) * m,
      horizonShiftVh: lerp(0.8, 2.8, p) * m,
      clockUpBlend: 1.0,
      dimBlend: lerp(0.36, 0.48, p),
    };
  }

  // Signature Grounded Roundhouse Rider Kick (5200–6000ms)
  if (t < T_CLOCK_OVER) {
    if (t < T_KICK_IMPACT) {
      const p = easeOutQuart((t - T_KICK_START) / 340);
      return {
        scale: lerp(1.15, 1.24, p),
        tx: lerp(40, -64, p) * m,
        ty: lerp(10, 14, p) * m,
        horizonShiftVh: lerp(2.8, 4.2, p) * m,
        clockUpBlend: 1.0,
        dimBlend: 0.52,
      };
    }
    const p = easeOutCubic((t - T_KICK_IMPACT) / 420);
    return {
      scale: lerp(1.28, 1.12, p),
      tx: lerp(-82, -26, p) * m,
      ty: lerp(16, 6, p) * m,
      horizonShiftVh: lerp(4.2, 1.8, p) * m,
      clockUpBlend: 1.0,
      dimBlend: 0.5,
    };
  }

  // Clock Over (6000–7000ms): restore natural sunset palette & reveal result
  if (t < T_HEAVEN_FINISH) {
    const p = easeInOutCubic((t - T_CLOCK_OVER) / 680);
    return {
      scale: lerp(1.12, 1.02, p),
      tx: lerp(-26, 26, p) * m,
      ty: lerp(6, 0, p) * m,
      horizonShiftVh: lerp(1.8, 0.6, p) * m,
      clockUpBlend: 1 - clamp01((t - T_CLOCK_OVER) / 420),
      dimBlend: lerp(0.5, 0.16, p),
    };
  }

  // Heavenly Finish (7000–9000ms): clean calm low-angle hero framing (no harsh crop or blob!)
  const p = easeInOutCubic((t - T_HEAVEN_FINISH) / 1400);
  return {
    scale: lerp(1.03, 1.1, p),
    tx: lerp(24, 52, p) * m,
    ty: lerp(0, 6, p) * m,
    horizonShiftVh: lerp(0.6, 1.8, p) * m,
    clockUpBlend: 0,
    dimBlend: lerp(0.16, 0.22, p),
  };
}

// =========================================================================
// PARTICLE & FX POOLS
// =========================================================================
interface AmbientDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  kind: 'DUST' | 'DEBRIS' | 'EMBER';
  rot: number;
  vRot: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  lineWidth: number;
  color: string;
}

interface SparkNeedle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AfterimageGhost {
  pose: KabutoPoseSpec;
  x: number;
  life: number;
  maxLife: number;
  alpha: number;
}

interface ExplosionPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  isSmoke: boolean;
}

function createInitialDust(): AmbientDust[] {
  return Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 23.7 + 5) % 98 + 1) / 100,
    y: ((i * 31.3 + 11) % 86 + 6) / 100,
    vx: (i % 2 === 0 ? 1 : -1) * (0.018 + (i % 5) * 0.008),
    vy: -0.025 - (i % 6) * 0.012,
    size: i % 5 === 0 ? 4.2 : i % 3 === 0 ? 2.6 : 1.7,
    alpha: 0.28 + (i % 4) * 0.14,
    kind: i % 7 === 0 ? 'DEBRIS' : i % 4 === 0 ? 'EMBER' : 'DUST',
    rot: i * 0.7,
    vRot: (i % 2 === 0 ? 1 : -1) * 1.4,
  }));
}

// =========================================================================
// MAIN COMPONENT
// =========================================================================
export const KabutoUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  skillName,
  speedMultiplier = 1,
  targetEnemies,
  showExplosionInCutscene = false,
  allowAudio = true,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const cameraRigRef = useRef<HTMLDivElement | null>(null);
  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const enemyWrapRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flashOverlayRef = useRef<HTMLDivElement | null>(null);
  const finishTitleRef = useRef<HTMLDivElement | null>(null);
  const fadeOutRef = useRef<HTMLDivElement | null>(null);

  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const [uiPhase, setUiPhase] = useState<UiPhase>('CHARGE');
  const [castOffStep, setCastOffStep] = useState<0 | 1 | 2>(0);
  const [cutinStep, setCutinStep] = useState<CutinStep>(0);
  const [calloutText, setCalloutText] = useState<string>('');
  const [enemyAnim, setEnemyAnim] = useState<'IDLE' | 'DAMAGE'>('IDLE');
  const [finalFormAnim, setFinalFormAnim] = useState<
    'IDLE' | 'RUN' | 'SKILL' | 'SLASH' | 'FINISHER' | 'VICTORY'
  >('IDLE');

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const reducedMotionRef = useRef(false);

  const isFinal = formMode === 'FINAL';
  const speedScale = speedMultiplier >= 2 ? 0.62 : 1;
  const accentCyan = isFinal ? '#FACC15' : '#38BDF8';
  const accentCrimson = isFinal ? '#F97316' : '#DC2626';

  const resolvedTargets: UltimateTargetEnemy[] = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const finishTitleText = useMemo(
    () => (isFinal ? (skillName || 'HYPER KICK').trim().toUpperCase() : 'RIDER KICK'),
    [isFinal, skillName]
  );

  const cutinRibbonText = useMemo(() => {
    if (cutinStep === 1) return 'ONE!';
    if (cutinStep === 2) return 'TWO!';
    if (cutinStep === 3) return 'THREE!';
    return isFinal ? 'HYPER KICK!' : 'RIDER KICK!';
  }, [cutinStep, isFinal]);

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundFx.stopKabutoAudio(140);
    onCompleteRef.current();
  };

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
    setCastOffStep(0);
    setCutinStep(0);
    setCalloutText('');
    setEnemyAnim('IDLE');
    setFinalFormAnim('IDLE');

    const emblemImg = new Image();
    emblemImg.src = KABUTO_EMBLEM;

    const preloadPoses: KabutoPoseSpec[] = [
      { source: 'FINISHER', key: 'MASKED_FORM' },
      { source: 'FINISHER', key: 'COUNTDOWN' },
      { source: 'FINISHER', key: 'ZECTER_FLIP' },
      { source: 'FINISHER', key: 'ENERGY_CHARGE' },
      { source: 'FINISHER', key: 'COUNTER_SPIN' },
      { source: 'FINISHER', key: 'SPINNING_KICK' },
      { source: 'FINISHER', key: 'IMPACT_KICK' },
      { source: 'FINISHER', key: 'HEAVEN_POINT' },
      { source: 'ANIM', key: 'CLOCK_UP' },
    ];
    preloadPoses.forEach((p) => getCachedPose(p));

    const playCue = (fn: () => void) => {
      if (
        allowAudio &&
        !audioMutedRef.current &&
        soundFx.getEffectiveVolume('ultimate') > 0.001
      ) {
        fn();
      }
    };

    let vw = 1280;
    let vh = 720;
    const syncCanvasSizes = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      vw = Math.max(320, Math.round(rect.width));
      vh = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cvs = fxCanvasRef.current;
      if (!cvs) return;
      const tw = Math.round(vw * dpr);
      const th = Math.round(vh * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      const ctx = cvs.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvasSizes();
    window.addEventListener('resize', syncCanvasSizes);

    let currentPoseKey = '';
    const heroCanvasSize = 240;
    const renderHeroPose = (pose: KabutoPoseSpec) => {
      const key = getPoseKey(pose);
      if (key === currentPoseKey) return;
      currentPoseKey = key;
      const cvs = heroCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const cached = getCachedPose(pose);
      if (!cached) return;

      ctx.clearRect(0, 0, heroCanvasSize, heroCanvasSize);
      ctx.imageSmoothingEnabled = false;

      const unitScale = (heroCanvasSize * 0.8) / 64;
      let drawW = Math.round(cached.width * unitScale);
      let drawH = Math.round(cached.height * unitScale);
      if (drawW > heroCanvasSize * 0.96) {
        const shrink = (heroCanvasSize * 0.96) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const drawX = Math.round((heroCanvasSize - drawW) / 2);
      const groundY = Math.round(heroCanvasSize * 0.95);
      const drawY = Math.max(2, groundY - drawH - Math.round(cached.bottomGapPx * unitScale));
      ctx.drawImage(cached.normal, 0, 0, cached.width, cached.height, drawX, drawY, drawW, drawH);
    };

    // High-frequency mutable timeline state
    let t = 0;
    let lastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    let firedCastSplit = false;
    let firedBtn1 = false;
    let firedBtn2 = false;
    let firedBtn3 = false;
    let firedHornFlip = false;
    let firedClockUp = false;
    let firedTick1 = false;
    let firedTick2 = false;
    let firedKickSnap = false;
    let firedImpact = false;
    let firedClockOver = false;
    let firedExplosion = false;
    let firedHeavenChime = false;

    let lastUiPhase: UiPhase = 'CHARGE';
    let lastCastOffStep: 0 | 1 | 2 = 0;
    let lastCutinStep: CutinStep = 0;
    let lastCallout = '';
    let lastEnemyHit = false;
    let lastFinalAnim = 'IDLE';

    const dustPool = createInitialDust();
    const shockRings: ShockRing[] = [];
    const sparkNeedles: SparkNeedle[] = [];
    const ghosts: AfterimageGhost[] = [];
    const explosions: ExplosionPuff[] = [];
    let lastGhostMs = 0;
    let flashAlpha = 0;
    let cameraImpX = 0;
    let cameraImpY = 0;
    let enemyRecoilX = 0;
    let enemyRecoilY = 0;
    let currentPose: KabutoPoseSpec = { source: 'FINISHER', key: 'COUNTDOWN' };

    const spawnSparks = (x: number, y: number, count: number, boost = 1) => {
      const colors = isFinal
        ? ['#FFFFFF', '#FEF08A', '#FACC15', '#38BDF8']
        : ['#FFFFFF', '#E0F2FE', '#38BDF8', '#0EA5E9'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
        const spd = (180 + Math.random() * 440) * boost;
        sparkNeedles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          len: 10 + Math.random() * 22,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.26,
          color: colors[i % colors.length],
        });
      }
    };

    const spawnDelayedExplosion = (x: number, y: number) => {
      const colors = ['#FFFBEB', '#FDE047', '#F97316', '#DC2626', '#38BDF8'];
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 195;
        explosions.push({
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 52,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          radius: 10 + Math.random() * 14,
          maxRadius: 56 + Math.random() * 76,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.55,
          color: i % 3 === 0 ? '#1E293B' : colors[i % colors.length],
          isSmoke: i % 3 === 0,
        });
      }
      shockRings.push({
        x,
        y,
        radius: 18,
        maxRadius: Math.min(vw, vh) * 0.46,
        life: 0,
        maxLife: 0.56,
        lineWidth: 5,
        color: '#FB923C',
      });
    };

    const getStageAnchors = (timeMs: number) => {
      const groundY = vh * 0.83;
      const baseHeroX = vw * 0.27;
      const enemyStartX = vw * 0.78;
      const strikeHeroX = vw * (vw < 640 ? 0.55 : 0.57);
      const finishHeroX = vw * (vw < 640 ? 0.28 : 0.27);

      let heroX = baseHeroX;
      if (timeMs < T_CLOCK_UP) {
        heroX = baseHeroX;
      } else if (timeMs < T_SILENT_COUNTER) {
        const p = easeOutCubic((timeMs - T_CLOCK_UP) / 600);
        heroX = lerp(baseHeroX, vw * 0.32, p);
      } else if (timeMs < T_KICK_START) {
        heroX = vw * 0.32;
      } else if (timeMs < T_KICK_SPIN) {
        const p = easeOutQuart((timeMs - T_KICK_START) / 140);
        heroX = lerp(vw * 0.32, strikeHeroX - 24, p);
      } else if (timeMs < T_KICK_IMPACT) {
        const p = easeOutCubic((timeMs - T_KICK_SPIN) / 220);
        heroX = lerp(strikeHeroX - 24, strikeHeroX, p);
      } else if (timeMs < T_CLOCK_OVER) {
        const p = easeOutCubic((timeMs - T_KICK_IMPACT) / 400);
        heroX = lerp(strikeHeroX, strikeHeroX + 8, p);
      } else if (timeMs < T_HEAVEN_FINISH) {
        const p = easeInOutCubic((timeMs - T_CLOCK_OVER) / 700);
        heroX = lerp(strikeHeroX + 8, finishHeroX, p);
      } else {
        heroX = finishHeroX;
      }

      let enemyX = enemyStartX;
      if (timeMs >= T_CLOCK_UP && timeMs < T_KICK_START) {
        const p = (timeMs - T_CLOCK_UP) / (T_KICK_START - T_CLOCK_UP);
        enemyX = lerp(enemyStartX, vw * 0.72, p);
      } else if (timeMs >= T_KICK_START) {
        enemyX = vw * 0.72;
      }

      const heroSize = Math.max(158, Math.min(vh * 0.38, vw * 0.3, 252));
      return { groundY, heroX, enemyX, heroSize };
    };

    const drawForegroundFx = (
      timeMs: number,
      dtSec: number,
      cam: CameraRigState,
      anchors: ReturnType<typeof getStageAnchors>
    ) => {
      const cvs = fxCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);

      const envSpeed = cam.clockUpBlend > 0.45 ? 0.045 : 1.0;

      // 1) Faint clock-dial hairline reticle behind horizon during Clock Up
      if (cam.clockUpBlend > 0.05) {
        ctx.save();
        ctx.translate(vw * 0.52, vh * 0.46);
        ctx.globalAlpha = cam.clockUpBlend * 0.2;
        const r = Math.min(vw, vh) * 0.38;
        ctx.strokeStyle = isFinal ? '#FACC15' : '#38BDF8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        const dialAngle = (timeMs - T_CLOCK_UP) * 0.00018;
        for (let i = 0; i < 12; i++) {
          const a = dialAngle + (i * Math.PI * 2) / 12;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2) Suspended Dust Motes & Debris (freeze almost completely in Clock Up, resume on Clock Over!)
      dustPool.forEach((d) => {
        d.x += d.vx * dtSec * envSpeed;
        d.y += d.vy * dtSec * envSpeed;
        d.rot += d.vRot * dtSec * envSpeed;
        if (d.x < -0.04) d.x = 1.04;
        if (d.x > 1.04) d.x = -0.04;
        if (d.y < -0.04) d.y = 0.96;
        if (d.y > 1.04) d.y = 0.06;

        const px = d.x * vw;
        const py = d.y * vh;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(d.rot);
        ctx.globalAlpha = d.alpha * (cam.clockUpBlend > 0.35 ? 1.1 : 0.65);
        if (d.kind === 'DEBRIS') {
          ctx.fillStyle = cam.clockUpBlend > 0.4 ? '#94A3B8' : '#78716C';
          ctx.fillRect(-d.size, -d.size * 0.6, d.size * 2, d.size * 1.2);
        } else if (d.kind === 'EMBER') {
          ctx.fillStyle = cam.clockUpBlend > 0.4 ? '#7DD3FC' : '#FB923C';
          ctx.beginPath();
          ctx.arc(0, 0, d.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = cam.clockUpBlend > 0.4 ? '#E0F2FE' : '#CBD5E1';
          ctx.beginPath();
          ctx.arc(0, 0, d.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // 3) Restrained electric-cyan horizontal refraction streaks during Clock Up dash
      if (timeMs >= T_CLOCK_UP && timeMs < T_CLOCK_OVER) {
        const dashBoost = timeMs >= T_KICK_START ? 1.0 : 0.25;
        ctx.save();
        for (let i = 0; i < 8; i++) {
          const y = ((i * 11.7 + 9) / 100) * vh;
          const speed = (i % 3 === 0 ? 180 : 95) * dashBoost;
          const x =
            (((i * 213 - (timeMs - T_CLOCK_UP) * speed * 0.008) % (vw + 320)) + (vw + 320)) %
              (vw + 320) -
            240;
          const wLen = 90 + (i % 4) * 55;
          ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#E0F2FE';
          ctx.globalAlpha = 0.07 + dashBoost * 0.2;
          ctx.fillRect(x, y, wLen, i % 3 === 0 ? 2.5 : 1.5);
        }
        ctx.restore();
      }

      // 4) Restrained Clock Up cyan afterimage silhouettes (pixel crisp!)
      for (let i = ghosts.length - 1; i >= 0; i--) {
        const g = ghosts[i];
        g.life += dtSec;
        if (g.life >= g.maxLife) {
          ghosts.splice(i, 1);
          continue;
        }
        const cached = getCachedPose(g.pose);
        if (!cached) continue;
        const p = g.life / g.maxLife;
        const alpha = (1 - p) * g.alpha;
        const unitScale = (anchors.heroSize * 0.8) / 64;
        const dw = Math.round(cached.width * unitScale);
        const dh = Math.round(cached.height * unitScale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          cached.tint,
          0,
          0,
          cached.width,
          cached.height,
          Math.round(g.x - dw / 2),
          Math.round(anchors.groundY - dh - cached.bottomGapPx * unitScale),
          dw,
          dh
        );
        ctx.restore();
      }

      // 5) Crisp compound-eye tiny star glint on Silent Counter stillness (no blurry blob!)
      if (timeMs >= T_SILENT_COUNTER && timeMs < T_KICK_START) {
        const gp = ((timeMs - T_SILENT_COUNTER) % 1000) / 1000;
        if (gp < 0.35) {
          const a = Math.sin((gp / 0.35) * Math.PI);
          const anchor = EYE_ANCHORS[getPoseKey(currentPose)] ?? [0.58, 0.24];
          const gx = anchors.heroX - anchors.heroSize * 0.5 + anchor[0] * anchors.heroSize;
          const gy = anchors.groundY - anchors.heroSize + anchor[1] * anchors.heroSize;
          ctx.save();
          ctx.globalAlpha = a * 0.9;
          ctx.strokeStyle = isFinal ? '#FEF08A' : '#E0F2FE';
          ctx.lineWidth = 1.6;
          const r = 6 + a * 6;
          ctx.beginPath();
          ctx.moveTo(gx - r, gy);
          ctx.lineTo(gx + r, gy);
          ctx.moveTo(gx, gy - r);
          ctx.lineTo(gx, gy + r);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6) Narrow razor-sharp cyan electrical trail around kicking shin
      if (timeMs >= T_KICK_SPIN && timeMs < T_KICK_IMPACT + 210) {
        const p = clamp01((timeMs - T_KICK_SPIN) / 220);
        const fade = timeMs >= T_KICK_IMPACT ? 1 - clamp01((timeMs - T_KICK_IMPACT) / 210) : 1;
        const kx = anchors.heroX + anchors.heroSize * 0.12;
        const ky = anchors.groundY - anchors.heroSize * 0.42;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = fade * 0.94;
        ctx.lineCap = 'round';
        ctx.strokeStyle = accentCyan;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(kx, ky, anchors.heroSize * 0.38, Math.PI * 0.72, Math.PI * (0.72 + p * 0.92));
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(kx, ky, anchors.heroSize * 0.38, Math.PI * 0.85, Math.PI * (0.78 + p * 0.85));
        ctx.stroke();
        ctx.restore();
      }

      // 7) Delayed explosion puffs behind Kabuto (only when showExplosionInCutscene === true)
      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        ex.life += dtSec;
        if (ex.life >= ex.maxLife) {
          explosions.splice(i, 1);
          continue;
        }
        const p = easeOutCubic(ex.life / ex.maxLife);
        ex.x += ex.vx * dtSec;
        ex.y += ex.vy * dtSec;
        ex.vy += ex.isSmoke ? -28 * dtSec : 18 * dtSec;
        const r = lerp(ex.radius, ex.maxRadius, p);
        const alpha = (1 - ex.life / ex.maxLife) * (ex.isSmoke ? 0.55 : 0.85);
        ctx.save();
        ctx.globalAlpha = alpha;
        const eg = ctx.createRadialGradient(ex.x, ex.y, r * 0.1, ex.x, ex.y, r);
        eg.addColorStop(0, ex.isSmoke ? '#334155' : ex.color);
        eg.addColorStop(0.6, ex.isSmoke ? 'rgba(15,23,42,0.45)' : 'rgba(220,38,38,0.45)');
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8) Restrained circular shockwave rings
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.life += dtSec;
        if (sr.life >= sr.maxLife) {
          shockRings.splice(i, 1);
          continue;
        }
        const p = easeOutCubic(sr.life / sr.maxLife);
        sr.radius = lerp(16, sr.maxRadius, p);
        ctx.save();
        ctx.globalAlpha = (1 - sr.life / sr.maxLife) * 0.9;
        ctx.strokeStyle = sr.color;
        ctx.lineWidth = Math.max(1.2, sr.lineWidth * (1 - p * 0.6));
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9) High-velocity directional spark needles
      for (let i = sparkNeedles.length - 1; i >= 0; i--) {
        const sp = sparkNeedles[i];
        sp.life += dtSec;
        if (sp.life >= sp.maxLife) {
          sparkNeedles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dtSec;
        sp.y += sp.vy * dtSec;
        sp.vx *= 0.93;
        sp.vy *= 0.93;
        const mag = Math.hypot(sp.vx, sp.vy) || 1;
        const nx = (sp.vx / mag) * sp.len;
        const ny = (sp.vy / mag) * sp.len;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - nx, sp.y - ny);
        ctx.stroke();
        ctx.restore();
      }

      // 10) Crisp star glint on Kabuto's raised fingertip during Heavenly Finish
      if (timeMs >= T_HEAVEN_FINISH + 220 && timeMs < T_FADE_OUT) {
        const glintP = ((timeMs - T_HEAVEN_FINISH) % 1400) / 1400;
        if (glintP < 0.42) {
          const a = Math.sin((glintP / 0.42) * Math.PI);
          const fx = anchors.heroX - anchors.heroSize * 0.14;
          const fy = anchors.groundY - anchors.heroSize * 0.85;
          ctx.save();
          ctx.globalAlpha = a * 0.92;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          const r = 8 + a * 8;
          ctx.beginPath();
          ctx.moveTo(fx - r, fy);
          ctx.lineTo(fx + r, fy);
          ctx.moveTo(fx, fy - r);
          ctx.lineTo(fx, fy + r);
          ctx.stroke();
          ctx.restore();
        }
      }
    };

    const tick = () => {
      if (completedRef.current) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const rawDtMs = Math.max(0, Math.min(48, now - lastPerf));
      lastPerf = now;

      const isFrozen = t >= T_FREEZE_START && t < T_FREEZE_END;
      const dtMs = rawDtMs / speedScale;
      const dtSec = isFrozen ? 0.002 : Math.min(0.05, dtMs / 1000);
      t += dtMs;

      const reduced = reducedMotionRef.current;
      const cam = computeCameraRig(t, reduced);
      const anchors = getStageAnchors(t);

      // ---- Phase transitions (zero per-frame React thrash) ----
      const nowUiPhase: UiPhase =
        t < T_CUTIN_START ? 'CHARGE' : t < T_CLOCK_UP ? 'CUTIN' : 'ACTION';
      if (nowUiPhase !== lastUiPhase) {
        lastUiPhase = nowUiPhase;
        setUiPhase(nowUiPhase);
      }

      const nowCastStep: 0 | 1 | 2 =
        t < T_CAST_OFF_SPLIT ? 0 : t < T_CAST_OFF_DONE ? 1 : 2;
      if (nowCastStep !== lastCastOffStep) {
        lastCastOffStep = nowCastStep;
        setCastOffStep(nowCastStep);
      }

      const nowCutinStep: CutinStep =
        t < T_BTN_1
          ? 0
          : t < T_BTN_2
            ? 1
            : t < T_BTN_3
              ? 2
              : t < T_HORN_FLIP
                ? 3
                : 4;
      if (nowCutinStep !== lastCutinStep) {
        lastCutinStep = nowCutinStep;
        setCutinStep(nowCutinStep);
      }

      // ---- Synchronized Audio Cues ----
      if (!firedCastSplit && t >= T_CAST_OFF_SPLIT) {
        firedCastSplit = true;
        playCue(() => soundFx.kabutoBootSettle());
      }
      if (!firedBtn1 && t >= T_BTN_1) {
        firedBtn1 = true;
        playCue(() => soundFx.kabutoButtonTone(1));
      }
      if (!firedBtn2 && t >= T_BTN_2) {
        firedBtn2 = true;
        playCue(() => soundFx.kabutoButtonTone(2));
      }
      if (!firedBtn3 && t >= T_BTN_3) {
        firedBtn3 = true;
        playCue(() => soundFx.kabutoButtonTone(3));
      }
      if (!firedHornFlip && t >= T_HORN_FLIP) {
        firedHornFlip = true;
        playCue(() => {
          soundFx.kabutoZecterHornFlip();
          soundFx.kabutoRiderKickCharge(0.72);
        });
      }
      if (!firedClockUp && t >= T_CLOCK_UP) {
        firedClockUp = true;
        playCue(() => soundFx.kabutoClockUp());
      }
      if (!firedTick1 && t >= 4480) {
        firedTick1 = true;
        playCue(() => soundFx.kabutoTimeTick());
      }
      if (!firedTick2 && t >= 4860) {
        firedTick2 = true;
        playCue(() => soundFx.kabutoTimeTick());
      }
      if (!firedKickSnap && t >= T_KICK_START) {
        firedKickSnap = true;
        playCue(() => soundFx.kabutoHighSpeedSnap());
      }
      if (!firedImpact && t >= T_KICK_IMPACT) {
        firedImpact = true;
        flashAlpha = reduced ? 0.28 : 0.72;
        enemyRecoilX = 22;
        enemyRecoilY = -5;
        if (!reduced) {
          cameraImpX = 11;
          cameraImpY = 7;
        }
        playCue(() => soundFx.kabutoCounterImpact());

        const hitX = anchors.enemyX - 18;
        const hitY = anchors.groundY - anchors.heroSize * 0.48;
        shockRings.push(
          {
            x: hitX,
            y: hitY,
            radius: 14,
            maxRadius: Math.min(vw, vh) * 0.28,
            life: 0,
            maxLife: 0.34,
            lineWidth: 5,
            color: '#FFFFFF',
          },
          {
            x: hitX,
            y: hitY,
            radius: 18,
            maxRadius: Math.min(vw, vh) * 0.42,
            life: 0,
            maxLife: 0.48,
            lineWidth: 3.2,
            color: accentCyan,
          }
        );
        spawnSparks(hitX, hitY, 22, 1.15);
      }
      if (!firedClockOver && t >= T_CLOCK_OVER) {
        firedClockOver = true;
        playCue(() => soundFx.kabutoClockOver());
        if (!showExplosionInCutscene) {
          spawnSparks(anchors.enemyX, anchors.groundY - anchors.heroSize * 0.45, 10, 0.65);
        }
      }
      if (showExplosionInCutscene && !firedExplosion && t >= T_EXPLOSION) {
        firedExplosion = true;
        flashAlpha = reduced ? 0.16 : 0.36;
        if (!reduced) {
          cameraImpX = -6;
          cameraImpY = 5;
        }
        playCue(() => soundFx.kabutoExplosion());
        spawnDelayedExplosion(anchors.enemyX, anchors.groundY - anchors.heroSize * 0.48);
      }
      if (!firedHeavenChime && t >= T_HEAVEN_FINISH + 120) {
        firedHeavenChime = true;
        playCue(() => soundFx.kabutoHeavenlyChime());
      }

      const nowCallout =
        t >= T_CLOCK_UP && t < T_CLOCK_UP + 900
          ? 'CLOCK UP'
          : t >= T_CLOCK_OVER && t < T_CLOCK_OVER + 760
            ? 'CLOCK OVER'
            : '';
      if (nowCallout !== lastCallout) {
        lastCallout = nowCallout;
        setCalloutText(nowCallout);
      }

      // Authentic existing Kabuto poses
      if (t < 3320) {
        currentPose = { source: 'FINISHER', key: 'ENERGY_CHARGE' };
      } else if (t < 3720) {
        currentPose = { source: 'ANIM', key: 'CLOCK_UP' };
      } else if (t < T_KICK_SPIN) {
        currentPose = { source: 'FINISHER', key: 'COUNTER_SPIN' };
      } else if (t < T_KICK_IMPACT) {
        currentPose = { source: 'FINISHER', key: 'SPINNING_KICK' };
      } else if (t < T_CLOCK_OVER) {
        currentPose = { source: 'FINISHER', key: 'IMPACT_KICK' };
      } else {
        currentPose = { source: 'FINISHER', key: 'HEAVEN_POINT' };
      }

      // Restrained cyan Clock Up afterimage ghosts
      if (
        (t >= T_CLOCK_UP && t < T_CLOCK_UP + 560) ||
        (t >= T_KICK_START && t < T_KICK_IMPACT)
      ) {
        const interval = t >= T_KICK_START ? 46 : 110;
        if (t - lastGhostMs >= interval) {
          lastGhostMs = t;
          ghosts.push({
            pose: currentPose,
            x: anchors.heroX,
            life: 0,
            maxLife: t >= T_KICK_START ? 0.28 : 0.42,
            alpha: t >= T_KICK_START ? 0.46 : 0.3,
          });
        }
      }

      const nowEnemyHit = t >= T_KICK_IMPACT && t < T_EXPLOSION + 400;
      if (nowEnemyHit !== lastEnemyHit) {
        lastEnemyHit = nowEnemyHit;
        setEnemyAnim(nowEnemyHit ? 'DAMAGE' : 'IDLE');
      }

      if (isFinal) {
        const nextAnim =
          t < T_CLOCK_UP
            ? 'IDLE'
            : t < T_KICK_START
              ? 'SKILL'
              : t < T_KICK_IMPACT
                ? 'SLASH'
                : t < T_CLOCK_OVER
                  ? 'FINISHER'
                  : 'VICTORY';
        if (nextAnim !== lastFinalAnim) {
          lastFinalAnim = nextAnim;
          setFinalFormAnim(nextAnim);
        }
      } else {
        renderHeroPose(currentPose);
      }

      const decay = Math.exp(-dtSec * 14);
      cameraImpX *= decay;
      cameraImpY *= decay;
      enemyRecoilX *= Math.exp(-dtSec * 10);
      enemyRecoilY *= Math.exp(-dtSec * 10);
      flashAlpha = Math.max(0, flashAlpha - dtSec * 3.4);

      if (cameraRigRef.current) {
        cameraRigRef.current.style.transform = `translate3d(${(cam.tx + cameraImpX).toFixed(2)}px, ${(cam.ty + cameraImpY).toFixed(2)}px, 0) scale(${cam.scale.toFixed(4)})`;
      }

      if (bgImgRef.current) {
        const sat = lerp(1.0, 0.16, cam.clockUpBlend);
        const bri = lerp(0.84 - cam.dimBlend * 0.24, 0.58, cam.clockUpBlend);
        const hue = lerp(0, 192, cam.clockUpBlend);
        bgImgRef.current.style.filter = `saturate(${sat.toFixed(2)}) brightness(${bri.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg)`;
        bgImgRef.current.style.transform = `translate3d(${(cam.tx * 0.22).toFixed(1)}px, ${(cam.horizonShiftVh * 0.55).toFixed(2)}vh, 0) scale(1.12)`;
      }

      if (heroWrapRef.current) {
        heroWrapRef.current.style.left = `${anchors.heroX.toFixed(1)}px`;
        heroWrapRef.current.style.bottom = '17%';
      }

      if (enemyWrapRef.current) {
        const fadeOut =
          showExplosionInCutscene && t >= T_EXPLOSION + 140
            ? 1 - clamp01((t - (T_EXPLOSION + 140)) / 420)
            : 1;
        const eSat = lerp(1.0, 0.42, cam.clockUpBlend * (nowEnemyHit ? 0.25 : 1));
        enemyWrapRef.current.style.left = `${(anchors.enemyX + enemyRecoilX).toFixed(1)}px`;
        enemyWrapRef.current.style.bottom = '17%';
        enemyWrapRef.current.style.transform = `translate(-50%, ${enemyRecoilY.toFixed(1)}px)`;
        enemyWrapRef.current.style.opacity = fadeOut.toFixed(3);
        enemyWrapRef.current.style.filter = `saturate(${eSat.toFixed(2)})`;
      }

      if (finishTitleRef.current) {
        let ta = 0;
        if (t >= T_HEAVEN_FINISH + 220 && t < T_FADE_OUT) {
          const tin = clamp01((t - (T_HEAVEN_FINISH + 220)) / 380);
          const tout = t > T_FADE_OUT - 360 ? 1 - clamp01((t - (T_FADE_OUT - 360)) / 360) : 1;
          ta = easeOutCubic(tin) * tout;
        }
        finishTitleRef.current.style.opacity = ta.toFixed(3);
      }

      if (flashOverlayRef.current) {
        flashOverlayRef.current.style.opacity = flashAlpha.toFixed(3);
      }
      if (fadeOutRef.current) {
        const exitFade =
          t >= T_FADE_OUT
            ? clamp01((t - T_FADE_OUT) / (KABUTO_ULTIMATE_DURATION_MS - T_FADE_OUT))
            : 0;
        fadeOutRef.current.style.opacity = exitFade.toFixed(3);
      }

      if (nowUiPhase === 'ACTION') {
        drawForegroundFx(t, dtSec, cam, anchors);
      }

      if (t >= KABUTO_ULTIMATE_DURATION_MS) {
        finishOnce();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', syncCanvasSizes);
      if (rafId) window.cancelAnimationFrame(rafId);
      soundFx.stopKabutoAudio(120);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowAudio, isFinal, showExplosionInCutscene, speedScale]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Kamen Rider Kabuto Rider Kick Ultimate"
      className="fixed inset-0 z-[80] overflow-hidden bg-[#050811] select-none"
    >
      {/* LAYER 1: Real Area X Meteorite Crater Pixel Backdrop */}
      <img
        ref={bgImgRef}
        src={STAGE_BACKGROUNDS.kabutoCrater}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover pixelated z-10 will-change-transform"
        style={{ transform: 'scale(1.12)' }}
      />
      <div
        className="pointer-events-none absolute inset-0 z-[12]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 62%, transparent 28%, rgba(3,6,14,0.52) 82%, rgba(2,4,10,0.82) 100%)',
        }}
      />

      {/* LAYER 2: Cinematic Camera Rig (Stage, Fighters, VFX) */}
      <div
        ref={cameraRigRef}
        className="absolute inset-0 z-20 will-change-transform origin-center"
      >
        {/* Target Opponent(s) */}
        <div
          ref={enemyWrapRef}
          className="pointer-events-none absolute z-20 -translate-x-1/2 flex items-end justify-center gap-3 will-change-transform"
          style={{ left: '78%', bottom: '17%' }}
        >
          {resolvedTargets.map((target, idx) => {
            const isPrimary = idx === 0;
            const monsterSize = isPrimary
              ? target.enemyDef?.isBoss
                ? 162
                : 138
              : 100;
            return (
              <div
                key={`${target.name}-${idx}`}
                className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-85' : ''}`}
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
                <div className="w-[64%] h-2.5 -mt-1.5 rounded-full bg-black/75" />
              </div>
            );
          })}
        </div>

        {/* Kamen Rider Kabuto — Crisp Native Pixels, Grounded Cleanly (ZERO blurry halo sticker!) */}
        <div
          ref={heroWrapRef}
          className="pointer-events-none absolute z-30 -translate-x-1/2 flex flex-col items-center will-change-transform"
          style={{ left: '27%', bottom: '17%' }}
        >
          {isFinal ? (
            <div className="relative z-10 landscape-cutscene-sprite">
              <PixelSprite
                character={character}
                mode="BATTLE"
                anim={finalFormAnim}
                size={196}
                formMode="FINAL"
                customImageUrl={customImageUrl}
              />
            </div>
          ) : (
            <canvas
              ref={heroCanvasRef}
              width={240}
              height={240}
              className="relative z-10 pixelated select-none w-[clamp(158px,38dvh,252px)] h-[clamp(158px,38dvh,252px)] drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]"
            />
          )}
          <div className="w-[56%] h-3 -mt-2 rounded-full bg-black/80" />
        </div>

        {/* Foreground VFX Canvas */}
        <canvas
          ref={fxCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-40"
        />
      </div>

      {/* =================================================================
          SIGNATURE PHASE 1: CAST OFF (Original Game Highlight Restored!)
          Crisp time-grid backdrop + Masked Form -> flying armor plates -> Rider Form
         ================================================================= */}
      {uiPhase === 'CHARGE' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060B18] overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
            {castOffStep >= 1 && (
              <div
                className="absolute border-2 border-sky-300 pointer-events-none transition-all duration-150"
                style={{
                  width: castOffStep === 1 ? '170px' : '240px',
                  height: castOffStep === 1 ? '64px' : '82px',
                  opacity: castOffStep === 1 ? 0.95 : 0.25,
                }}
              />
            )}

            <div className="relative z-10 flex items-center justify-center">
              <ChargePoseCanvas
                pose={castOffStep === 0 ? 'MASKED_FORM' : 'COUNTDOWN'}
                heightPx={184}
              />
            </div>

            {castOffStep >= 1 && (
              <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center">
                <ArmorPlateCanvas
                  plate="SHOULDER_L"
                  scale={3.6}
                  style={{
                    position: 'absolute',
                    transition: 'transform 260ms ease-out, opacity 260ms ease-out',
                    transform:
                      castOffStep === 1
                        ? 'translate(-56px, -22px) rotate(-14deg)'
                        : 'translate(-128px, -46px) rotate(-32deg)',
                    opacity: castOffStep === 1 ? 1 : 0.22,
                  }}
                />
                <ArmorPlateCanvas
                  plate="SHOULDER_L"
                  scale={3.6}
                  style={{
                    position: 'absolute',
                    transition: 'transform 260ms ease-out, opacity 260ms ease-out',
                    transform:
                      castOffStep === 1
                        ? 'translate(56px, -22px) rotate(14deg) scaleX(-1)'
                        : 'translate(128px, -46px) rotate(32deg) scaleX(-1)',
                    opacity: castOffStep === 1 ? 1 : 0.22,
                  }}
                />
                <ArmorPlateCanvas
                  plate="HELMET_VISOR"
                  scale={3.4}
                  style={{
                    position: 'absolute',
                    transition: 'transform 260ms ease-out, opacity 260ms ease-out',
                    transform:
                      castOffStep === 1
                        ? 'translate(0px, -68px)'
                        : 'translate(24px, -118px) rotate(18deg)',
                    opacity: castOffStep === 1 ? 1 : 0.2,
                  }}
                />
                <ArmorPlateCanvas
                  plate="CHEST_L"
                  scale={3.5}
                  style={{
                    position: 'absolute',
                    transition: 'transform 260ms ease-out, opacity 260ms ease-out',
                    transform:
                      castOffStep === 1
                        ? 'translate(-44px, 28px)'
                        : 'translate(-108px, 68px) rotate(-24deg)',
                    opacity: castOffStep === 1 ? 1 : 0.18,
                  }}
                />
                <ArmorPlateCanvas
                  plate="GAUNTLET"
                  scale={3.4}
                  style={{
                    position: 'absolute',
                    transition: 'transform 260ms ease-out, opacity 260ms ease-out',
                    transform:
                      castOffStep === 1
                        ? 'translate(62px, 26px)'
                        : 'translate(132px, 56px) rotate(28deg)',
                    opacity: castOffStep === 1 ? 1 : 0.18,
                  }}
                />
              </div>
            )}
          </div>

          <div className="relative z-10 mt-2 px-4 py-1.5 bg-[#0A1326]/95 border border-sky-400/80 text-center">
            <div
              className="text-sm sm:text-xl font-black tracking-[0.18em] text-sky-200"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {castOffStep === 0 ? 'MASKED FORM' : 'CAST OFF! CHANGE BEETLE!'}
            </div>
            <div className="text-[10px] sm:text-xs font-mono text-slate-300 tracking-widest">
              {castOffStep === 0 ? 'HEAVY ARMOR LOCKED' : 'RIDER FORM ENGAGED'}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          SIGNATURE PHASE 2: DIAGONAL TOKUSATSU SPLIT CUT-IN
          (Original Game Highlight Restored + ONE! TWO! THREE! -> RIDER KICK! Combined Right Here!)
         ================================================================= */}
      {uiPhase === 'CUTIN' && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050814] overflow-hidden">
          {/* Top Black Header Bar */}
          <div className="h-11 sm:h-14 bg-black border-b border-sky-400/50 flex items-center justify-center gap-3 shrink-0">
            <img
              src={KABUTO_EMBLEM}
              alt="Kabuto Emblem"
              className="w-6 h-6 sm:w-8 sm:h-8 object-contain pixelated"
            />
            <span
              className="text-sm sm:text-2xl font-black tracking-[0.2em] text-sky-200"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {skillName.toUpperCase()}
            </span>
          </div>

          {/* Diagonal Split Stage */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#040712]">
            {/* Upper-Left Crimson Kabuto FACE Panel */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#450A0A] via-[#991B1B]/80 to-[#0F172A]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 28%, 0 74%)' }}
            >
              <div className="absolute left-[4%] sm:left-[7%] top-[4%] w-[56vw] sm:w-[420px] max-w-[440px] h-[66%]">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary={accentCrimson}
                  accentSecondary={accentCyan}
                />
              </div>
            </div>

            {/* Lower-Right Slate/Electric Blue BELT_FOOT Panel (Real Pixel Belt — NO flat vector belt!) */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#082F49] via-[#0F172A] to-[#1E293B]"
              style={{ clipPath: 'polygon(0 74%, 100% 28%, 100% 100%, 0 100%)' }}
            >
              <div className="absolute right-[4%] sm:right-[6%] bottom-[4%] w-[68vw] sm:w-[500px] max-w-[520px] h-[64%]">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary={accentCyan}
                  accentSecondary="#E0F2FE"
                />
                {/* Crisp pulsing ring synchronized with each ONE / TWO / THREE press on the REAL pixel belt */}
                {cutinStep >= 1 && (
                  <div
                    key={cutinStep}
                    className="pointer-events-none absolute left-[24%] top-[34%] w-20 h-20 sm:w-28 sm:h-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 animate-ping"
                    style={{
                      borderColor: cutinStep === 4 ? '#FFFFFF' : accentCyan,
                      animationDuration: '0.45s',
                      animationIterationCount: 1,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Diagonal Crimson-to-Cyan Slash Ribbon (Hosts ONE! -> TWO! -> THREE! -> RIDER KICK!) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[142%] z-30 pointer-events-none -rotate-[13deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="py-2 sm:py-3 border-y-4 border-sky-200 flex flex-col items-center justify-center shadow-[0_0_28px_rgba(56,189,248,0.45)]"
                  style={{
                    background: isFinal
                      ? 'linear-gradient(90deg, #991B1B 0%, #DC2626 36%, #FACC15 70%, #78350F 100%)'
                      : 'linear-gradient(90deg, #7F1D1D 0%, #DC2626 32%, #0EA5E9 68%, #0C4A6E 100%)',
                  }}
                >
                  <span
                    key={cutinRibbonText}
                    className={`font-black italic tracking-[0.14em] text-white transition-transform duration-100 ${
                      cutinStep === 4
                        ? 'text-2xl sm:text-4xl md:text-5xl scale-105'
                        : 'text-2xl sm:text-4xl md:text-5xl'
                    }`}
                    style={{
                      fontFamily: 'var(--font-display)',
                      WebkitTextStroke: '1.5px #090A0F',
                      textShadow: '3px 3px 0 #090A0F',
                    }}
                  >
                    {cutinRibbonText}
                  </span>

                  {/* Sleek integrated 1 · 2 · 3 button indicator pips embedded inside the ribbon */}
                  <div className="mt-1.5 flex items-center gap-2.5">
                    {([1, 2, 3] as const).map((num) => {
                      const active = cutinStep >= num;
                      const current = cutinStep === num;
                      return (
                        <span
                          key={num}
                          className={`px-2 py-0.5 text-[10px] sm:text-xs font-mono font-black border transition-all duration-100 ${
                            current
                              ? 'bg-white border-white text-[#051226] scale-110'
                              : active
                                ? 'bg-sky-400 border-sky-100 text-[#051226]'
                                : 'bg-[#090D18]/75 border-sky-200/40 text-sky-200/50'
                          }`}
                        >
                          {num}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Black Footer Bar */}
          <div className="h-10 sm:h-12 bg-black border-t border-sky-400/50 flex items-center justify-center shrink-0">
            <span
              className="text-xs sm:text-xl font-bold tracking-[0.22em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              KAMEN RIDER KABUTO
            </span>
          </div>
        </div>
      )}

      {/* Brief Minimal Clock Up / Clock Over Callout (Top-Left Negative Space) */}
      {calloutText && uiPhase === 'ACTION' && (
        <div className="pointer-events-none fixed top-5 left-5 sm:left-10 z-[55]">
          <div
            className="text-lg sm:text-3xl font-black italic tracking-[0.22em]"
            style={{
              fontFamily: 'var(--font-display)',
              color: calloutText === 'CLOCK UP' ? '#E0F2FE' : '#FECACA',
              textShadow:
                calloutText === 'CLOCK UP'
                  ? `0 0 18px ${accentCyan}, 2px 2px 0 #020617`
                  : '0 0 16px rgba(220,38,38,0.85), 2px 2px 0 #020617',
            }}
          >
            {calloutText}
          </div>
          <div
            className="mt-1 h-[2px] w-24 sm:w-40"
            style={{
              background:
                calloutText === 'CLOCK UP'
                  ? `linear-gradient(90deg, ${accentCyan}, transparent)`
                  : 'linear-gradient(90deg, #DC2626, transparent)',
            }}
          />
        </div>
      )}

      {/* Phase 08 — Clean Heavenly Finish Title in Open Upper-Right Sky Space */}
      <div
        ref={finishTitleRef}
        className="pointer-events-none fixed right-[6%] sm:right-[9%] top-[16%] sm:top-[18%] z-[55] text-right will-change-transform"
        style={{ opacity: 0 }}
      >
        <div className="flex items-center justify-end gap-2.5 mb-1.5">
          <img
            src={KABUTO_EMBLEM}
            alt=""
            aria-hidden="true"
            className="w-6 h-6 sm:w-9 sm:h-9 object-contain opacity-95 pixelated"
          />
          <span
            className="text-2xl sm:text-5xl font-black italic tracking-[0.14em] text-white"
            style={{
              fontFamily: 'var(--font-display)',
              textShadow: `0 0 18px ${accentCrimson}, 3px 3px 0 #050811`,
            }}
          >
            {finishTitleText}
          </span>
        </div>
        <div
          className="ml-auto w-40 sm:w-64 h-[2px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentCyan}, ${accentCrimson})`,
          }}
        />
        <div
          className="mt-1.5 text-[10px] sm:text-xs font-mono font-bold tracking-[0.26em] text-sky-100"
          style={{ textShadow: '1px 1px 0 #050811' }}
        >
          WALKING THE PATH OF HEAVEN
        </div>
      </div>

      {/* Top-Right Controls (Always Accessible) */}
      <div className="absolute top-3 right-3 z-[90] flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => {
                const next = !prev;
                if (next) soundFx.stopKabutoAudio(80);
                return next;
              });
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#070D1B]/85 hover:bg-[#111D38]/95 border border-sky-400/65 text-sky-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#070D1B]/85 hover:bg-[#111D38]/95 border border-sky-300/75 text-sky-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sharp Blue-White Impact Flash Overlay */}
      <div
        ref={flashOverlayRef}
        className="pointer-events-none fixed inset-0 z-[70]"
        style={{
          opacity: 0,
          background: isFinal
            ? 'radial-gradient(circle at 66% 58%, rgba(255,255,255,0.95) 0%, rgba(250,204,21,0.55) 36%, rgba(56,189,248,0.28) 72%, transparent 100%)'
            : 'radial-gradient(circle at 66% 58%, rgba(255,255,255,0.96) 0%, rgba(56,189,248,0.62) 38%, rgba(14,165,233,0.28) 74%, transparent 100%)',
        }}
      />

      {/* Smooth Exit Fade Returning to Battle Camera */}
      <div
        ref={fadeOutRef}
        className="pointer-events-none fixed inset-0 z-[75] bg-[#050811]"
        style={{ opacity: 0 }}
      />
    </div>
  );
};

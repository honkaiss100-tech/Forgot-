// Focused Ex-Aid-style Camera Controller & Configurable Cue Timeline
// strictly scoped to Kamen Rider Zi-O Base Form (PR-003) — Time Break!
//
// AUDIO STATUS NOTE:
// No dedicated Kamen Rider Zi-O audio file exists in public/assets/.
// Cue timestamps live in ZIO_TIME_BREAK_CUES so real audio can be wired later.

export type ZioTimeBreakPhase = 'CHARGE' | 'CUTIN' | 'STRIKE' | 'IMPACT' | 'LAND';

export type ZioStrikeBeat = 'LEAP' | 'DIVE' | 'CONTACT' | 'LANDING' | 'VICTORY';

export interface ZioTimeBreakCueTimeline {
  chargeStartMs: number;
  cutinStartMs: number;
  strikeStartMs: number;
  diveStartMs: number;
  impactStartMs: number;
  hitStopDurationMs: number;
  landStartMs: number;
  victoryPoseMs: number;
  battleEndMs: number;
  codexExplosionStartMs: number;
  codexExplosionEndMs: number;
}

export const ZIO_TIME_BREAK_CUES: ZioTimeBreakCueTimeline = {
  chargeStartMs: 0,
  cutinStartMs: 1200,
  strikeStartMs: 2450,
  diveStartMs: 2920,
  impactStartMs: 3420,
  hitStopDurationMs: 95,
  landStartMs: 3980,
  victoryPoseMs: 4380,
  battleEndMs: 4820,
  codexExplosionStartMs: 4160,
  codexExplosionEndMs: 5350,
};

export interface ZioCameraState {
  phase: ZioTimeBreakPhase;
  beat: ZioStrikeBeat;
  isHitStop: boolean;
  // Core virtual camera framing
  scale: number;
  panX: number; // %
  panY: number; // %
  rollDeg: number;
  shakeX: number; // px
  shakeY: number; // px
  bgParallaxX: number; // px
  bgParallaxY: number; // px
  // Charge dolly
  chargeScale: number;
  chargeTiltDeg: number;
  // Cut-in panel push-in (banner locked & razor-sharp)
  cutinFaceScale: number;
  cutinFaceX: number;
  cutinBeltScale: number;
  cutinBeltX: number;
  // Actor & FX progress
  actorXvw: number;
  actorYpx: number;
  actorScale: number;
  beamProgress: number; // 0..1 diagonal streak reveal
  impactRingProgress: number; // 0..1 expanding clock ring
  impactFlashAlpha: number; // 0..0.45 restrained magenta flash
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInCubic = (t: number) => Math.pow(clamp(t), 3);
const easeInOutQuad = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

function pulseAt(ms: number, cueMs: number, attackMs = 35, decayMs = 240): number {
  const d = ms - cueMs;
  if (d < 0 || d > attackMs + decayMs) return 0;
  if (d <= attackMs) return easeOutCubic(d / Math.max(1, attackMs));
  return 1 - easeOutCubic((d - attackMs) / Math.max(1, decayMs));
}

export const NEUTRAL_ZIO_CAMERA: ZioCameraState = {
  phase: 'CHARGE',
  beat: 'LEAP',
  isHitStop: false,
  scale: 1,
  panX: 0,
  panY: 0,
  rollDeg: 0,
  shakeX: 0,
  shakeY: 0,
  bgParallaxX: 0,
  bgParallaxY: 0,
  chargeScale: 1,
  chargeTiltDeg: 0,
  cutinFaceScale: 1,
  cutinFaceX: 0,
  cutinBeltScale: 1,
  cutinBeltX: 0,
  actorXvw: -16,
  actorYpx: 0,
  actorScale: 1,
  beamProgress: 0,
  impactRingProgress: 0,
  impactFlashAlpha: 0,
};

export function getZioTimeBreakSpeedScale(speedMultiplier = 1): number {
  return speedMultiplier >= 2 ? 0.65 : 1;
}

export function getZioTimeBreakTotalDurationMs(
  speedMultiplier = 1,
  showExplosionInCutscene = false
): number {
  const baseMs = showExplosionInCutscene
    ? ZIO_TIME_BREAK_CUES.codexExplosionEndMs
    : ZIO_TIME_BREAK_CUES.battleEndMs;
  return Math.round(baseMs * getZioTimeBreakSpeedScale(speedMultiplier));
}

export function getZioPhaseAtMs(rawMs: number): ZioTimeBreakPhase {
  const c = ZIO_TIME_BREAK_CUES;
  if (rawMs < c.cutinStartMs) return 'CHARGE';
  if (rawMs < c.strikeStartMs) return 'CUTIN';
  if (rawMs < c.impactStartMs) return 'STRIKE';
  if (rawMs < c.landStartMs) return 'IMPACT';
  return 'LAND';
}

export function computeZioCameraState(
  rawMs: number,
  showExplosionInCutscene = false
): ZioCameraState {
  const c = ZIO_TIME_BREAK_CUES;
  const ms = Math.max(0, rawMs);
  const s: ZioCameraState = { ...NEUTRAL_ZIO_CAMERA };

  // =========================================================================
  // ACT 1 — CHARGE (0 – 1200ms): Ex-Aid style clean ring + slow dolly-in
  // =========================================================================
  if (ms < c.cutinStartMs) {
    const t = clamp(ms / c.cutinStartMs);
    const lock = pulseAt(ms, 420, 40, 260);
    s.phase = 'CHARGE';
    s.chargeScale = lerp(0.96, 1.15, easeInOutQuad(t)) + lock * 0.03;
    s.chargeTiltDeg = lerp(0, -1.6, easeInOutQuad(t));
    s.bgParallaxY = lerp(0, 12, t);
    s.shakeX = Math.sin(ms * 0.16) * lock * 1.6;
    s.shakeY = Math.cos(ms * 0.19) * lock * 1.2;
    return s;
  }

  // =========================================================================
  // ACT 2 — CUT-IN (1200 – 2450ms): Crisp diagonal pixel panel push-in
  // =========================================================================
  if (ms < c.strikeStartMs) {
    const t = clamp((ms - c.cutinStartMs) / (c.strikeStartMs - c.cutinStartMs));
    const slam = pulseAt(ms, c.cutinStartMs + 25, 50, 220);
    s.phase = 'CUTIN';
    s.cutinFaceScale = lerp(1.0, 1.12, easeOutCubic(t)) + slam * 0.025;
    s.cutinFaceX = lerp(-12, 8, easeOutCubic(t));
    s.cutinBeltScale = lerp(1.0, 1.10, easeOutCubic(t)) + slam * 0.025;
    s.cutinBeltX = lerp(14, -8, easeOutCubic(t));
    s.shakeX = Math.sin(ms * 0.16) * slam * 2.0;
    s.shakeY = Math.cos(ms * 0.18) * slam * 1.4;
    return s;
  }

  // =========================================================================
  // ACT 3A — STRIKE LEAP (2450 – 2920ms): Tilt-up tracking camera follows jump
  // =========================================================================
  if (ms < c.diveStartMs) {
    const t = clamp((ms - c.strikeStartMs) / (c.diveStartMs - c.strikeStartMs));
    const ease = easeOutCubic(t);
    s.phase = 'STRIKE';
    s.beat = 'LEAP';
    s.scale = lerp(1.04, 1.14, ease);
    s.panX = lerp(4.5, 2.5, ease);
    s.panY = lerp(2.0, -3.5, ease);
    s.rollDeg = lerp(0, 2.8, ease);
    s.actorXvw = lerp(-24, -18, ease);
    s.actorYpx = lerp(18, -118, ease);
    s.actorScale = lerp(0.95, 1.05, ease);
    s.beamProgress = lerp(0, 0.28, ease);
    s.bgParallaxX = lerp(18, 6, ease);
    s.bgParallaxY = lerp(-8, 28, ease);
    return s;
  }

  // =========================================================================
  // ACT 3B — STRIKE DIVE (2920 – 3420ms): Low-angle banking chase down beam
  // =========================================================================
  if (ms < c.impactStartMs) {
    const t = clamp((ms - c.diveStartMs) / (c.impactStartMs - c.diveStartMs));
    const accel = easeInCubic(t);
    s.phase = 'STRIKE';
    s.beat = 'DIVE';
    s.scale = lerp(1.12, 1.24, accel);
    s.panX = lerp(2.5, -2.2, accel);
    s.panY = lerp(-3.5, 1.5, accel);
    s.rollDeg = lerp(2.8, -3.6, easeOutCubic(t));
    s.actorXvw = lerp(-18, -2, accel);
    s.actorYpx = lerp(-118, -24, accel);
    s.actorScale = lerp(1.04, 1.16, accel);
    s.beamProgress = lerp(0.28, 1.0, easeOutCubic(t));
    s.bgParallaxX = lerp(6, -32, accel);
    s.bgParallaxY = lerp(28, -16, accel);
    s.shakeX = Math.sin(ms * 0.22) * accel * 1.8;
    s.shakeY = Math.cos(ms * 0.25) * accel * 1.2;
    return s;
  }

  // =========================================================================
  // ACT 3C — IMPACT (3420 – 3980ms): Tight punch-in + crisp directional shake
  // =========================================================================
  if (ms < c.landStartMs) {
    const d = ms - c.impactStartMs;
    const t = clamp(d / (c.landStartMs - c.impactStartMs));
    const hitPeak = pulseAt(ms, c.impactStartMs, 28, 290);
    s.phase = 'IMPACT';
    s.beat = 'CONTACT';
    s.isHitStop = d < c.hitStopDurationMs;
    s.scale = lerp(1.28, 1.10, easeOutCubic(t)) + hitPeak * 0.05;
    s.panX = lerp(-1.8, -0.5, easeOutCubic(t));
    s.panY = lerp(1.0, 0.2, easeOutCubic(t));
    s.rollDeg = lerp(-3.4, -0.8, easeOutCubic(t));
    s.actorXvw = lerp(-2, 16, easeOutCubic(t));
    s.actorYpx = lerp(-24, -6, easeOutCubic(t));
    s.actorScale = lerp(1.16, 1.06, easeOutCubic(t));
    s.beamProgress = 1;
    s.impactRingProgress = easeOutCubic(t);
    s.impactFlashAlpha = clamp(pulseAt(ms, c.impactStartMs, 22, 180) * 0.42);
    const amp = hitPeak * 10;
    s.shakeX = Math.sin(ms * 0.34) * amp;
    s.shakeY = Math.cos(ms * 0.39) * (amp * 0.65);
    s.bgParallaxX = lerp(-32, -12, t);
    s.bgParallaxY = lerp(-16, 0, t);
    return s;
  }

  // =========================================================================
  // ACT 3D — LANDING & VICTORY (3980 – 4820ms / 5350ms Codex preview)
  // Smooth pull-back to neutral framing as Zi-O lands past target.
  // =========================================================================
  const endMs = showExplosionInCutscene ? c.codexExplosionEndMs : c.battleEndMs;
  const t = clamp((ms - c.landStartMs) / Math.max(250, endMs - c.landStartMs));
  const ease = easeOutCubic(t);
  const isVictory = ms >= c.victoryPoseMs;
  const boomPeak = showExplosionInCutscene
    ? pulseAt(ms, c.codexExplosionStartMs, 36, 400)
    : 0;

  s.phase = 'LAND';
  s.beat = isVictory ? 'VICTORY' : 'LANDING';
  s.scale = lerp(1.10, 1.0, ease) + boomPeak * 0.03;
  s.panX = lerp(-0.5, 0, ease);
  s.panY = lerp(0.2, 0, ease);
  s.rollDeg = lerp(-0.8, 0, ease);
  s.actorXvw = lerp(16, 20, ease);
  s.actorYpx = 0;
  s.actorScale = 1;
  s.beamProgress = Math.max(0, 1 - t * 2.2);
  s.impactFlashAlpha = clamp(boomPeak * 0.34);
  s.shakeX = Math.sin(ms * 0.25) * boomPeak * 5;
  s.shakeY = Math.cos(ms * 0.29) * boomPeak * 3.5;
  s.bgParallaxX = lerp(-12, 0, ease);
  s.bgParallaxY = 0;
  return s;
}

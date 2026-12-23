// Camera Choreography & Configurable Audio Cue Timeline
// strictly scoped to Kamen Rider Fourze Base States (PR-010) — RIDER ROCKET DRILL KICK!
//
// AUDIO STATUS NOTE:
// No dedicated Kamen Rider Fourze audio file exists in public/assets/.
// All cue timestamps live in FOURZE_AUDIO_CUE_MAP so real audio can be wired later
// without modifying the camera choreography or finisher component.

import { FourzeFinisherFrameKey } from '../data/fourzeSpriteAssets';

export type FourzeFinisherPhase =
  | 'INTRO'
  | 'SWITCH_ACT'
  | 'LIMIT_BREAK'
  | 'ASCENT'
  | 'AERIAL_ROT'
  | 'DRILL_CLOSE'
  | 'KICK'
  | 'IMPACT'
  | 'RECOVERY';

export type FourzeKickBeat = 'A_LAUNCH' | 'B_CHASE' | 'C_SIDE' | 'D_IMPACT';

export interface FourzeAudioCueMap {
  introStartMs: number;
  switchActMs: number;
  rocketOnMs: number;
  drillOnMs: number;
  limitBreakMs: number;
  ignitionMs: number;
  aerialTurnMs: number;
  drillCloseMs: number;
  diveStartMs: number;
  impactMs: number;
  hitStopDurationMs: number;
  recoveryStartMs: number;
  victoryMs: number;
  battleEndMs: number;
  codexExplosionStartMs: number;
  codexExplosionEndMs: number;
}

export const FOURZE_AUDIO_CUE_MAP: FourzeAudioCueMap = {
  introStartMs: 0,
  switchActMs: 980,
  rocketOnMs: 1260,
  drillOnMs: 1760,
  limitBreakMs: 2080,
  ignitionMs: 3060,
  aerialTurnMs: 4060,
  drillCloseMs: 4920,
  diveStartMs: 5480,
  impactMs: 6520,
  hitStopDurationMs: 105,
  recoveryStartMs: 7340,
  victoryMs: 8060,
  battleEndMs: 8780,
  codexExplosionStartMs: 6900,
  codexExplosionEndMs: 9280,
};

export interface FourzeCameraState {
  phase: FourzeFinisherPhase;
  frameKey: FourzeFinisherFrameKey;
  kickBeat: FourzeKickBeat;
  isHitStop: boolean;
  // Virtual camera framing
  camScale: number;
  camPanX: number; // %
  camPanY: number; // %
  camRollDeg: number;
  shakeX: number; // px
  shakeY: number; // px
  // Background & perspective floor parallax
  bgParallaxX: number; // px
  bgParallaxY: number; // px
  floorOffsetYpx: number; // pushes floor downward during vertical rocket ascent
  floorTiltDeg: number;
  // Intro cut-in panels
  cutinFaceScale: number;
  cutinFaceX: number;
  cutinBeltScale: number;
  cutinBeltX: number;
  // Fourze actor position in camera stage (anchored at 50%, 66% ground baseline)
  actorXvw: number;
  actorYpx: number; // negative = UP into sky
  actorScale: number;
  actorTiltDeg: number; // subtle physical lean only; NEVER flips X!
  // Ground shadow reacts dynamically to altitude
  shadowScale: number;
  shadowOpacity: number;
  // Rocket nozzle exhaust & Drill spin FX intensities (0..1)
  rocketFlame: number;
  drillSpin: number;
  switchRingProgress: number; // 0..1 Limit Break activation ring
  diagonalStreakProgress: number; // 0..1
  impactRingProgress: number; // 0..1
  impactFlashAlpha: number; // capped <= 0.44, never whiteout
  landingDustProgress: number; // 0..1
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

export const NEUTRAL_FOURZE_CAMERA: FourzeCameraState = {
  phase: 'INTRO',
  frameKey: 'F01',
  kickBeat: 'A_LAUNCH',
  isHitStop: false,
  camScale: 1,
  camPanX: 0,
  camPanY: 0,
  camRollDeg: 0,
  shakeX: 0,
  shakeY: 0,
  bgParallaxX: 0,
  bgParallaxY: 0,
  floorOffsetYpx: 0,
  floorTiltDeg: 62,
  cutinFaceScale: 1,
  cutinFaceX: 0,
  cutinBeltScale: 1,
  cutinBeltX: 0,
  actorXvw: -22,
  actorYpx: 0,
  actorScale: 1,
  actorTiltDeg: 0,
  shadowScale: 1,
  shadowOpacity: 0.52,
  rocketFlame: 0,
  drillSpin: 0,
  switchRingProgress: 0,
  diagonalStreakProgress: 0,
  impactRingProgress: 0,
  impactFlashAlpha: 0,
  landingDustProgress: 0,
};

export function getFourzeSpeedScale(speedMultiplier = 1): number {
  return speedMultiplier >= 2 ? 0.64 : 1;
}

export function getFourzeTotalDurationMs(
  speedMultiplier = 1,
  showExplosionInCutscene = false
): number {
  const baseMs = showExplosionInCutscene
    ? FOURZE_AUDIO_CUE_MAP.codexExplosionEndMs
    : FOURZE_AUDIO_CUE_MAP.battleEndMs;
  return Math.round(baseMs * getFourzeSpeedScale(speedMultiplier));
}

export function getFourzePhaseAtMs(rawMs: number): FourzeFinisherPhase {
  const c = FOURZE_AUDIO_CUE_MAP;
  if (rawMs < c.switchActMs) return 'INTRO';
  if (rawMs < c.limitBreakMs) return 'SWITCH_ACT';
  if (rawMs < c.ignitionMs) return 'LIMIT_BREAK';
  if (rawMs < c.aerialTurnMs) return 'ASCENT';
  if (rawMs < c.drillCloseMs) return 'AERIAL_ROT';
  if (rawMs < c.diveStartMs) return 'DRILL_CLOSE';
  if (rawMs < c.impactMs) return 'KICK';
  if (rawMs < c.recoveryStartMs) return 'IMPACT';
  return 'RECOVERY';
}

export function computeFourzeCameraState(
  rawMs: number,
  showExplosionInCutscene = false
): FourzeCameraState {
  const c = FOURZE_AUDIO_CUE_MAP;
  const ms = Math.max(0, rawMs);
  const s: FourzeCameraState = { ...NEUTRAL_FOURZE_CAMERA };

  // =========================================================================
  // 1. INTRO (0 – 980ms): Dramatic crisp pixel-art diagonal cut-in push-in
  // =========================================================================
  if (ms < c.switchActMs) {
    const t = clamp(ms / c.switchActMs);
    const slam = pulseAt(ms, 40, 48, 240);
    s.phase = 'INTRO';
    s.frameKey = 'F01';
    s.cutinFaceScale = lerp(1.0, 1.14, easeOutCubic(t)) + slam * 0.03;
    s.cutinFaceX = lerp(-14, 10, easeOutCubic(t));
    s.cutinBeltScale = lerp(1.0, 1.12, easeOutCubic(t)) + slam * 0.025;
    s.cutinBeltX = lerp(14, -10, easeOutCubic(t));
    s.shakeX = Math.sin(ms * 0.16) * slam * 2.2;
    s.shakeY = Math.cos(ms * 0.19) * slam * 1.4;
    return s;
  }

  // =========================================================================
  // 2. SWITCH ACTIVATION (980 – 2080ms): F01 -> F02 -> F03 -> F04
  // Medium framing smoothly pushing in toward Driver & modules
  // =========================================================================
  if (ms < c.limitBreakMs) {
    const t = clamp((ms - c.switchActMs) / (c.limitBreakMs - c.switchActMs));
    const ease = easeInOutQuad(t);
    s.phase = 'SWITCH_ACT';
    s.frameKey = t < 0.22 ? 'F01' : t < 0.50 ? 'F02' : t < 0.78 ? 'F03' : 'F04';
    const rockPulse = pulseAt(ms, c.rocketOnMs, 35, 190);
    const drillPulse = pulseAt(ms, c.drillOnMs, 35, 190);
    s.camScale = lerp(1.0, 1.18, ease) + (rockPulse + drillPulse) * 0.025;
    s.camPanX = lerp(6.0, 4.2, ease);
    s.camPanY = lerp(0.5, 2.5, ease);
    s.actorXvw = lerp(-24, -20, ease);
    s.actorYpx = 0;
    s.actorScale = 1.04;
    s.switchRingProgress = t > 0.45 ? clamp((t - 0.45) / 0.55) : 0;
    s.drillSpin = t >= 0.72 ? clamp((t - 0.72) / 0.28) * 0.45 : 0;
    s.rocketFlame = t >= 0.24 && t < 0.75 ? 0.2 : t >= 0.75 ? 0.35 : 0;
    s.bgParallaxX = lerp(8, 2, ease);
    s.shakeX = Math.sin(ms * 0.2) * (rockPulse + drillPulse) * 1.8;
    return s;
  }

  // =========================================================================
  // 3. LIMIT BREAK PREP (2080 – 3060ms): F05 -> F06 -> F07 -> F08
  // Low-angle hero stance, orange aura ring, rising rumble
  // =========================================================================
  if (ms < c.ignitionMs) {
    const t = clamp((ms - c.limitBreakMs) / (c.ignitionMs - c.limitBreakMs));
    const ease = easeInOutQuad(t);
    s.phase = 'LIMIT_BREAK';
    s.frameKey = t < 0.25 ? 'F05' : t < 0.50 ? 'F06' : t < 0.74 ? 'F07' : 'F08';
    const lock = pulseAt(ms, c.limitBreakMs + 60, 45, 240);
    s.camScale = lerp(1.18, 1.28, ease) + lock * 0.04;
    s.camPanX = lerp(4.2, 5.2, ease);
    s.camPanY = lerp(2.5, 4.2, ease);
    s.camRollDeg = lerp(0, -1.8, ease);
    s.actorXvw = lerp(-20, -23, ease);
    s.actorYpx = 0;
    s.actorScale = 1.08;
    s.switchRingProgress = 1;
    s.rocketFlame = lerp(0.32, 0.72, ease);
    s.drillSpin = lerp(0.45, 0.88, ease);
    s.bgParallaxY = lerp(0, 14, ease);
    const rumble = lerp(0.6, 2.2, ease) + lock * 1.6;
    s.shakeX = Math.sin(ms * 0.24) * rumble;
    s.shakeY = Math.cos(ms * 0.28) * rumble * 0.7;
    return s;
  }

  // =========================================================================
  // 4. ROCKET IGNITION & VERTICAL ASCENT (3060 – 4060ms): F09 -> F10 -> F11 -> F12
  // Ground-level low angle tilting UP while floor drops away & shadow shrinks
  // =========================================================================
  if (ms < c.aerialTurnMs) {
    const t = clamp((ms - c.ignitionMs) / (c.aerialTurnMs - c.ignitionMs));
    const climb = easeOutCubic(t);
    const boom = pulseAt(ms, c.ignitionMs, 36, 260);
    s.phase = 'ASCENT';
    s.frameKey = t < 0.16 ? 'F09' : t < 0.44 ? 'F10' : t < 0.72 ? 'F11' : 'F12';
    s.camScale = lerp(1.18, 1.02, climb) + boom * 0.04;
    s.camPanX = lerp(5.0, 2.0, climb);
    s.camPanY = lerp(4.0, -5.5, climb);
    s.camRollDeg = lerp(-1.8, 2.6, climb);
    s.actorXvw = lerp(-23, -18, climb);
    s.actorYpx = lerp(0, -168, climb);
    s.actorScale = lerp(1.06, 0.94, climb);
    s.actorTiltDeg = lerp(0, -6, climb);
    s.shadowScale = lerp(1.0, 0.28, climb);
    s.shadowOpacity = lerp(0.52, 0.10, climb);
    s.floorOffsetYpx = lerp(0, 128, climb);
    s.floorTiltDeg = lerp(62, 74, climb);
    s.rocketFlame = lerp(0.95, 1.0, climb);
    s.drillSpin = 0.65;
    s.bgParallaxX = lerp(0, -24, climb);
    s.bgParallaxY = lerp(14, 132, climb);
    s.shakeX = Math.sin(ms * 0.26) * (boom * 3.8 + 1.1);
    s.shakeY = Math.cos(ms * 0.30) * (boom * 2.8 + 0.8);
    return s;
  }

  // =========================================================================
  // 5. AERIAL TRANSITION & BODY ROTATION (4060 – 4920ms): F13 -> F14 -> F15 -> F16
  // High-angle 3/4 view revealing enemy below while swinging Drill leg forward
  // =========================================================================
  if (ms < c.drillCloseMs) {
    const t = clamp((ms - c.aerialTurnMs) / (c.drillCloseMs - c.aerialTurnMs));
    const ease = easeInOutQuad(t);
    s.phase = 'AERIAL_ROT';
    s.frameKey = t < 0.24 ? 'F13' : t < 0.48 ? 'F14' : t < 0.74 ? 'F15' : 'F16';
    s.camScale = lerp(1.02, 1.18, ease);
    s.camPanX = lerp(2.0, 1.2, ease);
    s.camPanY = lerp(-5.5, -2.5, ease);
    s.camRollDeg = lerp(2.6, 5.2, ease);
    s.actorXvw = lerp(-18, -22, ease);
    s.actorYpx = lerp(-168, -142, ease);
    s.actorScale = lerp(0.94, 1.08, ease);
    s.actorTiltDeg = lerp(-6, 8, ease);
    s.shadowScale = lerp(0.28, 0.34, ease);
    s.shadowOpacity = lerp(0.10, 0.14, ease);
    s.floorOffsetYpx = lerp(128, 68, ease);
    s.floorTiltDeg = lerp(74, 58, ease);
    s.rocketFlame = lerp(0.85, 0.95, ease);
    s.drillSpin = lerp(0.65, 1.0, ease);
    s.bgParallaxX = lerp(-24, -46, ease);
    s.bgParallaxY = lerp(132, 82, ease);
    s.shakeX = Math.sin(ms * 0.22) * 1.1;
    return s;
  }

  // =========================================================================
  // 6. DRILL MODULE CLOSE-UP (4920 – 5480ms): Dedicated F16 drill-tip push-in
  // Spiraling drill rotation FX overlay anchored on drill axis (NOT body spin!)
  // =========================================================================
  if (ms < c.diveStartMs) {
    const t = clamp((ms - c.drillCloseMs) / (c.diveStartMs - c.drillCloseMs));
    const snap = pulseAt(ms, c.drillCloseMs + 15, 30, 180);
    s.phase = 'DRILL_CLOSE';
    s.frameKey = 'F16';
    s.camScale = lerp(1.0, 1.18, easeOutCubic(t)) + snap * 0.04;
    s.camPanX = 0;
    s.camPanY = 0;
    s.camRollDeg = -4.5;
    s.drillSpin = 1.0;
    s.rocketFlame = 0.88;
    s.shakeX = Math.sin(ms * 0.35) * (1.8 + snap * 2.5);
    s.shakeY = Math.cos(ms * 0.40) * (1.2 + snap * 1.8);
    return s;
  }

  // =========================================================================
  // 7. RIDER ROCKET DRILL KICK DIVE (5480 – 6520ms): F17 -> F18
  // Single continuous diagonal dive trajectory with 4 smooth camera beats
  // =========================================================================
  if (ms < c.impactMs) {
    const t = clamp((ms - c.diveStartMs) / (c.impactMs - c.diveStartMs));
    const accel = easeInCubic(t);
    s.phase = 'KICK';
    s.frameKey = t < 0.62 ? 'F17' : 'F18';
    s.kickBeat =
      t < 0.24 ? 'A_LAUNCH' : t < 0.50 ? 'B_CHASE' : t < 0.78 ? 'C_SIDE' : 'D_IMPACT';

    // Continuous diagonal plunge from upper-left to enemy center-right
    s.actorXvw = lerp(-28, 3.5, accel);
    s.actorYpx = lerp(-152, -26, accel);
    s.actorScale = lerp(1.04, 1.24, easeOutCubic(t));
    s.actorTiltDeg = lerp(4, 10, accel);
    s.shadowScale = lerp(0.32, 0.92, accel);
    s.shadowOpacity = lerp(0.14, 0.48, accel);
    s.floorOffsetYpx = lerp(64, 0, easeOutCubic(t));
    s.floorTiltDeg = lerp(58, 62, easeOutCubic(t));

    // 4-beat dynamic chase camera
    if (s.kickBeat === 'A_LAUNCH') {
      const bt = t / 0.24;
      s.camScale = lerp(1.08, 1.15, bt);
      s.camPanX = lerp(4.2, 2.5, bt);
      s.camPanY = lerp(-4.5, -2.5, bt);
      s.camRollDeg = lerp(4.2, 1.8, bt);
    } else if (s.kickBeat === 'B_CHASE') {
      const bt = (t - 0.24) / 0.26;
      s.camScale = lerp(1.15, 1.24, bt);
      s.camPanX = lerp(2.5, 0.2, bt);
      s.camPanY = lerp(-2.5, -0.5, bt);
      s.camRollDeg = lerp(1.8, -2.2, bt);
    } else if (s.kickBeat === 'C_SIDE') {
      const bt = (t - 0.50) / 0.28;
      s.camScale = lerp(1.24, 1.20, bt);
      s.camPanX = lerp(0.2, -1.8, bt);
      s.camPanY = lerp(-0.5, 0.8, bt);
      s.camRollDeg = lerp(-2.2, -3.8, bt);
    } else {
      const bt = (t - 0.78) / 0.22;
      s.camScale = lerp(1.20, 1.32, bt);
      s.camPanX = lerp(-1.8, -3.4, bt);
      s.camPanY = lerp(0.8, 1.6, bt);
      s.camRollDeg = lerp(-3.8, -2.4, bt);
    }

    s.diagonalStreakProgress = easeOutCubic(t);
    s.rocketFlame = 1.0;
    s.drillSpin = 1.0;
    s.bgParallaxX = lerp(-46, -108, accel);
    s.bgParallaxY = lerp(82, -18, accel);
    s.shakeX = Math.sin(ms * 0.30) * lerp(0.8, 2.8, accel);
    s.shakeY = Math.cos(ms * 0.34) * lerp(0.6, 2.0, accel);
    return s;
  }

  // =========================================================================
  // 8. IMPACT & LIMIT BREAK BURST (6520 – 7340ms): F19 -> F20
  // Crisp hit-stop + drill piercing contact + directional shake + shockwaves
  // =========================================================================
  if (ms < c.recoveryStartMs) {
    const d = ms - c.impactMs;
    const t = clamp(d / (c.recoveryStartMs - c.impactMs));
    const hitPeak = pulseAt(ms, c.impactMs, 26, 320);
    const boomPeak = showExplosionInCutscene
      ? pulseAt(ms, c.codexExplosionStartMs, 36, 380)
      : 0;
    s.phase = 'IMPACT';
    s.frameKey = t < 0.56 ? 'F19' : 'F20';
    s.isHitStop = d < c.hitStopDurationMs;
    s.camScale = lerp(1.34, 1.12, easeOutCubic(t)) + hitPeak * 0.06;
    s.camPanX = lerp(-3.2, -1.2, easeOutCubic(t));
    s.camPanY = lerp(1.4, 0.4, easeOutCubic(t));
    s.camRollDeg = lerp(-2.8, -0.6, easeOutCubic(t));
    s.actorXvw = lerp(3.5, 11.5, easeOutCubic(t));
    s.actorYpx = lerp(-26, -10, easeOutCubic(t));
    s.actorScale = lerp(1.24, 1.08, easeOutCubic(t));
    s.actorTiltDeg = lerp(8, 2, easeOutCubic(t));
    s.shadowScale = 0.96;
    s.shadowOpacity = 0.48;
    s.diagonalStreakProgress = Math.max(0, 1 - t * 0.6);
    s.rocketFlame = lerp(0.95, 0.35, t);
    s.drillSpin = lerp(1.0, 0.5, t);
    s.impactRingProgress = easeOutCubic(t);
    s.impactFlashAlpha = clamp(Math.max(hitPeak * 0.44, boomPeak * 0.36));
    const amp = hitPeak * 11 + boomPeak * 6;
    s.shakeX = Math.sin(ms * 0.36) * amp;
    s.shakeY = Math.cos(ms * 0.41) * amp * 0.68;
    s.bgParallaxX = lerp(-108, -72, t);
    s.bgParallaxY = lerp(-18, 0, t);
    return s;
  }

  // =========================================================================
  // 9. LANDING, RECOVERY & UCHUU KITAAA!! (7340 – 8780ms / 9280ms Codex)
  // Smooth pull-back to neutral framing
  // =========================================================================
  const endMs = showExplosionInCutscene ? c.codexExplosionEndMs : c.battleEndMs;
  const t = clamp((ms - c.recoveryStartMs) / Math.max(250, endMs - c.recoveryStartMs));
  const ease = easeOutCubic(t);
  const sub = ms - c.recoveryStartMs;
  s.phase = 'RECOVERY';
  s.frameKey =
    ms >= c.victoryMs ? 'F24' : sub < 240 ? 'F21' : sub < 500 ? 'F22' : 'F23';
  s.camScale = lerp(1.12, 1.0, ease);
  s.camPanX = lerp(-1.2, 0, ease);
  s.camPanY = lerp(0.4, 0, ease);
  s.camRollDeg = lerp(-0.6, 0, ease);
  s.actorXvw = lerp(11.5, 22, ease);
  s.actorYpx = 0;
  s.actorScale = lerp(1.04, 1.02, ease);
  s.actorTiltDeg = 0;
  s.shadowScale = 1.0;
  s.shadowOpacity = 0.52;
  s.landingDustProgress = clamp(sub / 520);
  s.diagonalStreakProgress = Math.max(0, 1 - t * 3.0);
  s.bgParallaxX = lerp(-72, 0, ease);
  s.bgParallaxY = 0;
  return s;
}

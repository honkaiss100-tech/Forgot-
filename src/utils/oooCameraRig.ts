// Dedicated 2.5D Cinematic Camera Controller scoped strictly to Kamen Rider OOO — TaToBa Combo.
// MASTER CLOCK: Actual audio playback position (trackMs) of ooo_tatoba_kick.mp3 (11.750s).
// Verified waveform cue peaks from public/assets/aistudio/ooo_tatoba_kick.mp3:
//   0.00–3.90s  Standby beats (~1.10s, 1.95s, 2.75s, 3.60s)
//   4.05s       Taka O-Scanner sweep
//   4.65s       Tora O-Scanner sweep (peak ~4.65s)
//   5.25s       Batta O-Scanner sweep (peak ~5.15–5.45s)
//   5.95s       "SCANNING..." vocal surge (~5.95–6.05s)
//   6.50s       "CHARGE!!" track max RMS peak (0.27 at 6.50–6.65s), dramatic silence 6.90–7.20s
//   7.35s       High Leap & 3 Core Medal Rings materialize (peak 7.35–7.55s)
//   7.85s       Mid-air aim & ring perspective alignment
//   8.35s       Diagonal Cut-In burst (peak 8.40–8.80s)
//   9.25s       Diving Charge through Red (9.27s) -> Yellow (9.40s) -> Green (9.53s) rings
//   9.45s       TaToBa Kick pose lock
//   9.70s       Impact sound surge (9.70–9.95s) — strongest zoom & directional shake
//   10.15s      Pass & kneeling recovery landing
//   10.50s      Explosion boom (secondary surge ~10.70s), natural fade through 11.70s

export interface OooCameraState {
  scale: number;
  panX: number; // % viewport shift
  panY: number; // % viewport shift
  tiltXDeg: number; // simulated vertical camera pitch (low/high angle)
  rollDeg: number; // subtle directional banking
  perspectivePx: number;
  shakeX: number; // px
  shakeY: number; // px
  bgParallaxX: number; // px
  bgParallaxY: number; // px
  floorShiftY: number; // px
  particleParallaxX: number; // px
  particleParallaxY: number; // px
  // Scoped cut-in artwork push-in (banner remains crisp & stationary)
  cutinFaceScale: number;
  cutinFaceX: number; // px
  cutinBeltScale: number;
  cutinBeltX: number; // px
  // Depth-scaled Core Medal ring transforms (Taka, Tora, Batta)
  ringDepthScale: [number, number, number];
  ringShiftX: [number, number, number]; // px
  ringShiftY: [number, number, number]; // px
  ringPulse: [number, number, number]; // 0..1 highlight pulse
  // Sync emphasis intensities
  chargePeakGlow: number; // 0..1
  impactFlashBoost: number; // 0..1
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInCubic = (t: number) => Math.pow(clamp(t), 3);
const easeInOutQuad = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

/** Smooth decaying camera impulse peaking shortly after `cueMs`. */
function pulseAt(ms: number, cueMs: number, attackMs = 55, decayMs = 280): number {
  const d = ms - cueMs;
  if (d < 0 || d > attackMs + decayMs) return 0;
  if (d <= attackMs) return easeOutCubic(d / Math.max(1, attackMs));
  return 1 - easeOutCubic((d - attackMs) / Math.max(1, decayMs));
}

export const NEUTRAL_OOO_CAMERA: OooCameraState = {
  scale: 1,
  panX: 0,
  panY: 0,
  tiltXDeg: 0,
  rollDeg: 0,
  perspectivePx: 900,
  shakeX: 0,
  shakeY: 0,
  bgParallaxX: 0,
  bgParallaxY: 0,
  floorShiftY: 0,
  particleParallaxX: 0,
  particleParallaxY: 0,
  cutinFaceScale: 1,
  cutinFaceX: 0,
  cutinBeltScale: 1,
  cutinBeltX: 0,
  ringDepthScale: [1, 1, 1],
  ringShiftX: [0, 0, 0],
  ringShiftY: [0, 0, 0],
  ringPulse: [0, 0, 0],
  chargePeakGlow: 0,
  impactFlashBoost: 0,
};

/**
 * Compute deterministic 2.5D virtual camera transform from the audio master clock (`trackMs`).
 * Never mutates game state, hitboxes, damage math, or audio playback.
 */
export function computeOooCameraState(
  trackMs: number,
  showExplosionInCutscene: boolean
): OooCameraState {
  const ms = Math.max(0, trackMs);
  const state: OooCameraState = {
    ...NEUTRAL_OOO_CAMERA,
    ringDepthScale: [1, 1, 1],
    ringShiftX: [0, 0, 0],
    ringShiftY: [0, 0, 0],
    ringPulse: [0, 0, 0],
  };

  // =========================================================================
  // PHASE A — O SCANNER ACTIVATION (0.00s – 7.35s)
  // =========================================================================
  if (ms < 7350) {
    // Smooth dolly toward OOO & Driver across standby intro
    const dollyT = easeInOutQuad(clamp(ms / 4000));
    state.scale = lerp(1.0, 1.09, dollyT);
    state.panX = lerp(0, 2.2, dollyT);
    state.panY = lerp(0, 1.2, dollyT);
    state.tiltXDeg = lerp(0, 1.2, dollyT);
    state.rollDeg = lerp(0, -0.8, dollyT);

    // Subtle rhythmic breathing tied to verified standby beats in ooo_tatoba_kick.mp3
    const standbyBeat =
      pulseAt(ms, 1100, 70, 320) * 0.45 +
      pulseAt(ms, 1950, 70, 320) * 0.55 +
      pulseAt(ms, 2750, 70, 320) * 0.65 +
      pulseAt(ms, 3600, 70, 340) * 0.75;
    state.scale += standbyBeat * 0.014;

    // Synchronized Core Medal scan pulses (Taka 4.05s, Tora 4.65s, Batta 5.25s)
    const pTaka = pulseAt(ms, 4050, 45, 290);
    const pTora = pulseAt(ms, 4650, 45, 290);
    const pBatta = pulseAt(ms, 5250, 45, 310);
    const scanPulse = Math.max(pTaka, pTora, pBatta);

    if (ms >= 4050) {
      const scanDolly = easeOutCubic(clamp((ms - 4050) / 1500));
      state.scale += scanDolly * 0.04 + scanPulse * 0.036;
      state.panX += pTaka * 0.8 + pTora * 0.2 - pBatta * 0.5;
      state.rollDeg += pTaka * -1.1 + pTora * 0.7 + pBatta * -1.2;
      state.shakeX = Math.sin(ms * 0.09) * scanPulse * 1.8;
      state.shakeY = Math.cos(ms * 0.11) * scanPulse * 1.4;
    }

    // "SCANNING..." (5.95s) -> "CHARGE!!" (6.50s max track peak 0.27!) -> breath pull-back (6.90–7.20s)
    if (ms >= 5950) {
      const vocalT = easeOutCubic(clamp((ms - 5950) / 480));
      const peakHit = pulseAt(ms, 6500, 55, 420);
      const silencePull = ms >= 6850 ? easeInOutQuad(clamp((ms - 6850) / 420)) : 0;

      state.scale += vocalT * 0.045 + peakHit * 0.065 - silencePull * 0.085;
      state.panY -= vocalT * 1.2 + peakHit * 0.8;
      state.rollDeg += Math.sin((ms - 5950) * 0.012) * peakHit * 1.4;
      state.chargePeakGlow = clamp(vocalT * 0.45 + peakHit * 0.9);
      state.shakeX += Math.sin(ms * 0.16) * peakHit * 3.4;
      state.shakeY += Math.cos(ms * 0.19) * peakHit * 2.6;
    }

    state.bgParallaxX = -state.panX * 4.5;
    state.bgParallaxY = -state.panY * 4.0;
    state.particleParallaxX = state.panX * 6;
    state.particleParallaxY = state.panY * 5;
    state.floorShiftY = state.panY * 5.5;
    return state;
  }

  // =========================================================================
  // PHASE C & D — HIGH LEAP & CORE MEDAL RINGS (7.35s – 8.35s)
  // =========================================================================
  if (ms < 8350) {
    const t = clamp((ms - 7350) / 1000);
    const jumpBurst = pulseAt(ms, 7350, 60, 340);
    const aimLock = easeInOutQuad(clamp((ms - 7850) / 450));

    // Heroic low-angle vertical tracking widening FOV to convey jump height
    state.scale = lerp(1.16, 1.04, easeOutCubic(t)) + jumpBurst * 0.035;
    state.panX = lerp(3.0, -2.5, easeInOutQuad(t));
    state.panY = lerp(4.5, -2.2, easeOutCubic(t));
    state.tiltXDeg = lerp(5.5, 1.2, easeOutCubic(t));
    state.rollDeg = lerp(-1.8, 1.4, aimLock);
    state.perspectivePx = lerp(680, 960, t);

    // 2.5D vertical parallax makes OOO appear to ascend high above the arena floor
    state.bgParallaxX = lerp(18, -16, t);
    state.bgParallaxY = lerp(-34, 28, easeOutCubic(t));
    state.floorShiftY = lerp(6, 56, easeOutCubic(t));
    state.particleParallaxX = lerp(-12, 18, t);
    state.particleParallaxY = lerp(-24, 34, easeOutCubic(t));

    // Progressive depth scaling along flight path (Taka closest/largest -> Tora mid -> Batta deepest)
    const ringEmergence = easeOutCubic(clamp(t * 1.6));
    state.ringDepthScale = [
      lerp(0.65, 1.16, ringEmergence),
      lerp(0.55, 1.0, ringEmergence),
      lerp(0.45, 0.84, ringEmergence),
    ];
    state.ringShiftX = [
      lerp(-22, -10, aimLock),
      lerp(-10, 0, aimLock),
      lerp(4, 14, aimLock),
    ];
    state.ringShiftY = [
      lerp(18, -6, aimLock),
      lerp(10, 2, aimLock),
      lerp(2, 12, aimLock),
    ];
    state.ringPulse = [
      pulseAt(ms, 7420, 45, 280),
      pulseAt(ms, 7560, 45, 280),
      pulseAt(ms, 7700, 45, 280),
    ];

    state.shakeX = Math.sin(ms * 0.1) * jumpBurst * 2.0;
    state.shakeY = Math.cos(ms * 0.12) * jumpBurst * 2.2;
    return state;
  }

  // =========================================================================
  // PHASE B — SCANNING CHARGE CUT-IN (8.35s – 9.25s)
  // =========================================================================
  if (ms < 9250) {
    const t = clamp((ms - 8350) / 900);
    const slam = pulseAt(ms, 8350, 50, 260);
    // Controlled push-in emphasizing helmet eyes & Driver belt without altering banner!
    state.scale = 1.0;
    state.cutinFaceScale = lerp(1.02, 1.16, easeOutCubic(t)) + slam * 0.04;
    state.cutinFaceX = lerp(-18, 12, easeOutCubic(t));
    state.cutinBeltScale = lerp(1.02, 1.14, easeOutCubic(t)) + slam * 0.03;
    state.cutinBeltX = lerp(18, -10, easeOutCubic(t));
    state.bgParallaxX = lerp(-14, 14, t);
    state.bgParallaxY = lerp(-8, 6, t);
    state.chargePeakGlow = 0.35 + slam * 0.45;
    state.shakeX = Math.sin(ms * 0.14) * slam * 2.2;
    state.shakeY = Math.cos(ms * 0.16) * slam * 1.8;
    return state;
  }

  // =========================================================================
  // PHASE E — TATOBA KICK CHASE CAMERA (9.25s – 9.70s)
  // =========================================================================
  if (ms < 9700) {
    const t = clamp((ms - 9250) / 450);
    const accel = easeInCubic(t);

    // Chase camera accelerates along diagonal kick trajectory w/ controlled banking
    state.scale = lerp(1.02, 1.18, accel);
    state.panX = lerp(4.0, -5.5, accel);
    state.panY = lerp(-2.5, 1.8, accel);
    state.rollDeg = lerp(-1.2, -3.2, easeOutCubic(t));
    state.tiltXDeg = lerp(2.0, -1.0, t);
    state.perspectivePx = lerp(880, 680, accel);

    // Synchronized mini-pulses as OOO passes through Taka (9.27s) -> Tora (9.40s) -> Batta (9.53s) rings
    const r0 = pulseAt(ms, 9270, 25, 130);
    const r1 = pulseAt(ms, 9400, 25, 130);
    const r2 = pulseAt(ms, 9530, 25, 130);
    state.ringPulse = [r0, r1, r2];
    state.scale += (r0 + r1 + r2) * 0.022;

    state.bgParallaxX = lerp(-18, 36, accel);
    state.bgParallaxY = lerp(12, -18, accel);
    state.particleParallaxX = lerp(20, -40, accel);
    state.particleParallaxY = lerp(-10, 14, accel);
    state.floorShiftY = lerp(24, 0, t);

    const anyRing = Math.max(r0, r1, r2);
    state.shakeX = Math.sin(ms * 0.22) * anyRing * 2.4;
    state.shakeY = Math.cos(ms * 0.25) * anyRing * 2.0;
    return state;
  }

  // =========================================================================
  // PHASE F & G — FINAL IMPACT (9.70s) & CINEMATIC RECOVERY (10.15s – 11.75s)
  // =========================================================================
  const endMs = showExplosionInCutscene ? 11700 : 10500;
  const hitPeak = pulseAt(ms, 9700, 40, 380); // Primary impact peak verified in audio (9.70–9.95s)
  const boomPeak = showExplosionInCutscene ? pulseAt(ms, 10500, 45, 520) : 0; // Secondary explosion boom (10.50–10.75s)
  const recoverT = easeOutCubic(clamp((ms - 10150) / Math.max(400, endMs - 10150)));

  // Impact zoom locks onto enemy contact zone, then smoothly pulls back to neutral framing
  state.scale = lerp(1.18, 1.0, recoverT) + hitPeak * 0.1 + boomPeak * 0.07;
  state.panX = lerp(3.8, 0, recoverT) + hitPeak * 1.4; // gently centers enemy on left-mid at impact
  state.panY = lerp(1.2, 0, recoverT);
  state.rollDeg = lerp(-2.6, 0, recoverT) + hitPeak * -1.4 + boomPeak * 1.1;
  state.tiltXDeg = lerp(-1.2, 0, recoverT);

  // Strongest directional shake precisely at actual impact sound peak (9.70s) & explosion (10.50s)
  const shakeAmp = hitPeak * 11.5 + boomPeak * 9.0;
  state.shakeX = Math.sin(ms * 0.28) * shakeAmp;
  state.shakeY = Math.cos(ms * 0.31) * (shakeAmp * 0.72);

  state.impactFlashBoost = clamp(hitPeak * 0.75 + boomPeak * 0.85);
  state.bgParallaxX = lerp(26, 0, recoverT);
  state.bgParallaxY = lerp(-10, 0, recoverT);
  state.particleParallaxX = lerp(-22, 0, recoverT);
  state.particleParallaxY = lerp(8, 0, recoverT);
  state.floorShiftY = lerp(4, 0, recoverT);

  return state;
}

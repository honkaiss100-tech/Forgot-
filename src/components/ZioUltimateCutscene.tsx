import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  ZIO_ALL_POSE_ASSETS,
  preloadZioCombatSprites,
} from '../data/zioSpriteAssets';
import {
  ZIO_TIME_BREAK_CUES,
  ZioCameraState,
  ZioStrikeBeat,
  ZioTimeBreakPhase,
  computeZioCameraState,
  getZioPhaseAtMs,
  getZioTimeBreakSpeedScale,
  getZioTimeBreakTotalDurationMs,
} from '../utils/zioCameraRig';
import { soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const ACCENT_PRIMARY = '#EC4899';
const ACCENT_SECONDARY = '#E2E8F0';
const ACTOR_SCALE = 1.45; // Balanced 128px -> ~185px heroic screen presence matching Ex-Aid

export function getZioUltimateDurationMs(speedMultiplier = 1): number {
  return getZioTimeBreakTotalDurationMs(speedMultiplier, false);
}

const PIXEL_SPARKS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  leftPct: ((i * 23 + 9) % 88) + 6,
  delayMs: (i * 130) % 950,
  sizePx: i % 3 === 0 ? 5 : 4,
  color: i % 2 === 0 ? ACCENT_PRIMARY : ACCENT_SECONDARY,
}));

export const ZioUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  speedMultiplier = 1,
  targetEnemies,
  showExplosionInCutscene = false,
  allowAudio = true,
  onComplete,
}) => {
  const [phase, setPhase] = useState<ZioTimeBreakPhase>('CHARGE');
  const [beat, setBeat] = useState<ZioStrikeBeat>('LEAP');
  const [isHitStop, setIsHitStop] = useState(false);
  const [showCodexExplosion, setShowCodexExplosion] = useState(false);
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const firedCuesRef = useRef<Set<string>>(new Set());

  // Smooth 60fps camera DOM refs
  const bgGridRef = useRef<HTMLDivElement | null>(null);
  const chargeStageRef = useRef<HTMLDivElement | null>(null);
  const cutinFaceRef = useRef<HTMLDivElement | null>(null);
  const cutinBeltRef = useRef<HTMLDivElement | null>(null);
  const strikeCamRef = useRef<HTMLDivElement | null>(null);
  const strikeActorRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const impactRingRef = useRef<HTMLDivElement | null>(null);
  const impactFlashRef = useRef<HTMLDivElement | null>(null);

  const speedScale = getZioTimeBreakSpeedScale(speedMultiplier);
  const totalBaseMs = showExplosionInCutscene
    ? ZIO_TIME_BREAK_CUES.codexExplosionEndMs
    : ZIO_TIME_BREAK_CUES.battleEndMs;

  const resolvedTargets = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const playCue = (key: string, kind: 'sparkle' | 'hit' | 'ultimate') => {
    if (firedCuesRef.current.has(key)) return;
    firedCuesRef.current.add(key);
    if (!allowAudio || audioMutedRef.current || soundFx.getEffectiveVolume('ultimate') <= 0.001) {
      return;
    }
    if (kind === 'ultimate') soundFx.ultimate();
    else soundFx.cutsceneCue(kind);
  };

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    onComplete();
  };

  const applyCamera = (cam: ZioCameraState) => {
    if (bgGridRef.current) {
      bgGridRef.current.style.transform = `translate3d(${cam.bgParallaxX.toFixed(1)}px, ${cam.bgParallaxY.toFixed(1)}px, 0) scale(1.08)`;
    }
    if (chargeStageRef.current) {
      chargeStageRef.current.style.transform = `translate3d(${cam.shakeX.toFixed(1)}px, ${cam.shakeY.toFixed(1)}px, 0) scale(${cam.chargeScale.toFixed(3)}) rotate(${cam.chargeTiltDeg.toFixed(2)}deg)`;
    }
    if (cutinFaceRef.current) {
      cutinFaceRef.current.style.transform = `translate3d(${cam.cutinFaceX.toFixed(1)}px, 0, 0) scale(${cam.cutinFaceScale.toFixed(3)})`;
    }
    if (cutinBeltRef.current) {
      cutinBeltRef.current.style.transform = `translate3d(${cam.cutinBeltX.toFixed(1)}px, 0, 0) scale(${cam.cutinBeltScale.toFixed(3)})`;
    }
    if (strikeCamRef.current) {
      strikeCamRef.current.style.transform = `translate3d(${cam.panX.toFixed(2)}%, ${cam.panY.toFixed(2)}%, 0) translate3d(${cam.shakeX.toFixed(1)}px, ${cam.shakeY.toFixed(1)}px, 0) scale(${cam.scale.toFixed(4)}) rotate(${cam.rollDeg.toFixed(2)}deg)`;
    }
    if (strikeActorRef.current) {
      strikeActorRef.current.style.transform = `translate(${cam.actorXvw.toFixed(2)}vw, ${cam.actorYpx.toFixed(1)}px) scale(${cam.actorScale.toFixed(3)})`;
    }
    if (beamRef.current) {
      const opacity = cam.phase === 'LAND' ? Math.max(0, cam.beamProgress * 0.8) : cam.beamProgress > 0 ? 0.92 : 0;
      beamRef.current.style.opacity = opacity.toFixed(2);
      beamRef.current.style.transform = `translate(-50%, -50%) rotate(22deg) scaleX(${Math.max(0.05, cam.beamProgress).toFixed(3)})`;
    }
    if (impactRingRef.current) {
      const p = cam.impactRingProgress;
      impactRingRef.current.style.opacity = (p > 0 ? (1 - p) * 0.9 : 0).toFixed(2);
      impactRingRef.current.style.transform = `translate(-50%, -50%) scale(${(0.35 + p * 1.9).toFixed(3)}) rotate(${(p * 75).toFixed(1)}deg)`;
    }
    if (impactFlashRef.current) {
      impactFlashRef.current.style.opacity = cam.impactFlashAlpha.toFixed(2);
    }
  };

  useEffect(() => {
    completedRef.current = false;
    firedCuesRef.current.clear();
    preloadZioCombatSprites();

    const startWallMs = performance.now();
    let prevPhase: ZioTimeBreakPhase = 'CHARGE';
    let prevBeat: ZioStrikeBeat = 'LEAP';
    let prevHitStop = false;
    let prevBoom = false;

    const tick = () => {
      if (completedRef.current) return;
      const rawMs = (performance.now() - startWallMs) / speedScale;

      if (rawMs >= totalBaseMs) {
        finishOnce();
        return;
      }

      const cam = computeZioCameraState(rawMs, showExplosionInCutscene);
      const nextPhase = getZioPhaseAtMs(rawMs);

      if (nextPhase !== prevPhase) {
        prevPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (cam.beat !== prevBeat) {
        prevBeat = cam.beat;
        setBeat(cam.beat);
      }
      if (cam.isHitStop !== prevHitStop) {
        prevHitStop = cam.isHitStop;
        setIsHitStop(cam.isHitStop);
      }
      const nextBoom =
        showExplosionInCutscene && rawMs >= ZIO_TIME_BREAK_CUES.codexExplosionStartMs;
      if (nextBoom !== prevBoom) {
        prevBoom = nextBoom;
        setShowCodexExplosion(nextBoom);
      }

      // Configurable synthesized cue triggers (no dedicated Zi-O MP3 yet)
      if (rawMs >= ZIO_TIME_BREAK_CUES.chargeStartMs) playCue('charge', 'ultimate');
      if (rawMs >= ZIO_TIME_BREAK_CUES.cutinStartMs) playCue('cutin', 'sparkle');
      if (rawMs >= ZIO_TIME_BREAK_CUES.strikeStartMs) playCue('strike', 'hit');
      if (rawMs >= ZIO_TIME_BREAK_CUES.impactStartMs) playCue('impact', 'ultimate');

      applyCamera(cam);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speedScale, totalBaseMs, showExplosionInCutscene, allowAudio]);

  const strikePoseKey =
    phase === 'LAND'
      ? beat === 'VICTORY'
        ? 'zio_finisher_08_recovery'
        : 'zio_finisher_07_impact'
      : beat === 'LEAP'
        ? 'zio_finisher_03_ready'
        : 'zio_time_break';
  const strikePose = ZIO_ALL_POSE_ASSETS[strikePoseKey];
  const isTargetHit = phase === 'IMPACT' || (phase === 'LAND' && beat !== 'VICTORY');
  const showArena = phase === 'STRIKE' || phase === 'IMPACT' || phase === 'LAND';

  return (
    <div
      role="dialog"
      aria-label="Kamen Rider Zi-O Time Break Finisher"
      className="fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#070512]"
    >
      {/* Clean Retro Cyber Grid (Matches Ex-Aid IMG_2994) */}
      <div
        ref={bgGridRef}
        className="absolute inset-0 pointer-events-none opacity-40 will-change-transform"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(236,72,153,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,232,240,0.1) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Perspective Neon Horizon Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-55"
        style={{
          backgroundImage: `linear-gradient(to right, ${ACCENT_PRIMARY}44 1px, transparent 1px), linear-gradient(to bottom, ${ACCENT_SECONDARY}26 1px, transparent 1px)`,
          backgroundSize: '40px 24px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Restrained Pixel Sparks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {PIXEL_SPARKS.map((p) => (
          <span
            key={p.id}
            className="absolute bottom-6 animate-ult-particle"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delayMs}ms`,
              boxShadow: `0 0 8px ${p.color}`,
            }}
          />
        ))}
      </div>

      {/* Top Controls (Mute + Skip) */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-pink-400/70 text-pink-200 cursor-pointer transition-colors"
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

      {/* ================================================================= */}
      {/* ACT 1: CHARGE — Clean Ex-Aid Style (matches IMG_2994)             */}
      {/* ================================================================= */}
      {phase === 'CHARGE' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-pink-500/80 bg-[#0C081B]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-pink-300">FINISH TIME</span>
            <span className="text-white hidden sm:inline">KAMEN RIDER ZI-O</span>
            <span className="text-slate-200 pr-24">TIME BREAK READY</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div
              ref={chargeStageRef}
              className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 will-change-transform landscape-cutscene-ring-wrap"
            >
              {/* Clean Double Ring (Outer Magenta, Inner Silver) */}
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: ACCENT_PRIMARY,
                  boxShadow: `0 0 26px ${ACCENT_PRIMARY}99, inset 0 0 16px ${ACCENT_PRIMARY}33`,
                }}
              />
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{
                  borderColor: ACCENT_SECONDARY,
                  animationDirection: 'reverse',
                  animationDuration: '1.1s',
                  boxShadow: `0 0 18px ${ACCENT_SECONDARY}77`,
                }}
              />
              <div
                className="absolute w-36 h-36 rounded-full blur-2xl opacity-45 pointer-events-none"
                style={{ backgroundColor: ACCENT_PRIMARY }}
              />
              <div className="relative z-10 drop-shadow-[0_0_16px_rgba(236,72,153,0.65)] landscape-cutscene-sprite">
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="SKILL"
                  size={164}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              </div>
            </div>

            {/* Bottom-left Player Label (matches IMG_2994) */}
            <div className="absolute bottom-2 sm:bottom-4 left-4 sm:left-10 z-30">
              <div
                className="text-base sm:text-2xl font-bold tracking-wide text-pink-300 drop-shadow-[0_2px_0_#000]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                PLAYER 01 // ZI-O
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-slate-200 tracking-wider">
                RIDEWATCH INSERT! - TIME BREAK READY
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-pink-500/80 bg-[#0C081B]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-pink-300">ZI-O</span>
            <span className="text-white hidden sm:inline">FINISHER SYSTEM : ONLINE</span>
            <span className="text-slate-200">TIME POWER</span>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* ACT 2: CUT-IN — Classic Pixel-Art Diagonal Split (IMG_2995)       */}
      {/* ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#05040A]">
          <div className="h-11 sm:h-16 bg-black border-b border-pink-500/45 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-pink-200 drop-shadow-[0_0_10px_rgba(236,72,153,0.75)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              FINISH TIME!
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
            {/* Upper-Left Diagonal: Zoomed Pixel-Art Helmet Visor */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)',
                background: 'linear-gradient(135deg, #2D0B28 0%, #120822 65%, #090612 100%)',
              }}
            >
              <div
                ref={cutinFaceRef}
                className="absolute left-[2%] sm:left-[7%] top-[4%] w-[56vw] sm:w-[440px] max-w-[460px] h-[64%] sm:h-[70%] will-change-transform landscape-cutscene-face-panel"
              >
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary={ACCENT_PRIMARY}
                  accentSecondary={ACCENT_SECONDARY}
                />
              </div>
            </div>

            {/* Lower-Right Diagonal: Zoomed Pixel-Art Ziku-Driver & Boots */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{
                clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)',
                background: 'linear-gradient(315deg, #0D2030 0%, #160F29 58%, #090612 100%)',
              }}
            >
              <div
                ref={cutinBeltRef}
                className="absolute right-[2%] sm:right-[6%] bottom-[2%] w-[64vw] sm:w-[480px] max-w-[500px] h-[62%] sm:h-[68%] will-change-transform landscape-cutscene-beltfoot-panel"
              >
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary={ACCENT_PRIMARY}
                  accentSecondary={ACCENT_SECONDARY}
                />
              </div>
            </div>

            {/* Clean Diagonal Gradient Banner (Locked & Crisp, matches IMG_2995) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_32px_rgba(236,72,153,0.75)] flex flex-col items-center justify-center leading-none landscape-cutscene-banner-box"
                  style={{
                    background:
                      'linear-gradient(90deg, #831843 0%, #EC4899 42%, #F472B6 68%, #E2E8F0 100%)',
                  }}
                >
                  <span
                    className="text-lg sm:text-3xl font-black italic tracking-wider text-white -mb-0.5 sm:-mb-1 landscape-cutscene-slash-top"
                    style={{
                      fontFamily: 'var(--font-display)',
                      WebkitTextStroke: '1.5px #090A0F',
                      textShadow: '2px 2px 0 #090A0F',
                    }}
                  >
                    FINISH TIME!
                  </span>
                  <span
                    className="text-2xl sm:text-4xl font-black italic tracking-wide text-white landscape-cutscene-slash-bottom"
                    style={{
                      fontFamily: 'var(--font-display)',
                      WebkitTextStroke: '2px #090A0F',
                      textShadow: '4px 4px 0 #090A0F',
                    }}
                  >
                    TIME BREAK!
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-slate-400/50 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              KAMEN RIDER ZI-O
            </span>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ACT 3: CAMERA-FOCUSED STRIKE / IMPACT / LANDING                   */}
      {/* ================================================================= */}
      {showArena && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          {/* Minimalist Top Label */}
          <div className="relative z-40 mx-3 sm:mx-8 mt-2.5 sm:mt-4 flex items-center gap-2">
            <div className="px-2.5 py-1 bg-black/85 border border-pink-400/80 font-mono text-[10px] sm:text-xs font-bold text-pink-300 tracking-wider">
              {phase === 'LAND'
                ? beat === 'VICTORY'
                  ? 'IWAE!'
                  : 'TIME RESET'
                : phase === 'IMPACT'
                  ? 'TIME BREAK!'
                  : beat === 'LEAP'
                    ? 'HIGH LEAP'
                    : 'RIDER KICK!'}
            </div>
            {isHitStop && (
              <div className="px-2 py-0.5 bg-pink-400 text-[#0B0C14] font-mono text-[10px] font-black">
                CRITICAL
              </div>
            )}
          </div>

          {/* Virtual Camera Arena Stage */}
          <div
            ref={strikeCamRef}
            className="relative flex-1 min-h-0 w-full flex items-center justify-center will-change-transform"
          >
            {/* Single Clean Diagonal Magenta-Silver Beam Streak */}
            <div
              ref={beamRef}
              className="absolute left-1/2 top-[54%] w-[150vw] h-16 sm:h-24 pointer-events-none opacity-0 will-change-transform"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(236,72,153,0.45) 18%, rgba(255,255,255,0.92) 50%, rgba(236,72,153,0.72) 82%, transparent 100%)',
                boxShadow: '0 0 28px rgba(236,72,153,0.65)',
              }}
            />

            {/* Target Enemy (Center-Left for clean Ex-Aid kick-through framing) */}
            <div className="relative z-20 translate-x-[2vw] translate-y-4 flex items-end gap-2">
              {resolvedTargets.map((target, idx) => {
                const isPrimary = idx === 0;
                const enemySize = isPrimary ? (target.enemyDef?.isBoss ? 168 : 148) : 104;
                return (
                  <div
                    key={`${target.name}-${idx}`}
                    className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-90' : ''}`}
                  >
                    <div className={isTargetHit ? 'animate-ult-monster-hit' : ''}>
                      {target.isRivalRider && target.charDef ? (
                        <PixelSprite
                          character={target.charDef}
                          mode="BATTLE"
                          anim={isTargetHit ? 'DAMAGE' : 'IDLE'}
                          size={enemySize}
                          formMode={target.formMode || 'BASE'}
                          flipX
                        />
                      ) : (
                        <PixelSprite
                          enemy={target.enemyDef}
                          anim={isTargetHit ? 'DAMAGE' : 'IDLE'}
                          size={enemySize}
                        />
                      )}
                    </div>
                    <div className="mt-1 px-2 py-0.5 bg-black/80 border border-rose-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap">
                      {target.name}
                    </div>
                  </div>
                );
              })}

              {/* Clean Single Clock Impact Ring + Retro Kick Popup */}
              {phase === 'IMPACT' && (
                <div className="absolute left-1/2 top-[45%] w-0 h-0 z-30 pointer-events-none">
                  <div
                    ref={impactRingRef}
                    className="absolute left-0 top-0 w-44 h-44 sm:w-56 sm:h-56 rounded-full border-4 border-pink-400 shadow-[0_0_24px_#EC4899] will-change-transform"
                    style={{ transform: 'translate(-50%, -50%)' }}
                  >
                    <div className="absolute inset-4 rounded-full border-2 border-slate-100/90" />
                  </div>
                  <div className="absolute left-0 top-[-68px] sm:top-[-84px] -translate-x-1/2 whitespace-nowrap animate-bounce">
                    <span
                      className="text-xl sm:text-3xl font-black italic text-white"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #831843',
                        textShadow: '3px 3px 0 #090A0F, 0 0 18px #EC4899',
                      }}
                    >
                      キック!
                    </span>
                  </div>
                </div>
              )}

              {/* Codex-only Finish Explosion */}
              {showCodexExplosion && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                  <PixelExplosionEffect
                    accentPrimary={ACCENT_PRIMARY}
                    accentSecondary={ACCENT_SECONDARY}
                  />
                </div>
              )}
            </div>

            {/* Zi-O Actor Moving Cleanly Across the Camera Frame */}
            <div
              ref={strikeActorRef}
              className="absolute left-1/2 top-[54%] z-30 w-0 h-0 will-change-transform pointer-events-none"
            >
              <img
                src={strikePose.file}
                alt={strikePose.label}
                draggable={false}
                className="absolute max-w-none pointer-events-none"
                style={{
                  left: -strikePose.pivotX * ACTOR_SCALE,
                  top:
                    phase === 'LAND'
                      ? -strikePose.pivotY * ACTOR_SCALE + 98
                      : -strikePose.pivotY * ACTOR_SCALE,
                  width: Math.round(strikePose.width * ACTOR_SCALE),
                  height: Math.round(strikePose.height * ACTOR_SCALE),
                  imageRendering: 'pixelated',
                  filter:
                    phase === 'IMPACT'
                      ? 'brightness(1.22) drop-shadow(0 0 16px rgba(236,72,153,0.85))'
                      : 'drop-shadow(0 0 10px rgba(236,72,153,0.4))',
                }}
              />
            </div>
          </div>

          {/* Minimalist Bottom Bar */}
          <div className="relative z-40 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-pink-500/75 bg-[#0C081B]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-pink-300">KAMEN RIDER ZI-O</span>
            <span className="text-white hidden sm:inline">TIME BREAK · FINISH TIME</span>
            <span className="text-slate-200">{phase === 'LAND' ? 'COMPLETE' : 'STRIKE'}</span>
          </div>
        </div>
      )}

      {/* Controlled Magenta Impact Flash (peaks at 0.42, never whiteout) */}
      <div
        ref={impactFlashRef}
        className="absolute inset-0 z-45 pointer-events-none opacity-0"
        style={{
          background:
            'radial-gradient(circle at 52% 52%, rgba(255,245,250,0.85) 0%, rgba(236,72,153,0.65) 48%, transparent 82%)',
        }}
      />
    </div>
  );
};

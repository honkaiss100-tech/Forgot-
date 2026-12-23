import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Flame, Volume2, VolumeX } from 'lucide-react';
import {
  GHOST_AUDIO_CONFIG,
  GHOST_COMBAT_POSE_ASSETS,
  GHOST_FINISHER_POSE_ASSETS,
  GHOST_OMEGA_DRIVE_SEQUENCE,
  GHOST_VFX_ASSETS,
  GhostPoseAsset,
  GhostVfxLayerRef,
} from '../data/ghostSpriteAssets';
import {
  FinisherTimelineStep,
  getTotalTimelineDurationMs,
  useFinisherTimeline,
} from '../utils/finisherTimeline';
import { soundFx } from '../utils/soundFx';
import { FALLBACK_CUTSCENE_ENEMY, PixelExplosionEffect } from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const GHOST_EMBLEM_URL = '/assets/emblems/17_ghost.png';

// Phase 1 runs FIRST (0.0–0.8s), then fullscreen Phase 2 Cut-In (0.8–1.55s), then Phases 3–6 (1.55–5.0s)
const PHASE_1_STAGE = GHOST_OMEGA_DRIVE_SEQUENCE[0];
const ACTION_STAGES = GHOST_OMEGA_DRIVE_SEQUENCE.slice(1);
const CUTIN_DURATION_MS = 750;
const ACTOR_SCALE = 3; // crisp integer nearest-neighbor scale matching Ex-Aid 64px height -> ~192px

const PHASE_1_MS = PHASE_1_STAGE.durationMs;
const ACTION_STEPS: FinisherTimelineStep[] = ACTION_STAGES.map((stage) => ({
  id: stage.id,
  durationMs: stage.durationMs,
  hitStopMs: stage.hitStopMs,
  shake: stage.shake,
  cue: stage.cue,
}));

export function getGhostUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return (
    Math.round((PHASE_1_MS + CUTIN_DURATION_MS) * scale) +
    getTotalTimelineDurationMs(ACTION_STEPS, speedMultiplier)
  );
}

// Rising pixel spiritual particles (deep spectral black / orange / amber / golden white)
const SOUL_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  leftPct: ((i * 17 + 5) % 92) + 4,
  delayMs: (i * 115) % 1200,
  sizePx: i % 4 === 0 ? 8 : i % 2 === 0 ? 6 : 4,
  color:
    i % 4 === 0
      ? '#FEF3C7'
      : i % 3 === 0
        ? '#FDBA74'
        : i % 2 === 0
          ? '#F97316'
          : '#EA580C',
}));

// Impact sparks bursting outward from Ghost Eye shockwave
const IMPACT_SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * (105 + (i % 3) * 32)),
    ty: Math.round(Math.sin(angle) * (88 + (i % 2) * 28)),
    color: i % 3 === 0 ? '#FFF7ED' : i % 2 === 0 ? '#FDBA74' : '#F97316',
    size: i % 3 === 0 ? 10 : 7,
  };
});

/**
 * Full-bleed nearest-neighbor canvas close-up directly from Ghost's extracted PNGs.
 * Eliminates tiny rectangular boxes, blur, and aspect-ratio stretching.
 */
const GhostFullBleedCloseup: React.FC<{
  variant: 'HELMET' | 'DRIVER';
  className?: string;
}> = ({ variant, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasW = variant === 'HELMET' ? 420 : 540;
  const canvasH = 290;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const srcFile =
      variant === 'HELMET'
        ? GHOST_COMBAT_POSE_ASSETS.ghost_idle.file
        : GHOST_FINISHER_POSE_ASSETS.ghost_finisher_01_driver.file;
    const pulseFile = GHOST_VFX_ASSETS.vfx_driver_pulse.file;

    const img = new Image();
    img.src = srcFile;
    const pulseImg = new Image();
    if (variant === 'DRIVER') pulseImg.src = pulseFile;

    let frame = 0;
    let alive = true;

    const draw = () => {
      if (!alive) return;
      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.imageSmoothingEnabled = false;

      // Spectral pixel speed streaks behind the close-up
      const streakCols = ['#EA580C', '#F97316', '#FDBA74', '#FEF3C7'];
      for (let i = 0; i < 8; i++) {
        const sy = 14 + i * 35;
        const sx = ((frame * 34 + i * 57) % (canvasW + 80)) - 140;
        ctx.fillStyle = streakCols[i % streakCols.length];
        ctx.globalAlpha = 0.28;
        ctx.fillRect(sx, sy, 140 + (i % 3) * 55, 6);
      }
      ctx.globalAlpha = 1;

      if (img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        // Exact aspect-preserved nearest-neighbor crop coordinates measured on 41x64 / 45x64 PNGs
        const crop =
          variant === 'HELMET'
            ? { sx: 2, sy: 0, sw: Math.min(39, iw - 2), sh: Math.min(30, ih) }
            : { sx: 2, sy: 24, sw: Math.min(41, iw - 2), sh: Math.min(28, ih - 24) };

        const scale = Math.min((canvasW * 0.92) / crop.sw, (canvasH * 0.94) / crop.sh);
        const intScale = Math.max(4, Math.floor(scale));
        const rw = crop.sw * intScale;
        const rh = crop.sh * intScale;
        const rx =
          variant === 'HELMET'
            ? Math.round((canvasW - rw) / 2) - 8
            : Math.round((canvasW - rw) / 2) + 8;
        const ry =
          variant === 'HELMET'
            ? Math.round(canvasH - rh + intScale * 1.2)
            : Math.round((canvasH - rh) / 2);

        // Translucent spectral afterimage echo offset slightly behind
        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.filter = 'sepia(1) saturate(5) hue-rotate(-14deg) brightness(1.3)';
        ctx.drawImage(
          img,
          crop.sx,
          crop.sy,
          crop.sw,
          crop.sh,
          rx + (variant === 'HELMET' ? -14 : 14),
          ry - 4,
          rw,
          rh
        );
        ctx.restore();

        // Crisp main pixel-art close-up
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, rx, ry, rw, rh);

        // Animated driver energy pulse + radiating spectral rings for DRIVER close-up
        if (variant === 'DRIVER') {
          const cx = rx + Math.round(rw * 0.56);
          const cy = ry + Math.round(rh * 0.60);
          const p = 6;
          const ringR = 54 + (frame % 4) * 10;
          for (let deg = 0; deg < 360; deg += 22.5) {
            const rad = ((deg + frame * 18) * Math.PI) / 180;
            const px = Math.round((cx + Math.cos(rad) * ringR) / p) * p;
            const py = Math.round((cy + Math.sin(rad) * ringR) / p) * p;
            ctx.fillStyle = deg % 45 === 0 ? '#FFF7ED' : '#F97316';
            ctx.fillRect(px, py, p * 1.5, p * 1.5);
          }
          if (pulseImg.complete && pulseImg.naturalWidth > 0) {
            const pw = pulseImg.naturalWidth * Math.max(4, intScale - 1);
            const ph = pulseImg.naturalHeight * Math.max(4, intScale - 1);
            ctx.save();
            ctx.globalAlpha = frame % 2 === 0 ? 0.96 : 0.72;
            ctx.drawImage(pulseImg, Math.round(cx - pw / 2), Math.round(cy - ph / 2), pw, ph);
            ctx.restore();
          }
        } else {
          // Animated glowing spectral visor sweep + forehead horn glint
          const sweepX = Math.round(rx + ((frame % 4) / 4) * rw);
          ctx.save();
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(sweepX, ry + 12, 18, rh - 18);
          ctx.restore();

          // Subtle orange pixel sparks around Ghost helmet
          const p = 6;
          const pts = [
            [rx + 28, ry + 34],
            [rx + rw - 16, ry + 48],
            [rx + rw - 38, ry + 18],
            [rx + 18, ry + rh - 54],
          ];
          pts.forEach(([sx, sy], idx) => {
            const step = (frame + idx) % 3;
            ctx.fillStyle = step === 0 ? '#FFF7ED' : step === 1 ? '#FDBA74' : '#F97316';
            ctx.fillRect(sx, sy - step * 6, p * 1.6, p * 1.6);
          });
        }
      }
    };

    img.onload = draw;
    pulseImg.onload = draw;
    draw();
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      draw();
    }, 105);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [variant, canvasW, canvasH]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasW}
      height={canvasH}
      className={`w-full h-full object-contain pixelated pointer-events-none select-none ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

const GhostLayeredActor: React.FC<{
  pose: GhostPoseAsset;
  vfx: GhostVfxLayerRef[];
  scale: number;
  flash?: boolean;
  afterimageCount?: number;
}> = ({ pose, vfx, scale, flash = false, afterimageCount = 0 }) => {
  const behindVfx = vfx.filter((v) => v.z === 'behind');
  const frontVfx = vfx.filter((v) => v.z === 'front');

  const renderVfx = (layer: GhostVfxLayerRef, idx: number) => {
    const asset = GHOST_VFX_ASSETS[layer.key];
    if (!asset) return null;
    const leftPx = (asset.anchorDx + (layer.dx ?? 0)) * scale;
    const topPx = (asset.anchorDy + (layer.dy ?? 0)) * scale;
    return (
      <img
        key={`${layer.key}-${idx}`}
        src={asset.file}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute pointer-events-none max-w-none"
        style={{
          left: leftPx,
          top: topPx,
          width: asset.width * scale,
          height: asset.height * scale,
          opacity: layer.opacity ?? 1,
          imageRendering: 'pixelated',
        }}
      />
    );
  };

  return (
    <div className="relative w-0 h-0">
      <div className="absolute left-0 top-0 z-10">{behindVfx.map(renderVfx)}</div>

      {Array.from({ length: afterimageCount }, (_, i) => {
        const step = i + 1;
        return (
          <img
            key={`ghost-echo-${step}`}
            src={pose.file}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute max-w-none z-10 pointer-events-none"
            style={{
              left: (-pose.pivotX - step * 14) * scale,
              top: (-pose.pivotY + step * 3) * scale,
              width: pose.width * scale,
              height: pose.height * scale,
              imageRendering: 'pixelated',
              opacity: Math.max(0.14, 0.36 - step * 0.1),
              filter: 'sepia(1) saturate(5) hue-rotate(-14deg) brightness(1.25)',
            }}
          />
        );
      })}

      <img
        src={pose.file}
        alt={pose.label}
        draggable={false}
        className="absolute max-w-none z-20 pointer-events-none"
        style={{
          left: -pose.pivotX * scale,
          top: -pose.pivotY * scale,
          width: pose.width * scale,
          height: pose.height * scale,
          imageRendering: 'pixelated',
          filter: flash
            ? 'brightness(1.42) drop-shadow(0 0 18px rgba(254,243,199,0.95)) drop-shadow(0 0 28px rgba(249,115,22,0.9))'
            : 'drop-shadow(0 0 14px rgba(249,115,22,0.48))',
        }}
      />

      <div className="absolute left-0 top-0 z-30">{frontVfx.map(renderVfx)}</div>
    </div>
  );
};

export const GhostUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  speedMultiplier = 1,
  targetEnemies,
  showExplosionInCutscene = false,
  allowAudio = true,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'EYE_OPEN' | 'CUTIN' | 'ACTION'>('EYE_OPEN');
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  const mutedRef = useRef(audioMuted);
  mutedRef.current = audioMuted;

  const stopAnyAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  };

  const clearIntroTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const finishOnce = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearIntroTimers();
    stopAnyAudio();
    onComplete();
  };

  const playCue = (cue: 'ultimate' | 'sparkle' | 'hit') => {
    if (mutedRef.current || !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001) return;
    const configuredUrl =
      cue === 'hit'
        ? GHOST_AUDIO_CONFIG.impactUrl
        : cue === 'ultimate'
          ? GHOST_AUDIO_CONFIG.omegaDriveChargeUrl
          : GHOST_AUDIO_CONFIG.driverActivateUrl;
    if (configuredUrl) {
      try {
        stopAnyAudio();
        const a = new Audio(configuredUrl);
        a.volume = 0.72;
        audioRef.current = a;
        void a.play().catch(() => {
          if (cue === 'ultimate') soundFx.ultimate();
          else soundFx.cutsceneCue(cue);
        });
        return;
      } catch {
        // Fallback to synth cue below
      }
    }
    if (cue === 'ultimate') soundFx.ultimate();
    else soundFx.cutsceneCue(cue);
  };

  useEffect(() => {
    finishedRef.current = false;
    setPhase('EYE_OPEN');
    playCue('sparkle');

    const tCutin = window.setTimeout(() => {
      setPhase('CUTIN');
      playCue('ultimate');
    }, Math.round(PHASE_1_MS * scale));

    const tAction = window.setTimeout(() => {
      setPhase('ACTION');
    }, Math.round((PHASE_1_MS + CUTIN_DURATION_MS) * scale));

    timersRef.current = [tCutin, tAction];
    return () => {
      clearIntroTimers();
      stopAnyAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  const timeline = useFinisherTimeline(ACTION_STEPS, {
    active: phase === 'ACTION',
    speedMultiplier,
    onCue: (cue) => {
      playCue(cue);
      if (cue === 'hit' && showExplosionInCutscene && !mutedRef.current && allowAudio) {
        soundFx.explosion();
      }
    },
    onComplete: finishOnce,
  });

  const activeStage =
    phase === 'EYE_OPEN'
      ? PHASE_1_STAGE
      : ACTION_STAGES[timeline.frameIndex] ?? ACTION_STAGES[0];
  const activePose = GHOST_FINISHER_POSE_ASSETS[activeStage.pose];

  const primaryEnemy = useMemo(() => {
    return targetEnemies && targetEnemies.length > 0 ? targetEnemies[0] : FALLBACK_CUTSCENE_ENEMY;
  }, [targetEnemies]);

  const isImpactPhase = phase === 'ACTION' && activeStage.id === 'PHASE_05_IMPACT';
  const isDivePhase = phase === 'ACTION' && activeStage.id === 'PHASE_04B_KICK_DIVE';
  const isAscensionPhase =
    phase === 'ACTION' &&
    (activeStage.id === 'PHASE_03B_ASCENSION' || activeStage.id === 'PHASE_04A_KICK_PREP');
  const isEndingPhase = phase === 'ACTION' && activeStage.id === 'PHASE_06B_ENDING';

  const handleSkip = () => {
    if (phase === 'ACTION') timeline.cancel();
    finishOnce();
  };

  const toggleMute = () => {
    soundFx.unlockAudio();
    const next = !audioMuted;
    setAudioMuted(next);
    if (next) stopAnyAudio();
  };

  return (
    <div
      role="dialog"
      aria-label="Kamen Rider Ghost Omega Drive Finisher"
      className={`fixed inset-0 z-[100] overflow-hidden select-none flex flex-col justify-between bg-[#050406] ${
        (phase === 'ACTION' && timeline.isShaking) || isImpactPhase ? 'animate-arena-shake' : ''
      }`}
    >
      {/* SPECTRAL SOUL DIMENSION BACKDROP */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background:
            phase === 'EYE_OPEN'
              ? 'radial-gradient(circle at 50% 48%, rgba(234,88,12,0.28) 0%, rgba(24,10,4,0.92) 48%, #040305 100%)'
              : activeStage.showDimBackdrop
                ? 'radial-gradient(circle at 52% 44%, rgba(249,115,22,0.24) 0%, rgba(22,10,5,0.94) 55%, #040305 100%)'
                : 'radial-gradient(circle at 46% 52%, rgba(234,88,12,0.14) 0%, rgba(12,9,8,0.88) 65%, #050406 100%)',
        }}
      />

      {/* Atmospheric supernatural smoke bands */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 24% at 22% 72%, rgba(234,88,12,0.45), transparent 72%), radial-gradient(ellipse 52% 22% at 78% 64%, rgba(245,158,11,0.32), transparent 74%)',
        }}
      />

      {/* 3D Perspective Spectral Soul Horizon Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[30%] pointer-events-none opacity-55"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(249,115,22,0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(251,146,60,0.30) 1px, transparent 1px)',
          backgroundSize: '44px 26px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Pixel Soul Flame Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {SOUL_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute bottom-6 animate-ult-particle"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color,
              opacity: isEndingPhase ? 0.35 : 0.85,
              animationDelay: `${p.delayMs}ms`,
              boxShadow: `0 0 10px ${p.color}`,
            }}
          />
        ))}
      </div>

      {/* Top Audio Mute & Skip Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0C0806]/90 hover:bg-orange-950/80 border border-orange-400/70 text-orange-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0C0806]/90 hover:bg-orange-600/80 border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ===================================================================== */}
      {/* PHASE 1 — EYE OPEN (0.0–0.8s)                                         */}
      {/* ===================================================================== */}
      {phase === 'EYE_OPEN' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-orange-500/80 bg-[#120804]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-orange-300">KAIGAN · ORE DAMASHII</span>
            <span className="text-amber-100 hidden sm:inline">GHOST DRIVER</span>
            <span className="text-amber-300 pr-24">OMEGA DRIVE READY</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80 landscape-cutscene-ring-wrap">
              {/* Outer Spectral Ring */}
              <div
                className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 animate-ult-ring pointer-events-none"
                style={{
                  borderColor: '#F97316',
                  boxShadow: '0 0 34px rgba(249,115,22,0.72), inset 0 0 24px rgba(234,88,12,0.4)',
                }}
              />
              {/* Inner Counter-Spinning Amber Ring */}
              <div
                className="absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full border-2 animate-ult-ring pointer-events-none"
                style={{
                  borderColor: '#FDBA74',
                  animationDirection: 'reverse',
                  animationDuration: '0.95s',
                  boxShadow: '0 0 26px rgba(253,186,116,0.65)',
                }}
              />
              {/* Emerging Dashed Eyecon Crest Ring */}
              <div
                className="absolute w-36 h-36 sm:w-48 sm:h-48 rounded-full border-2 border-dashed border-amber-200 animate-ult-ring pointer-events-none"
                style={{ animationDuration: '1.3s' }}
              />
              {/* Ghost Eye Emblem Opening Behind Ghost */}
              <img
                src={GHOST_EMBLEM_URL}
                alt=""
                aria-hidden="true"
                className="absolute w-44 h-44 sm:w-56 sm:h-56 object-contain opacity-50 pixelated animate-pulse pointer-events-none"
                style={{
                  imageRendering: 'pixelated',
                  filter: 'drop-shadow(0 0 28px rgba(249,115,22,0.9))',
                }}
              />
              {/* Warm Supernatural Glow Core */}
              <div
                className="absolute w-40 h-40 rounded-full blur-2xl opacity-55 pointer-events-none"
                style={{ backgroundColor: '#EA580C' }}
              />

              {/* Centered Ghost Driver Activation Sprite */}
              <div className="relative z-10 flex items-center justify-center translate-y-[84px]">
                <GhostLayeredActor
                  pose={GHOST_FINISHER_POSE_ASSETS.ghost_finisher_01_driver}
                  vfx={PHASE_1_STAGE.vfx}
                  scale={ACTOR_SCALE}
                />
              </div>
            </div>

            {/* Bold Arcade Pixel Callout */}
            <div className="absolute bottom-2 sm:bottom-5 left-4 sm:left-10 z-30">
              <div
                className="text-base sm:text-3xl font-bold tracking-wide text-orange-300 drop-shadow-[0_3px_0_#000]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SOUL 01 // GHOST
              </div>
              <div
                className="text-[11px] sm:text-base font-bold text-amber-200 tracking-wider flex items-center gap-1.5 drop-shadow-[0_2px_0_#000]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Flame className="w-4 h-4 text-orange-400" />
                <span>EYE OPEN! - KAIGAN READY</span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-orange-500/80 bg-[#120804]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-orange-300">KAMEN RIDER GHOST</span>
            <span className="text-amber-100 hidden sm:inline">SOUL DIMENSION : ACTIVE</span>
            <span className="text-amber-300">SPECTRAL POWER</span>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* PHASE 2 — FULLSCREEN OMEGA DRIVE CUT-IN (0.8–1.55s)                   */}
      {/* Matches Ex-Aid's full-bleed diagonal split scale — NO small boxes!    */}
      {/* ===================================================================== */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#050304]">
          {/* Top Cinema Letterbox Bar */}
          <div className="h-11 sm:h-16 bg-black border-b border-orange-500/60 flex items-center justify-center gap-3 landscape-cutscene-bar">
            <img
              src={GHOST_EMBLEM_URL}
              alt=""
              aria-hidden="true"
              className="w-7 h-7 sm:w-9 sm:h-9 object-contain pixelated"
              style={{ imageRendering: 'pixelated' }}
            />
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_14px_rgba(249,115,22,0.9)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              KAIGAN · ORE DAMASHII!
            </span>
          </div>

          {/* Full-Bleed Diagonal Tokusatsu Split Stage */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#060304]">
            {/* UPPER-LEFT PANEL: Huge Full-Bleed Ghost Helmet Close-Up */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#2B0E03] via-[#170904] to-[#080608]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <img
                src={GHOST_EMBLEM_URL}
                alt=""
                aria-hidden="true"
                className="absolute left-[46%] top-[4%] w-[240px] sm:w-[320px] opacity-15 pointer-events-none pixelated"
                style={{ imageRendering: 'pixelated' }}
              />
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 26% 34%, rgba(249,115,22,0.68) 0%, rgba(194,65,12,0.22) 44%, transparent 72%)',
                }}
              />
              <div className="absolute left-[1%] sm:left-[5%] top-[1%] w-[62vw] sm:w-[460px] max-w-[520px] h-[68%] sm:h-[74%] animate-ult-portrait landscape-cutscene-face-panel">
                <GhostFullBleedCloseup variant="HELMET" />
              </div>
            </div>

            {/* LOWER-RIGHT PANEL: Huge Full-Bleed Ghost Driver Close-Up */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#431407] via-[#1C0B05] to-[#080509]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-80"
                style={{
                  background:
                    'radial-gradient(circle at 74% 68%, rgba(251,146,60,0.62) 0%, rgba(234,88,12,0.28) 42%, transparent 72%)',
                }}
              />
              <div className="absolute right-[1%] sm:right-[4%] bottom-[1%] w-[72vw] sm:w-[560px] max-w-[600px] h-[66%] sm:h-[72%] landscape-cutscene-beltfoot-panel">
                <GhostFullBleedCloseup variant="DRIVER" />
              </div>
            </div>

            {/* Diagonal Spectral Energy Seam */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]"
            >
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-[#FEF3C7] shadow-[0_0_46px_rgba(249,115,22,0.95)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background:
                      'linear-gradient(90deg, #090607 0%, #9A3412 22%, #EA580C 48%, #F59E0B 76%, #FEF3C7 100%)',
                  }}
                >
                  {/* Pixel ember dot texture across ribbon */}
                  <div
                    className="absolute inset-0 opacity-35 pointer-events-none"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FFF7ED 2.5px, transparent 2.5px), radial-gradient(#FDBA74 2px, transparent 2px)',
                      backgroundSize: '26px 26px',
                      backgroundPosition: '0 0, 13px 13px',
                    }}
                  />
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #090607',
                        textShadow: '3px 3px 0 #090607, 0 0 18px rgba(254,243,199,0.9)',
                      }}
                    >
                      EYE OPEN!
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FFF7ED] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2.5px #090607',
                        textShadow: '5px 5px 0 #090607, 0 0 28px rgba(249,115,22,0.95)',
                      }}
                    >
                      OMEGA DRIVE!
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Cinema Letterbox Bar */}
          <div className="h-11 sm:h-16 bg-black border-t border-amber-400/60 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(249,115,22,0.8)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              KAMEN RIDER GHOST · ORE DAMASHII
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PHASES 3, 4, 5, 6 — ASCENSION, OMEGA DRIVE, IMPACT, SOUL RECOVERY     */}
      {/* ===================================================================== */}
      {phase === 'ACTION' && (
        <div
          className={`relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-hidden ${
            timeline.isShaking ? 'animate-arena-shake' : ''
          }`}
        >
          {/* Compact arcade phase bar */}
          <div className="relative z-40 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-orange-500/65 bg-[#0E0704]/85 px-3 sm:px-5 py-1 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-orange-300">
              PHASE {activeStage.phaseNumber} · {activeStage.title}
            </span>
            <span className="text-amber-200 pr-24">ORE DAMASHII</span>
          </div>

          {/* Main Camera-Tracked Battle Stage */}
          <div
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden transition-transform ease-out"
            style={{
              transitionDuration: `${Math.max(120, Math.round(activeStage.durationMs * scale * 0.55))}ms`,
              transform: `scale(${activeStage.cameraZoom}) translate3d(${activeStage.cameraPanX}px, ${activeStage.cameraPanY}px, 0)`,
            }}
          >
            {/* Expanding Spectral Ghost Eye Crest behind action */}
            {(activeStage.showEyeSymbol || isImpactPhase) && (
              <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0 flex items-center justify-center">
                <div
                  className={`rounded-full border-2 flex items-center justify-center ${
                    isImpactPhase
                      ? 'w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] border-amber-200 opacity-80'
                      : 'w-[250px] h-[250px] sm:w-[330px] sm:h-[330px] border-orange-500/60 animate-ult-ring'
                  }`}
                  style={{
                    boxShadow: isImpactPhase
                      ? '0 0 80px rgba(249,115,22,0.95), inset 0 0 60px rgba(254,243,199,0.5)'
                      : 'inset 0 0 46px rgba(234,88,12,0.34), 0 0 48px rgba(249,115,22,0.28)',
                    transition: 'all 180ms ease-out',
                  }}
                >
                  <img
                    src={GHOST_EMBLEM_URL}
                    alt=""
                    aria-hidden="true"
                    className={`object-contain pixelated ${
                      isImpactPhase ? 'w-52 h-52 opacity-45' : 'w-36 h-36 sm:w-44 sm:h-44 opacity-30'
                    }`}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              </div>
            )}

            {/* Spectral Orbiting Ring under Ghost during Ascension */}
            {isAscensionPhase && (
              <div
                className="absolute left-1/2 bottom-[24%] -translate-x-[calc(50%+104px)] w-48 h-12 rounded-full border-2 border-orange-400/80 pointer-events-none z-10 animate-pulse"
                style={{ boxShadow: '0 0 26px rgba(249,115,22,0.78)' }}
              />
            )}

            {/* Diagonal Spectral Orange-Amber-Gold Kick Meteor Trail */}
            {(isDivePhase || isImpactPhase) && (
              <div
                className="absolute w-[155%] h-12 sm:h-16 rotate-[22deg] pointer-events-none z-10"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(154,52,18,0.65) 18%, #EA580C 38%, #FDBA74 62%, #FFF7ED 82%, transparent 100%)',
                  boxShadow: '0 0 42px rgba(249,115,22,0.92)',
                  opacity: isImpactPhase ? 0.65 : 0.92,
                }}
              />
            )}

            {/* Target Enemy on the Right */}
            <div
              className="absolute bottom-[58px] sm:bottom-[68px] left-1/2 z-20 transition-transform duration-150"
              style={{
                transform: `translate3d(${128 + (activeStage.enemyOffsetX ?? 0)}px, 0, 0)`,
              }}
            >
              {!isImpactPhase && (
                <div
                  className="absolute -inset-3 rounded-full border-2 border-dashed border-orange-400/75 animate-spin pointer-events-none"
                  style={{ animationDuration: '2s' }}
                />
              )}
              <div className={isImpactPhase ? 'animate-ult-monster-hit' : ''}>
                {primaryEnemy.isRivalRider && primaryEnemy.charDef ? (
                  <PixelSprite
                    character={primaryEnemy.charDef}
                    mode="BATTLE"
                    anim={activeStage.enemyAnim}
                    size={164}
                    flipX
                  />
                ) : (
                  <PixelSprite
                    enemy={primaryEnemy.enemyDef ?? FALLBACK_CUTSCENE_ENEMY.enemyDef}
                    anim={activeStage.enemyAnim}
                    size={164}
                    flipX={false}
                  />
                )}
              </div>

              {/* Expanding Ghost Eye Impact Shockwave + Explosion Sparks */}
              {isImpactPhase && (
                <>
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40"
                  >
                    {IMPACT_SPARKS.map((sp) => (
                      <span
                        key={sp.id}
                        className="absolute animate-ult-debris"
                        style={
                          {
                            width: sp.size,
                            height: sp.size,
                            backgroundColor: sp.color,
                            boxShadow: `0 0 12px ${sp.color}`,
                            '--dx': `${sp.tx}px`,
                            '--dy': `${sp.ty}px`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                  {showExplosionInCutscene && (
                    <div className="pointer-events-none absolute -top-10 -left-10 z-40">
                      <PixelExplosionEffect
                        accentPrimary="#F97316"
                        accentSecondary="#FEF3C7"
                        hideLabel
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Layered Kamen Rider Ghost Actor (actual Rider Kick sprite during Phase 4 & 5!) */}
            <div
              className="absolute bottom-[68px] sm:bottom-[76px] left-1/2 z-30 transition-transform ease-out"
              style={{
                transitionDuration: `${Math.max(105, Math.round(activeStage.durationMs * scale * 0.55))}ms`,
                transform: `translate3d(${activeStage.actorOffsetX}px, ${
                  activePose.airborne ? activeStage.actorOffsetY - 62 : activeStage.actorOffsetY
                }px, 0)`,
              }}
            >
              <GhostLayeredActor
                pose={activePose}
                vfx={activeStage.vfx}
                scale={ACTOR_SCALE}
                flash={Boolean(activeStage.showFlash)}
                afterimageCount={isDivePhase ? 2 : isAscensionPhase ? 1 : 0}
              />
            </div>

            {/* Bold Arcade Impact Pop Callout */}
            {isImpactPhase && (
              <div className="absolute top-[10%] left-1/2 -translate-x-1/2 z-40 pointer-events-none text-center animate-ult-hit-pop">
                <div
                  className="text-3xl sm:text-5xl font-black italic tracking-wider text-[#FFF7ED]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    WebkitTextStroke: '2px #090607',
                    textShadow: '4px 4px 0 #090607, 0 0 28px rgba(249,115,22,1)',
                  }}
                >
                  OMEGA DRIVE!
                </div>
                <div
                  className="text-sm sm:text-xl font-black tracking-[0.22em] text-amber-300 -mt-1"
                  style={{
                    fontFamily: 'var(--font-display)',
                    textShadow: '2px 2px 0 #090607',
                  }}
                >
                  CRITICAL!
                </div>
              </div>
            )}
          </div>

          {/* White-Orange Radial Impact Flash */}
          {activeStage.showFlash && (
            <div
              className="absolute inset-0 pointer-events-none z-40"
              style={{
                background:
                  'radial-gradient(circle at 64% 56%, rgba(255,247,237,0.82) 0%, rgba(253,186,116,0.48) 26%, rgba(234,88,12,0.24) 50%, transparent 74%)',
              }}
            />
          )}

          {/* Bold Bottom Arcade Subtitle Bar */}
          <div className="relative z-40 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-orange-500/80 bg-[#0E0704]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between">
            <span
              className="text-xs sm:text-base font-bold tracking-[0.14em] text-orange-300 drop-shadow-[0_2px_0_#000]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activeStage.subtitle}
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold text-amber-200">
              {isEndingPhase ? 'RESTORING BATTLE' : 'SOUL DIMENSION'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

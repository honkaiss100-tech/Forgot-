import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX, Zap } from 'lucide-react';
import { BuildAnimPose } from '../data/buildAnimSprites';
import { CharacterDefinition, RiderFormMode } from '../types/game';
import { drawBuildPosePixelFrame } from '../utils/pixelSpriteRenderer';
import { CutsceneTrackController, getBuildFinisherAudioUrl, soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';

export type BuildUltimatePhase = 'READY' | 'TRAJECTORY' | 'CUTIN' | 'STRIKE' | 'IMPACT';

interface BuildUltimateCutsceneProps {
  character: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  skillName: string;
  speedMultiplier?: number;
  targetEnemies?: UltimateTargetEnemy[];
  showExplosionInCutscene?: boolean;
  allowAudio?: boolean;
  onComplete: () => void;
}

const MATH_PARTICLES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 19 + 4) % 92) + 4,
  delayMs: (idx * 105) % 1100,
  sizePx: idx % 3 === 0 ? 7 : 4,
  color: idx % 3 === 0 ? '#38BDF8' : idx % 2 === 0 ? '#EF4444' : '#67E8F9',
}));

const PARABOLA_BLOCKS = Array.from({ length: 18 }, (_, i) => {
  const t = i / 17;
  // Normalized parabola arc from bottom-left (10%, 84%) -> apex (50%, 30%) -> impact-right (82%, 72%)
  const x = 10 + t * 72;
  const peak = 4 * t * (1 - t);
  const y = 84 - peak * 54 - t * 10;
  return { id: i, t, x, y };
});

const BUILD_HIT_POPUPS = [
  { id: 'bh-1', text: 'BEST MATCH!', top: '22%', left: '54%', delay: 0, bg: 'from-sky-500 to-blue-700', border: '#67E8F9' },
  { id: 'bh-2', text: 'TANK BLUE KICK!', top: '42%', left: '66%', delay: 90, bg: 'from-blue-600 via-cyan-500 to-sky-400', border: '#FFFFFF' },
  { id: 'bh-3', text: 'VORTEX CRITICAL!', top: '34%', left: '40%', delay: 180, bg: 'from-rose-500 via-amber-400 to-cyan-500', border: '#FFFFFF' },
  { id: 'bh-4', text: 'FINISH!!', top: '58%', left: '58%', delay: 260, bg: 'from-emerald-400 to-cyan-600', border: '#FDE047' },
];

const BuildPoseSprite: React.FC<{
  pose: BuildAnimPose;
  size?: number;
  className?: string;
}> = ({ pose, size = 160, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const render = () => {
      drawBuildPosePixelFrame(ctx, pose, frame, size, size);
    };
    render();
    const interval = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, 105);

    return () => window.clearInterval(interval);
  }, [pose, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${className}`}
    />
  );
};

export const BuildUltimateCutscene: React.FC<BuildUltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<BuildUltimatePhase>('READY');
  const [readyCrank, setReadyCrank] = useState(false);
  const [readyLocked, setReadyLocked] = useState(false);
  const [crankStage, setCrankStage] = useState<1 | 2 | 3>(1);
  const [trajectoryStep, setTrajectoryStep] = useState<'LAUNCH' | 'SURGE' | 'APEX'>('LAUNCH');
  const [cutinYeahBurst, setCutinYeahBurst] = useState(false);
  const [strikeHit, setStrikeHit] = useState(false);
  const [strikePassed, setStrikePassed] = useState(false);
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);
  const trackRef = useRef<CutsceneTrackController | null>(null);
  const audioPlayingRef = useRef(false);

  const resolvedTargets = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0 ? targetEnemies.slice(0, 3) : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const isGenius = formMode === 'FINAL';
  const useBuildPng = !isGenius && !customImageUrl;
  const hasRealBuildAudio = !isGenius;
  const playbackRate = hasRealBuildAudio && speedMultiplier >= 2 ? 1.48 : 1;
  const scale = hasRealBuildAudio
    ? speedMultiplier >= 2
      ? 1 / 1.48
      : 1
    : speedMultiplier >= 2
      ? 0.62
      : 1;
  const accentPrimary = isGenius ? '#22D3EE' : '#2563EB';
  const accentSecondary = isGenius ? '#F472B6' : '#EF4444';

  const bannerTitle = useMemo(() => {
    const upper = skillName.toUpperCase();
    return upper.endsWith('!') ? upper : `${upper}!`;
  }, [skillName]);

  const slashTitle = useMemo(() => {
    const words = bannerTitle.trim().split(/\s+/);
    if (words.length >= 2) {
      return { top: words[0], main: words.slice(1).join(' ') };
    }
    return { top: isGenius ? 'GENIUS' : 'VORTEX', main: bannerTitle };
  }, [bannerTitle, isGenius]);

  const fadeOutAndReleaseAudio = (fadeMs = 300) => {
    const track = trackRef.current;
    if (track) {
      trackRef.current = null;
      track.fadeOut(fadeMs, true);
    }
  };

  const finishOnce = (keepExplosionTail = false) => {
    if (completedRef.current) return;
    completedRef.current = true;
    fadeOutAndReleaseAudio(keepExplosionTail ? Math.round(3100 * scale) : 280);
    onComplete();
  };

  useEffect(() => {
    const syncMute = () => {
      const eff = soundFx.getEffectiveVolume('ultimate');
      const shouldMute = !allowAudio || audioMutedRef.current || eff <= 0.001;
      trackRef.current?.setMuted(shouldMute);
    };
    syncMute();
    const unsub = soundFx.subscribeSettings(syncMute);
    return unsub;
  }, [allowAudio, audioMuted]);

  useEffect(() => {
    completedRef.current = false;
    audioPlayingRef.current = false;
    setPhase('READY');
    setReadyCrank(false);
    setReadyLocked(false);
    setCrankStage(1);
    setTrajectoryStep('LAUNCH');
    setCutinYeahBurst(false);
    setStrikeHit(false);
    setStrikePassed(false);

    if (hasRealBuildAudio) {
      // Play authentic Kamen Rider Build RabbitTank Vortex Finish audio track (21.28s):
      // 0.0s..5.85s Cranking Build Driver -> 5.85s Pitch Rise Charge Lock -> 6.55s "READY..." -> 7.45s "GO!!"
      // -> 8.65s "VORTEX..." (Parabola Apex) -> 10.20s "FINISH!" (Diagonal Cut-In) -> 11.50s "YEAH!"
      // -> 15.00s Diving Rider Kick -> 16.15s Kick Hit -> 16.65s Land Past Monster -> 17.20s Explosion Boom!
      if (allowAudio) {
        trackRef.current = soundFx.playCutsceneTrack(
          'build-cutscene',
          getBuildFinisherAudioUrl(),
          {
            channel: 'ultimate',
            baseGain: 0.95,
            playbackRate,
            muted: audioMutedRef.current,
            onFallbackSynth: () => {
              if (!audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
                soundFx.ultimate();
              }
            },
          }
        );
      }

      let rafId = 0;
      let cueStep = 0;
      let trackMs = 0;
      let lastCrankBool: boolean | null = null;
      let lastCrankStage: 1 | 2 | 3 = 1;
      let lastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();

      const tick = () => {
        if (completedRef.current) return;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dt = Math.max(0, Math.min(80, now - lastPerf));
        lastPerf = now;

        const track = trackRef.current;
        const trackSec = track ? track.getCurrentTimeSec() : 0;
        if (track && track.isAudioPlaying() && trackSec > 0.03) {
          audioPlayingRef.current = true;
          // Lock 1:1 to audio track currentTime so visual cues stay exact
          trackMs = Math.max(trackMs, trackSec * 1000);
        } else {
          trackMs += dt * playbackRate;
        }

        // Rhythmically crank the Build Driver lever during 0ms..5850ms
        if (trackMs < 5850) {
          const nextCrank = Math.floor(trackMs / 440) % 2 === 1;
          if (nextCrank !== lastCrankBool) {
            lastCrankBool = nextCrank;
            setReadyCrank(nextCrank);
          }
          const nextStage: 1 | 2 | 3 = trackMs >= 4000 ? 3 : trackMs >= 2000 ? 2 : 1;
          if (nextStage !== lastCrankStage) {
            lastCrankStage = nextStage;
            setCrankStage(nextStage);
          }
        }

        if (cueStep < 1 && trackMs >= 5850) {
          cueStep = 1;
          setReadyCrank(true);
          setReadyLocked(true);
          setCrankStage(3);
        }
        if (cueStep < 2 && trackMs >= 6550) {
          cueStep = 2;
          setPhase('TRAJECTORY');
          setTrajectoryStep('LAUNCH');
        }
        if (cueStep < 3 && trackMs >= 7450) {
          cueStep = 3;
          setTrajectoryStep('SURGE');
        }
        if (cueStep < 4 && trackMs >= 8650) {
          cueStep = 4;
          setTrajectoryStep('APEX');
        }
        if (cueStep < 5 && trackMs >= 10200) {
          cueStep = 5;
          setCutinYeahBurst(false);
          setPhase('CUTIN');
        }
        if (cueStep < 6 && trackMs >= 11500) {
          cueStep = 6;
          setCutinYeahBurst(true);
        }
        if (cueStep < 7 && trackMs >= 15000) {
          cueStep = 7;
          setStrikeHit(false);
          setStrikePassed(false);
          setPhase('STRIKE');
        }
          if (cueStep < 8 && trackMs >= 16150) {
          cueStep = 8;
          setStrikeHit(true);
          if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
            soundFx.cutsceneCue('hit');
          }
        }
        if (cueStep < 9 && trackMs >= 16650) {
          cueStep = 9;
          setStrikePassed(true);
        }

        if (showExplosionInCutscene) {
          if (cueStep < 10 && trackMs >= 17200) {
            cueStep = 10;
            setPhase('IMPACT');
            if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
              soundFx.explosion();
            }
          }
          if (cueStep < 11 && trackMs >= 19800) {
            cueStep = 11;
            fadeOutAndReleaseAudio(Math.round(1200 * scale));
          }
          if (trackMs >= 21000) {
            finishOnce(false);
            return;
          }
        } else if (trackMs >= 17200) {
          finishOnce(true);
          return;
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        fadeOutAndReleaseAudio(240);
      };
    }

    // Build Genius (formMode === 'FINAL') fallback synth sequence
    const playCue = (fn: () => void) => {
      if (allowAudio && !audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
        fn();
      }
    };

    playCue(() => soundFx.cutsceneCue('sparkle'));

    const timers: number[] = [
      window.setTimeout(() => {
        setReadyCrank(true);
        setReadyLocked(true);
        setCrankStage(3);
        playCue(() => soundFx.skill());
      }, Math.round(420 * scale)),

      window.setTimeout(() => {
        setPhase('TRAJECTORY');
        setTrajectoryStep('LAUNCH');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(1050 * scale)),

      window.setTimeout(() => {
        setTrajectoryStep('APEX');
        playCue(() => soundFx.ultimate());
      }, Math.round(1660 * scale)),

      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(2250 * scale)),

      window.setTimeout(() => {
        setStrikeHit(false);
        setStrikePassed(false);
        setPhase('STRIKE');
      }, Math.round(3150 * scale)),

      window.setTimeout(() => {
        setStrikeHit(true);
        playCue(() => soundFx.hit());
      }, Math.round(3530 * scale)),

      window.setTimeout(() => {
        setStrikePassed(true);
      }, Math.round(3920 * scale)),
    ];

    if (showExplosionInCutscene) {
      timers.push(
        window.setTimeout(() => {
          setPhase('IMPACT');
          playCue(() => soundFx.explosion());
        }, Math.round(4450 * scale)),
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(5550 * scale))
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(4450 * scale))
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, scale, showExplosionInCutscene, allowAudio]);

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className={`fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#060914] ${
        phase === 'STRIKE' || phase === 'IMPACT' ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Coordinate Graph Lab Blueprint Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(239,68,68,0.14) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Perspective Blueprint Coordinate Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.25) 1px, transparent 1px)',
          backgroundSize: '38px 22px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Tank-Blue & Rabbit-Red Pixel Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {MATH_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute bottom-6 animate-ult-particle"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delayMs}ms`,
              boxShadow: `0 0 10px ${p.color}`,
            }}
          />
        ))}
      </div>

      {/* Top Audio Mute & Skip Controls */}
      <div className="build-ult-controls absolute top-2 right-3 z-50 flex items-center gap-1.5 sm:gap-2">
        {allowAudio && (
          <button
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => {
                const nextMuted = !prev;
                trackRef.current?.setMuted(
                  nextMuted || soundFx.getEffectiveVolume('ultimate') <= 0.001
                );
                return nextMuted;
              });
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1 sm:p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-cyan-400/70 text-cyan-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        )}
        <button
          onClick={() => finishOnce(false)}
          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-rose-400/80 text-rose-100 text-[10.5px] sm:text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </button>
      </div>

      {/* ===================================================================
          STAGE 1: READY / STARTUP ("READY, GO!" + CRANK BUILD DRIVER + v0/theta GRAPH)
         =================================================================== */}
      {phase === 'READY' && (
        <>
          <div className="build-ult-header relative z-20 mx-3 sm:mx-8 mt-2 sm:mt-4 pr-24 sm:pr-28 border border-cyan-400/70 bg-[#0A1124]/92 px-3 sm:px-6 py-1 sm:py-2 flex items-center justify-between gap-2 text-[9.5px] sm:text-xs font-mono font-bold tracking-wider shrink-0">
            <span className="text-cyan-300 flex items-center gap-1.5 truncate">
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">BUILD DRIVER // CRANKING EQUATION</span>
            </span>
            <span className="text-white hidden sm:inline shrink-0">RABBITTANK · VORTEX CHARGE</span>
            <span className="text-rose-300 shrink-0">
              {readyLocked ? 'READY, GO!' : `CRANK ${crankStage}/3`}
            </span>
          </div>

          <div className="build-ult-stage relative z-20 flex-1 min-h-0 flex items-center justify-center gap-4 sm:gap-10 px-4 py-1 overflow-hidden">
            {/* Build Cranking Driver */}
            <div className="relative flex flex-col items-center shrink-0">
              <div
                className={`build-ult-pill mb-1 sm:mb-1.5 px-2.5 py-0.5 bg-[#090B14]/95 border text-[10px] sm:text-sm font-mono font-black shadow-[3px_3px_0_#090A0F] transition-colors whitespace-nowrap ${
                  readyLocked
                    ? 'border-amber-300 text-amber-200 animate-pulse'
                    : 'border-cyan-300 text-white'
                }`}
              >
                {readyLocked ? 'READY, GO!!' : `VORTEX CRANKING... [${crankStage}/3]`}
              </div>

              <div className="relative flex items-center justify-center w-44 h-44 sm:w-64 sm:h-64 landscape-cutscene-ring-wrap">
                {/* Dual Concentric Tank Blue & Rabbit Red Rings (Ex-Aid Scale) */}
                <div
                  className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring transition-all duration-150"
                  style={{
                    borderColor: readyLocked ? '#FDE047' : readyCrank ? '#38BDF8' : '#EF4444',
                    boxShadow: readyLocked
                      ? '0 0 36px rgba(250,204,21,0.9), inset 0 0 22px rgba(56,189,248,0.5)'
                      : readyCrank
                        ? '0 0 28px rgba(56,189,248,0.75), inset 0 0 18px rgba(56,189,248,0.35)'
                        : '0 0 24px rgba(239,68,68,0.65)',
                  }}
                />
                <div
                  className="absolute w-40 h-40 sm:w-52 sm:h-52 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                  style={{
                    borderColor: readyCrank ? '#EF4444' : '#38BDF8',
                    animationDirection: 'reverse',
                    animationDuration: crankStage === 3 ? '0.55s' : '0.9s',
                    boxShadow: '0 0 20px rgba(239,68,68,0.55)',
                  }}
                />
                <div
                  className="absolute w-36 h-36 rounded-full blur-2xl opacity-55 pointer-events-none"
                  style={{ backgroundColor: readyLocked ? '#FACC15' : readyCrank ? '#38BDF8' : '#EF4444' }}
                />
                <div className="relative z-10 drop-shadow-[0_0_20px_rgba(56,189,248,0.8)] landscape-cutscene-sprite">
                  {useBuildPng ? (
                    <BuildPoseSprite
                      pose={readyCrank ? 'PREP' : 'ULT_READY'}
                      size={160}
                    />
                  ) : (
                    <PixelSprite
                      character={character}
                      mode="BATTLE"
                      anim="SKILL"
                      size={160}
                      formMode={formMode}
                      customImageUrl={customImageUrl}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Episode 1 Physics Coordinate Graph Panel (y, x, v0, theta) */}
            <div className="build-ult-graph relative w-44 sm:w-64 h-36 sm:h-56 bg-[#0B1226]/90 border-2 border-cyan-400/70 p-2.5 sm:p-3 shadow-[0_0_24px_rgba(37,99,235,0.4)] flex flex-col justify-between shrink-0">
              <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300 font-bold">
                <span>VORTEX TRAJECTORY</span>
                <span className={readyLocked ? 'text-amber-300' : 'text-rose-300'}>
                  {readyLocked ? 'LOCKED!' : 'BEST MATCH'}
                </span>
              </div>
              <svg viewBox="0 0 200 130" className="w-full h-full">
                {/* Coordinate Axes */}
                <line x1="28" y1="112" x2="188" y2="112" stroke="#67E8F9" strokeWidth="2.5" />
                <line x1="28" y1="112" x2="28" y2="12" stroke="#67E8F9" strokeWidth="2.5" />
                {/* Arrowheads */}
                <polygon points="188,112 180,108 180,116" fill="#67E8F9" />
                <polygon points="28,12 24,20 32,20" fill="#67E8F9" />
                {/* Launch Vector v0 */}
                <line x1="28" y1="112" x2="136" y2="26" stroke="#FFFFFF" strokeWidth="2.5" />
                <polygon points="136,26 125,28 131,36" fill="#FFFFFF" />
                {/* Dashed Parabolic Arc */}
                <path
                  d="M 28 112 Q 108 18 184 86"
                  fill="none"
                  stroke={readyLocked ? '#FACC15' : '#38BDF8'}
                  strokeWidth={readyLocked ? '3' : '2.5'}
                  strokeDasharray="6 4"
                />
                {/* Target impact node lights up as cranking reaches stage 2-3 */}
                {crankStage >= 2 && (
                  <circle
                    cx="184"
                    cy="86"
                    r={readyLocked ? 6 : 4}
                    fill={readyLocked ? '#FACC15' : '#EF4444'}
                  />
                )}
                {/* Angle Arc */}
                <path d="M 62 112 A 34 34 0 0 0 54 91" fill="none" stroke="#FACC15" strokeWidth="2" />
                <text x="14" y="20" fill="#67E8F9" fontSize="12" fontFamily="monospace" fontWeight="bold">
                  y
                </text>
                <text x="180" y="126" fill="#67E8F9" fontSize="12" fontFamily="monospace" fontWeight="bold">
                  x
                </text>
                <text x="64" y="54" fill="#FFFFFF" fontSize="13" fontFamily="monospace" fontWeight="bold">
                  V₀
                </text>
                <text x="68" y="102" fill="#FACC15" fontSize="12" fontFamily="monospace" fontWeight="bold">
                  θ
                </text>
                <text x="14" y="125" fill="#94A3B8" fontSize="11" fontFamily="monospace">
                  0
                </text>
              </svg>
            </div>
          </div>

          <div className="build-ult-footer relative z-20 mx-3 sm:mx-8 mb-2 sm:mb-3 bg-[#090B14]/90 border-2 border-cyan-400/75 px-3 sm:px-4 py-1 sm:py-2 text-center shrink-0">
            <span
              className="text-xs sm:text-xl font-black italic text-white tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {readyLocked ? 'READY, GO! — EQUATION LOCKED!' : 'ARE YOU READY? — VORTEX CHARGE!'}
            </span>
          </div>
        </>
      )}

      {/* ===================================================================
          STAGE 2: MATHEMATICAL LAUNCH & PARABOLA APEX (BLUE RIGHT LEG READY!)
         =================================================================== */}
      {phase === 'TRAJECTORY' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-cyan-400/80 bg-[#0A1124]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-cyan-300">
              {trajectoryStep === 'APEX'
                ? 'PARABOLA APEX // RIGHT TANK LEG LOCKED'
                : trajectoryStep === 'SURGE'
                  ? 'READY, GO!! // VORTEX ACCELERATION'
                  : 'VORTEX TRAJECTORY // MATHEMATICAL LAUNCH'}
            </span>
            <span className="text-amber-300 pr-24">A = √(x−k) / Mc</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center overflow-hidden px-4">
            {/* Floating Chemical & Physics Equations */}
            <div className="absolute left-[10%] top-[18%] text-xs sm:text-sm font-mono font-bold text-cyan-300/85 drop-shadow-[0_0_8px_rgba(56,189,248,0.7)]">
              HO — C(=O) — CO₂H
            </div>
            <div className="absolute right-[12%] top-[20%] text-xs sm:text-sm font-mono font-bold text-rose-300/90 drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]">
              A = √(x − +k) / Mc
            </div>

            {/* 3D Segmented Pixel-Block Parabola Curve (from IMG_2739!) */}
            {PARABOLA_BLOCKS.map((blk) => {
              const visible =
                trajectoryStep === 'APEX'
                  ? blk.id <= 16
                  : trajectoryStep === 'SURGE'
                    ? blk.id <= 12
                    : blk.id <= 7;
              if (!visible) return null;
              return (
                <div
                  key={blk.id}
                  className="absolute w-4 h-4 sm:w-6 sm:h-6 bg-gradient-to-br from-white via-sky-200 to-blue-500 border-2 border-[#090A0F] shadow-[0_0_10px_rgba(56,189,248,0.75)] transition-all duration-150"
                  style={{
                    left: `${blk.x}%`,
                    top: `${blk.y}%`,
                    transform: 'translate(-50%, -50%) rotate(-12deg)',
                  }}
                />
              );
            })}

            {/* Build Ascending Launch -> Top of Parabola (Blue Right Leg Extended!) */}
            <div
              className="absolute z-20 transition-all duration-500 ease-out flex flex-col items-center"
              style={{
                left: trajectoryStep === 'APEX' ? '52%' : trajectoryStep === 'SURGE' ? '38%' : '22%',
                top: trajectoryStep === 'APEX' ? '26%' : trajectoryStep === 'SURGE' ? '34%' : '48%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              {useBuildPng ? (
                <BuildPoseSprite
                  pose={trajectoryStep === 'APEX' ? 'ULT_APEX' : 'ULT_LAUNCH'}
                  size={152}
                  className="drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                />
              ) : (
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="FINISHER"
                  size={152}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              )}
              <div className="mt-1 px-2.5 py-0.5 bg-[#090B14]/95 border border-cyan-300 text-[10px] sm:text-xs font-mono font-bold text-cyan-200">
                {trajectoryStep === 'APEX'
                  ? 'TOP OF PARABOLA · TANK LEG READY!'
                  : trajectoryStep === 'SURGE'
                    ? 'READY, GO!! ↑↑'
                    : 'VORTEX TRAJECTORY ↑'}
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-3 bg-[#090B14]/90 border-2 border-blue-400/80 px-4 py-2 text-center">
            <span
              className="text-sm sm:text-xl font-black italic text-cyan-200 tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {trajectoryStep === 'APEX'
                ? 'VORTEX FINISH! — LOCKED ON TARGET!'
                : 'SOLVING VORTEX TRAJECTORY... BEST MATCH!'}
            </span>
          </div>
        </>
      )}

      {/* ===================================================================
          STAGE 3: FULL-BLEED TOKUSATSU DIAGONAL CUT-IN (EX-AID STYLE + BUILD DNA)
         =================================================================== */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#05040A]">
          {/* Top Cinema Letterbox Bar */}
          <div
            className={`h-11 sm:h-16 bg-black border-b flex items-center justify-center landscape-cutscene-bar ${
              isGenius ? 'border-pink-400/60' : 'border-cyan-400/50'
            }`}
          >
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_12px_rgba(56,189,248,0.85)] inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isGenius
                ? 'GENIUS FULLBOTTLE!!'
                : cutinYeahBurst
                  ? 'VORTEX FINISH · YEAH!!'
                  : 'BEST MATCH!!'}
            </span>
          </div>

          {/* Center Cut-In Stage: Full-Bleed Diagonal Tokusatsu Split (Matches Ex-Aid + Build Signature Elements) */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
            {/* UPPER-LEFT FULL-BLEED PANEL: Rabbit-Red / Tank-Navy Split + Physics Chalkboard Formulas + Zoomed Build Visor */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#470B19] via-[#17113B] to-[#0A2558]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              {/* Blueprint Grid Overlay */}
              <div
                className="absolute inset-0 pointer-events-none opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(103,232,249,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(248,113,113,0.2) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />
              {/* Dual Rabbit-Red / Tank-Blue Glow */}
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 26% 32%, rgba(239,68,68,0.5) 0%, rgba(37,99,235,0.3) 44%, transparent 74%)',
                }}
              />
              {/* Signature Build Physics & Chemical Equations Watermark */}
              <div className="hidden sm:flex flex-col items-end gap-1 absolute right-[8%] top-[7%] pointer-events-none font-mono text-right opacity-65">
                <span className="text-xs font-bold text-cyan-200 tracking-wider drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]">
                  A = √(x − +k) / Mc
                </span>
                <span className="text-[11px] font-bold text-rose-200 tracking-wider">
                  y = V₀t·sinθ − ½gt²
                </span>
                <span className="text-[10px] font-bold text-amber-200/90 tracking-widest">
                  BEST MATCH : RABBIT × TANK
                </span>
              </div>
              <div className="absolute left-[3%] sm:left-[7%] top-[2%] w-[56vw] sm:w-[430px] max-w-[460px] h-[64%] sm:h-[70%] animate-ult-portrait landscape-cutscene-face-panel">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                />
              </div>
            </div>

            {/* LOWER-RIGHT FULL-BLEED PANEL: Build Driver Crank Gear + Fullbottle Pair + Driver Belt */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#052957] via-[#0B1C3D] to-[#2B0814]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 75% 70%, rgba(56,189,248,0.55) 0%, rgba(239,68,68,0.24) 46%, transparent 74%)',
                }}
              />

              {/* Subtle Parabolic Curve + Rotating Build Crank Gear Watermark */}
              <svg
                viewBox="0 0 360 180"
                className="absolute right-0 bottom-0 w-[68%] h-[78%] pointer-events-none opacity-25"
                preserveAspectRatio="none"
              >
                <path
                  d="M 20 165 Q 165 25 340 120"
                  fill="none"
                  stroke="#67E8F9"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                />
                <circle cx="290" cy="128" r="46" fill="none" stroke="#38BDF8" strokeWidth="3" strokeDasharray="12 6" />
                <circle cx="290" cy="128" r="26" fill="none" stroke="#EF4444" strokeWidth="2.5" />
              </svg>

              {/* Build Signature Twin Fullbottle HUD (Rabbit Red + Tank Blue) */}
              <div className="hidden sm:flex items-end gap-2.5 absolute left-[5%] bottom-[10%] z-20 pointer-events-none bg-[#070B18]/85 border border-cyan-400/60 px-3 py-2 shadow-[4px_4px_0_#090A0F]">
                <div className="flex flex-col items-center">
                  <div className="w-2.5 h-1.5 bg-slate-200 border border-black" />
                  <div className="w-5 h-9 bg-gradient-to-b from-rose-400 via-red-600 to-rose-900 border-2 border-white flex items-center justify-center">
                    <span className="text-[9px] font-mono font-black text-white">R</span>
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-2.5 h-1.5 bg-slate-200 border border-black" />
                  <div className="w-5 h-9 bg-gradient-to-b from-cyan-300 via-blue-600 to-indigo-950 border-2 border-white flex items-center justify-center">
                    <span className="text-[9px] font-mono font-black text-white">T</span>
                  </div>
                </div>
                <div className="flex flex-col justify-center font-mono leading-tight pl-1">
                  <span className="text-[10px] font-bold text-rose-300">RABBIT</span>
                  <span className="text-[10px] font-bold text-cyan-300">TANK</span>
                  <span className="text-[9px] text-amber-300 font-bold">BEST MATCH</span>
                </div>
              </div>

              <div className="absolute right-[2%] sm:right-[5%] bottom-[2%] w-[72vw] sm:w-[540px] max-w-[560px] h-[62%] sm:h-[68%] landscape-cutscene-beltfoot-panel">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                />
              </div>
            </div>

            {/* FULL-BLEED DIAGONAL VORTEX FINISH SLASH RIBBON (Edge-to-Edge like Ex-Aid) */}
            <div
              key={cutinYeahBurst ? 'cutin-yeah' : 'cutin-finish'}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]"
            >
              <div className="animate-ult-banner-slam w-full">
                <div
                  className={`relative py-2 sm:py-3.5 border-y-4 shadow-[0_0_40px_rgba(56,189,248,0.88)] overflow-hidden landscape-cutscene-banner-box ${
                    cutinYeahBurst ? 'border-amber-200' : 'border-white'
                  }`}
                  style={{
                    background: isGenius
                      ? 'linear-gradient(90deg, #EC4899 0%, #FACC15 34%, #22D3EE 68%, #6366F1 100%)'
                      : 'linear-gradient(90deg, #DC2626 0%, #F97316 24%, #FACC15 48%, #2563EB 74%, #22D3EE 100%)',
                  }}
                >
                  {/* Build Blueprint Pixel Spark Texture Across Ribbon */}
                  <div
                    className="absolute inset-0 opacity-25 pointer-events-none"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FFFFFF 2px, transparent 2px), radial-gradient(#67E8F9 1.5px, transparent 1.5px)',
                      backgroundSize: '24px 24px',
                      backgroundPosition: '0 0, 12px 12px',
                    }}
                  />
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    {slashTitle.top && (
                      <span
                        className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                        style={{
                          fontFamily: 'var(--font-display)',
                          WebkitTextStroke: '1.5px #090A0F',
                          textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(56,189,248,0.9)',
                        }}
                      >
                        {slashTitle.top}
                      </span>
                    )}
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FEF08A] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #090A0F',
                        textShadow: '4px 4px 0 #090A0F, 0 0 22px rgba(255,255,255,0.9)',
                      }}
                    >
                      {cutinYeahBurst ? `${slashTitle.main} YEAH!!` : slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Cinema Letterbox Bar */}
          <div
            className={`h-11 sm:h-16 bg-black border-t flex items-center justify-center landscape-cutscene-bar ${
              isGenius ? 'border-pink-400/60' : 'border-cyan-400/50'
            }`}
          >
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(56,189,248,0.8)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isGenius ? 'KAMEN RIDER BUILD · GENIUS' : 'KAMEN RIDER BUILD · RABBITTANK'}
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================
          STAGE 4 & 5: BLUE RIGHT-LEG RIDER KICK DESCENT -> KICK THROUGH -> BURST!
         =================================================================== */}
      {(phase === 'STRIKE' || phase === 'IMPACT') && (
        <div className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-10 overflow-hidden">
          {/* Parabolic Graph-Grid Vortex Funnel Behind Kick */}
          <svg
            viewBox="0 0 800 420"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
            preserveAspectRatio="none"
          >
            {/* Parabolic Cyan/Blue Trajectory Funnel */}
            <path
              d="M 40 40 Q 250 180 510 265"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="44"
              strokeOpacity="0.22"
            />
            <path
              d="M 40 40 Q 250 180 510 265"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="4"
              strokeDasharray="10 8"
            />
            <path
              d="M 20 80 Q 240 225 510 282"
              fill="none"
              stroke="#2563EB"
              strokeWidth="5"
            />
            <path
              d="M 65 10 Q 280 140 520 245"
              fill="none"
              stroke="#EF4444"
              strokeWidth="3"
              strokeOpacity="0.7"
            />
          </svg>

          {/* Blue & White Speed Streaks */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[18, 34, 52, 68, 82].map((topPct, idx) => (
              <div
                key={topPct}
                className="absolute left-0 right-0 h-1.5 animate-ult-speedline"
                style={{
                  top: `${topPct}%`,
                  background: idx % 2 === 0 ? '#38BDF8' : '#FFFFFF',
                  animationDelay: `${idx * 45}ms`,
                }}
              />
            ))}
          </div>

          {/* Target Monster / Rival Positioned Center-Left (Ex-Aid Stage Layout) */}
          <div className="relative z-20 -translate-x-[12vw] sm:-translate-x-[10vw] translate-y-2 flex items-end justify-center gap-2 sm:gap-5">
            {resolvedTargets.map((target, idx) => (
              <div
                key={`${target.name}-${idx}`}
                className={`relative flex flex-col items-center transition-all duration-200 ${
                  phase === 'STRIKE' && strikeHit ? 'animate-ult-monster-hit' : ''
                } ${phase === 'IMPACT' ? 'opacity-25 scale-90' : ''}`}
              >
                <div className="landscape-cutscene-monster">
                  {target.charDef ? (
                    <PixelSprite
                      character={target.charDef}
                      mode="BATTLE"
                      anim={strikeHit || phase === 'IMPACT' ? 'DAMAGE' : 'IDLE'}
                      size={140}
                      flipX
                      formMode={target.formMode || 'BASE'}
                    />
                  ) : (
                    <PixelSprite
                      enemy={target.enemyDef || FALLBACK_CUTSCENE_ENEMY.enemyDef}
                      anim={strikeHit || phase === 'IMPACT' ? 'DAMAGE' : 'IDLE'}
                      size={idx === 0 ? 152 : 120}
                    />
                  )}
                </div>
                <span className="mt-1 px-2 py-0.5 bg-[#090A0F]/90 border border-cyan-500/60 text-[10px] font-mono text-cyan-200">
                  {target.name}
                </span>

                {/* Tank Blue & Gold Kick Impact Burst on Monster */}
                {phase === 'STRIKE' && strikeHit && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30">
                    <div
                      className="w-28 h-28 sm:w-44 sm:h-44 rounded-full border-4 border-cyan-300 animate-shockwave"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.88) 42%, rgba(37,99,235,0.2) 78%, transparent 100%)',
                      }}
                    />
                  </div>
                )}

                {phase === 'IMPACT' && showExplosionInCutscene && idx === 0 && (
                  <PixelExplosionEffect
                    accentPrimary="#2563EB"
                    accentSecondary="#4ADE80"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Kamen Rider Build: Diving Kick with BLUE RIGHT LEG -> Landed Past Monster on Right */}
          {phase === 'STRIKE' && (
            <div
              className={`pointer-events-none absolute z-30 ${
                strikePassed
                  ? 'right-[8%] sm:right-[14%] bottom-[16%] transition-all duration-200'
                  : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-zeztz-kick-through'
              }`}
            >
              <div className="relative flex items-center justify-center landscape-cutscene-sprite">
                {/* Swirling Tank-Blue Vortex Cone Leading the Blue Right Foot */}
                {!strikePassed && (
                  <div
                    className="absolute -right-6 -bottom-3 w-20 h-20 sm:w-28 sm:h-28 rounded-full border-4 border-cyan-300/90 animate-pulse pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(103,232,249,0.55) 0%, rgba(37,99,235,0.45) 55%, transparent 75%)',
                      boxShadow: '0 0 24px rgba(56,189,248,0.95)',
                    }}
                  />
                )}
                {useBuildPng ? (
                  <BuildPoseSprite
                    pose={strikePassed ? 'ULT_LAND' : 'FINISHER'}
                    size={strikePassed ? 156 : 172}
                    className="drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                  />
                ) : (
                  <PixelSprite
                    character={character}
                    mode="BATTLE"
                    anim={strikePassed ? 'VICTORY' : 'FINISHER'}
                    size={168}
                    formMode={formMode}
                    customImageUrl={customImageUrl}
                  />
                )}
              </div>
            </div>
          )}

          {/* Build Clean Landing Pose on Right Clear of Explosion During IMPACT */}
          {phase === 'IMPACT' && (
            <div className="pointer-events-none absolute right-[8%] sm:right-[14%] bottom-[16%] z-30 landscape-cutscene-sprite">
              {useBuildPng ? (
                <BuildPoseSprite
                  pose="ULT_LAND"
                  size={156}
                  className="drop-shadow-[0_0_18px_rgba(56,189,248,0.8)]"
                />
              ) : (
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="VICTORY"
                  size={156}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              )}
            </div>
          )}

          {/* Comic Hit Popups */}
          {phase === 'STRIKE' &&
            strikeHit &&
            BUILD_HIT_POPUPS.map((pop) => (
              <div
                key={pop.id}
                className={`pointer-events-none absolute z-40 px-3 sm:px-4 py-1 bg-gradient-to-r ${pop.bg} border-2 font-black italic text-white text-sm sm:text-2xl tracking-wider shadow-[4px_4px_0_#090A0F] animate-ult-hit-pop landscape-cutscene-pop`}
                style={{
                  top: pop.top,
                  left: pop.left,
                  borderColor: pop.border,
                  animationDelay: `${pop.delay}ms`,
                  fontFamily: 'var(--font-display)',
                  textShadow: '2px 2px 0 #090A0F',
                }}
              >
                {pop.text}
              </div>
            ))}

          {/* Bottom Vortex Formula Banner */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#090B14]/92 border-2 border-cyan-400 text-center">
            <span
              className="text-sm sm:text-xl font-black italic tracking-widest text-cyan-200"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strikePassed ? 'VORTEX FINISH · EQUATION COMPLETE!' : bannerTitle}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

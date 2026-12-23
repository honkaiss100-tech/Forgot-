import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Disc, FastForward, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { OooAnimPose } from '../data/oooAnimSprites';
import { CharacterDefinition, RiderFormMode } from '../types/game';
import { drawOooPosePixelFrame } from '../utils/pixelSpriteRenderer';
import { CutsceneTrackController, getOooFinisherAudioUrl, soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { OooImpactVfx } from './OooImpactVfx';
import { computeOooCameraState, NEUTRAL_OOO_CAMERA, OooCameraState } from '../utils/oooCameraRig';

export type OooUltimatePhase = 'SCAN' | 'RINGS' | 'CUTIN' | 'STRIKE' | 'IMPACT';

interface OooUltimateCutsceneProps {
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

const MEDAL_PARTICLES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 17 + 6) % 92) + 4,
  delayMs: (idx * 95) % 1050,
  sizePx: idx % 3 === 0 ? 7 : 4,
  color: idx % 3 === 0 ? '#EF4444' : idx % 3 === 1 ? '#FACC15' : '#22C55E',
}));

const OOO_MEDAL_SLOTS = [
  {
    id: 'TAKA',
    label: 'TAKA',
    kanji: '鷹',
    color: '#EF4444',
    bg: 'from-red-500 via-rose-600 to-red-900',
    ringBorder: '#FCA5A5',
    glow: 'rgba(239,68,68,0.85)',
  },
  {
    id: 'TORA',
    label: 'TORA',
    kanji: '虎',
    color: '#FACC15',
    bg: 'from-amber-300 via-yellow-500 to-amber-700',
    ringBorder: '#FEF08A',
    glow: 'rgba(250,204,21,0.85)',
  },
  {
    id: 'BATTA',
    label: 'BATTA',
    kanji: '飛蝗',
    color: '#22C55E',
    bg: 'from-emerald-400 via-green-500 to-emerald-800',
    ringBorder: '#86EFAC',
    glow: 'rgba(34,197,94,0.85)',
  },
] as const;

const OOO_HIT_POPUPS = [
  { id: 'oh-1', text: 'TAKA!', top: '20%', left: '52%', delay: 0, bg: 'from-red-600 to-rose-700', border: '#FCA5A5' },
  { id: 'oh-2', text: 'TORA!', top: '38%', left: '66%', delay: 80, bg: 'from-amber-400 to-yellow-600', border: '#FFFFFF' },
  { id: 'oh-3', text: 'BATTA!', top: '32%', left: '38%', delay: 160, bg: 'from-emerald-500 to-green-700', border: '#FFFFFF' },
  { id: 'oh-4', text: 'TATOBA KICK!!', top: '58%', left: '56%', delay: 240, bg: 'from-red-500 via-amber-400 to-emerald-500', border: '#FEF08A' },
];

const OooPoseSprite: React.FC<{
  pose: OooAnimPose;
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
      drawOooPosePixelFrame(ctx, pose, frame, size, size);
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

export const OooUltimateCutscene: React.FC<OooUltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<OooUltimatePhase>('SCAN');
  const [scanSub, setScanSub] = useState<'READY' | 'SCANNING' | 'CHARGE'>('READY');
  const [scannedMedals, setScannedMedals] = useState<0 | 1 | 2 | 3>(0);
  const [ringsStep, setRingsStep] = useState<'JUMP' | 'AIM'>('JUMP');
  const [strikeStage, setStrikeStage] = useState<'DIVE' | 'KICK'>('DIVE');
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

  // Scoped 2.5D virtual camera DOM refs (driven strictly by audio master clock; zero extra React re-renders)
  const bgGridRef = useRef<HTMLDivElement | null>(null);
  const floorRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<HTMLDivElement | null>(null);
  const scanStageRef = useRef<HTMLDivElement | null>(null);
  const ringsStageRef = useRef<HTMLDivElement | null>(null);
  const ring1Ref = useRef<HTMLDivElement | null>(null);
  const ring2Ref = useRef<HTMLDivElement | null>(null);
  const ring3Ref = useRef<HTMLDivElement | null>(null);
  const strikeStageRef = useRef<HTMLDivElement | null>(null);
  const cutinFaceRef = useRef<HTMLDivElement | null>(null);
  const cutinBeltRef = useRef<HTMLDivElement | null>(null);
  const strikeRing1Ref = useRef<SVGEllipseElement | null>(null);
  const strikeRing2Ref = useRef<SVGEllipseElement | null>(null);
  const strikeRing3Ref = useRef<SVGEllipseElement | null>(null);
  const chargeGlowRef = useRef<HTMLDivElement | null>(null);
  const impactBoostRef = useRef<HTMLDivElement | null>(null);

  const applyCameraDom = (cam: OooCameraState) => {
    const worldT = `perspective(${Math.round(cam.perspectivePx)}px) translate3d(${cam.panX.toFixed(2)}%, ${cam.panY.toFixed(2)}%, 0) translate3d(${cam.shakeX.toFixed(1)}px, ${cam.shakeY.toFixed(1)}px, 0) scale(${cam.scale.toFixed(4)}) rotateX(${cam.tiltXDeg.toFixed(2)}deg) rotate(${cam.rollDeg.toFixed(2)}deg)`;

    if (scanStageRef.current) scanStageRef.current.style.transform = worldT;
    if (ringsStageRef.current) ringsStageRef.current.style.transform = worldT;
    if (strikeStageRef.current) strikeStageRef.current.style.transform = worldT;

    if (bgGridRef.current) {
      bgGridRef.current.style.transform = `translate3d(${cam.bgParallaxX.toFixed(1)}px, ${cam.bgParallaxY.toFixed(1)}px, 0) scale(1.08)`;
    }
    if (floorRef.current) {
      floorRef.current.style.transform = `translate3d(0, ${cam.floorShiftY.toFixed(1)}px, 0) perspective(380px) rotateX(62deg)`;
    }
    if (particlesRef.current) {
      particlesRef.current.style.transform = `translate3d(${cam.particleParallaxX.toFixed(1)}px, ${cam.particleParallaxY.toFixed(1)}px, 0)`;
    }

    // Scoped cut-in artwork push-in (diagonal banner remains stationary and sharp!)
    if (cutinFaceRef.current) {
      cutinFaceRef.current.style.transform = `translate3d(${cam.cutinFaceX.toFixed(1)}px, 0, 0) scale(${cam.cutinFaceScale.toFixed(3)})`;
    }
    if (cutinBeltRef.current) {
      cutinBeltRef.current.style.transform = `translate3d(${cam.cutinBeltX.toFixed(1)}px, 0, 0) scale(${cam.cutinBeltScale.toFixed(3)})`;
    }

    // Phase D: Depth-scaled Core Medal rings aligned with flight path
    const applyRing = (el: HTMLDivElement | null, idx: 0 | 1 | 2) => {
      if (!el) return;
      const sc = cam.ringDepthScale[idx] + cam.ringPulse[idx] * 0.14;
      const sx = cam.ringShiftX[idx];
      const sy = cam.ringShiftY[idx];
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(-16deg) scale(${sc.toFixed(3)})`;
      if (cam.ringPulse[idx] > 0.02) {
        el.style.filter = `brightness(${(1 + cam.ringPulse[idx] * 0.55).toFixed(2)})`;
      } else {
        el.style.filter = '';
      }
    };
    applyRing(ring1Ref.current, 0);
    applyRing(ring2Ref.current, 1);
    applyRing(ring3Ref.current, 2);

    // Phase E: Traversal pulses on the 3 perspective rings during TaToBa Kick
    const applyStrikeRing = (el: SVGEllipseElement | null, idx: 0 | 1 | 2) => {
      if (!el) return;
      const p = cam.ringPulse[idx];
      el.setAttribute('stroke-width', (6 + p * 7).toFixed(2));
      el.setAttribute('stroke-opacity', (0.85 + p * 0.15).toFixed(2));
    };
    applyStrikeRing(strikeRing1Ref.current, 0);
    applyStrikeRing(strikeRing2Ref.current, 1);
    applyStrikeRing(strikeRing3Ref.current, 2);

    if (chargeGlowRef.current) {
      chargeGlowRef.current.style.opacity = cam.chargePeakGlow.toFixed(3);
    }
    if (impactBoostRef.current) {
      impactBoostRef.current.style.opacity = cam.impactFlashBoost.toFixed(3);
    }
  };

  const resolvedTargets = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0 ? targetEnemies.slice(0, 3) : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const isPuToTyra = formMode === 'FINAL';
  const useOooSprites = !isPuToTyra && !customImageUrl;
  const hasRealOooAudio = !isPuToTyra;
  const playbackRate = hasRealOooAudio && speedMultiplier >= 2 ? 1.48 : 1;
  const scale = hasRealOooAudio
    ? speedMultiplier >= 2
      ? 1 / 1.48
      : 1
    : speedMultiplier >= 2
      ? 0.62
      : 1;
  const accentPrimary = isPuToTyra ? '#A855F7' : '#EF4444';
  const accentSecondary = isPuToTyra ? '#38BDF8' : '#22C55E';

  const bannerTitle = useMemo(() => {
    const upper = skillName.toUpperCase();
    return upper.endsWith('!') ? upper : `${upper}!`;
  }, [skillName]);

  const slashTitle = useMemo(() => {
    const words = bannerTitle.trim().split(/\s+/);
    if (words.length >= 2) {
      return { top: words[0], main: words.slice(1).join(' ') };
    }
    return { top: isPuToTyra ? 'PUTOTYRA' : 'SCANNING CHARGE', main: bannerTitle };
  }, [bannerTitle, isPuToTyra]);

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
    applyCameraDom(NEUTRAL_OOO_CAMERA);
    fadeOutAndReleaseAudio(keepExplosionTail ? Math.round(1400 * scale) : 260);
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
    setPhase('SCAN');
    setScanSub('READY');
    setScannedMedals(0);
    setRingsStep('JUMP');
    setStrikeStage('DIVE');
    setStrikeHit(false);
    setStrikePassed(false);

    if (hasRealOooAudio) {
      // Play authentic Kamen Rider OOO TaToBa Scanning Charge / Tatoba Kick audio track (11.75s):
      // 0.00s..4.00s OOO Driver Standby -> 4.05s Taka / 4.65s Tora / 5.25s Batta O-Scanner Sweep
      // -> 5.95s "SCANNING..." -> 6.45s "CHARGE!!"
      // -> 7.35s High Leap & 3 Core Medal Rings Summon -> 7.85s Mid-Air Aim
      // -> 8.35s Diagonal Cut-In -> 9.25s Diving Charge Through 3 Rings
      // -> 9.45s Tatoba Kick Pose -> 9.70s Kick Hit -> 10.15s Land Past Monster -> 10.50s Explosion Boom!
      if (allowAudio) {
        trackRef.current = soundFx.playCutsceneTrack(
          'ooo-cutscene',
          getOooFinisherAudioUrl(),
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
          trackMs = Math.max(trackMs, trackSec * 1000);
        } else {
          trackMs += dt * playbackRate;
        }

        if (cueStep < 1 && trackMs >= 4050) {
          cueStep = 1;
          setScanSub('SCANNING');
          setScannedMedals(1);
        }
        if (cueStep < 2 && trackMs >= 4650) {
          cueStep = 2;
          setScannedMedals(2);
        }
        if (cueStep < 3 && trackMs >= 5250) {
          cueStep = 3;
          setScannedMedals(3);
        }
        if (cueStep < 4 && trackMs >= 5950) {
          cueStep = 4;
          setScanSub('CHARGE');
        }
        if (cueStep < 5 && trackMs >= 7350) {
          cueStep = 5;
          setPhase('RINGS');
          setRingsStep('JUMP');
        }
        if (cueStep < 6 && trackMs >= 7850) {
          cueStep = 6;
          setRingsStep('AIM');
        }
        if (cueStep < 7 && trackMs >= 8350) {
          cueStep = 7;
          setPhase('CUTIN');
        }
        if (cueStep < 8 && trackMs >= 9250) {
          cueStep = 8;
          setStrikeHit(false);
          setStrikePassed(false);
          setStrikeStage('DIVE');
          setPhase('STRIKE');
        }
        if (cueStep < 9 && trackMs >= 9450) {
          cueStep = 9;
          setStrikeStage('KICK');
        }
        if (cueStep < 10 && trackMs >= 9700) {
          cueStep = 10;
          setStrikeHit(true);
          if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
            soundFx.playOooTatobaKickImpact();
          }
        }
        if (cueStep < 11 && trackMs >= 10150) {
          cueStep = 11;
          setStrikePassed(true);
        }

        if (showExplosionInCutscene) {
          if (cueStep < 12 && trackMs >= 10500) {
            cueStep = 12;
            setPhase('IMPACT');
            if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
              soundFx.explosion();
            }
          }
          if (cueStep < 13 && trackMs >= 11350) {
            cueStep = 13;
            fadeOutAndReleaseAudio(Math.round(450 * scale));
          }
          if (trackMs >= 11700) {
            finishOnce(false);
            return;
          }
        } else if (trackMs >= 10500) {
          finishOnce(true);
          return;
        }

        // Drive scoped 2.5D virtual camera directly from the audio master clock (trackMs)
        applyCameraDom(computeOooCameraState(trackMs, showExplosionInCutscene));

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        applyCameraDom(NEUTRAL_OOO_CAMERA);
        fadeOutAndReleaseAudio(240);
      };
    }

    // PuToTyra (formMode === 'FINAL') fallback synth sequence
    const playCue = (fn: () => void) => {
      if (allowAudio && !audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
        fn();
      }
    };

    playCue(() => soundFx.cutsceneCue('sparkle'));

    const timers: number[] = [
      // Stage 1: O Scanner sweeps Taka -> Tora -> Batta Core Medals
      window.setTimeout(() => {
        setScanSub('SCANNING');
        setScannedMedals(1);
        playCue(() => soundFx.playOooScanStep(1));
      }, Math.round(520 * scale)),

      window.setTimeout(() => {
        setScannedMedals(2);
        playCue(() => soundFx.playOooScanStep(2));
      }, Math.round(820 * scale)),

      window.setTimeout(() => {
        setScannedMedals(3);
        playCue(() => soundFx.playOooScanStep(3));
      }, Math.round(1120 * scale)),

      // Scanning Charge Burst
      window.setTimeout(() => {
        setScanSub('CHARGE');
        playCue(() => soundFx.playOooScanningCharge());
      }, Math.round(1450 * scale)),

      // Stage 2: Jump & 3 OOO Core Medal Rings Summon -> Mid-Air Aim
      window.setTimeout(() => {
        setPhase('RINGS');
        setRingsStep('JUMP');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(2200 * scale)),

      window.setTimeout(() => {
        setRingsStep('AIM');
        playCue(() => soundFx.skill());
      }, Math.round(2650 * scale)),

      // Stage 3: Full-Bleed Diagonal Tokusatsu Cut-In
      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.ultimate());
      }, Math.round(3150 * scale)),

      // Stage 4: Diving Charge Through 3 Rings -> Tatoba Kick! -> Landing Finish
      window.setTimeout(() => {
        setStrikeHit(false);
        setStrikePassed(false);
        setStrikeStage('DIVE');
        setPhase('STRIKE');
      }, Math.round(4050 * scale)),

      window.setTimeout(() => {
        setStrikeStage('KICK');
      }, Math.round(4320 * scale)),

      window.setTimeout(() => {
        setStrikeHit(true);
        playCue(() => soundFx.playOooTatobaKickImpact());
      }, Math.round(4560 * scale)),

      window.setTimeout(() => {
        setStrikePassed(true);
      }, Math.round(4950 * scale)),
    ];

    if (showExplosionInCutscene) {
      timers.push(
        window.setTimeout(() => {
          setPhase('IMPACT');
          playCue(() => soundFx.explosion());
        }, Math.round(5400 * scale)),
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(6550 * scale))
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(5400 * scale))
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, scale, showExplosionInCutscene, allowAudio]);

  const scanPose: OooAnimPose =
    scanSub === 'READY' ? 'ULT_READY' : scanSub === 'SCANNING' ? 'ULT_SCAN' : 'ULT_CHARGE';

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className={`fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#07070D] ${
        !hasRealOooAudio && (phase === 'STRIKE' || phase === 'IMPACT') ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Tri-Color Medal Aura Grid Backdrop (multi-layer parallax driven by audio camera) */}
      <div
        ref={bgGridRef}
        className="absolute inset-0 pointer-events-none opacity-30 will-change-transform"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(250,204,21,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,197,94,0.16) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          transformOrigin: 'center center',
        }}
      />

      {/* Perspective Arena Floor (shifts vertically on High Leap for heroic 2.5D altitude) */}
      <div
        ref={floorRef}
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-60 will-change-transform"
        style={{
          backgroundImage: isPuToTyra
            ? 'linear-gradient(to right, rgba(168,85,247,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.24) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(239,68,68,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,197,94,0.26) 1px, transparent 1px)',
          backgroundSize: '38px 22px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Taka-Red / Tora-Gold / Batta-Green Pixel Particles (foreground parallax layer) */}
      <div ref={particlesRef} className="absolute inset-0 pointer-events-none overflow-hidden will-change-transform">
        {MEDAL_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute bottom-6 animate-ult-particle"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: isPuToTyra ? (p.id % 2 === 0 ? '#A855F7' : '#38BDF8') : p.color,
              animationDelay: `${p.delayMs}ms`,
              boxShadow: `0 0 10px ${isPuToTyra ? '#A855F7' : p.color}`,
            }}
          />
        ))}
      </div>

      {/* Synchronized Charge Peak Aura Overlay (peaks precisely at 6.50s audio max RMS) */}
      <div
        ref={chargeGlowRef}
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 42% 52%, rgba(250,204,21,0.30) 0%, rgba(239,68,68,0.16) 40%, rgba(34,197,94,0.14) 68%, transparent 100%)',
        }}
      />

      {/* Synchronized Impact Flash Overlay (peaks precisely at 9.70s impact & 10.50s explosion) */}
      <div
        ref={impactBoostRef}
        className="absolute inset-0 pointer-events-none z-[45]"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 44% 52%, rgba(255,255,255,0.65) 0%, rgba(250,204,21,0.28) 38%, rgba(239,68,68,0.18) 65%, transparent 100%)',
        }}
      />

      {/* Top Audio Mute & Skip Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-400/75 text-amber-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={() => finishOnce(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-red-400/80 text-red-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ===================================================================
          STAGE 1: OOO DRIVER · O SCANNER · SCANNING CHARGE!
         =================================================================== */}
      {phase === 'SCAN' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-amber-400/75 bg-[#120D18]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300 flex items-center gap-1.5">
              <Disc className="w-3.5 h-3.5 text-red-400 animate-spin" />
              <span>
                {isPuToTyra ? 'OOO DRIVER // PUTOTYRA COMBO' : 'OOO DRIVER // TA · TO · BA COMBO'}
              </span>
            </span>
            <span className="text-emerald-300 hidden sm:inline">O SCANNER · CORE MEDALS</span>
            <span className="text-red-300 pr-24">
              {scanSub === 'CHARGE'
                ? 'SCANNING CHARGE!!'
                : scanSub === 'SCANNING'
                  ? `SCAN ${scannedMedals}/3`
                  : 'MEDAL SET'}
            </span>
          </div>

          <div
            ref={scanStageRef}
            className="relative z-20 flex-1 min-h-0 flex items-center justify-center gap-4 sm:gap-10 px-4 will-change-transform"
            style={{ transformOrigin: '42% 52%' }}
          >
            {/* OOO Holding / Sweeping O Scanner / Charging */}
            <div className="relative flex flex-col items-center">
              <div
                className={`mb-1 px-2.5 py-0.5 bg-[#090B14]/95 border text-xs sm:text-sm font-mono font-black shadow-[3px_3px_0_#090A0F] transition-colors ${
                  scanSub === 'CHARGE'
                    ? 'border-amber-300 text-amber-200 animate-pulse'
                    : 'border-emerald-400 text-white'
                }`}
              >
                {scanSub === 'CHARGE'
                  ? 'SCANNING CHARGE!!'
                  : scanSub === 'SCANNING'
                    ? scannedMedals === 1
                      ? 'TAKA!'
                      : scannedMedals === 2
                        ? 'TAKA · TORA!'
                        : 'TAKA · TORA · BATTA!'
                    : 'DRAW O SCANNER'}
              </div>

              <div className="relative flex items-center justify-center w-52 h-52 sm:w-64 sm:h-64 landscape-cutscene-ring-wrap">
                {/* Tri-Color Concentric Scanning Rings */}
                <div
                  className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring transition-all duration-150"
                  style={{
                    borderColor:
                      scanSub === 'CHARGE'
                        ? '#FACC15'
                        : scannedMedals >= 3
                          ? '#22C55E'
                          : scannedMedals === 2
                            ? '#FACC15'
                            : '#EF4444',
                    boxShadow:
                      scanSub === 'CHARGE'
                        ? '0 0 36px rgba(250,204,21,0.9), inset 0 0 24px rgba(34,197,94,0.45)'
                        : '0 0 24px rgba(239,68,68,0.65)',
                  }}
                />
                <div
                  className="absolute w-40 h-40 sm:w-52 sm:h-52 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                  style={{
                    borderColor: scannedMedals >= 2 ? '#22C55E' : '#FACC15',
                    animationDirection: 'reverse',
                    animationDuration: scanSub === 'CHARGE' ? '0.55s' : '0.95s',
                    boxShadow: '0 0 20px rgba(34,197,94,0.55)',
                  }}
                />
                <div
                  className="absolute w-36 h-36 rounded-full blur-2xl opacity-55 pointer-events-none"
                  style={{
                    backgroundColor:
                      scanSub === 'CHARGE' ? '#FACC15' : scannedMedals >= 2 ? '#22C55E' : '#EF4444',
                  }}
                />

                {/* Diagonal O-Scanner Light Beam Overlay during SCANNING */}
                {scanSub === 'SCANNING' && (
                  <div
                    className="absolute inset-4 pointer-events-none opacity-80 border-b-4 border-amber-300"
                    style={{
                      transform: `rotate(-28deg) translateY(${(scannedMedals - 2) * 14}px)`,
                      boxShadow: '0 0 20px rgba(250,204,21,0.9)',
                    }}
                  />
                )}

                <div className="relative z-10 drop-shadow-[0_0_20px_rgba(250,204,21,0.75)] landscape-cutscene-sprite">
                  {useOooSprites ? (
                    <OooPoseSprite pose={scanPose} size={160} />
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

            {/* Slanted OOO Driver Core Medal Slot HUD (TAKA · TORA · BATTA) */}
            <div className="relative w-44 sm:w-64 bg-[#0D0A14]/92 border-2 border-amber-400/75 p-3 sm:p-4 shadow-[0_0_24px_rgba(239,68,68,0.35)] flex flex-col gap-3">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-amber-300">
                <span>OOO DRIVER</span>
                <span className={scanSub === 'CHARGE' ? 'text-emerald-300 animate-pulse' : 'text-red-300'}>
                  {scanSub === 'CHARGE' ? 'CHARGE LOCK!' : 'CORE MEDALS'}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-3 -rotate-[10deg] py-2">
                {OOO_MEDAL_SLOTS.map((medal, idx) => {
                  const active = scannedMedals >= idx + 1;
                  return (
                    <div
                      key={medal.id}
                      className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-200 ${
                        active ? 'scale-110' : 'opacity-40 grayscale scale-95'
                      }`}
                      style={{
                        borderColor: active ? medal.ringBorder : '#475569',
                        backgroundColor: active ? '#18181B' : '#090A0F',
                        boxShadow: active ? `0 0 20px ${medal.glow}, inset 0 0 10px ${medal.glow}` : 'none',
                      }}
                    >
                      <div
                        className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br ${medal.bg} border border-white/75 flex items-center justify-center`}
                      >
                        <span className="text-[10px] sm:text-xs font-black text-white drop-shadow">
                          {medal.kanji}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1 text-center text-[9px] sm:text-[10px] font-mono font-bold">
                <span className={scannedMedals >= 1 ? 'text-red-300' : 'text-slate-500'}>TAKA</span>
                <span className={scannedMedals >= 2 ? 'text-amber-300' : 'text-slate-500'}>TORA</span>
                <span className={scannedMedals >= 3 ? 'text-emerald-300' : 'text-slate-500'}>BATTA</span>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-3 bg-[#090B14]/90 border-2 border-amber-400/75 px-4 py-2 text-center">
            <span
              className="text-sm sm:text-xl font-black italic text-white tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {scanSub === 'CHARGE'
                ? 'SCANNING CHARGE!! — TRI-MEDAL OVERDRIVE!'
                : 'TAKA! TORA! BATTA! — OOO DRIVER SCAN'}
            </span>
          </div>
        </>
      )}

      {/* ===================================================================
          STAGE 2: JUMP & 3 CORE MEDAL RINGS SUMMON -> MID-AIR AIM
         =================================================================== */}
      {phase === 'RINGS' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-emerald-400/80 bg-[#0D1318]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-emerald-300">
              {ringsStep === 'AIM' ? 'MID-AIR AIM // TAKA AURA LOCK' : 'BATTA LEGS // CORE RINGS SUMMON'}
            </span>
            <span className="text-amber-300 pr-24">O · O · O RINGS</span>
          </div>

          <div
            ref={ringsStageRef}
            className="relative z-20 flex-1 min-h-0 flex items-center justify-center overflow-hidden px-4 will-change-transform"
            style={{ transformOrigin: '48% 48%' }}
          >
            {/* Three Giant Glowing Core Medal Rings Aligned Toward Impact (2.5D perspective depth scaled by camera rig) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {/* Ring 1: Red (Taka) */}
              <div
                ref={ring1Ref}
                className={`absolute rounded-full border-4 sm:border-[5px] transition-[width,height,left,top] duration-300 will-change-transform ${
                  ringsStep === 'AIM' ? 'w-28 h-44 sm:w-36 sm:h-56' : 'w-24 h-36 sm:w-32 sm:h-48'
                }`}
                style={{
                  left: ringsStep === 'AIM' ? '44%' : '46%',
                  top: ringsStep === 'AIM' ? '26%' : '22%',
                  borderColor: '#EF4444',
                  boxShadow: '0 0 28px rgba(239,68,68,0.85), inset 0 0 14px rgba(239,68,68,0.4)',
                  transform: 'rotate(-16deg)',
                }}
              />
              {/* Ring 2: Yellow (Tora) */}
              <div
                ref={ring2Ref}
                className={`absolute rounded-full border-4 sm:border-[5px] transition-[width,height,left,top] duration-300 will-change-transform ${
                  ringsStep === 'AIM' ? 'w-28 h-44 sm:w-36 sm:h-56' : 'w-24 h-36 sm:w-32 sm:h-48'
                }`}
                style={{
                  left: ringsStep === 'AIM' ? '56%' : '57%',
                  top: ringsStep === 'AIM' ? '36%' : '22%',
                  borderColor: '#FACC15',
                  boxShadow: '0 0 28px rgba(250,204,21,0.85), inset 0 0 14px rgba(250,204,21,0.4)',
                  transform: 'rotate(-16deg)',
                }}
              />
              {/* Ring 3: Green (Batta) */}
              <div
                ref={ring3Ref}
                className={`absolute rounded-full border-4 sm:border-[5px] transition-[width,height,left,top] duration-300 will-change-transform ${
                  ringsStep === 'AIM' ? 'w-28 h-44 sm:w-36 sm:h-56' : 'w-24 h-36 sm:w-32 sm:h-48'
                }`}
                style={{
                  left: ringsStep === 'AIM' ? '68%' : '68%',
                  top: ringsStep === 'AIM' ? '46%' : '22%',
                  borderColor: '#22C55E',
                  boxShadow: '0 0 28px rgba(34,197,94,0.85), inset 0 0 14px rgba(34,197,94,0.4)',
                  transform: 'rotate(-16deg)',
                }}
              />
            </div>

            {/* OOO Jumping & Aiming in Mid-Air */}
            <div
              className="absolute z-20 transition-all duration-300 ease-out flex flex-col items-center"
              style={{
                left: ringsStep === 'AIM' ? '28%' : '26%',
                top: ringsStep === 'AIM' ? '34%' : '42%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              {useOooSprites ? (
                <OooPoseSprite
                  pose={ringsStep === 'AIM' ? 'ULT_AIM' : 'ULT_JUMP'}
                  size={162}
                  className="drop-shadow-[0_0_22px_rgba(239,68,68,0.8)]"
                />
              ) : (
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="FINISHER"
                  size={156}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              )}
              <div className="mt-1 px-2.5 py-0.5 bg-[#090B14]/95 border border-amber-300 text-[10px] sm:text-xs font-mono font-bold text-amber-200">
                {ringsStep === 'AIM' ? 'TAKA LOCK · CORE RINGS ALIGNED!' : 'HIGH LEAP · SUMMON RINGS ↑'}
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-3 bg-[#090B14]/90 border-2 border-emerald-400/80 px-4 py-2 text-center">
            <span
              className="text-sm sm:text-xl font-black italic text-emerald-200 tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {ringsStep === 'AIM' ? 'TATOBA RINGS ALIGNED — READY TO DIVE!' : 'CORE MEDAL RINGS MATERIALIZED!'}
            </span>
          </div>
        </>
      )}

      {/* ===================================================================
          STAGE 3: FULL-BLEED TOKUSATSU DIAGONAL CUT-IN (TATOBA KICK!!)
         =================================================================== */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#05040A]">
          <div className="h-11 sm:h-16 bg-black border-b border-amber-400/55 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_12px_rgba(239,68,68,0.85)] inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>{isPuToTyra ? 'PUTOTYRA FINISHER!!' : 'SCANNING CHARGE!!'}</span>
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
            {/* UPPER-LEFT PANEL: Taka Crimson & Tora Gold + Cell Medal Watermark */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#520C14] via-[#2B1220] to-[#1A1A0C]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 26% 32%, rgba(239,68,68,0.52) 0%, rgba(250,204,21,0.28) 46%, transparent 74%)',
                }}
              />
              <div className="hidden sm:flex flex-col items-end gap-1 absolute right-[8%] top-[7%] pointer-events-none font-mono text-right opacity-70">
                <span className="text-xs font-bold text-red-200 tracking-wider">TAKA · TORA · BATTA</span>
                <span className="text-[11px] font-bold text-amber-200 tracking-wider">SEIYA!! · SCANNING CHARGE</span>
                <span className="text-[10px] font-bold text-emerald-300 tracking-widest">KAMEN RIDER OOO</span>
              </div>
              <div
                ref={cutinFaceRef}
                className="absolute left-[3%] sm:left-[7%] top-[2%] w-[56vw] sm:w-[430px] max-w-[460px] h-[64%] sm:h-[70%] landscape-cutscene-face-panel will-change-transform"
              >
                <div className="w-full h-full animate-ult-portrait">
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
            </div>

            {/* LOWER-RIGHT PANEL: Batta Green & Gold + Tri-Medal HUD + Driver/Kick */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#05381F] via-[#131D15] to-[#2B0C0E]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background:
                    'radial-gradient(circle at 74% 70%, rgba(34,197,94,0.55) 0%, rgba(250,204,21,0.25) 48%, transparent 74%)',
                }}
              />

              {/* Subtle 3 Core Medal Rings Watermark */}
              <svg
                viewBox="0 0 360 180"
                className="absolute right-0 bottom-0 w-[68%] h-[78%] pointer-events-none opacity-25"
                preserveAspectRatio="none"
              >
                <circle cx="215" cy="110" r="38" fill="none" stroke="#EF4444" strokeWidth="4" />
                <circle cx="265" cy="118" r="38" fill="none" stroke="#FACC15" strokeWidth="4" />
                <circle cx="315" cy="126" r="38" fill="none" stroke="#22C55E" strokeWidth="4" />
              </svg>

              {/* Tri-Medal Emblem HUD */}
              <div className="hidden sm:flex items-center gap-2 absolute left-[5%] bottom-[10%] z-20 pointer-events-none bg-[#09080F]/88 border border-amber-400/65 px-3 py-2 shadow-[4px_4px_0_#090A0F]">
                {OOO_MEDAL_SLOTS.map((medal) => (
                  <div
                    key={medal.id}
                    className={`w-7 h-7 rounded-full bg-gradient-to-br ${medal.bg} border-2 border-white flex items-center justify-center`}
                  >
                    <span className="text-[9px] font-black text-white">{medal.label[0]}</span>
                  </div>
                ))}
                <div className="flex flex-col font-mono leading-tight pl-1">
                  <span className="text-[10px] font-bold text-red-300">TAKA · TORA</span>
                  <span className="text-[10px] font-bold text-emerald-300">BATTA COMBO</span>
                </div>
              </div>

              <div
                ref={cutinBeltRef}
                className="absolute right-[2%] sm:right-[5%] bottom-[2%] w-[72vw] sm:w-[540px] max-w-[560px] h-[62%] sm:h-[68%] landscape-cutscene-beltfoot-panel will-change-transform"
              >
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

            {/* FULL-BLEED DIAGONAL TATOBA KICK SLASH RIBBON */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_40px_rgba(250,204,21,0.88)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background: isPuToTyra
                      ? 'linear-gradient(90deg, #6B21A8 0%, #A855F7 35%, #38BDF8 70%, #F8FAFC 100%)'
                      : 'linear-gradient(90deg, #DC2626 0%, #F59E0B 34%, #FACC15 52%, #16A34A 78%, #22C55E 100%)',
                  }}
                >
                  <div
                    className="absolute inset-0 opacity-25 pointer-events-none"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FFFFFF 2px, transparent 2px), radial-gradient(#FEF08A 1.5px, transparent 1.5px)',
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
                          textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(250,204,21,0.9)',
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
                      {slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-amber-400/55 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(34,197,94,0.8)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isPuToTyra ? 'KAMEN RIDER OOO · PUTOTYRA' : 'KAMEN RIDER OOO · TATOBA COMBO'}
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================
          STAGE 4 & 5: DIVING CHARGE THROUGH 3 RINGS -> TATOBA KICK -> LANDING!
         =================================================================== */}
      {(phase === 'STRIKE' || phase === 'IMPACT') && (
        <div className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-10 overflow-hidden">
          {/* World-space camera wrapper (keeps HUD popups & bottom banner stationary and crisp!) */}
          <div
            ref={strikeStageRef}
            className="absolute inset-0 flex items-center justify-center will-change-transform"
            style={{ transformOrigin: '44% 52%' }}
          >
            {/* 3 Core Medal Rings Slanted Along the Rider Kick Path */}
            <svg
              viewBox="0 0 800 420"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
              preserveAspectRatio="none"
            >
              {/* Tri-color Beam Path */}
              <path d="M 60 35 L 540 275" stroke="#EF4444" strokeWidth="22" strokeOpacity="0.22" />
              <path d="M 75 55 L 555 290" stroke="#FACC15" strokeWidth="14" strokeOpacity="0.28" />
              <path d="M 90 75 L 570 305" stroke="#22C55E" strokeWidth="10" strokeOpacity="0.32" />
              {/* Perspective O · O · O Core Rings */}
              <ellipse
                ref={strikeRing1Ref}
                cx="235"
                cy="125"
                rx="28"
                ry="62"
                transform="rotate(-22 235 125)"
                fill="none"
                stroke="#EF4444"
                strokeWidth="6"
              />
              <ellipse
                ref={strikeRing2Ref}
                cx="340"
                cy="178"
                rx="28"
                ry="62"
                transform="rotate(-22 340 178)"
                fill="none"
                stroke="#FACC15"
                strokeWidth="6"
              />
              <ellipse
                ref={strikeRing3Ref}
                cx="445"
                cy="232"
                rx="28"
                ry="62"
                transform="rotate(-22 445 232)"
                fill="none"
                stroke="#22C55E"
                strokeWidth="6"
              />
            </svg>

          {/* Tri-Color Speed Streaks */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[18, 34, 52, 68, 82].map((topPct, idx) => (
              <div
                key={topPct}
                className="absolute left-0 right-0 h-1.5 animate-ult-speedline"
                style={{
                  top: `${topPct}%`,
                  background: idx % 3 === 0 ? '#EF4444' : idx % 3 === 1 ? '#FACC15' : '#22C55E',
                  animationDelay: `${idx * 45}ms`,
                }}
              />
            ))}
          </div>

          {/* Target Monster / Rival Center-Left */}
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
                <span className="mt-1 px-2 py-0.5 bg-[#090A0F]/90 border border-amber-500/60 text-[10px] font-mono text-amber-200">
                  {target.name}
                </span>

                {phase === 'STRIKE' && strikeHit && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30">
                    <OooImpactVfx
                      kind={idx === 0 ? 'OOO_SCANNING_FINISHER' : 'OOO_PIERCE_KICK'}
                      sizeClassName={idx === 0 ? 'w-44 h-44 sm:w-56 sm:h-56' : 'w-32 h-32 sm:w-40 sm:h-40'}
                    />
                  </div>
                )}

                {phase === 'IMPACT' && showExplosionInCutscene && idx === 0 && (
                  <PixelExplosionEffect accentPrimary="#EF4444" accentSecondary="#22C55E" />
                )}
              </div>
            ))}
          </div>

          {/* Kamen Rider OOO: Diving Charge -> Tatoba Kick -> One-Knee Landing Finish */}
          {phase === 'STRIKE' && (
            <div
              className={`pointer-events-none absolute z-30 ${
                strikePassed
                  ? 'right-[8%] sm:right-[14%] bottom-[16%] transition-all duration-200'
                  : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-zeztz-kick-through'
              }`}
            >
              <div className="relative flex items-center justify-center landscape-cutscene-sprite">
                {!strikePassed && (
                  <div
                    className="absolute -right-5 -bottom-2 w-20 h-20 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-300/90 animate-pulse pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(250,204,21,0.55) 0%, rgba(34,197,94,0.45) 58%, transparent 78%)',
                      boxShadow: '0 0 24px rgba(34,197,94,0.95)',
                    }}
                  />
                )}
                {useOooSprites ? (
                  <OooPoseSprite
                    pose={strikePassed ? 'ULT_LAND' : strikeStage === 'KICK' ? 'ULT_KICK' : 'ULT_DIVE'}
                    size={strikePassed ? 156 : 176}
                    className="drop-shadow-[0_0_20px_rgba(250,204,21,0.85)]"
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

          {/* OOO Clean Kneeling Landing Finish During IMPACT */}
          {phase === 'IMPACT' && (
            <div className="pointer-events-none absolute right-[8%] sm:right-[14%] bottom-[16%] z-30 landscape-cutscene-sprite">
              {useOooSprites ? (
                <OooPoseSprite
                  pose="ULT_LAND"
                  size={156}
                  className="drop-shadow-[0_0_18px_rgba(34,197,94,0.8)]"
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
          </div>

          {/* Comic Hit Popups (stationary outside world-camera transform) */}
          {phase === 'STRIKE' &&
            strikeHit &&
            OOO_HIT_POPUPS.map((pop) => (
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

          {/* Bottom Banner */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#090B14]/92 border-2 border-amber-400 text-center">
            <span
              className="text-sm sm:text-xl font-black italic tracking-widest text-amber-200"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strikePassed ? 'TATOBA KICK · SCANNING CHARGE COMPLETE!' : bannerTitle}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

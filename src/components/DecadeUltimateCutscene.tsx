import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import { DecadeAnimPose } from '../data/decadeAnimSprites';
import { CharacterDefinition, RiderFormMode } from '../types/game';
import { drawDecadePoseFrame } from '../utils/pixelSpriteRenderer';
import {
  CutsceneTrackController,
  getDecadeFinisherAudioUrl,
  soundFx,
} from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';

export type DecadeUltimatePhase =
  | 'CHARGE'
  | 'CUTIN'
  | 'CARD_TUNNEL'
  | 'JUMP_FRAME'
  | 'STRIKE'
  | 'IMPACT';

export interface DecadeUltimateCutsceneProps {
  character: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  skillName: string;
  speedMultiplier?: number;
  targetEnemies?: UltimateTargetEnemy[];
  showExplosionInCutscene?: boolean;
  allowAudio?: boolean;
  damageNumber?: number;
  onComplete: () => void;
}

export function getDecadeUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 1 / 1.48 : 1;
  return Math.round(7450 * scale);
}

function getDecadeCardUrl(): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}assets/aistudio/IMG_3008_5975859f.png`;
}

// Geometric anchor coordinates (% of the action stage)
// Keeps Decade, the 5 Ride Cards, the beam trail, and the enemy on ONE exact line.
const GROUND_Y_PCT = 66;
const DECADE_GROUND_X_PCT = 13;
const DECADE_JUMP_X_PCT = 18;
const DECADE_JUMP_Y_PCT = 27;
const ENEMY_X_PCT = 78;
const ENEMY_Y_PCT = 66;
const DECADE_LAND_X_PCT = 90;

interface CardSlotDef {
  id: string;
  u: number; // Parametric position along the diagonal kick vector (0 = launch, 1 = enemy)
  flatLeftPct: number;
  flatTopPct: number;
  diagLeftPct: number;
  diagTopPct: number;
  diagScale: number;
}

const RIDE_CARD_SLOTS: CardSlotDef[] = [0.22, 0.36, 0.5, 0.64, 0.78].map((u, idx) => ({
  id: `decade-card-${idx}`,
  u,
  // Phase 3 (CARD_TUNNEL): straight horizontal row between Decade (13%) and Enemy (78%)
  flatLeftPct: 29 + idx * 9.5,
  flatTopPct: 65,
  // Phase 4–5 (JUMP_FRAME & STRIKE): descending diagonal aligned from Decade (18%,27%) -> Enemy (78%,66%)
  diagLeftPct: DECADE_JUMP_X_PCT + (ENEMY_X_PCT - DECADE_JUMP_X_PCT) * u,
  diagTopPct: DECADE_JUMP_Y_PCT + (ENEMY_Y_PCT - DECADE_JUMP_Y_PCT) * u,
  diagScale: 0.94 + idx * 0.03,
}));

const DECADE_PARTICLES = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 17 + 7) % 94) + 3,
  delayMs: (idx * 110) % 1200,
  sizePx: idx % 3 === 0 ? 8 : 5,
  color: idx % 4 === 0 ? '#FACC15' : idx % 3 === 0 ? '#22C55E' : '#EC4899',
}));

const DECADE_HIT_POPUPS = [
  { id: 'dh-1', text: 'FINAL!', top: '20%', left: '34%', delay: 0, bg: 'from-amber-400 to-yellow-600', border: '#FFFFFF' },
  { id: 'dh-2', text: 'ATTACK!', top: '31%', left: '54%', delay: 95, bg: 'from-pink-500 to-fuchsia-700', border: '#FEF08A' },
  { id: 'dh-3', text: 'RIDE!', top: '42%', left: '42%', delay: 185, bg: 'from-emerald-400 to-green-700', border: '#FFFFFF' },
  { id: 'dh-4', text: 'DECADE!!', top: '24%', left: '66%', delay: 265, bg: 'from-amber-400 via-pink-500 to-fuchsia-700', border: '#FFFFFF' },
];

/**
 * Direct Decade pose renderer so JUMP_FRAME and STRIKE hold the true airborne
 * FINISHER Dimension Kick pose continuously (avoiding frame-0 SKILL flash).
 */
const DecadePoseCanvas: React.FC<{
  pose: DecadeAnimPose;
  size: number;
  flipX?: boolean;
  showGroundShadow?: boolean;
  showMagentaAura?: boolean;
  className?: string;
}> = ({
  pose,
  size,
  flipX = false,
  showGroundShadow = false,
  showMagentaAura = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 1;
    const draw = () => {
      drawDecadePoseFrame(ctx, pose, frame, size, size, {
        showGroundShadow,
        showMagentaAura,
      });
    };
    draw();
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      draw();
    }, 105);

    return () => window.clearInterval(timer);
  }, [pose, size, showGroundShadow, showMagentaAura]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${flipX ? '-scale-x-100' : ''} ${className}`}
    />
  );
};

/**
 * Authentic Kamen Rider Decade Final Attack Ride card rendered from the
 * user-attached pixel-art card texture with holographic glow & pierce flash.
 */
const DecadeRideCard: React.FC<{
  cardUrl: string;
  lit?: boolean;
  diagonal?: boolean;
  pierced?: boolean;
}> = ({ cardUrl, lit = false, diagonal = false, pierced = false }) => {
  return (
    <div
      className={`relative w-[60px] h-[94px] sm:w-[88px] sm:h-[138px] md:w-[98px] md:h-[154px] rounded-[4px] border-2 overflow-hidden transition-all duration-150 ${
        pierced ? 'scale-110' : ''
      }`}
      style={{
        borderColor: lit ? '#FFFFFF' : diagonal ? '#FDE047' : '#38BDF8',
        backgroundColor: '#041226',
        opacity: pierced ? 0.96 : 0.9,
        boxShadow: lit
          ? '0 0 30px rgba(255,255,255,0.95), 0 0 52px rgba(250,204,21,0.92), 0 0 26px rgba(236,72,153,0.85)'
          : diagonal
            ? '0 0 20px rgba(250,204,21,0.75), 0 0 12px rgba(56,189,248,0.55)'
            : '0 0 16px rgba(56,189,248,0.65), 0 0 10px rgba(250,204,21,0.4)',
      }}
    >
      {/* Attached Kamen Rider Decade Final AttackRide Card Artwork */}
      <img
        src={cardUrl}
        alt="Final AttackRide Decade Card"
        draggable={false}
        className="w-full h-full object-fill pixelated select-none"
        style={{
          filter: lit ? 'brightness(1.48) contrast(1.12) saturate(1.2)' : 'brightness(1.06)',
        }}
      />

      {/* Subtle holographic scanline sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 1px, transparent 1px, transparent 4px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Bright golden-white flash overlay as Decade kicks through the card */}
      {lit && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.78) 0%, rgba(250,204,21,0.45) 45%, rgba(236,72,153,0.28) 100%)',
          }}
        />
      )}

      {/* Pierced burst ring right around card edges */}
      {pierced && (
        <div className="pointer-events-none absolute inset-0 border-2 border-white shadow-[inset_0_0_20px_rgba(255,255,255,0.9)]" />
      )}
    </div>
  );
};

/**
 * Kamen Rider Decade (PR-011) Ultimate Cutscene — FINAL ATTACK RIDE: DIMENSION KICK
 * Blends Ex-Aid's signature Pixel Rider Heroes charm (CHARGE + diagonal CUTIN)
 * with OOO-style continuous ring/card alignment choreography:
 * 1) Cards manifest horizontally between Decade & enemy (CARD_TUNNEL)
 * 2) Decade leaps upper-left & the SAME cards shift/tilt into a diagonal dive line (JUMP_FRAME)
 * 3) Decade kicks straight through every card along the exact beam line (STRIKE -> IMPACT)
 *
 * Audio cue timeline (decade_finisher.mp3 = 13.27s):
 * - 0.00s..1.75s : Card draw & insert ("kshhk!")           -> CHARGE
 * - 1.75s..3.55s : "FINAL ATTACK RIDE!"                    -> CUTIN
 * - 3.55s..5.20s : "DI-DI-DI-DECADE!"                      -> CARD_TUNNEL (Horizontal row)
 * - 5.20s..6.20s : Charge-up whine                         -> JUMP_FRAME (Leap + cards tilt into line)
 * - 6.20s..7.45s : Launch swoop                            -> STRIKE (Dive kick through cards)
 * - 7.45s..11.8s : HUGE Explosion peak (7.50s = -6.1dB!)   -> IMPACT
 */
export const DecadeUltimateCutscene: React.FC<DecadeUltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<DecadeUltimatePhase>('CHARGE');
  const [tunnelCount, setTunnelCount] = useState(0);
  const [litCards, setLitCards] = useState(0);
  const [kickProgress, setKickProgress] = useState(0);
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
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const cardImageUrl = useMemo(() => getDecadeCardUrl(), []);

  const resolvedTargets = useMemo(
    () =>
      targetEnemies && targetEnemies.length > 0
        ? targetEnemies.slice(0, 3)
        : [FALLBACK_CUTSCENE_ENEMY],
    [targetEnemies]
  );

  const playbackRate = speedMultiplier >= 2 ? 1.48 : 1;
  const scale = speedMultiplier >= 2 ? 1 / 1.48 : 1;
  const accentPrimary = '#EC4899';
  const accentSecondary = '#FACC15';

  const slashTitle = useMemo(() => {
    const clean = (skillName || 'DIMENSION KICK').trim().toUpperCase();
    if (clean.includes('DIMENSION')) {
      return { top: 'FINAL ATTACK RIDE', main: 'DIMENSION KICK!' };
    }
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words[0],
        main: `${words.slice(1).join(' ').replace(/!+$/, '')}!`,
      };
    }
    return { top: 'FINAL ATTACK RIDE', main: `${clean.replace(/!+$/, '')}!` };
  }, [skillName]);

  const fadeOutAndReleaseAudio = (fadeMs = 340) => {
    const track = trackRef.current;
    if (track) {
      trackRef.current = null;
      track.fadeOut(fadeMs, true);
    }
  };

  const finishOnce = (keepExplosionTail = false) => {
    if (completedRef.current) return;
    completedRef.current = true;
    fadeOutAndReleaseAudio(keepExplosionTail ? Math.round(2800 * scale) : 280);
    onCompleteRef.current();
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
    setPhase('CHARGE');
    setTunnelCount(0);
    setLitCards(0);
    setKickProgress(0);
    setStrikeHit(false);
    setStrikePassed(false);

    if (allowAudio) {
      trackRef.current = soundFx.playCutsceneTrack(
        'decade-cutscene',
        getDecadeFinisherAudioUrl(),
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

      // 1.75s -> "FINAL ATTACK RIDE!" (Diagonal Ex-Aid Cut-In + golden belt text)
      if (cueStep < 1 && trackMs >= 1750) {
        cueStep = 1;
        setPhase('CUTIN');
      }
      // 3.55s -> "DI-DI-DI-DECADE!" (5 Ride Cards align HORIZONTALLY between Decade & Enemy!)
      if (cueStep < 2 && trackMs >= 3550) {
        cueStep = 2;
        setPhase('CARD_TUNNEL');
        setTunnelCount(1);
      }
      if (cueStep < 3 && trackMs >= 3770) {
        cueStep = 3;
        setTunnelCount(2);
      }
      if (cueStep < 4 && trackMs >= 3990) {
        cueStep = 4;
        setTunnelCount(3);
      }
      if (cueStep < 5 && trackMs >= 4210) {
        cueStep = 5;
        setTunnelCount(4);
      }
      if (cueStep < 6 && trackMs >= 4430) {
        cueStep = 6;
        setTunnelCount(5);
      }
      // 5.20s -> Decade jumps upper-left & the SAME 5 cards glide/tilt diagonally to follow him!
      if (cueStep < 7 && trackMs >= 5200) {
        cueStep = 7;
        setTunnelCount(5);
        setPhase('JUMP_FRAME');
      }
      // 6.20s -> Launch Dimension Kick straight along the diagonal card line!
      if (cueStep < 8 && trackMs >= 6200) {
        cueStep = 8;
        setPhase('STRIKE');
      }
      if (trackMs >= 6200 && trackMs < 7200) {
        const rawT = Math.min(1, Math.max(0, (trackMs - 6200) / 860));
        // Slight ease-in kick acceleration for punchy tokusatsu impact
        const eased = rawT < 0.25 ? rawT * rawT * 4 : Math.min(1, 0.25 + (rawT - 0.25) * 1.0);
        setKickProgress(eased);
        let lit = 0;
        for (let i = 0; i < RIDE_CARD_SLOTS.length; i++) {
          if (eased >= RIDE_CARD_SLOTS[i].u - 0.05) {
            lit = i + 1;
          }
        }
        setLitCards((prev) => (lit > prev ? lit : prev));
      }
      if (cueStep < 9 && trackMs >= 7030) {
        cueStep = 9;
        setLitCards(5);
        setKickProgress(1);
        setStrikeHit(true);
        if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
          soundFx.cutsceneCue('hit');
        }
      }
      if (cueStep < 10 && trackMs >= 7220) {
        cueStep = 10;
        setStrikePassed(true);
      }

      // 7.45s -> Explosion Peak (-6.1dB!)
      if (showExplosionInCutscene) {
        if (cueStep < 11 && trackMs >= 7450) {
          cueStep = 11;
          setLitCards(5);
          setKickProgress(1);
          setStrikeHit(true);
          setStrikePassed(true);
          setPhase('IMPACT');
          if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
            soundFx.explosion();
          }
        }
        if (cueStep < 12 && trackMs >= 10600) {
          cueStep = 12;
          fadeOutAndReleaseAudio(Math.round(1100 * scale));
        }
        if (trackMs >= 11800) {
          finishOnce(false);
          return;
        }
      } else if (trackMs >= 7450) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, playbackRate, showExplosionInCutscene, allowAudio]);

  const isActionStage =
    phase === 'CARD_TUNNEL' ||
    phase === 'JUMP_FRAME' ||
    phase === 'STRIKE' ||
    phase === 'IMPACT';
  const isDiagonalStage =
    phase === 'JUMP_FRAME' || phase === 'STRIKE' || phase === 'IMPACT';

  // Compute Decade's exact position across the continuous action stage
  const decadePos = (() => {
    if (phase === 'CARD_TUNNEL') {
      return { leftPct: DECADE_GROUND_X_PCT, topPct: GROUND_Y_PCT };
    }
    if (phase === 'JUMP_FRAME') {
      return { leftPct: DECADE_JUMP_X_PCT, topPct: DECADE_JUMP_Y_PCT };
    }
    if (phase === 'IMPACT' || strikePassed) {
      return { leftPct: DECADE_LAND_X_PCT, topPct: GROUND_Y_PCT };
    }
    // STRIKE dive straight through the 5 diagonal cards into the enemy!
    return {
      leftPct: DECADE_JUMP_X_PCT + (ENEMY_X_PCT - DECADE_JUMP_X_PCT) * kickProgress,
      topPct: DECADE_JUMP_Y_PCT + (ENEMY_Y_PCT - DECADE_JUMP_Y_PCT) * kickProgress,
    };
  })();

  const useDirectDecadePose = !customImageUrl && character.id === 'PR-011' && formMode === 'BASE';

  // Subtle dynamic camera rig following Decade & the cards across phases 3–6
  const cameraStyle = ((): React.CSSProperties => {
    if (phase === 'CARD_TUNNEL') {
      const zoom = 1.03 + Math.min(tunnelCount, 5) * 0.008;
      const panX = 2.0 - Math.min(tunnelCount, 5) * 0.65;
      return {
        transform: `translate(${panX.toFixed(2)}%, -1.2%) scale(${zoom.toFixed(3)}) rotate(-0.6deg)`,
        transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        transformOrigin: 'center center',
      };
    }
    if (phase === 'JUMP_FRAME') {
      return {
        transform: 'translate(3.6%, 3.0%) scale(1.08) rotate(-2.1deg)',
        transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
        transformOrigin: 'center center',
      };
    }
    if (phase === 'STRIKE') {
      if (strikePassed) {
        return {
          transform: 'translate(-4.2%, -2.0%) scale(1.09) rotate(1.1deg)',
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          transformOrigin: 'center center',
        };
      }
      const p = kickProgress;
      const panX = 3.8 - p * 8.8;
      const panY = 3.2 - p * 6.4;
      const zoom = strikeHit ? 1.19 : 1.09 + p * 0.08;
      const tilt = -2.1 + p * 3.5;
      return {
        transform: `translate(${panX.toFixed(2)}%, ${panY.toFixed(2)}%) scale(${zoom.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`,
        transition: strikeHit ? 'transform 110ms ease-out' : 'none',
        transformOrigin: 'center center',
      };
    }
    // IMPACT: slight heroic Dutch pull-back framing both the explosion & landing pose
    return {
      transform: 'translate(-3.0%, -1.2%) scale(1.05) rotate(-0.8deg)',
      transition: 'transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
      transformOrigin: 'center center',
    };
  })();

  const content = (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className={`fixed inset-0 z-[9999] overflow-hidden select-none flex flex-col justify-between bg-[#090412] ${
        phase === 'STRIKE' || phase === 'IMPACT' ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Background: Retro Arcade Cyber Grid (Exact Ex-Aid Style) */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(236,72,153,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.12) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* 3D Perspective Neon Horizon Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(236,72,153,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.22) 1px, transparent 1px)',
          backgroundSize: '40px 24px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Magenta, Gold & Emerald Pixel Sparks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {DECADE_PARTICLES.map((p) => (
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

      {/* Top Right Mute & Skip Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            type="button"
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-pink-400/75 text-pink-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => finishOnce(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* =================================================================
          PHASE 1: CHARGE (Ex-Aid Style — Card Insert Audio)
         ================================================================= */}
      {phase === 'CHARGE' && (
        <>
          <div className="relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-pink-500/80 bg-[#0C0617]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-pink-300">FINAL ATTACK RIDE</span>
            <span className="text-amber-200 hidden sm:inline">DECADRIVER // HEISEI #10</span>
            <span className="text-emerald-300 pr-24">CARD INSERT</span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: accentPrimary,
                  boxShadow: `0 0 28px ${accentPrimary}99, inset 0 0 18px ${accentPrimary}44`,
                }}
              />
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{
                  borderColor: accentSecondary,
                  animationDirection: 'reverse',
                  animationDuration: '0.9s',
                  boxShadow: `0 0 22px ${accentSecondary}88`,
                }}
              />
              <div
                className="absolute w-40 h-40 rounded-full blur-2xl opacity-55 pointer-events-none"
                style={{ backgroundColor: accentPrimary }}
              />
              <div className="relative z-10 drop-shadow-[0_0_24px_rgba(236,72,153,0.9)] landscape-cutscene-sprite">
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="SKILL"
                  size={168}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
              </div>
            </div>

            <div className="absolute bottom-2 sm:bottom-4 left-4 sm:left-10 z-30">
              <div
                className="text-base sm:text-2xl font-bold tracking-wide drop-shadow-[0_2px_0_#000]"
                style={{ fontFamily: 'var(--font-display)', color: '#F9A8D4' }}
              >
                {`PLAYER 01 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-amber-300 tracking-wider">
                RIDE CARD INSERT! - DECADRIVER READY
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-pink-500/80 bg-[#0C0617]/90 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-pink-300">{character.name.toUpperCase()}</span>
            <span className="text-white hidden sm:inline">FINISHER SYSTEM : ONLINE</span>
            <span className="text-amber-300">BARCODE POWER</span>
          </div>
        </>
      )}

      {/* =================================================================
          PHASE 2: CUTIN (Ex-Aid Diagonal Split + Golden Decadriver Ring)
          Audio: "FINAL ATTACK RIDE!"
         ================================================================= */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#05040A]">
          <div className="h-11 sm:h-16 bg-black border-b border-pink-500/50 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              FINAL ATTACK RIDE!!
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
            {/* UPPER-LEFT PANEL: Zoomed Decade Helmet & Visor */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#4A0731] via-[#210D38] to-[#0F172A]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-65"
                style={{
                  background: `radial-gradient(circle at 26% 32%, ${accentPrimary}88 0%, transparent 70%)`,
                }}
              />
              {/* Barcode watermark */}
              <div className="hidden sm:flex items-stretch gap-1.5 absolute right-[7%] top-[8%] h-[22%] opacity-25 pointer-events-none">
                {[3, 1, 2, 1, 4, 2, 1, 3, 2, 1, 3].map((w, i) => (
                  <span key={i} className="bg-amber-300" style={{ width: `${w * 4}px` }} />
                ))}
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

            {/* LOWER-RIGHT PANEL: Zoomed Decadriver Belt + Golden "FINAL ATTACKRIDE" Overlay */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#451A03] via-[#1E102E] to-[#3B073A]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-75"
                style={{
                  background: `radial-gradient(circle at 75% 70%, rgba(250,204,21,0.55) 0%, rgba(236,72,153,0.35) 45%, transparent 74%)`,
                }}
              />
              <div className="absolute right-[2%] sm:right-[5%] bottom-[2%] w-[72vw] sm:w-[540px] max-w-[560px] h-[62%] sm:h-[68%] landscape-cutscene-beltfoot-panel">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className="px-3 sm:px-5 py-0.5 sm:py-1 border-y-2 border-yellow-300 bg-yellow-950/55 font-mono font-black tracking-[0.22em] text-[10px] sm:text-sm text-yellow-200 animate-pulse"
                    style={{
                      boxShadow: '0 0 22px rgba(250,204,21,0.85)',
                      textShadow: '0 0 10px rgba(250,204,21,1)',
                    }}
                  >
                    FINAL ATTACKRIDE
                  </div>
                </div>
              </div>
            </div>

            {/* FULL-BLEED DIAGONAL SLASH RIBBON */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_42px_rgba(250,204,21,0.92)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background:
                      'linear-gradient(90deg, #BE185D 0%, #EC4899 28%, #FACC15 52%, #FEF08A 70%, #BE185D 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    <span
                      className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '1.5px #090A0F',
                        textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(250,204,21,0.95)',
                      }}
                    >
                      {slashTitle.top}
                    </span>
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FEF08A] landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #090A0F',
                        textShadow: '4px 4px 0 #090A0F, 0 0 22px rgba(236,72,153,0.95)',
                      }}
                    >
                      {slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-pink-500/50 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(236,72,153,0.85)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {`KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* =================================================================
          PHASES 3–6 (CONTINUOUS STAGE — OOO PROTOTYPE FOR DECADE):
          - CARD_TUNNEL: 5 attached Decade cards line up HORIZONTALLY on the arena line
          - JUMP_FRAME : Decade leaps upper-left & THE SAME 5 cards glide/tilt diagonally
          - STRIKE     : Beam & Dimension Kick dive along the exact same diagonal line
          - IMPACT     : Explosion, shockwaves, 9,999 damage & landing hero pose
         ================================================================= */}
      {isActionStage && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1C0518] via-[#080512] to-[#0A1324]">
          {/* Top HUD Bar */}
          <div className="relative z-30 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border border-amber-400/80 bg-[#0D0A14]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-amber-300">
              {phase === 'CARD_TUNNEL'
                ? 'DIMENSION GATE // HORIZONTAL ALIGN'
                : phase === 'JUMP_FRAME'
                  ? 'MID-AIR LEAP // CARDS FOLLOWING'
                  : 'FINAL ATTACK RIDE // DIMENSION KICK'}
            </span>
            <span className="text-pink-300 pr-24">DI-DI-DI-DECADE!</span>
          </div>

          {/* Continuous Action Arena */}
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {/* Dynamic Cinematic Camera Layer */}
            <div className="absolute inset-0 will-change-transform" style={cameraStyle}>
              {/* Guide & Beam SVG — EXACT same coordinates as Decade (18%,27%) -> Enemy (78%,66%) */}
            <svg
              viewBox="0 0 1000 500"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="none"
            >
              {/* Horizontal alignment laser track during CARD_TUNNEL */}
              {phase === 'CARD_TUNNEL' && (
                <>
                  <line
                    x1="150"
                    y1="325"
                    x2="760"
                    y2="325"
                    stroke="#38BDF8"
                    strokeWidth="6"
                    strokeOpacity="0.32"
                  />
                  <line
                    x1="150"
                    y1="325"
                    x2="760"
                    y2="325"
                    stroke="#FACC15"
                    strokeWidth="2.5"
                    strokeOpacity="0.72"
                    strokeDasharray="16 10"
                  />
                </>
              )}

              {/* Diagonal lock-on tracking rail during JUMP_FRAME */}
              {phase === 'JUMP_FRAME' && (
                <>
                  <line
                    x1="140"
                    y1="122"
                    x2="800"
                    y2="336"
                    stroke="#EC4899"
                    strokeWidth="12"
                    strokeOpacity="0.2"
                  />
                  <line
                    x1="140"
                    y1="122"
                    x2="800"
                    y2="336"
                    stroke="#FACC15"
                    strokeWidth="3"
                    strokeOpacity="0.82"
                    strokeDasharray="14 10"
                  />
                </>
              )}

              {/* Full Diagonal Kick Beam Trail during STRIKE & IMPACT */}
              {(phase === 'STRIKE' || phase === 'IMPACT') && (
                <g opacity={phase === 'IMPACT' ? 0.5 : 0.94}>
                  <line
                    x1="40"
                    y1="90"
                    x2="960"
                    y2="389"
                    stroke="#EC4899"
                    strokeWidth="46"
                    strokeOpacity="0.28"
                  />
                  <line
                    x1="55"
                    y1="95"
                    x2="950"
                    y2="385"
                    stroke="#FACC15"
                    strokeWidth="26"
                    strokeOpacity="0.48"
                  />
                  <line
                    x1="70"
                    y1="99"
                    x2="935"
                    y2="381"
                    stroke="#22C55E"
                    strokeWidth="14"
                    strokeOpacity="0.4"
                  />
                  <line
                    x1="80"
                    y1="102"
                    x2="920"
                    y2="376"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeOpacity="0.92"
                  />
                </g>
              )}
            </svg>

            {/* Horizontal Speed Streaks During STRIKE (matching OOO IMG_3005) */}
            {phase === 'STRIKE' && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[18, 34, 52, 68, 82].map((topPct, idx) => (
                  <div
                    key={topPct}
                    className="absolute left-0 right-0 h-1.5 animate-ult-speedline"
                    style={{
                      top: `${topPct}%`,
                      background:
                        idx % 3 === 0 ? '#EC4899' : idx % 3 === 1 ? '#FACC15' : '#38BDF8',
                      animationDelay: `${idx * 45}ms`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* 5 PERSISTENT RIDE CARDS (Attached IMG_3008 Texture)
                They spawn in a straight HORIZONTAL row (CARD_TUNNEL),
                then smoothly GLIDE & TILT into the descending diagonal line
                to follow Decade when he jumps (JUMP_FRAME -> STRIKE)! */}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              {RIDE_CARD_SLOTS.map((slot, idx) => {
                const isVisible = isDiagonalStage || tunnelCount > idx;
                const isLit = isDiagonalStage && litCards >= idx + 1;
                const isPierced = phase === 'STRIKE' && litCards === idx + 1;
                const leftPct = isDiagonalStage ? slot.diagLeftPct : slot.flatLeftPct;
                const topPct = isDiagonalStage ? slot.diagTopPct : slot.flatTopPct;
                const cardOpacity =
                  phase === 'IMPACT' ? 0.14 : isVisible ? 1 : 0;

                return (
                  <div
                    key={slot.id}
                    className="absolute"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      opacity: cardOpacity,
                      zIndex: 18 - idx,
                      transform: isDiagonalStage
                        ? `translate(-50%, -50%) perspective(620px) rotateY(-30deg) rotateZ(-14deg) scale(${
                            phase === 'IMPACT' ? slot.diagScale * 1.18 : slot.diagScale
                          })`
                        : `translate(-50%, -50%) perspective(620px) rotateY(-34deg) rotateZ(0deg) scale(${
                            isVisible ? 0.96 : 0.45
                          })`,
                      transition:
                        phase === 'IMPACT'
                          ? 'opacity 260ms ease-out, transform 260ms ease-out'
                          : 'left 480ms cubic-bezier(0.22, 1, 0.36, 1), top 480ms cubic-bezier(0.22, 1, 0.36, 1), transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
                    }}
                  >
                    <DecadeRideCard
                      cardUrl={cardImageUrl}
                      lit={isLit}
                      diagonal={isDiagonalStage}
                      pierced={isPierced}
                    />
                  </div>
                );
              })}
            </div>

            {/* Target Enemy / Rival — Anchored Cleanly Past the Last Card (Never Obscured!) */}
            <div
              className="absolute z-20 flex items-end justify-center gap-2 sm:gap-4"
              style={{
                left: `${ENEMY_X_PCT}%`,
                top: `${ENEMY_Y_PCT}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {resolvedTargets.map((target, idx) => {
                const isPrimary = idx === 0;
                const isStruck =
                  (phase === 'STRIKE' && strikeHit) || phase === 'IMPACT';
                const monsterSize = isPrimary
                  ? target.enemyDef?.isBoss
                    ? 162
                    : 142
                  : 104;
                return (
                  <div
                    key={`${target.name}-${idx}`}
                    className={`relative flex flex-col items-center transition-all duration-200 ${
                      !isPrimary ? 'hidden sm:flex opacity-85' : ''
                    } ${phase === 'IMPACT' && !showExplosionInCutscene ? 'opacity-40 scale-95' : ''}`}
                  >
                    {/* Lock-on crosshair ring while cards align */}
                    {(phase === 'JUMP_FRAME' || (phase === 'STRIKE' && !strikeHit)) && (
                      <div
                        className="absolute -inset-3 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-85"
                        style={{
                          borderColor: accentSecondary,
                          animationDuration: '2.1s',
                        }}
                      />
                    )}

                    <div
                      className={`relative landscape-cutscene-monster ${
                        isStruck ? 'animate-ult-monster-hit' : ''
                      }`}
                    >
                      {target.isRivalRider && target.charDef ? (
                        <PixelSprite
                          character={target.charDef}
                          mode="BATTLE"
                          anim={isStruck ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                          formMode={target.formMode || 'BASE'}
                          flipX
                        />
                      ) : (
                        <PixelSprite
                          enemy={target.enemyDef || FALLBACK_CUTSCENE_ENEMY.enemyDef}
                          anim={isStruck ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                        />
                      )}
                    </div>

                    {/* Hit starburst flash right on impact */}
                    {phase === 'STRIKE' && strikeHit && isPrimary && (
                      <>
                        <div
                          className="pointer-events-none absolute w-28 h-28 sm:w-40 sm:h-40 border-4 rotate-45 animate-shockwave"
                          style={{
                            borderColor: accentSecondary,
                            boxShadow: `0 0 36px ${accentSecondary}`,
                          }}
                        />
                        <div
                          className="pointer-events-none absolute w-20 h-20 sm:w-28 sm:h-28 border-4 rotate-12 animate-shockwave"
                          style={{
                            borderColor: accentPrimary,
                            animationDelay: '80ms',
                            boxShadow: `0 0 30px ${accentPrimary}`,
                          }}
                        />
                      </>
                    )}

                    {showExplosionInCutscene && isPrimary && phase === 'IMPACT' && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-40">
                        <PixelExplosionEffect
                          accentPrimary={accentPrimary}
                          accentSecondary={accentSecondary}
                        />
                      </div>
                    )}

                    <div className="mt-1 px-2 py-0.5 bg-black/85 border border-amber-400/70 text-[9px] sm:text-[10px] font-mono font-bold text-amber-100 whitespace-nowrap">
                      {target.name}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Kamen Rider Decade — Grounded (CARD_TUNNEL) -> Airborne Upper-Left (JUMP_FRAME)
                -> Diving Kick Along Exact Card Line (STRIKE) -> Clean Landing Past Enemy (IMPACT) */}
            <div
              className="pointer-events-none absolute z-30 flex flex-col items-center"
              style={{
                left: `${decadePos.leftPct}%`,
                top: `${decadePos.topPct}%`,
                transform:
                  phase === 'STRIKE' && !strikePassed
                    ? 'translate(-50%, -50%) scale(1.16) rotate(4deg)'
                    : 'translate(-50%, -50%)',
                transition:
                  phase === 'STRIKE' && !strikePassed
                    ? 'transform 120ms ease-out'
                    : 'left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms ease-out',
              }}
            >
              <div className="relative flex items-center justify-center landscape-cutscene-sprite">
                {/* Golden-magenta kick aura around Decade's flying kick foot */}
                {phase === 'STRIKE' && !strikePassed && (
                  <div
                    className="absolute -right-4 sm:-right-6 bottom-2 sm:bottom-3 w-16 h-16 sm:w-24 sm:h-24 rounded-full border-4 border-yellow-200 animate-pulse pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(250,204,21,0.58) 45%, rgba(236,72,153,0.45) 75%, transparent 100%)',
                      boxShadow: '0 0 28px rgba(250,204,21,0.95), 0 0 20px rgba(236,72,153,0.8)',
                    }}
                  />
                )}

                {useDirectDecadePose ? (
                  <DecadePoseCanvas
                    pose={
                      phase === 'CARD_TUNNEL'
                        ? 'SKILL'
                        : phase === 'IMPACT' || strikePassed
                          ? 'IDLE'
                          : 'FINISHER'
                    }
                    size={phase === 'STRIKE' && !strikePassed ? 174 : 156}
                    flipX={phase === 'IMPACT' || strikePassed}
                    showGroundShadow={phase === 'CARD_TUNNEL' || phase === 'IMPACT' || strikePassed}
                    showMagentaAura={phase === 'CARD_TUNNEL'}
                    className={
                      phase === 'STRIKE' && !strikePassed
                        ? 'drop-shadow-[0_0_26px_rgba(250,204,21,0.95)]'
                        : 'drop-shadow-[0_0_20px_rgba(236,72,153,0.85)]'
                    }
                  />
                ) : (
                  <PixelSprite
                    character={character}
                    mode="BATTLE"
                    anim={
                      phase === 'CARD_TUNNEL'
                        ? 'SKILL'
                        : phase === 'IMPACT' || strikePassed
                          ? 'IDLE'
                          : 'FINISHER'
                    }
                    size={phase === 'STRIKE' && !strikePassed ? 174 : 156}
                    formMode={formMode}
                    customImageUrl={customImageUrl}
                    flipX={phase === 'IMPACT' || strikePassed}
                    className="drop-shadow-[0_0_24px_rgba(250,204,21,0.92)]"
                  />
                )}
              </div>

              {/* Clean floating badge during JUMP_FRAME (exact OOO IMG_3004 style!) */}
              {phase === 'JUMP_FRAME' && (
                <div className="mt-1 px-2.5 py-0.5 bg-[#090B14]/95 border border-amber-300 text-[10px] sm:text-xs font-mono font-bold text-amber-200 whitespace-nowrap">
                  LOCK ON · CARDS ALIGNED!
                </div>
              )}
            </div>
            </div>

            {/* Comic Hit Popups (outside camera tilt so text stays crisp) */}
            {phase === 'STRIKE' &&
              strikeHit &&
              DECADE_HIT_POPUPS.map((pop) => (
                <div
                  key={pop.id}
                  className="pointer-events-none absolute z-40 animate-ult-hit-pop"
                  style={{
                    top: pop.top,
                    left: pop.left,
                    animationDelay: `${pop.delay}ms`,
                  }}
                >
                  <div
                    className={`px-2.5 sm:px-5 py-1 sm:py-2 bg-gradient-to-r ${pop.bg} border-2 font-black italic text-base sm:text-3xl text-white tracking-wider shadow-[4px_4px_0_#090A0F] landscape-cutscene-pop`}
                    style={{
                      fontFamily: 'var(--font-display)',
                      borderColor: pop.border,
                      textShadow: '2px 2px 0 #090A0F',
                    }}
                  >
                    {pop.text}
                  </div>
                </div>
              ))}
          </div>

          {/* Bottom Bar / Quote */}
          <div className="relative z-30 mx-3 sm:mx-8 mb-3 bg-[#090B14]/92 border-2 border-amber-400/85 px-4 py-1.5 sm:py-2 flex items-center justify-center gap-2">
            {phase === 'STRIKE' || phase === 'IMPACT' ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="font-mono text-[10px] sm:text-sm tracking-wider text-white whitespace-nowrap">
                  DECADE :{' '}
                  <span className="text-amber-200 font-bold">
                    &quot;FINAL ATTACK RIDE... DECADE!&quot;
                  </span>
                </span>
              </>
            ) : (
              <span
                className="text-sm sm:text-xl font-black italic text-amber-200 tracking-[0.18em]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {phase === 'JUMP_FRAME'
                  ? 'CARDS ALIGNED — READY TO DIVE!'
                  : 'DI-DI-DI-DECADE!'}
              </span>
            )}
          </div>

          {phase === 'IMPACT' && (
            <div
              className="absolute inset-0 z-40 pointer-events-none animate-arena-flash"
              style={{
                background:
                  'radial-gradient(circle at 78% 66%, rgba(255,255,255,0.72) 0%, rgba(250,204,21,0.48) 38%, rgba(236,72,153,0.3) 72%, rgba(34,197,94,0.16) 100%)',
              }}
            />
          )}
        </div>
      )}
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};

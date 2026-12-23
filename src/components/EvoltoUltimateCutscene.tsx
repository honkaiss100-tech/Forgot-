import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  EvoltoAnimPose,
  getEvoltoAssetUrl,
  subscribeEvoltoSpritesLoaded,
} from '../data/evoltoAnimSprites';
import { CharacterDefinition, EnemyDefinition, RiderFormMode } from '../types/game';
import { drawEvoltoPoseFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';
import {
  EvoltoSingularityCanvas,
  SingularityPhaseId,
} from './EvoltoSingularityCanvas';
import { PixelSprite } from './PixelSprite';

export interface EvoltoUltimateTargetHero {
  name: string;
  charDef?: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
}

export interface EvoltoUltimateCutsceneProps {
  bossName?: string;
  skillName?: string;
  enemyDef?: EnemyDefinition;
  targetHeroes?: EvoltoUltimateTargetHero[];
  damageNumber?: number;
  speedMultiplier?: number;
  allowAudio?: boolean;
  onComplete: () => void;
}

const DURATION_SEC = 6.2;

export function getEvoltoUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.65 : 1;
  return Math.round(DURATION_SEC * 1000 * scale);
}

const PHASE_META: Record<
  SingularityPhaseId,
  { step: number; label: string; rightStatus: string }
> = {
  CUT_IN: { step: 1, label: 'ULTIMATE CUT-IN', rightStatus: 'VOID AWAKENING' },
  CREATION: { step: 2, label: 'BLACK HOLE CREATION', rightStatus: 'SINGULARITY IGNITED' },
  COLLAPSE: { step: 3, label: 'GRAVITATIONAL COLLAPSE', rightStatus: 'GRAVITY OVERDRIVE' },
  CONSUMPTION: { step: 4, label: 'VOID CONSUMPTION', rightStatus: 'COLLAPSE ENGAGED' },
  FINISH: { step: 5, label: 'SINGULARITY FINISH', rightStatus: 'ANNIHILATION 100%' },
  ENDING: { step: 6, label: 'ENDING POSE', rightStatus: 'VOID COMPLETE' },
};

function resolvePhase(t: number): SingularityPhaseId {
  if (t < 1.05) return 'CUT_IN';
  if (t < 2.05) return 'CREATION';
  if (t < 3.15) return 'COLLAPSE';
  if (t < 4.35) return 'CONSUMPTION';
  if (t < 5.4) return 'FINISH';
  return 'ENDING';
}

const EvoltoStageCanvas: React.FC<{
  pose: EvoltoAnimPose;
  size: number;
  className?: string;
}> = ({ pose, size, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const render = () => {
      ctx.clearRect(0, 0, size, size);
      drawEvoltoPoseFrame(ctx, pose, frame, size, size, {
        showGroundShadow: true,
        showVoidAura: true,
      });
    };
    render();
    const unsub = subscribeEvoltoSpritesLoaded(render);
    const id = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, 110);
    return () => {
      window.clearInterval(id);
      unsub();
    };
  }, [pose, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${className}`}
    />
  );
};

export const EvoltoUltimateCutscene: React.FC<EvoltoUltimateCutsceneProps> = ({
  bossName = 'EVOLTO - BLACK HOLE APEX',
  skillName = 'SINGULARITY COLLAPSE',
  targetHeroes,
  damageNumber = 9999,
  speedMultiplier = 1,
  allowAudio = true,
  onComplete,
}) => {
  const [phase, setPhase] = useState<SingularityPhaseId>('CUT_IN');
  const [showImpactFlash, setShowImpactFlash] = useState(false);
  const [showDamagePop, setShowDamagePop] = useState(false);
  const [endingFadeOut, setEndingFadeOut] = useState(false);
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );

  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const shakeLayerRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef(0);
  const bhPosRef = useRef({ x: 300, y: 260, radiusPx: 0, strength: 0 });
  const firedCuesRef = useRef<Set<string>>(new Set());

  const primaryTarget = useMemo<EvoltoUltimateTargetHero | null>(
    () => (targetHeroes && targetHeroes.length > 0 ? targetHeroes[0] : null),
    [targetHeroes]
  );

  const portraitUrl = useMemo(() => getEvoltoAssetUrl('portrait_singularity.png'), []);

  // Sync mute state with global sound settings
  useEffect(() => {
    return soundFx.subscribeSettings(() => {
      if (!allowAudio) return;
      setAudioMuted(soundFx.getEffectiveVolume('ultimate') <= 0.001);
    });
  }, [allowAudio]);

  const handleFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundFx.stopGachaPhaseSfx(60);
    onCompleteRef.current();
  };

  // Single 60fps master timeline driving canvas black hole position, radius, distortion, screen shake & phase cues
  useEffect(() => {
    const timeScale = speedMultiplier >= 2 ? 1.54 : 1;
    let lastNow = performance.now();
    let rafId = 0;
    let lastPhase: SingularityPhaseId = 'CUT_IN';
    firedCuesRef.current = new Set();

    const canPlay = () => allowAudio && !audioMutedRef.current;

    const triggerCue = (key: string, fn: () => void) => {
      if (firedCuesRef.current.has(key)) return;
      firedCuesRef.current.add(key);
      if (canPlay()) fn();
    };

    // Phase 1 entry audio
    triggerCue('cut_in', () => {
      soundFx.gachaVortex(950);
      soundFx.cutsceneCue('sparkle');
    });

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      timeRef.current = Math.min(DURATION_SEC, timeRef.current + dt * timeScale);
      const t = timeRef.current;

      const rootEl = rootRef.current;
      const w = rootEl ? rootEl.clientWidth : window.innerWidth;
      const h = rootEl ? rootEl.clientHeight : window.innerHeight;
      const minSide = Math.min(w, h);

      // Update phase state only when crossing a boundary (avoids 60fps React re-renders!)
      const nextPhase = resolvePhase(t);
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }

      // Compute smooth Black Hole position, radius & gravitational warp strength for Canvas VFX
      if (t < 1.05) {
        // Phase 1: Cut-in (subtle cosmic energy behind Evolto's hand)
        const p = t / 1.05;
        bhPosRef.current = {
          x: w * 0.30,
          y: h * 0.39,
          radiusPx: minSide * (0.015 + p * 0.025),
          strength: 0.12 + p * 0.18,
        };
      } else if (t < 2.05) {
        // Phase 2: Black Hole Creation (forms above Evolto's raised hand)
        const p = (t - 1.05) / 1.0;
        const ep = 1 - Math.pow(1 - p, 3);
        bhPosRef.current = {
          x: w * (w < 640 ? 0.56 : 0.35),
          y: h * 0.36,
          radiusPx: minSide * (0.04 + ep * 0.045),
          strength: 0.32 + ep * 0.36,
        };
        triggerCue('creation', () => {
          soundFx.gachaVortex(950);
        });
      } else if (t < 3.15) {
        // Phase 3: Gravitational Collapse (expands dramatically at center-right)
        const p = (t - 2.05) / 1.1;
        const ep = 1 - Math.pow(1 - p, 2);
        bhPosRef.current = {
          x: w * (w < 640 ? 0.5 : 0.56),
          y: h * (w < 640 ? 0.44 : 0.46),
          radiusPx: minSide * (0.085 + ep * 0.065),
          strength: 0.68 + ep * 0.55,
        };
        triggerCue('collapse', () => {
          soundFx.gachaBeam('SECRET', 980);
          soundFx.ultimate();
        });
      } else if (t < 4.35) {
        // Phase 4: Void Consumption (locks directly in front of Target Rider on bottom-right stage!)
        const p = (t - 3.15) / 1.2;
        const ep = 1 - Math.pow(1 - p, 3);
        const startX = w * (w < 640 ? 0.5 : 0.56);
        const startY = h * 0.46;
        const endX = w * (w < 640 ? 0.52 : 0.69);
        const endY = h * (w < 640 ? 0.66 : 0.65);
        bhPosRef.current = {
          x: startX + (endX - startX) * ep,
          y: startY + (endY - startY) * ep,
          radiusPx: minSide * (0.115 + Math.sin(p * Math.PI * 2) * 0.012),
          strength: 1.05 + p * 0.25,
        };
        triggerCue('consumption', () => {
          soundFx.gachaVortex(1050);
        });
      } else if (t < 5.4) {
        // Phase 5: Singularity Finish (implosion + white supernova explosion!)
        bhPosRef.current = {
          x: w * (w < 640 ? 0.52 : 0.69),
          y: h * (w < 640 ? 0.66 : 0.65),
          radiusPx: minSide * 0.125,
          strength: Math.max(0, 1.3 - (t - 4.35) * 1.1),
        };
        if (t >= 4.54 && !firedCuesRef.current.has('flash')) {
          firedCuesRef.current.add('flash');
          setShowImpactFlash(true);
          window.setTimeout(() => setShowImpactFlash(false), 180);
          if (canPlay()) {
            soundFx.explosion();
          }
        }
        if (t >= 4.72 && !firedCuesRef.current.has('dmg')) {
          firedCuesRef.current.add('dmg');
          setShowDamagePop(true);
          if (canPlay()) {
            soundFx.cutsceneCue('hit');
          }
        }
      } else {
        // Phase 6: Ending Pose
        bhPosRef.current = {
          x: w * 0.72,
          y: h * 0.60,
          radiusPx: 0,
          strength: 0.08,
        };
        if (t >= 5.88 && !firedCuesRef.current.has('fadeout')) {
          firedCuesRef.current.add('fadeout');
          setEndingFadeOut(true);
        }
      }

      // Smooth damped Screen Shake applied directly via GPU transform (zero React re-render overhead)
      const shakeEl = shakeLayerRef.current;
      if (shakeEl) {
        let mag = 0;
        if (t >= 2.05 && t < 3.15) {
          mag = 2.5 + ((t - 2.05) / 1.1) * 3.5;
        } else if (t >= 3.15 && t < 4.35) {
          mag = 4.5;
        } else if (t >= 4.52 && t < 5.15) {
          const decay = 1 - (t - 4.52) / 0.63;
          mag = 14 * decay * decay;
        }
        if (mag > 0.2) {
          const sx = Math.sin(t * 78) * mag;
          const sy = Math.cos(t * 92) * mag * 0.75;
          shakeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        } else {
          shakeEl.style.transform = 'translate3d(0, 0, 0)';
        }
      }

      if (t >= DURATION_SEC) {
        handleFinish();
        return;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      soundFx.stopGachaPhaseSfx(40);
    };
  }, [allowAudio, speedMultiplier]);

  const toggleMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    if (next) {
      soundFx.stopGachaPhaseSfx(40);
    } else {
      soundFx.tap();
    }
  };

  const pMeta = PHASE_META[phase];
  const isPortraitFocus = phase === 'CUT_IN' || phase === 'CREATION' || phase === 'COLLAPSE';
  const showBanner = phase === 'COLLAPSE' || phase === 'CONSUMPTION';
  const showArena = phase !== 'CUT_IN';
  const showQuote = phase === 'CONSUMPTION' || phase === 'FINISH';

  const stagePose: EvoltoAnimPose =
    phase === 'CREATION'
      ? 'CHARGE'
      : phase === 'COLLAPSE'
        ? 'SLAM'
        : phase === 'CONSUMPTION'
          ? 'FINISH'
          : phase === 'FINISH'
            ? 'FINISH'
            : 'IDLE';

  const content = (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Evolto Singularity Collapse Ultimate Cutscene"
      className={`fixed inset-0 z-[9999] overflow-hidden bg-[#06030D] text-white select-none flex flex-col justify-between transition-opacity duration-300 ${
        endingFadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Shake-enabled Fullscreen Stage Container */}
      <div
        ref={shakeLayerRef}
        className="absolute inset-0 will-change-transform flex flex-col justify-between"
      >
        {/* 60fps Pixel-Art Canvas VFX Layer (Grid Warp, Rotating Black Hole, Rings, Attraction, Lightning, Implosion) */}
        <EvoltoSingularityCanvas
          timeRef={timeRef}
          durationSec={DURATION_SEC}
          bhPosRef={bhPosRef}
        />

        {/* Top HUD Bar (matches IMG_2988) */}
        <div className="relative z-40 flex items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#0A0514]/92 border-b-2 border-rose-400/75 font-mono text-[9px] sm:text-[11px] tracking-wider">
          <div className="flex items-center gap-2 text-amber-200 min-w-0">
            <Zap className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="truncate font-bold">
              EVOLTO // APEX BLACK HOLE FINISH
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-rose-200 font-bold tracking-widest">
            <span>{skillName.toUpperCase()}</span>
            <span className="text-fuchsia-400">·</span>
            <span className="text-amber-300 text-[10px]">
              {pMeta.step}/6 {pMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={audioMuted ? 'Unmute cutscene' : 'Mute cutscene'}
              className="px-2 py-1 border border-rose-300/70 bg-[#1B0A2B]/90 hover:bg-rose-900/70 text-rose-100 cursor-pointer flex items-center"
            >
              {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="px-2.5 py-1 border border-rose-300/80 bg-[#250B2E]/95 hover:bg-rose-800/90 text-amber-200 font-bold cursor-pointer flex items-center gap-1"
            >
              SKIP <FastForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Main Viewport Stage */}
        <div className="relative flex-1 min-h-0 overflow-hidden">
          {/* LEFT: Crisp Pixel-Art Bust Portrait of Evolto holding Black Hole (from IMG_2988) */}
          <div
            className={`pointer-events-none absolute left-0 sm:left-[2%] top-2 sm:top-4 bottom-[16%] w-[56%] sm:w-[44%] max-w-[490px] z-20 flex items-start justify-start transition-all duration-500 ease-out origin-left ${
              phase === 'CUT_IN'
                ? 'opacity-100 scale-110 translate-x-2'
                : isPortraitFocus
                  ? 'opacity-100 scale-100 translate-x-0'
                  : phase === 'CONSUMPTION'
                    ? 'opacity-85 scale-95 -translate-x-2'
                    : phase === 'ENDING'
                      ? 'opacity-0 scale-95 -translate-x-8'
                      : 'opacity-45 scale-90 -translate-x-6'
            }`}
          >
            <img
              src={portraitUrl}
              alt="Evolto Black Hole Form"
              className="w-full h-full object-contain object-left-top pixelated select-none drop-shadow-[0_0_24px_rgba(192,132,252,0.75)]"
            />
          </div>

          {/* CENTER DIAGONAL DOUBLE-STRIPE RIBBON BANNER (zero overlap, matches IMG_2988!) */}
          {showBanner && (
            <div className="pointer-events-none absolute inset-x-[-14%] top-[44%] -translate-y-1/2 z-30 flex flex-col items-center justify-center animate-evolto-slash-sweep">
              {/* Upper accent hairline */}
              <div className="w-full h-1 bg-rose-400/90 mb-1 shadow-[0_0_12px_#F43F5E]" />
              <div className="relative w-full py-2.5 sm:py-5 bg-gradient-to-r from-[#2A061A]/95 via-[#7A1632]/95 to-[#1E051E]/95 border-y-4 border-rose-300 shadow-[0_0_36px_rgba(244,63,94,0.85),inset_0_0_24px_rgba(192,132,252,0.5)]">
                {/* Inner bright pixel-spark accent line */}
                <div className="w-full text-center px-8">
                  <div
                    className="text-xl sm:text-4xl md:text-5xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-400 to-rose-500 drop-shadow-[0_4px_0_#240529]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {skillName.toUpperCase()}
                  </div>
                  <div className="mt-0.5 text-[10px] sm:text-sm font-mono font-black tracking-[0.28em] text-amber-200 drop-shadow-[0_2px_0_#240529]">
                    BLACK HOLE FINISH!
                  </div>
                </div>
              </div>
              {/* Lower accent hairline */}
              <div className="w-full h-1 bg-fuchsia-400/90 mt-1 shadow-[0_0_12px_#E879F9]" />
            </div>
          )}

          {/* RIGHT-BOTTOM BATTLE STAGE (Target Rider + Black Hole Gap + Evolto Sprite) */}
          <div
            className={`absolute inset-x-0 bottom-[6%] sm:bottom-[8%] z-20 flex items-end justify-center sm:justify-end sm:pr-[6%] md:pr-[10%] transition-all duration-500 ease-out ${
              showArena ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <div
              className={`relative flex items-end transition-all duration-500 ${
                phase === 'ENDING'
                  ? 'gap-10 sm:gap-20 scale-105'
                  : 'gap-14 sm:gap-28 md:gap-36'
              }`}
            >
              {/* Target Rider receiving Void Consumption & Finish Damage */}
              <div
                className={`relative flex flex-col items-center transition-all duration-300 ${
                  phase === 'ENDING' ? 'opacity-30 scale-90' : 'opacity-100'
                }`}
              >
                {/* Floating Crisp Pixel Damage Number (Phase 5) */}
                {showDamagePop && phase === 'FINISH' && (
                  <div
                    className="pointer-events-none absolute -top-10 sm:-top-14 left-1/2 -translate-x-1/2 z-40 font-mono font-black text-2xl sm:text-4xl text-rose-500 tracking-wider animate-bounce"
                    style={{
                      textShadow:
                        '-2px -2px 0 #FFF, 2px -2px 0 #FFF, -2px 2px 0 #000, 2px 2px 0 #000, 0 0 18px #F43F5E',
                    }}
                  >
                    {damageNumber.toLocaleString()}
                  </div>
                )}

                {primaryTarget?.charDef ? (
                  <div
                    className={
                      phase === 'CONSUMPTION' || phase === 'FINISH'
                        ? 'animate-evolto-glitch-hit'
                        : ''
                    }
                  >
                    <PixelSprite
                      character={primaryTarget.charDef}
                      formMode={primaryTarget.formMode || 'BASE'}
                      customImageUrl={primaryTarget.customImageUrl}
                      anim={phase === 'CONSUMPTION' || phase === 'FINISH' ? 'DAMAGE' : 'IDLE'}
                      size={112}
                    />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-full border-2 border-rose-400/80 bg-rose-950/60 flex items-center justify-center font-mono text-[10px] text-amber-200 font-bold">
                    TARGET
                  </div>
                )}
                {primaryTarget && (
                  <span className="mt-1 px-2 py-0.5 bg-[#090412]/90 border border-rose-400/70 text-[9px] font-mono font-bold text-rose-100 truncate max-w-[140px]">
                    {primaryTarget.name}
                  </span>
                )}
              </div>

              {/* Evolto Black Hole Apex in Stage (using upgraded 8-pose sprite sheet!) */}
              <div
                className={`relative flex flex-col items-center transition-all duration-500 ${
                  phase === 'ENDING'
                    ? 'scale-125 -translate-x-4 sm:-translate-x-8 drop-shadow-[0_0_32px_rgba(232,121,249,0.95)]'
                    : 'scale-100 drop-shadow-[0_0_22px_rgba(192,132,252,0.85)]'
                }`}
              >
                <EvoltoStageCanvas
                  pose={stagePose}
                  size={156}
                  className="sm:scale-110 origin-bottom"
                />
              </div>
            </div>
          </div>

          {/* Ending Pose Title Stamp (Phase 6) */}
          {phase === 'ENDING' && (
            <div className="pointer-events-none absolute left-4 sm:left-10 top-1/2 -translate-y-1/2 z-30 space-y-1 animate-evolto-portrait-slam">
              <div className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.25em] text-fuchsia-300">
                FINAL BOSS · APEX FORM
              </div>
              <div
                className="text-2xl sm:text-5xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-fuchsia-200 to-rose-400 drop-shadow-[0_4px_0_#1F0633]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {skillName.toUpperCase()}
              </div>
              <div className="h-1 w-40 sm:w-64 bg-gradient-to-r from-rose-400 via-fuchsia-400 to-transparent" />
            </div>
          )}

          {/* Classic Boss Quote Subtitle Box (matches IMG_2988) */}
          {showQuote && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#090514]/92 border-2 border-slate-400/70 shadow-[0_0_20px_rgba(0,0,0,0.9)] flex items-center gap-2 font-mono text-[10px] sm:text-sm tracking-wider text-white whitespace-nowrap">
              <Volume2 className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
              <span>
                EVOLTO : <span className="text-amber-200 font-bold">&quot;FEEL THE VOID!&quot;</span>
              </span>
            </div>
          )}

          {/* Impact Flash Overlay (Phase 5 Implosion) */}
          {showImpactFlash && (
            <div className="pointer-events-none absolute inset-0 z-50 bg-gradient-to-br from-white via-fuchsia-200 to-rose-500 opacity-95" />
          )}
        </div>

        {/* Bottom HUD Footer Bar (matches IMG_2988) */}
        <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#0A0514]/95 border-t-2 border-rose-400/75 font-mono text-[8px] sm:text-[10px] tracking-wider">
          <div className="text-amber-200 font-bold truncate">
            FINAL BOSS: {bossName.toUpperCase()}
          </div>
          <div className="hidden sm:block text-fuchsia-300 font-semibold">
            APEX SINGULARITY OVERDRIVE
          </div>
          <div className="text-rose-300 font-bold truncate">
            {pMeta.rightStatus}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};

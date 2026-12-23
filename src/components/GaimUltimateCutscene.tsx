import React, { useMemo, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import {
  GAIM_FINISHER_TIMELINE,
  GaimFinisherStage,
  GaimFxSpriteKey,
} from '../data/gaimFinisherSprites';
import {
  FinisherTimelineStep,
  getTotalTimelineDurationMs,
  useFinisherTimeline,
} from '../utils/finisherTimeline';
import { drawGaimFxFrame, drawGaimTimelineFrame } from '../utils/pixelSpriteRenderer';
import { soundFx } from '../utils/soundFx';
import { FALLBACK_CUTSCENE_ENEMY, RiderCinemaPanelCanvas } from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { UltimateCutsceneProps } from './UltimateCutscene';

const GAIM_EMBLEM_URL = '/assets/emblems/15_gaim.png';

// 24-frame canonical BURAI KICK (Orange Squash) timeline (6 stages, brief hit-stop on Frame 18)
const GAIM_STEPS: FinisherTimelineStep[] = GAIM_FINISHER_TIMELINE.map((f, idx) => {
  if (idx === 0) return { id: f.id, durationMs: 220, cue: 'ultimate' };
  if (idx === 3) return { id: f.id, durationMs: 260, cue: 'sparkle' }; // Lockseed Squash cut!
  if (idx === 6) return { id: f.id, durationMs: 210, cue: 'sparkle' }; // Musou Saber Guard
  if (idx === 12) return { id: f.id, durationMs: 185, cue: 'hit' };    // Orange Slice Ring pass-through
  if (idx === 14) return { id: f.id, durationMs: 190, cue: 'hit' };    // Burai Kick extend
  if (idx === 17) return { id: f.id, durationMs: 190, hitStopMs: 120, shake: true, cue: 'ultimate' }; // Hit-Stop!
  if (idx === 18 || idx === 19) return { id: f.id, durationMs: 170, shake: true };
  if (idx === 21) return { id: f.id, durationMs: 250 };                // Naginata settle
  if (idx === 23) return { id: f.id, durationMs: 320 };                // Confident idle hold
  return { id: f.id, durationMs: 145 };
});

const CUTIN_INTRO_MS = 1220;

export function getGaimUltimateDurationMs(speedMultiplier = 1): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(CUTIN_INTRO_MS * scale) + getTotalTimelineDurationMs(GAIM_STEPS, speedMultiplier);
}

const STAGE_META: Record<GaimFinisherStage, { title: string; sub: string }> = {
  START: { title: '01 · START', sub: 'SAMURAI STANCE' },
  ACTIVATION: { title: '02 · ACTIVATION', sub: 'ORANGE SQUASH!' },
  PREPARATION: { title: '03 · PREPARATION', sub: 'MUSOU SABER GUARD' },
  MAIN_ACTION: { title: '04 · BURAI KICK', sub: 'ORANGE SLICE RINGS' },
  IMPACT: { title: '05 · IMPACT', sub: 'SLICE STRIKE!' },
  RECOVERY: { title: '06 · RECOVERY', sub: 'SENGOKU STANCE' },
};

// Restrained orange-gold & navy particles
const CITRUS_SPARKS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  leftPct: ((i * 23 + 7) % 88) + 6,
  delayMs: (i * 130) % 1000,
  sizePx: i % 3 === 0 ? 5 : 4,
  color: i % 3 === 0 ? '#F97316' : i % 2 === 0 ? '#FCD34D' : '#3B82F6',
}));

const FxCanvas: React.FC<{ fxKey: GaimFxSpriteKey; w: number; h: number; className?: string }> = ({
  fxKey,
  w,
  h,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawGaimFxFrame(ctx, w, h, fxKey);
  }, [fxKey, w, h]);
  return <canvas ref={ref} width={w} height={h} className={className} style={{ imageRendering: 'pixelated', width: w, height: h }} />;
};

const GaimBodyCanvas: React.FC<{ frameIdx: number; size: number; flash?: boolean }> = ({
  frameIdx,
  size,
  flash = false,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawGaimTimelineFrame(ctx, size, size, frameIdx, { showShadow: true, flash });
  }, [frameIdx, size, flash]);
  return <canvas ref={ref} width={size} height={size} style={{ imageRendering: 'pixelated', width: size, height: size }} />;
};

export const GaimUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  speedMultiplier = 1,
  targetEnemies,
  allowAudio = true,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'CUTIN' | 'ACTION'>('CUTIN');
  const [audioMuted, setAudioMuted] = useState(
    () => !allowAudio || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const completedRef = useRef(false);

  const scale = speedMultiplier >= 2 ? 0.62 : 1;

  const resolvedTargets = useMemo(
    () => (targetEnemies && targetEnemies.length > 0 ? targetEnemies.slice(0, 3) : [FALLBACK_CUTSCENE_ENEMY]),
    [targetEnemies]
  );

  const finishOnce = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  React.useEffect(() => {
    completedRef.current = false;
    setPhase('CUTIN');
    if (allowAudio && !audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
      soundFx.cutsceneCue('sparkle');
    }
    const timer = window.setTimeout(() => setPhase('ACTION'), Math.round(CUTIN_INTRO_MS * scale));
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, scale, allowAudio]);

  const timeline = useFinisherTimeline(GAIM_STEPS, {
    active: phase === 'ACTION',
    speedMultiplier,
    onCue: (cue) => {
      if (!allowAudio || audioMutedRef.current || soundFx.getEffectiveVolume('ultimate') <= 0.001) return;
      if (cue === 'ultimate') soundFx.ultimate();
      else soundFx.cutsceneCue(cue);
    },
    onComplete: finishOnce,
  });

  const currentFrame = GAIM_FINISHER_TIMELINE[timeline.frameIndex] ?? GAIM_FINISHER_TIMELINE[0];
  const stageMeta = STAGE_META[currentFrame.stage];
  const fIdx = timeline.frameIndex;

  // Independent FX & Scarf visibility cues
  const scarfFxKey: GaimFxSpriteKey =
    currentFrame.scarfVariant === 'C'
      ? 'BLUE_SCARF_C'
      : currentFrame.scarfVariant === 'B'
        ? 'BLUE_SCARF_B'
        : 'BLUE_SCARF_A';
  const showLockseedRing = fIdx >= 3 && fIdx <= 5;
  const showSaberArc = fIdx === 6 || fIdx === 7;
  const showOrangeRings = fIdx >= 11 && fIdx <= 15;
  const showSliceDisc = fIdx >= 15 && fIdx <= 18;
  const showImpactBurst = fIdx >= 17 && fIdx <= 19;
  const showDustPuff = fIdx >= 20 && fIdx <= 21;
  const isTargetHit = fIdx >= 16 && fIdx <= 19;

  const heroOffsetX = -19 + currentFrame.dx * 0.72;
  const heroOffsetY = currentFrame.dy * 1.3;

  return (
    <div
      role="dialog"
      aria-label="Kamen Rider Gaim Orange Arms Burai Kick"
      className={`fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#080B18] ${
        phase === 'ACTION' && timeline.isShaking ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Sengoku Navy & Orange Tactical Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(249,115,22,0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.15) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-55"
        style={{
          background:
            'radial-gradient(circle at 26% 45%, rgba(37,99,235,0.22) 0%, transparent 50%), radial-gradient(circle at 74% 58%, rgba(249,115,22,0.22) 0%, transparent 52%)',
        }}
      />

      {/* Perspective Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(249,115,22,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(252,211,77,0.20) 1px, transparent 1px)',
          backgroundSize: '40px 24px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Restrained Citrus Sparks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {CITRUS_SPARKS.map((p) => (
          <span
            key={p.id}
            className="absolute bottom-6 animate-ult-particle"
            style={{
              left: `${p.leftPct}%`,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delayMs}ms`,
              boxShadow: `0 0 6px ${p.color}`,
            }}
          />
        ))}
      </div>

      {/* Top Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && (
          <button
            onClick={() => {
              soundFx.unlockAudio();
              setAudioMuted((prev) => !prev);
            }}
            aria-label={audioMuted ? 'เปิดเสียงท่าไม้ตาย' : 'ปิดเสียงท่าไม้ตาย'}
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-orange-400/70 text-orange-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={() => {
            timeline.cancel();
            finishOnce();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* INTRO: Tokusatsu Diagonal Cut-In */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#060914]">
          <div className="h-11 sm:h-16 bg-black border-b border-orange-500/50 flex items-center justify-center gap-3">
            <img src={GAIM_EMBLEM_URL} alt="Gaim" className="w-7 h-7 sm:w-9 sm:h-9 object-contain" />
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-orange-300"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ORANGE SQUASH!
            </span>
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#1E3A8A] via-[#0F172A] to-[#172554]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div className="absolute left-[4%] sm:left-[8%] top-[2%] w-[56vw] sm:w-[420px] h-[64%] sm:h-[70%] animate-ult-portrait">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="FACE"
                  accentPrimary="#F97316"
                  accentSecondary="#2563EB"
                />
              </div>
            </div>
            <div
              className="absolute inset-0 bg-gradient-to-tl from-[#9A3412] via-[#1E293B] to-[#1E3A8A]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div className="absolute right-[2%] sm:right-[6%] bottom-[2%] w-[72vw] sm:w-[540px] h-[62%] sm:h-[68%]">
                <RiderCinemaPanelCanvas
                  character={character}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  variant="BELT_FOOT"
                  accentPrimary="#F97316"
                  accentSecondary="#FCD34D"
                />
              </div>
            </div>

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="py-2 sm:py-3.5 border-y-4 border-amber-200 shadow-[0_0_34px_rgba(249,115,22,0.72)] flex flex-col items-center justify-center leading-none"
                  style={{
                    background: 'linear-gradient(90deg, #1E3A8A 0%, #EA580C 38%, #F97316 68%, #FCD34D 100%)',
                  }}
                >
                  <span
                    className="text-xl sm:text-3xl font-black italic tracking-wider text-amber-200 -mb-1"
                    style={{ fontFamily: 'var(--font-display)', WebkitTextStroke: '1px #090A0F' }}
                  >
                    SOIYA! ORANGE ARMS!
                  </span>
                  <span
                    className="text-2xl sm:text-4xl font-black italic tracking-wide text-white"
                    style={{ fontFamily: 'var(--font-display)', WebkitTextStroke: '2px #090A0F', textShadow: '4px 4px 0 #090A0F' }}
                  >
                    BURAI KICK!
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-11 sm:h-16 bg-black border-t border-blue-500/50 flex items-center justify-center">
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              KAMEN RIDER GAIM · ORANGE ARMS
            </span>
          </div>
        </div>
      )}

      {/* MAIN 24-FRAME LAYERED STAGE */}
      {phase === 'ACTION' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          <div className="relative z-40 mx-3 sm:mx-8 mt-2.5 sm:mt-4 flex items-center gap-2">
            <div className="px-2.5 py-1 bg-black/80 border border-orange-400/70 font-mono text-[10px] sm:text-xs font-bold text-orange-300 tracking-wider">
              {stageMeta.title}
            </div>
            <div className="px-2 py-1 bg-black/75 border border-blue-400/60 font-mono text-[10px] sm:text-xs font-bold text-blue-200 hidden sm:block">
              {stageMeta.sub} · F{String(fIdx + 1).padStart(2, '0')}/24
            </div>
            {timeline.isHitStop && (
              <div className="px-2 py-0.5 bg-amber-300 text-[#0B0C14] font-mono text-[10px] font-black">
                HIT-STOP
              </div>
            )}
          </div>

          <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
            {/* Canonical Floating Orange Slice Rings Gaim Leaps Through */}
            {showOrangeRings && (
              <div className="absolute z-20 flex items-center gap-6 pointer-events-none translate-x-[0vw] -translate-y-4">
                <div className="opacity-70 scale-90">
                  <FxCanvas fxKey="ORANGE_SLICE_RING" w={102} h={102} />
                </div>
                <div className="opacity-95 scale-105">
                  <FxCanvas fxKey="ORANGE_SLICE_RING" w={118} h={118} />
                </div>
              </div>
            )}

            {/* Target Enemy on Right */}
            <div className="relative z-20 translate-x-[19vw] sm:translate-x-[17vw] translate-y-4 flex items-end gap-2">
              {resolvedTargets.map((target, idx) => {
                const isPrimary = idx === 0;
                const monsterSize = isPrimary ? (target.enemyDef?.isBoss ? 164 : 146) : 104;
                return (
                  <div key={`${target.name}-${idx}`} className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-90' : ''}`}>
                    <div className={isTargetHit ? 'animate-ult-monster-hit' : ''}>
                      {target.isRivalRider && target.charDef ? (
                        <PixelSprite
                          character={target.charDef}
                          mode="BATTLE"
                          anim={isTargetHit ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                          formMode={target.formMode || 'BASE'}
                          flipX
                        />
                      ) : (
                        <PixelSprite
                          enemy={target.enemyDef}
                          anim={isTargetHit ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                        />
                      )}
                    </div>

                    {/* Compact Controlled Orange Impact Burst (keeps Gaim readable!) */}
                    {isPrimary && showImpactBurst && (
                      <div className="absolute -left-7 top-7 z-40 pointer-events-none">
                        <FxCanvas fxKey="BURAI_IMPACT_BURST" w={104} h={104} />
                      </div>
                    )}

                    <div className="mt-1 px-2 py-0.5 bg-black/80 border border-rose-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap">
                      {target.name}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Gaim Actor + Independent Scarf & FX Layers */}
            <div
              className="absolute z-30 pointer-events-none transition-transform duration-75"
              style={{ transform: `translate(${heroOffsetX}vw, ${heroOffsetY}px)` }}
            >
              <div className="relative w-[184px] h-[184px] flex items-center justify-center">
                {/* Restrained Sengoku Driver Lockseed Activation Ring */}
                {showLockseedRing && (
                  <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                    <FxCanvas fxKey="LOCKSEED_RING" w={132} h={72} />
                  </div>
                )}

                {/* Subtle Emblem on Recovery */}
                {fIdx >= 22 && (
                  <img
                    src={GAIM_EMBLEM_URL}
                    alt="Gaim Emblem"
                    className="absolute w-32 h-32 object-contain opacity-20 -top-4 pointer-events-none"
                  />
                )}

                {/* INDEPENDENT BLUE SCARF SECONDARY-MOTION LAYER (trailing ribbon) */}
                <div
                  className="absolute z-0 pointer-events-none opacity-90 transition-transform duration-100"
                  style={{
                    left: currentFrame.scarfVariant === 'C' ? '-2px' : '12px',
                    top: currentFrame.scarfVariant === 'C' ? '48px' : '54px',
                    transform:
                      currentFrame.scarfVariant === 'C'
                        ? 'rotate(-16deg)'
                        : currentFrame.scarfVariant === 'B'
                          ? 'rotate(-6deg)'
                          : 'rotate(2deg)',
                  }}
                >
                  <FxCanvas fxKey={scarfFxKey} w={76} h={42} />
                </div>

                {/* BODY LAYER (Clean Orange Arms suit!) */}
                <div className="relative z-10 drop-shadow-[0_0_14px_rgba(249,115,22,0.34)]">
                  <GaimBodyCanvas frameIdx={fIdx} size={184} flash={timeline.isHitStop} />
                </div>

                {/* Musou Saber Slash Arc on Preparation */}
                {showSaberArc && (
                  <div className="absolute -right-6 top-6 z-20 pointer-events-none opacity-95">
                    <FxCanvas fxKey="SABER_SLASH_ARC" w={82} h={100} />
                  </div>
                )}

                {/* Solid Orange Slice Impact Disc strictly at extended kicking foot */}
                {showSliceDisc && (
                  <div className="absolute -right-7 top-[58px] z-20 pointer-events-none">
                    <FxCanvas fxKey="ORANGE_SLICE_DISC" w={72} h={72} />
                  </div>
                )}

                {/* Dust FX on Landing Recovery */}
                {showDustPuff && (
                  <>
                    <div className="absolute -left-10 bottom-1 z-20 pointer-events-none">
                      <FxCanvas fxKey="DUST_PUFF" w={72} h={36} />
                    </div>
                    <div className="absolute -right-10 bottom-1 z-20 pointer-events-none">
                      <FxCanvas fxKey="DUST_PUFF" w={72} h={36} />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {showImpactBurst && (
            <div className="absolute z-40 left-[44%] top-[22%] pointer-events-none animate-ult-hit-pop">
              <div
                className="px-3 sm:px-5 py-1 sm:py-2 bg-gradient-to-r from-blue-800 via-orange-500 to-amber-300 border-2 border-white font-black italic text-base sm:text-3xl text-white shadow-[4px_4px_0_#090A0F]"
                style={{ fontFamily: 'var(--font-display)', textShadow: '2px 2px 0 #090A0F' }}
              >
                ORANGE SQUASH!
              </div>
            </div>
          )}

          {/* 24-Frame Progress Strip */}
          <div className="relative z-40 mx-3 sm:mx-8 mb-2.5 sm:mb-4 grid grid-cols-12 gap-0.5 sm:gap-1">
            {GAIM_FINISHER_TIMELINE.map((frame, idx) => (
              <div
                key={frame.id}
                className={`h-1.5 border border-white/10 transition-colors ${
                  idx < fIdx
                    ? 'bg-orange-400'
                    : idx === fIdx
                      ? 'bg-amber-200 shadow-[0_0_8px_#FCD34D]'
                      : frame.isKeyPose
                        ? 'bg-white/25'
                        : 'bg-white/10'
                }`}
              />
            ))}
          </div>

          {timeline.isHitStop && (
            <div
              className="absolute inset-0 z-40 pointer-events-none"
              style={{
                background: 'radial-gradient(circle at 64% 56%, rgba(255,255,255,0.40) 0%, rgba(249,115,22,0.20) 40%, transparent 72%)',
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

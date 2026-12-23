import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { CharacterDefinition, RiderFormMode } from '../types/game';
import { CutsceneTrackController, soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
  ZeztzFootIgnitionCanvas,
} from './CutsceneEffects';

export type ZeztzUltimatePhase = 'CAPSEM_SLIDE' | 'NEON_777_COIL' | 'STRIKE' | 'IMPACT';
export type ZeztzBeltStage = 'PRESS' | 'SLIDE' | 'IMPACT_RAINBOW';

interface ZeztzUltimateCutsceneProps {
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

const RETICLE_DOTS = Array.from({ length: 24 }, (_, i) => {
  const ang = (i / 24) * Math.PI * 2;
  return {
    id: i,
    x: Math.round(50 + Math.cos(ang) * 44),
    y: Math.round(50 + Math.sin(ang) * 44),
  };
});

const EMBER_SPARKS = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  leftPct: ((idx * 19 + 5) % 94) + 3,
  delayMs: (idx * 95) % 1000,
  sizePx: idx % 3 === 0 ? 7 : 4,
  color:
    idx % 4 === 0
      ? '#FEF08A'
      : idx % 3 === 0
        ? '#2DD4BF'
        : idx % 2 === 0
          ? '#EF4444'
          : '#FB923C',
}));

const RAINBOW_BELT_GRADIENT =
  'linear-gradient(90deg, #EF4444 0%, #F97316 14%, #FACC15 28%, #4ADE80 42%, #2DD4BF 57%, #38BDF8 71%, #A855F7 85%, #EC4899 95%, #EF4444 100%)';

const IMPACT_BURST_RAYS = Array.from({ length: 12 }, (_, idx) => ({
  id: idx,
  deg: idx * 30,
  color: ['#FFFFFF', '#FEF08A', '#2DD4BF', '#EF4444', '#38BDF8', '#EC4899'][idx % 6],
}));

function getZeztzAssetUrl(file: string): string {
  const rawBase = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}assets/zeztz/${file}`;
}

export const ZeztzUltimateCutscene: React.FC<ZeztzUltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<ZeztzUltimatePhase>('CAPSEM_SLIDE');
  const [beltStage, setBeltStage] = useState<ZeztzBeltStage>('PRESS');
  const [pressCount, setPressCount] = useState<1 | 2 | 3>(1);
  const [driverRaiseFrame, setDriverRaiseFrame] = useState(false);
  const [chargeStage, setChargeStage] = useState<1 | 2 | 3>(1);
  const [strikeHit, setStrikeHit] = useState(false);
  const [strikePassed, setStrikePassed] = useState(false);
  const [sevenCount, setSevenCount] = useState<0 | 1 | 2 | 3>(0);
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

  const playbackRate = speedMultiplier >= 2 ? 1.48 : 1;
  const scale = 1 / playbackRate;
  const isOverVanish = formMode === 'FINAL';
  const accentPrimary = isOverVanish ? '#2DD4BF' : '#EF4444';
  const accentSecondary = isOverVanish ? '#EF4444' : '#FACC15';

  const bannerTitle = useMemo(() => {
    const upper = skillName.toUpperCase();
    return upper.endsWith('!') ? upper : `${upper}!`;
  }, [skillName]);

  const slashTitle = useMemo(() => {
    const words = bannerTitle.trim().split(/\s+/);
    if (words.length >= 2) {
      return { top: words[0], main: words.slice(1).join(' ') };
    }
    return { top: isOverVanish ? 'ZEZTZ' : 'IMPACT', main: bannerTitle };
  }, [bannerTitle, isOverVanish]);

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
    const tailMs = isOverVanish ? 2800 : 2750;
    fadeOutAndReleaseAudio(keepExplosionTail ? Math.round(tailMs * scale) : 280);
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
    setPhase('CAPSEM_SLIDE');
    setBeltStage('PRESS');
    setPressCount(1);
    setDriverRaiseFrame(false);
    setChargeStage(1);
    setStrikeHit(false);
    setStrikePassed(false);
    setSevenCount(0);

    // Play authentic Kamen Rider Zeztz Impact Banish / Over-Banish audio clip
    // built seamlessly from the Zeztz series sound track (3 presses -> slide -> Impact -> Banish -> Ze-Ze-Zeztz -> Boom)
    if (allowAudio) {
      const audioUrl = getZeztzAssetUrl(
        isOverVanish ? 'zeztz_over_banish.mp3' : 'zeztz_banish.mp3'
      );
      trackRef.current = soundFx.playCutsceneTrack('zeztz-cutscene', audioUrl, {
        channel: 'ultimate',
        baseGain: 0.95,
        playbackRate,
        muted: audioMutedRef.current,
        onFallbackSynth: () => {
          if (!audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
            soundFx.ultimate();
          }
        },
      });
    }

    // Track-time cues (milliseconds inside the MP3 audio track — synced 1:1 via track.getCurrentTimeSec!)
    // Impact Banish (15.73s, uncut from 52.60s -> 65.38s):
    //   0ms: Press 1 -> 1050ms: Press 2 -> 2050ms: Press 3 -> 2910ms: Capsem Slide -> 3800ms: IMPACT! + Rainbow Belt
    //   -> 6150ms: BANISH! Cut-In (full uncut "IMPACT! BANISH!") -> 8850ms: Kick Dive -> 9220ms: Hit -> 9550ms: Land Crouched
    //   -> 11300ms: "ZE!" -> 11600ms: "ZE!" -> 11920ms: "ZEZTZ!!" -> 12960ms: Explosion!
    // Over Banish (18.55s, uncut from 72.45s -> 88.05s):
    //   0ms: Press 1 -> 1050ms: Press 2 -> 2050ms: Press 3 -> 2910ms: Capsem Slide -> 3750ms: IMPACT! + Rainbow Belt
    //   -> 6650ms: OVER-BANISH! Cut-In (full uncut "IMPACT! OVER BANISH!") -> 10200ms: Kick Dive -> 10580ms: Hit -> 10900ms: Land Crouched
    //   -> 13750ms: "ZE!" -> 14050ms: "ZE!" -> 14320ms: "ZEZTZ!!" -> 15760ms: Explosion!
    const impactMs = isOverVanish ? 3750 : 3800;
    const cutinMs = isOverVanish ? 6650 : 6150;
    const kickMs = isOverVanish ? 10200 : 8850;
    const hitMs = kickMs + 380;
    const passMs = kickMs + 700;
    const s1Ms = isOverVanish ? 13750 : 11300;
    const s2Ms = isOverVanish ? 14050 : 11600;
    const s3Ms = isOverVanish ? 14320 : 11920;
    const detonateMs = isOverVanish ? 15760 : 12960;

    let rafId = 0;
    let cueStep = 0;
    let trackMs = 0;
    let lastRaiseFrame: boolean | null = null;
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
        // Lock directly to audio track position so animation and sound never drift
        trackMs = Math.max(trackMs, trackSec * 1000);
      } else {
        trackMs += dt * playbackRate;
      }

      if (cueStep < 1 && trackMs >= 1050) {
        cueStep = 1;
        setPressCount(2);
        setChargeStage(2);
      }
      if (cueStep < 2 && trackMs >= 2050) {
        cueStep = 2;
        setPressCount(3);
        setChargeStage(3);
      }
      if (cueStep < 3 && trackMs >= 2910) {
        cueStep = 3;
        setBeltStage('SLIDE');
      }
      if (cueStep < 4 && trackMs >= impactMs) {
        cueStep = 4;
        setBeltStage('IMPACT_RAINBOW');
        lastRaiseFrame = true;
        setDriverRaiseFrame(true);
      }
      // Animate Impact character ("ตัวน้อง") jumping between crouch <-> raise arms during IMPACT_RAINBOW!
      if (trackMs >= impactMs && trackMs < cutinMs) {
        const sinceImpact = trackMs - impactMs;
        // First 260ms stays in celebratory raise pop, then lively crouch(150ms)->raise(230ms) bounce loop
        const nextRaise = sinceImpact < 260 ? true : (sinceImpact - 260) % 380 >= 150;
        if (nextRaise !== lastRaiseFrame) {
          lastRaiseFrame = nextRaise;
          setDriverRaiseFrame(nextRaise);
        }
      }
      if (cueStep < 5 && trackMs >= cutinMs) {
        cueStep = 5;
        setPhase('NEON_777_COIL');
      }
      if (cueStep < 6 && trackMs >= kickMs) {
        cueStep = 6;
        setStrikeHit(false);
        setStrikePassed(false);
        setSevenCount(0);
        setPhase('STRIKE');
      }
      if (cueStep < 7 && trackMs >= hitMs) {
        cueStep = 7;
        setStrikeHit(true);
      }
      if (cueStep < 8 && trackMs >= passMs) {
        cueStep = 8;
        setStrikePassed(true);
      }
      if (cueStep < 9 && trackMs >= s1Ms) {
        cueStep = 9;
        setSevenCount(1);
        if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
          soundFx.cutsceneCue('hit');
        }
      }
      if (cueStep < 10 && trackMs >= s2Ms) {
        cueStep = 10;
        setSevenCount(2);
        if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
          soundFx.cutsceneCue('hit');
        }
      }
      if (cueStep < 11 && trackMs >= s3Ms) {
        cueStep = 11;
        setSevenCount(3);
        if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
          soundFx.cutsceneCue('sparkle');
        }
      }

      if (showExplosionInCutscene) {
        if (cueStep < 12 && trackMs >= detonateMs) {
          cueStep = 12;
          setPhase('IMPACT');
        }
        if (cueStep < 13 && trackMs >= detonateMs + 900) {
          cueStep = 13;
          fadeOutAndReleaseAudio(Math.round(1050 * scale));
        }
        if (trackMs >= detonateMs + 1900) {
          finishOnce(false);
          return;
        }
      } else if (trackMs >= detonateMs) {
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

  // Progressive glow styling for the 3-press buildup -> Slide -> Impact Rainbow
  const isRainbowActive = beltStage === 'IMPACT_RAINBOW';
  const isSlideActive = beltStage === 'SLIDE';
  const pressTier = pressCount;

  const chamberGlow = isRainbowActive
    ? '0 0 36px rgba(45,212,191,0.95), 0 0 64px rgba(239,68,68,0.85)'
    : pressTier === 3 || isSlideActive
      ? '0 0 32px rgba(250,204,21,0.95), 0 0 52px rgba(239,68,68,0.85)'
      : pressTier === 2
        ? '0 0 22px rgba(249,115,22,0.85)'
        : '0 0 12px rgba(239,68,68,0.6)';

  const driverBoxGlow = isRainbowActive
    ? '0 0 42px rgba(45,212,191,0.75), 0 0 70px rgba(239,68,68,0.6)'
    : pressTier === 3 || isSlideActive
      ? '0 0 36px rgba(250,204,21,0.6), 0 0 56px rgba(239,68,68,0.55)'
      : pressTier === 2
        ? '0 0 26px rgba(249,115,22,0.45)'
        : '0 0 16px rgba(239,68,68,0.32)';

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className={`fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between bg-[#070309] ${
        phase === 'STRIKE' || phase === 'IMPACT' ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Night District / Digital Horizon Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(239,68,68,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.12) 1px, transparent 1px)',
          backgroundSize: '34px 34px',
        }}
      />

      {/* Perspective Crimson Horizon Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(239,68,68,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(239,68,68,0.28) 1px, transparent 1px)',
          backgroundSize: '40px 22px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Crimson & Teal Pixel Embers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {EMBER_SPARKS.map((p) => (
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
      <div className="absolute top-3 right-3 z-50 flex items-center gap-2">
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-teal-400/70 text-teal-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={() => finishOnce(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-rose-400/80 text-rose-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ===================================================================
          PHASE 1: ZEZTZ DRIVER SEQUENCE
          1) Press Belt Button 3x -> Stepped Graduated LED Glow (1/3 -> 2/3 -> 3/3)
          2) Slide Capsem Into Driver Chamber
          3) Impact Pixel Icon Pops Up + Rainbow Prism Light Sweeps Entire Belt!
         =================================================================== */}
      {phase === 'CAPSEM_SLIDE' && (
        <>
          <div
            className={`relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider transition-colors duration-200 ${
              isRainbowActive
                ? 'border-teal-300 bg-[#0A131C]/95'
                : 'border-rose-500/80 bg-[#14050B]/92'
            }`}
          >
            <span className="text-rose-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {beltStage === 'PRESS'
                  ? `ZEZTZ DRIVER // PRESS BUTTON (${pressCount}/3)`
                  : beltStage === 'SLIDE'
                    ? 'ZEZTZ DRIVER // SLIDE CAPSEM >>'
                    : 'ZEZTZ DRIVER // IMPACT OVERDRIVE!'}
              </span>
            </span>
            <span className="text-white hidden sm:inline">
              {beltStage === 'PRESS'
                ? 'TRIPLE CHARGE · GRADIENT IGNITION'
                : beltStage === 'SLIDE'
                  ? 'CAPSEM ACTUATOR · LOCKING'
                  : 'IMPACT ICON · RAINBOW RESONANCE'}
            </span>
            <span className="text-teal-300 pr-24 sm:pr-24">
              {isOverVanish ? 'OVER-VANISH' : 'IMPACT BANISH'}
            </span>
          </div>

          <div className="relative z-20 flex-1 min-h-0 flex flex-row items-center justify-center gap-3 sm:gap-10 px-3 sm:px-6">
            {/* LEFT: Authentic Zeztz Driver Belt Assembly */}
            <div className="relative flex flex-col items-center landscape-cutscene-driver">
              {/* Step Banner Above Belt */}
              <div className="mb-1.5 flex items-center gap-2 text-[10px] sm:text-xs font-mono font-black tracking-[0.18em] uppercase">
                {beltStage === 'PRESS' && (
                  <span className="text-amber-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]">
                    PUSH BELT [{pressCount}/3] · LEVEL {pressCount}
                  </span>
                )}
                {beltStage === 'SLIDE' && (
                  <span className="text-cyan-300 animate-pulse drop-shadow-[0_0_8px_rgba(45,212,191,0.9)]">
                    SLIDE CAPSEM &lt;&lt; POWER UP!
                  </span>
                )}
                {beltStage === 'IMPACT_RAINBOW' && (
                  <span className="text-white drop-shadow-[0_0_12px_rgba(45,212,191,0.95)]">
                    ★ IMPACT!! RAINBOW DRIVE ★
                  </span>
                )}
              </div>

              {/* Zeztz Driver Belt Body (Diagonal/Chest-Belt Inspired Chassis) */}
              <div className="relative flex items-center justify-center">
                {/* Outer Rainbow or Charge Aura Behind Entire Belt */}
                {isRainbowActive && (
                  <div
                    className="absolute -inset-2.5 sm:-inset-3 rounded-lg opacity-80 blur-md animate-zeztz-rainbow-run pointer-events-none"
                    style={{ backgroundImage: RAINBOW_BELT_GRADIENT }}
                  />
                )}

                {/* Press Shockwave Ring around Driver Button on Each Press */}
                {beltStage === 'PRESS' && (
                  <div
                    key={`ripple-${pressCount}`}
                    className="absolute -top-2 right-5 sm:right-7 w-10 h-10 rounded-full border-2 border-amber-300 animate-zeztz-press-ripple pointer-events-none z-30"
                  />
                )}

                {/* Top-Right Physical Push Button + Animated Zeztz Glove Finger */}
                <div className="absolute -top-4 sm:-top-5 right-6 sm:right-9 z-30 flex flex-col items-center pointer-events-none">
                  {beltStage === 'PRESS' && (
                    <div
                      key={`finger-${pressCount}`}
                      className="mb-0.5 flex flex-col items-center animate-zeztz-btn-press"
                    >
                      {/* Teal armored glove tip matching IMG_2718 */}
                      <div className="w-4 h-5 sm:w-5 sm:h-6 bg-gradient-to-b from-teal-300 via-teal-500 to-rose-600 border-2 border-[#090A0F] rounded-t-sm shadow-[0_0_10px_rgba(45,212,191,0.8)]" />
                      <span className="text-[9px] font-mono font-black text-amber-300 bg-[#090A0F]/90 px-1 border border-amber-400/70 -mt-1">
                        ×{pressCount}
                      </span>
                    </div>
                  )}
                  {/* Tactile Red Driver Trigger Button */}
                  <div
                    key={`btn-${pressCount}-${beltStage}`}
                    className={`w-8 h-2.5 sm:w-10 sm:h-3 border-2 border-[#090A0F] rounded-t-sm transition-colors ${
                      beltStage === 'PRESS' ? 'animate-zeztz-btn-press' : ''
                    } ${
                      isRainbowActive
                        ? 'bg-gradient-to-r from-rose-400 via-amber-300 to-teal-300'
                        : pressTier === 3 || isSlideActive
                          ? 'bg-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.95)]'
                          : pressTier === 2
                            ? 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.85)]'
                            : 'bg-rose-600 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
                    }`}
                  />
                </div>

                {/* Main Driver Chassis + Left/Right Wing LED Tracks */}
                <div
                  className={`relative w-64 sm:w-88 h-26 sm:h-34 bg-[#0B0E17]/95 border-2 flex items-center justify-between px-2.5 sm:px-4 overflow-visible transition-all duration-200 ${
                    isRainbowActive
                      ? 'border-white'
                      : pressTier === 3 || isSlideActive
                        ? 'border-amber-300'
                        : pressTier === 2
                          ? 'border-orange-400'
                          : 'border-rose-500/90'
                  }`}
                  style={{ boxShadow: driverBoxGlow }}
                >
                  {/* Full-Belt Strap Track (Left-to-Right Running Rainbow Light or Stepped Glow!) */}
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-8 sm:h-10 bg-gradient-to-b from-[#171C2B] via-[#0B0D14] to-[#171C2B] border-y-2 border-slate-700/90 overflow-hidden">
                    {/* Graduated Base Glow Running Through Belt Strap */}
                    {!isRainbowActive && (
                      <div
                        className="absolute inset-y-0 left-0 right-0 transition-all duration-300"
                        style={{
                          opacity: pressTier === 1 ? 0.35 : pressTier === 2 ? 0.65 : 0.92,
                          background:
                            pressTier === 1
                              ? 'linear-gradient(90deg, transparent 5%, rgba(239,68,68,0.75) 50%, transparent 95%)'
                              : pressTier === 2
                                ? 'linear-gradient(90deg, rgba(239,68,68,0.35), rgba(249,115,22,0.95) 50%, rgba(239,68,68,0.35))'
                                : 'linear-gradient(90deg, rgba(239,68,68,0.85), rgba(250,204,21,0.98) 50%, rgba(45,212,191,0.85))',
                        }}
                      />
                    )}
                    {/* Full Rainbow Spectrum Light Sweep Across ENTIRE Belt! */}
                    {isRainbowActive && (
                      <>
                        <div
                          className="absolute inset-0 opacity-95 animate-zeztz-rainbow-run"
                          style={{ backgroundImage: RAINBOW_BELT_GRADIENT }}
                        />
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-white/85 blur-[1px]" />
                      </>
                    )}
                  </div>

                  {/* Left Belt Wing: 3 Stepped Graduated LED Light Segments */}
                  <div className="relative z-10 flex items-center gap-1 sm:gap-1.5 bg-[#090B12]/90 border border-slate-700/80 px-1.5 py-1.5">
                    {[3, 2, 1].map((tier) => {
                      const lit = isRainbowActive || isSlideActive || pressTier >= tier;
                      const segStyle = isRainbowActive
                        ? {
                            backgroundImage: RAINBOW_BELT_GRADIENT,
                            boxShadow: '0 0 12px rgba(255,255,255,0.85)',
                          }
                        : lit
                          ? {
                              background:
                                tier === 1
                                  ? 'linear-gradient(180deg, #FCA5A5, #EF4444)'
                                  : tier === 2
                                    ? 'linear-gradient(180deg, #FDBA74, #F97316)'
                                    : 'linear-gradient(180deg, #FEF08A, #FACC15)',
                              boxShadow:
                                tier === 3
                                  ? '0 0 12px rgba(250,204,21,0.95)'
                                  : tier === 2
                                    ? '0 0 10px rgba(249,115,22,0.85)'
                                    : '0 0 8px rgba(239,68,68,0.8)',
                            }
                          : { background: '#1E293B' };
                      return (
                        <div
                          key={`l-seg-${tier}`}
                          className={`w-2.5 sm:w-3.5 h-6 sm:h-8 border border-[#090A0F] transition-all duration-150 ${
                            isRainbowActive ? 'animate-zeztz-rainbow-run' : ''
                          }`}
                          style={segStyle}
                        />
                      );
                    })}
                  </div>

                  {/* Center: Zeztz Driver Circular Capsem Core Chamber (IMG_2717 -> IMG_2720) */}
                  <div className="relative z-20 flex items-center justify-center">
                    {/* Rotating Rainbow Ring When Impact Triggers */}
                    {isRainbowActive && (
                      <div
                        className="absolute -inset-2.5 sm:-inset-3 rounded-full animate-spin pointer-events-none"
                        style={{
                          animationDuration: '1.15s',
                          background:
                            'conic-gradient(#EF4444, #F97316, #FACC15, #4ADE80, #2DD4BF, #38BDF8, #A855F7, #EC4899, #EF4444)',
                          padding: '3px',
                        }}
                      >
                        <div className="w-full h-full rounded-full bg-[#05080F]" />
                      </div>
                    )}

                    {/* Radiating Pixel Burst Rays behind Impact Icon (matching IMG_2720!) */}
                    {isRainbowActive && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                        {IMPACT_BURST_RAYS.map((ray) => (
                          <span
                            key={ray.id}
                            className="absolute w-1 sm:w-1.5 h-14 sm:h-20 origin-center opacity-90"
                            style={{
                              transform: `rotate(${ray.deg}deg)`,
                              background: `linear-gradient(to top, transparent 35%, ${ray.color} 100%)`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {/* Circular Chamber Lens */}
                    <div
                      className={`relative z-20 w-20 h-20 sm:w-26 sm:h-26 rounded-full border-4 bg-[#05080F] flex items-center justify-center overflow-visible transition-all duration-200 ${
                        isRainbowActive
                          ? 'border-white scale-110'
                          : pressTier === 3 || isSlideActive
                            ? 'border-amber-300 scale-105'
                            : pressTier === 2
                              ? 'border-orange-400'
                              : 'border-rose-600'
                      }`}
                      style={{ boxShadow: chamberGlow }}
                    >
                      {/* Inner Segmented Charge Arcs */}
                      <div
                        className={`absolute inset-1 rounded-full border-2 border-dashed pointer-events-none animate-spin ${
                          isRainbowActive
                            ? 'border-teal-300'
                            : pressTier === 3
                              ? 'border-amber-300/90'
                              : pressTier === 2
                                ? 'border-orange-400/80'
                                : 'border-rose-500/60'
                        }`}
                        style={{ animationDuration: isRainbowActive ? '1.2s' : '3.4s' }}
                      />

                      {/* Stage Content Inside Chamber */}
                      {beltStage === 'PRESS' && (
                        <div className="relative flex flex-col items-center justify-center">
                          <img
                            src={getZeztzAssetUrl('zeztz_driver_crouch.png')}
                            alt="Zeztz Driver Core Charging"
                            className="w-11 h-11 sm:w-14 sm:h-14 object-contain pixelated transition-all duration-150"
                            style={{
                              opacity: pressTier === 1 ? 0.55 : pressTier === 2 ? 0.8 : 1,
                              filter:
                                pressTier === 1
                                  ? 'drop-shadow(0 0 6px rgba(239,68,68,0.85))'
                                  : pressTier === 2
                                    ? 'brightness(1.15) drop-shadow(0 0 10px rgba(249,115,22,0.95))'
                                    : 'brightness(1.3) drop-shadow(0 0 14px rgba(250,204,21,1))',
                            }}
                          />
                        </div>
                      )}

                      {beltStage === 'SLIDE' && (
                        <div className="relative flex items-center justify-center">
                          <img
                            src={getZeztzAssetUrl('zeztz_driver_crouch.png')}
                            alt="Zeztz Capsem Docking"
                            className="w-10 h-10 sm:w-13 sm:h-13 object-contain pixelated opacity-55"
                          />
                          {/* Sliding Impact Capsem Gliding Into Chamber */}
                          <div className="animate-zeztz-chamber-slide absolute w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-rose-500 via-red-600 to-teal-400 border-2 border-white flex items-center justify-center shadow-[0_0_24px_rgba(254,240,138,0.98)]">
                            <span
                              className="text-base sm:text-xl font-black italic text-white leading-none"
                              style={{
                                fontFamily: 'var(--font-display)',
                                textShadow: '1px 1px 0 #090A0F',
                              }}
                            >
                              Z
                            </span>
                          </div>
                        </div>
                      )}

                      {/* IMPACT ICON POPPING OUT + ANIMATED CROUCH/RAISE CHEER (IMG_2702 <-> IMG_2701)! */}
                      {beltStage === 'IMPACT_RAINBOW' && (
                        <div className="relative flex items-center justify-center animate-zeztz-impact-pop">
                          <div className="absolute -inset-3 rounded-full bg-white/30 blur-md pointer-events-none" />
                          {/* Extra animated pixel energy sparks when Impact leaps & raises arms */}
                          {driverRaiseFrame && (
                            <div className="absolute -inset-3 pointer-events-none">
                              <span className="absolute top-0 left-2 w-1.5 h-1.5 bg-amber-300 shadow-[0_0_6px_#FACC15]" />
                              <span className="absolute top-0 right-2 w-1.5 h-1.5 bg-teal-300 shadow-[0_0_6px_#2DD4BF]" />
                              <span className="absolute top-4 -left-1 w-1.5 h-1.5 bg-white shadow-[0_0_6px_#FFFFFF]" />
                              <span className="absolute top-4 -right-1 w-1.5 h-1.5 bg-rose-400 shadow-[0_0_6px_#EF4444]" />
                            </div>
                          )}
                          <img
                            src={getZeztzAssetUrl(
                              driverRaiseFrame ? 'zeztz_driver_raise.png' : 'zeztz_driver_crouch.png'
                            )}
                            alt="Zeztz Impact Icon"
                            className="relative w-16 h-16 sm:w-22 sm:h-22 object-contain pixelated transition-transform duration-100 drop-shadow-[0_0_16px_rgba(255,255,255,0.98)]"
                            style={{
                              transform: driverRaiseFrame
                                ? 'translateY(-3px) scale(1.06, 1.08)'
                                : 'translateY(3px) scale(1.04, 0.9)',
                            }}
                          />
                          <span
                            className="absolute -bottom-3 sm:-bottom-3.5 px-2 py-0.5 bg-[#090A0F] border-2 border-white text-[9px] sm:text-[11px] font-black italic text-amber-300 tracking-widest shadow-[2px_2px_0_#EF4444]"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            IMPACT!
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Belt Wing: 3 Stepped Graduated LED Light Segments + Slide Capsem Dock */}
                  <div className="relative z-10 flex items-center gap-1 sm:gap-1.5 bg-[#090B12]/90 border border-slate-700/80 px-1.5 py-1.5">
                    {[1, 2, 3].map((tier) => {
                      const lit = isRainbowActive || isSlideActive || pressTier >= tier;
                      const segStyle = isRainbowActive
                        ? {
                            backgroundImage: RAINBOW_BELT_GRADIENT,
                            boxShadow: '0 0 12px rgba(255,255,255,0.85)',
                          }
                        : lit
                          ? {
                              background:
                                tier === 1
                                  ? 'linear-gradient(180deg, #FCA5A5, #EF4444)'
                                  : tier === 2
                                    ? 'linear-gradient(180deg, #FDBA74, #F97316)'
                                    : 'linear-gradient(180deg, #FEF08A, #FACC15)',
                              boxShadow:
                                tier === 3
                                  ? '0 0 12px rgba(250,204,21,0.95)'
                                  : tier === 2
                                    ? '0 0 10px rgba(249,115,22,0.85)'
                                    : '0 0 8px rgba(239,68,68,0.8)',
                            }
                          : { background: '#1E293B' };
                      return (
                        <div
                          key={`r-seg-${tier}`}
                          className={`w-2.5 sm:w-3.5 h-6 sm:h-8 border border-[#090A0F] transition-all duration-150 ${
                            isRainbowActive ? 'animate-zeztz-rainbow-run' : ''
                          }`}
                          style={segStyle}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom 3-Press Indicator + Slide / Impact Status */}
              <div className="mt-2.5 flex items-center gap-1.5 sm:gap-2">
                {[1, 2, 3].map((n) => {
                  const active = isRainbowActive || isSlideActive || pressCount >= n;
                  return (
                    <div
                      key={`pip-${n}`}
                      className={`px-2 py-0.5 text-[9px] sm:text-[10px] font-mono font-black border transition-all duration-150 ${
                        isRainbowActive
                          ? 'border-white text-white animate-zeztz-rainbow-run'
                          : active
                            ? n === 3
                              ? 'bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_8px_rgba(250,204,21,0.75)]'
                              : n === 2
                                ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                                : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-[#090A0F]/80 border-slate-700 text-slate-500'
                      }`}
                      style={isRainbowActive ? { backgroundImage: RAINBOW_BELT_GRADIENT } : undefined}
                    >
                      PRESS {n}
                    </div>
                  );
                })}
                <div
                  className={`px-2 py-0.5 text-[9px] sm:text-[10px] font-mono font-black border transition-all duration-150 ${
                    isRainbowActive
                      ? 'border-teal-300 bg-teal-500/25 text-teal-200 shadow-[0_0_10px_rgba(45,212,191,0.85)]'
                      : isSlideActive
                        ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100 animate-pulse'
                        : 'bg-[#090A0F]/80 border-slate-700 text-slate-500'
                  }`}
                >
                  {isRainbowActive ? 'IMPACT!' : 'SLIDE'}
                </div>
              </div>
            </div>

            {/* RIGHT: Zeztz Charging Right Foot via Chest-to-Leg Energy Stream */}
            <div className="relative flex items-center justify-center w-44 h-44 sm:w-72 sm:h-72 landscape-cutscene-ring-wrap">
              <div
                className="absolute w-44 h-44 sm:w-68 sm:h-68 rounded-full border-2 animate-ult-ring pointer-events-none landscape-cutscene-ring"
                style={{
                  borderColor: isRainbowActive ? '#2DD4BF' : '#EF4444',
                  boxShadow: isRainbowActive
                    ? '0 0 32px rgba(45,212,191,0.75), inset 0 0 22px rgba(239,68,68,0.45)'
                    : '0 0 28px rgba(239,68,68,0.6), inset 0 0 18px rgba(239,68,68,0.35)',
                }}
              />
              <div
                className="absolute w-32 h-32 sm:w-52 sm:h-52 rounded-full border-2 border-teal-400 animate-ult-ring pointer-events-none landscape-cutscene-ring-inner"
                style={{ animationDirection: 'reverse', animationDuration: '0.85s' }}
              />

              <div className="relative z-10 drop-shadow-[0_0_24px_rgba(239,68,68,0.85)] landscape-cutscene-sprite">
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim="SKILL"
                  size={172}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                />
                {/* 3-Stage Pixel Chest-Belt Light + Right-Leg & Boot Ignition Overlay */}
                <ZeztzFootIgnitionCanvas
                  stage={chargeStage}
                  beltStage={beltStage}
                  pressCount={pressCount}
                  isOverVanish={isOverVanish}
                />
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border border-rose-500/80 bg-[#14050B]/92 px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider">
            <span className="text-rose-300">KAMEN RIDER ZEZTZ</span>
            <span className="text-amber-200 hidden sm:inline">
              {isRainbowActive
                ? 'IMPACT DRIVER : RAINBOW RESONANCE 100%'
                : isSlideActive
                  ? 'CAPSEM CHAMBER : SLIDE ENGAGED'
                  : `BELT CHARGE STEP : ${pressCount} / 3`}
            </span>
            <span className="text-teal-300">
              {isRainbowActive
                ? 'DREAM ENERGY MAX!!'
                : isSlideActive
                  ? 'CAPSEM LOCKED'
                  : `CHARGE ${Math.round((pressCount / 3) * 100)}%`}
            </span>
          </div>
        </>
      )}

      {/* ===================================================================
          PHASE 2: NEON_777_COIL (Neon Glow + Official Blazing Pixel "777"!)
         =================================================================== */}
      {phase === 'NEON_777_COIL' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#040104]">
          {/* Top Cinema Bar */}
          <div className="h-11 sm:h-14 bg-black border-b border-rose-500/50 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-xl font-bold tracking-[0.22em] text-rose-300 inline-flex items-center gap-2 drop-shadow-[0_0_12px_rgba(239,68,68,0.85)] pr-20 sm:pr-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
              <span>{isOverVanish ? 'IMPACT · OVER-BANISH!' : 'IMPACT · BANISH!'}</span>
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-teal-300" />
            </span>
          </div>

          {/* Center Night Arena Split-Screen Scene */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#060206]">
            {/* UPPER-LEFT PANEL: Zoomed Zeztz Face + Shoulder Portrait */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#2B0612] via-[#14050C] to-[#08131A]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-65"
                style={{
                  background: `radial-gradient(circle at 26% 32%, ${accentPrimary}77 0%, transparent 72%)`,
                }}
              />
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

            {/* LOWER-RIGHT PANEL: Zeztz Driver Belt + Animated Kicking Foot FX + 777 Emblem */}
            <div
              className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#062E32] via-[#0B0612] to-[#3B0612]"
              style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-70"
                style={{
                  background: `radial-gradient(circle at 75% 70%, ${accentSecondary}66 0%, ${accentPrimary}33 45%, transparent 74%)`,
                }}
              />
              {/* Subtle Pixel "777" Emblem Backdrop Inside Lower-Right Wedge */}
              <div className="absolute right-[4%] top-[30%] flex items-center justify-center opacity-50 pointer-events-none">
                <img
                  src={getZeztzAssetUrl('zeztz_777_trio.png')}
                  alt="777 Critical Strike"
                  className="animate-zeztz-7-lock w-24 sm:w-40 h-auto object-contain pixelated drop-shadow-[0_0_20px_rgba(239,68,68,0.9)]"
                />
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

            {/* DIAGONAL CRIMSON-TEAL SLASH RIBBON (Bottom-Left -> Top-Right) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
              <div className="animate-ult-banner-slam w-full">
                <div
                  className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_40px_rgba(239,68,68,0.88)] overflow-hidden landscape-cutscene-banner-box"
                  style={{
                    background: isOverVanish
                      ? 'linear-gradient(90deg, #991B1B 0%, #EF4444 35%, #2DD4BF 72%, #0F172A 100%)'
                      : 'linear-gradient(90deg, #7F1D1D 0%, #EF4444 45%, #F97316 78%, #2DD4BF 100%)',
                  }}
                >
                  <div className="relative flex flex-col items-center justify-center leading-none">
                    {slashTitle.top && (
                      <span
                        className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-[#FEF08A] landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                        style={{
                          fontFamily: 'var(--font-display)',
                          WebkitTextStroke: '1.5px #090A0F',
                          textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(254,240,138,0.85)',
                        }}
                      >
                        {slashTitle.top}
                      </span>
                    )}
                    <span
                      className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-white landscape-cutscene-slash-main"
                      style={{
                        fontFamily: 'var(--font-display)',
                        WebkitTextStroke: '2px #090A0F',
                        textShadow: '4px 4px 0 #090A0F, 0 0 22px rgba(254,240,138,0.9)',
                      }}
                    >
                      {slashTitle.main}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Cinema Bar */}
          <div className="h-11 sm:h-14 bg-black border-t border-rose-500/50 flex items-center justify-center landscape-cutscene-bar">
            <span
              className="text-sm sm:text-xl font-bold tracking-[0.2em] text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isOverVanish
                ? 'KAMEN RIDER ZEZTZ · OVER-VANISH'
                : 'KAMEN RIDER ZEZTZ · PHYSICAM IMPACT'}
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================
          PHASE 3 & 4: STRIKE (Camera-Tracked Kick-Through -> Land Crouch -> Sequential 7-7-7 "Ze-Ze-Zeztz!")
         =================================================================== */}
      {(phase === 'STRIKE' || phase === 'IMPACT') && (
        <div className="relative z-20 flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1C040A] via-[#090308] to-[#051B1E]">
          {/* Camera-Tracked Stage Viewport */}
          <div className="relative w-full h-full flex items-center justify-center animate-ult-camera-track">
            {/* Diagonal Crimson + Teal Kick Slash Beam Passing Cleanly Through Enemy */}
            <div
              className="absolute w-[160%] h-12 sm:h-20 -rotate-[22deg] opacity-90 pointer-events-none"
              style={{
                background: isOverVanish
                  ? 'linear-gradient(90deg, transparent, #EF4444, #FFFFFF, #2DD4BF, #FEF08A, transparent)'
                  : 'linear-gradient(90deg, transparent, #EF4444, #FB923C, #FFFFFF, #2DD4BF, transparent)',
                boxShadow: `0 0 40px ${accentPrimary}`,
              }}
            />

            {/* Target Monster Model(s) Positioned Left-Center to Receive Kick-Through */}
            <div className="relative z-20 -translate-x-[12vw] sm:-translate-x-[10vw] translate-y-2 flex items-end justify-center gap-2 sm:gap-4">
              {resolvedTargets.map((target, idx) => {
                const isPrimary = idx === 0;
                const monsterSize = isPrimary ? (target.enemyDef?.isBoss ? 172 : 148) : 112;
                return (
                  <div
                    key={`${target.name}-${idx}`}
                    className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-90' : ''}`}
                  >
                    {!strikeHit && (
                      <div
                        className="absolute -inset-3 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-80"
                        style={{ borderColor: accentPrimary, animationDuration: '2.2s' }}
                      />
                    )}

                    {/* Monster Sprite Wrapper (Only the monster sprite shakes once on impact!) */}
                    <div
                      className={`relative landscape-cutscene-monster ${
                        strikeHit ? 'animate-ult-monster-hit' : ''
                      }`}
                    >
                      {target.isRivalRider && target.charDef ? (
                        <PixelSprite
                          character={target.charDef}
                          mode="BATTLE"
                          anim={strikeHit ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                          formMode={target.formMode || 'BASE'}
                          flipX
                        />
                      ) : (
                        <PixelSprite
                          enemy={target.enemyDef}
                          anim={strikeHit ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                        />
                      )}
                    </div>

                    {/* Sequential Glowing "7 7 7" Slashes Outside Shake Container — Steady & Crisp! */}
                    {isPrimary && sevenCount > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                        {[1, 2, 3].map((idx7) => {
                          if (sevenCount < idx7) return null;
                          const offsetClass =
                            idx7 === 1
                              ? '-translate-x-10 sm:-translate-x-16 translate-y-1'
                              : idx7 === 2
                                ? 'translate-x-0 -translate-y-1'
                                : 'translate-x-10 sm:translate-x-16 -translate-y-2';
                          return (
                            <div
                              key={idx7}
                              className={`absolute flex items-center justify-center ${offsetClass} animate-zeztz-seven-slam`}
                            >
                              <svg viewBox="0 0 100 100" className="w-24 h-24 sm:w-36 sm:h-36 opacity-80">
                                {RETICLE_DOTS.map((d) => (
                                  <rect
                                    key={d.id}
                                    x={d.x - 1.5}
                                    y={d.y - 1.5}
                                    width="3"
                                    height="3"
                                    fill={d.id % 2 === 0 ? '#FEF08A' : '#EF4444'}
                                  />
                                ))}
                              </svg>
                              <img
                                src={getZeztzAssetUrl('zeztz_7_single.png')}
                                alt={`Zeztz 7 Mark ${idx7}`}
                                className="absolute w-20 sm:w-28 h-auto object-contain pixelated drop-shadow-[0_0_20px_rgba(239,68,68,0.95)]"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Explosion inside cutscene ONLY when previewed outside battle */}
                    {showExplosionInCutscene && isPrimary && phase === 'IMPACT' && (
                      <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
                        <PixelExplosionEffect
                          accentPrimary={accentPrimary}
                          accentSecondary={accentSecondary}
                          isZeztz
                        />
                      </div>
                    )}

                    <div className="mt-1 px-2 py-0.5 bg-black/80 border border-rose-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap">
                      {target.name}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Zeztz Kicking Cleanly THROUGH Monster -> Staying Landed Past Monster on Far Right */}
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
              <div className="relative animate-zeztz-kick-through landscape-cutscene-sprite">
                {strikePassed && (
                  <div
                    className="absolute -inset-4 rounded-full blur-xl opacity-70 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${accentPrimary}99 0%, transparent 72%)`,
                    }}
                  />
                )}
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim={strikePassed ? 'SKILL' : 'FINISHER'}
                  size={strikePassed ? 172 : 188}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  flipX={strikePassed}
                  className="relative drop-shadow-[0_0_28px_rgba(239,68,68,0.95)]"
                />
                {/* Rainbow / Crimson Glowing Chest Belt Core on Model During Kick & Landing */}
                <div
                  className="absolute pointer-events-none rounded-full animate-zeztz-rainbow-run"
                  style={{
                    width: strikePassed ? '16px' : '18px',
                    height: strikePassed ? '16px' : '18px',
                    left: strikePassed ? '54%' : '58%',
                    top: strikePassed ? '51%' : '41%',
                    transform: 'translate(-50%, -50%)',
                    backgroundImage: RAINBOW_BELT_GRADIENT,
                    boxShadow: '0 0 14px rgba(45,212,191,0.95), 0 0 22px rgba(255,255,255,0.85)',
                    opacity: 0.9,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Sequential "ZE!" -> "ZE!" -> "ZEZTZ!!" Audio-Synced Popups */}
          {sevenCount >= 1 && (
            <div className="absolute top-[16%] left-[44%] sm:left-[50%] z-30 pointer-events-none animate-ult-hit-pop">
              <div
                className="px-3 sm:px-5 py-1 bg-gradient-to-r from-rose-600 to-red-700 border-2 border-[#FEF08A] font-black italic text-lg sm:text-3xl text-white tracking-wider shadow-[4px_4px_0_#090A0F] landscape-cutscene-pop"
                style={{ fontFamily: 'var(--font-display)', textShadow: '2px 2px 0 #090A0F' }}
              >
                ZE!
              </div>
            </div>
          )}
          {sevenCount >= 2 && (
            <div className="absolute top-[28%] left-[58%] sm:left-[63%] z-30 pointer-events-none animate-ult-hit-pop">
              <div
                className="px-3 sm:px-5 py-1 bg-gradient-to-r from-orange-500 to-rose-600 border-2 border-white font-black italic text-lg sm:text-3xl text-white tracking-wider shadow-[4px_4px_0_#090A0F] landscape-cutscene-pop"
                style={{ fontFamily: 'var(--font-display)', textShadow: '2px 2px 0 #090A0F' }}
              >
                ZE!
              </div>
            </div>
          )}
          {sevenCount >= 3 && (
            <div className="absolute top-[14%] right-[8%] sm:right-[14%] z-30 pointer-events-none animate-ult-hit-pop">
              <div
                className="px-3.5 sm:px-6 py-1 sm:py-1.5 bg-gradient-to-r from-red-600 via-amber-400 to-teal-500 border-2 border-white font-black italic text-xl sm:text-4xl text-white tracking-wider shadow-[4px_4px_0_#090A0F] landscape-cutscene-pop"
                style={{ fontFamily: 'var(--font-display)', textShadow: '2px 2px 0 #090A0F' }}
              >
                {isOverVanish ? 'OVER-ZEZTZ!!' : 'ZEZTZ!!'}
              </div>
            </div>
          )}

          {showExplosionInCutscene && phase === 'IMPACT' && (
            <div
              className="absolute inset-0 z-40 pointer-events-none animate-arena-flash"
              style={{
                background:
                  'radial-gradient(circle at 72% 62%, rgba(255,255,255,0.68) 0%, rgba(239,68,68,0.45) 45%, rgba(45,212,191,0.22) 100%)',
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

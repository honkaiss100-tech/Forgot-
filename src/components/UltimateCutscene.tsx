import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { CharacterDefinition, RiderFormMode } from '../types/game';
import { MUTEKI_ASSETS } from '../utils/mutekiUnlock';
import { CutsceneTrackController, getExAidFinisherAudioUrl, soundFx } from '../utils/soundFx';
import {
  FALLBACK_CUTSCENE_ENEMY,
  PixelExplosionEffect,
  RiderCinemaPanelCanvas,
  UltimateTargetEnemy,
} from './CutsceneEffects';
import { PixelSprite } from './PixelSprite';
import { BuildUltimateCutscene } from './BuildUltimateCutscene';
import { DecadeUltimateCutscene, getDecadeUltimateDurationMs } from './DecadeUltimateCutscene';
import { AgitoUltimateCutscene, getAgitoUltimateDurationMs } from './AgitoUltimateCutscene';
import { BladeUltimateCutscene, getBladeUltimateDurationMs } from './BladeUltimateCutscene';
import { getHibikiUltimateDurationMs, HibikiUltimateCutscene } from './HibikiUltimateCutscene';
import { getKabutoUltimateDurationMs, KabutoUltimateCutscene } from './KabutoUltimateCutscene';
import { DenOUltimateCutscene, getDenOUltimateDurationMs } from './DenOUltimateCutscene';
import { getKivaUltimateDurationMs, KivaUltimateCutscene } from './KivaUltimateCutscene';
import { FaizUltimateCutscene, getFaizUltimateDurationMs } from './FaizUltimateCutscene';
import { getKuugaUltimateDurationMs, KuugaUltimateCutscene } from './KuugaUltimateCutscene';
import { getRyukiUltimateDurationMs, RyukiUltimateCutscene } from './RyukiUltimateCutscene';
import { OooUltimateCutscene } from './OooUltimateCutscene';
import { ZeztzUltimateCutscene } from './ZeztzUltimateCutscene';
import { getWizardUltimateDurationMs, WizardUltimateCutscene } from './WizardUltimateCutscene';
import { FourzeUltimateCutscene, getFourzeUltimateDurationMs } from './FourzeUltimateCutscene';
import { GaimUltimateCutscene, getGaimUltimateDurationMs } from './GaimUltimateCutscene';
import { getZioUltimateDurationMs, ZioUltimateCutscene } from './ZioUltimateCutscene';
import { getGhostUltimateDurationMs, GhostUltimateCutscene } from './GhostUltimateCutscene';
import { DriveUltimateCutscene, getDriveUltimateDurationMs } from './DriveUltimateCutscene';

export type UltimatePhase = 'CHARGE' | 'CUTIN' | 'STRIKE' | 'IMPACT';

export interface UltimateCutsceneProps {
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

const CINEMATIC_ULTIMATE_IDS = new Set<string>(['PR-001', 'PR-002', 'PR-003', 'PR-004', 'PR-006', 'PR-007', 'PR-008', 'PR-009', 'PR-010', 'PR-012', 'PR-013', 'PR-014', 'PR-015', 'PR-017', 'PR-018', 'PR-020', 'PR-020M', 'PR-L01', 'PR-019', 'PR-005', 'PR-011']);

export function hasCinematicUltimate(charId?: string): boolean {
  return Boolean(charId && CINEMATIC_ULTIMATE_IDS.has(charId));
}

export function getUltimateCutsceneDurationMs(
  charId?: string,
  speedMultiplier = 1,
  formMode: RiderFormMode = 'BASE'
): number {
  if (!hasCinematicUltimate(charId)) return 0;
  if (charId === 'PR-001') {
    return getKuugaUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-002') {
    return getAgitoUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-004') {
    return getHibikiUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-006') {
    return getBladeUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-009') {
    return getKabutoUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-010') {
    return getFourzeUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-012') {
    return getGaimUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-003') {
    return getZioUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-018') {
    return getGhostUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-008') {
    return getDriveUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-014') {
    return getDenOUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-007') {
    return getKivaUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-013') {
    return getFaizUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-015') {
    return getRyukiUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-017') {
    return getWizardUltimateDurationMs(speedMultiplier);
  }
  if (charId === 'PR-L01') {
    const zScale = speedMultiplier >= 2 ? 1 / 1.48 : 1;
    const baseMs = formMode === 'FINAL' ? 15760 : 12960;
    return Math.round(baseMs * zScale);
  }
  if (charId === 'PR-019') {
    if (formMode === 'FINAL') {
      const gScale = speedMultiplier >= 2 ? 0.62 : 1;
      return Math.round(4450 * gScale);
    }
    const bScale = speedMultiplier >= 2 ? 1 / 1.48 : 1;
    return Math.round(17200 * bScale);
  }
  if (charId === 'PR-005') {
    const oScale = speedMultiplier >= 2 ? 0.62 : 1;
    return Math.round(5400 * oScale);
  }
  if (charId === 'PR-011') {
    return getDecadeUltimateDurationMs(speedMultiplier);
  }
  const isMuteki = charId === 'PR-020M' || (charId === 'PR-020' && formMode === 'FINAL');
  if (!isMuteki && charId === 'PR-020') {
    const eScale = speedMultiplier >= 2 ? 1 / 1.48 : 1;
    return Math.round(13450 * eScale);
  }
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  return Math.round(2150 * scale);
}

const PIXEL_PARTICLES = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  leftPct: (idx * 17 + 7) % 94 + 3,
  delayMs: (idx * 110) % 1200,
  sizePx: idx % 3 === 0 ? 8 : 5,
  color: idx % 2 === 0 ? '#F472B6' : '#22D3EE',
  mutekiColor: ['#FDE047', '#EC4899', '#38BDF8', '#4ADE80', '#A855F7'][idx % 5],
}));

const HIT_POPUPS_BASE = [
  { id: 'hit-1', text: 'HIT!', top: '28%', left: '54%', delay: 0, bg: 'from-pink-500 to-rose-600', border: '#FDE047' },
  { id: 'hit-2', text: 'HIT!', top: '46%', left: '68%', delay: 110, bg: 'from-cyan-400 to-blue-600', border: '#FFFFFF' },
  { id: 'hit-3', text: 'CRITICAL!', top: '38%', left: '42%', delay: 200, bg: 'from-yellow-400 via-pink-500 to-fuchsia-600', border: '#FFFFFF' },
  { id: 'hit-4', text: 'HIT!!', top: '60%', left: '58%', delay: 280, bg: 'from-emerald-400 to-teal-600', border: '#FDE047' },
];

const HIT_POPUPS_MUTEKI = [
  { id: 'mhit-1', text: 'HIT! x999', top: '22%', left: '52%', delay: 0, bg: 'from-amber-400 via-yellow-500 to-orange-500', border: '#FFFFFF' },
  { id: 'mhit-2', text: '0 DMG · MUTEKI!', top: '44%', left: '14%', delay: 90, bg: 'from-cyan-400 via-sky-500 to-indigo-600', border: '#FDE047' },
  { id: 'mhit-3', text: 'HYPER CRITICAL!', top: '38%', left: '44%', delay: 180, bg: 'from-pink-500 via-amber-400 to-emerald-400', border: '#FFFFFF' },
  { id: 'mhit-4', text: 'K.O. / CLEAR!', top: '62%', left: '56%', delay: 280, bg: 'from-emerald-400 via-cyan-500 to-violet-600', border: '#FDE047' },
];

export const UltimateCutscene: React.FC<UltimateCutsceneProps> = (props) => {
  if (props.character.id === 'PR-001') {
    return <KuugaUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-002') {
    return <AgitoUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-004') {
    return <HibikiUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-006') {
    return <BladeUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-009') {
    return <KabutoUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-010') {
    return <FourzeUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-012') {
    return <GaimUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-003') {
    return <ZioUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-018') {
    return <GhostUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-008') {
    return <DriveUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-014') {
    return <DenOUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-007') {
    return <KivaUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-013') {
    return <FaizUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-015') {
    return <RyukiUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-017') {
    return <WizardUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-L01') {
    return <ZeztzUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-019') {
    return <BuildUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-005') {
    return <OooUltimateCutscene {...props} />;
  }
  if (props.character.id === 'PR-011') {
    return <DecadeUltimateCutscene {...props} />;
  }
  return <ExAidUltimateCutscene {...props} />;
};

const ExAidUltimateCutscene: React.FC<UltimateCutsceneProps> = ({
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
  const [phase, setPhase] = useState<UltimatePhase>('CHARGE');
  const [chargeSubPhase, setChargeSubPhase] = useState<'GASHAT' | 'KIMEWAZA' | 'MIGHTY'>('GASHAT');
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
    () => (targetEnemies && targetEnemies.length > 0 ? targetEnemies.slice(0, 3) : [FALLBACK_CUTSCENE_ENEMY]),
    [targetEnemies]
  );

  const isMuteki = character.id === 'PR-020M' || (character.id === 'PR-020' && formMode === 'FINAL');
  const hasBaseExAidAudio = character.id === 'PR-020' && !isMuteki;
  const playbackRate = hasBaseExAidAudio && speedMultiplier >= 2 ? 1.48 : 1;
  const scale = hasBaseExAidAudio
    ? speedMultiplier >= 2
      ? 1 / 1.48
      : 1
    : speedMultiplier >= 2
      ? 0.62
      : 1;

  const isFinal = isMuteki || formMode === 'FINAL';
  const accentPrimary = isMuteki ? '#FACC15' : isFinal ? '#FACC15' : '#EC4899';
  const accentSecondary = isMuteki ? '#EC4899' : isFinal ? '#F97316' : '#22D3EE';
  const hitPopups = isMuteki ? HIT_POPUPS_MUTEKI : HIT_POPUPS_BASE;

  const bannerTitle = useMemo(() => {
    const upper = skillName.toUpperCase();
    return upper.endsWith('!') ? upper : `${upper}!`;
  }, [skillName]);

  const slashTitle = useMemo(() => {
    const raw =
      hasBaseExAidAudio && chargeSubPhase === 'KIMEWAZA'
        ? 'KIMEWAZA STAGE SELECT!'
        : bannerTitle;
    const words = raw.trim().split(/\s+/);
    if (words.length >= 2) {
      return {
        top: words[0],
        main: isMuteki && !words.slice(1).join(' ').endsWith('!!!')
          ? `${words.slice(1).join(' ').replace(/!+$/, '')}!!!`
          : words.slice(1).join(' '),
      };
    }
    return { top: '', main: raw };
  }, [bannerTitle, chargeSubPhase, hasBaseExAidAudio, isMuteki]);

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
    fadeOutAndReleaseAudio(keepExplosionTail ? Math.round(2400 * scale) : 320);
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
    setPhase('CHARGE');
    setChargeSubPhase('GASHAT');
    setStrikeHit(false);
    setStrikePassed(false);

    const timers: number[] = [];

    if (hasBaseExAidAudio) {
      // Play authentic Kamen Rider Ex-Aid Mighty Critical Strike audio clip (16.75s)
      if (allowAudio) {
        trackRef.current = soundFx.playCutsceneTrack(
          'exaid-cutscene',
          getExAidFinisherAudioUrl(),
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

      // Sync phases directly to track time (ms):
      // 0.0s Gashun! Gashatto! -> 4.0s Kimewaza! -> 7.5s Mighty Critical Strike!
      // -> 11.4s Kaishin no Ippatsu (Rider Kick Launch) -> 11.72s Kick Through Hit -> 12.15s Landed Past Monster
      // -> 13.45s Explosion Peak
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

        if (cueStep < 1 && trackMs >= 4000) {
          cueStep = 1;
          setChargeSubPhase('KIMEWAZA');
          setPhase('CUTIN');
        }
        if (cueStep < 2 && trackMs >= 7500) {
          cueStep = 2;
          setChargeSubPhase('MIGHTY');
        }
        if (cueStep < 3 && trackMs >= 11400) {
          cueStep = 3;
          setStrikeHit(false);
          setStrikePassed(false);
          setPhase('STRIKE');
        }
        if (cueStep < 4 && trackMs >= 11720) {
          cueStep = 4;
          setStrikeHit(true);
          if (allowAudio && !audioMutedRef.current && !audioPlayingRef.current) {
            soundFx.cutsceneCue('hit');
          }
        }
        if (cueStep < 5 && trackMs >= 12150) {
          cueStep = 5;
          setStrikePassed(true);
        }

        if (showExplosionInCutscene) {
          if (cueStep < 6 && trackMs >= 13450) {
            cueStep = 6;
            setStrikeHit(true);
            setStrikePassed(true);
            setPhase('IMPACT');
          }
          if (cueStep < 7 && trackMs >= 15000) {
            cueStep = 7;
            fadeOutAndReleaseAudio(Math.round(1150 * scale));
          }
          if (trackMs >= 16150) {
            finishOnce(false);
            return;
          }
        } else if (trackMs >= 13450) {
          finishOnce(true);
          return;
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        fadeOutAndReleaseAudio(260);
      };
    }

    const playCue = (fn: () => void) => {
      if (allowAudio && !audioMutedRef.current && soundFx.getEffectiveVolume('ultimate') > 0.001) {
        fn();
      }
    };

    playCue(() => soundFx.ultimate());
    const cutinMs = isMuteki ? 620 : 540;
    const strikeMs = isMuteki ? 1420 : 1220;
    const hitMs = strikeMs + 340;
    const passMs = strikeMs + 700;
    const detonateMs = isMuteki ? 2150 : 1950;
    const doneMs = isMuteki ? 2850 : 2550;

    timers.push(
      window.setTimeout(() => {
        setPhase('CUTIN');
        playCue(() => soundFx.cutsceneCue('sparkle'));
      }, Math.round(cutinMs * scale)),
      window.setTimeout(() => {
        setStrikeHit(false);
        setStrikePassed(false);
        setPhase('STRIKE');
        playCue(() => soundFx.cutsceneCue('hit'));
      }, Math.round(strikeMs * scale)),
      window.setTimeout(() => {
        setStrikeHit(true);
        if (!completedRef.current) playCue(() => soundFx.cutsceneCue('hit'));
      }, Math.round(hitMs * scale)),
      window.setTimeout(() => {
        setStrikePassed(true);
      }, Math.round(passMs * scale))
    );

    if (showExplosionInCutscene) {
      timers.push(
        window.setTimeout(() => {
          setStrikeHit(true);
          setStrikePassed(true);
          setPhase('IMPACT');
          playCue(() => soundFx.ultimate());
        }, Math.round(detonateMs * scale)),
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(doneMs * scale))
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          finishOnce(false);
        }, Math.round(detonateMs * scale))
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      fadeOutAndReleaseAudio(260);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character.id, formMode, scale, showExplosionInCutscene, allowAudio]);

  return (
    <div
      role="dialog"
      aria-label={`${character.title} Ultimate Finisher`}
      className={`fixed inset-0 z-[80] overflow-hidden select-none flex flex-col justify-between ${
        isMuteki ? 'bg-[#120B03]' : 'bg-[#070512]'
      } ${phase === 'STRIKE' || phase === 'IMPACT' ? 'animate-arena-shake' : ''}`}
    >
      {/* Background: Star-Prism Cyber Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: isMuteki
            ? 'linear-gradient(to right, rgba(250,204,21,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(236,72,153,0.16) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(236,72,153,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.1) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* 3D Perspective Neon Horizon Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none opacity-60"
        style={{
          backgroundImage: `linear-gradient(to right, ${accentPrimary}44 1px, transparent 1px), linear-gradient(to bottom, ${accentPrimary}44 1px, transparent 1px)`,
          backgroundSize: '40px 24px',
          transform: 'perspective(380px) rotateX(62deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* Rising Pixel Sparks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {PIXEL_PARTICLES.map((p) => {
          const col = isMuteki ? p.mutekiColor : p.color;
          return (
            <span
              key={p.id}
              className="absolute bottom-6 animate-ult-particle"
              style={{
                left: `${p.leftPct}%`,
                width: `${p.sizePx}px`,
                height: `${p.sizePx}px`,
                backgroundColor: col,
                animationDelay: `${p.delayMs}ms`,
                boxShadow: `0 0 10px ${col}`,
              }}
            />
          );
        })}
      </div>

      {/* Top Audio Mute & Skip Controls */}
      <div className="absolute top-2.5 right-3 z-50 flex items-center gap-2">
        {allowAudio && hasBaseExAidAudio && (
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
            className="inline-flex items-center justify-center p-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-cyan-400/70 text-cyan-200 cursor-pointer transition-colors"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={() => finishOnce(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B0C14]/90 hover:bg-[#191D30] border border-amber-300/80 text-amber-100 text-xs font-mono font-bold cursor-pointer transition-colors"
        >
          <span>SKIP</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* PHASE 1: CHARGE */}
      {phase === 'CHARGE' && (
        <>
          <div
            className={`relative z-20 mx-3 sm:mx-8 mt-2.5 sm:mt-4 border px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider ${
              isMuteki
                ? 'border-amber-400 bg-[#1B1204]/90'
                : 'border-pink-500/80 bg-[#0C081B]/90'
            }`}
          >
            <span className={isMuteki ? 'text-amber-300' : 'text-pink-300'}>
              {isMuteki ? 'NO CONTINUES! · LEVEL MAX EXCEED' : isFinal ? 'LEVEL MUTEKI' : 'LEVEL MAX'}
            </span>
            <span className="text-white hidden sm:inline">
              {isMuteki ? 'HYPER MUTEKI GAMER' : isFinal ? 'HYPER MUTEKI EX' : 'HYPER ACTION X'}
            </span>
            <span className="text-cyan-300 pr-24 sm:pr-24">
              {isMuteki ? 'INVINCIBLE READY' : 'CRITICAL READY'}
            </span>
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
                  borderColor: isMuteki ? '#38BDF8' : accentSecondary,
                  animationDirection: 'reverse',
                  animationDuration: '0.9s',
                  boxShadow: `0 0 22px ${isMuteki ? '#38BDF8' : accentSecondary}88`,
                }}
              />
              {isMuteki && (
                <div
                  className="absolute w-32 h-32 sm:w-44 sm:h-44 rounded-full border-2 border-dashed border-pink-400 animate-ult-ring pointer-events-none"
                  style={{ animationDuration: '0.7s' }}
                />
              )}
              <div
                className="absolute w-40 h-40 rounded-full blur-2xl opacity-60 pointer-events-none"
                style={{ backgroundColor: accentPrimary }}
              />
              <div className="relative z-10 drop-shadow-[0_0_24px_rgba(250,204,21,0.9)] landscape-cutscene-sprite">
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

            <div className="absolute bottom-2 sm:bottom-4 left-4 sm:left-10 z-30">
              <div
                className="text-base sm:text-2xl font-bold tracking-wide drop-shadow-[0_2px_0_#000]"
                style={{ fontFamily: 'var(--font-display)', color: isMuteki ? '#FDE047' : '#F9A8D4' }}
              >
                {isMuteki ? 'MUTEKI STAR // EX-AID' : `PLAYER 01 // ${character.name.toUpperCase()}`}
              </div>
              <div className="text-[11px] sm:text-sm font-mono font-bold text-cyan-300 tracking-wider flex items-center gap-1.5">
                {isMuteki && <Shield className="w-3.5 h-3.5 text-amber-300" />}
                <span>
                  {isMuteki
                    ? 'HYPER CRITICAL PREP - INVINCIBLE!'
                    : isFinal
                      ? 'HYPER MUTEKI - CHARGE'
                      : 'GASHAT INSERT! - KIMEWAZA READY'}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`relative z-20 mx-3 sm:mx-8 mb-2.5 sm:mb-4 border px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between text-[10px] sm:text-xs font-mono font-bold tracking-wider ${
              isMuteki
                ? 'border-amber-400 bg-[#1B1204]/90'
                : 'border-pink-500/80 bg-[#0C081B]/90'
            }`}
          >
            <span className={isMuteki ? 'text-amber-300' : 'text-pink-300'}>
              {character.name.toUpperCase()}
            </span>
            <span className="text-white hidden sm:inline">
              {isMuteki ? 'PAUSE IMMUNITY : ACTIVE (0 DMG)' : 'FINISHER SYSTEM : ONLINE'}
            </span>
            <span className="text-cyan-300">{isMuteki ? 'GOLDEN STAR' : '8-BIT POWER'}</span>
          </div>
        </>
      )}

      {/* PHASE 2: CUTIN (HSR / 7K Series Cut-in!) */}
      {phase === 'CUTIN' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col justify-between bg-[#05040A]">
          <div
            className={`h-11 sm:h-16 bg-black border-b flex items-center justify-center landscape-cutscene-bar ${
              isMuteki ? 'border-amber-400/60' : 'border-pink-500/40'
            }`}
          >
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 drop-shadow-[0_0_12px_rgba(250,204,21,0.8)] inline-flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isMuteki ? (
                <>
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
                  <span>HYPER MUTEKI EX-AID</span>
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400" />
                </>
              ) : hasBaseExAidAudio ? (
                chargeSubPhase === 'MIGHTY' ? 'KIMEWAZA · CRITICAL STRIKE!' : 'KIMEWAZA!!'
              ) : (
                'PART 18'
              )}
            </span>
          </div>

          {/* Center Cut-In Stage: Full-Bleed Diagonal Tokusatsu Split (Matches Ex-Aid & Hyper Muteki Cut-In Refs) */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
            {isMuteki ? (
              <>
                {/* UPPER-RIGHT PANEL: Zoomed Hyper Muteki Face + Rainbow Visor Glow */}
                <div
                  className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#451A03] via-[#B45309]/85 to-[#FACC15]/50"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 78%, 0 22%)' }}
                >
                  <img
                    src={MUTEKI_ASSETS.cutinPosterImage}
                    alt="Hyper Muteki Burst"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-35 mix-blend-screen"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none opacity-65"
                    style={{
                      background:
                        'radial-gradient(circle at 74% 34%, rgba(254,240,138,0.85) 0%, rgba(250,204,21,0.35) 38%, transparent 72%)',
                    }}
                  />
                  <div className="absolute right-[3%] sm:right-[7%] top-[2%] w-[56vw] sm:w-[440px] max-w-[460px] h-[64%] sm:h-[70%] animate-ult-portrait landscape-cutscene-face-panel">
                    <RiderCinemaPanelCanvas
                      character={character}
                      formMode={formMode}
                      customImageUrl={customImageUrl}
                      variant="FACE"
                      accentPrimary={accentPrimary}
                      accentSecondary={accentSecondary}
                      isMuteki
                      flipLayout
                    />
                  </div>
                </div>

                {/* LOWER-LEFT PANEL: Muteki Belt + Glowing 3x3 Rainbow Critical-Sparking Foot */}
                <div
                  className="absolute inset-0 overflow-hidden bg-gradient-to-tr from-[#17092B] via-[#3B0764] to-[#92400E]/75"
                  style={{ clipPath: 'polygon(0 22%, 100% 78%, 100% 100%, 0 100%)' }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none opacity-65"
                    style={{
                      background:
                        'radial-gradient(circle at 26% 74%, rgba(254,240,138,0.8) 0%, rgba(236,72,153,0.35) 40%, transparent 72%)',
                    }}
                  />
                  <div className="absolute left-[2%] sm:left-[5%] bottom-[2%] w-[72vw] sm:w-[540px] max-w-[560px] h-[62%] sm:h-[68%] landscape-cutscene-beltfoot-panel">
                    <RiderCinemaPanelCanvas
                      character={character}
                      formMode={formMode}
                      customImageUrl={customImageUrl}
                      variant="BELT_FOOT"
                      accentPrimary={accentPrimary}
                      accentSecondary={accentSecondary}
                      isMuteki
                      flipLayout
                    />
                  </div>
                </div>

                {/* DIAGONAL STAR-STUDDED MUTEKI RIBBON (Top-Left -> Bottom-Right) */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none rotate-[15deg]">
                  <div className="animate-ult-banner-slam w-full">
                    <div
                      className="relative py-2 sm:py-3.5 border-y-4 border-[#FEF08A] shadow-[0_0_42px_rgba(250,204,21,0.95)] overflow-hidden landscape-cutscene-banner-box"
                      style={{
                        background:
                          'linear-gradient(90deg, #991B1B 0%, #9333EA 24%, #FACC15 48%, #14B8A6 72%, #4338CA 100%)',
                      }}
                    >
                      {/* Pixel Star Pattern Across Ribbon */}
                      <div
                        className="absolute inset-0 opacity-45 pointer-events-none"
                        style={{
                          backgroundImage:
                            'radial-gradient(#FEF08A 2.5px, transparent 2.5px), radial-gradient(#FFFFFF 2px, transparent 2px)',
                          backgroundSize: '26px 26px',
                          backgroundPosition: '0 0, 13px 13px',
                        }}
                      />
                      <div className="relative flex flex-col items-center justify-center leading-none">
                        {slashTitle.top && (
                          <span
                            className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-white landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                            style={{
                              fontFamily: 'var(--font-display)',
                              WebkitTextStroke: '1.5px #090A0F',
                              textShadow: '3px 3px 0 #090A0F, 0 0 18px rgba(254,240,138,0.95)',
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
                            textShadow: '4px 4px 0 #090A0F, 0 0 24px rgba(250,204,21,0.95)',
                          }}
                        >
                          {slashTitle.main}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* UPPER-LEFT PANEL: Zoomed Rider Face + Bust Portrait */}
                <div
                  className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#2E0B42] via-[#1C123B] to-[#0F172A]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)' }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none opacity-65"
                    style={{
                      background: `radial-gradient(circle at 26% 32%, ${accentPrimary}77 0%, transparent 70%)`,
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

                {/* LOWER-RIGHT PANEL: Rider Belt + Animated Kicking Foot FX */}
                <div
                  className="absolute inset-0 overflow-hidden bg-gradient-to-tl from-[#064E63] via-[#0B1F3A] to-[#2B0C3E]"
                  style={{ clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)' }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none opacity-70"
                    style={{
                      background: `radial-gradient(circle at 75% 70%, ${accentSecondary}77 0%, ${accentPrimary}33 45%, transparent 74%)`,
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
                  </div>
                </div>

                {/* DIAGONAL KIMEWAZA RAINBOW SLASH RIBBON (Bottom-Left -> Top-Right) */}
                <div
                  key={hasBaseExAidAudio ? chargeSubPhase : 'base-banner'}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]"
                >
                  <div className="animate-ult-banner-slam w-full">
                    <div
                      className="relative py-2 sm:py-3.5 border-y-4 border-white shadow-[0_0_40px_rgba(34,211,238,0.85)] overflow-hidden landscape-cutscene-banner-box"
                      style={{
                        background: isFinal
                          ? 'linear-gradient(90deg, #F59E0B 0%, #FACC15 35%, #22D3EE 70%, #EC4899 100%)'
                          : 'linear-gradient(90deg, #DB2777 0%, #FACC15 36%, #4ADE80 68%, #06B6D4 100%)',
                      }}
                    >
                      <div className="relative flex flex-col items-center justify-center leading-none">
                        {slashTitle.top && (
                          <span
                            className="text-xl sm:text-3xl md:text-4xl font-black italic tracking-wider text-[#FF1E8A] landscape-cutscene-slash-top -mb-1 sm:-mb-1.5"
                            style={{
                              fontFamily: 'var(--font-display)',
                              WebkitTextStroke: '1.5px #FFFFFF',
                              textShadow: '3px 3px 0 #090A0F, 0 0 16px rgba(255,255,255,0.85)',
                            }}
                          >
                            {slashTitle.top}
                          </span>
                        )}
                        <span
                          className="text-2xl sm:text-4xl md:text-6xl font-black italic tracking-wide text-[#FF1E8A] landscape-cutscene-slash-main"
                          style={{
                            fontFamily: 'var(--font-display)',
                            WebkitTextStroke: '2px #FFFFFF',
                            textShadow: '4px 4px 0 #090A0F, 0 0 22px rgba(255,255,255,0.9)',
                          }}
                        >
                          {slashTitle.main}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div
            className={`h-11 sm:h-16 bg-black border-t flex items-center justify-center landscape-cutscene-bar ${
              isMuteki ? 'border-amber-400/60' : 'border-pink-500/40'
            }`}
          >
            <span
              className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isMuteki ? 'KAMEN RIDER EX-AID · HYPER MUTEKI' : `KAMEN RIDER ${character.name.toUpperCase()}`}
            </span>
          </div>
        </div>
      )}

      {/* PHASE 3 & 4: STRIKE & IMPACT (Camera Tracks Rider Kicking Cleanly Through Monster -> Battle Explosion) */}
      {(phase === 'STRIKE' || phase === 'IMPACT') && (
        <div
          className={`relative z-20 flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
            isMuteki
              ? 'bg-gradient-to-br from-[#2B1702] via-[#1B0726] to-[#061E2B]'
              : 'bg-gradient-to-br from-[#190826] via-[#0B0617] to-[#081C24]'
          }`}
        >
          {/* Camera-Tracked Stage Viewport Following Rider Kick-Through */}
          <div className="relative w-full h-full flex items-center justify-center animate-ult-camera-track">
            {/* Diagonal Rainbow Meteor Kick Beam Trail Passing Cleanly Through Enemy */}
            <div
              className="absolute w-[160%] h-14 sm:h-22 -rotate-[26deg] opacity-90 pointer-events-none"
              style={{
                background: isMuteki
                  ? 'linear-gradient(90deg, transparent, #FDE047, #FFFFFF, #EC4899, #4ADE80, #38BDF8, transparent)'
                  : isFinal
                    ? 'linear-gradient(90deg, transparent, #FACC15, #FFFFFF, #F97316, transparent)'
                    : 'linear-gradient(90deg, transparent, #EC4899, #FFFFFF, #4ADE80, #22D3EE, transparent)',
                boxShadow: `0 0 42px ${accentPrimary}`,
              }}
            />

            {/* Target Monster Model(s) Positioned Center-Left to Receive Kick-Through */}
            <div className="relative z-20 -translate-x-[12vw] sm:-translate-x-[10vw] translate-y-2 flex items-end justify-center gap-2 sm:gap-4">
              {resolvedTargets.map((target, idx) => {
                const isPrimary = idx === 0;
                const isStruck = strikeHit || phase === 'IMPACT';
                const monsterSize = isPrimary ? (target.enemyDef?.isBoss ? 172 : 148) : 112;
                return (
                  <div
                    key={`${target.name}-${idx}`}
                    className={`relative flex flex-col items-center ${!isPrimary ? 'hidden sm:flex opacity-90' : ''}`}
                  >
                    {/* Target Lock Ring Before Impact */}
                    {!isStruck && (
                      <div
                        className="absolute -inset-3 rounded-full border-2 border-dashed animate-spin pointer-events-none opacity-80"
                        style={{ borderColor: accentPrimary, animationDuration: '2.2s' }}
                      />
                    )}

                    {/* Monster Sprite */}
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
                          enemy={target.enemyDef}
                          anim={isStruck ? 'DAMAGE' : 'IDLE'}
                          size={monsterSize}
                        />
                      )}
                    </div>

                    {/* Post-Hit Explosion Inside Cutscene ONLY When Previewed Outside Battle */}
                    {showExplosionInCutscene && isPrimary && phase === 'IMPACT' && (
                      <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
                        <PixelExplosionEffect
                          accentPrimary={accentPrimary}
                          accentSecondary={accentSecondary}
                          isMuteki={isMuteki}
                        />
                      </div>
                    )}

                    {/* Enemy Nameplate */}
                    <div className="mt-1 px-2 py-0.5 bg-black/80 border border-rose-500/60 text-[9px] sm:text-[10px] font-mono font-bold text-rose-200 whitespace-nowrap">
                      {target.name}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Diving Rider Kicking Cleanly Through Monster -> Landed Past Target on Right */}
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
              <div className="animate-ult-kick-dive landscape-cutscene-sprite">
                <PixelSprite
                  character={character}
                  mode="BATTLE"
                  anim={strikePassed ? 'SKILL' : 'FINISHER'}
                  size={182}
                  formMode={formMode}
                  customImageUrl={customImageUrl}
                  flipX={strikePassed}
                  className="drop-shadow-[0_0_26px_rgba(236,72,153,0.85)]"
                />
              </div>
            </div>

            <div
              className="absolute w-36 h-36 sm:w-52 sm:h-52 border-4 rotate-45 animate-shockwave pointer-events-none"
              style={{
                borderColor: accentPrimary,
                boxShadow: `0 0 36px ${accentPrimary}`,
              }}
            />
            <div
              className="absolute w-24 h-24 sm:w-36 sm:h-36 border-4 rotate-12 animate-shockwave pointer-events-none"
              style={{
                borderColor: isMuteki ? '#EC4899' : '#4ADE80',
                animationDelay: '100ms',
                boxShadow: `0 0 30px ${isMuteki ? '#EC4899' : '#4ADE80'}`,
              }}
            />
          </div>

          {hitPopups.map((pop) => (
            <div
              key={pop.id}
              className="absolute z-30 pointer-events-none animate-ult-hit-pop"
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

          {phase === 'IMPACT' && (
            <div
              className="absolute inset-0 z-40 pointer-events-none animate-arena-flash"
              style={{
                background: isMuteki
                  ? 'radial-gradient(circle at 72% 62%, rgba(255,255,255,0.68) 0%, rgba(250,204,21,0.45) 38%, rgba(236,72,153,0.28) 68%, rgba(56,189,248,0.18) 100%)'
                  : 'radial-gradient(circle at 72% 62%, rgba(255,255,255,0.62) 0%, rgba(236,72,153,0.42) 44%, rgba(34,211,238,0.22) 100%)',
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

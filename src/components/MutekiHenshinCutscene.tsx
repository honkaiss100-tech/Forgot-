import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, MousePointerClick, Play, Shield, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { MUTEKI_ASSETS } from '../utils/mutekiUnlock';
import { soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';

interface MutekiHenshinCutsceneProps {
  alreadyUnlocked: boolean;
  soundEnabled: boolean;
  onComplete: () => void;
  onCancel?: () => void;
}

type HenshinStage =
  | 'TWO_GASHATS'
  | 'MAX_LV99'
  | 'DOCKING'
  | 'QTE_LEVER'
  | 'LEVER_BURST'
  | 'LEVEL_MAX'
  | 'REVEAL';

const SEQUENCE_STEPS: { id: string; num: string; label: string }[] = [
  { id: 'TWO_GASHATS', num: '01', label: 'TWO GASHATS' },
  { id: 'MAX_LV99', num: '02', label: 'MAXIMUM LV.99' },
  { id: 'DOCKING', num: '03', label: 'DOCKING' },
  { id: 'LEVER_BURST', num: '04', label: 'LEVER OPEN' },
  { id: 'LEVEL_MAX', num: '05', label: 'LEVEL MAX' },
];

function getStepIndex(stage: HenshinStage): number {
  if (stage === 'TWO_GASHATS') return 0;
  if (stage === 'MAX_LV99') return 1;
  if (stage === 'DOCKING' || stage === 'QTE_LEVER') return 2;
  if (stage === 'LEVER_BURST') return 3;
  return 4;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MutekiHenshinCutscene: React.FC<MutekiHenshinCutsceneProps> = ({
  alreadyUnlocked,
  soundEnabled,
  onComplete,
  onCancel,
}) => {
  const mutekiChar = CHARACTER_MAP['PR-020M'] || CHARACTER_MAP['PR-020'];
  const stageImg = MUTEKI_ASSETS.henshinStages;

  const [stage, setStage] = useState<HenshinStage>('TWO_GASHATS');
  const [progressPct, setProgressPct] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(58);
  const [audioMuted, setAudioMuted] = useState(
    () => !soundEnabled || soundFx.getEffectiveVolume('ultimate') <= 0.001
  );
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;
  const [needsManualPlay, setNeedsManualPlay] = useState(false);
  const [impactFlash, setImpactFlash] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stageRef = useRef<HenshinStage>('TWO_GASHATS');
  const qteTriggeredRef = useRef(false);
  const completedRevealRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const setStageSafe = useCallback((next: HenshinStage) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    try {
      a.pause();
      a.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
  }, []);

  // Audio setup & standby/climax sync
  useEffect(() => {
    const audio = new Audio(MUTEKI_ASSETS.henshinAudio);
    audio.preload = 'auto';
    const eff = soundFx.getEffectiveVolume('ultimate');
    audio.volume = Math.max(0, Math.min(1, eff * 0.95));
    audio.muted = audioMutedRef.current || eff <= 0.001;
    audioRef.current = audio;
    const unregisterAudio = soundFx.registerExternalAudio('muteki-henshin', audio, 'ultimate', 0.95);

    const handleLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 58;
      const t = audio.currentTime || 0;
      setCurrentTime(t);
      setDuration(dur);
      setProgressPct(Math.min(100, (t / dur) * 100));

      // Keep standby groove looping cleanly if waiting at QTE prompt so climax never fires early
      if (!qteTriggeredRef.current && !completedRevealRef.current && t >= 35.5) {
        audio.currentTime = 14.0;
      }

      // Finish smoothly once final fanfare tails off
      if (qteTriggeredRef.current && !completedRevealRef.current && t >= 56.5) {
        completedRevealRef.current = true;
        setProgressPct(100);
        setStageSafe('REVEAL');
        soundFx.victory();
      }
    };

    const handleEnded = () => {
      if (qteTriggeredRef.current && !completedRevealRef.current) {
        completedRevealRef.current = true;
        setProgressPct(100);
        setStageSafe('REVEAL');
        soundFx.victory();
      }
    };

    audio.addEventListener('loadedmetadata', handleLoaded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setNeedsManualPlay(true);
      });
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoaded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      unregisterAudio();
      stopAudio();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const syncMuteAndVolume = () => {
      const a = audioRef.current;
      if (!a) return;
      const eff = soundFx.getEffectiveVolume('ultimate');
      a.volume = Math.max(0, Math.min(1, eff * 0.95));
      a.muted = audioMutedRef.current || eff <= 0.001;
    };
    syncMuteAndVolume();
    return soundFx.subscribeSettings(syncMuteAndVolume);
  }, [audioMuted]);

  // Deterministic Stage 01 -> 02 -> 03 -> Single-Input QTE Hold progression
  useEffect(() => {
    clearAllTimers();
    setStageSafe('TWO_GASHATS');
    soundFx.sparkle();

    scheduleTimeout(() => {
      if (completedRevealRef.current || qteTriggeredRef.current) return;
      setStageSafe('MAX_LV99');
      soundFx.skill();
    }, 2200);

    scheduleTimeout(() => {
      if (completedRevealRef.current || qteTriggeredRef.current) return;
      setStageSafe('DOCKING');
      soundFx.sparkle();
    }, 4500);

    scheduleTimeout(() => {
      if (completedRevealRef.current || qteTriggeredRef.current) return;
      setStageSafe('QTE_LEVER');
    }, 6700);

    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers, scheduleTimeout, setStageSafe]);

  // Single-Input QTE Handler (Mouse click / tap / Space / Enter)
  const triggerLeverQte = useCallback(() => {
    if (qteTriggeredRef.current || completedRevealRef.current) return;
    if (stageRef.current !== 'QTE_LEVER' && stageRef.current !== 'DOCKING') return;

    soundFx.unlockAudio();
    qteTriggeredRef.current = true;
    clearAllTimers();

    setImpactFlash(true);
    setStageSafe('LEVER_BURST');
    soundFx.ultimate();
    scheduleTimeout(() => soundFx.hit(), 220);
    scheduleTimeout(() => setImpactFlash(false), 480);

    // Sync audio right to the "Bakkan! Muteki!" lever-open climax (~40.0s)
    const a = audioRef.current;
    let audioPlaying = false;
    if (a) {
      try {
        if (a.currentTime < 39.6) {
          a.currentTime = 40.0;
        }
        if (!audioMuted) {
          const p = a.play();
          if (p && typeof p.then === 'function') {
            p.then(() => setNeedsManualPlay(false)).catch(() => {});
          }
          audioPlaying = !a.paused;
        }
      } catch {
        audioPlaying = false;
      }
    }

    // 04 LEVER OPEN / EVOLUTION BURST -> 05 LEVEL MAX
    scheduleTimeout(() => {
      if (completedRevealRef.current) return;
      setStageSafe('LEVEL_MAX');
      soundFx.cutsceneCue('sparkle');
    }, 4300);

    // Fallback completion to REVEAL if muted or audio finishes
    const revealFallbackMs = audioPlaying && !audioMuted ? 17200 : 8800;
    scheduleTimeout(() => {
      if (completedRevealRef.current) return;
      completedRevealRef.current = true;
      setProgressPct(100);
      setStageSafe('REVEAL');
      soundFx.cutsceneCue('victory');
    }, revealFallbackMs);
  }, [audioMuted, clearAllTimers, scheduleTimeout, setStageSafe]);

  // Keyboard support for Single-Input QTE (Space / Enter)
  useEffect(() => {
    if (stage !== 'QTE_LEVER') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        triggerLeverQte();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, triggerLeverQte]);

  const handleManualAudioPlay = () => {
    soundFx.unlockAudio();
    const a = audioRef.current;
    if (!a) return;
    a.play()
      .then(() => setNeedsManualPlay(false))
      .catch(() => setNeedsManualPlay(true));
  };

  const handleSkipToReveal = () => {
    qteTriggeredRef.current = true;
    completedRevealRef.current = true;
    clearAllTimers();
    stopAudio();
    setProgressPct(100);
    setStageSafe('REVEAL');
    soundFx.ultimate();
  };

  const handleClaimCharacter = () => {
    clearAllTimers();
    stopAudio();
    soundFx.victory();
    onComplete();
  };

  const activeStepIdx = getStepIndex(stage);

  const chantSubtitle =
    stage === 'TWO_GASHATS'
      ? '01. KEY ITEMS: HYPER MUTEKI GASHAT & MAXIMUM MIGHTY X GASHAT!'
      : stage === 'MAX_LV99'
        ? '02. LV.99 ACTIVE! · MAXIMUM MIGHTY X LOADED!'
        : stage === 'DOCKING'
          ? '03. DOCKING INITIATED! · HYPER MUTEKI DOCK!'
          : stage === 'QTE_LEVER'
            ? '⚡ SINGLE-INPUT QTE: คลิก 1 ครั้งเพื่อสับคันโยกเข็มขัด GAMER DRIVER!'
            : stage === 'LEVER_BURST'
              ? '04. BAKKĀN! MUTEKI! · HYPER CRITICAL SPARKING!'
              : stage === 'LEVEL_MAX'
                ? '05. 輝き流星のごとく！黄金の最強ゲーマー！HYPER MUTEKI EX-AID!'
                : 'ปลดล็อกตัวละครลับระดับ SECRET · HYPER MUTEKI GAMER (PR-020M)!';

  return (
    <div
      role="dialog"
      aria-label="Hyper Muteki Henshin Transformation"
      className={`fixed inset-0 z-[95] bg-[#07060F] text-white flex flex-col justify-between overflow-hidden select-none ${
        stage === 'LEVER_BURST' && impactFlash ? 'animate-arena-shake' : ''
      }`}
    >
      {/* Dynamic Star-Prism Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          background:
            stage === 'LEVER_BURST' || stage === 'LEVEL_MAX'
              ? 'radial-gradient(circle at 50% 45%, rgba(250,204,21,0.34) 0%, rgba(236,72,153,0.22) 45%, rgba(7,6,15,0.98) 82%)'
              : stage === 'QTE_LEVER'
                ? 'radial-gradient(circle at 50% 52%, rgba(236,72,153,0.28) 0%, rgba(250,204,21,0.22) 38%, rgba(7,6,15,0.96) 80%)'
                : 'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.2) 0%, rgba(250,204,21,0.16) 44%, rgba(7,6,15,0.97) 82%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(250,204,21,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.14) 1px, transparent 1px)',
          backgroundSize: '34px 34px',
        }}
      />

      {/* Full-Screen Gold-White Flash on Lever Open */}
      {impactFlash && (
        <div
          className="absolute inset-0 z-50 pointer-events-none animate-arena-flash"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.98) 0%, rgba(254,240,138,0.85) 45%, rgba(236,72,153,0.45) 100%)',
          }}
        />
      )}

      {/* Top Controls Bar */}
      <header className="relative z-30 px-3 sm:px-5 py-2.5 bg-[#0E0B1A]/95 border-b border-amber-400/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span
            className="text-xs sm:text-sm font-bold text-amber-300 tracking-wider"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            GAMER DRIVER · HYPER MUTEKI SEQUENCE
          </span>
        </div>

        <div className="flex items-center gap-2">
          {needsManualPlay && stage !== 'REVEAL' && (
            <button
              onClick={handleManualAudioPlay}
              className="min-h-[34px] px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>เล่นเสียงแปลงร่าง</span>
            </button>
          )}

          <button
            onClick={() => setAudioMuted((m) => !m)}
            aria-label={audioMuted ? 'Unmute Henshin audio' : 'Mute Henshin audio'}
            className="min-h-[34px] min-w-[34px] px-2.5 bg-[#19142B] hover:bg-[#251E3F] border border-amber-400/40 text-amber-200 inline-flex items-center gap-1 text-xs font-mono cursor-pointer"
          >
            {audioMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            <span className="hidden sm:inline">{audioMuted ? 'MUTED' : 'SOUND ON'}</span>
          </button>

          {stage !== 'REVEAL' ? (
            <button
              onClick={handleSkipToReveal}
              className="min-h-[34px] px-3 py-1 bg-amber-500 hover:bg-amber-400 text-[#090A0F] text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{alreadyUnlocked ? 'ข้ามอนิเมชัน' : 'ข้าม & รับตัว SECRET'}</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>
          ) : (
            onCancel && (
              <button
                onClick={() => {
                  clearAllTimers();
                  stopAudio();
                  onCancel();
                }}
                className="min-h-[34px] px-3 py-1 bg-[#1B1F35] hover:bg-[#282E4F] border border-white/20 text-slate-200 text-xs font-mono cursor-pointer"
              >
                ปิด
              </button>
            )
          )}
        </div>
      </header>

      {/* 5-Step Sequence Tracker matching reference diagram */}
      {stage !== 'REVEAL' && (
        <div className="relative z-20 px-3 pt-2.5 flex items-center justify-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-[#0C0A16]/90 border border-white/15 px-3 py-1.5">
            {SEQUENCE_STEPS.map((step, idx) => {
              const isDone = idx < activeStepIdx;
              const isActive = idx === activeStepIdx;
              return (
                <React.Fragment key={step.id}>
                  <div
                    className={`px-2 py-0.5 text-[10px] sm:text-xs font-mono font-bold border transition-all ${
                      isActive
                        ? stage === 'QTE_LEVER'
                          ? 'bg-pink-500/30 border-pink-400 text-pink-200 shadow-[0_0_12px_rgba(236,72,153,0.6)]'
                          : 'bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                        : isDone
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                          : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {step.num}. {step.label}
                  </div>
                  {idx < SEQUENCE_STEPS.length - 1 && (
                    <span className="text-slate-500 text-xs font-mono hidden sm:inline">→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Transformation Stage */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center p-3 sm:p-5 overflow-y-auto">
        {/* 01. KEY ITEMS: THE TWO GASHATS */}
        {stage === 'TWO_GASHATS' && (
          <div className="flex flex-col items-center text-center gap-4 animate-ult-portrait max-w-2xl w-full">
            <div className="text-xs sm:text-sm font-mono font-bold tracking-widest text-cyan-300">
              01. KEY ITEMS : THE TWO GASHATS
            </div>

            <div className="relative flex items-end justify-center gap-6 sm:gap-12 py-4 px-6">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.2),transparent_70%)] pointer-events-none" />
              <div className="flex flex-col items-center gap-2 animate-henshin-float">
                <img
                  src={stageImg.gashatMuteki}
                  alt="Hyper Muteki Gashat"
                  className="w-32 sm:w-40 h-auto pixelated drop-shadow-[0_0_24px_rgba(250,204,21,0.75)]"
                />
                <span className="px-2.5 py-0.5 bg-amber-400/20 border border-amber-300/70 text-amber-200 text-[11px] font-mono font-bold">
                  HYPER MUTEKI GASHAT
                </span>
              </div>

              <div
                className="flex flex-col items-center gap-2 animate-henshin-float"
                style={{ animationDelay: '0.45s' }}
              >
                <img
                  src={stageImg.gashatMaximum}
                  alt="Maximum Mighty X Gashat"
                  className="w-24 sm:w-32 h-auto pixelated drop-shadow-[0_0_22px_rgba(56,189,248,0.65)]"
                />
                <span className="px-2.5 py-0.5 bg-cyan-400/20 border border-cyan-300/70 text-cyan-200 text-[11px] font-mono font-bold">
                  MAXIMUM MIGHTY X GASHAT
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 02. MAXIMUM GAMER LEVEL 99 */}
        {stage === 'MAX_LV99' && (
          <div className="flex flex-col items-center text-center gap-3 animate-ult-portrait">
            <div className="text-xs sm:text-sm font-mono font-bold tracking-widest text-lime-300">
              02. MAXIMUM GAMER LEVEL 99
            </div>

            <div className="relative flex items-center justify-center p-3">
              <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 border-lime-400/60 animate-ult-ring pointer-events-none" />
              <div
                className="absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full border-2 border-pink-500/65 animate-ult-ring pointer-events-none"
                style={{ animationDirection: 'reverse', animationDuration: '0.9s' }}
              />
              <img
                src={stageImg.lv99Driver}
                alt="Maximum Gamer Level 99 & Gamer Driver"
                className="relative z-10 w-52 sm:w-64 max-h-[290px] object-contain pixelated drop-shadow-[0_0_28px_rgba(74,222,128,0.55)]"
              />
            </div>

            <div className="bg-[#101522]/90 border border-lime-400/60 px-5 py-2">
              <div className="text-base sm:text-xl font-black text-lime-300" style={{ fontFamily: 'var(--font-display)' }}>
                LV.99 ACTIVE!
              </div>
              <div className="text-[11px] font-mono text-slate-200">MAXIMUM MIGHTY X LOADED IN GAMER DRIVER</div>
            </div>
          </div>
        )}

        {/* 03. DOCKING HYPER MUTEKI -> 03.5 SINGLE-INPUT QTE LEVER PROMPT */}
        {(stage === 'DOCKING' || stage === 'QTE_LEVER') && (
          <div className="flex flex-col items-center text-center gap-3 w-full max-w-2xl">
            <div className="text-xs sm:text-sm font-mono font-bold tracking-widest text-amber-300">
              {stage === 'DOCKING' ? '03. DOCKING HYPER MUTEKI' : '03. DOCKED! · READY FOR LEVER OPEN'}
            </div>

            {/* Interactive Belt + Docked Gashats Arena */}
            <div className="relative flex items-center justify-center py-2 px-4">
              {/* Electric standby rings */}
              <div
                className={`absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full border-2 pointer-events-none ${
                  stage === 'QTE_LEVER'
                    ? 'border-pink-400/80 animate-ult-ring shadow-[0_0_32px_rgba(236,72,153,0.5)]'
                    : 'border-amber-300/60 animate-ult-ring'
                }`}
              />

              {stage === 'DOCKING' ? (
                <div className="relative z-10 flex flex-col items-center animate-henshin-dock">
                  <img
                    src={stageImg.dockedGashat}
                    alt="Docking Hyper Muteki Gashat"
                    className="w-40 sm:w-48 max-h-[280px] object-contain pixelated drop-shadow-[0_0_26px_rgba(250,204,21,0.85)]"
                  />
                </div>
              ) : (
                /* QTE STAGE: Clickable Gamer Driver + Docked Gashat with Mouse Click Symbol */
                <button
                  type="button"
                  onClick={triggerLeverQte}
                  aria-label="คลิก 1 ครั้ง เพื่อสับคันโยกเข็มขัด Gamer Driver"
                  className="relative z-10 group cursor-pointer focus:outline-none p-2"
                >
                  <div className="relative inline-flex items-center justify-center">
                    {/* Docked Gashat + Driver composite (aspect-locked wrapper) */}
                    <img
                      src={stageImg.lv99Driver}
                      alt="Gamer Driver Ready"
                      className="h-[240px] sm:h-[280px] max-h-[340px] w-auto pixelated drop-shadow-[0_0_26px_rgba(250,204,21,0.75)] group-hover:scale-[1.03] transition-transform"
                    />
                    <img
                      src={stageImg.gashatMuteki}
                      alt="Hyper Muteki Docked"
                      className="absolute top-[52%] left-[44%] -translate-x-1/2 -translate-y-1/2 w-[38%] pixelated drop-shadow-[0_0_18px_rgba(250,204,21,0.95)] pointer-events-none"
                    />

                    {/* Single-Input QTE Target Reticle directly over Pink Gamer Driver Lever! */}
                    <div className="absolute bottom-[8%] left-[4%] flex flex-col items-center pointer-events-none">
                      <span className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-500/65" />
                        <span className="relative inline-flex items-center justify-center h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-[#090A0F]/88 border-2 border-amber-300 shadow-[0_0_24px_rgba(236,72,153,0.95)]">
                          <MousePointerClick className="w-7 h-7 sm:w-8 sm:h-8 text-amber-300 animate-henshin-qte-cursor" />
                        </span>
                      </span>
                      <span className="mt-1 px-2 py-0.5 bg-pink-600 border border-white text-white text-[10px] font-mono font-black tracking-wider shadow-lg">
                        CLICK! ×1
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>

            {stage === 'DOCKING' ? (
              <div className="bg-[#151024]/90 border border-amber-400/70 px-5 py-2">
                <div className="text-base sm:text-xl font-black text-amber-300" style={{ fontFamily: 'var(--font-display)' }}>
                  DOCKING INITIATED!
                </div>
                <div className="text-[11px] font-mono text-cyan-200">HYPER MUTEKI DOCK!</div>
              </div>
            ) : (
              /* Clear Single-Input QTE Action Button */
              <div className="flex flex-col items-center gap-2 z-20">
                <button
                  type="button"
                  onClick={triggerLeverQte}
                  className="pixel-btn px-6 py-3 bg-gradient-to-r from-pink-600 via-amber-400 to-pink-600 hover:brightness-110 text-[#090A0F] font-black text-sm sm:text-base border-2 border-white shadow-[0_0_32px_rgba(236,72,153,0.85)] inline-flex items-center gap-2.5 cursor-pointer"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <MousePointerClick className="w-5 h-5 text-[#090A0F] animate-bounce" />
                  <span>คลิก 1 ครั้ง เพื่อสับคันโยกเข็มขัด! (OPEN LEVER)</span>
                  <Zap className="w-4 h-4 text-[#090A0F] fill-current" />
                </button>
                <span className="text-[11px] font-mono text-amber-200/90">
                  กดที่คันโยกสีชมพูบนเข็มขัด, ปุ่มด้านบน หรือกด Space / Enter 1 ครั้งเพื่อแปลงร่างต่อ
                </span>
              </div>
            )}
          </div>
        )}

        {/* 04. LEVER OPEN / EVOLUTION BURST */}
        {stage === 'LEVER_BURST' && (
          <div className="flex flex-col items-center text-center gap-3 animate-henshin-burst">
            <div className="text-xs sm:text-sm font-mono font-black tracking-widest text-amber-200">
              04. LEVER OPEN / EVOLUTION BURST
            </div>

            <div className="relative flex items-center justify-center p-2">
              <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-amber-400/25 blur-3xl pointer-events-none" />
              <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border-4 border-amber-300/80 animate-ult-ring pointer-events-none" />
              <img
                src={stageImg.leverBurst}
                alt="Gamer Driver Lever Open Evolution Burst"
                className="relative z-10 w-56 sm:w-72 max-h-[300px] object-contain pixelated drop-shadow-[0_0_36px_rgba(250,204,21,0.95)]"
              />
            </div>

            <div className="bg-gradient-to-r from-pink-600/90 via-amber-500/95 to-cyan-500/90 border-2 border-white px-6 py-2 shadow-[0_0_28px_rgba(250,204,21,0.85)]">
              <div
                className="text-lg sm:text-2xl font-black italic text-[#090A0F] tracking-wide"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                BAKKĀN! MUTEKI!
              </div>
              <div className="text-xs font-mono font-bold text-[#090A0F]">HYPER CRITICAL SPARKING!</div>
            </div>
          </div>
        )}

        {/* 05. HYPER MUTEKI GAMER (LEVEL MAX) */}
        {stage === 'LEVEL_MAX' && mutekiChar && (
          <div className="flex flex-col items-center text-center gap-3 animate-henshin-burst">
            <div className="text-xs sm:text-sm font-mono font-black tracking-widest text-amber-300">
              05. HYPER MUTEKI GAMER (LEVEL MAX)
            </div>

            <div className="relative flex items-center justify-center gap-6 px-4">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.35),transparent_72%)] pointer-events-none" />
              <img
                src={stageImg.levelMaxPose}
                alt="Kamen Rider Ex-Aid Hyper Muteki Gamer Level Max"
                className="relative z-10 w-48 sm:w-60 max-h-[290px] object-contain pixelated drop-shadow-[0_0_36px_rgba(250,204,21,0.9)]"
              />
              <div className="flex flex-col items-center bg-[#120C04]/85 border-2 border-amber-300/70 p-4">
                <PixelSprite character={mutekiChar} mode="BATTLE" anim="FINISHER" size={146} />
                <span className="mt-1 text-[10px] font-mono text-amber-200 font-bold">IN-GAME 8-POSE SPRITE</span>
              </div>
            </div>

            <div className="bg-[#160F04]/95 border-2 border-amber-300 px-6 py-2 shadow-[0_0_30px_rgba(250,204,21,0.65)]">
              <div
                className="text-lg sm:text-2xl font-black text-amber-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LEVEL MAX (INVINCIBLE)!
              </div>
              <div className="text-xs font-mono text-pink-300 font-bold">
                HYPER MUTEKI GAMER · SECRET UNIT!
              </div>
            </div>
          </div>
        )}

        {/* FINAL REVEAL & SECRET UNIT UNLOCK */}
        {stage === 'REVEAL' && mutekiChar && (
          <div className="w-full max-w-3xl bg-gradient-to-b from-[#1E1405] via-[#150E1E] to-[#0B0E1A] border-2 border-amber-300 p-4 sm:p-6 shadow-[0_0_60px_rgba(250,204,21,0.5)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/35 pb-3">
              <div>
                <div className="text-[10px] font-mono font-bold text-amber-300 uppercase tracking-widest">
                  {alreadyUnlocked ? 'TRANSFORMATION ARCHIVE REPLAY' : 'SECRET RIDER UNLOCKED · EX-AID EVOLUTION!'}
                </div>
                <h2
                  className="text-xl sm:text-2xl font-black text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Kamen Rider Ex-Aid · Hyper Muteki Gamer
                </h2>
              </div>
              <span className="px-3 py-1 bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-400 text-[#090A0F] font-mono font-black text-xs border border-white">
                SECRET · PR-020M
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 flex flex-col items-center justify-center bg-[#090B14] border border-amber-300/45 p-3 relative">
                <PixelSprite character={mutekiChar} mode="BATTLE" anim="VICTORY" size={142} />
                <div className="mt-1 text-[10px] font-mono text-amber-200 text-center">
                  ตัวละครใหม่ระดับ SECRET (PR-020M) · จัดลงทีมแทน Ex-Aid ได้ทันที!
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2 text-xs">
                <div className="bg-[#0B0F1E] border border-amber-400/35 p-2.5 space-y-1">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>ความสามารถตัวละคร Hyper Muteki (SECRET)</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    • <strong>No Continues!:</strong> อมตะ INVINCIBLE (0 DMG!) เมื่อเปิดเกม และ CRIT Rate +15%
                  </p>
                  <p className="text-slate-200 leading-relaxed">
                    • <strong>Golden Shine (2 AP):</strong> โจมตีหมู่ 220% ATK มอบ Debuff Immunity และ Rider Aegis 2 เทิร์น
                  </p>
                  <p className="text-slate-200 leading-relaxed">
                    • <strong>Hyper Critical Sparking:</strong> ไม้ตายสีรุ้ง 480% ATK (ไม่สน DEF) ล้างดีบัฟทั้งหมดของทีมทันที!
                  </p>
                </div>

                <div className="border border-white/15 bg-[#0A0C16] p-2">
                  <img
                    src={MUTEKI_ASSETS.spriteSheetImage}
                    alt="Muteki Pose Sheet"
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-contain"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleClaimCharacter}
              className="w-full min-h-[48px] px-5 py-2.5 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-[#090A0F] font-black text-sm border-2 border-white shadow-[0_6px_25px_rgba(250,204,21,0.55)] cursor-pointer inline-flex items-center justify-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {alreadyUnlocked
                  ? 'กลับไปที่ Hyper Muteki (SECRET)'
                  : 'รับตัว Hyper Muteki (SECRET) เข้าคลังทันที!'}
              </span>
            </button>
          </div>
        )}
      </main>

      {/* Bottom Audio Progress & Subtitle Bar */}
      <footer className="relative z-30 px-4 py-2.5 bg-[#0D0916]/95 border-t border-amber-400/45 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-mono">
          <span className={`font-bold truncate ${stage === 'QTE_LEVER' ? 'text-pink-300 animate-pulse' : 'text-amber-200'}`}>
            {chantSubtitle}
          </span>
          <span className="text-slate-300 shrink-0 tabular-nums">
            {formatSec(currentTime)} / {formatSec(duration)}
          </span>
        </div>
        <div className="w-full h-2 bg-[#1B172C] border border-amber-400/40 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-pink-500 via-amber-400 to-cyan-400 transition-all duration-150"
            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
          />
        </div>
      </footer>
    </div>
  );
};

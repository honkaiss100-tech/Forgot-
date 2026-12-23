import React, { useEffect, useMemo, useState } from 'react';
import { FastForward, Star, Users, X } from 'lucide-react';
import { PlayerSaveState, Rarity, TutorialStep } from '../types/game';
import { WishResultItem } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ItemIcon } from './ItemIcon';
import { ElementIcon } from './ElementBadge';
import { PixelSprite } from './PixelSprite';
import { RARITY_FRAME_META, RarityCharacterFrame } from './RarityCharacterFrame';

export type SummonPhase = 'VORTEX' | 'PORTAL' | 'BEAM' | 'SILHOUETTE' | 'FLIP' | 'RESULT';

const RARITY_RANK: Record<Rarity, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4,
  SECRET: 5,
};

const PHASE_DURATION_MS: Record<Exclude<SummonPhase, 'RESULT'>, number> = {
  VORTEX: 1250,
  PORTAL: 1050,
  BEAM: 1050,
  SILHOUETTE: 1150,
  FLIP: 850,
};

interface SummonCutsceneProps {
  results: WishResultItem[];
  save: PlayerSaveState;
  initialPhase?: SummonPhase;
  isMythicTicketAvailable?: boolean;
  canWishAgain?: boolean;
  wishAgainCostLabel?: string;
  wishAgainUseTicket?: boolean;
  tutorialStep?: TutorialStep;
  onWishAgain?: () => void;
  onGoToTeam?: () => void;
  onClose: () => void;
}

const STARFIELD_DOTS = Array.from({ length: 38 }, (_, i) => ({
  top: `${((i * 29 + 7) % 86) + 2}%`,
  left: `${((i * 47 + 13) % 94) + 3}%`,
  size: i % 5 === 0 ? 6 : i % 3 === 0 ? 4 : 3,
  isCross: i % 6 === 0,
  delay: `${(i % 7) * 0.35}s`,
  dur: `${1.5 + (i % 4) * 0.4}s`,
  color: i % 6 === 0 ? '#FEF08A' : i % 4 === 0 ? '#A5F3FC' : i % 5 === 0 ? '#F5D0FE' : '#FFFFFF',
}));

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: `${((i * 37 + 5) % 92) + 4}%`,
  color: ['#FACC15', '#F472B6', '#38BDF8', '#A78BFA', '#4ADE80', '#FB7185'][i % 6],
  delay: `${(i % 8) * 0.14}s`,
  dur: `${2.1 + (i % 5) * 0.35}s`,
  size: i % 3 === 0 ? 8 : 6,
}));

const DEBRIS_CHUNKS = [
  { x: '-36%', y: '18%', size: 12, delay: '0s' },
  { x: '-26%', y: '6%', size: 10, delay: '0.12s' },
  { x: '-16%', y: '24%', size: 14, delay: '0.06s' },
  { x: '16%', y: '20%', size: 10, delay: '0.1s' },
  { x: '27%', y: '10%', size: 14, delay: '0.04s' },
  { x: '37%', y: '22%', size: 8, delay: '0.16s' },
];

const DATA_COLUMNS = [
  { left: '8%', h: '52%', delay: '0s' },
  { left: '16%', h: '68%', delay: '0.2s' },
  { left: '25%', h: '44%', delay: '0.4s' },
  { left: '74%', h: '48%', delay: '0.15s' },
  { left: '83%', h: '66%', delay: '0.35s' },
  { left: '91%', h: '50%', delay: '0.08s' },
];

/** Authentic 16-bit pixel-art stepped octagonal summoning pedestal */
const SummoningPedestal: React.FC<{
  rarity: Rarity;
  phase: SummonPhase;
  compact?: boolean;
}> = ({ rarity, phase, compact = false }) => {
  const meta = RARITY_FRAME_META[rarity];
  const isLit = phase !== 'VORTEX';

  return (
    <div
      className={`gacha-pedestal pointer-events-none select-none relative flex items-end justify-center ${
        compact ? 'w-56 h-16' : 'w-64 sm:w-80 md:w-[400px] h-20 sm:h-24'
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 90 28"
        shapeRendering="crispEdges"
        className="relative z-10 w-full h-full pixelated overflow-visible"
      >
        {/* Pixel energy pad glow above top deck */}
        {isLit && (
          <>
            <rect x="20" y="9" width="50" height="2" fill={meta.accentHex} opacity="0.65" />
            <rect x="26" y="8" width="38" height="2" fill="#FFFFFF" opacity="0.9" />
          </>
        )}

        {/* Outer dark contour of stepped base */}
        <rect x="10" y="13" width="70" height="15" fill="#07090F" />
        <rect x="6" y="17" width="78" height="11" fill="#07090F" />
        <rect x="3" y="22" width="84" height="6" fill="#07090F" />

        {/* Stepped metallic lower base */}
        <rect x="5" y="23" width="80" height="4" fill="#334155" />
        <rect x="8" y="18" width="74" height="5" fill="#475569" />
        <rect x="12" y="14" width="66" height="4" fill="#64748B" />

        {/* Dark vertical armor ribs */}
        {[18, 30, 44, 58, 70].map((x) => (
          <rect key={x} x={x} y="15" width="2" height="12" fill="#0F172A" />
        ))}

        {/* Lit channel LED trim */}
        <rect x="10" y="19" width="70" height="2" fill="#0F172A" />
        {[14, 24, 36, 48, 60, 72].map((x) => (
          <rect
            key={x}
            x={x}
            y="19"
            width="4"
            height="2"
            fill={isLit ? meta.accentHex : '#38BDF8'}
            opacity={isLit ? 1 : 0.45}
          />
        ))}

        {/* Upper pixel platform surface */}
        <rect x="14" y="10" width="62" height="4" fill="#07090F" />
        <rect x="16" y="11" width="58" height="2" fill="#94A3B8" />
        <rect
          x="22"
          y="11"
          width="46"
          height="2"
          fill={isLit ? meta.accentHex : '#1E293B'}
        />
        <rect
          x="30"
          y="11"
          width="30"
          height="1"
          fill={isLit ? '#FFFFFF' : '#38BDF8'}
        />
        {/* Corner bolts */}
        <rect x="12" y="15" width="2" height="2" fill="#CBD5E1" />
        <rect x="76" y="15" width="2" height="2" fill="#CBD5E1" />
        <rect x="6" y="24" width="2" height="2" fill="#94A3B8" />
        <rect x="82" y="24" width="2" height="2" fill="#94A3B8" />
      </svg>
    </div>
  );
};

/** Pixel-art staircase lightning bolts (crispEdges) */
const PixelLightningArcs: React.FC<{ color: string }> = ({ color }) => (
  <svg
    viewBox="0 0 160 100"
    shapeRendering="crispEdges"
    className="pointer-events-none absolute inset-0 w-full h-full pixelated gacha-lightning-flicker"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    {/* Left horizontal jagged pixel bolt */}
    <g fill={color}>
      <rect x="0" y="44" width="14" height="3" />
      <rect x="12" y="41" width="12" height="3" />
      <rect x="22" y="44" width="10" height="3" />
      <rect x="30" y="47" width="12" height="3" />
      <rect x="40" y="42" width="12" height="3" />
      <rect x="50" y="44" width="16" height="3" />
    </g>
    <g fill="#FFFFFF">
      <rect x="0" y="45" width="14" height="1" />
      <rect x="12" y="42" width="12" height="1" />
      <rect x="22" y="45" width="10" height="1" />
      <rect x="30" y="48" width="12" height="1" />
      <rect x="40" y="43" width="12" height="1" />
      <rect x="50" y="45" width="16" height="1" />
    </g>

    {/* Right horizontal jagged pixel bolt */}
    <g fill={color}>
      <rect x="146" y="40" width="14" height="3" />
      <rect x="134" y="43" width="14" height="3" />
      <rect x="124" y="38" width="12" height="3" />
      <rect x="112" y="42" width="14" height="3" />
      <rect x="96" y="44" width="18" height="3" />
    </g>
    <g fill="#FFFFFF">
      <rect x="146" y="41" width="14" height="1" />
      <rect x="134" y="44" width="14" height="1" />
      <rect x="124" y="39" width="12" height="1" />
      <rect x="112" y="43" width="14" height="1" />
      <rect x="96" y="45" width="18" height="1" />
    </g>

    {/* Diagonal sky strikes onto pedestal */}
    <g fill="#67E8F9">
      <rect x="34" y="0" width="3" height="16" />
      <rect x="37" y="14" width="4" height="14" />
      <rect x="41" y="26" width="4" height="16" />
      <rect x="45" y="40" width="4" height="16" />
      <rect x="49" y="54" width="5" height="14" />
      <rect x="54" y="66" width="6" height="14" />
    </g>
    <g fill="#FFFFFF">
      <rect x="35" y="0" width="1" height="16" />
      <rect x="38" y="14" width="2" height="14" />
      <rect x="42" y="26" width="2" height="16" />
      <rect x="46" y="40" width="2" height="16" />
      <rect x="50" y="54" width="2" height="14" />
      <rect x="56" y="66" width="2" height="14" />
    </g>

    <g fill={color}>
      <rect x="122" y="0" width="3" height="18" />
      <rect x="118" y="16" width="4" height="16" />
      <rect x="113" y="30" width="5" height="14" />
      <rect x="109" y="42" width="4" height="18" />
      <rect x="103" y="58" width="6" height="14" />
      <rect x="98" y="70" width="5" height="10" />
    </g>
  </svg>
);

/** Authentic 16-bit pixel-art stepped galaxy spiral */
const PixelGalaxyVortex: React.FC<{ accentHex: string; lightningHex: string; isPortal?: boolean }> = ({
  accentHex,
  lightningHex,
  isPortal = false,
}) => (
  <svg
    viewBox="0 0 64 64"
    shapeRendering="crispEdges"
    className="w-full h-full pixelated"
    aria-hidden="true"
  >
    {/* Outer cyan/teal spiral arms */}
    <rect x="20" y="4" width="24" height="3" fill="#38BDF8" />
    <rect x="14" y="7" width="8" height="3" fill="#38BDF8" />
    <rect x="42" y="7" width="10" height="3" fill="#34D399" />
    <rect x="8" y="12" width="6" height="10" fill="#67E8F9" />
    <rect x="50" y="12" width="6" height="10" fill="#C084FC" />
    <rect x="6" y="22" width="4" height="18" fill="#818CF8" />
    <rect x="54" y="24" width="4" height="18" fill="#F472B6" />
    <rect x="10" y="40" width="6" height="10" fill="#FACC15" />
    <rect x="48" y="42" width="6" height="10" fill="#38BDF8" />
    <rect x="16" y="50" width="10" height="4" fill="#34D399" />
    <rect x="38" y="52" width="10" height="4" fill="#C084FC" />
    <rect x="24" y="56" width="16" height="3" fill="#F0ABFC" />

    {/* Mid luminous ring blocks */}
    <rect x="22" y="14" width="20" height="3" fill={isPortal ? lightningHex : '#A855F7'} />
    <rect x="14" y="22" width="4" height="20" fill={isPortal ? '#67E8F9' : '#38BDF8'} />
    <rect x="46" y="22" width="4" height="20" fill={isPortal ? accentHex : '#34D399'} />
    <rect x="22" y="47" width="20" height="3" fill={isPortal ? '#FFFFFF' : '#FACC15'} />

    {/* Inner bright dots */}
    <rect x="18" y="18" width="4" height="4" fill="#FFFFFF" />
    <rect x="42" y="18" width="4" height="4" fill={accentHex} />
    <rect x="18" y="42" width="4" height="4" fill="#67E8F9" />
    <rect x="42" y="42" width="4" height="4" fill="#FFFFFF" />

    {/* Void center */}
    <rect x="23" y="23" width="18" height="18" fill="#070912" />
    <rect x="21" y="26" width="22" height="12" fill="#070912" />
    <rect x="26" y="21" width="12" height="22" fill="#070912" />
    <rect x="26" y="26" width="12" height="12" fill="#02030A" />
  </svg>
);

/** Crisp pixel-stepped angelic energy wings for Silhouette reveal */
const PixelEnergyWings: React.FC<{ color: string }> = ({ color }) => (
  <svg
    viewBox="0 0 120 52"
    shapeRendering="crispEdges"
    className="absolute w-64 sm:w-96 h-28 sm:h-40 pixelated opacity-90"
    aria-hidden="true"
  >
    {/* Left wing */}
    <g fill={color}>
      <rect x="4" y="4" width="14" height="6" />
      <rect x="10" y="10" width="20" height="6" />
      <rect x="18" y="16" width="22" height="6" />
      <rect x="24" y="22" width="22" height="6" />
      <rect x="12" y="22" width="10" height="4" />
      <rect x="28" y="28" width="22" height="6" />
      <rect x="18" y="30" width="8" height="4" />
      <rect x="34" y="34" width="18" height="6" />
    </g>
    <g fill="#FFFBEB">
      <rect x="8" y="6" width="10" height="4" />
      <rect x="14" y="12" width="16" height="4" />
      <rect x="22" y="18" width="18" height="4" />
      <rect x="28" y="24" width="18" height="4" />
      <rect x="32" y="30" width="16" height="4" />
    </g>

    {/* Right wing */}
    <g fill={color}>
      <rect x="102" y="4" width="14" height="6" />
      <rect x="90" y="10" width="20" height="6" />
      <rect x="80" y="16" width="22" height="6" />
      <rect x="74" y="22" width="22" height="6" />
      <rect x="98" y="22" width="10" height="4" />
      <rect x="70" y="28" width="22" height="6" />
      <rect x="94" y="30" width="8" height="4" />
      <rect x="68" y="34" width="18" height="6" />
    </g>
    <g fill="#FFFBEB">
      <rect x="102" y="6" width="10" height="4" />
      <rect x="90" y="12" width="16" height="4" />
      <rect x="80" y="18" width="18" height="4" />
      <rect x="74" y="24" width="18" height="4" />
      <rect x="72" y="30" width="16" height="4" />
    </g>
  </svg>
);

export const SummonCutscene: React.FC<SummonCutsceneProps> = ({
  results,
  save,
  initialPhase = 'VORTEX',
  canWishAgain = false,
  wishAgainCostLabel,
  wishAgainUseTicket = false,
  tutorialStep,
  onWishAgain,
  onGoToTeam,
  onClose,
}) => {
  const [prevResults, setPrevResults] = useState(results);
  const [prevInitialPhase, setPrevInitialPhase] = useState(initialPhase);
  const [phaseState, setPhase] = useState<SummonPhase>(initialPhase);
  const [revealedCountState, setRevealedCount] = useState<number>(
    initialPhase === 'RESULT' ? results.length : results.length === 1 ? 1 : 0
  );
  const [inspectedItemState, setInspectedItem] = useState<WishResultItem | null>(null);

  const needsReset = prevResults !== results || prevInitialPhase !== initialPhase;
  if (needsReset) {
    setPrevResults(results);
    setPrevInitialPhase(initialPhase);
    setInspectedItem(null);
    setRevealedCount(initialPhase === 'RESULT' ? results.length : results.length === 1 ? 1 : 0);
    setPhase(initialPhase);
  }

  const phase: SummonPhase = needsReset ? initialPhase : phaseState;
  const revealedCount = needsReset
    ? initialPhase === 'RESULT'
      ? results.length
      : results.length === 1
        ? 1
        : 0
    : revealedCountState;
  const inspectedItem = needsReset ? null : inspectedItemState;

  const spotlightItem = useMemo(() => {
    return results.reduce<WishResultItem>((best, item) => {
      if (RARITY_RANK[item.char.rarity] > RARITY_RANK[best.char.rarity]) return item;
      return best;
    }, results[0]);
  }, [results]);

  const highestRarity: Rarity = spotlightItem.char.rarity;
  const meta = RARITY_FRAME_META[highestRarity];
  const isSinglePull = results.length === 1;
  const isHighRarity =
    highestRarity === 'SECRET' || highestRarity === 'UR' || highestRarity === 'SSR';

  const raritySummary = useMemo(() => {
    const counts: Record<Rarity, number> = { SECRET: 0, UR: 0, SSR: 0, SR: 0, R: 0 };
    results.forEach((r) => {
      counts[r.char.rarity] += 1;
    });
    return counts;
  }, [results]);

  useEffect(() => {
    return () => {
      soundFx.stopGachaPhaseSfx(60);
    };
  }, []);

  useEffect(() => {
    if (needsReset) return;
    if (phase === 'RESULT') {
      if (isHighRarity || isSinglePull) {
        soundFx.gachaConfettiBurst(highestRarity);
      }
      return;
    }

    if (phase === 'VORTEX') {
      soundFx.gachaVortex(PHASE_DURATION_MS.VORTEX);
      soundFx.playGachaSwirl('VORTEX');
    } else if (phase === 'PORTAL') {
      soundFx.gachaPortal(isHighRarity, PHASE_DURATION_MS.PORTAL);
      soundFx.playGachaSwirl('PORTAL');
    } else if (phase === 'BEAM') {
      soundFx.gachaBeam(highestRarity, PHASE_DURATION_MS.BEAM);
    } else if (phase === 'SILHOUETTE') {
      soundFx.gachaSilhouette(highestRarity, PHASE_DURATION_MS.SILHOUETTE);
      soundFx.playGachaSwirl('SILHOUETTE');
    } else if (phase === 'FLIP') {
      soundFx.gachaFlip(highestRarity, PHASE_DURATION_MS.FLIP);
    }

    const timer = window.setTimeout(() => {
      if (phase === 'VORTEX') setPhase('PORTAL');
      else if (phase === 'PORTAL') setPhase('BEAM');
      else if (phase === 'BEAM') setPhase('SILHOUETTE');
      else if (phase === 'SILHOUETTE') setPhase('FLIP');
      else if (phase === 'FLIP') {
        setPhase('RESULT');
        setRevealedCount(1);
      }
    }, PHASE_DURATION_MS[phase]);

    return () => window.clearTimeout(timer);
  }, [needsReset, phase, highestRarity, isHighRarity, isSinglePull]);

  useEffect(() => {
    if (needsReset || phase !== 'RESULT' || isSinglePull) return;
    if (revealedCount >= results.length) return;
    const timer = window.setTimeout(() => {
      const next = results[revealedCount];
      if (next) {
        soundFx.gachaCardReveal(next.char.rarity, revealedCount);
      }
      setRevealedCount((c) => Math.min(results.length, c + 1));
    }, 150);
    return () => window.clearTimeout(timer);
  }, [needsReset, phase, isSinglePull, revealedCount, results]);

  const handleSkip = () => {
    if (phase !== 'RESULT') {
      soundFx.gachaFlip(highestRarity, 600);
      setRevealedCount(results.length);
      setPhase('RESULT');
    } else if (revealedCount < results.length) {
      soundFx.gachaCardReveal(highestRarity, results.length);
      setRevealedCount(results.length);
    }
  };

  const handleStageTap = () => {
    if (phase === 'VORTEX') setPhase('PORTAL');
    else if (phase === 'PORTAL') setPhase('BEAM');
    else if (phase === 'BEAM') setPhase('SILHOUETTE');
    else if (phase === 'SILHOUETTE') setPhase('FLIP');
    else if (phase === 'FLIP') {
      setRevealedCount(isSinglePull ? 1 : results.length);
      setPhase('RESULT');
    }
  };

  const activeSpotlight = inspectedItem || spotlightItem;
  const activeSpotlightMeta = RARITY_FRAME_META[activeSpotlight.char.rarity];

  return (
    <div
      className={`gacha-cutscene-overlay fixed inset-0 z-[80] w-screen h-[100dvh] overflow-hidden flex flex-col justify-between bg-[#070B18] pixelated ${
        phase === 'BEAM' ? 'gacha-screen-shake' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Summoning Animation"
    >
      {/* Background stepped pixel cosmos */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            phase === 'VORTEX'
              ? 'radial-gradient(ellipse at 50% 42%, #1E2556 0%, #0C1229 54%, #050712 100%)'
              : phase === 'PORTAL'
                ? 'radial-gradient(ellipse at 50% 44%, #1A365D 0%, #0C1630 58%, #050814 100%)'
                : `radial-gradient(ellipse at 50% 48%, ${meta.glowRgba} 0%, #10162F 48%, #050712 100%)`,
          transition: 'background 0.35s steps(4, end)',
        }}
      />

      {/* Crisp pixel checkerboard/grid horizon texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-12"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        aria-hidden="true"
      />

      {/* Subtle retro scanlines */}
      <div className="pixel-scanline-overlay pointer-events-none absolute inset-0 z-30" aria-hidden="true" />

      {/* Crisp square & cross pixel starfield */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {STARFIELD_DOTS.map((dot, idx) => (
          <span
            key={idx}
            className="absolute frame-sparkle-twinkle"
            style={{
              top: dot.top,
              left: dot.left,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              backgroundColor: dot.color,
              animationDelay: dot.delay,
              animationDuration: dot.dur,
              clipPath: dot.isCross
                ? 'polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)'
                : undefined,
            }}
          />
        ))}
      </div>

      {/* Panel 2 & 3: Pixel matrix data streams */}
      {(phase === 'PORTAL' || phase === 'BEAM') && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-55" aria-hidden="true">
          {DATA_COLUMNS.map((col, idx) => (
            <div
              key={idx}
              className="absolute top-[10%] w-1 gacha-data-stream"
              style={{
                left: col.left,
                height: col.h,
                backgroundImage: `repeating-linear-gradient(180deg, ${meta.lightningHex} 0px, ${meta.lightningHex} 6px, transparent 6px, transparent 10px, #67E8F9 10px, #67E8F9 14px, transparent 14px, transparent 18px)`,
                animationDelay: col.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Pixel Square Confetti Burst on RESULT */}
      {phase === 'RESULT' && (isHighRarity || isSinglePull) && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20" aria-hidden="true">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className="absolute -top-4 gacha-confetti-fall border border-[#07090F]"
              style={{
                left: c.left,
                width: `${c.size}px`,
                height: `${c.size}px`,
                backgroundColor: c.color,
                animationDelay: c.delay,
                animationDuration: c.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Pixel HUD Bar */}
      <header className="gacha-hud-top relative z-40 flex items-center justify-between gap-2 px-3 sm:px-5 pt-2.5 sm:pt-4 pb-1 pt-safe pl-safe pr-safe shrink-0">
        <div className="flex items-center gap-2 min-w-0 bg-[#0B1022]/90 pixel-frame px-2.5 py-1">
          <Star className="w-3.5 h-3.5 shrink-0" style={{ color: meta.accentHex }} />
          <span
            className="text-xs sm:text-sm font-bold tracking-wider truncate"
            style={{ fontFamily: 'var(--font-display)', color: '#F8F3E6' }}
          >
            {phase === 'RESULT'
              ? isSinglePull
                ? 'ผลการอัญเชิญ'
                : `ผลการอัญเชิญ ×${results.length}`
              : 'PIXEL SUMMON'}
          </span>
          {phase === 'RESULT' && !isSinglePull && (
            <div className="hidden sm:flex items-center gap-1 text-[10px] font-mono ml-1.5">
              {(['SECRET', 'UR', 'SSR', 'SR', 'R'] as Rarity[])
                .filter((r) => raritySummary[r] > 0)
                .map((r) => (
                  <span
                    key={r}
                    className="px-1.5 py-0.5 bg-[#07090F] border border-[#2C3654] font-bold"
                    style={{ color: RARITY_FRAME_META[r].accentHex }}
                  >
                    {r} ×{raritySummary[r]}
                  </span>
                ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {phase !== 'RESULT' ? (
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[36px] px-3.5 bg-[#1D2847] hover:bg-[#2A3A63] text-slate-100 text-xs font-bold pixel-btn inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>ข้าม</span>
            </button>
          ) : tutorialStep === 'NEED_TEAM' && onGoToTeam ? null : (
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onClose();
              }}
              className="min-h-[36px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              aria-label="ปิดหน้าต่างสุ่มกาชา"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">ปิด</span>
            </button>
          )}
        </div>
      </header>

      {/* ==================== PHASES 1–5: PIXEL CINEMATIC STAGE ==================== */}
      {phase !== 'RESULT' && (
        <main
          className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-end overflow-hidden cursor-pointer select-none"
          onClick={handleStageTap}
          title="แตะเพื่อข้ามไปยังฉากถัดไป"
        >
          {/* Panel 1 & 2: Pixel Galaxy Vortex */}
          {(phase === 'VORTEX' || phase === 'PORTAL') && (
            <div className="absolute inset-0 flex items-center justify-center -translate-y-6 sm:-translate-y-8 pointer-events-none">
              <div className="gacha-vortex-spin w-[230px] h-[230px] sm:w-[340px] sm:h-[340px]">
                <PixelGalaxyVortex
                  accentHex={meta.accentHex}
                  lightningHex={meta.lightningHex}
                  isPortal={phase === 'PORTAL'}
                />
              </div>
              <div className="absolute gacha-vortex-spin-fast w-[140px] h-[140px] sm:w-[200px] sm:h-[200px] border-4 border-dashed border-cyan-300/75" />
            </div>
          )}

          {/* Panel 2: Pixel Octagon Portal Ring & Staircase Lightning */}
          {phase === 'PORTAL' && (
            <>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center -translate-y-6 sm:-translate-y-8">
                <div
                  className="gacha-portal-expand w-[210px] h-[210px] sm:w-[290px] sm:h-[290px] border-4 flex items-center justify-center pixel-notch-sm"
                  style={{
                    borderColor: '#67E8F9',
                    boxShadow: `0 0 0 4px #07090F, inset 0 0 28px ${meta.glowRgba}`,
                  }}
                >
                  <div
                    className="gacha-rune-spin w-[78%] h-[78%] border-4 border-dashed"
                    style={{ borderColor: meta.accentHex }}
                  />
                </div>
              </div>
              <PixelLightningArcs color={meta.lightningHex} />
            </>
          )}

          {/* Panel 3, 4, 5: Crisp Stepped Pixel Light Pillar */}
          {(phase === 'BEAM' || phase === 'SILHOUETTE' || phase === 'FLIP') && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center overflow-hidden">
              <div
                className="gacha-beam-erupt relative h-full w-40 sm:w-64 md:w-72 flex items-stretch justify-center"
                style={{ backgroundColor: meta.beamOuterHex, opacity: 0.72 }}
              >
                {/* Mid stepped beam band */}
                <div
                  className="h-full w-[72%] flex items-stretch justify-center"
                  style={{ backgroundColor: meta.beamMidHex }}
                >
                  {/* Crisp inner bright band */}
                  <div
                    className="h-full w-[62%] flex items-stretch justify-center"
                    style={{ backgroundColor: meta.beamCoreHex }}
                  >
                    {/* Center pure white pixel spine */}
                    <div className="h-full w-[45%] bg-white" />
                  </div>
                </div>
                {/* Pixel scan stripes rising in beam */}
                <div
                  className="absolute inset-0 opacity-28"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, #FFFFFF 0px, #FFFFFF 4px, transparent 4px, transparent 14px)',
                  }}
                />
              </div>

              {/* Pixel-stepped shockwave ring at base */}
              <div
                className="absolute bottom-11 sm:bottom-14 w-60 sm:w-[400px] h-10 sm:h-14 border-4 gacha-shockwave-ring"
                style={{ borderColor: meta.accentHex }}
              />
            </div>
          )}

          {/* Panel 3: Chunky Pixel Debris & Orbiting Pixel Cards */}
          {phase === 'BEAM' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
              {DEBRIS_CHUNKS.map((d, idx) => (
                <span
                  key={idx}
                  className="absolute bottom-14 bg-slate-400 border-2 border-[#07090F] gacha-debris-lift shadow-[inset_2px_2px_0_#E2E8F0,inset_-2px_-2px_0_#334155]"
                  style={{
                    left: `calc(50% + ${d.x})`,
                    width: `${d.size}px`,
                    height: `${d.size}px`,
                    animationDelay: d.delay,
                  }}
                />
              ))}
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="absolute gacha-orbit-card w-9 h-12 sm:w-11 sm:h-14 border-2 border-[#07090F] bg-[#1D2545] shadow-[inset_0_0_0_2px_#67E8F9,0_3px_0_#07090F] flex items-center justify-center"
                  style={{
                    animationDelay: `${i * -0.35}s`,
                  }}
                >
                  <span
                    className="w-3 h-3"
                    style={{
                      backgroundColor: meta.accentHex,
                      clipPath:
                        'polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)',
                    }}
                  />
                </div>
              ))}
              <PixelLightningArcs color={meta.lightningHex} />
            </div>
          )}

          {/* Panel 4: Pixel Silhouette + Stepped Pixel Wings */}
          {phase === 'SILHOUETTE' && (
            <div className="gacha-silhouette-rise relative z-20 flex flex-col items-center justify-center -mb-6 sm:-mb-8 pointer-events-none">
              <div className="relative flex items-center justify-center">
                <PixelEnergyWings color={meta.accentHex} />

                {/* Square pixel rune halo */}
                <div
                  className="absolute w-36 h-36 sm:w-52 sm:h-52 border-4 border-dashed gacha-rune-spin opacity-85"
                  style={{ borderColor: meta.accentHex }}
                />

                {/* Rider Silhouette */}
                <div className="relative gacha-silhouette-figure">
                  <div
                    style={{
                      filter: `brightness(0) drop-shadow(0 0 12px ${meta.accentHex})`,
                    }}
                  >
                    <PixelSprite
                      character={spotlightItem.char}
                      mode="FULL_BODY"
                      anim="IDLE"
                      size={146}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Panel 5: 3D Pixel Card Flip + Rider Reveal */}
          {phase === 'FLIP' && (
            <div className="relative z-20 flex items-center justify-center gap-4 sm:gap-8 -mb-5 sm:-mb-7 px-4 pointer-events-none">
              <div className="gacha-rider-pop flex flex-col items-center">
                <PixelSprite
                  character={spotlightItem.char}
                  mode="FULL_BODY"
                  anim="VICTORY"
                  size={150}
                  customImageUrl={save.heroes[spotlightItem.char.id]?.customFullBodyImage}
                />
              </div>

              <div className="gacha-card-flip-3d hidden sm:block">
                <RarityCharacterFrame
                  rarity={highestRarity}
                  size="md"
                  subLabel={spotlightItem.char.name}
                >
                  <PixelSprite
                    character={spotlightItem.char}
                    mode="FULL_BODY"
                    anim="IDLE"
                    size={96}
                    customImageUrl={save.heroes[spotlightItem.char.id]?.customFullBodyImage}
                  />
                </RarityCharacterFrame>
              </div>
            </div>
          )}

          <SummoningPedestal rarity={highestRarity} phase={phase} />

          {/* Crisp pixel caption box */}
          <div className="relative z-30 pb-3 sm:pb-5 pb-safe text-center px-4">
            <span
              className="inline-block px-3.5 py-1 bg-[#07090F]/88 pixel-frame text-xs sm:text-sm font-bold tracking-widest uppercase"
              style={{
                fontFamily: 'var(--font-display)',
                color: phase === 'VORTEX' ? '#CBD5E1' : meta.accentHex,
              }}
            >
              {phase === 'VORTEX' && 'พลังงานห้วงมิติกำลังหมุนวน...'}
              {phase === 'PORTAL' && 'เปิดประตูมิติอัญเชิญ!'}
              {phase === 'BEAM' && `${meta.label} ENERGY BURST!`}
              {phase === 'SILHOUETTE' && `${meta.starText} ${meta.titleTh}`}
              {phase === 'FLIP' && spotlightItem.char.name.toUpperCase()}
            </span>
          </div>
        </main>
      )}

      {/* ==================== PHASE 6: PIXEL RESULTS ==================== */}
      {phase === 'RESULT' && (
        <main className="relative z-20 flex-1 min-h-0 flex flex-col justify-between overflow-hidden px-3 sm:px-6 pb-2 sm:pb-4 pb-safe pl-safe pr-safe">
          {isSinglePull ? (
            <div className="gacha-single-result flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-8 lg:gap-12 overflow-y-auto py-1">
              <div className="bg-[#0B1022]/85 pixel-frame p-3 sm:p-4 text-center sm:text-left space-y-1 sm:space-y-1.5 max-w-xs shrink-0">
                <div
                  className={`text-2xl sm:text-4xl font-black tracking-wider ${activeSpotlightMeta.nameClass}`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {activeSpotlightMeta.label}
                </div>
                <div
                  className="text-sm sm:text-lg tracking-widest"
                  style={{ color: activeSpotlightMeta.accentHex }}
                >
                  {activeSpotlightMeta.starText}
                </div>
                <h2
                  className="text-lg sm:text-2xl font-bold text-white leading-tight drop-shadow-[0_2px_0_#07090F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {activeSpotlight.char.name}
                </h2>
                <div className="text-xs text-cyan-200 font-medium">
                  {activeSpotlight.char.title}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-[11px] font-mono">
                  <span className="text-slate-300 inline-flex items-center gap-1">
                    {activeSpotlight.char.role} · <ElementIcon element={activeSpotlight.char.element} size={14} /> {activeSpotlight.char.element}
                  </span>
                  <span
                    className={`px-2 py-0.5 border-2 border-[#07090F] font-bold shadow-[0_2px_0_#07090F] ${
                      activeSpotlight.isNew
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-[#1C1404]'
                    }`}
                  >
                    {activeSpotlight.isNew ? 'NEW!' : `+${activeSpotlight.shardsGained} SHARDS`}
                  </span>
                  {activeSpotlight.starglitterGained ? (
                    <span className="text-amber-200">+{activeSpotlight.starglitterGained}✦</span>
                  ) : null}
                </div>
                {activeSpotlight.pityOutcome &&
                  activeSpotlight.pityOutcome !== 'STANDARD' &&
                  activeSpotlight.char.rarity === 'UR' && (
                    <div
                      className={`text-[11px] font-mono font-bold ${
                        activeSpotlight.pityOutcome === 'LOST_50_50'
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {activeSpotlight.pityOutcome === 'GUARANTEED'
                        ? 'GUARANTEED 5★!'
                        : activeSpotlight.pityOutcome === 'WON_50_50'
                          ? 'WON 50/50!'
                          : '50/50 LOST · NEXT GUARANTEED'}
                    </div>
                  )}
              </div>

              <div className="flex items-center justify-center gap-3 sm:gap-7 shrink-0">
                <div className="relative flex flex-col items-center justify-end">
                  <div className="gacha-result-sprite relative z-20 -mb-5 sm:-mb-7">
                    <PixelSprite
                      character={activeSpotlight.char}
                      mode="FULL_BODY"
                      anim="VICTORY"
                      size={136}
                      customImageUrl={save.heroes[activeSpotlight.char.id]?.customFullBodyImage}
                    />
                  </div>
                  <SummoningPedestal rarity={activeSpotlight.char.rarity} phase="RESULT" compact />
                </div>

                <div className="gacha-result-card animate-summon-card shrink-0">
                  <RarityCharacterFrame
                    rarity={activeSpotlight.char.rarity}
                    size="md"
                    cornerTag={activeSpotlight.isNew ? 'NEW' : undefined}
                    subLabel={activeSpotlight.char.name}
                  >
                    <PixelSprite
                      character={activeSpotlight.char}
                      mode="FULL_BODY"
                      anim="IDLE"
                      size={88}
                      customImageUrl={save.heroes[activeSpotlight.char.id]?.customFullBodyImage}
                    />
                  </RarityCharacterFrame>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-center py-1">
              <div className="gacha-ten-grid grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 max-w-5xl w-full mx-auto px-1">
                {results.map((item, idx) => {
                  const isRevealed = idx < revealedCount;
                  const rMeta = RARITY_FRAME_META[item.char.rarity];

                  if (!isRevealed) {
                    return (
                      <button
                        key={`back-${idx}`}
                        type="button"
                        onClick={() => {
                          soundFx.gachaCardReveal(item.char.rarity, idx);
                          setRevealedCount((c) => Math.max(c, idx + 1));
                        }}
                        className="gacha-ten-card pixel-frame min-h-[144px] sm:min-h-[168px] bg-[#131B36] flex flex-col items-center justify-center gap-2 cursor-pointer"
                      >
                        <span
                          className="w-6 h-6 bg-cyan-300 animate-pulse"
                          style={{
                            clipPath:
                              'polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)',
                          }}
                        />
                        <span className="text-[10px] font-mono text-slate-200">แตะเปิด</span>
                      </button>
                    );
                  }

                  return (
                    <div key={`res-${item.char.id}-${idx}`} className="animate-summon-card">
                      <RarityCharacterFrame
                        rarity={item.char.rarity}
                        size="sm"
                        cornerTag={item.isNew ? 'NEW' : `+${item.shardsGained}`}
                        onClick={() => {
                          soundFx.tap();
                          setInspectedItem(item);
                        }}
                        className="gacha-ten-card"
                        footerContent={
                          <div className="space-y-0.5 px-0.5">
                            <div className="text-[10.5px] sm:text-[11px] font-bold text-white truncate drop-shadow-[0_1px_0_#07090F]">
                              {item.char.name}
                            </div>
                            <div
                              className="text-[8.5px] font-mono tracking-tight truncate"
                              style={{ color: rMeta.accentHex }}
                            >
                              {rMeta.starText}
                              {item.starglitterGained ? ` · +${item.starglitterGained}✦` : ''}
                            </div>
                          </div>
                        }
                      >
                        <span className="gacha-ten-sprite inline-flex">
                          <PixelSprite
                            character={item.char}
                            mode="FULL_BODY"
                            anim="VICTORY"
                            size={70}
                            customImageUrl={save.heroes[item.char.id]?.customFullBodyImage}
                          />
                        </span>
                      </RarityCharacterFrame>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pixel Action Footer */}
          <footer className="gacha-result-footer shrink-0 flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t-2 border-[#1E2942]">
            {!isSinglePull && revealedCount < results.length ? (
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[40px] sm:min-h-[44px] px-5 bg-[#232A42] hover:bg-[#2F3859] text-amber-200 text-xs sm:text-sm font-bold pixel-btn cursor-pointer"
              >
                เปิดทั้งหมด ({revealedCount}/{results.length})
              </button>
            ) : (
              <>
                {tutorialStep === 'NEED_TEAM' && onGoToTeam ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.buff();
                      onClose();
                      onGoToTeam();
                    }}
                    className="min-h-[42px] sm:min-h-[46px] px-6 bg-emerald-500 hover:bg-emerald-400 text-[#090A0F] font-black text-xs sm:text-sm pixel-btn inline-flex items-center gap-2 cursor-pointer ring-4 ring-emerald-200 animate-pulse shadow-[0_0_24px_rgba(16,185,129,0.5)]"
                  >
                    <Users className="w-4 h-4" />
                    <span>ไปจัดทีมต่อสู้ (ขั้นตอน 2/2) →</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        onClose();
                      }}
                      className="min-h-[40px] sm:min-h-[44px] min-w-[116px] sm:min-w-[140px] px-5 bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 text-[#1C1404] font-black text-xs sm:text-sm pixel-btn cursor-pointer"
                    >
                      ยืนยัน
                    </button>

                    {onWishAgain && (
                      <button
                        type="button"
                        disabled={!canWishAgain}
                        onClick={() => {
                          soundFx.tap();
                          onWishAgain();
                        }}
                        className="min-h-[40px] sm:min-h-[44px] min-w-[140px] sm:min-w-[172px] px-4 bg-[#EDE5D4] hover:bg-white disabled:opacity-45 text-[#222634] font-bold text-xs sm:text-sm pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>อธิษฐานอีกครั้ง ×{results.length}</span>
                        {wishAgainCostLabel && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-800">
                            <ItemIcon id={wishAgainUseTicket ? 'summonTicket' : 'gem'} size={14} />
                            <span>{wishAgainCostLabel}</span>
                          </span>
                        )}
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </footer>
        </main>
      )}

      {/* Pixel Spotlight Detail Inspector for x10 Cards */}
      {phase === 'RESULT' && !isSinglePull && inspectedItem && (
        <div
          className="fixed inset-0 z-[90] bg-black/82 flex items-center justify-center p-4"
          onClick={() => setInspectedItem(null)}
        >
          <div
            className="bg-[#0D1326] pixel-frame-gold p-4 sm:p-6 max-w-md w-full flex flex-col sm:flex-row items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <RarityCharacterFrame
              rarity={inspectedItem.char.rarity}
              size="md"
              cornerTag={inspectedItem.isNew ? 'NEW' : `+${inspectedItem.shardsGained}`}
              subLabel={inspectedItem.char.name}
            >
              <PixelSprite
                character={inspectedItem.char}
                mode="FULL_BODY"
                anim="VICTORY"
                size={96}
                customImageUrl={save.heroes[inspectedItem.char.id]?.customFullBodyImage}
              />
            </RarityCharacterFrame>
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
              <div
                className={`text-xl font-black ${RARITY_FRAME_META[inspectedItem.char.rarity].nameClass}`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {RARITY_FRAME_META[inspectedItem.char.rarity].label}
              </div>
              <div className="text-base font-bold text-white drop-shadow-[0_2px_0_#07090F]">
                {inspectedItem.char.name}
              </div>
              <div className="text-xs text-cyan-200">{inspectedItem.char.title}</div>
              <div className="text-[11px] font-mono text-slate-300 inline-flex items-center gap-1">
                {inspectedItem.char.role} · <ElementIcon element={inspectedItem.char.element} size={13} /> {inspectedItem.char.element}
              </div>
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                className="mt-2 min-h-[36px] px-4 bg-amber-400 text-[#090B14] font-bold text-xs pixel-btn cursor-pointer"
              >
                ปิดตัวอย่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

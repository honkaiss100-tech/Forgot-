import React from 'react';
import { ItemIcon } from './ItemIcon';

interface ShopGemArtworkProps {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  compact?: boolean;
}

const TIER_GLOW: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, transparent 68%)',
  2: 'radial-gradient(circle, rgba(34,211,238,0.34) 0%, transparent 70%)',
  3: 'radial-gradient(circle, rgba(129,140,248,0.38) 0%, transparent 70%)',
  4: 'radial-gradient(circle, rgba(250,204,21,0.36) 0%, transparent 72%)',
  5: 'radial-gradient(circle, rgba(249,115,22,0.40) 0%, transparent 72%)',
  6: 'radial-gradient(circle, rgba(232,121,249,0.45) 0%, rgba(56,189,248,0.22) 45%, transparent 74%)',
};

const TIER_RING: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'border-sky-400/25',
  2: 'border-cyan-300/35',
  3: 'border-indigo-300/45',
  4: 'border-amber-300/50',
  5: 'border-orange-300/55',
  6: 'border-fuchsia-300/65',
};

/**
 * Escalating pixel-art crystal showcase using ONLY the game's existing rider_gem
 * and rider_gem_cluster assets. Crisp pixelated scaling — no blurry enlargement.
 */
export const ShopGemArtwork: React.FC<ShopGemArtworkProps> = ({ tier, compact = false }) => {
  const boxClass = compact ? 'w-20 h-16' : 'w-24 h-20 sm:w-28 sm:h-22';
  const mainSize = compact ? 32 : tier >= 5 ? 44 : tier >= 3 ? 40 : 34;
  const wingSize = compact ? 18 : 22;

  return (
    <div
      className={`relative ${boxClass} flex items-center justify-center shrink-0 select-none`}
      aria-hidden="true"
    >
      {/* Pedestal glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: TIER_GLOW[tier] }}
      />

      {/* Geometric pixel frame ring for higher tiers */}
      {tier >= 3 && (
        <div
          className={`absolute w-12 h-12 sm:w-14 sm:h-14 border ${TIER_RING[tier]} rotate-45 pointer-events-none`}
        />
      )}
      {tier >= 5 && (
        <div
          className={`absolute w-16 h-16 sm:w-[70px] sm:h-[70px] border border-dashed ${TIER_RING[tier]} pointer-events-none`}
        />
      )}

      {/* Left/Right supporting crystals scaling with package tier */}
      {tier >= 2 && (
        <ItemIcon
          id={tier >= 5 ? 'gemCluster' : 'gem'}
          size={wingSize}
          className={`pixelated absolute left-2 sm:left-3 bottom-3 opacity-85 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] ${
            tier >= 4 ? '-rotate-12' : ''
          }`}
        />
      )}
      {tier >= 3 && (
        <ItemIcon
          id={tier >= 5 ? 'gemCluster' : 'gem'}
          size={wingSize}
          className={`pixelated absolute right-2 sm:right-3 bottom-3 opacity-85 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] ${
            tier >= 4 ? 'rotate-12' : ''
          }`}
        />
      )}
      {tier >= 4 && (
        <ItemIcon
          id="gem"
          size={compact ? 14 : 18}
          className="pixelated absolute left-4 top-2 opacity-80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
        />
      )}
      {tier >= 5 && (
        <ItemIcon
          id="gem"
          size={compact ? 14 : 18}
          className="pixelated absolute right-4 top-2 opacity-80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
        />
      )}
      {tier === 6 && (
        <ItemIcon
          id="gem"
          size={compact ? 16 : 20}
          className="pixelated absolute top-0.5 left-1/2 -translate-x-1/2 drop-shadow-[0_0_8px_rgba(232,121,249,0.85)]"
        />
      )}

      {/* Central main crystal / cluster */}
      <ItemIcon
        id={tier >= 3 ? 'gemCluster' : 'gem'}
        size={mainSize}
        className="pixelated relative z-10 drop-shadow-[0_5px_10px_rgba(0,0,0,0.8)]"
      />

      {/* Crisp pixel sparkles */}
      <span
        className={`shop-sparkle absolute top-2 right-3 w-1.5 h-1.5 bg-white ${
          tier >= 4 ? 'shadow-[0_0_6px_#FDE047]' : 'shadow-[0_0_5px_#38BDF8]'
        }`}
      />
      {tier >= 3 && (
        <span
          className="shop-sparkle shop-sparkle-delay absolute bottom-2 left-4 w-1 h-1 bg-cyan-200 shadow-[0_0_5px_#22D3EE]"
        />
      )}
      {tier === 6 && (
        <span
          className="shop-sparkle shop-sparkle-delay2 absolute top-5 left-2 w-1.5 h-1.5 bg-fuchsia-200 shadow-[0_0_8px_#F0ABFC]"
        />
      )}

      {/* Holographic floor bar */}
      <div
        className={`absolute bottom-1 w-12 sm:w-16 h-[2px] ${
          tier === 6
            ? 'bg-gradient-to-r from-transparent via-fuchsia-300 to-transparent'
            : tier >= 4
              ? 'bg-gradient-to-r from-transparent via-amber-300 to-transparent'
              : 'bg-gradient-to-r from-transparent via-cyan-300 to-transparent'
        }`}
      />
    </div>
  );
};

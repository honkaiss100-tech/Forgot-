import React from 'react';
import { ChessTraitId } from '../../data/riderChessData';

interface ChessItemPixelIconProps {
  itemId: string;
  size?: number;
  className?: string;
}

/**
 * Crisp 16x16 pixel-art SVG icons for original Pixel Rider Heroes Chess items.
 * Replaces generic Unicode emojis and third-party icons.
 */
export const ChessItemPixelIcon: React.FC<ChessItemPixelIconProps> = ({
  itemId,
  size = 24,
  className = '',
}) => {
  const renderArt = () => {
    switch (itemId) {
      case 'sword': // Buster Edge
        return (
          <>
            <rect x="11" y="2" width="3" height="2" fill="#FEE2E2" />
            <rect x="10" y="3" width="3" height="2" fill="#F87171" />
            <rect x="8" y="5" width="4" height="2" fill="#EF4444" />
            <rect x="6" y="7" width="4" height="2" fill="#FCA5A5" />
            <rect x="5" y="8" width="3" height="2" fill="#DC2626" />
            <rect x="3" y="8" width="5" height="2" fill="#FBBF24" />
            <rect x="6" y="10" width="2" height="3" fill="#D97706" />
            <rect x="2" y="12" width="3" height="2" fill="#78350F" />
            <rect x="1" y="13" width="2" height="2" fill="#FDE047" />
          </>
        );
      case 'bow': // Accel Coil
        return (
          <>
            <rect x="3" y="3" width="10" height="2" fill="#4D7C0F" />
            <rect x="2" y="5" width="12" height="6" fill="#1A2E05" />
            <rect x="4" y="5" width="8" height="2" fill="#BEF264" />
            <rect x="3" y="7" width="10" height="2" fill="#84CC16" />
            <rect x="4" y="9" width="8" height="2" fill="#4ADE80" />
            <rect x="3" y="11" width="10" height="2" fill="#3F6212" />
            <rect x="7" y="4" width="2" height="8" fill="#ECFCCB" />
            <rect x="12" y="6" width="2" height="4" fill="#FDE047" />
            <rect x="2" y="6" width="2" height="4" fill="#FDE047" />
          </>
        );
      case 'rod': // Prism Shard
        return (
          <>
            <rect x="7" y="1" width="2" height="2" fill="#F5D0FE" />
            <rect x="5" y="3" width="6" height="3" fill="#E879F9" />
            <rect x="4" y="6" width="8" height="4" fill="#A855F7" />
            <rect x="6" y="5" width="3" height="3" fill="#FFFFFF" />
            <rect x="5" y="10" width="6" height="3" fill="#7E22CE" />
            <rect x="7" y="13" width="2" height="2" fill="#581C87" />
            <rect x="11" y="4" width="1" height="2" fill="#F0ABFC" />
            <rect x="3" y="9" width="1" height="2" fill="#E9D5FF" />
          </>
        );
      case 'vest': // Alloy Plate
        return (
          <>
            <rect x="3" y="2" width="10" height="2" fill="#E0F2FE" />
            <rect x="2" y="4" width="12" height="6" fill="#38BDF8" />
            <rect x="4" y="5" width="8" height="4" fill="#0284C7" />
            <rect x="6" y="4" width="4" height="7" fill="#BAE6FD" />
            <rect x="3" y="10" width="10" height="3" fill="#0369A1" />
            <rect x="5" y="13" width="6" height="2" fill="#0C4A6E" />
            <rect x="7" y="6" width="2" height="2" fill="#FDE047" />
          </>
        );
      case 'belt': // Buckle Frame
        return (
          <>
            <rect x="1" y="6" width="4" height="4" fill="#78350F" />
            <rect x="11" y="6" width="4" height="4" fill="#78350F" />
            <rect x="1" y="7" width="14" height="2" fill="#B45309" />
            <rect x="4" y="4" width="8" height="8" fill="#F59E0B" />
            <rect x="5" y="5" width="6" height="6" fill="#1E293B" />
            <rect x="6" y="6" width="4" height="4" fill="#FDE047" />
            <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
          </>
        );
      case 'driver_key': // Driver Emblem Key (replaces Golden Spatula)
        return (
          <>
            <rect x="5" y="1" width="6" height="2" fill="#FEF08A" />
            <rect x="3" y="3" width="10" height="4" fill="#F59E0B" />
            <rect x="5" y="4" width="6" height="2" fill="#FFFFFF" />
            <rect x="6" y="7" width="4" height="7" fill="#FBBF24" />
            <rect x="7" y="7" width="2" height="7" fill="#FEF9C3" />
            <rect x="10" y="9" width="3" height="2" fill="#F59E0B" />
            <rect x="10" y="12" width="2" height="2" fill="#D97706" />
            <rect x="4" y="13" width="8" height="2" fill="#B45309" />
          </>
        );
      case 'tacticians-crown': // Sovereign Belt (+1 team cap)
        return (
          <>
            <rect x="1" y="5" width="14" height="7" fill="#92400E" />
            <rect x="2" y="6" width="12" height="5" fill="#F59E0B" />
            <rect x="3" y="2" width="2" height="4" fill="#FEF08A" />
            <rect x="7" y="1" width="2" height="5" fill="#FFFFFF" />
            <rect x="11" y="2" width="2" height="4" fill="#FEF08A" />
            <rect x="5" y="5" width="6" height="6" fill="#0F172A" />
            <rect x="6" y="6" width="4" height="4" fill="#22D3EE" />
            <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
            <rect x="2" y="12" width="12" height="2" fill="#78350F" />
          </>
        );
      case 'emblem-phase1': // Genesis Seal
        return (
          <>
            <rect x="3" y="2" width="10" height="12" fill="#78350F" />
            <rect x="4" y="3" width="8" height="10" fill="#F59E0B" />
            <rect x="5" y="4" width="6" height="8" fill="#1C1917" />
            <rect x="5" y="4" width="2" height="3" fill="#FDE047" />
            <rect x="9" y="4" width="2" height="3" fill="#FDE047" />
            <rect x="6" y="6" width="4" height="4" fill="#EF4444" />
            <rect x="7" y="7" width="2" height="2" fill="#FEF08A" />
          </>
        );
      case 'emblem-neo': // Neo-Link Seal
        return (
          <>
            <rect x="3" y="2" width="10" height="12" fill="#831843" />
            <rect x="4" y="3" width="8" height="10" fill="#EC4899" />
            <rect x="5" y="4" width="6" height="8" fill="#1F2937" />
            <rect x="5" y="5" width="3" height="6" fill="#22D3EE" />
            <rect x="8" y="5" width="3" height="6" fill="#F472B6" />
            <rect x="7" y="6" width="2" height="4" fill="#FFFFFF" />
          </>
        );
      case 'emblem-myth': // Dreamcraft Seal
        return (
          <>
            <rect x="3" y="2" width="10" height="12" fill="#3B0764" />
            <rect x="4" y="3" width="8" height="10" fill="#A855F7" />
            <rect x="5" y="4" width="6" height="8" fill="#0F172A" />
            <rect x="6" y="5" width="5" height="6" fill="#E9D5FF" />
            <rect x="8" y="6" width="3" height="4" fill="#0F172A" />
            <rect x="5" y="7" width="2" height="2" fill="#FDE047" />
          </>
        );
      case 'emblem-reiwa': // New-Era Seal
        return (
          <>
            <rect x="3" y="2" width="10" height="12" fill="#164E63" />
            <rect x="4" y="3" width="8" height="10" fill="#22D3EE" />
            <rect x="5" y="4" width="6" height="8" fill="#082F49" />
            <rect x="6" y="5" width="4" height="2" fill="#FEF08A" />
            <rect x="5" y="7" width="6" height="2" fill="#A3E635" />
            <rect x="6" y="9" width="4" height="2" fill="#FFFFFF" />
          </>
        );
      case 'emblem-vanguard': // Bulwark Seal
        return (
          <>
            <rect x="2" y="2" width="12" height="9" fill="#0C4A6E" />
            <rect x="3" y="3" width="10" height="7" fill="#38BDF8" />
            <rect x="5" y="4" width="6" height="6" fill="#E0F2FE" />
            <rect x="4" y="11" width="8" height="2" fill="#0284C7" />
            <rect x="6" y="13" width="4" height="2" fill="#0C4A6E" />
            <rect x="7" y="5" width="2" height="5" fill="#0284C7" />
          </>
        );
      case 'rising-calibur': // Crimson Breaker
        return (
          <>
            <rect x="11" y="1" width="4" height="3" fill="#FEF2F2" />
            <rect x="9" y="3" width="4" height="3" fill="#EF4444" />
            <rect x="7" y="5" width="4" height="3" fill="#F87171" />
            <rect x="5" y="7" width="4" height="3" fill="#DC2626" />
            <rect x="2" y="7" width="6" height="2" fill="#FDE047" />
            <rect x="4" y="9" width="3" height="4" fill="#B91C1C" />
            <rect x="1" y="12" width="4" height="3" fill="#450A0A" />
            <rect x="10" y="6" width="2" height="2" fill="#FDE047" />
          </>
        );
      case 'magnum-accelerator': // Overdrive Repeater
        return (
          <>
            <rect x="2" y="5" width="12" height="4" fill="#F59E0B" />
            <rect x="3" y="6" width="10" height="2" fill="#FEF08A" />
            <rect x="13" y="6" width="2" height="2" fill="#EF4444" />
            <rect x="3" y="9" width="4" height="5" fill="#78350F" />
            <rect x="7" y="9" width="3" height="3" fill="#475569" />
            <rect x="5" y="3" width="4" height="2" fill="#94A3B8" />
          </>
        );
      case 'sovereign-arcle': // Astral Reactor
        return (
          <>
            <rect x="4" y="2" width="8" height="12" fill="#4C1D95" />
            <rect x="3" y="4" width="10" height="8" fill="#A855F7" />
            <rect x="5" y="5" width="6" height="6" fill="#E879F9" />
            <rect x="6" y="6" width="4" height="4" fill="#FFFFFF" />
            <rect x="2" y="7" width="2" height="2" fill="#FDE047" />
            <rect x="12" y="7" width="2" height="2" fill="#FDE047" />
            <rect x="7" y="1" width="2" height="2" fill="#FDE047" />
            <rect x="7" y="13" width="2" height="2" fill="#FDE047" />
          </>
        );
      case 'pandora-aegis': // Fortress Harness
        return (
          <>
            <rect x="2" y="2" width="12" height="10" fill="#0C4A6E" />
            <rect x="3" y="3" width="10" height="8" fill="#38BDF8" />
            <rect x="4" y="4" width="8" height="6" fill="#1E293B" />
            <rect x="6" y="4" width="4" height="8" fill="#BAE6FD" />
            <rect x="4" y="6" width="8" height="2" fill="#FDE047" />
            <rect x="5" y="12" width="6" height="2" fill="#0284C7" />
          </>
        );
      case 'clock-up-guisarme': // Tachyon Lance
        return (
          <>
            <rect x="8" y="1" width="2" height="4" fill="#E0F2FE" />
            <rect x="7" y="2" width="4" height="3" fill="#22D3EE" />
            <rect x="6" y="5" width="4" height="4" fill="#06B6D4" />
            <rect x="7" y="9" width="2" height="6" fill="#FDE047" />
            <rect x="4" y="6" width="2" height="2" fill="#C084FC" />
            <rect x="10" y="6" width="2" height="2" fill="#C084FC" />
          </>
        );
      case 'crimson-smash-edge': // Sanguine Fang
        return (
          <>
            <rect x="5" y="1" width="6" height="3" fill="#FFE4E6" />
            <rect x="4" y="4" width="8" height="4" fill="#FB7185" />
            <rect x="5" y="8" width="6" height="3" fill="#E11D48" />
            <rect x="6" y="11" width="4" height="3" fill="#881337" />
            <rect x="7" y="14" width="2" height="1" fill="#4C0519" />
            <rect x="6" y="5" width="2" height="2" fill="#FFFFFF" />
          </>
        );
      case 'titan-zecter-shield': // Valkyrie Guard
        return (
          <>
            <rect x="2" y="3" width="12" height="10" fill="#1E3A8A" />
            <rect x="3" y="4" width="10" height="8" fill="#60A5FA" />
            <rect x="5" y="5" width="6" height="6" fill="#0F172A" />
            <rect x="6" y="6" width="4" height="4" fill="#38BDF8" />
            <rect x="1" y="6" width="2" height="4" fill="#FDE047" />
            <rect x="13" y="6" width="2" height="4" fill="#FDE047" />
          </>
        );
      case 'mirage-gem-staff': // Echo Prism Rod
        return (
          <>
            <rect x="6" y="1" width="4" height="4" fill="#DDD6FE" />
            <rect x="5" y="2" width="6" height="3" fill="#A78BFA" />
            <rect x="7" y="2" width="2" height="2" fill="#FFFFFF" />
            <rect x="7" y="5" width="2" height="10" fill="#6D28D9" />
            <rect x="5" y="7" width="6" height="2" fill="#FDE047" />
            <rect x="6" y="13" width="4" height="2" fill="#4C1D95" />
          </>
        );
      case 'guardian-rideblade': // Phoenix Buckle
        return (
          <>
            <rect x="1" y="5" width="14" height="6" fill="#B45309" />
            <rect x="2" y="4" width="12" height="4" fill="#F59E0B" />
            <rect x="3" y="2" width="3" height="3" fill="#FEF08A" />
            <rect x="10" y="2" width="3" height="3" fill="#FEF08A" />
            <rect x="5" y="5" width="6" height="6" fill="#EF4444" />
            <rect x="6" y="6" width="4" height="4" fill="#FEF08A" />
            <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
          </>
        );
      case 'hyper-drive-boots': // Turbo Greaves
        return (
          <>
            <rect x="5" y="2" width="5" height="6" fill="#4ADE80" />
            <rect x="4" y="8" width="9" height="4" fill="#16A34A" />
            <rect x="3" y="12" width="11" height="2" fill="#052E16" />
            <rect x="1" y="4" width="4" height="2" fill="#FEF08A" />
            <rect x="2" y="7" width="3" height="2" fill="#86EFAC" />
            <rect x="8" y="9" width="3" height="2" fill="#DCFCE7" />
          </>
        );
      case 'chrono-locket': // Chrono Barrier
        return (
          <>
            <rect x="5" y="1" width="6" height="2" fill="#FDE047" />
            <rect x="3" y="3" width="10" height="10" fill="#312E81" />
            <rect x="4" y="4" width="8" height="8" fill="#818CF8" />
            <rect x="5" y="5" width="6" height="6" fill="#E0E7FF" />
            <rect x="7" y="5" width="2" height="4" fill="#1E1B4B" />
            <rect x="7" y="8" width="3" height="2" fill="#1E1B4B" />
            <rect x="5" y="13" width="6" height="2" fill="#FDE047" />
          </>
        );
      default:
        return (
          <>
            <rect x="3" y="3" width="10" height="10" fill="#475569" />
            <rect x="5" y="5" width="6" height="6" fill="#94A3B8" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderArt()}
    </svg>
  );
};

interface ChessChipPixelIconProps {
  tier: 'SILVER' | 'GOLD' | 'PRISMATIC';
  size?: number;
  className?: string;
}

/**
 * Crisp 16x16 pixel-art Overclock Chip icon for Rider Chess Augments.
 */
export const ChessChipPixelIcon: React.FC<ChessChipPixelIconProps> = ({
  tier,
  size = 24,
  className = '',
}) => {
  const outer = tier === 'PRISMATIC' ? '#E879F9' : tier === 'GOLD' ? '#FBBF24' : '#CBD5E1';
  const body = tier === 'PRISMATIC' ? '#581C87' : tier === 'GOLD' ? '#78350F' : '#334155';
  const core = tier === 'PRISMATIC' ? '#22D3EE' : tier === 'GOLD' ? '#FEF08A' : '#E2E8F0';
  const pin = tier === 'PRISMATIC' ? '#FDE047' : tier === 'GOLD' ? '#F59E0B' : '#94A3B8';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Pins */}
      <rect x="4" y="1" width="2" height="2" fill={pin} />
      <rect x="7" y="1" width="2" height="2" fill={pin} />
      <rect x="10" y="1" width="2" height="2" fill={pin} />
      <rect x="4" y="13" width="2" height="2" fill={pin} />
      <rect x="7" y="13" width="2" height="2" fill={pin} />
      <rect x="10" y="13" width="2" height="2" fill={pin} />
      <rect x="1" y="4" width="2" height="2" fill={pin} />
      <rect x="1" y="7" width="2" height="2" fill={pin} />
      <rect x="1" y="10" width="2" height="2" fill={pin} />
      <rect x="13" y="4" width="2" height="2" fill={pin} />
      <rect x="13" y="7" width="2" height="2" fill={pin} />
      <rect x="13" y="10" width="2" height="2" fill={pin} />
      {/* Body */}
      <rect x="3" y="3" width="10" height="10" fill={outer} />
      <rect x="4" y="4" width="8" height="8" fill={body} />
      <rect x="6" y="6" width="4" height="4" fill={core} />
      <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
    </svg>
  );
};

interface ChessTraitPixelIconProps {
  traitId: ChessTraitId;
  color: string;
  size?: number;
}

export const ChessTraitPixelIcon: React.FC<ChessTraitPixelIconProps> = ({
  traitId,
  color,
  size = 14,
}) => {
  const renderShape = () => {
    switch (traitId) {
      case 'PHASE_1':
        return (
          <>
            <rect x="4" y="2" width="2" height="4" fill={color} />
            <rect x="10" y="2" width="2" height="4" fill={color} />
            <rect x="4" y="6" width="8" height="6" fill={color} />
            <rect x="6" y="8" width="4" height="2" fill="#090A0F" />
          </>
        );
      case 'NEO_HEISEI':
        return (
          <>
            <rect x="3" y="3" width="10" height="10" fill={color} />
            <rect x="5" y="5" width="6" height="6" fill="#090A0F" />
            <rect x="7" y="4" width="2" height="8" fill={color} />
          </>
        );
      case 'REIWA':
        return (
          <>
            <rect x="7" y="2" width="2" height="12" fill={color} />
            <rect x="2" y="7" width="12" height="2" fill={color} />
            <rect x="5" y="5" width="6" height="6" fill={color} />
            <rect x="7" y="7" width="2" height="2" fill="#090A0F" />
          </>
        );
      case 'MYTH':
        return (
          <>
            <rect x="5" y="2" width="6" height="12" fill={color} />
            <rect x="8" y="4" width="4" height="8" fill="#090A0F" />
            <rect x="4" y="6" width="2" height="4" fill="#FDE047" />
          </>
        );
      case 'VANGUARD':
        return (
          <>
            <rect x="3" y="2" width="10" height="7" fill={color} />
            <rect x="4" y="9" width="8" height="3" fill={color} />
            <rect x="6" y="12" width="4" height="2" fill={color} />
          </>
        );
      case 'BRUISER':
        return (
          <>
            <rect x="4" y="5" width="8" height="7" fill={color} />
            <rect x="3" y="4" width="3" height="4" fill={color} />
            <rect x="10" y="4" width="3" height="4" fill={color} />
            <rect x="6" y="7" width="4" height="3" fill="#090A0F" />
          </>
        );
      case 'ASSASSIN':
        return (
          <>
            <rect x="10" y="2" width="3" height="3" fill={color} />
            <rect x="7" y="5" width="4" height="4" fill={color} />
            <rect x="4" y="8" width="4" height="4" fill={color} />
            <rect x="2" y="11" width="3" height="3" fill={color} />
          </>
        );
      case 'SHARPSHOOTER':
        return (
          <>
            <rect x="7" y="1" width="2" height="14" fill={color} />
            <rect x="1" y="7" width="14" height="2" fill={color} />
            <rect x="5" y="5" width="6" height="6" fill="#090A0F" />
            <rect x="7" y="7" width="2" height="2" fill={color} />
          </>
        );
      case 'ARCANIST':
      default:
        return (
          <>
            <rect x="6" y="2" width="4" height="4" fill={color} />
            <rect x="4" y="6" width="8" height="4" fill={color} />
            <rect x="6" y="10" width="4" height="4" fill={color} />
          </>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
      {renderShape()}
    </svg>
  );
};

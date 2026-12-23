import React from 'react';
import { ArenaLeague } from '../types/game';

export const ARENA_RANK_ICON_SRC: Record<ArenaLeague, string> = {
  Bronze: '/assets/rank_icons/bronze.png',
  Silver: '/assets/rank_icons/silver.png',
  Gold: '/assets/rank_icons/gold.png',
  Diamond: '/assets/rank_icons/diamond.png',
  Champion: '/assets/rank_icons/champion.png',
};

interface ArenaRankIconProps {
  league: ArenaLeague;
  size?: number;
  className?: string;
}

export const ArenaRankIcon: React.FC<ArenaRankIconProps> = ({
  league,
  size = 32,
  className = '',
}) => {
  return (
    <img
      src={ARENA_RANK_ICON_SRC[league]}
      alt={`${league} Rank Emblem`}
      width={size}
      height={size}
      loading="eager"
      draggable={false}
      className={`shrink-0 object-contain select-none [image-rendering:pixelated] ${className}`}
    />
  );
};

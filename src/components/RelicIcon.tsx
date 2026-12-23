import React, { useId, useMemo } from 'react';
import { Crown, HardHat, Shield, Sword } from 'lucide-react';
import { RELIC_SET_MAP, RELIC_SLOT_META } from '../data/relics';
import { getRelicPixelDataUrl, RIDER_RELIC_VISUALS } from '../data/relicPixelArt';
import { EquipSlot, EquipmentItem, Rarity, RelicSetId } from '../types/game';
import { RARITY_COLORS } from '../utils/gameLogic';
import {
  CREST_STYLES,
  OrnatePixelSquareFrameSvg,
  RARITY_FRAME_META,
} from './RarityCharacterFrame';

interface RelicIconProps {
  item?: Pick<EquipmentItem, 'slot' | 'rarity' | 'setId' | 'name'> | null;
  setId?: RelicSetId;
  slot?: EquipSlot;
  rarity?: Rarity;
  size?: number;
  showSlotBadge?: boolean;
  showRarityFrame?: boolean;
  showRiderTag?: boolean;
  className?: string;
}

const SLOT_BADGE_COLORS: Record<EquipSlot, string> = {
  helm: 'bg-sky-950/95 text-sky-200 border-sky-400/75',
  weapon: 'bg-amber-950/95 text-amber-200 border-amber-400/75',
  armor: 'bg-emerald-950/95 text-emerald-200 border-emerald-400/75',
  relic: 'bg-violet-950/95 text-violet-200 border-violet-400/75',
};

const SPARKLE_SPOTS = [
  { top: '18%', left: '16%', s: 4, delay: '0s', dur: '1.9s' },
  { top: '22%', left: '78%', s: 4, delay: '0.5s', dur: '2.2s' },
  { top: '70%', left: '18%', s: 4, delay: '0.9s', dur: '2.0s' },
  { top: '68%', left: '78%', s: 4, delay: '0.3s', dur: '2.1s' },
];

function FallbackSlotIcon({ slot, className }: { slot: EquipSlot; className?: string }) {
  if (slot === 'weapon') return <Sword className={className} />;
  if (slot === 'armor') return <Shield className={className} />;
  if (slot === 'helm') return <HardHat className={className} />;
  return <Crown className={className} />;
}

export const RelicIcon: React.FC<RelicIconProps> = ({
  item,
  setId,
  slot,
  rarity,
  size = 48,
  showSlotBadge = true,
  showRarityFrame = true,
  showRiderTag = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const resolvedSetId = item?.setId || setId;
  const resolvedSlot: EquipSlot = item?.slot || slot || 'weapon';
  const resolvedRarity: Rarity | undefined = item?.rarity || rarity;
  const setDef = resolvedSetId ? RELIC_SET_MAP[resolvedSetId] : undefined;
  const rc = resolvedRarity ? RARITY_COLORS[resolvedRarity] : null;
  const frameMeta = resolvedRarity ? RARITY_FRAME_META[resolvedRarity] : null;
  const visual = resolvedSetId ? RIDER_RELIC_VISUALS[resolvedSetId] : null;

  const pixelUrl = useMemo(
    () => (resolvedSetId ? getRelicPixelDataUrl(resolvedSetId, resolvedSlot) : ''),
    [resolvedSetId, resolvedSlot]
  );

  const imgSrc = pixelUrl || setDef?.iconUrl || '';
  const hasOrnateFrame = Boolean(showRarityFrame && frameMeta && resolvedRarity);
  const isCompact = size < 44;
  const innerSize = hasOrnateFrame ? Math.max(18, Math.round(size * 0.78)) : size;
  const showCrest = hasOrnateFrame && !showSlotBadge && size >= 40;
  const showSparkles =
    hasOrnateFrame &&
    size >= 40 &&
    (resolvedRarity === 'SECRET' || resolvedRarity === 'UR' || resolvedRarity === 'SSR' || resolvedRarity === 'SR');

  return (
    <div
      style={{
        width: size,
        height: size,
        ...(hasOrnateFrame && frameMeta
          ? {
              filter: isCompact
                ? `drop-shadow(0 2px 0 #07090F) drop-shadow(0 0 5px ${frameMeta.glowRgba})`
                : `drop-shadow(0 3px 0 #07090F) drop-shadow(0 0 9px ${frameMeta.glowRgba})`,
            }
          : {}),
      }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none pixelated ${className}`}
    >
      {/* Matching RarityCharacterFrame inner radial backdrop + pixel grid dither */}
      {hasOrnateFrame && frameMeta && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2px] pixel-notch-sm"
            style={{
              background: frameMeta.innerBg,
              boxShadow: 'inset 0 0 12px rgba(0,0,0,0.55)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4px] opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)',
              backgroundSize: isCompact ? '5px 5px' : '6px 6px',
            }}
          />
          {resolvedRarity === 'SECRET' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4px] opacity-40 frame-rainbow-shimmer"
            />
          )}
        </>
      )}

      {/* Twinkling crisp pixel cross sparkles */}
      {showSparkles && resolvedRarity && (
        <div className="pointer-events-none absolute inset-1.5 overflow-hidden" aria-hidden="true">
          {SPARKLE_SPOTS.slice(0, resolvedRarity === 'SECRET' ? 4 : resolvedRarity === 'UR' ? 3 : 2).map(
            (sp, i) => (
              <span
                key={i}
                className="absolute frame-sparkle-twinkle"
                style={{
                  top: sp.top,
                  left: sp.left,
                  width: `${sp.s}px`,
                  height: `${sp.s}px`,
                  animationDelay: sp.delay,
                  animationDuration: sp.dur,
                  background:
                    resolvedRarity === 'SECRET'
                      ? i % 2 === 0
                        ? '#FFFFFF'
                        : '#A5F3FC'
                      : resolvedRarity === 'SR'
                        ? '#E9D5FF'
                        : '#FEF08A',
                  clipPath:
                    'polygon(35% 0%, 65% 0%, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0% 65%, 0% 35%, 35% 35%)',
                }}
              />
            )
          )}
        </div>
      )}

      {/* Ornate 16-bit pixel SVG frame matching RarityCharacterFrame */}
      {hasOrnateFrame && resolvedRarity && (
        <OrnatePixelSquareFrameSvg rarity={resolvedRarity} uid={uid} compact={isCompact} />
      )}

      {/* Crisp Pixel-Art Relic Model */}
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={item?.name || setDef?.pieces[resolvedSlot]?.name || setDef?.name || 'Relic'}
          draggable={false}
          style={{ width: innerSize, height: innerSize, imageRendering: 'pixelated' }}
          className="relative z-[5] pixelated object-contain drop-shadow-[0_2px_0_rgba(0,0,0,0.65)]"
        />
      ) : (
        <FallbackSlotIcon
          slot={resolvedSlot}
          className={`relative z-[5] w-2/3 h-2/3 ${rc?.text || 'text-amber-300'}`}
        />
      )}

      {/* Optional compact Rider name tag on top */}
      {showRiderTag && visual && (
        <span
          style={{
            borderColor: visual.frameBorder,
            color: visual.frameBorder,
          }}
          className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-20 px-1 py-px bg-[#090B14]/95 border text-[7px] leading-none font-mono font-bold whitespace-nowrap tracking-tight"
        >
          {visual.badgeText}
        </span>
      )}

      {/* Bottom Rarity Crest Plate (matches RarityCharacterFrame bottom crest!) */}
      {showCrest && resolvedRarity && frameMeta && (
        <span
          className={`absolute left-1/2 -translate-x-1/2 -bottom-1.5 z-30 font-mono font-black uppercase whitespace-nowrap leading-none ${CREST_STYLES[resolvedRarity]} ${
            size >= 54 ? 'text-[7.5px] px-1.5 py-0.5 tracking-wider' : 'text-[6.5px] px-1 py-px tracking-tight'
          }`}
        >
          {frameMeta.label}
        </span>
      )}

      {/* Slot Badge (HEAD / GLOVE / ARMOR / BOOTS) */}
      {showSlotBadge && (
        <span
          className={`absolute -bottom-1 -right-1 z-30 px-1 py-px text-[7px] leading-none font-mono font-bold border tracking-tight ${SLOT_BADGE_COLORS[resolvedSlot]}`}
        >
          {RELIC_SLOT_META[resolvedSlot].shortLabel}
        </span>
      )}
    </div>
  );
};

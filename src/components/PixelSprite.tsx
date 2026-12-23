import React, { memo, useEffect, useRef } from 'react';
import { isEvoltoBlackHoleBoss, subscribeEvoltoSpritesLoaded } from '../data/evoltoAnimSprites';
import { subscribeGhostSpritesLoaded } from '../data/ghostSpriteAssets';
import { subscribeDriveSpritesLoaded } from '../data/driveSpriteAssets';
import { subscribeBladeSpritesLoaded } from '../data/bladeHdAssets';
import { subscribeZioSpritesLoaded } from '../data/zioSpriteAssets';
import { subscribeFourzeSpritesLoaded } from '../data/fourzeSpriteAssets';
import { AnimState, CharacterDefinition, EnemyDefinition, RiderFormMode, SpriteMode } from '../types/game';
import { drawCharacterPixelFrame, drawEnemyPixelFrame } from '../utils/pixelSpriteRenderer';
import { registerSpriteTicker } from '../utils/spriteTicker';
import { OooImpactVfx, OooVfxKind, isOooVfxKind } from './OooImpactVfx';

interface PixelSpriteProps {
  character?: CharacterDefinition;
  enemy?: EnemyDefinition;
  mode?: SpriteMode;
  anim?: AnimState;
  size?: number;
  customImageUrl?: string;
  fps?: number;
  className?: string;
  flipX?: boolean;
  formMode?: RiderFormMode;
}

const PixelSpriteInner: React.FC<PixelSpriteProps> = ({
  character,
  enemy,
  mode = 'BATTLE',
  anim = 'IDLE',
  size = 112,
  customImageUrl,
  fps,
  className = '',
  flipX = false,
  formMode = 'BASE',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const effectiveFps =
    fps ??
    (anim === 'IDLE'
      ? 6
      : anim === 'RUN' || anim === 'DASH'
        ? 13
        : anim === 'VICTORY'
          ? 10
          : 12);

  useEffect(() => {
    if (customImageUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const render = () => {
      if (character) {
        drawCharacterPixelFrame(ctx, character, mode, anim, frame, size, size, formMode);
      } else if (enemy) {
        drawEnemyPixelFrame(ctx, enemy, anim, frame, size, size);
      }
    };

    render();
    const unsubEvolto = enemy && isEvoltoBlackHoleBoss(enemy) ? subscribeEvoltoSpritesLoaded(render) : undefined;
    const unsubGhost = character?.id === 'PR-018' && formMode !== 'FINAL' ? subscribeGhostSpritesLoaded(render) : undefined;
    const unsubDrive = character?.id === 'PR-008' && formMode !== 'FINAL' ? subscribeDriveSpritesLoaded(render) : undefined;
    const unsubBlade = character?.id === 'PR-006' && formMode !== 'FINAL' ? subscribeBladeSpritesLoaded(render) : undefined;
    const unsubZio = character?.id === 'PR-003' && formMode !== 'FINAL' ? subscribeZioSpritesLoaded(render) : undefined;
    const unsubFourze = character?.id === 'PR-010' && formMode !== 'FINAL' ? subscribeFourzeSpritesLoaded(render) : undefined;
    const unsubTicker = registerSpriteTicker(canvas, effectiveFps, anim === 'IDLE', () => {
      frame = (frame + 1) % 4;
      render();
    });
    return () => {
      unsubTicker();
      if (unsubEvolto) unsubEvolto();
      if (unsubGhost) unsubGhost();
      if (unsubDrive) unsubDrive();
      if (unsubBlade) unsubBlade();
      if (unsubZio) unsubZio();
      if (unsubFourze) unsubFourze();
    };
  }, [character, enemy, mode, anim, size, effectiveFps, customImageUrl, formMode]);

  if (customImageUrl) {
    return (
      <img
        src={customImageUrl}
        alt={character?.name || enemy?.name || 'Sprite'}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`pixelated object-contain select-none ${flipX ? '-scale-x-100' : ''} ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`pixelated select-none ${flipX ? '-scale-x-100' : ''} ${className}`}
    />
  );
};

export const PixelSprite = memo(PixelSpriteInner, (prev, next) => {
  return (
    prev.character?.id === next.character?.id &&
    prev.enemy?.id === next.enemy?.id &&
    prev.enemy?.spriteId === next.enemy?.spriteId &&
    prev.mode === next.mode &&
    prev.anim === next.anim &&
    prev.size === next.size &&
    prev.customImageUrl === next.customImageUrl &&
    prev.fps === next.fps &&
    prev.className === next.className &&
    prev.flipX === next.flipX &&
    prev.formMode === next.formMode
  );
});

export type VfxKind =
  | 'SLASH'
  | 'FLAME'
  | 'VOID'
  | 'SHIELD'
  | 'LIGHTNING'
  | 'CRIT_BURST'
  | OooVfxKind;

interface PixelImpactVfxProps {
  kind: VfxKind;
  compact?: boolean;
}

export const PixelImpactVfx: React.FC<PixelImpactVfxProps> = ({ kind, compact = false }) => {
  if (isOooVfxKind(kind)) {
    return <OooImpactVfx kind={kind} compact={compact} />;
  }

  const ringBorder =
    kind === 'FLAME'
      ? 'border-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.8)]'
      : kind === 'VOID'
        ? 'border-fuchsia-400 shadow-[0_0_20px_rgba(192,132,252,0.85)]'
        : kind === 'SHIELD'
          ? 'border-emerald-300 shadow-[0_0_18px_rgba(52,211,153,0.75)]'
          : kind === 'LIGHTNING'
            ? 'border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.85)]'
            : kind === 'CRIT_BURST'
              ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.95)]'
              : 'border-amber-200 shadow-[0_0_18px_rgba(253,224,71,0.75)]';

  return (
    <div className={`relative ${compact ? 'w-20 h-20' : 'w-32 h-32'} flex items-center justify-center pointer-events-none`}>
      {/* Expanding Shockwave Ring */}
      <div className={`absolute ${compact ? 'w-10 h-10' : 'w-16 h-16'} border-2 rotate-45 animate-shockwave ${ringBorder}`} />

      {kind === 'FLAME' ? (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="14" y="2" width="8" height="30" fill="#EA580C" />
          <rect x="7" y="9" width="22" height="17" fill="#F97316" />
          <rect x="11" y="7" width="14" height="20" fill="#FACC15" />
          <rect x="15" y="11" width="6" height="12" fill="#FFFFFF" />
          <rect x="4" y="5" width="4" height="4" fill="#FDE047" />
          <rect x="28" y="4" width="4" height="4" fill="#FB923C" />
          <rect x="3" y="24" width="3" height="3" fill="#FACC15" />
          <rect x="30" y="23" width="3" height="3" fill="#EF4444" />
        </svg>
      ) : kind === 'VOID' ? (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="6" y="6" width="24" height="24" fill="#581C87" fillOpacity="0.85" />
          <rect x="10" y="10" width="16" height="16" fill="#A855F7" />
          <rect x="14" y="14" width="8" height="8" fill="#FFFFFF" />
          <rect x="2" y="16" width="32" height="4" fill="#E879F9" />
          <rect x="16" y="2" width="4" height="32" fill="#C084FC" />
          <rect x="4" y="4" width="3" height="3" fill="#F0ABFC" />
          <rect x="29" y="29" width="3" height="3" fill="#F0ABFC" />
        </svg>
      ) : kind === 'SHIELD' ? (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="8" y="6" width="20" height="24" fill="#10B981" fillOpacity="0.45" />
          <rect x="8" y="6" width="20" height="2" fill="#6EE7B7" />
          <rect x="8" y="28" width="20" height="2" fill="#6EE7B7" />
          <rect x="8" y="6" width="2" height="24" fill="#6EE7B7" />
          <rect x="26" y="6" width="2" height="24" fill="#6EE7B7" />
          <rect x="16" y="10" width="4" height="16" fill="#FFFFFF" />
          <rect x="10" y="16" width="16" height="4" fill="#FFFFFF" />
        </svg>
      ) : kind === 'LIGHTNING' ? (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="18" y="2" width="6" height="8" fill="#38BDF8" />
          <rect x="14" y="10" width="8" height="6" fill="#FFFFFF" />
          <rect x="10" y="15" width="14" height="5" fill="#22D3EE" />
          <rect x="16" y="20" width="6" height="7" fill="#FFFFFF" />
          <rect x="12" y="27" width="5" height="7" fill="#0EA5E9" />
          <rect x="4" y="12" width="4" height="3" fill="#7DD3FC" />
          <rect x="28" y="20" width="4" height="3" fill="#7DD3FC" />
        </svg>
      ) : kind === 'CRIT_BURST' ? (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="4" y="28" width="5" height="5" fill="#F59E0B" />
          <rect x="9" y="23" width="5" height="5" fill="#FDE047" />
          <rect x="14" y="14" width="8" height="8" fill="#FFFFFF" />
          <rect x="22" y="9" width="5" height="5" fill="#FDE047" />
          <rect x="27" y="4" width="5" height="5" fill="#EF4444" />
          <rect x="4" y="4" width="5" height="5" fill="#EF4444" />
          <rect x="9" y="9" width="5" height="5" fill="#FDE047" />
          <rect x="22" y="22" width="5" height="5" fill="#FDE047" />
          <rect x="27" y="27" width="5" height="5" fill="#F59E0B" />
        </svg>
      ) : (
        <svg viewBox="0 0 36 36" className="w-32 h-32 pixelated animate-vfx-impact">
          <rect x="5" y="27" width="4" height="4" fill="#F59E0B" />
          <rect x="9" y="23" width="4" height="4" fill="#FDE047" />
          <rect x="13" y="18" width="5" height="5" fill="#FFFFFF" />
          <rect x="18" y="13" width="5" height="5" fill="#FFFFFF" />
          <rect x="23" y="9" width="4" height="4" fill="#FDE047" />
          <rect x="27" y="5" width="4" height="4" fill="#F59E0B" />
          <rect x="7" y="8" width="4" height="4" fill="#F97316" />
          <rect x="24" y="24" width="4" height="4" fill="#FDE047" />
        </svg>
      )}
    </div>
  );
};

export interface ArenaBeamFxProps {
  direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO';
  tone: 'amber' | 'crimson' | 'cyan' | 'violet' | 'emerald';
}

export const ArenaBeamFx: React.FC<ArenaBeamFxProps> = ({ direction, tone }) => {
  const beamClasses =
    tone === 'crimson'
      ? 'from-transparent via-rose-500 to-amber-300 shadow-[0_0_24px_rgba(244,63,94,0.9)]'
      : tone === 'cyan'
        ? 'from-transparent via-cyan-400 to-white shadow-[0_0_24px_rgba(34,211,238,0.9)]'
        : tone === 'violet'
          ? 'from-transparent via-fuchsia-500 to-purple-200 shadow-[0_0_24px_rgba(217,70,239,0.9)]'
          : tone === 'emerald'
            ? 'from-transparent via-emerald-400 to-lime-200 shadow-[0_0_20px_rgba(52,211,153,0.85)]'
            : 'from-transparent via-amber-400 to-white shadow-[0_0_24px_rgba(251,191,36,0.95)]';

  return (
    <div
      className={`pointer-events-none absolute inset-x-10 sm:inset-x-24 bottom-16 sm:bottom-24 z-30 flex items-center justify-center ${
        direction === 'HERO_TO_ENEMY' ? 'animate-beam-hero' : 'animate-beam-enemy'
      }`}
    >
      <div className="relative w-full h-3 sm:h-4 flex items-center">
        <div
          className={`w-full h-full bg-gradient-to-r ${beamClasses} border-y border-white/80`}
        />
        <div className="absolute inset-x-4 h-1 bg-white opacity-90" />
      </div>
    </div>
  );
};

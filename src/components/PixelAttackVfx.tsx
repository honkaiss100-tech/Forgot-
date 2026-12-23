import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ATTACK_VFX_CELL_H,
  ATTACK_VFX_CELL_W,
  ATTACK_VFX_COLS,
  ATTACK_VFX_FRAME_COUNTS,
  ATTACK_VFX_ROWS,
  ATTACK_VFX_SPECS,
  AttackVfxPalette,
  AttackVfxPhase,
  AttackVfxType,
} from '../data/attackVfxSpec';
import type { AnimState, CharacterDefinition, EnemyDefinition, RiderFormMode } from '../types/game';
import {
  drawAttackUnitPhaseFrame,
  drawAttackVfxFrame,
  getAttackVfxSpriteSheet,
} from '../utils/attackVfxRenderer';
import { getCurrentGraphicsSettings, subscribeGraphicsSettings } from '../utils/graphicsSettings';
import { registerSpriteTicker } from '../utils/spriteTicker';
import { PixelSprite } from './PixelSprite';

export type AttackVfxPreviewMode = 'AUTO' | AttackVfxPhase;

const W = ATTACK_VFX_CELL_W; // 128
const H = ATTACK_VFX_CELL_H; // 64

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resolveRiderPoseForPhase(type: AttackVfxType, phase: AttackVfxPhase | null): AnimState {
  if (!phase) return 'IDLE';
  if (phase === 'START') return 'SKILL';
  if (phase === 'ATTACK') {
    if (type === 'ULTIMATE_ATTACK' || type === 'FINISHER_OVERKILL') return 'FINISHER';
    if (type === 'RIDER_KICK_MELEE') return 'DASH';
    if (type === 'RANGED_ATTACK' || type === 'SPECIAL_ATTACK' || type === 'DEBUFF_SUPPORT_ATTACK') return 'SKILL';
    if (type === 'COMBO_ATTACK' || type === 'SKILL_ATTACK' || type === 'NORMAL_ATTACK') return 'SLASH';
    return 'ATTACK';
  }
  return 'IDLE';
}

// ==================== 1. CRISP PIXEL-STYLE TYPE ICONS (11 BADGES) ====================

interface AttackTypeIconProps {
  type: AttackVfxType;
  palette: AttackVfxPalette;
  size?: number;
  className?: string;
}

export const AttackTypeIcon: React.FC<AttackTypeIconProps> = memo(
  ({ type, palette, size = 20, className = '' }) => {
    const { deep, primary, secondary, bright, core } = palette;
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 border ${className}`}
        style={{
          width: size + 8,
          height: size + 8,
          backgroundColor: '#0A0D18',
          borderColor: primary,
        }}
        aria-hidden="true"
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          shapeRendering="crispEdges"
        >
          <rect x="0" y="0" width="16" height="16" fill={deep} fillOpacity="0.4" />
          {type === 'NORMAL_ATTACK' && (
            <>
              <path d="M11 2h3v3l-6 6-3-3 6-6z" fill={primary} />
              <path d="M12 3h1v1l-5 5-1-1 5-5z" fill={core} />
              <rect x="3" y="9" width="2" height="2" fill={secondary} />
              <rect x="5" y="11" width="2" height="2" fill={secondary} />
              <rect x="2" y="12" width="2" height="2" fill={bright} />
            </>
          )}
          {type === 'SKILL_ATTACK' && (
            <>
              <path d="M2 11L11 2h2L4 13H2v-2z" fill={primary} />
              <path d="M5 13l8-8v2l-6 6H5z" fill={secondary} />
              <path d="M3 10l7-7h1l-7 7H3z" fill={core} />
              <rect x="11" y="11" width="2" height="2" fill={bright} />
            </>
          )}
          {type === 'SPECIAL_ATTACK' && (
            <>
              <rect x="7" y="1" width="2" height="14" fill={primary} />
              <rect x="1" y="7" width="14" height="2" fill={primary} />
              <rect x="4" y="4" width="8" height="8" fill={secondary} />
              <rect x="6" y="6" width="4" height="4" fill={core} />
            </>
          )}
          {type === 'ULTIMATE_ATTACK' && (
            <>
              <path d="M8 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill={primary} />
              <path d="M8 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1 1-4z" fill={secondary} />
              <rect x="7" y="7" width="2" height="2" fill={core} />
            </>
          )}
          {type === 'RIDER_KICK_MELEE' && (
            <>
              <rect x="3" y="5" width="10" height="7" fill={primary} />
              <rect x="4" y="4" width="2" height="3" fill={bright} />
              <rect x="7" y="4" width="2" height="3" fill={bright} />
              <rect x="10" y="5" width="2" height="3" fill={bright} />
              <rect x="5" y="12" width="6" height="2" fill={secondary} />
              <rect x="5" y="8" width="5" height="2" fill={core} />
            </>
          )}
          {type === 'RANGED_ATTACK' && (
            <>
              <rect x="2" y="5" width="11" height="4" fill={primary} />
              <rect x="4" y="6" width="7" height="1" fill={core} />
              <rect x="3" y="9" width="3" height="4" fill={secondary} />
              <rect x="13" y="6" width="2" height="2" fill={bright} />
            </>
          )}
          {type === 'AREA_ATTACK' && (
            <>
              <rect x="2" y="12" width="12" height="2" fill={primary} />
              <rect x="3" y="6" width="2" height="6" fill={secondary} />
              <rect x="7" y="2" width="2" height="10" fill={primary} />
              <rect x="11" y="5" width="2" height="7" fill={secondary} />
              <rect x="7" y="4" width="2" height="7" fill={core} />
            </>
          )}
          {type === 'DEBUFF_SUPPORT_ATTACK' && (
            <>
              <rect x="3" y="3" width="10" height="10" stroke={primary} strokeWidth="1" />
              <rect x="7" y="3" width="2" height="6" fill={secondary} />
              <rect x="5" y="8" width="6" height="2" fill={bright} />
              <rect x="6" y="10" width="4" height="1" fill={core} />
              <rect x="7" y="11" width="2" height="2" fill={core} />
            </>
          )}
          {type === 'CRITICAL_HIT' && (
            <>
              <path d="M2 13L13 2h1v1L3 14H2v-1z" fill={secondary} />
              <path d="M2 2h1l11 11v1h-1L2 3V2z" fill={primary} />
              <rect x="6" y="6" width="4" height="4" fill={bright} />
              <rect x="7" y="7" width="2" height="2" fill={core} />
            </>
          )}
          {type === 'COMBO_ATTACK' && (
            <>
              <path d="M2 4l4 4-4 4h2l4-4-4-4H2z" fill={primary} />
              <path d="M8 4l4 4-4 4h2l4-4-4-4H8z" fill={secondary} />
              <rect x="5" y="7" width="2" height="2" fill={core} />
              <rect x="11" y="7" width="2" height="2" fill={core} />
            </>
          )}
          {type === 'FINISHER_OVERKILL' && (
            <>
              <path d="M2 12V5l3 3 3-5 3 5 3-3v7H2z" fill={primary} />
              <rect x="3" y="11" width="10" height="2" fill={secondary} />
              <rect x="7" y="7" width="2" height="2" fill={core} />
              <rect x="4" y="8" width="1" height="2" fill={bright} />
              <rect x="11" y="8" width="1" height="2" fill={bright} />
            </>
          )}
        </svg>
      </span>
    );
  }
);

AttackTypeIcon.displayName = 'AttackTypeIcon';

// ==================== 2. DARK CITY PIXEL BACKDROP (SVG) ====================

const DarkCityBackdrop: React.FC<{ accent: string }> = memo(({ accent }) => (
  <svg
    viewBox="0 0 128 64"
    preserveAspectRatio="none"
    aria-hidden="true"
    className="absolute inset-0 w-full h-full pointer-events-none"
    shapeRendering="crispEdges"
  >
    <rect x="0" y="0" width="128" height="64" fill="#0E0B1A" />
    <rect x="0" y="18" width="128" height="32" fill="#18122B" />
    <rect x="0" y="34" width="128" height="16" fill={accent} fillOpacity="0.12" />
    {/* Distant pixel buildings */}
    <rect x="4" y="20" width="12" height="30" fill="#110E1F" />
    <rect x="18" y="12" width="14" height="38" fill="#141024" />
    <rect x="35" y="24" width="10" height="26" fill="#100D1D" />
    <rect x="48" y="16" width="16" height="34" fill="#151126" />
    <rect x="68" y="22" width="12" height="28" fill="#110E1F" />
    <rect x="83" y="10" width="15" height="40" fill="#141024" />
    <rect x="102" y="19" width="13" height="31" fill="#110E1F" />
    <rect x="117" y="26" width="11" height="24" fill="#100D1D" />
    {/* Tiny lit windows */}
    <rect x="21" y="16" width="2" height="2" fill={accent} fillOpacity="0.35" />
    <rect x="27" y="22" width="2" height="2" fill={accent} fillOpacity="0.25" />
    <rect x="52" y="21" width="2" height="2" fill={accent} fillOpacity="0.3" />
    <rect x="58" y="29" width="2" height="2" fill={accent} fillOpacity="0.22" />
    <rect x="87" y="15" width="2" height="2" fill={accent} fillOpacity="0.32" />
    <rect x="92" y="24" width="2" height="2" fill={accent} fillOpacity="0.25" />
    <rect x="106" y="25" width="2" height="2" fill={accent} fillOpacity="0.3" />
    {/* Street ground floor (FY = 52) */}
    <rect x="0" y="50" width="128" height="14" fill="#0B0914" />
    <rect x="0" y="50" width="128" height="1" fill={accent} fillOpacity="0.3" />
    <rect x="0" y="56" width="128" height="1" fill="#1E1833" />
  </svg>
));

DarkCityBackdrop.displayName = 'DarkCityBackdrop';

// ==================== 3. INTERACTIVE 2:1 PREVIEW STAGE (CODEX) ====================

interface PixelAttackVfxStageProps {
  type: AttackVfxType;
  palette: AttackVfxPalette;
  rider: CharacterDefinition;
  formMode?: RiderFormMode;
  targetEnemy: EnemyDefinition;
  phaseMode?: AttackVfxPreviewMode;
  paused?: boolean;
  manualFrame?: { phase: AttackVfxPhase; frame: number } | null;
  replayNonce?: number;
  spriteSize?: number;
  className?: string;
  onFrameChange?: (phase: AttackVfxPhase, frame: number) => void;
}

export const PixelAttackVfxStage: React.FC<PixelAttackVfxStageProps> = memo(
  ({
    type,
    palette,
    rider,
    formMode = 'BASE',
    targetEnemy,
    phaseMode = 'AUTO',
    paused = false,
    manualFrame = null,
    replayNonce = 0,
    spriteSize = 52,
    className = '',
    onFrameChange,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const onFrameChangeRef = useRef(onFrameChange);
    onFrameChangeRef.current = onFrameChange;

    const [activePhase, setActivePhase] = useState<AttackVfxPhase | null>('START');
    const activePhaseRef = useRef<AttackVfxPhase | null>('START');

    const palKey = `${palette.deep}|${palette.primary}|${palette.secondary}|${palette.accent}`;

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const draw = (phase: AttackVfxPhase | null, frame: number) => {
        ctx.clearRect(0, 0, W, H);
        if (phase) {
          drawAttackVfxFrame(ctx, type, palette, phase, frame, 1, false, W, H);
          onFrameChangeRef.current?.(phase, frame);
        }
        if (activePhaseRef.current !== phase) {
          activePhaseRef.current = phase;
          setActivePhase(phase);
        }
      };

      if (manualFrame) {
        draw(manualFrame.phase, manualFrame.frame);
        return;
      }

      if (prefersReducedMotionNow()) {
        const reducedPhase: AttackVfxPhase = phaseMode === 'AUTO' ? 'IMPACT' : phaseMode;
        draw(reducedPhase, reducedPhase === 'IMPACT' ? 1 : 0);
        return;
      }

      const spec = ATTACK_VFX_SPECS[type];
      const sCount = ATTACK_VFX_FRAME_COUNTS.START;
      const aCount = ATTACK_VFX_FRAME_COUNTS.ATTACK;
      const iCount = ATTACK_VFX_FRAME_COUNTS.IMPACT;
      const eCount = ATTACK_VFX_FRAME_COUNTS.END;
      const restTicks = 5;
      const total = sCount + aCount + iCount + eCount + restTicks;

      let tick = 0;
      const renderTick = () => {
        if (phaseMode === 'AUTO') {
          const t = tick % total;
          if (t < sCount) {
            draw('START', t);
          } else if (t < sCount + aCount) {
            draw('ATTACK', t - sCount);
          } else if (t < sCount + aCount + iCount) {
            draw('IMPACT', t - sCount - aCount);
          } else if (t < sCount + aCount + iCount + eCount) {
            draw('END', t - sCount - aCount - iCount);
          } else {
            draw(null, 0);
          }
        } else {
          const cnt = ATTACK_VFX_FRAME_COUNTS[phaseMode];
          draw(phaseMode, tick % cnt);
        }
      };

      renderTick();
      if (paused) return;

      return registerSpriteTicker(canvas, spec.fps, false, () => {
        tick += 1;
        renderTick();
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [type, palKey, phaseMode, paused, manualFrame?.phase, manualFrame?.frame, replayNonce]);

    const riderAnim = useMemo(() => resolveRiderPoseForPhase(type, activePhase), [type, activePhase]);
    const isHit = activePhase === 'IMPACT';
    const isDashing = activePhase === 'ATTACK' && (type === 'RIDER_KICK_MELEE' || type === 'SKILL_ATTACK' || type === 'COMBO_ATTACK');

    return (
      <div
        className={`relative w-full aspect-[2/1] overflow-hidden select-none border border-white/15 bg-[#0C0916] ${className}`}
      >
        <DarkCityBackdrop accent={palette.primary} />

        {/* Left: Rider sprite (aligned with AX=30 => ~23% from left) */}
        <div
          className="absolute bottom-[14%] z-10 pointer-events-none transition-transform duration-100"
          style={{
            left: '23%',
            transform: isDashing ? 'translateX(-18%) translateY(-4%)' : 'translateX(-50%)',
          }}
        >
          <PixelSprite
            character={rider}
            formMode={formMode}
            mode="BATTLE"
            anim={riderAnim}
            size={spriteSize}
          />
        </div>

        {/* Right: Target enemy sprite (aligned with TX=96 => ~75% from left) */}
        <div
          className={`absolute bottom-[14%] z-10 pointer-events-none transition-transform duration-75 ${
            isHit ? 'brightness-150' : ''
          }`}
          style={{
            left: '75%',
            transform: isHit ? 'translateX(-44%)' : 'translateX(-50%)',
          }}
        >
          <PixelSprite
            enemy={targetEnemy}
            mode="BATTLE"
            anim={isHit ? 'DAMAGE' : 'IDLE'}
            size={Math.round(spriteSize * 0.94)}
          />
        </div>

        {/* Crisp 128x64 Attack VFX Canvas Overlay */}
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-20 pointer-events-none pixelated"
        />
      </div>
    );
  }
);

PixelAttackVfxStage.displayName = 'PixelAttackVfxStage';

// ==================== 4. CLICKABLE 4x4 SPRITE SHEET STRIP ====================

interface AttackSpriteSheetPreviewProps {
  type: AttackVfxType;
  palette: AttackVfxPalette;
  activeCell?: { phase: AttackVfxPhase; frame: number } | null;
  onSelectCell?: (phase: AttackVfxPhase, frame: number) => void;
}

const SHEET_ROWS: Array<{ phase: AttackVfxPhase; label: string; count: number; color: string }> = [
  { phase: 'START', label: 'START', count: ATTACK_VFX_FRAME_COUNTS.START, color: 'text-amber-300' },
  { phase: 'ATTACK', label: 'ATK', count: ATTACK_VFX_FRAME_COUNTS.ATTACK, color: 'text-cyan-300' },
  { phase: 'IMPACT', label: 'IMP', count: ATTACK_VFX_FRAME_COUNTS.IMPACT, color: 'text-rose-300' },
  { phase: 'END', label: 'END', count: ATTACK_VFX_FRAME_COUNTS.END, color: 'text-violet-300' },
];

export const AttackSpriteSheetPreview: React.FC<AttackSpriteSheetPreviewProps> = memo(
  ({ type, palette, activeCell = null, onSelectCell }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const palKey = `${palette.deep}|${palette.primary}|${palette.secondary}|${palette.accent}`;

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const sheet = getAttackVfxSpriteSheet(type, palette);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;

      const tile = 8;
      for (let y = 0; y < canvas.height; y += tile) {
        for (let x = 0; x < canvas.width; x += tile) {
          ctx.fillStyle = ((x / tile + y / tile) & 1) === 0 ? '#0D1220' : '#131A2D';
          ctx.fillRect(x, y, tile, tile);
        }
      }
      ctx.drawImage(sheet, 0, 0);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [type, palKey]);

    return (
      <div className="space-y-1.5">
        <div className="relative w-full aspect-[2/1] border border-white/15 bg-[#0A0E19] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={ATTACK_VFX_COLS * W}
            height={ATTACK_VFX_ROWS * H}
            className="w-full h-full block pixelated"
          />
          <div className="absolute inset-0 grid grid-rows-4">
            {SHEET_ROWS.map((row) => (
              <div key={row.phase} className="grid grid-cols-4">
                {Array.from({ length: ATTACK_VFX_COLS }).map((_, col) => {
                  const valid = col < row.count;
                  const isActive =
                    valid && activeCell?.phase === row.phase && activeCell?.frame === col;
                  if (!valid) {
                    return (
                      <div
                        key={col}
                        className="border border-white/5 bg-[#070A12]/70 pointer-events-none"
                      />
                    );
                  }
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => onSelectCell?.(row.phase, col)}
                      title={`${row.label} Frame ${col + 1}/${row.count}`}
                      className={`border cursor-pointer transition-colors ${
                        isActive
                          ? 'border-amber-300 bg-amber-300/15 shadow-[inset_0_0_0_1px_rgba(252,211,77,0.9)]'
                          : 'border-white/10 hover:border-cyan-300/70 hover:bg-cyan-400/10'
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
          <div className="flex flex-wrap items-center gap-2.5">
            {SHEET_ROWS.map((r) => (
              <span key={r.phase} className={r.color}>
                {r.label} ({r.count}f)
              </span>
            ))}
          </div>
          <span>128×64 / cell · 512×256 PNG</span>
        </div>
      </div>
    );
  }
);

AttackSpriteSheetPreview.displayName = 'AttackSpriteSheetPreview';

// ==================== 5. LIVE BATTLE: ARENA-WIDE ATTACK TRAVEL FX ====================

export interface ArenaAttackTravelVfxProps {
  kind: AttackVfxType;
  palette: AttackVfxPalette;
  direction: 'HERO_TO_ENEMY' | 'ENEMY_TO_HERO';
}

export const ArenaAttackTravelVfx: React.FC<ArenaAttackTravelVfxProps> = memo(
  ({ kind, palette, direction }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [enabled, setEnabled] = useState(() => getCurrentGraphicsSettings().battleVfx);

    useEffect(() => {
      return subscribeGraphicsSettings((next) => {
        setEnabled((prev) => (prev === next.battleVfx ? prev : next.battleVfx));
      });
    }, []);

    const palKey = `${palette.deep}|${palette.primary}|${palette.secondary}|${palette.accent}`;

    useEffect(() => {
      if (!enabled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const flipX = direction === 'ENEMY_TO_HERO';
      const count = ATTACK_VFX_FRAME_COUNTS.ATTACK;
      const reduced = prefersReducedMotionNow();
      let frame = reduced ? 1 : 0;

      const render = () => {
        ctx.clearRect(0, 0, W, H);
        if (frame < count) {
          drawAttackVfxFrame(ctx, kind, palette, 'ATTACK', frame, 1, flipX, W, H);
        }
      };

      render();
      if (reduced) return;

      return registerSpriteTicker(canvas, 14, false, () => {
        frame += 1;
        render();
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, kind, palKey, direction]);

    if (!enabled) return null;

    return (
      <div
        aria-hidden="true"
        className="battle-attack-vfx pointer-events-none absolute inset-x-[4%] bottom-[8%] h-[68%] z-30 flex items-end justify-center"
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-full object-contain pixelated"
        />
      </div>
    );
  }
);

ArenaAttackTravelVfx.displayName = 'ArenaAttackTravelVfx';

// ==================== 6. LIVE BATTLE: UNIT-LOCAL START / IMPACT+END FX ====================

export interface UnitAttackPhaseVfxProps {
  kind: AttackVfxType;
  palette: AttackVfxPalette;
  mode: 'START' | 'IMPACT_END';
  flipX?: boolean;
  sizeClassName?: string;
}

export const UnitAttackPhaseVfx: React.FC<UnitAttackPhaseVfxProps> = memo(
  ({ kind, palette, mode, flipX = false, sizeClassName = 'w-[185%] h-[185%]' }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [enabled, setEnabled] = useState(() => getCurrentGraphicsSettings().battleVfx);

    useEffect(() => {
      return subscribeGraphicsSettings((next) => {
        setEnabled((prev) => (prev === next.battleVfx ? prev : next.battleVfx));
      });
    }, []);

    const palKey = `${palette.deep}|${palette.primary}|${palette.secondary}|${palette.accent}`;

    useEffect(() => {
      if (!enabled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const hasTextBadge = Boolean(ATTACK_VFX_SPECS[kind].badgeText);
      const effectiveFlip = mode === 'IMPACT_END' && hasTextBadge ? false : flipX;
      const reduced = prefersReducedMotionNow();

      const frames: Array<{ phase: AttackVfxPhase; frame: number }> = [];
      if (mode === 'START') {
        for (let f = 0; f < ATTACK_VFX_FRAME_COUNTS.START; f++) {
          frames.push({ phase: 'START', frame: f });
        }
      } else {
        for (let f = 0; f < ATTACK_VFX_FRAME_COUNTS.IMPACT; f++) {
          frames.push({ phase: 'IMPACT', frame: f });
        }
        for (let f = 0; f < ATTACK_VFX_FRAME_COUNTS.END; f++) {
          frames.push({ phase: 'END', frame: f });
        }
      }

      let idx = reduced ? Math.min(1, frames.length - 1) : 0;
      const zone = mode === 'START' ? 'ATTACKER' : 'TARGET';

      const render = () => {
        ctx.clearRect(0, 0, 64, 64);
        const item = frames[idx];
        if (item) {
          drawAttackUnitPhaseFrame(ctx, kind, palette, item.phase, item.frame, zone, 1, effectiveFlip, 64);
        }
      };

      render();
      if (reduced) return;

      return registerSpriteTicker(canvas, mode === 'START' ? 14 : 13, false, () => {
        idx += 1;
        render();
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, kind, palKey, mode, flipX]);

    if (!enabled) return null;

    return (
      <canvas
        ref={canvasRef}
        width={64}
        height={64}
        aria-hidden="true"
        className={`battle-attack-vfx pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[52%] ${sizeClassName} max-w-none z-30 pixelated`}
      />
    );
  }
);

UnitAttackPhaseVfx.displayName = 'UnitAttackPhaseVfx';

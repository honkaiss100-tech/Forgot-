import React, { memo, useEffect, useRef, useState } from 'react';
import type { BuffIconId } from '../data/buffSystem';
import {
  BUFF_VFX_COLS,
  BUFF_VFX_FRAME_COUNTS,
  BUFF_VFX_FRAME_SIZE,
  BUFF_VFX_ROWS,
  BUFF_VFX_SPECS,
  BuffVfxPhase,
} from '../data/buffVfxSpec';
import { drawBuffVfxFrame, getBuffVfxSpriteSheet } from '../utils/buffVfxRenderer';
import { getCurrentGraphicsSettings, subscribeGraphicsSettings } from '../utils/graphicsSettings';
import { registerSpriteTicker } from '../utils/spriteTicker';

export type BuffVfxPreviewMode = 'AUTO' | BuffVfxPhase;

export interface BuffBurstEvent {
  key: string | number;
  buffId: BuffIconId;
}

const S = BUFF_VFX_FRAME_SIZE;

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ==================== 1. INTERACTIVE PREVIEW STAGE (CODEX / STUDIO) ====================

interface PixelBuffVfxStageProps {
  buffId: BuffIconId;
  phaseMode?: BuffVfxPreviewMode;
  paused?: boolean;
  manualFrame?: { phase: BuffVfxPhase; frame: number } | null;
  replayNonce?: number;
  size?: number;
  className?: string;
  onFrameChange?: (phase: BuffVfxPhase, frame: number) => void;
  children?: React.ReactNode;
}

/**
 * Crisp 64x64 pixel-art buff VFX preview stage sandwiching a Rider sprite between
 * BACK and FRONT cached sprite-sheet layers. Uses the shared spriteTicker so
 * off-screen gallery cards pause automatically.
 */
export const PixelBuffVfxStage: React.FC<PixelBuffVfxStageProps> = memo(
  ({
    buffId,
    phaseMode = 'AUTO',
    paused = false,
    manualFrame = null,
    replayNonce = 0,
    size = 112,
    className = '',
    onFrameChange,
    children,
  }) => {
    const backRef = useRef<HTMLCanvasElement | null>(null);
    const frontRef = useRef<HTMLCanvasElement | null>(null);
    const onFrameChangeRef = useRef(onFrameChange);
    onFrameChangeRef.current = onFrameChange;

    useEffect(() => {
      const back = backRef.current;
      const front = frontRef.current;
      if (!back || !front) return;
      const bctx = back.getContext('2d');
      const fctx = front.getContext('2d');
      if (!bctx || !fctx) return;

      const draw = (phase: BuffVfxPhase | null, frame: number) => {
        bctx.clearRect(0, 0, S, S);
        fctx.clearRect(0, 0, S, S);
        if (!phase) return;
        drawBuffVfxFrame(bctx, buffId, 'BACK', phase, frame, 1, S);
        drawBuffVfxFrame(fctx, buffId, 'FRONT', phase, frame, 1, S);
        onFrameChangeRef.current?.(phase, frame);
      };

      if (manualFrame) {
        draw(manualFrame.phase, manualFrame.frame);
        return;
      }

      if (prefersReducedMotionNow()) {
        const reducedPhase: BuffVfxPhase = phaseMode === 'AUTO' ? 'LOOP' : phaseMode;
        draw(reducedPhase, 0);
        return;
      }

      const spec = BUFF_VFX_SPECS[buffId];
      // Sequence in AUTO: 4 activation + 16 loop (2 cycles) + 4 expiration + 4 pause = 28 ticks
      const actCount = BUFF_VFX_FRAME_COUNTS.ACTIVATION;
      const loopCount = BUFF_VFX_FRAME_COUNTS.LOOP;
      const expCount = BUFF_VFX_FRAME_COUNTS.EXPIRATION;
      const autoLoopTicks = spec.isInstant ? 4 : loopCount * 2;
      const autoRestTicks = 4;
      const autoTotal = actCount + autoLoopTicks + expCount + autoRestTicks;

      let tick = 0;

      const renderTick = () => {
        if (phaseMode === 'AUTO') {
          const t = tick % autoTotal;
          if (t < actCount) {
            draw('ACTIVATION', t);
          } else if (t < actCount + autoLoopTicks) {
            draw('LOOP', (t - actCount) % loopCount);
          } else if (t < actCount + autoLoopTicks + expCount) {
            draw('EXPIRATION', t - actCount - autoLoopTicks);
          } else {
            draw(null, 0);
          }
        } else {
          const count = BUFF_VFX_FRAME_COUNTS[phaseMode];
          draw(phaseMode, tick % count);
        }
      };

      renderTick();
      if (paused) return;

      return registerSpriteTicker(front, spec.fps, false, () => {
        tick += 1;
        renderTick();
      });
    }, [buffId, phaseMode, paused, manualFrame?.phase, manualFrame?.frame, replayNonce]);

    return (
      <div
        className={`relative inline-flex items-center justify-center select-none overflow-visible ${className}`}
        style={{ width: size, height: size }}
      >
        <canvas
          ref={backRef}
          width={S}
          height={S}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-0 pointer-events-none pixelated"
        />
        {children && <div className="relative z-10 inline-flex items-center justify-center">{children}</div>}
        <canvas
          ref={frontRef}
          width={S}
          height={S}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-20 pointer-events-none pixelated"
        />
      </div>
    );
  }
);

PixelBuffVfxStage.displayName = 'PixelBuffVfxStage';

// ==================== 2. LIVE BATTLE UNIT BUFF OVERLAY ====================

interface TransitionEntry {
  id: BuffIconId;
  frame: number;
}

interface BurstEntry {
  id: BuffIconId;
  phase: BuffVfxPhase;
  frame: number;
  holdLeft: number;
}

interface UnitBuffVfxOverlayProps {
  /** Ordered list of active temporary buffs (highest priority first) */
  activeIds: BuffIconId[];
  /** Unit's own signature aura (drawn softly when alive) */
  auraId?: BuffIconId | null;
  /** Unit's own passive visual (shown softly when no temporary buff is active) */
  passiveId?: BuffIconId | null;
  /** Optional one-shot burst events (e.g. Purify, Cure Status, Revive, Counter) */
  burstEvents?: BuffBurstEvent[];
  /** When false (dead/inactive), active loops stop and dissolve immediately */
  alive?: boolean;
  /** Optional extra scale for boss/wide sprites */
  scaleClassName?: string;
  children: React.ReactNode;
}

/**
 * Wraps a battle sprite span (outside `.battle-sprite-unit` so canvas width rules don't clip it)
 * and renders crisp 64x64 pixel-art buff VFX with automatic 3-phase lifecycle transitions:
 *   - Newly applied buff -> Activation (4 frames)
 *   - Sustained buff     -> Loop (8 frames, capped to max 2 visible slots for readability)
 *   - Expired buff       -> Expiration (4-frame pixel dissolve)
 */
export const UnitBuffVfxOverlay: React.FC<UnitBuffVfxOverlayProps> = memo(
  ({
    activeIds,
    auraId = null,
    passiveId = null,
    burstEvents = [],
    alive = true,
    scaleClassName = 'w-[158%] h-[158%]',
    children,
  }) => {
    const backRef = useRef<HTMLCanvasElement | null>(null);
    const frontRef = useRef<HTMLCanvasElement | null>(null);

    const [gfxState, setGfxState] = useState(() => {
      const g = getCurrentGraphicsSettings();
      return { battleVfx: g.battleVfx, quality: g.quality };
    });

    useEffect(() => {
      return subscribeGraphicsSettings((next) => {
        setGfxState((prev) =>
          prev.battleVfx === next.battleVfx && prev.quality === next.quality
            ? prev
            : { battleVfx: next.battleVfx, quality: next.quality }
        );
      });
    }, []);

    const activeKey = alive ? activeIds.join(',') : '';
    const burstKey = burstEvents.map((b) => b.key).join(',');

    const stateRef = useRef<{
      initialized: boolean;
      prevActive: Set<BuffIconId>;
      activeList: BuffIconId[];
      auraId: BuffIconId | null;
      passiveId: BuffIconId | null;
      activations: TransitionEntry[];
      expirations: TransitionEntry[];
      bursts: BurstEntry[];
      seenBurstKeys: Set<string | number>;
      tick: number;
      quality: 'LOW' | 'MEDIUM' | 'HIGH';
    }>({
      initialized: false,
      prevActive: new Set(),
      activeList: [],
      auraId: null,
      passiveId: null,
      activations: [],
      expirations: [],
      bursts: [],
      seenBurstKeys: new Set(),
      tick: 0,
      quality: gfxState.quality,
    });

    stateRef.current.quality = gfxState.quality;
    stateRef.current.auraId = alive ? auraId : null;
    stateRef.current.passiveId = alive ? passiveId : null;

    // Diff active temporary buffs to trigger Activation / Expiration automatically
    useEffect(() => {
      const st = stateRef.current;
      const nextList: BuffIconId[] = alive ? [...activeIds] : [];
      const nextSet = new Set<BuffIconId>(nextList);

      if (!st.initialized) {
        st.initialized = true;
        st.prevActive = nextSet;
        st.activeList = nextList;
        return;
      }

      if (gfxState.battleVfx) {
        for (const id of nextSet) {
          if (!st.prevActive.has(id)) {
            st.expirations = st.expirations.filter((e) => e.id !== id);
            if (!st.activations.some((a) => a.id === id)) {
              st.activations.push({ id, frame: 0 });
            }
          }
        }
        for (const id of st.prevActive) {
          if (!nextSet.has(id)) {
            st.activations = st.activations.filter((a) => a.id !== id);
            if (!st.expirations.some((e) => e.id === id)) {
              st.expirations.push({ id, frame: 0 });
            }
          }
        }
      } else {
        st.activations = [];
        st.expirations = [];
      }

      st.prevActive = nextSet;
      st.activeList = nextList;
    }, [activeKey, alive, gfxState.battleVfx]);

    // Enqueue one-shot burst events (cleanse / restore / revive / counter)
    useEffect(() => {
      const st = stateRef.current;
      if (!gfxState.battleVfx || burstEvents.length === 0) return;
      for (const ev of burstEvents) {
        if (st.seenBurstKeys.has(ev.key)) continue;
        st.seenBurstKeys.add(ev.key);
        st.bursts.push({ id: ev.buffId, phase: 'ACTIVATION', frame: 0, holdLeft: 2 });
        if (st.seenBurstKeys.size > 40) {
          const oldest = st.seenBurstKeys.values().next().value;
          if (oldest !== undefined) st.seenBurstKeys.delete(oldest);
        }
      }
    }, [burstKey, gfxState.battleVfx]);

    const hasAnythingPotential =
      gfxState.battleVfx &&
      ((alive && (activeIds.length > 0 || Boolean(auraId) || Boolean(passiveId))) ||
        burstEvents.length > 0 ||
        stateRef.current.prevActive.size > 0 ||
        stateRef.current.activations.length > 0 ||
        stateRef.current.expirations.length > 0 ||
        stateRef.current.bursts.length > 0);

    useEffect(() => {
      const back = backRef.current;
      const front = frontRef.current;
      if (!back || !front) return;
      const bctx = back.getContext('2d');
      const fctx = front.getContext('2d');
      if (!bctx || !fctx) return;

      if (!gfxState.battleVfx || !hasAnythingPotential) {
        bctx.clearRect(0, 0, S, S);
        fctx.clearRect(0, 0, S, S);
        return;
      }

      const reduced = prefersReducedMotionNow();
      const actCount = BUFF_VFX_FRAME_COUNTS.ACTIVATION;
      const loopCount = BUFF_VFX_FRAME_COUNTS.LOOP;
      const expCount = BUFF_VFX_FRAME_COUNTS.EXPIRATION;

      const drawBoth = (id: BuffIconId, phase: BuffVfxPhase, frame: number, alpha: number) => {
        drawBuffVfxFrame(bctx, id, 'BACK', phase, frame, alpha, S);
        drawBuffVfxFrame(fctx, id, 'FRONT', phase, frame, alpha, S);
      };

      const renderFrame = (advance: boolean) => {
        const st = stateRef.current;
        bctx.clearRect(0, 0, S, S);
        fctx.clearRect(0, 0, S, S);

        const activatingSet = new Set(st.activations.map((a) => a.id));
        const loopCandidates = st.activeList.filter((id) => !activatingSet.has(id));
        const maxLoopSlots = st.quality === 'LOW' ? 1 : 2;
        const loopFrame = reduced ? 0 : st.tick % loopCount;

        // 1. Subtle own signature Aura underneath (keeps every Rider visually distinct)
        if (st.auraId && !st.activeList.includes(st.auraId)) {
          const auraAlpha = loopCandidates.length === 0 ? 0.56 : 0.3;
          drawBoth(st.auraId, 'LOOP', loopFrame, auraAlpha);
        }

        // 2. Subtle own passive loop when unit has no active temporary buff crowding it
        if (st.passiveId && loopCandidates.length === 0 && st.activations.length === 0) {
          if (st.passiveId === 'FINAL_FORM_REVIVE') {
            drawBoth('FINAL_FORM_REVIVE', 'LOOP', loopFrame, 0.5);
          } else if (st.passiveId === 'IRON_BODY' || st.passiveId === 'TACTICAL_MASTERY' || st.passiveId === 'RIDER_LUCK') {
            drawBoth(st.passiveId, 'LOOP', loopFrame, 0.34);
          }
        }

        // 3. Active sustained buffs (max 2 concurrent; extras rotate smoothly every ~1.6s)
        if (loopCandidates.length > 0) {
          const primary = loopCandidates[0];
          drawBoth(primary, 'LOOP', loopFrame, 0.94);

          if (maxLoopSlots >= 2 && loopCandidates.length > 1) {
            const extras = loopCandidates.slice(1);
            const cycleIdx = reduced ? 0 : Math.floor(st.tick / 16) % extras.length;
            const secondary = extras[cycleIdx];
            drawBoth(secondary, 'LOOP', (loopFrame + 3) % loopCount, 0.72);
          }
        }

        // 4. Expiring buffs (pixel dissolve)
        for (const exp of st.expirations) {
          drawBoth(exp.id, 'EXPIRATION', exp.frame, 0.95);
        }

        // 5. Newly activating buffs (burst)
        for (const act of st.activations) {
          drawBoth(act.id, 'ACTIVATION', act.frame, 1);
        }

        // 6. One-shot burst events (cleanse / restore / revive / counter)
        for (const b of st.bursts) {
          drawBoth(b.id, b.phase, b.frame, 1);
        }

        if (!advance || reduced) return;
        st.tick += 1;

        st.activations = st.activations
          .map((a) => ({ ...a, frame: a.frame + 1 }))
          .filter((a) => a.frame < actCount);

        st.expirations = st.expirations
          .map((e) => ({ ...e, frame: e.frame + 1 }))
          .filter((e) => e.frame < expCount);

        const nextBursts: BurstEntry[] = [];
        for (const b of st.bursts) {
          if (b.phase === 'ACTIVATION') {
            if (b.frame + 1 < actCount) {
              nextBursts.push({ ...b, frame: b.frame + 1 });
            } else if (b.holdLeft > 0) {
              nextBursts.push({ ...b, phase: 'LOOP', frame: 0, holdLeft: b.holdLeft - 1 });
            } else {
              nextBursts.push({ ...b, phase: 'EXPIRATION', frame: 0 });
            }
          } else if (b.phase === 'LOOP') {
            if (b.holdLeft > 0) {
              nextBursts.push({ ...b, frame: (b.frame + 1) % loopCount, holdLeft: b.holdLeft - 1 });
            } else {
              nextBursts.push({ ...b, phase: 'EXPIRATION', frame: 0 });
            }
          } else if (b.frame + 1 < expCount) {
            nextBursts.push({ ...b, frame: b.frame + 1 });
          }
        }
        st.bursts = nextBursts;
      };

      renderFrame(false);
      if (reduced) return;

      return registerSpriteTicker(front, 10, true, () => {
        renderFrame(true);
      });
    }, [gfxState.battleVfx, hasAnythingPotential, activeKey, burstKey, auraId, passiveId, alive]);

    return (
      <span className="relative inline-flex items-center justify-center">
        {gfxState.battleVfx && (
          <canvas
            ref={backRef}
            width={S}
            height={S}
            aria-hidden="true"
            className={`battle-buff-vfx absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[48%] ${scaleClassName} max-w-none z-0 pointer-events-none pixelated`}
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center">{children}</span>
        {gfxState.battleVfx && (
          <canvas
            ref={frontRef}
            width={S}
            height={S}
            aria-hidden="true"
            className={`battle-buff-vfx absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[48%] ${scaleClassName} max-w-none z-20 pointer-events-none pixelated`}
          />
        )}
      </span>
    );
  }
);

UnitBuffVfxOverlay.displayName = 'UnitBuffVfxOverlay';

// ==================== 3. CLICKABLE 3x8 SPRITE SHEET STRIP PREVIEW ====================

interface BuffSpriteSheetPreviewProps {
  buffId: BuffIconId;
  activeCell?: { phase: BuffVfxPhase; frame: number } | null;
  onSelectCell?: (phase: BuffVfxPhase, frame: number) => void;
}

const SHEET_ROWS: Array<{ phase: BuffVfxPhase; label: string; count: number; color: string }> = [
  { phase: 'ACTIVATION', label: 'ACT', count: BUFF_VFX_FRAME_COUNTS.ACTIVATION, color: 'text-amber-300' },
  { phase: 'LOOP', label: 'LOOP', count: BUFF_VFX_FRAME_COUNTS.LOOP, color: 'text-cyan-300' },
  { phase: 'EXPIRATION', label: 'EXP', count: BUFF_VFX_FRAME_COUNTS.EXPIRATION, color: 'text-rose-300' },
];

export const BuffSpriteSheetPreview: React.FC<BuffSpriteSheetPreviewProps> = memo(
  ({ buffId, activeCell = null, onSelectCell }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const pair = getBuffVfxSpriteSheet(buffId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;

      // Subtle dark checkerboard to convey transparent sprite-sheet alpha
      const tile = 8;
      for (let y = 0; y < canvas.height; y += tile) {
        for (let x = 0; x < canvas.width; x += tile) {
          ctx.fillStyle = ((x / tile + y / tile) & 1) === 0 ? '#0D1220' : '#131A2D';
          ctx.fillRect(x, y, tile, tile);
        }
      }

      ctx.drawImage(pair.back, 0, 0);
      ctx.drawImage(pair.front, 0, 0);
    }, [buffId]);

    return (
      <div className="space-y-1.5">
        <div className="relative w-full aspect-[8/3] border border-white/15 bg-[#0A0E19] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={BUFF_VFX_COLS * S}
            height={BUFF_VFX_ROWS * S}
            className="w-full h-full block pixelated"
          />
          {/* Interactive cell grid overlay */}
          <div className="absolute inset-0 grid grid-rows-3">
            {SHEET_ROWS.map((row) => (
              <div key={row.phase} className="grid grid-cols-8">
                {Array.from({ length: BUFF_VFX_COLS }).map((_, col) => {
                  const valid = col < row.count;
                  const isActive =
                    valid && activeCell?.phase === row.phase && activeCell?.frame === col;
                  if (!valid) {
                    return (
                      <div
                        key={col}
                        className="border border-white/5 bg-[#070A12]/65 pointer-events-none"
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
          <div className="flex items-center gap-2.5">
            {SHEET_ROWS.map((r) => (
              <span key={r.phase} className={r.color}>
                {r.label} ({r.count}f)
              </span>
            ))}
          </div>
          <span>64×64 / cell · 512×192 PNG</span>
        </div>
      </div>
    );
  }
);

BuffSpriteSheetPreview.displayName = 'BuffSpriteSheetPreview';

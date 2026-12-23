import { MUTEKI_ANIM_SPRITES, MutekiAnimPose } from '../data/mutekiAnimSprites';
import { AnimState, SpriteMode } from '../types/game';

interface CachedMutekiCanvasPair {
  normal: HTMLCanvasElement;
  prismFlash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
  bottomGapPx: number;
}

const mutekiAnimCache = new Map<MutekiAnimPose, CachedMutekiCanvasPair>();

function buildMutekiCanvases(pose: MutekiAnimPose): CachedMutekiCanvasPair | null {
  if (typeof document === 'undefined') return null;
  const sprite = MUTEKI_ANIM_SPRITES[pose];
  if (!sprite) return null;

  const { width, height, bottomGapPx, matrix } = sprite;

  const normal = document.createElement('canvas');
  normal.width = width;
  normal.height = height;
  const nCtx = normal.getContext('2d');

  const prismFlash = document.createElement('canvas');
  prismFlash.width = width;
  prismFlash.height = height;
  const fCtx = prismFlash.getContext('2d');

  const tint = document.createElement('canvas');
  tint.width = width;
  tint.height = height;
  const tCtx = tint.getContext('2d');

  if (!nCtx || !fCtx || !tCtx) return null;

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const hex = matrix[r]?.[c];
      if (!hex) continue;
      nCtx.fillStyle = hex;
      nCtx.fillRect(c, r, 1, 1);

      // Golden-white invincible prism flash (never ugly red hurt flash on Muteki!)
      fCtx.fillStyle = hex === '#0B0C10' ? '#B45309' : '#FEF9C3';
      fCtx.fillRect(c, r, 1, 1);

      // Rainbow-gold dash afterimage silhouette
      tCtx.fillStyle = hex === '#0B0C10' ? '#4C1D95' : '#FACC15';
      tCtx.fillRect(c, r, 1, 1);
    }
  }

  return { normal, prismFlash, tint, width, height, bottomGapPx };
}

function getMutekiAnimCanvases(pose: MutekiAnimPose): CachedMutekiCanvasPair | null {
  const existing = mutekiAnimCache.get(pose);
  if (existing) return existing;
  const built = buildMutekiCanvases(pose);
  if (built) mutekiAnimCache.set(pose, built);
  return built;
}

const RAINBOW_SPARKS = ['#FDE047', '#EC4899', '#38BDF8', '#4ADE80', '#A855F7'];

/**
 * Dedicated 8-pose sprite-sheet renderer for Kamen Rider Ex-Aid · Hyper Muteki Gamer (PR-020 FINAL FORM).
 * Renders cleanly sliced pixel frames from the Hyper Muteki personality sprite sheet:
 * - IDLE / FULL_BODY / VICTORY -> IDLE ("No Continues!" Pointing Pose)
 * - RUN / DASH -> DASH ("Hyper Dash" with Rainbow Trail)
 * - ATTACK -> alternates PUNCH ("Golden Rapid Punch") & GUN ("Gashacon Key Slasher Gun")
 * - SLASH -> BLADE ("Key Slasher Blade" Rainbow Crescent)
 * - SKILL -> PREP ("Hyper Critical Prep" Crouching Charge with Prism Rings)
 * - FINISHER -> FINISHER ("Hyper Critical Sparking!" Flying Rider Kick)
 * - DAMAGE -> INVINCIBLE (Crossed-Arms "0 DMG" Invincible Pose with Overhead Gold Bar)
 */
export function drawHyperMutekiPixelFrame(
  ctx: CanvasRenderingContext2D,
  mode: SpriteMode,
  anim: AnimState,
  frame: number,
  width: number,
  height: number
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const f = frame % 4;
  const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));

  const pose: MutekiAnimPose =
    mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
      ? 'IDLE'
      : anim === 'RUN' || anim === 'DASH'
        ? 'DASH'
        : anim === 'ATTACK'
          ? f < 2
            ? 'PUNCH'
            : 'GUN'
          : anim === 'SLASH'
            ? 'BLADE'
            : anim === 'SKILL'
              ? 'PREP'
              : anim === 'FINISHER'
                ? 'FINISHER'
                : 'INVINCIBLE';

  const canvases = getMutekiAnimCanvases(pose);
  if (!canvases) return;

  // Scale uniformly relative to IDLE height (69 grid units), matching EX_AID (64) & ZEZTZ (65)
  const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.83)) / 69;
  let drawW = Math.max(12, Math.round(canvases.width * unitScale));
  let drawH = Math.max(12, Math.round(canvases.height * unitScale));

  const maxW = width * 0.94;
  const maxH = height * 0.94;
  if (drawW > maxW || drawH > maxH) {
    const shrink = Math.min(maxW / drawW, maxH / drawH);
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }

  const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));

  const bobY =
    anim === 'IDLE' || mode === 'FULL_BODY'
      ? f === 1 || f === 2
        ? -Math.max(1, Math.round(px * 0.45))
        : 0
      : anim === 'RUN' || anim === 'DASH'
        ? f % 2 === 0
          ? -Math.max(1, Math.round(px * 0.85))
          : 0
        : anim === 'VICTORY'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 2.1))
            : 0
          : anim === 'FINISHER'
            ? -Math.max(3, Math.round(height * 0.05)) + (f % 2 === 0 ? -2 : 1)
            : anim === 'SKILL'
              ? f % 2 === 0
                ? 1
                : 0
              : 0;

  const shiftX =
    anim === 'DASH'
      ? f % 2 === 0
        ? Math.max(2, Math.round(px * 1.2))
        : 1
      : anim === 'ATTACK' && f === 1
        ? Math.max(1, Math.round(px * 0.9))
        : anim === 'SLASH' && (f === 1 || f === 2)
          ? Math.max(1, Math.round(px * 0.9))
          : anim === 'DAMAGE'
            ? f % 2 === 0
              ? -1
              : 1
            : 0;

  const drawX = Math.round((width - drawW) / 2) + shiftX;
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

  // Ground shadow
  ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
  const shadowW = Math.round(Math.min(width * 0.78, Math.max(drawW * 0.58, width * 0.36)));
  ctx.fillRect(
    Math.round((width - shadowW) / 2),
    groundY - Math.max(2, Math.round(px * 0.8)),
    shadowW,
    Math.max(3, Math.round(px * 1.2))
  );

  // Rainbow-Gold Dash Afterimage Ghost
  if (mode === 'BATTLE' && anim === 'DASH') {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(canvases.tint, drawX - Math.round(width * 0.11), drawY, drawW, drawH);
    ctx.restore();
  }

  // Hyper Muteki Golden / Prism Aura & Barrier FX behind sprite
  if (
    mode === 'FULL_BODY' ||
    anim === 'SKILL' ||
    anim === 'FINISHER' ||
    anim === 'VICTORY' ||
    anim === 'DAMAGE'
  ) {
    const shift = f % 2;
    const auraCol = RAINBOW_SPARKS[f % RAINBOW_SPARKS.length];
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(Math.round(width * 0.22), groundY - 3, Math.round(width * 0.56), 2);
    ctx.fillStyle = anim === 'DAMAGE' ? '#FEF08A' : auraCol;
    ctx.fillRect(
      Math.max(2, drawX - 2),
      Math.round(drawY + drawH * 0.24 - shift * 3),
      Math.max(2, Math.round(px * 0.9)),
      Math.round(drawH * 0.38)
    );
    ctx.fillRect(
      Math.min(width - 4, drawX + drawW),
      Math.round(drawY + drawH * 0.24 + shift * 3),
      Math.max(2, Math.round(px * 0.9)),
      Math.round(drawH * 0.38)
    );
  }

  // Main crisp sprite frame (uses golden-white invincible shimmer on frame 0/2 when absorbing hits)
  const usePrismFlash = anim === 'DAMAGE' && f === 0;
  const src = usePrismFlash ? canvases.prismFlash : canvases.normal;
  ctx.drawImage(src, drawX, drawY, drawW, drawH);

  // Foreground sparkling Muteki star glints
  if (mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY' || anim === 'FINISHER' || anim === 'DAMAGE') {
    const sp = f % 2 === 0 ? -Math.max(2, px) : 1;
    const starSize = Math.max(2, Math.round(px * 1.1));
    ctx.fillStyle = f % 2 === 0 ? '#FEF08A' : '#FFFFFF';
    ctx.fillRect(Math.max(1, drawX - starSize), Math.max(2, drawY + 6 + sp), starSize, starSize);
    ctx.fillStyle = RAINBOW_SPARKS[(f + 1) % RAINBOW_SPARKS.length];
    ctx.fillRect(Math.min(width - starSize - 1, drawX + drawW), Math.max(2, drawY + 4 - sp), starSize, starSize);
    if (anim === 'FINISHER') {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(Math.min(width - starSize - 2, drawX + drawW - 4), Math.min(height - starSize - 2, drawY + drawH - 4 + sp), starSize + 1, starSize + 1);
    }
  }
}

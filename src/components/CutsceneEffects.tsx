import React, { useEffect, useRef } from 'react';
import { getRiderFormDef } from '../data/riderForms';
import { CharacterDefinition, EnemyDefinition, RiderFormMode } from '../types/game';
import { drawCharacterPixelFrame } from '../utils/pixelSpriteRenderer';

export interface UltimateTargetEnemy {
  name: string;
  enemyDef?: EnemyDefinition;
  charDef?: CharacterDefinition;
  formMode?: RiderFormMode;
  isRivalRider?: boolean;
}

export const FALLBACK_CUTSCENE_ENEMY: UltimateTargetEnemy = {
  name: 'Bugster Virus',
  enemyDef: {
    id: 'cutscene-bugster',
    name: 'Bugster Virus',
    isBoss: false,
    spriteId: 'worm-monster',
    level: 10,
    element: 'Shadow',
    hp: 1000,
    atk: 100,
    def: 50,
    spd: 100,
    skillName: 'Bugster Strike',
    skillMultiplier: 1.2,
    palette: {
      body: '#4C1D95',
      dark: '#1E1B4B',
      accent: '#EC4899',
      eye: '#FACC15',
    },
  },
};

interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function getZoomCropRect(
  charId: string,
  formMode: RiderFormMode,
  part: 'FACE' | 'BELT' | 'FOOT'
): CropRect {
  const isMuteki = charId === 'PR-020M' || (charId === 'PR-020' && formMode === 'FINAL');
  if (isMuteki) {
    if (part === 'FACE') return { sx: 0.22, sy: 0.06, sw: 0.52, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.24, sy: 0.46, sw: 0.42, sh: 0.24 };
    return { sx: 0.42, sy: 0.42, sw: 0.56, sh: 0.55 };
  }
  if (charId === 'PR-020') {
    if (part === 'FACE') return { sx: 0.23, sy: 0.06, sw: 0.52, sh: 0.37 };
    if (part === 'BELT') return { sx: 0.27, sy: 0.46, sw: 0.42, sh: 0.24 };
    return { sx: 0.42, sy: 0.42, sw: 0.56, sh: 0.55 };
  }
  if (charId === 'PR-016') {
    if (part === 'FACE') return { sx: 0.26, sy: 0.07, sw: 0.46, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.28, sy: 0.46, sw: 0.40, sh: 0.24 };
    return { sx: 0.22, sy: 0.48, sw: 0.56, sh: 0.48 };
  }
  if (charId === 'PR-017' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.26, sy: 0.05, sw: 0.48, sh: 0.35 };
    if (part === 'BELT') return { sx: 0.28, sy: 0.44, sw: 0.44, sh: 0.24 };
    return { sx: 0.24, sy: 0.52, sw: 0.54, sh: 0.46 };
  }
  if (charId === 'PR-010' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.26, sy: 0.04, sw: 0.48, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.26, sy: 0.46, sw: 0.46, sh: 0.24 };
    return { sx: 0.26, sy: 0.52, sw: 0.52, sh: 0.46 };
  }
  if (charId === 'PR-012' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.26, sy: 0.04, sw: 0.48, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.26, sy: 0.46, sw: 0.46, sh: 0.24 };
    return { sx: 0.24, sy: 0.52, sw: 0.54, sh: 0.46 };
  }
  if (charId === 'PR-003' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.24, sy: 0.04, sw: 0.52, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.24, sy: 0.46, sw: 0.50, sh: 0.24 };
    return { sx: 0.22, sy: 0.52, sw: 0.56, sh: 0.46 };
  }
  if (charId === 'PR-018' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.24, sy: 0.06, sw: 0.52, sh: 0.38 };
    if (part === 'BELT') return { sx: 0.26, sy: 0.46, sw: 0.48, sh: 0.24 };
    return { sx: 0.24, sy: 0.50, sw: 0.56, sh: 0.48 };
  }
  if (charId === 'PR-008' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.25, sy: 0.06, sw: 0.50, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.28, sy: 0.48, sw: 0.44, sh: 0.22 };
    return { sx: 0.24, sy: 0.50, sw: 0.56, sh: 0.48 };
  }
  if (charId === 'PR-L01') {
    if (part === 'FACE') return { sx: 0.25, sy: 0.04, sw: 0.50, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.27, sy: 0.35, sw: 0.46, sh: 0.28 };
    return { sx: 0.42, sy: 0.44, sw: 0.56, sh: 0.53 };
  }
  if (charId === 'PR-019' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.22, sy: 0.04, sw: 0.54, sh: 0.38 };
    if (part === 'BELT') return { sx: 0.22, sy: 0.49, sw: 0.50, sh: 0.24 };
    return { sx: 0.44, sy: 0.46, sw: 0.54, sh: 0.52 };
  }
  if (charId === 'PR-005' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.24, sy: 0.05, sw: 0.50, sh: 0.37 };
    if (part === 'BELT') return { sx: 0.25, sy: 0.48, sw: 0.48, sh: 0.24 };
    return { sx: 0.36, sy: 0.42, sw: 0.58, sh: 0.55 };
  }
  if (charId === 'PR-011' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.24, sy: 0.05, sw: 0.52, sh: 0.37 };
    if (part === 'BELT') return { sx: 0.28, sy: 0.48, sw: 0.44, sh: 0.24 };
    return { sx: 0.36, sy: 0.42, sw: 0.58, sh: 0.55 };
  }
  if (charId === 'PR-001' && formMode !== 'FINAL') {
    if (part === 'FACE') return { sx: 0.26, sy: 0.05, sw: 0.48, sh: 0.36 };
    if (part === 'BELT') return { sx: 0.30, sy: 0.45, sw: 0.40, sh: 0.22 };
    return { sx: 0.42, sy: 0.42, sw: 0.54, sh: 0.54 };
  }
  // Generic Rider sprites (PR-001 FINAL .. PR-019 FINAL, Reiwa, Mythic)
  if (part === 'FACE') return { sx: 0.26, sy: 0.05, sw: 0.48, sh: 0.38 };
  if (part === 'BELT') return { sx: 0.29, sy: 0.49, sw: 0.42, sh: 0.25 };
  return { sx: 0.38, sy: 0.42, sw: 0.58, sh: 0.55 };
}

function drawCroppedCharacter(
  ctx: CanvasRenderingContext2D,
  offscreen: HTMLCanvasElement,
  srcSize: number,
  crop: CropRect,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  flipX = false
) {
  const sx = Math.round(srcSize * crop.sx);
  const sy = Math.round(srcSize * crop.sy);
  const sw = Math.round(srcSize * crop.sw);
  const sh = Math.round(srcSize * crop.sh);
  const scale = Math.min(dw / sw, dh / sh);
  const rw = Math.round(sw * scale);
  const rh = Math.round(sh * scale);
  const rx = Math.round(dx + (dw - rw) / 2);
  const ry = Math.round(dy + (dh - rh) / 2);

  ctx.save();
  if (flipX) {
    ctx.translate(rx + rw, ry);
    ctx.scale(-1, 1);
    ctx.drawImage(offscreen, sx, sy, sw, sh, 0, 0, rw, rh);
  } else {
    ctx.drawImage(offscreen, sx, sy, sw, sh, rx, ry, rw, rh);
  }
  ctx.restore();
}

interface RiderCinemaPanelCanvasProps {
  character: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  variant: 'FACE' | 'BELT_FOOT';
  accentPrimary: string;
  accentSecondary: string;
  isMuteki?: boolean;
  flipLayout?: boolean;
  className?: string;
}

/**
 * Full-bleed crisp pixel-art panel renderer for the diagonal Tokusatsu Cut-In:
 * - variant="FACE": dramatic close-up portrait of the Rider's helmet, visor, and shoulders
 * - variant="BELT_FOOT": Rider Driver belt on the inner side channeling energy into an animated kicking foot with pixel sparks
 */
export const RiderCinemaPanelCanvas: React.FC<RiderCinemaPanelCanvasProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  variant,
  accentPrimary,
  accentSecondary,
  isMuteki = false,
  flipLayout = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasW = variant === 'FACE' ? 320 : 460;
  const canvasH = variant === 'FACE' ? 240 : 240;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const srcSize = 240;
    const idleOff = document.createElement('canvas');
    idleOff.width = srcSize;
    idleOff.height = srcSize;
    const idleCtx = idleOff.getContext('2d');

    const kickOff = document.createElement('canvas');
    kickOff.width = srcSize;
    kickOff.height = srcSize;
    const kickCtx = kickOff.getContext('2d');

    if (!idleCtx || !kickCtx) return;

    const formDef = formMode === 'FINAL' ? getRiderFormDef(character.id) : null;
    const effAura = formDef ? formDef.paletteOverride.aura : character.palette.aura;
    const effTrim = formDef ? formDef.paletteOverride.trim : character.palette.trim;

    const faceCrop = getZoomCropRect(character.id, formMode, 'FACE');
    const beltCrop = getZoomCropRect(character.id, formMode, 'BELT');
    const footCrop = getZoomCropRect(character.id, formMode, 'FOOT');

    let customImg: HTMLImageElement | null = null;
    if (customImageUrl) {
      customImg = new Image();
      customImg.crossOrigin = 'anonymous';
      customImg.src = customImageUrl;
    }

    let frame = 0;

    const drawFaceBackdropAndFx = (f: number) => {
      const p = 5;
      // Angled retro pixel speed streaks behind Rider head
      const lineColors = [accentPrimary, accentSecondary, '#FFFFFF'];
      for (let i = 0; i < 7; i++) {
        const ly = 18 + i * 32;
        const lx = ((f * 26 + i * 41) % 140) - 20;
        ctx.fillStyle = lineColors[i % lineColors.length];
        ctx.globalAlpha = 0.28;
        ctx.fillRect(lx, ly, 150 + (i % 3) * 45, p);
      }
      ctx.globalAlpha = 1;
    };

    const drawFaceOverlayFx = (f: number) => {
      const p = 5;
      // Animated visor pixel flash sweep
      const sweepX = 48 + (f % 4) * 52;
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = isMuteki ? '#FEF08A' : '#FFFFFF';
      ctx.fillRect(sweepX, 24, p * 3, canvasH - 48);
      ctx.restore();

      // Hyper Muteki rainbow visor shimmer & golden crown sparkles
      if (isMuteki) {
        const colors = ['#FDE047', '#EC4899', '#38BDF8', '#4ADE80', '#FFFFFF'];
        const sparkPts = [
          [76, 54],
          [228, 62],
          [112, 134],
          [246, 128],
          [168, 36],
        ];
        sparkPts.forEach(([sx, sy], idx) => {
          const step = (f + idx) % 4;
          if (step === 3) return;
          const col = colors[(idx + f) % colors.length];
          ctx.fillStyle = col;
          ctx.fillRect(sx - p, sy, p * 3, p);
          ctx.fillRect(sx, sy - p, p, p * 3);
        });
      }
    };

    const drawBeltAndFootFx = (f: number) => {
      const p = 5;
      const beltCx = flipLayout ? 355 : 105;
      const beltCy = 128;
      const footCx = flipLayout ? 148 : 316;
      const footCy = 124;

      // Pixel energy conduit linking Belt -> Kicking Foot
      const dir = flipLayout ? -1 : 1;
      for (let i = 0; i < 6; i++) {
        const prog = ((f * 0.25 + i / 6) % 1);
        const ex = Math.round(beltCx + dir * (58 + prog * 135));
        const ey = Math.round(beltCy + ((i % 2 === 0 ? -1 : 1) * 8) - prog * 6);
        ctx.fillStyle = i % 2 === 0 ? accentSecondary : '#FFFFFF';
        ctx.fillRect(ex - p, ey - p / 2, p * 3, p);
      }

      // Stepped pixel driver ring around belt
      const ringR = 46 + (f % 4) * 5;
      for (let deg = 0; deg < 360; deg += 24) {
        const rad = ((deg + f * 18) * Math.PI) / 180;
        const rx = Math.round((beltCx + Math.cos(rad) * ringR) / p) * p;
        const ry = Math.round((beltCy + Math.sin(rad) * ringR) / p) * p;
        ctx.fillStyle = deg % 48 === 0 ? '#FFFFFF' : accentPrimary;
        ctx.fillRect(rx, ry, p, p);
      }

      // Blazing pixel flame streaks around kicking foot
      const shift = (f % 4) * 10;
      const streakColors = isMuteki
        ? ['#FDE047', '#EC4899', '#38BDF8', '#4ADE80']
        : [accentPrimary, accentSecondary, '#FDE047', '#FFFFFF'];

      for (let i = 0; i < 6; i++) {
        const sy = footCy - 56 + i * 22;
        const sw = 48 + ((i + f) % 3) * 24;
        const sx = flipLayout
          ? footCx + 42 - shift - i * 4
          : footCx - 42 - sw + shift + i * 4;
        ctx.fillStyle = streakColors[(i + f) % streakColors.length];
        ctx.fillRect(Math.round(sx / p) * p, Math.round(sy / p) * p, Math.round(sw / p) * p, p * 2);
      }

      // Crisp pixel explosion bursts shooting off the boot sole
      const bootTipX = flipLayout ? footCx - 38 : footCx + 38;
      const bootTipY = footCy + 26;
      const sparks = [
        [24, -36],
        [44, -8],
        [30, 28],
        [-24, 34],
        [-38, -18],
        [10, -48],
      ];
      sparks.forEach(([dx, dy], idx) => {
        const step = (f + idx) % 3;
        const px = Math.round((bootTipX + (flipLayout ? -dx : dx) + step * Math.sign(dx || 1) * 6) / p) * p;
        const py = Math.round((bootTipY + dy + step * Math.sign(dy || 1) * 5) / p) * p;
        ctx.fillStyle = idx % 3 === 0 ? '#FFFFFF' : idx % 2 === 0 ? accentPrimary : effTrim || accentSecondary;
        ctx.fillRect(px, py, p * 2, p * 2);
      });

      // Hyper Muteki iconic 3x3 rainbow critical-sparking sole grid!
      if (isMuteki) {
        const gridColors = [
          '#EF4444', '#F97316', '#FACC15',
          '#4ADE80', '#38BDF8', '#EC4899',
          '#A855F7', '#FDE047', '#FFFFFF',
        ];
        const gx0 = Math.round((bootTipX - 24) / p) * p;
        const gy0 = Math.round((bootTipY - 22) / p) * p;
        // Dark border block
        ctx.fillStyle = '#090A0F';
        ctx.fillRect(gx0 - p, gy0 - p, p * 11, p * 11);
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            const idx = (row * 3 + col + f) % gridColors.length;
            ctx.fillStyle = gridColors[idx];
            ctx.fillRect(gx0 + col * p * 3 + 1, gy0 + row * p * 3 + 1, p * 3 - 2, p * 3 - 2);
          }
        }
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, canvasW, canvasH);
      const smooth = character.id === 'PR-L01' || Boolean(customImageUrl);
      ctx.imageSmoothingEnabled = smooth;

      if (variant === 'FACE') {
        drawFaceBackdropAndFx(frame);

        if (customImg && customImg.complete && customImg.naturalWidth > 0) {
          const iw = customImg.naturalWidth;
          const ih = customImg.naturalHeight;
          ctx.drawImage(
            customImg,
            iw * 0.18,
            ih * 0.03,
            iw * 0.64,
            ih * 0.44,
            24,
            8,
            canvasW - 48,
            canvasH - 12
          );
          drawFaceOverlayFx(frame);
          return;
        }

        drawCharacterPixelFrame(idleCtx, character, 'FULL_BODY', 'IDLE', frame, srcSize, srcSize, formMode);
        drawCroppedCharacter(
          ctx,
          idleOff,
          srcSize,
          faceCrop,
          16,
          4,
          canvasW - 32,
          canvasH - 6,
          flipLayout
        );
        drawFaceOverlayFx(frame);
        return;
      }

      // variant === 'BELT_FOOT' (Dedicated Large Rider Driver Belt Close-Up)
      const beltCx = Math.round(canvasW / 2);
      const beltCy = Math.round(canvasH / 2);

      const drawSingleBeltFx = (f: number) => {
        const p = 5;
        const pulseR = 52 + (f % 4) * 8;
        const rainbow = ['#EF4444', '#F97316', '#FACC15', '#4ADE80', '#2DD4BF', '#38BDF8', '#A855F7'];
        ctx.save();
        for (let deg = 0; deg < 360; deg += 24) {
          const rad = ((deg + f * 16) * Math.PI) / 180;
          const rx = Math.round((beltCx + Math.cos(rad) * pulseR) / p) * p;
          const ry = Math.round((beltCy + Math.sin(rad) * pulseR) / p) * p;
          ctx.fillStyle =
            character.id === 'PR-L01'
              ? rainbow[(Math.floor(deg / 24) + f) % rainbow.length]
              : deg % 48 === 0
                ? '#FFFFFF'
                : accentPrimary;
          ctx.fillRect(rx, ry, p * 1.5, p * 1.5);
        }
        ctx.restore();

        // Radiating pixel spark bursts around belt center
        const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315];
        sparkAngles.forEach((deg, idx) => {
          const step = (f + idx) % 3;
          const rad = (deg * Math.PI) / 180;
          const dist = 38 + step * 10;
          const sx = Math.round((beltCx + Math.cos(rad) * dist) / p) * p;
          const sy = Math.round((beltCy + Math.sin(rad) * dist) / p) * p;
          ctx.fillStyle =
            character.id === 'PR-L01'
              ? rainbow[(idx + f) % rainbow.length]
              : idx % 2 === 0
                ? accentSecondary
                : '#FFFFFF';
          ctx.fillRect(sx, sy, p * 1.5, p * 1.5);
        });
      };

      if (customImg && customImg.complete && customImg.naturalWidth > 0) {
        const iw = customImg.naturalWidth;
        const ih = customImg.naturalHeight;
        ctx.drawImage(
          customImg,
          iw * 0.22,
          ih * 0.38,
          iw * 0.56,
          ih * 0.32,
          Math.round(canvasW / 2 - 140),
          20,
          280,
          canvasH - 40
        );
        drawSingleBeltFx(frame);
        return;
      }

      drawCharacterPixelFrame(idleCtx, character, 'FULL_BODY', 'IDLE', frame, srcSize, srcSize, formMode);
      drawCroppedCharacter(
        ctx,
        idleOff,
        srcSize,
        beltCrop,
        Math.round(canvasW / 2 - 130),
        16,
        260,
        canvasH - 32,
        false
      );
      drawSingleBeltFx(frame);
    };

    render();
    const interval = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, 90);

    return () => window.clearInterval(interval);
  }, [character, formMode, customImageUrl, variant, accentPrimary, accentSecondary, isMuteki, flipLayout, canvasW, canvasH]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasW}
      height={canvasH}
      className={`pixelated w-full h-full object-contain select-none ${className}`}
    />
  );
};

interface RiderZoomPartCanvasProps {
  character: CharacterDefinition;
  formMode?: RiderFormMode;
  customImageUrl?: string;
  part: 'FACE' | 'BELT' | 'FOOT';
  accentPrimary: string;
  accentSecondary: string;
  className?: string;
}

export const RiderZoomPartCanvas: React.FC<RiderZoomPartCanvasProps> = ({
  character,
  formMode = 'BASE',
  customImageUrl,
  part,
  accentPrimary,
  accentSecondary,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const outSize = 180;
    const srcSize = 240;
    const offscreen = document.createElement('canvas');
    offscreen.width = srcSize;
    offscreen.height = srcSize;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;

    const formDef = formMode === 'FINAL' ? getRiderFormDef(character.id) : null;
    const effTrim = formDef ? formDef.paletteOverride.trim : character.palette.trim;
    const crop = getZoomCropRect(character.id, formMode, part);

    let customImg: HTMLImageElement | null = null;
    if (customImageUrl) {
      customImg = new Image();
      customImg.crossOrigin = 'anonymous';
      customImg.src = customImageUrl;
    }

    let frame = 0;

    const drawBeltOrFootFx = (f: number) => {
      const p = 5;
      if (part === 'BELT') {
        const pulseR = 32 + (f % 4) * 6;
        ctx.save();
        for (let deg = 0; deg < 360; deg += 30) {
          const rad = ((deg + f * 18) * Math.PI) / 180;
          const rx = Math.round((outSize / 2 + Math.cos(rad) * pulseR) / p) * p;
          const ry = Math.round((outSize / 2 + Math.sin(rad) * pulseR) / p) * p;
          ctx.fillStyle = deg % 60 === 0 ? accentSecondary : accentPrimary;
          ctx.fillRect(rx, ry, p, p);
        }
        ctx.restore();
      } else if (part === 'FOOT') {
        ctx.save();
        const bootX = Math.round(outSize * 0.56);
        const bootY = Math.round(outSize * 0.6);
        const shift = (f % 4) * 8;

        ctx.fillStyle = accentSecondary;
        ctx.fillRect(bootX - 44 - shift, bootY - 12, 42 + shift, p * 2);
        ctx.fillStyle = accentPrimary;
        ctx.fillRect(bootX - 24 - shift * 0.5, bootY - 4, 44 + shift * 0.5, p * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bootX - 10, bootY - 2, 20, p);

        const kickSparks = [
          [16, -24],
          [28, -4],
          [18, 18],
          [-18, 22],
          [-26, -12],
          [6, -32],
        ];
        kickSparks.forEach(([dx, dy], idx) => {
          const step = (f + idx) % 3;
          ctx.fillStyle = idx % 3 === 0 ? '#FFFFFF' : idx % 3 === 1 ? accentPrimary : effTrim || accentSecondary;
          ctx.fillRect(
            Math.round((bootX + dx + step * Math.sign(dx || 1) * 4) / p) * p,
            Math.round((bootY + dy + step * Math.sign(dy || 1) * 4) / p) * p,
            p,
            p
          );
        });
        ctx.restore();
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, outSize, outSize);
      ctx.imageSmoothingEnabled =
        character.id === 'PR-L01' ||
        Boolean(customImageUrl);

      if (customImg && customImg.complete && customImg.naturalWidth > 0) {
        const iw = customImg.naturalWidth;
        const ih = customImg.naturalHeight;
        const cRect =
          part === 'FACE'
            ? { sx: 0.22, sy: 0.04, sw: 0.56, sh: 0.4 }
            : part === 'BELT'
              ? { sx: 0.24, sy: 0.4, sw: 0.52, sh: 0.28 }
              : { sx: 0.24, sy: 0.6, sw: 0.56, sh: 0.38 };
        ctx.drawImage(
          customImg,
          iw * cRect.sx,
          ih * cRect.sy,
          iw * cRect.sw,
          ih * cRect.sh,
          8,
          8,
          outSize - 16,
          outSize - 16
        );
        drawBeltOrFootFx(frame);
        return;
      }

      const mode = part === 'FOOT' ? 'BATTLE' : 'FULL_BODY';
      const anim = part === 'FOOT' ? 'FINISHER' : 'IDLE';
      drawCharacterPixelFrame(offCtx, character, mode, anim, frame, srcSize, srcSize, formMode);
      drawCroppedCharacter(ctx, offscreen, srcSize, crop, 6, 6, outSize - 12, outSize - 12);
      drawBeltOrFootFx(frame);
    };

    render();
    const fps = part === 'FOOT' ? 11 : 7;
    const interval = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, Math.round(1000 / fps));

    return () => window.clearInterval(interval);
  }, [character, formMode, customImageUrl, part, accentPrimary, accentSecondary]);

  return (
    <canvas
      ref={canvasRef}
      width={180}
      height={180}
      className={`pixelated w-full h-full object-contain select-none ${className}`}
    />
  );
};

// 24 crisp square pixel shrapnel particles radiating smoothly in all 360° directions
const PIXEL_DEBRIS = Array.from({ length: 24 }, (_, idx) => {
  const angle = (idx / 24) * Math.PI * 2 + (idx % 2 === 0 ? 0.08 : -0.11);
  const dist = idx % 3 === 0 ? 132 : idx % 3 === 1 ? 104 : 78;
  const dx = `${Math.round(Math.cos(angle) * dist)}px`;
  const dy = `${Math.round(Math.sin(angle) * dist)}px`;
  const size = idx % 4 === 0 ? 11 : idx % 2 === 0 ? 8 : 6;
  const delay = `${(idx % 6) * 28}ms`;
  const colorCycle = ['#FFFFFF', '#FEF08A', '#FACC15', '#FB923C', '#F97316', '#EF4444'];
  return {
    id: `px-${idx}`,
    dx,
    dy,
    size,
    delay,
    color: colorCycle[idx % colorCycle.length],
  };
});

// Precomputed branching pixel lightning bolt direction angles (radians)
const LIGHTNING_ANGLES = [
  -2.65, -1.92, -1.18, -0.42, 0.36, 1.08, 1.88, 2.58,
];

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutQuart(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 4);
}

function easeInOutQuad(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

interface PixelExplosionEffectProps {
  accentPrimary: string;
  accentSecondary: string;
  isMuteki?: boolean;
  isZeztz?: boolean;
  compact?: boolean;
  hideLabel?: boolean;
}

/**
 * Cinematic 64x64 virtual pixel-grid Ultimate Skill Explosion renderer:
 * - Pure white incandescent Energy Core ringed by golden-yellow & blazing orange bands
 * - Multi-layered rapid Shockwave Rings expanding & dissipating with smooth cubic easing
 * - Branching white & gold stepped pixel-art lightning bolts crackling around the blast
 * - 360° radiating pixel particles & lingering dithered pixel smoke
 * - Subtle localized Bloom & Flash strictly behind the crisp pixels (zero pixel blur loss!)
 * - Controlled micro screen shake right on ignition
 */
export const PixelExplosionEffect: React.FC<PixelExplosionEffectProps> = ({
  accentPrimary,
  accentSecondary,
  isMuteki = false,
  isZeztz = false,
  compact = false,
  hideLabel = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const GRID = 64;
    const P = 4; // 64 * 4 = 256px native crisp pixel canvas
    const CX = 32;
    const CY = 32;
    ctx.imageSmoothingEnabled = false;

    const pal = isZeztz
      ? {
          outline: '#450A0A',
          smokeDark: '#1E293B',
          smoke: '#475569',
          outer: '#EF4444',
          mid: '#F97316',
          gold: '#FACC15',
          inner: '#FEF08A',
          core: '#FFFFFF',
          accent: '#2DD4BF',
        }
      : isMuteki
        ? {
            outline: '#4C1D95',
            smokeDark: '#334155',
            smoke: '#64748B',
            outer: '#EC4899',
            mid: '#F97316',
            gold: '#FACC15',
            inner: '#FEF08A',
            core: '#FFFFFF',
            accent: '#38BDF8',
          }
        : {
            outline: '#431407',
            smokeDark: '#1E293B',
            smoke: '#475569',
            outer: '#EF4444',
            mid: '#F97316',
            gold: '#FACC15',
            inner: '#FEF08A',
            core: '#FFFFFF',
            accent: accentSecondary || '#FACC15',
          };

    const setPx = (gx: number, gy: number, color: string, alpha = 1) => {
      const ix = Math.round(gx);
      const iy = Math.round(gy);
      if (ix < 0 || ix >= GRID || iy < 0 || iy >= GRID || alpha <= 0.02) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillStyle = color;
      ctx.fillRect(ix * P, iy * P, P, P);
    };

    const drawPixelBlob = (
      cx: number,
      cy: number,
      r: number,
      mode: 'FIRE' | 'SMOKE',
      alpha = 1
    ) => {
      if (r <= 0.4 || alpha <= 0.03) return;
      const rSq = r * r;
      const rOutSq = (r + 1.1) * (r + 1.1);
      const rMidSq = Math.max(0, (r - 2.1) * (r - 2.1));
      const rGoldSq = Math.max(0, (r - 4.2) * (r - 4.2));
      const rInSq = Math.max(0, (r - 6.1) * (r - 6.1));
      const rCoreSq = Math.max(0, (r - 8.2) * (r - 8.2));

      const minY = Math.max(0, Math.floor(cy - r - 2));
      const maxY = Math.min(GRID - 1, Math.ceil(cy + r + 2));
      const minX = Math.max(0, Math.floor(cx - r - 2));
      const maxX = Math.min(GRID - 1, Math.ceil(cx + r + 2));

      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const dx = gx - cx;
          const dy = gy - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 > rOutSq) continue;

          if (mode === 'SMOKE') {
            // Ordered Bayer-like checkerboard fade as smoke dissipates
            if (alpha < 0.72 && (gx + gy) % 2 === 0 && alpha < 0.42) continue;
            if (d2 > rSq) {
              if ((gx + gy) % 2 === 0) setPx(gx, gy, pal.smokeDark, alpha * 0.85);
            } else if (d2 > rMidSq) {
              setPx(gx, gy, (gx + gy) % 3 === 0 ? pal.smokeDark : pal.smoke, alpha);
            } else {
              setPx(gx, gy, (gx + gy) % 4 === 0 ? pal.outer : pal.smoke, alpha * 0.92);
            }
          } else {
            if (d2 > rSq) {
              setPx(gx, gy, pal.outline, alpha);
            } else if (d2 > rMidSq) {
              setPx(gx, gy, pal.outer, alpha);
            } else if (d2 > rGoldSq) {
              setPx(gx, gy, pal.mid, alpha);
            } else if (d2 > rInSq) {
              setPx(gx, gy, pal.gold, alpha);
            } else if (d2 > rCoreSq) {
              setPx(gx, gy, pal.inner, alpha);
            } else {
              setPx(gx, gy, pal.core, alpha);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawPixelRing = (
      cx: number,
      cy: number,
      radius: number,
      thickness: number,
      color: string,
      alpha = 1,
      dither = false
    ) => {
      if (radius < 1 || alpha <= 0.03) return;
      const half = Math.max(0.55, thickness / 2);
      const minY = Math.max(0, Math.floor(cy - radius - half - 1));
      const maxY = Math.min(GRID - 1, Math.ceil(cy + radius + half + 1));
      const minX = Math.max(0, Math.floor(cx - radius - half - 1));
      const maxX = Math.min(GRID - 1, Math.ceil(cx + radius + half + 1));

      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const dist = Math.hypot(gx - cx, gy - cy);
          if (Math.abs(dist - radius) <= half) {
            if (dither && (gx + gy) % 2 === 0) continue;
            setPx(gx, gy, color, alpha);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawCrossSpark = (
      cx: number,
      cy: number,
      arm: number,
      outerColor: string,
      alpha = 1
    ) => {
      if (arm < 1 || alpha <= 0.05) return;
      setPx(cx, cy, '#FFFFFF', alpha);
      for (let i = 1; i <= Math.round(arm); i++) {
        const col = i <= arm * 0.45 ? '#FFFFFF' : outerColor;
        const fade = alpha * (1 - (i / (arm + 1)) * 0.45);
        setPx(cx + i, cy, col, fade);
        setPx(cx - i, cy, col, fade);
        setPx(cx, cy + i, col, fade);
        setPx(cx, cy - i, col, fade);
      }
      ctx.globalAlpha = 1;
    };

    const drawPixelLine = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color: string,
      thick = false,
      alpha = 1
    ) => {
      const steps = Math.max(Math.abs(Math.round(x1 - x0)), Math.abs(Math.round(y1 - y0)), 1);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = Math.round(x0 + (x1 - x0) * u);
        const py = Math.round(y0 + (y1 - y0) * u);
        setPx(px, py, color, alpha);
        if (thick) {
          setPx(px + 1, py, color, alpha * 0.72);
          setPx(px, py + 1, color, alpha * 0.72);
        }
      }
      ctx.globalAlpha = 1;
    };

    // Stepped pixel branching lightning radiating outward from core
    const drawBranchingLightning = (
      angle: number,
      startR: number,
      endR: number,
      seed: number,
      alpha: number
    ) => {
      if (alpha <= 0.04 || endR <= startR + 2) return;
      const segs = 4;
      let prevX = CX + Math.cos(angle) * startR;
      let prevY = CY + Math.sin(angle) * startR;
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);

      for (let s = 1; s <= segs; s++) {
        const frac = s / segs;
        const r = startR + (endR - startR) * frac;
        const jitter =
          s < segs ? Math.sin(seed * 7.3 + s * 4.7) * 3.1 : Math.cos(seed * 5.1) * 1.4;
        const nextX = CX + Math.cos(angle) * r + perpX * jitter;
        const nextY = CY + Math.sin(angle) * r + perpY * jitter;

        // Golden outer edge + crisp white inner core
        drawPixelLine(prevX, prevY, nextX, nextY, pal.gold, true, alpha * 0.9);
        drawPixelLine(prevX, prevY, nextX, nextY, pal.core, false, alpha);

        // Organic fork branch off middle segments
        if (s === 2 || s === 3) {
          const forkSign = (seed + s) % 2 === 0 ? 1 : -1;
          const forkAng = angle + forkSign * 0.62;
          const forkLen = 4.5 + (s === 2 ? 2.5 : 1);
          const fx = nextX + Math.cos(forkAng) * forkLen;
          const fy = nextY + Math.sin(forkAng) * forkLen;
          drawPixelLine(nextX, nextY, fx, fy, pal.inner, false, alpha * 0.85);
          setPx(fx, fy, '#FFFFFF', alpha);
        }

        prevX = nextX;
        prevY = nextY;
      }
      ctx.globalAlpha = 1;
    };

    const CYCLE_MS = 1650;
    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = 0;

    const renderFrame = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / CYCLE_MS);
      // Softly breathe lingering smoke & embers after the initial cinematic burst completes
      const postHold = elapsed > CYCLE_MS ? ((elapsed - CYCLE_MS) % 900) / 900 : -1;

      ctx.clearRect(0, 0, GRID * P, GRID * P);

      if (postHold < 0) {
        // 1) Multi-layered Shockwave Rings (staggered rapid ease-out expansion & smooth fade)
        const r1P = easeOutQuart(Math.min(1, t / 0.58));
        const r1Alpha = Math.max(0, 1 - Math.pow(t / 0.62, 1.45));
        drawPixelRing(CX, CY, 5 + r1P * 25.5, 1.65, '#FFFFFF', r1Alpha, t > 0.35);

        const r2T = Math.max(0, (t - 0.08) / 0.68);
        const r2Alpha = r2T > 0 ? Math.max(0, 1 - Math.pow(r2T, 1.35)) : 0;
        drawPixelRing(CX, CY, 4 + easeOutCubic(r2T) * 26.5, 1.9, pal.gold, r2Alpha, r2T > 0.45);

        const r3T = Math.max(0, (t - 0.17) / 0.72);
        const r3Alpha = r3T > 0 ? Math.max(0, 1 - Math.pow(r3T, 1.25)) : 0;
        drawPixelRing(CX, CY, 3 + easeOutCubic(r3T) * 27.5, 1.5, pal.mid, r3Alpha, true);

        // 2) Rising / expanding billowing smoke halo behind the core
        if (t > 0.24) {
          const smokeT = easeOutCubic((t - 0.24) / 0.76);
          const smokeAlpha =
            t < 0.55 ? (t - 0.24) / 0.31 : Math.max(0, 1 - (t - 0.55) / 0.45);
          const sp = 5.5 + smokeT * 11.5;
          drawPixelBlob(CX - sp * 0.92, CY - sp * 0.55, 4.2 + smokeT * 3.8, 'SMOKE', smokeAlpha * 0.92);
          drawPixelBlob(CX + sp * 0.95, CY - sp * 0.48, 4.0 + smokeT * 3.6, 'SMOKE', smokeAlpha * 0.88);
          drawPixelBlob(CX - sp * 0.78, CY + sp * 0.72, 3.8 + smokeT * 3.4, 'SMOKE', smokeAlpha * 0.85);
          drawPixelBlob(CX + sp * 0.82, CY + sp * 0.68, 4.1 + smokeT * 3.7, 'SMOKE', smokeAlpha * 0.88);
        }

        // 3) Secondary petal fireball lobes expanding outward around the Energy Core
        if (t < 0.76) {
          const lobeT = easeOutCubic(Math.min(1, t / 0.58));
          const lobeFade = t < 0.44 ? 1 : Math.max(0, 1 - (t - 0.44) / 0.32);
          const lobeDist = 3.2 + lobeT * 9.8;
          const lobeR = Math.max(1, (6.4 - Math.max(0, t - 0.36) * 11.5) * (0.65 + lobeT * 0.45));
          drawPixelBlob(CX - lobeDist, CY - lobeDist * 0.62, lobeR * 0.92, 'FIRE', lobeFade);
          drawPixelBlob(CX + lobeDist, CY - lobeDist * 0.55, lobeR * 0.88, 'FIRE', lobeFade);
          drawPixelBlob(CX - lobeDist * 0.86, CY + lobeDist * 0.74, lobeR * 0.84, 'FIRE', lobeFade);
          drawPixelBlob(CX + lobeDist * 0.9, CY + lobeDist * 0.7, lobeR * 0.94, 'FIRE', lobeFade);
        }

        // 4) Central White-Gold-Orange Energy Core (blinding peak -> smooth golden decay)
        const coreGrow = t < 0.22 ? easeOutQuart(t / 0.22) : 1;
        const coreShrink = t > 0.32 ? easeInOutQuad((t - 0.32) / 0.68) : 0;
        const coreR = Math.max(0, (4.5 + coreGrow * 11.2) * (1 - coreShrink * 0.92));
        const coreAlpha = t < 0.66 ? 1 : Math.max(0, 1 - (t - 0.66) / 0.34);
        drawPixelBlob(CX, CY, coreR, 'FIRE', coreAlpha);

        // Crisp concentric bright yellow & white inner core star during peak ignition
        if (t < 0.42) {
          const starFade = 1 - t / 0.42;
          const arm = 12 + easeOutQuart(t / 0.42) * 14;
          drawCrossSpark(CX, CY, arm, pal.inner, starFade);
          // Diagonal white rays
          const dArm = Math.round(arm * 0.62);
          for (let d = 1; d <= dArm; d++) {
            const c = d < dArm * 0.5 ? '#FFFFFF' : pal.gold;
            const a = starFade * (1 - (d / (dArm + 1)) * 0.5);
            setPx(CX + d, CY + d, c, a);
            setPx(CX - d, CY - d, c, a);
            setPx(CX + d, CY - d, c, a);
            setPx(CX - d, CY + d, c, a);
          }
          ctx.globalAlpha = 1;
        }

        // Pure incandescent white center dot locked at center
        if (t < 0.56) {
          const wR = Math.max(1.5, 6.2 * (1 - t / 0.62));
          for (let dy = -Math.ceil(wR); dy <= Math.ceil(wR); dy++) {
            for (let dx = -Math.ceil(wR); dx <= Math.ceil(wR); dx++) {
              if (dx * dx + dy * dy <= wR * wR) {
                setPx(CX + dx, CY + dy, '#FFFFFF', Math.max(0, 1 - Math.pow(t / 0.56, 2)));
              }
            }
          }
          ctx.globalAlpha = 1;
        }

        // 5) Dynamic Branching White & Gold Pixel Lightning Bolts
        if (t > 0.03 && t < 0.72) {
          const boltAlpha =
            t < 0.14 ? (t - 0.03) / 0.11 : Math.max(0, 1 - (t - 0.14) / 0.58);
          const boltStep = Math.floor(elapsed / 68);
          const startR = 4.5 + easeOutCubic(t) * 6.5;
          const endR = 12.5 + easeOutQuart(Math.min(1, t / 0.45)) * 17.5;
          LIGHTNING_ANGLES.forEach((ang, idx) => {
            // Alternate subsets subtly for energetic tokusatsu crackle without flickering out
            if ((idx + boltStep) % 4 === 0 && t > 0.35) return;
            drawBranchingLightning(
              ang + Math.sin(boltStep * 1.9 + idx) * 0.08,
              startR,
              endR - (idx % 2) * 3.5,
              boltStep * 0.7 + idx * 1.3,
              boltAlpha * (idx % 2 === 0 ? 1 : 0.85)
            );
          });
        }

        // 6) Smooth radial pixel energy embers flying outward across all 360°
        const emberT = easeOutCubic(t);
        const emberAlpha = t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5);
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + 0.16;
          const speed = i % 3 === 0 ? 29 : i % 2 === 0 ? 24 : 18;
          const dist = 4 + emberT * speed;
          const ex = CX + Math.cos(ang) * dist;
          const ey = CY + Math.sin(ang) * dist;
          const col = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? pal.inner : pal.mid;
          setPx(ex, ey, col, emberAlpha);
          if (i % 4 === 0 && t < 0.6) {
            setPx(ex + 1, ey, col, emberAlpha * 0.8);
          }
        }
        ctx.globalAlpha = 1;
      } else {
        // Gentle lingering afterglow sparks & faint smoke shimmer after blast concludes
        const wave = Math.sin(postHold * Math.PI * 2);
        const sparkFade = 0.42 + wave * 0.18;
        drawCrossSpark(CX - 9, CY - 8, 2.5, pal.gold, sparkFade);
        drawCrossSpark(CX + 11, CY - 5, 2.0, '#FFFFFF', sparkFade * 0.9);
        drawCrossSpark(CX - 6, CY + 10, 2.0, pal.accent, sparkFade * 0.8);
        drawCrossSpark(CX + 8, CY + 9, 2.5, pal.inner, sparkFade);
        drawPixelBlob(CX - 10, CY - 6 - postHold * 4, 3.6, 'SMOKE', 0.24 * (1 - postHold * 0.5));
        drawPixelBlob(CX + 10, CY - 4 - postHold * 3, 3.4, 'SMOKE', 0.22 * (1 - postHold * 0.5));
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [accentPrimary, accentSecondary, isMuteki, isZeztz]);

  const bloomSize = compact ? 'w-36 h-36 sm:w-52 sm:h-52' : 'w-64 h-64 sm:w-96 sm:h-96';
  const canvasSize = compact ? 'w-36 h-36 sm:w-48 sm:h-48' : 'w-64 h-64 sm:w-[22rem] sm:h-[22rem]';
  const ring1Size = compact ? 'w-20 h-20 sm:w-28 sm:h-28' : 'w-32 h-32 sm:w-44 sm:h-44';
  const ring2Size = compact ? 'w-16 h-16 sm:w-24 sm:h-24' : 'w-28 h-28 sm:w-40 sm:h-40';
  const ring3Size = compact ? 'w-14 h-14 sm:w-20 sm:h-20' : 'w-24 h-24 sm:w-36 sm:h-36';

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30 overflow-visible animate-explosion-shake">
      {/* Subtle Radial Bloom Glow strictly BEHIND the crisp pixel canvas (preserves razor-sharp pixel art!) */}
      <div
        className={`absolute rounded-full pointer-events-none animate-explosion-bloom ${bloomSize}`}
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(254,240,138,0.58) 28%, rgba(249,115,22,0.34) 56%, rgba(239,68,68,0.12) 78%, transparent 100%)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Quick Ignition Flash Ring */}
      <div
        className={`absolute rounded-full pointer-events-none animate-explosion-flash ${
          compact ? 'w-24 h-24 sm:w-36 sm:h-36' : 'w-44 h-44 sm:w-64 sm:h-64'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(254,240,138,0.6) 45%, transparent 78%)',
        }}
      />

      {/* Multi-Layer Fast-Expanding Eased Shockwave Rings (White -> Gold -> Orange/Accent) */}
      <div
        className={`absolute rounded-full border-white animate-explosion-ring ${ring1Size}`}
        style={{
          boxShadow: '0 0 18px rgba(255,255,255,0.9)',
          animationDelay: '0ms',
        }}
      />
      <div
        className={`absolute rounded-full border-amber-300 animate-explosion-ring ${ring2Size}`}
        style={{
          boxShadow: '0 0 22px rgba(250,204,21,0.85), inset 0 0 12px rgba(250,204,21,0.45)',
          animationDelay: '90ms',
        }}
      />
      <div
        className={`absolute rounded-full animate-explosion-ring ${ring3Size}`}
        style={{
          borderColor: accentPrimary || '#F97316',
          boxShadow: `0 0 20px ${accentPrimary || '#F97316'}CC`,
          animationDelay: '185ms',
        }}
      />

      {/* Crisp 64x64 True Pixel-Art Core, Lightning, Shockwaves & Smoke Canvas */}
      <canvas
        ref={canvasRef}
        width={256}
        height={256}
        className={`pixelated relative z-10 object-contain drop-shadow-[4px_4px_0_#090A0F] ${canvasSize}`}
      />

      {/* 24 Stepped Square Pixel Shrapnel Particles Radiating 360° With Smooth Easing */}
      {PIXEL_DEBRIS.map((sp) => (
        <span
          key={sp.id}
          className="absolute z-20 animate-ult-debris border border-[#090A0F]"
          style={
            {
              width: `${compact ? Math.max(4, sp.size - 3) : sp.size}px`,
              height: `${compact ? Math.max(4, sp.size - 3) : sp.size}px`,
              backgroundColor: sp.color,
              animationDelay: sp.delay,
              '--dx': compact ? `calc(${sp.dx} * 0.65)` : sp.dx,
              '--dy': compact ? `calc(${sp.dy} * 0.65)` : sp.dy,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Post-Hit 8-Bit BOOM! Callout */}
      {!hideLabel && (
        <div
          className={`absolute z-30 ${
            compact ? '-top-3 sm:-top-5 px-2 sm:px-3 py-0.5 text-xs sm:text-base' : '-top-6 sm:-top-10 px-3 sm:px-5 py-1 text-lg sm:text-3xl'
          } bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 border-2 border-white font-black italic text-white tracking-wider shadow-[4px_4px_0_#090A0F] animate-ult-hit-pop landscape-cutscene-pop`}
          style={{
            fontFamily: 'var(--font-display)',
            textShadow: '2px 2px 0 #090A0F',
          }}
        >
          {isMuteki ? 'MUTEKI BLAST!!' : isZeztz ? 'VANISH BOOM!!' : 'CRITICAL BOOM!!'}
        </div>
      )}
    </div>
  );
};

interface ZeztzFootIgnitionCanvasProps {
  stage: 1 | 2 | 3;
  beltStage?: 'PRESS' | 'SLIDE' | 'IMPACT_RAINBOW';
  pressCount?: 1 | 2 | 3;
  isOverVanish?: boolean;
  className?: string;
}

/**
 * 3-stage stepped pixel-art chest-belt + right-leg & boot energy ignition overlay for Kamen Rider Zeztz:
 * - Draws graduated & rainbow LED lights directly on Zeztz's chest driver & diagonal strap
 * - Stage 1: Charge (boot sparks) -> Stage 2: Ignition (leg lightning veins + flame burst) -> Stage 3: Overdrive (blazing aura)
 */
export const ZeztzFootIgnitionCanvas: React.FC<ZeztzFootIgnitionCanvasProps> = ({
  stage,
  beltStage = 'PRESS',
  pressCount = 1,
  isOverVanish = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const GRID = 88;
    const P = 2; // 88 * 2 = 176px native canvas aligned 1:1 to PixelSprite box
    ctx.imageSmoothingEnabled = false;

    const plot = (gx: number, gy: number, w = 1, h = 1, color: string) => {
      if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(gx) * P, Math.round(gy) * P, Math.max(1, Math.round(w)) * P, Math.max(1, Math.round(h)) * P);
    };

    const drawPixelRay = (x0: number, y0: number, x1: number, y1: number, thickness: number, color: string) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = Math.round(x0 + (x1 - x0) * t);
        const y = Math.round(y0 + (y1 - y0) * t);
        const sz = Math.max(1, Math.round(thickness * (1 - t * 0.55)));
        plot(x - Math.floor(sz / 2), y - Math.floor(sz / 2), sz, sz, color);
      }
    };

    const drawLightningBolt = (
      pts: Array<[number, number]>,
      outerColor: string,
      innerColor: string,
      coreColor?: string
    ) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        drawPixelRay(ax, ay, bx, by, 2, outerColor);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        drawPixelRay(ax, ay, bx, by, 1, innerColor);
      }
      if (coreColor && pts.length > 0) {
        pts.forEach(([x, y], idx) => {
          if (idx % 2 === 0) plot(x, y, 1, 1, coreColor);
        });
      }
    };

    // Anchored directly to Zeztz's front (viewer's-left) boot, and chest driver in zeztz_prep.png
    const bx = 22;
    const by = 75;
    const beltCx = 40;
    const beltCy = 45;

    let frame = 0;

    const drawModelChestBeltLight = (f: number) => {
      const rainbow = ['#EF4444', '#F97316', '#FACC15', '#4ADE80', '#2DD4BF', '#38BDF8', '#A855F7'];
      // Diagonal sash pixels from right shoulder (46,40) -> core (40,45) -> left hip (34,50)
      const sashPts: Array<[number, number]> = [
        [46, 40],
        [45, 41],
        [43, 42],
        [42, 43],
        [39, 46],
        [37, 47],
        [36, 48],
        [34, 49],
      ];

      ctx.save();
      if (beltStage === 'IMPACT_RAINBOW') {
        // Full rainbow spectrum running diagonally across Zeztz's chest belt sash & core!
        ctx.globalAlpha = 0.92;
        sashPts.forEach(([sx, sy], idx) => {
          const col = rainbow[(idx + f) % rainbow.length];
          plot(sx, sy, 2, 2, col);
        });

        // Rotating rainbow halo around the chest driver chamber
        const ringPts: Array<[number, number]> = [
          [beltCx - 3, beltCy - 2],
          [beltCx - 1, beltCy - 3],
          [beltCx + 2, beltCy - 3],
          [beltCx + 3, beltCy - 1],
          [beltCx + 3, beltCy + 2],
          [beltCx + 1, beltCy + 3],
          [beltCx - 2, beltCy + 3],
          [beltCx - 3, beltCy + 1],
        ];
        ringPts.forEach(([rx, ry], idx) => {
          plot(rx, ry, 2, 2, rainbow[(idx + f * 2) % rainbow.length]);
        });

        // Dazzling white-teal chest core flash
        plot(beltCx - 1, beltCy - 1, 3, 3, f % 2 === 0 ? '#FFFFFF' : '#FEF08A');
        plot(beltCx, beltCy, 2, 2, f % 2 === 0 ? '#2DD4BF' : '#FFFFFF');

        // Radiating rainbow chest sparks
        const burstOffsets: Array<[number, number]> = [
          [-5, -4],
          [5, -4],
          [-6, 4],
          [6, 3],
        ];
        burstOffsets.forEach(([dx, dy], idx) => {
          const step = (f + idx) % 2;
          plot(beltCx + dx + (dx < 0 ? -step : step), beltCy + dy, 1, 1, rainbow[(idx * 2 + f) % rainbow.length]);
        });
      } else if (beltStage === 'SLIDE') {
        // Cyan/white capsem slide sweep across the chest sash
        const slideIdx = f % sashPts.length;
        sashPts.forEach(([sx, sy], idx) => {
          const near = Math.abs(idx - slideIdx) <= 1;
          plot(sx, sy, near ? 2 : 1, near ? 2 : 1, near ? '#FFFFFF' : '#2DD4BF');
        });
        plot(beltCx - 2, beltCy - 2, 5, 5, f % 2 === 0 ? '#2DD4BF' : '#FEF08A');
        plot(beltCx - 1, beltCy - 1, 3, 3, '#FFFFFF');
      } else {
        // 3-step graduated press glow on Zeztz's chest belt
        const tierCol = pressCount === 3 ? '#FACC15' : pressCount === 2 ? '#F97316' : '#EF4444';
        const litCount = pressCount === 3 ? sashPts.length : pressCount === 2 ? 5 : 3;
        ctx.globalAlpha = pressCount === 3 ? 0.92 : pressCount === 2 ? 0.8 : 0.68;
        sashPts.slice(0, litCount).forEach(([sx, sy], idx) => {
          plot(sx, sy, 1, 1, idx % 2 === 0 ? tierCol : '#FEF08A');
        });
        // Glowing circular driver core
        const rPulse = f % 2 === 0 ? 1 : 0;
        if (pressCount >= 2) {
          plot(beltCx - 2 - rPulse, beltCy - 2, 5 + rPulse, 5, tierCol);
        } else {
          plot(beltCx - 1, beltCy - 1, 3, 3, tierCol);
        }
        plot(beltCx - 1, beltCy - 1, 2, 2, pressCount === 3 ? '#FFFFFF' : '#FEF08A');
      }
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, GRID * P, GRID * P);
      const flick = frame % 4;
      const alt = frame % 2;

      const tipAccent = isOverVanish ? '#2DD4BF' : '#FEF08A';
      const deepFlame = isOverVanish ? '#E11D48' : '#DC2626';
      const midFlame = '#F97316';
      const hotCore = '#FEF08A';

      drawModelChestBeltLight(frame);

      // STAGE 1: CHARGING STANCE (Boot Sparks + Sole Ground Glow)
      if (stage === 1) {
        // Golden rim glow hugging the front red boot
        plot(bx - 5, by + 2, 10, 1, '#F97316');
        plot(bx - 3, by + 1, 6, 1, '#FEF08A');
        plot(bx - 2, by + 2, 4, 1, '#FFFFFF');

        // Crisp radial boot sparks
        const sparks: Array<[number, number, number, number]> = [
          [bx - 7 - alt, by - 1, bx - 10 - alt, by - 4],
          [bx - 6, by - 4 - alt, bx - 8, by - 7 - alt],
          [bx + 4 + alt, by - 2, bx + 7 + alt, by - 5],
          [bx + 5, by + 1, bx + 9 + alt, by],
          [bx - 2, by - 5, bx - 3 + alt, by - 8],
        ];
        sparks.forEach(([x0, y0, x1, y1], idx) => {
          drawPixelRay(x0, y0, x1, y1, 1, idx % 2 === 0 ? '#FB923C' : '#FEF08A');
          plot(x1, y1, 1, 1, '#FFFFFF');
        });
        return;
      }

      // STAGE 2 & 3: IGNITION START + OVERDRIVE BURST
      const isOverdrive = stage === 3;

      // 1) Radiant jagged flame burst spikes radiating around the front boot
      const rays: Array<[number, number, number, number]> = isOverdrive
        ? [
            [bx - 3, by + 1, bx - 17 - alt, by + 1],
            [bx - 4, by, bx - 16, by - 6 - alt],
            [bx - 3, by - 1, bx - 12 - alt, by - 13],
            [bx - 1, by - 2, bx - 6, by - 18 - alt],
            [bx + 1, by - 2, bx + 5, by - 15 - alt],
            [bx + 4, by - 1, bx + 11 + alt, by - 9],
            [bx + 5, by, bx + 15 + alt, by - 2],
            [bx + 4, by + 2, bx + 13, by + 3],
            [bx - 5, by + 2, bx - 13, by + 3],
          ]
        : [
            [bx - 3, by + 1, bx - 12 - alt, by + 1],
            [bx - 4, by, bx - 11, by - 5 - alt],
            [bx - 2, by - 1, bx - 7 - alt, by - 10],
            [bx, by - 2, bx - 2, by - 12 - alt],
            [bx + 3, by - 1, bx + 7 + alt, by - 7],
            [bx + 4, by + 1, bx + 10 + alt, by],
            [bx - 4, by + 2, bx - 9, by + 3],
          ];

      rays.forEach(([x0, y0, x1, y1], idx) => {
        const wOuter = isOverdrive ? 3 : 2;
        drawPixelRay(x0, y0, x1, y1, wOuter, idx % 2 === 0 ? deepFlame : '#EF4444');
        drawPixelRay(
          x0,
          y0,
          Math.round((x0 + x1 * 2) / 3),
          Math.round((y0 + y1 * 2) / 3),
          isOverdrive ? 2 : 1,
          midFlame
        );
        drawPixelRay(x0, y0, Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), 1, hotCore);
      });

      // 2) Leg & thigh crimson/orange overdrive glow halo (Stage 3 thicker flame tongues along shin & thigh)
      if (isOverdrive) {
        const legFlames: Array<[number, number, number, number]> = [
          [24, 67, 17 - alt, 56],
          [27, 63, 21, 51 - alt],
          [31, 58, 28 + alt, 46],
          [36, 56, 39, 47 - alt],
        ];
        legFlames.forEach(([x0, y0, x1, y1], idx) => {
          drawPixelRay(x0, y0, x1, y1, 2, idx % 2 === 0 ? deepFlame : midFlame);
          drawPixelRay(x0, y0, Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), 1, hotCore);
        });
      }

      // 3) Stepped lightning veins climbing boot -> shin -> knee -> thigh (matching IMG_2706 Frames 2 & 3)
      const jitterA = flick < 2 ? -1 : 1;
      const jitterB = flick % 2 === 0 ? 1 : -1;

      const mainVein: Array<[number, number]> = [
        [bx - 1, by - 1],
        [24 + jitterA, 69],
        [26, 63],
        [29 + jitterB, 58],
        [34, 54],
        [38 + jitterA, 50],
      ];
      drawLightningBolt(mainVein, deepFlame, hotCore, '#FFFFFF');

      const sideVein: Array<[number, number]> = [
        [bx + 2, by - 1],
        [28 + jitterB, 67],
        [30, 61],
        [35 + jitterA, 57],
      ];
      drawLightningBolt(sideVein, midFlame, tipAccent, '#FFFFFF');

      // High-voltage lightning crackle branching off the leg in Stage 2/3
      const arcBranch: Array<[number, number]> = isOverdrive
        ? [
            [bx - 5, by - 3],
            [14 + jitterA, by - 10],
            [18, by - 18],
            [13 + jitterB, by - 25],
          ]
        : [
            [bx - 4, by - 2],
            [16 + jitterA, by - 8],
            [19, by - 14],
          ];
      drawLightningBolt(arcBranch, midFlame, tipAccent, '#FFFFFF');

      // 4) Blazing boot core & flying pixel embers
      plot(bx - 4, by, 8, 3, midFlame);
      plot(bx - 3, by + 1, 6, 2, hotCore);
      plot(bx - 1, by + 1, 3, 1, '#FFFFFF');

      const emberCoords: Array<[number, number, string]> = [
        [11 + alt, 66 - flick, '#FEF08A'],
        [15, 58 - alt, '#F97316'],
        [32 + alt, 64 - flick, '#FFFFFF'],
        [38, 52 - alt, tipAccent],
        [9, 72 - alt, '#EF4444'],
      ];
      emberCoords.forEach(([ex, ey, col]) => plot(ex, ey, 1, 1, col));
    };

    render();
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, 85);

    return () => window.clearInterval(timer);
  }, [stage, beltStage, pressCount, isOverVanish]);

  return (
    <canvas
      ref={canvasRef}
      width={176}
      height={176}
      className={`pixelated absolute inset-0 w-full h-full pointer-events-none z-20 ${className}`}
    />
  );
};

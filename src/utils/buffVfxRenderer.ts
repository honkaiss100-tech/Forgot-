import type { BuffIconId } from '../data/buffSystem';
import {
  BUFF_VFX_COLS,
  BUFF_VFX_FRAME_COUNTS,
  BUFF_VFX_FRAME_SIZE,
  BUFF_VFX_PHASE_ROW,
  BUFF_VFX_ROWS,
  BUFF_VFX_SPECS,
  BuffVfxLayer,
  BuffVfxPalette,
  BuffVfxPhase,
} from '../data/buffVfxSpec';

const S = BUFF_VFX_FRAME_SIZE; // 64
const CX = 32;
const CY = 36;
const FY = 52;
const TAU = Math.PI * 2;

export interface BuffVfxSheetPair {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
}

const sheetCache = new Map<BuffIconId, BuffVfxSheetPair>();

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash2(x: number, y: number, seed = 0): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// ==================== CRISP PIXEL PRIMITIVES (64x64 INTEGER GRID) ====================

class PixelPen {
  ctx: CanvasRenderingContext2D;
  ox: number;
  oy: number;
  alphaScale: number;

  constructor(ctx: CanvasRenderingContext2D, ox = 0, oy = 0, alphaScale = 1) {
    this.ctx = ctx;
    this.ox = ox;
    this.oy = oy;
    this.alphaScale = alphaScale;
  }

  px(x: number, y: number, color: string, a = 1) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= S || iy < 0 || iy >= S) return;
    const alpha = a * this.alphaScale;
    if (alpha <= 0.01) return;
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.ox + ix, this.oy + iy, 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: string, a = 1) {
    const alpha = a * this.alphaScale;
    if (alpha <= 0.01 || w <= 0 || h <= 0) return;
    let ix = Math.round(x);
    let iy = Math.round(y);
    let iw = Math.round(w);
    let ih = Math.round(h);
    if (ix < 0) {
      iw += ix;
      ix = 0;
    }
    if (iy < 0) {
      ih += iy;
      iy = 0;
    }
    if (ix + iw > S) iw = S - ix;
    if (iy + ih > S) ih = S - iy;
    if (iw <= 0 || ih <= 0) return;
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.ox + ix, this.oy + iy, iw, ih);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, a = 1, thick = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const off = thick > 1 ? -Math.floor(thick / 2) : 0;
    for (let guard = 0; guard < 180; guard++) {
      this.rect(ix0 + off, iy0 + off, thick, thick, color, a);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  /** Draws an ellipse ring, optionally split by half: 'ALL' | 'BACK' (top) | 'FRONT' (bottom) */
  ellipseRing(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    a = 1,
    thick = 1,
    half: 'ALL' | 'BACK' | 'FRONT' = 'ALL'
  ) {
    const steps = Math.max(24, Math.round(Math.max(rx, ry) * 7));
    const off = thick > 1 ? -Math.floor(thick / 2) : 0;
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * TAU;
      const sinA = Math.sin(ang);
      if (half === 'BACK' && sinA > 0.08) continue;
      if (half === 'FRONT' && sinA < -0.08) continue;
      const x = cx + Math.cos(ang) * rx;
      const y = cy + sinA * ry;
      this.rect(x + off, y + off, thick, thick, color, a);
    }
  }

  ellipseArc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startAng: number,
    endAng: number,
    color: string,
    a = 1,
    thick = 1,
    taper = false
  ) {
    const span = Math.abs(endAng - startAng);
    const steps = Math.max(12, Math.round(Math.max(rx, ry) * span * 2.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = startAng + (endAng - startAng) * t;
      const x = cx + Math.cos(ang) * rx;
      const y = cy + Math.sin(ang) * ry;
      const localThick = taper ? Math.max(1, Math.round(thick * Math.sin(t * Math.PI))) : thick;
      const localAlpha = taper ? a * (0.28 + 0.72 * Math.sin(t * Math.PI)) : a;
      const off = localThick > 1 ? -Math.floor(localThick / 2) : 0;
      this.rect(x + off, y + off, localThick, localThick, color, localAlpha);
    }
  }

  filledEllipse(cx: number, cy: number, rx: number, ry: number, color: string, a = 1, dither = false) {
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(S - 1, Math.ceil(cy + ry));
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(S - 1, Math.ceil(cx + rx));
    for (let y = minY; y <= maxY; y++) {
      const ny = (y - cy) / Math.max(0.5, ry);
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        if (nx * nx + ny * ny <= 1) {
          if (dither && ((x + y) & 1) === 1) continue;
          this.px(x, y, color, a);
        }
      }
    }
  }

  /** Stepped 3-ring soft pixel glow (no CSS blur!) */
  glowDisc(cx: number, cy: number, rx: number, ry: number, pal: BuffVfxPalette, intensity = 0.28) {
    this.filledEllipse(cx, cy, rx, ry, pal.deep, intensity * 0.6, true);
    this.filledEllipse(cx, cy, rx * 0.74, ry * 0.74, pal.mid, intensity * 0.52);
    this.filledEllipse(cx, cy, rx * 0.44, ry * 0.44, pal.bright, intensity * 0.34, true);
  }

  groundRing(pal: BuffVfxPalette, layer: BuffVfxLayer, rx: number, ry: number, y = FY, pulse = 1) {
    const half = layer === 'BACK' ? 'BACK' : 'FRONT';
    if (layer === 'BACK') {
      this.filledEllipse(CX, y, rx * 0.96, ry * 0.92, pal.deep, 0.32 * pulse, true);
    }
    this.ellipseRing(CX, y, rx + 1, ry + 0.5, pal.deep, 0.55 * pulse, 2, half);
    this.ellipseRing(CX, y, rx, ry, pal.mid, 0.9 * pulse, 2, half);
    this.ellipseRing(CX, y, rx - 1, Math.max(1.5, ry - 0.8), pal.bright, 0.92 * pulse, 1, half);
    if (layer === 'FRONT') {
      this.ellipseArc(CX, y, rx - 1, Math.max(1.5, ry - 0.8), 0.35, Math.PI - 0.35, pal.core, 0.65 * pulse, 1, true);
    }
  }

  star4(x: number, y: number, r: number, pal: BuffVfxPalette, a = 1) {
    const ir = Math.max(1, Math.round(r));
    if (ir <= 1) {
      this.px(x, y, pal.core, a);
      return;
    }
    this.rect(x - ir, y, ir * 2 + 1, 1, pal.bright, a * 0.88);
    this.rect(x, y - ir, 1, ir * 2 + 1, pal.bright, a * 0.88);
    if (ir >= 3) {
      this.rect(x - ir + 1, y, ir * 2 - 1, 1, pal.core, a * 0.9);
      this.rect(x, y - ir + 1, 1, ir * 2 - 1, pal.core, a * 0.9);
      this.px(x - 1, y - 1, pal.mid, a * 0.65);
      this.px(x + 1, y - 1, pal.mid, a * 0.65);
      this.px(x - 1, y + 1, pal.mid, a * 0.65);
      this.px(x + 1, y + 1, pal.mid, a * 0.65);
    }
    this.px(x, y, pal.core, a);
  }

  plus(x: number, y: number, size: 1 | 2 | 3, pal: BuffVfxPalette, a = 1) {
    if (size === 1) {
      this.rect(x - 1, y, 3, 1, pal.bright, a);
      this.rect(x, y - 1, 1, 3, pal.bright, a);
      this.px(x, y, pal.core, a);
    } else if (size === 2) {
      this.rect(x - 2, y, 5, 1, pal.mid, a * 0.95);
      this.rect(x, y - 2, 1, 5, pal.mid, a * 0.95);
      this.rect(x - 1, y - 1, 3, 3, pal.deep, a * 0.35);
      this.rect(x - 1, y, 3, 1, pal.bright, a);
      this.rect(x, y - 1, 1, 3, pal.bright, a);
      this.px(x, y, pal.core, a);
    } else {
      this.rect(x - 3, y - 1, 7, 3, pal.deep, a * 0.55);
      this.rect(x - 1, y - 3, 3, 7, pal.deep, a * 0.55);
      this.rect(x - 3, y, 7, 1, pal.mid, a);
      this.rect(x, y - 3, 1, 7, pal.mid, a);
      this.rect(x - 2, y, 5, 1, pal.bright, a);
      this.rect(x, y - 2, 1, 5, pal.bright, a);
      this.px(x, y, pal.core, a);
    }
  }

  heart(x: number, y: number, scale: 1 | 2, pal: BuffVfxPalette, a = 1) {
    const pattern =
      scale === 1
        ? ['.1.1.', '12221', '12321', '.121.', '..1..']
        : ['.11.11.', '1221221', '1232221', '1222221', '.12221.', '..121..', '...1...'];
    const h = pattern.length;
    const w = pattern[0].length;
    const ox = Math.round(x - w / 2);
    const oy = Math.round(y - h / 2);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const ch = pattern[r][c];
        if (ch === '.') continue;
        const col = ch === '3' ? pal.core : ch === '2' ? pal.bright : pal.mid;
        this.px(ox + c, oy + r, col, a);
      }
    }
  }

  arrowUp(x: number, y: number, h: number, pal: BuffVfxPalette, a = 1, wide = false) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    // Glow shaft
    this.rect(ix - 1, iy + 2, 3, Math.max(1, h - 2), pal.deep, a * 0.5);
    this.rect(ix, iy + 1, 1, h, pal.mid, a);
    this.rect(ix, iy + 1, 1, Math.max(1, Math.floor(h * 0.6)), pal.bright, a);
    // Head
    this.px(ix, iy, pal.core, a);
    this.rect(ix - 1, iy + 1, 3, 1, pal.bright, a);
    this.rect(ix - 2, iy + 2, 5, 1, pal.mid, a);
    if (wide) {
      this.rect(ix - 3, iy + 3, 7, 1, pal.mid, a * 0.9);
      this.rect(ix - 1, iy + 2, 3, 1, pal.core, a * 0.85);
      this.rect(ix - 1, iy + 3, 3, Math.max(1, h - 2), pal.mid, a * 0.85);
      this.rect(ix, iy + 2, 1, Math.max(1, h - 2), pal.bright, a);
    }
  }

  arrowRight(x: number, y: number, len: number, pal: BuffVfxPalette, a = 1) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    this.rect(ix - len, iy - 1, len, 3, pal.deep, a * 0.4);
    this.rect(ix - len, iy, len, 1, pal.mid, a * 0.95);
    this.rect(ix - Math.floor(len * 0.55), iy, Math.floor(len * 0.55), 1, pal.bright, a);
    this.px(ix, iy, pal.core, a);
    this.rect(ix - 1, iy - 1, 1, 3, pal.bright, a);
    this.rect(ix - 2, iy - 2, 1, 5, pal.mid, a * 0.95);
  }

  hexOutline(cx: number, cy: number, rx: number, ry: number, color: string, a = 1, thick = 1, rot = Math.PI / 6) {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const ang = rot + (i * TAU) / 6;
      pts.push([cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry]);
    }
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % 6];
      this.line(x0, y0, x1, y1, color, a, thick);
    }
  }

  /** Crisp honeycomb pixel pattern clipped inside an ellipse */
  hexGridDome(cx: number, cy: number, rx: number, ry: number, pal: BuffVfxPalette, a = 0.55, phaseOffset = 0) {
    const cellW = 7;
    const cellH = 6;
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(S - 1, Math.ceil(cy + ry));
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(S - 1, Math.ceil(cx + rx));
    for (let y = minY; y <= maxY; y++) {
      const ny = (y - cy) / ry;
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const d2 = nx * nx + ny * ny;
        if (d2 > 0.98) continue;
        const row = Math.floor((y + phaseOffset) / cellH);
        const lx = ((x + (row & 1 ? 3 : 0)) % cellW + cellW) % cellW;
        const ly = ((y + phaseOffset) % cellH + cellH) % cellH;
        const isEdge =
          (ly === 0 && lx >= 2 && lx <= 4) ||
          (ly === 1 && (lx === 1 || lx === 5)) ||
          ((ly === 2 || ly === 3) && (lx === 0 || lx === 6)) ||
          (ly === 4 && (lx === 1 || lx === 5));
        if (isEdge) {
          const rimBoost = 0.45 + 0.55 * Math.min(1, d2);
          this.px(x, y, d2 > 0.65 ? pal.bright : pal.mid, a * rimBoost);
        }
      }
    }
  }

  /** Sweeping flame tongue rising upward */
  flameTongue(bx: number, by: number, w: number, h: number, sway: number, pal: BuffVfxPalette, a = 1) {
    for (let i = 0; i < h; i++) {
      const t = i / Math.max(1, h - 1); // 0 base -> 1 tip
      const curW = Math.max(1, Math.round(w * (1 - t * 0.88)));
      const dx = Math.sin(t * Math.PI * 1.4 + sway) * (2.2 * t);
      const x = bx + dx - curW / 2;
      const y = by - i;
      const col = t > 0.72 ? pal.core : t > 0.42 ? pal.bright : t > 0.18 ? pal.mid : pal.deep;
      this.rect(x - 1, y, curW + 2, 1, pal.deep, a * 0.35 * (1 - t * 0.4));
      this.rect(x, y, curW, 1, col, a * (0.95 - t * 0.2));
      if (curW >= 3 && t < 0.65) {
        this.rect(x + 1, y, curW - 2, 1, pal.bright, a * 0.7);
      }
    }
  }

  /** Layered feathered pixel wings (for Rider Aegis & Extra Life / Final Form Revive) */
  wingPair(cy: number, spread: number, lift: number, pal: BuffVfxPalette, grand: boolean, a = 1) {
    const feathers = grand ? 5 : 4;
    for (const dir of [-1, 1]) {
      for (let f = 0; f < feathers; f++) {
        const ft = f / (feathers - 1); // 0 top primary -> 1 lower inner
        const len = Math.round((grand ? 25 : 20) * (1 - ft * 0.36) * spread);
        const startX = CX + dir * (4 + f);
        const startY = cy + 2 + f * 3;
        const endY = cy - (grand ? 14 : 10) + f * (grand ? 5.8 : 5) - lift * (1 - ft * 0.6);
        const endX = startX + dir * len;
        // Soft deep backing shadow
        this.line(startX, startY + 1, endX, endY + 2, pal.deep, a * 0.55, 3);
        // Main golden feather
        this.line(startX, startY, endX, endY + 1, pal.mid, a * 0.92, 2);
        // Bright ridge
        this.line(startX, startY - 1, endX - dir * 1, endY, pal.bright, a * 0.96, 2);
        // White tip highlight
        this.line(
          startX + dir * Math.round(len * 0.45),
          startY + (endY - startY) * 0.45 - 1,
          endX,
          endY,
          pal.core,
          a * (0.85 - ft * 0.25),
          1
        );
      }
    }
  }

  coin(cx: number, cy: number, spinPhase: number, pal: BuffVfxPalette, a = 1) {
    const cos = Math.abs(Math.cos(spinPhase));
    const rx = Math.max(1, Math.round(3.5 * cos));
    const ry = 3.5;
    this.filledEllipse(cx, cy, rx + 0.5, ry + 0.5, pal.deep, a * 0.85);
    this.filledEllipse(cx, cy, rx, ry, pal.mid, a);
    if (rx >= 2) {
      this.filledEllipse(cx, cy, rx - 1, ry - 1, pal.bright, a);
      this.px(cx - Math.max(0, rx - 2), cy - 1, pal.core, a);
      this.px(cx, cy, pal.deep, a * 0.55);
    } else {
      this.rect(cx, cy - 2, 1, 5, pal.core, a);
    }
  }

  clockMini(cx: number, cy: number, handAng: number, pal: BuffVfxPalette, a = 1) {
    this.filledEllipse(cx, cy, 4, 4, pal.deep, a * 0.8);
    this.ellipseRing(cx, cy, 4, 4, pal.bright, a, 1);
    this.ellipseRing(cx, cy, 3, 3, pal.core, a * 0.7, 1);
    this.line(cx, cy, cx, cy - 2, pal.core, a, 1);
    this.line(cx, cy, cx + Math.cos(handAng) * 2.6, cy + Math.sin(handAng) * 2.6, pal.accent, a, 1);
    this.px(cx, cy, pal.core, a);
  }

  cancelGlyph(cx: number, cy: number, r: number, pal: BuffVfxPalette, a = 1) {
    this.filledEllipse(cx, cy, r, r, pal.deep, a * 0.72);
    this.ellipseRing(cx, cy, r, r, pal.core, a, 1);
    this.ellipseRing(cx, cy, r + 1, r + 1, pal.mid, a * 0.7, 1);
    const d = r - 1;
    this.line(cx - d, cy - d, cx + d, cy + d, pal.core, a, 1);
    this.line(cx + d, cy - d, cx - d, cy + d, pal.bright, a, 1);
  }

  cardChip(cx: number, cy: number, pal: BuffVfxPalette, a = 1, tall = true) {
    const w = tall ? 4 : 5;
    const h = tall ? 5 : 4;
    const x = Math.round(cx - w / 2);
    const y = Math.round(cy - h / 2);
    this.rect(x - 1, y - 1, w + 2, h + 2, pal.deep, a * 0.45);
    this.rect(x, y, w, h, pal.mid, a * 0.9);
    this.rect(x, y, w, 1, pal.core, a);
    this.rect(x + 1, y + 1, w - 2, h - 2, pal.deep, a * 0.55);
    this.px(x + 1, y + 2, pal.bright, a);
    if (w >= 4) this.px(x + w - 2, y + 2, pal.bright, a);
  }
}

// ==================== 30 DEDICATED BUFF LOOP RENDERERS ====================

function drawBuffLoop(pen: PixelPen, id: BuffIconId, layer: BuffVfxLayer, u: number) {
  const pal = BUFF_VFX_SPECS[id].palette;
  const ang = u * TAU;
  const pulse = 0.86 + 0.14 * Math.sin(ang);
  const pulse2 = 0.82 + 0.18 * Math.cos(ang * 2);

  switch (id) {
    // -------------------- 1. STAT BUFF --------------------
    case 'ATK_UP': {
      pen.groundRing(pal, layer, 20, 5.5, FY, pulse);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 2, 22, 18, pal, 0.34 * pulse);
        // Sweeping crimson crescent arc behind & curving around
        pen.ellipseArc(CX, CY + 1, 19, 17, -1.6 + Math.sin(ang) * 0.15, 1.35 + Math.sin(ang) * 0.15, pal.deep, 0.65, 5, true);
        pen.ellipseArc(CX, CY + 1, 19, 17, -1.55 + Math.sin(ang) * 0.15, 1.3 + Math.sin(ang) * 0.15, pal.mid, 0.95, 3, true);
        pen.ellipseArc(CX + 1, CY + 1, 18.5, 16.5, -1.2 + Math.sin(ang) * 0.15, 0.95 + Math.sin(ang) * 0.15, pal.core, 0.9, 1, true);
        // Soft left counter flame arc
        pen.ellipseArc(CX, CY + 2, 18, 16, Math.PI * 0.65, Math.PI * 1.35, pal.mid, 0.65, 2, true);
      } else {
        // Rising crimson/orange UP arrows around the Rider
        const arrows = [
          { x: 14, off: 0.0, h: 9, wide: false },
          { x: 20, off: 0.45, h: 12, wide: true },
          { x: 46, off: 0.22, h: 11, wide: true },
          { x: 52, off: 0.72, h: 8, wide: false },
        ];
        for (const ar of arrows) {
          const t = (u + ar.off) % 1;
          const y = 48 - t * 34;
          const a = Math.sin(t * Math.PI);
          pen.arrowUp(ar.x, y, ar.h, pal, a, ar.wide);
        }
        // Hot floating embers
        for (let i = 0; i < 7; i++) {
          const t = (u + i * 0.143) % 1;
          const ex = 11 + ((i * 19) % 42) + Math.sin(ang + i * 2) * 2;
          const ey = 51 - t * 38;
          pen.px(ex, ey, i % 2 === 0 ? pal.accent : pal.core, Math.sin(t * Math.PI));
        }
      }
      break;
    }

    case 'SPEED_UP': {
      pen.groundRing(pal, layer, 22, 4.5, FY + 1, pulse2 * 0.75);
      if (layer === 'BACK') {
        pen.glowDisc(CX - 2, CY, 24, 14, pal, 0.28);
        // High-speed wind ribbons behind
        const streaks = [
          { y: 20, len: 24, off: 0.0 },
          { y: 28, len: 30, off: 0.32 },
          { y: 36, len: 34, off: 0.65 },
          { y: 44, len: 26, off: 0.18 },
        ];
        for (const st of streaks) {
          const t = (u + st.off) % 1;
          const x = 6 + t * 56;
          pen.rect(x - st.len, st.y, st.len, 2, pal.mid, 0.55);
          pen.rect(x - Math.round(st.len * 0.5), st.y, Math.round(st.len * 0.5), 1, pal.bright, 0.85);
        }
      } else {
        // Pointed cyan speed arrows darting left -> right
        const arrows = [
          { y: 17, len: 18, off: 0.1 },
          { y: 25, len: 22, off: 0.5 },
          { y: 39, len: 20, off: 0.82 },
          { y: 48, len: 24, off: 0.35 },
        ];
        for (const ar of arrows) {
          const t = (u + ar.off) % 1;
          const x = 16 + t * 44;
          const a = Math.sin(t * Math.PI) * 0.98;
          pen.arrowRight(x, ar.y, ar.len, pal, a);
        }
        // Bright speed-spark pluses
        pen.star4(50, 22 + Math.round(Math.sin(ang) * 2), 2, pal, pulse2);
        pen.star4(13, 33 + Math.round(Math.cos(ang) * 2), 2, pal, 0.85);
        pen.plus(53, 38, 1, pal, 0.9);
        pen.plus(10, 44, 1, pal, 0.8);
      }
      break;
    }

    case 'DEF_UP': {
      pen.groundRing(pal, layer, 20, 5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 20, 19, pal.deep, 0.28);
        pen.filledEllipse(CX, CY - 1, 18, 17, pal.mid, 0.22, true);
        pen.hexGridDome(CX, CY - 1, 19, 18, pal, 0.52, Math.round(u * 6));
      } else {
        pen.ellipseRing(CX, CY - 1, 20, 19, pal.mid, 0.92, 2);
        pen.ellipseRing(CX, CY - 1, 19, 18, pal.bright, 0.9, 1);
        pen.ellipseArc(CX, CY - 1, 18, 17, -2.55, -0.75, pal.core, 0.92, 2, true);
        // Floating bold + badges on sides
        const b1 = Math.sin(ang) * 2.5;
        const b2 = Math.cos(ang) * 2.5;
        pen.plus(13, 27 + b1, 3, pal, 0.96);
        pen.plus(51, 35 + b2, 2, pal, 0.92);
        pen.plus(15, 45 - b2, 1, pal, 0.85);
        pen.star4(49, 20, 2, pal, pulse2);
      }
      break;
    }

    case 'CRIT_UP': {
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 20, 16, pal, 0.3 * pulse);
        // Outer thin vertical golden ring
        pen.ellipseRing(CX, CY, 16, 17, pal.mid, 0.58, 1, 'BACK');
        pen.ellipseRing(CX, CY + 2, 23, 7, pal.mid, 0.78, 2, 'BACK');
        // Vertical crosshair beam
        pen.rect(CX, 10, 1, 10, pal.bright, 0.65);
        pen.rect(CX, 46, 1, 9, pal.bright, 0.65);
      } else {
        // Spinning tilted golden reticle orbit
        pen.ellipseRing(CX, CY + 2, 24, 7.5, pal.deep, 0.45, 2, 'FRONT');
        pen.ellipseRing(CX, CY + 2, 23, 7, pal.bright, 0.96, 1, 'FRONT');
        pen.ellipseArc(CX, CY + 2, 23, 7, ang, ang + 1.5, pal.core, 0.95, 2, true);
        // Orbiting glint bead
        const ox = CX + Math.cos(ang) * 23;
        const oy = CY + 2 + Math.sin(ang) * 7;
        pen.star4(ox, oy, 3, pal, 1);
        // Radiant 4-point star flares
        pen.star4(11, 36, Math.round(3 + Math.sin(ang) * 1), pal, 0.98);
        pen.star4(52, 22, Math.round(3 + Math.cos(ang) * 1), pal, 0.98);
        pen.star4(45, 44, 2, pal, 0.9);
        pen.star4(20, 17, 2, pal, pulse2);
        // Crosshair ticks
        pen.rect(5, CY + 1, 6, 1, pal.bright, 0.75);
        pen.rect(53, CY + 1, 6, 1, pal.bright, 0.75);
      }
      break;
    }

    case 'RIDER_POWER_UP': {
      pen.groundRing(pal, layer, 22, 5.5, FY, pulse2);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 3, 24, 19, pal, 0.4 * pulse);
        // Roaring outer flame wall behind Rider
        pen.flameTongue(13, 52, 8, 28, ang, pal, 0.94);
        pen.flameTongue(21, 51, 9, 34, ang + 1.4, pal, 0.92);
        pen.flameTongue(32, 50, 10, 36, ang + 2.8, pal, 0.85);
        pen.flameTongue(43, 51, 9, 34, ang + 4.1, pal, 0.92);
        pen.flameTongue(51, 52, 8, 27, ang + 5.2, pal, 0.94);
      } else {
        // Low licking foreground flames
        pen.flameTongue(16, 54, 5, 13, ang + 2.0, pal, 0.92);
        pen.flameTongue(48, 54, 5, 14, ang + 4.5, pal, 0.92);
        pen.flameTongue(26, 55, 4, 8, ang + 0.8, pal, 0.78);
        pen.flameTongue(39, 55, 4, 9, ang + 3.6, pal, 0.78);
        // Rising fiery sparks
        for (let i = 0; i < 8; i++) {
          const t = (u + i * 0.125) % 1;
          const sx = 10 + ((i * 23) % 44) + Math.cos(ang + i) * 2;
          const sy = 50 - t * 40;
          pen.rect(sx, sy, i % 3 === 0 ? 2 : 1, 1, i % 2 === 0 ? pal.bright : pal.core, Math.sin(t * Math.PI));
        }
      }
      break;
    }

    // -------------------- 2. AURA --------------------
    case 'RIDER_FIELD': {
      // Concentric magenta-rose field rings at feet
      pen.groundRing(pal, layer, 24, 6.5, FY, pulse);
      pen.ellipseRing(CX, FY, 16, 4, pal.bright, 0.75, 1, layer === 'BACK' ? 'BACK' : 'FRONT');
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 2, 21, 19, pal, 0.34 * pulse);
        pen.ellipseRing(CX, CY, 19, 17, pal.mid, 0.55, 1);
        // Vertical glowing field pillars
        for (const pxX of [13, 21, 43, 51]) {
          const h = 16 + Math.round(Math.sin(ang + pxX) * 5);
          pen.rect(pxX, FY - h, 1, h, pal.bright, 0.45);
        }
      } else {
        // Floating magenta pixel rune/card squares drifting upward
        const runes = [
          { x: 11, off: 0.0 },
          { x: 17, off: 0.52 },
          { x: 47, off: 0.25 },
          { x: 53, off: 0.76 },
        ];
        for (const rn of runes) {
          const t = (u + rn.off) % 1;
          pen.cardChip(rn.x, 49 - t * 30, pal, Math.sin(t * Math.PI) * 0.95, true);
        }
        pen.star4(23, 18 + Math.round(Math.sin(ang) * 2), 2, pal, 0.9);
        pen.star4(42, 20 + Math.round(Math.cos(ang) * 2), 2, pal, 0.9);
      }
      break;
    }

    case 'DEFENSIVE_WARD': {
      pen.groundRing(pal, layer, 23, 6, FY + 2, pulse);
      const bob = Math.sin(ang) * 1.2;
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 22, 20, pal, 0.32);
        // Back inner isometric cube fill & vertical spine
        pen.filledEllipse(CX, CY - 1 + bob, 19, 19, pal.deep, 0.36);
        pen.line(CX, CY - 21 + bob, CX, CY + 17 + bob, pal.mid, 0.5, 1);
      } else {
        // Crisp isometric glowing hexagonal prism cage
        pen.hexOutline(CX, CY - 1 + bob, 20, 20, pal.deep, 0.65, 3, Math.PI / 2);
        pen.hexOutline(CX, CY - 1 + bob, 20, 20, pal.bright, 0.98, 2, Math.PI / 2);
        pen.hexOutline(CX, CY - 1 + bob, 19, 19, pal.core, 0.78, 1, Math.PI / 2);
        // Inner vertical facet edges (left/right/front)
        pen.line(CX, CY - 21 + bob, CX - 17, CY - 11 + bob, pal.core, 0.9, 1);
        pen.line(CX, CY - 21 + bob, CX + 17, CY - 11 + bob, pal.core, 0.9, 1);
        // Floating mini hexagons on left & right
        pen.hexOutline(8, 30 - bob * 1.5, 3.5, 3.5, pal.bright, 0.95, 1, Math.PI / 2);
        pen.hexOutline(10, 42 + bob, 2.5, 2.5, pal.mid, 0.9, 1, Math.PI / 2);
        pen.hexOutline(56, 32 + bob * 1.5, 3.5, 3.5, pal.bright, 0.95, 1, Math.PI / 2);
        pen.hexOutline(53, 44 - bob, 2.5, 2.5, pal.mid, 0.9, 1, Math.PI / 2);
      }
      break;
    }

    case 'ACCEL_AURA': {
      pen.groundRing(pal, layer, 23, 6, FY, pulse2);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 2, 23, 18, pal, 0.34 * pulse);
        // Spiraling emerald cyclone back ribbons
        for (let band = 0; band < 3; band++) {
          const y = 46 - band * 11;
          const rx = 22 - band * 3;
          pen.ellipseArc(CX, y, rx, 5.5, Math.PI + ang * 0.5, TAU + ang * 0.5, pal.mid, 0.82, 2, true);
          pen.ellipseArc(CX, y - 1, rx - 1, 5, Math.PI + ang * 0.5 + 0.3, TAU + ang * 0.5 - 0.3, pal.bright, 0.78, 1, true);
        }
      } else {
        // Spiraling cyclone front sweep ribbons
        pen.ellipseArc(CX, 49, 25, 6.5, 0.1 + Math.sin(ang) * 0.25, Math.PI - 0.1, pal.bright, 0.95, 2, true);
        pen.ellipseArc(CX, 40, 22, 5.5, 0.5, Math.PI - 0.4, pal.core, 0.75, 1, true);
        // Tall rising emerald arrows flanking the Rider
        const t1 = u;
        const t2 = (u + 0.5) % 1;
        pen.arrowUp(12, 46 - t1 * 28, 12, pal, Math.sin(t1 * Math.PI), true);
        pen.arrowUp(52, 44 - t2 * 30, 14, pal, Math.sin(t2 * Math.PI), true);
        pen.arrowUp(19, 49 - t2 * 26, 8, pal, Math.sin(t2 * Math.PI) * 0.9, false);
        pen.arrowUp(45, 48 - t1 * 26, 8, pal, Math.sin(t1 * Math.PI) * 0.9, false);
        pen.star4(54, 18, 2, pal, pulse2);
      }
      break;
    }

    case 'BLAZE_AURA': {
      pen.groundRing(pal, layer, 24, 6, FY + 1, pulse2);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 2, 24, 19, pal, 0.38 * pulse);
        // Twin swirling flame halo arcs
        pen.ellipseArc(CX, CY, 21, 18, -2.5 + ang * 0.15, -0.3 + ang * 0.15, pal.mid, 0.9, 3, true);
        pen.ellipseArc(CX, CY, 20, 17, -2.3 + ang * 0.15, -0.5 + ang * 0.15, pal.accent, 0.92, 1, true);
        pen.flameTongue(10, 52, 7, 22, ang, pal, 0.92);
        pen.flameTongue(54, 52, 7, 23, ang + 3.1, pal, 0.92);
      } else {
        // Swirling twin flame ribbons wrapping around feet
        pen.ellipseArc(CX, 49, 24, 7, 0.05, Math.PI * 0.88, pal.mid, 0.95, 3, true);
        pen.ellipseArc(CX, 48, 23, 6.5, 0.25, Math.PI * 0.72, pal.core, 0.9, 1, true);
        pen.flameTongue(15, 53, 5, 11, ang + 1.5, pal, 0.92);
        pen.flameTongue(49, 53, 5, 12, ang + 4.7, pal, 0.92);
        // Rising golden sparks
        for (let i = 0; i < 6; i++) {
          const t = (u + i * 0.166) % 1;
          const sx = CX + Math.cos(ang + i * 1.1) * (16 + (i % 3) * 4);
          const sy = 50 - t * 38;
          pen.px(sx, sy, i % 2 === 0 ? pal.core : pal.accent, Math.sin(t * Math.PI));
        }
      }
      break;
    }

    case 'RECOVERY_AURA': {
      pen.groundRing(pal, layer, 24, 6, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 2, 22, 18, pal, 0.34 * pulse);
        // Sweeping luminous wind strands behind
        pen.ellipseArc(CX, 44, 24, 9, Math.PI * 0.95, Math.PI * 1.45, pal.bright, 0.8, 2, true);
        pen.ellipseArc(CX, 44, 24, 9, Math.PI * 1.55, Math.PI * 2.05, pal.bright, 0.8, 2, true);
      } else {
        // Bold rising green healing crosses
        const crosses: Array<{ x: number; off: number; sz: 1 | 2 | 3 }> = [
          { x: 16, off: 0.1, sz: 2 },
          { x: 47, off: 0.35, sz: 3 },
          { x: 43, off: 0.72, sz: 3 },
          { x: 20, off: 0.6, sz: 1 },
          { x: 52, off: 0.05, sz: 1 },
        ];
        for (const cr of crosses) {
          const t = (u + cr.off) % 1;
          pen.plus(cr.x, 50 - t * 34, cr.sz, pal, Math.sin(t * Math.PI));
        }
        pen.ellipseArc(CX, 50, 26, 7, 0.15, Math.PI - 0.15, pal.bright, 0.85, 2, true);
      }
      break;
    }

    // -------------------- 3. REGEN / HoT --------------------
    case 'HP_REGEN': {
      pen.groundRing(pal, layer, 18, 4.5, FY + 1, pulse * 0.75);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 20, 17, pal, 0.32 * pulse);
        pen.ellipseRing(CX, CY + 1, 18, 16, pal.bright, 0.5, 1, 'BACK');
      } else {
        // Rising pixel hearts + green crosses
        const t1 = u;
        const t2 = (u + 0.48) % 1;
        pen.heart(17, 46 - t1 * 28, 2, pal, Math.sin(t1 * Math.PI));
        pen.heart(47, 44 - t2 * 26, 1, pal, Math.sin(t2 * Math.PI));
        pen.plus(48, 49 - ((u + 0.18) % 1) * 32, 2, pal, Math.sin(((u + 0.18) % 1) * Math.PI));
        pen.plus(14, 49 - ((u + 0.72) % 1) * 28, 1, pal, Math.sin(((u + 0.72) % 1) * Math.PI));
        pen.plus(42, 46 - ((u + 0.85) % 1) * 30, 1, pal, Math.sin(((u + 0.85) % 1) * Math.PI));
        pen.star4(22, 16, 2, pal, pulse2);
      }
      break;
    }

    case 'ENERGY_REGEN': {
      pen.groundRing(pal, layer, 20, 5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY, 19, 18, pal.deep, 0.32);
        pen.filledEllipse(CX, CY, 17, 16, pal.mid, 0.28, true);
        pen.ellipseRing(CX, CY, 19, 18, pal.bright, 0.8, 1, 'BACK');
      } else {
        pen.ellipseRing(CX, CY, 19, 18, pal.mid, 0.9, 2);
        pen.ellipseArc(CX, CY, 18, 17, -2.4, -0.9, pal.core, 0.85, 1, true);
        // Orbiting glowing blue energy orbs
        for (let i = 0; i < 4; i++) {
          const oa = ang + (i * TAU) / 4;
          const ox = CX + Math.cos(oa) * 22;
          const oy = CY + Math.sin(oa) * 16;
          pen.filledEllipse(ox, oy, 2.5, 2.5, pal.mid, 0.95);
          pen.px(ox - 1, oy - 1, pal.core, 1);
        }
        pen.plus(11, 45 - Math.round(Math.sin(ang) * 2), 2, pal, 0.95);
        pen.plus(53, 24 + Math.round(Math.cos(ang) * 2), 2, pal, 0.9);
      }
      break;
    }

    case 'NANO_REPAIR': {
      pen.groundRing(pal, layer, 21, 5, FY + 1, pulse * 0.85);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 21, 18, pal, 0.32 * pulse);
        // Scanning horizontal mint bar
        const scanY = 18 + Math.round(u * 32);
        pen.rect(14, scanY, 36, 1, pal.bright, 0.72);
        pen.rect(16, scanY + 1, 32, 1, pal.mid, 0.35);
      } else {
        // Bold mint-teal repair crosses + geometric nano pixel squares
        pen.plus(16, 26 + Math.sin(ang) * 2, 3, pal, 0.98);
        pen.plus(48, 34 + Math.cos(ang) * 2.5, 3, pal, 0.95);
        pen.plus(43, 47 - Math.sin(ang) * 2, 2, pal, 0.9);
        const nodes = [
          { x: 12, off: 0.05 },
          { x: 22, off: 0.4 },
          { x: 45, off: 0.2 },
          { x: 52, off: 0.65 },
          { x: 15, off: 0.82 },
          { x: 50, off: 0.92 },
        ];
        for (const nd of nodes) {
          const t = (u + nd.off) % 1;
          const y = 50 - t * 34;
          const a = Math.sin(t * Math.PI);
          pen.rect(nd.x, y, 2, 2, pal.bright, a);
          pen.px(nd.x, y, pal.core, a);
        }
      }
      break;
    }

    case 'VITALITY_SURGE': {
      pen.groundRing(pal, layer, 18, 4.5, FY + 1, pulse2 * 0.8);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 20, 18, pal, 0.38 * pulse2);
        pen.ellipseRing(CX, CY, 16, 16, pal.bright, 0.45 * pulse2, 1);
      } else {
        // Iconic horizontal jagged ECG heartbeat waveform!
        const baseY = 38;
        const pts: Array<[number, number]> = [
          [2, baseY],
          [9, baseY],
          [11, baseY - 7],
          [13, baseY + 6],
          [15, baseY - 2],
          [18, baseY],
          [44, baseY],
          [46, baseY - 3],
          [48, baseY - 12],
          [50, baseY + 9],
          [52, baseY - 4],
          [54, baseY],
          [61, baseY],
        ];
        // Bright travelling pulse head across the ECG line
        const pulseX = (u * 64) % 64;
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          const midX = (x0 + x1) * 0.5;
          const dist = Math.min(Math.abs(midX - pulseX), 64 - Math.abs(midX - pulseX));
          const boost = dist < 12 ? 1 - dist / 12 : 0;
          pen.line(x0, y0, x1, y1, pal.deep, 0.45 + boost * 0.25, 3);
          pen.line(x0, y0, x1, y1, boost > 0.35 ? pal.core : pal.bright, 0.85 + boost * 0.15, 1);
        }
        pen.star4(20, 19, 2, pal, pulse2);
        pen.star4(44, 18, 1, pal, 0.85);
      }
      break;
    }

    case 'FULL_RECOVERY': {
      pen.groundRing(pal, layer, 22, 5.5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 18, 18, pal.deep, 0.3);
        pen.filledEllipse(CX, CY - 1, 16, 16, pal.bright, 0.28, true);
        pen.ellipseRing(CX, CY - 1, 18, 18, pal.core, 0.85, 1);
      } else {
        // Sweeping radiant light ribbons + crisp white 4-point stars
        pen.ellipseArc(CX, 50, 26, 7, 0.2, Math.PI - 0.2, pal.core, 0.9, 2, true);
        pen.ellipseArc(CX, CY - 1, 18, 18, -2.5, -0.6, pal.core, 0.95, 2, true);
        pen.ellipseArc(CX, CY - 1, 19, 19, 0.5, 2.2, pal.bright, 0.78, 1, true);
        pen.star4(11, 24, 2, pal, pulse2);
        pen.star4(52, 23, 3, pal, 0.98);
        pen.star4(50, 44, 2, pal, pulse);
        pen.star4(13, 46, 2, pal, 0.88);
        pen.star4(32, 13, 2, pal, pulse2);
      }
      break;
    }

    // -------------------- 4. SHIELD / BARRIER --------------------
    case 'RIDER_SHIELD': {
      pen.groundRing(pal, layer, 22, 5.5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 21, 20, pal.deep, 0.34);
        pen.hexGridDome(CX, CY - 1, 20, 19, pal, 0.65, Math.round(u * 6));
      } else {
        pen.ellipseRing(CX, CY - 1, 21, 20, pal.deep, 0.65, 3);
        pen.ellipseRing(CX, CY - 1, 21, 20, pal.mid, 0.96, 2);
        pen.ellipseRing(CX, CY - 1, 20, 19, pal.bright, 0.92, 1);
        pen.ellipseArc(CX, CY - 1, 19, 18, -2.6, -1.0, pal.core, 0.92, 2, true);
        // Rising liquid-energy wisps at bottom rim
        pen.flameTongue(11, 53, 4, 10, ang, pal, 0.85);
        pen.flameTongue(53, 53, 4, 10, ang + 3.0, pal, 0.85);
      }
      break;
    }

    case 'ENERGY_BARRIER': {
      pen.groundRing(pal, layer, 21, 5.5, FY + 2, pulse);
      if (layer === 'BACK') {
        // Tall vertical translucent cylindrical barrier
        pen.rect(14, 17, 36, 36, pal.deep, 0.34);
        pen.rect(16, 18, 32, 34, pal.mid, 0.22, );
        pen.ellipseArc(CX, 19, 18, 5, Math.PI, TAU, pal.bright, 0.78, 1);
      } else {
        // Twin bright vertical beam pillars framing the Rider
        for (const pxX of [13, 48]) {
          pen.rect(pxX - 1, 18, 5, 35, pal.deep, 0.5);
          pen.rect(pxX, 18, 3, 35, pal.mid, 0.92);
          pen.rect(pxX + 1, 17, 1, 36, pal.core, 0.96);
        }
        // Secondary inner glowing curtain bars
        pen.rect(19, 20, 1, 32, pal.bright, 0.45 * pulse2);
        pen.rect(44, 20, 1, 32, pal.bright, 0.45 * pulse);
        // Floating shield flecks
        pen.plus(7, 30 + Math.round(Math.sin(ang) * 2), 1, pal, 0.9);
        pen.plus(57, 36 + Math.round(Math.cos(ang) * 2), 1, pal, 0.9);
        pen.star4(56, 20, 1, pal, pulse2);
      }
      break;
    }

    case 'RIDER_AEGIS': {
      pen.groundRing(pal, layer, 23, 5.5, FY + 1, pulse);
      const lift = Math.sin(ang) * 2.2;
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 25, 18, pal, 0.34 * pulse);
        pen.wingPair(CY + 2, 1.0, lift, pal, false, 0.98);
      } else {
        // Golden curving ground embrace arc + shimmering stars
        pen.ellipseArc(CX, 47, 25, 9, 0.05, Math.PI - 0.05, pal.bright, 0.88, 2, true);
        pen.star4(11, 20 - lift, 2, pal, pulse2);
        pen.star4(53, 21 - lift, 2, pal, pulse);
        pen.star4(32, 13, 2, pal, 0.95);
        pen.px(18, 49, pal.core, 0.9);
        pen.px(46, 48, pal.core, 0.9);
      }
      break;
    }

    case 'CYBER_BUBBLE': {
      const bob = Math.sin(ang) * 1.4;
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY + bob, 19, 19, pal.deep, 0.3);
        pen.filledEllipse(CX, CY + bob, 17, 17, pal.mid, 0.24, true);
      } else {
        pen.ellipseRing(CX, CY + bob, 19, 19, pal.mid, 0.95, 2);
        pen.ellipseRing(CX, CY + bob, 18, 18, pal.bright, 0.92, 1);
        // Glossy curved specular highlight on top-left
        pen.ellipseArc(CX, CY + bob, 15, 15, -2.55, -1.65, pal.core, 0.98, 2, true);
        pen.rect(CX - 11, CY - 10 + bob, 2, 2, pal.core, 0.95);
        // Orbiting mini bubbles
        const b1y = 43 + Math.sin(ang + 1) * 3;
        const b2y = 28 + Math.cos(ang) * 3;
        pen.filledEllipse(10, b1y, 4, 4, pal.mid, 0.45);
        pen.ellipseRing(10, b1y, 4, 4, pal.bright, 0.95, 1);
        pen.px(8, b1y - 2, pal.core, 1);
        pen.filledEllipse(53, b2y, 3, 3, pal.mid, 0.45);
        pen.ellipseRing(53, b2y, 3, 3, pal.bright, 0.95, 1);
        pen.px(52, b2y - 1, pal.core, 1);
        pen.plus(54, 42, 1, pal, pulse2);
        pen.star4(13, 21, 1, pal, pulse);
      }
      break;
    }

    case 'GAUGE_GUARD': {
      pen.groundRing(pal, layer, 20, 4.5, FY + 1, pulse * 0.75);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 21, 19, pal, 0.3);
        pen.ellipseRing(CX, CY - 1, 20, 20, pal.mid, 0.85, 1);
        pen.ellipseRing(CX, CY - 1, 18, 18, pal.deep, 0.55, 1);
        // 12 radial gauge dial tick marks
        for (let i = 0; i < 12; i++) {
          const ta = (i * TAU) / 12;
          const inner = i % 3 === 0 ? 15 : 17;
          pen.line(
            CX + Math.cos(ta) * inner,
            CY - 1 + Math.sin(ta) * inner,
            CX + Math.cos(ta) * 20,
            CY - 1 + Math.sin(ta) * 20,
            i % 3 === 0 ? pal.core : pal.bright,
            0.9,
            1
          );
        }
      } else {
        // Active glowing gauge arc segment sweeping around dial
        pen.ellipseArc(CX, CY - 1, 20, 20, -Math.PI / 2, -Math.PI / 2 + ang, pal.accent, 0.95, 2, false);
        pen.ellipseArc(CX, CY - 1, 20, 20, -Math.PI / 2 + ang - 0.5, -Math.PI / 2 + ang, pal.core, 1, 2, true);
        // Needle indicator pip
        const nx = CX + Math.cos(-Math.PI / 2 + ang) * 20;
        const ny = CY - 1 + Math.sin(-Math.PI / 2 + ang) * 20;
        pen.star4(nx, ny, 2, pal, 1);
        pen.star4(11, 27, 1, pal, pulse);
        pen.star4(53, 39, 1, pal, pulse2);
      }
      break;
    }

    // -------------------- 5. CLEANSE / IMMUNITY --------------------
    case 'PURIFY_RESET': {
      pen.groundRing(pal, layer, 22, 5.5, FY + 1, pulse2);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 21, 18, pal, 0.36 * pulse);
        pen.ellipseRing(CX, CY, 19, 18, pal.mid, 0.85, 2);
      } else {
        // Counter-clockwise rewind arcs
        pen.ellipseArc(CX, CY, 19, 18, -ang, -ang + 1.8, pal.core, 0.95, 2, true);
        pen.ellipseArc(CX, CY, 19, 18, -ang + Math.PI, -ang + Math.PI + 1.6, pal.bright, 0.9, 1, true);
        // Mini pixel clock emblem with rewinding hand
        pen.clockMini(12, 42, -ang * 2, pal, 0.98);
        pen.star4(51, 25, 2, pal, pulse2);
        pen.star4(49, 44, 2, pal, pulse);
        pen.star4(16, 20, 2, pal, 0.9);
      }
      break;
    }

    case 'DEBUFF_IMMUNITY': {
      pen.groundRing(pal, layer, 20, 5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 20, 19, pal.deep, 0.32);
        pen.hexGridDome(CX, CY - 1, 19, 18, pal, 0.62, Math.round(u * 3));
      } else {
        pen.ellipseRing(CX, CY - 1, 20, 19, pal.mid, 0.95, 2);
        pen.ellipseRing(CX, CY - 1, 19, 18, pal.bright, 0.92, 1);
        pen.ellipseArc(CX, CY - 1, 18, 17, -2.5, -0.8, pal.core, 0.92, 2, true);
        // Floating golden ward hexagons
        const b = Math.sin(ang) * 2;
        pen.hexOutline(9, 34 + b, 3, 3, pal.bright, 0.95, 1, Math.PI / 2);
        pen.hexOutline(55, 36 - b, 3, 3, pal.bright, 0.95, 1, Math.PI / 2);
        pen.star4(15, 20, 2, pal, pulse2);
        pen.star4(49, 20, 2, pal, pulse);
      }
      break;
    }

    case 'CURE_STATUS': {
      pen.groundRing(pal, layer, 19, 4.5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 20, 17, pal, 0.34 * pulse);
        // Curling green cleansing mist arcs
        pen.ellipseArc(CX, CY + 2, 18, 16, Math.PI * 0.65, Math.PI * 1.4, pal.mid, 0.9, 3, true);
        pen.ellipseArc(CX, CY + 2, 18, 16, -Math.PI * 0.4, Math.PI * 0.35, pal.mid, 0.9, 3, true);
      } else {
        pen.ellipseArc(CX, CY + 1, 18, 16, Math.PI * 0.8 + ang * 0.2, Math.PI * 1.35 + ang * 0.2, pal.core, 0.88, 1, true);
        // Rising bold purifying green arrows
        const t1 = u;
        const t2 = (u + 0.5) % 1;
        pen.arrowUp(12, 47 - t1 * 28, 11, pal, Math.sin(t1 * Math.PI), true);
        pen.arrowUp(52, 46 - t2 * 30, 12, pal, Math.sin(t2 * Math.PI), true);
        pen.star4(45, 19, 2, pal, pulse2);
        pen.star4(18, 22, 1, pal, pulse);
      }
      break;
    }

    case 'ANTI_HACK': {
      pen.groundRing(pal, layer, 20, 5, FY + 1, pulse * 0.85);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 21, 18, pal, 0.34 * pulse);
        pen.ellipseRing(CX, CY, 19, 17, pal.mid, 0.6, 1);
      } else {
        // Digital glitch blocks flashing around character
        const glitches = [
          { x: 10, y: 24, w: 5, h: 4, s: 1 },
          { x: 49, y: 20, w: 4, h: 5, s: 2 },
          { x: 8, y: 42, w: 4, h: 4, s: 3 },
          { x: 17, y: 17, w: 4, h: 3, s: 4 },
          { x: 52, y: 45, w: 4, h: 3, s: 5 },
        ];
        for (const g of glitches) {
          const on = hash2(Math.floor(u * 8), g.s, 77) > 0.22;
          if (!on) continue;
          const jitter = hash2(Math.floor(u * 8), g.s, 13) > 0.5 ? 1 : -1;
          pen.rect(g.x + jitter, g.y, g.w, g.h, pal.mid, 0.85);
          pen.rect(g.x + jitter + 1, g.y + 1, Math.max(1, g.w - 2), Math.max(1, g.h - 2), pal.bright, 0.9);
        }
        // Iconic violet-white cancel glyph ⊗
        pen.cancelGlyph(49, 41 + Math.round(Math.sin(ang) * 1.5), 6, pal, 0.98);
        pen.star4(13, 35, 2, pal, pulse2);
      }
      break;
    }

    case 'SYSTEM_RESTORE': {
      pen.groundRing(pal, layer, 22, 5.5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 19, 18, pal.deep, 0.34);
        pen.ellipseRing(CX, CY - 1, 19, 18, pal.mid, 0.9, 2);
        pen.ellipseRing(CX, CY - 1, 16, 15, pal.bright, 0.55, 1);
      } else {
        pen.ellipseArc(CX, CY - 1, 19, 18, ang, ang + 1.4, pal.core, 0.95, 2, true);
        // Floating pixel status/log panels
        const panels = [
          { x: 10, off: 0.05 },
          { x: 12, off: 0.55 },
          { x: 52, off: 0.28 },
          { x: 54, off: 0.78 },
        ];
        for (const pn of panels) {
          const t = (u + pn.off) % 1;
          pen.cardChip(pn.x, 48 - t * 28, pal, Math.sin(t * Math.PI) * 0.96, true);
        }
        pen.plus(18, 17, 1, pal, pulse2);
        pen.plus(46, 18, 1, pal, pulse);
      }
      break;
    }

    // -------------------- 6. PASSIVE BUFF --------------------
    case 'FINAL_FORM_REVIVE': {
      pen.groundRing(pal, layer, 22, 5, FY + 1, pulse * 0.85);
      const lift = Math.sin(ang) * 2.5;
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY - 1, 27, 20, pal, 0.34 * pulse);
        // Grand sweeping golden phoenix wings
        pen.wingPair(CY + 1, 1.06, lift, pal, true, 1);
      } else {
        // Floating golden halo above Rider's head
        const hy = 13 + Math.round(Math.sin(ang) * 1.4);
        pen.ellipseRing(CX, hy, 9, 2.5, pal.mid, 0.95, 2);
        pen.ellipseRing(CX, hy, 8.5, 2, pal.core, 1, 1);
        pen.star4(10, 18 - lift, 2, pal, pulse2);
        pen.star4(54, 18 - lift, 2, pal, pulse);
        pen.star4(16, 46, 1, pal, 0.9);
        pen.star4(48, 46, 1, pal, 0.9);
      }
      break;
    }

    case 'RIDER_COUNTER': {
      pen.groundRing(pal, layer, 22, 5, FY + 2, pulse2 * 0.85);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY + 1, 21, 18, pal, 0.34 * pulse);
        pen.ellipseArc(CX, CY + 1, 21, 18, ang + Math.PI, ang + TAU - 0.5, pal.deep, 0.7, 5, true);
        pen.ellipseArc(CX, CY + 1, 21, 18, ang + Math.PI, ang + TAU - 0.5, pal.mid, 0.92, 2, true);
      } else {
        // Razor-sharp sweeping crescent parry arc
        pen.ellipseArc(CX, CY + 1, 21, 18, ang - 0.2, ang + Math.PI * 0.95, pal.deep, 0.65, 5, true);
        pen.ellipseArc(CX, CY + 1, 21, 18, ang - 0.15, ang + Math.PI * 0.9, pal.mid, 0.98, 3, true);
        pen.ellipseArc(CX, CY + 1, 20.5, 17.5, ang + 0.2, ang + Math.PI * 0.65, pal.core, 1, 1, true);
        // Leading flash spark
        const lx = CX + Math.cos(ang + Math.PI * 0.85) * 21;
        const ly = CY + 1 + Math.sin(ang + Math.PI * 0.85) * 18;
        pen.star4(lx, ly, 2, pal, 1);
      }
      break;
    }

    case 'TACTICAL_MASTERY': {
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY, 21, 21, pal.deep, 0.22);
        pen.ellipseRing(CX, CY, 21, 21, pal.mid, 0.72, 1);
        pen.ellipseRing(CX, CY, 14, 14, pal.bright, 0.45, 1);
        // Rotating radar sweep wedge (3 fading lines)
        for (let k = 0; k < 4; k++) {
          const sa = ang - k * 0.14;
          pen.line(CX, CY, CX + Math.cos(sa) * 20, CY + Math.sin(sa) * 20, k === 0 ? pal.core : pal.bright, 0.85 - k * 0.18, 1);
        }
      } else {
        // 4 tactical lock-on corner brackets
        const br = 21 + Math.round(Math.sin(ang) * 1);
        const l = 5;
        const x0 = CX - br;
        const x1 = CX + br;
        const y0 = CY - br;
        const y1 = CY + br;
        pen.rect(x0, y0, l, 1, pal.bright, 0.98);
        pen.rect(x0, y0, 1, l, pal.bright, 0.98);
        pen.rect(x1 - l + 1, y0, l, 1, pal.bright, 0.98);
        pen.rect(x1, y0, 1, l, pal.bright, 0.98);
        pen.rect(x0, y1, l, 1, pal.bright, 0.98);
        pen.rect(x0, y1 - l + 1, 1, l, pal.bright, 0.98);
        pen.rect(x1 - l + 1, y1, l, 1, pal.bright, 0.98);
        pen.rect(x1, y1 - l + 1, 1, l, pal.bright, 0.98);
        // Blinking gold target pip
        const bx = CX + Math.cos(1.1) * 14;
        const by = CY + Math.sin(1.1) * 14;
        pen.rect(bx - 1, by - 1, 2, 2, pal.accent, pulse2);
        pen.px(CX - 11, CY - 9, pal.accent, pulse);
      }
      break;
    }

    case 'RIDER_LUCK': {
      pen.groundRing(pal, layer, 20, 4.5, FY + 1, pulse * 0.85);
      if (layer === 'BACK') {
        pen.glowDisc(CX, CY, 22, 18, pal, 0.3 * pulse);
      } else {
        // Spinning pixel gold coins floating around
        const coins = [
          { x: 16, y: 24, ph: 0 },
          { x: 48, y: 25, ph: 1.5 },
          { x: 13, y: 40, ph: 2.8 },
          { x: 49, y: 43, ph: 4.2 },
          { x: 39, y: 17, ph: 0.9 },
        ];
        for (const c of coins) {
          pen.coin(c.x, c.y + Math.sin(ang + c.ph) * 2, ang + c.ph, pal, 0.98);
        }
        // Upward golden luck arrows
        const t1 = u;
        const t2 = (u + 0.5) % 1;
        pen.arrowUp(9, 44 - t1 * 22, 8, pal, Math.sin(t1 * Math.PI) * 0.9, false);
        pen.arrowUp(55, 42 - t2 * 22, 8, pal, Math.sin(t2 * Math.PI) * 0.9, false);
        pen.star4(23, 15, 2, pal, pulse2);
        pen.star4(44, 34, 1, pal, 0.9);
      }
      break;
    }

    case 'IRON_BODY': {
      pen.groundRing(pal, layer, 21, 5, FY + 1, pulse);
      if (layer === 'BACK') {
        pen.filledEllipse(CX, CY - 1, 21, 20, pal.deep, 0.38);
        pen.hexGridDome(CX, CY - 1, 20, 19, pal, 0.68, 0);
      } else {
        pen.ellipseRing(CX, CY - 1, 21, 20, pal.deep, 0.75, 3);
        pen.ellipseRing(CX, CY - 1, 21, 20, pal.mid, 0.96, 2);
        pen.ellipseRing(CX, CY - 1, 20, 19, pal.bright, 0.92, 1);
        pen.ellipseArc(CX, CY - 1, 19, 18, -2.55, -0.85, pal.core, 0.9, 2, true);
        // Twin flanking emerald armor-up arrows
        const t1 = u;
        const t2 = (u + 0.5) % 1;
        pen.arrowUp(9, 47 - t1 * 22, 11, pal, Math.sin(t1 * Math.PI) * 0.95, true);
        pen.arrowUp(55, 47 - t2 * 22, 11, pal, Math.sin(t2 * Math.PI) * 0.95, true);
        pen.plus(10, 20, 1, pal, pulse);
        pen.plus(54, 21, 1, pal, pulse2);
      }
      break;
    }
  }
}

// ==================== 3-PHASE SHEET BAKING (ACTIVATION / LOOP / EXPIRATION) ====================

function drawActivationBurst(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  id: BuffIconId,
  layer: BuffVfxLayer,
  frame: number,
  loopFrame0: HTMLCanvasElement
) {
  const pal = BUFF_VFX_SPECS[id].palette;
  const pen = new PixelPen(ctx, ox, oy, 1);

  if (frame === 0) {
    // Tight blazing core ignition + ground impact shockwave
    if (layer === 'BACK') {
      pen.glowDisc(CX, CY, 14, 14, pal, 0.65);
      pen.ellipseRing(CX, FY, 12, 3.5, pal.core, 0.95, 2);
      pen.ellipseRing(CX, CY, 8, 8, pal.bright, 0.95, 2);
    } else {
      pen.star4(CX, CY, 7, pal, 1);
      pen.ellipseRing(CX, CY, 6, 6, pal.core, 0.95, 1);
    }
  } else if (frame === 1) {
    // Rapid radial pixel burst expanding outward + emerging silhouette
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.58;
    const sc = 0.72;
    const dw = Math.round(S * sc);
    const dh = Math.round(S * sc);
    ctx.drawImage(loopFrame0, 0, 0, S, S, ox + Math.round((S - dw) / 2), oy + Math.round((S - dh) / 2), dw, dh);
    ctx.restore();

    if (layer === 'BACK') {
      pen.ellipseRing(CX, CY, 19, 18, pal.mid, 0.85, 2);
      pen.ellipseRing(CX, CY, 17, 16, pal.core, 0.75, 1);
      pen.ellipseRing(CX, FY, 22, 5.5, pal.bright, 0.9, 2);
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + 0.2;
        pen.line(
          CX + Math.cos(a) * 10,
          CY + Math.sin(a) * 10,
          CX + Math.cos(a) * 24,
          CY + Math.sin(a) * 22,
          i % 2 === 0 ? pal.core : pal.bright,
          0.92,
          1
        );
      }
      pen.star4(CX, CY, 4, pal, 0.85);
    }
  } else if (frame === 2) {
    // Overshoot pop (110%) with crisp outer ring & sparkle ring
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.94;
    const sc = 1.1;
    const dw = Math.round(S * sc);
    const dh = Math.round(S * sc);
    ctx.drawImage(loopFrame0, 0, 0, S, S, ox + Math.round((S - dw) / 2), oy + Math.round((S - dh) / 2), dw, dh);
    ctx.restore();

    if (layer === 'BACK') {
      pen.ellipseRing(CX, CY, 27, 25, pal.bright, 0.52, 1);
      pen.ellipseRing(CX, FY, 28, 7, pal.mid, 0.55, 1);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.5;
        pen.star4(CX + Math.cos(a) * 25, CY + Math.sin(a) * 22, 2, pal, 0.85);
      }
    }
  } else {
    // Frame 3: Clean settle into loop frame 0 with subtle finishing glint
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.drawImage(loopFrame0, 0, 0, S, S, ox, oy, S, S);
    ctx.restore();

    if (layer === 'FRONT') {
      pen.star4(CX - 18, CY - 16, 2, pal, 0.65);
      pen.star4(CX + 18, CY - 14, 2, pal, 0.65);
    }
  }
  ctx.globalAlpha = 1;
}

function drawExpirationDissolve(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  id: BuffIconId,
  frame: number,
  sourceFrame: HTMLCanvasElement
) {
  const sctx = sourceFrame.getContext('2d');
  if (!sctx) return;
  const src = sctx.getImageData(0, 0, S, S).data;
  const outImg = ctx.createImageData(S, S);
  const dst = outImg.data;

  const pal = BUFF_VFX_SPECS[id].palette;
  const [br, bg, bb] = hexToRgb(pal.bright);
  const [cr, cg, cb] = hexToRgb(pal.core);

  // Survival fraction drops across 4 frames: 0.76 -> 0.48 -> 0.24 -> 0.09
  const keepThresholds = [0.76, 0.48, 0.24, 0.09];
  const keep = keepThresholds[frame] ?? 0.1;
  const spread = (frame + 1) * 2.4;
  const lift = (frame + 1) * 1.45;
  const alphaFade = [0.95, 0.82, 0.62, 0.42][frame] ?? 0.4;

  // Deterministic 2x2 pixel-chunk breakup for crisp retro dissolve
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (y * S + x) * 4;
      const sa = src[idx + 3];
      if (sa < 24) continue;

      const bx = x >> 1;
      const by = y >> 1;
      const rnd = hash2(bx, by, 303);
      if (rnd > keep) continue;

      // Pixels closer to dying threshold drift farther & shift brighter
      const dx = x - CX;
      const dy = y - CY;
      const dist = Math.hypot(dx, dy) || 1;
      const scatter = (0.45 + hash2(bx, by, 911) * 0.9) * spread;
      const nx = Math.round(x + (dx / dist) * scatter + (hash2(bx, by, 41) - 0.5) * spread * 0.7);
      const ny = Math.round(y + (dy / dist) * scatter * 0.55 - lift * (0.4 + hash2(bx, by, 73)));

      if (nx < 0 || nx >= S || ny < 0 || ny >= S) continue;
      const oIdx = (ny * S + nx) * 4;
      const edgeBright = rnd > keep * 0.72;
      const sparkCore = rnd > keep * 0.9;

      if (sparkCore) {
        dst[oIdx] = cr;
        dst[oIdx + 1] = cg;
        dst[oIdx + 2] = cb;
      } else if (edgeBright) {
        dst[oIdx] = br;
        dst[oIdx + 1] = bg;
        dst[oIdx + 2] = bb;
      } else {
        dst[oIdx] = src[idx];
        dst[oIdx + 1] = src[idx + 1];
        dst[oIdx + 2] = src[idx + 2];
      }
      dst[oIdx + 3] = Math.max(dst[oIdx + 3], Math.round(sa * alphaFade));
    }
  }

  ctx.putImageData(outImg, ox, oy);
}

function bakeLayerSheet(id: BuffIconId, layer: BuffVfxLayer): HTMLCanvasElement {
  const sheet = createCanvas(BUFF_VFX_COLS * S, BUFF_VFX_ROWS * S);
  const ctx = sheet.getContext('2d');
  if (!ctx) return sheet;
  ctx.imageSmoothingEnabled = false;

  const scratch = createCanvas(S, S);
  const sctx = scratch.getContext('2d');

  // Row 1: Loop (8 seamless frames)
  const loopRowY = BUFF_VFX_PHASE_ROW.LOOP * S;
  const loopCount = BUFF_VFX_FRAME_COUNTS.LOOP;
  for (let f = 0; f < loopCount; f++) {
    const pen = new PixelPen(ctx, f * S, loopRowY, 1);
    drawBuffLoop(pen, id, layer, f / loopCount);
  }
  ctx.globalAlpha = 1;

  // Capture Loop frame 0 for Activation morphing & Expiration dissolve
  if (sctx) {
    sctx.clearRect(0, 0, S, S);
    sctx.drawImage(sheet, 0, loopRowY, S, S, 0, 0, S, S);
  }

  // Row 0: Activation (4 frames)
  const actRowY = BUFF_VFX_PHASE_ROW.ACTIVATION * S;
  for (let f = 0; f < BUFF_VFX_FRAME_COUNTS.ACTIVATION; f++) {
    drawActivationBurst(ctx, f * S, actRowY, id, layer, f, scratch);
  }

  // Row 2: Expiration (4 frames, sampled from Loop frame 4 for organic mid-cycle shatter)
  if (sctx) {
    sctx.clearRect(0, 0, S, S);
    sctx.drawImage(sheet, 4 * S, loopRowY, S, S, 0, 0, S, S);
  }
  const expRowY = BUFF_VFX_PHASE_ROW.EXPIRATION * S;
  for (let f = 0; f < BUFF_VFX_FRAME_COUNTS.EXPIRATION; f++) {
    drawExpirationDissolve(ctx, f * S, expRowY, id, f, scratch);
  }

  return sheet;
}

/**
 * Returns cached 512x192 (8 cols x 3 rows of 64x64 cells) back & front sprite sheets.
 * Lazy-baked on first request per buff ID for instant battle blitting.
 */
export function getBuffVfxSpriteSheet(id: BuffIconId): BuffVfxSheetPair {
  const existing = sheetCache.get(id);
  if (existing) return existing;
  const pair: BuffVfxSheetPair = {
    back: bakeLayerSheet(id, 'BACK'),
    front: bakeLayerSheet(id, 'FRONT'),
  };
  sheetCache.set(id, pair);
  return pair;
}

export function drawBuffVfxFrame(
  ctx: CanvasRenderingContext2D,
  id: BuffIconId,
  layer: BuffVfxLayer,
  phase: BuffVfxPhase,
  frameIndex: number,
  alpha = 1,
  destSize = S
): void {
  if (alpha <= 0.01) return;
  const pair = getBuffVfxSpriteSheet(id);
  const src = layer === 'BACK' ? pair.back : pair.front;
  const maxFrames = BUFF_VFX_FRAME_COUNTS[phase];
  const safeFrame = ((Math.floor(frameIndex) % maxFrames) + maxFrames) % maxFrames;
  const sx = safeFrame * S;
  const sy = BUFF_VFX_PHASE_ROW[phase] * S;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(src, sx, sy, S, S, 0, 0, destSize, destSize);
  ctx.restore();
}

/**
 * Composites BACK + FRONT layers into a clean downloadable sprite sheet PNG canvas.
 * - cellSize = 64  -> 512x192 px
 * - cellSize = 128 -> 1024x384 px (nearest-neighbor crisp 2x scale)
 * Transparent background by default so it drops straight into Godot/Unity/RPG Maker.
 */
export function buildExportSpriteSheetCanvas(
  id: BuffIconId,
  cellSize: 64 | 128 = 64,
  includeGuides = false
): HTMLCanvasElement {
  const pair = getBuffVfxSpriteSheet(id);
  const outW = BUFF_VFX_COLS * cellSize;
  const outH = BUFF_VFX_ROWS * cellSize;
  const out = createCanvas(outW, outH);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;

  if (includeGuides) {
    ctx.fillStyle = '#0B0F1C';
    ctx.fillRect(0, 0, outW, outH);
    const phases: Array<{ label: string; row: number; count: number; tint: string }> = [
      { label: 'ACT', row: 0, count: 4, tint: 'rgba(250,204,21,0.08)' },
      { label: 'LOOP', row: 1, count: 8, tint: 'rgba(56,189,248,0.06)' },
      { label: 'EXP', row: 2, count: 4, tint: 'rgba(244,63,94,0.08)' },
    ];
    for (const p of phases) {
      for (let c = 0; c < p.count; c++) {
        ctx.fillStyle = p.tint;
        ctx.fillRect(c * cellSize, p.row * cellSize, cellSize, cellSize);
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.strokeRect(c * cellSize + 0.5, p.row * cellSize + 0.5, cellSize - 1, cellSize - 1);
      }
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      ctx.font = `bold ${cellSize === 128 ? 14 : 9}px monospace`;
      ctx.fillText(p.label, 4, p.row * cellSize + (cellSize === 128 ? 16 : 11));
    }
  }

  ctx.drawImage(pair.back, 0, 0, pair.back.width, pair.back.height, 0, 0, outW, outH);
  ctx.drawImage(pair.front, 0, 0, pair.front.width, pair.front.height, 0, 0, outW, outH);
  return out;
}

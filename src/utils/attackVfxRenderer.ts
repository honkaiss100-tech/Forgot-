import {
  ATTACK_VFX_CELL_H,
  ATTACK_VFX_CELL_W,
  ATTACK_VFX_COLS,
  ATTACK_VFX_FRAME_COUNTS,
  ATTACK_VFX_PHASE_ORDER,
  ATTACK_VFX_PHASE_ROW,
  ATTACK_VFX_ROWS,
  AttackVfxPalette,
  AttackVfxPhase,
  AttackVfxType,
} from '../data/attackVfxSpec';

const W = ATTACK_VFX_CELL_W; // 128
const H = ATTACK_VFX_CELL_H; // 64
const AX = 30; // Attacker center X (left 64x64 crop [0..64))
const AY = 36; // Mid-body Y
const TX = 96; // Target center X (right 64x64 crop [64..128))
const TY = 36; // Target mid-body Y
const FY = 52; // Ground floor Y
const TAU = Math.PI * 2;

const MAX_CACHE_ENTRIES = 28;
const sheetCache = new Map<string, HTMLCanvasElement>();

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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function paletteKey(type: AttackVfxType, p: AttackVfxPalette): string {
  return `${type}|${p.deep}|${p.primary}|${p.secondary}|${p.accent}`;
}

// ==================== TINY 3x5 / 4x5 PIXEL FONT (CRITICAL! / OVERKILL!) ====================

const PIXEL_FONT_5: Record<string, string[]> = {
  A: ['.11.', '1..1', '1111', '1..1', '1..1'],
  C: ['.111', '1...', '1...', '1...', '.111'],
  E: ['111', '1..', '11.', '1..', '111'],
  I: ['111', '.1.', '.1.', '.1.', '111'],
  K: ['1..1', '1.1.', '11..', '1.1.', '1..1'],
  L: ['1..', '1..', '1..', '1..', '111'],
  O: ['.11.', '1..1', '1..1', '1..1', '.11.'],
  R: ['111.', '1..1', '111.', '1.1.', '1..1'],
  T: ['111', '.1.', '.1.', '.1.', '.1.'],
  V: ['1..1', '1..1', '1..1', '.11.', '.11.'],
  '!': ['11', '11', '11', '..', '11'],
};

// ==================== CRISP PIXEL PEN (128x64 INTEGER GRID) ====================

class AttackPixelPen {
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
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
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
    if (ix + iw > W) iw = W - ix;
    if (iy + ih > H) ih = H - iy;
    if (iw <= 0 || ih <= 0) return;
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.ox + ix, this.oy + iy, iw, ih);
  }

  disc(cx: number, cy: number, r: number, color: string, a = 1) {
    const ir = Math.ceil(r);
    const r2 = r * r;
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        if (dx * dx + dy * dy <= r2) {
          this.px(cx + dx, cy + dy, color, a);
        }
      }
    }
  }

  ellipseFill(cx: number, cy: number, rx: number, ry: number, color: string, a = 1) {
    if (rx <= 0 || ry <= 0) return;
    const irx = Math.ceil(rx);
    const iry = Math.ceil(ry);
    for (let dy = -iry; dy <= iry; dy++) {
      for (let dx = -irx; dx <= irx; dx++) {
        const nx = dx / rx;
        const ny = dy / ry;
        if (nx * nx + ny * ny <= 1) {
          this.px(cx + dx, cy + dy, color, a);
        }
      }
    }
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
    for (let guard = 0; guard < 260; guard++) {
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

  glowLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    p: AttackVfxPalette,
    outerW: number,
    useSecondary = false,
    a = 1
  ) {
    const mid = useSecondary ? p.secondary : p.primary;
    if (outerW >= 5) {
      this.line(x0, y0, x1, y1, p.deep, 0.55 * a, outerW + 2);
    }
    if (outerW >= 3) {
      this.line(x0, y0, x1, y1, mid, 0.9 * a, outerW);
      this.line(x0, y0, x1, y1, p.bright, 0.95 * a, Math.max(1, outerW - 2));
    } else {
      this.line(x0, y0, x1, y1, mid, 0.9 * a, Math.max(1, outerW));
    }
    this.line(x0, y0, x1, y1, p.core, a, outerW >= 7 ? Math.max(2, outerW - 4) : 1);
  }

  ellipseRing(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    a = 1,
    thick = 1,
    startAng = 0,
    endAng = TAU
  ) {
    if (rx <= 0.5 || ry <= 0.5) return;
    const steps = Math.max(24, Math.ceil((Math.max(rx, ry) * Math.abs(endAng - startAng) * 1.8) / 1));
    const off = thick > 1 ? -Math.floor(thick / 2) : 0;
    for (let i = 0; i <= steps; i++) {
      const ang = lerp(startAng, endAng, i / steps);
      const x = cx + Math.cos(ang) * rx;
      const y = cy + Math.sin(ang) * ry;
      this.rect(x + off, y + off, thick, thick, color, a);
    }
  }

  glowEllipseRing(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    p: AttackVfxPalette,
    thick = 2,
    useSecondary = false,
    a = 1
  ) {
    const body = useSecondary ? p.secondary : p.primary;
    this.ellipseRing(cx, cy, rx, ry, p.deep, 0.55 * a, thick + 2);
    this.ellipseRing(cx, cy, rx, ry, body, 0.92 * a, thick);
    this.ellipseRing(cx, cy, rx, ry, p.bright, 0.9 * a, Math.max(1, thick - 1));
    this.ellipseRing(cx, cy, rx, ry, p.core, 0.85 * a, 1);
  }

  /** Tapered crescent / sweeping slash arc along an elliptical path */
  taperedArc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startAng: number,
    endAng: number,
    maxThick: number,
    p: AttackVfxPalette,
    useSecondary = false,
    a = 1,
    rot = 0
  ) {
    const steps = Math.max(32, Math.ceil(Math.max(rx, ry) * Math.abs(endAng - startAng) * 2.2));
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const body = useSecondary ? p.secondary : p.primary;

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const taper = Math.sin(u * Math.PI);
      const w = maxThick * taper;
      if (w < 0.4) continue;
      const ang = lerp(startAng, endAng, u);
      const lx = Math.cos(ang) * rx;
      const ly = Math.sin(ang) * ry;
      const x = cx + lx * cosR - ly * sinR;
      const y = cy + lx * sinR + ly * cosR;
      const outer = Math.max(1, Math.round(w + 2));
      const mid = Math.max(1, Math.round(w));
      this.rect(x - outer / 2, y - outer / 2, outer, outer, p.deep, 0.45 * a * taper);
      this.rect(x - mid / 2, y - mid / 2, mid, mid, body, 0.95 * a);
      if (w >= 2.2) {
        const inn = Math.max(1, Math.round(w * 0.55));
        this.rect(x - inn / 2, y - inn / 2, inn, inn, p.bright, 0.95 * a);
      }
      if (w >= 3.2) {
        this.px(x, y, p.core, a);
      }
    }
  }

  /** Tapered quadratic bezier energy trail (S-curves / whip arcs) */
  taperedQuad(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    maxThick: number,
    p: AttackVfxPalette,
    useSecondary = false,
    a = 1
  ) {
    const steps = 42;
    const body = useSecondary ? p.secondary : p.primary;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const inv = 1 - u;
      const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
      const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
      const taper = Math.sin(u * Math.PI);
      const w = maxThick * taper;
      if (w < 0.45) continue;
      const o = Math.max(1, Math.round(w + 2));
      const m = Math.max(1, Math.round(w));
      this.rect(x - o / 2, y - o / 2, o, o, p.deep, 0.45 * a * taper);
      this.rect(x - m / 2, y - m / 2, m, m, body, 0.92 * a);
      if (w >= 2) {
        this.px(x, y, p.bright, a);
        if (w >= 3.2) this.px(x, y - 1, p.core, a);
      }
    }
  }

  /** Sharp radial starburst (pixel-art impact core + alternating spiky rays) */
  starburst(
    cx: number,
    cy: number,
    radius: number,
    rays: number,
    p: AttackVfxPalette,
    opts?: { seed?: number; rot?: number; stretchX?: number; stretchY?: number; a?: number; dual?: boolean }
  ) {
    const seed = opts?.seed ?? 7;
    const rot = opts?.rot ?? 0;
    const sx = opts?.stretchX ?? 1;
    const sy = opts?.stretchY ?? 1;
    const a = opts?.a ?? 1;
    const dual = opts?.dual ?? true;

    // Outer halo disc
    this.disc(cx, cy, radius * 0.48, p.deep, 0.45 * a);
    this.disc(cx, cy, radius * 0.34, p.primary, 0.85 * a);

    // Jagged rays
    for (let i = 0; i < rays; i++) {
      const jitter = (hash2(i, seed, 1) - 0.5) * 0.24;
      const ang = rot + (i / rays) * TAU + jitter;
      const lenMult = i % 2 === 0 ? 0.88 + hash2(i, seed, 2) * 0.34 : 0.48 + hash2(i, seed, 3) * 0.26;
      const len = radius * lenMult;
      const ex = cx + Math.cos(ang) * len * sx;
      const ey = cy + Math.sin(ang) * len * sy;
      const mx = cx + Math.cos(ang) * len * 0.58 * sx;
      const my = cy + Math.sin(ang) * len * 0.58 * sy;
      const useSec = dual && i % 3 === 1;
      const body = useSec ? p.secondary : p.primary;
      const thick = i % 2 === 0 && radius >= 14 ? 3 : 2;
      this.line(cx, cy, ex, ey, p.deep, 0.45 * a, thick + 1);
      this.line(cx, cy, ex, ey, body, 0.95 * a, thick);
      this.line(cx, cy, mx, my, p.bright, a, Math.max(1, thick - 1));
      this.line(cx, cy, cx + (ex - cx) * 0.34, cy + (ey - cy) * 0.34, p.core, a, 1);
    }

    // Hot center
    this.disc(cx, cy, radius * 0.24, p.bright, a);
    this.disc(cx, cy, Math.max(1.8, radius * 0.14), p.core, a);
  }

  /** Crisp 4-point diamond pixel sparkle */
  spark(cx: number, cy: number, size: number, color: string, core = '#FFFFFF', a = 1) {
    const s = Math.max(1, Math.round(size));
    for (let d = -s; d <= s; d++) {
      this.px(cx + d, cy, color, a);
      this.px(cx, cy + d, color, a);
    }
    if (s >= 3) {
      this.px(cx - 1, cy - 1, color, a * 0.7);
      this.px(cx + 1, cy - 1, color, a * 0.7);
      this.px(cx - 1, cy + 1, color, a * 0.7);
      this.px(cx + 1, cy + 1, color, a * 0.7);
    }
    this.px(cx, cy, core, a);
  }

  /** Floating hollow pixel square (Ultimate Attack signature) */
  pixelSquare(x: number, y: number, size: number, color: string, a = 1) {
    const s = Math.max(2, Math.round(size));
    this.rect(x, y, s, 1, color, a);
    this.rect(x, y + s - 1, s, 1, color, a);
    this.rect(x, y, 1, s, color, a);
    this.rect(x + s - 1, y, 1, s, color, a);
  }

  /** Vertical glowing energy pillar rising from baseY upward */
  pillar(cx: number, baseY: number, width: number, height: number, p: AttackVfxPalette, useSecondary = false, a = 1) {
    if (height <= 1 || width <= 0) return;
    const topY = baseY - height;
    const body = useSecondary ? p.secondary : p.primary;
    const w = Math.max(2, Math.round(width));
    this.rect(cx - Math.floor(w / 2) - 1, topY + 2, w + 2, height - 2, p.deep, 0.45 * a);
    this.rect(cx - Math.floor(w / 2), topY, w, height, body, 0.9 * a);
    if (w >= 4) {
      const bw = Math.max(2, w - 2);
      this.rect(cx - Math.floor(bw / 2), topY + 1, bw, height - 1, p.bright, 0.95 * a);
    }
    const cw = Math.max(1, w >= 8 ? w - 4 : 1);
    this.rect(cx - Math.floor(cw / 2), topY + 2, cw, height - 2, p.core, a);
  }

  /** Bold downward pixel arrow ↓ (Debuff / Support Attack signature) */
  downArrow(cx: number, topY: number, p: AttackVfxPalette, a = 1) {
    // Dark outline
    this.rect(cx - 2, topY - 1, 5, 7, p.deep, 0.9 * a);
    this.rect(cx - 4, topY + 5, 9, 2, p.deep, 0.9 * a);
    this.rect(cx - 3, topY + 7, 7, 2, p.deep, 0.9 * a);
    this.rect(cx - 2, topY + 9, 5, 1, p.deep, 0.9 * a);
    this.px(cx, topY + 10, p.deep, 0.9 * a);
    // Primary + bright shaft
    this.rect(cx - 1, topY, 3, 6, p.primary, a);
    this.rect(cx, topY, 1, 6, p.bright, a);
    // Arrowhead
    this.rect(cx - 3, topY + 6, 7, 1, p.secondary, a);
    this.rect(cx - 2, topY + 7, 5, 1, p.bright, a);
    this.rect(cx - 1, topY + 8, 3, 1, p.core, a);
    this.px(cx, topY + 9, p.core, a);
  }

  /** Crisp outlined pixel callout banner (CRITICAL! / OVERKILL!) */
  calloutBanner(text: string, centerX: number, topY: number, p: AttackVfxPalette, scale = 1, a = 1) {
    const glyphs = text.split('').map((ch) => PIXEL_FONT_5[ch] || ['..', '..', '..', '..', '..']);
    const totalW =
      glyphs.reduce((sum, g) => sum + g[0].length + 1, -1) * scale;
    let curX = Math.round(centerX - totalW / 2);

    // Subtle dark backing ribbon for maximum legibility over bright explosions
    this.rect(curX - 3, topY - 2, totalW + 6, 5 * scale + 4, '#090A12', 0.86 * a);
    this.rect(curX - 2, topY - 3, totalW + 4, 1, p.deep, 0.95 * a);
    this.rect(curX - 2, topY + 5 * scale + 2, totalW + 4, 1, p.deep, 0.95 * a);

    for (let gi = 0; gi < glyphs.length; gi++) {
      const g = glyphs[gi];
      const gw = g[0].length;
      const slightTilt = Math.floor((glyphs.length - 1 - gi) * 0.18);
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < gw; c++) {
          if (g[r][c] !== '1') continue;
          const px = curX + c * scale;
          const py = topY + r * scale + slightTilt;
          // 1px dark shadow
          this.rect(px + 1, py + 1, scale, scale, '#05060B', a);
          // 2-tone vertical pixel gradient (bright top -> primary/accent bottom)
          const fill = r <= 1 ? p.core : r === 2 ? p.bright : r === 3 ? p.secondary : p.primary;
          this.rect(px, py, scale, scale, fill, a);
        }
      }
      curX += (gw + 1) * scale;
    }
  }

  /** Standard gathering charge-up aura around attacker (AX, AY) */
  chargeAura(cx: number, cy: number, fy: number, t: number, p: AttackVfxPalette, intensity: 'LIGHT' | 'MEDIUM' | 'HEAVY') {
    const ringRx = intensity === 'HEAVY' ? lerp(18, 12, t) : intensity === 'MEDIUM' ? lerp(15, 10, t) : lerp(12, 8, t);
    const ringRy = ringRx * 0.3;
    this.glowEllipseRing(cx, fy, ringRx, ringRy, p, intensity === 'HEAVY' ? 2 : 1, false, 0.8 + t * 0.2);

    // Converging sparks
    const count = intensity === 'HEAVY' ? 10 : intensity === 'MEDIUM' ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + t * 1.1;
      const dist = lerp(intensity === 'HEAVY' ? 26 : 19, 4, clamp01(t * 1.05));
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist * 0.8;
      const col = i % 3 === 0 ? p.accent : i % 2 === 0 ? p.secondary : p.primary;
      this.spark(sx, sy, intensity === 'HEAVY' && i % 2 === 0 ? 2 : 1, col, p.core, 0.9);
    }

    // Flame spikes rising from feet for MEDIUM/HEAVY
    if (intensity !== 'LIGHT') {
      const spikes = intensity === 'HEAVY' ? 9 : 5;
      for (let i = 0; i < spikes; i++) {
        const u = i / (spikes - 1) - 0.5;
        const bx = cx + u * (intensity === 'HEAVY' ? 28 : 20);
        const h = (intensity === 'HEAVY' ? 28 : 18) * (1 - Math.abs(u) * 1.1) * (0.65 + t * 0.55);
        const useSec = i % 2 === 1;
        this.glowLine(bx, fy, bx + u * 6, fy - h, p, intensity === 'HEAVY' ? 3 : 2, useSec, 0.9);
      }
    }

    // Brightening core flash at center
    if (t >= 0.4) {
      this.spark(cx + 3, cy - 1, intensity === 'HEAVY' ? 6 : 4, p.bright, p.core, t);
    }
  }

  /** Speed lines streaking horizontally */
  speedLines(x0: number, x1: number, cy: number, spreadY: number, count: number, p: AttackVfxPalette, seed: number, a = 0.85) {
    for (let i = 0; i < count; i++) {
      const u = hash2(i, seed, 10);
      const y = cy + (u - 0.5) * 2 * spreadY;
      const segStart = lerp(x0, x1, hash2(i, seed, 11) * 0.55);
      const segLen = Math.max(8, Math.abs(x1 - x0) * (0.28 + hash2(i, seed, 12) * 0.4));
      const dir = x1 >= x0 ? 1 : -1;
      const col = i % 3 === 0 ? p.core : i % 2 === 0 ? p.bright : p.secondary;
      this.line(segStart, y, segStart + segLen * dir, y, col, a * 0.8, 1);
    }
  }
}

// ==================== 11 DEDICATED ATTACK RENDERERS ====================

function drawAttackCell(
  pen: AttackPixelPen,
  type: AttackVfxType,
  p: AttackVfxPalette,
  phase: AttackVfxPhase,
  frame: number
) {
  const count = ATTACK_VFX_FRAME_COUNTS[phase];
  const t = count > 1 ? frame / (count - 1) : 1;

  // END phase is synthesized via pixel-shatter + residual sparks in bakeSheet()
  if (phase === 'END') return;

  switch (type) {
    case 'NORMAL_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'LIGHT');
        pen.taperedArc(AX + 4, AY, 12, 16, -2.2, -2.2 + t * 1.4, 2, p, false, 0.7);
      } else if (phase === 'ATTACK') {
        const sx = lerp(AX + 18, TX - 6, t);
        pen.speedLines(AX + 8, sx + 10, AY, 14, 5, p, frame + 1, 0.7);
        pen.taperedArc(sx - 6, AY, 20, 22, -1.35 + t * 0.25, 1.35 + t * 0.25, 6 - t * 1.5, p, false, 1);
        pen.taperedArc(sx - 12, AY + 1, 15, 18, -1.1, 1.1, 3, p, true, 0.75);
        pen.spark(sx + 14, AY - 2, 3, p.accent, p.core, 0.9);
      } else {
        const r = frame === 0 ? 16 : frame === 1 ? 23 : frame === 2 ? 20 : 12;
        const a = frame === 3 ? 0.65 : 1;
        pen.starburst(TX, TY, r, 12, p, { seed: 11 + frame, rot: frame * 0.2, stretchX: 1.15, a });
        pen.taperedArc(TX - 2, TY, r * 0.7, r * 0.85, -1.3, 1.1, 3, p, true, a * 0.7);
      }
      break;
    }

    case 'SKILL_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'MEDIUM');
        pen.taperedQuad(AX - 10, AY + 12, AX + 4, AY - 10, AX + 14, AY - 14, 3, p, true, 0.8);
      } else if (phase === 'ATTACK') {
        if (frame <= 1) {
          // S/Z-curve energy slash trail
          const reach = lerp(62, 88, frame);
          pen.taperedQuad(AX + 4, AY - 12, AX + 36, AY - 22, reach, AY - 6, 5, p, false, 0.95);
          pen.taperedQuad(reach, AY - 6, AX + 28, AY + 2, AX + 16, AY + 14, 4, p, true, 0.9);
          pen.taperedQuad(AX + 16, AY + 14, AX + 54, AY + 18, reach + 8, AY + 10, 5, p, false, 1);
          pen.speedLines(AX, reach, AY, 18, 8, p, frame + 20, 0.85);
        } else {
          // Forward dash lance + vertical crescent flash
          const lx = lerp(AX + 26, TX - 2, (frame - 2));
          pen.speedLines(AX - 4, lx + 8, AY, 16, 10, p, frame + 30, 0.9);
          pen.glowLine(AX + 6, AY, lx + 12, AY, p, 5, false, 1);
          pen.taperedArc(lx - 2, AY - 2, 18, 26, -1.5, 1.5, 6, p, true, 1);
          pen.taperedArc(lx - 8, AY, 12, 20, -1.2, 1.2, 3, p, false, 0.85);
        }
      } else {
        const r = frame === 0 ? 18 : frame === 1 ? 26 : frame === 2 ? 22 : 14;
        const a = frame === 3 ? 0.65 : 1;
        pen.starburst(TX, TY, r, 14, p, { seed: 25 + frame, rot: frame * 0.28, a });
        pen.glowEllipseRing(TX, TY, r * 0.45, r * 0.92, p, 2, true, a * 0.85);
      }
      break;
    }

    case 'SPECIAL_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'HEAVY');
        pen.disc(AX + 10, AY - 2, 2 + t * 5, p.bright, 0.95);
        pen.disc(AX + 10, AY - 2, 1 + t * 3, p.core, 1);
      } else if (phase === 'ATTACK') {
        const endX = lerp(AX + 34, TX + 6, clamp01(t * 1.15));
        const bw = frame === 0 ? 6 : frame === 1 ? 11 : frame === 2 ? 13 : 8;
        // Piercing horizontal beam
        pen.glowLine(AX + 10, AY - 2, endX, AY - 2, p, bw, false, 1);
        pen.glowLine(AX + 14, AY - 5, endX - 6, AY - 5, p, 2, true, 0.75);
        pen.glowLine(AX + 14, AY + 1, endX - 6, AY + 1, p, 2, true, 0.75);
        // Muzzle flare & tip starburst
        pen.starburst(AX + 12, AY - 2, 10 + (frame % 2) * 3, 8, p, { seed: 31 + frame });
        pen.starburst(endX, AY - 2, 12 + (frame % 2) * 5, 10, p, { seed: 37 + frame, stretchX: 0.9 });
        pen.speedLines(AX + 14, endX, AY - 2, 14, 7, p, frame + 40, 0.8);
      } else {
        // Vertical elliptical shockwave ring + radial rays
        const r = frame === 0 ? 15 : frame === 1 ? 25 : frame === 2 ? 27 : 18;
        const a = frame === 3 ? 0.65 : 1;
        pen.glowLine(TX - 28, TY - 2, TX, TY - 2, p, Math.max(2, 9 - frame * 2), false, a * 0.85);
        pen.glowEllipseRing(TX - 4, TY - 2, r * 0.42, r * 1.0, p, frame === 1 ? 3 : 2, true, a);
        pen.glowEllipseRing(TX - 8, TY - 2, r * 0.25, r * 0.68, p, 2, false, a * 0.8);
        pen.starburst(TX + 2, TY - 2, r * 0.85, 12, p, { seed: 44 + frame, stretchX: 0.95, a });
      }
      break;
    }

    case 'ULTIMATE_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'HEAVY');
        pen.pillar(AX, FY, 4 + t * 8, 16 + t * 30, p, true, 0.45 + t * 0.35);
        for (let i = 0; i < 4; i++) {
          pen.pixelSquare(AX - 16 + i * 10, AY - 16 - ((i * 7 + frame * 5) % 14), 3, p.accent, 0.9);
        }
      } else if (phase === 'ATTACK') {
        // Diagonal sky-piercing beam + segmented circular target reticle
        const beamW = frame === 0 ? 5 : frame === 1 ? 10 : frame === 2 ? 12 : 8;
        pen.glowLine(AX + 4, FY - 2, W - 12, 2, p, beamW, false, 1);
        pen.glowLine(AX + 12, FY - 4, W - 4, 8, p, Math.max(2, beamW - 5), true, 0.85);
        pen.speedLines(AX, W - 10, 28, 20, 8, p, frame + 50, 0.75);
        // Circular reticle locked on target zone
        const rr = lerp(22, 16, Math.sin(t * Math.PI));
        pen.glowEllipseRing(TX - 6, TY + 2, rr, rr, p, 2, true, 0.95);
        pen.glowEllipseRing(TX - 6, TY + 2, rr * 0.58, rr * 0.58, p, 1, false, 0.9);
        pen.glowLine(TX - 6 - rr - 4, TY + 2, TX - 6 + rr + 4, TY + 2, p, 2, false, 0.85);
        pen.glowLine(TX - 6, TY + 2 - rr - 4, TX - 6, TY + 2 + rr + 4, p, 2, false, 0.85);
      } else {
        // Massive multi-pillar eruption column + floating pixel squares
        const a = frame === 3 ? 0.65 : 1;
        const hScale = frame === 0 ? 0.7 : frame === 1 ? 1.0 : frame === 2 ? 0.92 : 0.6;
        pen.glowEllipseRing(TX, FY + 2, 28, 7, p, 3, false, a);
        pen.pillar(TX, FY + 2, 18 * hScale, 52 * hScale, p, false, a);
        pen.pillar(TX - 16, FY + 1, 8 * hScale, 38 * hScale, p, true, a * 0.9);
        pen.pillar(TX + 16, FY + 1, 8 * hScale, 42 * hScale, p, true, a * 0.9);
        pen.pillar(TX - 24, FY + 1, 4 * hScale, 22 * hScale, p, false, a * 0.75);
        pen.pillar(TX + 24, FY + 1, 4 * hScale, 24 * hScale, p, false, a * 0.75);
        pen.starburst(TX, FY - 8, 22 * hScale, 12, p, { seed: 61 + frame, stretchY: 1.2, a });
        for (let i = 0; i < 6; i++) {
          const sx = TX - 24 + i * 9 + ((frame * 3) % 4);
          const sy = FY - 12 - ((i * 11 + frame * 8) % 38);
          pen.pixelSquare(sx, sy, i % 2 === 0 ? 4 : 3, i % 2 === 0 ? p.accent : p.bright, a);
        }
      }
      break;
    }

    case 'RIDER_KICK_MELEE': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'MEDIUM');
        // Twin curved kick-whip afterimage arcs
        pen.taperedArc(AX + 2, AY + 2, 16, 15, -1.2, 1.3, 4, p, false, 0.95);
        pen.taperedArc(AX + 7, AY + 1, 20, 18, -1.0 + t * 0.3, 1.1 + t * 0.2, 3, p, true, 0.8);
      } else if (phase === 'ATTACK') {
        // Streaking crescent comet kick
        const kx = lerp(AX + 18, TX - 2, t);
        const ky = lerp(AY - 6, TY + 2, t);
        pen.speedLines(AX, kx, ky, 14, 7, p, frame + 70, 0.85);
        pen.glowLine(AX + 8, AY - 4, kx + 10, ky, p, 4, true, 0.9);
        pen.taperedArc(kx - 4, ky, 22, 14, -1.4, 1.4, 7, p, false, 1, 0.15);
        pen.taperedArc(kx - 10, ky + 1, 16, 10, -1.2, 1.2, 4, p, true, 0.85, 0.15);
        pen.disc(kx + 12, ky + 1, 4, p.core, 1);
      } else {
        const r = frame === 0 ? 18 : frame === 1 ? 26 : frame === 2 ? 22 : 13;
        const a = frame === 3 ? 0.65 : 1;
        pen.starburst(TX, TY, r, 14, p, { seed: 77 + frame, rot: frame * 0.22, a });
        pen.glowEllipseRing(TX - 2, TY, r * 0.35, r * 0.8, p, 2, true, a * 0.8);
        for (let i = 0; i < 6; i++) {
          const ang = -1.6 + i * 0.6 + frame * 0.15;
          pen.spark(TX + Math.cos(ang) * (r * 0.95), TY + Math.sin(ang) * (r * 0.85), 2, p.accent, p.core, a);
        }
      }
      break;
    }

    case 'RANGED_ATTACK': {
      if (phase === 'START') {
        // Muzzle charge flash
        const mx = AX + 14;
        const my = AY - 2;
        pen.glowEllipseRing(mx, my, lerp(10, 4, t), lerp(10, 4, t), p, 1, true, 0.9);
        pen.starburst(mx, my, 5 + t * 7, 8, p, { seed: 81 + frame });
        pen.line(mx + 4, my, mx + 12 + t * 8, my, p.bright, 0.8, 1);
      } else if (phase === 'ATTACK') {
        // Twin recoil sonic rings + elongated plasma bolt projectile
        const bx = lerp(AX + 26, TX - 2, t);
        const by = AY - 2;
        const ringA = clamp01(1.1 - t * 0.6);
        pen.glowEllipseRing(AX + 24, by, 5 + t * 4, 14 + t * 8, p, 2, true, ringA);
        pen.glowEllipseRing(AX + 34, by, 3 + t * 2, 9 + t * 4, p, 1, false, ringA * 0.8);
        // Elongated plasma bolt
        pen.glowLine(bx - 18, by, bx + 8, by, p, 5, false, 1);
        pen.ellipseFill(bx + 8, by, 5, 3, p.bright, 1);
        pen.ellipseFill(bx + 8, by, 3, 2, p.core, 1);
        pen.speedLines(AX + 22, bx, by, 10, 5, p, frame + 85, 0.7);
      } else {
        const r = frame === 0 ? 15 : frame === 1 ? 22 : frame === 2 ? 18 : 10;
        const a = frame === 3 ? 0.6 : 1;
        pen.starburst(TX, TY - 2, r, 12, p, { seed: 91 + frame, rot: frame * 0.3, a });
        pen.glowEllipseRing(TX - 2, TY - 2, r * 0.3, r * 0.7, p, 2, true, a * 0.85);
      }
      break;
    }

    case 'AREA_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'MEDIUM');
        pen.taperedArc(AX + 6, AY + 2, 18, 16, -1.2, 1.35, 5, p, false, 0.9);
      } else if (phase === 'ATTACK') {
        // Sweeping ground shockwave crescent rolling toward enemy line
        const wx = lerp(AX + 14, TX - 2, t);
        pen.glowEllipseRing(AX + 2, FY, lerp(18, 10, t), 5, p, 2, true, 0.65);
        pen.glowEllipseRing(wx, FY, lerp(14, 28, t), lerp(4, 8, t), p, 3, false, 0.95);
        pen.taperedArc(wx, FY - 4, 22, 12, -Math.PI * 0.85, Math.PI * 0.15, 5, p, true, 0.9);
        pen.speedLines(AX + 10, wx + 10, FY - 4, 6, 6, p, frame + 100, 0.75);
      } else {
        // Wide glowing elliptical ground ring + tall erupting vertical pillars across all enemies
        const a = frame === 3 ? 0.65 : 1;
        const hScale = frame === 0 ? 0.65 : frame === 1 ? 1.0 : frame === 2 ? 0.88 : 0.55;
        pen.glowEllipseRing(TX, FY + 1, 29, 7, p, 3, false, a);
        pen.glowEllipseRing(TX, FY + 1, 20, 4, p, 1, true, a * 0.85);
        const offsets = [-20, -10, 0, 10, 20];
        offsets.forEach((dx, idx) => {
          const ph = (idx % 2 === 0 ? 44 : 32) * hScale;
          const pw = idx === 2 ? 7 : 5;
          pen.pillar(TX + dx, FY + 1, pw, ph, p, idx % 2 === 1, a * (0.85 + (idx === 2 ? 0.15 : 0)));
          pen.spark(TX + dx, FY - ph - 3, 2, p.accent, p.core, a);
        });
      }
      break;
    }

    case 'DEBUFF_SUPPORT_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'LIGHT');
        pen.glowEllipseRing(AX + 10, AY - 2, 7 + t * 4, 7 + t * 4, p, 1, true, 0.9);
        pen.spark(AX + 10, AY - 2, 4, p.accent, p.core, 0.95);
      } else if (phase === 'ATTACK') {
        // Eerie curse tether pulse beam
        const ex = lerp(AX + 30, TX, t);
        pen.glowLine(AX + 10, AY - 2, ex, TY - 2, p, 4, false, 0.95);
        pen.glowLine(AX + 12, AY - 5, ex - 4, TY + 1, p, 2, true, 0.7);
        pen.starburst(ex, TY - 2, 10 + (frame % 2) * 3, 8, p, { seed: 112 + frame });
        pen.glowEllipseRing(TX, FY + 1, lerp(10, 26, t), lerp(3, 7, t), p, 2, true, 0.65 + t * 0.3);
      } else {
        // Wide glowing ground circle + bold downward pixel arrows ↓ ↓ ↓
        const a = frame === 3 ? 0.65 : 1;
        const bob = frame === 0 ? -4 : frame === 1 ? 0 : frame === 2 ? 4 : 7;
        pen.glowEllipseRing(TX, FY + 1, 28, 7, p, 3, false, a);
        pen.glowEllipseRing(TX, FY + 1, 18, 4, p, 1, true, a * 0.85);
        // Subtle vertical curse wisps
        for (let i = -2; i <= 2; i++) {
          pen.line(TX + i * 10, FY, TX + i * 10, FY - 16 - (Math.abs(i) % 2) * 6, p.primary, 0.55 * a, 2);
        }
        // Bold downward arrows
        pen.downArrow(TX - 16, 12 + bob, p, a);
        pen.downArrow(TX, 8 + bob, p, a);
        pen.downArrow(TX + 16, 12 + bob, p, a);
        pen.spark(TX - 22, 26 - frame * 2, 2, p.accent, p.core, a * 0.85);
        pen.spark(TX + 22, 28 - frame * 2, 2, p.accent, p.core, a * 0.85);
      }
      break;
    }

    case 'CRITICAL_HIT': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'MEDIUM');
        pen.spark(AX + 8, AY - 6, 5 + t * 4, p.accent, p.core, 1);
      } else if (phase === 'ATTACK') {
        // Dramatic diagonal heavy slash streak
        const sx = lerp(AX + 20, TX, t);
        pen.speedLines(AX, sx + 10, AY, 16, 8, p, frame + 120, 0.85);
        pen.glowLine(sx - 18, FY - 2, sx + 22, 6, p, 6, false, 1);
        pen.glowLine(sx - 10, FY, sx + 14, 12, p, 3, true, 0.9);
        pen.starburst(sx, TY, 14, 10, p, { seed: 124 + frame });
      } else {
        // Massive jagged explosion flare + crisp CRITICAL! banner
        const a = frame === 3 ? 0.72 : 1;
        const r = frame === 0 ? 22 : frame === 1 ? 30 : frame === 2 ? 26 : 18;
        pen.glowLine(TX - 22, FY + 2, TX + 22, 8, p, 5, false, a);
        pen.starburst(TX, TY + 4, r, 16, p, { seed: 130 + frame, stretchX: 1.05, stretchY: 1.15, a });
        pen.glowEllipseRing(TX, FY + 2, 24, 5, p, 2, true, a * 0.85);
        pen.calloutBanner('CRITICAL!', TX, frame === 0 ? 10 : 8, p, 1, a);
      }
      break;
    }

    case 'COMBO_ATTACK': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'LIGHT');
        pen.taperedArc(AX + 6, AY, 14, 14, -2.0, -0.4, 3, p, true, 0.9);
      } else if (phase === 'ATTACK') {
        // Rapid crisscrossing diagonal slash arcs
        const cx = lerp(AX + 28, TX - 6, t);
        if (frame >= 0) {
          pen.taperedQuad(cx - 24, AY + 14, cx - 2, AY - 6, cx + 20, AY - 20, 5, p, false, 0.95);
        }
        if (frame >= 1) {
          pen.taperedQuad(cx - 20, AY - 16, cx + 4, AY - 4, cx + 22, AY + 16, 5, p, true, 0.95);
        }
        if (frame >= 2) {
          pen.taperedArc(cx + 6, AY, 20, 22, -1.5, 1.5, 6, p, false, 1);
        }
        if (frame >= 3) {
          pen.taperedArc(cx + 12, AY, 22, 24, -1.3, 1.3, 5, p, true, 1);
        }
        pen.speedLines(AX + 6, cx + 18, AY, 18, 9, p, frame + 140, 0.85);
      } else {
        // Wide X-cross finisher arc + dense speed-line splash
        const a = frame === 3 ? 0.65 : 1;
        const r = frame === 0 ? 19 : frame === 1 ? 26 : frame === 2 ? 22 : 14;
        pen.glowLine(TX - 22, TY - 20, TX + 22, TY + 20, p, 4, false, a);
        pen.glowLine(TX - 22, TY + 20, TX + 22, TY - 20, p, 4, true, a);
        pen.taperedArc(TX - 4, TY, r * 0.8, r * 1.0, -1.4, 1.4, 5, p, false, a);
        pen.starburst(TX, TY, r * 0.9, 14, p, { seed: 145 + frame, rot: frame * 0.35, a });
      }
      break;
    }

    case 'FINISHER_OVERKILL': {
      if (phase === 'START') {
        pen.chargeAura(AX, AY, FY, t, p, 'HEAVY');
        pen.glowEllipseRing(AX, AY - 14, lerp(16, 4, t), 4, p, 2, true, 0.9);
      } else if (phase === 'ATTACK') {
        // Towering vertical orbital sky beam + concentric ground impact ring
        const bw = frame === 0 ? 8 : frame === 1 ? 16 : frame === 2 ? 20 : 12;
        const bx = lerp(TX - 16, TX, t);
        pen.glowEllipseRing(bx, FY, 26, 7, p, 3, true, 0.95);
        pen.glowEllipseRing(bx, FY, 15, 4, p, 2, false, 0.9);
        pen.pillar(bx, FY + 1, bw, 56, p, false, 1);
        pen.pillar(bx - bw * 0.6, FY, 4, 48, p, true, 0.8);
        pen.pillar(bx + bw * 0.6, FY, 4, 48, p, true, 0.8);
        pen.starburst(bx, FY - 4, 16 + frame * 3, 10, p, { seed: 155 + frame });
      } else {
        // Devastating star detonation + crisp OVERKILL! banner
        const a = frame === 3 ? 0.72 : 1;
        const r = frame === 0 ? 24 : frame === 1 ? 31 : frame === 2 ? 27 : 19;
        pen.pillar(TX, FY + 2, 12 * (1 - frame * 0.18), 54, p, true, a * 0.55);
        pen.starburst(TX, TY + 2, r, 18, p, { seed: 160 + frame, stretchX: 1.05, stretchY: 1.15, a });
        pen.glowEllipseRing(TX, FY + 2, 28, 7, p, 3, false, a);
        pen.calloutBanner('OVERKILL!', TX, frame === 0 ? 10 : 8, p, 1, a);
      }
      break;
    }
  }
}

// ==================== END PHASE PIXEL-SHATTER SYNTHESIS ====================

function bakeEndPhase(
  ctx: CanvasRenderingContext2D,
  p: AttackVfxPalette,
  seed: number
) {
  const impRow = ATTACK_VFX_PHASE_ROW.IMPACT;
  const endRow = ATTACK_VFX_PHASE_ROW.END;
  const endCount = ATTACK_VFX_FRAME_COUNTS.END;
  const srcX = 2 * W; // IMPACT frame 2
  const srcY = impRow * H;

  let imgData: ImageData | null = null;
  try {
    imgData = ctx.getImageData(srcX, srcY, W, H);
  } catch {
    imgData = null;
  }

  for (let f = 0; f < endCount; f++) {
    const t = (f + 1) / (endCount + 0.5);
    const ox = f * W;
    const oy = endRow * H;
    const pen = new AttackPixelPen(ctx, ox, oy, 1 - t * 0.72);

    if (imgData && imgData.data && imgData.data.length === W * H * 4) {
      const data = imgData.data;
      const threshold = 0.34 + f * 0.25;
      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          const idx = (y * W + x) * 4;
          const alpha = data[idx + 3];
          if (alpha < 80) continue;
          const rnd = hash2(x, y, seed + 503);
          if (rnd < threshold) continue;
          const dx = (hash2(x, y, seed + 509) - 0.5) * (6 + f * 7);
          const dy = -1 - hash2(x, y, seed + 521) * (4 + f * 6);
          const colPick = rnd > 0.88 ? p.core : rnd > 0.72 ? p.accent : rnd > 0.52 ? p.secondary : p.primary;
          const sz = f === 2 ? 1 : 2;
          pen.rect(x + dx, y + dy, sz, sz, colPick, 0.9);
        }
      }
    }

    // Lingering drifting diamond sparkles in the target zone
    const sparkCount = 12 - f * 3;
    for (let i = 0; i < sparkCount; i++) {
      const sx = TX + (hash2(i, seed, 601) - 0.5) * (40 + f * 14);
      const sy = TY + (hash2(i, seed, 607) - 0.5) * 32 - f * 5;
      const col = i % 3 === 0 ? p.accent : i % 2 === 0 ? p.secondary : p.bright;
      pen.spark(sx, sy, f === 0 ? 2 : 1, col, p.core, 0.85);
    }
  }
}

// ==================== PUBLIC SHEET CACHE & DRAW API ====================

function typeSeed(type: AttackVfxType): number {
  let h = 17;
  for (let i = 0; i < type.length; i++) {
    h = (h * 31 + type.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getAttackVfxSpriteSheet(
  type: AttackVfxType,
  palette: AttackVfxPalette
): HTMLCanvasElement {
  const key = paletteKey(type, palette);
  const existing = sheetCache.get(key);
  if (existing) {
    // Refresh LRU order
    sheetCache.delete(key);
    sheetCache.set(key, existing);
    return existing;
  }

  const sheet = createCanvas(ATTACK_VFX_COLS * W, ATTACK_VFX_ROWS * H);
  const ctx = sheet.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    for (const phase of ['START', 'ATTACK', 'IMPACT'] as const) {
      const row = ATTACK_VFX_PHASE_ROW[phase];
      const count = ATTACK_VFX_FRAME_COUNTS[phase];
      for (let col = 0; col < count; col++) {
        const pen = new AttackPixelPen(ctx, col * W, row * H, 1);
        drawAttackCell(pen, type, palette, phase, col);
      }
    }
    bakeEndPhase(ctx, palette, typeSeed(type));
    ctx.globalAlpha = 1;
  }

  if (sheetCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = sheetCache.keys().next().value;
    if (oldest) sheetCache.delete(oldest);
  }
  sheetCache.set(key, sheet);
  return sheet;
}

/** Draw a full 128x64 cell frame onto `ctx` (optionally flipped horizontally) */
export function drawAttackVfxFrame(
  ctx: CanvasRenderingContext2D,
  type: AttackVfxType,
  palette: AttackVfxPalette,
  phase: AttackVfxPhase,
  frame: number,
  alpha = 1,
  flipX = false,
  destW = W,
  destH = H
) {
  const count = ATTACK_VFX_FRAME_COUNTS[phase];
  const safeFrame = ((frame % count) + count) % count;
  const row = ATTACK_VFX_PHASE_ROW[phase];
  const sheet = getAttackVfxSpriteSheet(type, palette);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = clamp01(alpha);
  if (flipX) {
    ctx.translate(destW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(sheet, safeFrame * W, row * H, W, H, 0, 0, destW, destH);
  ctx.restore();
}

/**
 * Draw a 64x64 unit-local crop from the 128x64 cell:
 * - 'ATTACKER' crops left [0..64) centered on attacker (AX=30)
 * - 'TARGET'   crops right [64..128) centered on target (TX=96)
 */
export function drawAttackUnitPhaseFrame(
  ctx: CanvasRenderingContext2D,
  type: AttackVfxType,
  palette: AttackVfxPalette,
  phase: AttackVfxPhase,
  frame: number,
  zone: 'ATTACKER' | 'TARGET',
  alpha = 1,
  flipX = false,
  destSize = 64
) {
  const count = ATTACK_VFX_FRAME_COUNTS[phase];
  const safeFrame = ((frame % count) + count) % count;
  const row = ATTACK_VFX_PHASE_ROW[phase];
  const sheet = getAttackVfxSpriteSheet(type, palette);
  const sx = safeFrame * W + (zone === 'TARGET' ? 64 : 0);
  const sy = row * H;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = clamp01(alpha);
  if (flipX) {
    ctx.translate(destSize, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(sheet, sx, sy, 64, 64, 0, 0, destSize, destSize);
  ctx.restore();
}

/** Build an exportable transparent PNG sprite sheet (512x256 at 1x or 1024x512 at 2x) */
export function buildExportAttackSheetCanvas(
  type: AttackVfxType,
  palette: AttackVfxPalette,
  scale: 1 | 2 = 1,
  includeGuides = false
): HTMLCanvasElement {
  const src = getAttackVfxSpriteSheet(type, palette);
  const outW = src.width * scale;
  const outH = src.height * scale;
  const out = createCanvas(outW, outH);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, outW, outH);

  if (includeGuides) {
    const cw = W * scale;
    const ch = H * scale;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= ATTACK_VFX_COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw + 0.5, 0);
      ctx.lineTo(c * cw + 0.5, outH);
      ctx.stroke();
    }
    for (let r = 0; r <= ATTACK_VFX_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch + 0.5);
      ctx.lineTo(outW, r * ch + 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = `bold ${9 * scale}px monospace`;
    ATTACK_VFX_PHASE_ORDER.forEach((phase, r) => {
      const cnt = ATTACK_VFX_FRAME_COUNTS[phase];
      for (let c = 0; c < cnt; c++) {
        ctx.fillText(`${phase[0]}${c + 1}`, c * cw + 4 * scale, r * ch + 11 * scale);
      }
    });
  }
  return out;
}

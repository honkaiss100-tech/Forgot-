// High-detail pixel-art component renderers for Kamen Rider Den-O Sword Form Remaster
// Faithfully modeled after the attached TV-series reference (DenGasher Sword Mode, Den-O Belt, Rider Pass)
// Rendered via nearest-neighbor crisp pixel grids so every close-up retains Pixel Rider Heroes' authentic identity.

const OUTLINE = '#0B0C10';

function createPixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  return [cvs, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlineCanvas(cvs: HTMLCanvasElement, color = OUTLINE) {
  const ctx = cvs.getContext('2d');
  if (!ctx) return;
  const { width: w, height: h } = cvs;
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const isOpaque = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return src[(y * w + x) * 4 + 3] > 20;
  };
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(x, y)) continue;
      if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

// =====================================================================
// A. DENGASHER HANDLE & MECHANICAL HOUSING (64x24, points +X right)
//    Grip center: (13, 13) | Locking socket seam: (61, 12)
// =====================================================================
export const DENGASHER_HANDLE_W = 64;
export const DENGASHER_HANDLE_H = 24;
export const DENGASHER_HANDLE_GRIP_X = 13;
export const DENGASHER_HANDLE_GRIP_Y = 13;
export const DENGASHER_HANDLE_SOCKET_X = 61;
export const DENGASHER_HANDLE_SOCKET_Y = 12;

let cachedHandleCanvas: HTMLCanvasElement | null = null;
export function getDenGasherHandleCanvas(): HTMLCanvasElement | null {
  if (cachedHandleCanvas) return cachedHandleCanvas;
  const res = createPixelCanvas(DENGASHER_HANDLE_W, DENGASHER_HANDLE_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  // Pommel cap & lanyard ring
  px(ctx, 2, 10, 4, 6, '#334155');
  px(ctx, 3, 10, 2, 2, '#94A3B8');
  px(ctx, 4, 15, 2, 2, '#1E293B');

  // Gunmetal grip with angled ribs
  px(ctx, 6, 11, 19, 5, '#1E293B');
  px(ctx, 6, 10, 19, 2, '#475569');
  px(ctx, 6, 15, 19, 1, '#0F172A');
  for (let gx = 8; gx <= 22; gx += 3) {
    px(ctx, gx, 11, 1, 5, '#0F172A');
    px(ctx, gx + 1, 11, 1, 1, '#64748B');
  }
  // Small blue grip accent button
  px(ctx, 18, 12, 2, 2, '#38BDF8');

  // Lower cylinder housing (iconic dark rail barrel beneath guard)
  px(ctx, 24, 15, 24, 5, '#1E293B');
  px(ctx, 25, 15, 22, 1, '#64748B');
  px(ctx, 26, 19, 20, 1, '#0F172A');
  px(ctx, 47, 16, 4, 3, '#334155');
  px(ctx, 50, 17, 2, 1, '#94A3B8');

  // Iconic twin crimson indicator bars on lower rear module
  px(ctx, 27, 16, 6, 3, '#E2E8F0');
  px(ctx, 28, 17, 2, 1, '#DC2626');
  px(ctx, 31, 17, 1, 1, '#DC2626');
  px(ctx, 28, 16, 4, 1, '#FCA5A5');

  // Main upper receiver body & slanted metallic silver guard cowl
  px(ctx, 24, 7, 18, 8, '#334155');
  px(ctx, 23, 8, 2, 7, '#1E293B');
  // Iconic sweeping silver wing cowl (top edge catching bright highlight)
  px(ctx, 25, 5, 14, 3, '#CBD5E1');
  px(ctx, 26, 4, 10, 1, '#F8FAFC');
  px(ctx, 28, 6, 12, 2, '#94A3B8');
  px(ctx, 24, 6, 3, 2, '#64748B');
  // Dark slanted recess inside cowl
  px(ctx, 29, 7, 7, 2, '#1E293B');

  // Mechanical mid-spine (tapered gunmetal rail connecting guard to socket)
  px(ctx, 39, 8, 16, 7, '#334155');
  px(ctx, 39, 7, 14, 2, '#64748B');
  px(ctx, 41, 8, 13, 1, '#CBD5E1');
  px(ctx, 40, 14, 14, 2, '#1E293B');

  // Iconic blue mechanical locking studs along the spine!
  px(ctx, 39, 10, 2, 2, '#0284C7');
  px(ctx, 39, 10, 1, 1, '#7DD3FC');
  px(ctx, 44, 10, 2, 2, '#0284C7');
  px(ctx, 44, 10, 1, 1, '#7DD3FC');
  px(ctx, 49, 9, 2, 2, '#0284C7');
  px(ctx, 49, 9, 1, 1, '#7DD3FC');

  // Small red accent stripe near front emitter
  px(ctx, 51, 12, 4, 2, '#EF4444');
  px(ctx, 52, 12, 2, 1, '#FECACA');

  // Precision silver-rimmed blade connection collar (socket seam at x=61, y=12)
  px(ctx, 54, 7, 5, 10, '#64748B');
  px(ctx, 55, 6, 4, 2, '#E2E8F0');
  px(ctx, 55, 16, 4, 2, '#475569');
  // Forward silver claw tips framing the blade slot
  px(ctx, 58, 7, 4, 3, '#CBD5E1');
  px(ctx, 58, 14, 4, 3, '#94A3B8');
  px(ctx, 59, 8, 2, 1, '#FFFFFF');
  // Glowing red socket core visible when detached!
  px(ctx, 59, 10, 3, 4, '#DC2626');
  px(ctx, 60, 11, 2, 2, '#FDE047');

  outlineCanvas(cvs, OUTLINE);
  cachedHandleCanvas = cvs;
  return cvs;
}

// =====================================================================
// B. DETACHABLE CRIMSON DENGASHER BLADE (60x18, points +X right)
//    Base tang notch: (2, 9) | Blade tip: (58, 9)
// =====================================================================
export const DENGASHER_BLADE_W = 60;
export const DENGASHER_BLADE_H = 18;
export const DENGASHER_BLADE_TANG_X = 2;
export const DENGASHER_BLADE_TANG_Y = 9;

let cachedBladeCanvas: HTMLCanvasElement | null = null;
export function getDenGasherBladeCanvas(): HTMLCanvasElement | null {
  if (cachedBladeCanvas) return cachedBladeCanvas;
  const res = createPixelCanvas(DENGASHER_BLADE_W, DENGASHER_BLADE_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  // Stepped silver locking tang that mates cleanly into the handle socket
  px(ctx, 1, 7, 5, 4, '#64748B');
  px(ctx, 2, 6, 4, 2, '#CBD5E1');
  px(ctx, 2, 10, 4, 2, '#475569');
  px(ctx, 4, 7, 2, 4, '#FCA5A5');

  // Crimson translucent blade body (tapered sleek katana/rail profile, NOT a rectangle or crescent!)
  for (let x = 6; x < 58; x++) {
    const t = (x - 6) / 51;
    // Slight angular katana curve & beveled tip taper
    const halfH = t < 0.72 ? 4.4 - t * 0.7 : Math.max(0.5, (1 - t) * 14.5);
    const yCenter = 9 - (t < 0.75 ? t * 1.1 : 0.8 + (t - 0.75) * 4.2);
    const yTop = Math.floor(yCenter - halfH);
    const yBot = Math.ceil(yCenter + halfH);

    // Outer deep crimson body
    px(ctx, x, yTop, 1, Math.max(1, yBot - yTop), '#B91C1C');
    // Vivid translucent red mid-layer
    if (yBot - yTop >= 3) {
      px(ctx, x, yTop + 1, 1, yBot - yTop - 2, '#EF4444');
    }
    // Lower fiery orange energy bevel
    if (yBot - yTop >= 4) {
      px(ctx, x, yBot - 2, 1, 1, '#FB923C');
    }
    // Upper razor-sharp white-peach specular edge
    if (yBot - yTop >= 2) {
      px(ctx, x, yTop, 1, 1, t > 0.65 ? '#FFF7ED' : '#FECACA');
    }
    // Iconic central lightning-rail groove notch down the crimson blade (from reference photo!)
    const grooveY = Math.round(yCenter);
    if (x >= 10 && x <= 44) {
      const notch = x >= 22 && x <= 25 ? -1 : x >= 33 && x <= 36 ? 1 : 0;
      px(ctx, x, grooveY + notch, 1, 1, '#7F1D1D');
      if (x % 6 === 0) px(ctx, x, grooveY + notch, 1, 1, '#FDE047');
    }
  }

  // White-hot diamond energy tip
  px(ctx, 56, 7, 2, 2, '#FFF7ED');
  px(ctx, 57, 7, 1, 1, '#FFFFFF');

  // Silver notched collar base framing the blade heel (matches reference photo!)
  px(ctx, 6, 4, 7, 3, '#CBD5E1');
  px(ctx, 7, 4, 5, 1, '#FFFFFF');
  px(ctx, 6, 11, 5, 3, '#64748B');
  px(ctx, 6, 5, 2, 8, '#94A3B8');
  px(ctx, 11, 5, 3, 2, '#E2E8F0');
  px(ctx, 10, 11, 2, 2, '#EF4444');

  outlineCanvas(cvs, '#450A0A');
  cachedBladeCanvas = cvs;
  return cvs;
}

// =====================================================================
// C. DEN-O BELT CLOSE-UP (88x36)
//    Central red visor with gleaming silver X & 4 form color buttons!
// =====================================================================
export const DENO_BELT_W = 88;
export const DENO_BELT_H = 36;

let cachedBeltCanvas: HTMLCanvasElement | null = null;
export function getDenOBeltCanvas(): HTMLCanvasElement | null {
  if (cachedBeltCanvas) return cachedBeltCanvas;
  const res = createPixelCanvas(DENO_BELT_W, DENO_BELT_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  // Heavy charcoal armored waist belt strap
  px(ctx, 0, 11, 88, 14, '#18181B');
  px(ctx, 0, 10, 88, 2, '#3F3F46');
  px(ctx, 0, 24, 88, 2, '#09090B');
  // Metallic belt trim bars
  px(ctx, 0, 13, 14, 10, '#27272A');
  px(ctx, 74, 13, 14, 10, '#27272A');

  // Left directional arrow plate (silver trim + red-tipped arrow)
  px(ctx, 12, 9, 14, 18, '#64748B');
  px(ctx, 13, 10, 12, 16, '#1E293B');
  px(ctx, 15, 17, 7, 2, '#E2E8F0');
  px(ctx, 19, 15, 2, 2, '#E2E8F0');
  px(ctx, 19, 19, 2, 2, '#E2E8F0');
  px(ctx, 21, 17, 2, 2, '#EF4444');

  // Right form-selector module (iconic 4-color vertical strips + orange scan button)
  px(ctx, 60, 8, 18, 20, '#94A3B8');
  px(ctx, 61, 9, 16, 18, '#E2E8F0');
  px(ctx, 62, 10, 14, 16, '#1E293B');
  // 4 Form Buttons (Red Sword, Blue Rod, Yellow Axe, Purple Gun)
  px(ctx, 63, 11, 4, 3, '#EF4444');
  px(ctx, 63, 15, 4, 3, '#3B82F6');
  px(ctx, 63, 19, 4, 3, '#FACC15');
  px(ctx, 63, 22, 4, 3, '#A855F7');
  // Glowing silver divider bars
  px(ctx, 68, 11, 2, 14, '#CBD5E1');
  // Right small round orange pass-check lamp
  px(ctx, 71, 15, 4, 6, '#F97316');
  px(ctx, 72, 16, 2, 2, '#FEF08A');

  // Outer sculpted metallic buckle housing
  px(ctx, 24, 5, 38, 26, '#94A3B8');
  px(ctx, 25, 4, 36, 28, '#CBD5E1');
  px(ctx, 27, 6, 32, 24, '#334155');
  px(ctx, 26, 4, 34, 2, '#F8FAFC');
  px(ctx, 27, 29, 32, 2, '#475569');

  // Iconic central crimson-red rail terminal visor
  const cx = 43;
  const cy = 18;
  for (let y = 6; y <= 29; y++) {
    for (let x = 29; x <= 57; x++) {
      const dx = (x - cx) / 13.5;
      const dy = (y - cy) / 11;
      const dist = dx * dx + dy * dy;
      if (dist <= 1) {
        const col = dist < 0.25 ? '#FEF08A' : dist < 0.52 ? '#F97316' : dist < 0.8 ? '#DC2626' : '#7F1D1D';
        px(ctx, x, y, 1, 1, col);
      }
    }
  }
  // Curved silver visor bezel ring
  for (let a = 0; a < 360; a += 6) {
    const rad = (a * Math.PI) / 180;
    const rx = Math.round(cx + Math.cos(rad) * 13.5);
    const ry = Math.round(cy + Math.sin(rad) * 11);
    px(ctx, rx, ry, 2, 2, a > 180 && a < 330 ? '#F8FAFC' : '#94A3B8');
  }
  // Iconic diagonal silver "X" crossbars across the red circular lens!
  for (let i = -10; i <= 10; i++) {
    px(ctx, cx + i, cy + Math.round(i * 0.82), 2, 2, '#E2E8F0');
    px(ctx, cx + i, cy - Math.round(i * 0.82), 2, 2, '#E2E8F0');
    px(ctx, cx + i, cy + Math.round(i * 0.82), 1, 1, '#FFFFFF');
    px(ctx, cx + i, cy - Math.round(i * 0.82), 1, 1, '#FFFFFF');
  }
  // Small glowing center lock node
  px(ctx, cx - 1, cy - 1, 3, 3, '#FCA5A5');
  px(ctx, cx, cy, 1, 1, '#FFFFFF');

  outlineCanvas(cvs, OUTLINE);
  cachedBeltCanvas = cvs;
  return cvs;
}

// =====================================================================
// D. RIDER PASS DEVICE (40x28)
//    Sleek charcoal-black casing + silver rail rim + white circular emblem
// =====================================================================
export const RIDER_PASS_W = 40;
export const RIDER_PASS_H = 28;

let cachedPassCanvas: HTMLCanvasElement | null = null;
export function getRiderPassCanvas(): HTMLCanvasElement | null {
  if (cachedPassCanvas) return cachedPassCanvas;
  const res = createPixelCanvas(RIDER_PASS_W, RIDER_PASS_H);
  if (!res) return null;
  const [cvs, ctx] = res;

  // Outer sleek charcoal-black case
  px(ctx, 2, 2, 36, 24, '#18181B');
  px(ctx, 3, 1, 34, 26, '#27272A');
  px(ctx, 4, 3, 32, 22, '#09090B');
  // Metallic bevel rim
  px(ctx, 3, 2, 34, 2, '#94A3B8');
  px(ctx, 4, 2, 18, 1, '#E2E8F0');
  px(ctx, 3, 24, 34, 2, '#3F3F46');
  // Side reader grip notches
  px(ctx, 3, 9, 2, 10, '#52525B');
  px(ctx, 35, 9, 2, 10, '#52525B');
  px(ctx, 6, 5, 28, 18, '#18181B');
  // Inner subtle crimson card strip
  px(ctx, 7, 6, 26, 2, '#DC2626');
  px(ctx, 7, 20, 26, 1, '#7F1D1D');

  // Iconic white circular rail/arrow emblem on face of Rider Pass
  const cx = 20;
  const cy = 14;
  for (let a = 0; a < 360; a += 8) {
    const rad = (a * Math.PI) / 180;
    px(ctx, Math.round(cx + Math.cos(rad) * 6.8), Math.round(cy + Math.sin(rad) * 6.2), 2, 2, '#E2E8F0');
  }
  px(ctx, cx - 3, cy - 2, 6, 1, '#FFFFFF');
  for (let i = -4; i <= 4; i++) {
    px(ctx, cx + i, cy + Math.round(-i * 0.7), 1, 1, '#FFFFFF');
  }
  px(ctx, cx - 1, cy - 1, 3, 3, '#94A3B8');
  px(ctx, cx, cy, 1, 1, '#FFFFFF');

  outlineCanvas(cvs, OUTLINE);
  cachedPassCanvas = cvs;
  return cvs;
}

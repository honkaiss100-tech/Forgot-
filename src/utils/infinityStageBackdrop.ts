/**
 * Deterministic 16-bit pixel-art urban backstreet backdrop generator for Infinite Mode.
 * Modeled directly after the user's Pixel Rider Screen Transition Panels 05–06 (IMG_2881 & IMG_2834):
 *  - Left: Concrete warehouse/factory wall, small upper window, gray rolling metal shutter,
 *    diagonal yellow/black hazard pillar, weathered concrete plinth.
 *  - Center: Night alley depth, overhead steel lattice trusses, utility column & street crates.
 *  - Right: 2-story urban arcade/ramen storefront with glowing neon sign, striped awning,
 *    lit glass entrance door & red utility postbox.
 *  - Foreground: Tiled concrete sidewalk slabs, curb storm-drain grates, dark asphalt road.
 *
 * Cached as crisp pixelated PNG data URLs at 360x200 native resolution with subtle atmospheric
 * district variations per Infinite floor/wave so every Screen Transition reveals a fresh scene.
 */

interface StreetTheme {
  id: string;
  skyTop: string;
  skyBot: string;
  distantBuilding: string;
  distantWindow: string;
  wallMain: string;
  wallLight: string;
  wallShade: string;
  wallDark: string;
  plinth: string;
  plinthDark: string;
  shutterBody: string;
  shutterHighlight: string;
  shutterSlot: string;
  trussMetal: string;
  trussHighlight: string;
  trussDark: string;
  shopWall: string;
  shopWallShade: string;
  awningA: string;
  awningB: string;
  awningShadeA: string;
  awningShadeB: string;
  neonFrame: string;
  neonGlow: string;
  neonText: string;
  doorGlow: string;
  pavementTop: string;
  pavementMid: string;
  pavementLine: string;
  curbFace: string;
  curbDark: string;
  roadTop: string;
  roadBot: string;
  hazardColor: string;
  beaconColor?: string;
}

const STREET_THEMES: StreetTheme[] = [
  // Scene 0: Exact IMG_2881 / IMG_2834 Midnight Industrial Shutter & Retro Shop Alley
  {
    id: 'midnight-alley',
    skyTop: '#08101C',
    skyBot: '#101D30',
    distantBuilding: '#132033',
    distantWindow: '#2A4A70',
    wallMain: '#5C677A',
    wallLight: '#7D899E',
    wallShade: '#424C5E',
    wallDark: '#262D3B',
    plinth: '#8A7660',
    plinthDark: '#5E4E3E',
    shutterBody: '#556073',
    shutterHighlight: '#717E94',
    shutterSlot: '#232A36',
    trussMetal: '#33455E',
    trussHighlight: '#4F6787',
    trussDark: '#1A2433',
    shopWall: '#4F5A6E',
    shopWallShade: '#363F50',
    awningA: '#C93B32',
    awningB: '#E8D9B5',
    awningShadeA: '#8E251F',
    awningShadeB: '#B0A080',
    neonFrame: '#401812',
    neonGlow: '#F97316',
    neonText: '#FEF08A',
    doorGlow: '#38BDF8',
    pavementTop: '#9AA6B8',
    pavementMid: '#778396',
    pavementLine: '#434C5C',
    curbFace: '#606B7D',
    curbDark: '#2E3645',
    roadTop: '#161F2E',
    roadBot: '#0B101A',
    hazardColor: '#EAB308',
  },
  // Scene 1: Neon Dusk Cyber Backstreet (Floor 2, 6, 10...)
  {
    id: 'neon-dusk',
    skyTop: '#120E29',
    skyBot: '#251D4A',
    distantBuilding: '#1B1838',
    distantWindow: '#38BDF8',
    wallMain: '#4F5670',
    wallLight: '#6F7899',
    wallShade: '#373D54',
    wallDark: '#1E2233',
    plinth: '#75666D',
    plinthDark: '#4D4148',
    shutterBody: '#4B5470',
    shutterHighlight: '#697496',
    shutterSlot: '#1D2233',
    trussMetal: '#353C63',
    trussHighlight: '#525C8F',
    trussDark: '#191D33',
    shopWall: '#464C69',
    shopWallShade: '#2E334A',
    awningA: '#0891B2',
    awningB: '#E0F2FE',
    awningShadeA: '#0E7490',
    awningShadeB: '#93C5FD',
    neonFrame: '#1E1B4B',
    neonGlow: '#EC4899',
    neonText: '#A5F3FC',
    doorGlow: '#F472B6',
    pavementTop: '#8C94B0',
    pavementMid: '#68718C',
    pavementLine: '#383E54',
    curbFace: '#525B75',
    curbDark: '#252B3D',
    roadTop: '#131829',
    roadBot: '#090C16',
    hazardColor: '#22D3EE',
    beaconColor: '#38BDF8',
  },
  // Scene 2: Sunset Overpass Arcade Street (Floor 3, 7, 11...)
  {
    id: 'sunset-overpass',
    skyTop: '#24142B',
    skyBot: '#592638',
    distantBuilding: '#2B1B2E',
    distantWindow: '#FDBA74',
    wallMain: '#696270',
    wallLight: '#8B8394',
    wallShade: '#4B4552',
    wallDark: '#2A2530',
    plinth: '#947863',
    plinthDark: '#634D3E',
    shutterBody: '#5E5969',
    shutterHighlight: '#7D778A',
    shutterSlot: '#26232B',
    trussMetal: '#4A3B52',
    trussHighlight: '#6B5575',
    trussDark: '#251D2B',
    shopWall: '#595061',
    shopWallShade: '#3C3542',
    awningA: '#0D9488',
    awningB: '#FEF3C7',
    awningShadeA: '#115E59',
    awningShadeB: '#D9B97E',
    neonFrame: '#3B1710',
    neonGlow: '#F59E0B',
    neonText: '#FFFBEB',
    doorGlow: '#FBBF24',
    pavementTop: '#A199A6',
    pavementMid: '#7B7482',
    pavementLine: '#48424F',
    curbFace: '#635C6B',
    curbDark: '#302B36',
    roadTop: '#1B1624',
    roadBot: '#0D0A12',
    hazardColor: '#F59E0B',
  },
  // Scene 3: Crimson Alert Sector (Boss / High-Threat Floors 4, 8, 12...)
  {
    id: 'crimson-sector',
    skyTop: '#1A0A14',
    skyBot: '#38101E',
    distantBuilding: '#210F1B',
    distantWindow: '#FB7185',
    wallMain: '#525766',
    wallLight: '#71788C',
    wallShade: '#393D4A',
    wallDark: '#1E212B',
    plinth: '#7A5D58',
    plinthDark: '#523B37',
    shutterBody: '#4B5161',
    shutterHighlight: '#677085',
    shutterSlot: '#1D2029',
    trussMetal: '#3E3647',
    trussHighlight: '#5C5069',
    trussDark: '#201B26',
    shopWall: '#484D5C',
    shopWallShade: '#303440',
    awningA: '#B91C1C',
    awningB: '#FDE68A',
    awningShadeA: '#7F1D1D',
    awningShadeB: '#CA8A04',
    neonFrame: '#2D0A14',
    neonGlow: '#EF4444',
    neonText: '#FECACA',
    doorGlow: '#FB7185',
    pavementTop: '#898F9E',
    pavementMid: '#676D7D',
    pavementLine: '#383C47',
    curbFace: '#525766',
    curbDark: '#262933',
    roadTop: '#17131D',
    roadBot: '#0B0810',
    hazardColor: '#EF4444',
    beaconColor: '#EF4444',
  },
];

const cachedBackdropUrls: Record<string, string> = {};

function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
) {
  ctx.fillStyle = color;
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const px = Math.round(x0 + ((x1 - x0) * i) / steps);
    const py = Math.round(y0 + ((y1 - y0) * i) / steps);
    ctx.fillRect(px, py, thickness, thickness);
  }
}

function drawAlleyScene(theme: StreetTheme, variantVariantSeed: number): string {
  if (typeof document === 'undefined') return '';
  const cacheKey = `${theme.id}:${variantVariantSeed}`;
  if (cachedBackdropUrls[cacheKey]) return cachedBackdropUrls[cacheKey];

  const W = 360;
  const H = 200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  // 1. Stepped 16-bit Sky / Alley Atmosphere
  const skyH = 148;
  for (let y = 0; y < skyH; y += 2) {
    const t = y / skyH;
    ctx.fillStyle = t < 0.45 ? theme.skyTop : theme.skyBot;
    ctx.fillRect(0, y, W, 2);
  }

  // Distant background skyline & alley depth silhouettes
  ctx.fillStyle = theme.distantBuilding;
  ctx.fillRect(108, 46, 48, 102);
  ctx.fillRect(160, 26, 62, 122);
  ctx.fillRect(224, 54, 40, 94);
  // Distant glowing pixel windows
  ctx.fillStyle = theme.distantWindow;
  for (let wy = 36; wy <= 104; wy += 12) {
    for (let wx = 168; wx <= 212; wx += 10) {
      if (((wx + wy + variantVariantSeed * 7) % 5) === 0) {
        ctx.fillRect(wx, wy, 4, 5);
      }
    }
  }
  for (let wy = 56; wy <= 112; wy += 10) {
    for (let wx = 114; wx <= 148; wx += 8) {
      if (((wx * 3 + wy + variantVariantSeed) % 7) === 0) {
        ctx.fillRect(wx, wy, 3, 4);
      }
    }
  }

  // 2. Overhead Steel Lattice Truss (spans across the dark alley, just like IMG_2881 & IMG_2834!)
  const trussY = 44;
  const trussH = 12;
  ctx.fillStyle = theme.trussDark;
  ctx.fillRect(104, trussY - 1, 174, 2);
  ctx.fillRect(104, trussY + trussH, 174, 2);
  ctx.fillStyle = theme.trussMetal;
  ctx.fillRect(104, trussY, 174, 2);
  ctx.fillRect(104, trussY + trussH - 2, 174, 2);
  ctx.fillStyle = theme.trussHighlight;
  ctx.fillRect(104, trussY, 174, 1);

  for (let tx = 110; tx < 268; tx += 12) {
    pxLine(ctx, tx, trussY + 2, tx + 10, trussY + trussH - 2, theme.trussMetal, 1);
    pxLine(ctx, tx + 10, trussY + 2, tx, trussY + trussH - 2, theme.trussHighlight, 1);
    ctx.fillStyle = theme.trussDark;
    ctx.fillRect(tx, trussY + 2, 1, trussH - 4);
  }

  // Vertical Truss Support Column on the back concrete pedestal (left-center alley)
  const colX = 124;
  ctx.fillStyle = theme.trussDark;
  ctx.fillRect(colX - 1, 56, 11, 78);
  ctx.fillStyle = theme.trussMetal;
  ctx.fillRect(colX, 56, 2, 78);
  ctx.fillRect(colX + 7, 56, 2, 78);
  for (let cy = 58; cy < 130; cy += 9) {
    pxLine(ctx, colX + 2, cy, colX + 7, cy + 7, theme.trussHighlight, 1);
    pxLine(ctx, colX + 7, cy, colX + 2, cy + 7, theme.trussMetal, 1);
  }
  // Concrete support block at bottom of truss column
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(colX - 5, 130, 22, 18);
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(colX - 4, 131, 18, 16);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(colX - 4, 131, 18, 2);

  // Subtle dark alley crate / utility box near center-right alley depth
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(216, 128, 34, 20);
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(217, 129, 32, 18);
  ctx.fillStyle = theme.trussDark;
  ctx.fillRect(221, 133, 10, 10);
  ctx.fillRect(235, 133, 10, 10);

  // Optional hazard beacon light on truss (for Neon / Crimson sectors)
  if (theme.beaconColor) {
    ctx.fillStyle = theme.beaconColor;
    ctx.fillRect(190, trussY - 4, 4, 3);
    ctx.fillRect(188, trussY - 3, 8, 1);
  }

  // 3. Left Industrial Building with Rolling Shutter & Upper Window (exact match to IMG_2881!)
  const leftW = 108;
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(0, 0, leftW + 2, 148);
  ctx.fillStyle = theme.wallMain;
  ctx.fillRect(0, 0, leftW, 148);
  // Right recessed perspective wall edge (gives 3D alley depth)
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(leftW - 14, 0, 14, 148);
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(leftW - 2, 0, 2, 148);

  // Horizontal concrete cornice beam
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(0, 44, leftW, 10);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(0, 45, leftW - 12, 3);
  ctx.fillStyle = theme.wallMain;
  ctx.fillRect(0, 48, leftW - 12, 4);
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(0, 52, leftW, 2);

  // Upper recessed dark window on left wall
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(18, 4, 34, 32);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(20, 6, 30, 28);
  ctx.fillStyle = '#14263C';
  ctx.fillRect(23, 9, 24, 22);
  // Diagonal glass reflection in window
  pxLine(ctx, 25, 25, 39, 11, '#2D527A', 2);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(16, 34, 38, 3);

  // Side corner wall trim + rolling shutter housing
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(68, 56, 24, 92);
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(88, 56, 4, 92);

  // Warm concrete plinth at corner base (exact match to IMG_2881!)
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(67, 132, 26, 16);
  ctx.fillStyle = theme.plinth;
  ctx.fillRect(68, 133, 22, 14);
  ctx.fillStyle = theme.plinthDark;
  ctx.fillRect(86, 133, 4, 14);

  // Diagonal yellow/black hazard markings next to the shutter
  for (let hy = 104; hy <= 124; hy += 7) {
    pxLine(ctx, 70, hy + 4, 75, hy, theme.hazardColor, 2);
  }

  // Metal Rolling Shutter (x: 0..64, y: 62..148)
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(0, 60, 66, 88);
  ctx.fillStyle = theme.shutterBody;
  ctx.fillRect(0, 64, 62, 84);
  for (let sy = 66; sy < 146; sy += 5) {
    ctx.fillStyle = theme.shutterHighlight;
    ctx.fillRect(0, sy, 62, 1);
    ctx.fillStyle = theme.shutterSlot;
    ctx.fillRect(0, sy + 3, 62, 1);
  }
  // Louver vent slits in shutter middle
  ctx.fillStyle = theme.shutterSlot;
  ctx.fillRect(12, 88, 14, 2);
  ctx.fillRect(34, 88, 14, 2);
  ctx.fillRect(12, 96, 14, 2);
  ctx.fillRect(34, 96, 14, 2);

  // Weathered wall speckles
  ctx.fillStyle = theme.wallShade;
  ctx.fillRect(76, 72, 2, 3);
  ctx.fillRect(81, 86, 3, 2);
  ctx.fillRect(73, 100, 2, 2);

  // 4. Right Side Retro Arcade / Ramen Storefront (exact match to IMG_2834 Panel 06!)
  const shopX = 258;
  const shopW = W - shopX;
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(shopX - 2, 0, shopW + 2, 148);
  ctx.fillStyle = theme.shopWall;
  ctx.fillRect(shopX, 0, shopW, 148);
  // Left corner pillar facing the alley
  ctx.fillStyle = theme.shopWallShade;
  ctx.fillRect(shopX, 0, 14, 148);
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(shopX + 14, 0, 3, 148);

  // Upper 2nd-story windows
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(shopX + 26, 2, 68, 30);
  ctx.fillStyle = '#182C45';
  ctx.fillRect(shopX + 29, 4, 29, 25);
  ctx.fillRect(shopX + 61, 4, 29, 25);
  pxLine(ctx, shopX + 31, 24, shopX + 49, 6, '#30547D', 2);
  pxLine(ctx, shopX + 63, 24, shopX + 81, 6, '#30547D', 2);

  // Concrete ledge above signboard
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(shopX + 14, 34, shopW - 14, 4);
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(shopX + 14, 38, shopW - 14, 2);

  // Glowing Neon Storefront Signboard
  const signX = shopX + 22;
  const signY = 44;
  const signW = shopW - 26;
  const signH = 22;
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(signX - 1, signY - 1, signW + 2, signH + 2);
  ctx.fillStyle = theme.neonFrame;
  ctx.fillRect(signX, signY, signW, signH);
  // Glowing neon border & retro katakana/pixel sign motifs
  ctx.fillStyle = theme.neonGlow;
  ctx.fillRect(signX + 1, signY + 1, signW - 2, 2);
  ctx.fillRect(signX + 1, signY + signH - 3, signW - 2, 2);
  ctx.fillRect(signX + 1, signY + 1, 2, signH - 2);
  ctx.fillRect(signX + signW - 3, signY + 1, 2, signH - 2);
  // Stylised glowing pixel glyphs inside sign
  ctx.fillStyle = theme.neonText;
  for (let gx = signX + 7; gx < signX + signW - 12; gx += 12) {
    ctx.fillRect(gx, signY + 6, 8, 2);
    ctx.fillRect(gx + 1, signY + 10, 6, 2);
    ctx.fillRect(gx, signY + 14, 8, 2);
    ctx.fillRect(gx + 3, signY + 6, 2, 10);
  }

  // Striped Awning (red & cream by default, matching IMG_2834 Panel 06!)
  const awnY = 68;
  const awnH = 14;
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(signX - 4, awnY - 1, signW + 6, awnH + 4);
  for (let ax = 0; ax < signW + 4; ax += 8) {
    const isA = ((ax / 8) | 0) % 2 === 0;
    ctx.fillStyle = isA ? theme.awningA : theme.awningB;
    ctx.fillRect(signX - 3 + ax, awnY, Math.min(8, signW + 1 - ax), awnH - 3);
    ctx.fillStyle = isA ? theme.awningShadeA : theme.awningShadeB;
    ctx.fillRect(signX - 3 + ax, awnY + awnH - 3, Math.min(8, signW + 1 - ax), 3);
  }

  // Red wall utility meter / postbox on shop corner
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(shopX + 16, 100, 10, 14);
  ctx.fillStyle = theme.awningA;
  ctx.fillRect(shopX + 17, 101, 8, 12);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(shopX + 19, 104, 4, 2);

  // Glass Storefront Double Door & Frame
  const doorX = shopX + 32;
  const doorY = 88;
  const doorW = 54;
  const doorH = 60;
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(doorX - 2, doorY - 2, doorW + 4, doorH + 2);
  ctx.fillStyle = '#182436';
  ctx.fillRect(doorX, doorY, doorW, doorH);
  // Subtle warm interior light behind glass
  ctx.fillStyle = theme.doorGlow;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(doorX + 3, doorY + 4, doorW - 6, doorH - 12);
  ctx.globalAlpha = 1;
  // Door mullions & handles
  ctx.fillStyle = theme.wallLight;
  ctx.fillRect(doorX + Math.floor(doorW / 2) - 1, doorY, 2, doorH);
  ctx.fillRect(doorX, doorY + 34, doorW, 2);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(doorX + Math.floor(doorW / 2) - 4, doorY + 28, 2, 10);
  ctx.fillRect(doorX + Math.floor(doorW / 2) + 3, doorY + 28, 2, 10);

  // 5. Concrete Tiled Sidewalk Pavement + Curb + Storm Drain Grates + Road (exact match to IMG_2881!)
  const walkTop = 148;
  const walkH = 22;
  ctx.fillStyle = theme.pavementLine;
  ctx.fillRect(0, walkTop - 1, W, 1);
  ctx.fillStyle = theme.pavementMid;
  ctx.fillRect(0, walkTop, W, walkH);
  ctx.fillStyle = theme.pavementTop;
  ctx.fillRect(0, walkTop, W, 10);

  // Sidewalk perspective joints
  for (let px = 14; px < W; px += 46) {
    pxLine(ctx, px, walkTop, px - 12, walkTop + walkH, theme.pavementLine, 1);
    ctx.fillStyle = theme.pavementTop;
    ctx.fillRect(px + 2, walkTop + 1, 20, 1);
  }
  ctx.fillStyle = theme.pavementLine;
  ctx.fillRect(0, walkTop + 10, W, 1);

  // Curb edge & storm drain grates
  const curbY = walkTop + walkH; // 170
  ctx.fillStyle = theme.pavementTop;
  ctx.fillRect(0, curbY - 3, W, 3);
  for (let cx = 0; cx < W; cx += 44) {
    ctx.fillStyle = theme.pavementLine;
    ctx.fillRect(cx, curbY - 3, 1, 3);
  }
  ctx.fillStyle = theme.curbDark;
  ctx.fillRect(0, curbY, W, 14);
  ctx.fillStyle = theme.curbFace;
  ctx.fillRect(0, curbY + 1, W, 11);

  // Storm drain grates embedded under curb (just like IMG_2881 bottom-left!)
  for (const grateX of [76, 224]) {
    ctx.fillStyle = theme.curbDark;
    ctx.fillRect(grateX - 2, curbY + 2, 26, 11);
    ctx.fillStyle = '#0D131D';
    ctx.fillRect(grateX, curbY + 4, 22, 8);
    ctx.fillStyle = theme.curbFace;
    for (let gx = grateX + 2; gx < grateX + 21; gx += 4) {
      ctx.fillRect(gx, curbY + 4, 2, 8);
    }
  }

  // Road asphalt at bottom (y: 184..200)
  ctx.fillStyle = theme.roadTop;
  ctx.fillRect(0, curbY + 14, W, 8);
  ctx.fillStyle = theme.roadBot;
  ctx.fillRect(0, curbY + 22, W, H - (curbY + 22));

  const url = canvas.toDataURL('image/png');
  cachedBackdropUrls[cacheKey] = url;
  return url;
}

/**
 * Returns the 16-bit pixel-art urban alleyway backdrop for a given Infinite Mode floor.
 * Floor 1 (and every 4th floor) renders the exact Midnight Alley scene from Slide 1 / Panels 05–06;
 * subsequent floors cycle smoothly through complementary 16-bit urban street scenes so each
 * Screen Transition reveals a fresh scene and monster wave.
 */
export function getInfiniteStageBackdropUrl(floor: number): string {
  const safeFloor = Math.max(1, Math.floor(floor));
  const themeIdx = (safeFloor - 1) % STREET_THEMES.length;
  return drawAlleyScene(STREET_THEMES[themeIdx], safeFloor);
}

/**
 * Returns a short readable scene/district name for the floor transition subtitle.
 */
export function getInfiniteDistrictLabel(floor: number): string {
  const safeFloor = Math.max(1, Math.floor(floor));
  const labels = [
    'BACKSTREET ALLEY',
    'NEON CYBER STREET',
    'SUNSET OVERPASS',
    'CRIMSON ALERT SECTOR',
  ];
  return labels[(safeFloor - 1) % labels.length];
}

import React, { useId } from 'react';
import { Rarity } from '../types/game';

export interface RarityFrameMeta {
  label: string;
  titleTh: string;
  stars: number;
  starText: string;
  accentHex: string;
  secondaryHex: string;
  glowRgba: string;
  innerBg: string;
  nameClass: string;
  badgeTextHex: string;
  beamOuterHex: string;
  beamMidHex: string;
  beamCoreHex: string;
  lightningHex: string;
  eyeHex: string;
}

export const RARITY_FRAME_META: Record<Rarity, RarityFrameMeta> = {
  SECRET: {
    label: 'SECRET',
    titleTh: 'ระดับ Secret',
    stars: 6,
    starText: '★★★★★★',
    accentHex: '#F0ABFC',
    secondaryHex: '#67E8F9',
    glowRgba: 'rgba(196, 181, 253, 0.72)',
    innerBg:
      'radial-gradient(ellipse at 50% 34%, rgba(232,248,255,0.3) 0%, rgba(167,139,250,0.36) 36%, rgba(134,239,172,0.18) 64%, rgba(20,16,42,0.97) 100%)',
    nameClass:
      'bg-gradient-to-r from-cyan-200 via-fuchsia-200 to-amber-200 bg-clip-text text-transparent',
    badgeTextHex: '#1F1B3A',
    beamOuterHex: '#67E8F9',
    beamMidHex: '#E879F9',
    beamCoreHex: '#FEF9C3',
    lightningHex: '#F0ABFC',
    eyeHex: '#FEF08A',
  },
  UR: {
    label: 'UR',
    titleTh: 'ระดับ UR',
    stars: 5,
    starText: '★★★★★',
    accentHex: '#F59E0B',
    secondaryHex: '#EF4444',
    glowRgba: 'rgba(239, 68, 68, 0.62)',
    innerBg:
      'radial-gradient(ellipse at 50% 34%, rgba(251,146,60,0.34) 0%, rgba(153,27,27,0.74) 48%, rgba(34,7,9,0.98) 100%)',
    nameClass: 'text-amber-200',
    badgeTextHex: '#FFF7ED',
    beamOuterHex: '#DC2626',
    beamMidHex: '#F59E0B',
    beamCoreHex: '#FEF08A',
    lightningHex: '#FBBF24',
    eyeHex: '#FF6B4A',
  },
  SSR: {
    label: 'SSR',
    titleTh: 'ระดับ SSR',
    stars: 4,
    starText: '★★★★',
    accentHex: '#FACC15',
    secondaryHex: '#B45309',
    glowRgba: 'rgba(245, 158, 11, 0.54)',
    innerBg:
      'radial-gradient(ellipse at 50% 34%, rgba(253,224,71,0.28) 0%, rgba(161,98,7,0.54) 48%, rgba(31,18,6,0.97) 100%)',
    nameClass: 'text-yellow-200',
    badgeTextHex: '#2E1A04',
    beamOuterHex: '#B45309',
    beamMidHex: '#FACC15',
    beamCoreHex: '#FEF9C3',
    lightningHex: '#FDE047',
    eyeHex: '#FDE047',
  },
  SR: {
    label: 'SR',
    titleTh: 'ระดับ SR',
    stars: 4,
    starText: '★★★★',
    accentHex: '#C084FC',
    secondaryHex: '#CBD5E1',
    glowRgba: 'rgba(168, 85, 247, 0.52)',
    innerBg:
      'radial-gradient(ellipse at 50% 34%, rgba(192,132,252,0.3) 0%, rgba(88,28,135,0.62) 48%, rgba(18,9,34,0.97) 100%)',
    nameClass: 'text-purple-200',
    badgeTextHex: '#F5F3FF',
    beamOuterHex: '#7E22CE',
    beamMidHex: '#C084FC',
    beamCoreHex: '#F3E8FF',
    lightningHex: '#D8B4FE',
    eyeHex: '#E879F9',
  },
  R: {
    label: 'R',
    titleTh: 'ระดับ R',
    stars: 3,
    starText: '★★★',
    accentHex: '#60A5FA',
    secondaryHex: '#B4845C',
    glowRgba: 'rgba(59, 130, 246, 0.44)',
    innerBg:
      'radial-gradient(ellipse at 50% 34%, rgba(96,165,250,0.22) 0%, rgba(30,58,95,0.6) 52%, rgba(9,16,30,0.98) 100%)',
    nameClass: 'text-sky-200',
    badgeTextHex: '#EFF6FF',
    beamOuterHex: '#1D4ED8',
    beamMidHex: '#60A5FA',
    beamCoreHex: '#E0F2FE',
    lightningHex: '#7DD3FC',
    eyeHex: '#7DD3FC',
  },
};

export type FrameSize = 'xs' | 'sm' | 'md' | 'lg';

interface RarityCharacterFrameProps {
  rarity: Rarity;
  size?: FrameSize;
  badgeText?: string;
  cornerTag?: string;
  subLabel?: string;
  footerContent?: React.ReactNode;
  showSparkles?: boolean;
  dimmed?: boolean;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

const SPARKLE_POSITIONS: Array<{ top: string; left: string; s: number; delay: string; dur: string }> = [
  { top: '16%', left: '15%', s: 6, delay: '0s', dur: '1.8s' },
  { top: '24%', left: '79%', s: 6, delay: '0.6s', dur: '2.1s' },
  { top: '52%', left: '13%', s: 4, delay: '0.9s', dur: '1.9s' },
  { top: '59%', left: '83%', s: 6, delay: '0.3s', dur: '2.2s' },
  { top: '38%', left: '87%', s: 4, delay: '1.2s', dur: '1.7s' },
  { top: '72%', left: '19%', s: 4, delay: '0.7s', dur: '2.0s' },
];

/** Pure crisp-pixel 4-point cross star helper (grid coordinates) */
const PixelStar: React.FC<{ x: number; y: number; fill: string; outline?: string; large?: boolean }> = ({
  x,
  y,
  fill,
  outline,
  large = false,
}) => {
  if (large) {
    return (
      <g>
        {outline && (
          <>
            <rect x={x - 1} y={y - 5} width="4" height="12" fill={outline} />
            <rect x={x - 5} y={y - 1} width="12" height="4" fill={outline} />
            <rect x={x - 3} y={y - 3} width="8" height="8" fill={outline} />
          </>
        )}
        <rect x={x} y={y - 4} width="2" height="10" fill={fill} />
        <rect x={x - 4} y={y} width="10" height="2" fill={fill} />
        <rect x={x - 2} y={y - 2} width="6" height="6" fill={fill} />
        <rect x={x} y={y} width="2" height="2" fill="#FFFFFF" />
      </g>
    );
  }
  return (
    <g>
      {outline && (
        <>
          <rect x={x - 1} y={y - 3} width="4" height="8" fill={outline} />
          <rect x={x - 3} y={y - 1} width="8" height="4" fill={outline} />
        </>
      )}
      <rect x={x} y={y - 2} width="2" height="6" fill={fill} />
      <rect x={x - 2} y={y} width="6" height="2" fill={fill} />
      <rect x={x} y={y} width="2" height="2" fill="#FFFFFF" />
    </g>
  );
};

/** Pure crisp-pixel diamond gem helper (grid coordinates) */
const PixelGem: React.FC<{ x: number; y: number; fill: string; hi: string; rim: string; shade?: string }> = ({
  x,
  y,
  fill,
  hi,
  rim,
  shade,
}) => (
  <g>
    <rect x={x - 1} y={y - 4} width="4" height="10" fill={rim} />
    <rect x={x - 3} y={y - 2} width="8" height="6" fill={rim} />
    <rect x={x - 4} y={y - 1} width="10" height="4" fill={rim} />
    <rect x={x - 2} y={y - 2} width="6" height="6" fill={fill} />
    <rect x={x} y={y - 3} width="2" height="8" fill={fill} />
    <rect x={x - 3} y={y} width="8" height="2" fill={fill} />
    <rect x={x - 2} y={y - 2} width="2" height="2" fill={hi} />
    <rect x={x} y={y - 2} width="2" height="1" fill="#FFFFFF" />
    {shade && <rect x={x} y={y + 1} width="2" height="2" fill={shade} />}
  </g>
);

const PixelBorderBase: React.FC<{
  outer: string;
  mid: string;
  hi: string;
  shade: string;
  inner: string;
}> = ({ outer, mid, hi, shade, inner }) => (
  <g>
    {/* Chunky pixel dark outer contour */}
    <rect x="3" y="0" width="54" height="2" fill="#07090F" />
    <rect x="3" y="76" width="54" height="2" fill="#07090F" />
    <rect x="0" y="3" width="2" height="72" fill="#07090F" />
    <rect x="58" y="3" width="2" height="72" fill="#07090F" />
    <rect x="1" y="1" width="2" height="2" fill="#07090F" />
    <rect x="57" y="1" width="2" height="2" fill="#07090F" />
    <rect x="1" y="75" width="2" height="2" fill="#07090F" />
    <rect x="57" y="75" width="2" height="2" fill="#07090F" />

    {/* Main metallic pixel frame rails */}
    <rect x="4" y="2" width="52" height="3" fill={outer} />
    <rect x="4" y="73" width="52" height="3" fill={shade} />
    <rect x="2" y="4" width="3" height="70" fill={outer} />
    <rect x="55" y="4" width="3" height="70" fill={shade} />

    {/* Top & left specular pixel highlight */}
    <rect x="5" y="2" width="50" height="1" fill={hi} />
    <rect x="2" y="5" width="1" height="68" fill={hi} />

    {/* Mid trim rail */}
    <rect x="5" y="5" width="50" height="1" fill={mid} />
    <rect x="5" y="72" width="50" height="1" fill={mid} />
    <rect x="5" y="5" width="1" height="68" fill={mid} />
    <rect x="54" y="5" width="1" height="68" fill={mid} />

    {/* Inner dark crisp pixel groove */}
    <rect x="6" y="6" width="48" height="1" fill={inner} />
    <rect x="6" y="71" width="48" height="1" fill={inner} />
    <rect x="6" y="6" width="1" height="66" fill={inner} />
    <rect x="53" y="6" width="1" height="66" fill={inner} />
  </g>
);

/** Crisp 16-bit pixel-grid SVG armor frame (viewBox 60x78) */
const OrnatePixelFrameSvg: React.FC<{ rarity: Rarity; uid: string; compact?: boolean }> = ({
  rarity,
  uid,
  compact = false,
}) => {
  if (rarity === 'SECRET') {
    return (
      <svg
        viewBox="0 0 60 78"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sec-p-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="28%" stopColor="#C4B5FD" />
            <stop offset="56%" stopColor="#F9A8D4" />
            <stop offset="82%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
        </defs>
        <PixelBorderBase
          outer={`url(#sec-p-${uid})`}
          mid="#F5D0FE"
          hi="#FFFFFF"
          shade="#818CF8"
          inner="#312E81"
        />
        {/* Pixel prismatic corner brackets */}
        {[
          [2, 2],
          [50, 2],
          [2, 68],
          [50, 68],
        ].map(([x, y], i) => (
          <g key={i}>
            <rect x={x} y={y} width="8" height="2" fill="#FFFFFF" opacity="0.85" />
            <rect x={x} y={y} width="2" height="8" fill="#A5F3FC" opacity="0.85" />
          </g>
        ))}
        {/* Top center large pixel prism star */}
        <PixelStar x={29} y={3} fill="#A5F3FC" outline="#312E81" large />
        {/* Side pixel crystal chevron tabs */}
        <rect x="0" y="34" width="3" height="10" fill="#F9A8D4" />
        <rect x="1" y="36" width="3" height="6" fill="#FFFFFF" />
        <rect x="57" y="34" width="3" height="10" fill="#A5F3FC" />
        <rect x="56" y="36" width="3" height="6" fill="#FFFFFF" />
        {/* Corner pixel stars */}
        {!compact && (
          <>
            <PixelStar x={4} y={4} fill="#FDE68A" outline="#312E81" />
            <PixelStar x={54} y={4} fill="#F9A8D4" outline="#312E81" />
            <PixelStar x={4} y={72} fill="#A5F3FC" outline="#312E81" />
            <PixelStar x={54} y={72} fill="#C4B5FD" outline="#312E81" />
          </>
        )}
      </svg>
    );
  }

  if (rarity === 'UR') {
    return (
      <svg
        viewBox="0 0 60 78"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelBorderBase
          outer="#F59E0B"
          mid="#DC2626"
          hi="#FEF08A"
          shade="#B45309"
          inner="#450A0A"
        />
        {/* Extra crimson pixel inner line */}
        <rect x="7" y="7" width="46" height="1" fill="#FBBF24" />
        <rect x="7" y="70" width="46" height="1" fill="#FBBF24" />
        <rect x="7" y="7" width="1" height="64" fill="#991B1B" />
        <rect x="52" y="7" width="1" height="64" fill="#991B1B" />

        {/* Stepped pixel golden crown atop center */}
        <rect x="20" y="1" width="20" height="3" fill="#F59E0B" />
        <rect x="22" y="0" width="16" height="2" fill="#FEF08A" />
        <rect x="18" y="2" width="2" height="2" fill="#B45309" />
        <rect x="40" y="2" width="2" height="2" fill="#B45309" />
        <PixelGem x={29} y={4} fill="#EF4444" hi="#FCA5A5" rim="#450A0A" shade="#7F1D1D" />

        {/* Side pixel rubies */}
        <PixelGem x={3} y={38} fill="#DC2626" hi="#FCA5A5" rim="#FEF08A" shade="#7F1D1D" />
        <PixelGem x={55} y={38} fill="#DC2626" hi="#FCA5A5" rim="#FEF08A" shade="#7F1D1D" />

        {/* Corner pixel ruby blocks */}
        {[
          [2, 2],
          [53, 2],
          [2, 71],
          [53, 71],
        ].map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 1} y={y - 1} width="7" height="7" fill="#FEF08A" />
            <rect x={x} y={y} width="5" height="5" fill="#DC2626" />
            <rect x={x} y={y} width="2" height="2" fill="#FCA5A5" />
            <rect x={x + 3} y={y + 3} width="2" height="2" fill="#7F1D1D" />
          </g>
        ))}

        {/* Bottom pixel golden wings flanking UR crest */}
        {!compact && (
          <>
            <rect x="11" y="70" width="8" height="2" fill="#FEF08A" />
            <rect x="13" y="72" width="7" height="2" fill="#F59E0B" />
            <rect x="15" y="74" width="6" height="2" fill="#B45309" />
            <rect x="41" y="70" width="8" height="2" fill="#FEF08A" />
            <rect x="40" y="72" width="7" height="2" fill="#F59E0B" />
            <rect x="39" y="74" width="6" height="2" fill="#B45309" />
          </>
        )}
      </svg>
    );
  }

  if (rarity === 'SSR') {
    return (
      <svg
        viewBox="0 0 60 78"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelBorderBase
          outer="#FACC15"
          mid="#B45309"
          hi="#FEF9C3"
          shade="#A16207"
          inner="#451A03"
        />
        {/* Stepped golden corner plates */}
        {[
          'M1,1 h10 v3 h-4 v4 h-6 z',
          'M49,1 h10 v7 h-6 v-4 h-4 z',
          'M1,70 h6 v4 h4 v3 h-10 z',
          'M49,74 h4 v-4 h6 v7 h-10 z',
        ].map((d, i) => (
          <path key={i} d={d} fill="#FDE047" stroke="#451A03" strokeWidth="1" />
        ))}
        {/* Top amber diamond */}
        <PixelGem x={29} y={4} fill="#F59E0B" hi="#FEF9C3" rim="#451A03" shade="#92400E" />
        {/* Side golden studs */}
        <rect x="1" y="34" width="4" height="10" fill="#451A03" />
        <rect x="2" y="35" width="2" height="8" fill="#FDE047" />
        <rect x="55" y="34" width="4" height="10" fill="#451A03" />
        <rect x="56" y="35" width="2" height="8" fill="#FDE047" />
      </svg>
    );
  }

  if (rarity === 'SR') {
    return (
      <svg
        viewBox="0 0 60 78"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelBorderBase
          outer="#CBD5E1"
          mid="#9333EA"
          hi="#F8FAFC"
          shade="#64748B"
          inner="#3B0764"
        />
        {/* Pixel silver corner armor blocks */}
        {[
          'M1,1 h9 v3 h-5 v5 h-4 z',
          'M50,1 h9 v8 h-4 v-5 h-5 z',
          'M1,69 h4 v5 h5 v3 h-9 z',
          'M50,74 h5 v-5 h4 v8 h-9 z',
        ].map((d, i) => (
          <path key={i} d={d} fill="#E2E8F0" stroke="#3B0764" strokeWidth="0.9" />
        ))}
        {/* Glowing violet side pixel bars */}
        <rect x="1" y="31" width="3" height="16" fill="#3B0764" />
        <rect x="2" y="32" width="1.5" height="14" fill="#C084FC" />
        <rect x="56" y="31" width="3" height="16" fill="#3B0764" />
        <rect x="56.5" y="32" width="1.5" height="14" fill="#C084FC" />
        {/* Top violet pixel gem */}
        <PixelGem x={29} y={4} fill="#A855F7" hi="#F3E8FF" rim="#3B0764" shade="#581C87" />
      </svg>
    );
  }

  // R: Steel Blue & Bronze pixel rivets
  return (
    <svg
      viewBox="0 0 60 78"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute inset-0 w-full h-full pixelated"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <PixelBorderBase
        outer="#3B82F6"
        mid="#1E3A5F"
        hi="#93C5FD"
        shade="#1E293B"
        inner="#0F172A"
      />
      {/* Bronze pixel corner plates */}
      {[
        [1, 1],
        [52, 1],
        [1, 70],
        [52, 70],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="7" height="7" fill="#0F172A" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="#A67449" />
          <rect x={x + 1} y={y + 1} width="3" height="1" fill="#E5BA8C" />
          <rect x={x + 2} y={y + 2} width="2" height="2" fill="#FDE6D2" />
          <rect x={x + 4} y={y + 4} width="2" height="2" fill="#5E3D21" />
        </g>
      ))}
      {/* Top steel rivet bar */}
      <rect x="24" y="2" width="12" height="3" fill="#0F172A" />
      <rect x="25" y="3" width="10" height="1" fill="#93C5FD" />
    </svg>
  );
};

export const CREST_STYLES: Record<Rarity, string> = {
  SECRET:
    'bg-gradient-to-r from-cyan-200 via-fuchsia-200 to-amber-200 text-[#1E1B4B] border-2 border-[#07090F] shadow-[0_2px_0_#07090F,inset_0_2px_0_#FFFFFF]',
  UR: 'bg-gradient-to-b from-red-500 via-red-700 to-red-950 text-amber-100 border-2 border-[#07090F] shadow-[0_2px_0_#07090F,inset_0_2px_0_#FDE047,inset_0_-2px_0_#450A0A]',
  SSR: 'bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 text-[#2E1A04] border-2 border-[#07090F] shadow-[0_2px_0_#07090F,inset_0_2px_0_#FEF9C3,inset_0_-2px_0_#78350F]',
  SR: 'bg-gradient-to-b from-purple-400 via-purple-700 to-purple-950 text-purple-50 border-2 border-[#07090F] shadow-[0_2px_0_#07090F,inset_0_2px_0_#E2E8F0,inset_0_-2px_0_#3B0764]',
  R: 'bg-gradient-to-b from-sky-500 via-blue-700 to-slate-900 text-sky-50 border-2 border-[#07090F] shadow-[0_2px_0_#07090F,inset_0_2px_0_#93C5FD,inset_0_-2px_0_#0F172A]',
};

const PixelSquareBorderBase: React.FC<{
  outer: string;
  mid: string;
  hi: string;
  shade: string;
  inner: string;
}> = ({ outer, mid, hi, shade, inner }) => (
  <g>
    <rect x="3" y="0" width="54" height="2" fill="#07090F" />
    <rect x="3" y="58" width="54" height="2" fill="#07090F" />
    <rect x="0" y="3" width="2" height="54" fill="#07090F" />
    <rect x="58" y="3" width="2" height="54" fill="#07090F" />
    <rect x="1" y="1" width="2" height="2" fill="#07090F" />
    <rect x="57" y="1" width="2" height="2" fill="#07090F" />
    <rect x="1" y="57" width="2" height="2" fill="#07090F" />
    <rect x="57" y="57" width="2" height="2" fill="#07090F" />

    <rect x="4" y="2" width="52" height="3" fill={outer} />
    <rect x="4" y="55" width="52" height="3" fill={shade} />
    <rect x="2" y="4" width="3" height="52" fill={outer} />
    <rect x="55" y="4" width="3" height="52" fill={shade} />

    <rect x="5" y="2" width="50" height="1" fill={hi} />
    <rect x="2" y="5" width="1" height="50" fill={hi} />

    <rect x="5" y="5" width="50" height="1" fill={mid} />
    <rect x="5" y="54" width="50" height="1" fill={mid} />
    <rect x="5" y="5" width="1" height="50" fill={mid} />
    <rect x="54" y="5" width="1" height="50" fill={mid} />

    <rect x="6" y="6" width="48" height="1" fill={inner} />
    <rect x="6" y="53" width="48" height="1" fill={inner} />
    <rect x="6" y="6" width="1" height="48" fill={inner} />
    <rect x="53" y="6" width="1" height="48" fill={inner} />
  </g>
);

/** Crisp 16-bit square pixel-grid SVG armor frame (viewBox 60x60) matching RarityCharacterFrame */
export const OrnatePixelSquareFrameSvg: React.FC<{ rarity: Rarity; uid: string; compact?: boolean }> = ({
  rarity,
  uid,
  compact = false,
}) => {
  if (rarity === 'SECRET') {
    return (
      <svg
        viewBox="0 0 60 60"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sec-sq-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="28%" stopColor="#C4B5FD" />
            <stop offset="56%" stopColor="#F9A8D4" />
            <stop offset="82%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
        </defs>
        <PixelSquareBorderBase
          outer={`url(#sec-sq-${uid})`}
          mid="#F5D0FE"
          hi="#FFFFFF"
          shade="#818CF8"
          inner="#312E81"
        />
        {[
          [2, 2],
          [50, 2],
          [2, 50],
          [50, 50],
        ].map(([x, y], i) => (
          <g key={i}>
            <rect x={x} y={y} width="8" height="2" fill="#FFFFFF" opacity="0.88" />
            <rect x={x} y={y} width="2" height="8" fill="#A5F3FC" opacity="0.88" />
          </g>
        ))}
        <PixelStar x={29} y={3} fill="#A5F3FC" outline="#312E81" large={!compact} />
        <rect x="0" y="25" width="3" height="10" fill="#F9A8D4" />
        <rect x="1" y="27" width="3" height="6" fill="#FFFFFF" />
        <rect x="57" y="25" width="3" height="10" fill="#A5F3FC" />
        <rect x="56" y="27" width="3" height="6" fill="#FFFFFF" />
        {!compact && (
          <>
            <PixelStar x={4} y={4} fill="#FDE68A" outline="#312E81" />
            <PixelStar x={54} y={4} fill="#F9A8D4" outline="#312E81" />
            <PixelStar x={4} y={54} fill="#A5F3FC" outline="#312E81" />
            <PixelStar x={54} y={54} fill="#C4B5FD" outline="#312E81" />
          </>
        )}
      </svg>
    );
  }

  if (rarity === 'UR') {
    return (
      <svg
        viewBox="0 0 60 60"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelSquareBorderBase
          outer="#F59E0B"
          mid="#DC2626"
          hi="#FEF08A"
          shade="#B45309"
          inner="#450A0A"
        />
        <rect x="7" y="7" width="46" height="1" fill="#FBBF24" />
        <rect x="7" y="52" width="46" height="1" fill="#FBBF24" />
        <rect x="7" y="7" width="1" height="46" fill="#991B1B" />
        <rect x="52" y="7" width="1" height="46" fill="#991B1B" />
        {/* Golden stepped crown atop center + ruby */}
        <rect x="20" y="1" width="20" height="3" fill="#F59E0B" />
        <rect x="22" y="0" width="16" height="2" fill="#FEF08A" />
        <rect x="18" y="2" width="2" height="2" fill="#B45309" />
        <rect x="40" y="2" width="2" height="2" fill="#B45309" />
        <PixelGem x={29} y={4} fill="#EF4444" hi="#FCA5A5" rim="#450A0A" shade="#7F1D1D" />
        {/* Side rubies */}
        <PixelGem x={3} y={29} fill="#DC2626" hi="#FCA5A5" rim="#FEF08A" shade="#7F1D1D" />
        <PixelGem x={55} y={29} fill="#DC2626" hi="#FCA5A5" rim="#FEF08A" shade="#7F1D1D" />
        {/* Corner ruby blocks */}
        {[
          [2, 2],
          [53, 2],
          [2, 53],
          [53, 53],
        ].map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 1} y={y - 1} width="7" height="7" fill="#FEF08A" />
            <rect x={x} y={y} width="5" height="5" fill="#DC2626" />
            <rect x={x} y={y} width="2" height="2" fill="#FCA5A5" />
            <rect x={x + 3} y={y + 3} width="2" height="2" fill="#7F1D1D" />
          </g>
        ))}
        {!compact && (
          <>
            <rect x="11" y="52" width="8" height="2" fill="#FEF08A" />
            <rect x="13" y="54" width="7" height="2" fill="#F59E0B" />
            <rect x="15" y="56" width="6" height="2" fill="#B45309" />
            <rect x="41" y="52" width="8" height="2" fill="#FEF08A" />
            <rect x="40" y="54" width="7" height="2" fill="#F59E0B" />
            <rect x="39" y="56" width="6" height="2" fill="#B45309" />
          </>
        )}
      </svg>
    );
  }

  if (rarity === 'SSR') {
    return (
      <svg
        viewBox="0 0 60 60"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelSquareBorderBase
          outer="#FACC15"
          mid="#B45309"
          hi="#FEF9C3"
          shade="#A16207"
          inner="#451A03"
        />
        {[
          'M1,1 h10 v3 h-4 v4 h-6 z',
          'M49,1 h10 v7 h-6 v-4 h-4 z',
          'M1,52 h6 v4 h4 v3 h-10 z',
          'M49,56 h4 v-4 h6 v7 h-10 z',
        ].map((d, i) => (
          <path key={i} d={d} fill="#FDE047" stroke="#451A03" strokeWidth="1" />
        ))}
        <PixelGem x={29} y={4} fill="#F59E0B" hi="#FEF9C3" rim="#451A03" shade="#92400E" />
        <rect x="1" y="25" width="4" height="10" fill="#451A03" />
        <rect x="2" y="26" width="2" height="8" fill="#FDE047" />
        <rect x="55" y="25" width="4" height="10" fill="#451A03" />
        <rect x="56" y="26" width="2" height="8" fill="#FDE047" />
      </svg>
    );
  }

  if (rarity === 'SR') {
    return (
      <svg
        viewBox="0 0 60 60"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <PixelSquareBorderBase
          outer="#CBD5E1"
          mid="#9333EA"
          hi="#F8FAFC"
          shade="#64748B"
          inner="#3B0764"
        />
        {[
          'M1,1 h9 v3 h-5 v5 h-4 z',
          'M50,1 h9 v8 h-4 v-5 h-5 z',
          'M1,51 h4 v5 h5 v3 h-9 z',
          'M50,56 h5 v-5 h4 v8 h-9 z',
        ].map((d, i) => (
          <path key={i} d={d} fill="#E2E8F0" stroke="#3B0764" strokeWidth="0.9" />
        ))}
        <rect x="1" y="22" width="3" height="16" fill="#3B0764" />
        <rect x="2" y="23" width="1.5" height="14" fill="#C084FC" />
        <rect x="56" y="22" width="3" height="16" fill="#3B0764" />
        <rect x="56.5" y="23" width="1.5" height="14" fill="#C084FC" />
        <PixelGem x={29} y={4} fill="#A855F7" hi="#F3E8FF" rim="#3B0764" shade="#581C87" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 60 60"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute inset-0 w-full h-full pixelated z-10"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <PixelSquareBorderBase
        outer="#3B82F6"
        mid="#1E3A5F"
        hi="#93C5FD"
        shade="#1E293B"
        inner="#0F172A"
      />
      {[
        [1, 1],
        [52, 1],
        [1, 52],
        [52, 52],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="7" height="7" fill="#0F172A" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="#A67449" />
          <rect x={x + 1} y={y + 1} width="3" height="1" fill="#E5BA8C" />
          <rect x={x + 2} y={y + 2} width="2" height="2" fill="#FDE6D2" />
          <rect x={x + 4} y={y + 4} width="2" height="2" fill="#5E3D21" />
        </g>
      ))}
      <rect x="24" y="2" width="12" height="3" fill="#0F172A" />
      <rect x="25" y="3" width="10" height="1" fill="#93C5FD" />
    </svg>
  );
};

export const RarityCharacterFrame: React.FC<RarityCharacterFrameProps> = ({
  rarity,
  size = 'md',
  badgeText,
  cornerTag,
  subLabel,
  footerContent,
  showSparkles = true,
  dimmed = false,
  className = '',
  onClick,
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const meta = RARITY_FRAME_META[rarity];
  const isCompact = size === 'xs';
  const isHighGlow = rarity === 'SECRET' || rarity === 'UR' || rarity === 'SSR';

  const sizeClass =
    size === 'xs'
      ? 'w-[54px] h-[64px] p-1'
      : size === 'sm'
        ? 'w-full min-h-[144px] sm:min-h-[168px] px-2 pt-3 pb-4'
        : size === 'lg'
          ? 'w-[144px] sm:w-[168px] min-h-[184px] sm:min-h-[214px] px-3 pt-4 pb-6'
          : 'w-[126px] sm:w-[144px] min-h-[164px] sm:min-h-[184px] px-2.5 pt-3.5 pb-5';

  const crestSizeClass =
    size === 'xs'
      ? 'text-[6.5px] px-1 py-0 -bottom-1 tracking-tight leading-none'
      : size === 'sm'
        ? 'text-[8.5px] px-1.5 py-0.5 -bottom-1.5 tracking-wider'
        : 'text-[10px] px-2.5 py-0.5 -bottom-2 tracking-widest';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rarity-frame rarity-frame-${rarity.toLowerCase()} relative inline-flex flex-col items-center justify-center shrink-0 select-none transition-transform duration-100 pixelated ${sizeClass} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5' : ''
      } ${dimmed ? 'opacity-80' : ''} ${className}`}
      style={{
        filter: isCompact
          ? `drop-shadow(0 2px 0 #07090F) drop-shadow(0 0 6px ${meta.glowRgba})`
          : `drop-shadow(0 3px 0 #07090F) drop-shadow(0 0 12px ${meta.glowRgba})`,
      }}
    >
      {/* Inner pixel-notched radial backdrop (prevents clipping outer crown/crest gems) */}
      <div
        className="pointer-events-none absolute inset-[2px] pixel-notch-sm"
        style={{
          background: meta.innerBg,
          boxShadow: 'inset 0 0 16px rgba(0,0,0,0.55)',
        }}
        aria-hidden="true"
      />

      {/* Subtle crisp pixel grid dither inside frame */}
      <div
        className="pointer-events-none absolute inset-[4px] opacity-18"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)',
          backgroundSize: isCompact ? '6px 6px' : '8px 8px',
        }}
        aria-hidden="true"
      />

      {/* Stepped prismatic rainbow sheen layer for SECRET */}
      {rarity === 'SECRET' && (
        <div
          className="pointer-events-none absolute inset-[4px] opacity-38 frame-rainbow-shimmer"
          aria-hidden="true"
        />
      )}

      {/* Floating crisp pixel cross sparkles */}
      {showSparkles && !isCompact && (isHighGlow || rarity === 'SR') && (
        <div className="pointer-events-none absolute inset-2 overflow-hidden" aria-hidden="true">
          {SPARKLE_POSITIONS.slice(0, rarity === 'SECRET' ? 6 : rarity === 'UR' ? 5 : 4).map(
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
                    rarity === 'SECRET'
                      ? i % 2 === 0
                        ? '#FFFFFF'
                        : '#A5F3FC'
                      : rarity === 'SR'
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

      {/* Crisp 16-bit pixel SVG frame overlay */}
      <OrnatePixelFrameSvg rarity={rarity} uid={uid} compact={isCompact} />

      {/* Top optional index & corner status tag */}
      {!isCompact && (badgeText || cornerTag) && (
        <div className="pointer-events-none absolute top-2.5 inset-x-3 z-20 flex items-center justify-between gap-1 text-[9px] font-mono font-bold leading-none">
          <span
            className="px-1 py-0.5 bg-[#07090F]/90 border border-white/20"
            style={{ color: meta.accentHex }}
          >
            {badgeText || ''}
          </span>
          {cornerTag && (
            <span className="px-1 py-0.5 bg-[#07090F]/90 border border-emerald-400/70 text-emerald-300">
              {cornerTag}
            </span>
          )}
        </div>
      )}

      {/* Sprite / main slot */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full flex-1">
        {children}
      </div>

      {/* Optional compact sub-label inside card */}
      {footerContent && (
        <div className="relative z-10 w-full mt-1 text-center leading-tight">{footerContent}</div>
      )}
      {!footerContent && subLabel && !isCompact && (
        <div
          className="relative z-10 text-[9px] font-mono font-bold tracking-wider truncate max-w-[88%] mt-0.5 drop-shadow-[0_1px_0_#07090F]"
          style={{ color: meta.accentHex }}
        >
          {subLabel}
        </div>
      )}

      {/* Bottom Pixel Rarity Crest Plate */}
      <span
        className={`absolute left-1/2 -translate-x-1/2 z-30 font-mono font-black uppercase whitespace-nowrap leading-none ${CREST_STYLES[rarity]} ${crestSizeClass}`}
      >
        {meta.label}
      </span>
    </Wrapper>
  );
};

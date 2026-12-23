import React from 'react';
import { ElementType, RiderFormMode } from '../types/game';

export type OooVfxKind =
  | 'OOO_TORA_CLAW'
  | 'OOO_MEDAJALIBUR'
  | 'OOO_HEAVY_STRIKE'
  | 'OOO_PIERCE_KICK'
  | 'OOO_SCANNING_FINISHER'
  | 'OOO_CHAIN_COMBO';

export const OOO_VFX_CATALOG: Array<{
  kind: OooVfxKind;
  code: string;
  label: string;
  subtitle: string;
  badgeText: string;
}> = [
  {
    kind: 'OOO_TORA_CLAW',
    code: '01',
    label: 'Slash Impact',
    subtitle: 'Tora Claw On-Hit',
    badgeText: 'CLAW!',
  },
  {
    kind: 'OOO_MEDAJALIBUR',
    code: '02',
    label: 'Sword Slice',
    subtitle: 'Medajalibur On-Hit',
    badgeText: 'CRITICAL!',
  },
  {
    kind: 'OOO_HEAVY_STRIKE',
    code: '03',
    label: 'Heavy Strike',
    subtitle: 'Blunt / Smash On-Hit',
    badgeText: 'STUN!',
  },
  {
    kind: 'OOO_PIERCE_KICK',
    code: '04',
    label: 'Piercing Impact',
    subtitle: 'Kick / Thrust On-Hit',
    badgeText: 'PIERCE!',
  },
  {
    kind: 'OOO_SCANNING_FINISHER',
    code: '05',
    label: 'Scanning Finisher',
    subtitle: 'TaToBa Burst On-Hit',
    badgeText: 'FINISH!',
  },
  {
    kind: 'OOO_CHAIN_COMBO',
    code: '06',
    label: 'Multi-Hit Strike',
    subtitle: 'On-Hit Combo',
    badgeText: 'COMBO!',
  },
];

export function isOooVfxKind(kind: string): kind is OooVfxKind {
  return kind.startsWith('OOO_');
}

export function resolveOooOnHitVfxKind(opts: {
  action: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  formMode?: RiderFormMode;
  isCrit?: boolean;
  isWeak?: boolean;
  hitIndex?: number;
  targetIndex?: number;
}): OooVfxKind {
  const { action, formMode = 'BASE', isCrit = false, isWeak = false, hitIndex = 0, targetIndex = 0 } = opts;

  if (action === 'ULTIMATE') {
    if (targetIndex === 0) return 'OOO_SCANNING_FINISHER';
    if (formMode === 'FINAL') return targetIndex % 2 === 1 ? 'OOO_HEAVY_STRIKE' : 'OOO_CHAIN_COMBO';
    return targetIndex % 2 === 1 ? 'OOO_PIERCE_KICK' : 'OOO_CHAIN_COMBO';
  }

  if (formMode === 'FINAL') {
    if (isCrit) return 'OOO_CHAIN_COMBO';
    if (isWeak) return 'OOO_PIERCE_KICK';
    return hitIndex % 2 === 1 ? 'OOO_MEDAJALIBUR' : 'OOO_HEAVY_STRIKE';
  }

  if (isCrit) return 'OOO_MEDAJALIBUR';
  if (isWeak) return 'OOO_PIERCE_KICK';
  if (hitIndex > 0 && hitIndex % 3 === 0) return 'OOO_CHAIN_COMBO';
  if (hitIndex > 0 && hitIndex % 2 === 0) return 'OOO_HEAVY_STRIKE';
  return 'OOO_TORA_CLAW';
}

export function resolveOooAttackAnim(opts: {
  action: 'BASIC' | 'ACTIVE' | 'ULTIMATE';
  hitCount: number;
  formMode?: RiderFormMode;
}): 'ATTACK' | 'SLASH' {
  if (opts.action === 'ACTIVE') return 'SLASH';
  if (opts.formMode === 'FINAL') return opts.hitCount % 2 === 0 ? 'SLASH' : 'ATTACK';
  return opts.hitCount % 3 === 2 ? 'SLASH' : 'ATTACK';
}

export function getDefaultElementFallbackVfx(element: ElementType | undefined, isCrit: boolean):
  | 'SLASH'
  | 'FLAME'
  | 'VOID'
  | 'LIGHTNING'
  | 'CRIT_BURST' {
  if (isCrit) return 'CRIT_BURST';
  if (element === 'Fire') return 'FLAME';
  if (element === 'Shadow') return 'VOID';
  if (element === 'Lightning' || element === 'Water' || element === 'Wind') return 'LIGHTNING';
  return 'SLASH';
}

/** 16-bit Pixel Cell Medal sprite (flying outward on OOO hit) */
const PixelCellMedal: React.FC<{
  className?: string;
  style?: React.CSSProperties;
  tone?: 'GOLD' | 'TAKA' | 'TORA' | 'BATTA';
}> = ({ className = '', style, tone = 'GOLD' }) => {
  const outer =
    tone === 'TAKA' ? '#EF4444' : tone === 'BATTA' ? '#22C55E' : '#D97706';
  const rim =
    tone === 'TAKA' ? '#FCA5A5' : tone === 'BATTA' ? '#86EFAC' : '#FACC15';
  const core =
    tone === 'TAKA' ? '#FECACA' : tone === 'BATTA' ? '#BBF7D0' : '#FEF08A';

  return (
    <svg
      viewBox="0 0 10 10"
      className={`w-3.5 h-3.5 pixelated pointer-events-none ${className}`}
      style={style}
    >
      <rect x="2" y="1" width="6" height="8" fill="#090A0F" />
      <rect x="1" y="2" width="8" height="6" fill="#090A0F" />
      <rect x="2" y="2" width="6" height="6" fill={outer} />
      <rect x="3" y="2" width="4" height="6" fill={rim} />
      <rect x="2" y="3" width="6" height="4" fill={rim} />
      <rect x="4" y="3" width="2" height="4" fill={core} />
      <rect x="3" y="4" width="4" height="2" fill={core} />
      <rect x="3" y="3" width="1" height="1" fill="#FFFFFF" />
    </svg>
  );
};

interface OooImpactVfxProps {
  kind: OooVfxKind;
  compact?: boolean;
  sizeClassName?: string;
}

export const OooImpactVfx: React.FC<OooImpactVfxProps> = ({
  kind,
  compact = false,
  sizeClassName,
}) => {
  const boxClass =
    sizeClassName ?? (compact ? 'w-20 h-20' : 'w-36 h-36 sm:w-44 sm:h-44');

  return (
    <div
      className={`relative ${boxClass} flex items-center justify-center pointer-events-none select-none overflow-visible`}
    >
      {/* 01. SLASH IMPACT (TORA CLAW ON-HIT) */}
      {kind === 'OOO_TORA_CLAW' && (
        <>
          <div className="absolute w-20 h-20 border-2 border-amber-300/90 rotate-12 animate-shockwave shadow-[0_0_20px_rgba(251,191,36,0.9)]" />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-vfx-impact drop-shadow-[0_0_10px_rgba(245,158,11,0.9)]">
            {/* Triple Tora Claw Curved Arcs */}
            <path
              d="M 10 14 Q 34 18 52 50"
              fill="none"
              stroke="#EA580C"
              strokeWidth="6"
              strokeLinecap="square"
            />
            <path
              d="M 12 14 Q 35 19 50 48"
              fill="none"
              stroke="#FACC15"
              strokeWidth="3.2"
              strokeLinecap="square"
            />
            <path
              d="M 6 24 Q 30 28 44 56"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="5"
              strokeLinecap="square"
            />
            <path
              d="M 8 24 Q 31 28 43 54"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="2.4"
              strokeLinecap="square"
            />
            <path
              d="M 18 6 Q 42 12 58 40"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="4.5"
              strokeLinecap="square"
            />
            <path
              d="M 20 6 Q 43 12 56 38"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="square"
            />
            {/* Fiery Starburst Core */}
            <polygon
              points="32,14 36,26 48,22 39,32 50,40 37,39 34,52 29,39 16,42 26,32 17,22 29,26"
              fill="#FACC15"
            />
            <polygon
              points="32,20 35,28 43,26 37,32 44,37 35,36 33,45 30,36 21,38 28,32 22,26 30,28"
              fill="#FFFFFF"
            />
            {/* Pixel Sparks */}
            <rect x="48" y="12" width="4" height="4" fill="#FEF08A" />
            <rect x="12" y="46" width="4" height="4" fill="#FB923C" />
            <rect x="52" y="28" width="3" height="3" fill="#FFFFFF" />
          </svg>
          {!compact && (
            <>
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '-34px', '--my': '-24px', '--mr': '-160deg' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="TORA"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '32px', '--my': '26px', '--mr': '190deg', animationDelay: '40ms' } as React.CSSProperties}
              />
            </>
          )}
        </>
      )}

      {/* 02. SWORD SLICE (MEDAJALIBUR ON-HIT) */}
      {kind === 'OOO_MEDAJALIBUR' && (
        <>
          <div className="absolute w-20 h-20 rounded-full border-2 border-cyan-200 animate-shockwave shadow-[0_0_22px_rgba(56,189,248,0.95)]" />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-vfx-impact drop-shadow-[0_0_12px_rgba(34,211,238,0.95)]">
            {/* Crisp Shockwave Circle */}
            <circle cx="34" cy="30" r="17" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="6 3" />
            <circle cx="34" cy="30" r="14" fill="none" stroke="#E0F2FE" strokeWidth="1.6" />
            {/* Sweeping Medajalibur Crescent Arc */}
            <path
              d="M 6 44 Q 24 54 54 14"
              fill="none"
              stroke="#0284C7"
              strokeWidth="7"
              strokeLinecap="square"
            />
            <path
              d="M 8 44 Q 25 52 53 15"
              fill="none"
              stroke="#7DD3FC"
              strokeWidth="4.2"
              strokeLinecap="square"
            />
            <path
              d="M 10 43 Q 26 50 52 16"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="square"
            />
            {/* Cyan Radial Slash Star */}
            <polygon
              points="34,8 37,24 52,16 40,29 56,34 40,36 48,50 35,39 30,54 29,38 14,42 27,31 16,20 30,25"
              fill="#38BDF8"
            />
            <polygon
              points="34,15 36,26 46,21 38,30 49,33 38,35 43,44 34,36 31,46 31,36 21,38 29,31 22,24 31,27"
              fill="#FFFFFF"
            />
            {/* Electric Edge Shards */}
            <rect x="46" y="8" width="3" height="5" fill="#BAE6FD" />
            <rect x="16" y="14" width="4" height="3" fill="#7DD3FC" />
            <rect x="48" y="46" width="4" height="3" fill="#FFFFFF" />
          </svg>
          {!compact && (
            <>
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '-28px', '--my': '-32px', '--mr': '-210deg' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '34px', '--my': '-18px', '--mr': '180deg', animationDelay: '35ms' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '22px', '--my': '32px', '--mr': '140deg', animationDelay: '70ms' } as React.CSSProperties}
              />
            </>
          )}
        </>
      )}

      {/* 03. HEAVY STRIKE (BLUNT / SMASH ON-HIT) */}
      {kind === 'OOO_HEAVY_STRIKE' && (
        <>
          <div className="absolute w-16 h-16 rounded-full border-[3px] border-amber-200 animate-shockwave shadow-[0_0_20px_rgba(251,191,36,0.9)]" />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-vfx-impact drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]">
            {/* Twin Concentric Shockwave Rings */}
            <ellipse cx="22" cy="34" rx="10" ry="20" fill="none" stroke="#FDE047" strokeWidth="2.5" opacity="0.7" />
            <ellipse cx="32" cy="34" rx="13" ry="24" fill="none" stroke="#FEF08A" strokeWidth="3.2" />
            {/* Intense Impact Burst */}
            <polygon
              points="40,14 44,26 56,22 47,33 58,42 45,41 42,54 37,42 24,46 33,34 23,24 36,27"
              fill="#EA580C"
            />
            <polygon
              points="40,20 43,29 51,26 45,34 52,40 43,39 41,48 38,39 29,42 35,34 29,27 37,29"
              fill="#FACC15"
            />
            <rect x="37" y="30" width="7" height="7" fill="#FFFFFF" />
            {/* Flying Rock / Earth Debris */}
            <rect x="10" y="16" width="5" height="4" fill="#A16207" />
            <rect x="14" y="48" width="5" height="5" fill="#78350F" />
            <rect x="52" y="16" width="4" height="4" fill="#CA8A04" />
            <rect x="54" y="48" width="4" height="4" fill="#F59E0B" />
          </svg>
          {/* Orbiting Stun Stars */}
          {!compact && (
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 animate-ooo-stun-orbit">
              <span className="text-[11px] font-black text-amber-300 drop-shadow-[0_1px_0_#090A0F]">★</span>
              <span className="text-[9px] font-black text-white drop-shadow-[0_1px_0_#090A0F]">STUN!</span>
              <span className="text-[11px] font-black text-amber-300 drop-shadow-[0_1px_0_#090A0F]">★</span>
            </div>
          )}
        </>
      )}

      {/* 04. PIERCING IMPACT (KICK / THRUST ON-HIT) */}
      {kind === 'OOO_PIERCE_KICK' && (
        <>
          <div className="absolute w-20 h-20 rounded-full border-2 border-emerald-300 animate-shockwave shadow-[0_0_24px_rgba(34,197,94,0.95)]" />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-ooo-pierce-thrust drop-shadow-[0_0_12px_rgba(74,222,128,0.95)]">
            {/* 3 Concentric Batta Green Perspective Rings */}
            <ellipse cx="14" cy="32" rx="7" ry="22" fill="none" stroke="#16A34A" strokeWidth="3.2" opacity="0.85" />
            <ellipse cx="26" cy="32" rx="6" ry="16" fill="none" stroke="#4ADE80" strokeWidth="3" />
            <ellipse cx="38" cy="32" rx="4.5" ry="11" fill="none" stroke="#BBF7D0" strokeWidth="2.5" />
            {/* Piercing Beam Cone */}
            <polygon points="2,28 52,32 2,36" fill="#22C55E" opacity="0.8" />
            <polygon points="6,30 56,32 6,34" fill="#BBF7D0" />
            <rect x="44" y="30" width="12" height="4" fill="#FFFFFF" />
            {/* Point Impact Cross Star */}
            <polygon
              points="50,18 52,29 62,32 52,35 50,46 47,35 38,32 47,29"
              fill="#4ADE80"
            />
            <rect x="47" y="29" width="6" height="6" fill="#FFFFFF" />
            <rect x="55" y="22" width="3" height="3" fill="#DCFCE7" />
            <rect x="55" y="40" width="3" height="3" fill="#86EFAC" />
          </svg>
        </>
      )}

      {/* 05. SCANNING FINISHER (BURST ON-HIT: TaToBa TRI-COLOR MEDAL RINGS) */}
      {kind === 'OOO_SCANNING_FINISHER' && (
        <>
          <div
            className="absolute w-24 h-24 rounded-full border-4 border-amber-200 animate-shockwave"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(250,204,21,0.7) 38%, rgba(34,197,94,0.45) 64%, rgba(239,68,68,0.35) 85%, transparent 100%)',
            }}
          />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-vfx-impact drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]">
            {/* Outer Explosion Rays */}
            <polygon
              points="32,2 38,18 54,10 44,24 62,32 44,40 54,54 38,46 32,62 26,46 10,54 20,40 2,32 20,24 10,10 26,18"
              fill="#EA580C"
            />
            {/* TaToBa Signature Tri-Color Concentric Core Medal Rings */}
            <circle cx="32" cy="32" r="22" fill="none" stroke="#EF4444" strokeWidth="4" />
            <circle cx="32" cy="32" r="16.5" fill="none" stroke="#FACC15" strokeWidth="3.2" />
            <circle cx="32" cy="32" r="11" fill="none" stroke="#22C55E" strokeWidth="3" />
            {/* Radiant Center Star */}
            <polygon
              points="32,12 35,27 50,22 39,32 50,42 35,37 32,52 29,37 14,42 25,32 14,22 29,27"
              fill="#FEF08A"
            />
            <circle cx="32" cy="32" r="7" fill="#FFFFFF" />
          </svg>
          {!compact && (
            <>
              <PixelCellMedal
                tone="TAKA"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '-36px', '--my': '-28px', '--mr': '-220deg' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="TORA"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '36px', '--my': '-26px', '--mr': '210deg', animationDelay: '30ms' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="BATTA"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '-32px', '--my': '32px', '--mr': '-170deg', animationDelay: '55ms' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '34px', '--my': '30px', '--mr': '180deg', animationDelay: '75ms' } as React.CSSProperties}
              />
            </>
          )}
        </>
      )}

      {/* 06. MULTI-HIT / CHAIN STRIKE (ON-HIT COMBO) */}
      {kind === 'OOO_CHAIN_COMBO' && (
        <>
          <div className="absolute w-20 h-20 border-2 border-amber-300 rotate-45 animate-shockwave shadow-[0_0_20px_rgba(249,115,22,0.85)]" />
          <svg viewBox="0 0 64 64" className="w-full h-full pixelated animate-vfx-impact drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]">
            {/* Intersecting Golden Combo Slash Arcs */}
            <path d="M 10 48 Q 28 24 54 16" fill="none" stroke="#F59E0B" strokeWidth="3.5" />
            <path d="M 14 14 Q 36 28 52 50" fill="none" stroke="#FDE047" strokeWidth="3.2" />
            <path d="M 22 54 Q 36 30 28 8" fill="none" stroke="#FB923C" strokeWidth="2.8" />
            {/* 4 Rapid Multi-Hit Starburst Sparks */}
            <g className="animate-ooo-chain-flash">
              <polygon points="18,20 20,25 25,26 20,28 18,33 16,28 11,26 16,25" fill="#FACC15" />
              <rect x="17" y="25" width="3" height="3" fill="#FFFFFF" />
            </g>
            <g className="animate-ooo-chain-flash" style={{ animationDelay: '65ms' }}>
              <polygon points="44,16 46,22 52,23 46,25 44,31 42,25 36,23 42,22" fill="#FB923C" />
              <rect x="43" y="22" width="3" height="3" fill="#FFFFFF" />
            </g>
            <g className="animate-ooo-chain-flash" style={{ animationDelay: '110ms' }}>
              <polygon points="32,32 35,38 41,39 35,41 32,47 29,41 23,39 29,38" fill="#FEF08A" />
              <rect x="30" y="38" width="4" height="4" fill="#FFFFFF" />
            </g>
            <g className="animate-ooo-chain-flash" style={{ animationDelay: '150ms' }}>
              <polygon points="48,42 50,47 55,48 50,50 48,55 46,50 41,48 46,47" fill="#F97316" />
              <rect x="47" y="47" width="3" height="3" fill="#FFFFFF" />
            </g>
          </svg>
          {!compact && (
            <>
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '-30px', '--my': '24px', '--mr': '-180deg' } as React.CSSProperties}
              />
              <PixelCellMedal
                tone="GOLD"
                className="absolute animate-ooo-medal-fly"
                style={{ '--mx': '30px', '--my': '-28px', '--mr': '195deg', animationDelay: '45ms' } as React.CSSProperties}
              />
            </>
          )}
        </>
      )}
    </div>
  );
};

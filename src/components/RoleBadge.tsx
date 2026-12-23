import React from 'react';
import { RiderRole } from '../types/game';

export interface RoleMeta {
  role: RiderRole;
  label: string;
  shortLabel: string;
  iconSrc: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
  activeBtnClass: string;
  glowClass: string;
  descTh: string;
}

export const ROLE_META: Record<RiderRole, RoleMeta> = {
  DPS: {
    role: 'DPS',
    label: 'DPS',
    shortLabel: 'DPS',
    iconSrc: '/assets/roles/dps.png',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-500/60',
    bgClass: 'bg-orange-950/60',
    activeBtnClass: 'bg-orange-600/90 text-white border-orange-300',
    glowClass: 'drop-shadow-[0_0_4px_rgba(249,115,22,0.55)]',
    descTh: 'ตัวทำดาเมจหลัก / ปิดเกม',
  },
  Support: {
    role: 'Support',
    label: 'SUPPORT',
    shortLabel: 'SUP',
    iconSrc: '/assets/roles/support.png',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/60',
    bgClass: 'bg-emerald-950/60',
    activeBtnClass: 'bg-emerald-600/90 text-white border-emerald-300',
    glowClass: 'drop-shadow-[0_0_4px_rgba(52,211,153,0.55)]',
    descTh: 'ซัพพอร์ต AP / เร่งเทิร์น / บัฟทีม',
  },
  Tank: {
    role: 'Tank',
    label: 'TANK',
    shortLabel: 'TNK',
    iconSrc: '/assets/roles/tank.png',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/60',
    bgClass: 'bg-sky-950/60',
    activeBtnClass: 'bg-sky-600/90 text-white border-sky-300',
    glowClass: 'drop-shadow-[0_0_4px_rgba(56,189,248,0.55)]',
    descTh: 'แทงก์ / โล่ / ฮีล & กันสถานะ',
  },
};

export const RIDER_ROLES: RiderRole[] = ['DPS', 'Support', 'Tank'];

export function isRiderRole(value?: string | null): value is RiderRole {
  return value === 'DPS' || value === 'Support' || value === 'Tank';
}

interface RoleIconProps {
  role: RiderRole;
  size?: number;
  className?: string;
  glow?: boolean;
}

export const RoleIcon: React.FC<RoleIconProps> = ({ role, size = 18, className = '', glow = true }) => {
  const meta = ROLE_META[role];
  return (
    <img
      src={meta.iconSrc}
      alt={meta.label}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`ui-badge-icon inline-block shrink-0 object-contain select-none ${glow ? meta.glowClass : ''} ${className}`}
    />
  );
};

interface RoleBadgeProps {
  role: RiderRole;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, size = 'sm', showLabel = true, className = '' }) => {
  const meta = ROLE_META[role];
  const iconSize = size === 'xs' ? 13 : size === 'sm' ? 15 : 18;
  const padClass =
    size === 'xs'
      ? 'px-1 py-[1px] text-[9px] gap-1'
      : size === 'sm'
        ? 'px-1.5 py-0.5 text-[10px] gap-1'
        : 'px-2 py-1 text-[11px] gap-1.5';

  return (
    <span
      title={`${meta.label} · ${meta.descTh}`}
      className={`inline-flex items-center font-mono font-bold border uppercase tracking-wide whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.borderClass} ${meta.textClass} ${padClass} ${className}`}
    >
      <RoleIcon role={role} size={iconSize} glow={false} />
      {showLabel && <span>{size === 'xs' ? meta.shortLabel : meta.label}</span>}
    </span>
  );
};

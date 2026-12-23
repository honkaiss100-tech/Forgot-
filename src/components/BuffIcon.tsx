import React, { useState } from 'react';
import { BUFF_CATEGORY_MAP, BUFF_MAP, BuffCategoryId, BuffIconId } from '../data/buffSystem';
import { isRiderRole, RoleIcon } from './RoleBadge';
import { ElementIcon } from './ElementBadge';

interface BuffIconProps {
  id: BuffIconId;
  size?: number;
  edition?: 'RIDER' | 'CLASSIC';
  className?: string;
}

/**
 * 16-bit Metallic Beveled Pixel Buff Icon (modeled on IMG_2819 Rider Edition & IMG_2818 RPG Edition)
 */
export const BuffIcon: React.FC<BuffIconProps> = ({
  id,
  size = 44,
  edition = 'RIDER',
  className = '',
}) => {
  const def = BUFF_MAP[id];
  const accent = def.accentHex;
  const secondary = def.secondaryHex;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={`pixelated shrink-0 select-none ${className}`}
      aria-label={edition === 'CLASSIC' ? def.classicName : def.riderName}
    >
      {/* Metallic outer beveled frame */}
      <rect x="0" y="0" width="24" height="24" fill="#090D16" />
      <rect x="1" y="1" width="22" height="22" fill="#475569" />
      <rect x="1" y="1" width="22" height="1" fill="#94A3B8" />
      <rect x="1" y="1" width="1" height="22" fill="#94A3B8" />
      <rect x="22" y="1" width="1" height="22" fill="#1E293B" />
      <rect x="1" y="22" width="22" height="1" fill="#1E293B" />
      {/* Corner rivets */}
      <rect x="2" y="2" width="1" height="1" fill="#CBD5E1" />
      <rect x="21" y="2" width="1" height="1" fill="#CBD5E1" />
      <rect x="2" y="21" width="1" height="1" fill="#CBD5E1" />
      <rect x="21" y="21" width="1" height="1" fill="#CBD5E1" />

      {/* Dark recessed core */}
      <rect x="3" y="3" width="18" height="18" fill="#0F172A" />
      <rect x="4" y="4" width="16" height="16" fill="#0B1120" />
      {/* Subtle inner category glow */}
      <rect x="5" y="5" width="14" height="14" fill={accent} fillOpacity="0.12" />

      {/* ==================== 1. STAT BUFF ==================== */}
      {id === 'ATK_UP' &&
        (edition === 'CLASSIC' ? (
          <g>
            {/* Flaming Sword + Up Arrows */}
            <rect x="6" y="15" width="3" height="3" fill="#94A3B8" />
            <rect x="8" y="13" width="3" height="3" fill="#E2E8F0" />
            <rect x="10" y="11" width="3" height="3" fill="#F8FAFC" />
            <rect x="12" y="9" width="3" height="3" fill="#FCA5A5" />
            <rect x="14" y="7" width="3" height="3" fill="#EF4444" />
            <rect x="7" y="14" width="2" height="4" fill="#F59E0B" />
            {/* Up arrows */}
            <rect x="5" y="7" width="3" height="1" fill="#EF4444" />
            <rect x="6" y="6" width="1" height="4" fill="#EF4444" />
            <rect x="16" y="13" width="3" height="1" fill="#F97316" />
            <rect x="17" y="12" width="1" height="4" fill="#F97316" />
          </g>
        ) : (
          <g>
            {/* Rider Fiery Fist */}
            <rect x="7" y="10" width="9" height="6" fill="#DC2626" />
            <rect x="8" y="8" width="2" height="3" fill="#F87171" />
            <rect x="11" y="7" width="2" height="4" fill="#FCA5A5" />
            <rect x="14" y="8" width="2" height="3" fill="#F87171" />
            <rect x="9" y="16" width="5" height="3" fill="#991B1B" />
            {/* Flame trail */}
            <rect x="6" y="6" width="2" height="3" fill="#FACC15" />
            <rect x="16" y="6" width="2" height="4" fill="#F97316" />
            <rect x="15" y="15" width="3" height="1" fill="#FACC15" />
            <rect x="16" y="14" width="1" height="3" fill="#FACC15" />
          </g>
        ))}

      {id === 'SPEED_UP' && (
        <g>
          {/* Winged Boot (Clock Up / Accel) */}
          <rect x="7" y="11" width="6" height="6" fill="#D97706" />
          <rect x="7" y="15" width="10" height="3" fill="#F59E0B" />
          <rect x="13" y="14" width="4" height="2" fill="#FDE047" />
          {/* Wing */}
          <rect x="5" y="7" width="5" height="2" fill="#E2E8F0" />
          <rect x="6" y="9" width="5" height="2" fill="#38BDF8" />
          <rect x="8" y="11" width="3" height="1" fill="#BAE6FD" />
          {/* Speed lines & + */}
          <rect x="15" y="8" width="4" height="1" fill="#38BDF8" />
          <rect x="17" y="7" width="1" height="3" fill="#38BDF8" />
          <rect x="5" y="14" width="2" height="1" fill="#38BDF8" />
        </g>
      )}

      {id === 'DEF_UP' &&
        (edition === 'CLASSIC' ? (
          <g>
            <rect x="7" y="6" width="10" height="8" fill="#64748B" />
            <rect x="8" y="7" width="8" height="6" fill="#CBD5E1" />
            <rect x="9" y="14" width="6" height="3" fill="#64748B" />
            <rect x="11" y="17" width="2" height="2" fill="#94A3B8" />
            <rect x="10" y="9" width="4" height="1" fill="#38BDF8" />
            <rect x="11" y="8" width="2" height="3" fill="#38BDF8" />
            <rect x="15" y="14" width="3" height="1" fill="#38BDF8" />
            <rect x="16" y="13" width="1" height="3" fill="#38BDF8" />
          </g>
        ) : (
          <g>
            {/* Armored Form Chest + Shield */}
            <rect x="6" y="7" width="10" height="8" fill="#94A3B8" />
            <rect x="7" y="8" width="8" height="5" fill="#E2E8F0" />
            <rect x="9" y="15" width="4" height="3" fill="#475569" />
            <rect x="13" y="11" width="5" height="6" fill="#0284C7" />
            <rect x="14" y="12" width="3" height="4" fill="#38BDF8" />
          </g>
        ))}

      {id === 'CRIT_UP' && (
        <g>
          {/* Crosshair & Critical Spark */}
          <rect x="8" y="6" width="8" height="1" fill="#FACC15" />
          <rect x="8" y="17" width="8" height="1" fill="#FACC15" />
          <rect x="6" y="8" width="1" height="8" fill="#FACC15" />
          <rect x="17" y="8" width="1" height="8" fill="#FACC15" />
          <rect x="11" y="5" width="2" height="5" fill="#F97316" />
          <rect x="11" y="14" width="2" height="5" fill="#F97316" />
          <rect x="5" y="11" width="5" height="2" fill="#F97316" />
          <rect x="14" y="11" width="5" height="2" fill="#F97316" />
          <rect x="10" y="10" width="4" height="4" fill="#FEF08A" />
          <rect x="11" y="11" width="2" height="2" fill="#FFFFFF" />
        </g>
      )}

      {id === 'RIDER_POWER_UP' &&
        (edition === 'CLASSIC' ? (
          <g>
            {/* Mana Crystal + Arrows */}
            <rect x="10" y="6" width="4" height="12" fill="#38BDF8" />
            <rect x="8" y="9" width="8" height="6" fill="#0284C7" />
            <rect x="11" y="8" width="2" height="8" fill="#BAE6FD" />
            <rect x="6" y="7" width="1" height="4" fill="#38BDF8" />
            <rect x="17" y="7" width="1" height="4" fill="#38BDF8" />
          </g>
        ) : (
          <g>
            {/* Henshin Belt + Upward Energy Arrows */}
            <rect x="5" y="13" width="14" height="4" fill="#64748B" />
            <rect x="8" y="12" width="8" height="6" fill="#EA580C" />
            <rect x="10" y="13" width="4" height="4" fill="#FACC15" />
            {/* Upward arrows */}
            <rect x="7" y="6" width="1" height="5" fill="#F97316" />
            <rect x="6" y="7" width="3" height="1" fill="#FACC15" />
            <rect x="11" y="5" width="2" height="6" fill="#FACC15" />
            <rect x="10" y="6" width="4" height="1" fill="#FEF08A" />
            <rect x="16" y="6" width="1" height="5" fill="#F97316" />
            <rect x="15" y="7" width="3" height="1" fill="#FACC15" />
          </g>
        ))}

      {/* ==================== 2. AURA ==================== */}
      {id === 'RIDER_FIELD' && (
        <g>
          {/* Radiant Rider Silhouette + Golden Field Rings */}
          <rect x="7" y="5" width="10" height="1" fill="#FACC15" />
          <rect x="5" y="7" width="1" height="10" fill="#FACC15" />
          <rect x="18" y="7" width="1" height="10" fill="#FACC15" />
          <rect x="7" y="18" width="10" height="1" fill="#FACC15" />
          <rect x="10" y="7" width="4" height="4" fill="#FDE047" />
          <rect x="11" y="8" width="2" height="1" fill="#EF4444" />
          <rect x="8" y="11" width="8" height="5" fill="#F59E0B" />
          <rect x="10" y="16" width="4" height="2" fill="#D97706" />
        </g>
      )}

      {id === 'DEFENSIVE_WARD' && (
        <g>
          {/* Multi-Shield Hexagonal Ring */}
          <rect x="9" y="5" width="6" height="4" fill="#38BDF8" />
          <rect x="5" y="9" width="4" height="5" fill="#0284C7" />
          <rect x="15" y="9" width="4" height="5" fill="#0284C7" />
          <rect x="9" y="14" width="6" height="5" fill="#60A5FA" />
          <rect x="10" y="9" width="4" height="5" fill="#BAE6FD" />
          <rect x="11" y="10" width="2" height="3" fill="#0F172A" />
        </g>
      )}

      {id === 'ACCEL_AURA' && (
        <g>
          {/* Emerald Cyclone Speed Aura */}
          <rect x="6" y="6" width="12" height="2" fill="#2DD4BF" />
          <rect x="7" y="9" width="10" height="2" fill="#4ADE80" />
          <rect x="8" y="12" width="8" height="2" fill="#2DD4BF" />
          <rect x="10" y="15" width="4" height="2" fill="#10B981" />
          <rect x="11" y="17" width="2" height="2" fill="#86EFAC" />
          <rect x="5" y="7" width="2" height="1" fill="#CCFBF1" />
          <rect x="17" y="10" width="2" height="1" fill="#CCFBF1" />
        </g>
      )}

      {id === 'BLAZE_AURA' && (
        <g>
          {/* Crimson Flame Burst Ring */}
          <rect x="11" y="5" width="2" height="4" fill="#FEF08A" />
          <rect x="9" y="7" width="6" height="5" fill="#F97316" />
          <rect x="7" y="10" width="10" height="5" fill="#EF4444" />
          <rect x="10" y="10" width="4" height="4" fill="#FDE047" />
          <rect x="5" y="15" width="14" height="2" fill="#DC2626" />
          <rect x="8" y="17" width="8" height="2" fill="#F97316" />
        </g>
      )}

      {id === 'RECOVERY_AURA' && (
        <g>
          {/* Glowing Green Cross + Gold Pulse */}
          <rect x="10" y="6" width="4" height="10" fill="#22C55E" />
          <rect x="7" y="9" width="10" height="4" fill="#22C55E" />
          <rect x="11" y="7" width="2" height="8" fill="#86EFAC" />
          <rect x="8" y="10" width="8" height="2" fill="#86EFAC" />
          <rect x="6" y="16" width="12" height="2" fill="#FACC15" />
          <rect x="16" y="6" width="2" height="2" fill="#FDE047" />
        </g>
      )}

      {/* ==================== 3. REGEN / HoT ==================== */}
      {id === 'HP_REGEN' && (
        <g>
          {/* Emerald Heart + Pulse Line */}
          <rect x="7" y="7" width="4" height="4" fill="#22C55E" />
          <rect x="13" y="7" width="4" height="4" fill="#22C55E" />
          <rect x="6" y="9" width="12" height="4" fill="#16A34A" />
          <rect x="8" y="13" width="8" height="3" fill="#16A34A" />
          <rect x="10" y="16" width="4" height="2" fill="#15803D" />
          <rect x="7" y="10" width="3" height="1" fill="#DCFCE7" />
          <rect x="10" y="8" width="1" height="4" fill="#FFFFFF" />
          <rect x="11" y="10" width="2" height="3" fill="#FFFFFF" />
          <rect x="13" y="10" width="4" height="1" fill="#DCFCE7" />
        </g>
      )}

      {id === 'ENERGY_REGEN' &&
        (edition === 'CLASSIC' ? (
          <g>
            {/* MP Potion + Spark */}
            <rect x="10" y="5" width="4" height="2" fill="#94A3B8" />
            <rect x="9" y="8" width="6" height="9" fill="#0284C7" />
            <rect x="8" y="10" width="8" height="6" fill="#38BDF8" />
            <rect x="10" y="11" width="3" height="3" fill="#BAE6FD" />
            <rect x="16" y="7" width="2" height="2" fill="#FACC15" />
          </g>
        ) : (
          <g>
            {/* Belt + Blue Energy Charge Flow */}
            <rect x="5" y="10" width="14" height="5" fill="#475569" />
            <rect x="9" y="9" width="6" height="7" fill="#0284C7" />
            <rect x="10" y="10" width="4" height="5" fill="#38BDF8" />
            <rect x="11" y="11" width="2" height="3" fill="#E0F2FE" />
            <rect x="15" y="6" width="3" height="1" fill="#38BDF8" />
            <rect x="16" y="5" width="1" height="3" fill="#38BDF8" />
            <rect x="6" y="16" width="12" height="1" fill="#818CF8" />
          </g>
        ))}

      {id === 'NANO_REPAIR' && (
        <g>
          {/* Rider Helmet + Repair Sparks + Clock */}
          <rect x="8" y="6" width="8" height="9" fill="#10B981" />
          <rect x="7" y="9" width="10" height="3" fill="#065F46" />
          <rect x="8" y="9" width="3" height="2" fill="#A7F3D0" />
          <rect x="13" y="9" width="3" height="2" fill="#A7F3D0" />
          {/* Clock badge */}
          <rect x="14" y="13" width="5" height="5" fill="#E2E8F0" />
          <rect x="15" y="14" width="3" height="3" fill="#0F172A" />
          <rect x="16" y="14" width="1" height="2" fill="#4ADE80" />
          <rect x="16" y="15" width="2" height="1" fill="#4ADE80" />
        </g>
      )}

      {id === 'VITALITY_SURGE' && (
        <g>
          {/* V+ & Up Arrows */}
          <rect x="6" y="8" width="2" height="6" fill="#4ADE80" />
          <rect x="8" y="14" width="2" height="3" fill="#22C55E" />
          <rect x="10" y="14" width="2" height="3" fill="#22C55E" />
          <rect x="12" y="8" width="2" height="6" fill="#4ADE80" />
          <rect x="15" y="7" width="3" height="1" fill="#A3E635" />
          <rect x="16" y="6" width="1" height="3" fill="#A3E635" />
          <rect x="16" y="12" width="2" height="5" fill="#4ADE80" />
          <rect x="15" y="13" width="4" height="1" fill="#BEF264" />
        </g>
      )}

      {id === 'FULL_RECOVERY' && (
        <g>
          {/* Radiant Cyan Driver Overdrive */}
          <rect x="5" y="10" width="14" height="4" fill="#64748B" />
          <rect x="8" y="8" width="8" height="8" fill="#0D9488" />
          <rect x="9" y="9" width="6" height="6" fill="#2DD4BF" />
          <rect x="11" y="10" width="2" height="4" fill="#FFFFFF" />
          <rect x="10" y="11" width="4" height="2" fill="#FFFFFF" />
          <rect x="7" y="6" width="10" height="1" fill="#5EEAD4" />
          <rect x="7" y="17" width="10" height="1" fill="#5EEAD4" />
        </g>
      )}

      {/* ==================== 4. SHIELD / BARRIER ==================== */}
      {id === 'RIDER_SHIELD' && (
        <g>
          {/* Rider Visor Shield Crest */}
          <rect x="7" y="6" width="10" height="9" fill="#94A3B8" />
          <rect x="8" y="7" width="8" height="7" fill="#334155" />
          <rect x="9" y="15" width="6" height="2" fill="#64748B" />
          <rect x="11" y="17" width="2" height="2" fill="#94A3B8" />
          {/* Visor eyes */}
          <rect x="9" y="9" width="2" height="3" fill="#EF4444" />
          <rect x="13" y="9" width="2" height="3" fill="#EF4444" />
          <rect x="11" y="7" width="2" height="6" fill="#38BDF8" />
        </g>
      )}

      {id === 'ENERGY_BARRIER' && (
        <g>
          {/* Cyan Hexagonal Dome Silhouette */}
          <rect x="8" y="5" width="8" height="1" fill="#22D3EE" />
          <rect x="6" y="7" width="1" height="10" fill="#22D3EE" />
          <rect x="17" y="7" width="1" height="10" fill="#22D3EE" />
          <rect x="8" y="18" width="8" height="1" fill="#22D3EE" />
          <rect x="7" y="6" width="10" height="12" fill="#0EA5E9" fillOpacity="0.35" />
          <rect x="10" y="8" width="4" height="3" fill="#BAE6FD" />
          <rect x="9" y="11" width="6" height="6" fill="#38BDF8" />
        </g>
      )}

      {id === 'RIDER_AEGIS' && (
        <g>
          {/* Golden Winged Shield */}
          <rect x="5" y="7" width="3" height="5" fill="#FDE047" />
          <rect x="16" y="7" width="3" height="5" fill="#FDE047" />
          <rect x="8" y="6" width="8" height="9" fill="#F59E0B" />
          <rect x="9" y="7" width="6" height="7" fill="#FACC15" />
          <rect x="10" y="15" width="4" height="3" fill="#D97706" />
          <rect x="11" y="8" width="2" height="5" fill="#FFFFFF" />
        </g>
      )}

      {id === 'CYBER_BUBBLE' && (
        <g>
          {/* Cyan Bubble around Driver */}
          <rect x="7" y="6" width="10" height="1" fill="#7DD3FC" />
          <rect x="6" y="8" width="1" height="8" fill="#7DD3FC" />
          <rect x="17" y="8" width="1" height="8" fill="#7DD3FC" />
          <rect x="7" y="17" width="10" height="1" fill="#7DD3FC" />
          <rect x="8" y="8" width="2" height="2" fill="#FFFFFF" />
          <rect x="8" y="11" width="8" height="3" fill="#0284C7" />
          <rect x="10" y="10" width="4" height="5" fill="#38BDF8" />
        </g>
      )}

      {id === 'GAUGE_GUARD' && (
        <g>
          {/* Shield Blocking Spark + Gauge */}
          <rect x="6" y="7" width="7" height="8" fill="#64748B" />
          <rect x="7" y="8" width="5" height="6" fill="#38BDF8" />
          <rect x="8" y="15" width="3" height="2" fill="#94A3B8" />
          {/* Impact flare */}
          <rect x="12" y="9" width="3" height="2" fill="#FACC15" />
          <rect x="14" y="7" width="2" height="2" fill="#F97316" />
          <rect x="14" y="12" width="2" height="2" fill="#F97316" />
          {/* Gauge bar */}
          <rect x="16" y="7" width="2" height="10" fill="#1E293B" />
          <rect x="16" y="10" width="2" height="7" fill="#FB923C" />
        </g>
      )}

      {/* ==================== 5. CLEANSE / IMMUNITY ==================== */}
      {id === 'PURIFY_RESET' && (
        <g>
          {/* Starburst Dispel */}
          <rect x="11" y="5" width="2" height="14" fill="#FDE047" />
          <rect x="5" y="11" width="14" height="2" fill="#FDE047" />
          <rect x="8" y="8" width="8" height="8" fill="#A855F7" />
          <rect x="10" y="10" width="4" height="4" fill="#FFFFFF" />
          <rect x="7" y="7" width="2" height="2" fill="#FEF08A" />
          <rect x="15" y="15" width="2" height="2" fill="#FEF08A" />
        </g>
      )}

      {id === 'DEBUFF_IMMUNITY' && (
        <g>
          {/* Golden Padlock + Blocked X */}
          <rect x="8" y="6" width="6" height="4" fill="#94A3B8" />
          <rect x="9" y="7" width="4" height="3" fill="#0F172A" />
          <rect x="6" y="10" width="10" height="7" fill="#F59E0B" />
          <rect x="7" y="11" width="8" height="5" fill="#FACC15" />
          <rect x="10" y="12" width="2" height="3" fill="#78350F" />
          {/* Red blocked badge */}
          <rect x="14" y="13" width="5" height="5" fill="#DC2626" />
          <rect x="15" y="14" width="1" height="1" fill="#FFFFFF" />
          <rect x="17" y="14" width="1" height="1" fill="#FFFFFF" />
          <rect x="16" y="15" width="1" height="1" fill="#FFFFFF" />
          <rect x="15" y="16" width="1" height="1" fill="#FFFFFF" />
          <rect x="17" y="16" width="1" height="1" fill="#FFFFFF" />
        </g>
      )}

      {id === 'CURE_STATUS' && (
        <g>
          {/* Antidote Vial + Broken Chain */}
          <rect x="6" y="14" width="3" height="3" fill="#64748B" />
          <rect x="15" y="7" width="3" height="3" fill="#64748B" />
          <rect x="10" y="6" width="4" height="2" fill="#CBD5E1" />
          <rect x="9" y="8" width="6" height="9" fill="#16A34A" />
          <rect x="10" y="10" width="4" height="6" fill="#4ADE80" />
          <rect x="11" y="11" width="2" height="2" fill="#DCFCE7" />
        </g>
      )}

      {id === 'ANTI_HACK' && (
        <g>
          {/* Violet Shield + Slashed Eye */}
          <rect x="7" y="6" width="10" height="9" fill="#7E22CE" />
          <rect x="8" y="7" width="8" height="7" fill="#A855F7" />
          <rect x="10" y="15" width="4" height="3" fill="#6B21A8" />
          <rect x="9" y="10" width="6" height="2" fill="#FEF08A" />
          <rect x="11" y="10" width="2" height="2" fill="#0F172A" />
          <rect x="8" y="13" width="8" height="1" fill="#FACC15" />
        </g>
      )}

      {id === 'SYSTEM_RESTORE' && (
        <g>
          {/* Winged Medical Cross */}
          <rect x="5" y="9" width="3" height="4" fill="#BAE6FD" />
          <rect x="16" y="9" width="3" height="4" fill="#BAE6FD" />
          <rect x="10" y="6" width="4" height="12" fill="#22D3EE" />
          <rect x="7" y="9" width="10" height="4" fill="#22D3EE" />
          <rect x="11" y="7" width="2" height="10" fill="#ECFEFF" />
          <rect x="8" y="10" width="8" height="2" fill="#ECFEFF" />
        </g>
      )}

      {/* ==================== 6. PASSIVE BUFF ==================== */}
      {id === 'FINAL_FORM_REVIVE' && (
        <g>
          {/* Golden Phoenix + Infinity */}
          <rect x="6" y="7" width="4" height="5" fill="#F97316" />
          <rect x="14" y="7" width="4" height="5" fill="#F97316" />
          <rect x="10" y="6" width="4" height="9" fill="#FACC15" />
          <rect x="11" y="5" width="2" height="2" fill="#FEF08A" />
          {/* Infinity */}
          <rect x="7" y="16" width="4" height="2" fill="#FEF08A" />
          <rect x="13" y="16" width="4" height="2" fill="#FEF08A" />
          <rect x="11" y="16" width="2" height="2" fill="#F59E0B" />
        </g>
      )}

      {id === 'RIDER_COUNTER' && (
        <g>
          {/* Blade + Counter Return Arc */}
          <rect x="6" y="14" width="3" height="3" fill="#B45309" />
          <rect x="8" y="12" width="3" height="3" fill="#E2E8F0" />
          <rect x="10" y="10" width="3" height="3" fill="#F8FAFC" />
          <rect x="12" y="8" width="4" height="3" fill="#FFFFFF" />
          {/* Curved return arrow */}
          <rect x="7" y="6" width="7" height="2" fill="#F97316" />
          <rect x="14" y="12" width="3" height="4" fill="#FACC15" />
          <rect x="12" y="15" width="4" height="2" fill="#F97316" />
        </g>
      )}

      {id === 'TACTICAL_MASTERY' && (
        <g>
          {/* Rider Helmet + Radar Rings */}
          <rect x="8" y="7" width="8" height="9" fill="#06B6D4" />
          <rect x="9" y="8" width="6" height="7" fill="#334155" />
          <rect x="9" y="10" width="2" height="2" fill="#EF4444" />
          <rect x="13" y="10" width="2" height="2" fill="#EF4444" />
          <rect x="5" y="11" width="2" height="2" fill="#22D3EE" />
          <rect x="17" y="11" width="2" height="2" fill="#22D3EE" />
          <rect x="11" y="5" width="2" height="2" fill="#22D3EE" />
        </g>
      )}

      {id === 'RIDER_LUCK' && (
        <g>
          {/* Golden Coin + Clover */}
          <rect x="7" y="6" width="10" height="12" fill="#D97706" />
          <rect x="6" y="8" width="12" height="8" fill="#FACC15" />
          <rect x="8" y="7" width="8" height="10" fill="#FDE047" />
          {/* 4-leaf clover */}
          <rect x="10" y="9" width="2" height="2" fill="#16A34A" />
          <rect x="12" y="9" width="2" height="2" fill="#22C55E" />
          <rect x="10" y="11" width="2" height="2" fill="#22C55E" />
          <rect x="12" y="11" width="2" height="2" fill="#16A34A" />
          <rect x="11" y="13" width="2" height="3" fill="#15803D" />
        </g>
      )}

      {id === 'IRON_BODY' && (
        <g>
          {/* Armored Green-Steel Torso */}
          <rect x="7" y="6" width="10" height="10" fill="#64748B" />
          <rect x="8" y="7" width="8" height="8" fill="#16A34A" />
          <rect x="9" y="8" width="6" height="5" fill="#4ADE80" />
          <rect x="10" y="16" width="4" height="2" fill="#94A3B8" />
          <rect x="11" y="9" width="2" height="3" fill="#FFFFFF" />
        </g>
      )}

      {/* Subtle top-left gloss pixel */}
      <rect x="4" y="4" width="2" height="1" fill={secondary} fillOpacity="0.45" />
    </svg>
  );
};

export interface ActiveBuffBadgeData {
  id: BuffIconId;
  valueText?: string;
  turnsText?: string;
  compactCount?: string;
  sourceLabel?: string;
}

interface BattleBuffStripProps {
  buffs: ActiveBuffBadgeData[];
  maxVisible?: number;
  onInspect?: (buffId?: BuffIconId) => void;
}

/**
 * HSR-style compact single-row buff icon strip placed inside the bottom Hero Status Card.
 * Clicking opens the detailed Buff & Status Inspector modal.
 */
export const BattleBuffStrip: React.FC<BattleBuffStripProps> = ({
  buffs,
  maxVisible = 6,
  onInspect,
}) => {
  if (buffs.length === 0) return null;

  const visible = buffs.slice(0, maxVisible);
  const overflowCount = Math.max(0, buffs.length - maxVisible);

  return (
    <div className="battle-buff-strip flex items-center gap-0.5 overflow-hidden pt-0.5">
      {visible.map((b, idx) => {
        const def = BUFF_MAP[b.id];
        return (
          <button
            key={`${b.id}-${b.sourceLabel || idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect?.(b.id);
            }}
            title={`${def.riderName} (${def.thLabel}) · ${b.valueText || def.combatEffect}`}
            className="relative shrink-0 inline-flex items-center justify-center p-0 border border-slate-500/70 hover:border-amber-300 bg-[#070B14] cursor-pointer transition-colors"
          >
            <BuffIcon id={b.id} size={17} />
            {b.compactCount && (
              <span className="absolute -bottom-0.5 -right-0.5 px-0.5 bg-[#070B14]/95 text-[8px] font-mono font-black text-amber-200 leading-none tabular-nums">
                {b.compactCount}
              </span>
            )}
          </button>
        );
      })}
      {(overflowCount > 0 || onInspect) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInspect?.();
          }}
          title="ดูรายละเอียดบัฟและสถานะทั้งหมด"
          className="battle-buff-more-btn shrink-0 h-[19px] px-1 bg-[#141C30] hover:bg-[#1E2945] border border-cyan-500/45 text-[9px] font-mono font-bold text-cyan-200 inline-flex items-center justify-center cursor-pointer transition-colors tabular-nums"
        >
          {overflowCount > 0 ? `+${overflowCount}` : '›'}
        </button>
      )}
    </div>
  );
};

export interface HeroBuffInspectorTarget {
  name: string;
  role?: string;
  element?: string;
  level?: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  energy: number;
  atk: number;
  def: number;
  spd: number;
  defDebuffPercent?: number;
  defDebuffTurns?: number;
  buffs: ActiveBuffBadgeData[];
  focusBuffId?: BuffIconId;
}

interface HeroBuffDetailModalProps {
  target: HeroBuffInspectorTarget | null;
  onClose: () => void;
}

export const HeroBuffDetailModal: React.FC<HeroBuffDetailModalProps> = ({ target, onClose }) => {
  const [selectedId, setSelectedId] = useState<BuffIconId | null>(target?.focusBuffId || null);

  if (!target) return null;

  const hpPct = Math.max(0, Math.round((target.hp / Math.max(1, target.maxHp)) * 100));
  const highlightedId = selectedId && target.buffs.some((b) => b.id === selectedId) ? selectedId : target.buffs[0]?.id;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90%] bg-[#0B101E] border-2 border-[#D9B675] shadow-[0_24px_60px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#11172A] border-b border-[#D9B675]/40 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-cyan-300 uppercase flex items-center gap-1.5">
              <span>COMBAT STATUS &amp; BUFF DETAILS ·</span>
              {isRiderRole(target.role) && <RoleIcon role={target.role} size={13} glow={false} />}
              <span>{target.role || 'RIDER'}</span>
              {target.element && (
                <span className="inline-flex items-center gap-1">
                  · <ElementIcon element={target.element} size={13} /> {target.element}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-white truncate">{target.name}</h3>
              {target.level && (
                <span className="text-xs font-mono text-amber-300">LV.{target.level}</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-3 py-1 bg-[#1A223B] hover:bg-[#273257] border border-white/20 text-xs font-mono font-bold text-white cursor-pointer"
          >
            ปิด
          </button>
        </div>

        {/* Unit Live Gauges & Base Stats */}
        <div className="px-4 py-2.5 bg-[#090D18] border-b border-white/10 space-y-2">
          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
            <div className="bg-[#11172A] border border-white/10 px-2.5 py-1.5">
              <div className="text-[9px] text-slate-400">HP ({hpPct}%)</div>
              <div className="text-emerald-300 font-bold">
                {target.hp.toLocaleString()} / {target.maxHp.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#11172A] border border-white/10 px-2.5 py-1.5">
              <div className="text-[9px] text-slate-400">SHIELD BARRIER</div>
              <div className="text-sky-300 font-bold">
                {target.shieldHp > 0 ? `${target.shieldHp.toLocaleString()} HP` : '—'}
              </div>
            </div>
            <div className="bg-[#11172A] border border-white/10 px-2.5 py-1.5">
              <div className="text-[9px] text-slate-400">ENERGY</div>
              <div className="text-amber-300 font-bold">
                {target.energy} / 100
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300 tabular-nums">
            <span>ATK <strong className="text-white">{target.atk.toLocaleString()}</strong></span>
            <span>DEF <strong className="text-white">{target.def.toLocaleString()}</strong></span>
            <span>SPD <strong className="text-white">{target.spd.toLocaleString()}</strong></span>
            {(target.defDebuffTurns || 0) > 0 && (
              <span className="text-rose-300 font-bold">DEF DOWN -{target.defDebuffPercent}% ({target.defDebuffTurns}T)</span>
            )}
          </div>
        </div>

        {/* Buff List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>ACTIVE BUFFS, AURAS &amp; PASSIVES ({target.buffs.length})</span>
            <span>แตะที่รายการเพื่อดูสูตรการทำงาน</span>
          </div>

          {target.buffs.length === 0 ? (
            <div className="p-4 bg-[#111629] border border-white/10 text-xs text-slate-400 text-center">
              ยังไม่มีบัฟที่ทำงานอยู่บนตัวละครนี้
            </div>
          ) : (
            target.buffs.map((b, idx) => {
              const def = BUFF_MAP[b.id];
              const cat = BUFF_CATEGORY_MAP[def.category];
              const isFocus = highlightedId === b.id;
              return (
                <button
                  key={`${b.id}-${b.sourceLabel || idx}`}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left p-2.5 border transition-colors cursor-pointer flex items-start gap-3 ${
                    isFocus
                      ? 'bg-[#161F38] border-amber-300/75'
                      : 'bg-[#101526] border-white/10 hover:border-cyan-400/50'
                  }`}
                >
                  <BuffIcon id={b.id} size={38} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-white truncate">{def.riderName}</span>
                        <span className="text-[11px] text-amber-200 font-semibold truncate">({def.thLabel})</span>
                      </div>
                      <span className={`text-[10px] font-mono font-bold shrink-0 ${cat.textClass}`}>
                        {cat.titleEn} · {b.turnsText || 'ACTIVE'}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-cyan-300 tabular-nums">
                      {b.valueText || def.combatEffect}
                    </div>

                    <p className="text-[11px] text-slate-300 leading-snug">
                      {def.mechanicDesc}
                    </p>
                    {isFocus && (
                      <div className="pt-1 text-[10px] font-mono text-slate-400">
                        {cat.triggerRule} · {cat.stackRule}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export function getCategoryAccentText(cat: BuffCategoryId): string {
  return BUFF_CATEGORY_MAP[cat].textClass;
}

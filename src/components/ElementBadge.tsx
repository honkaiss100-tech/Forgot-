import React from 'react';
import { ElementType } from '../types/game';
import { ELEMENT_META, normalizeElement } from '../utils/elementSystem';

interface ElementIconProps {
  element: ElementType | string;
  size?: number;
  className?: string;
  glow?: boolean;
  title?: string;
}

export const ElementIcon: React.FC<ElementIconProps> = ({
  element,
  size = 18,
  className = '',
  glow = false,
  title,
}) => {
  const safeEl = normalizeElement(element);
  const meta = ELEMENT_META[safeEl];
  return (
    <img
      src={meta.iconSrc}
      alt={`${meta.labelEn} (${meta.labelTh})`}
      title={title ?? `${meta.labelEn} / ${meta.labelTh} — ${meta.descTh}`}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`ui-badge-icon inline-block shrink-0 object-contain select-none ${glow ? meta.glowClass : ''} ${className}`}
    />
  );
};

interface ElementBadgeProps {
  element: ElementType | string;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  showThai?: boolean;
  className?: string;
}

export const ElementBadge: React.FC<ElementBadgeProps> = ({
  element,
  size = 'sm',
  showLabel = true,
  showThai = false,
  className = '',
}) => {
  const safeEl = normalizeElement(element);
  const meta = ELEMENT_META[safeEl];
  const iconSize = size === 'xs' ? 14 : size === 'sm' ? 17 : 22;
  const padClass =
    size === 'xs'
      ? 'px-1 py-[1px] text-[9px] gap-1'
      : size === 'sm'
        ? 'px-1.5 py-0.5 text-[10px] gap-1'
        : 'px-2 py-1 text-[11px] gap-1.5';

  return (
    <span
      title={`${meta.labelEn} / ${meta.labelTh} — ${meta.descTh}`}
      className={`inline-flex items-center font-mono font-bold border uppercase tracking-wide whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.borderClass} ${meta.textClass} ${padClass} ${className}`}
    >
      <ElementIcon element={safeEl} size={iconSize} glow={false} />
      {showLabel && (
        <span>
          {meta.labelEn}
          {showThai ? ` · ${meta.shortTh}` : ''}
        </span>
      )}
    </span>
  );
};

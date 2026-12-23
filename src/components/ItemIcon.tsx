import React from 'react';

export type ItemIconId =
  | 'gold'
  | 'gem'
  | 'gemCluster'
  | 'exp'
  | 'commanderExp'
  | 'dimensionCoin'
  | 'raidCoin'
  | 'towerMedal'
  | 'arenaPoint'
  | 'researchData'
  | 'baseEnergy'
  | 'energyCapsule'
  | 'coreCrystal'
  | 'skillModule'
  | 'gearAlloy'
  | 'formCatalyst'
  | 'chessPoints'
  | 'summonTicket'
  | 'relic';

export interface ItemMeta {
  id: ItemIconId;
  label: string;
  shortLabel: string;
  iconSrc: string;
  textClass: string;
  descTh: string;
}

export const ITEM_META: Record<ItemIconId, ItemMeta> = {
  gold: {
    id: 'gold',
    label: 'Gold Coin',
    shortLabel: 'Gold',
    iconSrc: '/assets/items/gold_coin.png',
    textClass: 'text-amber-300',
    descTh: 'เหรียญทองสำหรับอัปเลเวล ไรเดอร์ และฐานบัญชาการ',
  },
  gem: {
    id: 'gem',
    label: 'Rider Gem',
    shortLabel: 'Gem',
    iconSrc: '/assets/items/rider_gem.png',
    textClass: 'text-cyan-300',
    descTh: 'เพชรไรเดอร์สำหรับอัญเชิญและแลกแคปซูลพลังงาน',
  },
  gemCluster: {
    id: 'gemCluster',
    label: 'Gem Cluster',
    shortLabel: 'Gems',
    iconSrc: '/assets/items/rider_gem_cluster.png',
    textClass: 'text-sky-300',
    descTh: 'กลุ่มเพชรไรเดอร์รางวัลใหญ่',
  },
  exp: {
    id: 'exp',
    label: 'Hero EXP',
    shortLabel: 'EXP',
    iconSrc: '/assets/items/hero_exp.png',
    textClass: 'text-sky-300',
    descTh: 'ค่าประสบการณ์สำหรับอัปเลเวลตัวละครไรเดอร์',
  },
  commanderExp: {
    id: 'commanderExp',
    label: 'Commander EXP',
    shortLabel: 'Rank EXP',
    iconSrc: '/assets/items/commander_exp.png',
    textClass: 'text-amber-300',
    descTh: 'ค่าประสบการณ์แรงก์ไรเดอร์เพื่อปลดล็อกโหมดใหม่',
  },
  dimensionCoin: {
    id: 'dimensionCoin',
    label: 'Dimension Coin',
    shortLabel: 'Dim Coin',
    iconSrc: '/assets/items/dimension_coin.png',
    textClass: 'text-violet-300',
    descTh: 'เหรียญมิติจาก Rider Dimension ใช้แลกร้านค้ามิติ',
  },
  raidCoin: {
    id: 'raidCoin',
    label: 'Raid Coin',
    shortLabel: 'Raid Coin',
    iconSrc: '/assets/items/raid_coin.png',
    textClass: 'text-rose-300',
    descTh: 'เหรียญศึกบอสจาก Rider Raid ใช้แลกอุปกรณ์และวัสดุ',
  },
  towerMedal: {
    id: 'towerMedal',
    label: 'Tower Medal',
    shortLabel: 'Medal',
    iconSrc: '/assets/items/tower_medal.png',
    textClass: 'text-amber-300',
    descTh: 'เหรียญตราหอคอยจาก Rider Tower ใช้แลก Form Catalyst',
  },
  arenaPoint: {
    id: 'arenaPoint',
    label: 'Arena Point',
    shortLabel: 'Arena Pt',
    iconSrc: '/assets/items/arena_point.png',
    textClass: 'text-orange-300',
    descTh: 'แต้มประลองจาก Rider Arena ใช้แลกของรางวัลซีซัน',
  },
  researchData: {
    id: 'researchData',
    label: 'Research Data',
    shortLabel: 'Research',
    iconSrc: '/assets/items/research_data.png',
    textClass: 'text-emerald-300',
    descTh: 'ข้อมูลวิจัยจาก Rider Base ใช้อัปเกรดเทคโนโลยีถาวร',
  },
  baseEnergy: {
    id: 'baseEnergy',
    label: 'Base Energy',
    shortLabel: 'Energy',
    iconSrc: '/assets/items/base_energy.png',
    textClass: 'text-cyan-300',
    descTh: 'พลังงานฐานบัญชาการสำหรับคราฟต์เกียร์และภารกิจส่งออก',
  },
  energyCapsule: {
    id: 'energyCapsule',
    label: 'Rider Energy Cell',
    shortLabel: 'Energy Cell',
    iconSrc: '/assets/items/rider_energy_capsule.png',
    textClass: 'text-emerald-300',
    descTh: 'เซลล์พลังงานไรเดอร์สำหรับออกลาดตระเวน',
  },
  coreCrystal: {
    id: 'coreCrystal',
    label: 'Core Crystal',
    shortLabel: 'Core',
    iconSrc: '/assets/items/core_crystal.png',
    textClass: 'text-sky-300',
    descTh: 'คริสตัลแกนกลางสำหรับปลุกพลังและอัปเกรดไรเดอร์',
  },
  skillModule: {
    id: 'skillModule',
    label: 'Skill Module',
    shortLabel: 'Skill',
    iconSrc: '/assets/items/skill_module.png',
    textClass: 'text-amber-300',
    descTh: 'โมดูลสกิลสำหรับอัปเลเวลสกิลไรเดอร์',
  },
  gearAlloy: {
    id: 'gearAlloy',
    label: 'Gear Alloy',
    shortLabel: 'Alloy',
    iconSrc: '/assets/items/gear_alloy.png',
    textClass: 'text-teal-300',
    descTh: 'โลหะผสมสำหรับอัปเกรดอาคารและคราฟต์อุปกรณ์',
  },
  formCatalyst: {
    id: 'formCatalyst',
    label: 'Form Catalyst',
    shortLabel: 'Catalyst',
    iconSrc: '/assets/items/form_catalyst.png',
    textClass: 'text-fuchsia-300',
    descTh: 'ตัวเร่งการแปลงร่างสำหรับปลดล็อก Final Form',
  },
  chessPoints: {
    id: 'chessPoints',
    label: 'Chess Points',
    shortLabel: 'Chess Pt',
    iconSrc: '/assets/items/chess_points.png',
    textClass: 'text-yellow-300',
    descTh: 'แต้มสะสมจากโหมด Rider Chess',
  },
  summonTicket: {
    id: 'summonTicket',
    label: 'Summon Ticket',
    shortLabel: 'Ticket',
    iconSrc: '/assets/items/summon_ticket.png',
    textClass: 'text-rose-300',
    descTh: 'ตั๋วอัญเชิญพิเศษสำหรับกิจกรรม Mythic',
  },
  relic: {
    id: 'relic',
    label: 'Rider Gear',
    shortLabel: 'Gear',
    iconSrc: '/assets/items/relic_crate.png',
    textClass: 'text-indigo-300',
    descTh: 'กล่องอุปกรณ์ไรเดอร์ระดับ R–UR',
  },
};

interface ItemIconProps {
  id: ItemIconId;
  size?: number;
  className?: string;
  alt?: string;
  title?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  id,
  size = 18,
  className = '',
  alt,
  title,
}) => {
  const meta = ITEM_META[id];
  return (
    <img
      src={meta.iconSrc}
      alt={alt ?? meta.label}
      title={title ?? `${meta.label} — ${meta.descTh}`}
      width={size}
      height={size}
      draggable={false}
      referrerPolicy="no-referrer"
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
    />
  );
};

interface ItemAmountProps {
  id: ItemIconId;
  amount: number | string;
  prefix?: string;
  label?: string;
  showLabel?: boolean;
  short?: boolean;
  size?: number;
  className?: string;
  valueClassName?: string;
}

export const ItemAmount: React.FC<ItemAmountProps> = ({
  id,
  amount,
  prefix = '',
  label,
  showLabel = false,
  short = true,
  size = 16,
  className = '',
  valueClassName = '',
}) => {
  const meta = ITEM_META[id];
  const displayAmount = typeof amount === 'number' ? amount.toLocaleString() : amount;
  return (
    <span
      title={`${meta.label} — ${meta.descTh}`}
      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums ${className}`}
    >
      <ItemIcon id={id} size={size} />
      {showLabel && (
        <span className="text-slate-400 text-[10px]">
          {label ?? (short ? meta.shortLabel : meta.label)}
        </span>
      )}
      <span className={`font-semibold ${valueClassName || meta.textClass}`}>
        {prefix}
        {displayAmount}
      </span>
    </span>
  );
};

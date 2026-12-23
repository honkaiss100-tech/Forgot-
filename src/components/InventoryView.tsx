import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpCircle,
  Backpack,
  Check,
  Coins,
  Crosshair,
  Footprints,
  Gem,
  Hammer,
  Hand,
  HardHat,
  Heart,
  Layers,
  LayoutGrid,
  Lock,
  Package,
  Recycle,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP, CHARACTERS } from '../data/characters';
import { isCharLocked, isRelicSetLocked } from '../data/contentLocks';
import {
  formatRelicStatValue,
  getRelicMainStatPool,
  getRelicMultiUpgradeCost,
  getRelicNextMilestoneLevel,
  getRelicSalvageRewards,
  getRelicUpgradeCost,
  getSignatureRiderLabel,
  normalizeRelicItem,
  OBTAINABLE_RELIC_SETS,
  RELIC_SETS,
  RELIC_SET_MAP,
  RELIC_SLOT_META,
  RELIC_STAT_LABELS,
  scoreRelicItem,
} from '../data/relics';
import { RIDER_RELIC_VISUALS } from '../data/relicPixelArt';
import {
  EquipSlot,
  EquipmentItem,
  PlayerSaveState,
  Rarity,
  RelicSetId,
  RelicStatKey,
} from '../types/game';
import { RARITY_COLORS } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';
import { ItemIcon, ItemIconId } from './ItemIcon';
import { PixelSprite } from './PixelSprite';
import { RelicIcon } from './RelicIcon';

interface InventoryViewProps {
  save: PlayerSaveState;
  onEquipItem: (itemUid: string, charId: string | null) => void;
  onUpgradeRelic?: (itemUid: string) => void;
  onUpgradeRelicTo?: (itemUid: string, targetLevel: number) => void;
  onDismantleItem: (itemUid: string) => void;
  onToggleRelicLock?: (itemUid: string) => void;
  onToggleRelicTrash?: (itemUid: string) => void;
  onBatchSalvageRelics?: (mode: 'TRASH' | 'R' | 'R_SR') => void;
  onSynthesizeRelic?: (opts: {
    setId: RelicSetId;
    slot: EquipSlot;
    rarity: 'SSR' | 'UR';
    useResin: boolean;
    mainStatKey?: RelicStatKey;
  }) => EquipmentItem | null;
  onCraftResin?: () => void;
}

type RailSection = 'GEAR' | 'FORGE' | 'MATERIALS' | 'SHARDS' | 'CODEX';
type GearSlotFilter = 'ALL' | EquipSlot;
type StatusFilter = 'ALL' | 'LOCKED' | 'TRASH' | 'UNLOCKED';
type EquipFilter = 'ALL' | 'EQUIPPED' | 'UNEQUIPPED';
type RarityFilter = 'ALL' | Rarity;
type SortMode = 'RARITY' | 'LEVEL' | 'SCORE';

const INVENTORY_CAP = 3000;
const GRID_PAGE_SIZE = 120;

const RARITY_ORDER: Record<Rarity, number> = {
  SECRET: 5,
  UR: 4,
  SSR: 3,
  SR: 2,
  R: 1,
};

const RARITY_STARS: Record<Rarity, number> = {
  SECRET: 5,
  UR: 5,
  SSR: 4,
  SR: 3,
  R: 2,
};

// EXISTING RARITY FRAMES — PRESERVED VERBATIM
const HSR_TILE_GRADIENT: Record<Rarity, string> = {
  SECRET: 'bg-gradient-to-b from-[#6F316E] via-[#4D2958] to-[#261830]',
  UR: 'bg-gradient-to-b from-[#8A4738] via-[#6B392E] to-[#3B211E]',
  SSR: 'bg-gradient-to-b from-[#94703A] via-[#715329] to-[#3C2C18]',
  SR: 'bg-gradient-to-b from-[#594082] via-[#423062] to-[#251B38]',
  R: 'bg-gradient-to-b from-[#334F78] via-[#273D5E] to-[#172438]',
};

// EXISTING RARITY BANNERS — PRESERVED VERBATIM
const HSR_BANNER_STYLE: Record<Rarity, string> = {
  SECRET: 'bg-gradient-to-r from-[#5C2B63] via-[#7C3A5A] to-[#4E2F54]',
  UR: 'bg-gradient-to-r from-[#7F4639] via-[#A36544] to-[#6E3D31]',
  SSR: 'bg-gradient-to-r from-[#876533] via-[#B48A49] to-[#6B4E26]',
  SR: 'bg-gradient-to-r from-[#4E3970] via-[#6E509E] to-[#3B2B57]',
  R: 'bg-gradient-to-r from-[#2D4566] via-[#416494] to-[#223550]',
};

const HSR_SLOT_ICON_MAP: Record<EquipSlot, React.ComponentType<{ className?: string }>> = {
  helm: HardHat,
  weapon: Hand,
  armor: Shield,
  relic: Footprints,
};

function StatMiniIcon({ statKey, className = 'w-3.5 h-3.5' }: { statKey: RelicStatKey; className?: string }) {
  if (statKey === 'HP' || statKey === 'HP_PCT') return <Heart className={className} />;
  if (statKey === 'ATK' || statKey === 'ATK_PCT') return <Swords className={className} />;
  if (statKey === 'DEF' || statKey === 'DEF_PCT') return <Shield className={className} />;
  if (statKey === 'SPD') return <Zap className={className} />;
  if (statKey === 'CRIT_RATE' || statKey === 'CRIT_DMG') return <Crosshair className={className} />;
  return <Sparkles className={className} />;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  save,
  onEquipItem,
  onUpgradeRelic,
  onUpgradeRelicTo,
  onDismantleItem,
  onToggleRelicLock,
  onToggleRelicTrash,
  onBatchSalvageRelics,
  onSynthesizeRelic,
  onCraftResin,
}) => {
  const [activeRail, setActiveRail] = useState<RailSection>('GEAR');
  const [slotFilter, setSlotFilter] = useState<GearSlotFilter>('ALL');
  const [setFilter, setSetFilter] = useState<'ALL' | RelicSetId>('ALL');
  const [mainStatFilter, setMainStatFilter] = useState<'ALL' | RelicStatKey>('ALL');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('ALL');
  const [equipFilter, setEquipFilter] = useState<EquipFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('RARITY');
  const [sortDesc, setSortDesc] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showSalvageModal, setShowSalvageModal] = useState(false);
  const [confirmSingleSalvageUid, setConfirmSingleSalvageUid] = useState<string | null>(null);
  const [inspectorMode, setInspectorMode] = useState<'OVERVIEW' | 'ENHANCE' | 'EQUIP'>('OVERVIEW');
  const [visibleCount, setVisibleCount] = useState(GRID_PAGE_SIZE);

  // Small-mobile landscape drawer support (<640px wide, e.g., 568x320)
  const [isDrawerViewport, setIsDrawerViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      const compact = window.innerWidth < 640;
      setIsDrawerViewport(compact);
      if (!compact) setDrawerOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [selectedUid, setSelectedUid] = useState<string | null>(save.inventory[0]?.uid || null);
  const [selectedCodexSetId, setSelectedCodexSetId] = useState<RelicSetId>('kuuga-arcle');

  // Belt Forge state (Rider Gear Crafting)
  const [forgeSetId, setForgeSetId] = useState<RelicSetId>('kuuga-arcle');
  const [forgeSlot, setForgeSlot] = useState<EquipSlot>('weapon');
  const [forgeRarity, setForgeRarity] = useState<'SSR' | 'UR'>('SSR');
  const [useDriverCore, setUseDriverCore] = useState(false);
  const [forgeMainStat, setForgeMainStat] = useState<RelicStatKey>('ATK');
  const [lastCrafted, setLastCrafted] = useState<EquipmentItem | null>(null);
  const [bagNotice, setBagNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setBagNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setBagNotice(null), 3200);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const unlockedHeroes = useMemo(
    () => CHARACTERS.filter((c) => save.heroes[c.id]?.unlocked && !isCharLocked(c.id)),
    [save.heroes]
  );

  const heiseiRelicSets = useMemo(
    () => RELIC_SETS.filter((s) => typeof s.codexNumber === 'number'),
    []
  );

  const riderScrap = save.materials.relicRemains || 0;
  const driverCore = save.materials.selfModelingResin || 0;
  const formCatalyst = save.materials.formCatalyst || 0;

  const activeFilterCount =
    (setFilter !== 'ALL' ? 1 : 0) +
    (mainStatFilter !== 'ALL' ? 1 : 0) +
    (rarityFilter !== 'ALL' ? 1 : 0) +
    (equipFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0);

  // Reset pagination when filters/sort change
  useEffect(() => {
    setVisibleCount(GRID_PAGE_SIZE);
  }, [slotFilter, setFilter, mainStatFilter, rarityFilter, equipFilter, statusFilter, sortMode, sortDesc]);

  const filteredItems = useMemo(() => {
    const matched = save.inventory.filter((raw) => {
      const norm = normalizeRelicItem(raw);
      if (slotFilter !== 'ALL' && norm.slot !== slotFilter) return false;
      if (setFilter !== 'ALL' && norm.setId !== setFilter) return false;
      if (mainStatFilter !== 'ALL' && norm.mainStat?.key !== mainStatFilter) return false;
      if (rarityFilter !== 'ALL' && norm.rarity !== rarityFilter) return false;
      if (equipFilter === 'EQUIPPED' && !norm.equippedToCharId) return false;
      if (equipFilter === 'UNEQUIPPED' && Boolean(norm.equippedToCharId)) return false;
      if (statusFilter === 'LOCKED' && !norm.isLocked) return false;
      if (statusFilter === 'TRASH' && !norm.isTrash) return false;
      if (statusFilter === 'UNLOCKED' && (norm.isLocked || norm.isTrash)) return false;
      return true;
    });

    const dir = sortDesc ? 1 : -1;
    return [...matched].sort((a, b) => {
      const na = normalizeRelicItem(a);
      const nb = normalizeRelicItem(b);
      if (sortMode === 'LEVEL') {
        const diff = (nb.level ?? 0) - (na.level ?? 0);
        if (diff !== 0) return diff * dir;
        return (RARITY_ORDER[nb.rarity] - RARITY_ORDER[na.rarity]) * dir;
      }
      if (sortMode === 'SCORE') {
        const sDiff = scoreRelicItem(nb, 'DPS') - scoreRelicItem(na, 'DPS');
        if (sDiff !== 0) return sDiff * dir;
      }
      const rDiff = RARITY_ORDER[nb.rarity] - RARITY_ORDER[na.rarity];
      if (rDiff !== 0) return rDiff * dir;
      return ((nb.level ?? 0) - (na.level ?? 0)) * dir;
    });
  }, [
    save.inventory,
    slotFilter,
    setFilter,
    mainStatFilter,
    rarityFilter,
    equipFilter,
    statusFilter,
    sortMode,
    sortDesc,
  ]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const handleGridScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (visibleCount < filteredItems.length && el.scrollTop + el.clientHeight >= el.scrollHeight - 160) {
      setVisibleCount((prev) => Math.min(filteredItems.length, prev + GRID_PAGE_SIZE));
    }
  };

  const batchSummary = useMemo(() => {
    const calc = (pred: (norm: EquipmentItem) => boolean) => {
      let count = 0;
      let gold = 0;
      let alloy = 0;
      let scrap = 0;
      save.inventory.forEach((raw) => {
        const norm = normalizeRelicItem(raw);
        if (!norm.equippedToCharId && !norm.isLocked && pred(norm)) {
          count += 1;
          const rw = getRelicSalvageRewards(norm);
          gold += rw.gold;
          alloy += rw.alloy;
          scrap += rw.relicRemains;
        }
      });
      return { count, gold, alloy, scrap };
    };
    return {
      scrapMarked: calc((n) => Boolean(n.isTrash)),
      rOnly: calc((n) => n.rarity === 'R'),
      rAndSr: calc((n) => n.rarity === 'R' || n.rarity === 'SR'),
    };
  }, [save.inventory]);

  const selectedItem =
    filteredItems.find((i) => i.uid === selectedUid) || filteredItems[0] || null;

  useEffect(() => {
    if (confirmSingleSalvageUid && confirmSingleSalvageUid !== selectedItem?.uid) {
      setConfirmSingleSalvageUid(null);
    }
  }, [selectedItem?.uid, confirmSingleSalvageUid]);

  const shardEntries = useMemo(
    () => Object.values(save.heroes).filter((h) => h.shards > 0),
    [save.heroes]
  );

  const validMainStatsForForge = getRelicMainStatPool(forgeSlot);
  const effectiveForgeMainStat = validMainStatsForForge.includes(forgeMainStat)
    ? forgeMainStat
    : validMainStatsForForge[0];
  const needsDriverCoreChoice = validMainStatsForForge.length > 1;

  const materialEntries = useMemo(
    () => [
      {
        key: 'gold',
        icon: 'gold' as ItemIconId,
        name: 'Gold Coin',
        thDesc: 'เหรียญทองสำหรับอัปเลเวลไรเดอร์ อุปกรณ์ และฐานบัญชาการ',
        amount: save.gold,
        accent: 'from-[#876533] via-[#594222] to-[#2B2012]',
        stars: 3,
      },
      {
        key: 'gem',
        icon: 'gem' as ItemIconId,
        name: 'Rider Gem',
        thDesc: 'เพชรไรเดอร์สำหรับอัญเชิญและเติมพลังงานภารกิจ',
        amount: save.gems,
        accent: 'from-[#285B7A] via-[#1C4058] to-[#112433]',
        stars: 5,
      },
      {
        key: 'exp',
        icon: 'exp' as ItemIconId,
        name: 'Rider EXP',
        thDesc: 'แคปซูลประสบการณ์สำหรับอัปเลเวลตัวละครไรเดอร์',
        amount: save.expPool,
        accent: 'from-[#304D78] via-[#233757] to-[#142033]',
        stars: 3,
      },
      {
        key: 'riderScrap',
        icon: 'relic' as ItemIconId,
        name: 'Rider Scrap',
        thDesc: 'เศษเกราะไรเดอร์ที่ได้จากการแยกชิ้นส่วน ใช้หลอมชุดอุปกรณ์ใน Belt Forge',
        amount: riderScrap,
        accent: 'from-[#7B5233] via-[#593A23] to-[#2D1D13]',
        stars: 4,
      },
      {
        key: 'driverCore',
        icon: 'coreCrystal' as ItemIconId,
        name: 'Driver Core',
        thDesc: 'แกนไดรเวอร์หายาก ใช้ล็อก Main Stat เมื่อหลอมอุปกรณ์ใน Belt Forge',
        amount: driverCore,
        accent: 'from-[#7B336E] via-[#56244F] to-[#2C142B]',
        stars: 5,
      },
      {
        key: 'gearAlloy',
        icon: 'gearAlloy' as ItemIconId,
        name: 'Gear Alloy',
        thDesc: 'โลหะผสมสำหรับอัปเกรดอุปกรณ์ไรเดอร์และอาคารฐานทัพ',
        amount: save.materials.gearAlloy,
        accent: 'from-[#285E63] via-[#1C4347] to-[#112628]',
        stars: 3,
      },
      {
        key: 'coreCrystal',
        icon: 'coreCrystal' as ItemIconId,
        name: 'Core Crystal',
        thDesc: 'คริสตัลแกนพลังงานสำหรับปลุกพลังและอัปเกรดไรเดอร์',
        amount: save.materials.coreCrystal,
        accent: 'from-[#2E4F7D] via-[#203759] to-[#132036]',
        stars: 4,
      },
      {
        key: 'skillModule',
        icon: 'skillModule' as ItemIconId,
        name: 'Skill Module',
        thDesc: 'โมดูลข้อมูลสำหรับอัปเกรดสกิลและ Driver Tech',
        amount: save.materials.skillModule,
        accent: 'from-[#7A5B2C] via-[#57401E] to-[#2E2211]',
        stars: 4,
      },
      {
        key: 'formCatalyst',
        icon: 'formCatalyst' as ItemIconId,
        name: 'Form Catalyst',
        thDesc: 'ตัวเร่งการแปลงร่างสำหรับปลดล็อก Final Form ของไรเดอร์',
        amount: formCatalyst,
        accent: 'from-[#6B337A] via-[#4B2457] to-[#291430]',
        stars: 5,
      },
      {
        key: 'dimensionCoin',
        icon: 'dimensionCoin' as ItemIconId,
        name: 'Dimension Coin',
        thDesc: 'เหรียญมิติจาก Rider Dimension ใช้แลกของรางวัลระดับสูง',
        amount: save.dimensionCoins,
        accent: 'from-[#4F397A] via-[#372857] to-[#1E1630]',
        stars: 4,
      },
      {
        key: 'raidCoin',
        icon: 'raidCoin' as ItemIconId,
        name: 'Raid Coin',
        thDesc: 'เหรียญศึกบอสจาก Rider Raid ใช้แลกอุปกรณ์และวัสดุ',
        amount: save.raidCoins,
        accent: 'from-[#7A3544] via-[#572631] to-[#30151C]',
        stars: 4,
      },
      {
        key: 'towerMedal',
        icon: 'towerMedal' as ItemIconId,
        name: 'Tower Medal',
        thDesc: 'เหรียญตราจาก Rider Tower ใช้แลก Form Catalyst และวัสดุ',
        amount: save.towerMedals,
        accent: 'from-[#7A6128] via-[#57451D] to-[#2E2410]',
        stars: 4,
      },
      {
        key: 'arenaPoint',
        icon: 'arenaPoint' as ItemIconId,
        name: 'Arena Point',
        thDesc: 'แต้มประลองจาก Rider Arena ใช้แลกของรางวัลซีซัน',
        amount: save.arenaPoints,
        accent: 'from-[#7A4B2B] via-[#57351E] to-[#2E1C11]',
        stars: 4,
      },
    ],
    [save, riderScrap, driverCore, formCatalyst]
  );

  const railItems: Array<{
    id: RailSection;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'GEAR', label: 'Rider Gear', shortLabel: 'GEAR', icon: Shield, badge: save.inventory.length },
    { id: 'FORGE', label: 'Belt Forge', shortLabel: 'FORGE', icon: Hammer },
    { id: 'MATERIALS', label: 'Materials', shortLabel: 'MATS', icon: Package },
    { id: 'SHARDS', label: 'Crest Shards', shortLabel: 'SHARD', icon: Sparkles, badge: shardEntries.length },
    { id: 'CODEX', label: 'Heisei 20 Sets', shortLabel: 'CODEX', icon: Layers },
  ];

  const activeTitleMap: Record<RailSection, string> = {
    GEAR: 'RIDER GEAR',
    FORGE: 'BELT FORGE',
    MATERIALS: 'MATERIALS',
    SHARDS: 'CREST SHARDS',
    CODEX: 'HEISEI 20 SETS',
  };

  const renderEquippedAvatar = (charId: string, size = 20) => {
    const ch = CHARACTER_MAP[charId];
    if (!ch) return null;
    return (
      <div
        style={{ width: size, height: size }}
        className="overflow-hidden bg-[#060D1C] border border-[#FDE047]/90 flex items-center justify-center shrink-0 shadow-[0_0_6px_rgba(0,0,0,0.8)]"
        title={`สวมใส่โดย ${ch.name}`}
      >
        <PixelSprite character={ch} mode="BATTLE" anim="IDLE" size={size + 6} fps={1} />
      </div>
    );
  };

  const renderGearDetailTerminal = () => {
    if (!selectedItem) {
      return (
        <div className="armory-panel flex-1 flex flex-col items-center justify-center text-center gap-2 text-slate-400 px-4">
          <div className="w-10 h-10 bg-[#0D1A33] border border-sky-400/30 flex items-center justify-center text-sky-400">
            <Shield className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-slate-300">
            เลือกอุปกรณ์ไรเดอร์ทางซ้ายเพื่อดูข้อมูลเชิงลึก
          </p>
          <p className="text-[11px] text-slate-500">
            Main Stat · Sub Stats · Set Bonus · Upgrade · Equip
          </p>
        </div>
      );
    }

    const norm = normalizeRelicItem(selectedItem);
    const isSetLocked = isRelicSetLocked(norm.setId);
    const setDef = norm.setId ? RELIC_SET_MAP[norm.setId] : null;
    const pieceInfo = setDef?.pieces[norm.slot];
    const slotMeta = RELIC_SLOT_META[norm.slot];
    const equippedChar = norm.equippedToCharId ? CHARACTER_MAP[norm.equippedToCharId] : null;
    const level = norm.level ?? 0;
    const stars = RARITY_STARS[norm.rarity];
    const nextMilestone = getRelicNextMilestoneLevel(level);
    const step1Cost = getRelicUpgradeCost(norm);
    const milestoneCost = getRelicMultiUpgradeCost(norm, nextMilestone);
    const maxCost = getRelicMultiUpgradeCost(norm, 15);
    const gearScore = scoreRelicItem(norm, 'DPS');
    const salvage = getRelicSalvageRewards(norm);
    const canSingleSalvage = !equippedChar && !norm.isLocked;
    const isConfirmingSalvage = confirmSingleSalvageUid === norm.uid;

    const canAfford1 =
      !step1Cost.maxed &&
      save.gold >= step1Cost.gold &&
      save.materials.gearAlloy >= step1Cost.alloy;
    const canAffordMilestone =
      !milestoneCost.maxed &&
      milestoneCost.steps > 0 &&
      save.gold >= milestoneCost.gold &&
      save.materials.gearAlloy >= milestoneCost.alloy;
    const canAffordMax =
      !maxCost.maxed &&
      maxCost.steps > 0 &&
      save.gold >= maxCost.gold &&
      save.materials.gearAlloy >= maxCost.alloy;

    return (
      <div className="armory-panel armory-terminal flex flex-col h-full min-h-0 min-w-0 overflow-hidden relative">
        {/* Corner mechanical brackets */}
        <span aria-hidden="true" className="armory-corner armory-corner-tl" />
        <span aria-hidden="true" className="armory-corner armory-corner-tr" />
        <span aria-hidden="true" className="armory-corner armory-corner-bl" />
        <span aria-hidden="true" className="armory-corner armory-corner-br" />

        {/* === SECTION A: IDENTITY (PINNED TOP — NEVER SCROLLED/SLICED) === */}
        <div className="shrink-0 px-2.5 sm:px-3 py-2 bg-[#060E1F] border-b border-sky-400/25 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-[15px] font-bold text-[#FDE047] leading-tight truncate tracking-wide">
              {norm.name}
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] leading-none min-w-0 overflow-hidden whitespace-nowrap">
              <span className="text-sky-300 font-semibold">{slotMeta.hsrName}</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-300 truncate">{slotMeta.thLabel}</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono font-bold text-[#F5D28C]">{norm.rarity}</span>
              <span className="text-[#FDE047] tracking-tighter">{'★'.repeat(stars)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-1.5 py-1 bg-[#0D1E3B] border border-sky-400/35 text-right tabular-nums leading-none">
              <div className="text-[8px] font-mono text-sky-300 tracking-wider">SCORE</div>
              <div className="text-xs font-mono font-bold text-white mt-0.5">{gearScore}</div>
            </div>
            {isDrawerViewport && (
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setDrawerOpen(false);
                }}
                aria-label="ปิดหน้าต่างรายละเอียด"
                className="w-7 h-7 bg-[#121F3B] hover:bg-rose-900 border border-sky-400/40 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* === MIDDLE SCROLL AREA: SECTIONS B, C, D, F + INLINE MODES === */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2.5 sm:px-3 py-2 space-y-2">
          {/* === SECTION B: SHOWCASE (PRESERVES EXISTING HSR_BANNER_STYLE VERBATIM!) === */}
          <div
            className={`inv-banner armory-showcase relative overflow-hidden px-3 py-2 flex items-center justify-between gap-2 min-h-[86px] sm:min-h-[104px] border border-white/20 ${
              HSR_BANNER_STYLE[norm.rarity]
            }`}
          >
            {/* Subtle holographic scanner grid + sweep */}
            <div aria-hidden="true" className="armory-scan-grid pointer-events-none absolute inset-0" />
            <div aria-hidden="true" className="armory-scan-sweep pointer-events-none absolute inset-x-0 h-[2px]" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-28 sm:h-28 border border-white/15 rotate-45"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 sm:w-24 sm:h-24 border border-sky-300/20"
            />

            {/* Level + Slot Tag */}
            <div className="relative z-10 flex flex-col justify-between self-stretch min-w-0">
              <div className="px-1.5 py-0.5 bg-[#040812]/65 border border-white/20 text-[9px] font-mono font-bold text-sky-200 tracking-wider w-fit whitespace-nowrap">
                LV +{level}/15
              </div>
              <div
                className="text-xl sm:text-2xl font-bold font-mono text-white tabular-nums tracking-tight leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              >
                +{level}
              </div>
            </div>

            {/* Artwork (existing pixel art untouched!) */}
            <div className="inv-banner-art relative z-10 shrink-0 mx-auto">
              <RelicIcon
                item={norm}
                size={76}
                showSlotBadge={false}
                showRarityFrame={false}
                className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]"
              />
            </div>

            {/* Square Mechanical Lock & Trash Controls */}
            <div className="relative z-10 flex flex-col gap-1.5 shrink-0">
              {onToggleRelicLock && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onToggleRelicLock(norm.uid);
                  }}
                  title={norm.isLocked ? 'ปลดล็อกอุปกรณ์' : 'ล็อกอุปกรณ์กันแยกชิ้นส่วน'}
                  aria-label="Toggle lock"
                  className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center border transition-colors cursor-pointer ${
                    norm.isLocked
                      ? 'bg-[#EAB308] text-[#040812] border-[#FDE047] shadow-[0_0_8px_rgba(234,179,8,0.45)]'
                      : 'bg-[#040812]/65 text-white/90 border-white/30 hover:bg-[#0B1730] hover:border-sky-300'
                  }`}
                >
                  {norm.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
              )}
              {onToggleRelicTrash && (
                <button
                  type="button"
                  disabled={Boolean(equippedChar)}
                  onClick={() => {
                    soundFx.tap();
                    onToggleRelicTrash(norm.uid);
                  }}
                  title={norm.isTrash ? 'ยกเลิกทำเครื่องหมายรอแยก' : 'ทำเครื่องหมายรอแยกชิ้นส่วน'}
                  aria-label="Mark as scrap"
                  className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    norm.isTrash
                      ? 'bg-[#DC2626] text-white border-rose-300 shadow-[0_0_8px_rgba(220,38,38,0.45)]'
                      : 'bg-[#040812]/65 text-white/90 border-white/30 hover:bg-[#0B1730] hover:border-rose-300'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* === SECTION C: MAIN STAT === */}
          {norm.mainStat && (
            <div className="bg-[#0D1E38] border border-sky-400/35 border-l-[3px] border-l-[#EAB308] px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#FDE68A] min-w-0 truncate">
                <StatMiniIcon statKey={norm.mainStat.key} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#EAB308] shrink-0" />
                <span className="truncate">{RELIC_STAT_LABELS[norm.mainStat.key].label}</span>
              </span>
              <strong className="text-base sm:text-lg font-mono font-bold text-[#FDE047] tabular-nums shrink-0 leading-none">
                {formatRelicStatValue(norm.mainStat)}
              </strong>
            </div>
          )}

          {/* === SECTION D: SUB STATS === */}
          {(norm.subStats || []).length > 0 && (
            <div className="bg-[#040812]/80 border border-sky-400/20 divide-y divide-sky-400/12">
              {(norm.subStats || []).map((sub, idx) => (
                <div
                  key={`${sub.key}-${idx}`}
                  className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                >
                  <span className="inline-flex items-center gap-1.5 text-slate-200 min-w-0 truncate">
                    <StatMiniIcon statKey={sub.key} className="w-3.5 h-3.5 text-sky-400/80 shrink-0" />
                    <span className="truncate">{RELIC_STAT_LABELS[sub.key].label}</span>
                    {(sub.rollCount ?? 1) > 1 && (
                      <span className="px-1 bg-[#1A2D50] border border-[#EAB308]/50 text-[9px] font-mono text-[#FDE047] font-bold leading-tight shrink-0">
                        +{sub.rollCount}
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-bold text-white shrink-0">
                    {formatRelicStatValue(sub)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* === SECTION F: SET BONUS (only when setDef exists) === */}
          {setDef && (
            <div className="bg-[#071124] border border-sky-400/20 px-2.5 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#FDE047] truncate">{setDef.name}</span>
                <span className="px-1.5 py-0.5 bg-[#0F243F] border border-emerald-400/40 text-[9.5px] text-emerald-300 font-bold shrink-0 whitespace-nowrap">
                  {getSignatureRiderLabel(setDef.id)}
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/90 leading-snug">
                <strong className="font-mono text-emerald-300">2-PC:</strong> {setDef.twoPieceDesc}
              </p>
              <p className="text-[11px] text-slate-300/90 leading-snug">
                <strong className="font-mono text-sky-300">4-PC:</strong> {setDef.fourPieceDesc}
              </p>
              {pieceInfo?.lore && (
                <p className="text-[10px] text-slate-400 leading-snug pt-0.5 border-t border-white/8">
                  {pieceInfo.lore}
                </p>
              )}
            </div>
          )}

          {/* Locked Exclusive Relic Notice */}
          {isSetLocked && (
            <div className="bg-rose-950/60 border border-rose-500/60 px-2.5 py-1.5 text-[11px] text-rose-100 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span>อุปกรณ์เฉพาะของตัวละครที่ล็อกไว้ — ปิดใช้งานชั่วคราว</span>
            </div>
          )}

          {/* Inline Single-Item Salvage Confirmation */}
          {isConfirmingSalvage && canSingleSalvage && (
            <div className="bg-[#23090E] border border-[#DC2626] p-2.5 space-y-2 text-[11px]">
              <div className="font-bold text-rose-200 flex items-center justify-between gap-2">
                <span>ยืนยันแยกชิ้นส่วนชิ้นนี้?</span>
                <span className="font-mono text-[#FDE047] tabular-nums">
                  +{salvage.gold}G · +{salvage.alloy}A · +{salvage.relicRemains}S
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setConfirmSingleSalvageUid(null);
                  }}
                  className="armory-btn min-h-[30px] text-[11px] font-bold bg-[#121F38] border-slate-500/60 text-slate-200"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onDismantleItem(norm.uid);
                    setConfirmSingleSalvageUid(null);
                    showNotice(
                      `แยกชิ้นส่วนสำเร็จ (+${salvage.gold}G · +${salvage.alloy} Alloy · +${salvage.relicRemains} Scrap)`
                    );
                    if (isDrawerViewport) setDrawerOpen(false);
                  }}
                  className="armory-btn armory-btn-crimson min-h-[30px] text-[11px] font-bold"
                >
                  ยืนยันแยก
                </button>
              </div>
            </div>
          )}

          {/* Inline Enhance Terminal */}
          {!isSetLocked && inspectorMode === 'ENHANCE' && (onUpgradeRelicTo || onUpgradeRelic) && (
            <div className="bg-[#060E20] border border-[#EAB308]/45 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#FDE047]">อัปเกรด (+{level}/15)</span>
                <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                  {save.gold.toLocaleString()}G · {save.materials.gearAlloy}A
                </span>
              </div>
              {step1Cost.maxed ? (
                <div className="py-1.5 text-center text-xs font-mono font-bold text-[#FDE047]">
                  MAX ENHANCED (+15)
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={!canAfford1}
                    onClick={() => {
                      soundFx.buff();
                      if (onUpgradeRelicTo) onUpgradeRelicTo(norm.uid, level + 1);
                      else onUpgradeRelic?.(norm.uid);
                    }}
                    className="armory-btn armory-btn-gold min-h-[38px] px-1 text-[10px] font-bold flex flex-col items-center justify-center tabular-nums disabled:opacity-35"
                  >
                    <span>+1 (Lv.{level + 1})</span>
                    <span className="text-[8.5px] font-mono opacity-90">
                      {step1Cost.gold}G·{step1Cost.alloy}A
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAffordMilestone || !onUpgradeRelicTo}
                    onClick={() => {
                      soundFx.buff();
                      onUpgradeRelicTo?.(norm.uid, nextMilestone);
                    }}
                    className="armory-btn armory-btn-cyan min-h-[38px] px-1 text-[10px] font-bold flex flex-col items-center justify-center tabular-nums disabled:opacity-35"
                  >
                    <span>+{nextMilestone - level} (Lv.{nextMilestone})</span>
                    <span className="text-[8.5px] font-mono opacity-90">
                      {milestoneCost.gold}G·{milestoneCost.alloy}A
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAffordMax || !onUpgradeRelicTo}
                    onClick={() => {
                      soundFx.ultimate();
                      onUpgradeRelicTo?.(norm.uid, 15);
                    }}
                    className="armory-btn min-h-[38px] px-1 bg-[#2D1A47] hover:bg-[#3E2461] border-[#EAB308]/60 text-[#FDE047] text-[10px] font-bold flex flex-col items-center justify-center tabular-nums disabled:opacity-35"
                  >
                    <span>MAX (+15)</span>
                    <span className="text-[8.5px] font-mono opacity-90">
                      {maxCost.gold}G·{maxCost.alloy}A
                    </span>
                  </button>
                </div>
              )}
              {canSingleSalvage && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    onDismantleItem(norm.uid);
                    showNotice(
                      `แยกชิ้นส่วนสำเร็จ (+${salvage.gold}G · +${salvage.alloy} Alloy · +${salvage.relicRemains} Scrap)`
                    );
                  }}
                  className="armory-btn armory-btn-crimson w-full py-1.5 text-[10.5px] font-bold inline-flex items-center justify-center gap-1.5 tabular-nums"
                >
                  <Coins className="w-3 h-3" />
                  <span>
                    แยกชิ้นนี้ (+{salvage.gold}G · +{salvage.alloy}A · +{salvage.relicRemains} Scrap)
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Inline Hero Equip Selector */}
          {!isSetLocked && inspectorMode === 'EQUIP' && (
            <div className="bg-[#060E20] border border-sky-400/40 p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-sky-300">
                เลือกไรเดอร์ที่ต้องการสวมใส่
              </div>
              {unlockedHeroes.length === 0 ? (
                <div className="text-xs text-slate-400">ยังไม่มีไรเดอร์ที่ปลดล็อก</div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {unlockedHeroes.map((h) => {
                    const isHere = norm.equippedToCharId === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          soundFx.buff();
                          onEquipItem(norm.uid, isHere ? null : h.id);
                        }}
                        className={`min-h-[30px] px-2 py-1 text-[11px] border whitespace-nowrap cursor-pointer inline-flex items-center gap-1 transition-colors ${
                          isHere
                            ? 'bg-emerald-600 text-white border-emerald-300 font-bold'
                            : 'bg-[#0E1B33] hover:bg-[#1E365F] text-slate-200 border-sky-400/25'
                        }`}
                      >
                        <span>{h.name}</span>
                        {isHere && <Check className="w-3 h-3" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* === SECTION E: EQUIPPED STATUS (PINNED ABOVE ACTIONS) === */}
        <div className="inv-equipped-bar shrink-0 bg-[#050C1B] border-t border-sky-400/20 px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
          {equippedChar ? (
            <div className="flex items-center gap-2 min-w-0">
              {renderEquippedAvatar(equippedChar.id, 22)}
              <span className="text-xs font-bold text-white truncate">{equippedChar.name}</span>
              <span className="px-1.5 py-0.5 bg-emerald-950/80 border border-emerald-400/50 text-[9px] font-mono text-emerald-300 font-bold shrink-0">
                EQUIPPED
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-slate-500 inline-block" />
              <span>ยังไม่ได้สวมใส่</span>
            </span>
          )}
          {equippedChar && (
            <button
              type="button"
              onClick={() => {
                soundFx.tap();
                onEquipItem(norm.uid, null);
              }}
              className="text-[10.5px] font-bold text-rose-300 hover:text-rose-200 border border-rose-400/35 hover:border-rose-300 px-1.5 py-0.5 bg-rose-950/40 cursor-pointer shrink-0 whitespace-nowrap"
            >
              ถอดออก
            </button>
          )}
        </div>

        {/* === CONTEXTUAL ACTION BAR (PINNED BOTTOM — SINGLE-LINE, NO WRAPPING) === */}
        <div className="inv-action-pills shrink-0 p-2 bg-[#040914] border-t border-sky-400/25 grid grid-cols-[auto_1fr_1fr] gap-1.5">
          {/* Crimson Salvage Action */}
          <button
            type="button"
            disabled={!canSingleSalvage || isSetLocked}
            onClick={() => {
              if (!canSingleSalvage) return;
              soundFx.tap();
              setConfirmSingleSalvageUid((prev) => (prev === norm.uid ? null : norm.uid));
            }}
            title={
              equippedChar
                ? 'ถอดออกจากไรเดอร์ก่อนแยกชิ้นส่วน'
                : norm.isLocked
                  ? 'ปลดล็อกก่อนแยกชิ้นส่วน'
                  : 'แยกชิ้นส่วนชิ้นนี้'
            }
            aria-label="Salvage this gear"
            className="armory-btn armory-btn-crimson min-h-[34px] px-2.5 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">แยก</span>
          </button>

          {/* Steel Cyan Upgrade Action */}
          <button
            type="button"
            disabled={isSetLocked}
            onClick={() => {
              if (isSetLocked) return;
              soundFx.tap();
              setConfirmSingleSalvageUid(null);
              setInspectorMode((m) => (m === 'ENHANCE' ? 'OVERVIEW' : 'ENHANCE'));
            }}
            className={`armory-btn armory-btn-cyan min-h-[34px] px-2 text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              inspectorMode === 'ENHANCE' && !isSetLocked ? 'armory-btn-active' : ''
            }`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{isSetLocked ? 'ปิด' : level >= 15 ? 'จัดการ' : 'อัปเกรด'}</span>
          </button>

          {/* Gold Primary Equip / Change Rider Action */}
          <button
            type="button"
            disabled={isSetLocked}
            onClick={() => {
              if (isSetLocked) return;
              soundFx.tap();
              setConfirmSingleSalvageUid(null);
              setInspectorMode((m) => (m === 'EQUIP' ? 'OVERVIEW' : 'EQUIP'));
            }}
            className={`armory-btn armory-btn-gold min-h-[34px] px-2 text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              inspectorMode === 'EQUIP' && !isSetLocked ? 'armory-btn-active' : ''
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>{isSetLocked ? 'ล็อก' : equippedChar ? 'เปลี่ยนผู้สวม' : 'สวมใส่'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="inv-root armory-shell relative flex flex-row h-full min-h-0 overflow-hidden text-[#F1F5F9] border border-sky-400/25"
    >
      {/* ==================== SQUARE MECHANICAL CATEGORY SIDEBAR ==================== */}
      <aside className="inv-rail shrink-0 relative flex flex-col items-center w-[46px] sm:w-[54px] lg:w-[68px] py-2 gap-1.5 sm:gap-2 bg-[#050B18] border-r border-sky-400/25 overflow-y-auto no-scrollbar">
        {/* Subtle vertical tech rail line */}
        <div
          aria-hidden="true"
          className="inv-rail-line pointer-events-none absolute top-11 bottom-3 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-sky-400/40 via-sky-500/15 to-transparent"
        />

        {/* Top Armory Emblem */}
        <div className="inv-rail-emblem flex flex-col items-center justify-center w-8 h-8 mb-0.5 bg-[#0C1830] border border-[#EAB308]/55 text-[#FDE047] shrink-0 relative z-10">
          <Backpack className="w-4 h-4" />
        </div>

        {railItems.map((item) => {
          const Icon = item.icon;
          const active = activeRail === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setActiveRail(item.id);
                setDrawerOpen(false);
              }}
              title={item.label}
              aria-label={item.label}
              className={`inv-rail-btn relative z-10 shrink-0 w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer border ${
                active
                  ? 'bg-[#102447] text-[#FDE047] border-[#EAB308] shadow-[inset_0_0_12px_rgba(234,179,8,0.22),0_0_10px_rgba(56,189,248,0.25)]'
                  : 'bg-[#091326] text-slate-300 border-sky-400/20 hover:text-white hover:bg-[#122240] hover:border-sky-300/60'
              }`}
            >
              {/* Left active indicator bar */}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1 bottom-1 w-[3px] bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]"
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden lg:block text-[7.5px] font-mono font-bold tracking-wider leading-none opacity-90">
                {item.shortLabel}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`absolute -top-1 -right-1 min-w-[15px] h-[14px] px-0.5 text-[8px] font-mono font-bold flex items-center justify-center leading-none border ${
                    active
                      ? 'bg-[#EAB308] text-[#040812] border-[#FEF08A]'
                      : 'bg-[#0B1730] text-sky-300 border-sky-400/50'
                  }`}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </aside>

      {/* ==================== MAIN ARMORY WORKSPACE ==================== */}
      <div className="inv-main flex-1 min-w-0 flex flex-col h-full min-h-0 px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5 sm:gap-2 bg-[#071022]/95">
        {/* Armory Header Bar */}
        <header className="inv-header shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-sky-400/20 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#0D1E3B] border border-sky-400/40 text-[9px] font-mono font-bold text-sky-300 tracking-wider shrink-0">
              ARMORY
            </span>
            <h1 className="text-xs sm:text-sm lg:text-base font-bold text-[#FDE047] tracking-wider whitespace-nowrap truncate">
              {activeTitleMap[activeRail]}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-mono tabular-nums shrink-0 whitespace-nowrap">
            <div className="hidden md:flex items-center gap-2 text-slate-300">
              <span>
                SCRAP <strong className="text-amber-300">{riderScrap.toLocaleString()}</strong>
              </span>
              <span className="text-sky-400/30">|</span>
              <span>
                CORE <strong className="text-fuchsia-300">{driverCore}</strong>
              </span>
            </div>
            <div className="px-2 py-0.5 bg-[#040812] border border-sky-400/30 text-slate-200 font-bold">
              <span className="text-sky-300">{save.inventory.length}</span>
              <span className="text-slate-500">/{INVENTORY_CAP}</span>
            </div>
          </div>
        </header>

        {bagNotice && (
          <div className="shrink-0 bg-emerald-950/90 border border-emerald-400/60 px-2.5 py-1 text-[11px] text-emerald-100 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span className="truncate">{bagNotice}</span>
          </div>
        )}

        {/* ==================== 1. RIDER GEAR ==================== */}
        {activeRail === 'GEAR' && (
          <div className="inv-split-grid relative flex-1 min-h-0 grid grid-cols-12 gap-2 sm:gap-2.5 overflow-hidden items-stretch">
            {/* LEFT PANEL: Slot Tabs + Filter Drawer + Responsive Square Grid + Toolbar */}
            <div className="inv-left-col col-span-12 sm:col-span-6 md:col-span-7 xl:col-span-8 flex flex-col h-full min-h-0 min-w-0 gap-1.5">
              {/* Compact Square Slot Filter Bar (ALL | HEAD | GLOVES | ARMOR | BOOTS — zero clipping!) */}
              <div className="inv-slot-bar shrink-0 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setSlotFilter('ALL');
                  }}
                  title="All Rider Gear"
                  aria-label="All Rider Gear"
                  className={`px-2 sm:px-2.5 py-1.5 flex items-center justify-center gap-1 border text-[10.5px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                    slotFilter === 'ALL'
                      ? 'bg-[#122A52] text-[#FDE047] border-[#EAB308] shadow-[inset_0_-2px_0_#EAB308]'
                      : 'bg-[#060E1F] text-slate-300 border-sky-400/20 hover:bg-[#0E1E3A] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>All</span>
                </button>

                {(['helm', 'weapon', 'armor', 'relic'] as EquipSlot[]).map((slot) => {
                  const Icon = HSR_SLOT_ICON_MAP[slot];
                  const active = slotFilter === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setSlotFilter(slot);
                      }}
                      title={RELIC_SLOT_META[slot].riderPart}
                      aria-label={RELIC_SLOT_META[slot].hsrName}
                      className={`px-2 sm:px-2.5 py-1.5 flex items-center justify-center gap-1 border text-[10.5px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                        active
                          ? 'bg-[#122A52] text-[#FDE047] border-[#EAB308] shadow-[inset_0_-2px_0_#EAB308]'
                          : 'bg-[#060E1F] text-slate-300 border-sky-400/20 hover:bg-[#0E1E3A] hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{RELIC_SLOT_META[slot].hsrName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Collapsible Filter Drawer */}
              {showFilters && (
                <div className="shrink-0 bg-[#040916] border border-sky-400/35 p-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <select
                    value={rarityFilter}
                    onChange={(e) => {
                      soundFx.tap();
                      setRarityFilter(e.target.value as RarityFilter);
                    }}
                    aria-label="Filter by Rarity"
                    className="min-h-[30px] px-2 bg-[#0A1428] border border-sky-400/30 text-[#FDE68A] cursor-pointer"
                  >
                    <option value="ALL">Rarity: ทั้งหมด</option>
                    <option value="SECRET">SECRET</option>
                    <option value="UR">UR</option>
                    <option value="SSR">SSR</option>
                    <option value="SR">SR</option>
                    <option value="R">R</option>
                  </select>

                  <select
                    value={equipFilter}
                    onChange={(e) => {
                      soundFx.tap();
                      setEquipFilter(e.target.value as EquipFilter);
                    }}
                    aria-label="Filter by Equip Status"
                    className="min-h-[30px] px-2 bg-[#0A1428] border border-sky-400/30 text-emerald-200 cursor-pointer"
                  >
                    <option value="ALL">การสวมใส่: ทั้งหมด</option>
                    <option value="EQUIPPED">กำลังสวมใส่</option>
                    <option value="UNEQUIPPED">ยังไม่ได้สวมใส่</option>
                  </select>

                  <select
                    value={setFilter}
                    onChange={(e) => {
                      soundFx.tap();
                      setSetFilter(e.target.value as 'ALL' | RelicSetId);
                    }}
                    aria-label="Filter by Set"
                    className="min-h-[30px] px-2 bg-[#0A1428] border border-sky-400/30 text-amber-100 cursor-pointer max-w-[175px]"
                  >
                    <option value="ALL">Set: ทั้งหมด</option>
                    {RELIC_SETS.filter(
                      (s) =>
                        !isRelicSetLocked(s.id) ||
                        save.inventory.some((it) => normalizeRelicItem(it).setId === s.id)
                    ).map((s) => (
                      <option key={s.id} value={s.id}>
                        {isRelicSetLocked(s.id) ? '[ปิด] ' : ''}
                        {s.isSecret ? `[SECRET] ${s.name}` : `${s.riderSeries} · ${s.name}`}
                      </option>
                    ))}
                  </select>

                  <select
                    value={mainStatFilter}
                    onChange={(e) => {
                      soundFx.tap();
                      setMainStatFilter(e.target.value as 'ALL' | RelicStatKey);
                    }}
                    aria-label="Filter by Main Stat"
                    className="min-h-[30px] px-2 bg-[#0A1428] border border-sky-400/30 text-sky-100 cursor-pointer"
                  >
                    <option value="ALL">Main Stat: ทั้งหมด</option>
                    {(Object.keys(RELIC_STAT_LABELS) as RelicStatKey[]).map((k) => (
                      <option key={k} value={k}>
                        {RELIC_STAT_LABELS[k].label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      soundFx.tap();
                      setStatusFilter(e.target.value as StatusFilter);
                    }}
                    aria-label="Filter by Lock Status"
                    className="min-h-[30px] px-2 bg-[#0A1428] border border-sky-400/30 text-slate-100 cursor-pointer"
                  >
                    <option value="ALL">ล็อก: ทั้งหมด</option>
                    <option value="LOCKED">ล็อกอยู่</option>
                    <option value="TRASH">รอแยกชิ้นส่วน</option>
                    <option value="UNLOCKED">ยังไม่ล็อก</option>
                  </select>

                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setSetFilter('ALL');
                        setMainStatFilter('ALL');
                        setRarityFilter('ALL');
                        setEquipFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="min-h-[30px] px-2 bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-bold cursor-pointer whitespace-nowrap"
                    >
                      ล้างตัวกรอง
                    </button>
                  )}
                </div>
              )}

              {/* Dense Square Gear Grid (PRESERVES HSR_TILE_GRADIENT VERBATIM!) */}
              <div
                onScroll={handleGridScroll}
                className="inv-gear-scroll flex-1 min-h-0 overflow-y-auto pr-1 bg-[#040812]/60 border border-sky-400/15 p-1.5"
              >
                {filteredItems.length === 0 ? (
                  <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center gap-2.5 text-slate-400 px-4">
                    <div className="w-10 h-10 bg-[#0A152C] border border-sky-400/25 flex items-center justify-center">
                      <Package className="w-5 h-5 text-sky-400/70" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs sm:text-sm font-bold text-slate-200">
                        ไม่พบอุปกรณ์ตามตัวกรองนี้
                      </p>
                      <p className="text-[11px] text-slate-400">
                        ลองปรับตัวกรอง หรือหลอมอุปกรณ์ใหม่ใน Belt Forge
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setActiveRail('FORGE');
                      }}
                      className="armory-btn armory-btn-gold px-3 py-1.5 text-xs font-bold"
                    >
                      เปิด Belt Forge
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="inv-gear-grid grid grid-cols-4 sm:grid-cols-5 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-1.5 pb-1">
                      {displayedItems.map((rawItem) => {
                        const item = normalizeRelicItem(rawItem);
                        const isSel = selectedItem?.uid === item.uid;
                        const level = item.level ?? 0;
                        const stars = RARITY_STARS[item.rarity];
                        const tileSetLocked = isRelicSetLocked(item.setId);

                        return (
                          <button
                            key={item.uid}
                            type="button"
                            onClick={() => {
                              soundFx.tap();
                              setSelectedUid(item.uid);
                              setInspectorMode('OVERVIEW');
                              setConfirmSingleSalvageUid(null);
                              if (isDrawerViewport) setDrawerOpen(true);
                            }}
                            className={`armory-tile group relative aspect-square overflow-hidden cursor-pointer flex flex-col transition-all duration-150 ${
                              HSR_TILE_GRADIENT[item.rarity]
                            } ${tileSetLocked ? 'grayscale opacity-70' : ''} ${
                              isSel
                                ? 'armory-tile-selected z-10'
                                : 'border border-white/15 hover:border-[#38BDF8]/80'
                            }`}
                          >
                            {/* Selection pixel corner ticks */}
                            {isSel && (
                              <>
                                <span aria-hidden="true" className="armory-tile-tick armory-tile-tick-tl" />
                                <span aria-hidden="true" className="armory-tile-tick armory-tile-tick-tr" />
                                <span aria-hidden="true" className="armory-tile-tick armory-tile-tick-bl" />
                                <span aria-hidden="true" className="armory-tile-tick armory-tile-tick-br" />
                              </>
                            )}

                            {/* Locked exclusive relic badge */}
                            {tileSetLocked && (
                              <div className="absolute top-0.5 left-0.5 z-20 px-1 py-0.5 bg-rose-950/95 border border-rose-400/80 text-[7px] font-mono font-bold text-rose-200 leading-none">
                                ปิด
                              </div>
                            )}

                            {/* Top-right equipped Rider portrait */}
                            {item.equippedToCharId && (
                              <div className="absolute top-0.5 right-0.5 z-20">
                                {renderEquippedAvatar(item.equippedToCharId, 18)}
                              </div>
                            )}

                            {/* Item artwork (preserved untouched) */}
                            <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 pb-0">
                              <RelicIcon
                                item={item}
                                size={48}
                                showSlotBadge={false}
                                showRarityFrame={false}
                                className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)] group-hover:scale-105 transition-transform"
                              />
                            </div>

                            {/* Lock / Trash indicator */}
                            {(item.isLocked || item.isTrash) && (
                              <div
                                className={`absolute right-0.5 bottom-[21px] z-20 w-4 h-4 border flex items-center justify-center ${
                                  item.isLocked
                                    ? 'bg-[#040812]/90 text-[#FDE047] border-[#EAB308]/70'
                                    : 'bg-rose-950/95 text-rose-300 border-rose-400/70'
                                }`}
                              >
                                {item.isLocked ? (
                                  <Lock className="w-2.5 h-2.5" />
                                ) : (
                                  <Trash2 className="w-2.5 h-2.5" />
                                )}
                              </div>
                            )}

                            {/* Rarity Stars */}
                            <div
                              aria-hidden="true"
                              className="relative z-10 flex items-center justify-center gap-[1px] pb-[1px] text-[7.5px] leading-none"
                            >
                              {Array.from({ length: stars }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className={
                                    item.rarity === 'SECRET'
                                      ? 'text-fuchsia-200'
                                      : item.rarity === 'UR' || item.rarity === 'SSR'
                                        ? 'text-[#FDE047]'
                                        : item.rarity === 'SR'
                                          ? 'text-violet-200'
                                          : 'text-sky-200'
                                  }
                                >
                                  ★
                                </span>
                              ))}
                            </div>

                            {/* Crisp dark bottom level footer */}
                            <div className="shrink-0 w-full py-[2px] bg-[#040812]/92 border-t border-white/10 text-center text-[10px] font-mono font-bold text-white tabular-nums leading-none">
                              +{level}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {displayedItems.length < filteredItems.length && (
                      <div className="py-1.5 flex justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.tap();
                            setVisibleCount((prev) =>
                              Math.min(filteredItems.length, prev + GRID_PAGE_SIZE)
                            );
                          }}
                          className="armory-btn armory-btn-cyan px-3 py-1 text-[11px] font-bold"
                        >
                          โหลดเพิ่ม ({displayedItems.length}/{filteredItems.length})
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Bottom Mechanical Toolbar: Filter · Sort · Asc/Desc · SALVAGE (single-line!) */}
              <div className="inv-bottom-bar shrink-0 pt-1 border-t border-sky-400/20 flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setShowFilters((v) => !v);
                    }}
                    title="ตัวกรองอุปกรณ์"
                    aria-label="Toggle filters"
                    className={`relative h-8 px-2 flex items-center justify-center gap-1 border text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                      showFilters || activeFilterCount > 0
                        ? 'bg-[#122A52] text-[#FDE047] border-[#EAB308]'
                        : 'bg-[#060E1F] text-slate-200 border-sky-400/30 hover:bg-[#0E1E3A]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Filter</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1 bg-[#EAB308] text-[#040812] text-[9px] font-mono font-bold leading-tight">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <div className="inline-flex items-center h-8 bg-[#060E1F] border border-sky-400/30 min-w-0">
                    <select
                      value={sortMode}
                      onChange={(e) => {
                        soundFx.tap();
                        setSortMode(e.target.value as SortMode);
                      }}
                      aria-label="Sort gear"
                      className="h-full pl-2 pr-1 bg-transparent text-[11px] font-bold text-white cursor-pointer focus:outline-none min-w-0"
                    >
                      <option value="RARITY" className="bg-[#091326] text-white">
                        Rarity
                      </option>
                      <option value="LEVEL" className="bg-[#091326] text-white">
                        Level
                      </option>
                      <option value="SCORE" className="bg-[#091326] text-white">
                        Score
                      </option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setSortDesc((v) => !v);
                      }}
                      title={sortDesc ? 'เรียงมากไปน้อย' : 'เรียงน้อยไปมาก'}
                      aria-label="Toggle sort direction"
                      className="h-full w-7 flex items-center justify-center border-l border-sky-400/25 text-sky-300 hover:bg-[#102447] cursor-pointer shrink-0"
                    >
                      {sortDesc ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Single-line Crimson Batch Salvage Button */}
                {onBatchSalvageRelics && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setShowSalvageModal(true);
                    }}
                    className="armory-btn armory-btn-crimson h-8 px-2.5 sm:px-3 text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Recycle className="w-3.5 h-3.5 shrink-0" />
                    <span>แยกชิ้นส่วน</span>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT PANEL: Rider Equipment Data Terminal (side-by-side >=640px, drawer <640px) */}
            {isDrawerViewport ? (
              drawerOpen && (
                <div className="fixed inset-0 z-[60] flex justify-end bg-black/70 backdrop-blur-[1px]">
                  <button
                    type="button"
                    aria-label="ปิดรายละเอียด"
                    className="flex-1 cursor-pointer"
                    onClick={() => setDrawerOpen(false)}
                  />
                  <div className="w-[82vw] max-w-[360px] h-full p-2 pl-safe pr-safe pt-safe pb-safe flex flex-col">
                    {renderGearDetailTerminal()}
                  </div>
                </div>
              )
            ) : (
              <div className="inv-right-col col-span-6 md:col-span-5 xl:col-span-4 flex flex-col h-full min-h-0 min-w-0">
                {renderGearDetailTerminal()}
              </div>
            )}
          </div>
        )}

        {/* ==================== 2. BELT FORGE (RIDER GEAR CRAFTING) ==================== */}
        {activeRail === 'FORGE' && (
          <div className="inv-split-grid flex-1 min-h-0 grid grid-cols-12 gap-2 sm:gap-2.5 overflow-hidden items-stretch">
            <div className="inv-left-col col-span-6 md:col-span-7 flex flex-col h-full min-h-0 min-w-0 gap-2">
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/20 pb-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-[#FDE047] inline-flex items-center gap-1.5">
                  <Hammer className="w-4 h-4" />
                  <span>ขั้นที่ 1 · เลือกเซ็ตอุปกรณ์ไรเดอร์</span>
                </h2>
                <span className="text-[11px] font-mono text-amber-200 tabular-nums">
                  SCRAP: <strong className="text-[#FDE047]">{riderScrap.toLocaleString()}</strong>
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-1.5 pr-1">
                {OBTAINABLE_RELIC_SETS.map((s) => {
                  const isSel = forgeSetId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setForgeSetId(s.id);
                      }}
                      className={`p-1.5 border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isSel
                          ? 'bg-[#12274A] border-[#EAB308] shadow-[inset_0_0_0_1px_#EAB308]'
                          : 'bg-[#050C1B] border-sky-400/20 hover:bg-[#0D1A33] hover:border-sky-300/50'
                      }`}
                    >
                      <RelicIcon setId={s.id} slot={forgeSlot} rarity="SSR" size={34} showSlotBadge={false} showRarityFrame={false} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-bold text-white truncate">{s.name}</div>
                        <div className="text-[9.5px] text-slate-400 truncate">{s.riderSeries}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="inv-right-col armory-panel col-span-6 md:col-span-5 h-full min-h-0 min-w-0 overflow-y-auto p-2.5 space-y-2.5">
              {(() => {
                const selSet = RELIC_SET_MAP[forgeSetId] || OBTAINABLE_RELIC_SETS[0];
                const scrapCost = forgeRarity === 'UR' ? 200 : 100;
                const coreNeeded = useDriverCore && needsDriverCoreChoice ? 1 : 0;
                const canCraft =
                  Boolean(onSynthesizeRelic) &&
                  riderScrap >= scrapCost &&
                  driverCore >= coreNeeded;

                return (
                  <>
                    <div
                      className={`px-3 py-2.5 flex items-center justify-between gap-2 border border-white/20 ${HSR_BANNER_STYLE[forgeRarity]}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-[#FDE047] font-bold">
                          BELT FORGE · CRAFTING
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white mt-0.5 truncate">
                          {selSet.pieces[forgeSlot].name}
                        </h3>
                        <p className="text-[10.5px] text-white/85 truncate">
                          {selSet.name} · {selSet.riderSeries}
                        </p>
                      </div>
                      <RelicIcon setId={selSet.id} slot={forgeSlot} rarity={forgeRarity} size={58} showSlotBadge={false} showRarityFrame={false} />
                    </div>

                    <div className="bg-[#040812]/80 border border-sky-400/20 px-2.5 py-2 text-[11px] space-y-0.5">
                      <div className="text-emerald-200"><strong className="font-mono text-emerald-300">2-PC:</strong> {selSet.twoPieceDesc}</div>
                      <div className="text-slate-300"><strong className="font-mono text-sky-300">4-PC:</strong> {selSet.fourPieceDesc}</div>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-sky-400/20">
                      <div className="text-[11px] font-bold text-sky-200">ขั้นที่ 2 · เลือกชิ้นส่วนและระดับ</div>
                      <div className="grid grid-cols-4 gap-1">
                        {(['helm', 'weapon', 'armor', 'relic'] as EquipSlot[]).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => {
                              soundFx.tap();
                              setForgeSlot(slot);
                              const nextPool = getRelicMainStatPool(slot);
                              if (!nextPool.includes(forgeMainStat)) {
                                setForgeMainStat(nextPool[0]);
                              }
                            }}
                            className={`py-1.5 px-1 border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                              forgeSlot === slot
                                ? 'bg-[#122A52] text-[#FDE047] border-[#EAB308]'
                                : 'bg-[#050C1B] text-slate-300 border-sky-400/20 hover:bg-[#0D1A33]'
                            }`}
                          >
                            {RELIC_SLOT_META[slot].hsrName}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['SSR', 'UR'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              soundFx.tap();
                              setForgeRarity(r);
                            }}
                            className={`py-1.5 px-2 border text-[11px] font-bold cursor-pointer tabular-nums ${
                              forgeRarity === r
                                ? r === 'UR'
                                  ? 'bg-[#8A4738] text-white border-[#F8D0A8]'
                                  : 'bg-[#94703A] text-white border-[#FDE047]'
                                : 'bg-[#050C1B] text-slate-300 border-sky-400/20'
                            }`}
                          >
                            {r} ({r === 'UR' ? 200 : 100} Scrap)
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#050C1B] border border-sky-400/25 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-[#FDE047]">
                            Driver Core (ล็อก Main Stat)
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            คงเหลือ: {driverCore} ชิ้น · Armor / Boots
                          </div>
                        </div>
                        {onCraftResin && (
                          <button
                            type="button"
                            disabled={riderScrap < 400}
                            onClick={() => {
                              soundFx.buff();
                              onCraftResin();
                              showNotice('หลอม Driver Core ×1 สำเร็จ (-400 Rider Scrap)');
                            }}
                            className="armory-btn px-2.5 py-1 bg-fuchsia-950/85 hover:bg-fuchsia-900 border-fuchsia-400/60 text-fuchsia-200 text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums disabled:opacity-40"
                          >
                            หลอม (400 Scrap)
                          </button>
                        )}
                      </div>

                      {needsDriverCoreChoice ? (
                        <>
                          <label className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={useDriverCore}
                              onChange={(e) => setUseDriverCore(e.target.checked)}
                              className="accent-fuchsia-400"
                            />
                            <span>ใช้ 1 Driver Core เพื่อกำหนด Main Stat เอง</span>
                          </label>
                          {useDriverCore && (
                            <div className="flex flex-wrap gap-1">
                              {validMainStatsForForge.map((k) => (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => setForgeMainStat(k)}
                                  className={`px-2 py-1 border text-[10.5px] cursor-pointer ${
                                    effectiveForgeMainStat === k
                                      ? 'bg-fuchsia-600 text-white border-fuchsia-200 font-bold'
                                      : 'bg-[#0C152B] text-slate-300 border-sky-400/25'
                                  }`}
                                >
                                  {RELIC_STAT_LABELS[k].label}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-[10.5px] text-slate-400">
                          ช่อง {RELIC_SLOT_META[forgeSlot].hsrName} มี Main Stat คงที่เป็น{' '}
                          <strong className="text-[#FDE047]">
                            {RELIC_STAT_LABELS[validMainStatsForForge[0]].label}
                          </strong>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => {
                        if (!onSynthesizeRelic) return;
                        soundFx.ultimate();
                        const crafted = onSynthesizeRelic({
                          setId: forgeSetId,
                          slot: forgeSlot,
                          rarity: forgeRarity,
                          useResin: useDriverCore && needsDriverCoreChoice,
                          mainStatKey:
                            useDriverCore && needsDriverCoreChoice ? effectiveForgeMainStat : undefined,
                        });
                        if (crafted) {
                          setLastCrafted(crafted);
                          setSelectedUid(crafted.uid);
                          showNotice(`หลอม ${crafted.name} (${crafted.rarity}) สำเร็จ!`);
                        }
                      }}
                      className="armory-btn armory-btn-gold min-h-[38px] w-full px-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 tabular-nums disabled:opacity-40"
                    >
                      <Hammer className="w-4 h-4 shrink-0" />
                      <span>
                        หลอม {forgeRarity} ({scrapCost} Scrap{coreNeeded > 0 ? ' + 1 Core' : ''})
                      </span>
                    </button>

                    {lastCrafted && (
                      <div className="bg-[#040812]/90 border border-emerald-400/60 p-2.5 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-2 text-emerald-300 font-bold">
                          <span className="inline-flex items-center gap-1 truncate">
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {lastCrafted.name} ({lastCrafted.rarity})
                            </span>
                          </span>
                          {lastCrafted.mainStat && (
                            <span className="text-[#FDE047] font-mono tabular-nums shrink-0">
                              {RELIC_STAT_LABELS[lastCrafted.mainStat.key].label}{' '}
                              {formatRelicStatValue(lastCrafted.mainStat)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-sky-200 tabular-nums">
                          {(lastCrafted.subStats || []).map((s, idx) => (
                            <span key={idx}>
                              {RELIC_STAT_LABELS[s.key].label} {formatRelicStatValue(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ==================== 3. MATERIALS GRID ==================== */}
        {activeRail === 'MATERIALS' && (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2 pb-2">
              {materialEntries.map((m) => (
                <div
                  key={m.key}
                  className="bg-[#050C1B] border border-sky-400/25 overflow-hidden flex flex-col"
                >
                  <div className={`relative h-20 sm:h-24 bg-gradient-to-b ${m.accent} flex items-center justify-center border-b border-white/10`}>
                    <ItemIcon id={m.icon} size={42} className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]" />
                    <div className="absolute bottom-1 left-0 right-0 text-center text-[8.5px] text-[#FDE047] leading-none">
                      {'★'.repeat(m.stars)}
                    </div>
                  </div>
                  <div className="p-2 flex-1 flex flex-col justify-between bg-[#060E1F]">
                    <div>
                      <div className="flex items-baseline justify-between gap-1.5">
                        <span className="text-[11px] font-bold text-white truncate">{m.name}</span>
                        <span className="text-[11px] font-mono font-bold text-[#FDE047] tabular-nums shrink-0">
                          {m.amount.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                        {m.thDesc}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== 4. CREST SHARDS ==================== */}
        {activeRail === 'SHARDS' && (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/20 pb-1.5 text-[11px]">
              <span className="font-bold text-[#FDE047]">RIDER CREST SHARDS</span>
              <span className="text-slate-400">ได้รับเมื่ออัญเชิญได้ไรเดอร์ซ้ำ ใช้ปลดล็อก Crest C1–C5</span>
            </div>

            {shardEntries.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 bg-[#050C1B] border border-sky-400/15">
                ยังไม่มี Crest Shards สะสม — อัญเชิญไรเดอร์เพิ่มเติมเพื่อปลดล็อก Rider Crest
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {shardEntries.map((h) => {
                  const c = CHARACTER_MAP[h.charId];
                  const rc = c ? RARITY_COLORS[c.rarity] : RARITY_COLORS.R;
                  const locked = isCharLocked(h.charId);
                  return (
                    <div
                      key={h.charId}
                      className={`border ${rc.border} bg-[#050C1B] flex flex-col items-center text-center p-2.5 gap-1 ${locked ? 'opacity-55 grayscale' : ''}`}
                    >
                      <Gem className={`w-5 h-5 ${rc.text}`} />
                      <div className="text-[11px] font-bold text-white truncate w-full">{c?.name}</div>
                      <div className="text-xs font-mono font-bold text-[#FDE047] tabular-nums">
                        ×{h.shards}
                      </div>
                      {locked && (
                        <span className="text-[9px] font-mono text-rose-300 inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> ปิดชั่วคราว
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. HEISEI 20 GEAR SETS ARCHIVE ==================== */}
        {activeRail === 'CODEX' && (
          <div className="inv-split-grid flex-1 min-h-0 grid grid-cols-12 gap-2 sm:gap-2.5 overflow-hidden items-stretch">
            <div className="inv-left-col col-span-6 md:col-span-7 flex flex-col h-full min-h-0 min-w-0 gap-2">
              <div className="shrink-0 flex items-center justify-between border-b border-sky-400/20 pb-1.5 text-[11px]">
                <span className="font-bold text-[#FDE047]">HEISEI RIDERS ARCHIVE (1–20)</span>
                <span className="text-slate-400 hidden sm:inline">เลือกเซ็ตเพื่อดูโบนัสและชิ้นส่วน</span>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 gap-1.5 pr-1">
                {heiseiRelicSets.map((setDef) => {
                  const isSel = selectedCodexSetId === setDef.id;
                  const ownedCount = save.inventory.filter(
                    (i) => normalizeRelicItem(i).setId === setDef.id
                  ).length;
                  return (
                    <button
                      key={setDef.id}
                      type="button"
                      onClick={() => {
                        soundFx.tap();
                        setSelectedCodexSetId(setDef.id);
                      }}
                      className={`p-1.5 border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[100px] ${
                        isSel
                          ? 'border-[#EAB308] bg-[#12274A] shadow-[inset_0_0_0_1px_#EAB308]'
                          : 'border-sky-400/20 bg-[#050C1B] hover:bg-[#0D1A33]'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[9px] font-mono tabular-nums">
                        <span className="text-[#FDE047] font-bold">#{setDef.codexNumber}</span>
                        {ownedCount > 0 && <span className="text-emerald-300 font-bold">×{ownedCount}</span>}
                      </div>
                      {/* EXISTING RIDER_RELIC_VISUALS FRAME — PRESERVED VERBATIM */}
                      <div
                        style={{
                          borderColor: RIDER_RELIC_VISUALS[setDef.id]?.frameBorder || '#D9B675',
                          background: `linear-gradient(180deg, ${RIDER_RELIC_VISUALS[setDef.id]?.frameBgTop || '#1D2440'}, ${RIDER_RELIC_VISUALS[setDef.id]?.frameBgBottom || '#0B0E1A'})`,
                        }}
                        className="w-full border px-0.5 py-1 my-1 grid grid-cols-4 gap-0.5 place-items-center"
                      >
                        {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((sl) => (
                          <RelicIcon key={sl} setId={setDef.id} slot={sl} size={19} showSlotBadge={false} showRarityFrame={false} />
                        ))}
                      </div>
                      <div className="text-[10px] font-bold text-white truncate w-full">
                        {getSignatureRiderLabel(setDef.id)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="inv-right-col armory-panel col-span-6 md:col-span-5 h-full min-h-0 min-w-0 overflow-y-auto p-2.5 space-y-2.5">
              {(() => {
                const codexSet = RELIC_SET_MAP[selectedCodexSetId] || heiseiRelicSets[0];
                if (!codexSet) return null;
                const vis = RIDER_RELIC_VISUALS[codexSet.id];
                return (
                  <>
                    {/* EXISTING RIDER_RELIC_VISUALS FRAME — PRESERVED VERBATIM */}
                    <div
                      style={{
                        borderColor: vis?.frameBorder || '#D9B675',
                        background: `linear-gradient(180deg, ${vis?.frameBgTop || '#1D2440'}, ${vis?.frameBgBottom || '#0B0E1A'})`,
                      }}
                      className="border p-3 space-y-2"
                    >
                      <div className="text-[10px] font-mono font-bold" style={{ color: vis?.frameBorder || '#FDE68A' }}>
                        Heisei #{codexSet.codexNumber} · {getSignatureRiderLabel(codexSet.id)}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white">{codexSet.name}</h3>
                      <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                        {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((slot) => (
                          <div key={slot} className="flex flex-col items-center gap-1 bg-black/40 border border-white/10 py-1.5 px-1">
                            <RelicIcon setId={codexSet.id} slot={slot} rarity="SSR" size={38} showSlotBadge={false} showRarityFrame={false} />
                            <span className="text-[9px] text-amber-200 font-bold">
                              {RELIC_SLOT_META[slot].thLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-[#040812]/80 border border-sky-400/20 px-2.5 py-2 text-[11px] space-y-1">
                      <div className="text-emerald-300"><strong className="font-mono">2-PC:</strong> {codexSet.twoPieceDesc}</div>
                      <div className="text-amber-200"><strong className="font-mono">4-PC:</strong> {codexSet.fourPieceDesc}</div>
                    </div>
                    <div className="space-y-1.5">
                      {(['helm', 'armor', 'weapon', 'relic'] as EquipSlot[]).map((slot) => (
                        <div key={slot} className="bg-[#050C1B] border border-sky-400/20 px-2.5 py-1.5 text-[11px] flex items-start gap-2">
                          <RelicIcon setId={codexSet.id} slot={slot} rarity="SR" size={32} showSlotBadge={false} showRarityFrame={false} />
                          <div className="min-w-0">
                            <div className="font-bold text-white">
                              {RELIC_SLOT_META[slot].thLabel} · {codexSet.pieces[slot].name}
                            </div>
                            <div className="text-[10.5px] text-slate-400 leading-snug mt-0.5">
                              {codexSet.pieces[slot].lore}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ==================== BATCH SALVAGE MODAL (MECHANICAL PIXEL UI) ==================== */}
      {showSalvageModal && onBatchSalvageRelics && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div className="armory-panel w-full max-w-md bg-[#060E1F] border-2 border-[#EAB308]/60 overflow-hidden shadow-2xl">
            <div className="px-3.5 py-2.5 bg-[#040812] border-b border-sky-400/25 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FDE047]">
                <Recycle className="w-4 h-4 text-rose-400" />
                <span>แยกชิ้นส่วนอุปกรณ์ไรเดอร์ (SALVAGE)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setShowSalvageModal(false);
                }}
                aria-label="Close salvage modal"
                className="w-7 h-7 bg-[#121F3B] hover:bg-rose-900 border border-sky-400/40 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed text-[11px]">
                อุปกรณ์ที่ <strong className="text-[#FDE047]">ล็อกอยู่</strong> หรือ <strong className="text-emerald-300">กำลังสวมใส่</strong> จะไม่ถูกแยกชิ้นส่วน ได้รับ Gold, Gear Alloy และ Rider Scrap คืนทันที
              </p>

              {[
                {
                  mode: 'TRASH' as const,
                  title: 'แยกชิ้นที่ทำเครื่องหมายรอแยก',
                  summary: batchSummary.scrapMarked,
                  style: 'bg-[#2B0C13] hover:bg-[#3F121D] border-rose-500/60 text-rose-100',
                },
                {
                  mode: 'R' as const,
                  title: 'แยกอุปกรณ์ระดับ R ทั้งหมด',
                  summary: batchSummary.rOnly,
                  style: 'bg-[#0C2138] hover:bg-[#133252] border-sky-400/60 text-sky-100',
                },
                {
                  mode: 'R_SR' as const,
                  title: 'แยกอุปกรณ์ระดับ R + SR ทั้งหมด',
                  summary: batchSummary.rAndSr,
                  style: 'bg-[#1D1236] hover:bg-[#2B1B52] border-violet-400/60 text-violet-100',
                },
              ].map((row) => (
                <button
                  key={row.mode}
                  type="button"
                  disabled={row.summary.count === 0}
                  onClick={() => {
                    soundFx.tap();
                    onBatchSalvageRelics(row.mode);
                    showNotice(
                      `แยกชิ้นส่วน ${row.summary.count} ชิ้น (+${row.summary.gold}G · +${row.summary.alloy} Alloy · +${row.summary.scrap} Rider Scrap)`
                    );
                    setShowSalvageModal(false);
                  }}
                  className={`w-full p-2.5 border flex items-center justify-between gap-3 text-left disabled:opacity-35 cursor-pointer transition-colors ${row.style}`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {row.title} ({row.summary.count} ชิ้น)
                    </div>
                    <div className="text-[10.5px] font-mono opacity-90 mt-0.5 tabular-nums">
                      +{row.summary.gold}G · +{row.summary.alloy} Alloy · +{row.summary.scrap} Scrap
                    </div>
                  </div>
                  <Recycle className="w-4 h-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

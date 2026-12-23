import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Coins,
  Crown,
  Gem,
  Info,
  Lock,
  Package,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  FEATURED_PRODUCT_IDS,
  RIDER_PASS_PREVIEW,
  SHOP_CATEGORIES,
  SHOP_CURRENCY_LABELS,
  SHOP_FEATURE_FLAGS,
  SHOP_PRODUCTS,
} from '../data/shopCatalog';
import {
  createClientIdempotencyKey,
  paymentProvider,
} from '../services/paymentProvider';
import { PlayerSaveState } from '../types/game';
import {
  PurchaseAttemptResult,
  ShopCategoryId,
  ShopProductItem,
} from '../types/shop';
import { soundFx } from '../utils/soundFx';
import { ItemIcon } from './ItemIcon';
import { RelicIcon } from './RelicIcon';
import { ShopGemArtwork } from './ShopGemArtwork';

interface ShopViewProps {
  save: PlayerSaveState;
  initialCategory?: ShopCategoryId;
  onCategoryConsumed?: () => void;
}

const CATEGORY_ICON_MAP: Record<ShopCategoryId, React.ComponentType<{ className?: string }>> = {
  FEATURED: Star,
  SPECIAL_PACKS: Package,
  GEM_CENTER: Gem,
  GOLD_EXCHANGE: Coins,
  RIDER_GEAR: Shield,
  MATERIALS: Sparkles,
  EXCHANGE: RefreshCw,
  DAILY_SUPPLY: CalendarClock,
  RIDER_PASS: Crown,
};

const RARITY_CARD_ACCENT: Record<ShopProductItem['rarity'], { border: string; headerBg: string; tag: string }> = {
  R: {
    border: 'border-sky-400/35 hover:border-sky-300/80',
    headerBg: 'from-[#173054] via-[#10233F] to-[#081326]',
    tag: 'text-sky-200 border-sky-400/45 bg-sky-950/70',
  },
  SR: {
    border: 'border-violet-400/40 hover:border-violet-300/85',
    headerBg: 'from-[#332259] via-[#22173D] to-[#0C0A1C]',
    tag: 'text-violet-200 border-violet-400/50 bg-violet-950/70',
  },
  SSR: {
    border: 'border-amber-400/45 hover:border-amber-300',
    headerBg: 'from-[#4E3818] via-[#342612] to-[#120E09]',
    tag: 'text-amber-200 border-amber-400/55 bg-amber-950/70',
  },
  UR: {
    border: 'border-orange-400/50 hover:border-orange-300',
    headerBg: 'from-[#5A2A20] via-[#3D1C16] to-[#140B0C]',
    tag: 'text-orange-200 border-orange-400/60 bg-orange-950/70',
  },
  SECRET: {
    border: 'border-fuchsia-400/55 hover:border-fuchsia-300',
    headerBg: 'from-[#4E1F54] via-[#36173B] to-[#130A1A]',
    tag: 'text-fuchsia-200 border-fuchsia-400/60 bg-fuchsia-950/70',
  },
};

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  initialCategory,
  onCategoryConsumed,
}) => {
  const [activeCategory, setActiveCategory] = useState<ShopCategoryId>(
    initialCategory || 'FEATURED'
  );
  const [selectedProduct, setSelectedProduct] = useState<ShopProductItem | null>(null);
  const [confirmProduct, setConfirmProduct] = useState<ShopProductItem | null>(null);
  const [attemptResult, setAttemptResult] = useState<PurchaseAttemptResult | null>(null);
  const [attempting, setAttempting] = useState(false);

  // Sync external deep-links (+ GEM -> GEM_CENTER, + GOLD -> GOLD_EXCHANGE)
  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
      setSelectedProduct(null);
      setConfirmProduct(null);
      setAttemptResult(null);
      onCategoryConsumed?.();
    }
  }, [initialCategory, onCategoryConsumed]);

  const activeCategoryMeta =
    SHOP_CATEGORIES.find((c) => c.id === activeCategory) || SHOP_CATEGORIES[0];

  const displayedProducts = useMemo(() => {
    if (activeCategory === 'FEATURED') {
      return FEATURED_PRODUCT_IDS.map((id) =>
        SHOP_PRODUCTS.find((p) => p.id === id)
      ).filter((p): p is ShopProductItem => Boolean(p));
    }
    if (activeCategory === 'RIDER_PASS') {
      return [];
    }
    return SHOP_PRODUCTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const renderProductArtwork = (product: ShopProductItem, compact = false) => {
    if (product.gemTier) {
      return <ShopGemArtwork tier={product.gemTier} compact={compact} />;
    }
    if (product.relicPreview) {
      return (
        <div className="relative flex items-center justify-center py-1">
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(234,179,8,0.2)_0%,transparent_70%)] pointer-events-none" />
          <RelicIcon
            setId={product.relicPreview.setId}
            slot={product.relicPreview.slot}
            rarity={product.rarity}
            size={compact ? 54 : 64}
            showSlotBadge={false}
            showRarityFrame={false}
            className="pixelated drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
          />
        </div>
      );
    }
    return (
      <div className="relative flex items-center justify-center py-2">
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(56,189,248,0.22)_0%,transparent_68%)] pointer-events-none" />
        <ItemIcon
          id={product.primaryIconId || 'relic'}
          size={compact ? 42 : 50}
          className="pixelated relative z-10 drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        />
      </div>
    );
  };

  const handleOpenDetail = (product: ShopProductItem) => {
    soundFx.tap();
    setSelectedProduct(product);
    setAttemptResult(null);
  };

  const handleOpenConfirm = (product: ShopProductItem) => {
    soundFx.tap();
    setSelectedProduct(null);
    setConfirmProduct(product);
    setAttemptResult(null);
  };

  const handlePreviewPurchaseAttempt = async (product: ShopProductItem) => {
    soundFx.tap();
    setAttempting(true);
    try {
      const result = await paymentProvider.requestPurchase({
        productId: product.id,
        sku: product.sku,
        currencyType: product.currencyType,
        idempotencyKey: createClientIdempotencyKey(product.sku),
        requestedAtIso: new Date().toISOString(),
      });
      setAttemptResult(result);
    } finally {
      setAttempting(false);
    }
  };

  return (
    <div className="shop-root relative flex flex-row h-full min-h-0 overflow-hidden text-[#F1F5F9] border border-sky-400/25">
      {/* ==================== B. SHOP CATEGORY SIDEBAR (01 – 09) ==================== */}
      <aside
        aria-label="Shop Categories"
        className="shop-sidebar shrink-0 w-[56px] sm:w-[68px] lg:w-[178px] bg-[#050B18] border-r border-sky-400/25 flex flex-col py-1.5 px-1 lg:px-1.5 gap-1 overflow-y-auto no-scrollbar"
      >
        {/* Top HQ emblem */}
        <div className="hidden lg:flex items-center gap-2 px-2 py-1.5 mb-0.5 bg-[#08152C] border border-amber-400/40 shrink-0">
          <Store className="w-4 h-4 text-[#FDE047] shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[10px] font-mono font-bold text-[#FDE047] tracking-wider truncate">
              SUPPLY HQ
            </div>
            <div className="text-[8.5px] font-mono text-sky-300/90 truncate">
              PREVIEW V1.0
            </div>
          </div>
        </div>

        {SHOP_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICON_MAP[cat.id];
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setActiveCategory(cat.id);
                setSelectedProduct(null);
                setConfirmProduct(null);
                setAttemptResult(null);
              }}
              title={`${cat.code} — ${cat.labelEn} (${cat.labelTh})`}
              aria-label={`${cat.code} ${cat.labelEn}`}
              className={`shop-cat-btn relative min-h-[44px] w-full flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-0.5 lg:gap-2 px-1 lg:px-2 py-1 border text-left transition-all cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#10254A] text-[#FDE047] border-[#EAB308] shadow-[inset_0_0_10px_rgba(234,179,8,0.18)]'
                  : 'bg-[#071124] text-slate-300 border-sky-400/18 hover:bg-[#0E203E] hover:border-sky-300/55 hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1 bottom-1 w-[3px]"
                  style={{ backgroundColor: cat.accentHex, boxShadow: `0 0 8px ${cat.accentHex}` }}
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <div className="min-w-0 flex-1 flex flex-col items-center lg:items-start leading-none">
                <span className="text-[8px] font-mono text-sky-300/80 lg:hidden">
                  {cat.code}
                </span>
                <span className="hidden lg:flex items-center gap-1 text-[10px] font-mono font-bold tracking-wide truncate w-full">
                  <span className="text-sky-300/90">{cat.code}</span>
                  <span className="truncate">{cat.labelEn}</span>
                </span>
                <span className="hidden lg:block text-[9.5px] text-slate-400 truncate w-full mt-0.5">
                  {cat.labelTh}
                </span>
              </div>
            </button>
          );
        })}
      </aside>

      {/* ==================== MAIN SHOP WORKSPACE ==================== */}
      <div className="shop-main flex-1 min-w-0 flex flex-col h-full min-h-0 bg-[#060E1F]/95 px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5 sm:gap-2 overflow-hidden">
        {/* Compact Shop Title Bar + Read-Only Currency Strip */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-sky-400/20 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#0D1E3B] border border-sky-400/40 text-[9px] font-mono font-bold text-sky-300 tracking-wider shrink-0">
              {activeCategoryMeta.code}
            </span>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm lg:text-base font-bold text-[#FDE047] tracking-wide truncate leading-tight">
                {activeCategoryMeta.labelEn}
                <span className="hidden sm:inline text-slate-300 font-medium text-xs ml-2">
                  · {activeCategoryMeta.labelTh}
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-1.5 py-0.5 bg-amber-950/80 border border-amber-400/55 text-[9px] sm:text-[10px] font-mono font-bold text-amber-200 whitespace-nowrap inline-flex items-center gap-1">
              <Lock className="w-3 h-3 shrink-0" />
              <span>PREVIEW · COMING SOON</span>
            </span>
          </div>
        </header>

        {/* Scrollable Content Area (Featured Banner + Grid or Rider Pass) */}
        <div className="shop-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-0.5 space-y-2 shop-fade-in" key={activeCategory}>
          {/* ==================== C. FEATURED BANNER ==================== */}
          <section className="shop-banner relative overflow-hidden border border-sky-400/35 bg-gradient-to-r from-[#0A1A36] via-[#0F264A] to-[#08152C] px-3 py-2 sm:px-4 sm:py-3 flex items-center justify-between gap-2">
            <div aria-hidden="true" className="armory-scan-grid pointer-events-none absolute inset-0 opacity-75" />
            <div aria-hidden="true" className="shop-banner-sweep pointer-events-none absolute inset-y-0 w-1/3" />
            <span aria-hidden="true" className="armory-corner armory-corner-tl" />
            <span aria-hidden="true" className="armory-corner armory-corner-br" />

            <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-mono font-bold tracking-wider">
                <span className="px-1.5 py-0.5 bg-[#EAB308] text-[#040812]">
                  RIDER SUPPLY CENTER
                </span>
                <span className="text-cyan-300 hidden sm:inline">
                  TERMINAL V1.0
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-white leading-snug truncate">
                {activeCategoryMeta.subtitleTh}
              </p>
              <p className="text-[10px] text-amber-200/90 hidden sm:block leading-snug">
                {activeCategory === 'GEM_CENTER'
                  ? 'ราคาที่แสดงเป็นข้อมูลตัวอย่างเท่านั้น · ระบบเติมเงินจริงยังไม่เปิดให้บริการ (Preview Pricing Only)'
                  : 'โครงสร้าง UI-First เท่านั้น · ไม่มีการตัดเงินจริงหรือเปลี่ยนแปลงข้อมูลผู้เล่น'}
              </p>
            </div>

            <div className="relative z-10 shrink-0 hidden sm:flex items-center gap-1.5">
              <ItemIcon id="gemCluster" size={38} className="pixelated drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]" />
              <ItemIcon id="gold" size={28} className="pixelated drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]" />
            </div>
          </section>

          {/* Explicit Real-Money Disclaimer on GEM CENTER */}
          {activeCategory === 'GEM_CENTER' && !SHOP_FEATURE_FLAGS.REAL_MONEY_PURCHASE_ENABLED && (
            <div className="bg-[#1F1507] border border-amber-400/60 px-2.5 py-1.5 flex items-start gap-2 text-[10.5px] sm:text-[11px] text-amber-100">
              <AlertTriangle className="w-4 h-4 text-[#FDE047] shrink-0 mt-0.5" />
              <div className="leading-snug min-w-0">
                <strong className="text-[#FDE047]">แจ้งเตือน:</strong> ราคาแพ็กเกจเพชรทั้งหมดเป็น{' '}
                <strong>ตัวอย่างสำหรับดูหน้าจอ UI เท่านั้น</strong> ระบบชำระเงินจริงยังไม่เปิดให้บริการ
                และไม่มีการเพิ่มโบนัสเติมครั้งแรกหรือหักเงินจริงในเวอร์ชันนี้
              </div>
            </div>
          )}

          {/* Real existing Exchange Coins Balance Strip (read-only from save!) */}
          {activeCategory === 'EXCHANGE' && (
            <div className="bg-[#040916] border border-sky-400/25 px-2.5 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 text-violet-300 font-bold">
                <ItemIcon id="dimensionCoin" size={14} /> {save.dimensionCoins.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                <ItemIcon id="raidCoin" size={14} /> {save.raidCoins.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                <ItemIcon id="towerMedal" size={14} /> {save.towerMedals.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1 text-orange-300 font-bold">
                <ItemIcon id="arenaPoint" size={14} /> {save.arenaPoints.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1 text-yellow-200 font-bold">
                <ItemIcon id="chessPoints" size={14} /> {(save.riderChess?.chessPoints || 0).toLocaleString()}
              </span>
            </div>
          )}

          {/* ==================== 09 — RIDER PASS PREVIEW UI ==================== */}
          {activeCategory === 'RIDER_PASS' ? (
            <section className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pb-2">
              {/* Pass Visual Artwork Card */}
              <div className="md:col-span-5 relative overflow-hidden border-2 border-amber-400/65 bg-gradient-to-br from-[#2B133B] via-[#122044] to-[#060E1F] p-4 flex flex-col items-center justify-between gap-3 min-h-[200px]">
                <div aria-hidden="true" className="armory-scan-grid pointer-events-none absolute inset-0" />
                <div aria-hidden="true" className="armory-scan-sweep pointer-events-none absolute inset-x-0 h-[2px]" />

                <div className="relative z-10 w-full flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="px-1.5 py-0.5 bg-fuchsia-950/90 border border-fuchsia-400/60 text-fuchsia-200 font-bold">
                    {RIDER_PASS_PREVIEW.durationDays} DAYS
                  </span>
                  <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-400/60 text-[#FDE047] font-bold">
                    COMING SOON
                  </span>
                </div>

                <div className="relative z-10 flex flex-col items-center gap-1.5 text-center">
                  <ShopGemArtwork tier={6} />
                  <h2 className="text-lg font-bold tracking-wider text-[#FDE047]">
                    {RIDER_PASS_PREVIEW.titleEn}
                  </h2>
                  <p className="text-xs text-slate-200">{RIDER_PASS_PREVIEW.titleTh}</p>
                </div>

                <div className="relative z-10 w-full bg-[#040812]/80 border border-sky-400/25 px-3 py-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400">วันคงเหลือ / Remaining</span>
                  <span className="text-sky-300 font-bold">— / {RIDER_PASS_PREVIEW.durationDays} วัน</span>
                </div>
              </div>

              {/* Pass Reward Preview & Disabled Controls */}
              <div className="md:col-span-7 armory-panel p-3 sm:p-4 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold text-[#FDE047] mb-1.5">
                      INSTANT REWARD · รางวัลทันทีเมื่อเปิดใช้งาน (ตัวอย่าง)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {RIDER_PASS_PREVIEW.instantRewards.map((rw) => (
                        <div
                          key={rw.id}
                          className="bg-[#040916] border border-sky-400/25 px-2.5 py-2 flex items-center gap-2 text-xs"
                        >
                          <ItemIcon id={rw.iconId || 'gemCluster'} size={26} className="pixelated shrink-0" />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{rw.labelTh}</div>
                            <div className="text-[10px] font-mono text-amber-300">จำนวน: รอระบุ</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono font-bold text-emerald-300 mb-1.5">
                      DAILY REWARD · รางวัลรายวัน (ตัวอย่าง)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {RIDER_PASS_PREVIEW.dailyRewards.map((rw) => (
                        <div
                          key={rw.id}
                          className="bg-[#040916] border border-emerald-400/25 px-2.5 py-2 flex items-center gap-2 text-xs"
                        >
                          <ItemIcon id={rw.iconId || 'gem'} size={24} className="pixelated shrink-0" />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{rw.labelTh}</div>
                            <div className="text-[10px] font-mono text-emerald-300">จำนวน: รอระบุ</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 bg-[#040812]/80 border border-white/10 px-2.5 py-1.5 leading-snug">
                    {RIDER_PASS_PREVIEW.subtitleTh} — ไม่มีการเรียกเก็บเงินจริง ไม่เริ่มนับวัน และไม่แจกของรางวัลอัตโนมัติ
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled
                    className="armory-btn armory-btn-cyan min-h-[44px] px-3 text-xs font-bold opacity-45 cursor-not-allowed inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>รับรายวัน · COMING SOON</span>
                  </button>
                  <button
                    type="button"
                    disabled
                    className="armory-btn armory-btn-gold min-h-[44px] px-3 text-xs font-bold opacity-55 cursor-not-allowed inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Crown className="w-3.5 h-3.5 shrink-0" />
                    <span>สมัคร · COMING SOON</span>
                  </button>
                </div>
              </div>
            </section>
          ) : (
            /* ==================== D. RESPONSIVE PRODUCT GRID ==================== */
            <section className="shop-product-grid grid gap-2 pb-2">
              {displayedProducts.map((product) => {
                const accent = RARITY_CARD_ACCENT[product.rarity];
                return (
                  <article
                    key={product.id}
                    className={`shop-card relative flex flex-col justify-between overflow-hidden border bg-[#060E1F] transition-all ${accent.border}`}
                  >
                    {/* Card top strip */}
                    <div
                      className={`px-2 py-1 bg-gradient-to-r ${accent.headerBg} border-b border-white/10 flex items-center justify-between gap-1`}
                    >
                      <span className={`px-1 py-0.5 border text-[8.5px] font-mono font-bold leading-none ${accent.tag}`}>
                        {product.badgeText || product.rarity}
                      </span>
                      <span className="text-[8.5px] font-mono text-slate-300 font-bold truncate">
                        COMING SOON
                      </span>
                    </div>

                    {/* Clickable artwork + title area opens Product Detail Modal */}
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(product)}
                      className="flex-1 flex flex-col items-center justify-between px-2 py-2 gap-1.5 text-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <div className="w-full flex items-center justify-center min-h-[68px] group-hover:scale-105 transition-transform">
                        {renderProductArtwork(product, true)}
                      </div>

                      <div className="w-full space-y-0.5 min-w-0">
                        {product.gemAmount ? (
                          <div className="text-sm sm:text-base font-mono font-bold text-cyan-300 tabular-nums leading-none">
                            {product.gemAmount.toLocaleString()} GEM
                          </div>
                        ) : null}
                        <h3 className="text-xs font-bold text-white truncate">
                          {product.nameEn}
                        </h3>
                        <p className="text-[10px] text-slate-400 truncate">
                          {product.nameTh}
                        </p>
                      </div>

                      {/* Bonus slot placeholder for future promotions */}
                      {product.futureBonusSlotNote && (
                        <div className="w-full px-1.5 py-0.5 bg-[#040812]/80 border border-dashed border-sky-400/30 text-[8.5px] text-slate-400 truncate">
                          โบนัสในอนาคต: รอกำหนด
                        </div>
                      )}

                      {/* Mini contents indicator for bundles */}
                      {!product.gemAmount && product.contents.length > 0 && (
                        <div className="flex items-center justify-center gap-1 pt-0.5 flex-wrap">
                          {product.contents.slice(0, 3).map((c) => (
                            <span
                              key={c.id}
                              className="w-6 h-6 bg-[#040812] border border-sky-400/25 flex items-center justify-center"
                              title={c.labelTh}
                            >
                              {c.relicPreview ? (
                                <RelicIcon
                                  setId={c.relicPreview.setId}
                                  slot={c.relicPreview.slot}
                                  size={18}
                                  showSlotBadge={false}
                                  showRarityFrame={false}
                                />
                              ) : (
                                <ItemIcon id={c.iconId || 'relic'} size={16} className="pixelated" />
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>

                    {/* Price + Action Button (>=44px touch height on mobile landscape) */}
                    <div className="p-1.5 bg-[#040914] border-t border-white/10 space-y-1">
                      <div className="flex items-center justify-between gap-1 px-1 text-[10px] font-mono tabular-nums">
                        <span className="text-slate-400 truncate">
                          {product.currencyType === 'THB_PREVIEW' ? 'ราคาตัวอย่าง' : 'สถานะ'}
                        </span>
                        <span
                          className={`font-bold whitespace-nowrap ${
                            product.currencyType === 'THB_PREVIEW' ? 'text-[#FDE047]' : 'text-sky-300'
                          }`}
                        >
                          {product.priceDisplay}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(product)}
                        className="armory-btn armory-btn-cyan w-full min-h-[38px] sm:min-h-[34px] shop-touch-btn text-[10.5px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Info className="w-3 h-3 shrink-0" />
                        <span>รายละเอียด</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </div>

      {/* ==================== E. PRODUCT DETAIL MODAL ==================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 pl-safe pr-safe">
          <div className="armory-panel w-full max-w-lg max-h-[calc(100dvh-1.25rem)] flex flex-col border-2 border-[#EAB308]/65 overflow-hidden shadow-2xl">
            <div className="px-3.5 py-2.5 bg-[#040812] border-b border-sky-400/25 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingBag className="w-4 h-4 text-[#FDE047] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-bold text-[#FDE047] truncate">
                    {selectedProduct.nameEn}
                  </h2>
                  <div className="text-[10px] text-slate-300 truncate">{selectedProduct.nameTh}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSelectedProduct(null);
                }}
                aria-label="ปิดรายละเอียดสินค้า"
                className="w-8 h-8 bg-[#121F3B] hover:bg-rose-900 border border-sky-400/40 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 text-xs">
              {/* Showcase */}
              <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0B1C3A] via-[#0F274D] to-[#08152C] border border-sky-400/30 p-3">
                <div className="shrink-0">{renderProductArtwork(selectedProduct)}</div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 bg-[#EAB308] text-[#040812] font-bold">
                      {selectedProduct.rarity}
                    </span>
                    <span className="px-1.5 py-0.5 bg-amber-950 border border-amber-400/60 text-amber-200 font-bold">
                      COMING SOON
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white font-mono tabular-nums">
                    {selectedProduct.priceDisplay}
                  </div>
                  <div className="text-[10.5px] text-sky-200">
                    สกุลเงิน / Currency: {SHOP_CURRENCY_LABELS[selectedProduct.currencyType].th}
                  </div>
                </div>
              </div>

              {/* Description (TH / EN) */}
              <div className="space-y-1 bg-[#040812]/80 border border-sky-400/20 p-2.5">
                <p className="text-slate-100 leading-snug">{selectedProduct.descriptionTh}</p>
                <p className="text-[10.5px] text-slate-400 leading-snug">{selectedProduct.descriptionEn}</p>
              </div>

              {/* Contents */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-sky-300">
                  ITEM CONTENTS · รายการภายใน
                </div>
                <div className="space-y-1">
                  {selectedProduct.contents.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 bg-[#060E1F] border border-sky-400/20 px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.relicPreview ? (
                          <RelicIcon
                            setId={item.relicPreview.setId}
                            slot={item.relicPreview.slot}
                            size={24}
                            showSlotBadge={false}
                            showRarityFrame={false}
                          />
                        ) : (
                          <ItemIcon id={item.iconId || 'relic'} size={22} className="pixelated shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{item.labelTh}</div>
                          <div className="text-[10px] text-slate-400 truncate">{item.labelEn}</div>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-[#FDE047] shrink-0 tabular-nums">
                        {item.quantity > 0 ? `×${item.quantity.toLocaleString()}` : 'TBD'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div className="bg-[#040812]/80 border border-white/10 p-2">
                  <div className="text-slate-400">สิทธิ์การซื้อ / Limit</div>
                  <div className="font-bold text-white mt-0.5">{selectedProduct.purchaseLimitLabelTh}</div>
                </div>
                <div className="bg-[#040812]/80 border border-white/10 p-2">
                  <div className="text-slate-400">ระยะเวลา / Duration</div>
                  <div className="font-bold text-white mt-0.5">
                    {selectedProduct.durationLabelTh || 'ถาวร (รอเปิดระบบ)'}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2.5 bg-[#040812] border-t border-sky-400/25 grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setSelectedProduct(null);
                }}
                className="armory-btn min-h-[40px] shop-touch-btn bg-[#121F3B] border-sky-400/35 text-slate-100 text-xs font-bold"
              >
                ปิดหน้าต่าง
              </button>
              <button
                type="button"
                onClick={() => handleOpenConfirm(selectedProduct)}
                className="armory-btn armory-btn-gold min-h-[40px] shop-touch-btn text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>COMING SOON</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== F. PURCHASE CONFIRMATION MODAL (PREVIEW ONLY) ==================== */}
      {confirmProduct && (
        <div className="fixed inset-0 z-[75] bg-black/82 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 pl-safe pr-safe">
          <div className="armory-panel w-full max-w-md max-h-[calc(100dvh-1.25rem)] flex flex-col border-2 border-amber-400/70 overflow-hidden shadow-2xl">
            <div className="px-3.5 py-2.5 bg-[#040812] border-b border-amber-400/30 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FDE047]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>ยืนยันรายการตัวอย่าง (PREVIEW)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setConfirmProduct(null);
                  setAttemptResult(null);
                }}
                aria-label="ปิดหน้าต่างยืนยัน"
                className="w-8 h-8 bg-[#121F3B] hover:bg-rose-900 border border-sky-400/40 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-2.5 text-xs overflow-y-auto">
              <div className="bg-[#040812] border border-sky-400/25 p-2.5 space-y-1">
                <div className="font-bold text-white">{confirmProduct.nameEn}</div>
                <div className="text-slate-300">{confirmProduct.nameTh}</div>
                <div className="font-mono text-[#FDE047] font-bold pt-0.5 tabular-nums">
                  {confirmProduct.priceDisplay} · {SHOP_CURRENCY_LABELS[confirmProduct.currencyType].th}
                </div>
              </div>

              <p className="text-[11px] text-amber-100 bg-[#231706] border border-amber-400/50 p-2.5 leading-snug">
                <strong>ระบบชำระเงินจริงถูกปิดไว้ (REAL_MONEY_PURCHASE_ENABLED = false)</strong>
                <br />
                ไม่มีการหักเงิน ไม่มี QR Code ชำระเงิน และไม่มีการเพิ่ม GEM/GOLD หรือไอเทมใดๆ ในเวอร์ชันนี้
              </p>

              {attemptResult && (
                <div className="bg-[#1E0A10] border border-rose-500/65 p-2.5 space-y-1 text-[11px]">
                  <div className="font-mono font-bold text-rose-300">
                    STATUS: {attemptResult.state.toUpperCase()} ({attemptResult.code})
                  </div>
                  <p className="text-rose-100 leading-snug">{attemptResult.messageTh}</p>
                  <p className="text-[10px] text-rose-200/80 leading-snug">{attemptResult.messageEn}</p>
                </div>
              )}
            </div>

            <div className="p-2.5 bg-[#040812] border-t border-sky-400/25 grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setConfirmProduct(null);
                  setAttemptResult(null);
                }}
                className="armory-btn min-h-[40px] shop-touch-btn bg-[#121F3B] border-sky-400/35 text-white text-xs font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={attempting || Boolean(attemptResult)}
                onClick={() => handlePreviewPurchaseAttempt(confirmProduct)}
                className="armory-btn armory-btn-crimson min-h-[40px] shop-touch-btn text-xs font-bold disabled:opacity-45"
              >
                {attemptResult ? 'ยังไม่เปิดให้บริการ' : attempting ? 'กำลังตรวจสอบ...' : 'COMING SOON'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

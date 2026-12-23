import React, { useCallback, useMemo, useState } from 'react';
import { Download, Layers, Pause, Play, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { RoleIcon } from './RoleBadge';
import { ElementIcon } from './ElementBadge';
import {
  BUFF_CATALOG,
  BUFF_CATEGORIES,
  BUFF_CATEGORY_MAP,
  BUFF_MAP,
  BuffCategoryId,
  BuffIconId,
  getRidersUsingBuff,
} from '../data/buffSystem';
import {
  BUFF_VFX_CONCEPT_SHEET_PATH,
  BUFF_VFX_FRAME_COUNTS,
  BUFF_VFX_SPECS,
  BuffVfxPhase,
} from '../data/buffVfxSpec';
import { buildExportSpriteSheetCanvas } from '../utils/buffVfxRenderer';
import { soundFx } from '../utils/soundFx';
import { BuffIcon } from './BuffIcon';
import {
  BuffSpriteSheetPreview,
  BuffVfxPreviewMode,
  PixelBuffVfxStage,
} from './PixelBuffVfx';
import { PixelSprite } from './PixelSprite';

interface BuffCodexPanelProps {
  searchQuery?: string;
}

const SafeSheetImage: React.FC<{ src: string; alt: string; fallbackLabel: string }> = ({
  src,
  alt,
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-full py-10 px-4 border border-dashed border-white/20 bg-[#080B14] text-center text-xs text-slate-400">
        {fallbackLabel}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-auto border border-white/15 bg-[#080B14]"
    />
  );
};

type CodexEdition = 'RIDER' | 'VFX' | 'CLASSIC' | 'SHEETS';

const PHASE_OPTIONS: Array<{ id: BuffVfxPreviewMode; label: string; short: string }> = [
  { id: 'AUTO', label: 'เล่นครบ 3 ช่วง', short: 'Auto' },
  { id: 'ACTIVATION', label: `Activation (${BUFF_VFX_FRAME_COUNTS.ACTIVATION}f)`, short: 'Activation' },
  { id: 'LOOP', label: `Loop (${BUFF_VFX_FRAME_COUNTS.LOOP}f)`, short: 'Loop' },
  { id: 'EXPIRATION', label: `Expiration (${BUFF_VFX_FRAME_COUNTS.EXPIRATION}f)`, short: 'Expiration' },
];

const FEATURED_PREVIEW_IDS = ['PR-001', 'PR-R01', 'PR-020M', 'PR-003', 'PR-L01', 'PR-020', 'PR-019', 'PR-009'];

export const BuffCodexPanel: React.FC<BuffCodexPanelProps> = ({ searchQuery = '' }) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | BuffCategoryId>('ALL');
  const [edition, setEdition] = useState<CodexEdition>('RIDER');
  const [selectedBuffId, setSelectedBuffId] = useState<BuffIconId>('ATK_UP');

  // VFX Studio state
  const [phaseMode, setPhaseMode] = useState<BuffVfxPreviewMode>('AUTO');
  const [paused, setPaused] = useState(false);
  const [manualFrame, setManualFrame] = useState<{ phase: BuffVfxPhase; frame: number } | null>(null);
  const [liveCell, setLiveCell] = useState<{ phase: BuffVfxPhase; frame: number }>({
    phase: 'ACTIVATION',
    frame: 0,
  });
  const [replayNonce, setReplayNonce] = useState(0);
  const [previewRiderId, setPreviewRiderId] = useState<string>('AUTO');
  const [includeGuides, setIncludeGuides] = useState(false);

  const q = searchQuery.trim().toLowerCase();

  const visibleCategories = useMemo(() => {
    return BUFF_CATEGORIES.filter((cat) => categoryFilter === 'ALL' || cat.id === categoryFilter);
  }, [categoryFilter]);

  const activeBuff = BUFF_MAP[selectedBuffId] || BUFF_CATALOG[0];
  const activeCat = BUFF_CATEGORY_MAP[activeBuff.category];
  const activeSpec = BUFF_VFX_SPECS[activeBuff.id];
  const matchingRiders = useMemo(() => getRidersUsingBuff(activeBuff.id, CHARACTERS), [activeBuff.id]);

  const previewRiderOptions = useMemo(() => {
    const featured = FEATURED_PREVIEW_IDS.map((id) => CHARACTERS.find((c) => c.id === id)).filter(
      (c): c is (typeof CHARACTERS)[number] => Boolean(c)
    );
    return featured.length > 0 ? featured : CHARACTERS.slice(0, 6);
  }, []);

  const activePreviewRider = useMemo(() => {
    if (previewRiderId !== 'AUTO') {
      const picked = CHARACTERS.find((c) => c.id === previewRiderId);
      if (picked) return picked;
    }
    return matchingRiders[0] || CHARACTERS[0];
  }, [previewRiderId, matchingRiders]);

  const handleSelectBuff = useCallback((id: BuffIconId) => {
    soundFx.tap();
    setSelectedBuffId(id);
    setManualFrame(null);
    setPaused(false);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleFrameChange = useCallback((phase: BuffVfxPhase, frame: number) => {
    setLiveCell((prev) => (prev.phase === phase && prev.frame === frame ? prev : { phase, frame }));
  }, []);

  const handleSelectPhase = useCallback((mode: BuffVfxPreviewMode) => {
    soundFx.tap();
    setPhaseMode(mode);
    setManualFrame(null);
    setPaused(false);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleSelectCell = useCallback((phase: BuffVfxPhase, frame: number) => {
    soundFx.tap();
    setManualFrame({ phase, frame });
    setPaused(true);
    setLiveCell({ phase, frame });
  }, []);

  const handleDownloadSheet = useCallback(
    (cellSize: 64 | 128) => {
      soundFx.tap();
      const canvas = buildExportSpriteSheetCanvas(activeBuff.id, cellSize, includeGuides);
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `buff_vfx_${activeBuff.id.toLowerCase()}_${cellSize}x${cellSize}${includeGuides ? '_guides' : ''}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    [activeBuff.id, includeGuides]
  );

  const filterBuffItems = useCallback(
    (catId: BuffCategoryId) => {
      const cat = BUFF_CATEGORY_MAP[catId];
      return BUFF_CATALOG.filter((item) => {
        if (item.category !== catId) return false;
        if (!q) return true;
        return (
          item.riderName.toLowerCase().includes(q) ||
          item.riderSub.toLowerCase().includes(q) ||
          item.classicName.toLowerCase().includes(q) ||
          item.thLabel.toLowerCase().includes(q) ||
          item.mechanicDesc.toLowerCase().includes(q) ||
          cat.titleEn.toLowerCase().includes(q) ||
          cat.titleTh.toLowerCase().includes(q)
        );
      });
    },
    [q]
  );

  const iconEdition: 'RIDER' | 'CLASSIC' = edition === 'CLASSIC' ? 'CLASSIC' : 'RIDER';
  const highlightedCell = manualFrame ?? liveCell;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Category Filter + Mode Switch */}
      <section className="bg-[#0B0E1A] border border-[#28314D] p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setCategoryFilter('ALL');
            }}
            className={`min-h-[34px] px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === 'ALL'
                ? 'bg-amber-400 text-[#090B14] border-amber-200'
                : 'bg-[#12172B] text-slate-300 border-white/15 hover:border-white/35'
            }`}
          >
            ทั้งหมด (6)
          </button>
          {BUFF_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setCategoryFilter(cat.id);
              }}
              className={`min-h-[34px] px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-cyan-400 text-[#090B14] border-cyan-200'
                  : 'bg-[#12172B] text-slate-300 border-white/15 hover:border-white/35'
              }`}
            >
              {cat.order}. {cat.titleEn}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#111629] p-1 border border-white/10">
          {(
            [
              { id: 'RIDER' as const, label: 'Rider Icons' },
              { id: 'VFX' as const, label: 'VFX Sprites' },
              { id: 'CLASSIC' as const, label: 'RPG Classic' },
              { id: 'SHEETS' as const, label: 'Design Sheets' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                soundFx.tap();
                setEdition(mode.id);
              }}
              className={`min-h-[30px] px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                edition === mode.id
                  ? 'bg-[#D9B675] text-[#090B14]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {mode.id === 'VFX' && <Sparkles className="w-3 h-3" />}
              <span>{mode.label}</span>
            </button>
          ))}
        </div>
      </section>

      {edition === 'SHEETS' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="xl:col-span-2 bg-[#0B0E1A] border border-emerald-400/50 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-emerald-300">
                Pixel Buff VFX Sprite Concept · แนวทางเอฟเฟกต์รอบตัวละครครบทั้ง 6 หมวด
              </div>
              <div className="text-slate-400 font-mono text-[11px] tabular-nums">
                Activation (4f) · Loop (8f) · Expiration (4f) · 64×64 / 128×128
              </div>
            </div>
            <SafeSheetImage
              src={BUFF_VFX_CONCEPT_SHEET_PATH}
              alt="Pixel Buff VFX Sprite Concept Sheet showing color-coded buff effects around a character"
              fallbackLabel="ไม่พบภาพ Concept Sheet ต้นฉบับ — ดูแอนิเมชันและสเปกจริงได้ในแท็บ VFX Studio"
            />
          </div>
          <div className="bg-[#0B0E1A] border border-amber-400/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-amber-300">Kamen Rider Buff Sheet (6 Categories · 30 Icons)</span>
              <span className="text-slate-400">16-Bit Grid</span>
            </div>
            <SafeSheetImage
              src="/assets/aistudio/IMG_2819_f23d812a.png"
              alt="Kamen Rider 6-Category Buff Design Sheet"
              fallbackLabel="ไม่พบไฟล์ชีตภาพ — ดูไอคอนจริงครบ 30 แบบได้ในแท็บ Kamen Rider"
            />
          </div>
          <div className="bg-[#0B0E1A] border border-cyan-400/50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-cyan-300">Classic RPG Buff Sheet (6 Categories · 30 Icons)</span>
              <span className="text-slate-400">16-Bit Grid</span>
            </div>
            <SafeSheetImage
              src="/assets/aistudio/IMG_2818_8228b60a.png"
              alt="Classic RPG 6-Category Buff Design Sheet"
              fallbackLabel="ไม่พบไฟล์ชีตภาพ — ดูไอคอนจริงครบ 30 แบบได้ในแท็บ Classic RPG"
            />
          </div>
        </div>
      ) : edition === 'VFX' ? (
        <div className="space-y-4">
          {/* VFX Studio Control Strip */}
          <div className="bg-[#0B0E1A] border border-[#28314D] p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">ช่วงแอนิเมชัน:</span>
              <div className="flex flex-wrap items-center gap-1 bg-[#111629] p-1 border border-white/10">
                {PHASE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPhase(opt.id)}
                    className={`min-h-[30px] px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      phaseMode === opt.id && !manualFrame
                        ? 'bg-amber-400 text-[#090B14]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="vfx-rider-select" className="text-xs text-slate-400 whitespace-nowrap">
                ตัวละครทดสอบ:
              </label>
              <select
                id="vfx-rider-select"
                value={previewRiderId}
                onChange={(e) => {
                  soundFx.tap();
                  setPreviewRiderId(e.target.value);
                }}
                className="min-h-[34px] bg-[#111629] border border-white/20 px-2.5 py-1 text-xs text-white font-mono cursor-pointer focus:outline-none focus:border-amber-300"
              >
                <option value="AUTO">อัตโนมัติตามเจ้าของบัฟ</option>
                {previewRiderOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.rarity})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left 7 Columns: Live 30-Buff Animated Concept Grid */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              {visibleCategories.map((cat) => {
                const items = filterBuffItems(cat.id);
                if (items.length === 0) return null;
                return (
                  <section key={cat.id} className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1 border-b border-white/10">
                      <h3 className="text-sm font-bold text-white">
                        <span className={cat.textClass}>0{cat.order}. {cat.titleEn}</span>
                        <span className="text-slate-400 font-normal"> · {cat.titleTh}</span>
                      </h3>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {items.length} เอฟเฟกต์
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5">
                      {items.map((item) => {
                        const selected = item.id === activeBuff.id;
                        const spec = BUFF_VFX_SPECS[item.id];
                        const cardRider =
                          previewRiderId === 'AUTO'
                            ? getRidersUsingBuff(item.id, CHARACTERS)[0] || CHARACTERS[0]
                            : activePreviewRider;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectBuff(item.id)}
                            className={`p-2.5 bg-[#0B0F1D] border flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors ${
                              selected
                                ? 'border-amber-300 bg-[#141C33] shadow-[0_0_20px_rgba(250,204,21,0.2)]'
                                : 'border-[#252E4A] hover:border-cyan-400/60'
                            }`}
                          >
                            <div className="w-full flex items-center gap-1.5 min-w-0">
                              <BuffIcon id={item.id} size={20} edition="RIDER" />
                              <span className="text-[11px] font-bold text-white truncate flex-1 text-left">
                                {item.riderName}
                              </span>
                            </div>

                            <div className="w-full aspect-square bg-[#070A14] border border-white/10 flex items-center justify-center relative overflow-hidden">
                              <PixelBuffVfxStage
                                buffId={item.id}
                                phaseMode={phaseMode}
                                paused={paused && selected}
                                size={96}
                              >
                                <PixelSprite character={cardRider} mode="BATTLE" anim="IDLE" size={56} />
                              </PixelBuffVfxStage>
                            </div>

                            <div className="w-full flex items-center justify-between gap-1 text-[10px] font-mono">
                              <span className="text-slate-300 truncate">{spec.tagLabel || item.thLabel}</span>
                              <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                                <span
                                  className="w-2 h-2 block border border-black/60"
                                  style={{ backgroundColor: spec.palette.mid }}
                                />
                                <span
                                  className="w-2 h-2 block border border-black/60"
                                  style={{ backgroundColor: spec.palette.bright }}
                                />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Right 5 Columns: Interactive 3-Phase Inspector & Sprite Sheet Exporter */}
            <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-3 bg-[#0B0E1A] border border-[#D9B675]/65 p-4 space-y-4">
              <div className="flex items-start gap-3">
                <BuffIcon id={activeBuff.id} size={48} edition="RIDER" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className={`text-[11px] font-mono ${activeCat.textClass}`}>
                    0{activeCat.order}. {activeCat.titleEn} · {activeSpec.fps} FPS
                  </div>
                  <h3
                    className="text-lg font-bold text-white leading-tight truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeBuff.riderName}
                  </h3>
                  <div className="text-xs text-slate-300">{activeBuff.thLabel}</div>
                </div>
              </div>

              {/* Large Live Stage */}
              <div className="bg-[#060912] border border-white/15 p-3 flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>
                    สถานะ:{' '}
                    <strong className="text-amber-200">
                      {highlightedCell.phase} {highlightedCell.frame + 1}/
                      {BUFF_VFX_FRAME_COUNTS[highlightedCell.phase]}
                    </strong>
                  </span>
                  <span>{activePreviewRider.name}</span>
                </div>

                <div className="w-[192px] h-[192px] flex items-center justify-center relative">
                  <PixelBuffVfxStage
                    buffId={activeBuff.id}
                    phaseMode={phaseMode}
                    paused={paused}
                    manualFrame={manualFrame}
                    replayNonce={replayNonce}
                    size={192}
                    onFrameChange={handleFrameChange}
                  >
                    <PixelSprite character={activePreviewRider} mode="BATTLE" anim="IDLE" size={112} />
                  </PixelBuffVfxStage>
                </div>

                <div className="w-full flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      if (manualFrame) {
                        setManualFrame(null);
                        setPaused(false);
                      } else {
                        setPaused((p) => !p);
                      }
                    }}
                    className="min-h-[36px] px-3 py-1.5 bg-[#151D35] hover:bg-[#1E294A] border border-white/20 text-xs font-mono font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{paused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.tap();
                      setPhaseMode('AUTO');
                      setManualFrame(null);
                      setPaused(false);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="min-h-[36px] px-3 py-1.5 bg-[#151D35] hover:bg-[#1E294A] border border-amber-400/50 text-xs font-mono font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>เล่นใหม่ 3 ช่วง</span>
                  </button>
                </div>
              </div>

              {/* 3-Phase Animation Breakdown */}
              <div className="space-y-2 text-xs">
                <p className="text-slate-200 leading-relaxed">{activeSpec.shapeSummaryTh}</p>
                <div className="divide-y divide-white/10 border-t border-b border-white/10">
                  <div className="py-2 space-y-0.5">
                    <div className="text-[11px] font-mono font-bold text-amber-300">
                      1. Activation · 4 เฟรม
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{activeSpec.activationDescTh}</p>
                  </div>
                  <div className="py-2 space-y-0.5">
                    <div className="text-[11px] font-mono font-bold text-cyan-300">
                      2. Loop · 8 เฟรม (วนเนียน)
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{activeSpec.loopDescTh}</p>
                  </div>
                  <div className="py-2 space-y-0.5">
                    <div className="text-[11px] font-mono font-bold text-rose-300">
                      3. Expiration · 4 เฟรม
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{activeSpec.expirationDescTh}</p>
                  </div>
                </div>

                {/* Color Palette Swatches */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-400">ชุดสี:</span>
                  {(
                    [
                      activeSpec.palette.deep,
                      activeSpec.palette.mid,
                      activeSpec.palette.bright,
                      activeSpec.palette.accent,
                      activeSpec.palette.core,
                    ] as const
                  ).map((hex, i) => (
                    <span key={`${hex}-${i}`} className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300">
                      <span
                        className="w-3 h-3 border border-white/25 block"
                        style={{ backgroundColor: hex }}
                      />
                      {hex}
                    </span>
                  ))}
                </div>
              </div>

              {/* Clickable Sprite Sheet Strip + Export */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">Sprite Sheet (คลิกเพื่อดูทีละเฟรม)</span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeGuides}
                      onChange={(e) => setIncludeGuides(e.target.checked)}
                      className="accent-amber-400 cursor-pointer"
                    />
                    <span>ใส่เส้นตาราง</span>
                  </label>
                </div>

                <BuffSpriteSheetPreview
                  buffId={activeBuff.id}
                  activeCell={highlightedCell}
                  onSelectCell={handleSelectCell}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadSheet(64)}
                    className="min-h-[40px] px-3 py-2 bg-[#D9B675] hover:bg-amber-300 text-[#090B14] text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG 64×64</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSheet(128)}
                    className="min-h-[40px] px-3 py-2 bg-[#151D35] hover:bg-[#1E294A] border border-cyan-400/55 text-cyan-200 text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG 128×128</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Columns: Structured 6-Row Matrix matching Reference Sheet */}
          <div className="lg:col-span-8 space-y-2.5">
            {visibleCategories.map((cat) => {
              const items = filterBuffItems(cat.id);
              if (items.length === 0) return null;

              return (
                <div
                  key={cat.id}
                  className={`bg-[#0B0E1A] border ${cat.borderClass} p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center`}
                >
                  {/* Category Plate */}
                  <div className="md:col-span-4 bg-[#12172B] border border-slate-600/60 p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>0{cat.order}. CATEGORY</span>
                      <span className={cat.textClass}>5 ICONS</span>
                    </div>
                    <div className={`text-sm font-bold tracking-wide ${cat.textClass}`}>
                      {cat.titleEn}
                    </div>
                    <div className="text-xs font-semibold text-white">({cat.titleTh})</div>
                    <p className="text-[11px] text-slate-300 leading-snug">{cat.subtitleTh}</p>
                  </div>

                  {/* 5 Beveled Buff Icons */}
                  <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {items.map((item) => {
                      const selected = item.id === activeBuff.id;
                      const primaryName = iconEdition === 'CLASSIC' ? item.classicName : item.riderName;
                      const subName = iconEdition === 'CLASSIC' ? item.thLabel : item.riderSub;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectBuff(item.id)}
                          className={`p-2 bg-[#101526] border flex flex-col items-center text-center gap-1.5 cursor-pointer transition-all ${
                            selected
                              ? 'border-amber-300 bg-[#1B223C] shadow-[0_0_16px_rgba(250,204,21,0.25)]'
                              : 'border-white/10 hover:border-cyan-400/50'
                          }`}
                        >
                          <BuffIcon id={item.id} size={46} edition={iconEdition} />
                          <div className="w-full min-w-0">
                            <div className="text-[11px] font-bold text-white leading-tight truncate">
                              {primaryName}
                            </div>
                            <div className="text-[9px] font-mono text-slate-400 truncate mt-0.5">
                              {subName}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right 4 Columns: Active Buff Inspector + Live VFX Preview + Rider Roster Linkage */}
          <aside className="lg:col-span-4 bg-[#0B0E1A] border border-[#D9B675]/60 p-4 space-y-3.5">
            <div className="flex items-start gap-3">
              <BuffIcon id={activeBuff.id} size={60} edition={iconEdition} />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className={`text-[10px] font-mono font-bold ${activeCat.textClass}`}>
                  0{activeCat.order}. {activeCat.titleEn} · {activeCat.titleTh}
                </div>
                <h3
                  className="text-lg font-bold text-white leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {iconEdition === 'CLASSIC' ? activeBuff.classicName : activeBuff.riderName}
                </h3>
                <div className="text-xs text-amber-200 font-semibold">{activeBuff.thLabel}</div>
                <div className="text-[10px] font-mono text-slate-400">
                  Rider Term: {activeBuff.riderSub} · Classic RPG: {activeBuff.classicName}
                </div>
              </div>
            </div>

            {/* Compact Live Pixel VFX Preview */}
            <div className="bg-[#070A14] border border-white/10 p-3 flex items-center gap-3">
              <div className="w-[88px] h-[88px] shrink-0 flex items-center justify-center bg-[#0B0F1D] border border-white/10">
                <PixelBuffVfxStage buffId={activeBuff.id} phaseMode="AUTO" size={88}>
                  <PixelSprite character={activePreviewRider} mode="BATTLE" anim="IDLE" size={52} />
                </PixelBuffVfxStage>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-xs font-bold text-white">เอฟเฟกต์รอบตัว (3 ช่วง)</div>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                  {activeSpec.shapeSummaryTh}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.tap();
                    setEdition('VFX');
                  }}
                  className="min-h-[32px] px-2.5 py-1 bg-[#151D35] hover:bg-[#1E294A] border border-cyan-400/50 text-[11px] font-mono font-bold text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>เปิด Sprite Sheet</span>
                </button>
              </div>
            </div>

            <div className="bg-[#111629] border border-white/10 p-3 space-y-2 text-xs">
              <div>
                <div className="text-[10px] font-mono text-cyan-300 font-bold">MECHANIC DESCRIPTION</div>
                <p className="text-slate-200 leading-relaxed mt-0.5">{activeBuff.mechanicDesc}</p>
              </div>
              <div className="pt-2 border-t border-white/10">
                <div className="text-[10px] font-mono text-emerald-300 font-bold">COMBAT EFFECT FORMULA</div>
                <div className="text-white font-mono text-[11px] mt-0.5 tabular-nums">
                  {activeBuff.combatEffect}
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 space-y-1">
                <div className="text-[10px] font-mono text-amber-300 font-bold inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" /> TRIGGER &amp; STACK RULE
                </div>
                <p className="text-[11px] text-slate-300">{activeCat.triggerRule}</p>
                <p className="text-[11px] text-slate-400">{activeCat.stackRule}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-cyan-300 font-bold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  RIDERS WITH THIS BUFF ({matchingRiders.length})
                </span>
                <span className="text-slate-400">Combat Ready</span>
              </div>

              {matchingRiders.length === 0 ? (
                <div className="bg-[#111629] border border-white/10 p-2.5 text-[11px] text-slate-400">
                  เปิดใช้งานได้จาก Relic / Dimension Blessing หรือ Skill Buff ของไรเดอร์สายสนับสนุน
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                  {matchingRiders.slice(0, 12).map((rider) => (
                    <div
                      key={rider.id}
                      className="bg-[#111629] border border-white/10 p-1.5 flex items-center gap-2 min-w-0"
                    >
                      <div className="w-8 h-8 bg-[#080B14] border border-white/10 flex items-center justify-center shrink-0">
                        <PixelSprite character={rider} mode="BATTLE" anim="IDLE" size={28} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-white truncate">{rider.name}</div>
                        <div className="text-[9px] font-mono text-slate-400 truncate flex items-center gap-1">
                          <RoleIcon role={rider.role} size={12} glow={false} />
                          <ElementIcon element={rider.element} size={12} />
                          <span>{rider.role} · {rider.element}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
